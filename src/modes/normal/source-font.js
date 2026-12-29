function buildSyncSourceFontScript(level) {
  const next = Math.max(1, Math.min(7, Math.round(Number(level) || 1)))
  return `(() => {
    const next = ${next}
    if (location.hostname !== 'weread.qq.com' || !document.body) return 'skip'
    try {
      const raw = JSON.parse(localStorage.getItem('wrLocalSetting') || '{}')
      const setting = raw && typeof raw === 'object' ? raw : {}
      if (setting.fontSizeLevel !== next) {
        setting.fontSizeLevel = next
        localStorage.setItem('wrLocalSetting', JSON.stringify(setting))
      }
    } catch (_) {}

    const chapter = document.querySelector('.readerChapterContent')
    if (!chapter || !document.querySelector('canvas')) return 'pending'

    const body = document.body
    const bodyClass = 'wr_reader_font_size_level_' + next
    const chapterClass = 'fontLevel' + next
    if (body.classList.contains(bodyClass) && chapter.classList.contains(chapterClass)) return 'synced'

    body.className = (String(body.className || '').replace(/\\bwr_reader_font_size_level_\\d+\\b/g, '').trim() + ' ' + bodyClass).trim()
    chapter.className = (String(chapter.className || '').replace(/\\bfontLevel\\d+\\b/g, '').trim() + ' ' + chapterClass).trim()
    window.dispatchEvent(new Event('resize'))
    return 'applied'
  })()`
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function createSourceFontSync(getLevel) {
  let runId = 0

  async function sync(webContents) {
    const current = ++runId
    const start = Date.now()
    while (current === runId && Date.now() - start < 15000) {
      if (!webContents || webContents.isDestroyed()) return false
      try {
        const result = await webContents.executeJavaScript(buildSyncSourceFontScript(getLevel()))
        if (result === 'applied' || result === 'synced') return true
        if (result === 'skip' || !webContents.getURL().includes('/web/reader/')) return false
      } catch (_) {}
      await sleep(300)
    }
    return false
  }

  function cancel() {
    runId++
  }

  return { sync, cancel }
}

module.exports = { buildSyncSourceFontScript, createSourceFontSync }
