function shouldHideAppWindows({ readerVisible, settingsVisible }) {
  return Boolean(readerVisible || settingsVisible)
}

function dragBarTone({ colorScheme, siteDark }) {
  if (colorScheme === 'dark') return 'dark'
  if (colorScheme === 'light') return 'light'
  return siteDark ? 'dark' : 'light'
}

module.exports = { shouldHideAppWindows, dragBarTone }
