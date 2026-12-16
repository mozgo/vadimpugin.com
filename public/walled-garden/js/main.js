// The Walled Garden: an endless garden of monads.
// The garden is one walled cell repeated by reflection without end. Over the pool of every cell
// floats one of the works, a cloud of points that is confused from far away and distinct up close.
// Enter a work and you are in the garden inside it, one phase further round the five phases.

import { Renderer } from './render.js';
import { buildCell, S, WALL_H, BASIN, WORK_Y } from './garden.js';
import { ELEMENTS, elementAt } from './elements.js';
import { loadWorks, loadWorkPoints } from './works.js';
import { Music } from './audio.js';
import { clamp, lerp, smooth, ease, easeOut, hexf, mix3, perspective, viewRot, hash2 } from './util.js';

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const EYE = 1.65, SPEED = 2.4, VIEW = 4.6, FOV = 1.2;
const LOD = [1, 0.42, 0.18, 0.085, 0.045];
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
  depth: 0, shift: 0, stack: [],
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
};
let R, gl, works = [], workClouds = [], cells = new Map(), music = new Music();

/* --------------------------------------------------------- the garden's laws */
const N = () => works.length;
function workIndex(i, j, depth = st.depth, shift = st.shift) {
  const n = N(); return ((((i * 5 + j * 3 + depth * 7 + shift) % n) + n) % n);
}
const cellOf = (x, z) => [Math.round(x / S), Math.round(z / S)];
function local(x, z) { const [i, j] = cellOf(x, z); return [x - i * S, z - j * S, i, j]; }
function blocked(x, z) {
  const [lx, lz] = local(x, z), ax = Math.abs(lx), az = Math.abs(lz);
  if ((ax > 11.3 && az > 1.1) || (az > 11.3 && ax > 1.1)) return true;
  return Math.hypot(lx, lz) < BASIN + 0.25;
}
function tryMove(dx, dz) {
  const nx = st.x + dx, nz = st.z + dz;
  if (!blocked(nx, nz)) { st.x = nx; st.z = nz; return true; }
  if (!blocked(nx, st.z)) { st.x = nx; return true; }
  if (!blocked(st.x, nz)) { st.z = nz; return true; }
  return false;
}

function el() { return elementAt(st.depth); }

function cellGeometry(e) {
  if (cells.has(e.key)) return cells.get(e.key);
  const c = buildCell(e, 7919 + ELEMENTS.indexOf(e) * 104729);
  const g = {
    solid: R.cloudVao(R.solid, c.solid.pos, c.solid.col), ns: c.solid.n,
    glow: R.cloudVao(R.glow, c.glow.pos, c.glow.col), ng: c.glow.n,
    eyes: R.eyeVao(c.eyes), ne: c.eyes.n,
  };
  cells.set(e.key, g);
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
  return {
    e, yaw, pitch, view, aspect, tan,
    proj: perspective(FOV, aspect, 0.05, 400),
    rot3: new Float32Array([view[0], view[4], view[8], view[1], view[5], view[9], view[2], view[6], view[10]]),
    time: (Date.now() / 1000) % 3600,
    bend: st.bend, focal: Hh / (2 * tan), fogD: (e.key === 'water' ? 1 / 64 : 1 / 68) * 1,
    fog: hexf(e.sky).map((v) => v * st.dim), sky: hexf(e.sky).map((v) => v * st.dim), accent: hexf(e.accent),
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
  const q = st.q, base = 0.085;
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
    const k = workIndex(c.i, c.j), cl = workClouds[k];
    if (!cl || !cl.vao) continue;
    const dh = Math.hypot(c.ox, c.oz);
    const clar = smooth(16, 4.8, dh) * st.dim;
    const key = st.depth + ':' + c.i + ':' + c.j;
    const target = Math.atan2(-c.ox, -c.oz);
    let yw = st.workYaw.has(key) ? st.workYaw.get(key) : target;
    let dy = target - yw; dy -= Math.round(dy / TAU) * TAU;
    yw += dy * Math.min(1, dt * 0.9);
    st.workYaw.set(key, yw);
    const burst = st.burst.key === key ? st.burst.v : 0;
    gl.uniform3f(uw.uCenter, c.ox, WORK_Y - st.y, c.oz);
    gl.uniform1f(uw.uYaw, yw); gl.uniform1f(uw.uClar, clar); gl.uniform1f(uw.uBurst, burst);
    // up close every point of the photo is drawn, fine and sharp; further off, fewer and larger
    const frac = clamp(Math.pow(7.5 / Math.max(dh, 0.1), 2) * (0.55 + q * 0.5), 0.05, 1);
    gl.uniform1f(uw.uSize, works[k].cut ? 0.019 : 0.017);
    gl.uniform1f(uw.uScale, 1 / Math.sqrt(frac));
    gl.bindVertexArray(cl.vao);
    gl.drawArrays(gl.POINTS, 0, Math.floor(cl.n * frac));
    // the attention it is given, and the bell when it comes into focus
    const old = st.clarOld.get(key) || 0;
    if (clar > 0.86 && old <= 0.86 && st.started) music.chime(k % 5);
    st.clarOld.set(key, clar);
    if (clar > 0.6) st.ledger[works[k].id] = (st.ledger[works[k].id] || 0) + dt;
    clarMax = Math.max(clarMax, clar);
    if (dh < bestD) { bestD = dh; near = { k, key, c, dh, clar }; }
  }
  st.near = near;
  // the light points, added on top
  gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  R.common(R.glow, f);
  const ug = R.glow.u;
  gl.uniform1f(ug.uDim, st.dim); gl.uniform1i(ug.uMotion, ['sway', 'rise', 'still', 'glint', 'flow'].indexOf(e.motion));
  gl.uniform1f(ug.uJetH, 1.0);
  gl.bindVertexArray(g.glow.vao);
  for (const c of list) {
    if (c.r > 2) continue;
    const frac = c.r === 0 ? 1 : c.r === 1 ? 0.6 : 0.3;
    gl.uniform3f(ug.uOff, c.ox, -st.y, c.oz);
    gl.uniform2f(ug.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
    gl.uniform1f(ug.uSize, 0.075 / Math.sqrt(frac));
    gl.drawArrays(gl.POINTS, 0, Math.floor(g.ng * frac));
  }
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

function viewWork(i, j, then) {
  const cx = i * S, cz = j * S;
  let dx = st.x - cx, dz = st.z - cz, d = Math.hypot(dx, dz);
  if (d < 0.5) { dx = 0; dz = 1; d = 1; }
  // stand on the round point, on the side you came from, snapped to the nearest alley
  const a = Math.atan2(dz, dx), snap = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
  const aa = lerp(a, snap, 0.6);
  const x = cx + Math.cos(aa) * VIEW, z = cz + Math.sin(aa) * VIEW;
  const yaw = Math.atan2(cx - x, -(cz - z));
  const pitch = Math.atan2(WORK_Y - EYE, VIEW) * 0.9;
  flyTo(x, z, yaw, pitch, { done: then });
}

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
    const s = Math.min(d, SPEED * 1.25 * dt);
    if (!tryMove(dx / d * s, dz / d * s)) { if ((m.stuck += dt) > 0.6) st.move = null; } else m.stuck = 0;
  }
}

/* ---------------------------------------------------------- the descent */
function setDepth(d, shift) {
  st.depth = d; st.shift = shift;
  const e = el();
  cellGeometry(e);
  st.bend = e.bend;
  st.workYaw.clear(); st.clarOld.clear();
  document.documentElement.style.setProperty('--accent', e.accent);
  $('depth').textContent = (d === 0 ? 'Surface' : 'Depth ' + d) + ' · ' + e.han + ' ' + e.name + ' · ' + e.realm;
  $('ascend').hidden = d === 0;
  music.setElement(e);
  if (d > st.deepest) { st.deepest = d; localStorage.setItem('wg.deepest', d); }
}

function crane(done) {
  st.x = 0; st.z = 7.5; st.y = 46; st.yaw = 0; st.pitch = -1.5;
  st.move = { kind: 'fly', from: { x: 0, y: 46, z: 7.5 + 6, yaw: -0.6, pitch: -1.52 }, to: { x: 0, y: EYE, z: 7.5, yaw: 0, pitch: -0.04 }, t: 0, dur: REDUCED ? 2 : 6.5, arc: 0, done };
}

function flash(on, ms) {
  const fl = $('flash'); fl.style.transition = 'opacity ' + ms + 'ms ease'; fl.style.opacity = on ? (REDUCED ? 0.6 : 1) : 0;
}

async function dive() {
  const n = st.near; if (!n || st.busy) return;
  st.busy = true; hideCaption(); music.whoosh(false);
  const enteredK = n.k;
  st.stack.push({ depth: st.depth, shift: st.shift, x: st.x, z: st.z, yaw: st.yaw, pitch: st.pitch, i: n.c.i, j: n.c.j, k: enteredK });
  st.burst.key = n.key;
  const [yw, pt] = lookAtPoint(n.c.i * S, WORK_Y, n.c.j * S);
  const fx = st.x, fz = st.z, dur = REDUCED ? 1.2 : 2.4, t0 = performance.now();
  await new Promise((res) => {
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / 1000 / dur), e = ease(t);
      st.x = lerp(fx, n.c.i * S, e * 0.85); st.z = lerp(fz, n.c.j * S, e * 0.85);
      st.y = lerp(EYE, WORK_Y, e); st.yaw = angleTo(st.yaw, yw); st.pitch = lerp(pt, 0, e);
      st.burst.v = Math.pow(t, 2.2);
      if (t > 0.55 && !step.f) { step.f = 1; flash(true, dur * 450); }
      if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  st.burst.key = '';
  // inside the work: the next phase, and the work you entered is the work of the first cell
  const d = st.depth + 1, n0 = N();
  const shift = (((enteredK - d * 7) % n0) + n0) % n0;
  setDepth(d, shift);
  st.dim = 0.25;
  crane(() => { st.busy = false; });
  flash(false, 1600);
  fadeDim(1, 2500);
  showQuote(QUOTES[4]);
  save();
}

async function ascend() {
  if (!st.stack.length || st.busy) return;
  st.busy = true; hideCaption(); music.whoosh(true);
  flash(true, 700);
  await wait(750);
  const s = st.stack.pop();
  setDepth(s.depth, s.shift);
  // you come out of the work you entered, with its points still flying home
  st.x = s.i * S + (s.x - s.i * S) * 0.25; st.z = s.j * S + (s.z - s.j * S) * 0.25; st.y = WORK_Y;
  const key = st.depth + ':' + s.i + ':' + s.j;
  st.burst.key = key; st.burst.v = 1;
  flash(false, 1400);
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
  const n = st.near, cap = $('caption');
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
  // a work?
  let best = null;
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
    const [ci, cj] = cellOf(st.x, st.z), i = ci + di, j = cj + dj;
    const p = project(f, i * S - st.x, WORK_Y - st.y, j * S - st.z); if (!p) continue;
    const r = Math.max(28, 1.5 * f.focal / st.dpr / p.d);
    // (Dec 16 — Vadim: after the jump another work was shown): the work whose centre is nearest the tap for its
    // size on the screen, not the nearest work in depth — a near work's wide reach used to take taps meant for one
    // further off
    const d = Math.hypot(p.x - sx, p.y - sy), score = d / r;
    if (d < r && (!best || score < best.score)) best = { i, j, score };
  }
  if (best) { viewWork(best.i, best.j); return; }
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
  // a tap on the pool, or on a wall: go to the nearest place you can stand
  for (let k = 0; k < 20 && blocked(tx, tz); k++) { tx = lerp(tx, st.x, 0.15); tz = lerp(tz, st.z, 0.15); }
  ripple(sx, sy);
  walkTo(tx, tz);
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
    if (press && !holdWalk && press.moved < 10 && now - press.t > 380 && !st.busy) { holdWalk = true; st.move = null; }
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
    // idle: the garden walks you
    if (!st.idle && now - st.lastInput > 28000 && !st.busy && !st.move) { st.idle = true; tourNext = 0; }
    if (st.idle && !st.move && !st.busy && now > tourNext) {
      const [ci, cj] = cellOf(st.x, st.z), a = Math.floor(hash2(ci, cj, Math.floor(now / 1000)) * 4);
      const [di, dj] = [[1, 0], [-1, 0], [0, 1], [0, -1]][a];
      viewWork(ci + di, cj + dj, () => { tourNext = performance.now() + 9000; });
      tourNext = Infinity;
    }
    // which monad you are in
    const [i, j] = cellOf(st.x, st.z), key = st.depth + ':' + i + ':' + j;
    if (key !== st.cellKey) {
      const first = !st.cellKey; st.cellKey = key; st.visited.add(key);
      if (!first && !st.busy) showQuote(QUOTES[Math.floor(hash2(i, j, st.depth + 11) * QUOTES.length)]);
    }
  }
  lastFrame = render(now, dt);
  if (st.started) updateCaption();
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
  const list = $('flatlist');
  for (const w of works) {
    const fig = document.createElement('figure');
    const img = document.createElement('img'); img.src = w.image; img.alt = w.title; img.loading = 'lazy';
    const cap = document.createElement('figcaption'); cap.textContent = w.title + (w.year ? ', ' + w.year : '');
    fig.append(img, cap); list.append(fig);
  }
  $('flatnote').textContent = msg;
}

async function boot() {
  try { works = await loadWorks(); } catch (e) { works = []; }
  try {
    R = new Renderer(canvas); gl = R.gl;
  } catch (e) {
    fallback('This garden needs WebGL 2, which this browser does not offer. Here are the works.');
    return;
  }
  resize(); addEventListener('resize', resize);
  setDepth(0, 0);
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
  $('enter').disabled = false; $('enter').textContent = 'Enter the garden';
}

$('enter').addEventListener('click', () => {
  try { music.start(); music.setElement(el()); } catch (e) { /* the garden is silent here */ }
  $('intro').classList.add('gone');
  setTimeout(() => { $('intro').hidden = true; }, 1400);
  st.started = true; st.lastInput = performance.now();
  crane(() => { showQuote(QUOTES[4]); setTimeout(() => $('hint').classList.add('on'), 1500); setTimeout(() => $('hint').classList.remove('on'), 9000); });
});
$('sound').addEventListener('click', () => { const m = !$('sound').classList.toggle('off'); music.setMuted(!m); });
$('gyro').addEventListener('click', enableGyro);
$('infob').addEventListener('click', openInfo);
$('ascend').addEventListener('click', ascend);
$('c-enter').addEventListener('click', dive);
$('c-photo').addEventListener('click', openPhoto);
$('c-title').addEventListener('click', openPhoto);
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { b.closest('.sheet').hidden = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if (!('DeviceOrientationEvent' in window) || !MOBILE) $('gyro').hidden = true;

boot();
