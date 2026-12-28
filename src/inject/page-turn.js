/* 沉浸模式只走键盘翻页。主世界点击站点上一页/下一页按钮；挡住站点方向键、边缘点击和滚轮翻页。 */
;(() => {
  const DEFAULT_SHORTCUTS = {
    nextPage: { keys: ['Down', 'Right'], scope: 'app' },
    prevPage: { keys: ['Up', 'Left'], scope: 'app' }
  }
  const PANEL_SEL = '.reviews_panel, .reader_float_panel_container, .float_panel_position_wrapper'
  const SITE_PAGE_KEYS = new Set(['up', 'down', 'left', 'right', 'pageup', 'pagedown'])
  const EDGE_RATIO = 0.18
  const EDGE_MIN_PX = 56

  if (window.__wtPageTurn) {
    window.__wtPageTurn.setShortcuts(window.__wtShortcuts)
    return 'page-turn already ready'
  }

  let shortcuts = cloneShortcuts(window.__wtShortcuts || DEFAULT_SHORTCUTS)

  function cloneShortcuts(source) {
    const nextPage = source && source.nextPage && Array.isArray(source.nextPage.keys)
      ? source.nextPage.keys.slice(0, 2)
      : DEFAULT_SHORTCUTS.nextPage.keys.slice()
    const prevPage = source && source.prevPage && Array.isArray(source.prevPage.keys)
      ? source.prevPage.keys.slice(0, 2)
      : DEFAULT_SHORTCUTS.prevPage.keys.slice()
    return {
      nextPage: { keys: nextPage, scope: 'app' },
      prevPage: { keys: prevPage, scope: 'app' }
    }
  }

  function setShortcuts(next) {
    shortcuts = cloneShortcuts(next || window.__wtShortcuts || DEFAULT_SHORTCUTS)
  }

  function immersiveOn() {
    return document.documentElement.hasAttribute('data-wt-immersive')
  }

  function normalizeKey(rawKey) {
    if (rawKey == null) return ''
    let key = String(rawKey).toLowerCase()
    const aliases = {
      ' ': 'space',
      spacebar: 'space',
      esc: 'escape',
      arrowup: 'up',
      arrowdown: 'down',
      arrowleft: 'left',
      arrowright: 'right',
      del: 'delete'
    }
    if (key === ' ') key = 'space'
    return aliases[key] || key
  }

  function parseAccel(acc) {
    const parts = String(acc || '').split('+')
    const key = normalizeKey(parts.pop())
    const mods = { ctrl: false, alt: false, shift: false, meta: false }
    for (const part of parts) {
      const token = part.toLowerCase()
      if (token === 'ctrl' || token === 'control' || token === 'commandorcontrol') mods.ctrl = true
      else if (token === 'alt' || token === 'option') mods.alt = true
      else if (token === 'shift') mods.shift = true
      else if (token === 'meta' || token === 'super' || token === 'cmd' || token === 'command') mods.meta = true
    }
    return { key, mods }
  }

  function matchAccel(acc, event) {
    if (!acc) return false
    const parsed = parseAccel(acc)
    if (!parsed.key) return false
    if (!!event.altKey !== parsed.mods.alt) return false
    if (!!event.ctrlKey !== parsed.mods.ctrl) return false
    if (!!event.shiftKey !== parsed.mods.shift) return false
    if (!!event.metaKey !== parsed.mods.meta) return false
    return normalizeKey(event.key) === parsed.key
  }

  function matchAction(event, action) {
    const keys = (shortcuts[action] && shortcuts[action].keys) || []
    return keys.some(key => matchAccel(key, event))
  }

  function isEditableTarget(target) {
    if (!target || !target.closest) return false
    try {
      return !!target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
    } catch (_) {
      return false
    }
  }

  function panelOpen() {
    const list = document.querySelectorAll(PANEL_SEL)
    for (const el of list) {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      if (parseFloat(cs.opacity) === 0) continue
      const rect = el.getBoundingClientRect()
      if (rect.width > 150 && rect.height > 150) return true
    }
    return false
  }

  function insidePanel(target) {
    try {
      return !!(target && target.closest && target.closest(PANEL_SEL))
    } catch (_) {
      return false
    }
  }

  function pagerButton(dir) {
    const want = dir < 0 ? /上一页/ : /下一页/
    const pools = [
      [...document.querySelectorAll('.renderTarget_pager_button')],
      [...document.querySelectorAll('button, [role="button"]')]
    ]
    for (const pool of pools) {
      const hit = pool.find(button => want.test((button.textContent || '').trim()))
      if (hit) return hit
    }
    return null
  }

  function press(button) {
    const rect = button.getBoundingClientRect()
    const x = Math.round(rect.x + rect.width / 2)
    const y = Math.round(rect.y + rect.height / 2)
    const base = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, view: window }
    const seq = [
      [PointerEvent, 'pointerdown', { ...base, buttons: 1, pointerId: 1, isPrimary: true }],
      [MouseEvent, 'mousedown', { ...base, buttons: 1 }],
      [PointerEvent, 'pointerup', { ...base, buttons: 0, pointerId: 1, isPrimary: true }],
      [MouseEvent, 'mouseup', { ...base, buttons: 0 }],
      [MouseEvent, 'click', base]
    ]
    for (const [Ctor, type, opts] of seq) {
      try {
        button.dispatchEvent(new Ctor(type, opts))
      } catch (_) {
        button.dispatchEvent(new Event(type, { bubbles: true }))
      }
    }
  }

  function turn(dir) {
    if (!dir) return false
    const button = pagerButton(dir)
    if (!button) return false
    press(button)
    return true
  }

  function readerRect() {
    const root = document.querySelector('.readerChapterContent') ||
      document.querySelector('.renderTargetContainer') ||
      document.querySelector('.readerChapterContent_container')
    if (root && root.getBoundingClientRect) return root.getBoundingClientRect()
    return {
      left: 0,
      right: window.innerWidth,
      width: window.innerWidth
    }
  }

  function isEdgeClick(event) {
    const x = event.clientX
    if (typeof x !== 'number') return false
    const rect = readerRect()
    const width = rect.width || window.innerWidth
    const edge = Math.max(EDGE_MIN_PX, width * EDGE_RATIO)
    return x <= rect.left + edge || x >= rect.right - edge
  }

  function blockEvent(event) {
    event.preventDefault()
    event.stopPropagation()
    if (event.stopImmediatePropagation) event.stopImmediatePropagation()
  }

  function onKeyDown(event) {
    if (!immersiveOn()) return
    if (event.isTrusted === false) return
    if (event.defaultPrevented) return
    if (isEditableTarget(event.target)) return
    if (panelOpen()) return

    const next = matchAction(event, 'nextPage')
    const prev = matchAction(event, 'prevPage')
    const siteKey = SITE_PAGE_KEYS.has(normalizeKey(event.key)) &&
      !event.ctrlKey && !event.altKey && !event.metaKey
    if (!next && !prev && !siteKey) return

    blockEvent(event)
    if (event.repeat) return
    if (next) turn(1)
    else if (prev) turn(-1)
  }

  function onPointer(event) {
    if (!immersiveOn()) return
    if (event.isTrusted === false) return
    if (event.button != null && event.button !== 0) return
    if (panelOpen() || insidePanel(event.target)) return
    if (event.target && event.target.closest && event.target.closest('#wt-drag-bar')) return
    if (!isEdgeClick(event)) return
    blockEvent(event)
  }

  function onWheel(event) {
    if (!immersiveOn()) return
    if (event.isTrusted === false) return
    if (panelOpen() || insidePanel(event.target)) return
    blockEvent(event)
  }

  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('pointerdown', onPointer, true)
  window.addEventListener('mousedown', onPointer, true)
  window.addEventListener('pointerup', onPointer, true)
  window.addEventListener('mouseup', onPointer, true)
  window.addEventListener('click', onPointer, true)
  window.addEventListener('wheel', onWheel, { capture: true, passive: false })

  window.__wtTurn = turn
  window.__wtPageTurn = { setShortcuts, turn }
  return 'page-turn ready'
})()
