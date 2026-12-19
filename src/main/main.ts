import { app, BrowserWindow, ipcMain } from "electron";
import fs from "node:fs";
import path from "node:path";
import { emptyLibrary, parseLibrary, type LibraryData } from "../shared/persistence/library";

function libraryPath(): string {
  return path.join(app.getPath("userData"), "barstencil-library.json");
}

function readLibrary(): LibraryData {
  try {
    return parseLibrary(fs.readFileSync(libraryPath(), "utf8"));
  } catch {
    return emptyLibrary();
  }
}

function writeLibrary(data: LibraryData): LibraryData {
  const next = parseLibrary(JSON.stringify({ ...data, version: 1 }));
  fs.mkdirSync(path.dirname(libraryPath()), { recursive: true });
  fs.writeFileSync(libraryPath(), JSON.stringify(next, null, 2));
  return next;
}

function windowIcon(): string {
  const file = process.platform === "win32" ? "icon.ico" : "icon.png";
  return app.isPackaged
    ? path.join(process.resourcesPath, file)
    : path.join(__dirname, "../../build", file);
}

function createWindow(): void {
  if (process.platform === "darwin") app.dock.setIcon(windowIcon());
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: "#12100e",
    title: "Barstencil",
    icon: windowIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) void window.loadURL(devUrl);
  else void window.loadFile(path.join(__dirname, "../dist/index.html"));
}

ipcMain.handle("library:load", () => readLibrary());
ipcMain.handle("library:save", (_event, data: unknown) => {
  if (!data || typeof data !== "object") return readLibrary();
  return writeLibrary(data as LibraryData);
});

void app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
