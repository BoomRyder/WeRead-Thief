const fs = require('fs')
const path = require('path')
const { opacityToUnit } = require('../shared/opacity')
const { DEFAULT_CONFIG } = require('../shared/config-schema')
const { readerDisplayState } = require('./reader-session')

const READER_CSS_PATH = path.join(__dirname, '..', 'styles', 'reader.css')
const THEME_JS_PATH = path.join(__dirname, '..', 'inject', 'theme.js')
const CANVAS_TEXT_JS_PATH = path.join(__dirname, '..', 'inject', 'canvas-text.js')
const PAGE_TURN_JS_PATH = path.join(__dirname, '..', 'inject', 'page-turn.js')
const BOOKMARK_JS_PATH = path.join(__dirname, '..', 'inject', 'bookmark.js')
const insertedCss = new WeakMap()

function loadRequiredText(filePath) {
  return fs.readFileSync(filePath, 'utf8')
}

function loadRequiredScript(filePath) {
  const text = loadRequiredText(filePath)
  if (!String(text).trim()) {
    throw new Error('inject script is empty: ' + filePath)
  }
  return text
}

function loadRequiredInjectScripts() {
  return {
    theme: loadRequiredScript(THEME_JS_PATH),
    canvasText: loadRequiredScript(CANVAS_TEXT_JS_PATH),
    pageTurn: loadRequiredScript(PAGE_TURN_JS_PATH),
    bookmark: loadRequiredScript(BOOKMARK_JS_PATH)
  }
}

function pageTurnShortcuts(state) {
  const shortcuts = state && state.shortcuts
  const nextPage = shortcuts && shortcuts.nextPage && Array.isArray(shortcuts.nextPage.keys)
    ? shortcuts.nextPage
    : DEFAULT_CONFIG.shortcuts.nextPage
  const prevPage = shortcuts && shortcuts.prevPage && Array.isArray(shortcuts.prevPage.keys)
    ? shortcuts.prevPage
    : DEFAULT_CONFIG.shortcuts.prevPage
  return {
    nextPage: { keys: nextPage.keys.slice(0, 2), scope: 'app' },
    prevPage: { keys: prevPage.keys.slice(0, 2), scope: 'app' }
  }
}

function buildShortcutScript(state) {
  const payload = JSON.stringify(pageTurnShortcuts(state))
  return `(() => {
    const shortcuts = ${payload}
    window.__wtShortcuts = shortcuts
    if (window.__wtPageTurn && window.__wtPageTurn.setShortcuts) {
      window.__wtPageTurn.setShortcuts(shortcuts)
    }
    return true
  })()`
}

function temporaryReaderState(readerConfig, isBookPage) {
  return readerDisplayState(readerConfig, {
    isBookPage,
    immersive: Boolean(readerConfig && readerConfig.immersiveDefault)
  })
}

function buildApplyScript(state) {
  const payload = JSON.stringify({
    immersive: Boolean(state.immersive),
    hideImages: Boolean(state.hideImages),
    colorScheme: state.colorScheme || 'light',
    opacity: opacityToUnit(state.opacity),
    bg: state.bg || '#ffffff',
    fg: state.fg || '#000000'
  })
  return `(() => {
    const state = ${payload}
    const html = document.documentElement
    const toggle = (name, on) => {
      if (on) html.setAttribute(name, '')
      else html.removeAttribute(name)
    }
    toggle('data-wt-immersive', state.immersive)
    toggle('data-wt-noimage', state.hideImages)
    html.setAttribute('data-wt-scheme', state.colorScheme)
    html.style.setProperty('--wt-opacity', String(state.opacity))
    html.style.setProperty('--wt-bg', state.bg)
    html.style.setProperty('--wt-fg', state.fg)
    try { window.dispatchEvent(new Event('resize')) } catch (_) {}
    return true
  })()`
}

function resetReaderStyle(webContents) {
  insertedCss.delete(webContents)
}

async function detectBookPage(webContents) {
  if (!webContents || webContents.isDestroyed()) return false
  try {
    return await webContents.executeJavaScript(
      '!!document.querySelector(".readerChapterContent, .renderTargetContent")'
    )
  } catch (_) {
    return false
  }
}

async function applyReaderStyle(webContents, state) {
  if (!webContents || webContents.isDestroyed()) return
  if (!insertedCss.has(webContents)) {
    const css = loadRequiredText(READER_CSS_PATH)
    if (!String(css).trim()) {
      throw new Error('reader.css is empty: ' + READER_CSS_PATH)
    }
    const key = await webContents.insertCSS(css)
    insertedCss.set(webContents, key)
  }

  const scripts = loadRequiredInjectScripts()
  // 先采样再开门控沉浸，避免背景被抹掉后无法判断站点深浅
  await webContents.executeJavaScript(scripts.theme)
  await webContents.executeJavaScript(scripts.canvasText)
  await webContents.executeJavaScript(scripts.pageTurn)
  await webContents.executeJavaScript(scripts.bookmark)

  const nextState = Object.assign({}, state || {})
  if ((nextState.colorScheme || 'light') === 'site') {
    try {
      const needsSample = await webContents.executeJavaScript(
        'window.__wtTheme && window.__wtTheme.needsSample ? window.__wtTheme.needsSample() : true'
      )
      if (needsSample) {
        const immersiveNow = await webContents.executeJavaScript(
          'document.documentElement.hasAttribute("data-wt-immersive")'
        )
        if (immersiveNow) {
          await webContents.executeJavaScript(
            'document.documentElement.setAttribute("data-wt-sampling", "")'
          )
          // 站点背景恢复有过渡，等不透明度回到可用值再采样
          await new Promise(resolve => setTimeout(resolve, 80))
        }
        const sampled = await webContents.executeJavaScript(
          'window.__wtTheme && window.__wtTheme.sample ? window.__wtTheme.sample() : null'
        )
        if (immersiveNow) {
          await webContents.executeJavaScript(
            'document.documentElement.removeAttribute("data-wt-sampling")'
          )
        }
        if (sampled && sampled.bg && sampled.fg) {
          nextState.bg = sampled.bg
          nextState.fg = sampled.fg
        }
      } else {
        const sampled = await webContents.executeJavaScript(
          'window.__wtTheme && window.__wtTheme.snapshot ? window.__wtTheme.snapshot() : null'
        )
        if (sampled && sampled.bg && sampled.fg) {
          nextState.bg = sampled.bg
          nextState.fg = sampled.fg
        }
      }
    } catch (_) {
      try {
        await webContents.executeJavaScript(
          'document.documentElement.removeAttribute("data-wt-sampling")'
        )
      } catch (_) {}
    }
  }

  await webContents.executeJavaScript(buildShortcutScript(nextState))
  await webContents.executeJavaScript(buildApplyScript(nextState))
}

module.exports = {
  loadRequiredText,
  loadRequiredInjectScripts,
  applyReaderStyle,
  resetReaderStyle,
  detectBookPage,
  temporaryReaderState,
  READER_CSS_PATH,
  THEME_JS_PATH,
  CANVAS_TEXT_JS_PATH,
  PAGE_TURN_JS_PATH,
  BOOKMARK_JS_PATH
}
