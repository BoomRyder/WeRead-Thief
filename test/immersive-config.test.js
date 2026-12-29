const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { DEFAULT_CONFIG, mergeConfig } = require('../src/shared/config-schema')

describe('immersive config', () => {
  it('defaults source font, display font, colors and opacity', () => {
    assert.equal(DEFAULT_CONFIG.reader.sourceFontSizeLevel, 1)
    assert.equal(DEFAULT_CONFIG.reader.displayFontSize, 22)
    assert.equal(DEFAULT_CONFIG.reader.lineHeight, 1.7)
    assert.equal(DEFAULT_CONFIG.reader.paddingX, 28)
    assert.equal(DEFAULT_CONFIG.reader.paddingY, 20)
    assert.equal(DEFAULT_CONFIG.immersiveBounds, null)
    assert.equal(DEFAULT_CONFIG.reader.mode, 'normal')
    assert.equal(mergeConfig({ reader: { mode: 'immersive' } }).reader.mode, 'immersive')
    assert.equal(mergeConfig({ reader: { mode: 'other' } }).reader.mode, 'normal')
    assert.equal(DEFAULT_CONFIG.reader.colorScheme, 'light')
    assert.equal(DEFAULT_CONFIG.reader.opacity, 100)
  })

  it('clamps immersive reader settings', () => {
    const merged = mergeConfig({
      reader: {
        sourceFontSizeLevel: 9,
        displayFontSize: 8,
        lineHeight: 5,
        paddingX: -4,
        paddingY: 300,
        colorScheme: 'neon',
        opacity: 140
      }
    })
    assert.equal(merged.reader.sourceFontSizeLevel, 7)
    assert.equal(merged.reader.displayFontSize, 14)
    assert.equal(merged.reader.lineHeight, 3)
    assert.equal(merged.reader.paddingX, 0)
    assert.equal(merged.reader.paddingY, 100)
    assert.equal(mergeConfig({ reader: { lineHeight: 1.44 } }).reader.lineHeight, 1.4)
    assert.equal(merged.reader.colorScheme, 'light')
    assert.equal(merged.reader.opacity, 100)
  })

  it('remembers valid immersive window bounds', () => {
    const bounds = { x: 10, y: 20, width: 900, height: 160 }
    assert.deepEqual(mergeConfig({ immersiveBounds: bounds }).immersiveBounds, bounds)
    assert.equal(mergeConfig({ immersiveBounds: { x: 1 } }).immersiveBounds, null)
  })
})
