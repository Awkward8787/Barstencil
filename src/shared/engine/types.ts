export type FlowPatternId = "triplet" | "staccato" | "melodic";
export type Beat = 1 | 2 | 3 | 4;
export type Voice = "lead" | "answer" | "stack";
export type Tension = "slow" | "fast" | "intermediate";
export type Dialect = "general" | "gulf" | "bay" | "atlanta";
export type SectionRole = "intro" | "hook" | "verse" | "pre-hook" | "chorus" | "bridge" | "outro";
export type HatDensity = "sparse" | "rolling" | "triplet";
export type BassPattern = "backbeat" | "syncopated" | "sustain";

export interface VocalChain {
  retune: string;
  reverb: string;
  delay: string;
  leadVsAdlib: string;
}

export interface ChordProgression {
  name: string;
  chords: string[];
}

export interface ArtistProfile {
  id: string;
  name: string;
  epithet: string;
  summary: string;
  custom: boolean;
  lazyRhyme: boolean;
  minRhymeSyllables: number;
  maxRhymeSyllables: number;
  endRhymeBeats: Beat[];
  breakPattern: boolean;
  tension: Tension;
  tensionArc?: Tension[];
  multiScheme: boolean;
  flowSwitchesPerVerse: { min: number; max: number };
  switchEvery: number;
  defaultFlow: FlowPatternId;
  hookIsFlow: boolean;
  staggerVoices: boolean;
  adlib: { pocket: boolean; style: string; bank: string[] };
  themes: string[];
  vocabulary: string[];
  dialect: Dialect;
  allusions: string[];
  bpmMin: number;
  bpmMax: number;
  keys: string[];
  progressions: ChordProgression[];
  hatDensity: HatDensity;
  eightOhEight: BassPattern;
  vocal: VocalChain;
  structureId: string;
  delivery: Array<"sung" | "rapped">;
  whyPatterns: string[];
  monologue: boolean;
  unreliableNarrator: boolean;
  albumContinuity: boolean;
  hookPhrase: string;
  intent: string;
  continuityMotif: string;
  callbackWord: string;
}

export interface LyricLine {
  id: string;
  bar: number;
  text: string;
  flow: FlowPatternId;
  switchBefore: boolean;
  adlib: string;
  voice: Voice;
  monologue: boolean;
}

export interface SongSection {
  id: string;
  name: string;
  role: SectionRole;
  bars: number;
  minBars: number;
  maxBars: number;
  lines: LyricLine[];
}

export interface RhymeCell {
  sectionId: string;
  bar: number;
  beat: Beat;
  word: string;
  scheme: string;
  position: "end" | "internal";
}

export interface RhymeDiagram {
  cells: RhymeCell[];
  legend: string[];
}

export interface HookAnalysis {
  centralPhrases: string[];
  centralPhraseCount: number;
  repetitionCount: number;
  melodicSimplicity: number;
  emotionalDirectness: number;
  rhythmicLock: number;
  dualDelivery: boolean;
  notes: string[];
}

export interface ProductionNotes {
  bpm: number;
  key: string;
  progressionName: string;
  chords: string[];
  hatDensity: HatDensity;
  hatNote: string;
  eightOhEight: BassPattern;
  eightOhEightNote: string;
  vocal: VocalChain;
}

export interface LintIssue {
  code: "cliche" | "abstract" | "vocabulary" | "distinctive" | "dialect" | "grammar" | "repeat" | "meta" | "soup" | "slogan";
  severity: "error" | "warning";
  message: string;
  lineIndex: number | null;
  sectionId?: string;
  lineId?: string;
  from?: string;
  to?: string;
}

export interface GateCheck {
  id: "rhyme-switches" | "hummable-hook" | "adlib-space" | "flow-switch" | "theme-alignment" | "cliches";
  label: string;
  pass: boolean;
  detail: string;
}

export interface SongTemplate {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  artistId: string;
  artistName: string;
  epithet: string;
  artist: ArtistProfile;
  confidence: number;
  themeId: string;
  bpm: number;
  key: string;
  intent: string;
  continuityMotif: string;
  structureId: string;
  structureName: string;
  sections: SongSection[];
  rhymeDiagram: RhymeDiagram;
  hook: HookAnalysis;
  production: ProductionNotes;
  whyThisWorks: string[];
  validation: { checks: GateCheck[]; passed: number };
  lint: LintIssue[];
}
