const { app, Menu } = require('electron')
const path = require('path')
const { resolveConfigDir, resolveUserDataDir } = require('../shared/paths')
const { shouldHideAppWindows } = require('../shared/window-chrome')
const { readerMenuTemplate, shouldShowReaderMenu } = require('../shared/app-menu')
const { createConfigStore } = require('./config-store')
const { createReaderWindow } = require('./window')
const {
  configureSettingsWindow,
  openSettingsWindow,
  getSettingsWindow
} = require('./settings-window')
const { loadRequiredText, loadRequiredInjectScripts, READER_CSS_PATH, detectBookPage } = require('./inject-runtime')
const { createReaderSession } = require('./reader-session')
const { bindIpc, isCapturing, endCapture } = require('./ipc')
const { createShortcutRuntime } = require('./shortcuts')
const { createTray } = require('./tray')

app.setPath('userData', resolveUserDataDir(app.getPath('appData')))
app.setAppUserModelId('com.boomryder.wereadthief')

const PROJECT_ROOT = path.join(__dirname, '..', '..')
const PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'reader.js')
const BOOKMARK_FAIL_TOAST = '请先打开书籍'

let readerWindow = null
let store = null
let trayRuntime = null
let shortcutRuntime = null
let bookmarkBusy = false
const readerSession = createReaderSession()

function windowVisible(win) {
  return Boolean(win && !win.isDestroyed() && win.isVisible())
}

function hideAppWindows() {
  endCapture()
  if (readerWindow && !readerWindow.isDestroyed()) readerWindow.hide()
  const settingsWindow = getSettingsWindow()
  if (settingsWindow) settingsWindow.hide()
}

function notifySettingsConfig(config) {
  const settingsWindow = getSettingsWindow()
  if (!settingsWindow || settingsWindow.isDestroyed() || !config) return
  settingsWindow.webContents.send('wt:config-changed', config)
}

function showReaderWindow() {
  if (!readerWindow || readerWindow.isDestroyed()) return
  if (readerWindow.isMinimized()) readerWindow.restore()
  readerWindow.show()
  readerWindow.focus()
}

function toggleAppWindows() {
  const hide = shouldHideAppWindows({
    readerVisible: windowVisible(readerWindow),
    settingsVisible: windowVisible(getSettingsWindow())
  })
  if (hide) hideAppWindows()
  else showReaderWindow()
}

function syncReaderWindow() {
  if (readerWindow && !readerWindow.isDestroyed() && typeof readerWindow.syncReaderStyle === 'function') {
    readerWindow.syncReaderStyle()
  }
}

function refreshRuntimeChrome() {
  if (shortcutRuntime) shortcutRuntime.registerGlobal()
  if (trayRuntime) trayRuntime.refresh()
}

async function toggleImmersive() {
  if (!readerWindow || readerWindow.isDestroyed()) return
  const isBookPage = await detectBookPage(readerWindow.webContents)
  if (!isBookPage) return
  readerSession.notePage(true, store.get().reader.immersiveDefault)
  readerSession.toggleImmersive()
  syncReaderWindow()
}

function toggleNoImage() {
  if (!store) return
  const current = store.get()
  const saved = store.save({
    ...current,
    reader: {
      ...current.reader,
      hideImages: !current.reader.hideImages
    }
  })
  refreshRuntimeChrome()
  syncReaderWindow()
  notifySettingsConfig(saved)
  return saved
}

async function toggleBookmark() {
  if (bookmarkBusy) return
  if (!readerWindow || readerWindow.isDestroyed()) return
  bookmarkBusy = true
  try {
    const isBookPage = await detectBookPage(readerWindow.webContents)
    if (!isBookPage) {
      readerWindow.showToast(BOOKMARK_FAIL_TOAST)
      return
    }
    const result = await readerWindow.webContents.executeJavaScript(
      'window.toggleBookmark ? window.toggleBookmark() : Promise.resolve({ status: "none" })'
    )
    if (!result || result.status !== 'ok') {
      readerWindow.showToast(BOOKMARK_FAIL_TOAST)
      return
    }
    readerWindow.showToast(result.added ? '书签添加成功' : '书签移除成功')
  } catch (_) {
    if (readerWindow && !readerWindow.isDestroyed()) {
      readerWindow.showToast(BOOKMARK_FAIL_TOAST)
    }
  } finally {
    bookmarkBusy = false
  }
}

function handleRuntimeAction(action) {
  if (action === 'boss') toggleAppWindows()
  else if (action === 'noImage') toggleNoImage()
  else if (action === 'bookmark') toggleBookmark()
}

function popupReaderMenu() {
  if (!readerWindow || readerWindow.isDestroyed()) return
  if (!shouldShowReaderMenu()) return
  const clicks = {
    toggleVisible: toggleAppWindows,
    settings: openSettingsWindow,
    toggleImmersive,
    toggleNoImage,
    bookmark: toggleBookmark,
    quit: () => app.quit()
  }
  const menu = Menu.buildFromTemplate(readerMenuTemplate().map(item => {
    if (item.type === 'separator') return { type: 'separator' }
    return { label: item.label, click: clicks[item.id] }
  }))
  menu.popup({ window: readerWindow })
}

async function onConfigSaved(saved, patch) {
  refreshRuntimeChrome()
  if (patch && patch.reader && typeof patch.reader.immersiveDefault === 'boolean' && readerWindow) {
    const isBookPage = await detectBookPage(readerWindow.webContents)
    readerSession.notePage(isBookPage, saved.reader.immersiveDefault)
    readerSession.applyImmersiveDefault(saved.reader.immersiveDefault, isBookPage)
  }
  syncReaderWindow()
}

app.whenReady().then(() => {
  try {
    const readerCss = loadRequiredText(READER_CSS_PATH)
    if (!String(readerCss).trim()) {
      throw new Error('reader.css is empty: ' + READER_CSS_PATH)
    }
    loadRequiredInjectScripts()
  } catch (err) {
    console.error(err)
    process.exit(1)
  }

  const configDir = resolveConfigDir({
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    projectRoot: PROJECT_ROOT
  })
  store = createConfigStore(configDir)
  store.load()

  shortcutRuntime = createShortcutRuntime({
    getShortcuts: () => store.get().shortcuts,
    isCapturing,
    onAction: handleRuntimeAction
  })

  readerWindow = createReaderWindow({
    preloadPath: PRELOAD_PATH,
    getReaderConfig: () => store.get().reader,
    getWindowBounds: () => store.get().window,
    onWindowBounds: bounds => {
      if (!store) return
      const current = store.get()
      store.save({
        ...current,
        window: bounds
      })
    },
    getShortcuts: () => store.get().shortcuts,
    getCurrentImmersive: () => readerSession.currentImmersive(),
    onBookPage: isBookPage => {
      readerSession.notePage(isBookPage, store.get().reader.immersiveDefault)
    },
    onReaderReload: () => {
      readerSession.resetPageTracking()
    },
    onContextMenu: popupReaderMenu,
    onClosed: () => {
      readerWindow = null
      app.quit()
    }
  })
  shortcutRuntime.attach(readerWindow.webContents)

  configureSettingsWindow({
    onCreated: win => {
      shortcutRuntime.attach(win.webContents)
    },
    onClosed: () => {
      endCapture()
    }
  })

  bindIpc({
    store,
    configDir,
    getReaderWindow: () => readerWindow,
    getSettingsWindow,
    getReaderState: () => {
      if (!readerWindow || readerWindow.isDestroyed()) return null
      return readerWindow.getReaderChromeState()
    },
    onConfigSaved,
    onCaptureChanged: () => {
      shortcutRuntime.registerGlobal()
    },
    onReaderContextMenu: popupReaderMenu
  })

  trayRuntime = createTray({
    getShortcuts: () => store.get().shortcuts,
    onToggleVisible: toggleAppWindows,
    onOpenSettings: openSettingsWindow,
    onToggleImmersive: toggleImmersive,
    onToggleNoImage: toggleNoImage,
    onQuit: () => app.quit()
  })

  shortcutRuntime.registerGlobal()
})

app.on('will-quit', () => {
  if (shortcutRuntime) shortcutRuntime.unregisterGlobal()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
