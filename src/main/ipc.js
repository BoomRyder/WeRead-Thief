const { ipcMain } = require('electron')
const { DEFAULT_CONFIG, mergeConfig } = require('../shared/config-schema')
const packageInfo = require('../../package.json')

let bound = false
let runtime = {
  store: null,
  getSettingsWindow: () => null,
  onConfigSaved: null
}

function isSettingsSender(event) {
  const win = runtime.getSettingsWindow()
  return Boolean(win && !win.isDestroyed() && event.sender === win.webContents)
}

function bindIpc(options) {
  runtime = {
    store: options.store || null,
    getSettingsWindow: options.getSettingsWindow || (() => null),
    onConfigSaved: options.onConfigSaved || null
  }
  if (bound) return
  bound = true

  ipcMain.handle('wt:get-config', event => {
    if (!isSettingsSender(event) || !runtime.store) return null
    return runtime.store.get()
  })

  ipcMain.handle('wt:get-defaults', event => {
    if (!isSettingsSender(event)) return null
    return mergeConfig(DEFAULT_CONFIG)
  })

  ipcMain.handle('wt:get-about', event => {
    if (!isSettingsSender(event)) return null
    return {
      version: packageInfo.version,
      description: packageInfo.description,
      author: packageInfo.author,
      license: packageInfo.license
    }
  })

  ipcMain.handle('wt:save-config', async (event, patch) => {
    if (!isSettingsSender(event) || !runtime.store) {
      return { ok: false, reason: '无法保存设置' }
    }
    if (!patch || typeof patch !== 'object') {
      return { ok: false, reason: '设置内容无效' }
    }
    const current = runtime.store.get()
    const next = mergeConfig({
      ...current,
      reader: {
        ...current.reader,
        ...(patch.reader || {})
      },
      shortcuts: {
        ...current.shortcuts,
        ...(patch.shortcuts || {})
      }
    })
    const saved = runtime.store.save(next)
    if (typeof runtime.onConfigSaved === 'function') runtime.onConfigSaved(saved)
    return { ok: true, config: saved }
  })
}

module.exports = { bindIpc }
