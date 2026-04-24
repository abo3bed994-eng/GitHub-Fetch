const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  expandWindow: () => ipcRenderer.send("expand-window"),
  collapseWindow: () => ipcRenderer.send("collapse-window"),
  maximizeWindow: () => ipcRenderer.send("maximize-window"),
});

window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("electron");
  document.body.classList.add("electron");
});
