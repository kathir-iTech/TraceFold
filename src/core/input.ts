import { parseHar, MAX_BYTES } from "./har";
import { importPacket } from "./packet";
import type { Incident, Packet } from "./types";
export function parseInput(
  text: string,
): { incident: Incident } | { packet: Packet } {
  if (new TextEncoder().encode(text).length > MAX_BYTES)
    throw new Error(
      "This file exceeds the 20 MB limit. Export a smaller selection.",
    );
  let root: unknown;
  try {
    root = JSON.parse(text);
  } catch {
    throw new Error(
      "Choose a valid JSON HAR capture or TraceFold evidence file.",
    );
  }
  return root &&
    typeof root === "object" &&
    "format" in root &&
    root.format === "tracefold/1"
    ? { packet: importPacket(text) }
    : { incident: parseHar(text) };
}
