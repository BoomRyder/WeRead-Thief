// 阅读窗口 preload：只挂顶部拖拽条并同步状态。不向页面暴露 IPC。
const { ipcRenderer } = require('electron')

const DRAG_BAR_ID = 'wt-drag-bar'
const DRAG_BAR_TITLE = 'WeRead-Thief'
const TOAST_ID = 'wt-toast'
const BAR_HEIGHT_PX = 32
const TOAST_MS = 3000

function whenReady(fn) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true })
  } else {
    fn()
  }
}

function parseCssColor(value) {
  const text = String(value || '').trim().toLowerCase()
  if (!text || text === 'transparent') return null
  const rgb = text.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/)
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] === undefined ? 1 : Number(rgb[4])
    }
  }
  const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (!hex) return null
  const raw = hex[1]
  const full = raw.length === 3 ? raw.split('').map(ch => ch + ch).join('') : raw
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
    a: 1
  }
}

function isDarkRgb(color) {
  const luma = (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) / 255
  return luma < 0.5
}

function readOpaqueBackground(startEl) {
  let el = startEl
  while (el) {
    if (el.id !== DRAG_BAR_ID) {
      const parsed = parseCssColor(getComputedStyle(el).backgroundColor)
      if (parsed && parsed.a >= 0.2) return parsed
    }
    el = el.parentElement
  }
  return null
}

function pageLooksDark() {
  const points = [
    [Math.floor(window.innerWidth / 2), BAR_HEIGHT_PX + 8],
    [Math.floor(window.innerWidth / 2), Math.floor(window.innerHeight / 2)]
  ]
  for (const [x, y] of points) {
    const hit = document.elementFromPoint(x, y)
    const sampled = readOpaqueBackground(hit)
    if (sampled) return isDarkRgb(sampled)
  }
  const fallback = readOpaqueBackground(document.body) || readOpaqueBackground(document.documentElement)
  if (fallback) return isDarkRgb(fallback)
  return false
}

function toneFromState(state) {
  if (!state || !state.colorScheme) return pageLooksDark() ? 'dark' : 'light'
  if (state.colorScheme === 'dark') return 'dark'
  if (state.colorScheme === 'light') return 'light'
  return state.siteDark ? 'dark' : 'light'
}

function ensureToast() {
  let toast = document.getElementById(TOAST_ID)
  if (toast) return toast
  toast = document.createElement('div')
  toast.id = TOAST_ID
  toast.setAttribute('role', 'status')
  toast.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:28px',
    'transform:translateX(-50%)',
    'z-index:2147483647',
    'padding:8px 14px',
    'border-radius:4px',
    'background:rgba(31,26,22,.88)',
    'color:#EFE6D6',
    'font:14px "Microsoft YaHei UI",sans-serif',
    'pointer-events:none',
    'opacity:0',
    'transition:opacity .15s'
  ].join(';')
  if (document.body) document.body.appendChild(toast)
  return toast
}

const WINDOW_ICONS = {
  minimize: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.5h8"/></svg>',
  maximize: '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1.5" y="1.5" width="7" height="7"/></svg>',
  restore: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 3.5h5.5V9H3z"/><path d="M1.5 1.5H7V3"/></svg>',
  close: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg>'
}

function createWindowButton(label, channel, iconName, className) {
  const button = document.createElement('button')
  button.type = 'button'
  button.innerHTML = WINDOW_ICONS[iconName]
  button.setAttribute('aria-label', label)
  if (className) button.className = className
  button.addEventListener('click', event => {
    event.preventDefault()
    event.stopPropagation()
    ipcRenderer.send(channel)
  })
  return button
}

whenReady(() => {
  const bar = document.createElement('div')
  bar.id = DRAG_BAR_ID
  const icon = document.createElement('img')
  icon.alt = ''
  const title = document.createElement('span')
  title.textContent = DRAG_BAR_TITLE
  const controls = document.createElement('div')
  controls.id = 'wt-window-controls'
  const maximizeButton = createWindowButton('最大化', 'wt:window-maximize', 'maximize')
  controls.append(
    createWindowButton('最小化', 'wt:window-minimize', 'minimize'),
    maximizeButton,
    createWindowButton('关闭', 'wt:window-close', 'close', 'wt-close')
  )
  bar.append(icon, title, controls)
  let toastTimer = null

  function mountBar() {
    if (!document.body) return
    if (!document.body.contains(bar)) document.body.appendChild(bar)
  }

  async function syncTone() {
    let tone = pageLooksDark() ? 'dark' : 'light'
    try {
      const state = await ipcRenderer.invoke('wt:get-reader-state')
      tone = toneFromState(state)
      if (state && state.iconDataUrl) icon.src = state.iconDataUrl
    } catch (_) {}
    bar.setAttribute('data-wt-tone', tone)
  }

  function showToast(message) {
    const text = String(message || '').trim()
    if (!text || !document.body) return
    const toast = ensureToast()
    if (!document.body.contains(toast)) document.body.appendChild(toast)
    toast.textContent = text
    toast.style.opacity = '1'
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toast.style.opacity = '0'
    }, TOAST_MS)
  }

  mountBar()
  syncTone()

  ipcRenderer.on('wt:toast', (_event, message) => {
    showToast(message)
  })
  ipcRenderer.on('wt:sync-tone', () => {
    syncTone()
  })
  ipcRenderer.on('wt:window-state', (_event, maximized) => {
    maximizeButton.innerHTML = maximized ? WINDOW_ICONS.restore : WINDOW_ICONS.maximize
    maximizeButton.setAttribute('aria-label', maximized ? '还原' : '最大化')
  })

  document.addEventListener('contextmenu', event => {
    event.preventDefault()
    event.stopPropagation()
    ipcRenderer.send('wt:reader-context-menu')
  }, true)

  bar.addEventListener('dblclick', event => {
    if (event.target && event.target.closest && event.target.closest('#wt-window-controls')) return
    ipcRenderer.send('wt:window-maximize')
  })

  const remount = new MutationObserver(() => {
    mountBar()
  })
  remount.observe(document.documentElement, { childList: true, subtree: true })

  const retone = new MutationObserver(() => {
    syncTone()
  })
  retone.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-wt-scheme', 'data-wt-immersive']
  })
})
