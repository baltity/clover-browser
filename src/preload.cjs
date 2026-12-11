const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("clover", {
  getVersion: () => ipcRenderer.invoke("app:version"),
  installUpdate: () => ipcRenderer.send("updates:install"),
  onUpdateState: callback => {
    ipcRenderer.on("updates:state", (_event, state) => callback(state));
  }
});
