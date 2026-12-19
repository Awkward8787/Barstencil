import { contextBridge, ipcRenderer } from "electron";
import type { LibraryData } from "../shared/persistence/library";

contextBridge.exposeInMainWorld("barstencil", {
  library: {
    load: (): Promise<LibraryData> => ipcRenderer.invoke("library:load"),
    save: (data: LibraryData): Promise<LibraryData> => ipcRenderer.invoke("library:save", data),
  },
});
