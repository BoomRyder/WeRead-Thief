const path = require('path')
const { Tray, BrowserWindow, nativeImage, screen, ipcMain } = require('electron')
const { trayMenuTemplate, placeTrayMenu } = require('../shared/app-menu')
const { APP_ICON_PATH } = require('../shared/icon-path')

const MENU_PRELOAD_PATH = path.join(__dirname, '..', 'preload', 'tray-menu.js')
const MENU_HTML_PATH = path.join(__dirname, '..', 'renderer', 'tray-menu', 'index.html')
const MENU_WIDTH = 176
const MENU_ITEM_HEIGHT = 36
const MENU_SEPARATOR_HEIGHT = 11
const MENU_CHROME_HEIGHT = 30

function createTray(handlers) {
  let tray = null
  let menuWindow = null
  let menuReady = null

  const clicks = {
    settings: () => handlers.onOpenSettings(),
    toggleImmersive: () => handlers.onToggleImmersive(),
    goHome: () => handlers.onGoHome(),
    quit: () => handlers.onQuit()
  }

  function isMenuSender(event) {
    return Boolean(menuWindow && !menuWindow.isDestroyed() && event.sender === menuWindow.webContents)
  }

  // 关闭时直接销毁，避免隐藏的菜单窗口阻止程序在主窗口关闭后退出。
  function closeMenu() {
    const win = menuWindow
    menuWindow = null
    menuReady = null
    if (win && !win.isDestroyed()) win.destroy()
  }

  function ensureMenu() {
    if (menuWindow && !menuWindow.isDestroyed()) return menuReady
    menuWindow = new BrowserWindow({
      width: MENU_WIDTH,
      height: 200,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      show: false,
      webPreferences: {
        preload: MENU_PRELOAD_PATH,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    menuWindow.webContents.on('will-navigate', event => event.preventDefault())
    const created = menuWindow
    created.on('blur', () => {
      if (menuWindow === created) closeMenu()
    })
    menuReady = menuWindow.loadFile(MENU_HTML_PATH)
    return menuReady
  }

  async function popupMenu() {
    if (!tray) return
    const cursor = screen.getCursorScreenPoint()
    closeMenu()
    await ensureMenu()
    if (!tray || !menuWindow || menuWindow.isDestroyed()) return
    const items = trayMenuTemplate(Boolean(handlers.isImmersiveSelected && handlers.isImmersiveSelected()))
    const height = items.reduce(
      (total, item) => total + (item.type === 'separator' ? MENU_SEPARATOR_HEIGHT : MENU_ITEM_HEIGHT),
      MENU_CHROME_HEIGHT
    )
    const size = { width: MENU_WIDTH, height }
    const workArea = screen.getDisplayNearestPoint(cursor).workArea
    menuWindow.setBounds({ ...placeTrayMenu({ cursor, size, workArea }), ...size })
    menuWindow.webContents.send('wt:tray-items', items)
    menuWindow.show()
    menuWindow.focus()
  }

  ipcMain.on('wt:tray-select', (event, id) => {
    if (!isMenuSender(event) || !Object.hasOwn(clicks, id)) return
    closeMenu()
    clicks[id]()
  })
  ipcMain.on('wt:tray-close', event => {
    if (isMenuSender(event)) closeMenu()
  })

  function show() {
    if (tray) return tray
    const icon = nativeImage.createFromPath(APP_ICON_PATH).resize({ width: 32, height: 32 })
    tray = new Tray(icon)
    tray.setToolTip('WeRead-Thief')
    tray.on('click', () => handlers.onToggleVisible())
    tray.on('right-click', () => popupMenu().catch(err => console.error(err)))
    return tray
  }

  function hide() {
    closeMenu()
    if (!tray) return
    tray.destroy()
    tray = null
  }

  show()
  return { show, hide }
}

module.exports = { createTray }
