import type { FlowPatternId } from "./types";

export interface BoothSection {
  bars: number;
  flowAt: (bar: number) => FlowPatternId;
}

export interface BoothPosition {
  phase: "count-in" | "bar" | "done";
  countInBeat: number;
  sectionIndex: number;
  bar: number;
  beat: number;
}

export function beatDurationMs(bpm: number): number {
  return 60000 / bpm;
}

export function barDurationMs(bpm: number): number {
  return beatDurationMs(bpm) * 4;
}

export function nudgeBpm(bpm: number, delta: number): number {
  return Math.min(200, Math.max(60, Math.round(bpm + delta)));
}

export function initialBooth(): BoothPosition {
  return { phase: "count-in", countInBeat: 1, sectionIndex: 0, bar: 1, beat: 1 };
}

export function countInLength(): number {
  return 4;
}

export function tripletSlots(flow: FlowPatternId): number {
  return flow === "triplet" ? 3 : flow === "melodic" ? 2 : 1;
}

export function stepBeat(position: BoothPosition, sections: readonly BoothSection[], loopSection: boolean): BoothPosition {
  if (position.phase === "done" || sections.length === 0) return { ...position, phase: "done" };
  if (position.phase === "count-in") {
    if (position.countInBeat < 4) {
      return { ...position, countInBeat: position.countInBeat + 1 };
    }
    return { phase: "bar", countInBeat: 0, sectionIndex: position.sectionIndex, bar: 1, beat: 1 };
  }
  if (position.beat < 4) return { ...position, beat: position.beat + 1 };
  const section = sections[position.sectionIndex];
  if (!section) return { ...position, phase: "done" };
  if (position.bar < section.bars) {
    return { ...position, bar: position.bar + 1, beat: 1 };
  }
  if (loopSection) return { ...position, bar: 1, beat: 1 };
  const nextIndex = position.sectionIndex + 1;
  if (nextIndex >= sections.length) return { ...position, phase: "done", beat: 4 };
  return { phase: "bar", countInBeat: 0, sectionIndex: nextIndex, bar: 1, beat: 1 };
}

export function jumpToSection(sectionIndex: number): BoothPosition {
  return { phase: "count-in", countInBeat: 1, sectionIndex, bar: 1, beat: 1 };
}
