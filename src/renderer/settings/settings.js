const ACTION_LABELS = {
  nextPage: '下一页',
  prevPage: '上一页',
  boss: '老板键',
  toggleImmersive: '切换沉浸'
}

const SLIDERS = {
  'source-font': { key: 'sourceFontSizeLevel', format: value => value + ' 档' },
  'display-font': { key: 'displayFontSize', format: value => String(value) },
  'line-height': { key: 'lineHeight', format: value => value.toFixed(1) },
  'padding-x': { key: 'paddingX', format: value => String(value) },
  'padding-y': { key: 'paddingY', format: value => String(value) },
  opacity: { key: 'opacity', format: value => value + '%' }
}

const api = window.wereadSettings
let savedConfig = null
let currentConfig = null
let recording = null

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function showError(message) {
  const el = document.getElementById('error')
  el.hidden = !message
  el.textContent = message || ''
}

function keyText(value) {
  return value ? value : '未设置'
}

// 只提交改动过的项，避免覆盖设置窗口打开期间由快捷键切换的阅读模式。
function changedFields() {
  const reader = {}
  const shortcuts = {}
  for (const key of Object.keys(currentConfig.reader)) {
    if (currentConfig.reader[key] !== savedConfig.reader[key]) reader[key] = currentConfig.reader[key]
  }
  for (const action of Object.keys(currentConfig.shortcuts)) {
    if (currentConfig.shortcuts[action].keys[0] !== savedConfig.shortcuts[action].keys[0]) {
      shortcuts[action] = currentConfig.shortcuts[action]
    }
  }
  return { reader, shortcuts }
}

function hasChanges() {
  const patch = changedFields()
  return Object.keys(patch.reader).length > 0 || Object.keys(patch.shortcuts).length > 0
}

function updateStatus(message) {
  const dirty = hasChanges()
  document.getElementById('save').disabled = !dirty
  document.getElementById('status').textContent = message || (dirty ? '有未保存的修改' : '')
}

function setSegment(id, value) {
  const group = document.getElementById(id)
  group.dataset.value = value
  for (const button of group.querySelectorAll('button')) {
    button.setAttribute('aria-checked', String(button.dataset.value === value))
  }
}

function refreshPreview() {
  const values = currentConfig.reader
  for (const [id, slider] of Object.entries(SLIDERS)) {
    const input = document.getElementById(id)
    const value = values[slider.key]
    const min = Number(input.min)
    const max = Number(input.max)
    input.style.setProperty('--progress', ((value - min) / (max - min)) * 100 + '%')
    input.nextElementSibling.textContent = slider.format(value)
  }
  const light = values.colorScheme !== 'dark'
  const preview = document.getElementById('preview')
  preview.style.background = light ? '#ffffff' : '#111111'
  preview.style.color = light ? '#1a1a1a' : '#f2f2f2'
  preview.style.fontSize = values.displayFontSize + 'px'
  preview.style.lineHeight = String(values.lineHeight)
  preview.style.padding = values.paddingY + 'px ' + values.paddingX + 'px'
  preview.style.opacity = String(Math.max(0.1, values.opacity / 100))
}

function render(config) {
  currentConfig = config
  recording = null
  setSegment('reading-mode', config.reader.mode)
  setSegment('color-scheme', config.reader.colorScheme)
  for (const [id, slider] of Object.entries(SLIDERS)) {
    document.getElementById(id).value = String(config.reader[slider.key])
  }
  refreshPreview()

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
  updateStatus()
}

function load(config) {
  savedConfig = clone(config)
  render(clone(config))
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

async function save() {
  if (!api || !currentConfig || !hasChanges()) return
  const result = await api.saveConfig(changedFields())
  if (!result || !result.ok) {
    showError((result && result.reason) || '保存失败')
    return
  }
  showError('')
  load(result.config)
  updateStatus('已保存')
}

function showPage(name) {
  for (const item of document.querySelectorAll('.nav-item')) {
    const active = item.dataset.page === name
    if (active) item.setAttribute('aria-current', 'page')
    else item.removeAttribute('aria-current')
    document.getElementById('page-' + item.dataset.page).hidden = !active
  }
}

function bindSegment(id, key) {
  document.getElementById(id).addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    currentConfig.reader[key] = button.dataset.value
    setSegment(id, button.dataset.value)
    refreshPreview()
    updateStatus()
  })
}

async function renderAbout() {
  const info = await api.getAbout()
  if (!info) return
  document.getElementById('about-description').textContent = info.description
  document.getElementById('about-version').textContent = info.version
  document.getElementById('about-author').textContent = info.author
  document.getElementById('about-license').textContent = info.license
}

async function boot() {
  document.querySelector('.sidebar').addEventListener('click', event => {
    const item = event.target.closest('.nav-item')
    if (!item) return
    if (recording && currentConfig) render(currentConfig)
    showPage(item.dataset.page)
  })
  document.getElementById('exit').addEventListener('click', () => window.close())

  if (!api) {
    showError('设置接口不可用')
    return
  }
  const config = await api.getConfig()
  if (!config) {
    showError('无法读取配置')
    return
  }
  load(config)
  renderAbout()

  for (const [id, slider] of Object.entries(SLIDERS)) {
    const input = document.getElementById(id)
    input.addEventListener('input', () => {
      currentConfig.reader[slider.key] = Number(input.value)
      refreshPreview()
      updateStatus()
    })
  }
  bindSegment('reading-mode', 'mode')
  bindSegment('color-scheme', 'colorScheme')

  document.getElementById('save').addEventListener('click', save)
  document.getElementById('reset').addEventListener('click', async () => {
    const defaults = await api.getDefaults()
    if (!defaults) {
      showError('无法读取默认值')
      return
    }
    showError('')
    render({ ...currentConfig, reader: defaults.reader, shortcuts: defaults.shortcuts })
  })

  window.addEventListener('focus', async () => {
    if (recording || hasChanges()) return
    const latest = await api.getConfig()
    if (latest && !hasChanges()) load(latest)
  })

  document.getElementById('shortcut-list').addEventListener('click', event => {
    const button = event.target.closest('.key')
    if (!button) return
    if (recording) {
      recording.classList.remove('is-recording')
      recording.textContent = keyText(currentConfig.shortcuts[recording.dataset.action].keys[0])
    }
    recording = button
    button.classList.add('is-recording')
    button.textContent = '按下快捷键'
  })

  document.addEventListener('keydown', event => {
    if (!recording || !currentConfig) return
    event.preventDefault()
    if (event.key === 'Escape') {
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
    currentConfig.shortcuts[action] = { keys: [parts.join('+')], scope: 'global' }
    render(currentConfig)
  })
}

boot()
