function trayMenuTemplate() {
  return [
    { id: 'settings', label: '设置' },
    { id: 'toggleImmersive', label: '切换沉浸' },
    { id: 'goHome', label: '回到主页' },
    { type: 'separator' },
    { id: 'quit', label: '退出' }
  ]
}

module.exports = { trayMenuTemplate }
