import fs from "node:fs";
import path from "node:path";
import { emptyLibrary, parseLibrary, type LibraryData } from "./library";

export function loadLibraryFromFile(filePath: string): { data: LibraryData; warning: string | null } {
  if (!fs.existsSync(filePath)) return { data: emptyLibrary(), warning: null };
  try {
    return { data: parseLibrary(fs.readFileSync(filePath, "utf8")), warning: null };
  } catch {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const quarantined = `${filePath}.corrupt-${stamp}`;
    try {
      fs.renameSync(filePath, quarantined);
    } catch {
      /* The unreadable file stays put if the quarantine rename fails. */
    }
    return {
      data: emptyLibrary(),
      warning: `The library file could not be read. The original was moved aside as ${path.basename(quarantined)}.`,
    };
  }
}

export function saveLibraryToFile(filePath: string, data: LibraryData): LibraryData {
  const next = parseLibrary(JSON.stringify({ ...data, version: 1 }));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(next, null, 2));
  fs.renameSync(temporary, filePath);
  return next;
}
