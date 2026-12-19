import { artistFromDraft } from "../engine/artists";
import type { ArtistProfile, SongTemplate } from "../engine/types";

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

export function parseLibrary(raw: string): LibraryData {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return emptyLibrary();
    const songs = Array.isArray(parsed.songs)
      ? parsed.songs.filter((song): song is SongTemplate => isRecord(song) && typeof song.id === "string" && typeof song.title === "string")
      : [];
    const artists = Array.isArray(parsed.artists)
      ? parsed.artists.flatMap((artist) => {
          if (!isRecord(artist) || typeof artist.id !== "string" || typeof artist.name !== "string" || artist.custom !== true) {
            return [];
          }
          return [artistFromDraft(artist as Partial<ArtistProfile> & { id: string; name: string })];
        })
      : [];
    const settings = isRecord(parsed.settings) ? { ...defaultSettings(), ...parsed.settings } : defaultSettings();
    if (settings.theme !== "light" && settings.theme !== "dark") settings.theme = "dark";
    if (settings.aiProvider !== "ollama" && settings.aiProvider !== "openai-compatible") settings.aiProvider = "none";
    return { version: 1, songs, artists, settings };
  } catch {
    return emptyLibrary();
  }
}
