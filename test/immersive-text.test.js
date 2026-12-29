const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { glyphsToText } = require('../src/modes/immersive/text-layout')

describe('immersive text layout', () => {
  it('rebuilds reading order and reflows wrapped canvas lines', () => {
    const text = glyphsToText([
      { text: '界', x: 20, y: 40, canvasIndex: 0 },
      { text: '你', x: 0, y: 10, canvasIndex: 0 },
      { text: '好', x: 20, y: 10, canvasIndex: 0 },
      { text: '世', x: 0, y: 40, canvasIndex: 0 }
    ])
    assert.equal(text, '你好世界')
  })

  it('reads the left canvas before the right canvas', () => {
    const text = glyphsToText([
      { text: '右', x: 0, y: 10, canvasIndex: 0, canvasLeft: 400 },
      { text: '左', x: 0, y: 10, canvasIndex: 1, canvasLeft: 40 }
    ])
    assert.equal(text, '左右')
  })

  it('joins paragraphs with two spaces instead of line breaks', () => {
    const text = glyphsToText([
      { text: '甲', x: 0, y: 10, canvasIndex: 0 },
      { text: '乙', x: 0, y: 40, canvasIndex: 0 },
      { text: '丙', x: 0, y: 100, canvasIndex: 0 }
    ])
    assert.equal(text, '甲乙  丙')
  })

  it('drops blank lines', () => {
    const text = glyphsToText([
      { text: ' ', x: 0, y: 10, canvasIndex: 0 },
      { text: '甲', x: 0, y: 40, canvasIndex: 0 },
      { text: '乙\n', x: 0, y: 70, canvasIndex: 0 },
      { text: '　', x: 0, y: 100, canvasIndex: 0 }
    ])
    assert.equal(text, '甲乙')
  })

  it('separates paragraphs across canvases when the last line is short', () => {
    const text = glyphsToText([
      { text: '甲', x: 0, y: 10, canvasIndex: 0, canvasLeft: 0 },
      { text: '乙', x: 100, y: 10, canvasIndex: 0, canvasLeft: 0 },
      { text: '丙', x: 0, y: 40, canvasIndex: 0, canvasLeft: 0 },
      { text: '丁', x: 0, y: 10, canvasIndex: 1, canvasLeft: 400 }
    ])
    assert.equal(text, '甲乙丙  丁')
  })
})
