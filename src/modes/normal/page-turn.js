function buildTurnScript(dir) {
  const label = dir < 0 ? '上一页' : '下一页'
  return `(() => {
    const want = ${JSON.stringify(label)}
    const pools = [
      [...document.querySelectorAll('.renderTarget_pager_button')],
      [...document.querySelectorAll('button, [role="button"]')]
    ]
    for (const pool of pools) {
      const hit = pool.find(button => (button.textContent || '').trim() === want)
      if (hit) {
        hit.click()
        return true
      }
    }
    return false
  })()`
}

module.exports = { buildTurnScript }
