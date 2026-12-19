import { syllablesPerBeat } from "./flow";
import { compareRhyme, countSyllables } from "./phonetics";
import type { Beat, RhymeCell, RhymeDiagram, SongSection } from "./types";

interface Span {
  word: string;
  start: number;
  end: number;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

function spansOf(text: string): Span[] {
  const spans: Span[] = [];
  let cursor = 1;
  for (const word of tokenize(text)) {
    const syllables = Math.max(1, countSyllables(word));
    spans.push({ word, start: cursor, end: cursor + syllables - 1 });
    cursor += syllables;
  }
  return spans;
}

function wordAt(spans: Span[], syllable: number): string {
  const found = spans.find((span) => syllable >= span.start && syllable <= span.end);
  return found?.word ?? spans.at(-1)?.word ?? "";
}

function clampBeat(value: number): Beat {
  return Math.min(4, Math.max(1, value)) as Beat;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function schemeFor(word: string, groups: string[][]): string {
  const normalized = word.toLowerCase();
  for (const group of groups) {
    const sample = group[0];
    if (!sample) continue;
    if (sample === normalized) return LETTERS[groups.indexOf(group)] ?? "Z";
    const minSyllables = Math.min(3, countSyllables(sample), countSyllables(normalized));
    const comparison = compareRhyme(sample, normalized, { lazy: false, minSyllables, maxSyllables: 7 });
    if (comparison.kind === "perfect") {
      group.push(normalized);
      return LETTERS[groups.indexOf(group)] ?? "Z";
    }
  }
  groups.push([normalized]);
  return LETTERS[groups.length - 1] ?? "Z";
}

export function buildRhymeDiagram(sections: SongSection[], breakPattern: boolean): RhymeDiagram {
  const groups: string[][] = [];
  const cells: RhymeCell[] = [];
  for (const section of sections) {
    for (const line of section.lines) {
      const spans = spansOf(line.text);
      const last = spans.at(-1);
      if (!last) continue;
      const perBeat = syllablesPerBeat(line.flow);
      const broken = breakPattern && (line.bar - 1) % 4 === 2;
      const endBeat = clampBeat(Math.ceil(last.end / perBeat));
      const endScheme = broken ? "·" : schemeFor(last.word, groups);
      cells.push({
        sectionId: section.id,
        bar: line.bar,
        beat: endBeat,
        word: last.word,
        scheme: endScheme,
        position: "end",
      });
      for (const beat of [1, 2, 3, 4] as const) {
        if (beat === endBeat) continue;
        const syllable = beat * perBeat;
        if (syllable > last.end) continue;
        const word = wordAt(spans, syllable);
        if (!word || word === last.word) continue;
        cells.push({
          sectionId: section.id,
          bar: line.bar,
          beat,
          word,
          scheme: schemeFor(word, groups),
          position: "internal",
        });
      }
    }
  }
  const legend = [...new Set(cells.map((cell) => cell.scheme))];
  return { cells, legend };
}

export function endSchemeRunLengths(cells: RhymeCell[], sectionId: string): number[] {
  const schemes = cells
    .filter((cell) => cell.sectionId === sectionId && cell.position === "end")
    .sort((left, right) => left.bar - right.bar)
    .map((cell) => cell.scheme);
  const lengths: number[] = [];
  let current = "";
  let count = 0;
  for (const scheme of schemes) {
    if (scheme === "·") continue;
    if (scheme === current) count += 1;
    else {
      if (count) lengths.push(count);
      current = scheme;
      count = 1;
    }
  }
  if (count) lengths.push(count);
  return lengths;
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
