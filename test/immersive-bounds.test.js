const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { fitImmersiveBounds } = require('../src/modes/immersive/bounds')

const WORK_AREA = { x: 0, y: 0, width: 1920, height: 1040 }
const BASE = { x: 100, y: 100, width: 800, height: 200 }

describe('immersive bounds', () => {
  it('keeps the user size when the text fits', () => {
    const bounds = fitImmersiveBounds({
      bounds: BASE,
      baseHeight: 200,
      frameHeight: 0,
      textHeight: 150,
      lineHeight: 30,
      workArea: WORK_AREA
    })
    assert.deepEqual(bounds, BASE)
  })

  it('extends downward by whole lines without moving the window', () => {
    const bounds = fitImmersiveBounds({
      bounds: BASE,
      baseHeight: 200,
      frameHeight: 0,
      textHeight: 245,
      lineHeight: 30,
      workArea: WORK_AREA
    })
    assert.deepEqual(bounds, { x: 100, y: 100, width: 800, height: 260 })
  })

  it('shrinks back to the user size after an extension', () => {
    const bounds = fitImmersiveBounds({
      bounds: { ...BASE, height: 260 },
      baseHeight: 200,
      frameHeight: 0,
      textHeight: 180,
      lineHeight: 30,
      workArea: WORK_AREA
    })
    assert.equal(bounds.height, 200)
  })

  it('stops extending at the bottom of the screen', () => {
    const bounds = fitImmersiveBounds({
      bounds: { ...BASE, y: 800 },
      baseHeight: 200,
      frameHeight: 0,
      textHeight: 600,
      lineHeight: 30,
      workArea: WORK_AREA
    })
    assert.equal(bounds.y, 800)
    assert.equal(bounds.height, 240)
  })
})
