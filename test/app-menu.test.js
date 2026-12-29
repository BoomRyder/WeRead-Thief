const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { trayMenuTemplate, placeTrayMenu } = require('../src/shared/app-menu')

describe('tray menu', () => {
  it('exposes settings, immersive toggle, home and quit', () => {
    assert.deepEqual(
      trayMenuTemplate().map(item => item.id || item.type),
      ['settings', 'toggleImmersive', 'goHome', 'separator', 'quit']
    )
  })

  it('names the mode the toggle will switch to', () => {
    const label = selected => trayMenuTemplate(selected).find(item => item.id === 'toggleImmersive').label
    assert.equal(label(false), '切换沉浸模式')
    assert.equal(label(true), '切换正常模式')
  })

  it('keeps the menu inside the work area', () => {
    const workArea = { x: 0, y: 0, width: 1920, height: 1040 }
    const size = { width: 180, height: 180 }
    assert.deepEqual(placeTrayMenu({ cursor: { x: 1900, y: 1060 }, size, workArea }), { x: 1740, y: 860 })
    assert.deepEqual(placeTrayMenu({ cursor: { x: 100, y: 10 }, size, workArea }), { x: 100, y: 10 })
  })
})
