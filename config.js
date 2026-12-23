// PROTOTYPE - NOT FOR PRODUCTION
// Every tuning value: value, min, max, step. Read live through tune.<name>.
(() => {
const v = (value, min, max, step) => ({ value, min, max, step });
globalThis.CONFIG = {
  seed: 7,
  volume: v(0.55, 0, 1, 0.05),
  mouse_sens: v(0.0022, 0.0005, 0.006, 0.0001), // rad per px
  touch_sens: v(0.0065, 0.002, 0.015, 0.0005), // same, for a finger
  // killer (m/s, s, m)
  killer_speed: v(4.6, 3, 7, 0.1),
  carry_speed: v(3.7, 2, 6, 0.1),
  lunge_speed: v(6.9, 4, 10, 0.1),
  attack_time: v(0.45, 0.2, 1, 0.05),
  attack_range: v(3, 1.5, 5, 0.1),
  attack_arc: v(68, 20, 120, 1),          // half angle, degrees
  hit_cooldown: v(2.7, 0.5, 4, 0.1),
  miss_cooldown: v(1.5, 0.3, 3, 0.1),
  hit_slow: v(0.35, 0.1, 1, 0.05),        // speed factor just after a hit, ramps back to 1
  execute_time: v(1.2, 0.6, 3, 0.1),
  chain_range: v(24, 8, 40, 1),
  chain_cd: v(13, 2, 40, 1),
  dash_speed: v(13.5, 7, 22, 0.5),
  dash_time: v(0.8, 0.3, 2, 0.1),
  dash_cd: v(10, 2, 30, 1),
  stun_time: v(2, 0.5, 4, 0.1),
  blind_time: v(3, 0.5, 6, 0.1),
  mercy_time: v(8, 0, 20, 1),             // immunity after a stun or blind
  rage_time: v(10, 3, 20, 1),
  // survivors
  run_speed: v(4, 2, 6, 0.1),
  boost_mult: v(1.5, 1, 2.5, 0.1),
  boost_time: v(1.8, 0, 5, 0.1),
  heal_time: v(18, 5, 60, 1),
  panic: v(0.3, 0, 1, 0.05),               // chance a bystander freezes 0.9 s when someone beside them is hit
  wiggle_time: v(16, 5, 40, 1),
  bleed_time: v(120, 20, 300, 5),
  hook_stage: v(30, 10, 90, 5),
  rescue_chance: v(0.8, 0, 1, 0.05),
  lure_radius: v(30, 10, 60, 1),
  flash_time: v(1.3, 0.4, 4, 0.1),        // seconds in the beam before blindness
  // generators
  gen_work: v(700, 60, 2000, 10),         // repair seconds for one survivor
  gen_focus: v(2, 1, 10, 1),              // generators the crowd fills with 4 workers at a time
  gen_kick: v(0.1, 0, 0.5, 0.01),
  gen_regress: v(1.2, 0, 6, 0.1),
};
})();
