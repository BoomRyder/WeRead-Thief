const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { DEFAULT_CONFIG, mergeConfig } = require('../src/shared/config-schema')

describe('config-schema', () => {
  it('uses global defaults for boss, paging and immersive toggle', () => {
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.boss, { keys: ['Alt+Z'], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.nextPage, { keys: ['Ctrl+Down'], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.prevPage, { keys: ['Ctrl+Up'], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.toggleImmersive, { keys: ['Alt+U'], scope: 'global' })
    assert.equal(Object.hasOwn(DEFAULT_CONFIG.shortcuts, 'noImage'), false)
    assert.equal(Object.hasOwn(DEFAULT_CONFIG.shortcuts, 'bookmark'), false)
  })

  it('drops unknown fields and keeps known shortcut keys', () => {
    const merged = mergeConfig({
      extra: true,
      shortcuts: {
        boss: { keys: ['Alt+Q', ''], scope: 'global' },
        noImage: { keys: ['Alt+X', ''], scope: 'app' }
      }
    })
    assert.equal(Object.hasOwn(merged, 'extra'), false)
    assert.deepEqual(merged.shortcuts.boss.keys, ['Alt+Q'])
    assert.equal(Object.hasOwn(merged.shortcuts, 'noImage'), false)
  })

  it('keeps a single shortcut from older two-key configs', () => {
    const merged = mergeConfig({
      shortcuts: {
        nextPage: { keys: ['Ctrl+Down', 'Right'], scope: 'global' },
        prevPage: { keys: ['', 'Left'], scope: 'global' }
      }
    })
    assert.deepEqual(merged.shortcuts.nextPage.keys, ['Ctrl+Down'])
    assert.deepEqual(merged.shortcuts.prevPage.keys, ['Left'])
  })
})
