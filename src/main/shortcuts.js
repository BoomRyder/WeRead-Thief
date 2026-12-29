const { globalShortcut } = require('electron')
const { matchInput, toElectronAccelerator } = require('../shared/shortcuts')

const ACTIONS = ['boss', 'nextPage', 'prevPage', 'toggleImmersive']

function createShortcutRuntime({ getShortcuts, onAction }) {
  function unregisterGlobal() {
    globalShortcut.unregisterAll()
  }

  function registerGlobal() {
    unregisterGlobal()
    const shortcuts = typeof getShortcuts === 'function' ? getShortcuts() : null
    if (!shortcuts) return
    for (const action of ACTIONS) {
      const binding = shortcuts[action]
      if (!binding || !Array.isArray(binding.keys)) continue
      for (const key of binding.keys) {
        if (!key) continue
        const accel = toElectronAccelerator(key)
        try {
          const registered = globalShortcut.register(accel, () => {
            if (typeof onAction === 'function') onAction(action)
          })
          if (!registered) console.error('failed to register global shortcut: ' + accel)
        } catch (err) {
          console.error(err)
        }
      }
    }
  }

  function handleBeforeInput(event, input) {
    if (!input || input.type !== 'keyDown') return false
    const shortcuts = typeof getShortcuts === 'function' ? getShortcuts() : null
    if (!shortcuts) return false
    for (const action of ACTIONS) {
      const binding = shortcuts[action]
      if (!binding || !Array.isArray(binding.keys)) continue
      for (const key of binding.keys) {
        if (!key || !matchInput(key, input)) continue
        event.preventDefault()
        if (input.isAutoRepeat) return true
        if (typeof onAction === 'function') onAction(action)
        return true
      }
    }
    return false
  }

  function attach(webContents) {
    if (!webContents || webContents.isDestroyed()) return
    webContents.on('before-input-event', handleBeforeInput)
  }

  return { registerGlobal, unregisterGlobal, attach }
}

module.exports = { createShortcutRuntime }
