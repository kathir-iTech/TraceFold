import { writeFileSync, mkdirSync } from "node:fs";
import { exampleIncident, type ExampleName } from "../src/fixtures";
import { transform } from "../src/core/transform";
const rows = [];
for (let n = 0; n < 24; n++) {
  const family = Math.floor(n / 6);
  const variant = n % 6;
  const split = variant < 3 ? "development" : "held-out";
  const kind: ExampleName =
    family === 0
      ? "workspace"
      : family === 1
        ? "retry"
        : family === 2
          ? "workspace"
          : "missing";
  const i = exampleIncident(kind, variant + family * 10);
  if (family === 2) {
    i.relations.push({
      id: "C-order",
      label:
        "First captured request precedes second request (not a causal assertion)",
      kind: "before",
      left: "R001:time",
      right: "R002:time",
    });
    if (variant % 2) i.entries[1].time = i.entries[0].time;
  }
  if (family === 3 && variant % 2) {
    i.entries[0].warnings.push(
      "Truncated capture: diagnostic field unavailable.",
    );
  }
  const selected = i.entries.map((e) => e.id);
  for (const baseline of [
    "credential-and-context-removal",
    "consistent-aliases",
    "tracefold",
    "collapsed-placeholders",
  ]) {
    const actions: Record<string, "keep" | "remove" | "alias"> = {};
    if (baseline === "credential-and-context-removal")
      for (const f of i.entries.flatMap((e) => e.fields))
        if (f.category === "identity") actions[f.id] = "remove";
    const p = transform(
      i,
      selected,
      actions,
      baseline === "collapsed-placeholders",
    );
    // The consistent-alias baseline and full deterministic transformation use identical values.
    // TraceFold's distinction on these cases is exposed checking/review, not better aliasing.
    const serialized = JSON.stringify(p);
    rows.push({
      case: `TF-${String(n + 1).padStart(2, "0")}`,
      family: ["workspace", "retry", "ordering", "missing"][family],
      split,
      baseline,
      checks: p.checks.length,
      preserved: p.checks.filter((c) => c.state === "preserved").length,
      lost: p.checks.filter((c) => c.state === "lost").length,
      unchecked: p.checks.filter((c) => c.state === "unchecked").length,
      seededCredentialLeak:
        serialized.includes("TF_SECRET") || serialized.includes("TF_COOKIE"),
      removed: p.removedCount,
      aliased: p.aliasedCount,
    });
  }
}
mkdirSync("evaluation", { recursive: true });
writeFileSync(
  "evaluation/results.json",
  JSON.stringify(
    {
      scope:
        "24 author-created controlled cases; 12 development, 12 held-out. Technique comparisons only, not independent product benchmarks. No model calls or user timing measured.",
      limitations: [
        "Cases share generator templates; held-out parameter variants are not independent real-world incidents.",
        "Consistent aliases and TraceFold tie on retained values by construction; there is no measured utility advantage yet.",
        "Chrome export comparison, contextual AI quality, real provider latency and owner preparation effort need separate execution.",
      ],
      rows,
    },
    null,
    2,
  ),
);
const header = Object.keys(rows[0]);
writeFileSync(
  "evaluation/results.csv",
  [
    header.join(","),
    ...rows.map((r) => header.map((k) => (r as any)[k]).join(",")),
  ].join("\n"),
);
console.log(
  JSON.stringify({
    cases: 24,
    rows: rows.length,
    seededCredentialLeaks: rows.filter((r) => r.seededCredentialLeak).length,
    note: "Consistent-alias comparator ties. See case-level results and limitations.",
  }),
);
