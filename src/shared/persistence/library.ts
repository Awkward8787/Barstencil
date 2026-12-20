import { artistFromDraft } from "../engine/artists";
import { analyzeHook } from "../engine/hook";
import type { ArtistProfile, SongTemplate } from "../engine/types";

export class LibraryCorruptError extends Error {
  constructor(message = "Library file is not valid JSON.") {
    super(message);
    this.name = "LibraryCorruptError";
  }
}

export interface AppSettings {
  theme: "dark" | "light";
  aiProvider: "none" | "ollama" | "openai-compatible";
  aiBaseUrl: string;
  aiModel: string;
  aiApiKey: string;
}

export interface LibraryData {
  version: 1;
  songs: SongTemplate[];
  artists: ArtistProfile[];
  settings: AppSettings;
}

export function defaultSettings(): AppSettings {
  return { theme: "dark", aiProvider: "none", aiBaseUrl: "", aiModel: "", aiApiKey: "" };
}

export function emptyLibrary(): LibraryData {
  return { version: 1, songs: [], artists: [], settings: defaultSettings() };
}

export function upsertSong(data: LibraryData, song: SongTemplate): LibraryData {
  const songs = data.songs.some((item) => item.id === song.id)
    ? data.songs.map((item) => (item.id === song.id ? song : item))
    : [...data.songs, song];
  return { ...data, songs };
}

export function deleteSong(data: LibraryData, id: string): LibraryData {
  return { ...data, songs: data.songs.filter((song) => song.id !== id) };
}

export function upsertArtist(data: LibraryData, artist: ArtistProfile): LibraryData {
  const artists = data.artists.some((item) => item.id === artist.id)
    ? data.artists.map((item) => (item.id === artist.id ? artist : item))
    : [...data.artists, artist];
  return { ...data, artists };
}

export function deleteArtist(data: LibraryData, id: string): LibraryData {
  return { ...data, artists: data.artists.filter((artist) => artist.id !== id) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLine(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.text === "string" && typeof value.bar === "number" && typeof value.flow === "string";
}

function isSection(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.role === "string" &&
    typeof value.bars === "number" &&
    Array.isArray(value.lines) &&
    value.lines.every(isLine)
  );
}

function sanitizeSong(value: unknown): SongTemplate | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.title !== "string") return null;
  if (!Array.isArray(value.sections) || value.sections.length === 0 || !value.sections.every(isSection)) return null;
  if (!isRecord(value.artist) || typeof value.artist.id !== "string" || typeof value.artist.name !== "string") return null;
  const song = value as unknown as SongTemplate;
  const artistName = typeof song.artistName === "string" ? song.artistName : song.artist.name;
  return {
    ...song,
    artistName,
    epithet: typeof song.epithet === "string" ? song.epithet : "",
    confidence: typeof song.confidence === "number" ? song.confidence : 0,
    bpm: typeof song.bpm === "number" ? song.bpm : 120,
    key: typeof song.key === "string" ? song.key : "C minor",
    themeId: typeof song.themeId === "string" ? song.themeId : "street-economy",
    intent: typeof song.intent === "string" ? song.intent : "",
    sections: song.sections,
    lint: Array.isArray(song.lint) ? song.lint : [],
    rhymeDiagram:
      song.rhymeDiagram && Array.isArray(song.rhymeDiagram.cells)
        ? song.rhymeDiagram
        : { cells: [], legend: [] },
    validation:
      song.validation && Array.isArray(song.validation.checks) ? song.validation : { checks: [], passed: 0 },
    hook: song.hook && Array.isArray(song.hook.notes) ? song.hook : analyzeHook([]),
    production: song.production ?? {
      bpm: song.bpm ?? 120,
      key: song.key ?? "C minor",
      progressionName: "Custom",
      chords: [],
      hatDensity: "sparse",
      hatNote: "",
      eightOhEight: "backbeat",
      eightOhEightNote: "",
      vocal: song.artist.vocal,
    },
    whyThisWorks: Array.isArray(song.whyThisWorks) ? song.whyThisWorks : [],
  };
}

export function parseLibrary(raw: string): LibraryData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new LibraryCorruptError();
  }
  if (!isRecord(parsed)) throw new LibraryCorruptError("Library file is not an object.");
  const songs = Array.isArray(parsed.songs) ? parsed.songs.flatMap((song) => {
    const clean = sanitizeSong(song);
    return clean ? [clean] : [];
  }) : [];
  const artists = Array.isArray(parsed.artists)
    ? parsed.artists.flatMap((artist) => {
        if (!isRecord(artist) || typeof artist.id !== "string" || typeof artist.name !== "string" || artist.custom !== true) {
          return [];
        }
        return [artistFromDraft(artist as Partial<ArtistProfile> & { id: string; name: string })];
      })
    : [];
  const settings = isRecord(parsed.settings) ? { ...defaultSettings(), ...(parsed.settings as Partial<AppSettings>) } : defaultSettings();
  if (settings.theme !== "light" && settings.theme !== "dark") settings.theme = "dark";
  if (settings.aiProvider !== "ollama" && settings.aiProvider !== "openai-compatible") settings.aiProvider = "none";
  return { version: 1, songs, artists, settings };
}

