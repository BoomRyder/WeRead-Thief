const HOME_URL = 'https://weread.qq.com/'

function normalWindowOptions(preloadPath, iconPath) {
  const options = {
    width: 1100,
    height: 760,
    minWidth: 800,
    minHeight: 560,
    frame: true,
    transparent: false,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    title: 'WeRead-Thief',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  }
  if (preloadPath) options.webPreferences.preload = preloadPath
  if (iconPath) options.icon = iconPath
  return options
}

module.exports = { HOME_URL, normalWindowOptions }
