// Bundles everything into one self-contained index.html. `node build.mjs`, `node build.mjs --look` for the art test page, or
// `node build.mjs --artifact` for artifact/index.html, the Claude artifact, where rooms run over the page's own channel (src/room-peer.js).
import { build } from 'esbuild'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const look = process.argv.includes('--look'), art = process.argv.includes('--artifact');
const r = await build({ entryPoints: [look ? 'test/look.js' : 'src/main.js'], bundle: true, minify: !look, write: false, format: 'iife', target: 'es2022', legalComments: 'none', loader: { '.json': 'json' }, define: { ART: String(art) }, alias: art ? { peerjs: './src/room-peer.js' } : {} });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
if (look) writeFileSync('test/look.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;overflow:hidden;background:#000}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script>${js}</script>`);
else {
  const face = (pkg, fam, w, sub, range) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${range}}`;
  const L = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212', X = 'U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF';
  const fonts = [[400, 'lilita-one', 'Lilita One'], [500, 'baloo-2', 'Baloo 2'], [700, 'baloo-2', 'Baloo 2']].flatMap(([w, p, f]) => [face(p, f, w, 'latin', L), face(p, f, w, 'latin-ext', X)]).join('');
  const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js).replace('</title>', () => art ? '</title>\n<meta name="claude:search" content="Skitter GP, a cartoon 3D kart racing game for phone and computer. Very small bugs race karts made of kitchen junk over 24 themed courses in cups, with drifting, jumps, gliding, items, battle arenas and time trials. Play alone against bots, or open a room for up to eight people.">' : '</title>'); if (art) mkdirSync('artifact', { recursive: true }); const out = art ? 'artifact/index.html' : 'index.html'; writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2), 'MB');
}
