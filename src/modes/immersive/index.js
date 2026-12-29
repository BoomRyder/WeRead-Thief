// 沉浸模式入口。当前只切换状态，不取字、不重绘、不改窗口。
function createImmersiveMode() {
  let active = false
  return {
    redrawEnabled: false,
    isActive() {
      return active
    },
    toggle() {
      active = !active
      return active
    }
  }
}

module.exports = { createImmersiveMode }
