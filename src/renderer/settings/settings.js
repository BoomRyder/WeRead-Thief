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
  const list = document.getElementById('shortcut-list')
  list.replaceChildren()
  for (const action of Object.keys(ACTION_LABELS)) {
    const binding = config.shortcuts[action]
    const row = document.createElement('div')
    row.className = 'row'
    const name = document.createElement('span')
    name.textContent = ACTION_LABELS[action]
    row.append(name)
    for (const index of [0, 1]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'key'
      button.dataset.action = action
      button.dataset.index = String(index)
      button.textContent = keyText(binding.keys[index])
      row.append(button)
    }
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
    const index = Number(recording.dataset.index)
    const keys = currentConfig.shortcuts[action].keys.slice(0, 2)
    keys[index] = parts.join('+')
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
