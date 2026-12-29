const DEFAULT_CONFIG = {
  schemaVersion: 1,
  reader: {
    mode: 'normal',
    sourceFontSizeLevel: 1,
    displayFontSize: 16,
    lineHeight: 1.2,
    paddingX: 5,
    paddingY: 5,
    colorScheme: 'dark',
    opacity: 100
  },
  immersiveBounds: null,
  shortcuts: {
    nextPage: { keys: ['Ctrl+Down'], scope: 'global' },
    prevPage: { keys: ['Ctrl+Up'], scope: 'global' },
    boss: { keys: ['Alt+Z'], scope: 'global' },
    toggleImmersive: { keys: ['Alt+U'], scope: 'global' }
  }
}

const COLOR_SCHEMES = new Set(['light', 'dark'])

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function clampInt(value, min, max, fallback) {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return fallback
  const rounded = Math.round(numeric)
  if (rounded < min) return min
  if (rounded > max) return max
  return rounded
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

function normalizeBounds(value) {
  if (!isPlainObject(value)) return null
  const bounds = {}
  for (const key of ['x', 'y', 'width', 'height']) {
    if (!Number.isFinite(value[key])) return null
    bounds[key] = Math.round(value[key])
  }
  if (bounds.width <= 0 || bounds.height <= 0) return null
  return bounds
}

function mergeConfig(saved) {
  const merged = mergeKnown(DEFAULT_CONFIG, saved)
  if (merged.reader.mode !== 'immersive') merged.reader.mode = 'normal'
  merged.reader.sourceFontSizeLevel = clampInt(merged.reader.sourceFontSizeLevel, 1, 7, 1)
  merged.reader.displayFontSize = clampInt(merged.reader.displayFontSize, 14, 48, DEFAULT_CONFIG.reader.displayFontSize)
  const lineHeight = Number(merged.reader.lineHeight)
  merged.reader.lineHeight = Number.isFinite(lineHeight)
    ? Math.min(3, Math.max(1, Math.round(lineHeight * 10) / 10))
    : DEFAULT_CONFIG.reader.lineHeight
  merged.reader.paddingX = clampInt(merged.reader.paddingX, 0, 100, DEFAULT_CONFIG.reader.paddingX)
  merged.reader.paddingY = clampInt(merged.reader.paddingY, 0, 100, DEFAULT_CONFIG.reader.paddingY)
  merged.immersiveBounds = normalizeBounds(merged.immersiveBounds)
  merged.reader.opacity = clampInt(merged.reader.opacity, 0, 100, 100)
  if (!COLOR_SCHEMES.has(merged.reader.colorScheme)) {
    merged.reader.colorScheme = DEFAULT_CONFIG.reader.colorScheme
  }
  for (const action of Object.keys(merged.shortcuts)) {
    const binding = merged.shortcuts[action]
    const keys = Array.isArray(binding.keys) ? binding.keys : DEFAULT_CONFIG.shortcuts[action].keys
    merged.shortcuts[action] = {
      keys: [String(keys[0] || keys[1] || '')],
      scope: 'global'
    }
  }
  return merged
}

module.exports = { DEFAULT_CONFIG, mergeConfig }
