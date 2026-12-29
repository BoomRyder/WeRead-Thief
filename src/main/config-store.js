const fs = require('fs')
const path = require('path')
const { mergeConfig } = require('../shared/config-schema')

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createConfigStore(configDir) {
  const configPath = path.join(configDir, 'config.json')
  const tmpPath = path.join(configDir, 'config.json.tmp')
  let current = mergeConfig(null)

  function ensureDir() {
    fs.mkdirSync(configDir, { recursive: true })
  }

  function writeAtomic(config) {
    ensureDir()
    fs.writeFileSync(tmpPath, JSON.stringify(config, null, 2) + '\n', 'utf8')
    try {
      fs.renameSync(tmpPath, configPath)
    } catch (error) {
      if (!fs.existsSync(configPath)) throw error
      fs.unlinkSync(configPath)
      fs.renameSync(tmpPath, configPath)
    }
  }

  function load() {
    ensureDir()
    if (!fs.existsSync(configPath)) {
      current = mergeConfig(null)
      writeAtomic(current)
      return clone(current)
    }
    try {
      current = mergeConfig(JSON.parse(fs.readFileSync(configPath, 'utf8')))
    } catch (_) {
      current = mergeConfig(null)
      writeAtomic(current)
    }
    return clone(current)
  }

  function save(next) {
    current = mergeConfig(next)
    writeAtomic(current)
    return clone(current)
  }

  function get() {
    return clone(current)
  }

  return { load, save, get }
}

module.exports = { createConfigStore }
