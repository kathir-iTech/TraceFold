import type { Finding, Packet, Report } from "./types";
import { digestPacket } from "./transform";
export async function localReport(packet: Packet): Promise<Report> {
  const observations: Finding[] = packet.entries
    .filter((e) => e.status >= 400)
    .map((e) => ({
      text: `${e.id} returned HTTP ${e.status}.`,
      refs: [`${e.id}:status`],
    }));
  packet.checks
    .filter((c) => c.state === "preserved")
    .forEach((c) =>
      observations.push({
        text:
          c.kind === "equal" && !c.sharedFact
            ? `The compared values differ, and this difference remains visible after privacy changes. Check: ${c.label}.`
            : `The selected ${c.kind} relationship is unchanged after privacy changes. Check: ${c.label}.`,
        refs: [c.left, ...(c.right ? [c.right] : [])],
      }),
    );
  if (!observations.length)
    observations.push({
      text: `The reviewed packet contains ${packet.entries.length} selected request(s). No failure cause has been established.`,
      refs: packet.entries.map((e) => `${e.id}:status`),
    });
  return {
    title: "Network incident handoff",
    observations,
    hypotheses: [],
    missing: [
      ...new Set([
        ...packet.entries.flatMap((e) => e.warnings),
        "Root cause and user-visible impact have not been independently confirmed.",
      ]),
    ],
    nextChecks: [
      "Inspect the referenced fields and confirm the application contract.",
      "Reproduce against an owned test environment before proposing a fix.",
    ],
    source: "DETERMINISTIC",
    createdAt: new Date().toISOString(),
    packetDigest: await digestPacket(packet),
  };
}
export function validRefs(packet: Packet) {
  return new Set(
    packet.entries.flatMap((e) => [
      `${e.id}:status`,
      `${e.id}:time`,
      ...e.fields.map((f) => f.id),
    ]),
  );
}
export function parseModelReport(
  raw: string,
  packet: Packet,
): Omit<Report, "source" | "createdAt" | "packetDigest"> {
  let data: any;
  try {
    data = JSON.parse(
      raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, ""),
    );
  } catch {
    throw new Error(
      "The model returned invalid JSON. Your reviewed packet is unchanged.",
    );
  }
  const refs = validRefs(packet);
  const text = (v: unknown) =>
    typeof v === "string" && v.trim().length > 0 && v.length <= 2000;
  const findings = (list: unknown): Finding[] => {
    if (!Array.isArray(list) || list.length > 20)
      throw new Error("Invalid model findings.");
    return list.map((f) => {
      if (
        !f ||
        !text(f.text) ||
        !Array.isArray(f.refs) ||
        !f.refs.length ||
        f.refs.length > 10 ||
        f.refs.some((r: unknown) => typeof r !== "string" || !refs.has(r))
      )
        throw new Error(
          "The model cited missing evidence. The report was rejected; use the deterministic handoff or retry.",
        );
      return { text: f.text, refs: f.refs };
    });
  };
  const strings = (v: unknown) => {
    if (!Array.isArray(v) || v.length > 20 || v.some((x) => !text(x)))
      throw new Error("Invalid model report sections.");
    return v as string[];
  };
  if (!text(data?.title)) throw new Error("Invalid model report title.");
  return {
    title: data.title,
    observations: findings(data.observations),
    hypotheses: findings(data.hypotheses),
    missing: strings(data.missing),
    nextChecks: strings(data.nextChecks),
  };
}
const escape = (s: string) =>
  s.replace(/[\\`*_{}\[\]<>#|!]/g, "\\$&").replace(/\r?\n/g, " ");
export function markdown(packet: Packet, report: Report): string {
  const section = (title: string, lines: string[]) =>
    `\n## ${title}\n\n${lines.length ? lines.map((s) => `- ${s}`).join("\n") : "None recorded."}\n`;
  return (
    `# ${escape(report.title)}\n\n${packet.synthetic ? "Controlled synthetic example.\n\n" : ""}Generator: ${report.source}. Packet SHA-256: ${report.packetDigest}.\nA digest identifies a revision; it does not certify privacy or root cause.\n` +
    section(
      "Observations",
      report.observations.map(
        (f) => `${escape(f.text)} [${f.refs.map(escape).join(", ")}]`,
      ),
    ) +
    section(
      "Unconfirmed hypotheses",
      report.hypotheses.map(
        (f) => `${escape(f.text)} [${f.refs.map(escape).join(", ")}]`,
      ),
    ) +
    section("Missing information", report.missing.map(escape)) +
    section("Next checks", report.nextChecks.map(escape)) +
    section(
      "Evidence checks",
      packet.checks.map(
        (c) =>
          `${escape(c.label)}: ${c.state}; source=${c.sourceFact}, shared=${c.sharedFact}.`,
      ),
    ) +
    `\n## Shared evidence\n\n\`\`\`json\n${JSON.stringify(packet, null, 2)}\n\`\`\`\n`
  );
}
