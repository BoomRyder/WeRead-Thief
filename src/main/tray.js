const path = require('path')
const { Tray, Menu, nativeImage } = require('electron')
const { trayMenuTemplate } = require('../shared/app-menu')

const TRAY_ICON_PATH = path.join(__dirname, '..', '..', 'assets', 'icon.png')

function bossTooltip(shortcuts) {
  const keys = shortcuts && shortcuts.boss && Array.isArray(shortcuts.boss.keys)
    ? shortcuts.boss.keys.filter(Boolean)
    : []
  return keys.length ? `WeRead-Thief  ${keys.join(' / ')}` : 'WeRead-Thief'
}

function createTray(handlers) {
  const icon = nativeImage.createFromPath(TRAY_ICON_PATH).resize({ width: 32, height: 32 })
  const tray = new Tray(icon)
  tray.setToolTip(bossTooltip(handlers.getShortcuts()))

  function popupMenu() {
    const clicks = {
      toggleVisible: () => handlers.onToggleVisible(),
      settings: () => handlers.onOpenSettings(),
      toggleImmersive: () => handlers.onToggleImmersive(),
      toggleNoImage: () => handlers.onToggleNoImage(),
      quit: () => handlers.onQuit()
    }
    const menu = Menu.buildFromTemplate(trayMenuTemplate().map(item => {
      if (item.type === 'separator') return { type: 'separator' }
      return { label: item.label, click: clicks[item.id] }
    }))
    tray.popUpContextMenu(menu)
  }

  tray.on('click', () => handlers.onToggleVisible())
  tray.on('right-click', popupMenu)

  function refresh() {
    tray.setToolTip(bossTooltip(handlers.getShortcuts()))
  }

  return { tray, refresh }
}

module.exports = { createTray, bossTooltip }
