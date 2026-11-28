import { useState } from "react";
import { Settings2, Cpu, X, Network } from "lucide-react";
import { configured, type AIConfig } from "./ai";
import type { Field, Relation } from "./core/types";
export function Connections({
  config,
  save,
  close,
  availability,
  prepare,
}: {
  config: AIConfig;
  save: (c: AIConfig) => void;
  close: () => void;
  availability: string;
  prepare: () => void;
}) {
  const [draft, setDraft] = useState(config);
  const [json, setJson] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="connections-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="modal-close"
          aria-label="Close connections"
          onClick={close}
        >
          <X />
        </button>
        <Settings2 size={26} />
        <h2 id="connections-title">Connections</h2>
        <p>
          The core workbench works locally. Connect a Firebase web app with App
          Check to enable actual AI calls.
        </p>
        <div className="device-capability">
          <Cpu size={22} />
          <div>
            <strong>Chrome on-device model: {availability}</strong>
            <small>
              CPU inference needs supported hardware. Your request must still
              succeed to verify execution.
            </small>
          </div>
        </div>
        <details className="advanced">
          <summary>Developer configuration</summary>
          <label className="form-label">
            Paste public Firebase web configuration JSON
            <textarea
              value={json}
              onChange={(e) => setJson(e.target.value)}
              placeholder={'{"apiKey":"...","projectId":"...","appId":"..."}'}
            />
          </label>
          <button
            className="button small"
            onClick={() => {
              try {
                const p = JSON.parse(json);
                if (
                  typeof p.apiKey !== "string" ||
                  typeof p.projectId !== "string" ||
                  typeof p.appId !== "string"
                )
                  throw new Error();
                setDraft((d) => ({
                  ...d,
                  apiKey: p.apiKey,
                  projectId: p.projectId,
                  appId: p.appId,
                  authDomain:
                    typeof p.authDomain === "string" ? p.authDomain : "",
                }));
                setMessage(
                  "Public web configuration loaded. Add the App Check site key below.",
                );
              } catch {
                setMessage(
                  "Use a JSON object with apiKey, projectId and appId. Never paste a service-account key or access token.",
                );
              }
            }}
          >
            Read configuration
          </button>
          {message && <p role="status">{message}</p>}
          {(["apiKey", "projectId", "appId", "siteKey", "model"] as const).map(
            (k) => (
              <label className="form-label" key={k}>
                {
                  {
                    apiKey: "Firebase public API key",
                    projectId: "Project ID",
                    appId: "Web app ID",
                    siteKey: "reCAPTCHA Enterprise public site key",
                    model: "Cloud model (verify free-tier access)",
                  }[k]
                }
                <input
                  value={draft[k]}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [k]: e.target.value }))
                  }
                />
              </label>
            ),
          )}
          <p className="fine-print">
            Configuration is held for this session. No passwords or
            service-account secrets. App Check must be configured for this
            origin in Firebase.
          </p>
        </details>
        <div className="modal-actions">
          <button
            className="button dark"
            onClick={() => {
              save(draft);
              close();
            }}
          >
            Use configuration
          </button>
          <button
            className="button"
            disabled={!configured(config) || availability === "unavailable"}
            onClick={prepare}
          >
            Prepare device model
          </button>
        </div>
      </section>
    </div>
  );
}
export function RelationDialog({
  fields,
  entries,
  close,
  add,
}: {
  fields: Field[];
  entries: string[];
  close: () => void;
  add: (r: Relation) => void;
}) {
  const options = [
    ...fields.map((f) => ({ id: f.id, label: `${f.id} · ${f.path}` })),
    ...entries.flatMap((id) => [
      { id: `${id}:time`, label: `${id} · request time` },
      { id: `${id}:status`, label: `${id} · response status` },
    ]),
  ];
  const [left, setLeft] = useState(options[0]?.id || "");
  const [right, setRight] = useState(options[1]?.id || "");
  const [kind, setKind] = useState<Relation["kind"]>("equal");
  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="relation-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="modal-close"
          aria-label="Close relationship"
          onClick={close}
        >
          <X />
        </button>
        <Network size={26} />
        <h2 id="relation-title">Confirm a relationship</h2>
        <p>
          Choose the fact that matters to your incident. TraceFold compares its
          truth value before and after sanitization; it does not infer your API
          contract.
        </p>
        <label className="form-label">
          First field
          <select value={left} onChange={(e) => setLeft(e.target.value)}>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-label">
          Relationship
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as Relation["kind"])}
          >
            <option value="equal">Equals</option>
            <option value="different">Differs from</option>
            <option value="before">Is numerically before</option>
            <option value="present">Is present</option>
          </select>
        </label>
        {kind !== "present" && (
          <label className="form-label">
            Second field
            <select value={right} onChange={(e) => setRight(e.target.value)}>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="button dark"
          disabled={!left || (kind !== "present" && !right)}
          onClick={() =>
            add({
              id: `C${Date.now()}`,
              label: `${options.find((o) => o.id === left)?.label} ${kind} ${kind === "present" ? "" : options.find((o) => o.id === right)?.label}`,
              kind,
              left,
              ...(kind !== "present" ? { right } : {}),
            })
          }
        >
          Add confirmed check
        </button>
      </section>
    </div>
  );
}
