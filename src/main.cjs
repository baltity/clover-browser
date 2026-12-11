const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("node:path");
const { autoUpdater } = require("electron-updater");

let mainWindow;

function sendUpdateState(state) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("updates:state", state);
  }
}

function configureAutoUpdates() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on("checking-for-update", () => sendUpdateState({ status: "checking" }));
  autoUpdater.on("update-available", info => sendUpdateState({ status: "available", version: info.version }));
  autoUpdater.on("download-progress", progress => sendUpdateState({
    status: "downloading",
    percent: Math.round(progress.percent)
  }));
  autoUpdater.on("update-downloaded", info => sendUpdateState({ status: "downloaded", version: info.version }));
  autoUpdater.on("update-not-available", () => sendUpdateState({ status: "current" }));
  autoUpdater.on("error", error => {
    console.error("Clover update check failed:", error);
    sendUpdateState({ status: "error" });
  });

  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(error => {
      console.error("Clover update check failed:", error);
      sendUpdateState({ status: "error" });
    });
  }, 2500);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: "#eaf7ef",
    title: "Clover Browser",
    titleBarStyle: "hidden",
    titleBarOverlay: { color: "#eaf7ef", symbolColor: "#244d3b", height: 38 },
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true
    }
  });

  mainWindow = win;
  win.on("closed", () => { if (mainWindow === win) mainWindow = null; });
  win.loadFile(path.join(__dirname, "index.html"));
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  ipcMain.handle("app:version", () => app.getVersion());
  ipcMain.on("updates:install", () => {
    if (app.isPackaged) autoUpdater.quitAndInstall();
  });
  createWindow();
  configureAutoUpdates();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
