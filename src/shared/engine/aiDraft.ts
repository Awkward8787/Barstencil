export function constraintPrompt(input: {
  artistName: string;
  epithet: string;
  bars: number;
  themeLabel: string;
  banned: readonly string[];
}): string {
  return [
    `Draft ${input.bars} bars in the pocket of ${input.artistName} (${input.epithet}).`,
    `Theme: ${input.themeLabel}.`,
    "Use concrete objects. Keep one or two central hook phrases.",
    "Place a beat-4 ad-lib pocket and at least one flow switch in a verse.",
    `Reject cliché rhyme pairs: ${input.banned.join(", ")}.`,
    "Return only the lines, one bar per line, with no commentary.",
  ].join("\n");
}

function chatUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/$/, "");
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  if (trimmed.endsWith("/v1")) return `${trimmed}/chat/completions`;
  return `${trimmed}/v1/chat/completions`;
}

export function placeDraftLines(existing: readonly string[], drafted: readonly string[]): string[] {
  return existing.map((line, index) => drafted[index] ?? line);
}

export function draftGateMessage(passed: number, total = 6): string {
  if (passed === total) return `Hook draft is in. The gate is ${passed}/${total}.`;
  return `Hook draft is in. The gate is ${passed}/${total}. Revise the lines the linter marked.`;
}

export async function draftLines(input: {
  baseUrl: string;
  model: string;
  apiKey?: string;
  prompt: string;
  fetchImpl?: typeof fetch;
}): Promise<string[]> {
  if (!input.baseUrl.trim()) throw new Error("Add an endpoint in Settings before drafting.");
  const fetcher = input.fetchImpl ?? fetch;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (input.apiKey) headers.authorization = `Bearer ${input.apiKey}`;
  const response = await fetcher(chatUrl(input.baseUrl), {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: input.model,
      messages: [{ role: "user", content: input.prompt }],
      temperature: 0.7,
    }),
  });
  if (!response.ok) throw new Error(`Endpoint returned ${response.status}.`);
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content ?? "";
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*\d.)\s]+/, "").trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) throw new Error("The endpoint returned no lines.");
  return lines;
}
