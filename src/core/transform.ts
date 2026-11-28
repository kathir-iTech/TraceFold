import type {
  Action,
  Approval,
  Check,
  Field,
  Incident,
  Packet,
  PacketEntry,
  Relation,
} from "./types";
export const allFields = (incident: Incident) =>
  incident.entries.flatMap((e) => e.fields);
export function checkRelation(
  relation: Relation,
  raw: Map<string, unknown>,
  shared: Map<string, unknown>,
): Check {
  const evaluate = (values: Map<string, unknown>): boolean | null => {
    if (
      !values.has(relation.left) ||
      (relation.kind !== "present" &&
        (!relation.right || !values.has(relation.right)))
    )
      return null;
    const a = values.get(relation.left),
      b = values.get(relation.right!);
    if (relation.kind === "present") return true;
    if (relation.kind === "equal") return a === b;
    if (relation.kind === "different") return a !== b;
    return typeof a === "number" && typeof b === "number" ? a < b : null;
  };
  const sourceFact = evaluate(raw),
    sharedFact = evaluate(shared);
  const state =
    sourceFact === null
      ? "unchecked"
      : sharedFact === null
        ? "lost"
        : sourceFact === sharedFact
          ? "preserved"
          : "lost";
  return {
    ...relation,
    state,
    sourceFact,
    sharedFact,
    detail:
      state === "preserved"
        ? "Selected fact has the same truth value before and after transformation."
        : state === "lost"
          ? "A required value was removed or the selected fact changed."
          : "Source evidence does not support this check.",
  };
}
export function transform(
  incident: Incident,
  selected: string[],
  actions: Record<string, Action>,
  collapse = false,
): Packet {
  const aliases = new Map<string, string>();
  const counts = new Map<string, number>();
  const raw = new Map<string, unknown>(),
    shared = new Map<string, unknown>();
  let removedCount = 0,
    aliasedCount = 0;
  const entries: PacketEntry[] = incident.entries
    .filter((e) => selected.includes(e.id))
    .map((e) => {
      if (e.timeValid !== false) raw.set(`${e.id}:time`, e.time);
      shared.set(`${e.id}:time`, e.time);
      raw.set(`${e.id}:status`, e.status);
      shared.set(`${e.id}:status`, e.status);
      const fields = e.fields.flatMap((f) => {
        if (f.complete !== false) raw.set(f.id, f.value);
        const action =
          f.category === "credential" ? "remove" : actions[f.id] || f.action;
        if (action === "remove") {
          removedCount++;
          return [];
        }
        let value = f.value;
        if (action === "alias") {
          aliasedCount++;
          const key = `${f.namespace}:${typeof f.value}:${f.value}`;
          if (!aliases.has(key)) {
            const n = (counts.get(f.namespace) || 0) + 1;
            counts.set(f.namespace, n);
            aliases.set(key, `${f.namespace.toUpperCase()}_${n}`);
          }
          value = collapse ? "[REDACTED]" : aliases.get(key)!;
        }
        shared.set(f.id, value);
        return [
          {
            id: f.id,
            path: f.path,
            value,
            treatment:
              action === "alias" ? ("aliased" as const) : ("kept" as const),
            ...(f.complete === false ? { complete: false } : {}),
          },
        ];
      });
      return {
        id: e.id,
        method: e.method,
        status: e.status,
        time: e.time,
        duration: e.duration,
        fields,
        warnings: e.warnings,
      };
    });
  return {
    format: "tracefold/1",
    id: "incident",
    createdAt: "",
    title: "Reviewed network incident",
    synthetic: incident.synthetic,
    entries,
    checks: incident.relations.map((r) => checkRelation(r, raw, shared)),
    removedCount,
    aliasedCount,
    warnings: incident.warnings,
  };
}
export async function digestPacket(packet: Packet): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(packet));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export async function approvePacket(packet: Packet): Promise<Approval> {
  return {
    digest: await digestPacket(packet),
    approvedAt: new Date().toISOString(),
  };
}
export async function validateApproval(
  packet: Packet,
  approval: Approval | null,
): Promise<void> {
  if (!approval || approval.digest !== (await digestPacket(packet)))
    throw new Error(
      "The packet changed or has not been approved. Review and approve this revision first.",
    );
  if (packet.checks.some((c) => c.state === "lost"))
    throw new Error(
      "A selected relationship was lost. Restore the evidence or remove the unsupported check before cloud analysis.",
    );
}
export function fieldAction(f: Field, actions: Record<string, Action>): Action {
  return f.category === "credential" ? "remove" : actions[f.id] || f.action;
}
