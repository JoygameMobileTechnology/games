// Keep visual preferences out of match state, save files and replay inputs.
const castStyle = (() => {
  const modes = {
    classic: classicCast,
    pop: performers,
    hose: cartoonCast('hose', hoseDrawing),
    ink: cartoonCast('ink', inkDrawing),
  }
  const names = Object.keys(modes)
  const key = 'clockwork-carnival.cast-style.v1'
  let selected = 'pop'
  try {
    const saved = localStorage.getItem(key)
    if (names.includes(saved)) selected = saved
  } catch {}
  function apply() {
    document.body.classList.toggle('inkEdition', selected === 'ink')
    document.body.classList.toggle('popEdition', selected === 'pop')
  }
  apply()

  function icon(i, w, rival = false, count = 0) {
    return modes[selected]
      .icon(i, w, rival, count)
      .replace('<i ', `<i data-cast="${i}" data-width="${w}" data-rival="${+rival}" data-count="${count}" `)
  }
  function picker() {
    const labels = [tr('Classic', 'Klasik'), 'Pop', 'Rubber Hose', 'Ink']
    return `<div class="lookPicker" role="group" aria-label="${tr('Art style', 'Çizim stili')}">${names
      .map(
        (name, i) =>
          `<button type="button" data-a="look ${name}" aria-pressed="${selected === name}" aria-keyshortcuts="${'QWER'[i]}">${modes[name].icon(0, 25, false)}${labels[i]}</button>`,
      )
      .join('')}</div>`
  }
  function select(name) {
    if (!names.includes(name) || name === selected) return
    selected = name
    try {
      localStorage.setItem(key, name)
    } catch {}
    apply()
    for (const art of root.querySelectorAll('[data-cast]')) {
      const { cast, width, rival, count } = art.dataset
      art.outerHTML = icon(+cast, +width, rival === '1', +count)
    }
    refreshCastText()
    for (const btn of root.querySelectorAll('.lookPicker button'))
      btn.setAttribute('aria-pressed', btn.dataset.a === 'look ' + name)
    animate(performance.now(), true)
  }

  let lastFrame = -1
  function animate(now, force = false) {
    const frame = Math.floor(now * 0.012)
    if (!force && frame === lastFrame) return
    lastFrame = frame
    for (const el of root.querySelectorAll('canvas[data-cel]')) {
      const { cel, mode, red } = el.dataset
      modes[mode].portrait(el, +cel, +red, frame)
    }
  }
  return {
    get ink() {
      return selected === 'ink'
    },
    get active() {
      return modes[selected]
    },
    icon,
    picker,
    select,
    animate,
    shortcut(key) {
      select(names[['q', 'w', 'e', 'r'].indexOf(key.toLowerCase())])
    },
  }
})()
