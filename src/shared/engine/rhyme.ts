import { syllablesPerBeat } from "./flow";
import { compareRhyme, countSyllables, phraseSyllables, syllabify, tailsMatch } from "./phonetics";
import type { Beat, RhymeCell, RhymeDiagram, SongSection } from "./types";

interface Span {
  word: string;
  start: number;
  end: number;
}

export interface DiagramOptions {
  breakPattern: boolean;
  lazy?: boolean;
  minSyllables?: number;
  maxSyllables?: number;
  endRhymeBeats?: Beat[];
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

function schemeName(index: number): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (index < alphabet.length) return alphabet[index] ?? "A";
  const head = Math.floor(index / alphabet.length) - 1;
  const tail = index % alphabet.length;
  return `${alphabet[head] ?? "A"}${alphabet[tail] ?? "A"}`;
}

function schemeFor(
  word: string,
  groups: string[][],
  options: { lazy: boolean; minSyllables: number; maxSyllables: number },
): string {
  const normalized = word.toLowerCase();
  for (const group of groups) {
    const sample = group[0];
    if (!sample) continue;
    if (sample === normalized) return schemeName(groups.indexOf(group));
    const comparison = compareRhyme(sample, normalized, {
      lazy: options.lazy,
      minSyllables: options.minSyllables,
      maxSyllables: options.maxSyllables,
    });
    if (comparison.kind === "perfect") {
      group.push(normalized);
      return schemeName(groups.indexOf(group));
    }
  }
  groups.push([normalized]);
  return schemeName(groups.length - 1);
}

function resolveOptions(input: boolean | DiagramOptions): Required<DiagramOptions> {
  if (typeof input === "boolean") {
    return { breakPattern: input, lazy: false, minSyllables: 1, maxSyllables: 7, endRhymeBeats: [] };
  }
  return {
    breakPattern: input.breakPattern,
    lazy: input.lazy ?? false,
    minSyllables: input.minSyllables ?? 1,
    maxSyllables: input.maxSyllables ?? 7,
    endRhymeBeats: input.endRhymeBeats ?? [],
  };
}

function snapEndBeat(natural: Beat, allowed: readonly Beat[]): Beat {
  if (allowed.length === 0 || allowed.includes(natural)) return natural;
  if (allowed.includes(4)) return 4;
  return allowed[allowed.length - 1] ?? natural;
}

export function findInternalRhymes(line: string): Array<{ left: string; right: string }> {
  const words = tokenize(line);
  const hits: Array<{ left: string; right: string }> = [];
  for (let left = 0; left < words.length; left += 1) {
    for (let right = left + 1; right < words.length; right += 1) {
      const first = words[left];
      const second = words[right];
      if (!first || !second) continue;
      const comparison = compareRhyme(first, second, { minSyllables: 2, maxSyllables: 6 });
      if (comparison.kind === "perfect" && comparison.sharedSyllables >= 2) hits.push({ left: first, right: second });
    }
  }
  return hits;
}

export function findMosaicRhymes(line: string): Array<{ left: string; right: string }> {
  const words = tokenize(line);
  const spans: Array<{ label: string; parts: ReturnType<typeof syllabify> }> = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!word) continue;
    spans.push({ label: word, parts: syllabify(word) });
    const previous = words[index - 1];
    if (previous) {
      spans.push({ label: `${previous} ${word}`, parts: phraseSyllables(`${previous} ${word}`) });
    }
  }
  const hits: Array<{ left: string; right: string }> = [];
  for (let left = 0; left < spans.length; left += 1) {
    for (let right = left + 1; right < spans.length; right += 1) {
      const a = spans[left];
      const b = spans[right];
      if (!a || !b) continue;
      if (!a.label.includes(" ") && !b.label.includes(" ")) continue;
      if (a.label.includes(b.label) || b.label.includes(a.label)) continue;
      if (tailsMatch(a.parts, b.parts, 2)) hits.push({ left: a.label, right: b.label });
    }
  }
  return hits;
}

export function buildRhymeDiagram(sections: SongSection[], breakPatternOrOptions: boolean | DiagramOptions): RhymeDiagram {
  const options = resolveOptions(breakPatternOrOptions);
  const groups: string[][] = [];
  const cells: RhymeCell[] = [];
  const schemeOptions = { lazy: options.lazy, minSyllables: options.minSyllables, maxSyllables: options.maxSyllables };
  for (const section of sections) {
    for (const line of section.lines) {
      const spans = spansOf(line.text);
      const last = spans.at(-1);
      if (!last) continue;
      const perBeat = syllablesPerBeat(line.flow);
      const isolatedTail = options.breakPattern && line.bar === section.bars && (line.bar - 1) % 4 === 3;
      const broken = (options.breakPattern && (line.bar - 1) % 4 === 2) || isolatedTail;
      const natural = clampBeat(Math.ceil(last.end / perBeat));
      const endBeat = snapEndBeat(natural, options.endRhymeBeats);
      const endScheme = broken ? "·" : schemeFor(last.word, groups, schemeOptions);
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
          scheme: schemeFor(word, groups, schemeOptions),
          position: "internal",
        });
      }
      for (const pair of findInternalRhymes(line.text)) {
        if (pair.right === last.word) continue;
        const taken = cells.some((cell) => cell.sectionId === section.id && cell.bar === line.bar && cell.word === pair.right);
        if (taken) continue;
        const beat = endBeat === 1 ? 2 : 1;
        cells.push({
          sectionId: section.id,
          bar: line.bar,
          beat,
          word: pair.right,
          scheme: schemeFor(pair.right, groups, { ...schemeOptions, minSyllables: Math.min(schemeOptions.minSyllables, 2) }),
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
    if (scheme === "·") {
      if (count) lengths.push(count);
      current = "";
      count = 0;
      continue;
    }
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

export function runsRespectBounds(lengths: number[]): boolean {
  return lengths.length >= 2 && lengths.every((length) => length >= 2 && length <= 4);
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
