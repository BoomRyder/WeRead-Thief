const { shell } = require('electron')
const { isAllowedAppUrl, isSafeExternalUrl } = require('../shared/navigation')

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function guardAppNavigation(event, url) {
  if (!isAllowedAppUrl(url)) event.preventDefault()
}

function applySessionGuards(session, webContents) {
  session.setUserAgent(USER_AGENT)
  webContents.setUserAgent(USER_AGENT)

  webContents.on('will-navigate', guardAppNavigation)
  webContents.on('will-redirect', guardAppNavigation)

  // 页面里新开窗口一律拒绝；只有 http/https 交给系统浏览器
  webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
}

module.exports = { applySessionGuards, USER_AGENT }
