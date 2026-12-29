const DEFAULT_CONFIG = {
  schemaVersion: 1,
  shortcuts: {
    nextPage: { keys: ['Down', 'Right'], scope: 'global' },
    prevPage: { keys: ['Up', 'Left'], scope: 'global' },
    boss: { keys: ['Alt+Q', ''], scope: 'global' },
    toggleImmersive: { keys: ['Alt+I', ''], scope: 'global' }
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
  for (const action of Object.keys(merged.shortcuts)) {
    const binding = merged.shortcuts[action]
    const keys = Array.isArray(binding.keys) ? binding.keys : DEFAULT_CONFIG.shortcuts[action].keys
    merged.shortcuts[action] = {
      keys: [String(keys[0] || ''), String(keys[1] || '')],
      scope: 'global'
    }
  }
  return merged
}

module.exports = { DEFAULT_CONFIG, mergeConfig }
