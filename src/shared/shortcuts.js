const PAGE_ACTIONS = new Set(['nextPage', 'prevPage'])
const SCOPES = new Set(['global', 'app', 'off'])
const BARE_ALLOWED_KEYS = /^(f[1-9]|f1[0-2]|up|down|left|right|pageup|pagedown)$/

function normalizeKey(rawKey) {
  if (rawKey == null) return ''
  let key = String(rawKey).toLowerCase()
  const aliases = {
    ' ': 'space',
    spacebar: 'space',
    esc: 'escape',
    arrowup: 'up',
    arrowdown: 'down',
    arrowleft: 'left',
    arrowright: 'right',
    del: 'delete'
  }
  if (key === ' ') key = 'space'
  return aliases[key] || key
}

function parseAccel(acc) {
  const parts = String(acc || '').split('+')
  const key = normalizeKey(parts.pop())
  const mods = { ctrl: false, alt: false, shift: false, meta: false }
  for (const part of parts) {
    const token = part.toLowerCase()
    if (token === 'ctrl' || token === 'control' || token === 'commandorcontrol') mods.ctrl = true
    else if (token === 'alt' || token === 'option') mods.alt = true
    else if (token === 'shift') mods.shift = true
    else if (token === 'meta' || token === 'super' || token === 'cmd' || token === 'command') mods.meta = true
  }
  return { key, mods }
}

function matchInput(acc, input) {
  const parsed = parseAccel(acc)
  const modifiers = (input && input.modifiers) || []
  const has = name => modifiers.includes(name)
  const alt = has('alt') || has('option')
  const ctrl = has('control') || has('ctrl') || has('command')
  const shift = has('shift')
  const meta = has('meta') || has('super') || has('command')
  if (alt !== parsed.mods.alt || ctrl !== parsed.mods.ctrl || shift !== parsed.mods.shift || meta !== parsed.mods.meta) {
    return false
  }
  return normalizeKey(input && input.key) === parsed.key
}

function sameAccel(left, right) {
  const a = parseAccel(left)
  const b = parseAccel(right)
  return a.key === b.key
    && a.mods.ctrl === b.mods.ctrl
    && a.mods.alt === b.mods.alt
    && a.mods.shift === b.mods.shift
    && a.mods.meta === b.mods.meta
}

function validateKey(acc, scope) {
  if (acc === '') return null
  const parsed = parseAccel(acc)
  if (!parsed.key) return '键位为空'
  const bare = !parsed.mods.ctrl && !parsed.mods.alt && !parsed.mods.shift
  if (bare && !BARE_ALLOWED_KEYS.test(parsed.key)) {
    return '单字母快捷键需要带上 Ctrl / Alt / Shift'
  }
  if (scope === 'global' && parsed.key === 'f12') {
    return 'F12 不能注册为全局快捷键'
  }
  return null
}

function validateShortcut({ action, keys, scope }) {
  if (!Array.isArray(keys) || keys.length !== 2) {
    return '每个动作需要两个键位'
  }
  if (PAGE_ACTIONS.has(action)) {
    if (scope !== 'app') return '翻页快捷键只能设为应用内'
  } else if (!SCOPES.has(scope)) {
    return '无效的快捷键范围'
  }
  for (const key of keys) {
    if (typeof key !== 'string') return '键位无效'
    const reason = validateKey(key, scope)
    if (reason) return reason
  }
  return null
}

function findConflict(shortcuts, action, key) {
  if (key == null || key === '') return null
  if (!shortcuts || typeof shortcuts !== 'object') return null
  for (const name of Object.keys(shortcuts)) {
    if (name === action) continue
    const binding = shortcuts[name]
    const keys = binding && binding.keys
    if (!Array.isArray(keys)) continue
    for (const other of keys) {
      if (!other) continue
      if (sameAccel(other, key)) return name
    }
  }
  return null
}

module.exports = {
  parseAccel,
  matchInput,
  validateShortcut,
  findConflict
}
