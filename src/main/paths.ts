import path from "node:path";

/** Vite writes `dist/` at the repo root. The compiled main lives in `dist-electron/main`. */
export function rendererIndexPath(mainDir: string = __dirname): string {
  return path.join(mainDir, "../../dist/index.html");
}

/** Preload is emitted beside main.js. */
export function preloadScriptPath(mainDir: string = __dirname): string {
  return path.join(mainDir, "preload.js");
}

/** Dev icons live in `build/`. Packaged icons are copied to `process.resourcesPath`. */
export function devIconPath(mainDir: string, file: string): string {
  return path.join(mainDir, "../../build", file);
}
