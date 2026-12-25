// Runs full bot races on every course without a browser, spread over worker threads: everybody must finish, in a sensible time, with every number finite.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import { ALL, COURSES } from '../src/courses.js';
import { buildTrack } from '../src/tracks.js';
import { Race, BUGS, BODIES, WHEELS, ITEM_IDS } from '../src/sim.js';
const dt = 1 / 60, infos = n => Array.from({ length: n }, (_, i) => ({ name: 'b' + i, bug: BUGS[i].id, body: BODIES[i % 6].id, wheel: WHEELS[i % 4].id, bot: true, team: i % 2 }));

function run({ id, cls, mirror, cfg }) {
  const out = { id, bad: [], used: [], fx: [] }, race = cfg.mode === 'race', def = ALL[id], T = buildTrack(def, mirror), r = new Race(T, infos(8), { laps: def.laps || 3, cls, level: 1, ...cfg }, { me: -1 });
  const c = {}, used = new Set(), falls = {}; let n = 0; r.t = -4; r.live = true;
  while (!r.over && r.t < 260) {
    r.update(dt, {});
    for (const e of r.fx) { c[e.k] = (c[e.k] || 0) + 1; if (e.k === 'use') used.add(e.it); if (e.k === 'fall') { const s = (r.karts[e.id].s / T.N).toFixed(2); falls[s] = (falls[s] || 0) + 1; } }
    r.fx.length = 0; r.out.length = 0;
    if (++n % 30 === 0) for (const k of r.karts) if (![k.x, k.y, k.z, k.v, k.h, k.kx].every(Number.isFinite)) { out.bad.push('NaN'); return out; }
  }
  const ts = r.karts.filter(k => k.fin !== null).map(k => k.fin).sort((a, b) => a - b);
  if (!r.over) out.bad.push('never ended'); if (race && ts.length < 8) out.bad.push(`only ${ts.length} finished`); if (race && (ts[0] < 45 || ts[0] > 130)) out.bad.push('odd race time ' + ts[0]); if ((c.fall || 0) > 20) out.bad.push('too many falls'); 
  out.used = [...used]; out.fx = Object.keys(c);
  out.text = race ? `cls${cls}${mirror ? 'm' : ' '} ${ts[0]?.toFixed(0)}-${ts.at(-1)?.toFixed(0)}s lap ${(ts[0] / r.laps).toFixed(1)} hit ${c.hit || 0} wall ${c.wall || 0} fall ${c.fall || 0}${c.fall ? ' ' + JSON.stringify(falls) : ''} glide ${c.glide || 0} trick ${c.trick || 0} rail ${c.rail || 0}` : `${cfg.mode} ${cfg.battle || ''} ${r.t.toFixed(0)}s hits ${c.hit || 0} order ${r.result.map(x => x.id + ':' + x.score).join(' ')}`;
  return out;
}
if (!isMainThread) parentPort.on('message', j => parentPort.postMessage(run(j)));
else {
  const only = process.argv[2], jobs = [];
  for (const id in COURSES) if (!only || only === id) jobs.push({ id, cls: 1, mirror: false, cfg: { mode: 'race' } }, { id, cls: 2, mirror: true, cfg: { mode: 'race', teams: true } });
  if (!only) jobs.push({ id: 'sand', cls: 1, cfg: { mode: 'knock' } }, { id: 'jamjar', cls: 1, cfg: { mode: 'battle', battle: 'bubble', time: 60 } }, { id: 'frostbowl', cls: 1, cfg: { mode: 'battle', battle: 'drops', time: 60 } });
  const used = new Set(), fx = new Set(); let bad = 0, open = jobs.length; const t0 = Date.now();
  for (let i = 0; i < Math.max(1, Math.min(8, os.availableParallelism() - 2, jobs.length)); i++) {
    const w = new Worker(new URL(import.meta.url)), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate(); };
    w.on('error', e => { console.log('FAIL', e); process.exit(1); });
    w.on('message', r => { console.log((r.bad.length ? 'FAIL ' : 'ok   ') + r.id.padEnd(10), r.text || '', r.bad.join('; ')); bad += r.bad.length; r.used.forEach(x => used.add(x)); r.fx.forEach(x => fx.add(x)); next();
      if (!--open) { const miss = ITEM_IDS.filter(x => !/3$/.test(x) && !used.has(x)); console.log('items never used:', miss.join() || 'none', '\nevents seen:', [...fx].sort().join(' ')); if (!only && miss.length) bad++; console.log(bad ? bad + ' PROBLEMS' : 'all good', ((Date.now() - t0) / 1000).toFixed(1) + 's'); process.exit(bad ? 1 : 0); } });
    next();
  }
}
