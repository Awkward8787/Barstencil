import { contextBridge, ipcRenderer } from "electron";
import type { LibraryData } from "../shared/persistence/library";

contextBridge.exposeInMainWorld("barstencil", {
  library: {
    load: (): Promise<{ data: LibraryData; warning: string | null }> => ipcRenderer.invoke("library:load"),
    save: (data: LibraryData): Promise<LibraryData> => ipcRenderer.invoke("library:save", data),
  },
  links: {
    openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke("links:open-external", url),
  },
});
