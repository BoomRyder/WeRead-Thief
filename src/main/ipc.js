const { ipcMain, shell } = require('electron')
const { applyConfigPatch } = require('../shared/config-patch')

let ipcBound = false
let capturing = false
let runtime = {
  store: null,
  configDir: null,
  getReaderWindow: () => null,
  getSettingsWindow: () => null,
  getReaderState: () => null,
  onConfigSaved: null,
  onCaptureChanged: null,
  onReaderContextMenu: null
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function senderIs(event, win) {
  return Boolean(win && !win.isDestroyed() && event.sender === win.webContents)
}

function isSettingsSender(event) {
  return senderIs(event, runtime.getSettingsWindow())
}

function isReaderSender(event) {
  return senderIs(event, runtime.getReaderWindow())
}

function setCapturing(next) {
  capturing = Boolean(next)
  if (typeof runtime.onCaptureChanged === 'function') {
    runtime.onCaptureChanged(capturing)
  }
}

function bindIpc(options) {
  runtime = {
    store: options.store || null,
    configDir: options.configDir || null,
    getReaderWindow: options.getReaderWindow || (() => null),
    getSettingsWindow: options.getSettingsWindow || (() => null),
    getReaderState: options.getReaderState || (() => null),
    onConfigSaved: options.onConfigSaved || null,
    onCaptureChanged: options.onCaptureChanged || null,
    onReaderContextMenu: options.onReaderContextMenu || null
  }
  if (ipcBound) return
  ipcBound = true

  ipcMain.handle('wt:get-config', event => {
    if (!isSettingsSender(event) || !runtime.store) return null
    return runtime.store.get()
  })

  ipcMain.handle('wt:save-config', async (event, patch) => {
    if (!isSettingsSender(event) || !runtime.store) {
      return { ok: false, reason: '无法保存设置' }
    }
    if (!isPlainObject(patch)) {
      return { ok: false, reason: '设置内容无效' }
    }
    const patched = applyConfigPatch(runtime.store.get(), patch)
    if (!patched.ok) return patched
    try {
      const saved = runtime.store.save(patched.config)
      if (typeof runtime.onConfigSaved === 'function') {
        await runtime.onConfigSaved(saved, patch)
      }
      return { ok: true, config: saved }
    } catch (err) {
      return { ok: false, reason: (err && err.message) || '保存失败' }
    }
  })

  ipcMain.handle('wt:get-reader-state', event => {
    if (!isReaderSender(event)) return null
    return runtime.getReaderState()
  })

  ipcMain.on('wt:reader-context-menu', event => {
    if (!isReaderSender(event)) return
    if (typeof runtime.onReaderContextMenu === 'function') {
      runtime.onReaderContextMenu()
    }
  })

  ipcMain.on('wt:window-minimize', event => {
    if (!isReaderSender(event)) return
    const win = runtime.getReaderWindow()
    if (win && !win.isDestroyed()) win.minimize()
  })

  ipcMain.on('wt:window-maximize', event => {
    if (!isReaderSender(event)) return
    const win = runtime.getReaderWindow()
    if (!win || win.isDestroyed()) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })

  ipcMain.on('wt:window-close', event => {
    if (!isReaderSender(event)) return
    const win = runtime.getReaderWindow()
    if (win && !win.isDestroyed()) win.close()
  })

  ipcMain.handle('wt:begin-capture', event => {
    if (!isSettingsSender(event)) return false
    setCapturing(true)
    return true
  })

  ipcMain.handle('wt:end-capture', event => {
    if (!isSettingsSender(event)) return false
    setCapturing(false)
    return true
  })

  ipcMain.handle('wt:open-config-dir', async event => {
    if (!isSettingsSender(event) || !runtime.configDir) {
      return { ok: false, reason: '无法打开配置目录' }
    }
    const errorMessage = await shell.openPath(runtime.configDir)
    if (errorMessage) return { ok: false, reason: errorMessage }
    return { ok: true }
  })
}

function isCapturing() {
  return capturing
}

function endCapture() {
  if (!capturing) return
  setCapturing(false)
}

module.exports = {
  bindIpc,
  isCapturing,
  endCapture
}
