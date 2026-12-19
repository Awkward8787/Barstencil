import { countPhraseSyllables } from "./phonetics";
import type { FlowPatternId, HookAnalysis } from "./types";
import { syllableTarget } from "./flow";

export function normalizeLine(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function analyzeHook(lines: Array<{ text: string; flow: FlowPatternId }>): HookAnalysis {
  if (lines.length === 0) {
    return {
      centralPhrases: [],
      centralPhraseCount: 0,
      repetitionCount: 0,
      melodicSimplicity: 0,
      emotionalDirectness: 0,
      rhythmicLock: 0,
      dualDelivery: false,
      notes: ["No hook lines in this stencil yet."],
    };
  }
  const norms = lines.map((line) => normalizeLine(line.text));
  const counts = new Map<string, number>();
  for (const line of norms) counts.set(line, (counts.get(line) ?? 0) + 1);
  const repeated = [...counts.entries()].filter((entry) => entry[1] >= 2).sort((a, b) => b[1] - a[1]);
  const centralPhrases = repeated.map(([phrase]) => phrase);
  const repetitionCount = repeated[0]?.[1] ?? 1;
  const tokens = norms.flatMap((line) => line.split(" ").filter(Boolean));
  const uniqueTokens = new Set(tokens).size;
  const lineRepeat = 1 - new Set(norms).size / norms.length;
  const tokenRepeat = tokens.length === 0 ? 0 : 1 - uniqueTokens / tokens.length;
  const avgWords = tokens.length / norms.length;
  const avgSyllables = average(norms.map((line) => countPhraseSyllables(line)));
  let simplicity = lineRepeat * 60 + tokenRepeat * 30 + Math.max(0, 8 - avgWords) * 5;
  simplicity += avgSyllables <= 8 ? 20 : Math.max(0, 20 - (avgSyllables - 8) * 4);
  const direct = /\b(i|me|my|you|your|you're|we|us|our|don't|dont)\b/i;
  const emotion = /\b(trust|doubt|want|leave|stay|lonely|proud|scared|broke|loyal|love|hate|miss|call|hold|fear|hope|regret|sorry|cold|alone|reach)\b/i;
  let points = 0;
  for (const line of norms) {
    const hasDirect = direct.test(line);
    const hasEmotion = emotion.test(line);
    if (hasDirect && hasEmotion) points += 1;
    else if (hasDirect || hasEmotion) points += 0.65;
  }
  const flows = new Set(lines.map((line) => line.flow));
  const dualDelivery = flows.has("melodic") && (flows.has("triplet") || flows.has("staccato"));
  const lockScores = lines.map((line) => {
    const diff = Math.abs(countPhraseSyllables(line.text) - syllableTarget(line.flow));
    return Math.max(0, 100 - diff * 12);
  });
  const simplicityScore = clamp(Math.round(simplicity), 0, 100);
  const directScore = clamp(Math.round((points / lines.length) * 100), 0, 100);
  const lockScore = clamp(Math.round(average(lockScores)), 0, 100);
  return {
    centralPhrases,
    centralPhraseCount: centralPhrases.length,
    repetitionCount,
    melodicSimplicity: simplicityScore,
    emotionalDirectness: directScore,
    rhythmicLock: lockScore,
    dualDelivery,
    notes: [
      `Central phrase repeats ${repetitionCount} time${repetitionCount === 1 ? "" : "s"}.`,
      `${centralPhrases.length} central phrase${centralPhrases.length === 1 ? "" : "s"} (keep this at 1 or 2).`,
      `Melodic simplicity ${simplicityScore}, emotional directness ${directScore}, grid lock ${lockScore}.`,
      dualDelivery
        ? "Hook carries both a sung contour and a rapped contour."
        : "Hook uses one delivery. Add a sung or rapped answer if the DNA asks for both.",
    ],
  };
}
