const PARAGRAPH_SEPARATOR = '  '

function glyphsToLines(glyphs) {
  const list = Array.isArray(glyphs) ? glyphs.slice() : []
  list.sort((a, b) => {
    const leftA = Number.isFinite(a.canvasLeft) ? a.canvasLeft : a.canvasIndex
    const leftB = Number.isFinite(b.canvasLeft) ? b.canvasLeft : b.canvasIndex
    if (leftA !== leftB) return leftA - leftB
    if (a.canvasIndex !== b.canvasIndex) return a.canvasIndex - b.canvasIndex
    if (Math.abs(a.y - b.y) > 2) return a.y - b.y
    return a.x - b.x
  })

  const lines = []
  let current = null
  for (const glyph of list) {
    const text = String(glyph.text || '').replace(/[\r\n]+/g, '')
    if (!text) continue
    if (
      !current ||
      current.canvasIndex !== glyph.canvasIndex ||
      Math.abs(current.y - glyph.y) > 2
    ) {
      current = {
        canvasIndex: glyph.canvasIndex,
        canvasLeft: Number.isFinite(glyph.canvasLeft) ? glyph.canvasLeft : glyph.canvasIndex,
        y: glyph.y,
        endX: glyph.x,
        text
      }
      lines.push(current)
    } else {
      current.text += text
      current.endX = Math.max(current.endX, glyph.x)
    }
  }
  return lines
}

function median(values) {
  if (!values.length) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  return sorted[Math.floor((sorted.length - 1) / 2)]
}

function glyphsToText(glyphs) {
  const lines = glyphsToLines(glyphs).filter(line => line.text.trim())
  if (!lines.length) return ''

  const gaps = []
  const columnEnds = new Map()
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    columnEnds.set(line.canvasIndex, Math.max(columnEnds.get(line.canvasIndex) || 0, line.endX))
    if (i > 0 && line.canvasIndex === lines[i - 1].canvasIndex) {
      const gap = line.y - lines[i - 1].y
      if (gap > 2) gaps.push(gap)
    }
  }
  const typicalGap = median(gaps) || 28

  let text = lines[0].text.trimStart()
  for (let i = 1; i < lines.length; i++) {
    const previous = lines[i - 1]
    const line = lines[i]
    const sameCanvas = line.canvasIndex === previous.canvasIndex
    const gap = sameCanvas ? line.y - previous.y : typicalGap
    const columnEnd = columnEnds.get(previous.canvasIndex)
    // 上一行明显没写满，说明原书在这里换段。
    const shortLine = columnEnd > 0 && previous.endX < columnEnd * 0.8
    const paragraphBreak = shortLine || (sameCanvas && gap > typicalGap * 1.45)
    text = paragraphBreak ? text.trimEnd() + PARAGRAPH_SEPARATOR + line.text.trimStart() : text + line.text
  }
  return text.trimEnd()
}

module.exports = { glyphsToText, glyphsToLines }
