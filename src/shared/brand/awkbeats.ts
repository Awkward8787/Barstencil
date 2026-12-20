const ALLOWED_HOSTS = new Set(["awkbeats.com", "www.awkbeats.com"]);

export const AWKBEATS_URL = "https://awkbeats.com";

export const AWKBEATS_BADGE = {
  plate: "#000000",
  kicker: "#B8B8B8",
  name: "#FBBF24",
  trim: "#7C3AED",
} as const;

const CREDIT_LINE = "Powered by AWKbeats (https://awkbeats.com)";

function hasForbiddenCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 31 || code === 127 || value[index] === "\\") return true;
  }
  return false;
}

export function isSafeAwkbeatsUrl(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (value !== value.trim()) return false;
  if (hasForbiddenCharacter(value)) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "") return false;
  if (url.port !== "") return false;
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return false;
  return url.origin === `https://${host}`;
}

export async function requestAwkbeatsSite(
  opener: ((url: string) => Promise<boolean>) | undefined,
): Promise<boolean> {
  if (!isSafeAwkbeatsUrl(AWKBEATS_URL)) return false;
  if (!opener) return false;
  return opener(AWKBEATS_URL);
}

export function barstencilAboutCredit(version: string): {
  applicationName: "Barstencil";
  applicationVersion: string;
  copyright: string;
  credits: string;
  website: typeof AWKBEATS_URL;
} {
  return {
    applicationName: "Barstencil",
    applicationVersion: version,
    copyright: CREDIT_LINE,
    credits: CREDIT_LINE,
    website: AWKBEATS_URL,
  };
}
