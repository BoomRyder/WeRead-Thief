const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')

describe('tray module', () => {
  it('exports createTray', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'main', 'tray.js'), 'utf8')
    assert.match(source, /module\.exports\s*=\s*\{\s*createTray\s*\}/)
  })
})
