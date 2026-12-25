// Keyboard, touch and gamepad → one input object for the simulation.
export const inp = { steer: 0, gas: 0, brake: 0, drift: false, item: false, back: false, fwd: false, throwBack: false, pitch: 0, assist: false, auto: false };
const K = {}, on = (...c) => c.some(x => K[x]);
export const touch = { on: matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0, x: 0, y: 0, held: {}, R: 68 };
// Thumb travel (1 = touch.R pixels) to steering: gentle around the middle, full lock at the end.
export const curve = x => { const a = Math.min(1, Math.max(0, Math.abs(x) - .06) / .94); return Math.sign(x) * a * (.55 + .45 * a * a); };
export const keys = { pause: () => {}, any: () => {} };
addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code) && document.body.dataset.scr === 'race') e.preventDefault(); if (!e.repeat) { K[e.code] = true; keys.any(e); if (e.code === 'Escape' || e.code === 'KeyP') keys.pause(); } });
addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
let padWas = false, fwd = false; const pads = () => { try { return [...(navigator.getGamepads?.() || [])]; } catch { return []; } }; // an embedded page may be refused gamepads
export function poll(opts, dt) {
  const l = on('ArrowLeft', 'KeyA'), r = on('ArrowRight', 'KeyD'), up = on('ArrowUp', 'KeyW'), dn = on('ArrowDown', 'KeyS'); let steer = (r ? 1 : 0) - (l ? 1 : 0), gas = up ? 1 : 0, brake = dn ? 1 : 0, drift = on('Space', 'ShiftLeft', 'ShiftRight'), item = on('KeyE', 'KeyX', 'Enter', 'ControlLeft', 'ControlRight', 'KeyR'), back = on('KeyQ', 'KeyC'), tb = false, pitch = (up ? 1 : 0) - (dn ? 1 : 0), analog = false;
  const p = pads().find(g => g && g.connected && g.mapping === 'standard'); if (p) { const b = i => p.buttons[i]?.pressed, ax = p.axes[0] || 0, d = Math.abs(ax) > .14 ? ax : (b(15) ? 1 : 0) - (b(14) ? 1 : 0); if (d) { steer = d; analog = true; } if (b(0) || p.buttons[7]?.value > .2) gas = 1; if (b(1) || p.buttons[6]?.value > .2) brake = 1; drift ||= b(5) || b(4); item ||= b(2); back ||= b(3); if (Math.abs(p.axes[1]) > .3) pitch = -p.axes[1]; if (b(9) && !padWas) keys.pause(); padWas = b(9); }
  if (item) fwd = !!K.KeyR || p?.axes[1] < -.5; if (touch.on) { if (touch.held.item) fwd = !!touch.throwFwd; touch.R = 68 / (opts.turn || 1); if (touch.x) steer = curve(touch.x); if (Math.abs(touch.y) > .35) pitch = -touch.y; drift ||= !!touch.held.drift; if (touch.held.brake) brake = 1; item ||= !!touch.held.item; back ||= !!touch.held.back; tb = !!touch.throwBack; }
  inp.auto = !!opts.auto && !brake; if (inp.auto) gas = 1; inp.assist = !!opts.assist; const k = analog ? 1 : 1 - Math.exp(-(touch.x ? 11 : 14) * dt); inp.steer += (steer - inp.steer) * k; if (Math.abs(inp.steer) < .01) inp.steer = 0;
  inp.gas = gas; inp.brake = brake; inp.drift = !!drift; inp.item = !!item; inp.back = !!back; inp.fwd = fwd; inp.throwBack = tb || dn && !gas; inp.pitch = pitch; return inp;
}
// Left half of the screen steers wherever the thumb lands; buttons sit on the right.
export function bindTouch(zone, knob, buttons) {
  let id = null, ox = 0, oy = 0;
  zone.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); ox = e.clientX; oy = e.clientY; knob.style.cssText = `left:${ox}px;top:${oy}px;opacity:1`; });
  zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const R = touch.R; let dx = (e.clientX - ox) / R, dy = (e.clientY - oy) / 56; if (Math.abs(dx) > 1.1) { ox = e.clientX - Math.sign(dx) * R * 1.1; dx = Math.sign(dx) * 1.1; knob.style.left = ox + 'px'; } touch.x = dx; touch.y = Math.max(-1, Math.min(1, dy)); knob.firstElementChild.style.transform = `translate(${Math.max(-1, Math.min(1, dx)) * 34}px,${touch.y * 20}px)`; });
  const end = e => { if (e.pointerId !== id) return; id = null; touch.x = touch.y = 0; knob.style.opacity = 0; knob.firstElementChild.style.transform = ''; }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  for (const b of buttons) { const n = b.dataset.hold; let y0 = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); y0 = e.clientY; touch.held[n] = true; touch.throwBack = touch.throwFwd = false; b.classList.add('on'); }); b.addEventListener('pointermove', e => { if (n !== 'item' || !touch.held.item) return; const d = e.clientY - y0; if (d > 34) touch.throwBack = true; else touch.throwFwd = d < -34; }); const up = () => { touch.held[n] = false; b.classList.remove('on'); if (n === 'item') setTimeout(() => touch.throwBack = false, 80); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
}
