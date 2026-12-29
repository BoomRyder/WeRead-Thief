function nextBossAction(windowsVisible) {
  return windowsVisible ? 'hide-all' : 'show-all'
}

module.exports = { nextBossAction }
