const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { isAllowedAppUrl, isSafeExternalUrl } = require('../src/shared/navigation')

describe('navigation', () => {
  it('allows WeRead and Tencent login hosts over https', () => {
    assert.equal(isAllowedAppUrl('https://weread.qq.com/'), true)
    assert.equal(isAllowedAppUrl('https://open.weixin.qq.com/connect/qrconnect'), true)
  })

  it('blocks foreign pages and non-https app navigations', () => {
    assert.equal(isAllowedAppUrl('https://example.com/'), false)
    assert.equal(isAllowedAppUrl('http://weread.qq.com/'), false)
  })

  it('only opens http(s) links in the system browser', () => {
    assert.equal(isSafeExternalUrl('https://example.com/'), true)
    assert.equal(isSafeExternalUrl('file:///C:/Windows/notepad.exe'), false)
  })
})
