const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { DEFAULT_CONFIG, mergeConfig } = require('../src/shared/config-schema')

describe('config-schema', () => {
  it('uses global defaults for boss, paging and immersive toggle', () => {
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.boss, { keys: ['Alt+Q', ''], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.nextPage, { keys: ['Down', 'Right'], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.prevPage, { keys: ['Up', 'Left'], scope: 'global' })
    assert.deepEqual(DEFAULT_CONFIG.shortcuts.toggleImmersive, { keys: ['Alt+I', ''], scope: 'global' })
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
    assert.deepEqual(merged.shortcuts.boss.keys, ['Alt+Q', ''])
    assert.equal(Object.hasOwn(merged.shortcuts, 'noImage'), false)
  })
})
