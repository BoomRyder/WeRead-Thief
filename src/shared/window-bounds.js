const DEFAULT_WINDOW_WIDTH = 1000
const DEFAULT_WINDOW_HEIGHT = 720
const MIN_WINDOW_WIDTH = 400
const MIN_WINDOW_HEIGHT = 300

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const numeric = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

function normalizeWindowBounds(windowConfig) {
  const source = windowConfig && typeof windowConfig === 'object' ? windowConfig : {}
  const width = toFiniteNumber(source.width)
  const height = toFiniteNumber(source.height)
  const x = toFiniteNumber(source.x)
  const y = toFiniteNumber(source.y)
  return {
    width: Math.max(MIN_WINDOW_WIDTH, Math.round(width === null ? DEFAULT_WINDOW_WIDTH : width)),
    height: Math.max(MIN_WINDOW_HEIGHT, Math.round(height === null ? DEFAULT_WINDOW_HEIGHT : height)),
    x: x === null ? null : Math.round(x),
    y: y === null ? null : Math.round(y)
  }
}

function readerBrowserWindowOptions(windowConfig, preloadPath, iconPath) {
  const bounds = normalizeWindowBounds(windowConfig)
  const options = {
    width: bounds.width,
    height: bounds.height,
    minWidth: MIN_WINDOW_WIDTH,
    minHeight: MIN_WINDOW_HEIGHT,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      devTools: false
    }
  }
  if (iconPath) options.icon = iconPath
  if (bounds.x !== null && bounds.y !== null) {
    options.x = bounds.x
    options.y = bounds.y
  }
  return options
}

module.exports = {
  DEFAULT_WINDOW_WIDTH,
  DEFAULT_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  MIN_WINDOW_HEIGHT,
  normalizeWindowBounds,
  readerBrowserWindowOptions
}
