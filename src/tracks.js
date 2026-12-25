// Track maths. No DOM and no three.js here, so the tests can run it in Node.
// Everything on a track is addressed by (s, lat): s = sample index along the lap (float), lat = metres right of the centre line.
import { initPieces } from './pieces.js';

export const mod = (a, n) => ((a % n) + n) % n;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapA = a => { a = mod(a + Math.PI, Math.PI * 2); return a - Math.PI; };
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, r) { const n = a.length, src = Float32Array.from(a); for (let i = 0; i < n; i++) { let t = 0; for (let j = -r; j <= r; j++) t += src[mod(i + j, n)]; a[i] = t / (2 * r + 1); } }

export function buildTrack(def, mirror = false) {
  const M_ = mirror ? -1 : 1, P = def.pts, n = P.length, sc = def.scale, dense = [];
  for (let i = 0; i < n; i++) {
    const a = P[mod(i - 1, n)], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    for (let j = 0; j < 40; j++) {
      const t = j / 40, t2 = t * t, t3 = t2 * t, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      dense.push([f(0) * sc * M_, f(1) * sc]);
    }
  }
  // Even steps of about two metres.
  const M = dense.length, cum = [0];
  for (let i = 0; i < M; i++) { const a = dense[i], b = dense[(i + 1) % M]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const length = cum[M], N = Math.round(length / 2), step = length / N, mk = () => new Float32Array(N);
  const T = { def, id: def.id, mirror, N, step, length, x: mk(), y: mk(), z: mk(), tx: mk(), tz: mk(), nx: mk(), nz: mk(), curv: mk(), bank: mk(), w: mk(), limL: mk(), limR: mk(),
    fall: new Uint8Array(N), gap: new Uint8Array(N), ice: new Uint8Array(N), arena: !!def.arena, gravity: def.gravity || 1, liquid: def.liquid };
  for (let i = 0, j = 0; i < N; i++) {
    const d = i * step; while (cum[j + 1] < d) j++;
    const u = (d - cum[j]) / (cum[j + 1] - cum[j]), a = dense[j], b = dense[(j + 1) % M];
    T.x[i] = lerp(a[0], b[0], u); T.z[i] = lerp(a[1], b[1], u); T.w[i] = def.w;
  }
  const H = def.hills;
  for (let i = 0; i < N; i++) {                                   // height: cosine blend between the listed points
    const f = i / N; let k = H.length - 1; while (k > 0 && H[k][0] > f) k--;
    const a = H[k], b = H[(k + 1) % H.length], end = b[0] > a[0] ? b[0] : b[0] + 1, u = H.length > 1 ? clamp((f - a[0]) / (end - a[0]), 0, 1) : 0;
    T.y[i] = lerp(a[1], b[1], u * u * (3 - 2 * u));
  }
  smooth(T.y, 6);
  for (let i = 0; i < N; i++) {                                   // right of travel is (-tz, tx) with y up
    const a = mod(i - 1, N), b = (i + 1) % N, dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz);
    T.tx[i] = dx / l; T.tz[i] = dz / l; T.nx[i] = -dz / l; T.nz[i] = dx / l;
  }
  for (let i = 0; i < N; i++) { const a = mod(i - 2, N), b = (i + 2) % N; T.curv[i] = Math.asin(clamp(T.tx[a] * T.tz[b] - T.tz[a] * T.tx[b], -1, 1)) / (4 * step); }   // > 0 turns right
  const idx = f => Math.round(f * N), mark = (list, arr) => { for (const [a, b] of list || []) for (let i = idx(a); i < idx(b); i++) arr[mod(i, N)] = 1; };
  mark(def.fall, T.fall); mark(def.ice, T.ice);

  // Ramps want a straight: move each one to the straightest spot nearby.
  const snap = (f, len) => { let best = idx(f), bc = 1e9; for (let o = -Math.round(N * .03); o <= N * .03; o++) { let c = Math.abs(o) * .00004; for (let j = -4; j < len / step; j++) c += Math.abs(T.curv[mod(idx(f) + o + j, N)]) / (len / step); if (c < bc) { bc = c; best = idx(f) + o; } } return mod(best, N); };
  T.ramps = []; T.glides = [];
  const flat = (s, len) => { for (let j = 0; j < len / step; j++) T.flat.add(mod(Math.round(s) + j, N)); }; T.flat = new Set();
  const addRamp = (s, hw, len, h, glide) => { if (s + len / step >= N - 2) s = N - 3 - len / step; T.ramps.push({ s0: s, s1: s + len / step, hw, len, h, glide }); flat(s - 6, len + 30); return s + len / step; };
  if (def.glide) {
    const [f, dist] = def.glide, end = addRamp(snap(f, dist * .7), def.w, 14, 4.2, true), a = Math.ceil(end), b = a + Math.round(dist / step);
    for (let i = a; i < b; i++) { T.gap[mod(i, N)] = 1; T.fall[mod(i, N)] = 1; } for (let i = a - 14; i < b + 4; i++) T.fall[mod(i, N)] = 1; T.glides.push({ a, b });
  }
  for (const [f, dist] of def.gaps || []) { const end = addRamp(snap(f, 60), def.w, 11, 3.2, false), a = Math.ceil(end); for (let i = a; i < a + dist / step; i++) { T.gap[mod(i, N)] = 1; T.fall[mod(i, N)] = 1; } }
  for (const f of def.ramps || []) addRamp(snap(f, 60), def.arena ? 6 : def.w * .74, 11, 3, false);

  // Bends lean inwards, ramps and falls stay level.
  if (!def.arena) { for (let i = 0; i < N; i++) T.bank[i] = T.flat.has(i) || T.gap[i] ? 0 : clamp(T.curv[i] * 9, -.3, .3); smooth(T.bank, 9); }

  // How far off the road one may drive on each side: less inside bends and next to other parts of the track.
  for (const side of [-1, 1]) {
    const lim = side < 0 ? T.limL : T.limR;
    for (let i = 0; i < N; i++) {
      const w = T.w[i]; let l = w + def.shoulder; const inner = T.curv[i] * side; if (inner > .001) l = Math.min(l, .78 / inner);
      if (!def.arena) for (let j = 0; j < N; j += 2) {
        const g = Math.abs(j - i); if (Math.min(g, N - g) * step < 45 || Math.abs(T.y[j] - T.y[i]) > 7) continue;
        const dx = T.x[j] - T.x[i], dz = T.z[j] - T.z[i], d = Math.hypot(dx, dz);
        if (d < 60 && (dx * T.nx[i] + dz * T.nz[i]) * side > 0) l = Math.min(l, d / 2 - 1.5);
      }
      lim[i] = T.fall[i] ? w + .6 : Math.max(w + .6, l);
    }
    const src = Float32Array.from(lim);
    for (let i = 0; i < N; i++) { let m = 1e9; for (let j = -4; j <= 4; j++) m = Math.min(m, src[mod(i + j, N)]); lim[i] = m; }
    smooth(lim, 4); for (let i = 0; i < N; i++) lim[i] = Math.max(lim[i], T.w[i] + .6);
  }

  const S = f => mod(f, 1) * N, clear = s => { s = mod(s, N); for (const r of T.ramps) if (s > r.s0 - 5 && s < r.s1 + 1) s = r.s0 - 6; for (let k = 0; k < 99 && T.gap[Math.floor(mod(s, N))]; k++) s++; return mod(s, N); };
  T.pads = (def.pads || []).map(([f, lat]) => ({ s: clear(S(f)), lat: lat * M_, hw: 2.7, hl: 3.2 }));
  T.boxes = []; for (const f of def.boxes) { const s = clear(S(f)); for (const u of def.arena ? [-.7, -.23, .23, .7] : [-.72, -.36, 0, .36, .72]) T.boxes.push({ s, lat: u * def.w }); }
  T.drops = []; for (const [a, b, l0, l1] of def.drops) { const c = Math.max(4, Math.round((b - a) * length / 8)); for (let i = 0; i < c; i++) { const u = i / (c - 1), s = S(a + (b - a) * u); if (!T.gap[Math.floor(s)]) T.drops.push({ s, lat: lerp(l0, l1, u * u * (3 - 2 * u)) * M_ }); } }
  T.tunnels = (def.tunnels || []).map(([a, b]) => ({ a: idx(a), b: idx(b) }));
  T.mud = (def.mud || []).map(([a, b, l0, l1]) => ({ a: idx(a), b: idx(b), l0: Math.min(l0 * M_, l1 * M_), l1: Math.max(l0 * M_, l1 * M_) }));
  T.rails = (def.rails || []).map(([a, b, side]) => ({ a: idx(a), b: idx(b), lat: side * M_ * (def.w - 1.4), h: 2.1 }));
  T.wrap = s => mod(s, N);
  T.at = (s, o = {}) => {                                         // interpolated frame at s
    s = mod(s, N); const i = Math.floor(s) % N, j = (i + 1) % N, u = s - Math.floor(s);
    o.x = lerp(T.x[i], T.x[j], u); o.y = lerp(T.y[i], T.y[j], u); o.z = lerp(T.z[i], T.z[j], u); o.tx = lerp(T.tx[i], T.tx[j], u); o.tz = lerp(T.tz[i], T.tz[j], u); o.nx = -o.tz; o.nz = o.tx;
    o.w = T.w[i]; o.l = lerp(T.limL[i], T.limL[j], u); o.r = lerp(T.limR[i], T.limR[j], u); o.i = i; return o;
  };
  // Road surface height at time t; -1000 where there is nothing underneath.
  T.ground = (s, lat, t = 0) => {
    s = mod(s, N); const i = Math.floor(s) % N, j = (i + 1) % N, u = s - Math.floor(s);
    let base = lerp(T.y[i], T.y[j], u) - clamp(lat, -T.w[i] - 1, T.w[i] + 1) * lerp(T.bank[i], T.bank[j], u), y = T.gap[i] ? -1000 : base;
    for (const r of T.ramps) if (s >= r.s0 && s <= r.s1 && Math.abs(lat) <= r.hw) y = base + r.h * (s - r.s0) / (r.s1 - r.s0);
    for (const b of T.bridges) { const g = b.lift(s, t); if (g !== 0) y = g < 0 ? -1000 : base + g; }
    return y;
  };
  T.pos = (s, lat, o = {}) => { T.at(s, o); const g = T.ground(s, lat); o.x += o.nx * lat; o.z += o.nz * lat; if (g > -500) o.y = g; return o; };
  // Nearest (s, lat) to a point, searched only close to a known sample. That keeps bridges and neighbouring roads apart.
  const q = {};
  T.locate = (x, z, hint, o) => {
    let best = hint, bd = 1e9;
    for (let j = -9; j <= 9; j++) { const i = mod(hint + j, N), d = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2; if (d < bd) { bd = d; best = i; } }
    let s = best + clamp(((x - T.x[best]) * T.tx[best] + (z - T.z[best]) * T.tz[best]) / step, -1, 1);
    T.at(s, q); s += ((x - q.x) * q.tx + (z - q.z) * q.tz) / step * .8; T.at(s, q);
    o.s = mod(s, N); o.i = q.i; o.lat = (x - q.x) * q.nx + (z - q.z) * q.nz; o.w = q.w; o.lim = o.lat < 0 ? q.l : q.r; o.q = q; return o;
  };
  T.nearest = (x, z) => { let b = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  T.curvAhead = (s, d) => { let c = 0; const k = Math.max(1, Math.round(d / step)); for (let j = 0; j < k; j++) c += T.curv[mod(Math.floor(s) + j, N)]; return c / k; };
  T.inS = (s, a, b) => { s = mod(s, N); a = mod(a, N); b = mod(b, N); return a <= b ? s >= a && s <= b : s >= a || s <= b; };
  T.bridges = []; T.S = S; T.snap = snap;
  T.pieces = initPieces(T, def, M_);
  return T;
}
