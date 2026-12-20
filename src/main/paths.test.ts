import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { preloadScriptPath, rendererIndexPath } from "./paths";

describe("packaged renderer path", () => {
  it("resolves dist/index.html from dist-electron/main, not dist-electron/dist", () => {
    const mainDir = path.resolve("dist-electron/main");
    const indexPath = rendererIndexPath(mainDir);
    expect(indexPath).toBe(path.resolve("dist/index.html"));
    expect(indexPath.includes(`${path.sep}dist-electron${path.sep}dist${path.sep}`)).toBe(false);
    expect(preloadScriptPath(mainDir)).toBe(path.resolve("dist-electron/main/preload.js"));
  });

  it("finds the production index, its assets, and the preload after a build", () => {
    const indexPath = path.resolve("dist/index.html");
    const preload = path.resolve("dist-electron/main/preload.js");
    if (!fs.existsSync(indexPath) || !fs.existsSync(preload)) return;
    expect(rendererIndexPath(path.resolve("dist-electron/main"))).toBe(indexPath);
    expect(fs.existsSync(indexPath)).toBe(true);
    expect(fs.existsSync(preloadScriptPath(path.resolve("dist-electron/main")))).toBe(true);
    const html = fs.readFileSync(indexPath, "utf8");
    const refs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((match) => match[1] ?? "");
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      const file = path.resolve("dist", ref.replace(/^\.\//, ""));
      expect(fs.existsSync(file), file).toBe(true);
    }
  });
});
