// Serves the game to phones and computers on the same network. It only ever hands out index.html.
import http from 'http'; import os from 'os'; import { readFileSync } from 'fs'; import { exec } from 'child_process';
const page = new URL('./index.html', import.meta.url), want = +(process.argv.find(a => /^\d+$/.test(a)) || 8080);
const srv = http.createServer((q, r) => { if (q.url.split('?')[0] !== '/') { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(readFileSync(page)); });
srv.on('error', e => { if (e.code === 'EADDRINUSE' && srv.p < want + 10) srv.listen(++srv.p); else { console.log(e.message); process.exit(1); } });
srv.on('listening', () => {
  const p = srv.address().port, ips = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map(i => i.address).sort((a, b) => b.startsWith('192.168.') - a.startsWith('192.168.'));
  console.log(`\n  Skitter GP is running.\n\n  This computer:   http://localhost:${p}\n  Same Wi-Fi:      ${ips.map(i => `http://${i}:${p}`).join('\n                   ') || '(no network found)'}\n\n  Close this window to stop.\n`); if (process.argv.includes('--open')) exec(`start http://localhost:${p}`);
});
srv.p = want; srv.listen(want);
