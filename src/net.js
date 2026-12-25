// Rooms for up to eight, over PeerJS. Star shape: everybody talks to the host only.
import { Peer } from 'peerjs';
const PRE = 'skittergp-v1-', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', VER = 1;
export const newCode = () => Array.from({ length: 4 }, () => AB[Math.floor(Math.random() * AB.length)]).join('');
const now = () => performance.now() / 1000;
// ?peer=host:port points at a private PeerJS server; without it the public one is used.
const opts = () => { const p = new URLSearchParams(location.search).get('peer'); if (!p) return { debug: 0 }; const [host, port] = p.split(':'); return { host, port: +port || 9000, path: '/', secure: false, debug: 0 }; };

export class Net {
  // on: { state(text), open(code), join(player), leave(player), msg(message, from), closed(why) }
  constructor(on) { this.on = on; this.host = false; this.code = ''; this.conns = new Map(); this.rtt = .08; this.off = null; this.dead = false; this.beat = setInterval(() => this.pulse(), 1000); }
  create(tries = 0) {
    this.host = true; this.code = newCode(); const p = this.peer = new Peer(PRE + this.code, opts()); let opened = false;
    p.on('open', () => { opened = true; this.on.open(this.code); }); p.on('connection', c => this.accept(c)); p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed) p.reconnect(); }, 1500); });
    p.on('error', e => { if (e.type === 'unavailable-id' && !opened && tries < 6) { p.destroy(); this.create(tries + 1); } else if (!opened) this.fail(why(e)); });
  }
  accept(c) {
    c.on('open', () => { if (this.conns.size >= 7) { c.send({ k: 'no', why: 'This room is full (8 players).' }); setTimeout(() => c.close(), 600); return; } });
    c.on('data', m => { if (!m || typeof m !== 'object') return; let q = this.conns.get(c.peer); if (m.k === 'hi') { if (m.v !== VER) { c.send({ k: 'no', why: 'Your copy of the game is a different version.' }); return; } if (q || this.conns.size >= 7) return; q = { id: c.peer, c, last: now(), me: clean(m.me) }; this.conns.set(c.peer, q); this.on.join(q); return; } if (!q) return; q.last = now(); if (m.k === 'pi') { c.send({ k: 'po', a: m.a }); return; } if (m.k === 'me') m.me = clean(m.me); this.on.msg(m, q); });
    c.on('close', () => this.drop(c.peer)); c.on('error', () => this.drop(c.peer));
  }
  drop(id) { const q = this.conns.get(id); if (!q) return; this.conns.delete(id); try { q.c.close(); } catch { } this.on.leave(q); }
  join(code, me) {
    this.code = code.toUpperCase(); const p = this.peer = new Peer(opts()); const T = setTimeout(() => this.fail('No answer from that room. Check the code, or try again.'), 15000);
    p.on('open', () => { const c = this.up = p.connect(PRE + this.code, { reliable: false, serialization: 'json' }); c.on('open', () => { this.last = now(); c.send({ k: 'hi', v: VER, me }); }); c.on('data', m => { this.last = now(); if (m.k === 'po') { const r = now() - m.a; this.rtt += (r - this.rtt) * (r < this.rtt ? .5 : .12); return; } if (m.k === 'no') { clearTimeout(T); this.fail(m.why); return; } if (!this.ok) { this.ok = true; clearTimeout(T); this.on.open(this.code); for (let i = 1; i < 5; i++) setTimeout(() => this.ping(), i * 150); } this.on.msg(m, null); }); c.on('close', () => { clearTimeout(T); this.fail('The host closed the room.'); }); });
    p.on('disconnected', () => { if (!this.dead && this.ok) setTimeout(() => { if (!this.dead && !p.destroyed) p.reconnect(); }, 1500); }); p.on('error', e => { if (!this.ok) { clearTimeout(T); this.fail(why(e)); } });
  }
  ping() { if (this.up?.open) this.up.send({ k: 'pi', a: now() }); }
  pulse() { if (this.dead) return; const t = now(); if (this.host) { for (const q of [...this.conns.values()]) if (t - q.last > 9) this.drop(q.id); } else if (this.ok) { this.ping(); if (t - this.last > 10) this.fail('The connection to the host was lost.'); } }
  all(m, but) { for (const q of this.conns.values()) if (q !== but && q.c.open) q.c.send(m); }
  send(m) { if (this.up?.open) this.up.send(m); }
  // Race clock: the host's time plus half a round trip, smoothed.
  clock(t) { const o = t + this.rtt / 2 - now(); if (this.off === null || Math.abs(o - this.off) > .6) this.off = o; else this.off += (o - this.off) * (o > this.off ? .12 : .03); }
  time() { return this.off === null ? null : now() + this.off; }
  fail(w) { if (this.dead) return; this.close(); this.on.closed(w); }
  close() { this.dead = true; clearInterval(this.beat); setTimeout(() => this.peer?.destroy(), 200); }
}
export const clean = m => { const s = (x, n) => String(x ?? '').replace(/[<>&"'`]/g, '').slice(0, n); m ||= {}; return { name: s(m.name, 12).trim() || 'Bug', bug: s(m.bug, 10), body: s(m.body, 10), wheel: s(m.wheel, 10), glider: s(m.glider, 10), paint: /^#[0-9a-f]{6}$/i.test(m.paint) ? m.paint : '#e23b2e' }; };
const why = e => ({ 'peer-unavailable': 'No room with that code. Check the four letters.', network: 'Could not reach the meeting server. Check your internet connection.', 'server-error': 'The meeting server is not answering. Try again in a minute.', 'browser-incompatible': 'This browser cannot do peer-to-peer play.', 'no-room': 'Could not connect. Everyone playing has to be signed in to Claude.' })[e.type] || 'Connection problem: ' + e.type;
