const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { nextBossAction } = require('../src/shared/boss-mode')

describe('boss mode', () => {
  it('hides windows and tray when any window is visible', () => {
    assert.equal(nextBossAction(true), 'hide-all')
  })

  it('shows windows and tray when windows are already hidden', () => {
    assert.equal(nextBossAction(false), 'show-all')
  })
})
