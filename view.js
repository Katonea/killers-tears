// PROTOTYPE - NOT FOR PRODUCTION
// Everything drawn in 3D. Reads the sim, never changes it.
(() => {
'use strict';
const { HALF, ROLES } = KT, T3 = THREE;
const V = (x, y, z) => new T3.Vector3(x, y, z), C = c => new T3.Color(c);
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a); // looks only, never rules
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);
const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

// ---- geometry: many coloured parts baked into one mesh ----
const _m = new T3.Matrix4(), _e = new T3.Euler(), _q = new T3.Quaternion();
function mat(p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) { return new T3.Matrix4().compose(V(...p), new T3.Quaternion().setFromEuler(new T3.Euler(...r)), V(...(typeof s === 'number' ? [s, s, s] : s))); }
function bake(parts) { // [geometry, colour, position, rotation, scale]
  const P = [], NN = [], U = [], K = [];
  for (const [g0, col, p, r, s] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(mat(p, r, s)); const c = C(col);
    P.push(g.attributes.position.array); NN.push(g.attributes.normal.array); U.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
    const k = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < k.length; i += 3) { k[i] = c.r; k[i + 1] = c.g; k[i + 2] = c.b; } K.push(k);
  }
  const cat = a => { const o = new Float32Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(cat(P), 3)); g.setAttribute('normal', new T3.BufferAttribute(cat(NN), 3)); g.setAttribute('uv', new T3.BufferAttribute(cat(U), 2)); g.setAttribute('color', new T3.BufferAttribute(cat(K), 3)); return g;
}
const box = (x, y, z) => new T3.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new T3.CylinderGeometry(a, b, h, n), cap = (r, h) => new T3.CapsuleGeometry(r, h, 4, 10), sph = (r, a = 14, b = 10) => new T3.SphereGeometry(r, a, b), cone = (r, h, n = 10) => new T3.ConeGeometry(r, h, n), tor = (r, t, arc = 6.283) => new T3.TorusGeometry(r, t, 6, 18, arc);
const std = (o = {}) => new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
function paint(size, draw, repeat) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(repeat, repeat); } return t; }
const groundTex = () => paint(512, (x, n) => {
  x.fillStyle = '#4a4a3c'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { const v = rand(); x.fillStyle = v < .4 ? `rgba(28,30,22,${rand(.5)})` : v < .75 ? `rgba(96,98,70,${rand(.4)})` : `rgba(122,104,78,${rand(.35)})`; const s = rand(1, 7); x.beginPath(); x.ellipse(rand(n), rand(n), s, s * rand(.3, 1), rand(3), 0, 7); x.fill(); }
  for (let i = 0; i < 2600; i++) { x.strokeStyle = `rgba(${rand(70, 120) | 0},${rand(84, 126) | 0},62,.5)`; const a = rand(n), b = rand(n); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rand(-4, 4), b - rand(4, 11)); x.stroke(); }
}, 26);
const brickTex = () => paint(256, (x, n) => {
  x.fillStyle = '#3b342f'; x.fillRect(0, 0, n, n);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const l = rand(24, 40); x.fillStyle = `hsl(${rand(8, 24)},${rand(16, 34)}%,${l}%)`; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 24, 60, 6); }
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${rand() < .5 ? '16,20,14' : '150,140,120'},${rand(.22)})`; x.fillRect(rand(n), rand(n), rand(1, 6), rand(1, 6)); }
}, 1);
const puffTex = () => paint(128, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });

// ---- figures ----
const JACKET = ['#c9a13a', '#dfe5e8', '#d8762a', '#4f9fb8', '#39424a', '#7a5a3a', '#6d7d4a', '#b8427c'];
const PANTS = ['#4a5060', '#5a6470', '#3e4a6a', '#2a2e38', '#22262c', '#4a4238', '#3c4432', '#3a5a4a'];
const BUILD = [[1, 1], [1, 1], [1.16, .98], [.9, 1.04], [.96, .97], [1.14, 1.06], [1.05, 1], [1, 1.02]]; // width, height
const SKIN = ['#d9a883', '#b98560', '#8a5a3c', '#e6bfa0'], HAIR = '#2a1d16';
const bodyGeo = () => ({
  torso: bake([[cap(.17, .3), '#fff', [0, .28, 0], [0, 0, 0], [1.12, 1, .78]], [box(.36, .09, .24), '#555', [0, .03, 0]], [cyl(.075, .1, .1), '#fff', [0, .56, 0]], [box(.02, .42, .02), '#777', [0, .28, -.135]]]),
  head: bake([[sph(.125), '#fff', [0, .12, 0], [0, 0, 0], [.92, 1.12, 1]], [cyl(.055, .06, .1), '#ddd', [0, -.01, 0]], [sph(.135, 14, 8), HAIR, [0, .155, .022], [.25, 0, 0], [.96, .98, .98]], [box(.03, .04, .04), '#eee', [0, .1, -.125]], [sph(.018, 6, 5), '#111', [-.045, .135, -.112]], [sph(.018, 6, 5), '#111', [.045, .135, -.112]], [box(.05, .012, .02), '#7a3a34', [0, .05, -.112]]]),
  uarm: bake([[cyl(.062, .05, .3), '#fff', [0, -.13, 0]], [sph(.075, 10, 8), '#fff', [0, .01, 0]]]),
  larm: bake([[cyl(.05, .038, .26), '#fff', [0, -.12, 0]], [sph(.051, 8, 6), '#fff', [0, 0, 0]], [sph(.05, 8, 6), '#c49a7c', [0, -.27, 0], [0, 0, 0], [.8, 1.1, 1]]]),
  uleg: bake([[cyl(.092, .07, .46), '#fff', [0, -.2, 0]]]),
  lleg: bake([[cyl(.07, .05, .42), '#fff', [0, -.2, 0]], [sph(.071, 8, 6), '#fff', [0, 0, 0]], [box(.1, .08, .24), '#444', [0, -.41, -.04]]]),
});
const gearGeo = () => [ // one outline per ability
  { at: 'hand', geo: bake([[cyl(.035, .035, .24), '#d8b93a', [0, -.3, -.1], [1.57, 0, 0]], [cyl(.075, .04, .09), '#222', [0, -.3, -.26], [1.57, 0, 0]], [cyl(.06, .06, .02), '#fffbe0', [0, -.3, -.31], [1.57, 0, 0]]]), head: bake([[sph(.145, 14, 6), '#c9a13a', [0, .17, .01], [0, 0, 0], [1, .85, 1]], [box(.2, .02, .16), '#a88428', [0, .19, -.18]]]) },
  { at: 'torso', geo: bake([[box(.44, .52, .24), '#f2f2ee', [0, .32, .25]], [box(.09, .3, .02), '#c8211c', [0, .32, .38]], [box(.3, .09, .02), '#c8211c', [0, .32, .38]], [box(.46, .06, .26), '#9aa', [0, .58, .25]]]) },
  { at: 'hand', geo: bake([[box(.13, .18, .4), '#b3352a', [0, -.42, 0]], [box(.03, .06, .2), '#222', [0, -.3, 0]]]), head: bake([[sph(.165, 16, 8), '#ffc928', [0, .19, .01], [0, 0, 0], [1, .8, 1.06]], [cyl(.23, .23, .02, 18), '#ffc928', [0, .17, -.02]], [box(.04, .05, .32), '#e0a810', [0, .32, 0]]]) },
  { at: 'head', geo: bake([[tor(.128, .02), '#ff4d3a', [0, .18, 0], [1.57, 0, 0]], [cap(.045, .34), '#a33b1e', [0, .06, .24], [-.75, 0, 0]], [sph(.05, 8, 6), '#ff4d3a', [0, .2, .14]]]) },
  { at: 'torso', geo: bake([[cone(.4, 1.12, 9), '#20262b', [0, .04, .06], [-.06, 0, 0], [1, 1, .8]]]), head: bake([[cone(.21, .42, 10), '#20262b', [0, .2, .06], [-.45, 0, 0]], [sph(.158, 12, 8), '#20262b', [0, .13, .045]]]) },
  { at: 'torso', geo: bake([[box(.09, 1.15, .06), '#8d959c', [0, .34, .24], [0, 0, .7]], [tor(.13, .05, 4.6), '#a8b0b6', [-.42, .83, .24], [0, 0, 2.9]], [tor(.1, .04, 4.6), '#a8b0b6', [.4, -.12, .24], [0, 0, -.2]]]) },
  { at: 'head', geo: bake([[sph(.14, 12, 8), '#2f3528', [0, .1, -.03], [0, 0, 0], [1, 1.05, 1]], [cyl(.05, .06, .12), '#6b7558', [-.09, .02, -.15], [1.2, 0, .5]], [cyl(.05, .06, .12), '#6b7558', [.09, .02, -.15], [1.2, 0, -.5]], [cyl(.045, .045, .02), '#e8f0b0', [-.055, .14, -.15], [1.57, 0, 0]], [cyl(.045, .045, .02), '#e8f0b0', [.055, .14, -.15], [1.57, 0, 0]]]), torso: bake([[cyl(.06, .06, .3), '#8a9a5a', [-.13, .35, .2]], [cyl(.06, .06, .3), '#8a9a5a', [0, .35, .22]], [cyl(.06, .06, .3), '#8a9a5a', [.13, .35, .2]]]) },
  { at: 'head', geo: bake([[cone(.12, .42, 12), '#ffd23a', [0, .42, 0]], [tor(.1, .018), '#e83a7a', [0, .32, 0], [1.57, 0, 0]], [sph(.05, 8, 6), '#e83a7a', [0, .64, 0]]]), torso: bake([[tor(.17, .075), '#5fd0c0', [0, .5, 0], [1.57, 0, 0], [1, 1, .7]], [cone(.09, .3, 5), '#5fd0c0', [0, .36, -.2], [3.1, 0, 0]]]) },
];

function killerFigure() { // the weeping mask
  const g = new T3.Group();
  const mesh = (parts, o) => { const m = new T3.Mesh(bake(parts), std(o)); m.castShadow = true; g.add(m); return m; };
  mesh([[cap(.36, .6), '#2b2622', [0, 1.38, 0], [0, 0, 0], [1.2, 1, .8]], [cone(.62, 1.35, 14), '#241f1d', [0, .72, .02], [0, 0, 0], [1, 1, .75]], [cyl(.4, .6, 1.05, 16, 1), '#4e3226', [0, .98, -.06], [0, 0, 0], [.62, 1, .72]], [box(.8, .07, .62), '#171412', [0, 1.02, 0]],
    [cyl(.13, .17, .66), '#332c27', [-.53, 1.42, 0], [0, 0, -.24]], [cyl(.13, .17, .66), '#332c27', [.53, 1.42, 0], [0, 0, .24]], [sph(.19), '#2b2622', [-.44, 1.72, 0]], [sph(.19), '#2b2622', [.44, 1.72, 0]], [cyl(.1, .075, .5), '#6f5a4c', [-.64, .92, -.08], [.3, 0, -.08]], [cyl(.1, .075, .5), '#6f5a4c', [.64, .92, -.08], [.3, 0, .08]], [sph(.095), '#5f4c40', [-.66, .64, -.17], [0, 0, 0], [.9, 1.2, 1.1]], [sph(.095), '#5f4c40', [.66, .64, -.17], [0, 0, 0], [.9, 1.2, 1.1]], [box(.62, .05, .06), '#4a2f24', [0, 1.66, -.27], [0, 0, .5]],
    [cyl(.17, .24, .2), '#4a3a32', [0, 1.98, 0]], [sph(.27), '#1c1817', [0, 2.2, .04], [0, 0, 0], [.95, 1.15, 1]], [cone(.4, .55, 12), '#1f1a19', [0, 2.12, .14], [-.25, 0, 0], [1, 1, .7]], [box(.24, .2, .4), '#15110f', [-.22, .1, -.06]], [box(.24, .2, .4), '#15110f', [.22, .1, -.06]]]);
  mesh([[sph(.235, 24, 18), '#ece5d6', [0, 2.19, -.09], [0, 0, 0], [.88, 1.18, .82]], [box(.05, .14, .06), '#e0d8c8', [0, 2.16, -.285], [-.15, 0, 0]]], { roughness: .45 });
  mesh([[sph(.05, 12, 8), '#050404', [-.085, 2.245, -.255], [0, .3, -.35], [1.25, .7, .5]], [sph(.05, 12, 8), '#050404', [.085, 2.245, -.255], [0, -.3, .35], [1.25, .7, .5]], [tor(.07, .011, 2.4), '#2a1512', [0, 1.965, -.262], [.25, 0, .37]]], { roughness: 1 });
  const tears = new T3.Mesh(bake([[box(.017, .2, .012), '#fff', [-.09, 2.11, -.277], [-.12, .3, 0]], [sph(.02, 8, 6), '#fff', [-.092, 2.005, -.268], [0, 0, 0], [.9, 1.4, .7]], [box(.013, .13, .012), '#fff', [.095, 2.145, -.276], [-.1, -.3, 0]], [sph(.016, 8, 6), '#fff', [.096, 2.075, -.274], [0, 0, 0], [.9, 1.4, .7]]]), new T3.MeshBasicMaterial({ color: '#8fd4ff' }));
  g.add(tears); g.tears = tears;
  const w = new T3.Mesh(cleaverGeo(), std({ metalness: .35, roughness: .5 })); w.position.set(.68, .6, -.24); w.rotation.set(2.6, 0, .1); w.castShadow = true; g.add(w);
  return g;
}
function cleaverGeo() { // grip at the origin, blade up +y, edge toward -z
  const s = new T3.Shape(); s.moveTo(0, 0); s.lineTo(.3, .02); s.lineTo(.33, .12); s.lineTo(.29, .2); s.lineTo(.34, .3); s.lineTo(.31, .42); s.lineTo(.36, .55); s.lineTo(.3, .66); s.lineTo(.06, .62); s.lineTo(0, .5); s.closePath();
  const e = new T3.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelSize: .012, bevelThickness: .008, bevelSegments: 1 });
  return bake([[e, '#a9aeb2', [.01, .22, .06], [0, Math.PI / 2, 0]], [cyl(.032, .038, .42), '#5b3a24', [0, .02, 0]], [tor(.038, .012), '#1c1816', [0, .2, 0], [1.57, 0, 0]], [tor(.038, .012), '#1c1816', [0, -.12, 0], [1.57, 0, 0]], [box(.05, .06, .1), '#3a3a3a', [0, .23, .02]]]);
}

class View {
  constructor(canvas, cheap, light) { // light: phones
    this.cheap = cheap; this.light = light; this.budget = light ? 6e5 : 1.25e6; /* pixels drawn; 1.25e6 holds 60 fps on an M1 */
    const r = this.r = new T3.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(cheap ? .5 : Math.min(devicePixelRatio, 1.5)); r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = !cheap; r.shadowMap.type = T3.PCFShadowMap;
    this.cam = new T3.PerspectiveCamera(78, 1, .08, 220); this.cam.rotation.order = 'YXZ';
    this.vcam = new T3.PerspectiveCamera(62, 1, .01, 10);
    this.shake = 0; this.time = 0; this.tex = { ground: groundTex(), brick: brickTex(), puff: puffTex() };
    this.vm = this.makeHands();
  }
  build(sim) { // a new night
    this.scene?.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.comp?.passes.forEach(p => p.dispose?.()); this.comp?.dispose(); this.moon?.shadow.dispose();
    const S = this.scene = new T3.Scene(), m = sim.map; this.sim = sim; this.anim = sim.s.map(() => ({ ph: rand(6), v: 0, yaw: 0, fall: 0 }));
    S.background = C('#141c2c'); S.fog = new T3.FogExp2('#1a2436', .026);
    S.add(new T3.HemisphereLight('#8fa6d8', '#2a2420', 1.5));
    const moon = this.moon = new T3.DirectionalLight('#a9c2ff', 2.1); moon.castShadow = true; moon.shadow.mapSize.setScalar(this.light ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 140 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .04; S.add(moon, moon.target);
    const eye = this.eye = new T3.SpotLight('#ffb59a', 17, 32, .78, .8, .85); S.add(eye, eye.target);
    this.lamps = [0, 1, 2, 3].map(() => { const l = new T3.PointLight('#ffd98a', 0, 34, 1.5); S.add(l); return l; });
    const add = (geo, o, shadow = true) => { const x = new T3.Mesh(geo, o); x.castShadow = x.receiveShadow = shadow; S.add(x); return x; };
    this.plants = []; const inst = (geo, material, n, shadow = true) => { const x = new T3.InstancedMesh(geo, material, n); x.frustumCulled = false; x.castShadow = shadow; x.receiveShadow = shadow; S.add(x); return x; };
    this.inst = inst;
    // sky
    const moonDisc = new T3.Mesh(new T3.CircleGeometry(7, 40), new T3.MeshBasicMaterial({ color: '#dfe8ff', fog: false })); moonDisc.position.set(-70, 78, -120); moonDisc.lookAt(0, 0, 0); S.add(moonDisc);
    const halo = new T3.Sprite(new T3.SpriteMaterial({ map: this.tex.puff, color: '#6c86c8', fog: false, transparent: true, opacity: .55, depthWrite: false })); halo.position.copy(moonDisc.position); halo.scale.setScalar(80); S.add(halo); this.sky = [moonDisc, halo];
    // ground
    const g = new T3.PlaneGeometry(260, 260, 60, 60); g.rotateX(-Math.PI / 2); const gp = g.attributes.position; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), o = Math.max(Math.abs(x), Math.abs(z)) - HALF - 3; if (o > 0) gp.setY(i, Math.min(6, o * .16) + rand(.5)); } g.computeVertexNormals();
    this.tex.ground.repeat.set(56, 56); const gm = add(g, new T3.MeshStandardMaterial({ map: this.tex.ground, roughness: 1 })); gm.castShadow = false;
    // walls
    const walls = [];
    for (const b of m.boxes) if (!b.gen) {
      const w = new T3.BoxGeometry(b.hx * 2, b.h, b.hz * 2), u = w.attributes.uv, nr = w.attributes.normal; // bricks keep one size
      for (let i = 0; i < u.count; i++) { const L = Math.abs(nr.getX(i)) > .5 ? b.hz * 2 : b.hx * 2; u.setXY(i, u.getX(i) * L / 1.5, u.getY(i) * (Math.abs(nr.getY(i)) > .5 ? b.hz * 2 : b.h) / 1.5); }
      walls.push([w, '#fff', [b.x, b.h / 2, b.z]]);
      for (let i = 0; i < (b.hx + b.hz) * 2; i++) { const e = rand(-1, 1); walls.push([box(rand(.3, .8), rand(.1, .5), rand(.3, .62)), '#bbb', [b.x + (b.horiz ? e * (b.hx - .3) : 0), b.h + .05, b.z + (b.horiz ? 0 : e * (b.hz - .3))], [0, b.horiz ? 0 : 1.57, 0]]); }
    }
    for (const w of m.windows) { walls.push([box(w.hx * 2, 1, w.hz * 2), '#ccc', [w.x, .5, w.z]], [box(w.hx * 2, .75, w.hz * 2), '#ccc', [w.x, 2.72, w.z]]); }
    add(bake(walls), std({ map: this.tex.brick, roughness: .95 }));
    const wood = []; for (const w of m.windows) wood.push([box(w.horiz ? w.hx * 2 + .1 : .86, .09, w.horiz ? .86 : w.hz * 2 + .1), '#8a6a48', [w.x, 1.04, w.z]]);
    for (let i = -HALF; i < HALF; i += 2) for (const [x, z, h] of [[i + 1, -HALF, 1], [i + 1, HALF, 1], [-HALF, i + 1, 0], [HALF, i + 1, 0]]) { const y = rand(1.7, 2.5); for (let k = -.75; k < 1; k += .5) wood.push([box(h ? .4 : .07, y + rand(.4), h ? .07 : .4), rand() < .5 ? '#4e3f33' : '#5d4b3b', [x + (h ? k : 0), y / 2, z + (h ? 0 : k)], [h ? 0 : rand(-.05, .05), 0, h ? rand(-.05, .05) : 0]]); wood.push([box(h ? 2 : .1, .14, h ? .1 : 2), '#43362c', [x, 1.2, z]]); }
    add(bake(wood), std());
    // trees, rocks, grass
    const dead = []; const branch = (p, dir, len, rad, d) => { const e = p.clone().addScaledVector(dir, len), q = new T3.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), r2 = new T3.Euler().setFromQuaternion(q); dead.push([cyl(rad * .6, rad, len, 6), '#6b5c50', [(p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2], [r2.x, r2.y, r2.z]]); if (d) for (let i = 0; i < (d > 2 ? 2 : 3); i++) branch(e, dir.clone().add(V(rand(-.8, .8), rand(-.1, .5), rand(-.8, .8))).normalize(), len * rand(.55, .8), rad * .58, d - 1); };
    branch(V(0, 0, 0), V(.03, 1, .05).normalize(), 2.6, .3, 4);
    const pine = [[cyl(.13, .28, 4, 7), '#4a3a2e', [0, 2, 0]]]; for (let i = 0; i < 6; i++) pine.push([cone(1.9 - i * .27, 1.7, 9), i % 2 ? '#3c5644' : '#33493c', [rand(-.1, .1), 3.6 + i * .95, rand(-.1, .1)], [rand(-.08, .08), rand(3), rand(-.08, .08)]]);
    const ring = []; for (let i = 0; i < 260; i++) { const a = rand(6.283), q = rand(66, 100); ring.push({ x: Math.cos(a) * q * 1.15, z: Math.sin(a) * q * 1.15, s: rand(1, 1.9), a, y: 1 }); }
    const plant = (geo, list, y = 0) => { const x = inst(geo, std({ flatShading: true }), list.length); list.forEach((t, i) => x.setMatrixAt(i, mat([t.x, t.y || y, t.z], [0, t.a, 0], t.s))); this.plants.push(x); };
    plant(bake(dead), m.trees.filter((_, i) => i % 5 < 2)); const pg0 = bake(pine); plant(pg0, m.trees.filter((_, i) => i % 5 >= 2)); plant(pg0, ring); this.plants.at(-1).castShadow = false;
    const rg = new T3.IcosahedronGeometry(.95, 2), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .17 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 - y * 5); rp.setXYZ(i, x * k, y * k * .8, z * k); } rg.computeVertexNormals(); plant(bake([[rg, '#757a80']]), m.rocks, .3);
    const blade = []; for (let i = 0; i < 7; i++) blade.push([cone(.013, rand(.18, .4), 3), rand() < .5 ? '#6f7a4e' : '#87875a', [rand(-.2, .2), .16, rand(-.2, .2)], [rand(-.4, .4), 0, rand(-.4, .4)]]);
    const n = this.cheap ? 800 : this.light ? 1600 : 3800, gr = inst(bake(blade), std(), n, false); for (let i = 0; i < n; i++) gr.setMatrixAt(i, mat([rand(-HALF, HALF), 0, rand(-HALF, HALF)], [0, rand(6), 0], rand(.6, 1.4))); this.plants.push(gr);
    // generators: engine, tank, pistons, flood lamp
    const gen = bake([[box(1.5, .14, 1), '#3a3d40', [0, .12, 0]], [box(.95, .62, .72), '#77604a', [-.12, .52, 0]], [cyl(.25, .25, .8, 14), '#8c3a2a', [-.12, 1.0, 0], [0, 0, 1.57]], [box(.3, .7, .62), '#4c5258', [.55, .55, 0]], [box(.04, .3, .4), '#1c2226', [.72, .66, 0]], [cyl(.06, .06, .8), '#55595c', [-.6, 1.1, .3]], [cyl(.09, .06, .12), '#55595c', [-.6, 1.5, .3]], [cyl(.32, .32, .1, 16), '#2c2f31', [-.66, .55, 0], [0, 0, 1.57]], [box(.08, 1.1, .08), '#33373a', [.72, .5, .46]], [box(.08, 1.1, .08), '#33373a', [.72, .5, -.46]], [box(.08, 1.1, .08), '#33373a', [-.72, .5, .46]], [box(.08, 1.1, .08), '#33373a', [-.72, .5, -.46]], [box(1.5, .07, .07), '#33373a', [0, 1.04, .46]], [box(1.5, .07, .07), '#33373a', [0, 1.04, -.46]],
      [cyl(.06, .09, 6, 8), '#4a4f54', [-.72, 3, -.62]], [box(1.3, .08, .08), '#4a4f54', [-.72, 5.9, -.62]], [box(.5, .34, .2), '#2a2d30', [-1.08, 5.9, -.55], [.45, 0, 0]], [box(.5, .34, .2), '#2a2d30', [-.36, 5.9, -.55], [.45, 0, 0]]]);
    const gi = inst(gen, std({ metalness: .2, roughness: .6 }), 10); this.aura = inst(gen, new T3.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .34, depthTest: false, depthWrite: false, fog: false }), 10, false); this.aura.renderOrder = 5;
    this.pist = inst(bake([[cyl(.05, .05, .26), '#c8ccd0', [0, 0, 0]], [cyl(.075, .075, .08), '#8a8e92', [0, .14, 0]]]), std({ metalness: .5, roughness: .4 }), 40);
    this.glow = m.gens.map(q => { const l = new T3.Mesh(bake([[box(.42, .26, .03), '#fff', [-1.08, 5.86, -.44], [.45, 0, 0]], [box(.42, .26, .03), '#fff', [-.36, 5.86, -.44], [.45, 0, 0]]]), new T3.MeshBasicMaterial({ color: '#222' })); l.position.set(q.x, 0, q.z); S.add(l); return l; });
    m.gens.forEach((q, i) => { gi.setMatrixAt(i, mat([q.x, 0, q.z])); this.aura.setMatrixAt(i, mat([q.x, 0, q.z])); this.aura.setColorAt(i, C('#ff2a1c')); });
    // hooks
    const hook = bake([[cyl(.11, .15, 3.5, 8), '#5a4536', [0, 1.75, 0]], [box(.13, .13, 1.25), '#5a4536', [0, 3.35, -.5]], [box(.09, .09, .9), '#4c392d', [0, 2.98, -.3], [.75, 0, 0]], [cyl(.02, .02, .55), '#99a', [0, 3.05, -1]], [tor(.17, .035, 4.2), '#b8bcc0', [0, 2.62, -1], [0, 1.57, -.6]], [box(.8, .12, .8), '#3c3028', [0, .06, 0], [0, .78, 0]]]);
    const hm = [std({ metalness: .2 }), new T3.MeshBasicMaterial({ color: '#ff3a26', transparent: true, opacity: .5, depthTest: false, depthWrite: false, fog: false })];
    this.hooks = m.hooks.map(h => { const a = add(hook, hm[0]), b = add(hook, hm[1], false); b.renderOrder = 5; for (const x of [a, b]) { x.position.set(h.x, 0, h.z); x.rotation.y = Math.atan2(h.x, h.z); } return { mesh: a, aura: b, rot: a.rotation.y }; });
    // pallets
    const pg = []; for (let i = 0; i < 6; i++) pg.push([box(2, .15, .05), i % 2 ? '#a88352' : '#947146', [0, .15 + i * .29, .06]]); for (const x of [-.85, 0, .85]) pg.push([box(.13, 1.75, .08), '#7d5e3a', [x, .87, 0]]);
    const pgeo = bake(pg), pmat = std(); this.pallets = m.pallets.map(p => { const x = add(pgeo, pmat); x.userData = { f: 0 }; return x; });
    // survivors
    const bg = bodyGeo(), sm = o => std({ roughness: .8, ...o }); this.body = {}; for (const [k, geo] of Object.entries(bg)) this.body[k] = inst(geo, sm(), k === 'torso' || k === 'head' ? sim.s.length : sim.s.length * 2);
    this.gear = []; gearGeo().forEach((q, role) => { for (const at of ['hand', 'torso', 'head']) { const geo = q.at === at ? q.geo : q[at]; if (geo) this.gear.push({ role, at, mesh: inst(geo, sm({ roughness: .55 }), ROLES[role].n) }); } });
    this.last = inst(bake([[cap(.24, 1.1), '#fff', [0, .85, 0]], [sph(.17), '#fff', [0, 1.62, 0]]]), new T3.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: .45, depthTest: false, depthWrite: false, fog: false }), 10, false); this.last.renderOrder = 6;
    const beam = new T3.ConeGeometry(1.3, 7, 20, 8, true); beam.translate(0, -3.5, 0); const bc = new Float32Array(beam.attributes.position.count * 3).map((_, i) => Math.pow(1 + beam.attributes.position.getY(i / 3 | 0) / 7, 1.6)); beam.setAttribute('color', new T3.BufferAttribute(bc, 3)); beam.rotateX(Math.PI / 2); // tip at the lens, opens toward -z
    this.beams = inst(beam, new T3.MeshBasicMaterial({ color: '#fff3c0', vertexColors: true, transparent: true, opacity: .3, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }), 14, false);
    this.flares = Array.from({ length: 14 }, () => { const f = new T3.Sprite(new T3.SpriteMaterial({ map: this.tex.puff, color: '#fff6d0', transparent: true, blending: T3.AdditiveBlending, depthWrite: false })); f.visible = false; S.add(f); return f; });
    // tracks on the ground
    const slash = bake([-.16, 0, .16].map((x, i) => [box(.045, .004, .7), '#fff', [x, .03 + i * .002, rand(-.1, .1)], [0, rand(-.12, .12), 0]]));
    this.scr = { mesh: inst(slash, new T3.MeshBasicMaterial({ color: '#ff5a20', transparent: true, opacity: .85, blending: T3.AdditiveBlending, depthWrite: false }), 1000, false), t: new Float32Array(1000).fill(-99), i: 0, life: 7 };
    const blot = new T3.CircleGeometry(.24, 9); blot.rotateX(-Math.PI / 2); this.bld = { mesh: inst(bake([[blot, '#6e0a08', [0, .02, 0]], [blot, '#820c0a', [.2, .024, .12], [0, 0, 0], .5], [blot, '#820c0a', [-.17, .022, -.16], [0, 0, 0], .4]]), std({ roughness: .25 }), 600, false), t: new Float32Array(600).fill(-99), i: 0, life: 25 };
    for (const q of [this.scr, this.bld]) for (let i = 0; i < q.t.length; i++) q.mesh.setMatrixAt(i, mat([0, -5, 0], [0, 0, 0], 0));
    // particles
    const N = 1400, pb = new T3.BufferGeometry(); this.pt = { n: N, i: 0, p: new Float32Array(N * 3), v: new Float32Array(N * 3), c: new Float32Array(N * 3), s: new Float32Array(N), l: new Float32Array(N), g: new Float32Array(N), geo: pb };
    pb.setAttribute('position', new T3.BufferAttribute(this.pt.p, 3)); pb.setAttribute('color', new T3.BufferAttribute(this.pt.c, 3)); pb.setAttribute('size', new T3.BufferAttribute(this.pt.s, 1));
    const pts = new T3.Points(pb, new T3.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, vertexShader: 'attribute float size; varying vec3 c; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=size*700./max(.3,-p.z); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(c,smoothstep(.5,.3,d)); }' })); pts.frustumCulled = false; S.add(pts);
    // chain, smoke, ground mist
    this.links = inst(bake([[tor(.042, .012), '#9aa0a6', [0, 0, 0], [0, 0, 0], [1, 1.7, 1]]]), std({ metalness: .5, roughness: .4 }), 90, false);
    this.claw = add(bake([[tor(.2, .04, 4.2), '#d0d4d8', [0, 0, 0], [0, 1.57, 0]], [cone(.06, .2, 6), '#d0d4d8', [0, .1, -.2]]]), std({ metalness: .5, roughness: .35 }), false);
    const puff = (o, s, col) => { const x = new T3.Sprite(new T3.SpriteMaterial({ map: this.tex.puff, color: col, transparent: true, opacity: o, depthWrite: false })); x.scale.setScalar(s); S.add(x); return x; };
    this.smoke = Array.from({ length: 5 }, () => Array.from({ length: 16 }, () => { const x = puff(.6, 4.2, '#566069'); x.userData = [rand(-3.2, 3.2), rand(.5, 3), rand(-3.2, 3.2)]; return x; }));
    this.mist = Array.from({ length: this.cheap ? 8 : this.light ? 16 : 34 }, () => { const x = puff(.09, rand(14, 24), '#9db4d8'); x.scale.y = rand(3, 6); x.position.set(rand(-55, 55), 1.3, rand(-55, 55)); return x; });
    // passes: world, then hands over it
    this.comp = new T3.EffectComposer(this.r, new T3.WebGLRenderTarget(2, 2, { type: T3.HalfFloatType, samples: this.cheap || this.light ? 0 : 2 }));
    this.pass = new T3.RenderPass(S, this.cam); this.comp.addPass(this.pass);
    const hands = this.hpass = new T3.RenderPass(this.vm.scene, this.vcam); hands.clear = false; hands.clearDepth = true; this.comp.addPass(hands);
    const bloom = new T3.UnrealBloomPass(new T3.Vector2(256, 256), .38, .45, .95), full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(w / 2, h / 2); this.comp.addPass(bloom); this.comp.addPass(new T3.OutputPass());
    this.figure = null; this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; if (!this.cheap) this.r.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(this.budget / (w * h)))); this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.r.getPixelRatio()); this.comp?.setSize(w, h); this.tall = Math.max(0, 1 - w / h); this.vcam.fov = 62 + this.tall * 50; this.vcam.position.x = this.tall * .2; for (const c of [this.cam, this.vcam]) { c.aspect = w / h; c.updateProjectionMatrix(); } }

  makeHands() {
    const scene = new T3.Scene(); scene.add(new T3.HemisphereLight('#b4c2e6', '#6a4c3c', 2.6)); const l = new T3.DirectionalLight('#ffc9a8', 2.2); l.position.set(.6, 1, 1); scene.add(l);
    const arm = side => { const g = new T3.Group(), m = new T3.Mesh(bake([[cap(.062, .34), '#8d7564', [0, 0, .26], [1.57, 0, 0]], [cyl(.085, .11, .3, 10), '#2b2622', [0, 0, .5], [1.57, 0, 0]], [tor(.086, .018), '#1b1715', [0, 0, .35]], [box(.1, .085, .11), '#7c6556', [0, 0, 0]],
      ...[-.036, -.012, .012, .036].map(x => [cap(.0145, .055), '#8a7262', [x, -.02, -.07], [.9, 0, 0]]), [cap(.017, .05), '#8a7262', [side * -.06, .01, -.03], [.9, side * .6, 0]], [box(.105, .018, .06), '#5d4a3e', [0, .045, .01]], [box(.004, .002, .22), '#5a201c', [.03, .062, .24], [0, .15, 0]], [box(.004, .002, .16), '#5a201c', [-.01, .064, .22], [0, -.2, 0]]]), std()); g.add(m); g.scale.setScalar(.74); scene.add(g); return g; };
    const R = arm(1), L = arm(-1), w = new T3.Mesh(cleaverGeo(), std({ metalness: .35, roughness: .42 })); w.position.set(0, 0, -.045); w.rotation.set(-.55, .25, .28); w.scale.setScalar(.72); R.add(w);
    return { scene, R, L, w, blood: 0 };
  }
  hands(k, dt) {
    const { R, L, w } = this.vm, t = this.time, sp = k.speed, b = Math.sin(this.bob || 0) * clamp(sp / 5) * .022, vb = Math.abs(Math.cos(this.bob || 0)) * clamp(sp / 5) * .02;
    let r = [.33, -.27, -.62, .25, .12, -.12], l = [-.4, -.42, -.6, .3, -.25, .2]; const mix = (a, c, u) => a.map((x, i) => lerp(x, c[i], ease(clamp(u))));
    const u = k.dur ? clamp(k.t / k.dur) : 0, raise = [.5, .02, -.42, 1.0, -.5, -.9], cut = [-.42, -.24, -.55, -.5, 1.1, 1.25], over = [.16, .16, -.45, 1.35, 0, 0], slam = [.05, -.38, -.62, -.75, 0, 0];
    if (k.st === 'attack') r = k.t < .12 ? mix(r, raise, k.t / .12) : mix(raise, cut, (k.t - .12) / .2);
    else if (k.st === 'execute' || k.st === 'recover') r = u < .45 ? mix(r, over, u / .4) : u < .62 ? mix(over, slam, (u - .45) / .12) : mix(slam, r, (u - .75) / .25);
    else if (k.st === 'break' || k.st === 'kick') { const q = (k.t * 1.9) % 1; r = q < .55 ? mix(r, over, q / .5) : mix(over, slam, (q - .55) / .15); }
    else if (k.st === 'throw') l = u < .5 ? mix(l, [-.5, .08, -.2, 1.2, 0, 0], u * 2) : mix([-.5, .08, -.2, 1.2, 0, 0], [-.12, -.1, -.85, 0, 0, 0], (u - .5) * 3);
    else if (k.cd > 0 && k.didHit) { // wipe the blade
      const q = 1 - k.cd / k.cdMax, hold = [.16, -.2, -.5, .5, .7, 1.05], s = Math.sin(clamp((q - .25) / .5) * 3.14);
      r = q < .2 ? mix(cut, hold, q / .2) : q < .8 ? hold : mix(hold, r, (q - .8) / .2); if (q > .2 && q < .85) l = mix(l, [-.16 + clamp((q - .3) / .4) * -.2, -.12, -.52, .3, -.9, .3], s * 1.6);
      if (q > .4) this.vm.blood = Math.max(0, this.vm.blood - dt * 1.4);
    } else if (k.cd > 0) r = mix(cut, r, 1 - k.cd / k.cdMax);
    if (k.stun > 0 || k.blind > 1) { const j = Math.sin(t * 24) * .01; r = [.16 + j, -.08, -.36, 1.0, .5, .3]; l = [-.13 - j, -.06, -.34, 1.0, -.5, -.3]; }
    if (this.sim.chain) l = [-.1, -.14, -.72, .1, 0, 0]; if (k.carry && k.st !== 'attack') l = [-.36, -.02, -.4, 1.2, .3, .3]; if (k.dash > 0) { r = [.42, -.16, -.4, .7, -.3, -.5]; l = [-.3, -.2, -.62, .1, .3, .2]; }
    const f = 1 - Math.pow(1e-7, dt), sway = this.sway || 0;
    for (const [g, p] of [[R, r], [L, l]]) { g.position.lerp(V(p[0] + b - sway * .4, p[1] - vb + Math.sin(t * 1.5) * .004, p[2]), k.st === 'attack' ? .75 : f * .55); g.rotation.set(lerp(g.rotation.x, p[3], f * .55), lerp(g.rotation.y, p[4], k.st === 'attack' ? .75 : f * .55), lerp(g.rotation.z, p[5], f * .55)); }
    w.material.color.setRGB(1, 1 - this.vm.blood * .82, 1 - this.vm.blood * .84);
  }

  burst(x, y, z, n, col, o = {}) {
    const p = this.pt, c = C(col), { v = 3, up = 2, s = .05, l = .8, g = 9 } = o;
    for (let k = 0; k < n; k++) { const i = p.i = (p.i + 1) % p.n, a = rand(6.283), q = rand(v), h = rand(.6, 1.1); p.p.set([x, y, z], i * 3); p.v.set([Math.cos(a) * q, rand(up), Math.sin(a) * q], i * 3); p.c.set([c.r * h, c.g * h, c.b * h], i * 3); p.s[i] = s * rand(.5, 1.4); p.l[i] = l * rand(.6, 1.2); p.g[i] = g; }
  }
  mark(q, x, z, a, s) { const i = q.i = (q.i + 1) % q.t.length; q.t[i] = this.time; q.mesh.setMatrixAt(i, mat([x, 0, z], [0, a, 0], s)); q.mesh.instanceMatrix.needsUpdate = true; }
  event(e) {
    const { x, z } = e;
    switch (e.t) {
      case 'scratch': this.mark(this.scr, x + rand(-.3, .3), z + rand(-.3, .3), e.a + rand(-.3, .3), rand(.8, 1.3)); break;
      case 'blood': this.mark(this.bld, x + rand(-.2, .2), z + rand(-.2, .2), rand(6), rand(.4, .9)); break;
      case 'hit': case 'down': this.burst(x, 1.2, z, 26, '#a80d0a', { v: 4, up: 3.4, s: .06 }); this.mark(this.bld, x, z, rand(6), 1.5); this.vm.blood = 1; this.shake = Math.max(this.shake, e.t === 'down' ? .5 : .32); break;
      case 'kill': this.burst(x, .5, z, 46, '#8c0806', { v: 3.4, up: 4.4, s: .075, l: 1.1 }); this.mark(this.bld, x, z, rand(6), 3); if (e.how === 'execute') { this.vm.blood = 1; this.shake = .7; } break;
      case 'dodge': this.burst(x, 1, z, 16, '#b8f0e4', { v: 4, up: 1, g: 0, l: .4 }); break;
      case 'smash': this.burst(x, .8, z, 40, '#a88352', { v: 5, up: 4, s: .08 }); this.shake = .4; break;
      case 'pallet': this.burst(x, .3, z, 24, '#8a8474', { v: 4, up: 1.4, s: .07, g: 1 }); break;
      case 'boom': this.burst(x, 1.1, z, 50, '#ffb648', { v: 6, up: 6, s: .05 }); break;
      case 'kick': this.burst(x, .8, z, 40, '#ff8a3a', { v: 5, up: 4, s: .05 }); this.shake = .45; break;
      case 'gen': this.burst(x, 1.1, z, 60, '#ffe39a', { v: 5, up: 8, s: .05 }); break;
      case 'stun': this.shake = 1.1; break;
      case 'caught': this.burst(x, 1.1, z, 18, '#d8dde2', { v: 4 }); this.shake = .25; break;
      case 'heal': this.burst(x, 1, z, 14, '#8fe0a8', { v: 1, up: 2, g: -1 }); break;
      case 'smoke': this.burst(x, .4, z, 40, '#aab2b4', { v: 6, up: 2, s: .2, g: -1 }); break;
    }
  }

  // joint matrices for one survivor
  pose(s, i, al, dt) {
    const B = this.body, a = this.anim[i], role = s.role, [bw, bh] = BUILD[role], t = this.time + i * .7;
    let x = lerp(s.px, s.x, al), z = lerp(s.pz, s.z, al), y = 0; a.yaw = lerpA(a.yaw, s.yaw, 1 - Math.pow(.0001, dt)); let yaw = a.yaw, rx = 0, rz = 0;
    a.v = lerp(a.v, s.st === 'free' ? s.v : 0, 1 - Math.pow(.001, dt)); a.ph += a.v * dt * 2.35;
    let cr = s.crouch || 0; const run = clamp(a.v / 4, 0, 1.25), sn = Math.sin(a.ph), cs = Math.cos(a.ph), inj = s.hp === 1;
    let lean = -.1 * run - cr * .5 - (inj ? .22 : 0), hip = .88 - cr * .36 + Math.abs(cs) * .05 * run, tw = sn * .12 * run;
    let uL = sn * .85 * run + cr * 1.25, uR = -sn * .85 * run + cr * 1.25, kL = -Math.max(0, -cs) * 1.25 * run - cr * 2.1, kR = -Math.max(0, cs) * 1.25 * run - cr * 2.1; // + swings forward (-z)
    let aL = [-sn * .8 * run + .08, .12, 1.1 * run + .15], aR = [sn * .8 * run + .08, -.12, 1.1 * run + .15], hx = -lean * .7;
    if (inj) aR = [.55, .5, 1.5];
    const busy = (s.job === 'gen' && s.at) || (s.job === 'heal' && a.v < .4) || (s.job === 'sab' && s.prog > 0) || (s.job === 'rescue' && s.prog > 0);
    if (s.st === 'free' && busy) { const up = s.job === 'rescue' || s.job === 'sab' ? 1 : 0; aL = [1.1 + up + Math.sin(t * 9) * .14, .1, .5]; aR = [1.1 + up + Math.cos(t * 11) * .16, -.1, .5]; }
    if (s.beam) aR = [1.5, 0, .05]; if (s.daze > 0) { aL = [2.5, .3, 1.4]; aR = [2.5, -.3, 1.4]; lean = .12 + Math.sin(t * 40) * .02; }
    if (s.hop) y = .55;
    if (s.st === 'down') { a.fall = Math.min(1, a.fall + dt * 3); const c = Math.sin(t * 2.4); rx = -1.45 * a.fall; y = .17 * a.fall - .0; hip = lerp(hip, .08, a.fall); aL = [2.5 + c * .4, .2, .5]; aR = [2.5 - c * .4, -.2, .5]; uL = .1 + c * .12; uR = .1 - c * .12; kL = -.3 - c * .2; kR = -.3 + c * .2; hx = .6; lean = 0; }
    else if (s.st !== 'dead') a.fall = 0;
    if (s.st === 'carried') { const k = this.sim.k, ky = this.camYaw; yaw = ky + Math.PI; const ox = -.5, oz = -.62; x = this.camPos.x + Math.cos(ky) * ox + Math.sin(ky) * oz; z = this.camPos.z - Math.sin(ky) * ox + Math.cos(ky) * oz; y = 1.52 + Math.sin(this.bob || 0) * .02; hip = .0; rx = -1.5; uL = 1.1 + Math.sin(t * 5) * .2 * k.wiggle; uR = 1.1 - Math.sin(t * 5) * .2 * k.wiggle; kL = kR = -.5; aL = [2.8, .2, .2]; aR = [2.8, -.2, .2]; lean = -.2; }
    if (s.st === 'hooked') { const h = this.hooks[s.hook.id], q = h.rot; x = s.x - Math.sin(q); z = s.z - Math.cos(q); yaw = q + Math.PI; y = .82; rz = Math.sin(t * 1.7) * .07; hip = .88; aL = [.1 + Math.sin(t * 3) * .1, .2, .3]; aR = [.1, -.2, .3]; uL = .1 + Math.sin(t * 2.6) * .15; uR = .1 - Math.sin(t * 2.6) * .15; kL = kR = -.35; hx = -.6; lean = 0; }
    let sc = 1;
    if (s.st === 'dead') { s.dt = (s.dt || 0) + dt; a.fall = Math.min(1, a.fall + dt * 3); rx = -1.5; hip = .08; y = .14 - Math.max(0, s.dt - 5) * .15; aL = [2.7, .9, .3]; aR = [1.2, -.9, .6]; uL = .2; uR = -.05; kL = -.5; kR = -.1; lean = 0; if (s.dt > 8) sc = 0; }
    const root = _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, yaw, rz, 'YXZ')), _s.set(bw * sc, bh * sc, bw * sc));
    const J = (o, parent, p, r) => o.multiplyMatrices(parent, _t.compose(_v.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2], 'YXZ')), _one));
    const torso = J(M[0], root, [0, hip, 0], [lean, tw, 0]), head = J(M[1], torso, [0, .6, 0], [hx, -tw, 0]);
    const ul = J(M[2], torso, [-.225, .47, 0], [aL[0], 0, -aL[1]]), ll = J(M[3], ul, [0, -.27, 0], [aL[2], 0, 0]), ur = J(M[4], torso, [.225, .47, 0], [aR[0], 0, -aR[1]]), lr = J(M[5], ur, [0, -.27, 0], [aR[2], 0, 0]);
    const tl = J(M[6], root, [-.1, hip, 0], [uL, 0, 0]), sl = J(M[7], tl, [0, -.42, 0], [kL, 0, 0]), tr = J(M[8], root, [.1, hip, 0], [uR, 0, 0]), sr = J(M[9], tr, [0, -.42, 0], [kR, 0, 0]);
    B.torso.setMatrixAt(i, torso); B.head.setMatrixAt(i, head); B.uarm.setMatrixAt(i * 2, ul); B.uarm.setMatrixAt(i * 2 + 1, ur); B.larm.setMatrixAt(i * 2, ll); B.larm.setMatrixAt(i * 2 + 1, lr); B.uleg.setMatrixAt(i * 2, tl); B.uleg.setMatrixAt(i * 2 + 1, tr); B.lleg.setMatrixAt(i * 2, sl); B.lleg.setMatrixAt(i * 2 + 1, sr);
    const dim = s.hide ? .16 : 1, red = s.hp < 2 ? .5 : 1;
    const jc = _c.set(JACKET[role]).multiplyScalar(dim); jc.g *= red; jc.b *= red; B.torso.setColorAt(i, jc); B.uarm.setColorAt(i * 2, jc); B.uarm.setColorAt(i * 2 + 1, jc); B.larm.setColorAt(i * 2, jc); B.larm.setColorAt(i * 2 + 1, jc);
    B.head.setColorAt(i, _c.set(SKIN[i % 4]).multiplyScalar(dim)); _c.set(PANTS[role]).multiplyScalar(dim); for (const m of [B.uleg, B.lleg]) { m.setColorAt(i * 2, _c); m.setColorAt(i * 2 + 1, _c); }
    const n = s.gi ??= this.sim.s.filter(o => o.role === role && o.i < s.i).length;
    for (const g of this.gear) if (g.role === role) { g.mesh.setMatrixAt(n, g.at === 'hand' ? lr : g.at === 'torso' ? torso : head); g.mesh.setColorAt(n, _c.setScalar(dim)); }
    if (role === 0) { const f = this.flares[n]; f.visible = !!s.beam; if (s.beam) { f.position.set(0, -.3, -.34).applyMatrix4(lr); f.scale.setScalar(1.5); const c = this.cam.position; this.beams.setMatrixAt(n, _t.compose(f.position, _q.setFromRotationMatrix(_t.lookAt(f.position, _v.set(c.x, c.y - .1, c.z), _up)), _one)); } else this.beams.setMatrixAt(n, _t.makeScale(0, 0, 0)); }
  }

  draw(al, dt, look) {
    const sim = this.sim, k = sim.k, t = this.time += dt, cam = this.cam;
    const kx = lerp(k.px, k.x, al), kz = lerp(k.pz, k.z, al);
    this.shake = Math.max(0, this.shake - dt * 2.6); this.bob = (this.bob || 0) + k.speed * dt * 1.75; const amp = clamp(k.speed / 5);
    let y = 1.92 + Math.abs(Math.sin(this.bob)) * .055 * amp, pitch = look.pitch, roll = Math.sin(this.bob) * .006 * amp;
    if (k.st === 'execute' || k.st === 'lift') { const u = Math.sin(clamp(k.t / k.dur) * 3.14); pitch = lerp(pitch, -.95, u); y -= u * .35; } else if (k.st === 'recover') pitch = lerp(pitch, -.6, 1 - k.t / k.dur);
    if (k.st === 'vault') y += Math.sin(clamp(k.t / k.dur) * 3.14) * .75; if (k.stun > 0) { pitch = lerp(pitch, -.7, clamp(k.stun)); roll += Math.sin(t * 7) * .05; }
    const sh = this.shake * this.shake * .06;
    cam.position.set(kx + rand(-sh, sh), y + rand(-sh, sh), kz + rand(-sh, sh)); cam.rotation.set(pitch + rand(-sh, sh) * .4, look.yaw, roll); this.camYaw = look.yaw; this.camPos = cam.position;
    const fov = 78 + this.tall * 34 + (k.dash > 0 ? 14 : 0) + (k.st === 'attack' ? 3 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, 1 - Math.pow(.0001, dt)); cam.updateProjectionMatrix(); }
    this.moon.position.set(kx - 34, 52, kz - 26); this.moon.target.position.set(kx, 0, kz); cam.updateMatrixWorld();
    this.eye.position.copy(cam.position); this.eye.target.position.set(0, -.08, -10).applyMatrix4(cam.matrixWorld); this.eye.color.set(k.rage > 0 ? '#ff3a20' : '#ffb59a'); this.eye.intensity = k.rage > 0 ? 24 : 17;
    this.scene.fog.color.set(k.rage > 0 ? '#3a1218' : '#1a2436'); this.scene.background.copy(this.scene.fog.color).multiplyScalar(.85);
    this.sky[0].position.set(kx - 70, 78, kz - 120); this.sky[1].position.copy(this.sky[0].position);
    this.world(al, dt); this.hands(k, dt); this.hpass.enabled = true; this.render();
  }
  world(al, dt) {
    const sim = this.sim, t = this.time, m = sim.map, cp = this.cam.position; this.camPos ||= cp; this.camYaw ||= 0;
    sim.s.forEach((s, i) => this.pose(s, i, al, dt));
    for (const x of [...Object.values(this.body), ...this.gear.map(g => g.mesh)]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; } this.beams.instanceMatrix.needsUpdate = true;
    const lit = m.gens.filter(g => g.done).sort((a, b) => Math.hypot(a.x - cp.x, a.z - cp.z) - Math.hypot(b.x - cp.x, b.z - cp.z));
    this.lamps.forEach((l, i) => { const g = lit[i]; l.intensity = g ? 90 : 0; if (g) l.position.set(g.x - .7, 5.3, g.z + .6); });
    m.gens.forEach((g, i) => {
      const on = g.done, run = on || g.rate > 0; this.glow[i].material.color.set(on ? '#fff0b8' : '#20242a').multiplyScalar(on ? 2.4 : 1);
      this.aura.setColorAt(i, _c.set('#ff2414').lerp(_c2.set('#ffd23a'), g.p).multiplyScalar(on ? 0 : Math.hypot(g.x - cp.x, g.z - cp.z) < 7 ? .0 : 1)); this.aura.setMatrixAt(i, on || Math.hypot(g.x - cp.x, g.z - cp.z) < 7 ? _t.makeScale(0, 0, 0) : _t.makeTranslation(g.x, 0, g.z));
      for (let j = 0; j < 4; j++) this.pist.setMatrixAt(i * 4 + j, _t.makeTranslation(g.x - .42 + j * .2, 1.32 + (run ? Math.sin(t * (on ? 22 : 9 + g.p * 12) + j * 1.6) * .09 : 0), g.z));
      if (g.rate > 0 && !on && Math.random() < dt * 7) this.burst(g.x + rand(-.5, .5), 1, g.z + rand(-.5, .5), 5, '#ffcf70', { v: 2, up: 2.4, s: .028, l: .4 });
      if (g.regress && Math.random() < dt * 9) this.burst(g.x, 1.2, g.z, 2, '#6a6e72', { v: .6, up: 1.6, s: .13, l: 1.2, g: -1 });
    });
    this.aura.instanceMatrix.needsUpdate = this.aura.instanceColor.needsUpdate = this.pist.instanceMatrix.needsUpdate = true;
    const k = sim.k; m.hooks.forEach((h, i) => { const q = this.hooks[i], bent = h.broken > 0; q.mesh.rotation.z = lerp(q.mesh.rotation.z, bent ? .9 : 0, .1); q.aura.visible = !!k.carry && !bent && !h.who; });
    m.pallets.forEach((p, i) => { const o = this.pallets[i], u = o.userData; o.visible = p.state !== 'broken'; u.f = lerp(u.f, p.state === 'down' ? 1 : 0, 1 - Math.pow(.00001, dt)); const e = p.horiz ? p.hx + .1 : 0, e2 = p.horiz ? 0 : p.hz + .1; // upright at the side, then across the gap
      o.position.set(p.x - e * (1 - u.f), .02 + .0 * u.f, p.z - e2 * (1 - u.f)); o.rotation.set(0, p.horiz ? 1.57 * (1 - u.f) : 1.57 * u.f, 0); o.scale.set(lerp(.45, p.horiz ? p.hx : p.hz, u.f), lerp(1.2, .56, u.f), 1); });
    const few = sim.left <= 10 && !this.figure ? sim.s.filter(s => s.st !== 'dead') : []; for (let i = 0; i < 10; i++) this.last.setMatrixAt(i, few[i] ? _t.makeTranslation(few[i].x, 0, few[i].z) : _t.makeScale(0, 0, 0)); this.last.instanceMatrix.needsUpdate = true;
    for (const q of [this.scr, this.bld]) { for (let i = 0; i < q.t.length; i++) { const a = t - q.t[i]; if (a > q.life + 1) continue; const f = clamp((1 - a / q.life) * 1.6); if (q === this.scr) q.mesh.setColorAt(i, _c.setScalar(f)); else if (a > q.life) q.mesh.setMatrixAt(i, _t.makeScale(0, 0, 0)); } if (q.mesh.instanceColor) q.mesh.instanceColor.needsUpdate = true; if (q === this.bld) q.mesh.instanceMatrix.needsUpdate = true; }
    const p = this.pt; for (let i = 0; i < p.n; i++) { if (p.l[i] <= 0) { p.s[i] = 0; continue; } p.l[i] -= dt; const j = i * 3; p.v[j + 1] -= p.g[i] * dt; for (let q = 0; q < 3; q++) p.p[j + q] += p.v[j + q] * dt; if (p.p[j + 1] < .03) { p.p[j + 1] = .03; p.v[j] *= .5; p.v[j + 2] *= .5; p.v[j + 1] = 0; } if (p.l[i] < .15) p.s[i] *= .85; }
    for (const a of ['position', 'color', 'size']) p.geo.attributes[a].needsUpdate = true;
    const c = sim.chain; this.claw.visible = !!c; let n = 0;
    if (c) { const a = _a.set(-.28, -.22, -.7).applyMatrix4(this.cam.matrixWorld), b = _b.set(c.x, 1.15, c.z), L = a.distanceTo(b); this.claw.position.copy(b); this.claw.lookAt(a); n = Math.min(90, Math.ceil(L / .27)); const q = new T3.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); for (let i = 0; i < n; i++) { _v.lerpVectors(a, b, i / n); _v.y -= Math.sin(i / n * 3.14) * .12; this.links.setMatrixAt(i, _t.compose(_v, _q.copy(q).multiply(i % 2 ? _turn : _id), _one)); } }
    this.links.count = n; this.links.instanceMatrix.needsUpdate = true;
    this.smoke.forEach((g, i) => { const s = sim.smokes[i]; g.forEach((o, j) => { o.visible = !!s; if (s) { const u = o.userData, f = clamp((8 - s.t) * 2) * clamp(s.t); o.position.set(s.x + u[0] * f + Math.sin(t + j) * .3, u[1], s.z + u[2] * f); o.material.opacity = .42 * f; } }); });
    this.mist.forEach((o, i) => { o.position.x += dt * .5; if (o.position.x > 62) o.position.x = -62; o.material.opacity = .1 * clamp((o.position.distanceTo(cp) - 8) / 12); });
  }
  render() { if (this.cheap) { this.r.autoClear = true; this.r.render(this.scene, this.cam); if (this.hpass.enabled) { this.r.autoClear = false; this.r.clearDepth(); this.r.render(this.vm.scene, this.vcam); } } else this.comp.render(); }
  showcase(kind, dt) { // title: the mask in the fog. figures: every outline side by side
    const cam = this.cam; this.time += dt; if (!this.figure) { this.figure = killerFigure(); this.scene.add(this.figure); this.key = new T3.SpotLight('#ffd9c4', 7, 14, .6, .9, 1.2); this.scene.add(this.key, this.key.target); }
    const f = this.figure, t = this.time; f.visible = true; const z0 = 7; cam.fov = kind === 'title' ? 42 : 36; cam.updateProjectionMatrix();
    if (kind === 'title') { f.position.set(this.tall ? .12 : 1.05, 0, z0 - 1.6); f.rotation.y = Math.PI + .3 + Math.sin(t * .4) * .05; cam.position.set(0, 1.95, z0 + 2.4); cam.rotation.set(this.tall ? -.15 : -.02, 0, 0); this.key.position.set(-1.5, 3.6, z0 + 2); this.key.target.position.set(.95, 1.9, z0 - 1); this.moon.position.set(6, 9, z0 - 10); this.moon.target.position.set(0, 1, z0); }
    else { f.position.set(-5.4, 0, z0); f.rotation.y = Math.PI + .35; cam.position.set(0, 1.5, z0 + Math.max(9, 19 / cam.aspect)); this.plants.forEach(p => { p.visible = false; }); cam.rotation.set(-.03, 0, 0); this.moon.position.set(4, 9, z0 + 12); this.moon.target.position.set(0, 1, z0); this.moon.intensity = 4; this.scene.fog.density = .004; this.key.intensity = 0; }
    this.eye.intensity = 0; cam.updateMatrixWorld(); f.tears.material.color.set('#8fd4ff').multiplyScalar(1.2 + Math.sin(t * 2) * .5);
    this.world(1, dt); this.aura.visible = false; this.hpass.enabled = false; this.render(); this.aura.visible = true;
  }
  project(x, y, z) { _a.set(x, y, z).project(this.cam); return { x: (_a.x + 1) / 2 * innerWidth, y: (1 - _a.y) / 2 * innerHeight, behind: _a.z > 1 }; }
}
const _v = V(0, 0, 0), _s = V(1, 1, 1), _one = V(1, 1, 1), _a = V(0, 0, 0), _b = V(0, 0, 0), _up = V(0, 1, 0), _t = new T3.Matrix4(), _c = new T3.Color(), _c2 = new T3.Color(), _id = new T3.Quaternion(), _turn = new T3.Quaternion().setFromEuler(new T3.Euler(0, 1.57, 0)), M = Array.from({ length: 10 }, () => new T3.Matrix4());
KT.View = View;
})();
