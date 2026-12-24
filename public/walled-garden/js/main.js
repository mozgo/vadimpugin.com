// The Walled Garden: an endless garden of monads.
// The garden is one walled cell repeated by reflection without end. Over the pool of every cell
// floats one of the works, a cloud of points that is confused from far away and distinct up close.
// (Dec 22, Vadim: no jumping or flying from zone to zone, "we walk"; and "we always start in the
// alley") The places of the garden lie one after another along the way in (see places.js): you
// start in the Alley of Mascarons and walk forward, through the gate of each cell into the next
// place, the Fountain, the Court of Cartouches, ... up to the Holy Cloud, the last. Each gate
// forward opens once the seal of the place you are in is found.

import { Renderer } from './render.js';
import { buildCell, obstructed, S, WALL_H, BASIN, RP } from './garden.js';
import { ELEMENTS } from './elements.js';
import { PLACES, QUEST, placeIndex, slotsOf, ROMAN } from './places.js';
import { loadWorks, loadWorkPoints } from './works.js';
import { Music } from './audio.js';
import { clamp, lerp, smooth, ease, hexf, mix3, perspective, viewRot, hash2 } from './util.js';
import { Trail } from './trail.js';
import { visitSky, lightAt } from './daylight.js';

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
// (Dec 24, Vadim: "at the start, show the symmetrical perspective of the garden") you stand on the axis at
// the head of the alley, and look straight down it, a little wider than when you walk
const START = 22, FOV_START = 1.45;
const EYE = 1.65, SPEED = 2.4, VIEW = 4.6, FOV = 1.2;
// (Dec 22, Vadim: more detail, more points) the cells round yours are drawn fuller than before
const LOD = [1, 0.6, 0.3, 0.14, 0.07];
const MOBILE = matchMedia('(pointer: coarse)').matches;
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
  depth: 0, place: -1, first: -1,
  x: 0, y: EYE, z: START, yaw: 0, pitch: 0, fov: FOV, // the walker
  vyaw: 0, vpitch: 0,
  gyro: null, gyroYaw: 0, gyroPitch: 0,
  move: null,     // a scripted movement: walk along waypoints, then turn to look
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
  alleyEnd: false, // this visit: the empty niche is found, and the alley ends ahead
  vx: 0, vz: 0, dodge: 0, // the way you have on you (a glide keeps it a little after you stop)
};
let R, gl, works = [], workClouds = [], cells = new Map(), music = new Music();
let places = { own: [[]] };
const sky = visitSky(), trail = new Trail();
// the works that look back: those with eyes, lenses or mirrors. Far off they keep to their own alley;
// come near and they slowly turn to follow you (Dec 17, Vadim: the garden watches the viewer)
const WATCHERS = new Set(['the-gatekeeper', 'watch-bird', 'supreme-misleader', 'profiling', 'attachment', 'baroque-opera']);

/* --------------------------------------------------------- the garden's laws */
// the places, one row of cells each, along the way in (towards -z): the alley is your row and every
// row behind you; past the alley's last row comes the Fountain, then the Court of Cartouches, and so on.
// (Dec 23, Vadim: "the first level along the alley, endless") the alley has no end you can see: as long
// as its empty niche is not found, it keeps five rows ahead of you, out beyond the haze, so the next
// place never comes into sight. Find the niche and it stops growing: its end, the gate to the Fountain,
// comes out of the haze ahead as you walk on. Nothing moves under you; the rows were never seen.
let alleyLen = 0;
const ALLEY_AHEAD = 5, ALLEY_LAST = 3;
const placeAtJ = (j) => (j >= -alleyLen ? 0 : Math.min(-j - alleyLen, PLACES.length - 1));
function growAlley() { if (!st.alleyEnd) alleyLen = Math.max(alleyLen, ALLEY_AHEAD - Math.round(st.z / S)); }
// the first place whose seal is not yet found: you can walk that far and no further
let unlocked = 0;
function relock() {
  unlocked = PLACES.length - 1;
  for (let p = 0; p < PLACES.length; p++) { const q = QUEST[PLACES[p].key]; if (q && q.kind !== 'end' && !st.seals.has(PLACES[p].key)) { unlocked = p; break; } }
}
const open = (p) => p <= Math.max(unlocked, st.place);
// the works of a place stand in its slots; neighbouring cells hang them in another order
const slotCache = [];
const slotsFor = (p) => (slotCache[p] ||= slotsOf(p, works.length));
function slotWork(i, j, sl, p = placeAtJ(j)) {
  const own = places.own[p] && places.own[p].length ? places.own[p] : works.map((w, k) => k);
  const shift = PLACES[p].works === 'all' ? 0 : Math.abs(i) + j * 2; // the same to the left and to the right of the axis
  const n = own.length; return own[(((sl.w + shift) % n) + n) % n];
}
// a slot of cell (i, j) in the world: the cell is a reflection of its neighbour, and so is the slot
function slotAt(i, j, sl) {
  const mx = i & 1 ? -1 : 1, mz = j & 1 ? -1 : 1;
  return { x: i * S + sl.x * mx, z: j * S + sl.z * mz, y: sl.y, s: sl.s, face: sl.face && [sl.face[0] * mx, sl.face[1] * mz] };
}
const cellOf = (x, z) => [Math.round(x / S), Math.round(z / S)];
function local(x, z) { const [i, j] = cellOf(x, z); return [x - i * S, z - j * S, i, j]; }
const placeAt = (x, z) => placeAtJ(cellOf(x, z)[1]);
function blocked(x, z) {
  const [lx, lz, , j] = local(x, z), ax = Math.abs(lx), az = Math.abs(lz), p = placeAtJ(j);
  if (!open(p)) return true; // the gate forward is shut until the seal is found
  const obstacles = geo(p).obstacles;
  if (!(obstacles && obstacles.open) && ((ax > 11.3 && az > 1.1) || (az > 11.3 && ax > 1.1))) return true;
  if (obstacles && obstacles.basin && Math.hypot(lx, lz) < obstacles.basin + 0.25) return true;
  return obstructed(obstacles, lx, lz);
}
function tryMove(dx, dz) {
  const nx = st.x + dx, nz = st.z + dz;
  if (!blocked(nx, nz)) { st.x = nx; st.z = nz; return true; }
  // slide along a wall, but only if that is a move at all (a walk that is stopped dead must know it)
  if (Math.abs(dx) > 1e-4 && !blocked(nx, st.z)) { st.x = nx; return true; }
  if (Math.abs(dz) > 1e-4 && !blocked(st.x, nz)) { st.z = nz; return true; }
  return false;
}

// (Dec 23, Vadim: "each time a little different") every place has its own way of walking (walk in
// places.js): its pace; in the alley the palissades draw you to the middle of the alley you walk; by the
// fountain your steps go round the water, and you look on round it as you go (turn away from the water
// and you walk off); on the lake and in the cloud you keep a little way on you after you stop.
const WALK0 = { pace: 1 };
const walkOf = (p) => (PLACES[p] && PLACES[p].walk) || WALK0;
function walkStep(fwd, side, dt) {
  const W = walkOf(st.place), l = Math.hypot(fwd, side), y = st.yaw + st.gyroYaw;
  let vx = 0, vz = 0;
  if (l) {
    vx = (Math.sin(y) * fwd + Math.cos(y) * side) / l * SPEED * W.pace;
    vz = (-Math.cos(y) * fwd + Math.sin(y) * side) / l * SPEED * W.pace;
  }
  const k = W.glide ? Math.min(1, dt * 2.2 / W.glide) : 1;
  st.vx = lerp(st.vx, vx, k); st.vz = lerp(st.vz, vz, k);
  if (Math.hypot(st.vx, st.vz) < 0.03) { st.vx = st.vz = 0; return; }
  let mx = st.vx * dt, mz = st.vz * dt;
  const [lx, lz] = local(st.x, st.z);
  if (W.guide === 'orbit' && l && orbit(mx, mz, lx, lz)) return;
  if (W.guide === 'axis' && fwd && !side && !st.dodge) {
    const pull = Math.min(1, dt * 1.0);
    if (Math.abs(mz) > Math.abs(mx) * 2) mx -= lx * pull;
  }
  const step = Math.hypot(mx, mz), x0 = st.x, z0 = st.z;
  const went = (dx, dz) => { if (!tryMove(dx, dz)) return false; if (Math.hypot(st.x - x0, st.z - z0) > step * 0.5) return true; st.x = x0; st.z = z0; return false; };
  if (went(mx, mz)) { st.dodge = 0; return; }
  // something stands in the way (a pool, a plinth): your step bends round it, keeping to one side
  const pref = st.dodge || (lx * mz - lz * mx >= 0 ? 1 : -1);
  for (const a of [0.4, 0.8, 1.2, 1.57]) for (const sg of [pref, -pref]) {
    const c = Math.cos(a * sg), sn = Math.sin(a * sg);
    if (went(mx * c - mz * sn, mx * sn + mz * c)) { st.dodge = sg; return; }
  }
  st.vx = st.vz = 0;
  if (!open(placeAt(st.x + mx * 20, st.z + mz * 20))) shut();
}
// round the fountain: the step turns into an arc about the water, and your eyes turn with it
function orbit(mx, mz, lx, lz) {
  const r = Math.hypot(lx, lz), s = Math.hypot(mx, mz);
  if (r < 0.5 || r > 9.5 || !s) return false;
  const ux = lx / r, uz = lz / r;
  if ((mx * ux + mz * uz) / s > 0.5) return false; // you face away from the water: off the round
  const sg = mx * -uz + mz * ux >= 0 ? 1 : -1, a = sg * s / r, c = Math.cos(a), sn = Math.sin(a);
  const nx = st.x + (lx * c - lz * sn - lx), nz = st.z + (lx * sn + lz * c - lz);
  if (blocked(nx, nz)) return false;
  st.x = nx; st.z = nz; st.yaw += a; aim.yaw += a;
  return true;
}

const place = () => PLACES[st.place] || PLACES[0];
// a place takes its colours from one of the five phases, some of them its own
const palettes = new Map();
function elOf(p) {
  const P = PLACES[p] || PLACES[0];
  if (!palettes.has(P.key)) palettes.set(P.key, { ...ELEMENTS.find((e) => e.key === P.element), ...(P.pal || {}), place: P.key });
  return palettes.get(P.key);
}
function el() { return elOf(Math.max(0, st.place)); }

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
const geo = (p) => cellGeometry(elOf(p));
// what you see round you: the air of the place you are in (its haze, how far you see, the cast of its
// light, the grain of its points, the fold). It is not switched at a line: across the last metres before
// a gate and the first after it the two places' airs are mixed by where you stand, so the change is
// walked, never a jump (Dec 23, Vadim: no more jumps between the zones)
const moods = [];
function moodOf(p) {
  if (moods[p]) return moods[p];
  const m = PLACES[p].mood, e = elOf(p);
  return (moods[p] = { sky: hexf(m.sky), accent: hexf(e.accent), bend: e.bend, fogD: m.fog, haze: m.haze, tint: m.tint, size: m.size });
}
const MOOD_KEYS = ['sky', 'accent', 'bend', 'fogD', 'haze', 'tint', 'size'];
const mixMood = (a, b, t) => Object.fromEntries(MOOD_KEYS.map((k) => [k, Array.isArray(a[k]) ? mix3(a[k], b[k], t) : lerp(a[k], b[k], t)]));
function moodHere() {
  const j = Math.round(st.z / S), lz = st.z - j * S, a = placeAtJ(j), b = placeAtJ(lz < 0 ? j - 1 : j + 1);
  if (a === b) return moodOf(a);
  // half and half in the gate itself; a shut gate lets less of the next place through
  return mixMood(moodOf(a), moodOf(b), 0.5 * smooth(5.5, 12, Math.abs(lz)) * (open(b) ? 1 : 0.45));
}
let look = null;
function easeLook(dt) {
  const t = moodHere();
  look = look ? mixMood(look, t, Math.min(1, dt * 1.6)) : { ...t };
  st.bend = look.bend;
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
  const aspect = W / Hh, tan = Math.tan(st.fov / 2);
  const m = look || moodOf(Math.max(0, st.place)), L = lightAt(sky, now);
  // the visitor's own hour shows through each place's air only as much as the place lets it
  const fog = mix3(m.sky, L.haze, L.hazeAmt * m.haze).map((v) => v * st.dim);
  return {
    e, yaw, pitch, view, aspect, tan,
    proj: perspective(st.fov, aspect, 0.05, 400),
    rot3: new Float32Array([view[0], view[4], view[8], view[1], view[5], view[9], view[2], view[6], view[10]]),
    time: (Date.now() / 1000) % 3600,
    bend: st.bend, focal: Hh / (2 * tan), fogD: m.fogD * L.fogK, grain: m.size,
    fog, sky: fog, accent: m.accent, tint: mix3(L.tint, m.tint, 0.7), light: L, dimSky: st.dim,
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
    if (i !== ci && placeAtJ(j) === 0) continue; // the alley has no neighbours: you never see past its hedges
    const ox = i * S - st.x, oz = j * S - st.z, r = Math.max(Math.abs(i - ci), Math.abs(j - cj));
    const d = Math.hypot(ox, oz);
    if (cull && r > 0) {
      const zf = ox * fx + oz * fz, xr = ox * rx + oz * rz, rad = 17.5;
      if (zf < -rad) continue;
      if (Math.abs(xr) - rad * Math.sqrt(1 + t * t) > zf * t) continue;
    }
    out.push({ i, j, ox, oz, r, d, p: placeAtJ(j) });
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

// is there a hedge between you and this point? Asked only of works set in the hedges; one that floats over
// the centre of a cell stands clear of them. (the last metre does not count: a work stands close to its own)
function inSight(wx, wz) {
  const d = Math.hypot(wx - st.x, wz - st.z), n = Math.ceil((d - 1) / 0.15);
  for (let k = 1; k < n; k++) {
    const t = k * 0.15 / d, [lx, lz, , j] = local(lerp(st.x, wx, t), lerp(st.z, wz, t)), ob = geo(placeAtJ(j)).obstacles;
    const x = Math.abs(lx), z = Math.abs(lz);
    for (const s of (ob && ob.segs) || []) {
      const ex = s[2] - s[0], ez = s[3] - s[1], u = clamp(((x - s[0]) * ex + (z - s[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      if (Math.hypot(x - s[0] - ex * u, z - s[1] - ez * u) < s[4]) return false;
    }
  }
  return true;
}

const stats = { t: 0, n: 0, acc: 0 };
function render(now, dt) {
  const f = frameUniforms(now);
  gl.viewport(0, 0, W, Hh);
  R.drawSky(f);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  const list = visibleCells(f);
  const q = st.q, base = 0.075 * f.grain;
  // the cells
  R.common(R.solid, f);
  const us = R.solid.u;
  gl.uniform1f(us.uDim, st.dim); gl.uniform1f(us.uWallH, WALL_H);
  const byPlace = new Map();
  for (const c of list) { if (!byPlace.has(c.p)) byPlace.set(c.p, []); byPlace.get(c.p).push(c); }
  for (const [p, cs] of byPlace) {
  const g = geo(p);
  gl.bindVertexArray(g.solid.vao);
  for (const c of cs) {
    const frac = Math.min(1, LOD[Math.min(c.r, 4)] * q * (c.r === 0 ? 1.35 : 1));
    const n = Math.floor(g.ns * frac);
    gl.uniform3f(us.uOff, c.ox, -st.y, c.oz);
    gl.uniform2f(us.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
    gl.uniform1f(us.uSize, base / Math.sqrt(frac));
    gl.drawArrays(gl.POINTS, 0, n);
  }
  }
  // the eyes in the walls
  R.common(R.eye, f);
  const ue = R.eye.u;
  gl.uniform1f(ue.uDim, st.dim);
  for (const [p, cs] of byPlace) {
    const g = geo(p), pup = hexf(elOf(p).eye), lightPupil = pup[0] + pup[1] + pup[2] > 1.5;
    if (!g.ne || !cs.some((c) => c.r <= 1)) continue;
    gl.uniform3fv(ue.uWhite, lightPupil ? [0.1, 0.06, 0.05] : [0.95, 0.92, 0.84]);
    gl.uniform3fv(ue.uPupil, pup);
    gl.bindVertexArray(g.eyes.vao);
    for (const c of cs) {
      if (c.r > 1) continue;
      gl.uniform3f(ue.uOff, c.ox, -st.y, c.oz);
      gl.uniform2f(ue.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
      gl.drawArrays(gl.POINTS, 0, g.ne);
    }
  }
  // the works
  R.common(R.work, f);
  const uw = R.work.u;
  gl.uniform3fv(uw.uAccent, f.accent);
  let near = null, bestD = 1e9, clarMax = 0;
  for (const c of list) {
    if (c.r > 2) continue;
    const mx = c.i & 1 ? -1 : 1, mz = c.j & 1 ? -1 : 1;
    slotsFor(c.p).forEach((sl, si) => {
      if (sl.lost && c.j < 0) return; // the niche that has lost its face
      const k = slotWork(c.i, c.j, sl, c.p), cl = workClouds[k];
      if (!cl || !cl.vao) return;
      const ox = c.ox + sl.x * mx, oz = c.oz + sl.z * mz, dh = Math.hypot(ox, oz);
      if (dh > 34) return;
      const clar = smooth(16 * Math.sqrt(sl.s), 4.8 * sl.s, dh) * st.dim;
      const key = c.p + ':' + c.i + ':' + c.j + ':' + si;
      const watcher = WATCHERS.has(works[k].id);
      const face = sl.face && [sl.face[0] * mx, sl.face[1] * mz];
      const home = face ? Math.atan2(face[0], face[1]) : Math.floor(hash2(c.i, c.j, c.p + 5) * 4) * (Math.PI / 2);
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
      // along the alley the faces keep nearly their form all the way down, so the two rows run to the vanishing point
      const form = c.p === 0 ? Math.max(clar, 0.8) : clar;
      const burst = st.burst.key === key ? st.burst.v : 0;
      gl.uniform3f(uw.uCenter, ox, sl.y - st.y, oz);
      gl.uniform1f(uw.uYaw, yw); gl.uniform1f(uw.uClar, form); gl.uniform1f(uw.uBurst, burst);
      gl.uniform1f(uw.uGrow, sl.s);
      // (Dec 24) while it is confused a work is a thin swarm of light, not a wall: the axis shows through it
      // up close every point of the photo is drawn, fine and sharp; further off, fewer and larger
      const frac = clamp(Math.pow(7.5 * sl.s / Math.max(dh, 0.1), 2) * (0.55 + q * 0.5), 0.05, 1);
      gl.uniform1f(uw.uSize, (works[k].cut ? 0.019 : 0.017) * Math.sqrt(sl.s) * 256 / Math.max(256, works[k].w, works[k].h));
      gl.uniform1f(uw.uScale, lerp(1, 1 / Math.sqrt(frac), form));
      gl.bindVertexArray(cl.vao);
      gl.drawArrays(gl.POINTS, 0, Math.floor(cl.n * frac * lerp(0.12, 1, form)));
      // the attention it is given, and the bell when it comes into focus
      const old = st.clarOld.get(key) || 0;
      if (clar > 0.86 && old <= 0.86 && st.started) music.chime(k % 5);
      st.clarOld.set(key, clar);
      const wx = st.x + ox, wz = st.z + oz;
      if (clar > 0.6) {
        st.ledger[works[k].id] = (st.ledger[works[k].id] || 0) + dt;
        if (st.started) trail.look(key, k, wx, wz, 0, dt);
      }
      clarMax = Math.max(clarMax, clar);
      // (Dec 24, Vadim: "the titles were mixed up") the title is of the work you look at: the one nearest the
      // middle of your view, not the one nearest your feet, which may be beside you or behind a hedge
      if (dh > 9 || clar <= 0.7 || !open(c.p)) return;
      const pr = project(f, ox, sl.y - st.y, oz);
      if (!pr || pr.x < 0 || pr.x > innerWidth || pr.y < 0 || pr.y > innerHeight) return;
      const off = Math.hypot(pr.x - innerWidth / 2, (pr.y - innerHeight / 2) * 0.5) * st.dpr / f.focal + dh * 0.012;
      if (off < bestD && (!face || inSight(wx, wz))) { bestD = off; near = { k, key, c, si, dh, clar, wx, wz, wy: sl.y, s: sl.s, face }; }
    });
  }
  st.near = near;
  // the light points, added on top
  gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  R.common(R.glow, f);
  const ug = R.glow.u;
  gl.uniform1f(ug.uDim, st.dim);
  for (const [p, cs] of byPlace) {
    if (!cs.some((c) => c.r <= 2)) continue;
    const g = geo(p);
    gl.uniform1i(ug.uMotion, ['sway', 'rise', 'still', 'glint', 'flow'].indexOf(elOf(p).motion));
    gl.uniform1f(ug.uJetH, PLACES[p].jet || 1.0);
    gl.bindVertexArray(g.glow.vao);
    for (const c of cs) {
      if (c.r > 2) continue;
      const frac = c.r === 0 ? 1 : c.r === 1 ? 0.6 : 0.3;
      gl.uniform3f(ug.uOff, c.ox, -st.y, c.oz);
      gl.uniform2f(ug.uMir, c.i & 1 ? -1 : 1, c.j & 1 ? -1 : 1);
      gl.uniform1f(ug.uSize, 0.075 * f.grain / Math.sqrt(frac));
      gl.drawArrays(gl.POINTS, 0, Math.floor(g.ng * frac));
    }
  }
  drawSeals(f, list);
  gl.disable(gl.BLEND); gl.depthMask(true);
  gl.bindVertexArray(null);

  // the sound of the nearest pool
  const lx = st.x - Math.round(st.x / S) * S, lz = st.z - Math.round(st.z / S) * S;
  music.setNear(place().key === 'alley' ? 0 : smooth(10, 3.6, Math.hypot(lx, lz)) * (st.y < 4 ? 1 : 0.3), clarMax);
  return f;
}

/* ------------------------------------------------------------ the walker */
function angleTo(a, b) { let d = b - a; d -= Math.round(d / TAU) * TAU; return a + d; }

// stand before a work: in front of it if it is set in its place, else on the round point, on the side
// you came from, snapped to the nearest alley. You walk there, through the gates, and then look up at it
function viewWork(t, then) {
  const P = PLACES[placeAt(t.x, t.z)], cx = t.x, cz = t.z, VW = P.view || VIEW;
  let x, z;
  if (t.face) {
    let d = 1.5 + 3.2 * t.s;
    for (let k = 0; k < 12; k++, d *= 0.86) { x = cx + t.face[0] * d; z = cz + t.face[1] * d; if (!blocked(x, z)) break; }
  } else {
    let dx = st.x - cx, dz = st.z - cz, d = Math.hypot(dx, dz);
    if (d < 0.5) { dx = 0; dz = 1; d = 1; }
    const a = Math.atan2(dz, dx), snap = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    const aa = lerp(a, snap, P.view ? 1 : 0.6);
    x = cx + Math.cos(aa) * VW; z = cz + Math.sin(aa) * VW;
  }
  const yaw = Math.atan2(cx - x, -(cz - z));
  const pitch = Math.atan2(t.y - EYE, Math.hypot(cx - x, cz - z)) * 0.9;
  walkTo(x, z, { face: [yaw, pitch], done: then });
}
function slotTarget(i, j, si) { const sl = slotsFor(placeAtJ(j))[si]; return sl ? slotAt(i, j, sl) : null; }

// (Dec 22, Vadim: "we walk") the way on foot, round the hedges, the pools and the walls, through the
// gates: a search on a grid of half-metre squares, then pulled straight wherever the way is clear
const STEP = 0.25, FINE = 0.125, G = 97;
// where a walker can go in a cell of each place, on an eighth-of-a-metre grid of one quadrant (the cells
// are mirrored both ways): hard, where you cannot stand, and roomy, a quarter of a metre clear of it
const occs = [];
function occ(p) {
  if (occs[p]) return occs[p];
  const ob = geo(p).obstacles, hard = new Uint8Array(G * G), roomy = new Uint8Array(G * G);
  for (let i = 0; i < G; i++) for (let k = 0; k < G; k++) {
    const ax = i * FINE, az = k * FINE;
    hard[i * G + k] = (!(ob && ob.open) && ((ax > 11.3 && az > 1.1) || (az > 11.3 && ax > 1.1))) ||
      (ob && ob.basin && Math.hypot(ax, az) < ob.basin + 0.25) || obstructed(ob, ax, az) ? 1 : 0;
  }
  for (let i = 0; i < G; i++) for (let k = 0; k < G; k++) {
    let b = 0;
    for (let di = -2; di <= 2 && !b; di++) for (let dk = -2; dk <= 2 && !b; dk++) b = hard[Math.min(G - 1, Math.abs(i + di)) * G + Math.min(G - 1, Math.abs(k + dk))];
    roomy[i * G + k] = b;
  }
  return (occs[p] = { hard, roomy });
}
function walkable(x, z, roomy) {
  const [lx, lz, , j] = local(x, z), p = placeAtJ(j);
  if (!open(p)) return false;
  const o = occ(p), ix = Math.min(G - 1, Math.round(Math.abs(lx) / FINE)), iz = Math.min(G - 1, Math.round(Math.abs(lz) / FINE));
  return !(roomy ? o.roomy : o.hard)[ix * G + iz];
}
function clearLine(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12);
  for (let k = 1; k <= n; k++) if (!walkable(lerp(ax, bx, k / n), lerp(az, bz, k / n), true)) return false;
  return true;
}
function findPath(tx, tz) {
  const pad = 13, x0 = Math.floor((Math.min(st.x, tx) - pad) / STEP) * STEP, z0 = Math.floor((Math.min(st.z, tz) - pad) / STEP) * STEP; // on the grid of the cells
  const nx = Math.ceil((Math.max(st.x, tx) + pad - x0) / STEP), nz = Math.ceil((Math.max(st.z, tz) + pad - z0) / STEP);
  if (nx * nz > 250000) return null;
  const idx = (x, z) => Math.round((z - z0) / STEP) * nx + Math.round((x - x0) / STEP);
  const free = new Int8Array(nx * nz); // 0 unknown, 1 free, -1 blocked
  const ok = (i) => { if (!free[i]) free[i] = walkable(x0 + (i % nx) * STEP, z0 + Math.floor(i / nx) * STEP) ? 1 : -1; return free[i] > 0; };
  // a work stands on its plinth, a stone on the gravel; you stand close to a hedge: take the nearest free square
  const near = (i) => {
    if (ok(i)) return i;
    let best = -1, bd = 1e9;
    const cx = i % nx, cz = Math.floor(i / nx);
    for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) {
      const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
      const d = dx * dx + dz * dz; if (d < bd && ok(z * nx + x)) { bd = d; best = z * nx + x; }
    }
    return best;
  };
  const from = near(idx(st.x, st.z)), to0 = idx(tx, tz), to = near(to0);
  if (from < 0 || to < 0) return null;
  if (to !== to0) { tx = x0 + (to % nx) * STEP; tz = z0 + Math.floor(to / nx) * STEP; }
  const prev = new Int32Array(nx * nz).fill(-1); prev[from] = from;
  const q = [from]; let found = -1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (c === to) { found = c; break; }
    const cx = c % nx, cz = Math.floor(c / nx);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
      const n = z * nx + x; if (prev[n] !== -1 || !ok(n)) continue;
      if (dx && dz && (!ok(cz * nx + x) || !ok(z * nx + cx))) continue; // no cutting corners
      if (!walkable(x0 + (cx + dx / 2) * STEP, z0 + (cz + dz / 2) * STEP)) continue; // nor a thin hedge between
      prev[n] = c; q.push(n);
    }
  }
  if (found < 0) return null;
  const cells = []; for (let c = found; c !== from; c = prev[c]) cells.push([x0 + (c % nx) * STEP, z0 + Math.floor(c / nx) * STEP]);
  cells.push([x0 + (from % nx) * STEP, z0 + Math.floor(from / nx) * STEP]);
  cells.reverse(); if (cells.length) cells[cells.length - 1] = [tx, tz]; else cells.push([tx, tz]);
  // pull the string: keep only the corners
  const out = []; let ax = st.x, az = st.z, k = 0;
  while (k < cells.length) {
    let far = k;
    for (let m = cells.length - 1; m > k; m--) if (clearLine(ax, az, cells[m][0], cells[m][1])) { far = m; break; }
    out.push(cells[far]); [ax, az] = cells[far]; k = far + 1;
  }
  return out;
}
// the labyrinth is yours to find your way through: until its seal is found, you walk straight where you tap
const maze = (p) => PLACES[p].key === 'labyrinth' && !st.seals.has('labyrinth');

function walkTo(tx, tz, opts = {}) {
  const path = maze(st.place) || maze(placeAt(tx, tz)) ? null : findPath(tx, tz);
  if (path) { st.move = { kind: 'walk', pts: path, k: 0, stuck: 0, fine: true, ...opts }; return; }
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
  st.move = { kind: 'walk', pts: out, k: 0, stuck: 0, ...opts };
}

// (Dec 24, Vadim: "the camera must turn smoothly, without sharp jumps") nothing turns the camera itself: a
// drag, a key or a walk moves the aim, and the eyes follow it like a head on a neck (a critically damped
// spring: it starts gently, never overshoots, and does not care how even the frames are)
const aim = { yaw: 0, pitch: 0, w: 9 };
const TURN = 1.15; // how fast a walk may turn you, in radians a second
function follow(dt) {
  const W = st.move ? 4.5 : 11;
  aim.w = lerp(aim.w, W, Math.min(1, dt * 5));
  const w = aim.w, e = Math.exp(-w * dt);
  for (const [k, v] of [['yaw', 'vyaw'], ['pitch', 'vpitch']]) {
    const d = st[k] - aim[k], t = (st[v] + w * d) * dt;
    st[v] = (st[v] - w * t) * e; st[k] = aim[k] + (d + t) * e;
  }
  const g = 1 - Math.exp(-dt * 10); // the phone's sensors tremble: they are smoothed too
  if (st.gyro) { st.gyroYaw += (st.gyro.yaw - st.gyroYaw) * g; st.gyroPitch += (st.gyro.pitch - st.gyroPitch) * g; }
}
function aimAt(yaw, pitch, dt) {
  const s = TURN * dt;
  aim.yaw += clamp(angleTo(aim.yaw, yaw) - aim.yaw, -s, s); aim.pitch += clamp(pitch - aim.pitch, -s * 0.6, s * 0.6);
}
// let go of whatever turned you: the eyes come to rest a little further on
function letGo() { aim.yaw = st.yaw + st.vyaw / aim.w; aim.pitch = clamp(st.pitch + st.vpitch / aim.w, -1.2, 1.1); }

function updateMove(dt) {
  const m = st.move; if (!m) return;
  const finish = () => {
    if (m.kind === 'walk' && m.face) { st.move = { kind: 'turn', yaw: angleTo(st.yaw, m.face[0]), pitch: m.face[1], t: 0, done: m.done }; return; }
    st.move = null; m.done && m.done();
  };
  if (m.kind === 'turn') { // at the end of the walk, raise your eyes to the work
    m.t += dt;
    aimAt(m.yaw, m.pitch, dt);
    if (m.t > 5 || (Math.abs(angleTo(st.yaw, m.yaw) - st.yaw) < 0.01 && Math.abs(st.pitch - m.pitch) < 0.01)) finish();
  } else if (m.kind === 'walk') {
    const [x, z] = m.pts[m.k], dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz);
    if (d < (m.fine ? 0.12 : 0.35)) { if (++m.k >= m.pts.length) finish(); return; }
    const ty = Math.atan2(dx, -dz);
    if (d > 0.5 || m.k < m.pts.length - 1) aimAt(ty, -0.02, dt); // the last half metre no longer turns you
    // you set off slowly, and slower still while you turn to where you are going
    m.v = Math.min(1, (m.v || 0) + dt * 1.6);
    const off = Math.abs(angleTo(st.yaw, ty) - st.yaw), turn = d > 0.5 ? clamp(1.25 - off / 1.4, 0.15, 1) : 1;
    const s = Math.min(d, SPEED * (m.slow || 1.25) * walkOf(st.place).pace * m.v * turn * dt);
    if (!tryMove(dx / d * s, dz / d * s)) { if ((m.stuck += dt) > 0.6) { if (!open(placeAt(st.x + dx / d * 0.6, st.z + dz / d * 0.6))) shut(); finish(); } } else m.stuck = 0;
  }
}

/* ------------------------------------------------- coming into a place */
// (Dec 22, Vadim: "no jumping from zone to zone, no flying over: we walk") you come into the next
// place on foot, through its gate; the sky and the music turn to it, and it tells you its name
function enterPlace(p) {
  if (p === st.place) return;
  const back = p < st.place;
  st.place = p; st.depth = p;
  const e = el();
  document.documentElement.style.setProperty('--accent', e.accent);
  $('depth').textContent = place().name + ' · ' + ROMAN[p];
  music.setElement(e);
  if (p > st.deepest) { st.deepest = p; localStorage.setItem('wg.deepest', p); }
  st.qs = { t: 0, heard: new Set(), still: 0, look: 0, hinted: 0, at: [st.x, st.z] };
  $('quest').classList.remove('on');
  captionK = -1;
  if (st.started && !back) arrive();
  else if (st.started && asking()) questLine(quest().ask);
}

// the gate forward is shut: say what the place asks
let shutT = 0;
function shut() {
  if (performance.now() - shutT < 4000) return;
  shutT = performance.now();
  const q = quest();
  questLine(q && q.kind !== 'end' ? 'The gate is shut. ' + q.ask : 'The gate is shut.', true);
}



/* ------------------------------------------------------- the seven seals */
// (Dec 22, Vadim: tell the world of the Walled Garden in more varied, narrative ways; like a game, a
// quest, where the visitor has to find something.) Every place hides a seal and asks for it its own
// way (see QUEST in places.js). Its works open the way down only once the seal is found, and the seal
// brings one fable of the garden with it, and opens the gate to the next place. The Holy Cloud, the
// last place, ends the story.
const quest = () => QUEST[place().key] || null;
const sealed = () => { const q = quest(); return !q || q.kind === 'end' || st.seals.has(place().key); };
// still asking: the seal is not found, or (on a later visit) the alley's niche is not found again
const asking = () => !sealed() || (place().key === 'alley' && !st.alleyEnd);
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
    if (placeAtJ(j) !== st.place || (q.from !== undefined && j > q.from)) continue;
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
  const alley = place().key === 'alley' && !st.alleyEnd;
  if (sealed() && !alley) return;
  const late = st.qs && st.qs.t > (alley ? 25 : 45); // lost? after a while a column of light shows where it is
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
  if (place().key === 'alley' && !st.alleyEnd && sealed()) { // a second visit: the niche still ends the alley
    for (const p of questSpots()) if (Math.hypot(p.x - st.x, p.z - st.z) < q.r) { endAlley(); questLine('The alley ends ahead. Walk on.', true); return; }
  }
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

// the niche is found: the alley ends three rows on, still out beyond the haze, so nothing you see changes
function lastRows() { st.alleyEnd = true; alleyLen = Math.min(alleyLen, ALLEY_LAST - Math.round(st.z / S)); }
function endAlley() { lastRows(); music.chime(3); }
function found(p) {
  if (sealed() || st.got) return;
  if (place().key === 'alley') lastRows();
  st.seals.add(place().key); localStorage.setItem('wg.seals', JSON.stringify([...st.seals]));
  relock();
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
  const q = quest(), n = sealCount(), next = PLACES[st.place + 1];
  showCard(ROMAN[st.place], place().name, fill(q.fable),
    (n >= N_SEALS ? 'All seven seals. ' : 'Seal ' + ROMAN[n - 1] + ' of ' + ROMAN[N_SEALS - 1] + '. ') +
    (next ? (place().key === 'alley' ? 'The alley ends ahead: walk on to ' : 'The gate ahead is open: walk on to ') + next.name + '.' : ''));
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
    else if (asking()) questLine(q.ask);
  }, 4200);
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
  const n = st.near, cap = $('caption');
  const show = n && !st.busy && st.y < 3;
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
function input() { st.lastInput = performance.now(); if (st.idle) { st.idle = false; st.move = null; letGo(); } }

canvas.addEventListener('pointerdown', (e) => {
  if (!st.started) return;
  input(); canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  letGo();
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  input();
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (press && press.id === e.pointerId) press.moved += Math.abs(dx) + Math.abs(dy);
  if (press && press.moved < 6 && !holdWalk) return;
  if (st.busy) return;
  if (st.move && st.move.kind === 'walk' && press && press.moved > 12) { st.move = null; letGo(); }
  if (press && press.moved > 60 && hinted.walk) done('look');
  const k = (MOBILE ? 0.0052 : 0.0034) * (FOV / 1.2);
  aim.yaw -= dx * k; aim.pitch = clamp(aim.pitch + dy * k, -1.2, 1.1);
  flick(-dx * k, e.timeStamp);
});
// how fast the finger was moving when it left the glass: the look runs on a little, and comes to rest
const fl = { v: 0, t: 0 };
function flick(d, t) { const h = clamp((t - fl.t) / 1000, 0.004, 0.1); fl.v = lerp(fl.v, d / h, 0.35); fl.t = t; }
function release(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (press && press.id === e.pointerId) {
    const dt = performance.now() - press.t;
    if (!holdWalk && press.moved < 10 && dt < 350) tap(e.clientX, e.clientY);
    if (press.moved > 12 && !st.move && e.timeStamp - fl.t < 60) aim.yaw += clamp(fl.v * 0.14, -0.5, 0.5);
    fl.v = 0; press = null;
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
  if (e.key === 'Enter' && $('caption').classList.contains('on')) openPhoto();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

let lastFrame;
function tap(sx, sy) {
  if (st.busy) return;
  const f = lastFrame; if (!f) return;
  // a thing the place asks you to find, knock on or listen to?
  const q = quest();
  if (q && asking() && !st.got && ['find', 'open', 'listen'].includes(q.kind)) {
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
  const [ci, cj] = cellOf(st.x, st.z);
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
    const i = ci + di, j = cj + dj, ss = slotsFor(placeAtJ(j));
    if (!open(placeAtJ(j))) continue;
    for (let si = 0; si < ss.length; si++) {
    if (ss[si].lost && j < 0) continue;
    const t = slotAt(i, j, ss[si]);
    const p = project(f, t.x - st.x, t.y - st.y, t.z - st.z); if (!p) continue;
    const r = Math.max(22, 1.5 * t.s * f.focal / st.dpr / p.d);
    // (Dec 16 — Vadim: after the jump another work was shown): the work whose centre is nearest the tap for its
    // size on the screen, not the nearest work in depth — a near work's wide reach used to take taps meant for one
    // further off
    const d = Math.hypot(p.x - sx, p.y - sy), score = d / r;
    if (d < r && (!best || score < best.score)) best = { t, score };
    }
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
  // beyond a shut gate: walk up to the gate, and hear what opens it
  if (!open(placeAt(tx, tz))) {
    shut();
    const last = Math.max(unlocked, st.place), edge = last === 0 ? -11 : -last * S - 11;
    tz = Math.max(tz, edge); tx = cellOf(tx, tz)[0] * S + clamp(tx - cellOf(tx, tz)[0] * S, -10.5, 10.5);
  }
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
    // where the back of the phone points, from all three angles at once: taken alone, the compass angle leaps
    // from side to side when the phone is held upright
    st.gyro = { base: null, last: 0, yaw: 0, pitch: 0 };
    addEventListener('deviceorientation', (e) => {
      const g = st.gyro; if (!g || e.alpha == null) return;
      const q = Math.PI / 180, a = e.alpha * q, b = e.beta * q, c = e.gamma * q;
      const fx = -(Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c));
      const fy = -(Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c)), fz = -Math.cos(b) * Math.cos(c);
      const pitch = Math.asin(clamp(fz, -1, 1));
      if (!g.base) { g.last = Math.atan2(fx, fy); g.base = { yaw: g.last, pitch }; }
      if (Math.hypot(fx, fy) > 0.2) g.last = angleTo(g.last, Math.atan2(fx, fy)); // lying flat, it has no heading
      g.yaw = g.last - g.base.yaw; g.pitch = clamp(pitch - g.base.pitch, -0.9, 0.9);
    });
    $('gyro').classList.add('on');
  };
  if (st.gyro) { st.gyro = null; st.yaw += st.gyroYaw; st.pitch += st.gyroPitch; aim.yaw += st.gyroYaw; aim.pitch += st.gyroPitch; st.gyroYaw = 0; st.gyroPitch = 0; $('gyro').classList.remove('on'); return; }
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
    if (press && !holdWalk && press.moved < 10 && now - press.t > 380 && !st.busy) { holdWalk = true; if (st.move) { st.move = null; letGo(); } done('walk'); }
    let fwd = 0, side = 0;
    if (holdWalk) fwd = 1;
    if (keys.has('w') || keys.has('arrowup')) fwd += 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd -= 1;
    if (keys.has('a')) side -= 1;
    if (keys.has('d')) side += 1;
    if (keys.has('arrowleft')) aim.yaw -= 1.6 * dt;
    if (keys.has('arrowright')) aim.yaw += 1.6 * dt;
    if ((fwd || side) && !st.busy && st.move) { st.move = null; letGo(); }
    if (!st.busy && !st.move) walkStep(fwd, side, dt);
    growAlley();
    st.fov = lerp(st.fov, FOV, Math.min(1, dt * 0.7));
    updateMove(dt); follow(dt);
    questStep(dt);
    // idle: the garden walks you
    if (!st.idle && now - st.lastInput > 28000 && !st.busy && !st.move) { st.idle = true; tourNext = 0; }
    if (st.idle && !st.move && !st.busy && now > tourNext) {
      // it walks you along your own row, among the works of the place you are in
      const [ci, cj] = cellOf(st.x, st.z), h = hash2(ci, cj, Math.floor(now / 1000)), a = Math.floor(h * 4);
      const alley = place().key === 'alley', di = alley ? 0 : [1, -1, 0, 0][a], ns = slotsFor(st.place).length;
      const t = ns ? slotTarget(ci + di, alley ? cj - 1 : cj, Math.floor(hash2(cj, ci, Math.floor(now / 1000) + 7) * ns)) : null;
      if (t) viewWork(t, () => { tourNext = performance.now() + 9000; });
      tourNext = Infinity;
    }
    // which monad you are in, and which place
    const [i, j] = cellOf(st.x, st.z), key = i + ':' + j;
    if (key !== st.cellKey) {
      st.cellKey = key; st.visited.add(key);
      // (Dec 17, Vadim: "nobody will read text": no quotes on the way)
      enterPlace(placeAtJ(j));
    }
  }
  easeLook(dt);
  lastFrame = render(now, dt);
  if (st.started) { updateCaption(); trail.step(dt, st.x, st.z, 0); }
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
  } catch (e) {
    fallback('This garden needs WebGL 2, which this browser does not offer. Here are the works.');
    return;
  }
  resize(); addEventListener('resize', resize);
  buildSeal();
  relock();
  // (Dec 22, Vadim: "at the start we begin where the alley is, always") you stand in the alley,
  // on its axis, looking down it
  st.x = 0; st.z = START; st.y = EYE; st.yaw = 0; st.pitch = 0; st.fov = FOV_START;
  growAlley();
  enterPlace(0);
  requestAnimationFrame(frame);
  const prog = $('progress');
  // every place is built before you walk: they all lie along the way, and you see the next one through the gate
  for (let p = 0; p < PLACES.length; p++) { geo(p); occ(p); await new Promise((r) => setTimeout(r, 0)); }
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
  // and you walk in through the gate, slowly, a few steps down the alley
  st.move = { kind: 'walk', pts: [[0, 14]], k: 0, stuck: 0, slow: 0.8, done: () => setTimeout(() => hint('walk'), 900) };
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
$('fable').addEventListener('click', (e) => { if (e.target.id === 'f-path') { closeCard(); openTrail({ preventDefault() {} }); } else closeCard(); });
$('l-reset').addEventListener('click', () => {
  st.seals.clear(); localStorage.removeItem('wg.seals'); $('l-seals').textContent = '0 / ' + N_SEALS; captionK = -1; relock();
  if (asking()) questLine(quest().ask);
});
$('c-photo').addEventListener('click', openPhoto);
$('c-title').addEventListener('click', openPhoto);
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { b.closest('.sheet').hidden = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if (!('DeviceOrientationEvent' in window) || !MOBILE) $('gyro').hidden = true;

boot();
