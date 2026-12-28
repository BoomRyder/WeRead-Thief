/* 进入沉浸前采样站点深浅并缓存。沉浸后背景被抹掉，不能再靠当前亮度判断。 */
;(() => {
  if (window.__wtTheme) {
    window.__wtTheme.sample()
    return window.__wtTheme.snapshot()
  }

  const html = document.documentElement
  let cached = null
  let cachedKey = null
  let cachedTheme = null

  function themeSignature() {
    const body = document.body
    return [
      html.className || '',
      html.getAttribute('data-theme') || '',
      body ? (body.className || '') : '',
      body && typeof body.getAttribute === 'function' ? (body.getAttribute('data-theme') || '') : ''
    ].join('\n')
  }

  function contentKey() {
    const root = document.querySelector('.readerChapterContent, .renderTargetContent')
    const text = root ? String(root.innerText || '').slice(0, 120) : ''
    return location.href + '|' + text
  }

  function parseBg(el) {
    try {
      const bg = getComputedStyle(el).backgroundColor || ''
      const m = bg.match(/[\d.]+/g)
      if (!m || m.length < 3) return null
      const a = m.length > 3 ? +m[3] : 1
      if (a < 0.2) return null
      return [+m[0], +m[1], +m[2]]
    } catch (_) {
      return null
    }
  }

  function toHex(rgb) {
    return '#' + rgb.map(n => {
      const v = Math.max(0, Math.min(255, Math.round(n)))
      return v.toString(16).padStart(2, '0')
    }).join('')
  }

  function effectiveBg() {
    let el = document.querySelector('.readerChapterContent') ||
      document.querySelector('.renderTargetContainer') ||
      document.body
    let hops = 0
    while (el && hops++ < 12) {
      const c = parseBg(el)
      if (c) return c
      el = el.parentElement
    }
    return null
  }

  function classLooksDark() {
    const cls = (html.className || '') + ' ' + (document.body ? document.body.className || '' : '')
    const body = document.body
    if ((body && body.getAttribute('data-theme') === 'dark') || html.getAttribute('data-theme') === 'dark') {
      return true
    }
    return /wr_(dark|black|night)/i.test(cls)
  }

  function readSiteTheme() {
    const bg = effectiveBg()
    let dark = classLooksDark()
    if (bg) {
      const lum = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255
      if (lum < 0.45) dark = true
      else if (lum > 0.6) dark = false
    }
    const rgb = bg || (dark ? [0, 0, 0] : [255, 255, 255])
    return {
      dark,
      bg: toHex(rgb),
      fg: dark ? '#ffffff' : '#000000'
    }
  }

  function sample() {
    if (!document.body) return cached
    const sampling = html.hasAttribute('data-wt-sampling')
    // 沉浸会抹掉背景，只能沿用进入前的采样；sampling 时短暂恢复站点背景再读
    if (html.hasAttribute('data-wt-immersive') && !sampling) {
      if (!cached) {
        cached = readSiteTheme()
        cachedKey = contentKey()
        cachedTheme = themeSignature()
      }
      return cached
    }
    cached = readSiteTheme()
    cachedKey = contentKey()
    cachedTheme = themeSignature()
    return cached
  }

  function needsSample() {
    if (!cached) return true
    if (!html.hasAttribute('data-wt-immersive')) return true
    if (cachedKey !== contentKey()) return true
    return html.getAttribute('data-wt-scheme') === 'site' && cachedTheme !== themeSignature()
  }

  function snapshot() {
    if (!cached) sample()
    return cached || { dark: false, bg: '#ffffff', fg: '#000000' }
  }

  function applySiteColors(result) {
    if (!result || html.getAttribute('data-wt-scheme') !== 'site') return
    html.style.setProperty('--wt-bg', result.bg)
    html.style.setProperty('--wt-fg', result.fg)
    try { window.dispatchEvent(new Event('resize')) } catch (_) {}
  }

  let samplingTimer = null
  function resampleWhileImmersive() {
    if (samplingTimer) return
    html.setAttribute('data-wt-sampling', '')
    samplingTimer = setTimeout(() => {
      samplingTimer = null
      const result = sample()
      applySiteColors(result)
      html.removeAttribute('data-wt-sampling')
    }, 80)
  }

  function tick() {
    if (
      html.getAttribute('data-wt-scheme') === 'site' &&
      html.hasAttribute('data-wt-immersive') &&
      needsSample()
    ) {
      resampleWhileImmersive()
      return
    }
    sample()
  }

  new MutationObserver(tick).observe(html, {
    attributes: true,
    attributeFilter: ['class', 'data-theme', 'data-wt-immersive', 'data-wt-scheme']
  })
  if (document.body) {
    new MutationObserver(tick).observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme']
    })
  }
  setInterval(tick, 500)

  window.__wtTheme = { sample, snapshot, needsSample }
  sample()
  return snapshot()
})()
