import { describe, expect, it } from "vitest";
import { constraintPrompt, draftGateMessage, draftLines, placeDraftLines } from "./aiDraft";

describe("ai draft", () => {
  it("builds a prompt that names the artist and bans cliché pairs", () => {
    const prompt = constraintPrompt({
      artistName: "Kendrick Lamar",
      epithet: "The Storyteller",
      bars: 4,
      themeLabel: "Cultural commentary",
      banned: ["fire/desire", "night/light"],
    });
    expect(prompt).toContain("Kendrick Lamar");
    expect(prompt).toContain("fire/desire");
    expect(prompt).toMatch(/clich/i);
    expect(prompt).toContain("4");
  });

  it("posts to an OpenAI-compatible chat endpoint and parses lines", async () => {
    const calls: Array<{ url: string; auth?: string; body: { model: string; messages: Array<{ content: string }> } }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({
        url: String(input),
        auth: new Headers(init?.headers).get("authorization") ?? undefined,
        body: JSON.parse(String(init?.body)) as { model: string; messages: Array<{ content: string }> },
      });
      return new Response(
        JSON.stringify({ choices: [{ message: { content: "porch light on the parish\ntruck bed in the dark" } }] }),
        { status: 200 },
      );
    };
    const lines = await draftLines({
      baseUrl: "http://127.0.0.1:11434",
      model: "llama3.2",
      apiKey: "local-key",
      prompt: "draft",
      fetchImpl,
    });
    expect(lines).toEqual(["porch light on the parish", "truck bed in the dark"]);
    expect(calls[0]?.url).toBe("http://127.0.0.1:11434/v1/chat/completions");
    expect(calls[0]?.auth).toBe("Bearer local-key");
    expect(calls[0]?.body.model).toBe("llama3.2");
    expect(calls[0]?.body.messages[0]?.content).toBe("draft");
  });

  it("omits the authorization header when no key is stored", async () => {
    let auth: string | null = "sent";
    const fetchImpl: typeof fetch = async (_input, init) => {
      auth = new Headers(init?.headers).get("authorization");
      return new Response(JSON.stringify({ choices: [{ message: { content: "one line" } }] }), { status: 200 });
    };
    await draftLines({ baseUrl: "http://localhost:11434/v1", model: "m", prompt: "p", fetchImpl });
    expect(auth).toBeNull();
  });

  it("rejects an empty endpoint instead of inventing lines", async () => {
    await expect(draftLines({ baseUrl: "  ", model: "m", prompt: "p" })).rejects.toThrow(/endpoint/i);
  });

  it("does not repeat a short draft across the hook and reports the real gate", () => {
    expect(placeDraftLines(["one", "two", "three", "four"], ["alpha"])).toEqual(["alpha", "two", "three", "four"]);
    expect(draftGateMessage(6)).toBe("Hook draft is in. The gate is 6/6.");
    expect(draftGateMessage(4)).toMatch(/4\/6/);
    expect(draftGateMessage(4)).not.toMatch(/DNA gate/i);
  });
});
