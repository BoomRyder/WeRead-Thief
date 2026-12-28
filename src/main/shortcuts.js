const { globalShortcut } = require('electron')
const { matchInput } = require('../shared/shortcuts')

const RUNTIME_ACTIONS = ['boss', 'noImage', 'bookmark']

function toElectronAccelerator(acc) {
  return String(acc || '')
    .split('+')
    .map(part => {
      const token = part.trim()
      const lower = token.toLowerCase()
      if (lower === 'ctrl' || lower === 'control' || lower === 'commandorcontrol') return 'Control'
      if (lower === 'alt' || lower === 'option') return 'Alt'
      if (lower === 'shift') return 'Shift'
      if (lower === 'meta' || lower === 'super' || lower === 'cmd' || lower === 'command') return 'Super'
      if (token.length === 1) return token.toUpperCase()
      return token
    })
    .join('+')
}

function createShortcutRuntime({ getShortcuts, isCapturing, onAction }) {
  function unregisterGlobal() {
    globalShortcut.unregisterAll()
  }

  function registerGlobal() {
    unregisterGlobal()
    if (typeof isCapturing === 'function' && isCapturing()) return
    const shortcuts = typeof getShortcuts === 'function' ? getShortcuts() : null
    if (!shortcuts) return
    for (const action of RUNTIME_ACTIONS) {
      const binding = shortcuts[action]
      if (!binding || binding.scope !== 'global' || !Array.isArray(binding.keys)) continue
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
    if (typeof isCapturing === 'function' && isCapturing()) return false
    const shortcuts = typeof getShortcuts === 'function' ? getShortcuts() : null
    if (!shortcuts) return false
    for (const action of RUNTIME_ACTIONS) {
      const binding = shortcuts[action]
      if (!binding || binding.scope !== 'app' || !Array.isArray(binding.keys)) continue
      for (const key of binding.keys) {
        if (!key || !matchInput(key, input)) continue
        event.preventDefault()
        // 按住连发只拦截，不重复执行无图/书签等开关动作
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

  return {
    registerGlobal,
    unregisterGlobal,
    handleBeforeInput,
    attach
  }
}

module.exports = { createShortcutRuntime, toElectronAccelerator }
