// PROTOTYPE - NOT FOR PRODUCTION
// All sound is synthesised here; no files.
(() => {
'use strict';
let ac, out, noise, chase, wind, nextBeat = 0;
const A = window.KA = {
  start(o) {
    ac = o.ac; out = ac.createDynamicsCompressor(); out.connect(o.out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (freq, q, vol) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(); return { f, g }; };
    wind = loop(320, .6, .07);
    chase = ac.createGain(); chase.gain.value = 0; chase.connect(out);
    for (const f of [41.2, 41.7, 61.8]) { const o = ac.createOscillator(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 220; o.connect(l).connect(chase); o.start(); }
  },
  tick(heat, rage) { // heat 0..1: how close the hunt is
    if (!ac) return; const t = ac.currentTime; chase.gain.setTargetAtTime(heat * .13 + (rage ? .12 : 0), t, .4); wind.f.frequency.setTargetAtTime(280 + Math.sin(t * .3) * 90, t, .5);
    if (heat > .05 && t > nextBeat) { nextBeat = t + 1 - heat * .55; A.osc('sine', 62, 34, .16, .5 * heat + .12); setTimeout(() => A.osc('sine', 54, 30, .14, .35 * heat + .08), 150); if (heat > .6) A.hiss(2600, 1.5, .05, .06); }
  },
  bus(p) { const g = ac.createGain(), s = ac.createStereoPanner(); g.gain.value = p ? p.vol : 1; s.pan.value = p ? p.pan : 0; g.connect(s).connect(out); return g; },
  osc(type, f0, f1, dur, vol, p, at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(A.bus(p)); o.start(t); o.stop(t + dur + .02); },
  hiss(freq, q, dur, vol, p, f1, at = 0) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(A.bus(p)); s.start(t, Math.random()); s.stop(t + dur + .02); },
  scream(p, big) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(), k = .8 + Math.random() * .7, d = big ? 1.1 : .5; o.type = 'sawtooth'; o.frequency.setValueAtTime(420 * k, t); o.frequency.linearRampToValueAtTime(760 * k, t + .09); o.frequency.exponentialRampToValueAtTime(260 * k, t + d); v.frequency.value = 23; vg.gain.value = 45; v.connect(vg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1250 * k; f.Q.value = 1.6; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(big ? .4 : .28, t + .03); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(f).connect(g).connect(A.bus(p)); o.start(t); v.start(t); o.stop(t + d); v.stop(t + d); A.hiss(1900 * k, 2, d * .7, .08, p); },
  play(e, p) {
    if (!ac) return; const { osc, hiss, scream } = A;
    switch (e.t) {
      case 'swing': hiss(700, 1.2, .26, .45, null, 2600); osc('sawtooth', 92, 60, .3, .12); break;
      case 'hit': hiss(420, .8, .16, .8, p); osc('sine', 130, 45, .16, .6, p); scream(p); break;
      case 'down': hiss(300, .8, .25, .9, p); osc('sine', 110, 35, .28, .8, p); scream(p, true); break;
      case 'kill': hiss(240, .7, .4, 1, p); osc('sine', 90, 28, .4, .9, p); if (e.how === 'hook') { osc('sawtooth', 70, 210, 1.2, .25, p); scream(p, true); } break;
      case 'chain': hiss(3600, 5, .5, .4, null, 2200); for (let i = 0; i < 7; i++) osc('square', 1500 + Math.random() * 900, 900, .04, .06, null, i * .05); break;
      case 'caught': osc('square', 900, 200, .12, .3, p); scream(p); break;
      case 'dash': hiss(180, .7, .8, .8, null, 900); osc('sawtooth', 70, 150, .6, .3); break;
      case 'stun': osc('sine', 180, 40, .3, 1); hiss(900, .7, .25, .9); osc('sawtooth', 120, 55, .9, .3); break;
      case 'blind': osc('sine', 3100, 2900, 1.6, .14); osc('sawtooth', 130, 60, .8, .25); break;
      case 'pallet': hiss(700, .8, .2, .8, p); osc('triangle', 170, 60, .18, .6, p); break;
      case 'smash': for (let i = 0; i < 4; i++) hiss(500 + i * 300, 1, .14, .6, p, 0, i * .04); break;
      case 'boom': case 'kick': osc('sine', 120, 30, .5, .9, p); hiss(500, .5, .5, .8, p, 120); break;
      case 'gen': for (const f of [146, 185, 220]) osc('sawtooth', f, f * .99, 1.9, .16, { vol: 1, pan: p.pan }); osc('sine', 60, 58, 2, .5); break;
      case 'hook': osc('square', 700, 160, .16, .4, p); scream(p, true); osc('sine', 80, 30, .7, .7); break;
      case 'taunt': osc('square', 1900, 1700, .03, .22, p); osc('square', 1900, 1700, .03, .22, p, .12); break;
      case 'click': osc('square', 2600, 1400, .025, .25, p); break;
      case 'rage': osc('sawtooth', 55, 190, 1.4, .5); hiss(300, .6, 1.4, .6, null, 1400); break;
      case 'dodge': hiss(1500, 1, .2, .4, p, 3500); break;
      case 'smoke': hiss(1200, .5, 1.6, .4, p); break;
      case 'rescue': case 'drop': osc('square', 400, 900, .1, .2, p); scream(p); break;
      case 'win': for (const [i, f] of [110, 131, 165, 220].entries()) osc('triangle', f, f, 2.4, .28, null, i * .28); break;
      case 'lose': for (const [i, f] of [196, 165, 131, 98].entries()) osc('sawtooth', f, f * .97, 1.8, .14, null, i * .35); break;
    }
  },
};
})();
