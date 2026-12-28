const path = require('path')
const { BrowserWindow, app } = require('electron')

const SETTINGS_PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'settings.js')
const SETTINGS_HTML_PATH = path.join(__dirname, '..', 'renderer', 'settings', 'index.html')

let settingsWindow = null
let onWindowCreated = null
let onWindowClosed = null

function guardLocalNavigation(event, url) {
  if (!String(url).startsWith('file:')) event.preventDefault()
}

function configureSettingsWindow({ onCreated, onClosed } = {}) {
  onWindowCreated = onCreated || null
  onWindowClosed = onClosed || null
}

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
    width: 720,
    height: 520,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: '#2C261F',
    title: '设置',
    icon: path.join(__dirname, '..', '..', 'assets', 'icon.png'),
    show: false,
    webPreferences: {
      preload: SETTINGS_PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  settingsWindow.webContents.on('will-navigate', guardLocalNavigation)
  settingsWindow.webContents.on('will-redirect', guardLocalNavigation)
  settingsWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  settingsWindow.once('ready-to-show', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.show()
  })

  settingsWindow.on('closed', () => {
    settingsWindow = null
    if (typeof onWindowClosed === 'function') onWindowClosed()
  })

  if (typeof onWindowCreated === 'function') onWindowCreated(settingsWindow)

  settingsWindow.loadFile(SETTINGS_HTML_PATH, {
    query: { version: app.getVersion() }
  })
  return settingsWindow
}

module.exports = {
  configureSettingsWindow,
  openSettingsWindow,
  getSettingsWindow
}
