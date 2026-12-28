function schemeColors(colorScheme) {
  if (colorScheme === 'dark') return { bg: '#000000', fg: '#ffffff' }
  return { bg: '#ffffff', fg: '#000000' }
}

function createReaderSession() {
  let currentImmersive = false
  let wasBookPage = false

  function notePage(isBookPage, immersiveDefault) {
    const onBook = Boolean(isBookPage)
    // 进入正文页时按默认值重置；停留在正文页时保留托盘临时切换
    if (onBook && !wasBookPage) {
      currentImmersive = Boolean(immersiveDefault)
    }
    wasBookPage = onBook
  }

  function toggleImmersive() {
    currentImmersive = !currentImmersive
    return currentImmersive
  }

  function applyImmersiveDefault(immersiveDefault, isBookPage) {
    if (isBookPage) currentImmersive = Boolean(immersiveDefault)
  }

  function current() {
    return currentImmersive
  }

  function isImmersive(isBookPage) {
    return Boolean(isBookPage && currentImmersive)
  }

  function resetPageTracking() {
    wasBookPage = false
  }

  return {
    notePage,
    toggleImmersive,
    applyImmersiveDefault,
    currentImmersive: current,
    isImmersive,
    resetPageTracking
  }
}

function readerDisplayState(readerConfig, page) {
  const config = readerConfig || {}
  const isBookPage = Boolean(page && page.isBookPage)
  const immersive = Boolean(page && page.immersive)
  const colorScheme = config.colorScheme || 'light'
  const colors = schemeColors(colorScheme)
  return {
    immersive: Boolean(isBookPage && immersive),
    hideImages: Boolean(config.hideImages),
    colorScheme,
    opacity: config.opacity,
    bg: colors.bg,
    fg: colors.fg
  }
}

module.exports = { createReaderSession, readerDisplayState }
