const ACTION_LABELS = {
  nextPage: '下一页',
  prevPage: '上一页',
  boss: '老板键',
  toggleImmersive: '切换沉浸'
}

const api = window.wereadSettings
let currentConfig = null
let recording = null

function showError(message) {
  const el = document.getElementById('error')
  el.hidden = !message
  el.textContent = message || ''
}

function keyText(value) {
  return value ? value : '未设置'
}

function render(config) {
  currentConfig = config
  document.getElementById('reading-mode').value = config.reader.mode
  document.getElementById('source-font').value = String(config.reader.sourceFontSizeLevel)
  document.getElementById('display-font').value = String(config.reader.displayFontSize)
  document.getElementById('line-height').value = String(config.reader.lineHeight)
  document.getElementById('padding-x').value = String(config.reader.paddingX)
  document.getElementById('padding-y').value = String(config.reader.paddingY)
  document.getElementById('color-scheme').value = config.reader.colorScheme
  document.getElementById('opacity').value = String(config.reader.opacity)

  const list = document.getElementById('shortcut-list')
  list.replaceChildren()
  for (const action of Object.keys(ACTION_LABELS)) {
    const binding = config.shortcuts[action]
    const row = document.createElement('div')
    row.className = 'row'
    const name = document.createElement('span')
    name.textContent = ACTION_LABELS[action]
    row.append(name)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'key'
    button.dataset.action = action
    button.textContent = keyText(binding.keys[0])
    row.append(button)
    list.append(row)
  }
}

function displayKey(event) {
  const aliases = {
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right'
  }
  if (aliases[event.key]) return aliases[event.key]
  if (event.key && event.key.length === 1) return event.key.toUpperCase()
  return event.key || ''
}

async function saveReader() {
  if (!api || !currentConfig) return
  const result = await api.saveConfig({
    reader: {
      sourceFontSizeLevel: Number(document.getElementById('source-font').value),
      displayFontSize: Number(document.getElementById('display-font').value),
      lineHeight: Number(document.getElementById('line-height').value),
      paddingX: Number(document.getElementById('padding-x').value),
      paddingY: Number(document.getElementById('padding-y').value),
      colorScheme: document.getElementById('color-scheme').value,
      opacity: Number(document.getElementById('opacity').value)
    }
  })
  if (!result || !result.ok) {
    showError((result && result.reason) || '保存失败')
    render(currentConfig)
    return
  }
  showError('')
  render(result.config)
}

async function boot() {
  if (!api) {
    showError('设置接口不可用')
    return
  }
  const config = await api.getConfig()
  if (!config) {
    showError('无法读取配置')
    return
  }
  render(config)

  for (const id of ['source-font', 'display-font', 'line-height', 'padding-x', 'padding-y', 'color-scheme', 'opacity']) {
    document.getElementById(id).addEventListener('change', saveReader)
  }

  document.getElementById('reading-mode').addEventListener('change', async event => {
    const result = await api.saveConfig({ reader: { mode: event.target.value } })
    if (!result || !result.ok) {
      showError((result && result.reason) || '保存失败')
      render(currentConfig)
      return
    }
    showError('')
    render(result.config)
  })

  window.addEventListener('focus', async () => {
    if (recording) return
    const latest = await api.getConfig()
    if (latest) render(latest)
  })

  document.getElementById('shortcut-list').addEventListener('click', event => {
    const button = event.target.closest('.key')
    if (!button) return
    if (recording) recording.classList.remove('is-recording')
    recording = button
    button.classList.add('is-recording')
    button.textContent = '按下快捷键'
  })

  document.addEventListener('keydown', async event => {
    if (!recording || !currentConfig) return
    event.preventDefault()
    if (event.key === 'Escape') {
      recording.classList.remove('is-recording')
      recording = null
      render(currentConfig)
      return
    }
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) return
    const parts = []
    if (event.ctrlKey) parts.push('Ctrl')
    if (event.altKey) parts.push('Alt')
    if (event.shiftKey) parts.push('Shift')
    parts.push(displayKey(event))
    const action = recording.dataset.action
    const keys = [parts.join('+')]
    recording.classList.remove('is-recording')
    recording = null
    const result = await api.saveConfig({
      shortcuts: {
        [action]: { keys, scope: 'global' }
      }
    })
    if (!result || !result.ok) {
      showError((result && result.reason) || '保存失败')
      render(currentConfig)
      return
    }
    showError('')
    render(result.config)
  })
}

boot()
