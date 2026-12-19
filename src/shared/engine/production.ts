import type { BassPattern, HatDensity } from "./types";

const NOTE: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

const QUALITY: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  min: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  m7b5: [0, 3, 6, 10],
  min7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
  "+": [0, 4, 8],
  dim: [0, 3, 6],
  sus4: [0, 5, 7],
  "9": [0, 4, 7, 10, 14],
  m9: [0, 3, 7, 10, 14],
};

export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function parseChord(symbol: string): { name: string; midi: number[]; frequencies: number[] } {
  const match = symbol.trim().match(/^([A-G](?:#|b)?)(.*)$/);
  if (!match) throw new Error(`Unknown chord: ${symbol}`);
  const rootName = match[1] ?? "C";
  const quality = match[2] ?? "";
  const root = NOTE[rootName];
  const intervals = QUALITY[quality];
  if (root === undefined || !intervals) throw new Error(`Unknown chord: ${symbol}`);
  const midi = intervals.map((interval) => 60 + root + interval);
  return { name: symbol, midi, frequencies: midi.map(midiToFreq) };
}

export function hatSteps(density: HatDensity): number[] {
  if (density === "rolling") return Array.from({ length: 16 }, (_, index) => index);
  if (density === "triplet") return Array.from({ length: 12 }, (_, index) => index);
  return [0, 2, 4, 6, 8, 10, 12, 14];
}

export function eightOhEightSteps(pattern: BassPattern): number[] {
  if (pattern === "syncopated") return [0, 3, 6, 10];
  if (pattern === "sustain") return [0, 8];
  return [0, 6, 8];
}

export function stepDurationSeconds(bpm: number, density: HatDensity): number {
  const beat = 60 / bpm;
  return density === "triplet" ? beat / 3 : beat / 4;
}

export function scheduleTimes(bpm: number, bars: number, density: HatDensity, startAt: number): number[] {
  const steps = hatSteps(density);
  const duration = stepDurationSeconds(bpm, density);
  const perBar = density === "triplet" ? 12 : 16;
  const times: number[] = [];
  for (let bar = 0; bar < bars; bar += 1) {
    for (const step of steps) times.push(startAt + (bar * perBar + step) * duration);
  }
  return times;
}

export function keyRootMidi(key: string): number {
  const root = key.split(" ")[0] ?? "C";
  return 36 + (NOTE[root] ?? 0);
}

export function hatNote(density: HatDensity): string {
  if (density === "rolling") return "Sixteenth-note hats, with a two-bar roll into the hook.";
  if (density === "triplet") return "Triplet hats locked to the three-syllable grid.";
  return "Sparse 8ths. Open the hat on beat 4 and leave the ad-lib pocket empty.";
}

export function bassNote(pattern: BassPattern): string {
  if (pattern === "syncopated") return "808 on beat 1, the 16th before 2, the and of 2, and the and of 3.";
  if (pattern === "sustain") return "Long 808 on beat 1, a second sustain on beat 3.";
  return "808 on beat 1, a ghost on the and of 2, and a hit on beat 3.";
}
