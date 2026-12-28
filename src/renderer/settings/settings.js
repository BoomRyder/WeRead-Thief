const ACTION_LABELS = {
  nextPage: '下一页',
  prevPage: '上一页',
  boss: '老板键',
  noImage: '无图',
  bookmark: '添加/移除书签'
}

const SCOPE_LABELS = {
  app: '应用内',
  global: '全局',
  off: '关闭'
}

const PAGE_ACTIONS = new Set(['nextPage', 'prevPage'])
const SCOPE_CYCLE = ['global', 'app', 'off']
const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta'])

const api = window.wereadSettings
let currentConfig = null
let recording = null

function $(id) {
  return document.getElementById(id)
}

function showError(id, message) {
  const el = $(id)
  if (!el) return
  if (!message) {
    el.hidden = true
    el.textContent = ''
    return
  }
  el.hidden = false
  el.textContent = message
}

function setSection(name) {
  for (const button of document.querySelectorAll('.nav-item')) {
    button.classList.toggle('is-current', button.dataset.section === name)
  }
  for (const section of document.querySelectorAll('.section')) {
    section.hidden = section.id !== 'section-' + name
  }
}

function renderReader(reader) {
  for (const button of document.querySelectorAll('.toggle')) {
    const on = Boolean(reader[button.dataset.reader])
    button.setAttribute('aria-pressed', on ? 'true' : 'false')
    button.textContent = on ? '开' : '关'
  }
  $('opacity').value = String(reader.opacity)
  for (const button of document.querySelectorAll('[data-opacity]')) {
    button.classList.toggle('is-current', Number(button.dataset.opacity) === reader.opacity)
  }
  for (const button of document.querySelectorAll('[data-scheme]')) {
    button.classList.toggle('is-current', button.dataset.scheme === reader.colorScheme)
  }
}

function keyText(value) {
  return value ? value : '未设置'
}

function nextScope(action, scope) {
  if (PAGE_ACTIONS.has(action)) return 'app'
  const index = SCOPE_CYCLE.indexOf(scope)
  return SCOPE_CYCLE[(index + 1) % SCOPE_CYCLE.length]
}

function renderShortcuts(shortcuts) {
  const list = $('shortcut-list')
  list.replaceChildren()
  for (const action of Object.keys(ACTION_LABELS)) {
    const binding = shortcuts[action] || { keys: ['', ''], scope: 'app' }
    const row = document.createElement('div')
    row.className = 'shortcut-row'
    row.dataset.action = action

    const name = document.createElement('span')
    name.className = 'shortcut-name'
    name.textContent = ACTION_LABELS[action]

    const key0 = document.createElement('button')
    key0.type = 'button'
    key0.className = 'key-slot'
    key0.dataset.action = action
    key0.dataset.index = '0'
    key0.textContent = keyText(binding.keys[0])

    const key1 = document.createElement('button')
    key1.type = 'button'
    key1.className = 'key-slot'
    key1.dataset.action = action
    key1.dataset.index = '1'
    key1.textContent = keyText(binding.keys[1])

    const scope = document.createElement('button')
    scope.type = 'button'
    scope.className = 'scope'
    scope.dataset.action = action
    scope.textContent = SCOPE_LABELS[binding.scope] || binding.scope
    if (PAGE_ACTIONS.has(action)) scope.disabled = true

    row.append(name, key0, key1, scope)
    list.append(row)
  }
}

function renderAll(config) {
  currentConfig = config
  renderReader(config.reader)
  renderShortcuts(config.shortcuts)
}

async function saveReader(patch) {
  showError('reader-error', '')
  const result = await api.saveConfig({ reader: patch })
  if (!result || !result.ok) {
    showError('reader-error', (result && result.reason) || '保存失败')
    return
  }
  renderAll(result.config)
}

async function saveShortcuts(action, binding) {
  showError('shortcut-error', '')
  const result = await api.saveConfig({
    shortcuts: {
      [action]: binding
    }
  })
  if (!result || !result.ok) {
    showError('shortcut-error', (result && result.reason) || '保存失败')
    if (currentConfig) renderShortcuts(currentConfig.shortcuts)
    return false
  }
  renderAll(result.config)
  return true
}

async function stopRecording() {
  if (!recording) return
  recording.classList.remove('is-recording')
  recording = null
  await api.endCapture()
  if (currentConfig) renderShortcuts(currentConfig.shortcuts)
}

async function startRecording(button) {
  if (recording === button) return
  await stopRecording()
  recording = button
  button.classList.add('is-recording')
  button.textContent = '按下快捷键'
  showError('shortcut-error', '')
  await api.beginCapture()
}

function displayKey(event) {
  const aliases = {
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    ' ': 'Space',
    Escape: 'Escape',
    PageUp: 'PageUp',
    PageDown: 'PageDown'
  }
  if (aliases[event.key]) return aliases[event.key]
  if (event.key && event.key.length === 1) return event.key.toUpperCase()
  if (/^F([1-9]|1[0-2])$/.test(event.key)) return event.key
  if (!event.key) return ''
  return event.key
}

function eventToAccel(event) {
  if (MODIFIER_KEYS.has(event.key)) return null
  const parts = []
  if (event.ctrlKey) parts.push('Ctrl')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  if (event.metaKey) parts.push('Meta')
  const key = displayKey(event)
  if (!key) return null
  parts.push(key)
  return parts.join('+')
}

async function commitRecordedKey(accel) {
  if (!recording || !currentConfig) return
  const action = recording.dataset.action
  const index = Number(recording.dataset.index)
  const current = currentConfig.shortcuts[action] || { keys: ['', ''], scope: 'app' }
  const keys = [current.keys[0] || '', current.keys[1] || '']
  keys[index] = accel
  recording.classList.remove('is-recording')
  recording = null
  await api.endCapture()
  await saveShortcuts(action, { keys, scope: current.scope })
}

async function onKeyDown(event) {
  if (!recording) return
  if (event.key === 'Escape') {
    event.preventDefault()
    stopRecording()
    return
  }
  event.preventDefault()
  if (MODIFIER_KEYS.has(event.key)) return
  if ((event.key === 'Backspace' || event.key === 'Delete') && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
    await commitRecordedKey('')
    return
  }
  const accel = eventToAccel(event)
  if (!accel) return
  await commitRecordedKey(accel)
}

async function boot() {
  if (!api) {
    showError('reader-error', '设置接口不可用')
    return
  }

  document.querySelector('.nav').addEventListener('click', event => {
    const button = event.target.closest('.nav-item')
    if (!button) return
    stopRecording()
    setSection(button.dataset.section)
  })

  document.querySelector('#section-reader').addEventListener('click', async event => {
    const toggle = event.target.closest('.toggle')
    if (toggle) {
      const key = toggle.dataset.reader
      let reader = currentConfig && currentConfig.reader
      try {
        const latest = await api.getConfig()
        if (latest && latest.reader) {
          currentConfig = latest
          reader = latest.reader
        }
      } catch (_) {}
      saveReader({ [key]: !Boolean(reader && reader[key]) })
      return
    }
    const opacityButton = event.target.closest('[data-opacity]')
    if (opacityButton) {
      saveReader({ opacity: Number(opacityButton.dataset.opacity) })
      return
    }
    const schemeButton = event.target.closest('[data-scheme]')
    if (schemeButton) {
      saveReader({ colorScheme: schemeButton.dataset.scheme })
    }
  })

  $('opacity').addEventListener('change', event => {
    saveReader({ opacity: Number(event.target.value) })
  })

  $('shortcut-list').addEventListener('click', event => {
    const scopeButton = event.target.closest('.scope')
    if (scopeButton && currentConfig) {
      const action = scopeButton.dataset.action
      if (PAGE_ACTIONS.has(action)) return
      const current = currentConfig.shortcuts[action]
      saveShortcuts(action, {
        keys: current.keys.slice(0, 2),
        scope: nextScope(action, current.scope)
      })
      return
    }
    const button = event.target.closest('.key-slot')
    if (!button) return
    startRecording(button)
  })

  $('open-config-dir').addEventListener('click', async () => {
    showError('about-error', '')
    const result = await api.openConfigDir()
    if (!result || !result.ok) {
      showError('about-error', (result && result.reason) || '无法打开配置目录')
    }
  })

  document.addEventListener('keydown', onKeyDown)

  async function syncSettingsFromMain() {
    if (recording) await stopRecording()
    try {
      const latest = await api.getConfig()
      if (latest) renderAll(latest)
    } catch (_) {}
  }

  window.addEventListener('focus', () => {
    syncSettingsFromMain()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncSettingsFromMain()
  })
  if (typeof api.onConfigChanged === 'function') {
    api.onConfigChanged(config => {
      if (config) renderAll(config)
    })
  }

  const config = await api.getConfig()
  if (!config) {
    showError('reader-error', '无法读取配置')
    return
  }
  renderAll(config)
  $('app-version').textContent = new URLSearchParams(location.search).get('version') || ''
}

boot()
