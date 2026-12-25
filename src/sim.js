// The race itself: kart physics, items, bots, rules. No DOM and no three.js, so the tests run whole races in Node.
// Who decides what in a network race:
//   each player's device drives its own kart; the host drives the bots, moves the projectiles and calls the hits.
import { clamp, lerp, mod, wrapA } from './tracks.js';

export const BUGS = [
  { id: 'dot', name: 'Dot', kind: 'Ladybird', color: '#e23b2e', sp: 0, ac: 1, ha: 1, we: -1 },
  { id: 'brunt', name: 'Brunt', kind: 'Rhino beetle', color: '#2d4f8e', sp: 2, ac: -2, ha: -1, we: 2 },
  { id: 'zizi', name: 'Zizi', kind: 'Honeybee', color: '#f5b31b', sp: 0, ac: 2, ha: 1, we: -2 },
  { id: 'luma', name: 'Luma', kind: 'Moon moth', color: '#a98be0', sp: 1, ac: 0, ha: 1, we: -1 },
  { id: 'glyde', name: 'Glyde', kind: 'Snail', color: '#e08a4c', sp: 2, ac: -1, ha: 0, we: 1 },
  { id: 'twig', name: 'Twig', kind: 'Mantis', color: '#7cc142', sp: 1, ac: 1, ha: 0, we: -1 },
  { id: 'pip', name: 'Pip', kind: 'Ant', color: '#c9512b', sp: -1, ac: 2, ha: 2, we: -2 },
  { id: 'inka', name: 'Inka', kind: 'Jumping spider', color: '#6a4aa8', sp: 0, ac: 1, ha: 2, we: -1 },
  { id: 'rolo', name: 'Rolo', kind: 'Pill bug', color: '#7b8794', sp: 1, ac: -1, ha: -1, we: 2 },
  { id: 'wick', name: 'Wick', kind: 'Firefly', color: '#3f4a5a', sp: 1, ac: 1, ha: -1, we: 0 },
  { id: 'hops', name: 'Hops', kind: 'Grasshopper', color: '#4fa65a', sp: 0, ac: 0, ha: 2, we: 0 },
  { id: 'mimi', name: 'Mimi', kind: 'Caterpillar', color: '#8fd14f', sp: -1, ac: 1, ha: 1, we: 1 },
];
export const BODIES = [
  { id: 'walnut', name: 'Walnut shell', sp: 0, ac: 0, ha: 0, we: 0 }, { id: 'sardine', name: 'Sardine tin', sp: 1, ac: -1, ha: 0, we: 1 }, { id: 'matchbox', name: 'Matchbox', sp: 0, ac: 1, ha: 0, we: -1 },
  { id: 'teacup', name: 'Teacup', sp: -1, ac: 1, ha: 1, we: 0 }, { id: 'peg', name: 'Clothes peg', sp: 1, ac: 0, ha: 0, we: -1 }, { id: 'pod', name: 'Pea pod', sp: 0, ac: 0, ha: 1, we: -1 },
];
export const WHEELS = [
  { id: 'button', name: 'Buttons', sp: 0, ac: 0, ha: 0, we: 0 }, { id: 'cap', name: 'Bottle caps', sp: 1, ac: -1, ha: 0, we: 0 }, { id: 'coin', name: 'Coins', sp: 1, ac: 0, ha: -1, we: 0 }, { id: 'berry', name: 'Blueberries', sp: -1, ac: 1, ha: 1, we: 0 },
];
export const GLIDERS = [{ id: 'leaf', name: 'Maple leaf' }, { id: 'puff', name: 'Dandelion' }, { id: 'brolly', name: 'Paper brolly' }];

export const ITEMS = {
  pepper: { name: 'Pepper', tip: 'A burst of speed' }, pepper3: { name: 'Pepper trio', tip: 'Three bursts of speed', n: 3, as: 'pepper' }, ghost: { name: 'Ghost pepper', tip: 'Boost as often as you can press for 7 s', hold: 7 },
  honey: { name: 'Honey blob', tip: 'Drop it behind you', trail: 1 }, honey3: { name: 'Honey trio', tip: 'Three sticky blobs', n: 3, as: 'honey', trail: 1 },
  pea: { name: 'Pea', tip: 'Flies straight and bounces', trail: 1 }, pea3: { name: 'Pea trio', tip: 'Three bouncing peas', n: 3, as: 'pea', trail: 1 },
  wasp: { name: 'Paper wasp', tip: 'Hunts the racer ahead', trail: 1 }, wasp3: { name: 'Wasp trio', tip: 'Three hunting wasps', n: 3, as: 'wasp', trail: 1 },
  magpie: { name: 'Magpie', tip: 'Swoops on whoever leads' }, acorn: { name: 'Acorn bomb', tip: 'Lob it and stand back', trail: 1 }, maple: { name: 'Whirligig', tip: 'Flies out and comes back, 3 throws', n: 3 },
  puff: { name: 'Puff shield', tip: 'Blocks one hit' }, frenzy: { name: 'Firefly frenzy', tip: 'Fast, glowing and untouchable' }, pollen: { name: 'Pollen storm', tip: 'Everyone ahead gets the sneezes' },
  silk: { name: 'Silk zip', tip: 'Hook the racer ahead and reel in' }, cicada: { name: 'Cicada scream', tip: 'Blasts everything around you' }, express: { name: 'Dragonfly express', tip: 'Autopilot at full speed' },
  raisin: { name: 'Raisin curse', tip: 'Shrivels every rival' }, shade: { name: 'Shade moth', tip: 'Vanish and steal an item' }, dew: { name: 'Dew flask', tip: 'Five dewdrops' },
};
export const ITEM_IDS = Object.keys(ITEMS);
// Chance of each item from first place (left) to last (right).
const ODDS = { pepper: [0, 3, 3, 1], pepper3: [0, 1, 3, 3], ghost: [0, 0, 1, 3], honey: [5, 2, 0, 0], honey3: [2, 2, 0, 0], pea: [4, 3, 1, 0], pea3: [1, 2, 1, 0], wasp: [0, 3, 2, 0], wasp3: [0, 1, 2, 1], magpie: [0, .3, 1, .6], acorn: [1, 2, 1, 0], maple: [1, 2, 1, 0],
  puff: [4, 2, 1, 0], frenzy: [0, 0, 1.4, 3], pollen: [0, 1, 1, 0], silk: [0, 2, 2, 1], cicada: [1, .6, .3, 0], express: [0, 0, .5, 3], raisin: [0, 0, .5, 1.6], shade: [0, .8, 1, .3], dew: [4, 1, 0, 0] };
const BATTLE = { pepper: 3, honey: 3, honey3: 2, pea: 5, pea3: 4, wasp: 3, wasp3: 1, acorn: 4, maple: 3, puff: 2, frenzy: 1, shade: 1, cicada: 1 };

export const CLASSES = [{ id: 0, name: 'Stroll', sp: .84, bot: .9 }, { id: 1, name: 'Zoom', sp: 1, bot: .955 }, { id: 2, name: 'Blitz', sp: 1.17, bot: .985 }];
export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
const TOP = 46, DRIFT = [.75, 1.7, 2.9], DBOOST = [.6, 1.1, 1.8];
const F = { dl: 1, dr: 2, boost: 4, shield: 8, frenzy: 16, spin: 32, air: 64, off: 128, inv: 256, sneeze: 512, fall: 1024, glide: 2048, express: 4096, raisin: 8192, shade: 16384, out: 32768, rail: 65536, ghost: 131072, wet: 262144, trick: 524288, squash: 1048576 };
const ENT = ['honey', 'pea', 'wasp', 'acorn', 'maple', 'magpie'];
const ENT_V = { honey: 0, pea: 74, wasp: 66, acorn: 0, maple: 62, magpie: 0 };

export function makeKart(id, info) {
  const b = BUGS.find(x => x.id === info.bug) || BUGS[0], c = BODIES.find(x => x.id === info.body) || BODIES[0], w = WHEELS.find(x => x.id === info.wheel) || WHEELS[0], S = k => b[k] + c[k] + w[k];
  return { id, name: info.name, bug: b.id, body: c.id, wheel: w.id, glider: info.glider || 'leaf', bot: !!info.bot, pid: info.pid || null, own: false, human: !info.bot, team: info.team ?? -1,
    top: 1 + S('sp') * .011, acc: 1 + S('ac') * .09, han: 1 + S('ha') * .045, wei: 1 + S('we') * .16,
    x: 0, y: 0, z: 0, vy: 0, h: 0, mh: 0, v: 0, kx: 0, kz: 0, st: 0, w: 0, s: 0, i: 0, lat: 0, lap: -1, prog: 0, drift: 0, ch: 0, lvl: 0, bt: 0, bp: 0, spin: 0, inv: 0, shield: 0, frenzy: 0, ghost: 0, sneeze: 0, raisin: 0, shade: 0, express: 0, squash: 0,
    silkT: 0, silkTo: -1, air: false, airT: 0, trick: 0, glide: false, fallT: 0, rail: -1, railCd: 0, cj: 0, off: false, wet: false, wade: 0, floaty: 0, shake: 0, item: null, n: 0, item2: null, n2: 0, roll: 0, rollFor: 0, trail: null, drops: 0, draft: 0, fin: null, finV: 0, out: 0, rank: id + 1, score: 0, bub: 3,
    rev: null, stall: 0, wrong: 0, hitCd: 0, bodyCd: 0, padCd: 0, safe: 0, ai: null, aiDrive: false, q: {}, pressT: 9, driftHeld: false, itemHeld: false, best: 0, lapT: 0, laps: [] };
}

export class Race {
  // cfg: { mode: 'race'|'tt'|'knock'|'battle', battle: 'bubble'|'drops', laps, cls, level, items, teams, time }
  constructor(track, infos, cfg, { host = true, me = 0, seed = 1 } = {}) {
    this.T = track; this.cfg = cfg; this.host = host; this.t = -99; this.live = false; this.over = false; this.fx = []; this.out = []; this.ents = []; this.eid = 1; this.sp = CLASSES[cfg.cls ?? 1].sp; this.seed = seed; this.finished = [];
    this.battle = cfg.mode === 'battle'; this.laps = cfg.laps || 3; this.cuts = null;
    this.karts = infos.map((f, i) => makeKart(i, f)); this.me = this.karts[me]; this.taken = new Map(); this.dropT = new Float32Array(track.drops.length).fill(-99); this.boxT = new Float32Array(track.boxes.length).fill(-99);
    if (cfg.mode === 'knock') { let n = this.karts.length, a = []; while (n > 1) { n = n > 5 ? n - 2 : n - 1; if (n < 1) n = 1; a.push(n); } this.cuts = a; this.laps = a.length; }
    for (const k of this.karts) {
      k.own = k.id === me || (host && (k.bot || !k.pid));
      if (k.bot) k.ai = newAi(k, this);
      const n = this.karts.length;
      if (this.battle) { const s = k.id / n * track.N, o = track.pos(s, k.id % 2 ? 8 : -8); this.put(k, o, Math.atan2(o.tx, o.tz)); k.lap = 0; }
      else { const row = Math.floor(k.id / 2), o = track.pos(track.N - (7 + row * 5.2 + (k.id % 2) * 2.2) / track.step, (k.id % 2 ? 1 : -1) * 3.6); this.put(k, o, Math.atan2(o.tx, o.tz)); }
      if (cfg.mode === 'tt') { k.item = 'pepper'; k.n = 3; }
    }
    this.rank();
  }
  put(k, o, h) { k.x = o.x; k.y = o.y; k.z = o.z; k.h = k.mh = h; k.v = k.vy = k.kx = k.kz = 0; k.i = this.T.nearest(o.x, o.z); this.where(k, true); k.safe = k.s; }
  where(k, first) {
    const T = this.T, was = k.s; T.locate(k.x, k.z, k.i, k.q); k.s = k.q.s; k.i = k.q.i; k.lat = k.q.lat;
    if (!first && !this.battle) { const d = k.s - was; if (d < -T.N / 2) { k.lap++; this.crossed(k); } else if (d > T.N / 2) k.lap--; }
    k.prog = k.lap * T.N + k.s;
  }
  crossed(k) {
    if (!k.own || k.fin !== null || k.lap <= k.best) return; k.best = k.lap; k.laps.push(this.t - k.lapT); k.lapT = this.t;
    this.fx.push({ k: 'lap', id: k.id, lap: k.lap, t: k.laps[k.laps.length - 1] });
    if (this.cuts) this.send({ k: 'lap', id: k.id, lap: k.lap, t: this.t });
    if (k.lap >= this.laps && !this.cuts) { k.fin = this.t; this.send({ k: 'fin', id: k.id, t: this.t }); }
  }
  // An event to the other devices. The host also acts on it here and now.
  send(e) { this.out.push(e); if (this.host) this.onEvent(e, true); }

  /* ── one frame ── */
  update(dt, input) {
    if (!this.live) return;
    while (dt > 1e-5) { const d = Math.min(dt, 1 / 60); dt -= d; this.step(d, input); }
  }
  step(dt, input) {
    const was = this.t; this.t += dt;
    for (const s of [3, 2, 1]) if (was < -s && this.t >= -s) this.fx.push({ k: 'count', n: s });
    if (was < 0 && this.t >= 0) { this.fx.push({ k: 'go' }); for (const k of this.karts) if (k.own) this.launch(k); }
    for (const k of this.karts) {
      if (k.out) continue;
      if (!k.own) { this.remote(k, dt); continue; }
      let inp = input; if (k !== this.me || k.fin !== null || k.aiDrive) { k.ai ||= newAi(k, this); inp = botInput(k, this, dt); }
      this.drive(k, inp, dt);
    }
    this.contacts(dt);
    if (this.host) this.moveEnts(dt); else for (const e of this.ents) { e.x += Math.sin(e.h) * ENT_V[e.type] * dt; e.z += Math.cos(e.h) * ENT_V[e.type] * dt; }
    this.rank(); if (this.host) this.rules();
  }
  launch(k) {
    k.revving = false;
    if (k.bot) { const r = Math.random(); if (r < .35 + this.cfg.level * .2) { this.boost(k, .7, 13); k.v = 14; } return; }
    if (k.rev === null) return; const d = -k.rev;                 // how long before GO the throttle went down
    if (d > 1.75) { k.stall = .9; this.fx.push({ k: 'stall', id: k.id }); } else if (d > .12) { const good = d < 1.15; this.boost(k, good ? 1.3 : .7, 15); k.v = good ? 24 : 14; this.fx.push({ k: 'start', id: k.id, good }); }
  }
  boost(k, dur, pow, tag) { if (k.bt < .05) this.fx.push({ k: 'boost', id: k.id, big: dur > 1, tag }); k.bt = Math.max(k.bt, dur); k.bp = Math.max(pow, k.bt > .05 ? k.bp : 0); }

  /* ── physics of one kart ── */
  drive(k, inp, dt) {
    const T = this.T, t = this.t;
    for (const n of ['bt', 'spin', 'inv', 'shield', 'frenzy', 'ghost', 'sneeze', 'raisin', 'shade', 'express', 'silkT', 'stall', 'hitCd', 'bodyCd', 'padCd', 'squash', 'railCd']) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt);
    if (k.bt <= 0) k.bp = 0; k.shake = Math.max(0, k.shake - dt * 2.5); k.wade = 0; k.floaty = 0; k.pressT += dt;
    const press = inp.drift && !k.driftHeld, release = !inp.drift && k.driftHeld; k.driftHeld = !!inp.drift; if (press) k.pressT = 0;
    if (t < 0) { const rev = inp.gas > 0 && !inp.auto || inp.drift; if (rev && k.rev === null) k.rev = t; else if (!rev) k.rev = null; k.revving = rev; k.st = lerp(k.st, inp.steer || 0, .2); return; }
    if (k.fallT > 0) { k.fallT -= dt; k.vy -= 40 * dt; k.y += k.vy * dt; k.x += Math.sin(k.mh) * k.v * dt * .5; k.z += Math.cos(k.mh) * k.v * dt * .5; if (k.fallT <= 0) this.rescue(k); return; }
    this.items(k, inp, dt);
    let steer = clamp(inp.steer || 0, -1, 1), gas = inp.gas || 0, brake = inp.brake || 0;
    if (k.sneeze > 0 && !k.bot) steer = clamp(steer + Math.sin(t * 7 + k.id) * .4, -1, 1);
    const ctl = k.spin <= 0 && k.stall <= 0; if (!ctl) { steer = gas = brake = 0; }
    if (k.express > 0) { const ai = autopilot(k, this); steer = ai.steer; gas = 1; brake = 0; k.drift = 0; }
    if (inp.assist && !k.drift && !k.air && Math.abs(k.lat) > k.q.w * .72) { const over = (Math.abs(k.lat) - k.q.w * .72) / (k.q.w * .28), head = wrapA(Math.atan2(k.q.q.tx, k.q.q.tz) - k.h); steer = clamp(steer + clamp(-head * 1.6 - Math.sign(k.lat) * .5, -1, 1) * Math.min(1, over), -1, 1); }
    k.st += clamp(steer - k.st, -9 * dt, 9 * dt); steer = k.st;

    /* rail grinding: locked to the rail until its end or a jump */
    if (k.rail >= 0) {
      const r = T.rails[k.rail]; k.v = lerp(k.v, TOP * this.sp * 1.14, 1 - Math.exp(-3 * dt)); const s = k.s + k.v * dt / T.step, o = T.pos(s, r.lat);
      k.x = lerp(k.x, o.x, .35); k.z = lerp(k.z, o.z, .35); k.y = T.ground(s, r.lat) + r.h + .15; k.h = k.mh = Math.atan2(o.tx, o.tz); k.vy = 0; k.air = false; this.where(k);
      if (press || !T.inS(k.s, r.a, r.b)) { k.rail = -1; k.railCd = 1.2; k.air = true; k.airT = 0; k.vy = 10; k.trick = 1; this.boost(k, .5, 12); this.fx.push({ k: 'trick', id: k.id }); } return;
    }

    /* speed */
    const surf = !k.air && !k.glide, off = surf && Math.abs(k.lat) > k.q.w + .3, mud = surf && T.mud.some(m => k.lat > m.l0 && k.lat < m.l1 && T.inS(k.s, m.a, m.b)), strong = k.bt > 0 || k.frenzy > 0 || k.express > 0; k.off = off || mud;
    k.wet = !!(T.liquid && T.liquid.kind !== 'lava' && k.y < T.liquid.y - 1.2);
    let top = TOP * this.sp * k.top * (1 + Math.min(k.drops, 10) * .006); if (k.ai && k !== this.me) top *= k.ai.pace;
    if (k.raisin > 0) top *= .74; if (k.honeyed > 0) { k.honeyed -= dt; top *= .5; } if ((off || mud) && !strong) top *= off && T.arena ? .8 : .58; if (k.wet) top *= .95;
    if (k.frenzy > 0) top *= 1.16; if (k.express > 0) top *= 1.5; if (k.bt > 0) top += k.bp * (k.raisin > 0 ? .5 : 1);
    if (k.silkT > 0) { const g = this.karts[k.silkTo], d = g ? Math.hypot(g.x - k.x, g.z - k.z) : 0; if (!g || d < 6 || g.out) { k.silkT = 0; this.boost(k, .6, 14); } else top += 24; }
    if (k.glide) { top = Math.max(top, TOP * this.sp); gas = 1; brake = 0; }
    const want = gas > 0 ? top * gas : 0;
    if (k.stall > 0) k.v = lerp(k.v, 0, .1); else if (k.spin > 0) k.v *= Math.exp(-2.6 * dt);
    else if (brake && gas && Math.abs(k.v) < 9 && surf) { k.v *= Math.exp(-6 * dt); k.h -= steer * 4.4 * dt; k.mh = k.h; k.turning = 1; }   // spin turn on the spot
    else if (brake) { k.v -= (k.v > 0 ? 62 : 22) * dt; k.v = Math.max(k.v, -13); }
    else if (k.v < want) { const a = strong || k.silkT > 0 ? 95 : 30 * k.acc * (1.12 - k.v / want * .72); k.v = Math.min(want, k.v + a * dt); }
    else k.v += (want - k.v) * (gas > 0 ? 1.7 : .85) * dt;

    /* steering, hop, drift */
    const ice = surf && T.ice[k.i], sm = clamp(Math.abs(k.v) / 13, 0, 1) * (k.v < 0 ? -1 : 1);
    if (press && surf && ctl) { k.vy = 5.4; k.air = true; k.airT = 0; k.hop = true; k.y += .05; this.fx.push({ k: 'hop', id: k.id }); }
    else if (press && k.air && !k.hop && k.launched && k.airT < .45 && !k.trick) this.doTrick(k);
    if (k.drift) {
      const inw = clamp((steer * k.drift + 1) / 2, 0, 1); k.w = -k.drift * lerp(.5, 2.25, inw) * k.han * (ice ? .8 : 1); if (!k.air) { k.ch += dt * (.55 + .8 * inw); const l = DRIFT.filter(x => k.ch > x).length; if (l > k.lvl) { k.lvl = l; this.fx.push({ k: 'lvl', id: k.id, l }); } }
      if (release || k.v < 14 || !ctl || off && !strong && k.v < 26) { if (release && k.lvl) this.boost(k, DBOOST[k.lvl - 1], 12 + k.lvl * 2, 'drift' + k.lvl); k.drift = 0; k.ch = 0; k.lvl = 0; }
    } else {
      k.w = -steer * (k.glide ? 1.1 : 1.62) * k.han * sm * (k.air && !k.glide ? .45 : 1) * lerp(1, .86, clamp(k.v / 60, 0, 1));
      if (inp.drift && !k.air && ctl) {
        if (Math.abs(steer) > .22 && k.v > 17) { k.drift = Math.sign(steer); k.ch = 0; k.lvl = 0; k.cj = 0; } else if (Math.abs(steer) < .22) { const w = k.cj; k.cj = Math.min(1, k.cj + dt * 1.6); if (w < .7 && k.cj >= .7) this.fx.push({ k: 'cj', id: k.id }); }
      }
      if (release) { if (k.cj >= .7 && surf && ctl) { k.vy = 14.5; k.air = true; k.airT = 0; k.launched = true; k.hop = false; this.fx.push({ k: 'jump', id: k.id }); } k.cj = 0; }   // charged jump
    }
    k.h += k.w * dt; const grip = ice ? 2 : k.drift ? 6 : k.air ? 3 : 13; k.mh += wrapA(k.h - k.mh) * (1 - Math.exp(-grip * dt));
    if (k.silkT > 0) { const g = this.karts[k.silkTo]; k.h += wrapA(Math.atan2(g.x - k.x, g.z - k.z) - k.h) * 3 * dt; }

    /* move */
    const px = k.x, pz = k.z, wasG = T.ground(k.s, k.lat, t);
    k.x += (Math.sin(k.mh) * k.v + k.kx) * dt; k.z += (Math.cos(k.mh) * k.v + k.kz) * dt; const kd = Math.exp(-3.2 * dt); k.kx *= kd; k.kz *= kd;
    let blow = null; for (const p of T.pieces) if (p.force) blow = p.force(k, t, dt) || blow;
    this.where(k); this.walls(k, strong);
    const g = T.ground(k.s, k.lat, t), grav = 38 * T.gravity * (k.floaty || 1) * (k.wet ? .55 : 1);
    if (!k.air && !k.glide) {
      const rise = (g - wasG) / dt;
      if (g < -500 || g < k.y - .35 - Math.max(0, k.v) * dt * .5) { k.air = true; k.airT = 0; k.hop = false; k.launched = true; k.vy = Math.max(k.vy, 0); const rmp = T.ramps.find(r => T.wrap(k.s - r.s1) < 6); if (rmp) { k.vy = Math.max(k.vy, rmp.h / rmp.len * k.v * .95 + 1); if (k.pressT < .3) this.doTrick(k); if (rmp.glide) { k.glide = true; k.glideT = 0; this.fx.push({ k: 'glide', id: k.id }); } } else k.vy = clamp(k.vy, 0, 16); }
      else { k.vy = clamp(rise, -20, 18); k.y = g; k.v -= (rise / Math.max(10, Math.abs(k.v))) * 7 * dt; }
    }
    if (k.air || k.glide) {
      k.airT += dt;
      if (k.glide) { k.glideT += dt; const pitch = (inp.pitch || 0); k.vy = lerp(k.vy, -4.6 + pitch * (pitch > 0 ? 1.6 : 4) + Math.max(0, 1.1 - k.glideT) * 12 - Math.max(0, k.glideT - 2.2) * 2.5, 1 - Math.exp(-4 * dt)); k.v += (pitch < 0 ? 7 : pitch > 0 ? -5 : 0) * dt; if (Math.abs(k.lat) > k.q.w) { k.kx -= T.nx[k.i] * Math.sign(k.lat) * 40 * dt; k.kz -= T.nz[k.i] * Math.sign(k.lat) * 40 * dt; } }
      else k.vy -= grav * dt;
      k.y += k.vy * dt;
      if (k.vy <= 0 && k.railCd <= 0 && k.rail < 0 && !k.glide) for (let i = 0; i < T.rails.length; i++) { const r = T.rails[i]; if (T.inS(k.s, r.a, r.b - 8) && Math.abs(k.lat - r.lat) < 1.7 && Math.abs(k.y - g - r.h) < 1 && k.v > 12) { k.rail = i; k.air = false; k.drift = 0; this.fx.push({ k: 'rail', id: k.id }); return; } }
      if (g > -500 && k.y <= g && k.vy <= 6) {
        const hard = -k.vy; k.y = g; k.air = false; k.vy = 0; const flew = k.airT; if (k.glide) { k.glide = false; this.fx.push({ k: 'glideoff', id: k.id }); }
        if (k.trick) { this.boost(k, .75, 13, 'trick'); k.trick = 0; } if (flew > .35) this.fx.push({ k: 'land', id: k.id, hard }); k.launched = false; k.hop = false;
        if (inp.drift && Math.abs(steer) > .22 && k.v > 17 && ctl) { k.drift = Math.sign(steer); k.ch = 0; k.lvl = 0; }
      } else if (k.y < k.q.q.y - (T.gap[k.i] || T.fall[k.i] ? 7 : 25)) this.fall(k);
    }
    if (T.fall[k.i] && !k.glide && !T.gap[k.i] && Math.abs(k.lat) > k.q.w + 1.1 && k.y < k.q.q.y + 1) this.fall(k);
    if (!k.air && g > -500 && !T.fall[k.i] && !T.bridges.some(b => T.inS(k.s, b.c - b.half, b.c + b.half))) k.safe = k.s;
    if (blow) this.hurt(k, blow, -1);

    /* pads, drops, boxes */
    if (!k.air) for (const p of T.pads) if (k.padCd <= 0 && Math.abs(k.lat - p.lat) < p.hw && Math.abs(wrapS(k.s - p.s, T.N)) * T.step < p.hl) { k.padCd = .5; this.boost(k, 1, 17, 'pad'); }
    if (!this.battle && k.lap >= 0 || this.battle) this.draft(k, dt);
    const dir = Math.cos(wrapA(k.h - Math.atan2(k.q.q.tx, k.q.q.tz))); k.wrong = !this.battle && dir < -.4 && k.v > 6 ? k.wrong + dt : 0;
    if (k.squash > 0) k.v = Math.min(k.v, 16);
  }
  doTrick(k) { k.trick = 1 + Math.floor(Math.random() * 3); this.fx.push({ k: 'trick', id: k.id }); }
  walls(k, strong) {
    const T = this.T; if (T.gap[k.i] || k.glide) return; const lim = k.q.lim - 1.1, over = Math.abs(k.lat) - lim; if (over <= 0 || T.fall[k.i]) return;
    const sg = Math.sign(k.lat), nx = T.nx[k.i] * sg, nz = T.nz[k.i] * sg; k.x -= nx * over; k.z -= nz * over; k.lat -= sg * over;
    const vn = Math.sin(k.mh) * k.v * nx + Math.cos(k.mh) * k.v * nz + k.kx * nx + k.kz * nz;
    if (vn > 0) {
      const kn = k.kx * nx + k.kz * nz; if (kn > 0) { k.kx -= nx * kn * 1.4; k.kz -= nz * kn * 1.4; }
      const along = Math.atan2(T.tx[k.i], T.tz[k.i]), f = Math.cos(wrapA(k.mh - along)) >= 0 ? along : along + Math.PI, hard = Math.abs(Math.sin(wrapA(k.mh - f)));
      k.mh += wrapA(f - k.mh) * .5; k.h += wrapA(f - k.h) * .22; k.v *= 1 - .3 * hard; if (vn > 7) { k.kx -= nx * vn * .45; k.kz -= nz * vn * .45; this.fx.push({ k: 'wall', id: k.id, p: vn }); if (hard > .5 && !strong) { k.drift = 0; k.ch = 0; k.lvl = 0; } }
    }
  }
  fall(k) { if (k.fallT > 0) return; k.fallT = 1.15; k.glide = false; k.drift = 0; k.rail = -1; k.vy = Math.min(k.vy, 0); this.fx.push({ k: 'fall', id: k.id }); if (this.battle) this.pop(k, -1); }
  rescue(k) {
    const T = this.T; let s = k.safe; for (let n = 0; n < 200 && (T.gap[Math.floor(T.wrap(s))] || T.gap[Math.floor(T.wrap(s + 5))]); n++) s -= 1;
    const behind = wrapS(s - k.s, T.N), o = T.pos(s, 0), lap = k.lap; k.x = o.x; k.y = o.y + 3; k.z = o.z; k.h = k.mh = Math.atan2(o.tx, o.tz); k.v = k.kx = k.kz = k.vy = 0; k.i = Math.floor(T.wrap(s)); const was = k.s; T.locate(k.x, k.z, k.i, k.q); k.s = k.q.s; k.i = k.q.i; k.lat = 0;
    if (k.s - was > T.N / 2) k.lap = lap - 1; k.prog = k.lap * T.N + k.s; k.air = true; k.airT = 0; k.fallT = 0; k.inv = 2; k.drops = Math.max(0, k.drops - 3); k.trick = 0; k.launched = false; k.hop = false; this.fx.push({ k: 'rescue', id: k.id, behind });
  }
  draft(k, dt) {
    let hit = false; if (k.v > 28 && !k.air) for (const o of this.karts) { if (o === k || o.out || o.fallT) continue; const dx = o.x - k.x, dz = o.z - k.z, f = dx * Math.sin(k.h) + dz * Math.cos(k.h), l = Math.abs(dx * Math.cos(k.h) - dz * Math.sin(k.h)); if (f > 4 && f < 19 && l < 2 && Math.abs(wrapA(o.h - k.h)) < .5) { hit = true; break; } }
    k.draft = hit ? k.draft + dt : Math.max(0, k.draft - dt * 2); if (k.draft > 1.5) { k.draft = 0; this.boost(k, .9, 10, 'slipstream'); }
  }

  /* ── things karts touch ── */
  contacts(dt) {
    const T = this.T, t = this.t, K = this.karts;
    for (const k of K) {
      if (!k.own || k.out || k.fallT > 0) continue;
      for (const o of K) {                                        // kart against kart: each side moves its own
        if (o === k || o.out || o.fallT > 0 || k.shade > 0 || o.shade > 0) continue; const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz) || .01, R = 2.5; if (d > R || Math.abs(k.y - o.y) > 2) continue;
        const nx = dx / d, nz = dz / d, share = o.wei / (k.wei + o.wei), vk = Math.sin(k.mh) * k.v * nx + Math.cos(k.mh) * k.v * nz, vo = Math.sin(o.mh) * o.v * nx + Math.cos(o.mh) * o.v * nz, rel = vo - vk; k.x += nx * (R - d) * share; k.z += nz * (R - d) * share;
        if (rel > 0) { k.kx += nx * (rel * .8 + 3.5) * share * 1.3; k.kz += nz * (rel * .8 + 3.5) * share * 1.3; if (!k.bumpT || t - k.bumpT > .3) { k.bumpT = t; this.fx.push({ k: 'bump', id: k.id, to: o.id, p: rel }); } }
      }
      if (t < 0) continue;
      if (!k.shade) for (const p of T.pieces) if (p.bodies) p.bodies(t, b => { if (b.on && b.hot) this.touch(k, b); });
      for (let i = 0; i < T.boxes.length; i++) { const b = T.boxes[i]; if (t - this.boxT[i] < 2.2) continue; if (Math.abs(wrapS(k.s - b.s, T.N)) * T.step < 1.9 && Math.abs(k.lat - b.lat) < 1.9 && k.y - this.boxY(b) < 3.4) { this.boxT[i] = t; this.fx.push({ k: 'box', id: k.id, i }); this.gotBox(k); } }
      for (let i = 0; i < T.drops.length; i++) { const b = T.drops[i]; if (t - this.dropT[i] < 6) continue; if (Math.abs(wrapS(k.s - b.s, T.N)) * T.step < 1.7 && Math.abs(k.lat - b.lat) < 1.7 && k.y - this.boxY(b) < 2.6) { this.dropT[i] = t; k.drops = Math.min(this.cfg.battle === 'drops' && this.battle ? 99 : 10, k.drops + 1); this.fx.push({ k: 'drop', id: k.id, i }); } }
    }
    for (const k of K) if (!k.own && !k.out && t > 0) {           // others also empty the boxes they drive through
      for (let i = 0; i < T.boxes.length; i++) { const b = T.boxes[i]; if (t - this.boxT[i] > 2.2 && Math.abs(wrapS(k.s - b.s, T.N)) * T.step < 1.9 && Math.abs(k.lat - b.lat) < 1.9) { this.boxT[i] = t; this.fx.push({ k: 'box', id: k.id, i }); } }
      for (let i = 0; i < T.drops.length; i++) { const b = T.drops[i]; if (t - this.dropT[i] > 6 && Math.abs(wrapS(k.s - b.s, T.N)) * T.step < 1.7 && Math.abs(k.lat - b.lat) < 1.7) { this.dropT[i] = t; this.fx.push({ k: 'drop', id: k.id, i }); } }
    }
    if (this.host && t > 0) for (const a of K) { if (a.out || !(a.frenzy > 0 || a.express > 0)) continue; for (const b of K) if (b !== a && !b.out && Math.hypot(a.x - b.x, a.z - b.z) < 3 && Math.abs(a.y - b.y) < 2.5) this.strike(b, 'spin', a.id); }
  }
  boxY(b) { return b.y ?? (b.y = Math.max(-500, this.T.ground(b.s, b.lat))); }
  touch(k, b) {
    const dx = k.x - b.x, dz = k.z - b.z, d = Math.hypot(dx, dz) || .01, R = b.r + 1; if (d > R) return; const dy = k.y - b.y; if (dy > b.r + .6 || dy < -b.r - 2.2) { if (b.fx !== 'launch') return; }
    const nx = dx / d, nz = dz / d, strong = k.frenzy > 0 || k.express > 0;
    if (b.fx === 'bounce') { if (k.vy <= 1 && k.bodyCd <= 0) { k.bodyCd = .4; k.vy = 19; k.y += .2; k.air = true; k.airT = 0; k.launched = true; k.hop = false; k.v = Math.max(k.v, 30); b.hitT = this.t; this.fx.push({ k: 'bounce', id: k.id }); } return; }
    if (b.fx === 'launch') { if (k.bodyCd <= 0) { k.bodyCd = .8; k.vy = 21; k.y += .2; k.air = true; k.airT = 0; k.launched = true; k.hop = false; k.drift = 0; this.fx.push({ k: 'geyser', id: k.id }); } return; }
    if (b.fx === 'ping') { if (k.bodyCd <= 0) { k.bodyCd = .15; k.kx += nx * 30; k.kz += nz * 30; k.v *= .8; b.hitT = this.t; k.shake = .5; this.fx.push({ k: 'ping', id: k.id, x: b.x, y: b.y, z: b.z }); } return; }
    if (b.fx === 'solid') { k.x += nx * (R - d); k.z += nz * (R - d); const vn = -(Math.sin(k.mh) * nx + Math.cos(k.mh) * nz) * k.v; if (vn > 5 && k.bodyCd <= 0) { k.bodyCd = .4; k.v *= strong ? .9 : .45; k.kx += nx * vn * .7; k.kz += nz * vn * .7; this.fx.push({ k: 'wall', id: k.id, p: vn }); } return; }
    if (strong) return; if (k.bodyCd > 0) return; k.bodyCd = .5; k.kx += nx * 9; k.kz += nz * 9; this.hurt(k, b.fx, -1);
  }
  // Something hits a kart this device owns.
  hurt(k, how, by) {
    if (k.out || k.inv > 0 || k.frenzy > 0 || k.express > 0 || k.fallT > 0 || k.shade > 0) return false;
    if (k.fin !== null && !this.battle) return false;
    if (k.shield > 0) { k.shield = 0; k.inv = .8; this.fx.push({ k: 'pop', id: k.id }); return true; }
    k.drift = 0; k.ch = 0; k.lvl = 0; k.bt = 0; k.cj = 0; k.silkT = 0; k.rail = -1; k.trick = 0; k.shake = 1; k.trail = null; const lost = Math.min(k.drops, 3); k.drops -= lost;
    if (how === 'splash') { k.v *= .45; k.spin = .5; k.inv = 1.2; } else if (how === 'squash') { k.squash = 1.8; k.v *= .2; k.spin = .35; k.inv = 2.4; } else if (how === 'zap') { k.raisin = Math.max(k.raisin, 4); k.spin = .9; k.inv = 2; }
    else if (how === 'honey') { k.spin = .7; k.v *= .3; k.honeyed = 1; k.inv = 1.8; } else if (how === 'boom' || how === 'launchspin') { k.spin = 1.25; k.vy = 14; k.air = true; k.airT = 0; k.launched = false; k.hop = true; k.v *= .35; k.inv = 2.6; k.y += .1; } else { k.spin = 1; k.v *= .5; k.inv = 2.1; }
    this.fx.push({ k: 'hit', id: k.id, how, by, lost }); if (this.battle) this.pop(k, by); return true;
  }
  pop(k, by) { this.send({ k: 'pop', id: k.id, by }); }
  // Host: tell the owner of a kart that it was hit.
  strike(k, how, by) {
    if (k.out || k.strikeT && this.t - k.strikeT < 1.4 || k.inv > 0 || k.fallT > 0 || k.shade > 0 || k.frenzy > 0 || k.express > 0) return false; if (this.cfg.teams && by >= 0 && by !== k.id && this.karts[by].team === k.team) return false;
    k.strikeT = this.t; if (k.own) this.hurt(k, how, by); else this.out.push({ k: 'hit', id: k.id, how, by }); return true;
  }

  /* ── items ── */
  gotBox(k) {
    if (this.cfg.items === false || k.fin !== null || k.express > 0) return; if (k.item && k.item2 || k.item && k.roll > 0) return; k.roll = k.bot ? 1.2 : 1.5; k.rollFor = k.item ? 2 : 1;
    const it = this.rollItem(k); if (k.item) { k.item2 = it; k.n2 = ITEMS[it].n || 1; } else { k.item = it; k.n = ITEMS[it].n || 1; }
  }
  rollItem(k) {
    const n = Math.max(1, this.karts.filter(o => !o.out).length - 1), f = clamp((k.rank - 1) / n, 0, 1) * 3, a = Math.floor(f), b = Math.min(3, a + 1), u = f - a, W = {}; let sum = 0;
    for (const id of ITEM_IDS) { let w = this.battle ? BATTLE[id] || 0 : lerp(ODDS[id][a], ODDS[id][b], u); if (this.karts.length < 2 && !['pepper', 'dew', 'puff'].includes(id)) w = 0; if (this.t < 18 && (id === 'magpie' || id === 'raisin' || id === 'express')) w = 0; W[id] = w; sum += w; }
    let r = Math.random() * (sum || 1); for (const id of ITEM_IDS) if ((r -= W[id]) < 0) return id; return 'pepper';
  }
  spend(k) { if (--k.n <= 0) { k.item = k.item2; k.n = k.n2; k.item2 = null; k.n2 = 0; if (k.roll > 0) k.rollFor = 1; } }
  items(k, inp, dt) {
    if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) this.fx.push({ k: 'got', id: k.id, item: k.rollFor === 2 ? k.item2 : k.item }); }
    const down = !!inp.item, press = down && !k.itemHeld, up = !down && k.itemHeld; k.itemHeld = down;
    if (k.ghost > 0) { if (press) this.boost(k, .9, 17, 'pepper'); if (k.ghost - dt <= 0) this.spend(k); return; }
    const ready = k.item && (k.roll <= 0 || k.rollFor === 2) && k.spin <= 0 && k.fallT <= 0; if (!ready) { k.trail = null; return; }
    const d = ITEMS[k.item];
    if (press) { if (d.trail) k.trail = d.as || k.item; else this.use(k, 0); } else if (k.trail && (up || inp.throwBack)) { k.trail = null; this.use(k, inp.back || inp.throwBack ? -1 : inp.fwd ? 1 : 0); }
  }
  use(k, dir) {
    const raw = k.item, it = ITEMS[raw].as || raw, now = this.t;
    if (it === 'ghost') { k.ghost = 7; this.boost(k, .9, 17, 'pepper'); this.send({ k: 'use', id: k.id, it }); return; }
    this.spend(k); const e = { k: 'use', id: k.id, it, dir, x: +k.x.toFixed(2), y: +k.y.toFixed(2), z: +k.z.toFixed(2), h: +k.h.toFixed(3), v: +k.v.toFixed(1), i: k.i };
    if (it === 'pepper') this.boost(k, 1.25, 17, 'pepper'); else if (it === 'puff') k.shield = 12; else if (it === 'frenzy') { k.frenzy = 7; k.raisin = 0; } else if (it === 'dew') k.drops = Math.min(10, k.drops + 5); else if (it === 'express') { k.express = 5; k.drift = 0; } else if (it === 'shade') k.shade = 5;
    else if (it === 'silk') { const g = this.ahead(k); if (g && (g.prog - k.prog) * this.T.step < 170) { k.silkTo = g.id; k.silkT = 2; e.to = g.id; } else this.boost(k, 1, 15, 'pepper'); }
    this.send(e);
  }
  ahead(k) { let b = null; if (this.battle) { let bd = 90; for (const o of this.karts) { const d = Math.hypot(o.x - k.x, o.z - k.z); if (o !== k && !o.out && d < bd) { bd = d; b = o; } } return b; } for (const o of this.karts) if (o !== k && !o.out && o.fin === null && o.prog > k.prog && (!b || o.prog < b.prog)) b = o; return b; }

  // Events: from the owner of a kart to the host, and from the host to everybody.
  onEvent(e, local) {
    const k = this.karts[e.id]; if (!k) return; const mine = o => o.own;
    if (e.k === 'fin') { if (this.host) { k.fin = e.t; if (!this.finished.includes(k.id)) this.finished.push(k.id); } else if (!k.own) k.fin = e.t; this.fx.push({ k: 'fin', id: k.id, t: e.t }); }
    else if (e.k === 'lap') { if (this.host) this.cut(e); }
    else if (e.k === 'out') { k.out = e.n; k.fin = null; this.fx.push({ k: 'out', id: k.id, n: e.n }); }
    else if (e.k === 'hit') { if (k.own) this.hurt(k, e.how, e.by); }
    else if (e.k === 'pop') { const a = this.karts[e.by]; if (this.host) { if (this.cfg.battle === 'drops') { } else { k.bub--; if (a && a !== k) a.score++; if (k.bub <= 0) { k.bub = 3; k.score = Math.max(0, k.score - 1); } } } this.fx.push({ k: 'popbub', id: k.id, by: e.by }); }
    else if (e.k === 'block') { if (k.own && k.trail) { this.spend(k); k.trail = null; } }
    else if (e.k === 'boom') this.fx.push(e);
    else if (e.k === 'use') {
      this.fx.push({ k: 'use', id: k.id, it: e.it });
      if (this.host) { if (!local && this.relay) this.relay(e); this.spawn(k, e); }
      if (e.it === 'pollen') for (const o of this.karts) if (mine(o) && o !== k && !o.out && (this.battle || o.prog > k.prog) && !this.mate(o, k)) { if (o.shield > 0) { o.shield = 0; this.fx.push({ k: 'pop', id: o.id }); } else if (!(o.frenzy > 0 || o.shade > 0)) { o.sneeze = 5; this.fx.push({ k: 'sneeze', id: o.id }); } }
      if (e.it === 'raisin') for (const o of this.karts) if (mine(o) && o !== k && !o.out && !this.mate(o, k)) { if (o.shield > 0) { o.shield = 0; this.fx.push({ k: 'pop', id: o.id }); } else if (!(o.frenzy > 0 || o.express > 0 || o.shade > 0)) { o.raisin = 3.5 + (this.karts.length - o.rank) * .5; o.drift = 0; o.v *= .6; this.fx.push({ k: 'raisin', id: o.id }); } }
      if (e.it === 'silk' && e.to >= 0) { const g = this.karts[e.to]; if (g && g.own) g.v *= .82; }
      if (e.it === 'cicada') for (const o of this.karts) if (mine(o) && o !== k && Math.hypot(o.x - k.x, o.z - k.z) < 17 && !this.mate(o, k)) { const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz) || 1; if (this.hurt(o, 'spin', k.id)) { o.kx += dx / d * 26; o.kz += dz / d * 26; } }
      if (e.it === 'shade') { const pool = this.karts.filter(o => o !== k && o.item && !o.out); if (this.host && pool.length) { const g = pool[Math.floor(Math.random() * pool.length)]; this.send({ k: 'steal', id: k.id, from: g.id, item: g.item }); } }
    }
    else if (e.k === 'steal') { const g = this.karts[e.from]; if (g.own && g.item) { this.spend(g); g.trail = null; this.fx.push({ k: 'robbed', id: g.id }); } if (k.own && !k.item2) { if (k.item) { k.item2 = e.item; k.n2 = ITEMS[e.item].n || 1; } else { k.item = e.item; k.n = ITEMS[e.item].n || 1; k.roll = 0; } this.fx.push({ k: 'got', id: k.id, item: e.item }); } }
  }
  mate(a, b) { return this.cfg.teams && a.team === b.team; }

  /* ── projectiles, host only ── */
  spawn(k, e) {
    if (!ENT.includes(e.it)) { if (e.it === 'cicada') this.ents = this.ents.filter(n => Math.hypot(n.x - e.x, n.z - e.z) > 17 || (this.boom(n, 0), false)); return; }
    const T = this.T, back = e.dir < 0 || (e.it === 'honey' && e.dir <= 0), h = back ? e.h + Math.PI : e.h, n = { id: this.eid++, type: e.it, own: k.id, h, t: 0, i: e.i, life: 14, vy: 0, bounce: 0, x: e.x + Math.sin(h) * 3, z: e.z + Math.cos(h) * 3, y: e.y + .6, fuse: 0, to: -1 };
    if (e.it === 'honey') { n.life = 50; if (!back) { n.fly = { vy: 15, v: e.v + 20 }; } }
    if (e.it === 'acorn') { n.life = 3.2; n.fly = back ? { vy: 4, v: 2 } : { vy: 13, v: e.v + 26 }; }
    if (e.it === 'pea') n.life = 7; if (e.it === 'maple') n.life = 3;
    if (e.it === 'wasp' && !back) { const g = this.ahead(k); n.to = g ? g.id : -1; } if (e.it === 'magpie') { const g = [...this.karts].filter(o => !o.out && o.fin === null).sort((a, b) => a.rank - b.rank)[0]; n.to = g ? g.id : -1; n.life = 30; }
    this.ents.push(n); const same = this.ents.filter(o => o.type === 'honey'); if (same.length > 24) this.ents.splice(this.ents.indexOf(same[0]), 1);
  }
  boom(n, r) { const e = { k: 'boom', id: n.own, x: +n.x.toFixed(1), y: +n.y.toFixed(1), z: +n.z.toFixed(1), r, type: n.type }; this.out.push(e); this.fx.push(e); }
  moveEnts(dt) {
    const T = this.T, q = {}, dead = new Set();
    for (const n of this.ents) {
      n.t += dt; if (n.t > n.life) { if (n.type === 'acorn') this.blast(n, 9); else if (n.type !== 'honey') this.boom(n, 0); dead.add(n); continue; }
      let v = ENT_V[n.type] * (n.type === 'pea' || n.type === 'maple' ? Math.max(1, this.sp) : this.sp);
      if (n.type === 'magpie') {                                  // follows the leader high up, then dives
        const g = this.karts[n.to]; if (!g || g.out || g.fin !== null) { dead.add(n); continue; } const tx = g.x, tz = g.z, d = Math.hypot(tx - n.x, tz - n.z), sp = Math.max(95, d * .6); n.h = Math.atan2(tx - n.x, tz - n.z);
        if (d > 6) { n.x += Math.sin(n.h) * Math.min(sp * dt, d); n.z += Math.cos(n.h) * Math.min(sp * dt, d); n.y += (g.y + 13 - n.y) * 4 * dt; } else { n.fuse += dt; n.x = g.x + Math.sin(n.t * 5) * 4 * Math.max(0, 1 - n.fuse); n.z = g.z + Math.cos(n.t * 5) * 4 * Math.max(0, 1 - n.fuse); n.y = g.y + 13 * clamp(1 - (n.fuse - .9) / .35, 0, 1) + 1; if (n.fuse > 1.25) { this.blast(n, 8); dead.add(n); } } continue;
      }
      if (n.fly) { n.x += Math.sin(n.h) * n.fly.v * dt; n.z += Math.cos(n.h) * n.fly.v * dt; n.fly.vy -= 34 * dt; n.y += n.fly.vy * dt; n.fly.v *= Math.exp(-.4 * dt); }
      else if (n.type === 'wasp') { const g = this.karts[n.to]; T.locate(n.x, n.z, n.i, q); let aim; if (g && !g.out && Math.hypot(g.x - n.x, g.z - n.z) < 38) aim = Math.atan2(g.x - n.x, g.z - n.z); else { const o = T.at(q.s + (Math.abs(wrapA(n.h - Math.atan2(q.q.tx, q.q.tz))) < 1.7 ? 6 : -6)); aim = Math.atan2(o.x - n.x, o.z - n.z); } n.h += clamp(wrapA(aim - n.h), -4.5 * dt, 4.5 * dt); }
      else if (n.type === 'maple' && n.t > .75) { const g = this.karts[n.own]; const aim = Math.atan2(g.x - n.x, g.z - n.z); n.h += clamp(wrapA(aim - n.h), -7 * dt, 7 * dt); if (n.t > 1 && Math.hypot(g.x - n.x, g.z - n.z) < 3) { dead.add(n); continue; } v += g.v * .5; }
      if (!n.fly && v) { n.x += Math.sin(n.h) * v * dt; n.z += Math.cos(n.h) * v * dt; }
      T.locate(n.x, n.z, n.i, q); n.i = q.i; const g = T.ground(q.s, clamp(q.lat, -q.q.l, q.q.r), this.t);
      if (Math.abs(q.lat) > q.lim - .6 && !T.arena || T.arena && Math.abs(q.lat) > q.lim - .6) { const sg = Math.sign(q.lat), nx = q.q.nx * sg, nz = q.q.nz * sg; n.x -= nx * (Math.abs(q.lat) - q.lim + .6); n.z -= nz * (Math.abs(q.lat) - q.lim + .6); const vn = Math.sin(n.h) * nx + Math.cos(n.h) * nz; if (vn > 0) { n.h = Math.atan2(Math.sin(n.h) - 2 * vn * nx, Math.cos(n.h) - 2 * vn * nz); if (n.type === 'pea' && ++n.bounce > 5) { this.boom(n, 0); dead.add(n); continue; } } }
      if (n.fly) { if (g > -500 && n.y <= g + .5 && n.fly.vy < 0) { n.y = g + .5; if (n.type === 'acorn') { n.fly.vy = Math.abs(n.fly.vy) * .35; n.fly.v *= .4; } else n.fly = null; } if (g < -500 && n.y < q.q.y - 20) { dead.add(n); continue; } }
      else if (g > -500) n.y = lerp(n.y, g + (n.type === 'wasp' ? 1.3 : .6), .4); else if (n.type !== 'wasp' && n.type !== 'maple') { dead.add(n); continue; }
      for (const k of this.karts) {                               // who does it touch?
        if (k.out || k.fallT > 0 || (k.id === n.own && n.t < (n.type === 'maple' ? 99 : .7))) continue; const d = Math.hypot(k.x - n.x, k.z - n.z); if (d > (n.type === 'honey' ? 2.1 : 2.3) || Math.abs(k.y - n.y) > 2.6 || k.shade > 0) continue;
        if (n.type === 'acorn') { this.blast(n, 9); dead.add(n); break; }
        const rear = Math.cos(wrapA(n.h - k.h)) > .3; if (k.trail && rear && n.type !== 'honey') { this.boom(n, 0); dead.add(n); if (k.own) { this.spend(k); k.trail = null; } else this.out.push({ k: 'block', id: k.id }); break; }
        const hit = this.strike(k, n.type === 'honey' ? 'honey' : 'spin', n.own); if (n.type !== 'maple' && (hit || k.frenzy > 0 || k.express > 0 || n.type !== 'honey')) { this.boom(n, 0); dead.add(n); break; }
      }
      if (!dead.has(n) && n.type !== 'honey') for (const m of this.ents) if (m !== n && !dead.has(m) && m.t > .3 && n.t > .3 && m.type !== 'magpie' && Math.hypot(m.x - n.x, m.z - n.z) < 1.8 && Math.abs(m.y - n.y) < 2) { this.boom(m, 0); this.boom(n, 0); dead.add(m); dead.add(n); break; }
    }
    if (dead.size) this.ents = this.ents.filter(n => !dead.has(n));
  }
  blast(n, r) { this.boom(n, r); for (const k of this.karts) if (!k.out && Math.hypot(k.x - n.x, k.z - n.z) < r && Math.abs(k.y - n.y) < 8) this.strike(k, 'boom', n.own); }

  /* ── order and rules ── */
  rank() {
    if (this.battle) { const val = k => this.cfg.battle === 'drops' ? k.drops : k.score * 10 + k.bub; [...this.karts].sort((a, b) => val(b) - val(a) || a.id - b.id).forEach((k, i) => k.rank = i + 1); return; }
    const L = this.laps * this.T.N, v = k => k.out ? -1e6 + (100 - k.out) : k.fin !== null ? 1e6 - k.fin : Math.min(k.prog, L + this.T.N); [...this.karts].sort((a, b) => v(b) - v(a) || a.id - b.id).forEach((k, i) => k.rank = i + 1);
  }
  cut(e) {
    const n = e.lap - 1; if (!this.cuts || n < 0 || n >= this.cuts.length) return; const got = (this.lapHit ||= {}); (got[n] ||= new Set()).add(e.id); const keep = this.cuts[n];
    if (got[n].size === keep) { const gone = this.karts.filter(k => !k.out && !got[n].has(k.id)).sort((a, b) => a.prog - b.prog); for (const k of gone) this.send({ k: 'out', id: k.id, n: this.karts.filter(o => !o.out).length }); if (keep === 1) this.send({ k: 'fin', id: e.id, t: this.t }); }
  }
  rules() {
    if (this.over || this.t < 1) return; const K = this.karts, hum = K.filter(k => k.human && !k.gone);
    if (this.battle) { if (this.t >= (this.cfg.time || 120)) this.end(); return; }
    if (this.cuts) { if (K.filter(k => !k.out).length <= 1) { this.endT ??= this.t + 3; } }
    else { const all = K.every(k => k.fin !== null); if (all) this.endT ??= this.t + 3; else if (hum.length && hum.every(k => k.fin !== null)) this.endT ??= this.t + 6; else if (hum.some(k => k.fin !== null) && hum.length > 1) this.lateT ??= this.t + 40; }
    if (this.endT && this.t > this.endT || this.lateT && this.t > this.lateT) this.end();
  }
  end() { this.over = true; const L = this.laps * this.T.N; this.rank(); this.result = [...this.karts].sort((a, b) => a.rank - b.rank).map(k => ({ id: k.id, t: k.fin ?? (this.battle || this.cuts ? null : this.t + Math.max(1, (L - k.prog) * this.T.step / 42)), est: k.fin === null, score: this.cfg.battle === 'drops' ? k.drops : k.score })); }

  /* ── network packing ── */
  packKart(k) {
    const f = (k.drift < 0 ? F.dl : k.drift > 0 ? F.dr : 0) | (k.bt > 0 && F.boost) | (k.shield > 0 && F.shield) | (k.frenzy > 0 && F.frenzy) | (k.spin > 0 && F.spin) | (k.air && F.air) | (k.off && F.off) | (k.inv > 0 && F.inv) | (k.sneeze > 0 && F.sneeze) | (k.fallT > 0 && F.fall) | (k.glide && F.glide) | (k.express > 0 && F.express) | (k.raisin > 0 && F.raisin) | (k.shade > 0 && F.shade) | (k.rail >= 0 && F.rail) | (k.ghost > 0 && F.ghost) | (k.wet && F.wet) | (k.trick && F.trick) | (k.squash > 0 && F.squash);
    const r = (v, m = 100) => Math.round(v * m) / m; return [k.id, r(this.t, 1000), r(k.x), r(k.y), r(k.z), r(k.mh, 1000), r(k.h, 1000), r(k.v, 10), r(k.w, 100), k.lap, r(k.st, 10), k.lvl, f, k.item ? ITEM_IDS.indexOf(k.item) : -1, k.drops, k.trail ? ENT.indexOf(k.trail) : -1, r(k.vy, 10), k.silkT > 0 ? k.silkTo : -1];
  }
  readKart(a) {
    const k = this.karts[a[0]]; if (!k || k.own || (k.nt ?? -999) > a[1]) return; k.nt = a[1]; const age = clamp(this.t - a[1], 0, .35), h2 = a[5] + a[8] * age * .5, f = a[12], ox = k.x, oy = k.y, oz = k.z, oh = k.h;
    k.x = a[2] + Math.sin(h2) * a[7] * age; k.y = a[3] + a[16] * age * .5; k.z = a[4] + Math.cos(h2) * a[7] * age; k.mh = a[5] + a[8] * age; k.h = a[6] + a[8] * age; k.v = a[7]; k.w = a[8]; k.lap = a[9]; k.st = a[10]; k.lvl = a[11]; k.vy = a[16];
    k.ex = ox - k.x; k.ey = oy - k.y; k.ez = oz - k.z; k.eh = wrapA(oh - k.h); if (Math.hypot(k.ex, k.ez) > 14 || k.nf === undefined) k.ex = k.ey = k.ez = k.eh = 0; k.nx = k.x; k.ny = k.y; k.nz = k.z; k.nh = k.h; k.nf = f;
    const on = (b, n = .4) => f & b ? n : 0; if (f & F.boost && k.bt <= 0) this.fx.push({ k: 'boost', id: k.id }); k.drift = f & F.dl ? -1 : f & F.dr ? 1 : 0; k.bt = on(F.boost); k.shield = on(F.shield, 1); k.frenzy = on(F.frenzy); if (f & F.spin && k.spin <= 0) k.spin = 1; if (!(f & F.spin)) k.spin = 0; if (!(f & F.air) && k.air && k.vyWas < -4) this.fx.push({ k: 'land', id: k.id, hard: 8 });
    k.air = !!(f & F.air); k.off = !!(f & F.off); k.inv = on(F.inv); k.sneeze = on(F.sneeze); k.fallT = on(F.fall); k.glide = !!(f & F.glide); k.express = on(F.express); k.raisin = on(F.raisin); k.shade = on(F.shade); k.rail = f & F.rail ? 0 : -1; k.ghost = on(F.ghost); k.wet = !!(f & F.wet); k.trick = f & F.trick ? k.trick || 1 : 0; k.squash = on(F.squash); k.vyWas = k.vy;
    k.item = a[13] >= 0 ? ITEM_IDS[a[13]] : null; k.drops = a[14]; k.trail = a[15] >= 0 ? ENT[a[15]] : null; k.silkTo = a[17]; k.silkT = a[17] >= 0 ? .4 : 0;
    this.T.locate(k.x, k.z, k.fresh ? k.i : this.T.nearest(k.x, k.z), k.q); k.fresh = 1; if (Math.abs(k.q.lat) > 60) k.i = this.T.nearest(k.x, k.z); k.s = k.q.s; k.i = k.q.i; k.lat = k.q.lat;
    if (age > 0 && !this.battle) { const d = k.s - this.T.locate(a[2], a[4], k.i, {}).s; if (d < -this.T.N / 2) k.lap++; else if (d > this.T.N / 2) k.lap--; } k.prog = k.lap * this.T.N + k.s; // the line may lie between where the packet left and where the kart is now
  }
  remote(k, dt) {                                                 // dead reckoning between packets
    if (k.nx === undefined) return; if (k.spin > 0) k.spin = Math.max(.01, k.spin - dt); const old = this.t - k.nt > .6; if (!old) { k.nh += k.w * dt; k.mh += k.w * dt; k.nx += Math.sin(k.mh) * k.v * dt; k.nz += Math.cos(k.mh) * k.v * dt; }
    const e = Math.exp(-9 * dt); k.ex *= e; k.ey *= e; k.ez *= e; k.eh *= e; k.x = k.nx + k.ex; k.z = k.nz + k.ez; k.h = k.nh + k.eh; const lap = k.lap, was = k.s; this.T.locate(k.x, k.z, k.i, k.q); k.s = k.q.s; k.i = k.q.i; k.lat = k.q.lat; const d = k.s - was; if (d < -this.T.N / 2) k.lap++; else if (d > this.T.N / 2) k.lap--; k.prog = k.lap * this.T.N + k.s;
    if (k.air || k.glide || k.fallT > 0) { k.ny += k.vy * dt; if (k.air && !k.glide) k.vy -= 38 * this.T.gravity * dt; const g = this.T.ground(k.s, k.lat, this.t); if (g > -500 && !k.fallT) k.ny = Math.max(k.ny, g); } else { const g = this.T.ground(k.s, k.lat, this.t); if (g > -500) k.ny = g + (k.rail >= 0 ? 2.2 : 0); } k.y = k.ny + k.ey;
  }
  packEnts() { return this.ents.map(n => [n.id, ENT.indexOf(n.type), +n.x.toFixed(1), +n.y.toFixed(1), +n.z.toFixed(1), +n.h.toFixed(2)]); }
  readEnts(list, age) { const old = new Map(this.ents.map(n => [n.id, n])); this.ents = list.map(a => { const type = ENT[a[1]], v = ENT_V[type] * age, o = old.get(a[0]), x = a[2] + Math.sin(a[5]) * v, z = a[4] + Math.cos(a[5]) * v; return { id: a[0], type, x: o ? lerp(o.x, x, .6) : x, y: a[3], z: o ? lerp(o.z, z, .6) : z, h: a[5], t: o ? o.t : 0 }; }); }
  packScores() { return this.battle ? this.karts.map(k => [k.score, k.bub]) : null; }
  readScores(l) { if (l) l.forEach(([s, b], i) => { this.karts[i].score = s; this.karts[i].bub = b; }); }
  // A player left: a bot takes over the kart.
  takeOver(id) { const k = this.karts[id]; if (!k) return; k.own = true; k.bot = true; k.gone = true; k.pid = null; k.ai = newAi(k, this); for (const n of ['x', 'y', 'z', 'v']) if (!isFinite(k[n])) k[n] = 0; k.fallT = 0; k.shield = 0; k.trail = null; k.spin = 0; k.n = 1; k.vy = 0; }
}
export const wrapS = (d, n) => { d = mod(d, n); return d > n / 2 ? d - n : d; };

/* ── bots ── */
function newAi(k, race) { return { lane: 0, laneT: 0, pace: 1, wait: 2, drift: 0, seed: Math.random(), skill: CLASSES[race.cfg.cls ?? 1].bot + ((race.cfg.level ?? 1) - 1) * .045 + (Math.random() - .5) * .03, stuck: 0, rev: 0 }; }
function autopilot(k, race) { const o = race.T.at(k.s + (9 + k.v * .3) / race.T.step), d = wrapA(Math.atan2(o.x - k.x, o.z - k.z) - k.h); return { steer: clamp(-d * 3.5, -1, 1) }; }
function botInput(k, race, dt) {
  const T = race.T, a = k.ai, inp = { steer: 0, gas: 1, brake: 0, drift: false, item: false, back: false };
  if (race.battle) return battleInput(k, race, dt, inp);
  /* rubber band towards the leading human */
  const hum = race.karts.filter(o => o.human && !o.gone && !o.out); let ref = hum.length ? Math.max(...hum.map(o => o.prog)) : k.prog; const gap = (ref - k.prog) * T.step; a.pace = lerp(a.pace, clamp(a.skill + clamp(gap / 500, -.09, .1), .7, 1.12), .02);
  if (k.fin !== null) a.pace = .8;
  /* choose a lane */
  a.laneT -= dt; if (a.laneT <= 0) {
    a.laneT = .5 + Math.random() * .6; const c = T.curvAhead(k.s + 4, 50); let lane = clamp(c * 130, -.6, .6) * k.q.w + (a.seed - .5) * 5;
    if (!k.item2) { let bd = 60; for (const b of T.boxes) { const d = wrapS(b.s - k.s, T.N) * T.step; if (d > 6 && d < bd - 1 || Math.abs(d - bd) < 1 && Math.abs(b.lat - k.lat) < Math.abs(lane - k.lat)) { if (d > 6 && d < 60) { bd = d; lane = b.lat; } } } }
    for (const p of T.pads) { const d = wrapS(p.s - k.s, T.N) * T.step; if (d > 5 && d < 45) lane = p.lat; } a.want = clamp(lane, -k.q.w + 2, k.q.w - 2);
  }
  let dodge = 0; const look = (x, z, r) => { const dx = x - k.x, dz = z - k.z, f = dx * Math.sin(k.h) + dz * Math.cos(k.h), l = -dx * Math.cos(k.h) + dz * Math.sin(k.h); if (f > 0 && f < 26 && Math.abs(l) < r + 1.8) dodge += (l > 0 ? -1 : 1) * (r + 2.5 - Math.abs(l)) * 1.4; };
  for (const e of race.ents) if (e.type === 'honey') look(e.x, e.z, 1.4); if (a.seed > .25) for (const p of T.pieces) if (p.bodies && p.t !== 'bounce') p.bodies(race.t + .35, b => { if (b.on && (b.hot || b.warn > .3)) look(b.x, b.z, b.r); });
  for (const p of T.pieces) { if (p.t === 'surge' && T.inS(k.s + 14, p.a - 14, p.b)) { const q = p.state(race.t + .5); a.want = -q.side * 5; } if (p.t === 'tide' && T.inS(k.s + 8, p.a, p.b)) a.want = Math.min(p.edge(race.t) - 3, 2) * p.sd; }
  a.lane = lerp(a.lane, a.want || 0, 1 - Math.exp(-2.2 * dt)); const lane = clamp(a.lane + dodge, -k.q.w + 1.4, k.q.w - 1.4), o = T.at(k.s + (8 + k.v * .34) / T.step), tx = o.x + o.nx * lane, tz = o.z + o.nz * lane, d = wrapA(Math.atan2(tx - k.x, tz - k.z) - k.h);
  /* drift through real bends */
  const c = T.curvAhead(k.s + 3, 34); if (!a.drift && Math.abs(c) > .019 && k.v > 28 && !k.air && a.seed > .15) a.drift = Math.sign(c); if (a.drift && (c * a.drift < .008 || k.v < 20 || Math.abs(d) > 1.2)) a.drift = 0;
  if (a.drift) { inp.drift = true; if (!k.drift) inp.steer = a.drift; else { const rate = -d * 5.2 * k.drift, inw = (rate / k.han - .5) / 1.75; inp.steer = clamp(inw * 2 - 1, -1, 1) * k.drift; } } else inp.steer = clamp(-d * 3.4, -1, 1);
  if (Math.abs(d) > .75 && k.v > 26 && !k.drift) { inp.gas = 0; inp.brake = Math.abs(d) > 1.1 ? 1 : 0; }
  const rmp = T.ramps.some(r => { const q = wrapS(k.s - r.s1, T.N) * T.step; return q > -5 && q < 8; }); if (rmp && a.seed > .4) { inp.drift = k.air ? k.airT > .05 && k.airT < .25 : false; a.drift = 0; }
  /* stuck? back out, or be put back on the road */
  if (race.t > 2 && Math.abs(k.v) < 5 && k.spin <= 0 && k.stall <= 0 && !k.fallT) a.stuck += dt; else a.stuck = Math.max(0, a.stuck - dt * 2); if (a.stuck > 1.2 && a.rev <= 0) { a.rev = .8; a.stuck = .5; a.n = (a.n || 0) + 1; if (a.n > 3) { a.n = 0; race.rescue(k); } } if (a.rev > 0) { a.rev -= dt; inp.brake = 1; inp.gas = 0; inp.steer = -inp.steer; }
  botItems(k, race, dt, inp); return inp;
}
function botItems(k, race, dt, inp) {
  const a = k.ai; if (k.fin !== null) return; if (!k.item || k.roll > 0 && k.rollFor === 1) { a.wait = 1 + Math.random() * 3; return; } a.wait -= dt; if (k.ghost > 0) { inp.item = Math.floor(race.t * 1.4) % 2 === 0; return; } if (a.wait > 0) return;
  const it = ITEMS[k.item].as || k.item, near = (lo, hi, w) => race.karts.some(o => { if (o === k || o.out || race.mate(o, k)) return false; const dx = o.x - k.x, dz = o.z - k.z, f = dx * Math.sin(k.h) + dz * Math.cos(k.h), l = Math.abs(dx * Math.cos(k.h) - dz * Math.sin(k.h)); return f > lo && f < hi && l < w; }); let go = true;
  if (it === 'honey') { go = near(-26, -3, 6); inp.back = true; } else if (it === 'pea' || it === 'maple') { go = near(4, 42, 3); } else if (it === 'acorn') go = near(12, 45, 6); else if (it === 'wasp' || it === 'silk') go = k.rank > 1; else if (it === 'cicada') go = near(-12, 12, 12); else if (it === 'pepper') go = Math.abs(race.T.curvAhead(k.s, 50)) < .012;
  if (a.wait < -7) go = true; if (go) { inp.item = !k.itemHeld; if (k.itemHeld) a.wait = .7 + Math.random() * 1.8; } else inp.item = false;
}
function battleInput(k, race, dt, inp) {
  const T = race.T, a = k.ai; a.pace = .8 + (race.cfg.level ?? 1) * .07; a.laneT -= dt;
  if (a.laneT <= 0) { a.laneT = .6 + Math.random(); let best = null, bd = 1e9; if (!k.item) for (let i = 0; i < T.boxes.length; i++) { const b = T.boxes[i], o = T.pos(b.s, b.lat), d = Math.hypot(o.x - k.x, o.z - k.z); if (race.t - race.boxT[i] > 1.5 && d < bd) { bd = d; best = { x: o.x, z: o.z }; } } else for (const o of race.karts) { const d = Math.hypot(o.x - k.x, o.z - k.z) + (o === race.karts[a.last] ? 20 : 0); if (o !== k && !race.mate(o, k) && d < bd) { bd = d; best = o; } } a.goal = best; }
  if (!a.goal) return inp; let gx = a.goal.x, gz = a.goal.z; const ds = wrapS(T.locate(gx, gz, T.nearest(gx, gz), {}).s - k.s, T.N); if (Math.abs(ds) * T.step > 60) { const o = T.at(k.s + Math.sign(ds) * 14); gx = o.x; gz = o.z; }   // go round the island
  const d = wrapA(Math.atan2(gx - k.x, gz - k.z) - k.h); inp.steer = clamp(-d * 2.6, -1, 1); if (Math.abs(d) > 1.6 && k.v > 16) { inp.brake = 1; inp.gas = 0; } if (Math.abs(k.v) < 4 && race.t > 2) a.stuck += dt; if (a.stuck > 1) { a.rev = .9; a.stuck = 0; } if (a.rev > 0) { a.rev -= dt; inp.brake = 1; inp.gas = 0; inp.steer = -inp.steer; } botItems(k, race, dt, inp); return inp;
}
