const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('trayMenu', {
  onItems: callback => ipcRenderer.on('wt:tray-items', (_event, items) => callback(items)),
  select: id => ipcRenderer.send('wt:tray-select', id),
  close: () => ipcRenderer.send('wt:tray-close')
})
