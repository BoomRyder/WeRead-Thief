const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { createImmersiveMode } = require('../src/modes/immersive')
const { DEFAULT_CONFIG } = require('../src/shared/config-schema')

function createReader() {
  const pages = ['第一页', '第二页', '第三页']
  let index = 1
  const fontWrites = []
  let paints = 1
  let redraws = 0
  const webContents = {
    isDestroyed: () => false,
    setBackgroundThrottling() {},
    async executeJavaScript(script) {
      if (script.includes('__wtImmersiveCapture.read()')) {
        return [{ text: pages[index], x: 0, y: 10, canvasIndex: 0, canvasLeft: 100 }]
      }
      if (script.includes('__wtImmersiveCapture.peek()')) return paints
      if (script.includes('new Event("resize")')) {
        redraws++
        paints++
      }
      if (script.includes('wrLocalSetting')) {
        fontWrites.push(script)
        return 'synced'
      }
      return true
    }
  }
  return {
    webContents,
    fontWrites,
    redraws: () => redraws,
    turn: async dir => {
      index += dir
      paints++
      return true
    },
    page: () => pages[index]
  }
}

function createView() {
  const view = {
    texts: [],
    closed: false,
    async render(payload) {
      view.texts.push(payload.text)
    },
    show() {},
    close() {
      view.closed = true
    }
  }
  return view
}

describe('immersive entry', () => {
  it('enables redraw and starts inactive', () => {
    const mode = createImmersiveMode()
    assert.equal(mode.isActive(), false)
    assert.equal(mode.redrawEnabled, true)
  })

  it('shows the current page and turns the site page with it', async () => {
    const reader = createReader()
    const view = createView()
    const mode = createImmersiveMode({ createView: async () => view })
    assert.equal(await mode.enter(reader.webContents, DEFAULT_CONFIG.reader), true)
    assert.deepEqual(view.texts, ['第二页'])
    assert.equal(reader.redraws(), 0)

    await mode.turn(reader.webContents, DEFAULT_CONFIG.reader, 1, reader.turn)
    assert.equal(reader.page(), '第三页')
    assert.equal(view.texts.at(-1), '第三页')

    await mode.turn(reader.webContents, DEFAULT_CONFIG.reader, -1, reader.turn)
    assert.equal(reader.page(), '第二页')
    assert.equal(view.texts.at(-1), '第二页')

    const writesBeforeLeave = reader.fontWrites.length
    await mode.leave(reader.webContents)
    assert.equal(reader.fontWrites.length, writesBeforeLeave)
    assert.equal(view.closed, true)
    assert.equal(mode.isActive(), false)
  })
})
