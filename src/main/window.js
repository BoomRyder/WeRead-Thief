const fs = require('fs')
const path = require('path')
const { BrowserWindow, Menu, nativeImage } = require('electron')
const { applySessionGuards } = require('./session')
const {
  applyReaderStyle,
  resetReaderStyle,
  detectBookPage,
  loadRequiredText,
  loadRequiredInjectScripts,
  READER_CSS_PATH
} = require('./inject-runtime')
const { readerDisplayState } = require('./reader-session')
const { normalizeWindowBounds, readerBrowserWindowOptions } = require('../shared/window-bounds')
const { shouldShowReaderMenu } = require('../shared/app-menu')

const HOME_URL = 'https://weread.qq.com/'
const LOAD_RETRY_MS = 3000
const DRAG_BAR_CSS_PATH = path.join(__dirname, '..', 'styles', 'drag-bar.css')
const APP_ICON_PATH = path.join(__dirname, '..', '..', 'assets', 'icon.png')
const READER_SYNC_DELAYS_MS = [300, 1000]

function readRequiredCss(filePath) {
  let css
  try {
    css = fs.readFileSync(filePath, 'utf8')
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
  if (!String(css).trim()) {
    console.error('drag-bar.css is empty: ' + filePath)
    process.exit(1)
  }
  return css
}

function injectDragBarCss(webContents, css) {
  if (!webContents || webContents.isDestroyed()) return
  webContents.insertCSS(css).catch(() => {})
}

function createReaderWindow({
  preloadPath,
  onClosed,
  getReaderConfig,
  getWindowBounds,
  onWindowBounds,
  getShortcuts,
  getCurrentImmersive,
  onBookPage,
  onReaderReload,
  onContextMenu
}) {
  const dragBarCss = readRequiredCss(DRAG_BAR_CSS_PATH)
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
  const initialBounds = normalizeWindowBounds(
    typeof getWindowBounds === 'function' ? getWindowBounds() : null
  )
  const win = new BrowserWindow(readerBrowserWindowOptions(initialBounds, preloadPath, APP_ICON_PATH))

  Menu.setApplicationMenu(null)
  applySessionGuards(win.webContents.session, win.webContents)

  const syncTimers = []
  let lastBookPage = false
  let lastSiteDark = false

  function clearSyncTimers() {
    while (syncTimers.length) clearTimeout(syncTimers.pop())
  }

  async function readSiteDark() {
    try {
      const sampled = await win.webContents.executeJavaScript(
        'window.__wtTheme && window.__wtTheme.snapshot ? window.__wtTheme.snapshot() : null'
      )
      lastSiteDark = Boolean(sampled && sampled.dark)
    } catch (_) {
      lastSiteDark = false
    }
  }

  async function syncReaderStyle() {
    if (win.isDestroyed()) return
    const readerConfig = typeof getReaderConfig === 'function'
      ? getReaderConfig()
      : { immersiveDefault: true, hideImages: false, opacity: 0, colorScheme: 'light' }
    const shortcuts = typeof getShortcuts === 'function' ? getShortcuts() : null
    try {
      const isBookPage = await detectBookPage(win.webContents)
      lastBookPage = Boolean(isBookPage)
      if (typeof onBookPage === 'function') onBookPage(lastBookPage)
      const immersive = typeof getCurrentImmersive === 'function'
        ? getCurrentImmersive()
        : Boolean(readerConfig.immersiveDefault)
      const state = readerDisplayState(readerConfig, { isBookPage: lastBookPage, immersive })
      if (shortcuts) state.shortcuts = shortcuts
      await applyReaderStyle(win.webContents, state)
      await readSiteDark()
      if (!win.isDestroyed()) win.webContents.send('wt:sync-tone')
    } catch (err) {
      console.error(err)
    }
  }

  function scheduleReaderStyleSync() {
    clearSyncTimers()
    syncReaderStyle()
    for (const delay of READER_SYNC_DELAYS_MS) {
      syncTimers.push(setTimeout(syncReaderStyle, delay))
    }
  }

  win.webContents.on('did-finish-load', () => {
    injectDragBarCss(win.webContents, dragBarCss)
    sendWindowState()
    resetReaderStyle(win.webContents)
    if (typeof onReaderReload === 'function') onReaderReload()
    scheduleReaderStyleSync()
  })
  win.webContents.on('did-navigate-in-page', () => {
    scheduleReaderStyleSync()
  })
  win.loadURL(HOME_URL)

  let retryTimer = null
  win.webContents.on('did-fail-load', (_event, errorCode, _desc, _url, isMainFrame) => {
    // -3 是导航被取消，常见于白名单拦截，不应把用户拉回首页
    if (!isMainFrame || errorCode === -3 || win.isDestroyed()) return
    clearTimeout(retryTimer)
    retryTimer = setTimeout(() => {
      if (win.isDestroyed()) return
      try {
        win.loadURL(HOME_URL)
      } catch (_) {}
    }, LOAD_RETRY_MS)
  })

  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) win.show()
  })

  let boundsTimer = null
  function persistWindowBounds() {
    if (win.isDestroyed() || typeof onWindowBounds !== 'function') return
    try {
      onWindowBounds(normalizeWindowBounds(win.getBounds()))
    } catch (err) {
      console.error(err)
    }
  }
  function schedulePersistWindowBounds() {
    clearTimeout(boundsTimer)
    boundsTimer = setTimeout(persistWindowBounds, 200)
  }

  function sendWindowState() {
    if (win.isDestroyed()) return
    win.webContents.send('wt:window-state', win.isMaximized())
  }

  win.on('resize', schedulePersistWindowBounds)
  win.on('move', schedulePersistWindowBounds)
  win.on('maximize', sendWindowState)
  win.on('unmaximize', sendWindowState)
  win.on('close', () => {
    clearTimeout(boundsTimer)
    persistWindowBounds()
  })

  win.on('closed', () => {
    clearTimeout(retryTimer)
    clearTimeout(boundsTimer)
    clearSyncTimers()
    if (typeof onClosed === 'function') onClosed()
  })

  win.syncReaderStyle = syncReaderStyle
  win.isBookPage = () => lastBookPage
  win.getReaderChromeState = () => {
    const readerConfig = typeof getReaderConfig === 'function'
      ? getReaderConfig()
      : { hideImages: false, colorScheme: 'light', immersiveDefault: true }
    const immersive = typeof getCurrentImmersive === 'function'
      ? getCurrentImmersive()
      : Boolean(readerConfig.immersiveDefault)
    let iconDataUrl = ''
    try {
      iconDataUrl = nativeImage.createFromPath(APP_ICON_PATH).toDataURL()
    } catch (_) {}
    return {
      colorScheme: readerConfig.colorScheme || 'light',
      siteDark: lastSiteDark,
      immersive: Boolean(lastBookPage && immersive),
      hideImages: Boolean(readerConfig.hideImages),
      iconDataUrl
    }
  }
  win.webContents.on('context-menu', event => {
    if (!shouldShowReaderMenu(win.getReaderChromeState())) return
    event.preventDefault()
    if (typeof onContextMenu === 'function') onContextMenu()
  })
  win.showToast = message => {
    if (win.isDestroyed()) return
    win.webContents.send('wt:toast', String(message || ''))
  }
  return win
}

module.exports = { createReaderWindow, HOME_URL }
