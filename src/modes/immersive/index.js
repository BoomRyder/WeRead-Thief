const { glyphsToText } = require('./text-layout')
const { buildInstallCaptureScript, buildDetectBookPageScript } = require('./page-scripts')
const { buildSyncSourceFontScript } = require('../normal/source-font')

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function createImmersiveMode(options = {}) {
  const createView = options.createView
  let view = null
  let text = ''
  let sourceFontLevel = null
  let queue = Promise.resolve()

  // 翻页和刷新共用同一个取字记录，必须逐个执行。
  function serial(task) {
    const run = queue.then(task)
    queue = run.catch(() => {})
    return run
  }

  async function isBookPage(webContents) {
    if (!webContents || webContents.isDestroyed()) return false
    try {
      const hasChapter = await webContents.executeJavaScript(
        `!!document.querySelector('.readerChapterContent, .renderTargetContent')`
      )
      if (!hasChapter) return false
    } catch (_) {
      return false
    }
    const start = Date.now()
    while (Date.now() - start < 8000) {
      try {
        if (await webContents.executeJavaScript(buildDetectBookPageScript())) return true
      } catch (_) {}
      await sleep(250)
    }
    return false
  }

  async function watch(webContents) {
    if (!webContents || webContents.isDestroyed()) return false
    await webContents.executeJavaScript(buildInstallCaptureScript())
    return true
  }

  function paintCount(webContents) {
    return webContents.executeJavaScript('window.__wtImmersiveCapture.peek()')
  }

  async function readText(webContents) {
    const glyphs = await webContents.executeJavaScript('window.__wtImmersiveCapture.read()')
    return glyphsToText(glyphs)
  }

  async function waitForPaint(webContents, before, timeoutMs = 2500) {
    let last = -1
    let stable = 0
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
      await sleep(120)
      const count = await paintCount(webContents)
      if (count > before && count === last) {
        stable += 1
        if (stable >= 3) return readText(webContents)
      } else {
        stable = 0
      }
      last = count
    }
    return ''
  }

  async function redrawText(webContents) {
    const before = await paintCount(webContents)
    await webContents.executeJavaScript('window.dispatchEvent(new Event("resize")); true')
    return waitForPaint(webContents, before)
  }

  async function currentText(webContents) {
    const before = await paintCount(webContents)
    const recorded = await readText(webContents)
    if (recorded) {
      // 正在绘制时等这一页画完，避免取到半页。
      await sleep(60)
      if (await paintCount(webContents) === before) return recorded
      return await waitForPaint(webContents, before) || readText(webContents)
    }
    return await waitForPaint(webContents, before, 1500) || redrawText(webContents)
  }

  async function applySourceFont(webContents, level) {
    sourceFontLevel = level
    await watch(webContents)
    const before = await paintCount(webContents)
    const result = await webContents.executeJavaScript(buildSyncSourceFontScript(level))
    if (result === 'applied') return await waitForPaint(webContents, before) || redrawText(webContents)
    return currentText(webContents)
  }

  async function render(readerConfig) {
    await view.render({
      text,
      displayFontSize: readerConfig.displayFontSize,
      lineHeight: readerConfig.lineHeight,
      paddingX: readerConfig.paddingX,
      paddingY: readerConfig.paddingY,
      colorScheme: readerConfig.colorScheme,
      opacity: readerConfig.opacity
    })
  }

  async function enter(webContents, readerConfig) {
    if (view) return true
    if (!(await isBookPage(webContents))) return false
    text = await applySourceFont(webContents, readerConfig.sourceFontSizeLevel)
    if (!text) return false
    webContents.setBackgroundThrottling(false)
    view = await createView()
    await render(readerConfig)
    view.show()
    return true
  }

  async function leave(webContents) {
    const leaving = view
    view = null
    text = ''
    sourceFontLevel = null
    if (webContents && !webContents.isDestroyed()) webContents.setBackgroundThrottling(true)
    if (leaving) leaving.close()
  }

  async function refresh(webContents, readerConfig) {
    if (!view) return false
    if (readerConfig.sourceFontSizeLevel !== sourceFontLevel) {
      text = await applySourceFont(webContents, readerConfig.sourceFontSizeLevel) || text
    }
    await render(readerConfig)
    return true
  }

  async function turn(webContents, readerConfig, dir, turnSitePage) {
    if (!view) return false
    await watch(webContents)
    const before = await paintCount(webContents)
    const turned = await turnSitePage(dir)
    if (!turned) return false
    text = await waitForPaint(webContents, before) || await redrawText(webContents) || text
    await render(readerConfig)
    return true
  }

  return {
    redrawEnabled: true,
    isActive() {
      return Boolean(view)
    },
    getWindow() {
      return view ? view.window : null
    },
    watch,
    async waitForBook(webContents) {
      const start = Date.now()
      while (Date.now() - start < 15000) {
        if (!webContents || webContents.isDestroyed()) return false
        if (!webContents.getURL().includes('/web/reader/')) return false
        try {
          if (await webContents.executeJavaScript(buildDetectBookPageScript())) return true
        } catch (_) {}
        await sleep(250)
      }
      return false
    },
    enter: (webContents, readerConfig) => serial(() => enter(webContents, readerConfig)),
    leave: webContents => serial(() => leave(webContents)),
    refresh: (webContents, readerConfig) => serial(() => refresh(webContents, readerConfig)),
    turn: (webContents, readerConfig, dir, turnSitePage) =>
      serial(() => turn(webContents, readerConfig, dir, turnSitePage))
  }
}

module.exports = { createImmersiveMode }
