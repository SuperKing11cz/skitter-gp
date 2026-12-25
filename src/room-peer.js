// Stand-in for PeerJS inside a Claude artifact, where outside connections are blocked. Same calls, carried by the page's `room`.
// Everyone keeps one small shared object up to date: { n: my id, h: 1 for the host, o: messages repeated until acknowledged [[number, to, message]…],
// s: newest race state only [number, to, state], a: { id: last message number seen } }. Race events travel in `o`, so a skipped state loses nothing.
const EV = { w: 'ev', s: 'e' }, MAX = 3700, enc = new TextEncoder(), size = x => enc.encode(JSON.stringify(x)).length, now = () => performance.now(), rid = () => Math.random().toString(36).slice(2, 8);
class Emitter { l = {}; on(k, f) { (this.l[k] ||= []).push(f); } emit(k, ...a) { for (const f of this.l[k] || []) f(...a); } }
class Conn extends Emitter {
  open = false; ack = 0; got = 0; sn = 0; ev = []; end = Infinity; gone = 0;
  constructor(P, id) { super(); this.P = P; this.peer = id; }
  send(m) { if (this.open) this.P.post(this, m); }
  close() { if (!this.open) return; this.open = false; this.end = now() + 3000; this.emit('close'); }
}
export class Peer extends Emitter {
  id = rid(); cs = new Map(); q = []; seq = 0; i = 0; s = null; a = {}; destroyed = false;
  constructor(name) { super(); this.host = typeof name === 'string'; this.begin(name); }
  async begin(name) {
    try { this.lobby = await Promise.race([window.claude?.use('room'), new Promise(f => setTimeout(f, 12000))]); if (!this.lobby) throw 0; if (this.host) await this.enter(name); } catch { this.emit('error', { type: 'no-room' }); return; }
    if (!this.destroyed) this.emit('open');
  }
  async enter(name) { const r = await this.lobby.join(name.toLowerCase()); if (this.destroyed) { r.leave(); return; } this.r = r; this.flush(); r.onPeers(() => this.hear()); this.T = setInterval(() => this.hear(), 200); }
  connect(name) {
    const c = this.up = new Conn(this); this.enter(name).catch(() => this.emit('error', { type: 'no-room' })); setTimeout(() => { if (!c.peer) this.emit('error', { type: 'peer-unavailable' }); }, 8000); return c;
  }
  // The same object sent to several players goes out once, addressed to all of them.
  post(c, m) {
    if (m === this.m) { this.to.push(c.peer); return; } this.m = m; const to = this.to = [c.peer], b = JSON.parse(JSON.stringify(m)), k = EV[m.k], add = (msg, x) => this.q.push({ x, m: [++this.seq, to, msg] });
    if (k) { const evs = b[k]; delete b[k]; this.s = [++this.i, to, b]; if (evs.length) add({ evs }, now() + 2000); } else add(b, m.k === 'pi' || m.k === 'po' ? now() + 2000 : Infinity); this.touch();
  }
  touch() { if (this.due) return; this.due = true; queueMicrotask(() => { this.due = false; this.m = null; this.flush(); }); }
  flush() {
    if (!this.r || this.destroyed) return; const t = now(), o = []; this.q = this.q.filter(({ x, m }) => t < x && m[1].some(id => { const c = this.cs.get(id); return c && c.ack < m[0] && t < c.end; }));
    let left = MAX - size([this.s, this.a]); for (const { m } of this.q) { left -= size(m); if (left < 0 && o.length) break; o.push(m); } this.r.presence({ n: this.id, h: this.host ? 1 : 0, o, s: this.s, a: { ...this.a } }).catch(() => { });
  }
  hear() {
    if (this.destroyed) return; const here = new Set();
    for (const { presence: p } of this.r.peers()) {
      if (typeof p.n !== 'string' || p.n === this.id) continue; here.add(p.n); let c = this.cs.get(p.n);
      if (!c) { if (this.host) { if (p.h) continue; c = new Conn(this, p.n); } else { c = this.up; if (!p.h || c.peer) continue; c.peer = p.n; } this.cs.set(p.n, c); c.open = true; if (this.host) this.emit('connection', c); c.emit('open'); }
      if (c.p !== p && c.open) { c.p = p; this.read(c, p); }
    }
    for (const c of this.cs.values()) if (here.has(c.peer)) c.gone = 0; else if (!c.gone) c.gone = now(); else if (now() - c.gone > 3000) c.close();
  }
  read(c, p) {
    const mine = to => Array.isArray(to) && to.includes(this.id), state = () => { const [i, to, m] = Array.isArray(p.s) ? p.s : [0]; if (i > c.sn && mine(to)) { c.sn = i; c.emit('data', { ...m, [EV[m.k]]: c.ev.splice(0) }); } }, was = c.got;
    if (p.a?.[this.id] > c.ack) { c.ack = p.a[this.id]; if (this.q.length) this.touch(); }
    for (const [n, to, m] of Array.isArray(p.o) ? p.o : []) { if (!(n > c.got)) continue; c.got = n; if (!mine(to) || !m) continue; if (Array.isArray(m.evs)) c.ev.push(...m.evs); else { if (c.ev.length) state(); if (m.k === 'load' || m.k === 'ready') c.ev = []; c.emit('data', m); } }
    state(); if (c.got !== was) { this.a[c.peer] = c.got; this.touch(); }
  }
  destroy() { if (this.destroyed) return; this.destroyed = true; clearInterval(this.T); this.r?.leave().catch(() => { }); }
}
