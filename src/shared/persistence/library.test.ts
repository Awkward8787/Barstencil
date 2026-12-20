import { describe, expect, it } from "vitest";
import { getArtist } from "../engine/artists";
import { composeSong } from "../engine/compose";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { deleteArtist, deleteSong, emptyLibrary, LibraryCorruptError, parseLibrary, upsertArtist, upsertSong } from "./library";
import { loadLibraryFromFile, saveLibraryToFile } from "./libraryFile";

const now = "2026-01-01T00:00:00.000Z";

describe("library store", () => {
  it("saves and deletes songs without a count cap", () => {
    let data = emptyLibrary();
    const songs = [1, 2, 3].map((seed) =>
      composeSong({ title: `Stencil ${seed}`, artistId: "larry-june", seed, now }),
    );
    for (const song of songs) data = upsertSong(data, song);
    expect(data.songs).toHaveLength(3);
    data = upsertSong(data, { ...songs[0]!, title: "Stencil 1 revised" });
    expect(data.songs).toHaveLength(3);
    expect(data.songs.find((song) => song.id === songs[0]!.id)?.title).toBe("Stencil 1 revised");
    data = deleteSong(data, songs[1]!.id);
    expect(data.songs.map((song) => song.id)).toEqual([songs[0]!.id, songs[2]!.id]);
  });

  it("stores custom artists and refuses to delete a built-in id", () => {
    const custom = { ...getArtist("huncho"), id: "custom-room", name: "Room Tape", custom: true };
    let data = upsertArtist(emptyLibrary(), custom);
    expect(data.artists).toHaveLength(1);
    data = deleteArtist(data, "kendrick-lamar");
    expect(data.artists).toHaveLength(1);
    data = deleteArtist(data, "custom-room");
    expect(data.artists).toHaveLength(0);
  });

  it("parses a library payload and drops malformed rows", () => {
    const song = composeSong({ title: "Kept", artistId: "usher", seed: 4, now });
    const parsed = parseLibrary(
      JSON.stringify({
        version: 1,
        songs: [song, { id: 12 }],
        artists: [{ id: "custom-room", name: "Room Tape", custom: true }],
        settings: { theme: "light", aiProvider: "ollama", aiBaseUrl: "http://127.0.0.1:11434", aiModel: "llama3.2", aiApiKey: "secret" },
      }),
    );
    expect(parsed.songs).toHaveLength(1);
    expect(parsed.songs[0]?.title).toBe("Kept");
    expect(parsed.settings.theme).toBe("light");
    expect(parsed.settings.aiApiKey).toBe("secret");
    expect(() => parseLibrary("{")).toThrow(LibraryCorruptError);
  });

  it("drops a song whose lines are not a real stencil", () => {
    const song = composeSong({ title: "Kept", artistId: "usher", seed: 4, now });
    const broken = { ...song, sections: [{ id: "verse", name: "Verse", role: "verse", bars: 1, lines: [{ id: "x" }] }] };
    const parsed = parseLibrary(JSON.stringify({ version: 1, songs: [song, broken, { id: "nope", title: "No sections" }], artists: [], settings: {} }));
    expect(parsed.songs.map((item) => item.title)).toEqual(["Kept"]);
    expect(parsed.songs[0]?.sections[0]?.lines[0]?.text.length).toBeGreaterThan(0);
  });

  it("writes the library atomically and quarantines a corrupt file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "barstencil-"));
    const file = path.join(dir, "library.json");
    const song = composeSong({ title: "Kept", artistId: "usher", seed: 4, now });
    const saved = saveLibraryToFile(file, upsertSong(emptyLibrary(), song));
    expect(saved.songs).toHaveLength(1);
    expect(fs.existsSync(`${file}.${process.pid}.tmp`)).toBe(false);
    expect(loadLibraryFromFile(file).data.songs[0]?.title).toBe("Kept");
    fs.writeFileSync(file, "{");
    const failed = loadLibraryFromFile(file);
    expect(failed.data.songs).toEqual([]);
    expect(failed.warning).toMatch(/moved aside/i);
    expect(fs.existsSync(file)).toBe(false);
    expect(fs.readdirSync(dir).some((name) => name.includes(".corrupt-"))).toBe(true);
  });
});
