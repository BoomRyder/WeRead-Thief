const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { normalWindowOptions, HOME_URL } = require('../src/modes/normal/window')

describe('normal window', () => {
  it('uses the system title bar and an opaque window', () => {
    const options = normalWindowOptions()
    assert.equal(options.frame, true)
    assert.equal(options.transparent, false)
    assert.equal(options.webPreferences.contextIsolation, true)
    assert.equal(options.webPreferences.nodeIntegration, false)
    assert.equal(HOME_URL, 'https://weread.qq.com/')
    const withIcon = normalWindowOptions(null, 'assets/icon.png')
    assert.equal(withIcon.icon, 'assets/icon.png')
  })
})
