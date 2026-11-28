import { parseHar } from "./core/har";
import type { Incident } from "./core/types";
export type ExampleName = "workspace" | "retry" | "missing";
export const exampleDetails: Record<
  ExampleName,
  { name: string; subtitle: string }
> = {
  workspace: {
    name: "Wrong workspace response",
    subtitle: "A request and response disagree about workspace identity.",
  },
  retry: {
    name: "Duplicate checkout",
    subtitle: "A retried payment returns a different transaction identity.",
  },
  missing: {
    name: "Incomplete evidence",
    subtitle: "A failed request has no captured response body.",
  },
};
export function fixtureHar(kind: ExampleName = "workspace", variant = 0) {
  const base = Date.UTC(2026, 10, 18, 10, 0, variant);
  const workspace = `ws-private-${variant + 41}`;
  const other = `ws-private-${variant + 92}`;
  const headers = [
    { name: "Authorization", value: `Bearer TF_SECRET_${variant}_never_share` },
    { name: "Cookie", value: `session=TF_COOKIE_${variant}` },
  ];
  const entry = (
    i: number,
    path: string,
    data: unknown,
    status = 200,
    method = "GET",
    post?: unknown,
  ) => ({
    startedDateTime: new Date(base + i * 250).toISOString(),
    time: 48 + i * 33,
    request: {
      method,
      url: `https://customer-internal.example/api/v1/${path}`,
      httpVersion: "HTTP/2",
      headers,
      cookies: [],
      queryString: [],
      headersSize: -1,
      bodySize: -1,
      ...(post
        ? {
            postData: {
              mimeType: "application/json",
              text: JSON.stringify(post),
            },
          }
        : {}),
    },
    response: {
      status,
      statusText: status < 400 ? "OK" : "Failure",
      httpVersion: "HTTP/2",
      headers: [{ name: "content-type", value: "application/json" }],
      cookies: [],
      content: {
        size: 200,
        mimeType: "application/json",
        ...(data !== undefined ? { text: JSON.stringify(data) } : {}),
      },
      redirectURL: "",
      headersSize: -1,
      bodySize: -1,
    },
    cache: {},
    timings: { send: 1, wait: 40, receive: 7 },
  });
  const entries =
    kind === "workspace"
      ? [
          entry(0, `workspaces/${workspace}/documents`, {
            workspaceId: other,
            documentId: `doc-private-${variant}`,
            title: "Confidential acquisition strategy",
            ownerEmail: `person${variant}@private.example`,
            count: 1,
          }),
          entry(1, `workspaces/${workspace}/profile`, {
            workspaceId: workspace,
            userId: `customer-${variant}`,
            name: "Private customer",
            active: true,
          }),
        ]
      : kind === "retry"
        ? [
            entry(
              0,
              "payments",
              {
                transactionId: `pay-private-${variant}`,
                amount: 299,
                status: "created",
              },
              201,
              "POST",
              {
                idempotencyKey: `idem-private-${variant}`,
                customerId: `customer-${variant}`,
                note: "Private purchase note",
              },
            ),
            entry(
              1,
              "payments",
              {
                transactionId: `pay-private-${variant + 99}`,
                amount: 299,
                status: "created",
              },
              201,
              "POST",
              {
                idempotencyKey: `idem-private-${variant}`,
                customerId: `customer-${variant}`,
                note: "Private purchase note",
              },
            ),
          ]
        : [
            entry(0, "documents", undefined, 503),
            entry(1, "health", { ready: true }),
          ];
  return {
    log: {
      version: "1.2",
      creator: { name: "TraceFold controlled fixture", version: "1" },
      entries,
    },
  };
}
export function exampleIncident(
  kind: ExampleName = "workspace",
  variant = 0,
): Incident {
  const incident = parseHar(JSON.stringify(fixtureHar(kind, variant)));
  incident.synthetic = true;
  incident.title = exampleDetails[kind].name;
  const find = (entry: number, path: string) =>
    incident.entries[entry].fields.find((f) => f.path === path)?.id ||
    `${incident.entries[entry].id}:missing`;
  if (kind === "workspace")
    incident.relations = [
      {
        id: "C1",
        label:
          "Requested workspace equals returned workspace (declared example contract)",
        kind: "equal",
        left: find(0, "request.path[3]"),
        right: find(0, "response.body.workspaceId"),
      },
    ];
  if (kind === "retry")
    incident.relations = [
      {
        id: "C1",
        label: "The two attempts use the same idempotency key",
        kind: "equal",
        left: find(0, "request.body.idempotencyKey"),
        right: find(1, "request.body.idempotencyKey"),
      },
      {
        id: "C2",
        label:
          "The two responses return the same transaction (declared example contract)",
        kind: "equal",
        left: find(0, "response.body.transactionId"),
        right: find(1, "response.body.transactionId"),
      },
    ];
  if (kind === "missing")
    incident.relations = [
      {
        id: "C1",
        label: "Response includes an error code",
        kind: "present",
        left: find(0, "response.body.errorCode"),
      },
    ];
  return incident;
}
