// One monad of the garden: a walled cell 24 m square, with a gate in each wall, an alley of arches
// from each gate to the round pool, four beds of broderie, topiary, and mascarons in the walls
// whose eyes follow you. Everything is points. The cell is repeated for ever by reflection, as in a
// mirror cube, so the gates line up into an enfilade with no end.

import { rng, hex, clamp, lerp, shuffleInPlace } from './util.js';
import { MAZE_TURN } from './path.js';

export const S = 24;            // the cell
export const H = S / 2;
export const WALL_IN = 11.55;   // the inner face of the wall (each cell owns half the wall)
export const WALL_H = 4.2;
export const GATE = 1.4;        // half the gate's width
export const GATE_SPRING = 2.3; // where the gate's arch springs
export const ALLEE = 1.5;       // half the alley's width
export const RP = 5.6;          // the round point around the pool
export const BASIN = 3.35;      // the pool's rim, outside
export const WORK_Y = 2.55;     // the centre of the work over the pool

class Cloud {
  constructor(cap = 1 << 16) { this.pos = new Float32Array(cap * 3); this.col = new Uint8Array(cap * 4); this.n = 0; }
  grow() {
    const cap = this.pos.length / 3 * 2;
    const p = new Float32Array(cap * 3); p.set(this.pos); this.pos = p;
    const c = new Uint8Array(cap * 4); c.set(this.col); this.col = c;
  }
  add(x, y, z, c, kind = 0) {
    if (this.n * 3 + 3 > this.pos.length) this.grow();
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 4] = clamp(c[0], 0, 255); this.col[i * 4 + 1] = clamp(c[1], 0, 255);
    this.col[i * 4 + 2] = clamp(c[2], 0, 255); this.col[i * 4 + 3] = kind;
  }
  // (Dec 24, Vadim: "symmetry is very important to us") the half at x > 0, and its exact reflection:
  // each point is followed by its twin, so any prefix (the level of detail) is symmetric too
  mirror(rand) {
    const half = [];
    for (let i = 0; i < this.n; i++) if (this.pos[i * 3] >= 0) half.push(i);
    for (let i = half.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [half[i], half[j]] = [half[j], half[i]]; }
    const { pos, col } = this, n = half.length * 2;
    this.pos = new Float32Array(n * 3); this.col = new Uint8Array(n * 4); this.n = 0;
    for (const i of half) for (const s of [1, -1]) this.add(s * pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], col.subarray(i * 4, i * 4 + 3), col[i * 4 + 3]);
  }
  pairs() { return { pos: this.pos, col: this.col, n: this.n }; }
  done(rand) {
    const n = this.n;
    const pos = this.pos.slice(0, n * 3), col = this.col.slice(0, n * 4);
    shuffleInPlace(n, 0, [[pos, 3], [col, 4]], rand);
    return { pos, col, n };
  }
}

// the four quarter turns about the pool, and the four reflections across the alleys
const ROT = [(x, z) => [x, z], (x, z) => [-z, x], (x, z) => [-x, -z], (x, z) => [z, -x]];
const FLIP = [[1, 1], [-1, 1], [1, -1], [-1, -1]];

// what each place keeps of the common garden, and what it builds instead (see locationPieces)
// (Dec 23, Vadim: the stages must differ radically) each place also has its own enclosure: the alley two
// hedges without end, a corridor that watches you; the court low walls open to the sky; the labyrinth high
// hedges; the belvedere only a balustrade, all view; the data lake a low quay over black water; the
// Chinese garden its red firewall; the holy cloud nothing at all
const KEEP = {
  alley: { walls: 'none', wallH: 0, arches: false, beds: false, pool: 'none', ground: 'alley', basin: 0 },
  cartouches: { walls: 'baroque', wallH: 2.6, arches: true, beds: true, pool: 'octagon', ground: 'garden', basin: BASIN },
  fountain: { walls: 'baroque', wallH: 4.2, arches: true, beds: true, pool: 'fountain', ground: 'garden', basin: BASIN },
  labyrinth: { walls: 'baroque', wallH: 5.2, arches: false, beds: false, pool: 'none', ground: 'gravel', basin: 0.95 },
  belvedere: { walls: 'balustrade', wallH: 1.05, arches: true, beds: true, pool: 'none', ground: 'paving', basin: 0 },
  datalake: { walls: 'quay', wallH: 0.5, arches: true, beds: false, pool: 'round', ground: 'lake', basin: BASIN },
  chinese: { walls: 'chinese', wallH: 4.2, arches: false, beds: false, pool: 'none', ground: 'raked', basin: 3.45 },
  holycloud: { walls: 'none', wallH: 0, arches: false, beds: false, pool: 'none', ground: 'cloud', basin: 1.75 },
};

export function buildCell(el, seed, pk = 'alley') {
  const F = KEEP[pk] || KEEP.alley;
  const R = rng(seed);
  const solid = new Cloud(1 << 17), glow = new Cloud(1 << 13), eyes = new EyeCloud();
  const C = (h) => hex(h);
  const jit = (c, a) => [c[0] + (R() - 0.5) * a, c[1] + (R() - 0.5) * a, c[2] + (R() - 0.5) * a];
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const hedges = el.hedge.map(C);
  const hedgeCol = () => { const a = hedges[(R() * hedges.length) | 0], b = hedges[(R() * hedges.length) | 0]; return jit(mixc(a, b, R()), 26); };
  const stone = C(el.stone), gravel = C(el.gravel), fill = C(el.fill), brod = C(el.broderie);
  const water = C(el.water), glowC = C(el.glow), accent = C(el.accent), ground = C(el.ground);
  const leafKind = el.motion === 'glint' ? 6 : el.motion === 'still' ? 0 : 1;

  /* ---------- the ground ---------- */
  for (let k = 0; k < (F.ground === 'cloud' || F.ground === 'alley' ? 0 : F.ground === 'paving' || F.ground === 'raked' ? 22000 : 15000); k++) {
    const x = (R() * 2 - 1) * WALL_IN, z = (R() * 2 - 1) * WALL_IN, r = Math.hypot(x, z);
    if (r < (F.pool === 'none' ? 0.2 : BASIN + 0.12)) continue;
    const ax = Math.abs(x), az = Math.abs(z);
    if (F.ground === 'lake' && r > RP + 0.15 && Math.min(ax, az) > 1.45) continue; // the lake, drawn below
    const bed = (F.ground === 'garden' || F.ground === 'paving') && Math.min(ax, az) > 2.0 && Math.max(ax, az) < 9.6 && r > RP + 0.3;
    if (bed) {
      if (R() < 0.5) continue;
      solid.add(x, 0.01, z, jit(R() < 0.8 ? fill : ground, 22), 0);
    } else if (F.ground === 'paving') { // slabs of two marbles, in a chequer set on the diagonal, with joints
      const u = (x + z) / 1.3, v = (x - z) / 1.3, fu = u - Math.floor(u), fv = v - Math.floor(v);
      const joint = fu < 0.04 || fv < 0.04, dark = (Math.floor(u) + Math.floor(v)) & 1;
      solid.add(x, 0.005, z, joint ? shade(stone, 0.32) : jit(shade(dark ? mixc(stone, accent, 0.25) : stone, dark ? 0.58 : 0.96), 10), 0);
    } else if (F.ground === 'raked') { // gravel raked in rings round the stone, as in a dry garden
      const g = 0.5 + 0.5 * Math.cos(r * 11);
      solid.add(x, 0.005 + g * 0.025, z, jit(shade(gravel, 0.42 + 0.5 * g), 14), 0);
    } else {
      const g = R() < 0.82 ? gravel : mixc(gravel, ground, 0.6);
      solid.add(x, 0.005 + R() * 0.02, z, jit(shade(g, 0.62 + R() * 0.28), 24), 0);
    }
  }

  /* ---------- the walls, with a gate in each ---------- */
  const moon = F.walls === 'chinese', MR = 1.75, MY = 1.4; // beyond the firewall the gates are moon gates
  const WH = F.wallH || WALL_H, lowGate = WH < GATE_SPRING + GATE + 0.4; // a wall too low for an arch has a plain gap
  const inOpening = moon ? (z, y) => Math.hypot(z, y - MY) < MR : lowGate ? (z) => Math.abs(z) < GATE
    : (z, y) => Math.abs(z) < GATE && (y < GATE_SPRING || Math.hypot(z, y - GATE_SPRING) < GATE);
  const wallCol = (y, z) => {
    let c;
    if (el.key === 'earth') { // brick, in courses
      const row = Math.floor(y / 0.19), off = (row & 1) * 0.21;
      const mortar = (y % 0.19) < 0.025 || ((z + 12 + off) % 0.42) < 0.03;
      c = mortar ? shade(stone, 0.7) : jit(hedges[(row * 7 + Math.floor((z + 12 + off) / 0.42) * 3) % 4], 18);
    } else if (el.key === 'metal') { // polished: bands of reflected light
      const b = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(y * 1.7 + 0.3)), 3);
      c = jit(shade(hedges[2], b), 12);
    } else if (el.key === 'water') {
      c = jit(mixc(hedges[0], hedges[2], clamp(y / WH, 0, 1)), 20);
    } else c = hedgeCol();
    return shade(c, 0.5 + 0.5 * clamp(y / 1.8, 0, 1));
  };
  const wallKind = moon ? 0 : el.key === 'water' ? 7 : el.key === 'earth' ? 0 : leafKind;
  const leafy = !moon && (el.key === 'wood' || el.key === 'fire');
  let ROTK = 0;
  for (let k = 0; k < (F.walls === 'none' ? 0 : 4); k++) {
    const T = ROT[k]; ROTK = k;
    const put = (x, y, z, c, kind) => { const [a, b] = T(x, z); solid.add(a, y, b, c, kind); };
    const putG = (x, y, z, c, kind) => { const [a, b] = T(x, z); glow.add(a, y, b, c, kind); };
    if (F.walls === 'balustrade') { balustrade(put); continue; }
    if (F.walls === 'quay') { quay(put, putG); continue; }
    // inner face
    for (let i = 0; i < Math.round(4400 * WH / WALL_H); i++) {
      const z = (R() * 2 - 1) * H, y = R() * WH;
      if (inOpening(z, y)) continue;
      const d = leafy ? (R() - 0.5) * 0.12 : 0;
      put(WALL_IN + d, y, z, wallCol(y, z), wallKind);
    }
    // the top
    for (let i = 0; i < 700; i++) {
      const z = (R() * 2 - 1) * H, x = WALL_IN + R() * (H - WALL_IN);
      put(x, WH + (leafy ? R() * 0.08 : 0), z, shade(wallCol(WH, z), 1.12), wallKind);
    }
    if (moon) { firewall(put); continue; }
    // the reveal of the gate
    if (lowGate) for (let i = 0; i < 240; i++) put(WALL_IN + R() * (H - WALL_IN), R() * WH, (R() < 0.5 ? -1 : 1) * GATE, shade(stone, 0.75 + R() * 0.2), 0);
    else for (let i = 0; i < 420; i++) {
      const L1 = GATE_SPRING, L2 = Math.PI * GATE, t = R() * (2 * L1 + L2), x = WALL_IN + R() * (H - WALL_IN);
      let y, z;
      if (t < L1) { y = t; z = GATE; } else if (t < 2 * L1) { y = t - L1; z = -GATE; } else { const a = (t - 2 * L1) / GATE; z = GATE * Math.cos(a); y = GATE_SPRING + GATE * Math.sin(a); }
      put(x, y, z, shade(stone, 0.75 + R() * 0.2), 0);
    }
    // pilasters at the gate, in stone
    for (const s of [-1, 1]) {
      for (let i = 0; i < 520; i++) {
        const y = R() * (WH + 0.15), f = R();
        let x, z;
        if (f < 0.55) { x = WALL_IN - 0.16; z = s * (GATE + 0.05 + R() * 0.7); }
        else if (f < 0.78) { x = WALL_IN - 0.16 * R(); z = s * (GATE + 0.05); }
        else { x = WALL_IN - 0.16 * R(); z = s * (GATE + 0.75); }
        put(x, y, z, jit(shade(stone, 0.6 + 0.4 * clamp(y / 2, 0, 1)), 16), 0);
      }
      // an urn on top of each pilaster
      urn(put, WALL_IN + 0.15, WH + 0.15, s * (GATE + 0.42), 0.5);
    }
    // finials along the top
    for (let z = -10.5; z <= 10.6; z += 3) {
      if (Math.abs(z) < 2.8) continue;
      for (let i = 0; i < 70; i++) {
        const u = R() * 2 - 1, a = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u), r = 0.17;
        put(WALL_IN + 0.22 + rr * Math.cos(a) * r, WH + 0.3 + u * r, z + rr * Math.sin(a) * r, jit(stone, 20), 0);
      }
      for (let i = 0; i < 18; i++) put(WALL_IN + 0.22, WH + R() * 0.15, z + (R() - 0.5) * 0.08, shade(stone, 0.7), 0);
    }
    // mascarons, faces that the wall grows; and one over the gate
    if (WH > 3.4) for (const z of [-6.6, 6.6]) mascaron(put, eyes, k, WALL_IN - 0.02, 2.2, z, 1);
    if (!lowGate) mascaron(put, eyes, k, WALL_IN - 0.02, GATE_SPRING + GATE + 0.22, 0, 0.42);
    // the tall palissade of the alley has a second tier of faces, higher up, all watching
    if (WH > 5.5) for (const z of [-9.4, -3.8, 3.8, 9.4]) mascaron(put, eyes, k, WALL_IN - 0.02, WH - 1.35, z, 0.68);
  }

  // the belvedere has no wall, only a balustrade: you see out over the garden
  function balustrade(put) {
    const top = WH;
    for (let i = 0; i < 3400; i++) {
      const z = (R() * 2 - 1) * H; if (Math.abs(z) < GATE) continue;
      const f = R(), rail = f < 0.62, y0 = rail ? top - 0.13 : 0, d = R() * 0.32;
      if (R() < 0.5) put(WALL_IN, y0 + R() * 0.13, z, jit(shade(stone, rail ? 0.82 : 0.55), 10), 0); // the faces
      else put(WALL_IN + d, y0 + 0.13, z, jit(shade(stone, rail ? 1.05 : 0.7), 10), 0); // the tops
    }
    for (let z = -H + 0.17; z < H; z += 0.32) { // balusters, turned like vases
      if (Math.abs(z) < GATE + 0.3) continue;
      for (let i = 0; i < 80; i++) {
        const h = R(), a = R() * Math.PI * 2, rr = 0.045 + 0.06 * Math.pow(Math.sin(Math.PI * clamp((h - 0.05) / 0.75, 0, 1)), 2) + (h > 0.86 ? 0.025 : 0);
        put(WALL_IN + 0.16 + Math.cos(a) * rr, 0.13 + h * (top - 0.26), z + Math.sin(a) * rr, jit(shade(stone, 0.55 + 0.45 * h), 12), 0);
      }
    }
    for (const s of [-1, 1]) { // a post on each side of the gap, with an urn on it
      for (let i = 0; i < 420; i++) {
        const f = R(), y = R() * (top + 0.12);
        const x = f < 0.5 ? WALL_IN - 0.02 : WALL_IN - 0.02 + R() * 0.4, z = s * (f < 0.5 ? GATE + R() * 0.4 : f < 0.75 ? GATE : GATE + 0.4);
        put(x, y, z, jit(shade(stone, 0.6 + 0.4 * y / top), 12), 0);
      }
      urn(put, WALL_IN + 0.18, top + 0.12, s * (GATE + 0.2), 0.62);
    }
  }

  // the data lake is held only by a low quay of dark stone, its edge lit like a screen's
  function quay(put, putG) {
    for (let i = 0; i < 2600; i++) {
      const z = (R() * 2 - 1) * H; if (Math.abs(z) < GATE) continue;
      if (R() < 0.55) put(WALL_IN, R() * WH, z, jit(shade(stone, 0.28 + 0.2 * R()), 8), 0);
      else put(WALL_IN + R() * (H - WALL_IN), WH, z, jit(shade(stone, 0.45), 8), 0);
    }
    for (let i = 0; i < 1300; i++) {
      const z = (R() * 2 - 1) * H; if (Math.abs(z) < GATE) continue;
      putG(WALL_IN - 0.01, WH + 0.01, z, jit(glowC, 20), 0);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 260; i++) putG(WALL_IN + R() * (H - WALL_IN), WH + 0.01, s * GATE, glowC, 0);
  }

  // the wall beyond which the Chinese garden lies: vermilion, a moon gate, a roof of green tiles, and fire
  // running along its ridge
  function firewall(put) {
    for (let i = 0; i < 700; i++) { // the round reveal of the moon gate
      const a = R() * Math.PI * 2, z = Math.cos(a) * MR, y = MY + Math.sin(a) * MR;
      if (y < 0) continue;
      put(WALL_IN + R() * (H - WALL_IN), y, z, jit(shade(stone, 0.8), 14), 0);
      if (R() < 0.5) put(WALL_IN - 0.02, y, z * (1 + R() * 0.08), jit(C('#e9e2cf'), 10), 0); // its white frame
    }
    const tile = C('#3e5a4f'), x0 = WALL_IN + 0.22;
    for (let i = 0; i < 4200; i++) { // the roof: two slopes, in rows of tiles, the ends turned up
      const z = (R() * 2 - 1) * H, u = R() * 2 - 1, up = Math.pow(Math.max(0, Math.abs(z) - 10.4), 2) * 0.35;
      const y = WALL_H + 0.42 - Math.abs(u) * 0.36 + up + (Math.abs(u) > 0.95 ? -0.05 : 0);
      const row = Math.floor((z + 12) / 0.16) % 2;
      put(x0 + u * 0.6, y, z, jit(shade(tile, row ? 0.75 : 1.05), 12), 6);
    }
    for (let i = 0; i < 900; i++) { const z = (R() * 2 - 1) * H; put(x0, WALL_H + 0.45 + R() * 0.05, z, jit(shade(tile, 0.6), 10), 0); } // the ridge
    for (let i = 0; i < 1500; i++) { // and the fire on it
      const z = (R() * 2 - 1) * H;
      const p = (x, y, zz, c) => { const [aa, bb] = ROT[ROTK](x, zz); glow.add(aa, y, bb, c, 9); };
      p(x0 + (R() - 0.5) * 0.2, WALL_H + 0.5, z, jit(R() < 0.6 ? accent : C('#ff5a26'), 40));
    }
  }

  function urn(put, x, y, z, s) {
    for (let i = 0; i < 160; i++) {
      const h = R(), a = R() * Math.PI * 2;
      // a lathe: foot, belly, neck, lip
      const prof = h < 0.15 ? 0.12 + h * 0.4 : h < 0.7 ? 0.18 + 0.16 * Math.sin((h - 0.15) / 0.55 * Math.PI) : h < 0.85 ? 0.14 : 0.2;
      put(x + Math.cos(a) * prof * s, y + h * 0.9 * s, z + Math.sin(a) * prof * s, jit(shade(stone, 0.7 + 0.3 * h), 18), 0);
    }
  }

  // a mascaron in the wall's frame: the wall at x = x0, the face bulging toward -x (into the cell)
  function mascaron(put, eyes, k, x0, y0, z0, s) {
    const A = 0.42 * s, B = 0.56 * s, D = 0.24 * s;
    const faceCol = el.key === 'metal' ? stone : el.key === 'water' ? mixc(stone, water, 0.3) : stone;
    for (let i = 0; i < 1000 * s; i++) {
      const u = (R() * 2 - 1) * A, v = (R() * 2 - 1) * B;
      const q = 1 - (u / A) ** 2 - (v / B) ** 2;
      if (q < 0) continue;
      let w = D * Math.sqrt(q), c = jit(faceCol, 20);
      const eu = Math.abs(u) - 0.16 * s, ev = v - 0.1 * s;
      const sock = Math.exp(-(eu * eu + ev * ev) / (0.006 * s * s));
      w -= 0.07 * s * sock; c = shade(c, 1 - 0.55 * sock);
      if (v > -0.18 * s && v < 0.12 * s) w += 0.11 * s * Math.exp(-(u * u) / (0.004 * s * s)); // the nose
      if (Math.abs(v - 0.24 * s) < 0.05 * s) w += 0.03 * s; // the brow
      const mouth = Math.abs(v + 0.28 * s) < 0.035 * s && Math.abs(u) < 0.15 * s;
      if (mouth) { w -= 0.05 * s; c = shade(C(el.eye === '#ffde6a' ? '#2a0a04' : '#0a0806'), 1); }
      put(x0 - w, y0 + v, z0 + u, c, 0);
    }
    // a crown of thorns or leaves around the face, like the glazed suns
    const spikes = Math.round(16 * Math.max(s, 0.6));
    for (let j = 0; j < spikes; j++) {
      const a0 = (j / spikes) * Math.PI * 2 + (R() - 0.5) * 0.1, len = (0.38 + R() * 0.3) * s, bend = (R() - 0.5) * 0.6;
      const tip = j % 3 === 0 ? accent : stone;
      for (let i = 0; i < 46 * s + 10; i++) {
        const t = R(), wdt = (1 - t) * 0.09 * s, a = a0 + bend * t * t;
        const r = Math.hypot(A, B) * 0.82 + t * len;
        const side = (R() - 0.5) * wdt;
        const uu = Math.cos(a) * r * 0.95 - Math.sin(a) * side, vv = Math.sin(a) * r * 1.05 + Math.cos(a) * side;
        put(x0 - 0.05 * s - (1 - t) * 0.06 * s, y0 + vv, z0 + uu, jit(mixc(stone, tip, t * t), 18), el.key === 'metal' ? 6 : 0);
      }
    }
    // the eyes: drawn on their own so that the pupils can turn to whoever looks
    const [nx, nz] = ROT[k](-1, 0);
    for (const su of [-1, 1]) {
      const u = su * 0.16 * s, v = 0.1 * s;
      const w = D * Math.sqrt(Math.max(0, 1 - (u / A) ** 2 - (v / B) ** 2)) - 0.04 * s;
      const [ex, ez] = ROT[k](x0 - w, z0 + u);
      eyes.addEye(ex, y0 + v, ez, nx, nz, 0.062 * s, R);
    }
  }

  /* ---------- the alleys of arches ---------- */
  for (let k = 0; k < (F.arches ? 4 : 0); k++) {
    const T = ROT[k];
    for (const ax of [6.6, 8.5, 10.4]) {
      const put = (x, y, z, c, kind) => { const [a, b] = T(x, z); solid.add(a, y, b, c, kind); };
      const putG = (x, y, z, c, kind) => { const [a, b] = T(x, z); glow.add(a, y, b, c, kind); };
      arch(put, putG, ax);
    }
  }
  function arch(put, putG, x0, W = 1.6, Y = 2.3) {
    const L1 = Y, L2 = Math.PI * W, Ltot = 2 * L1 + L2;
    const path = (t) => { // position and in-plane normal along the arch, t in [0, Ltot]
      if (t < L1) return [t, -W, 0, 1]; // y, z, normal (ny, nz)
      if (t > L1 + L2) return [Ltot - t, W, 0, -1];
      const a = Math.PI - (t - L1) / W; // from the left post over the top
      return [Y + Math.sin(a) * W, Math.cos(a) * W, Math.sin(a), Math.cos(a)];
    };
    const style = el.arch;
    const n = style === 'drape' ? 2600 : style === 'leaf' ? 1300 : style === 'brick' ? 1100 : 900;
    for (let i = 0; i < n; i++) {
      const t = R() * Ltot, [y, z, ny, nz] = path(t), ph = R() * Math.PI * 2;
      let rt, c, kind = 0, dx = Math.cos(ph), dn = Math.sin(ph);
      if (style === 'leaf') { rt = 0.17 + (R() - 0.5) * 0.06; c = hedgeCol(); kind = 1; if (R() < 0.04) c = jit(accent, 30); }
      else if (style === 'gold') { rt = 0.045; const side = R() < 0.5 ? -1 : 1; dx = dx * 0.3 + side * 2.0; c = jit(mixc(accent, brod, R()), 30); kind = 6; }
      else if (style === 'brick') { // a square section, voussoirs alternating
        const e = R() * 4, f = e % 1 * 2 - 1, side = Math.floor(e);
        dx = side < 2 ? (side === 0 ? -1 : 1) : f; dn = side < 2 ? f : (side === 2 ? -1 : 1); rt = 0.2;
        c = jit(Math.floor(t / 0.32) % 2 ? hedges[1] : hedges[2], 18);
      } else if (style === 'drape') { // a fabric arch: silver cloth in folds, after the alley at Plato
        const fold = Math.sin(ph * 9 + t * 2.5) * 0.5 + 0.5;
        rt = 0.24 + 0.06 * fold; c = jit(shade(hedges[2], 0.55 + 0.5 * fold), 10);
      } else { rt = 0.06; c = jit(mixc(hedges[2], water, 0.4), 20); kind = 0; }
      put(x0 + dx * rt, y + ny * dn * rt, z + nz * dn * rt, c, kind);
    }
    if (style === 'drip') for (let i = 0; i < 260; i++) { const t = L1 + R() * L2, [y, z] = path(t); putG(x0, y, z, water, 8); }
    if (style === 'gold') for (let i = 0; i < 160; i++) { const t = R() * Ltot, [y, z] = path(t); putG(x0, y, z, accent, 9); }
  }

  /* ---------- the beds: a low box hedge and the broderie ---------- */
  const inBed = (x, z) => x > 2.3 && z > 2.3 && x < 9.3 && z < 9.3 && Math.hypot(x, z) > RP + 0.55;
  const bedPts = []; // broderie strokes in the half of one bed under the diagonal, reflected eight ways
  const stroke = (x, z, w, c, kind = 0, y = 0.05) => { if (z <= x + 0.02 && inBed(x, z)) bedPts.push([x, z, w, c, kind, y]); };
  const ribbon = (pts, w, c, density = 260) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
      const L = Math.hypot(x1 - x0, z1 - z0), m = Math.ceil(L * density * 0.5 * w / 0.1);
      for (let j = 0; j < m; j++) {
        const t = R(), nx = -(z1 - z0) / (L || 1), nz = (x1 - x0) / (L || 1), o = (R() - 0.5) * w;
        stroke(lerp(x0, x1, t) + nx * o, lerp(z0, z1, t) + nz * o, w, jit(c, 22));
      }
    }
  };
  // the Labyrinth and the Theatre build their own beds (see the locations below)
  const openBeds = F.beds;
  if (openBeds) {
    const style = el.broderieStyle;
    if (style === 'scroll' || style === 'flame') {
      for (let s = 0; s < 7; s++) {
        let x = 3 + R() * 6, z = 2.4 + R() * 3, hdg = R() * Math.PI * 2, kap = (R() - 0.5) * 0.8;
        const dk = (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.5);
        const pts = [[x, z]];
        for (let i = 0; i < 140; i++) {
          const ds = 0.06;
          kap += dk * ds * (style === 'flame' ? 1.8 : 1);
          hdg += kap * ds * 2.2;
          x += Math.cos(hdg) * ds; z += Math.sin(hdg) * ds;
          if (!inBed(x, z) || z > x) break;
          pts.push([x, z]);
          if (Math.abs(kap) > 9) break;
          if (i % 22 === 11 && R() < 0.7) { // a leaf off the stem
            const la = hdg + (R() < 0.5 ? 1 : -1) * 0.9, lp = [[x, z]];
            for (let q = 1; q < 7; q++) lp.push([x + Math.cos(la + q * 0.08) * q * 0.07, z + Math.sin(la + q * 0.08) * q * 0.07]);
            ribbon(lp, 0.07, brod, 200);
          }
        }
        ribbon(pts, 0.11, brod);
        const [ex, ez] = pts[pts.length - 1];
        for (let i = 0; i < 26; i++) stroke(ex + (R() - 0.5) * 0.14, ez + (R() - 0.5) * 0.14, 0.1, jit(accent, 40), el.key === 'fire' ? 6 : 0, 0.08);
      }
    } else if (style === 'circuit') {
      for (let s = 0; s < 14; s++) {
        let x = 2.6 + Math.round(R() * 16) * 0.4, z = 2.6 + Math.round(R() * 6) * 0.4, d = (R() * 8) | 0;
        const pts = [[x, z]];
        for (let i = 0; i < 40; i++) {
          if (R() < 0.18) d = (d + (R() < 0.5 ? 1 : 7)) % 8;
          const a = d * Math.PI / 4, st = d % 2 ? 0.2 * Math.SQRT2 : 0.2;
          x += Math.cos(a) * st; z += Math.sin(a) * st;
          if (!inBed(x, z) || z > x) break;
          pts.push([x, z]);
        }
        ribbon(pts, 0.06, brod, 300);
        const [ex, ez] = pts[pts.length - 1];
        for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2; stroke(ex + Math.cos(a) * 0.1, ez + Math.sin(a) * 0.1, 0.1, jit(accent, 30)); }
      }
      // a chip: a block with its pins
      for (let i = 0; i < 900; i++) { const x = 6.6 + (R() - 0.5) * 1.3, z = 4.2 + (R() - 0.5) * 0.9; stroke(x, z, 0.1, jit(shade(stone, 0.35), 10), 0, 0.12); }
      for (let p = 0; p < 9; p++) for (let i = 0; i < 14; i++) { const x = 6.05 + p * 0.14, z = 3.6 + (R() < 0.5 ? 0 : 1.2); stroke(x + (R() - 0.5) * 0.03, z + (R() - 0.5) * 0.12, 0.05, jit(brod, 20)); }
    } else if (style === 'star') {
      const cx = 6.4, cz = 4.6;
      for (let ring = 0; ring < 4; ring++) {
        const r1 = 0.6 + ring * 0.55, r0 = r1 * 0.45, pts = [];
        const nPts = 8 + ring * 4;
        for (let i = 0; i <= nPts * 2; i++) { const a = i / (nPts * 2) * Math.PI * 2, r = i % 2 ? r0 : r1; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
        ribbon(pts, 0.035, brod, 380);
      }
      for (let i = 0; i < 300; i++) { const x = 2.4 + Math.round(R() * 34) * 0.2, z = 2.4 + Math.round(R() * 34) * 0.2; stroke(x, z, 0.03, jit(shade(brod, 0.6), 30), 6); }
    } else { // waves: data as currents
      for (let s = 0; s < 11; s++) {
        const pts = [], off = s * 0.55 - 1.5, amp = 0.15 + R() * 0.2, fr = 1.5 + R() * 2;
        for (let t = 0; t < 14; t += 0.05) {
          const x = 2 + t * 0.707 + off * 0.707, z = 2 + t * 0.707 - off * 0.707;
          const w = Math.sin(t * fr) * amp;
          pts.push([x - w * 0.707, z + w * 0.707]);
        }
        ribbon(pts, 0.06, brod, 260);
      }
      for (let c = 0; c < 5; c++) { const cx = 3.5 + R() * 5, cz = 2.6 + R() * 2; for (let i = 0; i < 160; i++) { const a = R() * Math.PI * 2, r = 0.25 + ((i % 3) * 0.14); stroke(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.03, jit(accent, 20)); } }
    }
    // reflect the half bed across the diagonal, then into the four beds
    const keep = Math.min(1, 4200 / bedPts.length);
    for (const [x, z, , c, kind, y] of bedPts) {
      if (R() > keep) continue;
      for (const [fx, fz] of FLIP) {
        solid.add(fx * x, y, fz * z, c, kind);
        solid.add(fx * z, y, fz * x, c, kind);
      }
    }
    // the box hedge around each bed
    for (const [fx, fz] of FLIP) {
      const edge = (x, z) => solid.add(fx * x, 0.02 + R() * 0.3, fz * z, shade(hedgeCol(), 0.8), leafKind);
      const top = (x, z) => solid.add(fx * x, 0.3 + R() * 0.04, fz * z, shade(hedgeCol(), 1.05), leafKind);
      const z0 = Math.sqrt((RP + 0.3) ** 2 - 2.05 ** 2);
      for (let i = 0; i < 1700; i++) {
        const f = R(), w = (R() - 0.5) * 0.22, side = R() < 0.6 ? edge : top;
        if (f < 0.25) side(2.05 + w, z0 + R() * (9.55 - z0));
        else if (f < 0.5) side(z0 + R() * (9.55 - z0), 2.05 + w);
        else if (f < 0.65) side(9.55 + w, 2.05 + R() * 7.5);
        else if (f < 0.8) side(2.05 + R() * 7.5, 9.55 + w);
        else { const a = Math.atan2(2.05, z0) + R() * (Math.PI / 2 - 2 * Math.atan2(2.05, z0)), r = RP + 0.3 + w; side(Math.cos(a) * r, Math.sin(a) * r); }
      }
    }
  }

  /* ---------- topiary ---------- */
  const spots = [];
  if (pk === 'alley') spots.push([5.3, 2, 1.8], [5.3, 6, 1.8], [5.3, 10, 1.8]); // tall trees behind the hedges
  else if (!['datalake', 'chinese', 'holycloud'].includes(pk)) spots.push([10.6, 10.6, pk === 'labyrinth' ? 2.1 : 1.45]);
  if (pk === 'belvedere') spots.push([3.8, 3.8, 0.7]);
  if (pk === 'belvedere' || pk === 'fountain') for (const x of [6.6, 8.5]) { spots.push([x, 2.35, 0.62]); spots.push([2.35, x, 0.62]); }
  for (const [fx, fz] of FLIP) for (const [x, z, s] of spots) topiary(fx * x, fz * z, s);

  function topiary(x0, z0, s) {
    // a planter
    for (let i = 0; i < 160 * s + 40; i++) {
      const f = R(), u = (R() * 2 - 1) * 0.3 * s, v = R() * 0.45 * s;
      const face = (R() * 4) | 0, [a, b] = ROT[face](0.3 * s, u);
      solid.add(x0 + a, f < 0.85 ? v : 0.45 * s, z0 + b, jit(shade(stone, 0.65 + 0.35 * v / s), 14), 0);
    }
    const y0 = 0.45 * s, n = Math.round(800 * s * s + 160);
    const shape = el.topiary;
    for (let i = 0; i < n; i++) {
      let x, y, z, c = hedgeCol(), kind = leafKind;
      const a = R() * Math.PI * 2;
      if (shape === 'cone') { // a clipped cone with a spiral cut
        const h = Math.sqrt(R()) , hh = 1 - h, r = (0.75 * hh + 0.03) * s;
        const groove = Math.sin(a * 1 + h * 16) > 0.82;
        x = Math.cos(a) * r * (groove ? 0.8 : 1); z = Math.sin(a) * r * (groove ? 0.8 : 1); y = y0 + h * 2.6 * s;
        if (groove) c = shade(c, 0.5);
        if (h > 0.97) c = jit(accent, 30);
      } else if (shape === 'flame') {
        const h = R(), r = s * 0.7 * Math.pow(1 - h, 0.75) * (1 + 0.3 * Math.sin(3 * a + h * 10));
        x = Math.cos(a + h * 2.5) * r; z = Math.sin(a + h * 2.5) * r; y = y0 + h * 2.7 * s;
        c = jit(mixc(hedges[1], accent, h * h), 28);
      } else if (shape === 'cube') { // a stepped ziggurat
        const st = (R() * 3) | 0, w = (0.75 - st * 0.22) * s, yb = y0 + st * 0.62 * s, f = (R() * 6) | 0;
        const u = (R() * 2 - 1) * w, v = R() * 0.62 * s;
        if (f < 4) { const [a2, b2] = ROT[f](w, u); x = a2; z = b2; y = yb + v; } else { x = u; z = (R() * 2 - 1) * w; y = yb + 0.62 * s; }
        c = jit(hedges[(st + 1) % 4], 16); kind = 0;
      } else if (shape === 'crystal') { // an octahedron on a stem
        if (R() < 0.12) { x = (R() - 0.5) * 0.08 * s; z = (R() - 0.5) * 0.08 * s; y = y0 + R() * 0.8 * s; c = shade(stone, 0.7); }
        else {
          let px = R() * 2 - 1, py = R() * 2 - 1, pz = R() * 2 - 1; const m = Math.abs(px) + Math.abs(py) + Math.abs(pz) || 1;
          px /= m; py /= m; pz /= m; const r = 0.85 * s;
          x = px * r; z = pz * r; y = y0 + 0.8 * s + r + py * r * 1.3;
          const facet = (px > 0) * 4 + (py > 0) * 2 + (pz > 0);
          c = jit(shade(hedges[2], 0.55 + (facet % 4) * 0.15), 10); kind = 6;
        }
      } else { // a drop
        const h = R(), r = s * 0.62 * (h < 0.6 ? Math.sin(h / 0.6 * Math.PI * 0.5 + 0.2) : Math.pow((1 - h) / 0.4, 1.3));
        x = Math.cos(a) * r; z = Math.sin(a) * r; y = y0 + h * 2.2 * s;
        c = jit(mixc(hedges[0], water, h * 0.7), 20);
      }
      solid.add(x0 + x, y, z0 + z, c, kind);
    }
    if (shape === 'flame') for (let i = 0; i < 40 * s; i++) glow.add(x0 + (R() - 0.5) * 0.3 * s, y0 + 2.4 * s, z0 + (R() - 0.5) * 0.3 * s, accent, 9);
  }

  /* ---------- the place: each dimension is a different place (Dec 18, Vadim) ---------- */
  function locationPieces() {
    const segs = [], circ = [], rings = [];
    const add4 = (x, y, z, c, kind = 0) => { for (const [fx, fz] of FLIP) solid.add(fx * x, y, fz * z, c, kind); };
    const add8 = (x, y, z, c, kind = 0) => { add4(x, y, z, c, kind); add4(z, y, x, c, kind); };
    const glow4 = (x, y, z, c, kind = 0) => { for (const [fx, fz] of FLIP) glow.add(fx * x, y, fz * z, c, kind); };
    const Q = Math.SQRT1_2;
    // a plinth of stone, square, with a base and a cap
    const pedestal = (put, x0, z0, h, w, n = 700) => {
      for (let i = 0; i < n; i++) {
        const f = R(), u = R() * 2 - 1; let x, y, z;
        if (f < 0.82) { y = R() * h; const ww = y < 0.14 ? w * 1.25 : y > h - 0.12 ? w * 1.22 : w; const [a2, b2] = ROT[(R() * 4) | 0](ww, u * ww); x = a2; z = b2; }
        else { const ww = w * 1.22; x = u * ww; z = (R() * 2 - 1) * ww; y = h; }
        put(x0 + x, y, z0 + z, jit(shade(stone, 0.55 + 0.45 * y / h), 14), 0);
      }
    };
    ({ alley, cartouches, fountain, labyrinth, belvedere, datalake, chinese, holycloud })[pk]();
    return { segs, circ, rings };

    // I. the alley: one straight walk along z, from one side of the cell to the other, so that cell after cell
    // makes an alley without end: two clipped hedges with a niche every four metres, a mascaron on its plinth
    // in each, and an arch of cloth between one pair of niches and the next. Nothing stands in the way.
    function alley() {
      const L = 3.2, HT = 4.3, NZ = [2, 6, 10];
      segs.push([L, 0, L, H, 0.2, 1]);
      for (const z of NZ) circ.push([2.75, z, 0.42]);
      const inNiche = (z, y) => NZ.some((n) => { const u = (z - n) / 0.95; return Math.abs(u) < 1 && y < 2.35 + 0.95 * Math.sqrt(1 - u * u); });
      for (let i = 0; i < 9500; i++) {
        const z = R() * H, f = R();
        let y, x, c;
        if (f < 0.88) { y = R() * HT; const n = inNiche(z, y); x = L + (n ? 0.6 : 0) + (R() - 0.5) * 0.1; c = shade(hedgeCol(), (n ? 0.3 : 0.45) + 0.6 * clamp(y / HT, 0, 1)); }
        else { y = HT + R() * 0.06; x = L + R() * 0.6; c = shade(hedgeCol(), 1.1); }
        add4(x, y, z, c, leafKind);
      }
      for (let i = 0; i < 1500; i++) { // the sides of the niches, in shadow
        const n = NZ[(R() * 3) | 0], s2 = R() < 0.5 ? -1 : 1;
        add4(L + R() * 0.6, R() * 2.35, n + s2 * 0.95, shade(hedgeCol(), 0.3), leafKind);
      }
      for (const z of NZ) {
        pedestal(add4, 2.75, z, 0.95, 0.27, 520);
        for (let i = 0; i < 24; i++) glow4(2.42 + R() * 0.04, 0.12 + R() * 0.06, z, accent, 0); // a votive light
        for (const s of [-1, 1]) for (const k of [0, 2]) { // a small face over each niche, whose eyes follow you
          mascaron((x, y, zz, c, kind) => { const [a, b] = ROT[k](x, zz); solid.add(a, y, b, c, kind); }, eyes, k, L - 0.05, 3.78, s * z, 0.5);
        }
      }
      // the arches; put draws in the frame of an alley along x, so the axes change places
      for (const z of [-12, -8, -4, 0, 4, 8, 12]) arch((x, y, zz, c, kind) => solid.add(zz, y, x, c, kind), (x, y, zz, c, kind) => glow.add(zz, y, x, c, kind), z, 2.25, 2.75);
      // the walk: gravel, paler along its middle, and a border of clipped box at the foot of each hedge
      for (let i = 0; i < 4200; i++) {
        const x = R() * L, z = R() * H, mid = Math.exp(-x * x / 0.5);
        add4(x, 0.005 + R() * 0.02, z, jit(shade(gravel, 0.42 + 0.4 * mid + R() * 0.2), 20), 0);
      }
      for (let i = 0; i < 900; i++) add4(2.95 + R() * 0.25, R() * 0.32, R() * H, shade(hedgeCol(), 0.8), leafKind);
    }

    // II. the court of cartouches: a curved exedra in each quarter, facing the pool, and in it a great
    // carved cartouche that frames a work, with two blind ones beside it
    function cartouches() {
      const RX = 8.75, A0 = 22 * Math.PI / 180, A1 = 68 * Math.PI / 180, HX = 5.2, PIL = 7.5 * Math.PI / 180;
      rings.push([RX - 0.3, RX + 0.7, 3.1]);
      for (let i = 0; i < 9000; i++) {
        const a = A0 + R() * (A1 - A0), y = R() * HX, ph = ((a - A0) / PIL) % 1;
        const pil = ph < 0.13, r = RX - (pil ? 0.14 : 0) + (y < 0.4 ? -0.08 : 0);
        add4(Math.cos(a) * r, y, Math.sin(a) * r, shade(wallCol(y, a * 9), pil ? 1.08 : 0.92), 0);
      }
      for (let i = 0; i < 2600; i++) { // the cornice, and a balustrade on it
        const a = A0 + R() * (A1 - A0), f = R();
        if (f < 0.55) { const r = RX - 0.3 * R(); add4(Math.cos(a) * r, HX + (R() - 0.5) * 0.12, Math.sin(a) * r, jit(shade(stone, 1.05), 12), 0); }
        else { const b = Math.round((a - A0) / 0.035) * 0.035 + A0, y = HX + 0.08 + R() * 0.62, rr = 0.06 + 0.05 * Math.sin((y - HX) / 0.7 * Math.PI) ** 2, q = R() * Math.PI * 2;
          add4(Math.cos(b) * (RX - 0.15) + Math.cos(q) * rr, y, Math.sin(b) * (RX - 0.15) + Math.sin(q) * rr, jit(stone, 12), 0); }
      }
      cartouche(Math.PI / 4, RX - 0.05, 2.7, 1.25, 1.62, true);
      for (const a of [31.5, 58.5]) cartouche(a * Math.PI / 180, RX - 0.05, 3.05, 0.5, 0.72, false);
      // a cartouche: a frame of C-scrolls, a shell for a crest, a drop of acanthus below
      function cartouche(ac, rc, yc, A, B, big) {
        const tx = -Math.sin(ac), tz = Math.cos(ac), nx = -Math.cos(ac), nz = -Math.sin(ac);
        const put = (u, v, w, c, kind) => add4(Math.cos(ac) * rc + tx * u + nx * w, yc + v, Math.sin(ac) * rc + tz * u + nz * w, c, kind);
        const gilt = (t) => (big ? jit(mixc(accent, brod, t), 26) : jit(shade(stone, 0.85 + 0.3 * t), 12));
        const kind = big ? 6 : 0, n = big ? 5200 : 1500;
        for (let i = 0; i < n; i++) {
          const th = R() * Math.PI * 2, ring = R(), scroll = Math.pow(Math.max(0, Math.cos(th * 4)), 6);
          const rr = 1 + ring * 0.16 + scroll * 0.18, prof = Math.sin(ring * Math.PI);
          put(Math.cos(th) * A * rr, Math.sin(th) * B * rr, 0.05 + prof * 0.14 + scroll * 0.1, gilt(prof), kind);
        }
        for (const s2 of [-1, 1]) for (let i = 0; i < (big ? 700 : 200); i++) { // volutes at the sides
          const t = R() * 3.5 * Math.PI, r = 0.05 + 0.32 * (1 - t / (3.5 * Math.PI)) * (big ? 1 : 0.45);
          put(s2 * (A * 1.2 + r * Math.cos(t)), -B * 0.15 + r * Math.sin(t), 0.18, gilt(0.6), kind);
        }
        for (let i = 0; i < (big ? 1400 : 300); i++) { // the shell on top
          const a = Math.PI * (0.08 + 0.84 * R()), r = R() * (big ? 0.72 : 0.3), rib = Math.cos(a * 15) ** 2;
          put(Math.cos(a) * r, B * 1.17 + Math.sin(a) * r * 0.9, 0.12 + rib * 0.06, gilt(rib), kind);
        }
        for (let i = 0; i < (big ? 900 : 220); i++) { // the drop below
          const t = R(), w2 = (big ? 0.42 : 0.18) * Math.sin(t * Math.PI) * (1 - t * 0.5), u = (R() * 2 - 1) * w2;
          put(u, -B * 1.15 - t * (big ? 0.95 : 0.4), 0.1 + 0.05 * Math.cos(u * 30), gilt(t), kind);
        }
        if (!big) for (let i = 0; i < 700; i++) { // a blind cartouche holds a sun in relief
          const a = R() * Math.PI * 2, r = R() * 0.42;
          put(Math.cos(a) * r * A / 0.5, Math.sin(a) * r * B / 0.5 * 0.9, 0.04 + 0.05 * Math.cos(a * 10) ** 2 * (r > 0.2), jit(shade(stone, 0.8), 12), 0);
        }
      }
    }

    // III. the fountain: three basins on a column, each spilling into the one below, a jet on top, and
    // round it two works on plinths, facing each other across the water
    function fountain() {
      const D = 5.5 * Q;
      circ.push([D, D, 0.5]);
      pedestal(add4, D, D, 1.05, 0.3, 700);
      for (const [fx, fz] of [[-1, 1], [1, -1]]) urn((x, y, z, c, k) => solid.add(fx * x, y, fz * z, c, k), D, 1.1, D, 1.5);
      for (let i = 0; i < 2600; i++) { // the column
        const y = 0.3 + R() * 2.45, a = R() * Math.PI * 2, r = 0.2 + 0.1 * Math.sin(y * 5.5) ** 2;
        solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, 0.6 + 0.4 * y / 2.8), 12), 0);
      }
      for (const [Y, Rb] of [[1.05, 1.8], [1.95, 1.08], [2.72, 0.56]]) {
        for (let i = 0; i < Math.round(2600 * Rb); i++) { // the bowl, its rim and its belly
          const a = R() * Math.PI * 2, f = R(), r = f < 0.35 ? Rb * (1 + (R() - 0.5) * 0.03) : Rb * Math.sqrt(R());
          const y = f < 0.35 ? Y + (R() - 0.5) * 0.06 : Y - 0.3 * (1 - (r / Rb) ** 2) - 0.04;
          const sc = Math.sin(a * 24) > 0.7 && f < 0.35 ? 0.7 : 1;
          solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, (f < 0.35 ? 1 : 0.6) * sc), 14), 0);
        }
        for (let i = 0; i < Math.round(900 * Rb); i++) { const a = R() * Math.PI * 2, r = Rb * 0.94 * Math.sqrt(R()); glow.add(Math.cos(a) * r, Y - 0.02, Math.sin(a) * r, jit(water, 30), 2); }
        for (let i = 0; i < Math.round(700 * Rb); i++) { const a = R() * Math.PI * 2; glow.add(Math.cos(a) * Rb * 1.02, Y, Math.sin(a) * Rb * 1.02, glowC, 8); } // the curtain it spills
      }
      for (let i = 0; i < 1800; i++) glow.add(0, 2.78, 0, glowC, 3); // the jet
    }

    // IV. the labyrinth, after Fold and the gardens at Étretat: rings of hedge folded in plan and in height,
    // each with one way through, never in line with the last; Fold waits at the heart
    function labyrinth() {
      const RK = [2.55, 4.35, 6.15, 7.95, 9.75], T = 0.2;
      const rad = (k, a) => RK[k] + 0.3 * Math.cos(8 * a);
      const ht = (k, a) => 2.2 + 0.12 * k + 0.5 * Math.cos(12 * a) * (k % 2 ? 1 : -1);
      // the ways through: on the axis, then a little round from it, and so on by turns, so that the path to the
      // heart winds between the hedges but never goes the whole way about (see path.js)
      const way = (k) => { const m = Math.PI / 2 - (k % 2 ? MAZE_TURN : 0), g = 0.75 / RK[k]; return [m - g, m + g]; };
      const open = (k, a) => { const [a0, a1] = way(k); return a > a0 && a < a1; };
      RK.forEach((_, k) => {
        // its path for the walker, one quadrant, as short walls
        let prev = null;
        for (let s2 = 0; s2 <= 48; s2++) {
          const a = s2 / 48 * Math.PI / 2, r = rad(k, a), pt = [Math.cos(a) * r, Math.sin(a) * r];
          if (prev && !open(k, a) && !open(k, a - Math.PI / 96)) segs.push([prev[0], prev[1], pt[0], pt[1], T, 1]);
          prev = pt;
        }
        const m = Math.round(RK[k] * Math.PI / 2 * 330);
        for (let i = 0; i < m; i++) {
          const a = R() * Math.PI / 2; if (open(k, a)) continue;
          const h = ht(k, a), f = R(), r0 = rad(k, a);
          let r, y, c;
          if (f < 0.78) { y = R() * h; const fold = 0.07 * Math.sin(y * 3.1 + a * 22 + k); r = r0 + (R() < 0.5 ? -1 : 1) * (T + (R() - 0.5) * 0.06) + fold; c = shade(hedgeCol(), 0.38 + 0.72 * clamp(y / h, 0, 1)); }
          else { const o = R() * 2 - 1; r = r0 + o * (T + 0.03); y = h + 0.2 * Math.sqrt(1 - o * o); c = shade(hedgeCol(), 1.12); } // the cushion on top
          if (R() < 0.015) c = jit(accent, 30);
          add4(Math.cos(a) * r, y, Math.sin(a) * r, c, leafKind);
        }
        for (let i = 0; i < 420; i++) { // the ends at each way through, rounded
          const [a0, a1] = way(k), far = k % 2 && i % 2, a = far ? a1 : a0, q = R() * Math.PI, y = R() * ht(k, a);
          const r = rad(k, a) + Math.cos(q) * T, b = a + (far ? -1 : 1) * Math.sin(q) * T / RK[k];
          add4(Math.cos(b) * r, y, Math.sin(b) * r, shade(hedgeCol(), 0.6), leafKind);
        }
      });
      for (let i = 0; i < 1200; i++) { // the plinth at the heart
        const a = R() * Math.PI * 2, f = R(), y = f < 0.85 ? R() * 0.78 : 0.78, r = f < 0.85 ? (y < 0.12 || y > 0.66 ? 0.78 : 0.66) : 0.78 * Math.sqrt(R());
        solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, 0.6 + 0.4 * y / 0.78), 12), 0);
      }
    }

    // V. the belvedere: a ring of columns under an open trellis dome; under it the talking stones sit in a
    // circle and speak, and what they say rises as tokens of light into the lantern
    function belvedere() {
      const RC = 4.15, HC = 5.0, RD = 4.5, HD = 3.3;
      for (const a of [Math.PI / 8, 3 * Math.PI / 8]) circ.push([Math.cos(a) * RC, Math.sin(a) * RC, 0.48]);
      for (let j = 0; j < 8; j++) {
        const a0 = (j + 0.5) * Math.PI / 4, cx = Math.cos(a0) * RC, cz = Math.sin(a0) * RC;
        for (let i = 0; i < 900; i++) {
          const y = R() * HC, a = R() * Math.PI * 2;
          let r = 0.19 * (1 - 0.1 * y / HC) * (1 - 0.06 * (Math.cos(a * 12) > 0.6));
          if (y < 0.35) r = 0.3 - 0.1 * y / 0.35; else if (y > HC - 0.35) r = 0.2 + 0.14 * (y - HC + 0.35) / 0.35;
          solid.add(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, jit(shade(stone, 0.6 + 0.4 * y / HC), 12), 6);
        }
      }
      for (let i = 0; i < 3200; i++) { // the entablature
        const a = R() * Math.PI * 2, f = R();
        const r = f < 0.4 ? RC + 0.38 : f < 0.7 ? RC - 0.38 : RC - 0.38 + R() * 0.76, y = f < 0.7 ? HC + R() * 0.5 : HC + (R() < 0.5 ? 0 : 0.5);
        solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, 0.8 + 0.25 * R()), 12), 0);
      }
      const dome = (th, a) => [Math.cos(a) * Math.sin(th) * RD, HC + 0.5 + Math.cos(th) * HD, Math.sin(a) * Math.sin(th) * RD];
      for (let k = 0; k < 16; k++) for (let i = 0; i < 380; i++) {
        const [x, y, z] = dome(0.18 + R() * (Math.PI / 2 - 0.18), k / 16 * Math.PI * 2 + (R() - 0.5) * 0.012);
        solid.add(x, y, z, jit(shade(hedges[2], 0.9), 10), 6);
      }
      for (const th of [0.45, 0.8, 1.15, 1.45]) for (let i = 0; i < Math.round(1400 * Math.sin(th)); i++) {
        const [x, y, z] = dome(th + (R() - 0.5) * 0.01, R() * Math.PI * 2);
        solid.add(x, y, z, jit(shade(hedges[1], 0.95), 10), 6);
      }
      for (let i = 0; i < 700; i++) {
        const a = R() * Math.PI * 2, f = R();
        if (f < 0.75) solid.add(Math.cos(a) * 0.82, HC + 0.5 + HD * 0.985 + R() * 0.75, Math.sin(a) * 0.82, jit(stone, 12), 6);
        else { const u = R() * 2 - 1, rr = Math.sqrt(1 - u * u); solid.add(rr * Math.cos(a) * 0.22, HC + HD + 1.75 + u * 0.22, rr * Math.sin(a) * 0.22, jit(accent, 20), 6); }
      }
      for (let i = 0; i < 300; i++) glow.add((R() - 0.5) * 1.1, HC + HD + 0.9 + R() * 0.5, (R() - 0.5) * 1.1, glowC, 0);
      for (let i = 0; i < 9000; i++) { // the floor: a star of inlaid stone
        const a = R() * Math.PI * 2, r = 3.95 * Math.sqrt(R()), ray = Math.abs(Math.cos(a * 8)) ** 3 > 1 - r / 4.2;
        solid.add(Math.cos(a) * r, 0.012, Math.sin(a) * r, jit(ray ? accent : shade(stone, r % 0.9 < 0.08 ? 0.5 : 0.78), 14), 0);
      }
      // the talking stones
      const RS = 2.35;
      for (let j = 0; j < 8; j++) {
        const a = (j + 0.5) * Math.PI / 4, cx = Math.cos(a) * RS, cz = Math.sin(a) * RS, nx = -Math.cos(a), nz = -Math.sin(a), tx = -nz, tz = nx;
        if (j < 2) circ.push([cx, cz, 0.55]);
        const lump = (u, v) => 1 + 0.08 * Math.sin(u * 5 + j) * Math.cos(v * 4 - j) + 0.05 * Math.sin(u * 11 + v * 7);
        const col = mixc(C('#8f8a80'), stone, 0.25 + 0.1 * (j % 3));
        for (let i = 0; i < 2300; i++) {
          const u = R() * Math.PI * 2, v = Math.acos(R() * 2 - 1), l = lump(u, v);
          const lx = Math.sin(v) * Math.cos(u) * 0.44 * l, ly = Math.cos(v) * 0.6 * l, lt = Math.sin(v) * Math.sin(u) * 0.48 * l;
          if (ly < -0.5) continue;
          const y = 0.5 + ly;
          solid.add(cx - nx * lx + tx * lt, y, cz - nz * lx + tz * lt, jit(shade(col, 0.55 + 0.5 * clamp(y / 1.1, 0, 1)), 16), 0);
        }
        for (const s2 of [-1, 1]) eyes.addEye(cx + nx * 0.42 + tx * s2 * 0.13, 0.72, cz + nz * 0.42 + tz * s2 * 0.13, nx, nz, 0.05, R);
        for (let i = 0; i < 30; i++) { const u = (R() - 0.5) * 0.2; glow.add(cx + nx * 0.44 + tx * u, 0.5, cz + nz * 0.44 + tz * u, accent, 0); } // the mouth
        for (let i = 0; i < 90; i++) glow.add(cx + nx * (0.5 + R() * 0.8) + (R() - 0.5) * 0.3, 0.55 + R() * 0.3, cz + nz * (0.5 + R() * 0.8) + (R() - 0.5) * 0.3, jit(R() < 0.5 ? accent : glowC, 30), 9); // what it says
      }
      const D = 7.0 * Q;
      circ.push([D, D, 0.45]);
      pedestal(add4, D, D, 0.92, 0.3, 700);
    }

    // VI. the data lake: the beds are flooded; a grid of light runs under the water, data rains into it,
    // and the works float over it, each on a column of light. You walk the alleys as on jetties
    function datalake() {
      rings.push([RP + 0.15, 13, 1.45]);
      for (let i = 0; i < 26000; i++) {
        const x = (R() * 2 - 1) * WALL_IN, z = (R() * 2 - 1) * WALL_IN, ax = Math.abs(x), az = Math.abs(z), r = Math.hypot(x, z);
        if (r < RP + 0.25 || Math.min(ax, az) < 1.6) continue;
        const grid = (ax % 0.8) < 0.05 || (az % 0.8) < 0.05;
        if (grid) glow.add(x, 0.03, z, jit(water, 30), 2);
        else if (R() < 0.6) solid.add(x, -0.02, z, jit(shade(water, 0.12 + R() * 0.08), 8), 0);
      }
      for (let i = 0; i < 5000; i++) { // the kerbs of the jetties and the round point
        const f = R();
        if (f < 0.7) { const d = RP + 0.2 + R() * (WALL_IN - RP - 0.2), s2 = R() < 0.5 ? -1 : 1; add8(d, R() * 0.2, s2 * 1.5, jit(shade(stone, 0.8), 12), 0); }
        else { const a = R() * Math.PI * 2, r = RP + 0.2; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.min(Math.abs(x), Math.abs(z)) > 1.5) solid.add(x, R() * 0.2, z, jit(shade(stone, 0.8), 12), 0); }
      }
      for (let i = 0; i < 2600; i++) { // data falling into the lake
        const x = (R() * 2 - 1) * WALL_IN, z = (R() * 2 - 1) * WALL_IN;
        if (Math.hypot(x, z) < RP + 0.4 || Math.min(Math.abs(x), Math.abs(z)) < 1.8) continue;
        glow.add(x, 2 + R() * 8, z, jit(glowC, 40), 8);
      }
      const D = 7.4 * Q;
      for (let i = 0; i < 900; i++) { // under each work, a ring on the water and a column of light
        const f = R();
        if (f < 0.55) { const a = R() * Math.PI * 2, r = 0.9 + (i % 3) * 0.35; glow4(D + Math.cos(a) * r, 0.05, D + Math.sin(a) * r, jit(glowC, 30), 0); }
        else glow4(D + (R() - 0.5) * 0.06, R() * 1.0, D + (R() - 0.5) * 0.06, glowC, 0);
      }
    }

    // VII. beyond the firewall: a Chinese garden with other values. At its centre the useless oak of
    // Zhuangzi, too crooked to be of any use and so left to grow old; round its trunk a dragon coils,
    // with its pearl; rocks from the lake, full of holes
    function chinese() {
      const bark = [C('#3b2b20'), C('#5a4636'), C('#2a201a'), C('#6d5b4a')], leaves = [C('#2f4a22'), C('#46622e'), C('#5d7a36'), C('#22361a')];
      const barkCol = (y) => jit(shade(bark[(R() * 4) | 0], 0.7 + 0.25 * clamp(y / 5, 0, 1)), 18);
      for (let i = 0; i < 16000; i++) { // the trunk, gnarled and hollowed
        const y = Math.pow(R(), 1.2) * 4.8, a = R() * Math.PI * 2;
        let r = 1.05 - 0.42 * Math.min(1, y / 2.6) + 0.55 * Math.exp(-y * 2.6);
        r *= 1 + 0.14 * Math.sin(5 * a + y * 2.4) + 0.08 * Math.sin(11 * a - y * 4.6);
        const hollow = Math.abs(((a + 0.4) % (Math.PI * 2)) - 0.0) < 0.5 && y > 0.4 && y < 2.2;
        solid.add(Math.cos(a + y * 0.35) * r * (hollow ? 0.55 : 1), y, Math.sin(a + y * 0.35) * r * (hollow ? 0.55 : 1), hollow ? shade(bark[2], 0.4) : barkCol(y), 0);
      }
      const tube = (pts, r0, r1, n, col) => { // a crooked limb or root along a polyline
        for (let i = 0; i < n; i++) {
          const t = R(), s2 = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(s2)), f = s2 - k;
          const p = [0, 1, 2].map((q) => lerp(pts[k][q], pts[k + 1][q], f)), r = lerp(r0, r1, t), a = R() * Math.PI * 2, b = R() * Math.PI;
          solid.add(p[0] + Math.cos(a) * Math.sin(b) * r, p[1] + Math.cos(b) * r, p[2] + Math.sin(a) * Math.sin(b) * r, col(p[1]), 0);
        }
      };
      const tips = [];
      for (let j = 0; j < 7; j++) { // the limbs, each going its own way
        const a = j / 7 * Math.PI * 2 + R() * 0.5, pts = [[Math.cos(a) * 0.4, 3.4 + R() * 1.2, Math.sin(a) * 0.4]];
        let x = pts[0][0], y = pts[0][1], z = pts[0][2], h = a;
        for (let s2 = 0; s2 < 6; s2++) { h += (R() - 0.5) * 1.1; x += Math.cos(h) * 1.05; z += Math.sin(h) * 1.05; y += 0.25 + (R() - 0.3) * 0.7; pts.push([x, y, z]); }
        tube(pts, 0.5, 0.1, 3800, barkCol);
        tips.push(...pts.slice(2));
      }
      for (let j = 0; j < 8; j++) { // the roots
        const a = j / 8 * Math.PI * 2 + R() * 0.3, L = 2 + R() * 1.6, pts = [];
        for (let s2 = 0; s2 <= 5; s2++) { const t = s2 / 5; pts.push([Math.cos(a + Math.sin(t * 4) * 0.2) * (0.9 + t * L), 0.5 * (1 - t) ** 2, Math.sin(a + Math.sin(t * 4) * 0.2) * (0.9 + t * L)]); }
        tube(pts, 0.32, 0.05, 900, barkCol);
      }
      for (const [x0, y0, z0] of tips) { // the leaves, in clouds round the ends of the limbs
        const rr = 1.1 + R() * 0.9;
        for (let i = 0; i < 1400; i++) {
          const u = R() * 2 - 1, a = R() * Math.PI * 2, s2 = Math.cbrt(R()), q = Math.sqrt(1 - u * u);
          solid.add(x0 + q * Math.cos(a) * rr * s2, y0 + 0.4 + u * rr * 0.7 * s2, z0 + q * Math.sin(a) * rr * s2, jit(shade(leaves[(R() * 4) | 0], 0.7 + 0.5 * (u * 0.5 + 0.5)), 20), 1);
        }
      }
      // the dragon: its body coils round the oak, its head held up, looking at you
      const P = (t) => { const th = 0.3 + t * 2.3 * Math.PI, rr = 2.5 + 0.6 * Math.sin(t * Math.PI * 3); return [Math.cos(th) * rr, 4.4 - 3.3 * t + 0.45 * Math.sin(t * Math.PI * 6), Math.sin(th) * rr]; };
      const jade = C('#2f8f6a'), gold2 = mixc(accent, C('#ffffff'), 0.1);
      for (let i = 0; i < 26000; i++) {
        const t = 0.035 + R() * 0.965, p = P(t), p2 = P(Math.min(1, t + 0.002)), q = P(Math.max(0, t - 0.002));
        let tx = p2[0] - q[0], ty = p2[1] - q[1], tz = p2[2] - q[2]; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
        let ux = -tz, uz = tx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; // sideways
        const vx = ty * uz, vy = tz * ux - tx * uz, vz = -ty * ux; // up, roughly
        const r = 0.34 * (1 - 0.82 * t * t), ph = R() * Math.PI * 2, cu = Math.cos(ph), cv = Math.sin(ph);
        const belly = cv < -0.45, scale = Math.sin(t * 520) * Math.sin(ph * 9) > 0.55;
        let c = belly ? jit(gold2, 26) : jit(shade(jade, scale ? 0.55 : 1), 22);
        solid.add(p[0] + (ux * cu + vx * cv) * r, p[1] + vy * cv * r, p[2] + (uz * cu + vz * cv) * r, c, belly ? 0 : 6);
        if (R() < 0.12 && t < 0.92) { const h = R() * r * 1.3; solid.add(p[0] + vx * (r + h), p[1] + vy * (r + h), p[2] + vz * (r + h), jit(C('#d2452a'), 30), 0); } // the crest along its back
      }
      { // the head
        const p = P(0.035), q = P(0.06); let dx = p[0] - q[0], dz = p[2] - q[2]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
        const sx = -dz, sz = dx, put = (f, s2, u, c, k = 0) => solid.add(p[0] + dx * f + sx * s2, p[1] + u, p[2] + dz * f + sz * s2, c, k);
        for (let i = 0; i < 3200; i++) { // skull and snout
          const f = R() * 1.0, w = 0.3 * (1 - f * 0.55), hgt = 0.27 * (1 - f * 0.4), a = R() * Math.PI * 2;
          put(f, Math.cos(a) * w, Math.sin(a) * hgt + 0.05 - f * 0.08, jit(shade(jade, 0.9 + 0.2 * Math.sin(a)), 20), 6);
        }
        for (let i = 0; i < 700; i++) { const f = R() * 0.85; put(f + 0.05, (R() - 0.5) * 0.4 * (1 - f * 0.6), -0.22 - f * 0.05, jit(gold2, 24)); } // the jaw
        for (const s2 of [-1, 1]) {
          for (let i = 0; i < 300; i++) { const t = R(); put(-0.1 - t * 0.7, s2 * (0.16 + t * 0.15), 0.25 + t * 0.4 - t * t * 0.3, jit(C('#e8dcc0'), 16)); } // horns
          for (let i = 0; i < 120; i++) { const t = R(); glow.add(p[0] + dx * (0.95 + t * 0.3) + sx * s2 * (0.12 + t * 0.9), p[1] - 0.05 - Math.sin(t * 3) * 0.25, p[2] + dz * (0.95 + t * 0.3) + sz * s2 * (0.12 + t * 0.9), accent, 0); } // whiskers
          eyes.addEye(p[0] + dx * 0.32 + sx * s2 * 0.2, p[1] + 0.2, p[2] + dz * 0.32 + sz * s2 * 0.2, dx * 0.5 + sx * s2 * 0.85, dz * 0.5 + sz * s2 * 0.85, 0.055, R);
        }
        for (let i = 0; i < 500; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, q2 = Math.sqrt(1 - u * u); glow.add(p[0] + dx * 1.45 + q2 * Math.cos(a) * 0.2, p[1] + u * 0.2, p[2] + dz * 1.45 + q2 * Math.sin(a) * 0.2, jit(C('#fff2c8'), 20), 0); } // its pearl
      }
      // the rocks from the lake, full of holes, at the four corners of the round point
      const D = 7.4 * Q;
      circ.push([D, D, 0.85]);
      for (let i = 0; i < 9000; i++) {
        const u = R() * Math.PI * 2, v = Math.acos(R() * 2 - 1);
        const n = Math.sin(u * 3 + v * 5) + Math.sin(u * 7 - v * 3) * 0.6 + Math.cos(v * 9 + u * 2) * 0.4;
        if (n > 1.0) continue; // a hole
        const r = 1 + 0.18 * n, x = Math.sin(v) * Math.cos(u) * 0.72 * r, y = (Math.cos(v) * 0.5 + 0.5) * 1.4 * r, z = Math.sin(v) * Math.sin(u) * 0.6 * r;
        add4(D + x, y, D + z, jit(shade(C('#a6a39a'), 0.55 + 0.4 * clamp(y / 1.4, 0, 1) + (n > 0.7 ? -0.25 : 0)), 16), 0);
      }
      for (let i = 0; i < 7000; i++) { // the gravel raked into rings round the oak
        const a = R() * Math.PI * 2, r = 3.6 + Math.floor(R() * 22) * 0.35;
        const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > WALL_IN - 0.2) continue;
        solid.add(x, 0.02, z, jit(shade(gravel, 1.1), 12), 0);
      }
    }

    // VIII. the Holy Cloud, the top of the garden and its last level: no walls, no pool; the ground is cloud,
    // and every work stands round a ring of light
    function holycloud() {
      for (let i = 0; i < 36000; i++) {
        const x = (R() * 2 - 1) * H, z = (R() * 2 - 1) * H;
        const top = 0.22 * (Math.sin(x * 0.9 + 1) * Math.cos(z * 0.75) + Math.sin(x * 0.37 + z * 0.53) * 0.8 + Math.cos(Math.hypot(x, z) * 1.3) * 0.4);
        const y = top - Math.pow(R(), 2) * 0.6;
        solid.add(x, y, z, jit(shade(stone, 0.62 + 0.45 * clamp((y + 0.6) / 0.9, 0, 1)), 10), 0);
      }
      for (let c = 0; c < 9; c++) { // banks of cloud at the edge
        const a = c / 9 * Math.PI * 2 + R() * 0.3, d = 10 + R() * 1.6, cx = Math.cos(a) * d, cz = Math.sin(a) * d, rr = 1.4 + R() * 1.4;
        for (let i = 0; i < 2600; i++) {
          const u = R() * 2 - 1, b = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), s2 = Math.cbrt(R());
          solid.add(cx + q * Math.cos(b) * rr * 1.4 * s2, 0.6 + Math.abs(u) * rr * 0.9 * s2, cz + q * Math.sin(b) * rr * s2, jit(shade(stone, 0.75 + 0.35 * (u * 0.5 + 0.5)), 8), 0);
        }
      }
      for (let i = 0; i < 2400; i++) { // the dais and its gilt rim
        const a = R() * Math.PI * 2, f = R(), r = f < 0.7 ? 1.5 * Math.sqrt(R()) : 1.5, y = f < 0.7 ? 0.3 : R() * 0.3;
        solid.add(Math.cos(a) * r, y, Math.sin(a) * r, f < 0.7 ? jit(stone, 8) : jit(accent, 24), f < 0.7 ? 0 : 6);
      }
      for (let i = 0; i < 2600; i++) { const a = R() * Math.PI * 2, r = 2.4 + (R() - 0.5) * 0.12; glow.add(Math.cos(a) * r, 4.6 + (R() - 0.5) * 0.12, Math.sin(a) * r, jit(accent, 20), 0); } // the halo
      for (let i = 0; i < 1800; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.5; glow.add(Math.cos(a) * r, 0.3 + R() * 16, Math.sin(a) * r, jit(glowC, 20), 4); } // a beam, up
    }
  }

  const obstacles = { ...locationPieces(), basin: F.basin, open: F.walls === 'none' };

  /* ---------- the pool: round, or an octagon (the Garden Cutter's basins), or none ---------- */
  if (F.pool !== 'none') {
    const oct = F.pool === 'octagon';
    const rimR = (a, r) => (oct ? r * Math.cos(Math.PI / 8) / Math.cos(((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8) : r);
    for (let i = 0; i < 2600; i++) {
      const a = R() * Math.PI * 2, f = R();
      let r, y;
      if (f < 0.42) { r = BASIN; y = R() * 0.5; } else if (f < 0.78) { r = 3.0 + R() * 0.35; y = 0.5; } else { r = 3.0; y = 0.3 + R() * 0.2; }
      const scal = Math.sin(a * 16) > 0.6 && f < 0.42 ? 0.75 : 1; // a little relief on the rim
      r = rimR(a, r);
      solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, (0.6 + 0.4 * y / 0.5) * scal), 16), 0);
    }
    for (let i = 0; i < 2800; i++) { const a = R() * Math.PI * 2, r = rimR(a, 2.97) * Math.sqrt(R()); glow.add(Math.cos(a) * r, 0.31, Math.sin(a) * r, jit(water, 30), 2); }
    if (F.pool !== 'fountain') for (let i = 0; i < 1500; i++) glow.add(0, 0.3, 0, glowC, 3);
    for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * Math.PI * 2; for (let i = 0; i < 170; i++) glow.add(Math.cos(a) * 2.95, 0.42, Math.sin(a) * 2.95, glowC, 3); }
  }

  /* ---------- the small perceptions: motes in the air ---------- */
  for (let i = 0; i < (pk === 'holycloud' ? 2500 : 1000); i++) glow.add((R() * 2 - 1) * WALL_IN, 0.2 + R() * 4.2, (R() * 2 - 1) * WALL_IN, jit(R() < 0.5 ? glowC : accent, 30), 4);

  // (Dec 22, Vadim: more detail, more points) every second point gets a twin a few centimetres away,
  // and the points are drawn a little finer (see main.js), so surfaces read denser and sharper
  const n0 = solid.n;
  for (let i = 0; i < n0; i += 2) {
    const p = solid.pos, c = solid.col;
    solid.add(p[i * 3] + (R() - 0.5) * 0.05, p[i * 3 + 1] + (R() - 0.5) * 0.05, p[i * 3 + 2] + (R() - 0.5) * 0.05, [c[i * 4], c[i * 4 + 1], c[i * 4 + 2]], c[i * 4 + 3]);
  }
  if (pk === 'alley') solid.mirror(R);
  return { solid: pk === 'alley' ? solid.pairs() : solid.done(R), glow: glow.done(R), eyes: eyes.done(), obstacles };
}

// what stands in the walker's way in a place, in one quadrant of the cell (every place is symmetric
// across both alleys): circles, rings cut by the alleys, and walls as segments
export function obstructed(ob, lx, lz) {
  if (!ob) return false;
  const x = Math.abs(lx), z = Math.abs(lz), r = Math.hypot(x, z);
  for (const c of ob.circ) if (Math.hypot(x - c[0], z - c[1]) < c[2]) return true;
  for (const g of ob.rings) if (r > g[0] && r < g[1] && Math.min(x, z) > g[2]) return true;
  for (const s of ob.segs) {
    if (r <= RP + 0.35 && !s[5]) continue;
    const ex = s[2] - s[0], ez = s[3] - s[1], L2 = ex * ex + ez * ez || 1;
    const t = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / L2, 0, 1);
    if (Math.hypot(x - s[0] - ex * t, z - s[1] - ez * t) < s[4] + 0.24) return true;
  }
  return false;
}

// eyes: each point is an eye centre (xyz + pupil flag) and its offset in the eye (u, v) with the
// wall's normal (nx, nz), so the shader can turn the pupils to the camera.
class EyeCloud {
  constructor() { this.a = []; this.b = []; }
  addEye(x, y, z, nx, nz, r, R) {
    for (let i = 0; i < 70; i++) { // the white of the eye, an almond
      const u = (R() * 2 - 1) * r * 1.35, v = (R() * 2 - 1) * r * 0.75;
      if ((u / (r * 1.35)) ** 2 + (v / (r * 0.75)) ** 2 > 1) { i--; continue; }
      this.a.push(x, y, z, 0); this.b.push(u, v, nx, nz);
    }
    for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * r * 0.48; this.a.push(x, y, z, 1); this.b.push(Math.cos(a) * rr, Math.sin(a) * rr, nx, nz); }
  }
  done() { return { a: new Float32Array(this.a), b: new Float32Array(this.b), n: this.a.length / 4 }; }
}
