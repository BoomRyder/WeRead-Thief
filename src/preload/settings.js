const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('wereadSettings', {
  getConfig: () => ipcRenderer.invoke('wt:get-config'),
  saveConfig: patch => ipcRenderer.invoke('wt:save-config', patch),
  getAbout: () => ipcRenderer.invoke('wt:get-about')
})
