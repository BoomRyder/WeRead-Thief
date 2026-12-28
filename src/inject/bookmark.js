/* 主世界点击站点书签按钮。不提供 hover 热区；点击后重新读取状态，因为站点会重建节点。 */
;(() => {
  if (window.__wtBookmark && typeof window.__wtBookmark.toggleBookmark === 'function') {
    window.toggleBookmark = window.__wtBookmark.toggleBookmark
    return 'bookmark already ready'
  }

  const SEL = '[class*="float_corner_bookmark_actionArea"]:not([class*="actionArea_"])'

  function isAdded(node) {
    if (!node) return false
    const wrapper = node.closest('[class*="bookmark_wrapper"]')
    const cls = (wrapper && typeof wrapper.className === 'string' ? wrapper.className : '') + ' ' +
      (typeof node.className === 'string' ? node.className : '')
    const txt = node.innerText || node.textContent || ''
    if (/移除/.test(txt)) return true
    if (/添加/.test(txt)) return false
    return /hasBookmark/i.test(cls)
  }

  async function toggleBookmark() {
    const btn = document.querySelector(SEL)
    if (!btn) return { status: 'none' }
    const before = isAdded(btn)
    btn.click()
    // 站点在 React 里改文案并可能重建节点，等一帧再读
    await new Promise(resolve => setTimeout(resolve, 220))
    const after = isAdded(document.querySelector(SEL))
    const added = (after !== before) ? after : !before
    return { status: 'ok', added }
  }

  window.toggleBookmark = toggleBookmark
  window.__wtBookmark = { toggleBookmark }
  return 'bookmark ready'
})()
