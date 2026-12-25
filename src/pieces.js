// Set pieces: the moving hazard that makes each course its own. Every one is a pure function of race time,
// so all players see the same boulder at the same moment without sending anything over the network.
//   bodies(t, cb): calls cb(body) for each thing one can touch. body = { x, y, z, r, fx, hot, ... }
//   force(k, t, dt): pushes a kart around (wind, whirlpool, belts, tide...). Returns a hit name when it wipes the kart out.
const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 58); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function initPieces(T, def, flip) {
  return (def.pieces || []).map((d, id) => { const p = { ...d, id, seed: id * 31 + 7, B: [] }; MAKE[d.t](p, T, flip); p.near = (k, a, b, pad = 6) => T.inS(k.s, a - pad, b + pad); return p; });
}
const body = (p, i) => p.B[i] || (p.B[i] = { i, x: 0, y: 0, z: 0, r: p.r || 2, fx: '', hot: false, on: true, rx: 0, h: 0, warn: 0, sc: 1 });
const place = (T, b, s, lat, up = 0) => { const o = T.pos(s, lat, b._o || (b._o = {})); b.x = o.x; b.z = o.z; b.gy = o.y; b.y = o.y + up; b.s = s; b.lat = lat; b.h = Math.atan2(o.tx, o.tz); return b; };

const MAKE = {
  // A ball rolling from side to side.
  roll(p, T) { const s = T.S(p.at); p.bodies = (t, cb) => { const b = body(p, 0), a = t / p.period * TAU; place(T, b, s, p.amp * Math.sin(a), p.r); b.rx = -p.amp * Math.sin(a) / p.r; b.side = 1; b.fx = 'spin'; b.hot = true; cb(b); }; },
  // Balls rolling along the road, often against the traffic.
  tumble(p, T) {
    const a = p.from * T.N, len = (p.to - p.from) * T.N, dur = Math.abs(len) * T.step / p.v, dir = Math.sign(len);
    p.bodies = (t, cb) => { for (let i = 0; i < p.n; i++) { const u = mod(t / dur + i / p.n, 1), c = Math.floor(t / dur + i / p.n), b = body(p, i); place(T, b, a + len * u, Math.sin(u * 9 + hash(c, i, p.seed) * TAU) * (T.def.w - 3), p.r + Math.abs(Math.sin(u * 40)) * .5); b.rx = u * dur * p.v / p.r; if (dir < 0) b.h += Math.PI; b.sc = clamp(Math.min(u, 1 - u) * 14, 0, 1); b.fx = 'spin'; b.hot = b.sc > .7; cb(b); } };
  },
  // Things dropping from above. A shadow warns first, some leave an obstacle behind.
  fall(p, T) {
    const a = p.from * T.N, len = (p.to - p.from) * T.N, warn = 1.35, drop = .5, stay = p.stay || .22, life = warn + stay + .35;
    p.warnT = warn; p.dropT = drop;
    p.bodies = (t, cb) => { for (let i = 0; i < p.n; i++) for (let g = 0; g < 2; g++) {
      const tt = t + i * p.every / p.n, c = Math.floor(tt / p.every) - g, q = tt - c * p.every, b = body(p, i * 2 + (mod(c, 2)));
      if (q > life) { b.on = false; continue; }
      b.on = true; b.cyc = c; b.q = q; place(T, b, a + hash(c, i, p.seed) * len, (hash(c, i, p.seed + 9) * 2 - 1) * (T.def.w - 2), 0);
      const f = clamp((q - warn + drop) / drop, 0, 1); b.warn = q < warn ? q / warn : 0; b.y = b.gy + (1 - f * f) * 46 + (p.look === 'icicle' ? 0 : p.r * .5);
      b.sc = q > life - .35 ? (life - q) / .35 : 1; b.landed = q >= warn; b.hot = q >= warn - .06 && q < life - .3; b.solid = q > warn + .25; b.fx = b.solid ? 'solid' : p.fx; b.rx = hash(c, i) * 6 + (q < warn ? q * 4 : warn * 4); cb(b);
    } };
  },
  // Hammers that pound the road in turn.
  slam(p, T, flip) {
    const s = T.S(p.at);
    p.bodies = (t, cb) => p.lats.forEach((lat, i) => { const b = body(p, i), u = mod(t / p.period + i / p.lats.length, 1); place(T, b, s, lat * flip);
      const lift = u < .5 ? ease(u / .4) : u < .62 ? 1 : u < .68 ? 1 - ((u - .62) / .06) ** 2 : 0; b.lift = lift; b.warn = u > .3 && u < .68 ? (u - .3) / .38 : 0; b.y = b.gy + 1.6 + lift * 9; b.hot = lift < .3; b.fx = u > .6 && u < .72 ? 'squash' : 'solid'; b.slam = u >= .68 && u < .8; b.u = u; cb(b); });
  },
  swing(p, T) { const s = T.S(p.at); p.bodies = (t, cb) => { const b = body(p, 0), a = t / p.period * TAU, l = Math.sin(a); place(T, b, s, p.amp * l, p.r + .4 + (1 - Math.cos(l * .7)) * 7); b.ang = l * .7; b.fx = 'spin'; b.hot = true; cb(b); }; },
  // Critters, ghosts or a train crossing the road.
  cross(p, T, flip) {
    const s = T.S(p.at), W = p.look === 'train' ? 70 : 24, per = p.period || (2 * W + p.gap * p.n) / Math.abs(p.v); p.W = W; p.S = s;
    p.bodies = (t, cb) => { const u = mod(t, per); p.eta = per - u; for (let i = 0; i < p.n; i++) {
      const b = body(p, i), d = -W + u * Math.abs(p.v) - i * p.gap, lat = d * Math.sign(p.v) * flip; b.on = d > -W && d < W; if (!b.on) continue;
      const o = T.at(s, b._o || (b._o = {})); b.x = o.x + o.nx * lat; b.z = o.z + o.nz * lat; b.lat = lat; b.s = s; b.gy = Math.abs(lat) < T.def.w + 2 ? T.ground(s, lat) : o.y;
      const hop = p.hop ? Math.abs(Math.sin(d / p.gap * Math.PI)) : 0; b.y = b.gy + p.r * .5 + hop * (p.hop || 0) + (p.fly ? 1.2 + Math.sin(t * 3 + i) * .6 : 0); b.hop = hop; b.h = Math.atan2(o.nx, o.nz) + (Math.sign(p.v) * flip < 0 ? Math.PI : 0); b.fx = 'spin'; b.hot = hop < .6; b.rx = t; cb(b);
    } };
  },
  bounce(p, T, flip) { const L = p.spots.map(([f, lat, r]) => ({ s: T.S(f), lat: lat * flip, r })); p.bodies = (t, cb) => L.forEach((q, i) => { const b = body(p, i); place(T, b, q.s, q.lat); b.r = q.r; b.fx = 'bounce'; b.hot = true; cb(b); }); },
  bumper(p, T, flip) { const L = p.spots.map(([f, lat, r]) => ({ s: T.S(f), lat: lat * flip, r })); p.bodies = (t, cb) => L.forEach((q, i) => { const b = body(p, i); place(T, b, q.s, q.lat, 1); b.r = q.r; b.fx = 'ping'; b.hot = true; cb(b); }); },
  geyser(p, T, flip) {
    const L = p.spots.map(([f, lat]) => ({ s: T.S(f), lat: lat * flip }));
    p.bodies = (t, cb) => L.forEach((q, i) => { const b = body(p, i), u = mod(t / p.period + hash(i, p.seed), 1); place(T, b, q.s, q.lat); b.u = u; b.warn = u > .35 && u < .6 ? (u - .35) / .25 : 0; b.jet = u >= .6 && u < .85 ? 1 : 0; b.fx = 'launch'; b.hot = !!b.jet; cb(b); });
  },
  // Whirlpool or tornado: drags karts in, spins them at the core.
  vortex(p, T, flip) {
    const c = p.C = { x: 0, y: 0, z: 0 }; p.period ||= 1; p.where = t => { const s = T.S(p.at) + (p.sweep ? Math.sin(t / p.period * TAU * .5) * p.sweep * T.N : 0); T.pos(s, p.lat * flip + (p.amp || 0) * Math.sin(t / p.period * TAU), c); c.s = s; return c; };
    p.force = (k, t, dt) => { p.where(t); const dx = c.x - k.x, dz = c.z - k.z, d = Math.hypot(dx, dz); if (d > p.r + 4 || Math.abs(k.y - c.y) > 7) return; const f = (1 - d / (p.r + 4)) * 34 * dt; k.kx += (dx / d * f + dz / d * f * .8); k.kz += (dz / d * f - dx / d * f * .8); k.shake = Math.max(k.shake, .25); if (d < 2.6) return p.look === 'tornado' ? 'launchspin' : 'spin'; };
  },
  gear(p, T) { const s = T.S(p.at); p.s = s; p.force = (k, t, dt) => { if (k.air || !T.inS(k.s, s - p.R / T.step, s + p.R / T.step)) return; const c = T.at(s, p._o || (p._o = {})), dx = k.x - c.x, dz = k.z - c.z; if (Math.hypot(dx, dz) > p.R || Math.abs(k.y - c.y) > 4) return; k.x += dz * p.w * dt; k.z -= dx * p.w * dt; k.h += p.w * dt * .35; k.mh += p.w * dt * .35; }; },
  wind(p, T, flip) { const a = p.from * T.N, b = p.to * T.N; p.a = a; p.b = b; p.gust = t => Math.max(0, Math.sin(t / p.period * TAU)) ** .7 * p.push * flip; p.force = (k, t, dt) => { if (!T.inS(k.s, a, b)) return; const g = p.gust(t) * dt * (k.air ? 1.6 : 1); k.kx += T.nx[k.i] * g * 3; k.kz += T.nz[k.i] * g * 3; }; },
  // The sea creeps over one side of the road and back.
  tide(p, T, flip) {
    p.a = p.from * T.N; p.b = p.to * T.N; p.sd = p.side * flip; const w = T.def.w; p.edge = t => w + 4 - (w * 1.75) * ease((Math.sin(t / p.period * TAU) + .55) / 1.4);   // water starts this far right (times sd)
    p.force = (k, t, dt) => { if (k.air || !T.inS(k.s, p.a, p.b)) return; const deep = k.lat * p.sd - p.edge(t); if (deep <= 0) return; k.wade = 1; k.v -= Math.max(0, k.v - 25) * 2.4 * dt; const f = Math.cos(t / p.period * TAU) > 0 ? -1 : 1; k.kx += T.nx[k.i] * p.sd * f * 16 * dt; k.kz += T.nz[k.i] * p.sd * f * 16 * dt; };
  },
  // Lava takes the left half, then the right half.
  surge(p, T, flip) {
    p.a = p.from * T.N; p.b = p.to * T.N; p.state = t => { const u = mod(t / p.period, 1), side = (u < .5 ? -1 : 1) * flip, v = mod(u * 2, 1); return { side, warn: v < .45 ? v / .45 : 0, up: v >= .45 && v < .92 ? Math.min(1, Math.min(v - .45, .92 - v) * 14) : 0 }; };
    p.force = (k, t) => { if (!T.inS(k.s, p.a, p.b) || k.y - T.ground(k.s, k.lat, t) > 1.2) return; const q = p.state(t); if (q.up > .6 && k.lat * q.side > .6) return 'launchspin'; };
  },
  // A wall of snow crosses the road from the high side, then its remains slow everyone for a moment.
  avalanche(p, T, flip) {
    p.a = p.from * T.N; p.b = p.to * T.N; p.sd = flip; const W = T.def.w + 14;
    p.state = t => { const q = mod(t + p.ph, p.period), warn = 3, run = 2.6; return { q, warn: q < warn ? q / warn : 0, front: q >= warn && q < warn + run ? W + 30 - (q - warn) / run * (2 * W + 40) : null, left: q >= warn + run * .6 && q < warn + run + 3 ? 1 - Math.max(0, q - warn - run) / 3 : 0 }; };
    p.force = (k, t, dt) => { if (!T.inS(k.s, p.a, p.b)) return; const q = p.state(t), l = k.lat * p.sd; if (q.warn > .5) k.shake = Math.max(k.shake, q.warn * .3);
      if (q.front !== null && l > q.front && l < q.front + 16) { k.kx -= T.nx[k.i] * p.sd * 90 * dt; k.kz -= T.nz[k.i] * p.sd * 90 * dt; k.shake = 1; return 'spin'; } if (q.left > 0 && !k.air && l > (q.front ?? -99)) { k.wade = 2; k.v -= Math.max(0, k.v - 24) * 2 * dt; } };
  },
  belt(p, T) { p.a = p.from * T.N; p.b = p.to * T.N; p.force = (k, t, dt) => { if (k.air || Math.abs(k.lat) > T.def.w || !T.inS(k.s, p.a, p.b)) return; k.x += T.tx[k.i] * p.v * dt; k.z += T.tz[k.i] * p.v * dt; }; },
  dark(p) { p.level = t => { const q = mod(t + 5, p.period) - (p.period - p.len); return q < 0 ? 0 : Math.min(1, Math.min(q, p.len - q) * 3) * (q < .8 && Math.sin(q * 40) > 0 ? .3 : 1); }; },
  shake(p) { p.state = t => { const q = mod(t + 4, p.period); return { warn: q > p.period - 1.6 ? (q - p.period + 1.6) / 1.6 : 0, float: q < 2.8 && t > 0 ? 1 - q / 2.8 : 0, kick: q < .12 && t > 1 }; };
    p.force = (k, t) => { const q = p.state(t); if (q.warn) k.shake = Math.max(k.shake, q.warn * .5); if (q.float) k.floaty = .38; if (q.kick && !k.air && !k.fallT) { k.vy = 15 + (k.id % 3); k.air = true; k.airT = .2; k.shake = 1; } }; },
  // Drawbridge: two leaves tilt up and leave a gap to jump.
  bridge(p, T) {
    const half = p.len / 2 / T.step, c = T.snap(p.at, 60); p.c = c; p.half = half; p.open = t => ease((Math.sin(t / p.period * TAU) + .35) / .9);
    p.lift = (s, t) => { let d = s - c; if (d > T.N / 2) d -= T.N; else if (d < -T.N / 2) d += T.N; if (Math.abs(d) >= half) return 0; const o = p.open(t); if (o < .02) return 0; const gap = o * 3.4 / T.step; return Math.abs(d) < gap ? -1 : o * 4.6 * (1 - Math.abs(d) / half) + 1e-4; };
    for (let i = Math.floor(c - half) - 4; i < c + half + 4; i++) T.bank[mod(i, T.N)] = 0; T.bridges.push(p);
  },
};
