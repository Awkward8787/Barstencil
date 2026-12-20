import { emptyLibrary, parseLibrary, type LibraryData } from "../shared/persistence/library";

export async function loadLibrary(): Promise<{ data: LibraryData; warning: string | null }> {
  if (window.barstencil) return window.barstencil.library.load();
  const raw = localStorage.getItem("barstencil.library");
  if (!raw) return { data: emptyLibrary(), warning: null };
  try {
    return { data: parseLibrary(raw), warning: null };
  } catch {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    localStorage.setItem(`barstencil.library.corrupt-${stamp}`, raw);
    localStorage.removeItem("barstencil.library");
    return {
      data: emptyLibrary(),
      warning: "The saved library could not be read. A copy was kept on this machine and a fresh desk was opened.",
    };
  }
}

export async function saveLibrary(data: LibraryData): Promise<void> {
  if (window.barstencil) {
    await window.barstencil.library.save(data);
    return;
  }
  localStorage.setItem("barstencil.library", JSON.stringify(data));
}
