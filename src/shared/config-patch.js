const { clampOpacity } = require('./opacity')
const { validateShortcut, findConflict } = require('./shortcuts')
const { DEFAULT_CONFIG } = require('./config-schema')

const COLOR_SCHEMES = new Set(['site', 'light', 'dark'])
const READER_BOOL_KEYS = ['immersiveDefault', 'hideImages']
const SHORTCUT_ACTIONS = Object.keys(DEFAULT_CONFIG.shortcuts)
const ACTION_LABELS = {
  nextPage: '下一页',
  prevPage: '上一页',
  boss: '老板键',
  noImage: '无图',
  bookmark: '添加/移除书签'
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function applyReaderPatch(currentReader, patchReader) {
  const next = clone(currentReader)
  if (!isPlainObject(patchReader)) return next
  for (const key of READER_BOOL_KEYS) {
    if (typeof patchReader[key] === 'boolean') next[key] = patchReader[key]
  }
  if (Object.prototype.hasOwnProperty.call(patchReader, 'opacity')) {
    next.opacity = clampOpacity(patchReader.opacity)
  }
  if (COLOR_SCHEMES.has(patchReader.colorScheme)) {
    next.colorScheme = patchReader.colorScheme
  }
  return next
}

function normalizeKeys(keys, fallback) {
  const source = Array.isArray(keys) ? keys : fallback
  return [String(source[0] || ''), String(source[1] || '')]
}

function applyShortcutPatch(currentShortcuts, patchShortcuts) {
  const next = clone(currentShortcuts)
  if (!isPlainObject(patchShortcuts)) return { ok: true, shortcuts: next }

  for (const action of SHORTCUT_ACTIONS) {
    if (!Object.prototype.hasOwnProperty.call(patchShortcuts, action)) continue
    const binding = patchShortcuts[action]
    if (!isPlainObject(binding)) return { ok: false, reason: '快捷键无效' }
    next[action] = {
      keys: normalizeKeys(binding.keys, next[action].keys),
      scope: typeof binding.scope === 'string' ? binding.scope : next[action].scope
    }
  }

  for (const action of SHORTCUT_ACTIONS) {
    const reason = validateShortcut({
      action,
      keys: next[action].keys,
      scope: next[action].scope
    })
    if (reason) return { ok: false, reason }
  }

  const patchedActions = SHORTCUT_ACTIONS.filter(action =>
    Object.prototype.hasOwnProperty.call(patchShortcuts, action)
  )
  const actionsToCheck = patchedActions.length ? patchedActions : SHORTCUT_ACTIONS
  for (const action of actionsToCheck) {
    for (const key of next[action].keys) {
      const conflict = findConflict(next, action, key)
      if (conflict) {
        return { ok: false, reason: `与「${ACTION_LABELS[conflict] || conflict}」冲突` }
      }
    }
  }

  return { ok: true, shortcuts: next }
}

function applyConfigPatch(current, patch) {
  if (!isPlainObject(current)) return { ok: false, reason: '当前配置无效' }
  if (!isPlainObject(patch)) return { ok: false, reason: '设置内容无效' }

  const next = clone(current)
  if (isPlainObject(patch.reader)) {
    next.reader = applyReaderPatch(next.reader, patch.reader)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'shortcuts')) {
    const shortcutsResult = applyShortcutPatch(next.shortcuts, patch.shortcuts)
    if (!shortcutsResult.ok) return shortcutsResult
    next.shortcuts = shortcutsResult.shortcuts
  }
  return { ok: true, config: next }
}

module.exports = { applyConfigPatch }
