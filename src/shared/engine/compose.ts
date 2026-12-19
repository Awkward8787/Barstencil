import { lintLyrics } from "./antiGeneric";
import { getArtist } from "./artists";
import { getTheme, imageChunks, themeHits } from "./themes";
import { getStructure } from "./structure";
import { syllableTarget } from "./flow";
import { analyzeHook } from "./hook";
import { KENDRICK_BREAKS, KENDRICK_END_BY_BAR, KENDRICK_INTERNAL_A, KENDRICK_INTERNAL_B, RHYME_FAMILIES } from "./lexicon";
import { countSyllables } from "./phonetics";
import { average, buildRhymeDiagram, endSchemeRunLengths } from "./rhyme";
import { bassNote, hatNote } from "./production";
import type {
  ArtistProfile,
  FlowPatternId,
  GateCheck,
  LintIssue,
  LyricLine,
  ProductionNotes,
  SongSection,
  SongTemplate,
  Voice,
} from "./types";
import type { ImageChunk } from "./themes";
import { editSectionBars } from "./structure";

export interface ConfidenceParts {
  bpmInRange: boolean;
  keyMatch: boolean;
  themeMatch: boolean;
  flowMatch: boolean;
  tensionMatch: boolean;
  hookFit: boolean;
  vocabularyFit: boolean;
  structureMatch: boolean;
  gateRatio: number;
  concrete: boolean;
}

export function confidenceScore(parts: ConfidenceParts): number {
  let score = 0;
  if (parts.bpmInRange) score += 10;
  if (parts.keyMatch) score += 5;
  if (parts.themeMatch) score += 15;
  if (parts.flowMatch) score += 10;
  if (parts.tensionMatch) score += 10;
  if (parts.hookFit) score += 10;
  if (parts.vocabularyFit) score += 10;
  if (parts.structureMatch) score += 10;
  score += Math.round(parts.gateRatio * 15);
  if (parts.concrete) score += 5;
  return Math.max(0, Math.min(100, score));
}

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error("Nothing to pick.");
  return item;
}

function flowOrder(base: FlowPatternId): FlowPatternId[] {
  const order: FlowPatternId[] = ["triplet", "melodic", "staccato"];
  const start = Math.max(0, order.indexOf(base));
  return [...order.slice(start), ...order.slice(0, start)];
}

function lineFlow(artist: ArtistProfile, role: SongSection["role"], bar: number): { flow: FlowPatternId; switchBefore: boolean } {
  if (role === "hook" || role === "chorus") {
    if (artist.hookIsFlow) return { flow: artist.defaultFlow, switchBefore: false };
    if (artist.delivery.includes("sung") && artist.delivery.includes("rapped")) {
      return { flow: bar % 2 === 1 ? "melodic" : "staccato", switchBefore: false };
    }
    return { flow: artist.defaultFlow, switchBefore: false };
  }
  const order = flowOrder(artist.defaultFlow);
  const steps = Math.floor((bar - 1) / artist.switchEvery);
  return {
    flow: order[steps % order.length] ?? artist.defaultFlow,
    switchBefore: bar > 1 && (bar - 1) % artist.switchEvery === 0,
  };
}

function voiceFor(artist: ArtistProfile, role: SongSection["role"], bar: number): Voice {
  if (artist.staggerVoices) {
    const cycle: Voice[] = ["lead", "answer", "stack"];
    return cycle[(bar - 1) % cycle.length] ?? "lead";
  }
  if ((role === "hook" || role === "chorus") && /wider/i.test(artist.vocal.leadVsAdlib) && bar % 4 === 0) return "stack";
  return "lead";
}

function fillBudget(budget: number, chunks: ImageChunk[], rng: () => number): string {
  const parts: string[] = [];
  let left = budget;
  let guard = 0;
  while (left > 0 && guard < 24) {
    guard += 1;
    const options = chunks.filter((chunk) => chunk.syllables <= left);
    if (options.length === 0) {
      parts.push("brick");
      left -= 1;
      continue;
    }
    const choice = options[Math.floor(rng() * options.length)];
    if (!choice) break;
    parts.push(choice.text);
    left -= choice.syllables;
  }
  return parts.join(" ");
}

function simpleLine(artist: ArtistProfile, themeId: string, flow: FlowPatternId, bar: number, rng: () => number): string {
  const families = artist.minRhymeSyllables >= 3 ? RHYME_FAMILIES[4] : flow === "staccato" ? RHYME_FAMILIES[1] : RHYME_FAMILIES[2];
  const group = families[Math.floor((bar - 1) / 2) % families.length] ?? families[0];
  if (!group || !group[0]) return "receipt on the table";
  const end = group[(bar - 1) % group.length] ?? group[0];
  const chunks = imageChunks(themeId);
  const body = fillBudget(Math.max(0, syllableTarget(flow) - countSyllables(end)), chunks, rng);
  return `receipt ${body} ${end}`.replace(/\s+/g, " ").trim();
}

function kendrickLine(bar: number): { text: string; monologue: boolean } {
  const broken = KENDRICK_BREAKS[bar];
  if (broken) return broken;
  const end = KENDRICK_END_BY_BAR[bar] ?? "fatality";
  const first = KENDRICK_INTERNAL_A[(bar - 1) % KENDRICK_INTERNAL_A.length] ?? "ability";
  const second = KENDRICK_INTERNAL_B[(bar - 1) % KENDRICK_INTERNAL_B.length] ?? "dedication";
  return { text: `${first}, ${second}, ${end}`, monologue: false };
}

function generateLines(artist: ArtistProfile, section: SongSection, themeId: string, rng: () => number): LyricLine[] {
  const anchor = artist.multiScheme && artist.breakPattern && section.role === "verse" && section.bars >= 16;
  const lines: LyricLine[] = [];
  for (let bar = 1; bar <= section.bars; bar += 1) {
    const motion = lineFlow(artist, section.role, bar);
    let text = artist.hookPhrase;
    let monologue = false;
    if (section.role !== "hook" && section.role !== "chorus") {
      if (anchor) {
        const built = kendrickLine(bar);
        text = built.text;
        monologue = built.monologue && artist.monologue;
      } else {
        text = simpleLine(artist, themeId, motion.flow, bar, rng);
      }
    }
    const adlib = artist.adlib.bank[(bar - 1) % artist.adlib.bank.length] ?? "yeah";
    lines.push({
      id: `${section.id}-bar-${bar}`,
      bar,
      text,
      flow: motion.flow,
      switchBefore: motion.switchBefore,
      adlib,
      voice: voiceFor(artist, section.role, bar),
      monologue,
    });
  }
  return lines;
}

function prefix(line: LyricLine, phrase: string): void {
  if (!phrase || line.text.toLowerCase().includes(phrase.toLowerCase())) return;
  line.text = `${phrase}, ${line.text}`;
}

function songText(sections: SongSection[]): string {
  return sections.flatMap((section) => section.lines.map((line) => line.text)).join("\n");
}

function modeMatches(flows: FlowPatternId[], preferred: FlowPatternId): boolean {
  const counts = new Map<FlowPatternId, number>();
  for (const flow of flows) counts.set(flow, (counts.get(flow) ?? 0) + 1);
  const preferredCount = counts.get(preferred) ?? 0;
  for (const count of counts.values()) if (count > preferredCount) return false;
  return preferredCount > 0;
}

function tensionMatches(song: SongTemplate, artist: ArtistProfile): boolean {
  const verse = song.sections.find((section) => section.role === "verse");
  if (!verse) return false;
  if (artist.tensionArc && artist.tensionArc.length === 3) {
    const ends = song.rhymeDiagram.cells.filter((cell) => cell.sectionId === verse.id && cell.position === "end");
    const first = average(endSchemeRunLengths(ends.filter((cell) => cell.bar <= 5), verse.id));
    const middle = average(
      endSchemeRunLengths(
        ends.filter((cell) => cell.bar >= 6 && cell.bar <= 10),
        verse.id,
      ),
    );
    return first > middle;
  }
  const lengths = song.sections
    .filter((section) => section.role === "verse")
    .flatMap((section) => endSchemeRunLengths(song.rhymeDiagram.cells, section.id));
  const measured = average(lengths);
  const target = artist.tension === "slow" ? 4 : artist.tension === "fast" ? 1 : 2;
  return Math.abs(measured - target) <= 1;
}

function buildChecks(song: SongTemplate, themeHitCount: number): GateCheck[] {
  const verses = song.sections.filter((section) => section.role === "verse");
  const rhymePass = verses.every((section) => {
    const lengths = endSchemeRunLengths(song.rhymeDiagram.cells, section.id);
    if (lengths.length < 2) return false;
    const mean = average(lengths);
    return mean >= 2 && mean <= 4;
  });
  const hookPass =
    song.hook.melodicSimplicity >= 70 &&
    song.hook.repetitionCount >= 2 &&
    song.hook.centralPhraseCount >= 1 &&
    song.hook.centralPhraseCount <= 2;
  const lines = song.sections.flatMap((section) => section.lines);
  const adlibs = lines.filter((line) => line.adlib.trim().length > 0).length;
  const adlibPass = lines.length > 0 && adlibs >= Math.ceil(lines.length / 4);
  const switchPass = verses.every((section) => section.lines.some((line) => line.switchBefore));
  const themePass = themeHitCount >= 2;
  const clichePass = !song.lint.some((issue) => issue.code === "cliche");
  return [
    {
      id: "rhyme-switches",
      label: "Rhyme switches every 2–4 bars",
      pass: rhymePass,
      detail: rhymePass ? "End-rhyme runs sit between 2 and 4 bars." : "End rhymes hold too long or change every bar.",
    },
    {
      id: "hummable-hook",
      label: "One-listen hummable hook",
      pass: hookPass,
      detail: `Simplicity ${song.hook.melodicSimplicity}, repeated ${song.hook.repetitionCount} times, ${song.hook.centralPhraseCount} central phrase.`,
    },
    {
      id: "adlib-space",
      label: "Dedicated ad-lib space",
      pass: adlibPass,
      detail: adlibPass ? "Beat 4 has an ad-lib pocket on the grid." : "The beat-4 pocket is empty.",
    },
    {
      id: "flow-switch",
      label: "At least one flow switch per verse",
      pass: switchPass,
      detail: switchPass ? "Each verse changes flow." : "A verse stays on one flow.",
    },
    {
      id: "theme-alignment",
      label: "Theme alignment",
      pass: themePass,
      detail: themePass ? `${themeHitCount} theme images show up in the lyric.` : "The lyric misses the theme's objects.",
    },
    {
      id: "cliches",
      label: "Zero generic clichés",
      pass: clichePass,
      detail: clichePass ? "No worn rhyme pairs in the lyric." : "A cliché pair is still in the lyric.",
    },
  ];
}

function reanalyze(song: SongTemplate): SongTemplate {
  const theme = getTheme(song.themeId);
  const diagram = buildRhymeDiagram(song.sections, song.artist.breakPattern);
  const hookLines = song.sections
    .filter((section) => section.role === "hook" || section.role === "chorus")
    .flatMap((section) => section.lines.map((line) => ({ text: line.text, flow: line.flow })));
  const hook = analyzeHook(hookLines);
  const flat = song.sections.flatMap((section) =>
    section.lines.map((line) => ({ text: line.text, sectionId: section.id, lineId: line.id })),
  );
  const lint = lintLyrics({
    lines: flat.map((line) => line.text),
    vocabulary: song.artist.vocabulary,
    dialect: song.artist.dialect,
    imagery: theme.imagery,
    refs: flat.map((line) => ({ sectionId: line.sectionId, lineId: line.lineId })),
  });
  const text = songText(song.sections);
  const hits = themeHits(text, theme);
  const draft: SongTemplate = { ...song, rhymeDiagram: diagram, hook, lint, validation: { checks: [], passed: 0 } };
  const checks = buildChecks(draft, hits.length);
  const passed = checks.filter((check) => check.pass).length;
  const vocabHits = song.artist.vocabulary.filter((word) => new RegExp(`\\b${word}\\b`, "i").test(text)).length;
  const flows = song.sections.flatMap((section) => section.lines.map((line) => line.flow));
  const confidence = confidenceScore({
    bpmInRange: song.bpm >= song.artist.bpmMin && song.bpm <= song.artist.bpmMax,
    keyMatch: song.artist.keys.includes(song.key),
    themeMatch: hits.length >= 2,
    flowMatch: modeMatches(flows, song.artist.defaultFlow),
    tensionMatch: tensionMatches(draft, song.artist),
    hookFit: hook.melodicSimplicity >= 70 && hook.repetitionCount >= 2 && hook.centralPhraseCount <= 2 && hook.centralPhraseCount >= 1,
    vocabularyFit: vocabHits >= 2,
    structureMatch: song.structureId === song.artist.structureId,
    gateRatio: checks.length === 0 ? 0 : passed / checks.length,
    concrete: hits.length > 0 || /\b(truck|phone|glass|receipt|porch|leather|keys|pillow)\b/i.test(text),
  });
  const phrase = hook.centralPhrases[0] ?? song.artist.hookPhrase;
  const why = [
    ...song.artist.whyPatterns.slice(0, 3),
    `The hook “${phrase}” repeats ${hook.repetitionCount} times at simplicity ${hook.melodicSimplicity}.`,
    `${song.artist.name} is pocketed at ${song.bpm} BPM in ${song.key}.`,
  ];
  return {
    ...draft,
    confidence,
    whyThisWorks: why,
    validation: { checks, passed },
  };
}

export interface ComposeInput {
  title: string;
  artistId: string;
  themeId?: string;
  structureId?: string;
  seed?: number;
  now?: string;
  customArtists?: ArtistProfile[];
}

export function composeSong(input: ComposeInput): SongTemplate {
  const artist = input.customArtists?.find((item) => item.id === input.artistId) ?? getArtist(input.artistId);
  const theme = getTheme(input.themeId ?? artist.themes[0] ?? "street-economy");
  const structure = getStructure(input.structureId ?? artist.structureId);
  const seed = input.seed ?? hashSeed(`${input.title}:${artist.id}`);
  const rng = mulberry32(seed || 1);
  const progression = pick(rng, artist.progressions);
  const bpm = artist.bpmMin + Math.floor(rng() * (artist.bpmMax - artist.bpmMin + 1));
  const key = pick(rng, artist.keys);
  const now = input.now ?? new Date().toISOString();
  const sections: SongSection[] = structure.sections.map((section) => ({
    ...section,
    lines: generateLines(artist, { ...section, lines: [] }, theme.id, rng),
  }));
  const firstVerse = sections.find((section) => section.role === "verse");
  const firstLine = firstVerse?.lines[0];
  if (firstLine && artist.callbackWord) prefix(firstLine, artist.callbackWord);
  if (artist.continuityMotif) {
    for (const section of sections.filter((item) => item.role === "outro")) {
      for (const line of section.lines) prefix(line, artist.continuityMotif);
    }
  }
  if (themeHits(songText(sections), theme).length < 2 && firstLine) {
    const [first, second] = theme.imagery;
    if (first) prefix(firstLine, first);
    if (second) prefix(firstLine, second);
  }
  const production: ProductionNotes = {
    bpm,
    key,
    progressionName: progression.name,
    chords: [...progression.chords],
    hatDensity: artist.hatDensity,
    hatNote: hatNote(artist.hatDensity),
    eightOhEight: artist.eightOhEight,
    eightOhEightNote: bassNote(artist.eightOhEight),
    vocal: { ...artist.vocal },
  };
  const draft: SongTemplate = {
    id: `bs-${seed.toString(16)}-${hashSeed(input.title).toString(16)}`,
    title: input.title,
    createdAt: now,
    updatedAt: now,
    artistId: artist.id,
    artistName: artist.name,
    epithet: artist.epithet,
    artist,
    confidence: 0,
    themeId: theme.id,
    bpm,
    key,
    intent: artist.intent,
    continuityMotif: artist.continuityMotif,
    structureId: structure.id,
    structureName: structure.name,
    sections,
    rhymeDiagram: { cells: [], legend: [] },
    hook: analyzeHook([]),
    production,
    whyThisWorks: [],
    validation: { checks: [], passed: 0 },
    lint: [],
  };
  return reanalyze(draft);
}

export function updateLine(
  song: SongTemplate,
  sectionId: string,
  lineId: string,
  patch: Partial<Pick<LyricLine, "text" | "adlib" | "flow">>,
): SongTemplate {
  const next = structuredClone(song);
  const line = next.sections.find((section) => section.id === sectionId)?.lines.find((item) => item.id === lineId);
  if (!line) return song;
  if (patch.text !== undefined) line.text = patch.text;
  if (patch.adlib !== undefined) line.adlib = patch.adlib;
  if (patch.flow !== undefined) line.flow = patch.flow;
  next.updatedAt = song.updatedAt;
  return reanalyze(next);
}

export function updateLineText(song: SongTemplate, sectionId: string, lineId: string, text: string): SongTemplate {
  return updateLine(song, sectionId, lineId, { text });
}

export function withTransport(song: SongTemplate, bpm: number, key: string): SongTemplate {
  const next = structuredClone(song);
  const safeBpm = Math.min(200, Math.max(60, Math.round(bpm)));
  next.bpm = safeBpm;
  next.key = key;
  next.production.bpm = safeBpm;
  next.production.key = key;
  return reanalyze(next);
}

export function resizeSection(song: SongTemplate, sectionId: string, bars: number): SongTemplate {
  const shell = {
    id: song.structureId,
    name: song.structureName,
    summary: "",
    sections: song.sections.map(({ lines: _lines, ...section }) => ({ ...section })),
  };
  const edited = editSectionBars(shell, sectionId, bars);
  const next = structuredClone(song);
  const section = next.sections.find((item) => item.id === sectionId);
  const target = edited.sections.find((item) => item.id === sectionId);
  if (!section || !target) return song;
  section.bars = target.bars;
  section.minBars = target.minBars;
  section.maxBars = target.maxBars;
  const rng = mulberry32(hashSeed(`${song.id}:${sectionId}:${section.bars}`));
  section.lines = generateLines(song.artist, section, song.themeId, rng);
  return reanalyze(next);
}

export function applySongReplacement(song: SongTemplate, issue: LintIssue): SongTemplate {
  if (!issue.from || !issue.to) return song;
  const next = structuredClone(song);
  const section = next.sections.find((item) => item.id === issue.sectionId);
  const line = section?.lines.find((item) => item.id === issue.lineId);
  if (!line) return song;
  line.text = line.text.replace(new RegExp(`\\b${issue.from}\\b`, "i"), issue.to);
  return reanalyze(next);
}
