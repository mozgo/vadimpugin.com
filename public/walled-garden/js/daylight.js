// The garden keeps the visitor's own hours: at night fog and the moon (in its real phase), at dawn and
// dusk a low warm sun, by day a pale haze and the sun high. On top of that every visit draws its own
// sky, so no two entries look alike: how thick the haze is, the tint.
import { clamp, lerp, smooth, mix3 } from './util.js';

// [hour, haze colour, haze amount, fog density factor, tint of the garden]
const KEYS = [
  [0, [0.012, 0.018, 0.035], 0.30, 1.32, [0.70, 0.80, 1.00]],
  [5, [0.030, 0.030, 0.060], 0.40, 1.25, [0.78, 0.82, 0.98]],
  [6.6, [0.40, 0.22, 0.15], 0.55, 1.08, [1.12, 0.94, 0.82]],
  [9, [0.55, 0.56, 0.52], 0.55, 0.90, [1.06, 1.05, 1.00]],
  [15.5, [0.58, 0.58, 0.54], 0.58, 0.88, [1.06, 1.05, 1.00]],
  [18.4, [0.46, 0.21, 0.13], 0.58, 1.02, [1.16, 0.90, 0.76]],
  [20.2, [0.05, 0.06, 0.13], 0.45, 1.18, [0.80, 0.84, 1.00]],
  [24, [0.012, 0.018, 0.035], 0.30, 1.32, [0.70, 0.80, 1.00]],
];

// the moon's age, from a known new moon (6 Jan 2000, 18:14 UTC): 0 new, 0.5 full
function moonPhase(date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return ((days / 29.530588853) % 1 + 1) % 1;
}

// (Dec 24, Vadim: symmetry) the sun and the moon stand on the garden's axis, at the end of the alley
export function visitSky(date = new Date()) {
  const r = () => (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);
  return {
    date, az: 0, haze: 0.8 + r() * 0.45, fog: 0.86 + r() * 0.3,
    hue: [(r() - 0.5) * 0.08, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08], moonAz: 0,
    t0: performance.now(), phase: moonPhase(date),
  };
}

export function lightAt(v, now = performance.now()) {
  // the visitor's local time, running on while they stay
  const d = new Date(v.date.getTime() + (now - v.t0));
  const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] <= h) k++;
  const a = KEYS[k], b = KEYS[k + 1], t = smooth(a[0], b[0], h);
  const haze = mix3(a[1], b[1], t), tint = mix3(a[4], b[4], t).map((c, i) => c + v.hue[i]);
  const hazeAmt = clamp(lerp(a[2], b[2], t) * v.haze, 0, 0.8), fogK = lerp(a[3], b[3], t) * v.fog;
  // the sun over the day, the moon over the night
  const sunEl = Math.sin(Math.PI * (h - 6.4) / 12.6) * 1.05;
  const moonEl = 0.32 + 0.35 * Math.max(0, -Math.sin(Math.PI * (h - 6.4) / 12.6));
  const sunUp = smooth(-0.06, 0.04, sunEl);
  const body = sunUp > 0.5
    ? { el: Math.max(sunEl, 0.02), az: v.az, col: mix3([1.0, 0.5, 0.25], [1.0, 0.94, 0.8], smooth(0.05, 0.5, sunEl)), size: 0.045, phase: -1, amt: sunUp, halo: 0.55 }
    : { el: moonEl, az: v.moonAz, col: [0.93, 0.94, 1.0], size: 0.032, phase: v.phase, amt: 1 - sunUp, halo: 0.22 };
  const dir = [Math.cos(body.el) * Math.sin(body.az), Math.sin(body.el), -Math.cos(body.el) * Math.cos(body.az)];
  // the low sun warms the horizon on its side
  const glow = smooth(0.45, 0.02, Math.abs(sunEl)) * sunUp;
  return { haze, hazeAmt, fogK, tint, body, dir, glow, hour: h };
}
