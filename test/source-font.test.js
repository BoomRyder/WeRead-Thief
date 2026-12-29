const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { buildSyncSourceFontScript } = require('../src/modes/normal/source-font')

function element(className) {
  const node = { className }
  node.classList = { contains: name => node.className.split(/\s+/).includes(name) }
  return node
}

function createPage({ book }) {
  const storage = { wrLocalSetting: JSON.stringify({ fontSizeLevel: 1, fontFamily: 'syht' }) }
  const body = element('wr_page_reader wr_reader_font_size_level_1')
  const chapter = element('readerChapterContent fontLevel1')
  const events = []
  const context = {
    location: { hostname: 'weread.qq.com' },
    localStorage: {
      getItem: key => storage[key],
      setItem: (key, value) => { storage[key] = value }
    },
    document: {
      body,
      querySelector: selector => {
        if (!book) return null
        return selector === 'canvas' ? {} : chapter
      }
    },
    window: { dispatchEvent: event => events.push(event.type) },
    Event: class { constructor(type) { this.type = type } }
  }
  return { context, storage, body, chapter, events }
}

describe('source font sync', () => {
  it('applies the configured level to the book page once', () => {
    const page = createPage({ book: true })
    assert.equal(vm.runInNewContext(buildSyncSourceFontScript(3), page.context), 'applied')
    assert.deepEqual(JSON.parse(page.storage.wrLocalSetting), { fontSizeLevel: 3, fontFamily: 'syht' })
    assert.match(page.body.className, /wr_reader_font_size_level_3/)
    assert.match(page.chapter.className, /fontLevel3/)
    assert.equal(vm.runInNewContext(buildSyncSourceFontScript(3), page.context), 'synced')
    assert.deepEqual(page.events, ['resize'])
  })

  it('stores the level before a book is opened', () => {
    const page = createPage({ book: false })
    assert.equal(vm.runInNewContext(buildSyncSourceFontScript(4), page.context), 'pending')
    assert.equal(JSON.parse(page.storage.wrLocalSetting).fontSizeLevel, 4)
    assert.deepEqual(page.events, [])
  })
})
