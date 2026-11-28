export type Action = "keep" | "alias" | "remove";
export type Category = "credential" | "identity" | "context" | "public";
export interface Field {
  id: string;
  entryId: string;
  path: string;
  value: string | number | boolean;
  category: Category;
  action: Action;
  namespace: string;
  reason: string;
  complete?: boolean;
}
export interface TraceEntry {
  id: string;
  method: string;
  status: number;
  time: number;
  duration: number;
  fields: Field[];
  warnings: string[];
  timeValid?: boolean;
}
export interface Relation {
  id: string;
  label: string;
  kind: "equal" | "different" | "before" | "present";
  left: string;
  right?: string;
}
export interface Incident {
  title: string;
  entries: TraceEntry[];
  relations: Relation[];
  warnings: string[];
  synthetic: boolean;
}
export interface PacketField {
  id: string;
  path: string;
  value: string | number | boolean;
  treatment: "kept" | "aliased";
  complete?: boolean;
}
export interface PacketEntry {
  id: string;
  method: string;
  status: number;
  time: number;
  duration: number;
  fields: PacketField[];
  warnings: string[];
}
export interface Check {
  id: string;
  label: string;
  kind: Relation["kind"];
  left: string;
  right?: string;
  state: "preserved" | "lost" | "unchecked";
  sourceFact: boolean | null;
  sharedFact: boolean | null;
  detail: string;
}
export interface Packet {
  format: "tracefold/1";
  id: string;
  createdAt: string;
  title: string;
  synthetic: boolean;
  entries: PacketEntry[];
  checks: Check[];
  removedCount: number;
  aliasedCount: number;
  warnings: string[];
}
export interface Finding {
  text: string;
  refs: string[];
}
export interface Report {
  title: string;
  observations: Finding[];
  hypotheses: Finding[];
  missing: string[];
  nextChecks: string[];
  source: "DETERMINISTIC" | "ON_DEVICE" | "IN_CLOUD";
  createdAt: string;
  packetDigest: string;
}
export interface Approval {
  digest: string;
  approvedAt: string;
}
