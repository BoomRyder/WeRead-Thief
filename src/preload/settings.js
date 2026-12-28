const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('wereadSettings', {
  getConfig: () => ipcRenderer.invoke('wt:get-config'),
  saveConfig: patch => ipcRenderer.invoke('wt:save-config', patch),
  beginCapture: () => ipcRenderer.invoke('wt:begin-capture'),
  endCapture: () => ipcRenderer.invoke('wt:end-capture'),
  openConfigDir: () => ipcRenderer.invoke('wt:open-config-dir'),
  onConfigChanged: handler => {
    if (typeof handler !== 'function') return
    ipcRenderer.on('wt:config-changed', (_event, config) => {
      handler(config)
    })
  }
})
