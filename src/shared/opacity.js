function clampOpacity(value) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : 0
  const rounded = Math.round(numeric)
  if (rounded < 0) return 0
  if (rounded > 100) return 100
  return rounded
}

function opacityToUnit(percent) {
  return clampOpacity(percent) / 100
}

module.exports = { clampOpacity, opacityToUnit }
