import type { Category, Field, Incident, TraceEntry } from "./types";
export const MAX_BYTES = 20 * 1024 * 1024;
const MAX_FIELDS = 12000;
const MAX_ENTRIES = 600;
const credential =
  /authorization|cookie|password|passwd|secret|api.?key|access.?token|refresh.?token|session.?id|bearer|csrf|jwt|(^|[._-])token($|[._-])/i;
const identity =
  /(^id$|[_-]id$|Id$|email|phone|address|user|tenant|workspace|account|customer|organization|document.?id|idempotency)/i;
const context =
  /name|title|note|message|comment|description|text|content|body|query/i;
const staticSegments = new Set([
  "api",
  "v1",
  "v2",
  "v3",
  "workspaces",
  "workspace",
  "tenants",
  "accounts",
  "users",
  "documents",
  "docs",
  "orders",
  "items",
  "checkout",
  "payments",
  "retry",
  "session",
  "auth",
  "login",
  "profile",
  "me",
  "health",
  "projects",
  "search",
  "tasks",
  "events",
  "organizations",
]);
const namespaceFor = (key: string): string =>
  /workspace|tenant|organization/i.test(key)
    ? "workspace"
    : /user|customer|account/i.test(key)
      ? "user"
      : /document|doc/i.test(key)
        ? "document"
        : /email/i.test(key)
          ? "email"
          : "identifier";
const safeKey = (key: string) =>
  /[\w.-]{1,70}/.test(key) && /^[\w.-]+$/.test(key) ? key : "[nonstandard-key]";
export function classify(
  key: string,
  value: unknown,
): { category: Category; reason: string; namespace: string } {
  if (
    credential.test(key) ||
    (typeof value === "string" &&
      /^(Bearer\s|eyJ[A-Za-z0-9_-]+\.|(?:sk-|ghp_|github_pat_)[A-Za-z0-9])/i.test(
        value,
      ))
  )
    return {
      category: "credential",
      reason: "Credential-bearing field. Always removed from shared content.",
      namespace: "secret",
    };
  if (
    identity.test(key) ||
    (typeof value === "string" && /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/.test(value))
  )
    return {
      category: "identity",
      reason: "Identifier or personal information; consistent alias proposed.",
      namespace: namespaceFor(key),
    };
  if (context.test(key) || (typeof value === "string" && value.length > 32))
    return {
      category: "context",
      reason: "Free text may contain private context. Removed until reviewed.",
      namespace: "context",
    };
  return {
    category: "public",
    reason: "No sensitive pattern detected. Review before sharing.",
    namespace: "value",
  };
}
export function parseHar(text: string): Incident {
  if (new TextEncoder().encode(text).length > MAX_BYTES)
    throw new Error(
      "This capture exceeds the 20 MB limit. Export a smaller request selection.",
    );
  let root: any;
  try {
    root = JSON.parse(text);
  } catch {
    throw new Error(
      "This file is not valid JSON. Choose an HTTP Archive (.har) file.",
    );
  }
  if (!root || !Array.isArray(root.log?.entries))
    throw new Error(
      "No HAR log.entries array found. Choose a browser HAR export.",
    );
  if (!root.log.entries.length)
    throw new Error("This HAR contains no requests.");
  if (root.log.entries.length > MAX_ENTRIES)
    throw new Error(
      "More than 600 requests. Filter the network panel and export a smaller capture.",
    );
  let fieldCount = 0;
  const entries: TraceEntry[] = root.log.entries.map(
    (e: any, index: number) => {
      if (
        !e ||
        typeof e.request?.url !== "string" ||
        !Number.isFinite(e.response?.status)
      )
        throw new Error(
          `Request ${index + 1} is missing a URL or finite response status.`,
        );
      const id = `R${String(index + 1).padStart(3, "0")}`;
      const fields: Field[] = [];
      const warnings: string[] = [];
      const add = (
        path: string,
        value: unknown,
        key: string,
        override?: Partial<Field>,
      ) => {
        if (value === null || value === undefined) return;
        if (
          typeof value !== "string" &&
          typeof value !== "number" &&
          typeof value !== "boolean"
        )
          return;
        if (++fieldCount > MAX_FIELDS)
          throw new Error(
            "Too many fields in this capture. Export a smaller selection.",
          );
        const info = classify(credential.test(path) ? path : key, value);
        if (typeof value === "number" && !Number.isFinite(value)) {
          warnings.push("A non-finite numeric value was omitted.");
          return;
        }
        const action =
          info.category === "identity"
            ? "alias"
            : info.category === "public"
              ? "keep"
              : "remove";
        const truncated = typeof value === "string" && value.length > 8000;
        if (truncated)
          warnings.push(
            "A long value was truncated during inspection; full evidence is unavailable.",
          );
        fields.push({
          id: `${id}:F${fields.length + 1}`,
          entryId: id,
          path,
          value: truncated ? value.slice(0, 8000) : value,
          action,
          ...info,
          ...override,
          ...(truncated ? { complete: false } : {}),
        });
      };
      let url: URL;
      try {
        url = new URL(e.request.url);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        throw new Error(`Request ${index + 1} has an unsupported URL.`);
      }
      add("request.host", url.hostname, "host", {
        category: "identity",
        action: "alias",
        namespace: "host",
        reason: "Host identity kept local; share an alias.",
      });
      let previous = "";
      url.pathname
        .split("/")
        .filter(Boolean)
        .forEach((segment, i) => {
          let decoded = segment;
          try {
            decoded = decodeURIComponent(segment);
          } catch {
            warnings.push("A URL segment could not be decoded.");
          }
          const isStatic = staticSegments.has(decoded.toLowerCase());
          add(`request.path[${i}]`, decoded, previous, {
            category: isStatic ? "public" : "identity",
            action: isStatic ? "keep" : "alias",
            namespace: namespaceFor(previous),
            reason: isStatic
              ? "Known route segment; review if confidential."
              : "Variable route segment; consistent alias proposed.",
          });
          previous = decoded;
        });
      // Query names can contain private data, so keys are not copied into shared paths.
      let qi = 0;
      url.searchParams.forEach((v, k) =>
        add(`request.query[${qi++}]`, v, k, {
          action: "remove",
          reason: "Query value excluded by default.",
        }),
      );
      const headers = (list: any, side: string) => {
        if (!Array.isArray(list)) return;
        list.slice(0, 200).forEach((h: any, i: number) => {
          if (typeof h?.value === "string")
            add(`${side}.headers[${i}]`, h.value, String(h.name), {
              action: "remove",
              reason: "Header values excluded from shared content.",
            });
        });
      };
      headers(e.request.headers, "request");
      headers(e.response.headers, "response");
      const flatten = (obj: unknown, path: string, depth = 0) => {
        if (depth > 8) {
          warnings.push("Nested content beyond eight levels omitted.");
          return;
        }
        if (obj && typeof obj === "object") {
          if (Array.isArray(obj)) {
            if (obj.length > 150)
              warnings.push("Array truncated to 150 items.");
            obj
              .slice(0, 150)
              .forEach((v, i) => flatten(v, `${path}[${i}]`, depth + 1));
          } else {
            const pairs = Object.entries(obj);
            if (pairs.length > 200)
              warnings.push("Object truncated to 200 fields.");
            pairs
              .slice(0, 200)
              .forEach(([k, v]) =>
                flatten(v, `${path}.${safeKey(k)}`, depth + 1),
              );
          }
        } else add(path, obj, path.split(".").at(-1) || "value");
      };
      const body = (content: any, path: string, isRequest = false) => {
        if (
          !content ||
          typeof content.text !== "string" ||
          !content.text.length
        ) {
          if (!isRequest)
            warnings.push(
              "Response body missing; a capture may omit response content.",
            );
          return;
        }
        if (content.encoding === "base64") {
          warnings.push("Base64 body omitted; decode and review separately.");
          return;
        }
        const mime = String(content.mimeType || "");
        if (mime.includes("json") || /^[\s]*[\[{]/.test(content.text)) {
          try {
            flatten(JSON.parse(content.text), path);
          } catch {
            warnings.push("JSON body could not be parsed.");
            add(`${path}.unparsed`, content.text, "body", {
              action: "remove",
              category: "context",
            });
          }
        } else {
          warnings.push("Non-JSON body excluded by default.");
          add(`${path}.text`, content.text, "body", {
            action: "remove",
            category: "context",
          });
        }
      };
      body(e.request.postData, "request.body", true);
      body(e.response.content, "response.body");
      const ms = Date.parse(e.startedDateTime);
      if (!Number.isFinite(ms))
        warnings.push(
          "Request timestamp missing or invalid. Capture order is displayed; temporal relationships cannot be checked.",
        );
      return {
        id,
        method: /^[A-Z]{1,12}$/.test(e.request.method)
          ? e.request.method
          : "UNKNOWN",
        status: e.response.status,
        time: Number.isFinite(ms) ? ms : index,
        timeValid: Number.isFinite(ms),
        duration: Math.max(0, Number(e.time) || 0),
        fields,
        warnings: [...new Set(warnings)],
      };
    },
  );
  const first = Math.min(...entries.map((e) => e.time));
  entries.forEach((e) => (e.time -= first));
  return {
    title: "Reviewed network incident",
    entries,
    relations: [],
    warnings: [
      "Only selected fields and confirmed relationships are checked. Review field names as well as values before sharing.",
    ],
    synthetic: false,
  };
}
