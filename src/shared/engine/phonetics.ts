export interface SyllablePart {
  text: string;
  nucleus: string;
  coda: string;
  family: string;
  rColored: boolean;
}

export interface RhymeOptions {
  lazy?: boolean;
  minSyllables?: number;
  maxSyllables?: number;
}

export interface RhymeComparison {
  score: number;
  kind: "perfect" | "slant" | "none";
  sharedSyllables: number;
}

export interface RhymeHit {
  word: string;
  score: number;
  kind: RhymeComparison["kind"];
}

const KEEP_TRAILING_E = new Set(["create", "creates"]);

const SYLLABLE_OVERRIDES: Record<string, number> = {
  "you're": 1,
  youre: 1,
  create: 2,
  creates: 2,
};

const SLANT: Record<string, readonly string[]> = {
  ah: ["oh", "aw"],
  oh: ["ah", "aw", "oo"],
  aw: ["ah", "oh"],
  ee: ["eh", "ay"],
  eh: ["ee", "ay"],
  ay: ["ee", "eh"],
  oo: ["oh", "aw"],
  oy: ["oy"],
};

function lettersOnly(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z]/g, "");
}

function phoneticWord(raw: string): string {
  const word = lettersOnly(raw);
  if (!word) return "";
  if (KEEP_TRAILING_E.has(word)) return word;
  if (/[^aeiouy]e$/.test(word) && !word.endsWith("le")) return word.slice(0, -1);
  return word;
}

function familyOf(nucleus: string): string {
  const x = nucleus.toLowerCase();
  if (/oy|oi/.test(x)) return "oy";
  if (/ay|ai|ey|ei/.test(x)) return "ay";
  if (/aw|au|ow|ou/.test(x)) return "aw";
  if (/ee|ea|ie/.test(x)) return "ee";
  if (x.includes("i") || x === "y") return "ee";
  if (x.includes("e")) return "eh";
  if (x.includes("o")) return "oh";
  if (x.includes("u")) return "oo";
  if (x.includes("a")) return "ah";
  return "eh";
}

function codaClass(coda: string): string {
  const fold: Record<string, string> = { d: "t", g: "k", z: "s", v: "f", b: "p" };
  return [...coda].map((letter) => fold[letter] ?? letter).join("");
}

function familiesClose(left: string, right: string): boolean {
  if (left === right) return true;
  return SLANT[left]?.includes(right) ?? false;
}

export function syllabify(raw: string): SyllablePart[] {
  const word = phoneticWord(raw);
  if (!word) return [];
  const parts: SyllablePart[] = [];
  const re = /([^aeiouy]*)([aeiouy]+)([^aeiouy]*)/g;
  for (const match of word.matchAll(re)) {
    const nucleus = match[2] ?? "";
    const coda = match[3] ?? "";
    const family = familyOf(nucleus);
    parts.push({
      text: match[0] ?? "",
      nucleus,
      coda,
      family,
      rColored: coda.startsWith("r") && (family === "ah" || family === "oh" || family === "eh" || family === "aw"),
    });
  }
  return parts;
}

export function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z']/g, "");
  if (!cleaned) return 0;
  const override = SYLLABLE_OVERRIDES[cleaned] ?? SYLLABLE_OVERRIDES[cleaned.replace(/'/g, "")];
  if (override !== undefined) return override;
  const parts = syllabify(word);
  if (parts.length > 0) return parts.length;
  return 1;
}

export function countPhraseSyllables(phrase: string): number {
  const parts = phrase.split(/[\s-]+/).filter((part) => /[a-z0-9]/i.test(part));
  return parts.reduce((sum, part) => sum + countSyllables(part), 0);
}

export function compareRhyme(a: string, b: string, opts: RhymeOptions = {}): RhymeComparison {
  const lazy = opts.lazy ?? false;
  const minSyllables = opts.minSyllables ?? 1;
  const maxSyllables = opts.maxSyllables ?? 7;
  const left = syllabify(a);
  const right = syllabify(b);
  if (left.length === 0 || right.length === 0) {
    return { score: 0, kind: "none", sharedSyllables: 0 };
  }
  const longest = Math.min(left.length, right.length, maxSyllables);
  if (longest < minSyllables) return { score: 0, kind: "none", sharedSyllables: 0 };

  let best: RhymeComparison = { score: 0, kind: "none", sharedSyllables: 0 };
  for (let size = minSyllables; size <= longest; size += 1) {
    const leftTail = left.slice(-size);
    const rightTail = right.slice(-size);
    let strict = 0;
    let loose = 0;
    for (let index = 0; index < size; index += 1) {
      const leftPart = leftTail[index];
      const rightPart = rightTail[index];
      if (!leftPart || !rightPart) continue;
      if (leftPart.family === rightPart.family) strict += 1;
      if (familiesClose(leftPart.family, rightPart.family)) loose += 1;
    }
    const leftFinal = leftTail[size - 1];
    const rightFinal = rightTail[size - 1];
    const finalCodaMatch = Boolean(
      leftFinal && rightFinal && codaClass(leftFinal.coda) === codaClass(rightFinal.coda),
    );
    let everyCodaMatches = true;
    for (let index = 0; index < size; index += 1) {
      const leftPart = leftTail[index];
      const rightPart = rightTail[index];
      if (!leftPart || !rightPart || codaClass(leftPart.coda) !== codaClass(rightPart.coda)) {
        everyCodaMatches = false;
        break;
      }
    }
    if (strict === size && everyCodaMatches) {
      const score = Math.min(1, 0.86 + size * 0.03);
      if (score >= best.score) best = { score, kind: "perfect", sharedSyllables: size };
      continue;
    }
    if (!lazy) continue;
    const stretch = Boolean(leftTail[0]?.rColored && rightTail[0]?.rColored);
    if (strict === size && !finalCodaMatch) {
      if (0.72 >= best.score) best = { score: 0.72, kind: "slant", sharedSyllables: size };
    } else if (stretch) {
      const score = 0.5 + (loose / size) * 0.2;
      if (score >= best.score) best = { score, kind: "slant", sharedSyllables: loose };
    }
  }

  if (lazy && best.score < 0.45) {
    const leftFront = Boolean(left[0]?.rColored || left[1]?.rColored);
    const rightFront = Boolean(right[0]?.rColored || right[1]?.rColored);
    if (leftFront && rightFront) {
      best = {
        score: Math.max(best.score, 0.52),
        kind: "slant",
        sharedSyllables: Math.max(best.sharedSyllables, 1),
      };
    }
  }

  if (best.kind !== "perfect" && best.score < 0.4) {
    return { score: best.score, kind: "none", sharedSyllables: best.sharedSyllables };
  }
  return best;
}

export function findRhymes(
  seed: string,
  bank: readonly string[],
  opts: { lazy: boolean; minSyllables: number; maxSyllables: number; limit: number },
): RhymeHit[] {
  const seedKey = phoneticWord(seed);
  const hits: RhymeHit[] = [];
  for (const word of bank) {
    if (phoneticWord(word) === seedKey) continue;
    const syllables = countSyllables(word);
    if (syllables < opts.minSyllables || syllables > opts.maxSyllables) continue;
    const comparison = compareRhyme(seed, word, opts);
    if (comparison.kind === "none" || comparison.score < 0.45) continue;
    hits.push({ word, score: comparison.score, kind: comparison.kind });
  }
  hits.sort((left, right) => right.score - left.score || left.word.localeCompare(right.word));
  return hits.slice(0, opts.limit);
}
