import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  FileJson,
  FileText,
  Github,
  HelpCircle,
  Layers2,
  LockKeyhole,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useWorkbench, type Workbench } from "./useWorkbench";
import { Connections, RelationDialog } from "./Dialogs";
import {
  configured,
  generateReport,
  initializeDevice,
  deviceAvailability,
  privateReview,
} from "./ai";
import { fieldAction, validateApproval, digestPacket } from "./core/transform";
import { markdown } from "./core/report";
import { exampleDetails, type ExampleName } from "./fixtures";
import type { Check as EvidenceCheck, Report } from "./core/types";

const repo = "https://github.com/kathir-iTech/TraceFold";
const shorten = (value: unknown, max = 130) =>
  String(value).length > max
    ? String(value).slice(0, max) + "…"
    : String(value);
type Page = "workbench" | "guide" | "project";
const hashPage = (): Page =>
  location.hash === "#guide"
    ? "guide"
    : location.hash === "#project"
      ? "project"
      : "workbench";

export default function ReviewScreen() {
  const w = useWorkbench();
  const [page, setPage] = useState<Page>(hashPage);
  useEffect(() => {
    const change = () => setPage(hashPage());
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  const example = (name: ExampleName = "workspace") => {
    w.loadExample(name);
    location.hash = "workbench";
    setPage("workbench");
  };
  const imported = () => w.input.current?.click();
  return (
    <div className="app">
      <a className="skip-link" href="#content">
        Skip to review
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#workbench">
            <span>
              <Layers2 size={21} />
            </span>
            tracefold<b>/</b>
          </a>
          <nav aria-label="Main navigation">
            <a
              href="#workbench"
              className={page === "workbench" ? "active" : ""}
            >
              Workbench
            </a>
            <a href="#guide" className={page === "guide" ? "active" : ""}>
              How to use
            </a>
            <a href="#project" className={page === "project" ? "active" : ""}>
              Project & proof
            </a>
          </nav>
          <div className="header-tools">
            <a
              className="icon-button"
              href={repo}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub source"
            >
              <Github size={19} />
            </a>
            <button
              className="device-button"
              aria-label="Connections"
              onClick={() => w.setConnections(true)}
            >
              <Cpu size={16} />
              <span>Device & AI</span>
            </button>
          </div>
        </div>
      </header>
      <main id="content" className="main">
        <input
          ref={w.input}
          className="file-input"
          type="file"
          accept=".har,.json,application/json"
          aria-label="Import HAR or TraceFold packet"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file)
              void w.run("Reading capture locally", async () => {
                await w.openFile(file);
                location.hash = "workbench";
                setPage("workbench");
              });
            event.target.value = "";
          }}
        />
        {page === "guide" && (
          <Guide begin={() => example()} importFile={imported} />
        )}
        {page === "project" && <Project availability={w.availability} />}
        {page === "workbench" && (
          <>
            <div className="page-heading">
              <div>
                <p className="label">PRIVATE CAPTURE → USEFUL HANDOFF</p>
                <h1>
                  Share the bug.
                  <br className="mobile-only" /> Keep the evidence.
                </h1>
                <p>Remove private details without hiding what went wrong.</p>
              </div>
              <div className="heading-actions">
                <button
                  className="button secondary"
                  disabled={!!w.busy}
                  onClick={() => example()}
                >
                  Try the example
                </button>
                <button
                  className="button primary"
                  disabled={!!w.busy}
                  onClick={imported}
                >
                  <Upload size={16} />
                  Import HAR
                </button>
              </div>
            </div>
            <div className="case-toolbar">
              <div>
                <span className="case-type">
                  {w.opened
                    ? "Imported packet"
                    : w.incident.synthetic
                      ? "Synthetic example"
                      : "Your capture"}
                </span>
                <strong>{w.incident.title}</strong>
              </div>
              <label className="example-picker">
                <span>Examples</span>
                <select
                  aria-label="Choose an example"
                  value=""
                  disabled={!!w.busy}
                  onChange={(event) =>
                    example(event.target.value as ExampleName)
                  }
                >
                  <option value="" disabled>
                    Choose a case
                  </option>
                  {(Object.keys(exampleDetails) as ExampleName[]).map((key) => (
                    <option key={key} value={key}>
                      {exampleDetails[key].name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div
              className="steps"
              role="tablist"
              aria-label="Incident workflow"
            >
              {(
                [
                  {
                    id: "evidence",
                    title: "Select evidence",
                    hint: "Find the useful comparison",
                  },
                  {
                    id: "privacy",
                    title: "Review sharing",
                    hint: "Decide what can leave",
                  },
                  {
                    id: "report",
                    title: "Build handoff",
                    hint: "Explain and export",
                  },
                ] as const
              ).map((item, index) => (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={w.tab === item.id}
                  className={w.tab === item.id ? "current" : ""}
                  onClick={() => w.setTab(item.id)}
                >
                  <span className="step-number">{index + 1}</span>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.hint}</small>
                  </span>
                  {w.approval && index === 1 && <Check size={16} />}
                </button>
              ))}
            </div>
            {w.error && (
              <div className="alert error" role="alert">
                <AlertCircle size={18} />
                <span>{w.error}</span>
                <button
                  className="icon-button"
                  aria-label="Dismiss error"
                  onClick={() => w.setError("")}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {w.busy && (
              <div className="working" role="status">
                <span className="spinner" />
                {w.busy}…
              </div>
            )}
            {w.tab === "evidence" && <Evidence w={w} />}
            {w.tab === "privacy" && <Privacy w={w} />}
            {w.tab === "report" && <Handoff w={w} />}
            <footer className="workspace-footer">
              <span>
                <LockKeyhole size={13} />
                Private capture stays in browser memory. Reload clears it.
              </span>
              <button
                className="quiet-link"
                onClick={() => {
                  if (confirm("Clear this capture? Unsaved work will be lost."))
                    example();
                }}
              >
                Clear current case
              </button>
            </footer>
          </>
        )}
      </main>
      {w.notice && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          <span>{w.notice}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notice"
            onClick={() => w.setNotice("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {w.connections && (
        <Connections
          config={w.config}
          save={w.setConfig}
          close={() => w.setConnections(false)}
          availability={w.availability}
          prepare={() =>
            void w.run("Preparing device model", async () => {
              await initializeDevice(w.config, (value) =>
                w.setNotice(`Model download: ${value}%`),
              );
              w.setAvailability(await deviceAvailability());
              w.setNotice(
                "Device model prepared. Use Review on device to verify actual inference.",
              );
            })
          }
        />
      )}
      {w.relationDialog && (
        <RelationDialog
          fields={w.selectedFields}
          entries={w.incident.entries
            .filter((e) => w.selected.includes(e.id))
            .map((e) => e.id)}
          close={() => w.setRelationDialog(false)}
          add={(relation) => {
            w.setIncident((current) => ({
              ...current,
              relations: [
                ...current.relations,
                {
                  ...relation,
                  id: `C${1 + Math.max(0, ...current.relations.map((r) => Number(r.id.slice(1)) || 0))}`,
                },
              ],
            }));
            w.setRelationDialog(false);
          }}
        />
      )}
    </div>
  );
}

function Evidence({ w }: { w: Workbench }) {
  const check = w.packet.checks[0];
  const shared = new Map(
    w.packet.entries.flatMap((e) => e.fields).map((f) => [f.id, f]),
  );
  return (
    <div className="evidence-layout">
      <aside className="request-column">
        <div className="section-heading">
          <h2>Requests</h2>
          <span>{w.selected.length} selected</span>
        </div>
        <p className="section-help">
          Include only the sequence needed to understand the incident.
        </p>
        <div className="requests">
          {w.incident.entries.map((entry) => (
            <div
              key={entry.id}
              className={`request ${w.active === entry.id ? "selected" : ""}`}
            >
              <input
                type="checkbox"
                checked={w.selected.includes(entry.id)}
                aria-label={`Include ${entry.id}`}
                disabled={!!w.opened || !!w.busy}
                onChange={(event) =>
                  w.setSelected((current) =>
                    event.target.checked
                      ? [...current, entry.id]
                      : current.filter((id) => id !== entry.id),
                  )
                }
              />
              <button onClick={() => w.setActive(entry.id)}>
                <span className="request-meta">
                  <code>{entry.id}</code>
                  <b>{entry.method}</b>
                  <span
                    className={`http-status ${entry.status >= 400 ? "failed" : ""}`}
                  >
                    {entry.status}
                  </span>
                </span>
                <span className="request-route">{w.route(entry, false)}</span>
                <small>
                  +{entry.time} ms · {Math.round(entry.duration)} ms duration
                </small>
              </button>
            </div>
          ))}
        </div>
        <a className="quiet-link" href="#guide">
          <HelpCircle size={14} />
          What is a HAR file?
        </a>
      </aside>
      <div className="evidence-main">
        <section className="comparison-panel">
          <div className="section-heading">
            <div>
              <p className="label">THE IMPORTANT PART</p>
              <h2>
                {w.incident.synthetic && w.incident.title.includes("workspace")
                  ? "A response from the wrong workspace."
                  : "Keep the relationship that matters."}
              </h2>
            </div>
            <span className={`check-badge ${check?.state || "unchecked"}`}>
              {check?.state === "preserved" ? (
                <CheckCircle2 size={15} />
              ) : (
                <AlertCircle size={15} />
              )}{" "}
              {check?.state === "preserved"
                ? "Evidence preserved"
                : check?.state === "lost"
                  ? "Evidence lost"
                  : "Check needed"}
            </span>
          </div>
          <p className="comparison-explainer">
            {w.opened
              ? "These are shared values. The original capture is absent, so preservation cannot be reverified."
              : w.incident.synthetic && w.incident.title.includes("workspace")
                ? "The request asks for one workspace, but the response belongs to another. In this example, those IDs should match."
                : "Choose the fields that matter, then check whether privacy changes preserve their relationship."}
          </p>
          {check ? (
            <Comparison w={w} check={check} />
          ) : (
            <div className="no-comparison">
              <p>
                No relationship confirmed yet. Open the field inspector and
                choose what you need to preserve.
              </p>
              <button
                className="button secondary"
                disabled={!!w.opened || !w.selectedFields.length}
                onClick={() => w.setRelationDialog(true)}
              >
                <Plus size={16} />
                Add a relationship
              </button>
            </div>
          )}
          <div className="comparison-footer">
            <p>
              <LockKeyhole size={14} />
              Selected identities can be hidden while their relationship stays
              inspectable.
            </p>
            <button
              className="button primary"
              onClick={() => w.setTab("privacy")}
            >
              Review sharing
            </button>
          </div>
        </section>
        {w.packet.checks.length > 1 && (
          <div className="additional-checks">
            {w.packet.checks.slice(1).map((c) => (
              <div key={c.id}>
                <span className={`check-badge ${c.state}`}>{c.state}</span>
                <p>{c.label}</p>
              </div>
            ))}
          </div>
        )}
        <div className="evidence-tools">
          <button
            className="quiet-link"
            disabled={!!w.opened || !w.selectedFields.length}
            onClick={() => w.setRelationDialog(true)}
          >
            <Plus size={15} />
            Add a relationship
          </button>
          {w.incident.synthetic && !w.opened && (
            <label className="failure-switch">
              <input
                type="checkbox"
                checked={w.collapsed}
                onChange={(event) => w.setCollapsed(event.target.checked)}
              />
              <span>
                Try collapsing aliases
                <small>See how one placeholder can erase the mismatch.</small>
              </span>
            </label>
          )}
        </div>
        {w.packet.checks.length > 0 && !w.opened && (
          <details className="advanced">
            <summary>Manage confirmed checks</summary>
            {w.packet.checks.map((c) => (
              <div className="managed-check" key={c.id}>
                <span>{c.label}</span>
                <button
                  className="quiet-link"
                  onClick={() =>
                    w.setIncident((current) => ({
                      ...current,
                      relations: current.relations.filter((r) => r.id !== c.id),
                    }))
                  }
                >
                  Remove check
                </button>
              </div>
            ))}
          </details>
        )}
        <details className="field-inspector" open={!w.incident.synthetic}>
          <summary>
            <Code2 size={17} />
            <strong>Field inspector</strong>
            <code>{w.entry.id}</code>
            <small>Original and shared values, side by side</small>
          </summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Original · stays here</th>
                  <th>Shared evidence</th>
                </tr>
              </thead>
              <tbody>
                {w.entry.fields.map((field) => (
                  <tr key={field.id}>
                    <th scope="row">
                      <code>{field.path}</code>
                      <small>{field.id}</small>
                    </th>
                    <td className="value">
                      {w.opened ? "Original unavailable" : shorten(field.value)}
                    </td>
                    <td
                      className={
                        shared.has(field.id) ? "value" : "removed-value"
                      }
                    >
                      {shared.has(field.id)
                        ? shorten(shared.get(field.id)!.value)
                        : "Not included"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {w.entry.warnings.length > 0 && (
            <div className="inline-warning">
              <AlertCircle size={16} />
              <span>{w.entry.warnings.join(" ")}</span>
            </div>
          )}
        </details>
      </div>
    </div>
  );
}

function Comparison({ w, check }: { w: Workbench; check: EvidenceCheck }) {
  const originals = new Map(w.fields.map((f) => [f.id, f.value]));
  const shared = new Map(
    w.packet.entries.flatMap((e) => e.fields).map((f) => [f.id, f.value]),
  );
  const mismatch = check.kind === "equal" && check.sourceFact === false;
  return (
    <div>
      <div className="comparison-values">
        {[check.left, check.right].filter(Boolean).map((id, index) => (
          <div key={id} className="comparison-value">
            <span>
              {w.incident.synthetic && w.incident.title.includes("workspace")
                ? index === 0
                  ? "REQUESTED WORKSPACE"
                  : "RETURNED WORKSPACE"
                : index === 0
                  ? "FIRST FIELD"
                  : "COMPARED FIELD"}
            </span>
            <code className="original-identifier">
              {check.sourceFact === null
                ? "Original unavailable"
                : shorten(originals.get(id!), 50)}
            </code>
            <div>
              <LockKeyhole size={14} />
              <strong>
                {shared.has(id!)
                  ? shorten(shared.get(id!), 50)
                  : "Not included"}
              </strong>
            </div>
            <small>{w.fields.find((f) => f.id === id)?.path || id}</small>
          </div>
        ))}
      </div>
      <div className={`comparison-result ${check.state}`}>
        <span>
          {check.state === "preserved" ? (
            <CheckCircle2 size={21} />
          ) : (
            <AlertCircle size={21} />
          )}
        </span>
        <div>
          <strong>
            {check.state === "preserved"
              ? mismatch
                ? "The mismatch is still visible."
                : "The selected fact is still visible."
              : check.state === "lost"
                ? "This privacy change hides or changes the evidence."
                : "There is not enough source evidence to check this."}
          </strong>
          <p>
            {check.state === "preserved"
              ? "The selected relationship has the same truth value before and after the change."
              : check.detail}
          </p>
        </div>
      </div>
    </div>
  );
}

function Privacy({ w }: { w: Workbench }) {
  const shared = new Map(
    w.packet.entries.flatMap((e) => e.fields).map((f) => [f.id, f]),
  );
  return (
    <div className="privacy-layout">
      <section className="review-panel">
        <div className="section-heading">
          <div>
            <h2>Choose what can be shared.</h2>
            <p className="section-help">
              Credentials are locked to Remove. Aliases keep matching identities
              consistent.
            </p>
          </div>
        </div>
        <div className="review-filters">
          <label className="search">
            <Search size={16} />
            <input
              value={w.query}
              onChange={(event) => w.setQuery(event.target.value)}
              placeholder="Search fields or values"
              aria-label="Search review fields"
            />
          </label>
          <select
            aria-label="Filter review fields"
            value={w.filter}
            onChange={(event) => w.setFilter(event.target.value)}
          >
            <option value="all">All fields</option>
            <option value="remove">Removed</option>
            <option value="alias">Aliased</option>
            <option value="keep">Kept</option>
            <option value="suggested">Device suggestions</option>
          </select>
        </div>
        <div className="table-scroll">
          <table className="privacy-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Original value</th>
                <th>Shared value</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {w.relevantFields
                .slice(w.reviewPage * 40, (w.reviewPage + 1) * 40)
                .map((field) => (
                  <tr
                    key={field.id}
                    className={
                      w.suggestions.includes(field.id) ? "suggested" : ""
                    }
                  >
                    <th scope="row">
                      <code>{field.path}</code>
                      <small>
                        {field.id}
                        {field.complete === false ? " · truncated" : ""}
                      </small>
                      {w.suggestions.includes(field.id) && (
                        <small>Device suggestion</small>
                      )}
                    </th>
                    <td className="value">{shorten(field.value, 110)}</td>
                    <td
                      className={
                        shared.has(field.id) ? "value" : "removed-value"
                      }
                    >
                      {shared.has(field.id)
                        ? shorten(shared.get(field.id)!.value, 110)
                        : "Removed"}
                    </td>
                    <td>
                      <select
                        aria-label={`Sharing decision for ${field.id}`}
                        value={fieldAction(field, w.actions)}
                        disabled={
                          field.category === "credential" ||
                          !!w.opened ||
                          !!w.busy
                        }
                        onChange={(event) =>
                          w.changeAction(
                            field,
                            event.target.value as "keep" | "alias" | "remove",
                          )
                        }
                      >
                        <option value="remove">Remove</option>
                        <option value="alias">Alias</option>
                        <option value="keep">Keep</option>
                      </select>
                      {field.category === "credential" && (
                        <small className="locked">
                          <LockKeyhole size={11} />
                          Locked
                        </small>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!w.relevantFields.length && (
            <p className="empty">
              No matching fields. Device suggestions appear only after a
              successful local review.
            </p>
          )}
        </div>
        {w.relevantFields.length > 40 && (
          <div className="pagination">
            <button
              className="button secondary"
              disabled={w.reviewPage === 0}
              onClick={() => w.setReviewPage((p) => p - 1)}
            >
              Previous
            </button>
            <span>
              {w.reviewPage * 40 + 1}–
              {Math.min((w.reviewPage + 1) * 40, w.relevantFields.length)} of{" "}
              {w.relevantFields.length}
            </span>
            <button
              className="button secondary"
              disabled={(w.reviewPage + 1) * 40 >= w.relevantFields.length}
              onClick={() => w.setReviewPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
        <div className="device-review">
          <div>
            <Cpu size={20} />
            <div>
              <strong>Optional private AI review</strong>
              <p>
                {w.availability === "available"
                  ? "The local model can suggest sensitive context. You choose what to remove."
                  : "Manual review works here. Local AI needs a supported device and downloaded model."}
              </p>
              <small>
                Device model: {w.availability}. No private-content cloud
                fallback.
              </small>
            </div>
          </div>
          <button
            className="button secondary"
            disabled={!!w.busy || !!w.opened}
            onClick={() =>
              void w.run("Reviewing on device", async () => {
                const revision = w.packet;
                const result = await privateReview(
                  w.incident,
                  w.selected,
                  w.config,
                );
                if (!w.stale(revision)) {
                  w.setSuggestions(result.ids);
                  w.setAvailability("available");
                  w.setFilter("suggested");
                  w.setNotice(
                    `${result.ids.length} suggestions from ${result.reviewed}/${result.total} fields. Actual source: ${result.source}. Review suggestions and remaining fields.`,
                  );
                }
              })
            }
          >
            Review on device
          </button>
        </div>
      </section>
      <aside className="approval-panel">
        <p className="label">BEFORE ANYTHING LEAVES</p>
        <h2>Review the exact evidence.</h2>
        <p>
          Only this approved revision can be used for cloud analysis or export.
        </p>
        <dl className="packet-facts">
          <div>
            <dt>Selected requests</dt>
            <dd>{w.packet.entries.length}</dd>
          </div>
          <div>
            <dt>Removed fields</dt>
            <dd>{w.packet.removedCount}</dd>
          </div>
          <div>
            <dt>Aliased values</dt>
            <dd>{w.packet.aliasedCount}</dd>
          </div>
          <div>
            <dt>Preserved checks</dt>
            <dd>
              {w.preserved} / {w.packet.checks.length}
            </dd>
          </div>
        </dl>
        <details className="packet-preview">
          <summary>
            <Code2 size={16} />
            Inspect exact packet
          </summary>
          <pre>{JSON.stringify(w.packet, null, 2)}</pre>
        </details>
        <details className="revision-details">
          <summary>Revision fingerprint</summary>
          <code>{w.digest}</code>
          <p>
            This identifies the reviewed revision; it does not certify privacy.
          </p>
        </details>
        <label className="review-consent">
          <input
            type="checkbox"
            checked={w.consent}
            onChange={(event) => w.setConsent(event.target.checked)}
          />
          <span>
            I reviewed the shared evidence, including field names and retained
            relationships.
          </span>
        </label>
        <button
          className="button primary full"
          disabled={
            !w.consent || w.lost || !w.packet.entries.length || !!w.busy
          }
          onClick={() => void w.run("Preparing approved handoff", w.approve)}
        >
          <ShieldCheck size={16} />
          Approve & continue
        </button>
        {w.lost && (
          <p className="inline-error">
            A selected relationship was lost. Restore it before approval.
          </p>
        )}
        <p className="hint">
          Edits reset approval. Aliases do not guarantee anonymity.
        </p>
      </aside>
    </div>
  );
}

function Handoff({ w }: { w: Workbench }) {
  const analyze = (cloud = false) =>
    void w.run("Explaining approved evidence", async () => {
      const revision = w.packet;
      const result = await generateReport(
        revision,
        w.approval,
        w.config,
        cloud,
      );
      if (!w.stale(revision)) w.setReport(result);
    });
  const exportReport = (copy = false) =>
    void w.run(copy ? "Copying handoff" : "Exporting handoff", async () => {
      await validateApproval(w.packet, w.approval);
      if (!w.report || w.report.packetDigest !== (await digestPacket(w.packet)))
        throw new Error("Prepare a report for this revision first.");
      const text = markdown(w.packet, w.report);
      if (copy) {
        await navigator.clipboard.writeText(text);
        w.setNotice("Report copied.");
      } else w.download("tracefold-handoff.md", text, "text/markdown");
    });
  return (
    <div className="report-layout">
      <section className="report-paper">
        {w.report ? (
          <>
            <div className="report-meta">
              <span>
                {w.packet.synthetic ? "SYNTHETIC EXAMPLE" : "REVIEWED INCIDENT"}
              </span>
              <span className="generator">
                {w.report.source === "DETERMINISTIC"
                  ? "Local report · no model used"
                  : w.report.source === "ON_DEVICE"
                    ? "On-device Gemini"
                    : "Cloud Gemini"}
                <code>{w.report.source}</code>
              </span>
            </div>
            <h2>{w.report.title}</h2>
            <p className="report-intro">
              Observed facts stay separate from possible explanations. Open a
              reference to inspect the shared evidence.
            </p>
            <ReportFindings
              title="Observed evidence"
              findings={w.report.observations}
              inspect={(id) => {
                w.setActive(id.split(":")[0]);
                w.setTab("evidence");
              }}
            />
            <ReportFindings
              title="Unconfirmed hypotheses"
              findings={w.report.hypotheses}
              inspect={(id) => {
                w.setActive(id.split(":")[0]);
                w.setTab("evidence");
              }}
            />
            <section className="report-section">
              <h3>Missing information</h3>
              <ul>
                {w.report.missing.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
            <section className="report-section">
              <h3>Next checks</h3>
              <ol>
                {w.report.nextChecks.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ol>
            </section>
          </>
        ) : (
          <div className="report-empty">
            <FileText size={34} />
            <h2>Start with an approved review.</h2>
            <p>
              Review what will be shared, then approve the revision. A useful
              local handoff is prepared automatically.
            </p>
            <button
              className="button primary"
              onClick={() => w.setTab("privacy")}
            >
              Review sharing
            </button>
          </div>
        )}
      </section>
      <aside className="report-tools">
        <section>
          <p className="label">OPTIONAL AI EXPLANATION</p>
          <h2>Ask about the approved evidence.</h2>
          <p>
            Gemini can suggest hypotheses and next checks. The original capture
            is not supplied to this step.
          </p>
          <button
            className="button primary full"
            disabled={!w.approval || !configured(w.config) || !!w.busy}
            onClick={() => analyze()}
          >
            <Sparkles size={16} />
            Explain approved evidence
          </button>
          <small>
            Uses the device model when available; otherwise the approved
            evidence goes to cloud.
          </small>
          <button
            className="quiet-link"
            disabled={!w.approval || !configured(w.config) || !!w.busy}
            onClick={() => analyze(true)}
          >
            Use cloud only
          </button>
          {!w.approval && (
            <p className="inline-warning">
              Approve the current revision first.
            </p>
          )}
          {!configured(w.config) && (
            <button
              className="quiet-link"
              onClick={() => w.setConnections(true)}
            >
              Configure Firebase
            </button>
          )}
        </section>
        <section className="export-tools">
          <p className="label">YOUR HANDOFF</p>
          <h2>Take the result with you.</h2>
          <button
            className="button primary full"
            disabled={!w.approval || !w.report || !!w.busy}
            onClick={() => exportReport()}
          >
            <ArrowDownToLine size={16} />
            Download report
          </button>
          <button
            className="button secondary full"
            disabled={!w.approval || !!w.busy}
            onClick={() =>
              void w.run("Exporting evidence", async () => {
                await validateApproval(w.packet, w.approval);
                w.download(
                  "tracefold-evidence.json",
                  JSON.stringify(w.packet, null, 2),
                );
              })
            }
          >
            <FileJson size={16} />
            Download evidence JSON
          </button>
          <button
            className="quiet-link"
            disabled={!w.approval || !w.report}
            onClick={() => exportReport(true)}
          >
            <Copy size={14} />
            Copy report
          </button>
          <p className="hint">
            JSON can be reopened here. Exports omit the original capture and
            alias mapping.
          </p>
        </section>
      </aside>
    </div>
  );
}

function ReportFindings({
  title,
  findings,
  inspect,
}: {
  title: string;
  findings: Report["observations"];
  inspect: (id: string) => void;
}) {
  return (
    <section className="report-section">
      <h3>{title}</h3>
      {findings.length ? (
        findings.map((finding, index) => (
          <div className="finding" key={index}>
            <p>{finding.text}</p>
            <div className="references">
              {finding.refs.map((ref) => (
                <button key={ref} onClick={() => inspect(ref)}>
                  {ref}
                </button>
              ))}
            </div>
          </div>
        ))
      ) : (
        <p className="muted">
          None added. A local report does not speculate about the cause.
        </p>
      )}
    </section>
  );
}

function Guide({
  begin,
  importFile,
}: {
  begin: () => void;
  importFile: () => void;
}) {
  return (
    <div className="reading-page">
      <p className="label">A TWO-MINUTE START</p>
      <h1>
        From private capture
        <br />
        to useful bug report.
      </h1>
      <p className="reading-lead">
        A HAR file records a browser’s network requests and responses. It can
        contain evidence of a bug alongside credentials, personal data and
        confidential text.
      </p>
      <div className="guide-actions">
        <button className="button primary" onClick={begin}>
          Try the example
        </button>
        <button className="button secondary" onClick={importFile}>
          <Upload size={16} />
          Import your HAR
        </button>
      </div>
      <div className="guide-steps">
        <section>
          <span>1</span>
          <div>
            <h2>Select the useful evidence.</h2>
            <p>
              In the workspace example, the requested and returned workspaces
              differ. Look at that comparison first. For your own capture,
              select relevant requests and confirm the field relationship that
              matters.
            </p>
          </div>
        </section>
        <section>
          <span>2</span>
          <div>
            <h2>Review what can be shared.</h2>
            <p>
              Remove credentials and private text. Use aliases where identities
              need to stay distinguishable. Open the exact packet, review it,
              then choose Approve & continue.
            </p>
          </div>
        </section>
        <section>
          <span>3</span>
          <div>
            <h2>Explain, inspect and export.</h2>
            <p>
              A local report is ready immediately. Optionally ask Gemini about
              the approved evidence. Inspect references, treat hypotheses as
              unconfirmed, and download Markdown or JSON.
            </p>
          </div>
        </section>
      </div>
      <section className="guide-note">
        <h2>Try changing the evidence.</h2>
        <p>
          Turn on Try collapsing aliases in the example. One placeholder can
          hide the mismatch. Turn it off to restore it. Consistent aliases are
          established prior art; TraceFold makes the selected evidence check
          explicit.
        </p>
      </section>
      <details className="advanced">
        <summary>How do I export my own HAR?</summary>
        <p>
          Open Chrome Developer Tools, choose Network, reproduce an issue in an
          application you are authorized to inspect, and export the selected
          requests as HAR. Start with Chrome’s sanitized export. Response bodies
          can still contain private information, so review the capture before
          sharing.
        </p>
      </details>
      <details className="advanced">
        <summary>What stays private, and what uses AI?</summary>
        <p>
          Parsing, privacy decisions and evidence checks run in this browser.
          Optional contextual AI uses device-only inference. Only approved
          report evidence can go to cloud. Hosting, App Check and model setup
          still exchange normal service metadata.
        </p>
      </details>
    </div>
  );
}

function Project({ availability }: { availability: string }) {
  return (
    <div className="reading-page project-page">
      <p className="label">FOR REVIEWERS & DEVELOPERS</p>
      <h1>
        A smaller capture.
        <br />
        An inspectable handoff.
      </h1>
      <p className="reading-lead">
        TraceFold helps a developer prepare private network evidence for another
        person or AI service while checking whether selected diagnostic
        relationships survive.
      </p>
      <div className="guide-actions">
        <a
          className="button primary"
          href={repo}
          target="_blank"
          rel="noreferrer"
        >
          <Github size={17} />
          Read the source
        </a>
        <a
          className="button secondary"
          href={`${repo}/blob/main/docs/VERIFICATION.md`}
          target="_blank"
          rel="noreferrer"
        >
          Executed checks & limits
        </a>
      </div>
      <section>
        <h2>Where Firebase is used</h2>
        <dl className="technical-list">
          <div>
            <dt>Private contextual review</dt>
            <dd>
              Firebase AI Logic <code>ONLY_ON_DEVICE</code>. The user reviews
              suggestions. Private content has no cloud fallback.
            </dd>
          </div>
          <div>
            <dt>Approved explanation</dt>
            <dd>
              <code>PREFER_ON_DEVICE</code> or explicit cloud mode on the
              approved packet. Inference source is read from the actual SDK
              response.
            </dd>
          </div>
          <div>
            <dt>Request protection</dt>
            <dd>
              App Check with reCAPTCHA Enterprise. Production token exchange and
              model calls have passed; a request without an App Check token was
              rejected.
            </dd>
          </div>
          <div>
            <dt>This browser</dt>
            <dd>
              Local model status: <strong>{availability}</strong>. Availability
              alone is not proof that inference ran.
            </dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>What the evidence check means</h2>
        <p>
          Preserved means a selected relationship kept its truth value. It does
          not prove root cause, complete privacy, authorization or API
          correctness. Imported evidence cannot be recertified against a missing
          source.
        </p>
      </section>
      <section>
        <h2>What has actually been evaluated</h2>
        <p>
          Real device-only review passed on Chrome 158 using Firebase AI Logic:
          12 fields reviewed, four suggestions accepted, actual SDK source
          <code> ON_DEVICE</code>. This ran on a free hosted computer; support
          on your own device can differ.{" "}
          <a
            href="https://github.com/kathir-iTech/TraceFold/actions/runs/46038028025/attempts/2"
            target="_blank"
            rel="noreferrer"
          >
            View the recorded run
          </a>
          .
        </p>
        <p>
          The repository includes core tests, browser and production integration
          records, and a 24-case controlled comparison. The consistent-alias
          baseline ties on retained values. No independent user study or
          universal superiority is claimed.
        </p>
        <a
          className="quiet-link"
          href={`${repo}/tree/main/evaluation`}
          target="_blank"
          rel="noreferrer"
        >
          Inspect case-level results
        </a>
      </section>
      <section>
        <h2>Run it yourself</h2>
        <p>
          The hosted workbench needs no account. Source, licensed assets, setup
          and an owned synthetic HTTP test app are included.
        </p>
        <pre className="command-block">
          git clone {repo}.git{"\n"}cd TraceFold{"\n"}npm ci{"\n"}npm run dev
        </pre>
      </section>
      <footer className="project-footer">
        <a
          href="https://firebasehybridaihackathon.devpost.com/"
          target="_blank"
          rel="noreferrer"
        >
          Built for #BuildHybridAI 2026
        </a>
        <span>Apache-2.0 · English · Web</span>
      </footer>
    </div>
  );
}
