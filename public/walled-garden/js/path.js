// The way through the garden (Dec 24, Vadim: "we need a more logical system of moving through the levels").
// One path runs from the head of the alley, through the gate of every place, to the Holy Cloud. You are always
// somewhere on it: s, in metres from the start. Scroll, swipe or hold, and s grows; nothing can stop you or get
// in your way. The path bends round what stands in the middle of a place, and at each metre it also says
// which way to look, so the turns are part of the path and never a jump.
import { S } from './garden.js';
import { PLACES } from './places.js';
import { clamp, lerp } from './util.js';

const STEP = 0.1;  // one sample every ten centimetres
const ROUND = 4.9; // how far from the centre you go round a pool or the oak
const TAU = Math.PI * 2;

const arc = (r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, k) => {
  const a = lerp(a0, a1, k / n); return [Math.cos(a) * r, Math.sin(a) * r];
});

// the path across one place, in metres from its centre, from its gate at z = 12 to the next at z = -12;
// side, 1 or -1, is the hand on which it goes round, and changes from place to place
export const MAZE_TURN = 0.45; // in the labyrinth every second hedge opens this far round from the axis
function across(key, side) {
  const flip = (pts) => pts.map(([x, z]) => [x * side, z]);
  if (key === 'labyrinth') {
    // in through a hedge, along the lane to the next opening, in through that, and back
    const up = Math.PI / 2, t = up - MAZE_TURN;
    const half = [[0, 12], [0, 10.7], ...arc(8.85, up, t), ...arc(7.05, t, up), ...arc(5.25, up, t), ...arc(3.45, t, up)];
    const out = half.map(([x, z]) => [-x, -z]).reverse();
    return flip([...half, ...arc(1.65, up, -up), ...out]);
  }
  if (['fountain', 'cartouches', 'datalake', 'chinese'].includes(key)) return flip([[0, 12], ...arc(ROUND, TAU / 4, -TAU / 4), [0, -12]]);
  if (key === 'holycloud') return [[0, 12], [0, 4.4]]; // the end: before the dais
  return [[0, 12], [0, -12]];
}

// a gaussian along the path, sigma in samples, the ends held
function smoothed(a, sigma) {
  const n = a.length, out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const sg = sigma[i], m = Math.ceil(sg * 3); let sum = 0, w = 0;
    for (let k = -m; k <= m; k++) { const g = Math.exp(-k * k / (2 * sg * sg)); sum += g * a[clamp(i + k, 0, n - 1)]; w += g; }
    out[i] = sum / w;
  }
  return out;
}

export class Path {
  // start: where in the alley it begins (z). The alley's last cell is at 0; the next places follow toward -z
  constructor(start) {
    const pts = [[0, start]], owner = [0];
    PLACES.forEach((P, p) => {
      for (const [x, z] of across(P.key, p % 2 ? 1 : -1)) { if (p === 0 && z > 0) continue; pts.push([x, z - p * S]); owner.push(p); }
    });
    // even steps along it
    const X = [], Z = [], O = [];
    for (let i = 1, left = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0);
      let d = left;
      for (; d < l; d += STEP) { X.push(lerp(x0, x1, d / l)); Z.push(lerp(z0, z1, d / l)); O.push(owner[i]); }
      left = d - l;
    }
    const tight = O.map((p) => PLACES[p].key === 'labyrinth');
    const soft = tight.map((t) => (t ? 0.4 : 0.9) / STEP);
    this.x = smoothed(X, soft); this.z = smoothed(Z, soft);
    this.n = X.length; this.length = (this.n - 1) * STEP;
    // which way to look: a little way ahead; and going round something, partly toward it
    const yaw = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const b = Math.min(this.n - 1, i + (tight[i] ? 9 : 14)), a = Math.min(Math.max(0, i - 4), b - 4);
      let y = Math.atan2(this.x[b] - this.x[a], -(this.z[b] - this.z[a]));
      const cz = this.z[i] + O[i] * S, off = Math.abs(this.x[i]);
      if (!tight[i] && off > 0.05) {
        let q = Math.atan2(-this.x[i], cz) - y; q -= Math.round(q / TAU) * TAU;
        y += q * 0.55 * clamp(off / 3.5, 0, 1);
      }
      if (i) y -= Math.round((y - yaw[i - 1]) / TAU) * TAU;
      yaw[i] = y;
    }
    this.yaw = smoothed(yaw, tight.map((t) => (t ? 0.8 : 1.4) / STEP));
    // where each place begins, and where you stop on coming in: inside the gate, with the whole of it before you
    this.from = PLACES.map((_, p) => (p ? O.indexOf(p) * STEP : 0));
    this.stop = PLACES.map((P, p) => (p === 0 ? 0 : P.last ? this.length : this.from[p] + (P.key === 'labyrinth' ? 0.8 : 3)));
  }

  at(s) {
    const f = clamp(s / STEP, 0, this.n - 1.001), i = Math.floor(f), t = f - i;
    return { x: lerp(this.x[i], this.x[i + 1], t), z: lerp(this.z[i], this.z[i + 1], t), yaw: lerp(this.yaw[i], this.yaw[i + 1], t) };
  }

  // how sharply it turns just ahead, in radians a metre: you slow down for a bend
  bend(s, dir) { return Math.abs(this.at(s + dir * 0.6).yaw - this.at(s).yaw) / 0.6; }

  // the point of the path nearest to (x, z), between two distances along it
  nearest(x, z, s0 = 0, s1 = this.length) {
    let best = s0, bd = 1e9;
    for (let i = Math.max(0, Math.floor(s0 / STEP)); i < this.n && i * STEP <= s1; i++) {
      const d = Math.hypot(this.x[i] - x, this.z[i] - z); if (d < bd) { bd = d; best = i * STEP; }
    }
    return best;
  }
}
