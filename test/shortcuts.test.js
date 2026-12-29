const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { parseAccel, matchInput } = require('../src/shared/shortcuts')

describe('shortcuts', () => {
  it('parses modifiers and arrow keys', () => {
    assert.deepEqual(parseAccel('Alt+Z'), {
      key: 'z',
      mods: { ctrl: false, alt: true, shift: false, meta: false }
    })
    assert.equal(parseAccel('Down').key, 'down')
  })

  it('matches Electron before-input payloads', () => {
    assert.equal(matchInput('Alt+Z', { key: 'z', modifiers: ['alt'] }), true)
    assert.equal(matchInput('Down', { key: 'ArrowDown', modifiers: [] }), true)
    assert.equal(matchInput('Down', { key: 'ArrowUp', modifiers: [] }), false)
  })
})
