const fs = require('fs')
const path = require('path')
const { DEFAULT_CONFIG, mergeConfig } = require('../shared/config-schema')

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createConfigStore(configDir) {
  const configPath = path.join(configDir, 'config.json')
  const tmpPath = path.join(configDir, 'config.json.tmp')
  const badPath = path.join(configDir, 'config.json.bad')
  let current = clone(DEFAULT_CONFIG)

  function ensureDir() {
    fs.mkdirSync(configDir, { recursive: true })
  }

  function replaceFile(fromPath, toPath) {
    try {
      fs.renameSync(fromPath, toPath)
    } catch (error) {
      // Windows 不能用 rename 覆盖已存在的目标文件
      if (!fs.existsSync(toPath)) {
        throw error
      }
      fs.unlinkSync(toPath)
      fs.renameSync(fromPath, toPath)
    }
  }

  function writeAtomic(config) {
    ensureDir()
    fs.writeFileSync(tmpPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8')
    replaceFile(tmpPath, configPath)
  }

  function writeDefaults() {
    current = mergeConfig(null)
    writeAtomic(current)
    return clone(current)
  }

  function quarantineCorruptFile() {
    if (fs.existsSync(badPath)) {
      fs.unlinkSync(badPath)
    }
    fs.renameSync(configPath, badPath)
  }

  function load() {
    ensureDir()
    if (!fs.existsSync(configPath)) {
      return writeDefaults()
    }

    let parsed
    try {
      parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'))
    } catch {
      quarantineCorruptFile()
      return writeDefaults()
    }

    current = mergeConfig(parsed)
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
