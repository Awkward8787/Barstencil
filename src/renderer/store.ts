import { emptyLibrary, parseLibrary, type LibraryData } from "../shared/persistence/library";

export async function loadLibrary(): Promise<LibraryData> {
  if (window.barstencil) return window.barstencil.library.load();
  const raw = localStorage.getItem("barstencil.library");
  return raw ? parseLibrary(raw) : emptyLibrary();
}

export async function saveLibrary(data: LibraryData): Promise<void> {
  if (window.barstencil) {
    await window.barstencil.library.save(data);
    return;
  }
  localStorage.setItem("barstencil.library", JSON.stringify(data));
}
