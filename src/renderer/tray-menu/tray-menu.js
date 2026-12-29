const menu = document.getElementById('menu')

window.trayMenu.onItems(items => {
  menu.replaceChildren()
  for (const item of items) {
    if (item.type === 'separator') {
      const separator = document.createElement('div')
      separator.className = 'separator'
      separator.setAttribute('role', 'separator')
      menu.append(separator)
      continue
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'item'
    button.setAttribute('role', 'menuitem')
    button.textContent = item.label
    button.addEventListener('click', () => window.trayMenu.select(item.id))
    menu.append(button)
  }
})

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    window.trayMenu.close()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const buttons = [...menu.querySelectorAll('.item')]
  if (!buttons.length) return
  const index = buttons.indexOf(document.activeElement)
  const step = event.key === 'ArrowDown' ? 1 : -1
  const next = index < 0 ? (step > 0 ? 0 : buttons.length - 1) : (index + step + buttons.length) % buttons.length
  buttons[next].focus()
})
