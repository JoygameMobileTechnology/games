// One finger steers; swipe up, a second finger, Space or the button fires nitro.
export class Input {
  constructor(el, on) {
    let id = null, x = 0, y0 = 0, t0 = 0, moved = false; this.dx = 0; const ui = (e) => e.target.closest?.('.ui-block'), o = { passive: false };
    el.addEventListener('pointerdown', (e) => { if (ui(e) || e.button > 0) return; e.preventDefault(); if (id !== null) return on.nitro(); id = e.pointerId; x = e.clientX; y0 = e.clientY; t0 = performance.now(); moved = false; on.tap(); }, o);
    addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; this.dx += e.clientX - x; x = e.clientX; if (performance.now() - t0 > 180) { y0 = e.clientY; t0 = performance.now(); moved = false; } else if (!moved && y0 - e.clientY > 60) { moved = true; on.nitro(); } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === id) id = null; });
    el.addEventListener('touchmove', (e) => e.preventDefault(), o); el.addEventListener('contextmenu', (e) => e.preventDefault());
    const key = (d) => (e) => { if (['ArrowLeft', 'KeyA'].includes(e.code)) on.keys.left = d; if (['ArrowRight', 'KeyD'].includes(e.code)) on.keys.right = d; if (!d || e.repeat) return; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); on.tap(); on.nitro(); } if (['Escape', 'KeyP'].includes(e.code)) on.pause(); };
    addEventListener('keydown', key(true)); addEventListener('keyup', key(false)); addEventListener('blur', () => { id = null; on.keys.left = on.keys.right = false; });
  }
  consumeDx() { const d = this.dx; this.dx = 0; return d; }
}
