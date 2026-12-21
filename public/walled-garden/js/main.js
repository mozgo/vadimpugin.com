// The Walled Garden: an endless garden of monads.
// The garden is one walled cell repeated by reflection without end. Over the pool of every cell
// floats one of the works, a cloud of points that is confused from far away and distinct up close.
// Enter a work and you are one dimension down, in the next place: each dimension is a different
// place with its own works standing in it (see places.js), up to the Holy Cloud, the last.

import { Renderer } from './render.js';
import { buildCell, obstructed, S, WALL_H, BASIN, RP } from './garden.js';
import { ELEMENTS } from './elements.js';
import { PLACES, QUEST, placeIndex, slotsOf, ROMAN } from './places.js';
import { loadWorks, loadWorkPoints } from './works.js';
import { Music } from './audio.js';
import { clamp, lerp, smooth, ease, easeOut, hexf, mix3, perspective, viewRot, hash2 } from './util.js';
import { Engraving } from './engrave.js';
import { Trail } from './trail.js';
import { visitSky, lightAt } from './daylight.js';

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const EYE = 1.65, SPEED = 2.4, VIEW = 4.6, FOV = 1.2;
// (Dec 22, Vadim: more detail, more points) the cells round yours are drawn fuller than before
const LOD = [1, 0.6, 0.3, 0.14, 0.07];
const MOBILE = matchMedia('(pointer: coarse)').matches;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GOLD = [214, 176, 92];

const QUOTES = [
  ['The monad … is nothing but a simple substance, which enters into compounds. By “simple” is meant “without parts.”', 'Leibniz, Monadology §1'],
  ['Monads have no windows, through which anything could come in or go out.', 'Leibniz, Monadology §7'],
  ['Each simple substance has relations which express all the others, and it is consequently a perpetual living mirror of the universe.', 'Leibniz, Monadology §56'],
  ['As the same city regarded from different sides appears entirely different, … so there are as it were so many different universes, which are nevertheless only the aspects of a single universe.', 'Leibniz, Monadology §57'],
  ['Each portion of matter may be conceived as like a garden full of plants and like a pond full of fishes. But each branch of every plant, each member of every animal, each drop of its liquid parts is also some such garden or pond.', 'Leibniz, Monadology §67'],
  ['And although the earth and the air which are between the plants of the garden, or the water between the fish of the pond, be neither plant nor fish; they yet contain plants and fishes, but mostly so minute as to be imperceptible to us.', 'Leibniz, Monadology §68'],
  ['Thus there is nothing fallow, nothing sterile, nothing dead in the universe, no chaos, no confusion save in appearance.', 'Leibniz, Monadology §69'],
  ['The soul follows its own laws, and the body likewise follows its own laws; and they agree with each other in virtue of the pre-established harmony.', 'Leibniz, Monadology §78'],
  ['The Baroque refers not to an essence but rather to an operative function, to a trait. It endlessly produces folds.', 'Deleuze, The Fold'],
  ['All men know the use of the useful, but nobody knows the use of the useless!', 'Zhuangzi'],
  ['The alley decides where you walk, the axis decides where you look. The garden is a machine for seeing.', 'Vadim Pugin, The Walled Garden'],
  ['We think of a garden as a refuge, but the Baroque garden worked the other way round: people came to be seen.', 'Vadim Pugin, The Walled Garden'],
];

/* ------------------------------------------------------------------ state */
const st = {
  depth: 0, place: 0, first: -1, stack: [],
  x: 0, y: EYE, z: 7.5, yaw: 0, pitch: -0.05, // the walker, in the world of this depth
  vyaw: 0, vpitch: 0,
  gyro: null, gyroYaw: 0, gyroPitch: 0,
  move: null,     // a scripted movement: walk along waypoints, or fly
  lastInput: performance.now(), idle: false,
  started: false, busy: false, q: MOBILE ? 0.6 : 0.9, dpr: Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2),
  bend: 0, dim: 1, burst: { key: '', v: 0 },
  workYaw: new Map(), clarOld: new Map(),
  cellKey: '', quoteT: 0,
  ledger: JSON.parse(localStorage.getItem('wg.ledger') || '{}'),
  visited: new Set(JSON.parse(localStorage.getItem('wg.visited') || '[]')),
  deepest: +(localStorage.getItem('wg.deepest') || 0),
  near: null,
  // the seven seals, one in each place; kept on this phone so a second visit does not start over
  seals: new Set(JSON.parse(localStorage.getItem('wg.seals') || '[]')),
  qs: null, // the quest of the place you are in: how long you have looked, what you have heard
};
let R, gl, works = [], workClouds = [], cells = new Map(), music = new Music();
let places = { own: [[]] };
const sky = visitSky(), trail = new Trail();
let engr = null;
// the works that look back: those with eyes, lenses or mirrors. Far off they keep to their own alley;
// come near and they slowly turn to follow you (Dec 17, Vadim: the garden watches the viewer)
const WATCHERS = new Set(['the-gatekeeper', 'watch-bird', 'supreme-misleader', 'profiling', 'attachment', 'baroque-opera']);

/* --------------------------------------------------------- the garden's laws */
const N = () => works.length;
// the works of a place stand in its slots; neighbouring cells hang them in another order
function slotWork(i, j, sl) {
  const own = places.own[st.place] && places.own[st.place].length ? places.own[st.place] : works.map((w, k) => k);
  const shift = place().works === 'all' ? 0 : i + j * 2;
  const n = own.length; return own[(((sl.w + shift) % n) + n) % n];
}
// a slot of cell (i, j) in the world: the cell is a reflection of its neighbour, and so is the slot
function slotAt(i, j, sl) {
  const mx = i & 1 ? -1 : 1, mz = j & 1 ? -1 : 1;
  return { x: i * S + sl.x * mx, z: j * S + sl.z * mz, y: sl.y, s: sl.s, face: sl.face && [sl.face[0] * mx, sl.face[1] * mz] };
}
let obstacles = null;
const cellOf = (x, z) => [Math.round(x / S), Math.round(z / S)];
function local(x, z) { const [i, j] = cellOf(x, z); return [x - i * S, z - j * S, i, j]; }
function blocked(x, z) {
  const [lx, lz] = local(x, z), ax = Math.abs(lx), az = Math.abs(lz);
  if (!(obstacles && obstacles.open) && ((ax > 11.3 && az > 1.1) || (az > 11.3 && ax > 1.1))) return true;
  if (obstacles && obstacles.basin && Math.hypot(lx, lz) < obstacles.basin + 0.25) return true;
  return obstructed(obstacles, lx, lz);
}
function tryMove(dx, dz) {
  const nx = st.x + dx, nz = st.z + dz;
  if (!blocked(nx, nz)) { st.x = nx; st.z = nz; return true; }
  if (!blocked(nx, st.z)) { st.x = nx; return true; }
  if (!blocked(st.x, nz)) { st.z = nz; return true; }
  return false;
}

const place = () => PLACES[st.place] || PLACES[0];
// a place takes its colours from one of the five phases, some of them its own
const palettes = new Map();
function elOf(p) {
  const P = PLACES[p] || PLACES[0];
  if (!palettes.has(P.key)) palettes.set(P.key, { ...ELEMENTS.find((e) => e.key === P.element), ...(P.pal || {}), place: P.key });
  return palettes.get(P.key);
}
function el() { return elOf(st.place); }
let slots = [];

function cellGeometry(e) {
  if (cells.has(e.place)) return cells.get(e.place);
  const c = buildCell(e, 7919 + PLACES.findIndex((P) => P.key === e.place) * 104729, e.place);
  const g = {
    solid: R.cloudVao(R.solid, c.solid.pos, c.solid.col), ns: c.solid.n,
    glow: R.cloudVao(R.glow, c.glow.pos, c.glow.col), ng: c.glow.n,
    eyes: R.eyeVao(c.eyes), ne: c.eyes.n, obstacles: c.obstacles,
  };
  cells.set(e.place, g);
  return g;
}

/* --------------------------------------------------------------- rendering */
const canvas = $('c');
let W = 1, Hh = 1;
function resize() {
  W = Math.floor(innerWidth * st.dpr); Hh = Math.floor(innerHeight * st.dpr);
  canvas.width = W; canvas.height = Hh;
}

function frameUniforms(now) {
  const e = el(), pitch = clamp(st.pitch + st.gyroPitch, -1.55, 1.4), yaw = st.yaw + st.gyroYaw;
  const view = viewRot(yaw, pitch);
  const aspect = W / Hh, tan = Math.tan(FOV / 2);
  const L = lightAt(sky, now), fog = mix3(hexf(e.sky), L.haze, L.hazeAmt).map((v) => v * st.dim);
  return {
    e, yaw, pitch, view, aspect, tan,
    proj: perspective(FOV, aspect, 0.05, 400),
    rot3: new Float32Array([view[0], view[4], view[8], view[1], view[5], view[9], view[2], view[6], view[10]]),
    time: (Date.now() / 1000) % 3600,
    bend: st.bend, focal: Hh / (2 * tan), fogD: (e.key === 'water' ? 1 / 64 : 1 / 68) * L.fogK,
    fog, sky: fog, accent: hexf(e.accent), tint: L.tint, light: L, dimSky: st.dim,
  };
}

function project(f, x, y, z) { // world (relative to camera) to screen pixels, with the fold
  const yb = y + f.bend * (x * x + z * z);
  const v = f.view;
  const cx = v[0] * x + v[4] * yb + v[8] * z, cy = v[1] * x + v[5] * yb + v[9] * z, cz = v[2] * x + v[6] * yb + v[10] * z;
  if (cz > -0.1) return null;
  const sx = (cx / (-cz)) / (f.tan * f.aspect), sy = (cy / (-cz)) / f.tan;
  return { x: (sx * 0.5 + 0.5) * innerWidth, y: (0.5 - sy * 0.5) * innerHeight, d: -cz };
}

function visibleCells(f) {
  const out = [], [ci, cj] = cellOf(st.x, st.z), ring = st.y > 8 ? 4 : 4;
  const fx = Math.sin(f.yaw), fz = -Math.cos(f.yaw), rx = Math.cos(f.yaw), rz = Math.sin(f.yaw);
  const t = f.tan * f.aspect * 1.05, cull = Math.abs(f.pitch) < 0.7;
  for (let i = ci - ring; i <= ci + ring; i++) for (let j = cj - ring; j <= cj + ring; j++) {
    const ox = i * S - st.x, oz = j * S - st.z, r = Math.max(Math.abs(i - ci), Math.abs(j - cj));
    const d = Math.hypot(ox, oz);
    if (cull && r > 0) {
      const zf = ox * fx + oz * fz, xr = ox * rx + oz * rz, rad = 17.5;
      if (zf < -rad) continue;
      if (Math.abs(xr) - rad * Math.sqrt(1 + t * t) > zf * t) continue;
    }
    out.push({ i, j, ox, oz, r, d });
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

const stats = { t: 0, n: 0, acc: 0 };
function render(now, dt) {
  const f = frameUniforms(now), e = f.e, g = cellGeometry(e);
  gl.viewport(0, 0, W, Hh);
  R.drawSky(f);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  const list = visibleCells(f);
  const q = st.q, base = 0.075;
  // the cells
  R.common(R.solid, f);
  const us = R.solid.u;
  gl.uniform1f(us.uDim, st.dim); gl.uniform1f(us.uWallH, WALL_H);
  gl.bindVertexArray(g.solid.vao);
  for (const c of list) {
    const frac = Math.min(1, LOD[Math.min(c.r, 4)] * q * (c.r === 0 ? 1.35 : 1));
    const n = Math.floor(g.ns * frac);
    gl.uniform3f(us.uOff, c.ox, -st.y, c.oz);
    gl.uniform2f(us.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
    gl.uniform1f(us.uSize, base / Math.sqrt(frac));
    gl.drawArrays(gl.POINTS, 0, n);
  }
  // the eyes in the walls
  R.common(R.eye, f);
  const ue = R.eye.u, pup = hexf(e.eye), lightPupil = pup[0] + pup[1] + pup[2] > 1.5;
  gl.uniform3fv(ue.uWhite, lightPupil ? [0.1, 0.06, 0.05] : [0.95, 0.92, 0.84]);
  gl.uniform3fv(ue.uPupil, pup); gl.uniform1f(ue.uDim, st.dim);
  gl.bindVertexArray(g.eyes.vao);
  for (const c of list) {
    if (c.r > 1) continue;
    gl.uniform3f(ue.uOff, c.ox, -st.y, c.oz);
    gl.uniform2f(ue.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
    gl.drawArrays(gl.POINTS, 0, g.ne);
  }
  // the works
  R.common(R.work, f);
  const uw = R.work.u;
  gl.uniform3fv(uw.uAccent, hexf(e.accent));
  let near = null, bestD = 1e9, clarMax = 0;
  for (const c of list) {
    if (c.r > 2) continue;
    const mx = c.i & 1 ? -1 : 1, mz = c.j & 1 ? -1 : 1;
    slots.forEach((sl, si) => {
      const k = slotWork(c.i, c.j, sl), cl = workClouds[k];
      if (!cl || !cl.vao) return;
      const ox = c.ox + sl.x * mx, oz = c.oz + sl.z * mz, dh = Math.hypot(ox, oz);
      if (dh > 34) return;
      const clar = smooth(16 * Math.sqrt(sl.s), 4.8 * sl.s, dh) * st.dim;
      const key = st.depth + ':' + c.i + ':' + c.j + ':' + si;
      const watcher = WATCHERS.has(works[k].id);
      const face = sl.face && [sl.face[0] * mx, sl.face[1] * mz];
      const home = face ? Math.atan2(face[0], face[1]) : Math.floor(hash2(c.i, c.j, st.depth + 5) * 4) * (Math.PI / 2);
      const toYou = Math.atan2(-ox, -oz), watching = watcher && dh < 15;
      let target;
      if (face) { // set in its place: it faces where it was set, and a watcher turns to you, but only so far
        let dd = toYou - home; dd -= Math.round(dd / TAU) * TAU;
        target = watching ? home + clamp(dd, -1.05, 1.05) : home;
      } else target = watcher && !watching ? home : toYou;
      let yw = st.workYaw.has(key) ? st.workYaw.get(key) : target;
      let dy = target - yw; dy -= Math.round(dy / TAU) * TAU;
      // a watcher turns slowly, so you see it turn; the others simply face you
      yw += dy * Math.min(1, dt * (watcher ? 0.32 : 0.9));
      st.workYaw.set(key, yw);
      const burst = st.burst.key === key ? st.burst.v : 0;
      gl.uniform3f(uw.uCenter, ox, sl.y - st.y, oz);
      gl.uniform1f(uw.uYaw, yw); gl.uniform1f(uw.uClar, clar); gl.uniform1f(uw.uBurst, burst);
      gl.uniform1f(uw.uGrow, sl.s);
      // up close every point of the photo is drawn, fine and sharp; further off, fewer and larger
      const frac = clamp(Math.pow(7.5 * sl.s / Math.max(dh, 0.1), 2) * (0.55 + q * 0.5), 0.05, 1);
      gl.uniform1f(uw.uSize, (works[k].cut ? 0.019 : 0.017) * Math.sqrt(sl.s) * 256 / Math.max(256, works[k].w, works[k].h));
      gl.uniform1f(uw.uScale, 1 / Math.sqrt(frac));
      gl.bindVertexArray(cl.vao);
      gl.drawArrays(gl.POINTS, 0, Math.floor(cl.n * frac));
      // the attention it is given, and the bell when it comes into focus
      const old = st.clarOld.get(key) || 0;
      if (clar > 0.86 && old <= 0.86 && st.started) music.chime(k % 5);
      st.clarOld.set(key, clar);
      const wx = st.x + ox, wz = st.z + oz;
      if (clar > 0.6) {
        st.ledger[works[k].id] = (st.ledger[works[k].id] || 0) + dt;
        if (st.started) trail.look(key, k, wx, wz, st.depth, dt);
      }
      clarMax = Math.max(clarMax, clar);
      if (dh < bestD) { bestD = dh; near = { k, key, c, si, dh, clar, wx, wz, wy: sl.y, s: sl.s, face }; }
    });
  }
  st.near = near;
  // the light points, added on top
  gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  R.common(R.glow, f);
  const ug = R.glow.u;
  gl.uniform1f(ug.uDim, st.dim); gl.uniform1i(ug.uMotion, ['sway', 'rise', 'still', 'glint', 'flow'].indexOf(e.motion));
  gl.uniform1f(ug.uJetH, place().jet || 1.0);
  gl.bindVertexArray(g.glow.vao);
  for (const c of list) {
    if (c.r > 2) continue;
    const frac = c.r === 0 ? 1 : c.r === 1 ? 0.6 : 0.3;
    gl.uniform3f(ug.uOff, c.ox, -st.y, c.oz);
    gl.uniform2f(ug.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
    gl.uniform1f(ug.uSize, 0.075 / Math.sqrt(frac));
    gl.drawArrays(gl.POINTS, 0, Math.floor(g.ng * frac));
  }
  drawSeals(f, list);
  gl.disable(gl.BLEND); gl.depthMask(true);
  gl.bindVertexArray(null);

  // the sound of the nearest pool
  const lx = st.x - Math.round(st.x / S) * S, lz = st.z - Math.round(st.z / S) * S;
  music.setNear(smooth(10, 3.6, Math.hypot(lx, lz)) * (st.y < 4 ? 1 : 0.3), clarMax);
  return f;
}

/* ------------------------------------------------------------ the walker */
function lookAtPoint(x, y, z) { // yaw and pitch from the walker to a point
  const dx = x - st.x, dy = y - st.y, dz = z - st.z;
  return [Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))];
}
function angleTo(a, b) { let d = b - a; d -= Math.round(d / TAU) * TAU; return a + d; }

function flyTo(x, z, yaw, pitch, opts = {}) {
  const from = { x: st.x, y: st.y, z: st.z, yaw: st.yaw, pitch: st.pitch };
  const dist = Math.hypot(x - st.x, z - st.z);
  const [ci, cj] = cellOf(st.x, st.z), [ti, tj] = cellOf(x, z);
  const over = ci !== ti || cj !== tj;
  st.gyroYaw = 0; st.gyroPitch = 0; if (st.gyro) st.gyro.base = null;
  st.move = {
    kind: 'fly', from, to: { x, y: opts.y ?? EYE, z, yaw: angleTo(st.yaw, yaw), pitch },
    t: 0, dur: opts.dur ?? clamp(1.4 + dist / 9, 1.4, 6), arc: opts.arc ?? (over ? Math.max(WALL_H + 2.5, dist * 0.18) : 0.3), done: opts.done,
  };
}

// stand before a work: in front of it if it is set in its place, else on the round point, on the side
// you came from, snapped to the nearest alley
function viewWork(t, then) {
  const cx = t.x, cz = t.z, VW = place().view || VIEW;
  let x, z;
  if (t.face) {
    let d = 1.5 + 3.2 * t.s;
    for (let k = 0; k < 12; k++, d *= 0.86) { x = cx + t.face[0] * d; z = cz + t.face[1] * d; if (!blocked(x, z)) break; }
  } else {
    let dx = st.x - cx, dz = st.z - cz, d = Math.hypot(dx, dz);
    if (d < 0.5) { dx = 0; dz = 1; d = 1; }
    const a = Math.atan2(dz, dx), snap = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    const aa = lerp(a, snap, place().view ? 1 : 0.6);
    x = cx + Math.cos(aa) * VW; z = cz + Math.sin(aa) * VW;
  }
  const yaw = Math.atan2(cx - x, -(cz - z));
  const pitch = Math.atan2(t.y - EYE, Math.hypot(cx - x, cz - z)) * 0.9;
  flyTo(x, z, yaw, pitch, { done: then });
}
function slotTarget(i, j, si) { const sl = slots[si]; return sl ? slotAt(i, j, sl) : null; }

function walkTo(tx, tz) {
  // waypoints through the gates, round the pools
  const pts = [];
  let [ci, cj] = cellOf(st.x, st.z);
  const [ti, tj] = cellOf(tx, tz);
  let guard = 0;
  while ((ci !== ti || cj !== tj) && guard++ < 12) {
    const di = Math.sign(ti - ci), dj = Math.sign(tj - cj);
    if (Math.abs(ti - ci) >= Math.abs(tj - cj)) {
      pts.push([ci * S + di * 9.5, cj * S], [(ci + di) * S - di * 9.5, cj * S]); ci += di;
    } else {
      pts.push([ci * S, cj * S + dj * 9.5], [ci * S, (cj + dj) * S - dj * 9.5]); cj += dj;
    }
  }
  pts.push([tx, tz]);
  // round each pool: where a leg passes too close to a centre, bend it
  const out = []; let px = st.x, pz = st.z;
  for (const [x, z] of pts) {
    const [i, j] = cellOf((px + x) / 2, (pz + z) / 2), cx = i * S, cz = j * S;
    const ex = x - px, ez = z - pz, L2 = ex * ex + ez * ez || 1;
    const t = clamp(((cx - px) * ex + (cz - pz) * ez) / L2, 0, 1);
    const qx = px + ex * t, qz = pz + ez * t, dq = Math.hypot(qx - cx, qz - cz);
    if (dq < BASIN + 1.1 && t > 0.05 && t < 0.95) {
      let nx = qx - cx, nz = qz - cz;
      if (Math.hypot(nx, nz) < 0.01) { nx = -ez; nz = ex; }
      const nl = Math.hypot(nx, nz), rr = BASIN + 1.6;
      out.push([cx + nx / nl * rr, cz + nz / nl * rr]);
    }
    out.push([x, z]); px = x; pz = z;
  }
  st.move = { kind: 'walk', pts: out, k: 0, stuck: 0 };
}

function updateMove(dt) {
  const m = st.move; if (!m) return;
  if (m.kind === 'fly') {
    m.t += dt / m.dur;
    const t = Math.min(1, m.t), e = ease(t);
    st.x = lerp(m.from.x, m.to.x, e); st.z = lerp(m.from.z, m.to.z, e);
    st.y = lerp(m.from.y, m.to.y, e) + Math.sin(Math.PI * e) * m.arc;
    st.yaw = lerp(m.from.yaw, m.to.yaw, easeOut(t)); st.pitch = lerp(m.from.pitch, m.to.pitch, easeOut(t)) - Math.sin(Math.PI * e) * Math.min(0.5, m.arc * 0.05);
    if (t >= 1) { st.move = null; m.done && m.done(); }
  } else if (m.kind === 'walk') {
    const [x, z] = m.pts[m.k], dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { if (++m.k >= m.pts.length) st.move = null; return; }
    const ty = Math.atan2(dx, -dz);
    st.yaw = lerp(st.yaw, angleTo(st.yaw, ty), Math.min(1, dt * 3));
    st.pitch = lerp(st.pitch, -0.04, Math.min(1, dt * 2));
    const s = Math.min(d, SPEED * (m.slow || 1.25) * dt);
    if (!tryMove(dx / d * s, dz / d * s)) { if ((m.stuck += dt) > 0.6) st.move = null; } else m.stuck = 0;
  }
}

/* ---------------------------------------------------------- the descent */
function setDepth(d) {
  st.depth = d; st.place = Math.min(d, PLACES.length - 1);
  const e = el();
  obstacles = cellGeometry(e).obstacles;
  slots = slotsOf(st.place, works.length);
  st.bend = e.bend;
  st.workYaw.clear(); st.clarOld.clear();
  document.documentElement.style.setProperty('--accent', e.accent);
  $('depth').textContent = place().name + ' · ' + (ROMAN[d] || d + 1);
  $('ascend').hidden = d === 0;
  music.setElement(e);
  if (d > st.deepest) { st.deepest = d; localStorage.setItem('wg.deepest', d); }
  st.qs = { t: 0, heard: new Set(), still: 0, look: 0, hinted: 0, at: [st.x, st.z] };
  $('quest').classList.remove('on');
  if (st.started) arrive();
}

// (Dec 22, Vadim: landing right in front of the fountain is strange; you should stand in the alley and
// walk forward, with nothing in your way) you come down at the gate, at the head of the alley, facing
// in, and walk a few steps along it towards the centre of the cell
function crane(done) {
  const z0 = place().enter || 11.0, z1 = place().stop || 8.8;
  st.x = 0; st.z = z0; st.y = 46; st.yaw = 0; st.pitch = -1.5;
  st.move = { kind: 'fly', from: { x: 0, y: 46, z: z0 + 6, yaw: -0.6, pitch: -1.52 }, to: { x: 0, y: EYE, z: z0, yaw: 0, pitch: -0.02 }, t: 0, dur: REDUCED ? 2 : 6.5, arc: 0,
    done: () => { st.move = { kind: 'walk', pts: [[0, z1]], k: 0, stuck: 0, slow: 0.55 }; done && done(); } };
}

function flash(on, ms) {
  const fl = $('flash'); fl.style.transition = 'opacity ' + ms + 'ms ease'; fl.style.opacity = on ? (REDUCED ? 0.6 : 1) : 0;
}

// the plate of engraved lines over the garden (see engrave.js): a, form, swell
st.eng = { a: 0, form: 1, swell: 0 };
function animate(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(t); if (t < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
}
const LINES = !REDUCED;

async function dive() {
  const n = st.near; if (!n || st.busy) return;
  // the Holy Cloud is the last level: there is nothing under it, so a work there only shows itself
  if (place().last) { openPhoto(); return; }
  if (!sealed()) { sealedNote(); return; }
  st.busy = true; hideCaption(); music.whoosh(false); hint(null);
  trail.dive(n.wx, n.wz, st.depth);
  st.stack.push({ depth: st.depth, x: st.x, z: st.z, yaw: st.yaw, pitch: st.pitch, wx: n.wx, wz: n.wz, wy: n.wy, key: n.key, k: n.k });
  st.burst.key = n.key;
  const [yw, pt] = lookAtPoint(n.wx, n.wy, n.wz);
  const fx = st.x, fz = st.z, dur = REDUCED ? 1.2 : 2.4, t0 = performance.now();
  await new Promise((res) => {
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / 1000 / dur), e = ease(t);
      st.x = lerp(fx, n.wx, e * 0.85); st.z = lerp(fz, n.wz, e * 0.85);
      st.y = lerp(EYE, n.wy, e); st.yaw = angleTo(st.yaw, yw); st.pitch = lerp(pt, 0, e);
      st.burst.v = Math.pow(t, 2.2);
      // the garden is cut into lines, and the lines come loose
      if (LINES) st.eng = { a: smooth(0.22, 0.62, t), form: 1 - 0.85 * smooth(0.62, 1, t), swell: smooth(0.5, 1, t) };
      else if (t > 0.55 && !step.f) { step.f = 1; flash(true, dur * 450); }
      if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  st.burst.key = '';
  // inside the work: the next dimension, the next place
  setDepth(st.depth + 1);
  crane(() => { st.busy = false; });
  if (LINES) {
    // and inside the work they gather again, into its world
    await animate(2600, (t) => { st.eng = { a: 1 - smooth(0.62, 1, t), form: 0.15 + 0.85 * smooth(0.12, 0.62, t), swell: 1 - smooth(0.05, 0.6, t) }; });
  } else { st.dim = 0.25; flash(false, 1600); fadeDim(1, 2500); }
  save();
}

async function ascend() {
  if (!st.stack.length || st.busy) return;
  st.busy = true; hideCaption(); music.whoosh(true);
  if (LINES) await animate(900, (t) => { st.eng = { a: smooth(0, 0.7, t), form: 1 - 0.85 * smooth(0.4, 1, t), swell: smooth(0.3, 1, t) }; });
  else { flash(true, 700); await wait(750); }
  const s = st.stack.pop();
  setDepth(s.depth);
  // you come out of the work you entered, with its points still flying home
  st.x = s.wx + (s.x - s.wx) * 0.25; st.z = s.wz + (s.z - s.wz) * 0.25; st.y = s.wy;
  st.burst.key = s.key; st.burst.v = 1;
  if (LINES) animate(1800, (t) => { st.eng = { a: 1 - smooth(0.55, 1, t), form: 0.15 + 0.85 * smooth(0.1, 0.6, t), swell: 1 - smooth(0.05, 0.55, t) }; });
  else flash(false, 1400);
  st.yaw = s.yaw; st.pitch = 0;
  flyTo(s.x, s.z, s.yaw, s.pitch, { dur: 2.6, arc: 0 });
  const t0 = performance.now();
  const step = () => {
    const t = Math.min(1, (performance.now() - t0) / 2400);
    st.burst.v = 1 - easeOut(t);
    if (t < 1) requestAnimationFrame(step); else { st.burst.key = ''; st.busy = false; }
  };
  requestAnimationFrame(step);
}

function fadeDim(to, ms) {
  const from = st.dim, t0 = performance.now();
  const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); st.dim = lerp(from, to, easeOut(t)); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));


/* ------------------------------------------------------- the seven seals */
// (Dec 22, Vadim: tell the world of the Walled Garden in more varied, narrative ways; like a game, a
// quest, where the visitor has to find something.) Every place hides a seal and asks for it its own
// way (see QUEST in places.js). Its works open the way down only once the seal is found, and the seal
// brings one fable of the garden with it. The Holy Cloud, the last place, ends the story.
const quest = () => QUEST[place().key] || null;
const sealed = () => { const q = quest(); return !q || q.kind === 'end' || st.seals.has(place().key); };
const sealCount = () => PLACES.filter((P) => QUEST[P.key] && QUEST[P.key].kind !== 'end' && st.seals.has(P.key)).length;
const N_SEALS = PLACES.filter((P) => QUEST[P.key] && QUEST[P.key].kind !== 'end').length;
let sealVao = null, beamVao = null, sealN = 0, beamN = 0;

function buildSeal() {
  const pos = [], col = [], add = (x, y, z, c, k) => { pos.push(x, y, z); col.push(c[0], c[1], c[2], k); };
  const gold = [255, 212, 118], white = [255, 248, 226], R = Math.random;
  for (let i = 0; i < 700; i++) { // a small sun, and two gilt rings crossing round it, like an armillary
    const u = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - u * u), r = 0.1 * Math.cbrt(R());
    add(q * Math.cos(a) * r, u * r, q * Math.sin(a) * r, white, 0);
  }
  for (let i = 0; i < 900; i++) {
    const a = R() * TAU, r = 0.27 + (R() - 0.5) * 0.015, ring = i % 2;
    add(ring ? Math.cos(a) * r : 0, Math.sin(a) * r, ring ? 0 : Math.cos(a) * r, gold, 0);
  }
  for (let i = 0; i < 160; i++) { const a = R() * TAU; add(Math.cos(a) * 0.12, (R() - 0.5) * 0.1, Math.sin(a) * 0.12, gold, 9); } // light rising off it
  sealN = pos.length / 3;
  let v = R_cloud(pos, col); sealVao = v;
  const bp = [], bc = [];
  for (let i = 0; i < 1400; i++) { bp.push((R() - 0.5) * 0.1, R() * 16, (R() - 0.5) * 0.1); bc.push(255, 226, 150, 8); } // a column of light falling on it
  beamN = bp.length / 3; beamVao = R_cloud(bp, bc);
}
function R_cloud(pos, col) { return R.cloudVao(R.glow, new Float32Array(pos), new Uint8Array(col)).vao; }

// where the quest's things are, in the cells round you
function questSpots(ownOnly) {
  const q = quest(); if (!q) return [];
  const loc = [];
  if (q.kind === 'find') loc.push({ p: q.at, show: true, beam: true });
  else if (q.kind === 'open') for (const [deg, y] of q.spots) for (const [fx, fz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const a = deg * Math.PI / 180; loc.push({ p: [fx * Math.cos(a) * q.rx, y, fz * Math.sin(a) * q.rx], beam: true, tap: true });
  } else if (q.kind === 'listen') for (let j = 0; j < 8; j++) {
    const a = (j + 0.5) * Math.PI / 4; loc.push({ p: [Math.cos(a) * q.rs, 0.75, Math.sin(a) * q.rs], j, tap: true });
  }
  const out = [], [ci, cj] = cellOf(st.x, st.z), n = ownOnly ? 0 : 1;
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
    const mx = i & 1 ? -1 : 1, mz = j & 1 ? -1 : 1, own = i === ci && j === cj;
    for (const sp of loc) out.push({ ...sp, own, x: i * S + sp.p[0] * mx, y: sp.p[1], z: j * S + sp.p[2] * mz });
  }
  return out;
}

function drawSeals(f, list) {
  if (!sealVao || !st.started) return;
  const ug = R.glow.u, bob = Math.sin(performance.now() / 650) * 0.07;
  const draw = (vao, n, x, y, z, size) => {
    gl.bindVertexArray(vao); gl.uniform3f(ug.uOff, x - st.x, y - st.y, z - st.z); gl.uniform2f(ug.uMir, 1, 1);
    gl.uniform1f(ug.uSize, size); gl.drawArrays(gl.POINTS, 0, n);
  };
  if (st.got) draw(sealVao, sealN, st.got.x, st.got.y, st.got.z, 0.06); // the seal, on its way to you
  if (sealed()) return;
  const late = st.qs && st.qs.t > 45; // lost? after a while a column of light shows where it is
  for (const p of questSpots()) {
    if (p.show) draw(sealVao, sealN, p.x, p.y + bob, p.z, 0.06);
    if (late && p.beam && p.own) draw(beamVao, beamN, p.x, 0, p.z, 0.07);
  }
}

function inLake(x, z) {
  const [lx, lz] = local(x, z), ax = Math.abs(lx), az = Math.abs(lz);
  return Math.hypot(lx, lz) > RP + 0.25 && Math.min(ax, az) > 1.55 && Math.max(ax, az) < 11.4;
}

function questStep(dt) {
  const qs = st.qs; if (!qs) return;
  if (st.got) { // the seal flies to you, and then the fable
    const g = st.got; g.t = Math.min(1, g.t + dt / 1.7);
    const y = st.yaw + st.gyroYaw, e = ease(g.t);
    g.x = lerp(g.from[0], st.x + Math.sin(y) * 0.9, e); g.z = lerp(g.from[2], st.z - Math.cos(y) * 0.9, e); g.y = lerp(g.from[1], st.y - 0.05, e);
    if (g.t >= 1) { st.got = null; tellFable(); }
    return;
  }
  const q = quest(); if (!q || st.busy || !st.started) return;
  qs.t += dt;
  if (sealed()) return;
  const [lx, lz, i, j] = local(st.x, st.z), d = Math.hypot(lx, lz);
  if (q.kind === 'find') {
    for (const p of questSpots()) if (Math.hypot(p.x - st.x, p.z - st.z) < q.r) { found([p.x, p.y, p.z]); return; }
  } else if (q.kind === 'look') { // bend over the water: near the pool, looking down into it
    const yaw = st.yaw + st.gyroYaw, pitch = st.pitch + st.gyroPitch;
    let dd = yaw - Math.atan2(-lx, lz); dd -= Math.round(dd / TAU) * TAU;
    if (d > 2.5 && d < 8 && pitch < -0.33 && Math.abs(dd) < 0.8) qs.look += dt; else qs.look = Math.max(0, qs.look - dt);
    if (qs.look > 1.2) { found([i * S, q.at[1], j * S]); return; }
  } else if (q.kind === 'wait') { // under the oak, and nothing at all
    const still = !st.move && !keys.size && !pointers.size && performance.now() - st.lastInput > 800;
    if (d > q.near[0] && d < q.near[1] && still) qs.still += dt; else qs.still = 0;
    if (qs.still > 2.5) questLine(qs.still > q.secs * 0.6 ? 'Stay a little longer.' : 'Stay.');
    else if (qs.still === 0 && $('quest').dataset.t !== q.ask) questLine(q.ask);
    if (qs.still > q.secs) {
      const mx = i & 1 ? -1 : 1, mz = j & 1 ? -1 : 1;
      found([i * S + q.at[0] * mx, q.at[1], j * S + q.at[2] * mz]); return;
    }
  }
  // say again what is asked, now and then
  if ((qs.t > 45 && qs.hinted < 1) || (qs.t > 120 && qs.hinted < 2)) { qs.hinted++; questLine(q.ask, true); }
}

function questTap(p) {
  const q = quest(), qs = st.qs;
  if (q.kind === 'find') { walkTo(p.x, p.z); done('walk'); return; }
  if (q.kind === 'open') { music.chime(1); found([p.x, p.y, p.z]); return; }
  if (q.kind === 'listen') {
    qs.heard.add(p.j); music.chime(p.j % 5);
    showQuote([q.says[p.j], 'A talking stone']);
    if (qs.heard.size >= q.need) {
      const [i, j] = cellOf(p.x, p.z);
      setTimeout(() => { if (!sealed()) found([i * S + q.at[0], q.at[1], j * S + q.at[2]]); }, 3200);
    } else questLine(q.ask + ' ' + qs.heard.size + ' / ' + q.need);
  }
}

function found(p) {
  if (sealed() || st.got) return;
  st.seals.add(place().key); localStorage.setItem('wg.seals', JSON.stringify([...st.seals]));
  music.chime(2); setTimeout(() => music.chime(4), 420);
  st.got = { from: p.slice(), x: p[0], y: p[1], z: p[2], t: 0 };
  $('quest').classList.remove('on');
  captionK = -1;
}

function fill(text) {
  const byId = Object.fromEntries(works.map((w) => [w.id, w]));
  const top = Object.entries(st.ledger).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, 2)
    .map(([id, t]) => byId[id].title + ', ' + fmt(t)).join('; ');
  const total = Object.values(st.ledger).reduce((a, b) => a + b, 0);
  return text.replace('{top}', top || 'nothing yet, and it keeps that too')
    .replace('{given}', fmt(total)).replace('{monads}', st.visited.size).replace('{seals}', sealCount() >= N_SEALS ? 'all seven seals' : sealCount() + ' of seven seals');
}

function tellFable() {
  const q = quest(), n = sealCount();
  showCard(ROMAN[st.place], place().name, fill(q.fable),
    n >= N_SEALS ? 'All seven seals. The works here take you to the top of the garden.' : 'Seal ' + ROMAN[n - 1] + ' of ' + ROMAN[N_SEALS - 1] + '. The works here now take you deeper.');
}

function showCard(num, title, text, note, end) {
  $('f-num').textContent = num; $('f-title').textContent = title; $('f-text').textContent = text; $('f-note').textContent = note || '';
  $('f-path').hidden = !end;
  const fb = $('fable'); fb.hidden = false; requestAnimationFrame(() => fb.classList.add('on'));
}
function closeCard() { const fb = $('fable'); fb.classList.remove('on'); setTimeout(() => { fb.hidden = true; }, 700); }

function questLine(text, flash) {
  const el = $('quest'); el.textContent = text; el.dataset.t = text; el.classList.add('on');
  if (flash) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
}

// arriving in a place: its number, its name and one line, like the title of a chapter; then what it asks
let arriveTimer = 0;
function arrive() {
  const P = place(), q = quest();
  $('a-num').textContent = ROMAN[st.place]; $('a-name').textContent = P.name; $('a-line').textContent = q ? q.line : '';
  const a = $('arrive'); a.classList.add('on');
  clearTimeout(arriveTimer);
  arriveTimer = setTimeout(() => {
    a.classList.remove('on');
    if (!q) return;
    if (q.kind === 'end') setTimeout(() => showCard(ROMAN[st.place], P.name, fill(q.fable), '', true), 1200);
    else if (!sealed()) questLine(q.ask);
  }, 4200);
}

function sealedNote() {
  const q = quest(); if (!q) return;
  questLine(q.ask, true);
  const c = $('caption'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
}

/* ---------------------------------------------------------------- the UI */
let quoteTimer = 0;
function showQuote([text, src]) {
  const q = $('quote');
  q.innerHTML = '';
  const p = document.createElement('p'); p.textContent = text;
  const c = document.createElement('cite'); c.textContent = src;
  q.append(p, c); q.classList.add('on');
  clearTimeout(quoteTimer); quoteTimer = setTimeout(() => q.classList.remove('on'), 9000);
}

let captionK = -1;
function updateCaption() {
  const n = st.near, cap = $('caption'), lock = !sealed() && !place().last, b = $('c-enter');
  if (b.classList.contains('locked') !== lock) { b.classList.toggle('locked', lock); b.textContent = lock ? 'Sealed' : 'Enter ↓'; }
  const show = n && !st.busy && st.y < 3 && n.dh < 8.2 && n.clar > 0.7 && (!st.move || st.move.kind !== 'fly');
  if (!show) { if (captionK !== -1) hideCaption(); return; }
  if (captionK === n.k) return;
  captionK = n.k;
  const w = works[n.k];
  $('c-title').textContent = w.title;
  $('c-meta').textContent = [w.year, w.medium].filter(Boolean).join(' · ');
  cap.classList.add('on');
}
function hideCaption() { captionK = -1; $('caption').classList.remove('on'); }

function openPhoto() {
  const n = st.near; if (!n) return;
  const w = works[n.k];
  $('p-img').src = w.image; $('p-img').alt = w.title;
  $('p-title').textContent = w.title;
  $('p-meta').textContent = [w.year, w.medium].filter(Boolean).join(' · ');
  $('p-desc').textContent = w.description;
  $('photo').hidden = false;
}

function openInfo() {
  const rows = Object.entries(st.ledger).sort((a, b) => b[1] - a[1]).slice(0, 17);
  const byId = Object.fromEntries(works.map((w) => [w.id, w]));
  const ol = $('ledger'); ol.innerHTML = '';
  const total = rows.reduce((s, r) => s + r[1], 0);
  for (const [id, t] of rows) {
    if (!byId[id]) continue;
    const li = document.createElement('li');
    const name = document.createElement('span'); name.textContent = byId[id].title;
    const v = document.createElement('span'); v.textContent = fmt(t);
    li.append(name, v); ol.append(li);
  }
  if (!rows.length) { const li = document.createElement('li'); li.textContent = 'Nothing yet. Walk up to a work.'; ol.append(li); }
  $('l-total').textContent = fmt(total);
  $('l-monads').textContent = st.visited.size;
  $('l-deep').textContent = st.deepest;
  $('l-seals').textContent = sealCount() + ' / ' + N_SEALS;
  $('info').hidden = false;
}
const fmt = (s) => (s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min ' + String(Math.round(s % 60)).padStart(2, '0') + ' s');

function save() {
  localStorage.setItem('wg.ledger', JSON.stringify(st.ledger));
  localStorage.setItem('wg.visited', JSON.stringify([...st.visited].slice(-2000)));
}

/* ------------------------------------------------------------ the input */
const pointers = new Map();
let press = null, holdWalk = false;
function input() { st.lastInput = performance.now(); if (st.idle) { st.idle = false; st.move = null; } }

canvas.addEventListener('pointerdown', (e) => {
  if (!st.started) return;
  input(); canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  st.vyaw = 0; st.vpitch = 0;
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  input();
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (press && press.id === e.pointerId) press.moved += Math.abs(dx) + Math.abs(dy);
  if (press && press.moved < 6 && !holdWalk) return;
  if (st.busy || (st.move && st.move.kind === 'fly')) return;
  if (st.move && st.move.kind === 'walk' && press && press.moved > 12) st.move = null;
  if (press && press.moved > 60 && hinted.walk) done('look');
  const k = (MOBILE ? 0.0052 : 0.0034) * (FOV / 1.2);
  st.yaw -= dx * k; st.pitch = clamp(st.pitch + dy * k, -1.2, 1.1);
  st.vyaw = -dx * k / 0.016; st.vpitch = dy * k / 0.016;
});
function release(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (press && press.id === e.pointerId) {
    const dt = performance.now() - press.t;
    if (!holdWalk && press.moved < 10 && dt < 350) tap(e.clientX, e.clientY);
    press = null;
  }
  holdWalk = false;
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

const keys = new Set();
addEventListener('keydown', (e) => {
  if (!st.started || e.target.tagName === 'INPUT') return;
  keys.add(e.key.toLowerCase()); input();
  if (e.key === 'Escape') { $('photo').hidden = true; $('info').hidden = true; }
  if (e.key === 'Enter' && $('caption').classList.contains('on')) dive();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

let lastFrame;
function tap(sx, sy) {
  if (st.busy) return;
  const f = lastFrame; if (!f) return;
  // a thing the place asks you to find, knock on or listen to?
  const q = quest();
  if (q && !sealed() && !st.got && ['find', 'open', 'listen'].includes(q.kind)) {
    let best = null;
    for (const p of questSpots()) {
      if (!p.tap && !p.show) continue;
      const pr = project(f, p.x - st.x, p.y - st.y, p.z - st.z); if (!pr || pr.d > (q.kind === 'find' ? 16 : 11)) continue;
      const r = Math.max(34, 0.9 * f.focal / st.dpr / pr.d), d = Math.hypot(pr.x - sx, pr.y - sy);
      if (d < r && (!best || d / r < best.s)) best = { p, s: d / r };
    }
    if (best) { questTap(best.p); return; }
  }
  // a work?
  let best = null;
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) for (let si = 0; si < slots.length; si++) {
    const [ci, cj] = cellOf(st.x, st.z), i = ci + di, j = cj + dj, t = slotAt(i, j, slots[si]);
    const p = project(f, t.x - st.x, t.y - st.y, t.z - st.z); if (!p) continue;
    const r = Math.max(22, 1.5 * t.s * f.focal / st.dpr / p.d);
    // (Dec 16 — Vadim: after the jump another work was shown): the work whose centre is nearest the tap for its
    // size on the screen, not the nearest work in depth — a near work's wide reach used to take taps meant for one
    // further off
    const d = Math.hypot(p.x - sx, p.y - sy), score = d / r;
    if (d < r && (!best || score < best.score)) best = { t, score };
  }
  if (best) { viewWork(best.t); return; }
  // the ground: where the ray meets the folded floor
  const nx = (sx / innerWidth * 2 - 1) * f.tan * f.aspect, ny = (1 - sy / innerHeight * 2) * f.tan;
  const v = f.view; // camera to world: the transpose
  const dx = v[0] * nx + v[1] * ny - v[2], dy = v[4] * nx + v[5] * ny - v[6], dz = v[8] * nx + v[9] * ny - v[10];
  const s = Math.hypot(dx, dz), b = f.bend, h = st.y;
  let t = -1;
  if (Math.abs(b) < 1e-6) { if (dy < 0) t = -h / dy; }
  else {
    const A = b * s * s, disc = dy * dy + 4 * A * h;
    if (disc >= 0) {
      const r1 = (dy + Math.sqrt(disc)) / (2 * A), r2 = (dy - Math.sqrt(disc)) / (2 * A);
      t = [r1, r2].filter((x) => x > 0).sort((a, c) => a - c)[0] ?? -1;
    }
  }
  if (t <= 0 || t * s > 70) return;
  let tx = st.x + dx * t, tz = st.z + dz * t;
  // the lake: touch it, and it tells you what it knows
  if (q && q.kind === 'touch' && !sealed() && !st.got && inLake(tx, tz) && t * s < 16) { ripple(sx, sy); music.chime(3); found([tx, 0.3, tz]); return; }
  // a tap on the pool, or on a wall: go to the nearest place you can stand
  for (let k = 0; k < 20 && blocked(tx, tz); k++) { tx = lerp(tx, st.x, 0.15); tz = lerp(tz, st.z, 0.15); }
  ripple(sx, sy);
  walkTo(tx, tz);
  done('walk');
}

function ripple(x, y) {
  const r = document.createElement('i'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px';
  document.body.append(r); setTimeout(() => r.remove(), 900);
}

function enableGyro() {
  const on = () => {
    st.gyro = { base: null };
    addEventListener('deviceorientation', (e) => {
      if (!st.gyro || e.alpha == null) return;
      if (!st.gyro.base) st.gyro.base = { a: e.alpha, b: e.beta };
      let da = e.alpha - st.gyro.base.a; da -= Math.round(da / 360) * 360;
      st.gyroYaw = -da * Math.PI / 180;
      st.gyroPitch = clamp((e.beta - st.gyro.base.b) * Math.PI / 180, -0.9, 0.9);
    });
    $('gyro').classList.add('on');
  };
  if (st.gyro) { st.gyro = null; st.yaw += st.gyroYaw; st.pitch += st.gyroPitch; st.gyroYaw = 0; st.gyroPitch = 0; $('gyro').classList.remove('on'); return; }
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
    DeviceOrientationEvent.requestPermission().then((r) => r === 'granted' && on()).catch(() => {});
  } else on();
}

/* --------------------------------------------------------------- the loop */
let last = performance.now(), tourNext = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (st.started) {
    // walking: hold, keys
    if (press && !holdWalk && press.moved < 10 && now - press.t > 380 && !st.busy) { holdWalk = true; st.move = null; done('walk'); }
    let fwd = 0, side = 0;
    if (holdWalk) fwd = 1;
    if (keys.has('w') || keys.has('arrowup')) fwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
    if (keys.has('a')) side -= 1;
    if (keys.has('d')) side += 1;
    if (keys.has('arrowleft')) st.yaw -= 1.6 * dt;
    if (keys.has('arrowright')) st.yaw += 1.6 * dt;
    if ((fwd || side) && !st.busy) {
      if (st.move && st.move.kind === 'walk') st.move = null;
      const y = st.yaw + st.gyroYaw, l = Math.hypot(fwd, side);
      tryMove((Math.sin(y) * fwd + Math.cos(y) * side) / l * SPEED * dt, (-Math.cos(y) * fwd + Math.sin(y) * side) / l * SPEED * dt);
    }
    // the look keeps a little momentum
    if (!pointers.size && !st.move) {
      st.yaw += st.vyaw * dt; st.pitch = clamp(st.pitch + st.vpitch * dt, -1.2, 1.1);
      const k = Math.pow(0.02, dt); st.vyaw *= k; st.vpitch *= k;
    }
    updateMove(dt);
    questStep(dt);
    // idle: the garden walks you
    if (!st.idle && now - st.lastInput > 28000 && !st.busy && !st.move) { st.idle = true; tourNext = 0; }
    if (st.idle && !st.move && !st.busy && now > tourNext) {
      const [ci, cj] = cellOf(st.x, st.z), h = hash2(ci, cj, Math.floor(now / 1000)), a = Math.floor(h * 5);
      const [di, dj] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][a];
      const t = slotTarget(ci + di, cj + dj, Math.floor(hash2(cj, ci, Math.floor(now / 1000) + 7) * slots.length));
      if (t) viewWork(t, () => { tourNext = performance.now() + 9000; });
      tourNext = Infinity;
    }
    // which monad you are in
    const [i, j] = cellOf(st.x, st.z), key = st.depth + ':' + i + ':' + j;
    if (key !== st.cellKey) {
      const first = !st.cellKey; st.cellKey = key; st.visited.add(key);
      // (Dec 17, Vadim: "nobody will read text": no quotes on the way)
    }
  }
  lastFrame = render(now, dt);
  if (engr) {
    if (st.eng.a > 0.002) engr.capture(canvas); // the frame just drawn, before the browser clears it
    engr.draw(st.eng.a, st.eng.form, st.eng.swell, now / 1000, '#f3ecd9');
  }
  if (st.started) { updateCaption(); trail.step(dt, st.x, st.z, st.depth); }
  // keep the frame rate: fewer points when it is slow, more when there is room
  stats.acc += dt; stats.n++;
  if (stats.acc > 1.2) {
    const avg = stats.acc / stats.n; stats.acc = 0; stats.n = 0;
    if (avg > 0.024 && st.q > 0.28) st.q *= 0.85;
    else if (avg < 0.0145 && st.q < 1) st.q = Math.min(1, st.q * 1.07);
    if (st.q <= 0.3 && st.dpr > 1) { st.dpr = 1; resize(); }
    if (++stats.t % 8 === 0) save();
  }
}

/* --------------------------------------------------------------- start */
function fallback(msg) {
  document.body.classList.add('flat');
  const m = $('medal'); m.style.left = m.style.top = m.style.width = ''; $('flat').prepend(m);
  const list = $('flatlist');
  PLACES.forEach((P, p) => {
    const ks = places.own[p] || []; if (!ks.length) return;
    const h = document.createElement('h2'), sub = document.createElement('span');
    h.textContent = P.name; sub.textContent = ROMAN[p] + (QUEST[P.key] ? ' · ' + QUEST[P.key].line : ''); h.append(sub); list.append(h);
    if (P.last) return;
    for (const k of ks) {
      const w = works[k], fig = document.createElement('figure');
      const img = document.createElement('img'); img.src = w.image; img.alt = w.title; img.loading = 'lazy';
      const cap = document.createElement('figcaption'); cap.textContent = w.title + (w.year ? ', ' + w.year : '');
      fig.append(img, cap); list.append(fig);
    }
  });
  $('flatnote').textContent = msg;
}

async function boot() {
  try { works = await loadWorks(); } catch (e) { works = []; }
  places = placeIndex(works);
  try {
    R = new Renderer(canvas); gl = R.gl;
    engr = new Engraving($('plate'));
  } catch (e) {
    fallback('This garden needs WebGL 2, which this browser does not offer. Here are the works.');
    return;
  }
  resize(); addEventListener('resize', resize);
  buildSeal();
  setDepth(0);
  st.y = 46; st.pitch = -1.5; st.yaw = -0.6; st.z = 13.5;
  requestAnimationFrame(frame);
  const prog = $('progress');
  let done = 0;
  await Promise.all(works.map(async (w, k) => {
    try {
      const pts = await loadWorkPoints(w, GOLD);
      workClouds[k] = { ...R.cloudVao(R.work, pts.pos, pts.col), n: pts.n };
    } catch (e) { workClouds[k] = null; }
    done++; prog.style.width = (done / works.length * 100) + '%';
  }));
  $('enter').disabled = false; document.body.classList.add('ready');
}

$('enter').addEventListener('click', () => {
  try { music.start(); music.setElement(el()); } catch (e) { /* the garden is silent here */ }
  $('intro').classList.add('gone');
  setTimeout(() => { $('intro').hidden = true; }, 1400);
  // the mark leaves the threshold and stays at the top, a medallion
  const m = $('medal'); m.style.left = m.style.top = m.style.width = ''; m.classList.add('top');
  st.started = true; st.lastInput = performance.now();
  trail.t = 0;
  arrive();
  crane(() => { setTimeout(() => hint('walk'), 900); });
});

/* ------------------------------------------------- the hints, one at a time */
// (Dec 17, Vadim: not all at once. First how to walk; only after that, how to look around)
const HINTS = { walk: MOBILE ? 'Tap the ground to walk' : 'Click the ground to walk', look: 'Drag to look around' };
const hinted = { walk: false, look: false };
let hintNow = null, hintTimer = 0;
function hint(which) {
  const el = $('hint');
  clearTimeout(hintTimer);
  if (!which) { el.classList.remove('on'); hintNow = null; return; }
  if (hinted[which]) return;
  hintNow = which; el.textContent = HINTS[which]; el.classList.add('on');
  hintTimer = setTimeout(() => done(which), 16000);
}
function done(which) {
  if (hinted[which]) return;
  hinted[which] = true;
  if (hintNow === which) { $('hint').classList.remove('on'); hintNow = null; }
  if (which === 'walk') setTimeout(() => hint('look'), 2600);
}

/* ------------------------------------------------- the medallion */
function placeMedal() {
  const m = $('medal'); if (m.classList.contains('top') || document.body.classList.contains('flat')) return;
  // the mark is centred by the page itself (see #medal in index.html); nothing to measure
  m.style.left = m.style.top = m.style.width = '';
}
placeMedal(); addEventListener('resize', placeMedal);
if (document.fonts) document.fonts.ready.then(placeMedal);
setTimeout(() => document.body.classList.add('drawn'), 2900);
$('medal').addEventListener('click', () => { if ($('medal').classList.contains('top')) openInfo(); });

/* ------------------------------------------------- the way out: your path from above */
function openTrail(e) {
  if (!st.started || !trail.t) return;
  e.preventDefault();
  hideCaption(); hint(null);
  const sec = $('trail'); sec.hidden = false;
  $('t-sum').textContent = trail.summary(works);
  requestAnimationFrame(() => {
    sec.classList.add('on');
    trail.draw($('trailc'), works, S, '#f3ecd9', getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffe08a');
  });
}
$('leave').addEventListener('click', openTrail);
$('t-back').addEventListener('click', () => { const sec = $('trail'); sec.classList.remove('on'); setTimeout(() => { sec.hidden = true; }, 600); });
$('sound').addEventListener('click', () => { const m = !$('sound').classList.toggle('off'); music.setMuted(!m); });
$('gyro').addEventListener('click', enableGyro);
$('ascend').addEventListener('click', ascend);
$('fable').addEventListener('click', (e) => { if (e.target.id === 'f-path') { closeCard(); openTrail({ preventDefault() {} }); } else closeCard(); });
$('l-reset').addEventListener('click', () => { st.seals.clear(); localStorage.removeItem('wg.seals'); $('l-seals').textContent = '0 / ' + N_SEALS; captionK = -1; if (!sealed()) questLine(quest().ask); });
$('c-enter').addEventListener('click', dive);
$('c-photo').addEventListener('click', openPhoto);
$('c-title').addEventListener('click', openPhoto);
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { b.closest('.sheet').hidden = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if (!('DeviceOrientationEvent' in window) || !MOBILE) $('gyro').hidden = true;

boot();
