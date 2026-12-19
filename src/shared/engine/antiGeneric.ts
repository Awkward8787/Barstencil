import {
  ABSTRACT_WORDS,
  CLICHE_PAIRS,
  CLICHE_REPLACEMENTS,
  CONCRETE_WORDS,
  DIALECT_MARKERS,
  STOP_WORDS,
} from "./lexicon";
import { countSyllables } from "./phonetics";
import type { Dialect, LintIssue } from "./types";

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordPattern(word: string): RegExp {
  return new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
}

function lineIndexes(lines: readonly string[], word: string): number[] {
  const pattern = wordPattern(word);
  const indexes: number[] = [];
  lines.forEach((line, index) => {
    if (pattern.test(line)) indexes.push(index);
  });
  return indexes;
}

function isDistinctive(word: string, vocabulary: ReadonlySet<string>): boolean {
  const token = word.toLowerCase().replace(/'/g, "");
  if (!token || STOP_WORDS.has(token)) return false;
  if (vocabulary.has(token)) return true;
  return token.length >= 5 && countSyllables(token) >= 2;
}

function dialectGroups(line: string): string[] {
  const hits: string[] = [];
  for (const [name, markers] of Object.entries(DIALECT_MARKERS) as Array<[string, string[]]>) {
    if (markers.some((marker) => wordPattern(marker).test(line))) hits.push(name);
  }
  return hits;
}

export function lintLyrics(input: {
  lines: readonly string[];
  vocabulary: readonly string[];
  dialect: Dialect;
  imagery: readonly string[];
  refs?: ReadonlyArray<{ sectionId: string; lineId: string } | undefined>;
}): LintIssue[] {
  const issues: LintIssue[] = [];
  const vocabulary = new Set(input.vocabulary.map((word) => word.toLowerCase()));
  const attach = (issue: LintIssue, index: number | null): LintIssue => {
    if (index === null) return issue;
    const ref = input.refs?.[index];
    return ref ? { ...issue, sectionId: ref.sectionId, lineId: ref.lineId } : issue;
  };

  for (const [first, second] of CLICHE_PAIRS) {
    const firstHits = lineIndexes(input.lines, first);
    const secondHits = lineIndexes(input.lines, second);
    if (firstHits.length === 0 || secondHits.length === 0) continue;
    const lineIndex = Math.max(...secondHits);
    issues.push(
      attach(
        {
          code: "cliche",
          severity: "error",
          lineIndex,
          from: second,
          to: CLICHE_REPLACEMENTS[second] ?? "brick",
          message: `“${first} / ${second}” is a worn pair. Swap “${second}” for a concrete rhyme.`,
        },
        lineIndex,
      ),
    );
  }

  input.lines.forEach((line, index) => {
    const tokens = tokenize(line);
    const abstract = tokens.some((token) => ABSTRACT_WORDS.has(token));
    const concrete =
      tokens.some((token) => CONCRETE_WORDS.has(token)) ||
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
    const groups = dialectGroups(line);
    const foreign = groups.filter((group) => group !== input.dialect);
    const mixed = input.dialect === "general" ? groups.length >= 2 : foreign.length > 0;
    if (mixed) {
      issues.push(
        attach(
          {
            code: "dialect",
            severity: "error",
            lineIndex: index,
            message: `Dialect markers clash (${groups.join(", ")}). Keep one region in the verse.`,
          },
          index,
        ),
      );
    }
  });

  for (let start = 0; start < input.lines.length; start += 4) {
    const window = input.lines.slice(start, start + 4);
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
