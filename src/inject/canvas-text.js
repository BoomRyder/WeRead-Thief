// 主世界拦截 fillText / strokeText，把中性灰字改成 --wt-fg。只在沉浸时生效。
;(() => {
  if (window.__wtCanvasText) return 'already patched'
  window.__wtCanvasText = true

  const proto = CanvasRenderingContext2D.prototype

  let cachedColor = '#000000'
  let cachedFg = null
  function targetColor() {
    let fg = ''
    try {
      fg = String(getComputedStyle(document.documentElement).getPropertyValue('--wt-fg') || '').trim()
    } catch (_) {}
    if (cachedFg !== null && fg === cachedFg) return cachedColor
    cachedFg = fg
    cachedColor = fg || '#000000'
    return cachedColor
  }

  function isNeutralGray(value) {
    if (typeof value !== 'string') return false
    let m = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i)
    if (m) {
      const r = +m[1]
      const g = +m[2]
      const b = +m[3]
      const a = m[4] === undefined ? 1 : +m[4]
      if (a < 0.6) return false
      return r === g && g === b && r >= 30 && r <= 220
    }
    m = value.match(/^#([0-9a-f]{6})$/i)
    if (m) {
      const r = parseInt(m[1].slice(0, 2), 16)
      const g = parseInt(m[1].slice(2, 4), 16)
      const b = parseInt(m[1].slice(4, 6), 16)
      return r === g && g === b && r >= 30 && r <= 220
    }
    return false
  }

  function immersiveOn() {
    try {
      return document.documentElement.hasAttribute('data-wt-immersive')
    } catch (_) {
      return false
    }
  }

  const wrap = (name) => {
    const orig = proto[name]
    if (typeof orig !== 'function') return
    proto[name] = function (...args) {
      if (!immersiveOn()) return orig.apply(this, args)
      const prevFill = this.fillStyle
      const prevStroke = this.strokeStyle
      const color = targetColor()
      try {
        if (isNeutralGray(prevFill)) this.fillStyle = color
        if (isNeutralGray(prevStroke)) this.strokeStyle = color
      } catch (_) {}
      try {
        return orig.apply(this, args)
      } finally {
        try {
          this.fillStyle = prevFill
          this.strokeStyle = prevStroke
        } catch (_) {}
      }
    }
  }
  wrap('fillText')
  wrap('strokeText')

  return 'patched'
})()
