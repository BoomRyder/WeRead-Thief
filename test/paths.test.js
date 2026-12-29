const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const path = require('path')
const { resolveUserDataDir, resolveConfigDir } = require('../src/shared/paths')

describe('paths', () => {
  it('puts login state under AppData WeReadThief', () => {
    assert.equal(
      resolveUserDataDir('C:\\Users\\demo\\AppData\\Roaming'),
      path.join('C:\\Users\\demo\\AppData\\Roaming', 'WeReadThief')
    )
  })

  it('puts unpackaged config under the project root', () => {
    assert.equal(
      resolveConfigDir({
        isPackaged: false,
        execPath: 'C:\\app\\WeRead-Thief.exe',
        projectRoot: 'D:\\workapsce\\common\\weread-transparent'
      }),
      path.join('D:\\workapsce\\common\\weread-transparent', 'WeReadThief')
    )
  })
})
