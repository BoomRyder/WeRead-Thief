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
    arrowright: 'right'
  }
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
  if (!parsed.key) return false
  const modifiers = (input && input.modifiers) || []
  const has = name => modifiers.includes(name)
  const alt = has('alt') || has('option')
  const ctrl = has('control') || has('ctrl')
  const shift = has('shift')
  const meta = has('meta') || has('command') || has('cmd')
  if (alt !== parsed.mods.alt) return false
  if (ctrl !== parsed.mods.ctrl) return false
  if (shift !== parsed.mods.shift) return false
  if (meta !== parsed.mods.meta) return false
  return normalizeKey(input && input.key) === parsed.key
}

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
      if (lower === 'down') return 'Down'
      if (lower === 'up') return 'Up'
      if (lower === 'left') return 'Left'
      if (lower === 'right') return 'Right'
      if (token.length === 1) return token.toUpperCase()
      return token
    })
    .join('+')
}

module.exports = { normalizeKey, parseAccel, matchInput, toElectronAccelerator }
