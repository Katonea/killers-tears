// node test.js [rules|idle|7|8|9] (no argument runs all): rules hold, idling loses in 6-8 min, and a plain killer can win.
const assert = require('assert'); require('./config.js'); require('./sim.js');
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }), DT = 1 / 60;
const make = seed => new KT.Sim(tune, () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });
const only = process.argv[2], run = n => !only || only === String(n);
const none = { mx: 0, mz: 0, yaw: 0 };
const finite = g => { for (const o of [g.k, ...g.s]) assert(Number.isFinite(o.x + o.z), 'position is a number'); };
if (run('rules')) { // swing: many targets, once each; two hits put them down; walls block
  const g = make(1); assert.equal(g.s.length, 100); assert.equal(g.map.gens.length, 10); assert.equal(g.map.hooks.length, 5);
  for (const h of [...g.map.gens, ...g.map.hooks]) assert(h.node.f[KT.idx(g.k.x, g.k.z)] < 65535, 'every goal is reachable');
  g.map.pallets.forEach(p => { p.state = 'broken'; }); // no stuns in this check
  const three = g.s.filter(s => s.id === 'medic').slice(0, 3), [ox, oz] = [g.k.x, g.k.z], place = () => (g.k.x = ox, g.k.z = oz, three.forEach((s, i) => { s.x = g.k.x + i - 1; s.z = g.k.z - 1.5; s.inv = s.boost = 0; }));
  place(); for (let i = 0; i < 40; i++) g.step(DT, { ...none, attack: i === 0 });
  assert.deepEqual(three.map(s => s.hp), [1, 1, 1]); assert(three[0].boost > 0 && g.k.cd > 1.5, 'boost and cooldown');
  g.k.cd = 0; place(); for (let i = 0; i < 40; i++) g.step(DT, { ...none, attack: i === 0 });
  assert(three.every(s => s.st === 'down'));
  { // smoke does not stop a blade, and everyone hit in one swing runs faster
    const q = make(2), x = q.k.x, z = q.k.z, five = q.s.filter(s => s.id === 'eng').slice(0, 5); q.map.pallets.forEach(p => { p.state = 'broken'; });
    q.s.forEach(s => { if (!five.includes(s)) q.die(s, 'x'); }); five.forEach((s, i) => { s.x = x + (i - 2) * .6; s.z = z + 1.6; }); q.smokes.push({ x, z: z + 1, r: 4.5, t: 8 });
    for (let i = 0; i < 36; i++) q.step(DT, { ...none, yaw: Math.PI, attack: i === 0 });
    assert.deepEqual(five.map(s => s.hp), [1, 1, 1, 1, 1]); assert(five.every(s => s.daze === 0 && s.v > 4.5), 'boosted ' + five.map(s => s.v.toFixed(1)));
    const h = q.map.hooks[0], s = five[0]; q.setJob(s, 'sab', h.node); s.tgt = h; q.stepHooks(DT); assert.equal(h.sab, 1); q.startFlee(s); q.stepHooks(DT); assert.equal(h.sab, 0, 'an interrupted saboteur frees the hook');
  }
  // hook lure is close to 80/20
  const s = three[0]; s.st = 'carried'; g.k.carry = s; g.s.forEach(o => { if (o.st === 'free') { o.x = g.map.hooks[0].x + 3; o.z = g.map.hooks[0].z + 3; } });
  g.events.length = 0; g.hang(g.map.hooks[0]); const l = g.events.find(e => e.t === 'lure'); assert(l.come > 66 && l.come < 90, 'lure ' + l.come);
  g.s.forEach(o => { if (o !== s) g.die(o, 'x'); }); g.step(DT, none); assert.equal(g.result, null, 'a hooked survivor still counts'); g.freeHook(g.map.hooks[0]); g.die(s, 'x'); g.step(DT, none); assert.equal(g.result, 'win');
}
if (run('idle')) { const g = make(7); let first = 0; while (!g.result && g.t < 1200) { g.step(DT, none); g.events.forEach(e => { if (e.t === 'gen' && !first) first = g.t; }); g.events.length = 0; } finite(g);
  console.log(`idle: ${g.result} at ${g.t.toFixed(0)}s, first generator ${first.toFixed(0)}s`); { assert.equal(g.result, 'lose'); assert(g.t > 360 && g.t < 480); } }
for (const seed of [7, 8, 9].filter(run)) { // walks at the nearest survivor, swings, executes, uses skills on cooldown; hooks when one is close
  const g = make(seed), k = g.k, at = {}; let yaw = 0, tg = null;
  while (!g.result && g.t < 1200) {
    const f = Math.round(g.t * 60);
    if (f % 20 === 0) { tg = g.s.filter(s => s.st === 'free' || s.st === 'down').sort((a, b) => g.kf[KT.idx(a.x, a.z)] - g.kf[KT.idx(b.x, b.z)])[0]; if (tg) g.tf = KT.field(g.map.grid, tg.x, tg.z); }
    const hk = g.map.hooks.filter(h => !h.who && h.broken <= 0).sort((a, b) => a.node.f[KT.idx(k.x, k.z)] - b.node.f[KT.idx(k.x, k.z)])[0], hd = hk ? hk.node.f[KT.idx(k.x, k.z)] : 1e9;
    if (k.carry && hk) { tg = { x: hk.x, z: hk.z, st: 'hook' }; g.tf = hk.node.f; }
    const p = g.prompts(), inp = { ...none };
    if (tg) { let gx = tg.x, gz = tg.z;
      if (!g.clear(k.x, k.z, gx, gz, true)) { let b = 1e9; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const v = g.tf[KT.idx(k.x + a, k.z + c)]; if (v < b) { b = v; gx = Math.floor(k.x + a) + .5; gz = Math.floor(k.z + c) + .5; } } }
      yaw = Math.atan2(-(gx - k.x), -(gz - k.z)); inp.mz = 1;
      inp.attack = tg.st === 'free' && Math.hypot(tg.x - k.x, tg.z - k.z) < 3.4; const bait = hd < 260; inp.execute = !!p.down && !bait; inp.carry = !!(p.hook || (p.down && bait && !k.carry)); const d = Math.hypot(tg.x - k.x, tg.z - k.z), see = tg.st === 'free' && g.clear(k.x, k.z, tg.x, tg.z, true); inp.dash = see && d > 5 && d < 11; inp.chain = see && d > 4 && d < 18; inp.action = !!p.gen || !!(p.pallet || p.window) && k.speed < 1.5; }
    inp.yaw = yaw; g.step(DT, inp); g.events.forEach(e => { at[e.t] = (at[e.t] || 0) + 1; if (g.t < 60 && (e.t === 'stun' || e.t === 'blind')) at['early_' + e.t] = (at['early_' + e.t] || 0) + 1; }); g.events.length = 0;
  }
  finite(g); console.log(`bot ${seed}: ${g.result} at ${g.t.toFixed(0)}s left ${g.left} hits/swing ${(g.stats.hits / g.stats.swings).toFixed(2)}`, JSON.stringify(g.stats), JSON.stringify(at));
}
