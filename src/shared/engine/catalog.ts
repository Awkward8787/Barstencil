import { DIALECT_MARKERS, STOP_WORDS } from "./lexicon";
import { compareRhyme, countPhraseSyllables } from "./phonetics";

export interface CatalogPattern {
  lineCount: number;
  rhymeDensity: number;
  cadence: { perLine: number[]; mean: number; spread: number; syllablesPerBeat: number };
  vocabularyMarkers: string[];
  dialectHits: { gulf: string[]; bay: string[]; atlanta: string[] };
}

function endWord(line: string): string {
  const tokens = line.toLowerCase().match(/[a-z']+/g) ?? [];
  return tokens.at(-1) ?? "";
}

export function importCatalog(lyrics: string): CatalogPattern {
  const lines = lyrics
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const perLine = lines.map((line) => countPhraseSyllables(line));
  const mean = perLine.length === 0 ? 0 : perLine.reduce((sum, value) => sum + value, 0) / perLine.length;
  const spread =
    perLine.length === 0
      ? 0
      : Math.sqrt(perLine.reduce((sum, value) => sum + (value - mean) ** 2, 0) / perLine.length);
  let rhymes = 0;
  for (let index = 1; index < lines.length; index += 1) {
    const previous = endWord(lines[index - 1] ?? "");
    const current = endWord(lines[index] ?? "");
    const comparison = compareRhyme(previous, current, { lazy: true, minSyllables: 1 });
    if (comparison.kind !== "none" && comparison.score >= 0.45) rhymes += 1;
  }
  const counts = new Map<string, number>();
  for (const line of lines) {
    for (const token of line.toLowerCase().match(/[a-z']+/g) ?? []) {
      const word = token.replace(/'/g, "");
      if (word.length <= 4 || STOP_WORDS.has(word)) continue;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  const vocabularyMarkers = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 12)
    .map(([word]) => word);
  const blob = lines.join("\n").toLowerCase();
  const hits = (markers: readonly string[]) => markers.filter((marker) => new RegExp(`\\b${marker}\\b`, "i").test(blob));
  return {
    lineCount: lines.length,
    rhymeDensity: lines.length < 2 ? 0 : rhymes / (lines.length - 1),
    cadence: {
      perLine,
      mean,
      spread,
      syllablesPerBeat: mean === 0 ? 0 : mean / 4,
    },
    vocabularyMarkers,
    dialectHits: {
      gulf: hits(DIALECT_MARKERS.gulf),
      bay: hits(DIALECT_MARKERS.bay),
      atlanta: hits(DIALECT_MARKERS.atlanta),
    },
  };
}
