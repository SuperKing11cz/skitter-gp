// Drawing toolkit: merged vertex-coloured models, painted textures, particles, trails and the final screen pass.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './tracks.js';

const V = THREE.Vector3, tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new V(), tmpS = new V(), nm = new THREE.Matrix3(), v3 = new V(), col = new THREE.Color(), col2 = new THREE.Color();
const cache = {}, geo = (k, f) => cache[k] || (cache[k] = f());

// Collects simple shapes into one mesh with colours per vertex, so a whole toy costs a single draw call.
export class Bag {
  static lo = false;   // coarse shapes for far objects and small machines
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  add(g, c, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
    tmpM.compose(tmpP.set(...p), tmpQ.setFromEuler(tmpE.set(...r)), Array.isArray(s) ? tmpS.set(...s) : tmpS.set(s, s, s)); nm.getNormalMatrix(tmpM);
    const P = g.attributes.position, N = g.attributes.normal, base = this.P.length / 3, two = Array.isArray(c); if (!g.boundingBox) g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    if (two) { col.set(c[0]); col2.set(c[1]); } else col.set(c);
    for (let i = 0; i < P.count; i++) {
      v3.fromBufferAttribute(P, i); const u = (v3.y - y0) / (y1 - y0 || 1); v3.applyMatrix4(tmpM); this.P.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.N.push(v3.x, v3.y, v3.z);
      if (two) this.C.push(col.r + (col2.r - col.r) * u, col.g + (col2.g - col.g) * u, col.b + (col2.b - col.b) * u); else this.C.push(col.r, col.g, col.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.I.push(base + i);
    if (tmpM.determinant() < 0) for (let i = this.I.length - (g.index ? g.index.count : P.count); i < this.I.length; i += 3) { const t = this.I[i]; this.I[i] = this.I[i + 1]; this.I[i + 1] = t; }
    return this;
  }
  s(c, p, r = 1, rot) { return this.add(Bag.lo ? geo('s-', () => new THREE.SphereGeometry(1, 9, 6)) : geo('s', () => new THREE.SphereGeometry(1, 18, 13)), c, p, r, rot); }                                  // sphere
  l(c, p, r = 1, rot) { return this.add(Bag.lo ? geo('l-', () => new THREE.SphereGeometry(1, 6, 4)) : geo('l', () => new THREE.SphereGeometry(1, 10, 7)), c, p, r, rot); }                                   // small sphere
  h(c, p, r = 1, rot) { return this.add(Bag.lo ? geo('h-', () => new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)) : geo('h', () => new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2)), c, p, r, rot); }  // dome
  c(c, p, [a, b, h], rot, n = 14) { if (Bag.lo) n = Math.min(n, 7); return this.add(geo('c' + (a / b).toFixed(2) + n, () => new THREE.CylinderGeometry(a / b, 1, 1, n)), c, p, [b, h, b], rot); }   // cylinder: top radius, bottom radius, height
  k(c, p, [r, h], rot, n = 12) { if (Bag.lo) n = Math.min(n, 7); return this.add(geo('k' + n, () => new THREE.ConeGeometry(1, 1, n)), c, p, [r, h, r], rot); }
  b(c, p, s, rot) { return this.add(Bag.lo ? geo('q', () => new THREE.BoxGeometry(1, 1, 1)) : geo('b', () => new RoundedBoxGeometry(1, 1, 1, 2, .09)), c, p, s, rot); }
  q(c, p, s, rot) { return this.add(geo('q', () => new THREE.BoxGeometry(1, 1, 1)), c, p, s, rot); }
  t(c, p, [R, r], rot, arc = Math.PI * 2, n = 20) { const m = Bag.lo ? 4 : 7; if (Bag.lo) n = Math.ceil(n * .55); return this.add(geo('t' + (r / R).toFixed(2) + arc.toFixed(2) + n + m, () => new THREE.TorusGeometry(1, r / R, m, n, arc)), c, p, R, rot); }
  i(c, p, r, rot, d = 0) { return this.add(geo('i' + d, () => { const g = new THREE.IcosahedronGeometry(1, d); g.computeVertexNormals(); return g; }), c, p, r, rot); }   // faceted stone
  o(c, p, r, rot) { return this.add(geo('o', () => new THREE.OctahedronGeometry(1)), c, p, r, rot); }
  lathe(c, pts, p, s, rot, n = 20) { if (Bag.lo) n = Math.ceil(n * .5); return this.add(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(a[0], a[1])), n), c, p, s, rot); }
  tube(c, pts, r, n = 14, m = 6) { if (Bag.lo) { n = Math.ceil(n * .5); m = Math.min(m, 4); } return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new V(...a))), n, r, m), c); }
  flat(c, pts, p, s, rot, depth = .06) { const sh = new THREE.Shape(pts.map(a => new THREE.Vector2(a[0], a[1]))); return this.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), c, p, s, rot); }
  get empty() { return !this.I.length; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}

/* ── painted textures ── */
export function paint(w, h, f, rep = true, aniso = 8) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t; }
const speck = (g, w, h, c, n, a, r0 = 1, r1 = 3, R = Math.random) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (.4 + R() * .6); g.fillStyle = Array.isArray(c) ? c[Math.floor(R() * c.length)] : c; g.beginPath(); g.ellipse(R() * w, R() * h, r0 + R() * (r1 - r0), r0 + R() * (r1 - r0), R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
export const GROUND = {
  gingham: (g, w, h, a, b) => { g.fillStyle = b; g.fillRect(0, 0, w, h); g.fillStyle = a; g.globalAlpha = .5; g.fillRect(0, 0, w / 2, h); g.fillRect(0, 0, w, h / 2); g.globalAlpha = .12; g.fillStyle = '#000'; for (let i = 0; i < w; i += 4) { g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } g.globalAlpha = 1; },
  plain: (g, w, h, a, b, R) => { g.fillStyle = a; g.fillRect(0, 0, w, h); speck(g, w, h, b, 260, .3, 4, 22, R); speck(g, w, h, [b, '#ffffff', '#000000'], 500, .12, 1, 2.5, R); },
  leaves: (g, w, h, a, b, R) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.save(); g.translate(R() * w, R() * h); g.rotate(R() * 7); g.fillStyle = [b, '#e2912c', '#c4481f', '#f0be3c'][i % 4]; g.globalAlpha = .75; const s = 8 + R() * 12; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * .8, -s * .2, 0, s); g.quadraticCurveTo(-s * .8, -s * .2, 0, -s); g.fill(); g.restore(); } g.globalAlpha = 1; },
  tiles: (g, w, h, a, b) => { g.fillStyle = b; g.fillRect(0, 0, w, h); const n = 4, s = w / n; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { const q = g.createLinearGradient(x * s, y * s, x * s + s, y * s + s); q.addColorStop(0, '#fff'); q.addColorStop(.25, a); q.addColorStop(1, a); g.fillStyle = q; g.beginPath(); g.roundRect(x * s + 4, y * s + 4, s - 8, s - 8, 10); g.fill(); } },
  check: (g, w, h, a, b) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); },
  wood: (g, w, h, a, b, R) => { g.fillStyle = a; g.fillRect(0, 0, w, h); const n = 4; for (let p = 0; p < n; p++) { g.fillStyle = b; g.globalAlpha = R() * .3; g.fillRect(0, p * h / n, w, h / n); for (let i = 0; i < 26; i++) { g.globalAlpha = .06 + R() * .16; g.strokeStyle = b; g.lineWidth = .6 + R() * 2; g.beginPath(); const y = (p + R()) * h / n; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + R() * 12 - 6, w * .6, y + R() * 12 - 6, w, y); g.stroke(); } g.globalAlpha = .7; g.fillStyle = '#2a1508'; g.fillRect(0, p * h / n, w, 2.5); g.fillRect(R() * w, p * h / n, 2.5, h / n); } g.globalAlpha = 1; },
  grid: (g, w, h, a, b) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; for (const [lw, al] of [[14, .12], [6, .3], [2, 1]]) { g.lineWidth = lw; g.globalAlpha = al; g.strokeRect(0, 0, w, h); } g.globalAlpha = 1; },
  dune: (g, w, h, a, b, R) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; for (let y = 0; y < h; y += 16) { g.globalAlpha = .35; g.lineWidth = 5; g.beginPath(); for (let x = -8; x <= w + 8; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4 + y / h * Math.PI * 2) * 6); g.stroke(); } g.globalAlpha = 1; speck(g, w, h, b, 300, .3, .6, 1.6, R); },
  carpet: (g, w, h, a, b, R) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { g.save(); g.translate((x + .5) * w / 2, (y + .5) * h / 2); g.rotate(Math.PI / 4); g.fillRect(-38, -38, 76, 76); g.fillStyle = a; g.fillRect(-22, -22, 44, 44); g.fillStyle = b; g.restore(); } speck(g, w, h, ['#000', '#fff'], 1800, .1, .6, 1.4, R); },
};
export const groundTex = (k, a, b) => paint(512, 512, (g, w, h) => (GROUND[k] || GROUND.plain)(g, w, h, a, b, rng(5)));
// Road: u runs across, v along. pat picks the surface, edge the kerb colours.
export const roadTex = ({ base, alt, edge, pat = 'plain', line = '#fff' }) => paint(512, 1024, (g, w, h) => {
  const R = rng(11), m = 30; g.fillStyle = base; g.fillRect(0, 0, w, h);
  if (pat === 'planks') { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? alt : base; g.globalAlpha = .5 + R() * .4; g.fillRect(0, i * h / 16, w, h / 16); g.globalAlpha = .5; g.fillStyle = '#1b0d04'; g.fillRect(0, i * h / 16, w, 4); g.fillRect(m + 16, i * h / 16 + 28, 6, 6); g.fillRect(w - m - 22, i * h / 16 + 28, 6, 6); } g.globalAlpha = 1; }
  else if (pat === 'cobble') { for (let y = 0; y < 22; y++) for (let x = -1; x < 9; x++) { g.fillStyle = R() < .5 ? alt : base; g.globalAlpha = .4 + R() * .6; g.beginPath(); g.roundRect((x + (y % 2) * .5) * w / 8 + 3, y * h / 22 + 3, w / 8 - 6, h / 22 - 6, 14); g.fill(); } g.globalAlpha = 1; }
  else if (pat === 'tiles') { for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? alt : base; g.fillRect(x * w / 4, y * h / 8, w / 4, h / 8); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(x * w / 4, y * h / 8, w / 4, h / 8); } }
  else if (pat === 'ruler') { g.fillStyle = alt; for (let i = 0; i < 64; i++) { const l = i % 8 === 0 ? 90 : i % 4 === 0 ? 62 : 34; g.fillRect(m, i * h / 64, l, 3); g.fillRect(w - m - l, i * h / 64, l, 3); } g.font = 'bold 46px sans-serif'; for (let i = 0; i < 8; i++) { g.save(); g.translate(m + 128, i * h / 8 + 8); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(i + 1, 0, 0); g.restore(); } }
  else if (pat === 'neon') { g.strokeStyle = alt; for (const [lw, al] of [[10, .2], [3, .9]]) { g.lineWidth = lw; g.globalAlpha = al; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(m, i * h / 8 + 90); g.lineTo(w / 2, i * h / 8); g.lineTo(w - m, i * h / 8 + 90); g.stroke(); } } g.globalAlpha = 1; }
  else { speck(g, w, h, alt, 420, .35, 3, 16, R); speck(g, w, h, ['#000', '#fff', alt], 1500, .13, .8, 2.2, R); g.globalAlpha = .13; g.fillStyle = '#000'; g.fillRect(w * .24, 0, 46, h); g.fillRect(w * .76 - 46, 0, 46, h); g.globalAlpha = 1; }
  if (line) { g.fillStyle = line; g.globalAlpha = .85; for (let i = 0; i < 4; i++) g.fillRect(w / 2 - 5, i * h / 4 + 40, 10, 130); g.fillRect(m + 9, 0, 6, h); g.fillRect(w - m - 15, 0, 6, h); g.globalAlpha = 1; }
  for (let i = 0; i < 16; i++) { g.fillStyle = edge[i % 2]; g.fillRect(0, i * h / 16, m, h / 16); g.fillRect(w - m, i * h / 16, m, h / 16); }
  const q = g.createLinearGradient(0, 0, m, 0); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = q; g.fillRect(0, 0, m, h); g.save(); g.translate(w, 0); g.scale(-1, 1); g.fillRect(0, 0, m, h); g.restore();
}, true, 16);
export const chevTex = (a, b) => paint(128, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = -1; i < 3; i++) { const y = i * 128; g.beginPath(); g.moveTo(8, y + 100); g.lineTo(64, y + 36); g.lineTo(120, y + 100); g.lineTo(120, y + 136); g.lineTo(64, y + 74); g.lineTo(8, y + 136); g.fill(); } });
export const stripeTex = (a, b) => paint(128, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 96, 128); g.lineTo(i * 64 + 64, 128); g.fill(); } });

/* ── shaders ── */
export const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export function skyMat(t) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(t.sky[0]) }, b: { value: new THREE.Color(t.sky[1]) }, c: { value: new THREE.Color(t.sky[2] || t.sky[1]) }, sun: { value: new V(...t.sun[2]).normalize() }, sc: { value: new THREE.Color(t.sun[0]) }, stars: { value: t.stars || 0 }, clouds: { value: t.clouds || 0 }, aur: { value: t.aurora || 0 }, time: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,sun,sc;uniform float stars,clouds,aur,time,flash;${NOISE}void main(){vec3 n=normalize(d);float y=n.y;vec3 k=mix(b,a,smoothstep(0.,.65,y));k=mix(c,k,smoothstep(-.12,.16,y));float s=max(dot(n,sun),0.);k+=sc*(pow(s,900.)*3.+pow(s,60.)*.22+pow(s,8.)*.12);
      if(stars>0.&&y>0.){vec2 p=n.xz/(y+.35)*42.;vec2 i=floor(p);float r=h21(i);vec2 f=fract(p)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.6;k+=stars*step(.86,r)*smoothstep(.12,0.,length(f))*(.6+.4*sin(time*3.+r*90.))*smoothstep(0.,.2,y);}
      if(clouds>0.&&y>.01){vec2 p=n.xz/(y+.12)*1.3+time*.012;float q=smoothstep(.48,.8,fbm(p));float l=fbm(p+sun.xz*.25);k=mix(k,mix(vec3(1.),c,.25)*(1.1-l*.35),q*clouds*smoothstep(.0,.2,y));}
      if(aur>0.&&y>.05){vec2 p=n.xz/(y+.25);float w=fbm(vec2(p.x*1.4+time*.05,p.y*.5));float q=smoothstep(.12,0.,abs(w-.5))*smoothstep(.05,.3,y);k+=aur*q*mix(vec3(.1,.9,.5),vec3(.5,.2,.9),fbm(p*2.+time*.1));}
      k+=flash*vec3(.6,.65,.9);gl_FragColor=vec4(k,1.);#include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace(/;#include/g, ';\n#include') });
}
export function liquidMat(kind, color, fog) {
  const lava = kind === 'lava' ? 1 : 0; return new THREE.ShaderMaterial({ transparent: !lava, depthWrite: !!lava, uniforms: { c: { value: new THREE.Color(color) }, f: { value: new THREE.Color(fog[0]) }, fn: { value: fog[1] }, ff: { value: fog[2] }, time: { value: 0 }, op: { value: kind === 'swamp' ? .9 : .68 } },
    vertexShader: 'varying vec3 w;varying float dz;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 m=viewMatrix*p;dz=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 w;varying float dz;uniform vec3 c,f;uniform float time,op,fn,ff;${NOISE}void main(){vec2 p=w.xz*.09;float n=fbm(p+vec2(time*.12,time*.07)),m=fbm(p*1.7-vec2(time*.1,-time*.05)+n);vec3 k;float a=op;
      ${lava ? 'float q=smoothstep(.32,.72,m);k=mix(vec3(2.6,.75,.08),c*.14,q);k+=vec3(1.6,.9,.2)*smoothstep(.3,.2,m);a=1.;' : 'vec3 v=normalize(cameraPosition-w);float fr=pow(clamp(1.-v.y,0.,1.),3.);k=mix(c*.75,c*1.25+.08,m);float g=smoothstep(.035,.0,abs(m-.5));k+=g*.32;k=mix(k,f,fr*.45);a=mix(op,.96,fr);'}
      k=mix(k,f,smoothstep(fn,ff,dz));gl_FragColor=vec4(k,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
export const bubbleMat = (c = '#bfefff', k = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, k: { value: k }, time: { value: 0 } },
  vertexShader: 'varying vec3 n,v;varying vec3 o;void main(){o=position;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 m=modelViewMatrix*p;v=normalize(-m.xyz);vec3 q=normal;\n#ifdef USE_INSTANCING\nq=mat3(instanceMatrix)*q;\n#endif\nn=normalize(normalMatrix*q);gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 n,v,o;uniform vec3 c;uniform float k,time;void main(){float f=pow(max(0.,1.-abs(dot(n,v))),2.);vec3 r=.5+.5*cos(6.28*(f*1.3+o.y*.3+time*.2+vec3(0.,.33,.67)));gl_FragColor=vec4((mix(c,r,.45)*f*1.5+pow(max(dot(n,normalize(vec3(.4,.8,.5))),0.),40.)*1.6)*k,1.);\n#include <colorspace_fragment>\n}` });
// Soft light along the outline, makes small shiny things pop.
export function rim(m, c = '#ffffff', k = .45) { const u = { value: new THREE.Color(c).multiplyScalar(k) }; m.onBeforeCompile = s => { s.uniforms.rimC = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>', 'outgoingLight+=rimC*pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);\n#include <opaque_fragment>'); }; m.userData.rim = u; return m; }

/* ── particles: one draw call for glowing ones, one for solid ones ── */
const SPR = { dot: 0, puff: 1, star: 2, ring: 3, conf: 4, leaf: 5, drop: 6, flake: 7 };
let atlas; const mkAtlas = () => atlas ||= (() => { const t = paint(1024, 128, g => {
  const at = (i, f) => { g.save(); g.translate(i * 128 + 64, 64); f(); g.restore(); }, rad = (r, a) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, al] of a) q.addColorStop(o, `rgba(255,255,255,${al})`); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); }; g.fillStyle = '#fff';
  at(0, () => rad(60, [[0, 1], [.18, .72], [.45, .24], [1, 0]])); at(1, () => { for (let i = 0; i < 9; i++) { const a = i * .7; g.save(); g.translate(Math.cos(a) * 24, Math.sin(a) * 24); rad(40, [[0, .5], [.45, .28], [1, 0]]); g.restore(); } });
  at(2, () => { rad(30, [[0, 1], [1, 0]]); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 60, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }); at(3, () => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 48, 0, 7); g.stroke(); });
  at(4, () => g.fillRect(-36, -22, 72, 44)); at(5, () => { g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(48, -10, 0, 56); g.quadraticCurveTo(-48, -10, 0, -56); g.fill(); }); at(6, () => { g.beginPath(); g.moveTo(0, -54); g.quadraticCurveTo(44, 10, 0, 50); g.quadraticCurveTo(-44, 10, 0, -54); g.fill(); });
  at(7, () => { g.strokeStyle = '#fff'; g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-46, 0); g.lineTo(46, 0); g.stroke(); } });
}, false, 1); t.premultiplyAlpha = false; return t; })();
export class Particles {
  constructor(max, add) {
    this.max = max; this.n = 0; this.head = 0; this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.dat = new Float32Array(max * 3); this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max); this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.g = new Float32Array(max); this.dr = new Float32Array(max); this.rv = new Float32Array(max); this.al = new Float32Array(max);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('pc', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('pd', new THREE.BufferAttribute(this.dat, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: mkAtlas() }, h: { value: 800 } },
      vertexShader: 'attribute vec4 pc;attribute vec3 pd;varying vec4 c;varying vec2 q;uniform float h;void main(){c=pc;q=pd.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(pd.x*h/max(.1,-m.z),h*.2);c.a*=smoothstep(1.5,6.,-m.z);if(pc.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: 'uniform sampler2D t;varying vec4 c;varying vec2 q;void main(){vec2 p=gl_PointCoord-.5;float s=sin(q.y),o=cos(q.y);p=mat2(o,-s,s,o)*p*1.3;if(abs(p.x)>.5||abs(p.y)>.5)discard;vec4 k=texture2D(t,vec2((q.x+p.x+.5)/8.,.5-p.y));gl_FragColor=vec4(c.rgb,c.a*k.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 9 : 8; this.K = new Map();
  }
  // o: { x,y,z, vx,vy,vz, c, life, s0, s1, g (gravity), dr (drag), spr, a, glow }
  emit(o) {
    const i = this.head; this.head = (this.head + 1) % this.max; const j = i * 3; this.pos[j] = o.x; this.pos[j + 1] = o.y; this.pos[j + 2] = o.z; this.vel[j] = o.vx || 0; this.vel[j + 1] = o.vy || 0; this.vel[j + 2] = o.vz || 0; let c = this.K.get(o.c); if (!c) { c = new THREE.Color(o.c); this.K.set(o.c, c); } const m = o.glow || 1; this.col[i * 4] = c.r * m; this.col[i * 4 + 1] = c.g * m; this.col[i * 4 + 2] = c.b * m; this.col[i * 4 + 3] = this.al[i] = o.a ?? 1;
    this.life[i] = o.life || .6; this.age[i] = 0; this.s0[i] = o.s0 ?? .4; this.s1[i] = o.s1 ?? 0; this.g[i] = o.g || 0; this.dr[i] = o.dr || 0; this.dat[j] = this.s0[i]; this.dat[j + 1] = SPR[o.spr] || 0; this.dat[j + 2] = o.rot ?? Math.random() * 6; this.rv[i] = o.rv ?? 0;
  }
  burst(n, o, sp, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), s = sp * (.35 + Math.random() * .65); this.emit({ ...o, c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c, vx: (o.vx || 0) + Math.cos(a) * r * s, vy: (o.vy || 0) + Math.abs(e) * s + up, vz: (o.vz || 0) + Math.sin(a) * r * s, life: (o.life || .6) * (.6 + Math.random() * .6), rv: (Math.random() - .5) * 12 }); } }
  update(dt) {
    for (let i = 0; i < this.max; i++) { if (this.life[i] <= 0) continue; const a = this.age[i] += dt, L = this.life[i], j = i * 3; if (a >= L) { this.life[i] = 0; this.col[i * 4 + 3] = 0; continue; } const u = a / L, d = this.dr[i] ? Math.exp(-this.dr[i] * dt) : 1; this.vel[j] *= d; this.vel[j + 1] = this.vel[j + 1] * d - this.g[i] * dt; this.vel[j + 2] *= d; this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt; this.dat[j] = this.s0[i] + (this.s1[i] - this.s0[i]) * u; this.dat[j + 2] += this.rv[i] * dt; this.col[i * 4 + 3] = this.al[i] * (u < .1 ? u * 10 : Math.min(1, (1 - u) * 1.8)); }
    const A = this.geo.attributes; A.position.needsUpdate = A.pc.needsUpdate = A.pd.needsUpdate = true;
  }
}
// Skid marks and light trails: a ring buffer of quads.
export class Ribbon {
  constructor(max, add) { this.max = max; this.i = 0; this.P = new Float32Array(max * 12); this.C = new Float32Array(max * 16); this.born = new Float32Array(max).fill(-99); this.al = new Float32Array(max); const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 4)); const I = []; for (let q = 0; q < max; q++) I.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2); g.setIndex(I); this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -3 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.last = new Map(); this.t = 0; }
  // Adds a piece from the previous point with this key to (x,y,z), w wide across (nx, nz) or upright.
  add(key, x, y, z, nx, nz, w, c, a, up = 0) { const l = this.last.get(key), p = { a: [x - nx * w, y, z - nz * w], b: [x + nx * w, y + up, z + nz * w], t: this.t }; this.last.set(key, p); if (!l || this.t - l.t > .12) return; const i = this.i; this.i = (i + 1) % this.max; this.P.set([...l.a, ...l.b, ...p.a, ...p.b], i * 12); col.set(c); for (let q = 0; q < 4; q++) this.C.set([col.r, col.g, col.b, a], i * 16 + q * 4); this.al[i] = a; this.born[i] = this.t; }
  update(dt, life) { this.t += dt; for (let i = 0; i < this.max; i++) { const g = this.t - this.born[i]; if (g > life + .2) continue; const a = Math.max(0, 1 - g / life) * this.al[i]; for (let q = 0; q < 4; q++) this.C[i * 16 + q * 4 + 3] = a; } this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true; }
}
// Last screen pass: speed blur from the centre, toy-camera blur top and bottom, colour split, vignette.
export const FinalShader = { uniforms: { tDiffuse: { value: null }, boost: { value: 0 }, tilt: { value: 1 }, wet: { value: 0 }, dark: { value: 0 }, hit: { value: 0 }, asp: { value: 1.7 }, time: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float boost,tilt,wet,dark,hit,asp,time;void main(){vec2 p=u;if(wet>0.)p+=wet*.004*vec2(sin(u.y*22.+time*3.),cos(u.x*18.+time*2.6));vec2 d=p-vec2(.5,.46);float r=length(d*vec2(asp,1.));vec3 c=vec3(0.);float bl=boost*smoothstep(.16,.9,r)*.085,tl=tilt*(smoothstep(.72,1.,u.y)+smoothstep(.2,0.,u.y)*.8)*.0042;
    for(int i=0;i<8;i++){float f=float(i)/7.;vec2 q=p-d*bl*f+vec2(cos(float(i)*2.4)*.6,sin(float(i)*2.4))*tl*sqrt(f)*1.6;c+=min(texture2D(tDiffuse,q).rgb,vec3(6.));}c/=8.;float ab=(boost*.0022+hit*.006)*r;if(ab>.0002){c.r=mix(c.r,texture2D(tDiffuse,p+d*ab).r,.8);c.b=mix(c.b,texture2D(tDiffuse,p-d*ab).b,.8);}
    c=mix(c,c*vec3(.45,.85,1.05)+vec3(0.,.03,.05),wet*.6);c*=1.-smoothstep(.5,1.25,r)*.42;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c*=1.-dark*smoothstep(.12,.62,r)*.92;gl_FragColor=vec4(c,1.);}` };
