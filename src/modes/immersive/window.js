const path = require('path')
const { BrowserWindow, screen } = require('electron')
const { APP_ICON_PATH } = require('../../shared/icon-path')
const { fitImmersiveBounds } = require('./bounds')

const IMMERSIVE_HTML_PATH = path.join(__dirname, '..', '..', 'renderer', 'immersive', 'index.html')

function buildRenderScript(payload) {
  return `(() => {
    const payload = ${JSON.stringify(payload)}
    const light = payload.colorScheme !== 'dark'
    const text = document.getElementById('text')
    document.body.style.background = light ? '#ffffff' : '#111111'
    text.style.color = light ? '#1a1a1a' : '#f2f2f2'
    text.style.fontSize = payload.displayFontSize + 'px'
    text.style.lineHeight = String(payload.lineHeight)
    text.style.padding = payload.paddingY + 'px ' + payload.paddingX + 'px'
    if (text.textContent !== payload.text) {
      text.textContent = payload.text
      document.body.scrollTop = 0
    }
    return true
  })()`
}

const MEASURE_SCRIPT = `(() => {
  const root = document.documentElement
  const scrollable = root.classList.contains('scrollable')
  root.classList.remove('scrollable')
  const text = document.getElementById('text')
  const height = text.getBoundingClientRect().height
  const lineHeight = parseFloat(getComputedStyle(text).lineHeight) || 0
  if (scrollable) root.classList.add('scrollable')
  return { height, lineHeight }
})()`

async function createImmersiveView({ bounds, onReady, onClose, onBoundsChange, isQuitting }) {
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 240,
    minHeight: 40,
    frame: false,
    alwaysOnTop: true,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    title: 'WeRead-Thief',
    icon: APP_ICON_PATH,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  })
  win.webContents.on('will-navigate', event => event.preventDefault())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.on('page-title-updated', event => event.preventDefault())

  let closing = false
  let baseHeight = bounds.height
  let resizeStartHeight = null
  let saveTimer = null

  function saveBounds() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      if (win.isDestroyed() || typeof onBoundsChange !== 'function') return
      onBoundsChange({ ...win.getBounds(), height: baseHeight })
    }, 300)
  }

  async function fitHeight() {
    if (win.isDestroyed() || resizeStartHeight !== null) return
    const measured = await win.webContents.executeJavaScript(MEASURE_SCRIPT)
    if (win.isDestroyed() || resizeStartHeight !== null) return
    const current = win.getBounds()
    const frameHeight = current.height - win.getContentBounds().height
    const workArea = screen.getDisplayMatching(current).workArea
    const next = fitImmersiveBounds({
      bounds: current,
      baseHeight,
      frameHeight,
      textHeight: measured.height,
      lineHeight: measured.lineHeight,
      workArea
    })
    if (next.height !== current.height) win.setBounds(next)
    const scrollable = Math.ceil(measured.height) + frameHeight > next.height
    await win.webContents.executeJavaScript(
      `document.documentElement.classList.toggle('scrollable', ${scrollable}); true`
    )
  }

  win.on('will-resize', () => {
    if (resizeStartHeight === null) resizeStartHeight = win.getBounds().height
  })
  win.on('resized', () => {
    const height = win.getBounds().height
    // 只拖宽度时保留用户原来设定的高度，不把临时扩展的高度记下来。
    if (resizeStartHeight === null || Math.abs(height - resizeStartHeight) > 1) baseHeight = height
    resizeStartHeight = null
    fitHeight().catch(err => console.error(err))
    saveBounds()
  })
  win.on('moved', saveBounds)
  win.on('close', event => {
    if (closing || (isQuitting && isQuitting())) return
    event.preventDefault()
    if (typeof onClose === 'function') onClose()
  })

  await win.loadFile(IMMERSIVE_HTML_PATH)
  if (typeof onReady === 'function') onReady(win)

  return {
    window: win,
    async render(payload) {
      if (win.isDestroyed()) return
      win.setBackgroundColor(payload.colorScheme === 'dark' ? '#111111' : '#ffffff')
      win.setOpacity(Math.max(0.1, payload.opacity / 100))
      await win.webContents.executeJavaScript(buildRenderScript(payload))
      await fitHeight()
    },
    show() {
      if (win.isDestroyed()) return
      win.show()
      win.focus()
    },
    close() {
      closing = true
      clearTimeout(saveTimer)
      if (!win.isDestroyed()) {
        if (typeof onBoundsChange === 'function') onBoundsChange({ ...win.getBounds(), height: baseHeight })
        win.destroy()
      }
    }
  }
}

module.exports = { createImmersiveView }
