const { Tray, Menu, nativeImage } = require('electron')
const { trayMenuTemplate } = require('../shared/app-menu')
const { APP_ICON_PATH } = require('../shared/icon-path')

function createTray(handlers) {
  let tray = null

  function popupMenu() {
    if (!tray) return
    const clicks = {
      settings: () => handlers.onOpenSettings(),
      toggleImmersive: () => handlers.onToggleImmersive(),
      goHome: () => handlers.onGoHome(),
      quit: () => handlers.onQuit()
    }
    const menu = Menu.buildFromTemplate(trayMenuTemplate().map(item => {
      if (item.type === 'separator') return { type: 'separator' }
      if (item.id === 'toggleImmersive' && handlers.isImmersiveSelected) {
        return { label: item.label, type: 'checkbox', checked: handlers.isImmersiveSelected(), click: clicks[item.id] }
      }
      return { label: item.label, click: clicks[item.id] }
    }))
    tray.popUpContextMenu(menu)
  }

  function show() {
    if (tray) return tray
    const icon = nativeImage.createFromPath(APP_ICON_PATH).resize({ width: 32, height: 32 })
    tray = new Tray(icon)
    tray.setToolTip('WeRead-Thief')
    tray.on('click', () => handlers.onToggleVisible())
    tray.on('right-click', popupMenu)
    return tray
  }

  function hide() {
    if (!tray) return
    tray.destroy()
    tray = null
  }

  show()
  return { show, hide }
}

module.exports = { createTray }
