import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { contrastRatio } from "../ui/contrast";
import {
  AWKBEATS_BADGE,
  AWKBEATS_URL,
  barstencilAboutCredit,
  isSafeAwkbeatsUrl,
  requestAwkbeatsSite,
} from "./awkbeats";

describe("AWKbeats external links", () => {
  it("accepts the official https site and its www host", () => {
    expect(isSafeAwkbeatsUrl("https://awkbeats.com")).toBe(true);
    expect(isSafeAwkbeatsUrl("https://awkbeats.com/")).toBe(true);
    expect(isSafeAwkbeatsUrl("https://www.awkbeats.com")).toBe(true);
    expect(isSafeAwkbeatsUrl("https://AWKBEATS.com/studio")).toBe(true);
    expect(AWKBEATS_URL).toBe("https://awkbeats.com");
  });

  it("rejects other schemes, hosts, credentials, and ports", () => {
    const rejected = [
      "",
      "awkbeats.com",
      "http://awkbeats.com",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "data:text/html,hi",
      "awkbeats://open",
      "https://evil.com",
      "https://awkbeats.com.evil.com",
      "https://evilawkbeats.com",
      "https://user:pass@awkbeats.com",
      "https://awkbeats.com:8443",
      " https://awkbeats.com",
      "https://awkbeats.com\n.evil.com",
      "https://awkbeats.com%00.evil.com",
    ];
    for (const value of rejected) {
      expect(isSafeAwkbeatsUrl(value)).toBe(false);
    }
  });

  it("asks the opener only for the official site", async () => {
    const opener = vi.fn(async () => true);
    await expect(requestAwkbeatsSite(opener)).resolves.toBe(true);
    expect(opener).toHaveBeenCalledTimes(1);
    expect(opener).toHaveBeenCalledWith(AWKBEATS_URL);
    await expect(requestAwkbeatsSite(undefined)).resolves.toBe(false);
  });
});

describe("AWKbeats credit copy", () => {
  it("keeps badge type readable on the black plate", () => {
    expect(contrastRatio(AWKBEATS_BADGE.kicker, AWKBEATS_BADGE.plate)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(AWKBEATS_BADGE.name, AWKBEATS_BADGE.plate)).toBeGreaterThanOrEqual(4.5);
    expect(AWKBEATS_BADGE.trim).toBe("#7C3AED");
  });

  it("credits AWKbeats in the About panel", () => {
    expect(barstencilAboutCredit("0.1.0")).toEqual({
      applicationName: "Barstencil",
      applicationVersion: "0.1.0",
      copyright: "Powered by AWKbeats (https://awkbeats.com)",
      credits: "Powered by AWKbeats (https://awkbeats.com)",
      website: "https://awkbeats.com",
    });
    expect(isSafeAwkbeatsUrl(barstencilAboutCredit("0.1.0").website)).toBe(true);
  });

  it("credits AWKbeats in the package metadata and the readme", () => {
    const pkg = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")) as {
      description: string;
      homepage: string;
      author: { name: string; url: string };
      license: string;
      build: { copyright: string };
    };
    const readme = readFileSync(new URL("../../../README.md", import.meta.url), "utf8");
    expect(pkg.homepage).toBe(AWKBEATS_URL);
    expect(pkg.description).toContain("Powered by AWKbeats (https://awkbeats.com)");
    expect(pkg.author).toEqual({ name: "Awkward8787", url: AWKBEATS_URL });
    expect(pkg.license).toBe("AGPL-3.0-only");
    expect(pkg.build.copyright).toBe("Powered by AWKbeats (https://awkbeats.com)");
    expect(readme).toContain("Powered by [AWKbeats](https://awkbeats.com)");
  });
});
