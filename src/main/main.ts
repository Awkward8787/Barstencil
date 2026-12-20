import { app, BrowserWindow, ipcMain, shell } from "electron";
import path from "node:path";
import { barstencilAboutCredit, isSafeAwkbeatsUrl } from "../shared/brand/awkbeats";
import { devIconPath, preloadScriptPath, rendererIndexPath } from "./paths";
import { loadLibraryFromFile, saveLibraryToFile } from "../shared/persistence/libraryFile";
import type { LibraryData } from "../shared/persistence/library";

function libraryPath(): string {
  return path.join(app.getPath("userData"), "barstencil-library.json");
}

function readLibrary(): { data: LibraryData; warning: string | null } {
  return loadLibraryFromFile(libraryPath());
}

function writeLibrary(data: LibraryData): LibraryData {
  return saveLibraryToFile(libraryPath(), data);
}

function windowIcon(): string {
  const file = process.platform === "win32" ? "icon.ico" : "icon.png";
  return app.isPackaged ? path.join(process.resourcesPath, file) : devIconPath(__dirname, file);
}

function openIfAwkbeats(url: unknown): boolean {
  if (typeof url !== "string" || !isSafeAwkbeatsUrl(url)) return false;
  void shell.openExternal(url).catch(() => undefined);
  return true;
}

function keepDeskInApp(window: BrowserWindow): void {
  window.webContents.setWindowOpenHandler(({ url }) => {
    openIfAwkbeats(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("file:")) return;
    const dev = process.env.VITE_DEV_SERVER_URL;
    if (dev && url.startsWith(dev)) return;
    event.preventDefault();
    openIfAwkbeats(url);
  });
}

function createWindow(): void {
  if (process.platform === "darwin") app.dock.setIcon(windowIcon());
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 320,
    minHeight: 720,
    backgroundColor: "#12100e",
    title: "Barstencil",
    icon: windowIcon(),
    webPreferences: {
      preload: preloadScriptPath(__dirname),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  keepDeskInApp(window);
  window.webContents.on("did-fail-load", (_event, code, description, url) => {
    console.error(`Barstencil failed to load ${url}: ${code} ${description}`);
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void window.loadURL(devUrl).catch((error: unknown) => {
      console.error("Barstencil failed to load the dev server.", error);
    });
  } else {
    const indexPath = rendererIndexPath(__dirname);
    void window.loadFile(indexPath).catch((error: unknown) => {
      console.error(`Barstencil failed to load ${indexPath}.`, error);
    });
  }
}

ipcMain.handle("links:open-external", (_event, url: unknown) => openIfAwkbeats(url));
ipcMain.handle("library:load", () => readLibrary());
ipcMain.handle("library:save", (_event, data: unknown) => {
  if (!data || typeof data !== "object") return readLibrary().data;
  return writeLibrary(data as LibraryData);
});

void app.whenReady().then(() => {
  app.setAboutPanelOptions(barstencilAboutCredit(app.getVersion()));
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
