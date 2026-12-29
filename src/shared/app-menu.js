function trayMenuTemplate(immersiveSelected) {
  return [
    { id: 'settings', label: '设置' },
    { id: 'toggleImmersive', label: immersiveSelected ? '切换正常模式' : '切换沉浸模式' },
    { id: 'goHome', label: '回到主页' },
    { type: 'separator' },
    { id: 'quit', label: '退出' }
  ]
}

function placeTrayMenu({ cursor, size, workArea }) {
  const right = workArea.x + workArea.width
  const bottom = workArea.y + workArea.height
  const x = Math.max(workArea.x, Math.min(cursor.x, right - size.width))
  const above = cursor.y - size.height
  const y = above >= workArea.y ? Math.min(above, bottom - size.height) : Math.min(cursor.y, bottom - size.height)
  return { x: Math.round(x), y: Math.round(Math.max(workArea.y, y)) }
}

module.exports = { trayMenuTemplate, placeTrayMenu }
