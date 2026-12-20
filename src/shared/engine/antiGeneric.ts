import {
  ABSTRACT_WORDS,
  CLICHE_PAIRS,
  CLICHE_REPLACEMENTS,
  CONCRETE_WORDS,
  DIALECT_MARKERS,
  STOP_WORDS,
  isBareModifier,
} from "./lexicon";
import { countSyllables } from "./phonetics";
import { isTokenSoup } from "./scaffold";
import type { Dialect, LintIssue, SectionRole } from "./types";

const COMPARATIVES = new Set(
  "faster harder slower bigger smaller greater lesser stronger weaker older younger richer poorer darker brighter colder hotter softer louder quieter sooner later higher lower longer shorter thicker thinner".split(
    /\s+/,
  ),
);

const SLOGANS = [
  "started from the bottom",
  "sky's the limit",
  "skys the limit",
  "believe in yourself",
  "live your truth",
  "the grind never stops",
  "good vibes only",
  "follow your dreams",
];

const META = /\b(four bars only|the bar pulls|rhyme scheme|this hook|end rhyme|write a bar|meta bar)\b/i;
const FILLER = /\b(yeah|uh|la|na)(?:\s+\1){2,}\b/i;

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function stemToken(word: string): string {
  let value = word.toLowerCase().replace(/'/g, "");
  if (value.endsWith("ies") && value.length > 4) value = `${value.slice(0, -3)}y`;
  else if (/(ches|shes|sses|xes|zes|oes)$/.test(value) && value.length > 4) value = value.slice(0, -2);
  else if (value.endsWith("s") && !value.endsWith("ss") && value.length > 3) value = value.slice(0, -1);
  if (value.endsWith("ing") && value.length > 5) value = value.slice(0, -3);
  else if (value.endsWith("ed") && value.length > 4) value = value.slice(0, -2);
  return value;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

function wordPattern(word: string): RegExp {
  return new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
}

function endToken(line: string): string {
  return tokenize(line).at(-1)?.replace(/'/g, "") ?? "";
}

function normalize(line: string): string {
  return tokenize(line).join(" ");
}

function isDistinctive(word: string, vocabulary: ReadonlySet<string>): boolean {
  const token = word.toLowerCase().replace(/'/g, "");
  const stem = stemToken(token);
  if (!token || STOP_WORDS.has(token)) return false;
  if (vocabulary.has(token) || vocabulary.has(stem)) return true;
  if (CONCRETE_WORDS.has(token) || CONCRETE_WORDS.has(stem)) return true;
  return token.length >= 5 && countSyllables(token) >= 2;
}

export function lintLyrics(input: {
  lines: readonly string[];
  vocabulary: readonly string[];
  dialect: Dialect;
  imagery: readonly string[];
  refs?: ReadonlyArray<{ sectionId: string; lineId: string; role?: SectionRole } | undefined>;
}): LintIssue[] {
  const issues: LintIssue[] = [];
  const vocabulary = new Set(input.vocabulary.map((word) => word.toLowerCase()));
  const attach = (issue: LintIssue, index: number | null): LintIssue => {
    if (index === null) return issue;
    const ref = input.refs?.[index];
    return ref ? { ...issue, sectionId: ref.sectionId, lineId: ref.lineId } : issue;
  };
  const sectionOf = (index: number): string => input.refs?.[index]?.sectionId ?? "song";
  const roleOf = (index: number): SectionRole | undefined => input.refs?.[index]?.role;

  for (const [first, second] of CLICHE_PAIRS) {
    const hits: Array<{ index: number; token: string; stem: string }> = [];
    input.lines.forEach((line, index) => {
      const token = endToken(line);
      const stem = stemToken(token);
      if (stem === first || stem === second) hits.push({ index, token, stem });
    });
    const firstHits = hits.filter((hit) => hit.stem === first);
    const secondHits = hits.filter((hit) => hit.stem === second);
    const pair = secondHits.find((right) =>
      firstHits.some((left) => sectionOf(left.index) === sectionOf(right.index) && Math.abs(left.index - right.index) <= 4),
    );
    if (!pair) continue;
    issues.push(
      attach(
        {
          code: "cliche",
          severity: "error",
          lineIndex: pair.index,
          from: pair.token,
          to: CLICHE_REPLACEMENTS[pair.stem] ?? CLICHE_REPLACEMENTS[pair.token] ?? "brick",
          message: `“${first} / ${second}” is a worn pair. Swap “${pair.token}” for a concrete rhyme.`,
        },
        pair.index,
      ),
    );
  }

  const dialectBySection = new Map<string, { groups: Set<string>; index: number }>();
  input.lines.forEach((line, index) => {
    const tokens = tokenize(line);
    const abstract = tokens.some((token) => ABSTRACT_WORDS.has(token) || ABSTRACT_WORDS.has(stemToken(token)));
    const concrete =
      tokens.some((token) => CONCRETE_WORDS.has(token) || CONCRETE_WORDS.has(stemToken(token))) ||
      input.imagery.some((image) => line.toLowerCase().includes(image.toLowerCase()));
    if (abstract && !concrete) {
      issues.push(
        attach(
          {
            code: "abstract",
            severity: "error",
            lineIndex: index,
            message: "This line leans on abstract filler. Put a physical object in it.",
          },
          index,
        ),
      );
    }
    const groups: string[] = [];
    for (const [name, markers] of Object.entries(DIALECT_MARKERS) as Array<[string, string[]]>) {
      if (markers.some((marker) => wordPattern(marker).test(line))) groups.push(name);
    }
    const bucket = dialectBySection.get(sectionOf(index)) ?? { groups: new Set<string>(), index };
    for (const group of groups) bucket.groups.add(group);
    dialectBySection.set(sectionOf(index), bucket);

    const lower = line.toLowerCase();
    if (SLOGANS.some((slogan) => lower.includes(slogan))) {
      issues.push(
        attach(
          {
            code: "slogan",
            severity: "error",
            lineIndex: index,
            message: "This line uses a stock slogan. Put a specific object in its place.",
          },
          index,
        ),
      );
    }
    if (FILLER.test(lower)) {
      issues.push(
        attach(
          {
            code: "slogan",
            severity: "error",
            lineIndex: index,
            message: "Drop the filler chant. One ad-lib in the pocket is enough.",
          },
          index,
        ),
      );
    }
    if (META.test(line)) {
      issues.push(
        attach(
          {
            code: "meta",
            severity: "error",
            lineIndex: index,
            message: "This line talks about songwriting instead of the scene.",
          },
          index,
        ),
      );
    }
    if (isTokenSoup(line)) {
      issues.push(
        attach(
          {
            code: "soup",
            severity: "error",
            lineIndex: index,
            message: "This line does not hold together. Rewrite it as a sentence.",
          },
          index,
        ),
      );
    }
    const end = tokens.at(-1)?.replace(/'/g, "") ?? "";
    const beforeEnd = tokens.at(-2);
    if (beforeEnd === "the" && end && (COMPARATIVES.has(end) || COMPARATIVES.has(stemToken(end)) || isBareModifier(end))) {
      issues.push(
        attach(
          {
            code: "grammar",
            severity: "error",
            lineIndex: index,
            message: `“the ${end}” does not take an article. Use a noun you can point at.`,
          },
          index,
        ),
      );
    }
  });

  for (const [sectionId, bucket] of dialectBySection) {
    const groups = [...bucket.groups];
    const foreign = groups.filter((group) => group !== input.dialect);
    const mixed = input.dialect === "general" ? groups.length >= 2 : foreign.length > 0;
    if (mixed) {
      issues.push(
        attach(
          {
            code: "dialect",
            severity: "error",
            lineIndex: bucket.index,
            message: `Dialect markers clash (${groups.join(", ")}) in ${sectionId === "song" ? "the verse" : "this verse"}. Keep one region.`,
          },
          bucket.index,
        ),
      );
    }
  }

  let identical = 1;
  for (let index = 1; index < input.lines.length; index += 1) {
    const sameSection = sectionOf(index) === sectionOf(index - 1);
    if (sameSection && normalize(input.lines[index] ?? "") === normalize(input.lines[index - 1] ?? "") && normalize(input.lines[index] ?? "") !== "") {
      identical += 1;
      if (identical === 4) {
        issues.push(
          attach(
            {
              code: "repeat",
              severity: "error",
              lineIndex: index,
              message: "Four identical lines in a row. Change the image or the end word.",
            },
            index,
          ),
        );
      }
    } else identical = 1;
  }

  const seen = new Map<string, number>();
  input.lines.forEach((line, index) => {
    const role = roleOf(index);
    if (role === "hook" || role === "chorus") return;
    const key = `${sectionOf(index)}:${normalize(line)}`;
    if (!normalize(line)) return;
    const first = seen.get(key);
    if (first !== undefined && first !== index) {
      issues.push(
        attach(
          {
            code: "repeat",
            severity: "error",
            lineIndex: index,
            message: "This non-hook line repeats an earlier bar. Write a new image.",
          },
          index,
        ),
      );
    } else seen.set(key, index);
  });

  const verses = new Map<string, string[]>();
  input.lines.forEach((line, index) => {
    if (roleOf(index) !== "verse") return;
    const list = verses.get(sectionOf(index)) ?? [];
    list.push(normalize(line));
    verses.set(sectionOf(index), list);
  });
  const verseEntries = [...verses.entries()];
  if (verseEntries.length >= 2) {
    const [firstId, firstLines] = verseEntries[0] ?? ["", []];
    const [secondId, secondLines] = verseEntries[1] ?? ["", []];
    if (firstId && secondId && firstLines && secondLines && firstLines.length > 0) {
      const second = new Set(secondLines);
      const shared = firstLines.filter((line) => second.has(line)).length;
      if (shared / firstLines.length >= 0.5) {
        const index = input.lines.findIndex((_, lineIndex) => sectionOf(lineIndex) === secondId);
        issues.push(
          attach(
            {
              code: "repeat",
              severity: "error",
              lineIndex: Math.max(0, index),
              message: "Verse 2 repeats at least half of Verse 1. Start from a different frame.",
            },
            Math.max(0, index),
          ),
        );
      }
    }
  }

  for (let start = 0; start < input.lines.length; start += 4) {
    const window = input.lines.slice(start, start + 4);
    if (window.length < 4) continue;
    const tokens = window.flatMap((line) => tokenize(line));
    if (!tokens.some((token) => isDistinctive(token, vocabulary))) {
      issues.push(
        attach(
          {
            code: "distinctive",
            severity: "error",
            lineIndex: start,
            message: "These four bars need one unexpected word. A name, an object, or a multi-syllable term.",
          },
          start,
        ),
      );
    }
  }

  if (input.lines.length >= 4) {
    const blob = input.lines.join(" ").toLowerCase();
    const hit = [...vocabulary].some((word) => wordPattern(word).test(blob));
    if (!hit) {
      issues.push({
        code: "vocabulary",
        severity: "warning",
        lineIndex: null,
        message: "None of this artist's vocabulary shows up yet.",
      });
    }
  }

  return issues;
}

export function applyLintReplacement(lines: readonly string[], issue: LintIssue): string[] {
  if (issue.lineIndex === null || !issue.from || !issue.to) return [...lines];
  const pattern = wordPattern(issue.from);
  return lines.map((line, index) => (index === issue.lineIndex ? line.replace(pattern, issue.to ?? line) : line));
}
