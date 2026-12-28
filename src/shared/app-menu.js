function trayMenuTemplate() {
  return [
    { id: 'toggleVisible', label: '显示/隐藏窗口' },
    { id: 'settings', label: '设置' },
    { id: 'toggleImmersive', label: '切换沉浸' },
    { id: 'toggleNoImage', label: '切换无图' },
    { type: 'separator' },
    { id: 'quit', label: '退出' }
  ]
}

function readerMenuTemplate() {
  return [
    { id: 'toggleVisible', label: '显示/隐藏窗口' },
    { id: 'settings', label: '设置' },
    { id: 'toggleImmersive', label: '切换沉浸' },
    { id: 'toggleNoImage', label: '切换无图' },
    { id: 'bookmark', label: '添加/移除书签' },
    { type: 'separator' },
    { id: 'quit', label: '退出' }
  ]
}

function shouldShowReaderMenu() {
  return true
}

module.exports = { trayMenuTemplate, readerMenuTemplate, shouldShowReaderMenu }
