// One monad of the garden: a walled cell 24 m square, with a gate in each wall, an alley of arches
// from each gate to the round pool, four beds of broderie, topiary, and mascarons in the walls
// whose eyes follow you. Everything is points. The cell is repeated for ever by reflection, as in a
// mirror cube, so the gates line up into an enfilade with no end.

import { rng, hex, clamp, lerp, shuffleInPlace } from './util.js';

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

export function buildCell(el, seed) {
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
  for (let k = 0; k < 15000; k++) {
    const x = (R() * 2 - 1) * WALL_IN, z = (R() * 2 - 1) * WALL_IN, r = Math.hypot(x, z);
    if (r < BASIN + 0.12) continue;
    const ax = Math.abs(x), az = Math.abs(z);
    const bed = Math.min(ax, az) > 2.0 && Math.max(ax, az) < 9.6 && r > RP + 0.3;
    if (bed) {
      if (R() < 0.5) continue;
      solid.add(x, 0.01, z, jit(R() < 0.8 ? fill : ground, 22), 0);
    } else {
      const g = R() < 0.82 ? gravel : mixc(gravel, ground, 0.6);
      solid.add(x, 0.005 + R() * 0.02, z, jit(shade(g, 0.62 + R() * 0.28), 24), 0);
    }
  }

  /* ---------- the walls, with a gate in each ---------- */
  const inOpening = (z, y) => Math.abs(z) < GATE && (y < GATE_SPRING || Math.hypot(z, y - GATE_SPRING) < GATE);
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
      c = jit(mixc(hedges[0], hedges[2], clamp(y / WALL_H, 0, 1)), 20);
    } else c = hedgeCol();
    return shade(c, 0.5 + 0.5 * clamp(y / 1.8, 0, 1));
  };
  const wallKind = el.key === 'water' ? 7 : el.key === 'earth' ? 0 : leafKind;
  const leafy = el.key === 'wood' || el.key === 'fire';
  for (let k = 0; k < 4; k++) {
    const T = ROT[k];
    const put = (x, y, z, c, kind) => { const [a, b] = T(x, z); solid.add(a, y, b, c, kind); };
    // inner face
    for (let i = 0; i < 4400; i++) {
      const z = (R() * 2 - 1) * H, y = R() * WALL_H;
      if (inOpening(z, y)) continue;
      const d = leafy ? (R() - 0.5) * 0.12 : 0;
      put(WALL_IN + d, y, z, wallCol(y, z), wallKind);
    }
    // the top
    for (let i = 0; i < 700; i++) {
      const z = (R() * 2 - 1) * H, x = WALL_IN + R() * (H - WALL_IN);
      put(x, WALL_H + (leafy ? R() * 0.08 : 0), z, shade(wallCol(WALL_H, z), 1.12), wallKind);
    }
    // the reveal of the gate
    for (let i = 0; i < 420; i++) {
      const L1 = GATE_SPRING, L2 = Math.PI * GATE, t = R() * (2 * L1 + L2), x = WALL_IN + R() * (H - WALL_IN);
      let y, z;
      if (t < L1) { y = t; z = GATE; } else if (t < 2 * L1) { y = t - L1; z = -GATE; } else { const a = (t - 2 * L1) / GATE; z = GATE * Math.cos(a); y = GATE_SPRING + GATE * Math.sin(a); }
      put(x, y, z, shade(stone, 0.75 + R() * 0.2), 0);
    }
    // pilasters at the gate, in stone
    for (const s of [-1, 1]) {
      for (let i = 0; i < 520; i++) {
        const y = R() * (WALL_H + 0.15), f = R();
        let x, z;
        if (f < 0.55) { x = WALL_IN - 0.16; z = s * (GATE + 0.05 + R() * 0.7); }
        else if (f < 0.78) { x = WALL_IN - 0.16 * R(); z = s * (GATE + 0.05); }
        else { x = WALL_IN - 0.16 * R(); z = s * (GATE + 0.75); }
        put(x, y, z, jit(shade(stone, 0.6 + 0.4 * clamp(y / 2, 0, 1)), 16), 0);
      }
      // an urn on top of each pilaster
      urn(put, WALL_IN + 0.15, WALL_H + 0.15, s * (GATE + 0.42), 0.5);
    }
    // finials along the top
    for (let z = -10.5; z <= 10.6; z += 3) {
      if (Math.abs(z) < 2.8) continue;
      for (let i = 0; i < 70; i++) {
        const u = R() * 2 - 1, a = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u), r = 0.17;
        put(WALL_IN + 0.22 + rr * Math.cos(a) * r, WALL_H + 0.3 + u * r, z + rr * Math.sin(a) * r, jit(stone, 20), 0);
      }
      for (let i = 0; i < 18; i++) put(WALL_IN + 0.22, WALL_H + R() * 0.15, z + (R() - 0.5) * 0.08, shade(stone, 0.7), 0);
    }
    // mascarons, faces that the wall grows; and one over the gate
    for (const z of [-6.6, 6.6]) mascaron(put, eyes, k, WALL_IN - 0.02, 2.2, z, 1);
    mascaron(put, eyes, k, WALL_IN - 0.02, GATE_SPRING + GATE + 0.22, 0, 0.42);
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
  for (let k = 0; k < 4; k++) {
    const T = ROT[k];
    for (const ax of [6.6, 8.5, 10.4]) {
      const put = (x, y, z, c, kind) => { const [a, b] = T(x, z); solid.add(a, y, b, c, kind); };
      const putG = (x, y, z, c, kind) => { const [a, b] = T(x, z); glow.add(a, y, b, c, kind); };
      arch(put, putG, ax);
    }
  }
  function arch(put, putG, x0) {
    const W = 1.6, Y = 2.3, L1 = Y, L2 = Math.PI * W, Ltot = 2 * L1 + L2;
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
  const openBeds = el.key !== 'wood' && el.key !== 'fire';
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
  const spots = [[10.6, 10.6, el.key === 'wood' ? 2.1 : 1.45]];
  if (el.key !== 'earth' && el.key !== 'water') spots.push([3.8, 3.8, 0.7]); // the Gate has obelisks there, the Grotto its rock
  if (el.key !== 'wood' && el.key !== 'fire') for (const x of [6.6, 8.5]) { spots.push([x, 2.35, 0.62]); spots.push([2.35, x, 0.62]); }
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

  /* ---------- the place: each phase is a different garden (Dec 17, Vadim: the places must differ, bolder and bigger) ---------- */
  // Wood: the Labyrinth. Fire: the Theatre. Earth: the Gate. Metal: the Belvedere. Water: the Grotto.
  function locationPieces() {
    const segs = [], circ = [], rings = [];
    const add4 = (x, y, z, c, kind = 0) => { for (const [fx, fz] of FLIP) solid.add(fx * x, y, fz * z, c, kind); };
    const add8 = (x, y, z, c, kind = 0) => { add4(x, y, z, c, kind); add4(z, y, x, c, kind); };
    const glow4 = (x, y, z, c, kind = 0) => { for (const [fx, fz] of FLIP) glow.add(fx * x, y, fz * z, c, kind); };
    if (el.key === 'wood') labyrinth();
    else if (el.key === 'fire') theatre();
    else if (el.key === 'earth') gate();
    else if (el.key === 'metal') belvedere();
    else grotto();
    return { segs, circ, rings };

    // a hedge maze taller than a person in each bed: the path is laid out for you, one turn at a time
    function labyrinth() {
      const A = 2.3, n = 5, cs = 1.4, HT = 2.6, T = 0.17, B = A + n * cs;
      const seen = new Uint8Array(n * n), right = new Uint8Array(n * n).fill(1), down = new Uint8Array(n * n).fill(1);
      const stack = [n * n - 1]; seen[n * n - 1] = 1;
      while (stack.length) {
        const c = stack[stack.length - 1], cx = c % n, cz = (c / n) | 0, opts = [];
        if (cx > 0 && !seen[c - 1]) opts.push([c - 1, 0]);
        if (cx < n - 1 && !seen[c + 1]) opts.push([c + 1, 1]);
        if (cz > 0 && !seen[c - n]) opts.push([c - n, 2]);
        if (cz < n - 1 && !seen[c + n]) opts.push([c + n, 3]);
        if (!opts.length) { stack.pop(); continue; }
        const [nc, d] = opts[(R() * opts.length) | 0];
        if (d === 0) right[nc] = 0; else if (d === 1) right[c] = 0; else if (d === 2) down[nc] = 0; else down[c] = 0;
        seen[nc] = 1; stack.push(nc);
      }
      const hedge = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
        segs.push([x0, z0, x1, z1, T]);
        const m = Math.round(L * 190);
        for (let i = 0; i < m; i++) {
          const t = R(), x = lerp(x0, x1, t), z = lerp(z0, z1, t);
          if (Math.hypot(x, z) < RP + 0.35) continue;
          let y, o;
          if (R() < 0.85) { y = R() * HT; o = (R() < 0.5 ? -1 : 1) * (T + (R() - 0.5) * 0.07); }
          else { y = HT + R() * 0.07; o = (R() * 2 - 1) * T; }
          let c = shade(hedgeCol(), 0.42 + 0.66 * clamp(y / HT, 0, 1));
          if (R() < 0.02) c = jit(accent, 30);
          add4(x + nx * o, y, z + nz * o, c, leafKind);
        }
      };
      // the outer hedge, with one way in from each side
      const doorOn = (side, k) => (side === 0 && k === 3) || (side === 1 && k === 3) || (side === 2 && k === 1) || (side === 3 && k === 1);
      for (let k = 0; k < n; k++) {
        const a = A + k * cs, b = a + cs;
        if (!doorOn(0, k)) hedge(A, a, A, b);
        if (!doorOn(1, k)) hedge(a, A, b, A);
        if (!doorOn(2, k)) hedge(B, a, B, b);
        if (!doorOn(3, k)) hedge(a, B, b, B);
      }
      for (let c = 0; c < n * n; c++) {
        const cx = c % n, cz = (c / n) | 0, x = A + cx * cs, z = A + cz * cs;
        if (cx < n - 1 && right[c]) hedge(x + cs, z, x + cs, z + cs);
        if (cz < n - 1 && down[c]) hedge(x, z + cs, x + cs, z + cs);
      }
      // a gilt sphere at the heart of each maze, the prize you never reach
      for (let i = 0; i < 500; i++) {
        const u = R() * 2 - 1, a = R() * Math.PI * 2, rr = Math.sqrt(1 - u * u), r = 0.32;
        add4(A + 2.5 * cs + rr * Math.cos(a) * r, 1.2 + u * r, A + 2.5 * cs + rr * Math.sin(a) * r, jit(accent, 30), 6);
      }
      for (let i = 0; i < 60; i++) add4(A + 2.5 * cs + (R() - 0.5) * 0.05, R() * 0.9, A + 2.5 * cs + (R() - 0.5) * 0.05, shade(stone, 0.7), 0);
    }

    // a green theatre: tiers of clipped hedge round the pool as a stage, wings along the alleys,
    // a gilt proscenium over each alley and a row of footlights
    function theatre() {
      const tiers = [[6.3, 7.35, 0.6], [7.35, 8.4, 1.2], [8.4, 9.5, 1.8]], WING = 3.2;
      rings.push([6.3, 9.55, WING]);
      for (const [r0, r1, h] of tiers) {
        for (let i = 0; i < 2600; i++) { // the top of the tier
          const a = R() * Math.PI / 2, r = r0 + R() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (Math.min(x, z) < WING) continue;
          add4(x, h - R() * 0.04, z, jit(shade(hedgeCol(), 1.05), 14), 0);
        }
        for (let i = 0; i < 1900; i++) { // its riser
          const a = R() * Math.PI / 2, x = Math.cos(a) * r0, z = Math.sin(a) * r0;
          if (Math.min(x, z) < WING) continue;
          add4(x, R() * h, z, jit(shade(hedgeCol(), 0.55 + 0.4 * R()), 14), 0);
        }
        for (let i = 0; i < 700; i++) { // the ends of the tiers, cut square along the wings
          const r = r0 + R() * (r1 - r0), z = WING, x = Math.sqrt(Math.max(0, r * r - z * z));
          add8(x, R() * h, z, jit(shade(hedgeCol(), 0.6), 14), 0);
        }
      }
      // the wings: flats of clipped hedge on each side of every alley, like a teatro di verzura
      for (const x of [7.4, 9.3]) {
        segs.push([x, 1.75, x, WING - 0.05, 0.1]); segs.push([1.75, x, WING - 0.05, x, 0.1]);
        for (let i = 0; i < 1500; i++) {
          const z = 1.75 + R() * (WING - 1.8), y = R() * 3.6, face = R() < 0.5 ? -0.09 : 0.09;
          add8(x + face, y, z, jit(shade(hedgeCol(), 0.5 + 0.55 * clamp(y / 3.6, 0, 1)), 18), leafKind);
        }
      }
      // the proscenium: a gilt frame over each alley where it meets the stage
      const PX = 5.95, PZ = 1.85, PH = 5.4;
      circ.push([PX, PZ, 0.35], [PZ, PX, 0.35]);
      const gold = (t) => jit(mixc(accent, brod, t), 30);
      for (let i = 0; i < 1600; i++) { // the posts
        const y = R() * PH, a = R() * Math.PI * 2, r = 0.2 + 0.05 * Math.sin(y * 9) ** 2;
        add8(PX + Math.cos(a) * r, y, PZ + Math.sin(a) * r, gold(R()), 6);
      }
      for (let i = 0; i < 2200; i++) { // the arch and its scrolls
        const t = R() * Math.PI, w = (R() - 0.5) * 0.22, rr = PZ + 0.18 * Math.sin(t * 6) ** 2;
        const z = Math.cos(t) * rr, y = PH + Math.sin(t) * rr * 0.85;
        add4(PX + w, y, z, gold(R()), 6); add4(z, y, PX + w, gold(R()), 6);
      }
      for (let i = 0; i < 500; i++) { // a sun over the stage door
        const a = R() * Math.PI * 2, r = R() < 0.4 ? R() * 0.32 : 0.32 + R() * 0.5 * (0.6 + 0.4 * Math.cos(a * 12) ** 2);
        add4(PX, PH + 1.85 + Math.sin(a) * r, Math.cos(a) * r, gold(r), 6); add4(Math.cos(a) * r, PH + 1.85 + Math.sin(a) * r, PX, gold(r), 6);
      }
      for (let k = 0; k < 64; k++) { // footlights round the stage
        const a = (k + 0.5) / 64 * Math.PI / 2, r = RP + 0.12;
        for (let i = 0; i < 10; i++) glow4(Math.cos(a) * r + (R() - 0.5) * 0.06, 0.06 + R() * 0.08, Math.sin(a) * r + (R() - 0.5) * 0.06, accent, 0);
      }
    }

    // the way in: the wall raised over each gate into a pylon with a great mascaron, and four obelisks
    function gate() {
      for (let k = 0; k < 4; k++) {
        const T = ROT[k];
        const put = (x, y, z, c, kind) => { const [a, b] = T(x, z); solid.add(a, y, b, c, kind); };
        const top = 7.2, half = 3.6;
        for (let i = 0; i < 2600; i++) { // the pylon
          const z = (R() * 2 - 1) * half, y = WALL_H + R() * (top - WALL_H);
          put(WALL_IN, y, z, wallCol(y, z), 0);
        }
        for (let i = 0; i < 1300; i++) { // its pediment
          const z = (R() * 2 - 1) * (half + 0.2), yMax = top + 1.5 * (1 - Math.abs(z) / (half + 0.2)), y = top + R() * (yMax - top);
          put(WALL_IN - (Math.abs(yMax - y) < 0.08 ? 0.12 : 0), y, z, Math.abs(yMax - y) < 0.08 ? shade(stone, 1.05) : wallCol(y, z), 0);
        }
        for (let i = 0; i < 700; i++) { const z = (R() * 2 - 1) * (half + 0.25); put(WALL_IN - 0.15 * R(), top + (R() - 0.5) * 0.12, z, jit(stone, 16), 0); } // cornice
        for (let i = 0; i < 900; i++) { // the reveal: the pylon's thickness, seen from the alley
          const s = R() < 0.5 ? -1 : 1, y = WALL_H + R() * (top - WALL_H);
          put(WALL_IN + R() * (H - WALL_IN), y, s * half, shade(wallCol(y, half), 0.8), 0);
        }
        mascaron(put, eyes, k, WALL_IN - 0.02, 5.75, 0, 1.25);
      }
      // the obelisks round the pool, each with a gilt tip that catches the light
      const OX = 4.35;
      circ.push([OX, OX, 0.75]);
      for (let i = 0; i < 2600; i++) {
        const f = R(); let x, y, z, c, kind = 0;
        if (f < 0.18) { // the plinth
          const s = 0.55, face = (R() * 6) | 0, u = (R() * 2 - 1) * s;
          if (face < 4) { const [a, b] = ROT[face](s, u); x = a; z = b; y = R() * 1.0; } else { x = u; z = (R() * 2 - 1) * s; y = 1.0; }
          c = jit(shade(stone, 0.75), 14);
        } else if (f < 0.9) { // the shaft, tapering
          const h = R(), s = lerp(0.34, 0.2, h), face = (R() * 4) | 0, u = (R() * 2 - 1) * s, [a, b] = ROT[face](s, u);
          x = a; z = b; y = 1.0 + h * 7.6; c = jit(shade(stone, 0.6 + 0.4 * h), 14);
          if (Math.abs(u) < 0.05 && h > 0.1 && h < 0.85) c = shade(c, 0.55); // an incised line of glyphs
        } else { // the pyramidion
          const h = R(), s = 0.2 * (1 - h), face = (R() * 4) | 0, u = (R() * 2 - 1) * s, [a, b] = ROT[face](s, u);
          x = a; z = b; y = 8.6 + h * 0.75; c = jit(accent, 30); kind = 6;
        }
        add4(OX + x, y, OX + z, c, kind);
      }
      for (let i = 0; i < 40; i++) glow4(OX, 9.4 + R() * 0.1, OX, accent, 0);
    }

    // a belvedere over the pool: a ring of columns and an open dome of trellis, with mirrors in the beds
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
      for (let k = 0; k < 16; k++) for (let i = 0; i < 380; i++) { // ribs
        const [x, y, z] = dome(0.18 + R() * (Math.PI / 2 - 0.18), k / 16 * Math.PI * 2 + (R() - 0.5) * 0.012);
        solid.add(x, y, z, jit(shade(hedges[2], 0.9), 10), 6);
      }
      for (const th of [0.45, 0.8, 1.15, 1.45]) for (let i = 0; i < Math.round(1400 * Math.sin(th)); i++) { // rings
        const [x, y, z] = dome(th + (R() - 0.5) * 0.01, R() * Math.PI * 2);
        solid.add(x, y, z, jit(shade(hedges[1], 0.95), 10), 6);
      }
      for (let i = 0; i < 700; i++) { // the lantern and its finial
        const a = R() * Math.PI * 2, f = R();
        if (f < 0.75) solid.add(Math.cos(a) * 0.82, HC + 0.5 + HD * 0.985 + R() * 0.75, Math.sin(a) * 0.82, jit(stone, 12), 6);
        else { const u = R() * 2 - 1, rr = Math.sqrt(1 - u * u); solid.add(rr * Math.cos(a) * 0.22, HC + HD + 1.75 + u * 0.22, rr * Math.sin(a) * 0.22, jit(accent, 20), 6); }
      }
      for (let i = 0; i < 300; i++) glow.add((R() - 0.5) * 1.1, HC + HD + 0.9 + R() * 0.5, (R() - 0.5) * 1.1, glowC, 0);
      // mirrors standing in the beds, facing the belvedere: you are in the picture
      const MX = 6.6, w = 0.62, mh = 2.9;
      segs.push([MX - w * 0.707, MX + w * 0.707, MX + w * 0.707, MX - w * 0.707, 0.06]);
      for (let i = 0; i < 2400; i++) {
        const u = (R() * 2 - 1) * w, y = 0.35 + R() * mh, edge = Math.abs(u) > w - 0.06 || y > 0.35 + mh - 0.08 || y < 0.43;
        const sky2 = mixc(hedges[2], [255, 255, 255], 0.35 + 0.4 * (y - 0.35) / mh);
        add4(MX + u * 0.707, y, MX - u * 0.707, edge ? jit(accent, 20) : jit(shade(sky2, 0.75 + 0.3 * R()), 8), 6);
      }
    }

    // a grotto over the pool: a vault of rock with a way in from each alley, stalactites that drip, shells
    function grotto() {
      const RG = 5.5, HG = 5.8, DOOR = 1.65, DH = 3.3;
      rings.push([RG - 0.3, RG + 0.45, DOOR - 0.1]);
      const rough = (a, th) => 1 + 0.04 * Math.sin(a * 7 + th * 5) + 0.03 * Math.sin(a * 13 - th * 9) + 0.02 * Math.sin(a * 29 + th * 17);
      const rock = (y, k) => { const m = R(); let c = mixc(stone, ground, 0.35 + 0.4 * m); if (m < 0.12) c = mixc(hedges[1], stone, 0.3); return jit(shade(c, k * (0.55 + 0.5 * clamp(y / HG, 0, 1))), 26); };
      for (let i = 0; i < 26000; i++) {
        const a = R() * Math.PI * 2, th = Math.acos(R()) , rr = rough(a, th) * (1 + (R() < 0.5 ? -0.03 : 0.03));
        const x = Math.cos(a) * Math.sin(th) * RG * rr, z = Math.sin(a) * Math.sin(th) * RG * rr, y = Math.cos(th) * HG * rr;
        const perp = Math.min(Math.abs(x), Math.abs(z));
        if ((perp / DOOR) ** 2 + (y / DH) ** 2 < 1) continue; // a way in on each axis
        solid.add(x, y, z, rock(y, 1), 0);
      }
      for (let s = 0; s < 90; s++) { // stalactites
        const a = R() * Math.PI * 2, th = 0.15 + R() * 0.95, rr = rough(a, th) * 0.97;
        const x0 = Math.cos(a) * Math.sin(th) * RG * rr, z0 = Math.sin(a) * Math.sin(th) * RG * rr, y0 = Math.cos(th) * HG * rr;
        const len = 0.35 + R() * R() * 1.4, w = 0.05 + 0.08 * R();
        if (y0 - len < 2.2) continue;
        for (let i = 0; i < 70; i++) { const t = R(), q = R() * Math.PI * 2, r = w * (1 - t); solid.add(x0 + Math.cos(q) * r, y0 - t * len, z0 + Math.sin(q) * r, jit(mixc(stone, water, 0.25 * t), 16), 0); }
        for (let i = 0; i < 5; i++) glow.add(x0, y0 - len, z0, water, 8);
      }
      for (let k = 0; k < 4; k++) { // a shell over each way in, in the rocaille manner
        const T = ROT[k];
        for (let i = 0; i < 900; i++) {
          const t = R() * Math.PI, r = R() * 0.95, rib = Math.cos(t * 13) ** 2;
          const z = Math.cos(t) * r, y = DH + 0.12 + Math.sin(t) * r * 0.85, x = Math.sqrt(Math.max(0, RG * RG - z * z)) * rough(0, 1.2) - 0.08 - rib * 0.07 * r;
          const [a, b] = T(x, z);
          solid.add(a, y, b, jit(mixc(stone, accent, rib * 0.6), 16), 0);
        }
      }
    }
  }

  const obstacles = locationPieces();

  /* ---------- the pool ---------- */
  for (let i = 0; i < 2600; i++) {
    const a = R() * Math.PI * 2, f = R();
    let r, y;
    if (f < 0.42) { r = BASIN; y = R() * 0.5; } else if (f < 0.78) { r = 3.0 + R() * 0.35; y = 0.5; } else { r = 3.0; y = 0.3 + R() * 0.2; }
    const scal = Math.sin(a * 16) > 0.6 && f < 0.42 ? 0.75 : 1; // a little relief on the rim
    solid.add(Math.cos(a) * r, y, Math.sin(a) * r, jit(shade(stone, (0.6 + 0.4 * y / 0.5) * scal), 16), 0);
  }
  for (let i = 0; i < 2800; i++) { const a = R() * Math.PI * 2, r = 2.97 * Math.sqrt(R()); glow.add(Math.cos(a) * r, 0.31, Math.sin(a) * r, jit(water, 30), 2); }
  for (let i = 0; i < 1500; i++) glow.add(0, 0.3, 0, glowC, 3);
  for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * Math.PI * 2; for (let i = 0; i < 170; i++) glow.add(Math.cos(a) * 2.95, 0.42, Math.sin(a) * 2.95, glowC, 3); }

  /* ---------- the small perceptions: motes in the air ---------- */
  for (let i = 0; i < 1000; i++) glow.add((R() * 2 - 1) * WALL_IN, 0.2 + R() * 4.2, (R() * 2 - 1) * WALL_IN, jit(R() < 0.5 ? glowC : accent, 30), 4);

  return { solid: solid.done(R), glow: glow.done(R), eyes: eyes.done(), obstacles };
}

// what stands in the walker's way in a place, in one quadrant of the cell (every place is symmetric
// across both alleys): circles, rings cut by the alleys, and walls as segments
export function obstructed(ob, lx, lz) {
  if (!ob) return false;
  const x = Math.abs(lx), z = Math.abs(lz), r = Math.hypot(x, z);
  for (const c of ob.circ) if (Math.hypot(x - c[0], z - c[1]) < c[2]) return true;
  for (const g of ob.rings) if (r > g[0] && r < g[1] && Math.min(x, z) > g[2]) return true;
  if (r > RP + 0.35) for (const s of ob.segs) {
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
