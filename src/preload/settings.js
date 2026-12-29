const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('wereadSettings', {
  getConfig: () => ipcRenderer.invoke('wt:get-config'),
  saveConfig: patch => ipcRenderer.invoke('wt:save-config', patch),
  getDefaults: () => ipcRenderer.invoke('wt:get-defaults'),
  getAbout: () => ipcRenderer.invoke('wt:get-about')
})
