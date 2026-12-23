// PROTOTYPE - NOT FOR PRODUCTION
// Game rules only: no drawing, no DOM, so test.js can run it in Node.
(() => {
'use strict';
const HALF = 60, N = HALF * 2;
const FREE = 0, WALL = 1, PALLET = 2, WINDOW = 3, PROP = 4;
const ROLES = [
  { id: 'flash',  name: '손전등',   n: 14, info: '불빛으로 눈을 멀게 함' },
  { id: 'medic',  name: '의무병',   n: 12, info: '치료 2배 이상 빠름' },
  { id: 'eng',    name: '기술자',   n: 16, info: '발전기 수리 1.6배' },
  { id: 'sprint', name: '질주자',   n: 12, info: '들키면 3초 전력질주' },
  { id: 'ghost',  name: '은신자',   n: 12, info: '흔적 없음, 어둠에 숨음' },
  { id: 'sab',    name: '파괴공',   n: 10, info: '갈고리를 부숨' },
  { id: 'smoke',  name: '연막병',   n: 12, info: '연막으로 시야와 사슬 차단' },
  { id: 'taunt',  name: '도발꾼',   n: 12, info: '앉았다 일어나기, 공격 1회 회피' },
];
const hyp = Math.hypot;
const cellOf = v => Math.max(0, Math.min(N - 1, Math.floor(v + HALF)));
const idx = (x, z) => cellOf(z) * N + cellOf(x);
const TILES = [
  ['#####WW###', '..........', '..........', '..........', '###PP#####'],
  ['####PP##', '#......#', '#......W', '#......W', '#......#', '##..####'],
  ['#######', '#......', 'W......', 'W......', '#......', '#..PP##'],
  ['###PP###WW##', '#..........#', '............', '............', '#..........#', '##WW###PP###'],
];
const rot = t => [...t[0]].map((_, c) => t.map(r => r[c]).reverse().join(''));

function buildMap(rng) {
  const grid = new Uint8Array(N * N), boxes = [], circles = [], pallets = [], windows = [];
  const spots = [[0, 0, 3], [-38, -38, 1], [0, -42, 0], [38, -38, 2], [-44, -4, 0], [44, 2, 1], [-36, 36, 2], [2, 42, 1], [40, 40, 0],
    [-20, -20, 2], [21, -18, 0], [-20, 18, 1], [20, 21, 2]];
  spots.forEach(([cx, cz, type], i) => {
    let t = TILES[type]; for (let k = i % 4; k > 0; k--) t = rot(t);
    const h = t.length, w = t[0].length, ox = cx - (w >> 1), oz = cz - (h >> 1);
    const at = (c, r) => (t[r] && t[r][c]) || '.';
    const code = { '#': WALL, P: PALLET, W: WINDOW };
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (code[at(c, r)]) grid[idx(ox + c + .5, oz + r + .5)] = code[at(c, r)];
    const add = (ch, c, r, len, horiz) => {
      const L = len / 2, th = ch === 'P' ? .3 : .35;
      const x = ox + c + (horiz ? L : .5), z = oz + r + (horiz ? .5 : L);
      const b = { x, z, hx: horiz ? L : th, hz: horiz ? th : L, horiz };
      if (ch === '#') { b.h = 3.1 + (horiz ? 0 : .04); boxes.push(b); }
      else if (ch === 'P') pallets.push({ ...b, state: 'up', id: pallets.length });
      else windows.push(b);
    };
    for (const ch of '#PW') {
      const run = (outer, inner, get, horiz) => {
        for (let a = 0; a < outer; a++) for (let b = 0; b < inner;) {
          if (get(b, a) !== ch) { b++; continue; }
          let e = b; while (e < inner && get(e, a) === ch) e++;
          if (e - b > 1) add(ch, horiz ? b : a, horiz ? a : b, e - b, horiz);
          else if (horiz && at(b, a - 1) !== ch && at(b, a + 1) !== ch) add(ch, b, a, 1, true);
          b = e;
        }
      };
      run(h, w, (c, r) => at(c, r), true); run(w, h, (r, c) => at(c, r), false);
    }
  });
  const gens = [[-3, 1], [-39, -37], [2, -41], [39, -36], [-52, 12], [51, -9], [-35, 37], [4, 50], [46, 33], [-14, -17]]
    .map(([x, z], id) => ({ id, x: x + .5, z: z + .5, p: 0, done: false, regress: false, crew: 0, hurt: 0 }));
  const hooks = [[-26, -4], [25, 0], [0, -24], [1, 25], [30, 30]].map(([x, z], id) => ({ id, x: x + .5, z: z + .5, who: null, broken: 0, sab: 0 }));
  for (const g of gens) { grid[idx(g.x, g.z)] = PROP; boxes.push({ x: g.x, z: g.z, hx: .5, hz: .5, h: 1.2, gen: true }); }
  for (const k of hooks) { grid[idx(k.x, k.z)] = PROP; circles.push({ x: k.x, z: k.z, r: .25, hook: true }); }
  const trees = [], rocks = [];
  for (let tries = 0; tries < 4000 && trees.length + rocks.length < 170; tries++) {
    const x = Math.floor(rng() * (N - 6)) - HALF + 3.5, z = Math.floor(rng() * (N - 6)) - HALF + 3.5;
    let ok = hyp(x, z) > 9;
    for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2; b++) if (grid[idx(x + a, z + b)]) { ok = false; break; }
    if (!ok) continue;
    const rock = rng() < .18, o = { x, z, r: rock ? .75 : .32, s: .8 + rng() * .5, a: rng() * 6.28 };
    grid[idx(x, z)] = PROP; circles.push(o); (rock ? rocks : trees).push(o);
  }
  // colliders bucketed per cell
  const near = Array.from({ length: N * N }, () => null);
  const bucket = (o, hx, hz) => {
    for (let z = cellOf(o.z - hz - 1); z <= cellOf(o.z + hz + 1); z++) for (let x = cellOf(o.x - hx - 1); x <= cellOf(o.x + hx + 1); x++) (near[z * N + x] ||= []).push(o);
  };
  boxes.forEach(b => bucket(b, b.hx, b.hz)); circles.forEach(c => bucket(c, c.r, c.r));
  return { grid, boxes, circles, pallets, windows, gens, hooks, trees, rocks, near };
}

const DIRS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
const solid = c => c === WALL || c === PROP;
function field(grid, x, z, out = new Uint16Array(N * N)) { // distances in 0.1 m, bucket-queue Dijkstra
  out.fill(65535);
  const s = idx(x, z), q = [[s]]; out[s] = 0;
  for (let d = 0; d < q.length; d++) {
    const b = q[d]; if (!b) continue;
    for (const c of b) {
      if (out[c] !== d) continue;
      const cx = c % N, cz = (c / N) | 0;
      for (const [dx, dz, w] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const n = nz * N + nx;
        if (solid(grid[n]) || (dx && dz && (solid(grid[cz * N + nx]) || solid(grid[nz * N + cx])))) continue;
        const nd = d + w + (grid[n] ? 25 : 0);
        if (nd < out[n]) { out[n] = nd; (q[nd] ||= []).push(n); }
      }
    }
  }
  return out;
}

class Sim {
  constructor(tune, rng) {
    this.tune = tune; this.rng = rng; this.t = 0; this.events = []; this.result = null;
    const m = this.map = buildMap(rng);
    this.nodes = [];
    const node = (x, z, o) => this.nodes.push({ x, z, f: field(m.grid, x, z), ...o });
    m.gens.forEach(g => { node(g.x, g.z, { gen: g }); g.node = this.nodes.at(-1); });
    m.hooks.forEach(h => { node(h.x, h.z, { hook: h }); h.node = this.nodes.at(-1); });
    m.pallets.forEach(p => node(p.x, p.z, { pallet: p }));
    for (let a = -52; a <= 52; a += 26) for (let b = -52; b <= 52; b += 26) node(...this.openNear(a + rng() * 6 - 3, b + rng() * 6 - 3), {});
    this.kf = new Uint16Array(N * N);
    const [kx, kz] = this.openNear(0, 7);
    this.k = { x: kx, z: kz, px: kx, pz: kz, yaw: 0, st: 'move', t: 0, dur: 0, cd: 0, cdMax: 1, chainCd: 0, dashCd: 0, dash: 0, stun: 0, blind: 0, blindP: 0, mercy: 0,
      tears: 0, rage: 0, carry: null, wiggle: 0, target: null, hit: new Set(), speed: 0 };
    this.chain = null; this.smokes = [];
    this.stats = { kills: 0, executions: 0, hooks: 0, hookKills: 0, hits: 0, swings: 0, bestSwing: 0, stuns: 0, blinds: 0, rescues: 0, gens: 0, taunts: 0 };
    this.s = [];
    ROLES.forEach((r, role) => { for (let i = 0; i < r.n; i++) this.s.push(this.spawn(role)); });
    this.s.forEach((s, i) => { s.i = i; });
    this.alive = this.s.length;
    field(m.grid, kx, kz, this.kf);
  }
  get left() { return this.alive; }
  emit(t, o = {}) { this.events.push({ t, ...o }); }
  openNear(x, z) {
    for (let r = 0; r < 12; r++) for (let a = 0; a < 12; a++) {
      const px = Math.floor(x + Math.cos(a * .52) * r) + .5, pz = Math.floor(z + Math.sin(a * .52) * r) + .5;
      if (Math.abs(px) < HALF - 2 && Math.abs(pz) < HALF - 2 && !this.map.grid[idx(px, pz)]) return [px, pz];
    }
    return [0.5, 8.5];
  }
  spawn(role) {
    const { rng } = this; let x, z;
    do { [x, z] = this.openNear(rng() * 112 - 56, rng() * 112 - 56); } while (hyp(x, z - 7) < 17);
    return { role, id: ROLES[role].id, x, z, px: x, pz: z, yaw: rng() * 6.28, hp: 2, st: 'free', job: 'idle', node: null, tgt: null, jt: rng() * 3, boost: 0, inv: 0, hooks: 0,
      bleed: 0, prog: 0, brave: rng(), cd: ROLES[role].id === 'sab' ? 40 + rng() * 40 : 0, daze: 0, beam: 0, crouch: 0, hide: 0, dodge: ROLES[role].id === 'taunt', v: 0, spd: 1, stuckT: 0, sx: x, sz: z, markT: 0, lure: 0, jink: rng() * 6.28 };
  }
  // straight line over the grid: walls block, and smoke when asked
  clear(x0, z0, x1, z1, walk = false, smoke = !walk) {
    const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d * 2.5);
    for (let i = 1; i < n; i++) { const c = this.map.grid[idx(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]; if (c === WALL || (walk && c)) return false; }
    if (smoke) for (const s of this.smokes) {
      const u = Math.max(0, Math.min(1, ((s.x - x0) * (x1 - x0) + (s.z - z0) * (z1 - z0)) / (d * d || 1)));
      if (hyp(x0 + (x1 - x0) * u - s.x, z0 + (z1 - z0) * u - s.z) < s.r * .8) return false;
    }
    return true;
  }
  collide(o, r, killer) {
    const push = b => {
      if (b.r) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), m = r + b.r; if (d < m) { const q = d || 1; o.x = b.x + (d ? dx : 1) / q * m; o.z = b.z + dz / q * m; } return; }
      const dx = o.x - b.x, dz = o.z - b.z, qx = Math.max(-b.hx, Math.min(b.hx, dx)), qz = Math.max(-b.hz, Math.min(b.hz, dz));
      const ex = dx - qx, ez = dz - qz, d = hyp(ex, ez);
      if (d >= r) return;
      if (d > 1e-6) { o.x += ex / d * (r - d); o.z += ez / d * (r - d); return; }
      const ox = b.hx + r - Math.abs(dx), oz = b.hz + r - Math.abs(dz);
      if (ox < oz) o.x += Math.sign(dx || 1) * ox; else o.z += Math.sign(dz || 1) * oz;
    };
    for (const b of this.map.near[idx(o.x, o.z)] || []) push(b);
    if (killer) { for (const w of this.map.windows) push(w); for (const p of this.map.pallets) if (p.state === 'down') push(p); }
    const L = HALF - 1; o.x = Math.max(-L, Math.min(L, o.x)); o.z = Math.max(-L, Math.min(L, o.z));
  }

  // ---- step ----
  step(dt, input) {
    if (this.result) return;
    this.t += dt; const k = this.k;
    if (((this.t * 60) | 0) % 18 === 0) field(this.map.grid, k.x, k.z, this.kf);
    this.smokes = this.smokes.filter(s => (s.t -= dt) > 0);
    this.stepKiller(dt, input); this.stepChain(dt); this.stepGens(dt); this.stepHooks(dt);
    this.beams = 0; k.lit = false;
    for (const s of this.s) if (s.st !== 'dead') this.stepSurvivor(s, dt);
    this.stepLight(dt);
    if (this.map.gens.every(g => g.done)) this.result = 'lose';
    if (this.alive === 0) this.result = 'win';
    if (this.result) this.emit(this.result);
  }
  tears(n) { const k = this.k; if (k.rage > 0) return; k.tears = Math.min(100, k.tears + n); if (k.tears >= 100) { k.tears = 0; k.rage = this.tune.rage_time; k.stun = k.blind = k.blindP = 0; this.emit('rage'); } }
  stunKiller(sec, why) {
    const k = this.k; if (k.rage > 0 || k.mercy > 0 || k.stun > 0) return false;
    k.stun = sec; k.mercy = sec + this.tune.mercy_time; k.st = 'move'; k.dash = 0; this.chain = null; this.stats.stuns++;
    this.dropCarry(); this.emit('stun', { why }); this.tears(30); return true;
  }
  dropCarry() { const k = this.k, s = k.carry; if (!s) return; k.carry = null; s.st = 'free'; s.hp = 1; s.x = k.x; s.z = k.z; s.inv = 1.5; s.boost = 2; this.startFlee(s); this.emit('drop', { x: s.x, z: s.z }); }
  die(s, how) {
    if (s.st === 'dead') return;
    s.st = 'dead'; s.dt = 0; s.beam = 0; this.alive--; this.stats.kills++;
    this.emit('kill', { x: s.x, z: s.z, how, i: s.i });
  }

  // what E, F and Space would do right now; the HUD prints it
  prompts() {
    const k = this.k, o = {}; if (k.st !== 'move' || k.stun > 0) return o;
    let best = 2.4;
    if (!k.carry) for (const s of this.s) if (s.st === 'down') { const d = hyp(s.x - k.x, s.z - k.z); if (d < best) { best = d; o.down = s; } }
    if (k.carry) for (const h of this.map.hooks) if (!h.who && h.broken <= 0 && hyp(h.x - k.x, h.z - k.z) < 2.4) o.hook = h;
    if (!k.carry) {
      const nb = (b, r) => hyp(Math.max(0, Math.abs(k.x - b.x) - b.hx), Math.max(0, Math.abs(k.z - b.z) - b.hz)) < r;
      for (const p of this.map.pallets) if (p.state === 'down' && nb(p, 1.1)) o.pallet = p;
      if (!o.pallet) for (const w of this.map.windows) if (nb(w, .9)) o.window = w;
      if (!o.pallet && !o.window) for (const g of this.map.gens) if (!g.done && g.p > 0 && !g.regress && hyp(g.x - k.x, g.z - k.z) < 2.2) o.gen = g;
    }
    return o;
  }
  act(st, dur, target) { const k = this.k; k.st = st; k.t = 0; k.dur = dur; k.target = target; k.fired = false; }

  stepKiller(dt, inp) {
    const k = this.k, T = this.tune, rage = k.rage > 0; k.px = k.x; k.pz = k.z; k.yaw = inp.yaw;
    for (const f of ['cd', 'chainCd', 'dashCd', 'stun', 'blind', 'mercy', 'rage']) k[f] = Math.max(0, k[f] - dt);
    if (k.stun > 0) { k.speed = 0; return; }
    const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw);
    let mx = inp.mx, mz = inp.mz; const ml = hyp(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    let vx = -fz * mx + fx * mz, vz = fx * mx + fz * mz; // right * mx + forward * mz
    let sp = (k.carry ? T.carry_speed : T.killer_speed) * (rage ? 1.15 : 1);
    if (k.st === 'move') {
      const p = (inp.execute || inp.carry || inp.action) ? this.prompts() : {};
      if (inp.attack && k.cd <= 0) { this.act('attack', T.attack_time); k.hit.clear(); this.stats.swings++; this.emit('swing'); }
      else if (inp.chain && k.chainCd <= 0 && !k.carry) { this.act('throw', .35); }
      else if (inp.execute && p.down) { this.act('execute', T.execute_time, p.down); this.emit('grab', { x: p.down.x, z: p.down.z }); }
      else if (inp.carry && p.hook) this.act('hang', .9, p.hook);
      else if (inp.carry && p.down) this.act('lift', .8, p.down);
      else if (inp.carry && k.carry) { const s = k.carry; k.carry = null; s.st = 'down'; s.x = k.x + fx; s.z = k.z + fz; this.collide(s, .35); }
      else if (inp.action && p.pallet) this.act('break', 1.8, p.pallet);
      else if (inp.action && p.window) this.act('vault', 1.1, p.window);
      else if (inp.action && p.gen) this.act('kick', 1.3, p.gen);
    }
    if (inp.dash && k.dashCd <= 0 && !k.carry && (k.st === 'move' || k.st === 'attack')) { k.dash = T.dash_time; k.dashCd = T.dash_cd; this.emit('dash'); }
    if (k.cd > 0 && k.st === 'move') sp *= k.didHit ? T.hit_slow + (1 - T.hit_slow) * Math.pow(1 - k.cd / k.cdMax, 1.5) : .75;
    k.t += dt;
    const g = k.target;
    switch (k.st) {
      case 'attack':
        vx = fx; vz = fz; sp = T.lunge_speed;
        if (k.t > .12) this.strike(fx, fz);
        if (k.t >= k.dur) {
          k.didHit = k.hit.size > 0; k.cd = k.cdMax = (k.didHit ? T.hit_cooldown : T.miss_cooldown) * (rage ? .45 : 1); k.st = 'move';
          this.stats.bestSwing = Math.max(this.stats.bestSwing, k.hit.size); this.emit('swingend', { n: k.hit.size });
        } break;
      case 'throw': sp *= .3;
        if (k.t >= k.dur) { k.st = 'move'; k.chainCd = T.chain_cd; this.chain = { x: k.x, z: k.z, dx: fx, dz: fz, d: 0, who: null, back: false }; this.emit('chain'); } break;
      case 'execute': case 'lift':
        sp = 0;
        if (g.st !== 'down') { k.st = 'move'; break; } // an ally or a drop took them
        if (k.st === 'execute' && !k.fired && k.t > k.dur * .6) { k.fired = true; this.stats.executions++; this.die(g, 'execute'); k.st = 'recover'; }
        else if (k.t >= k.dur) { g.st = 'carried'; k.carry = g; k.wiggle = 0; k.st = 'move'; this.emit('lift', { i: g.i }); } break;
      case 'recover': sp = 0; if (k.t >= k.dur) k.st = 'move'; break;
      case 'hang': sp = 0;
        if (!k.carry || g.broken > 0) { k.st = 'move'; break; }
        if (k.t >= k.dur) { this.hang(g); k.st = 'move'; } break;
      case 'break': sp = 0; if (k.t >= k.dur) { this.smash(g); k.st = 'move'; } break;
      case 'kick': sp = 0; if (k.t >= k.dur) { if (!g.done) { g.p = Math.max(0, g.p - T.gen_kick); g.regress = true; this.emit('kick', { x: g.x, z: g.z }); } k.st = 'move'; } break;
      case 'vault': {
        sp = 0;
        if (!k.fired) { k.fired = true; k.vx = k.x; k.vz = k.z; const s = g.horiz ? Math.sign(k.z - g.z) || 1 : Math.sign(k.x - g.x) || 1;
          k.tx = g.horiz ? Math.max(g.x - g.hx + .5, Math.min(g.x + g.hx - .5, k.x)) : g.x - s * 1; k.tz = g.horiz ? g.z - s * 1 : Math.max(g.z - g.hz + .5, Math.min(g.z + g.hz - .5, k.z)); this.emit('vault'); }
        const u = Math.min(1, k.t / k.dur); k.x = k.vx + (k.tx - k.vx) * u; k.z = k.vz + (k.tz - k.vz) * u;
        if (u >= 1) k.st = 'move'; k.speed = 1.5; return;
      }
    }
    if (k.dash > 0) {
      k.dash -= dt; vx = fx; vz = fz; sp = T.dash_speed;
      for (const p of this.map.pallets) if (p.state === 'down' && hyp(Math.max(0, Math.abs(k.x - p.x) - p.hx), Math.max(0, Math.abs(k.z - p.z) - p.hz)) < 1) this.smash(p);
    }
    if (k.carry) { k.wiggle += dt / T.wiggle_time; if (k.wiggle >= 1) { if (!this.stunKiller(1.5, 'wiggle')) this.dropCarry(); } }
    const ox = k.x, oz = k.z;
    for (let i = 0; i < 2; i++) { k.x += vx * sp * dt / 2; k.z += vz * sp * dt / 2; this.collide(k, .42, true); }
    k.speed = hyp(k.x - ox, k.z - oz) / dt;
    if (k.carry) { k.carry.x = k.x; k.carry.z = k.z; }
  }
  strike(fx, fz) {
    const k = this.k, T = this.tune, cos = Math.cos(T.attack_arc * Math.PI / 180);
    for (const s of this.s) {
      if (s.st !== 'free' || k.hit.has(s.i) || s.inv > 0) continue;
      const dx = s.x - k.x, dz = s.z - k.z, d = hyp(dx, dz);
      if (d > T.attack_range || (dx * fx + dz * fz) / (d || 1) < (d > 1.4 ? cos : -.2) || !this.clear(k.x, k.z, s.x, s.z, false, false)) continue; // smoke hides them, it does not stop a blade
      if (s.dodge) { s.dodge = false; s.inv = 1; s.boost = 1; this.startFlee(s); this.emit('dodge', { x: s.x, z: s.z }); continue; }
      k.hit.add(s.i); this.hurt(s);
    }
  }
  hurt(s) {
    const T = this.tune; s.hp--; s.inv = 1; s.beam = 0; s.daze = 0; s.prog = 0; this.stats.hits++;
    for (const o of this.s) if (o !== s && o.st === 'free' && o.daze <= 0 && o.inv <= 0 && hyp(o.x - s.x, o.z - s.z) < 8 && this.rng() < T.panic) o.daze = .9; // legs lock up
    if (s.hp > 0) { s.boost = T.boost_time; this.startFlee(s); this.emit('hit', { x: s.x, z: s.z, i: s.i }); }
    else { s.st = 'down'; s.bleed = T.bleed_time; s.job = 'idle'; s.prog = 0; this.emit('down', { x: s.x, z: s.z, i: s.i }); }
  }
  smash(p) { if (p.state === 'broken') return; p.state = 'broken'; this.emit('smash', { x: p.x, z: p.z }); }
  hang(h) {
    const k = this.k, s = k.carry; k.carry = null; s.st = 'hooked'; s.x = h.x; s.z = h.z; s.hook = h; h.who = s; s.hooks++;
    s.stage = this.tune.hook_stage * (3 - s.hooks); s.prog = 0; this.stats.hooks++;
    k.chainCd = k.dashCd = 0; // the reward for the walk to the hook
    this.emit('hook', { x: h.x, z: h.z, i: s.i }); this.tears(15);
    if (s.hooks >= 3) { this.freeHook(h); this.stats.hookKills++; this.die(s, 'hook'); return; }
    let come = 0, run = 0;
    for (const o of this.s) { // one roll per survivor, at the moment of the scream
      if (o.st !== 'free' || hyp(o.x - h.x, o.z - h.z) > this.tune.lure_radius) continue;
      if (this.rng() < this.tune.rescue_chance) { this.setJob(o, 'rescue', h.node, 40); o.tgt = h; come++; } else { this.startFlee(o); run++; }
    }
    this.emit('lure', { come, run });
  }
  freeHook(h) { if (h.who) h.who.hook = null; h.who = null; }
  stepHooks(dt) {
    for (const h of this.map.hooks) {
      h.sab = this.s.some(s => s.job === 'sab' && s.tgt === h && s.st === 'free') ? 1 : 0;
      if (h.broken > 0 && (h.broken -= dt) <= 0) this.emit('hookfixed');
      const s = h.who; if (!s) continue;
      s.stage -= dt;
      if (s.stage <= 0) { this.freeHook(h); this.stats.hookKills++; this.die(s, 'hook'); }
    }
  }
  stepGens(dt) {
    let focus = this.tune.gen_focus; const morale = Math.max(.2, this.alive / this.s.length); // every death slows the rest
    for (const g of this.map.gens) { g.want = g.done ? 0 : focus-- > 0 ? 8 : 2; g.crew = 0; g.rate = 0; }
    for (const s of this.s) if (s.job === 'gen' && s.st === 'free') { const g = s.tgt; g.crew++; if (s.at) g.rate += s.id === 'eng' ? 1.6 : 1; }
    for (const g of this.map.gens) {
      if (g.done) continue;
      if (g.rate > 0) {
        g.regress = false; g.p += dt * Math.min(3.4, g.rate * (1 - .05 * g.rate)) * morale / this.tune.gen_work; // a crowd gathers, but only so many hands fit
        if (this.rng() < dt * .008) { g.p = Math.max(0, g.p - .02); this.emit('boom', { x: g.x, z: g.z }); }
        if (g.p >= 1) { g.p = 1; g.done = true; this.stats.gens++; this.emit('gen', { x: g.x, z: g.z, id: g.id }); this.tears(12); for (const s of this.s) if (s.job === 'gen' && s.tgt === g) this.setJob(s, 'idle'); }
      } else if (g.regress) { g.p -= dt * this.tune.gen_regress / this.tune.gen_work; if (g.p <= 0) { g.p = 0; g.regress = false; } }
    }
  }
  stepChain(dt) {
    const c = this.chain, k = this.k; if (!c) return;
    if (c.who) {
      const s = c.who, dx = k.x - s.x, dz = k.z - s.z, d = hyp(dx, dz);
      c.life -= dt; c.x = s.x; c.z = s.z; s.daze = .6;
      if (s.st !== 'free' || d < 1.9 || c.life <= 0) { this.chain = null; return; }
      s.x += dx / d * 20 * dt; s.z += dz / d * 20 * dt; this.collide(s, .3); return;
    }
    if (c.back) { const dx = k.x - c.x, dz = k.z - c.z, d = hyp(dx, dz); if (d < 1.2) this.chain = null; else { c.x += dx / d * 50 * dt; c.z += dz / d * 50 * dt; } return; }
    for (let i = 0; i < 2; i++) {
      c.x += c.dx * 19 * dt; c.z += c.dz * 19 * dt; c.d += 19 * dt;
      if (c.d > this.tune.chain_range || this.map.grid[idx(c.x, c.z)] === WALL || this.smokes.some(s => hyp(s.x - c.x, s.z - c.z) < s.r)) { c.back = true; return; }
      for (const s of this.s) if (s.st === 'free' && s.inv <= 0 && hyp(s.x - c.x, s.z - c.z) < .95) { c.who = s; c.life = 2; s.beam = 0; this.setJob(s, 'idle'); this.emit('caught', { x: s.x, z: s.z }); return; }
    }
  }
  stepLight(dt) { // flashlights: only while the killer faces them
    const k = this.k;
    if (k.lit && k.mercy <= 0 && k.rage <= 0 && k.blind <= 0) k.blindP += dt / this.tune.flash_time; else k.blindP = Math.max(0, k.blindP - dt * 1.5);
    if (k.blindP >= 1) {
      k.blindP = 0; k.blind = this.tune.blind_time; k.mercy = k.blind + this.tune.mercy_time; this.stats.blinds++;
      if (k.st === 'execute' || k.st === 'lift' || k.st === 'hang') k.st = 'move';
      this.dropCarry(); this.emit('blind'); this.tears(30);
    }
  }

  // ---- survivors ----
  setJob(s, job, node = null, time = 20) { s.job = job; s.node = node; s.jt = time; s.at = false; s.prog = 0; s.tgt = null; s.hide = 0; }
  startFlee(s) {
    if (s.id === 'sprint' && s.cd <= 0) { s.cd = 30; s.boost = Math.max(s.boost, 3); }
    if (s.id === 'smoke' && s.cd <= 0 && hyp(s.x - this.k.x, s.z - this.k.z) < 9) { s.cd = 35; this.smokes.push({ x: s.x, z: s.z, r: 4.5, t: 8 }); this.emit('smoke', { x: s.x, z: s.z }); }
    this.setJob(s, 'flee', this.fleeNode(s), 5);
  }
  fleeNode(s) { // a place this survivor reaches well before the killer does; most follow whoever already runs beside them
    if (this.rng() < .65) for (const o of this.s) if (o !== s && o.job === 'flee' && o.node && o.st === 'free' && Math.abs(o.x - s.x) + Math.abs(o.z - s.z) < 5) {
      if (o.node.f[idx(s.x, s.z)] > 40 && o.node.f[idx(this.k.x, this.k.z)] > o.node.f[idx(s.x, s.z)] + 10) return o.node;
    }
    const me = idx(s.x, s.z), kc = idx(this.k.x, this.k.z); let best = -1e9, pick = null;
    for (const n of this.nodes) {
      const a = n.f[me], b = n.f[kc]; if (a < 40) continue;
      const v = (b - a) - Math.abs(a - 220) * .3 + this.rng() * 70 + (n.pallet?.state === 'up' ? 230 : 0);
      if (v > best) { best = v; pick = n; }
    }
    return pick;
  }
  think(s, d) {
    const k = this.k, sees = d < 26 && this.clear(s.x, s.z, k.x, k.z), helpless = k.stun > 0 || k.blind > 0;
    let fear = 12.5 - s.brave * 5; if (!sees) fear *= .55; if (helpless) fear *= .3; if (k.rage > 0) fear += 5;
    if (s.job === 'rescue') { fear = s.at ? 2.5 : 3.5; if (!s.tgt.who) { d < 20 ? this.startFlee(s) : this.setJob(s, 'idle'); return; } }
    if (s.job === 'harass') fear = 7.5;
    if (s.job === 'flee') {
      if (d < fear + 6) { s.jt = Math.max(s.jt, 2.5); if (!s.node || s.node.f[idx(s.x, s.z)] < 25 || s.node.f[idx(k.x, k.z)] < s.node.f[idx(s.x, s.z)] + 15) s.node = this.fleeNode(s); return; }
      if (s.jt > 0) { if (!s.node || s.node.f[idx(s.x, s.z)] < 25) s.node = this.fleeNode(s); return; }
      this.setJob(s, 'idle');
    }
    if (d < fear) {
      if (s.id === 'ghost' && s.hp === 2 && d > 4.5 && k.dash <= 0) { if (s.job !== 'hide') this.setJob(s, 'hide', null, 4); return; }
      this.startFlee(s); return;
    }
    if (s.job === 'heal') { const o = s.tgt; if (!o || o.hp >= 2 || !['free', 'down'].includes(o.st) || o.job === 'flee' || hyp(o.x - s.x, o.z - s.z) > 20) this.setJob(s, 'idle'); return; }
    if (s.job === 'gen' && s.tgt.done) this.setJob(s, 'idle');
    // harassers come looking for you
    if (['flash', 'taunt'].includes(s.id) && s.hp === 2 && !['harass', 'rescue'].includes(s.job) && d < (k.carry ? 34 : 24) && this.harassers < 5 && s.cd <= 0) { this.setJob(s, 'harass', null, 14); this.harassers++; return; }
    if (s.job !== 'idle' && s.jt > 0) return;
    if (s.job === 'gen') { s.jt = 20; return; }
    // help someone near
    if (this.rng() < (s.id === 'medic' ? .9 : .4)) {
      let best = s.id === 'medic' ? 20 : 13, pick = null;
      for (const o of this.s) if (o !== s && !o.helper && o.hp < 2 && (o.st === 'down' || (o.st === 'free' && o.job !== 'flee' && o.job !== 'rescue'))) {
        const q = hyp(o.x - s.x, o.z - s.z); if (q < best && hyp(o.x - k.x, o.z - k.z) > 9 && this.clear(s.x, s.z, o.x, o.z, true)) { best = q; pick = o; }
      }
      if (pick) { this.setJob(s, 'heal', null, 30); s.tgt = pick; pick.helper = s; if (pick.st === 'free') this.setJob(pick, 'wait', null, 12); return; }
    }
    if (s.id === 'sab' && s.cd <= 0) {
      const h = this.map.hooks.filter(h => !h.who && h.broken <= 0 && !h.sab).sort((a, b) => a.node.f[idx(s.x, s.z)] - b.node.f[idx(s.x, s.z)])[0];
      if (h && this.map.hooks.filter(h => h.broken > 0 || h.sab).length < 2 && h.node.f[idx(s.x, s.z)] < 350) { this.setJob(s, 'sab', h.node, 25); s.tgt = h; h.sab = 1; return; }
    }
    let best = 1e9, pick = null;
    if (this.rng() < (s.id === 'eng' ? .95 : .6)) for (const g of this.map.gens) if (!g.done && g.crew < g.want) {
      const v = g.node.f[idx(s.x, s.z)] + this.rng() * 200; if (v < best) { best = v; pick = g; }
    }
    if (pick) { const a = pick.crew++; this.setJob(s, 'gen', pick.node, 45); s.tgt = pick; s.slot = a % 8; return; }
    const near = this.nodes.filter(n => n.f[idx(s.x, s.z)] < 420 && !n.gen); this.setJob(s, 'roam', near[(this.rng() * near.length) | 0], 7 + this.rng() * 8);
  }
  stepSurvivor(s, dt) {
    const k = this.k, T = this.tune; s.px = s.x; s.pz = s.z;
    if (s.helper && (s.helper.job !== 'heal' || s.helper.tgt !== s || s.helper.st !== 'free')) s.helper = null;
    if (s.st === 'carried' || s.st === 'hooked') return;
    if (s.st === 'down') {
      if ((s.bleed -= dt) <= 0) { this.die(s, 'bleed'); return; }
      if (!s.helper && k.target !== s) { const d = hyp(s.x - k.x, s.z - k.z) || 1; s.yaw = Math.atan2(-(s.x - k.x) / d, -(s.z - k.z) / d); s.x += (s.x - k.x) / d * .45 * dt; s.z += (s.z - k.z) / d * .45 * dt; this.collide(s, .35); }
      return;
    }
    for (const f of ['boost', 'inv', 'cd', 'daze']) s[f] = Math.max(0, s[f] - dt); s.jt -= dt; s.beam = 0;
    if (s.daze > 0) { s.v = 0; return; }
    const d = hyp(s.x - k.x, s.z - k.z);
    if (s.i % 15 === ((this.t * 60) | 0) % 15) {
      if (s.i < 15) this.harassers = this.s.reduce((n, o) => n + (o.job === 'harass' && o.st === 'free'), 0);
      this.think(s, d);
    }
    let gx = null, gz = null, sp = T.run_speed, crouch = 0; // where to go this step
    const to = (x, z) => { gx = x; gz = z; };
    const follow = (f, sign = 1) => { // walk down a distance field, aiming a few cells ahead
      let c = idx(s.x, s.z), cx = c % N, cz = (c / N) | 0, ax = null, az = null;
      for (let i = 0; i < 4; i++) {
        let b = f[cz * N + cx] * sign, nx = cx, nz = cz;
        for (const [dx, dz] of DIRS) {
          const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= N || z >= N) continue;
          const v = f[z * N + x]; if (v === 65535 || (dx && dz && (solid(this.map.grid[cz * N + x]) || solid(this.map.grid[z * N + cx])))) continue;
          if (v * sign < b) { b = v * sign; nx = x; nz = z; }
        }
        if (nx === cx && nz === cz) break;
        cx = nx; cz = nz; const wx = cx - HALF + .5, wz = cz - HALF + .5;
        if (i && !this.clear(s.x, s.z, wx, wz, true)) break;
        ax = wx; az = wz;
      }
      if (ax !== null) to(ax, az);
    };
    switch (s.job) {
      case 'flee': if (s.node) follow(s.node.f); else follow(this.kf, -1); break;
      case 'roam': sp = T.run_speed * .57; if (s.node && s.node.f[idx(s.x, s.z)] > 30) follow(s.node.f); else { crouch = 1; } break;
      case 'hide': crouch = 1; s.hide = 1; break;
      case 'wait': crouch = .6; if (!s.helper) s.jt = Math.min(s.jt, .5); break;
      case 'gen': {
        const g = s.tgt, a = s.slot * Math.PI / 4, x = g.x + Math.cos(a) * 1.3, z = g.z + Math.sin(a) * 1.3, q = hyp(x - s.x, z - s.z);
        s.at = hyp(g.x - s.x, g.z - s.z) < 1.9;
        if (q > .3 && !(s.at && s.jt < 35)) { q < 3 ? to(x, z) : follow(s.node.f); } else { s.yaw = Math.atan2(-(g.x - s.x), -(g.z - s.z)); crouch = .7; }
        break;
      }
      case 'sab': {
        const h = s.tgt;
        if (hyp(h.x - s.x, h.z - s.z) > 1.3) follow(s.node.f);
        else { s.yaw = Math.atan2(-(h.x - s.x), -(h.z - s.z)); if ((s.prog += dt / 3) >= 1) { h.sab = 0; if (!h.who) { h.broken = 30; this.emit('sab', { x: h.x, z: h.z }); } s.cd = 45; this.setJob(s, 'idle'); } }
        break;
      }
      case 'rescue': {
        const h = s.tgt, q = hyp(h.x - s.x, h.z - s.z); s.at = q < 1.5;
        if (q > 1.4 + (s.i % 5) * .35) q < 3 ? to(h.x, h.z) : follow(s.node.f);
        if (s.at && h.who && (s.prog += dt / 1.4) >= 1) {
          const o = h.who; this.freeHook(h); o.st = 'free'; o.hp = 1; o.x = s.x; o.z = s.z; o.inv = 2.5; o.boost = 2.5; this.startFlee(o); this.startFlee(s);
          this.stats.rescues++; this.emit('rescue', { x: h.x, z: h.z }); this.tears(10);
        }
        break;
      }
      case 'heal': {
        const o = s.tgt, q = hyp(o.x - s.x, o.z - s.z);
        if (q > 1.1) { to(o.x, o.z); s.prog = 0; }
        else {
          crouch = .8; s.yaw = Math.atan2(-(o.x - s.x), -(o.z - s.z));
          if ((s.prog += dt / (T.heal_time * (s.id === 'medic' ? .4 : 1) * (o.st === 'down' ? 1.4 : 1))) >= 1) { if (o.st === 'down') { o.st = 'free'; o.hp = 1; o.job = 'idle'; } else o.hp = 2; o.helper = null; this.setJob(o, 'idle'); this.setJob(s, 'idle'); this.emit('heal', { x: o.x, z: o.z }); }
        }
        break;
      }
      case 'harass': {
        const see = this.clear(s.x, s.z, k.x, k.z), want = s.id === 'flash' ? 9 : 11;
        const face = ((s.x - k.x) * -Math.sin(k.yaw) + (s.z - k.z) * -Math.cos(k.yaw)) / (d || 1);
        if (!see || d > want + 3) follow(this.kf); else if (d < want - 1.5) follow(this.kf, -1);
        else {
          s.yaw = Math.atan2(-(k.x - s.x), -(k.z - s.z));
          if (s.id === 'flash') { // at most three beams at once
            if (this.beams < 3 && k.blind <= 0) { this.beams++; s.beam = 1; if (face > .5) k.lit = true; s.batt = (s.batt || 0) + dt; if (s.batt > 5) { s.batt = 0; s.cd = 9; this.setJob(s, 'idle'); this.startFlee(s); } }
          } else { crouch = Math.sin(this.t * 14 + s.jink) > 0 ? 1 : 0; s.prog += dt; if (s.prog > .9) { s.prog = 0; if (face > .4) { this.stats.taunts++; this.tears(2); this.emit('taunt', { x: s.x, z: s.z }); } } }
        }
        if (s.jt <= 0) { s.cd = 12; this.setJob(s, 'idle'); }
        break;
      }
    }
    if (s.boost > 0) sp *= T.boost_mult;
    const cell = this.map.grid[idx(s.x, s.z)]; s.hop = 0;
    if (cell === WINDOW || (cell === PALLET && this.map.pallets.some(p => p.state === 'down' && Math.abs(p.x - s.x) < p.hx + .5 && Math.abs(p.z - s.z) < p.hz + .5))) { sp *= .6; s.hop = 1; }
    if (s.job === 'flee' && d < 3.2 + s.brave * 3) this.throwPallet(s, d);
    let vx = 0, vz = 0;
    if (gx !== null) {
      let a = Math.atan2(gz - s.z, gx - s.x); if (s.job === 'flee' && d > 4) a += Math.sin(this.t * 2.2 + s.jink) * .22;
      vx = Math.cos(a) * sp; vz = Math.sin(a) * sp;
      let dy = Math.atan2(-vx, -vz) - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * Math.min(1, dt * 12);
      s.stuckT += dt;
      if (s.stuckT > 1.5) { if (hyp(s.x - s.sx, s.z - s.sz) < .5) { [s.x, s.z] = this.openNear(s.x, s.z); if (s.job === 'flee') s.node = this.fleeNode(s); else if (s.job !== 'rescue') s.jt = 0; } s.stuckT = 0; s.sx = s.x; s.sz = s.z; }
    } else { s.stuckT = 0; s.sx = s.x; s.sz = s.z; }
    for (const o of this.s) { // personal space, so a swing meets a crowd and not a stack
      if (o === s || o.st !== 'free') continue; const dx = s.x - o.x, dz = s.z - o.z; if (dx > .8 || dx < -.8 || dz > .8 || dz < -.8) continue;
      const q = hyp(dx, dz) || .01; if (q < .8) { vx += dx / q * (.8 - q) * 5; vz += dz / q * (.8 - q) * 5; }
    }
    s.x += vx * dt; s.z += vz * dt; this.collide(s, .3);
    s.v = hyp(s.x - s.px, s.z - s.pz) / dt; s.crouch += (crouch - s.crouch) * Math.min(1, dt * 14);
    if (s.v > 3 || s.hp === 1) { s.markT -= dt * Math.max(1, s.v); if (s.markT <= 0) { s.markT = 1.3; if (s.v > 3 && s.id !== 'ghost') this.emit('scratch', { x: s.x, z: s.z, a: s.yaw }); if (s.hp === 1) this.emit('blood', { x: s.x, z: s.z }); } }
  }
  throwPallet(s, d) {
    const k = this.k, p = this.map.pallets.find(p => p.state === 'up' && Math.abs(p.x - s.x) < p.hx + .7 && Math.abs(p.z - s.z) < p.hz + .7); if (!p) return;
    p.state = 'down'; this.emit('pallet', { x: p.x, z: p.z });
    if (hyp(Math.max(0, Math.abs(k.x - p.x) - p.hx), Math.max(0, Math.abs(k.z - p.z) - p.hz)) < 2.3) this.stunKiller(this.tune.stun_time, 'pallet');
  }
}
globalThis.KT = { Sim, ROLES, HALF, N, field, idx };
})();
