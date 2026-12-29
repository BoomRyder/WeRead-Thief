const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { createImmersiveMode } = require('../src/modes/immersive')

describe('immersive entry', () => {
  it('toggles reserved immersive state without enabling redraw', () => {
    const mode = createImmersiveMode()
    assert.equal(mode.isActive(), false)
    assert.equal(mode.toggle(), true)
    assert.equal(mode.isActive(), true)
    assert.equal(mode.redrawEnabled, false)
  })
})
