import type { Packet } from "./types";
export function importPacket(text: string): Packet {
  if (text.length > 5 * 1024 * 1024)
    throw new Error("Evidence packets must be under 5 MB.");
  let p: any;
  try {
    p = JSON.parse(text);
  } catch {
    throw new Error("Invalid evidence JSON.");
  }
  if (
    p?.format !== "tracefold/1" ||
    !Array.isArray(p.entries) ||
    !p.entries.length ||
    p.entries.length > 600 ||
    !Array.isArray(p.checks) ||
    p.checks.length > 100 ||
    !Array.isArray(p.warnings)
  )
    throw new Error("Unsupported evidence packet.");
  const str = (v: unknown) => typeof v === "string" && v.length < 10000;
  const ids = new Set<string>();
  for (const e of p.entries) {
    if (
      !str(e.id) ||
      !str(e.method) ||
      !Number.isFinite(e.status) ||
      !Number.isFinite(e.time) ||
      !Number.isFinite(e.duration) ||
      !Array.isArray(e.fields) ||
      !Array.isArray(e.warnings) ||
      e.warnings.some((w: unknown) => !str(w))
    )
      throw new Error("Invalid request in evidence packet.");
    for (const f of e.fields) {
      if (
        !str(f.id) ||
        ids.has(f.id) ||
        !str(f.path) ||
        !["string", "number", "boolean"].includes(typeof f.value) ||
        (typeof f.value === "number" && !Number.isFinite(f.value)) ||
        !["kept", "aliased"].includes(f.treatment)
      )
        throw new Error("Invalid field in evidence packet.");
      ids.add(f.id);
    }
  }
  if (p.entries.reduce((n: number, e: any) => n + e.fields.length, 0) > 12000)
    throw new Error("Too many packet fields.");
  for (const c of p.checks)
    if (
      !str(c.id) ||
      !str(c.label) ||
      !str(c.left) ||
      !["equal", "different", "before", "present"].includes(c.kind) ||
      !["preserved", "lost", "unchecked"].includes(c.state) ||
      !str(c.detail) ||
      ![null, true, false].includes(c.sourceFact) ||
      ![null, true, false].includes(c.sharedFact)
    )
      throw new Error("Invalid relationship check.");
  if (p.warnings.some((w: unknown) => !str(w)))
    throw new Error("Invalid packet warnings.");
  // Imported assertions are never re-certified without original source evidence.
  return {
    format: "tracefold/1",
    id: "incident",
    createdAt: "",
    title: "Imported reviewed packet",
    synthetic: p.synthetic === true,
    entries: p.entries.map((e: any) => ({
      id: e.id,
      method: e.method,
      status: e.status,
      time: e.time,
      duration: e.duration,
      warnings: e.warnings,
      fields: e.fields.map((f: any) => ({
        id: f.id,
        path: f.path,
        value: f.value,
        treatment: f.treatment,
      })),
    })),
    checks: p.checks.map((c: any) => ({
      id: c.id,
      label: c.label,
      kind: c.kind,
      left: c.left,
      ...(c.right ? { right: String(c.right) } : {}),
      sourceFact: null,
      sharedFact: null,
      state: "unchecked",
      detail:
        "Imported assertion. Original source is unavailable; preservation cannot be reverified.",
    })),
    removedCount: Number.isSafeInteger(p.removedCount)
      ? Math.max(0, p.removedCount)
      : 0,
    aliasedCount: Number.isSafeInteger(p.aliasedCount)
      ? Math.max(0, p.aliasedCount)
      : 0,
    warnings: [
      ...p.warnings,
      "Imported packet: original private capture is unavailable. Retained fields can be inspected; source preservation is unverified.",
    ],
  };
}
