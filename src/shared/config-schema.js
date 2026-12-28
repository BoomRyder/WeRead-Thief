const { clampOpacity } = require('./opacity')
const { normalizeWindowBounds } = require('./window-bounds')

const COLOR_SCHEMES = new Set(['site', 'light', 'dark'])

const DEFAULT_CONFIG = {
  schemaVersion: 1,
  window: {
    width: 1000,
    height: 720,
    x: null,
    y: null
  },
  reader: {
    immersiveDefault: true,
    hideImages: false,
    opacity: 0,
    colorScheme: 'light'
  },
  shortcuts: {
    nextPage: { keys: ['Down', 'Right'], scope: 'app' },
    prevPage: { keys: ['Up', 'Left'], scope: 'app' },
    boss: { keys: ['Alt+Z', ''], scope: 'global' },
    noImage: { keys: ['Alt+X', ''], scope: 'app' },
    bookmark: { keys: ['Alt+B', ''], scope: 'app' }
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function mergeKnown(defaults, saved) {
  if (!isPlainObject(defaults)) {
    return saved === undefined ? clone(defaults) : saved
  }
  const source = isPlainObject(saved) ? saved : {}
  const result = {}
  for (const key of Object.keys(defaults)) {
    const defaultValue = defaults[key]
    if (isPlainObject(defaultValue)) {
      result[key] = mergeKnown(defaultValue, source[key])
    } else if (Array.isArray(defaultValue)) {
      result[key] = Array.isArray(source[key]) ? source[key].slice() : defaultValue.slice()
    } else if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key]
    } else {
      result[key] = clone(defaultValue)
    }
  }
  return result
}

function mergeConfig(saved) {
  const merged = mergeKnown(DEFAULT_CONFIG, saved)
  merged.reader.opacity = clampOpacity(merged.reader.opacity)
  if (!COLOR_SCHEMES.has(merged.reader.colorScheme)) {
    merged.reader.colorScheme = DEFAULT_CONFIG.reader.colorScheme
  }
  merged.window = normalizeWindowBounds(merged.window)
  return merged
}

module.exports = { DEFAULT_CONFIG, mergeConfig }
