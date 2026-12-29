const { BrowserWindow } = require('electron')
const { applySessionGuards } = require('./session')
const { HOME_URL, normalWindowOptions } = require('../modes/normal/window')
const { buildTurnScript } = require('../modes/normal/page-turn')
const { APP_ICON_PATH } = require('../shared/icon-path')

function createReaderWindow(preloadPath) {
  const win = new BrowserWindow(normalWindowOptions(preloadPath, APP_ICON_PATH))
  applySessionGuards(win.webContents.session, win.webContents)
  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) win.show()
  })
  win.loadURL(HOME_URL)
  win.goHome = () => {
    if (!win.isDestroyed()) win.loadURL(HOME_URL)
  }
  win.turnPage = async dir => {
    if (win.isDestroyed()) return false
    try {
      return await win.webContents.executeJavaScript(buildTurnScript(dir))
    } catch (_) {
      return false
    }
  }
  return win
}

module.exports = { createReaderWindow, HOME_URL }
