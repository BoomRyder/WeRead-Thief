const { app } = require('electron')
const path = require('path')
const { resolveConfigDir, resolveUserDataDir } = require('../shared/paths')
const { createConfigStore } = require('./config-store')
const { createReaderWindow } = require('./window')
const { openSettingsWindow, getSettingsWindow } = require('./settings-window')
const { bindIpc } = require('./ipc')
const { createShortcutRuntime } = require('./shortcuts')
const { createTray } = require('./tray')
const { createImmersiveMode } = require('../modes/immersive')
const { nextBossAction } = require('../shared/boss-mode')

app.setPath('userData', resolveUserDataDir(app.getPath('appData')))
app.setAppUserModelId('com.boomryder.wereadthief')

const PROJECT_ROOT = path.join(__dirname, '..', '..')
const PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'reader.js')

let readerWindow = null
let store = null
let tray = null
let shortcutRuntime = null
const immersiveMode = createImmersiveMode()

function windowVisible(win) {
  return Boolean(win && !win.isDestroyed() && win.isVisible())
}

function hideAppWindows() {
  if (readerWindow && !readerWindow.isDestroyed()) readerWindow.hide()
  const settingsWindow = getSettingsWindow()
  if (settingsWindow) settingsWindow.hide()
}

function showReaderWindow() {
  if (!readerWindow || readerWindow.isDestroyed()) return
  if (readerWindow.isMinimized()) readerWindow.restore()
  readerWindow.show()
  readerWindow.focus()
}

function toggleAppWindows() {
  if (windowVisible(readerWindow) || windowVisible(getSettingsWindow())) hideAppWindows()
  else showReaderWindow()
}

function toggleBossMode() {
  const windowsVisible = windowVisible(readerWindow) || windowVisible(getSettingsWindow())
  if (nextBossAction(windowsVisible) === 'hide-all') {
    hideAppWindows()
    if (tray) tray.hide()
    return
  }
  if (tray) tray.show()
  showReaderWindow()
}

function handleAction(action) {
  if (action === 'boss') toggleBossMode()
  else if (action === 'nextPage' && readerWindow) readerWindow.turnPage(1)
  else if (action === 'prevPage' && readerWindow) readerWindow.turnPage(-1)
  else if (action === 'toggleImmersive') immersiveMode.toggle()
}

app.whenReady().then(() => {
  try {
    startApp()
  } catch (err) {
    console.error(err)
  }
})

function startApp() {
  const configDir = resolveConfigDir({
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    projectRoot: PROJECT_ROOT
  })
  store = createConfigStore(configDir)
  store.load()

  shortcutRuntime = createShortcutRuntime({
    getShortcuts: () => store.get().shortcuts,
    onAction: handleAction
  })

  readerWindow = createReaderWindow(PRELOAD_PATH)
  shortcutRuntime.attach(readerWindow.webContents)
  shortcutRuntime.registerGlobal()
  readerWindow.on('closed', () => {
    readerWindow = null
  })

  bindIpc({
    store,
    getSettingsWindow,
    onConfigSaved: () => {
      shortcutRuntime.registerGlobal()
    }
  })

  tray = createTray({
    onToggleVisible: toggleAppWindows,
    onOpenSettings: () => {
      const win = openSettingsWindow()
      shortcutRuntime.attach(win.webContents)
    },
    onToggleImmersive: () => handleAction('toggleImmersive'),
    onGoHome: () => {
      showReaderWindow()
      if (readerWindow) readerWindow.goHome()
    },
    onQuit: () => app.quit()
  })
}

app.on('will-quit', () => {
  if (shortcutRuntime) shortcutRuntime.unregisterGlobal()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
