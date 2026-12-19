import type { Beat, FlowPatternId } from "./types";

export interface FlowCell {
  bar: number;
  beat: Beat;
  slot: number;
  kind: "onset" | "rest" | "tie";
}

export interface FlowGrid {
  pattern: FlowPatternId;
  bars: number;
  beatsPerBar: 4;
  slotsPerBeat: number;
  cells: FlowCell[];
  switches: number[];
  adlibs: Array<{ bar: number; beat: 4; text: string }>;
}

export function slotsPerBeat(pattern: FlowPatternId): number {
  if (pattern === "triplet") return 3;
  if (pattern === "melodic") return 2;
  return 4;
}

export function syllablesPerBeat(pattern: FlowPatternId): number {
  if (pattern === "triplet") return 3;
  if (pattern === "melodic") return 2;
  return 1;
}

export function syllableTarget(pattern: FlowPatternId): number {
  return syllablesPerBeat(pattern) * 4;
}

export function buildFlowGrid(input: {
  bars: number;
  pattern: FlowPatternId;
  switchEvery: number;
  adlibs: readonly string[];
}): FlowGrid {
  const slots = slotsPerBeat(input.pattern);
  const cells: FlowCell[] = [];
  for (let bar = 1; bar <= input.bars; bar += 1) {
    for (let beat = 1; beat <= 4; beat += 1) {
      for (let slot = 0; slot < slots; slot += 1) {
        let kind: FlowCell["kind"] = "onset";
        if (input.pattern === "staccato") kind = slot === 0 ? "onset" : "rest";
        if (input.pattern === "melodic") kind = slot === 0 ? "onset" : "tie";
        cells.push({ bar, beat: beat as Beat, slot, kind });
      }
    }
  }
  const switches: number[] = [];
  for (let bar = 2; bar <= input.bars; bar += 1) {
    if ((bar - 1) % input.switchEvery === 0) switches.push(bar);
  }
  const adlibs = Array.from({ length: input.bars }, (_, index) => ({
    bar: index + 1,
    beat: 4 as const,
    text: input.adlibs.length === 0 ? "" : (input.adlibs[index % input.adlibs.length] ?? ""),
  }));
  return {
    pattern: input.pattern,
    bars: input.bars,
    beatsPerBar: 4,
    slotsPerBeat: slots,
    cells,
    switches,
    adlibs,
  };
}
