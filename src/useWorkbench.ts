import { useEffect, useMemo, useRef, useState } from "react";
import type {
  Action,
  Approval,
  Field,
  Incident,
  Packet,
  Relation,
  Report,
} from "./core/types";
import {
  allFields,
  approvePacket,
  digestPacket,
  fieldAction,
  transform,
  validateApproval,
} from "./core/transform";
import { localReport, markdown } from "./core/report";
import { importPacket } from "./core/packet";
import { MAX_BYTES } from "./core/har";
import {
  exampleDetails,
  exampleIncident,
  fixtureHar,
  type ExampleName,
} from "./fixtures";
import {
  configured,
  deviceAvailability,
  envConfig,
  generateReport,
  initializeDevice,
  privateReview,
  type AIConfig,
} from "./ai";

type Tab = "evidence" | "privacy" | "report";
const download = (name: string, body: string, type = "application/json") => {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const truncate = (value: unknown, n = 110) =>
  String(value).length > n ? String(value).slice(0, n) + "…" : String(value);
export function useWorkbench() {
  const [incident, setIncident] = useState<Incident>(() => exampleIncident());
  const [selected, setSelected] = useState(["R001"]);
  const [active, setActive] = useState("R001");
  const [actions, setActions] = useState<Record<string, Action>>({});
  const [tab, setTab] = useState<Tab>("evidence");
  const [shared, setShared] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [reviewPage, setReviewPage] = useState(0);
  useEffect(() => setReviewPage(0), [query, filter, incident, selected]);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [opened, setOpened] = useState<Packet | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [availability, setAvailability] = useState("checking");
  const [connections, setConnections] = useState(false);
  const [help, setHelp] = useState(false);
  const [relationDialog, setRelationDialog] = useState(false);
  const [config, setConfig] = useState<AIConfig>(envConfig);
  const [digest, setDigest] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [consent, setConsent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const worker = useRef<Worker | null>(null);
  const generation = useRef(0);
  const packet = useMemo(
    () => opened || transform(incident, selected, actions, collapsed),
    [incident, selected, actions, collapsed, opened],
  );
  const fields = useMemo(() => allFields(incident), [incident]);
  const selectedFields = fields.filter((f) => selected.includes(f.entryId));
  const entry =
    incident.entries.find((e) => e.id === active) || incident.entries[0];
  const sharedEntry = packet.entries.find((e) => e.id === entry.id);
  const preserved = packet.checks.filter((c) => c.state === "preserved").length;
  const lost = packet.checks.some((c) => c.state === "lost");
  const stateRef = useRef(packet);
  stateRef.current = packet;
  const stale = (revision: Packet) => stateRef.current !== revision;
  useEffect(() => {
    let alive = true;
    deviceAvailability().then((v) => {
      if (alive) setAvailability(v);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    setApproval(null);
    setReport(null);
    setConsent(false);
    generation.current++;
    let alive = true;
    digestPacket(packet).then((d) => {
      if (alive) setDigest(d);
    });
    return () => {
      alive = false;
    };
  }, [packet]);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!help && !connections && !relationDialog) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea,a[href]",
        ) || [],
      );
    focusables()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHelp(false);
        setConnections(false);
        setRelationDialog(false);
      }
      if (e.key === "Tab") {
        const items = focusables();
        const first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [help, connections, relationDialog]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  const operation = useRef(false);
  const run = async (label: string, fn: () => Promise<void>) => {
    if (operation.current) return;
    operation.current = true;
    setBusy(label);
    setError("");
    try {
      await fn();
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "This action could not finish. Your local review remains available.";
      setError(
        /App Check token is invalid|App attestation failed/i.test(message)
          ? "Google could not verify this browser. Try a regular Chrome window with JavaScript enabled, then retry. Your local handoff and downloads remain available."
          : message,
      );
    } finally {
      operation.current = false;
      setBusy("");
    }
  };
  function loadExample(kind: ExampleName) {
    worker.current?.terminate();
    const next = exampleIncident(kind);
    setIncident(next);
    setOpened(null);
    setSelected(next.entries.map((e) => e.id));
    setActions({});
    setActive(next.entries[0].id);
    setSuggestions([]);
    setCollapsed(false);
    setTab("evidence");
    setError("");
    setNotice(
      "Controlled example loaded. All identities and incidents are synthetic.",
    );
  }
  async function openFile(file: File) {
    if (file.size > MAX_BYTES)
      throw new Error("File exceeds 20 MB. Export a smaller selection.");
    const text = await file.text();
    worker.current?.terminate();
    const w = new Worker(new URL("./core/har.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    const result = await new Promise<{ incident?: Incident; packet?: Packet }>(
      (resolve, reject) => {
        const timer = setTimeout(() => {
          w.terminate();
          reject(new Error("Parsing timed out. Try a smaller capture."));
        }, 20000);
        w.onmessage = (e) => {
          clearTimeout(timer);
          w.terminate();
          e.data.error ? reject(new Error(e.data.error)) : resolve(e.data);
        };
        w.onerror = () => {
          clearTimeout(timer);
          w.terminate();
          reject(new Error("Unable to parse capture."));
        };
        w.postMessage({ id: Date.now(), text });
      },
    );
    if (result.packet) {
      const p = result.packet;
      setOpened(p);
      setSelected(p.entries.map((e) => e.id));
      setActive(p.entries[0].id);
      setIncident({
        title: "Imported evidence packet",
        synthetic: p.synthetic,
        relations: [],
        warnings: p.warnings,
        entries: p.entries.map((e) => ({
          ...e,
          fields: e.fields.map((f) => ({
            ...f,
            entryId: e.id,
            category: "public",
            action: "keep",
            namespace: "value",
            reason: "Shared evidence; original source unavailable.",
          })),
        })),
      });
      setNotice(
        "Packet reopened. Original-source preservation remains unverified.",
      );
    } else if (result.incident) {
      const next = result.incident;
      setIncident(next);
      setOpened(null);
      setSelected(next.entries.slice(0, 30).map((e) => e.id));
      setActive(next.entries[0].id);
      setNotice(
        "Capture read locally. Select the useful requests and confirm the relationships that matter.",
      );
    }
    setActions({});
    setSuggestions([]);
    setCollapsed(false);
    setTab("evidence");
  }
  function changeAction(f: Field, action: Action) {
    if (opened || f.category === "credential") return;
    setActions((previous) => ({ ...previous, [f.id]: action }));
  }
  async function draft() {
    const revision = packet;
    const next = await localReport(revision);
    if (stale(revision)) return;
    setReport(next);
    setTab("report");
  }
  async function approve() {
    if (!consent)
      throw new Error("Confirm that you reviewed the exact packet first.");
    if (lost)
      throw new Error(
        "Restore the lost relationship before approving this revision.",
      );
    if (!packet.entries.length) throw new Error("Select at least one request.");
    const revision = packet;
    const next = await approvePacket(revision);
    if (!stale(revision)) {
      setApproval(next);
      const local = await localReport(revision);
      if (!stale(revision)) {
        setReport(local);
        setTab("report");
      }
      setNotice(
        "Revision approved. Your local handoff is ready; AI explanation is optional.",
      );
    }
  }
  function route(e = entry, asShared = shared) {
    const ef = asShared
      ? packet.entries.find((p) => p.id === e.id)?.fields || []
      : e.fields;
    return (
      "/" +
      ef
        .filter((f) => f.path.startsWith("request.path["))
        .map((f) => f.value)
        .join("/")
    );
  }
  const relevantFields = selectedFields.filter(
    (f) =>
      (filter === "all" ||
        fieldAction(f, actions) === filter ||
        (filter === "suggested" && suggestions.includes(f.id))) &&
      `${f.path} ${f.value}`.toLowerCase().includes(query.toLowerCase()),
  );
  return {
    incident,
    setIncident,
    selected,
    setSelected,
    active,
    setActive,
    actions,
    tab,
    setTab,
    shared,
    setShared,
    query,
    setQuery,
    filter,
    setFilter,
    approval,
    setApproval,
    report,
    setReport,
    opened,
    notice,
    setNotice,
    error,
    setError,
    busy,
    availability,
    setAvailability,
    connections,
    setConnections,
    relationDialog,
    setRelationDialog,
    config,
    setConfig,
    digest,
    suggestions,
    setSuggestions,
    collapsed,
    setCollapsed,
    consent,
    setConsent,
    input,
    packet,
    fields,
    selectedFields,
    entry,
    sharedEntry,
    preserved,
    lost,
    stale,
    run,
    loadExample,
    openFile,
    changeAction,
    draft,
    approve,
    route,
    relevantFields,
    reviewPage,
    setReviewPage,
    download,
  };
}
export type Workbench = ReturnType<typeof useWorkbench>;
