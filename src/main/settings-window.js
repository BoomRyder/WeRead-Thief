const path = require('path')
const { BrowserWindow } = require('electron')
const { APP_ICON_PATH } = require('../shared/icon-path')

const SETTINGS_PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'settings.js')
const SETTINGS_HTML_PATH = path.join(__dirname, '..', 'renderer', 'settings', 'index.html')

let settingsWindow = null

function getSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) return settingsWindow
  return null
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore()
    settingsWindow.show()
    settingsWindow.focus()
    return settingsWindow
  }

  settingsWindow = new BrowserWindow({
    width: 780,
    height: 770,
    minWidth: 680,
    minHeight: 480,
    useContentSize: true,
    autoHideMenuBar: true,
    backgroundColor: '#f4f5f7',
    title: '设置',
    icon: APP_ICON_PATH,
    show: false,
    webPreferences: {
      preload: SETTINGS_PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  settingsWindow.webContents.on('will-navigate', event => event.preventDefault())
  settingsWindow.once('ready-to-show', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.show()
  })
  settingsWindow.on('closed', () => {
    settingsWindow = null
  })
  settingsWindow.loadFile(SETTINGS_HTML_PATH)
  return settingsWindow
}

module.exports = { openSettingsWindow, getSettingsWindow }
