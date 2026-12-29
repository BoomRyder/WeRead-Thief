function fitImmersiveBounds({ bounds, baseHeight, frameHeight, textHeight, lineHeight, workArea }) {
  const needed = Math.ceil(textHeight) + frameHeight
  let height = baseHeight
  if (needed > baseHeight) {
    const step = lineHeight > 0 ? lineHeight : 1
    const extended = baseHeight + Math.ceil((needed - baseHeight) / step) * step
    const available = workArea.y + workArea.height - bounds.y
    height = Math.max(baseHeight, Math.min(Math.ceil(extended), available))
  }
  return { x: bounds.x, y: bounds.y, width: bounds.width, height }
}

module.exports = { fitImmersiveBounds }
