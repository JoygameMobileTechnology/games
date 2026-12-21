// Optional, view-only magnification for small archive deals. Coordinates
// in the solver never change. DOM hit tests and flight origins stay in
// screen space, recenter animations and tile drags use local coordinates.
const Zoom = (() => {
  let z = 1,
    x = 0,
    y = 0,
    bounds,
    enabled = false
  const contacts = new Map()
  let gesture = null

  function reset() {
    contacts.clear()
    gesture = null
    z = 1
    x = y = 0
    enabled = false
    bounds = null
  }
  function local(b) {
    return { x: (b.x - x) / z, y: (b.y - y) / z, w: b.w / z }
  }
  function limit(offset, size, lo, hi) {
    if ((hi - lo) * z <= size - 24) return (size - (lo + hi) * z) / 2
    return Math.min(12 - lo * z, Math.max(size - 12 - hi * z, offset))
  }
  function render() {
    const mat = $('#mat')
    if (!mat || !bounds) return
    if (z === 1) x = y = 0
    else {
      x = limit(x, 360, bounds.l, bounds.r)
      y = limit(y, H - 289, bounds.t, bounds.b)
    }
    mat.style.transform = z === 1 ? '' : 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')'
    $('#board').classList.toggle('magnified', z > 1)
  }
  function mount(list) {
    enabled = run.n > 3 && list.length > 0 && (list[0].w < 40 || z > 1)
    if (!enabled) return reset()
    bounds = {
      l: Math.min(...list.map((t) => t.x - t.w / 2)),
      r: Math.max(...list.map((t) => t.x + t.w / 2)),
      t: Math.min(...list.map((t) => t.y - t.w * 0.64)),
      b: Math.max(...list.map((t) => t.y + t.w * 0.64)),
    }
    render()
  }
  function fit(animate = false) {
    if (z === 1) return
    const mat = $('#mat')
    const transform = mat.style.transform
    z = 1
    render()
    if (animate) anim(mat, [{ transform }, { transform: 'none' }], 220)
  }
  function point(e) {
    const b = $('#board').getBoundingClientRect()
    return { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale }
  }
  function measure() {
    const [a, b = a] = contacts.values()
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      span: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  function anchor() {
    const at = measure()
    gesture = { ...local(at), span: at.span, z }
  }
  function focus(at, center, amount) {
    z = Math.max(1, Math.min(2.6, amount))
    x = at.x - center.x * z
    y = at.y - center.y * z
    render()
  }
  function allowed(e) {
    return enabled && run && !dialog && !busy && !suspended && now >= locked && e.target.closest('#board')
  }
  function begin(e) {
    if (!allowed(e) || e.button > 0) return
    if (e.isPrimary) contacts.clear()
    contacts.set(e.pointerId, point(e))
    if (contacts.size === 1 && !(z > 1 && (e.shiftKey || hit(e.clientX, e.clientY) === null))) return
    release(null, true)
    for (const id of contacts.keys()) $('#board').setPointerCapture(id)
    anchor()
  }
  function update(e) {
    if (!contacts.has(e.pointerId)) return
    const at = point(e)
    if (
      !gesture &&
      z > 1 &&
      drag?.block.length &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) >= 8 * scale
    ) {
      release(null, true)
      $('#board').setPointerCapture(e.pointerId)
      anchor()
    }
    contacts.set(e.pointerId, at)
    if (!gesture) return
    const m = measure()
    focus(m, gesture, (gesture.z * m.span) / gesture.span)
  }
  function end(e) {
    if (!contacts.delete(e.pointerId) || !gesture) return
    if (contacts.size) anchor()
    else {
      gesture = null
      if (z < 1.05) fit()
    }
  }
  function cancel() {
    contacts.clear()
    gesture = null
  }
  document.addEventListener('pointerdown', begin)
  document.addEventListener('pointermove', update)
  document.addEventListener('pointerup', end)
  document.addEventListener('pointercancel', end)
  window.addEventListener('blur', cancel)
  document.addEventListener(
    'wheel',
    (e) => {
      if (!allowed(e) || drag || gesture) return
      e.preventDefault()
      const at = point(e)
      focus(at, local(at), z * Math.exp(-e.deltaY * 0.003))
    },
    { passive: false },
  )
  return {
    mount,
    reset,
    fit,
    local,
    cancel,
    get active() {
      return !!gesture
    },
    get factor() {
      return z
    },
    get dense() {
      return enabled
    },
  }
})()
