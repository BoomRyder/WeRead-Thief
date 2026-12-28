const path = require('path')

function resolveConfigDir({ isPackaged, execPath, projectRoot }) {
  if (isPackaged) {
    return path.join(path.dirname(execPath), 'WeReadThief')
  }
  return path.join(projectRoot, 'WeReadThief')
}

function resolveUserDataDir(appDataPath) {
  return path.join(appDataPath, 'WeReadThief')
}

module.exports = { resolveConfigDir, resolveUserDataDir }
