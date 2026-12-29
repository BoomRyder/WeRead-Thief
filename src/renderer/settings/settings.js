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

function setSegment(id, value) {
  const group = document.getElementById(id)
  group.dataset.value = value
  for (const button of group.querySelectorAll('button')) {
    button.setAttribute('aria-checked', String(button.dataset.value === value))
  }
}

function segmentValue(id) {
  return document.getElementById(id).dataset.value
}

function readSliders() {
  const values = {}
  for (const [id, slider] of Object.entries(SLIDERS)) {
    values[slider.key] = Number(document.getElementById(id).value)
  }
  return values
}

function refreshSliders() {
  for (const [id, slider] of Object.entries(SLIDERS)) {
    const input = document.getElementById(id)
    const value = Number(input.value)
    const min = Number(input.min)
    const max = Number(input.max)
    input.style.setProperty('--progress', ((value - min) / (max - min)) * 100 + '%')
    input.nextElementSibling.textContent = slider.format(value)
  }
  const values = readSliders()
  const light = segmentValue('color-scheme') !== 'dark'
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
  setSegment('reading-mode', config.reader.mode)
  setSegment('color-scheme', config.reader.colorScheme)
  for (const [id, slider] of Object.entries(SLIDERS)) {
    document.getElementById(id).value = String(config.reader[slider.key])
  }
  refreshSliders()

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

async function save(patch) {
  if (!api || !currentConfig) return
  const result = await api.saveConfig(patch)
  if (!result || !result.ok) {
    showError((result && result.reason) || '保存失败')
    render(currentConfig)
    return
  }
  showError('')
  render(result.config)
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
    if (!button || button.dataset.value === segmentValue(id)) return
    setSegment(id, button.dataset.value)
    refreshSliders()
    save({ reader: { [key]: button.dataset.value } })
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
    if (recording) {
      recording = null
      if (currentConfig) render(currentConfig)
    }
    showPage(item.dataset.page)
  })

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
  renderAbout()

  for (const [id, slider] of Object.entries(SLIDERS)) {
    const input = document.getElementById(id)
    input.addEventListener('input', refreshSliders)
    input.addEventListener('change', () => save({ reader: { [slider.key]: Number(input.value) } }))
  }
  bindSegment('reading-mode', 'mode')
  bindSegment('color-scheme', 'colorScheme')

  window.addEventListener('focus', async () => {
    if (recording) return
    const latest = await api.getConfig()
    if (latest) render(latest)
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
    await save({ shortcuts: { [action]: { keys, scope: 'global' } } })
  })
}

boot()
