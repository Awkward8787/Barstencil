import { describe, expect, it } from "vitest";
import { getArtist } from "../engine/artists";
import { composeSong } from "../engine/compose";
import { deleteArtist, deleteSong, emptyLibrary, parseLibrary, upsertArtist, upsertSong } from "./library";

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
    expect(parseLibrary("{")).toEqual(emptyLibrary());
  });
});
