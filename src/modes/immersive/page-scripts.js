function buildInstallCaptureScript() {
  return `(() => {
    if (window.__wtImmersiveCapture) return true
    const proto = CanvasRenderingContext2D.prototype
    const state = { paints: new Map(), count: 0 }
    const origFill = proto.fillText
    const origStroke = proto.strokeText
    const origClear = proto.clearRect

    function record(ctx, text, x, y) {
      if (text == null || text === '' || !ctx || !ctx.canvas) return
      let glyphs = state.paints.get(ctx.canvas)
      if (!glyphs) {
        for (const [canvas, painted] of state.paints) {
          if (painted.attached && !canvas.isConnected) state.paints.delete(canvas)
        }
        glyphs = []
        state.paints.set(ctx.canvas, glyphs)
      }
      if (ctx.canvas.isConnected) glyphs.attached = true
      glyphs.push({ text: String(text), x: Number(x) || 0, y: Number(y) || 0 })
      state.count++
    }

    // 微信读书重排时会先画章首，再清空同一块 canvas 画当前页，只保留最后一次绘制。
    proto.clearRect = function(x, y, width, height) {
      if (this.canvas && state.paints.has(this.canvas)) {
        const scale = this.getTransform ? this.getTransform() : { a: 1, d: 1 }
        const coversWidth = Math.abs(width * scale.a) >= this.canvas.width * 0.9
        const coversHeight = Math.abs(height * scale.d) >= this.canvas.height * 0.9
        if (coversWidth && coversHeight) state.paints.delete(this.canvas)
      }
      return origClear.apply(this, arguments)
    }
    proto.fillText = function(text, x, y) {
      record(this, text, x, y)
      return origFill.apply(this, arguments)
    }
    proto.strokeText = function(text, x, y) {
      record(this, text, x, y)
      return origStroke.apply(this, arguments)
    }

    if (typeof HTMLCanvasElement !== 'undefined') {
      for (const name of ['width', 'height']) {
        const descriptor = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name)
        if (!descriptor || !descriptor.set) continue
        Object.defineProperty(HTMLCanvasElement.prototype, name, {
          ...descriptor,
          set(value) {
            state.paints.delete(this)
            descriptor.set.call(this, value)
          }
        })
      }
    }

    window.__wtImmersiveCapture = {
      peek() {
        return state.count
      },
      read() {
        const result = []
        let canvasIndex = 0
        for (const [canvas, glyphs] of state.paints) {
          if (!canvas.isConnected) continue
          const rect = canvas.getBoundingClientRect()
          if (!rect || rect.width <= 0 || rect.height <= 0) continue
          for (const glyph of glyphs) {
            result.push({ ...glyph, canvasIndex, canvasLeft: rect.left })
          }
          canvasIndex++
        }
        return result
      }
    }
    return true
  })()`
}

function buildDetectBookPageScript() {
  return `!!(document.querySelector('.readerChapterContent, .renderTargetContent') && document.querySelector('canvas'))`
}

module.exports = {
  buildInstallCaptureScript,
  buildDetectBookPageScript
}
