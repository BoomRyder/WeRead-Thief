const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { buildTurnScript } = require('../src/modes/normal/page-turn')

describe('page turn', () => {
  it('clicks the site next or previous button by visible text', () => {
    assert.match(buildTurnScript(1), /下一页/)
    assert.match(buildTurnScript(-1), /上一页/)
    assert.match(buildTurnScript(1), /\.click\(/)
  })
})
