const { app, screen } = require('electron')
const path = require('path')
const { resolveConfigDir, resolveUserDataDir } = require('../shared/paths')
const { createConfigStore } = require('./config-store')
const { createReaderWindow } = require('./window')
const { openSettingsWindow, getSettingsWindow } = require('./settings-window')
const { bindIpc } = require('./ipc')
const { createShortcutRuntime } = require('./shortcuts')
const { createTray } = require('./tray')
const { createImmersiveMode } = require('../modes/immersive')
const { createImmersiveView } = require('../modes/immersive/window')
const { createSourceFontSync } = require('../modes/normal/source-font')
const { nextBossAction } = require('../shared/boss-mode')

app.setPath('userData', resolveUserDataDir(app.getPath('appData')))
app.setAppUserModelId('com.boomryder.wereadthief')

const PROJECT_ROOT = path.join(__dirname, '..', '..')
const PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'reader.js')

let readerWindow = null
let store = null
let tray = null
let shortcutRuntime = null
let quitting = false
const sourceFontSync = createSourceFontSync(() => store.get().reader.sourceFontSizeLevel)

function initialImmersiveBounds() {
  const saved = store.get().immersiveBounds
  if (saved) {
    const area = screen.getDisplayMatching(saved).workArea
    const visible = saved.x < area.x + area.width && saved.y < area.y + area.height &&
      saved.x + saved.width > area.x && saved.y + saved.height > area.y
    if (visible) return saved
  }
  const reader = readerWindow.getBounds()
  return { x: reader.x, y: reader.y, width: reader.width, height: 200 }
}

function saveImmersiveBounds(bounds) {
  const config = store.get()
  if (JSON.stringify(config.immersiveBounds) === JSON.stringify(bounds)) return
  store.save({ ...config, immersiveBounds: bounds })
}

const immersiveMode = createImmersiveMode({
  createView: () => createImmersiveView({
    bounds: initialImmersiveBounds(),
    onReady: win => shortcutRuntime.attach(win.webContents),
    onBoundsChange: saveImmersiveBounds,
    isQuitting: () => quitting,
    onClose: () => setReadingMode('normal')
  })
})

function syncSourceFont() {
  if (!readerWindow || readerWindow.isDestroyed() || immersiveMode.isActive()) return Promise.resolve(false)
  return sourceFontSync.sync(readerWindow.webContents).catch(err => {
    console.error(err)
    return false
  })
}

function isReaderUrl() {
  return Boolean(readerWindow && !readerWindow.isDestroyed() && readerWindow.webContents.getURL().includes('/web/reader/'))
}

function immersiveSelected() {
  return store.get().reader.mode === 'immersive'
}

function windowVisible(win) {
  return Boolean(win && !win.isDestroyed() && win.isVisible())
}

function appWindowsVisible() {
  return windowVisible(readerWindow) || windowVisible(immersiveMode.getWindow()) || windowVisible(getSettingsWindow())
}

function hideAppWindows() {
  if (readerWindow && !readerWindow.isDestroyed()) readerWindow.hide()
  const immersiveWindow = immersiveMode.getWindow()
  if (immersiveWindow && !immersiveWindow.isDestroyed()) immersiveWindow.hide()
  const settingsWindow = getSettingsWindow()
  if (settingsWindow) settingsWindow.hide()
}

function showReaderWindow() {
  const win = immersiveMode.isActive() ? immersiveMode.getWindow() : readerWindow
  if (!win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

function toggleAppWindows() {
  if (appWindowsVisible()) hideAppWindows()
  else showReaderWindow()
}

function toggleBossMode() {
  const windowsVisible = appWindowsVisible()
  if (nextBossAction(windowsVisible) === 'hide-all') {
    hideAppWindows()
    if (tray) tray.hide()
    return
  }
  if (tray) tray.show()
  showReaderWindow()
}

async function leaveImmersiveIfNeeded() {
  if (!immersiveMode.isActive() || !readerWindow || readerWindow.isDestroyed()) return
  const immersiveWindow = immersiveMode.getWindow()
  const wasVisible = windowVisible(immersiveWindow)
  if (wasVisible) {
    readerWindow.show()
    readerWindow.focus()
  }
  await immersiveMode.leave(readerWindow.webContents)
}

let modeQueue = Promise.resolve()

async function syncReadingMode() {
  if (!readerWindow || readerWindow.isDestroyed()) return
  if (!immersiveSelected() || !isReaderUrl()) {
    await leaveImmersiveIfNeeded()
    return
  }
  if (immersiveMode.isActive()) return
  sourceFontSync.cancel()
  const ready = await immersiveMode.waitForBook(readerWindow.webContents)
  if (!ready || !isReaderUrl() || !immersiveSelected()) return
  const wasVisible = windowVisible(readerWindow)
  const entered = await immersiveMode.enter(readerWindow.webContents, store.get().reader)
  if (!entered || !readerWindow || readerWindow.isDestroyed()) return
  if (!immersiveSelected() || !isReaderUrl()) {
    await leaveImmersiveIfNeeded()
    return
  }
  readerWindow.hide()
  if (!wasVisible) immersiveMode.getWindow().hide()
}

function applyReadingMode() {
  const run = modeQueue.then(syncReadingMode)
  modeQueue = run.catch(() => {})
  return run
}

async function setReadingMode(mode) {
  const config = store.get()
  store.save({ ...config, reader: { ...config.reader, mode } })
  await applyReadingMode()
}

function scheduleReadingMode() {
  applyReadingMode().catch(err => console.error(err))
}

async function handleAction(action) {
  try {
    if (action === 'boss') {
      toggleBossMode()
      return
    }
    if (!readerWindow || readerWindow.isDestroyed()) return
    if (action === 'nextPage') {
      if (immersiveMode.isActive()) {
        await immersiveMode.turn(readerWindow.webContents, store.get().reader, 1, dir => readerWindow.turnPage(dir))
      } else {
        await readerWindow.turnPage(1)
      }
      return
    }
    if (action === 'prevPage') {
      if (immersiveMode.isActive()) {
        await immersiveMode.turn(readerWindow.webContents, store.get().reader, -1, dir => readerWindow.turnPage(dir))
      } else {
        await readerWindow.turnPage(-1)
      }
      return
    }
    if (action === 'toggleImmersive') await setReadingMode(immersiveSelected() ? 'normal' : 'immersive')
  } catch (err) {
    console.error(err)
  }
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
  readerWindow.webContents.on('did-navigate', () => {
    leaveImmersiveIfNeeded()
  })
  readerWindow.webContents.on('dom-ready', async () => {
    if (!readerWindow || readerWindow.isDestroyed()) return
    await immersiveMode.watch(readerWindow.webContents).catch(err => console.error(err))
    if (immersiveSelected() && isReaderUrl()) scheduleReadingMode()
    else syncSourceFont()
  })
  readerWindow.webContents.on('did-navigate-in-page', (_event, url, isMainFrame) => {
    if (!isMainFrame) return
    if (!url.includes('/web/reader/')) {
      leaveImmersiveIfNeeded()
      syncSourceFont()
    } else if (immersiveSelected() && !immersiveMode.isActive()) {
      scheduleReadingMode()
    } else {
      syncSourceFont()
    }
  })
  readerWindow.on('closed', () => {
    readerWindow = null
    if (immersiveMode.isActive()) immersiveMode.leave(null)
  })

  bindIpc({
    store,
    getSettingsWindow,
    onConfigSaved: saved => {
      shortcutRuntime.registerGlobal()
      if (immersiveSelected() !== immersiveMode.isActive() && isReaderUrl()) {
        scheduleReadingMode()
      } else if (immersiveMode.isActive() && readerWindow && !readerWindow.isDestroyed()) {
        immersiveMode.refresh(readerWindow.webContents, saved.reader).catch(err => console.error(err))
      } else {
        syncSourceFont()
      }
    }
  })

  tray = createTray({
    onToggleVisible: toggleAppWindows,
    onOpenSettings: () => {
      const win = openSettingsWindow()
      shortcutRuntime.attach(win.webContents)
    },
    onToggleImmersive: () => handleAction('toggleImmersive'),
    isImmersiveSelected: immersiveSelected,
    onGoHome: async () => {
      await leaveImmersiveIfNeeded()
      showReaderWindow()
      if (readerWindow) readerWindow.goHome()
    },
    onQuit: () => app.quit()
  })
}

app.on('before-quit', () => {
  quitting = true
})

app.on('will-quit', () => {
  if (shortcutRuntime) shortcutRuntime.unregisterGlobal()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
