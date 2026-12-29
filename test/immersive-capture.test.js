const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { buildInstallCaptureScript } = require('../src/modes/immersive/page-scripts')
const { glyphsToText } = require('../src/modes/immersive/text-layout')

function createPage() {
  class Context {
    constructor(canvas) {
      this.canvas = canvas
    }
    fillText() {}
    strokeText() {}
    clearRect() {}
    getTransform() {
      return { a: 1, d: 1 }
    }
  }
  const window = {}
  vm.runInNewContext(buildInstallCaptureScript(), { window, CanvasRenderingContext2D: Context })
  function canvas(left) {
    const element = {
      width: 900,
      height: 1600,
      isConnected: true,
      left,
      getBoundingClientRect() {
        return { left: this.left, width: 300, height: 500 }
      }
    }
    return new Context(element)
  }
  return { capture: window.__wtImmersiveCapture, canvas }
}

describe('immersive capture', () => {
  it('keeps only the latest paint of each canvas', () => {
    const { capture, canvas } = createPage()
    const left = canvas(0)
    const right = canvas(0)
    left.clearRect(0, 0, 900, 1600)
    left.fillText('章首', 0, 10)
    right.clearRect(0, 0, 900, 1600)
    right.fillText('旧页', 0, 10)
    left.canvas.left = 180
    right.canvas.left = 590
    left.clearRect(0, 0, 900, 1600)
    left.fillText('当前', 0, 10)
    right.clearRect(0, 0, 900, 1600)
    right.fillText('页面', 0, 10)
    assert.equal(glyphsToText(capture.read()), '当前页面')
  })

  it('ignores canvases that are no longer on the page', () => {
    const { capture, canvas } = createPage()
    const shown = canvas(180)
    const hidden = canvas(0)
    hidden.canvas.isConnected = false
    hidden.fillText('隐藏', 0, 10)
    shown.fillText('正文', 0, 10)
    assert.equal(glyphsToText(capture.read()), '正文')
  })
})
