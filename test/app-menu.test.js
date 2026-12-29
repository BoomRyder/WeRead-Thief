const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { trayMenuTemplate } = require('../src/shared/app-menu')

describe('tray menu', () => {
  it('exposes settings, immersive toggle, home and quit', () => {
    assert.deepEqual(
      trayMenuTemplate().map(item => item.id || item.type),
      ['settings', 'toggleImmersive', 'goHome', 'separator', 'quit']
    )
  })
})
