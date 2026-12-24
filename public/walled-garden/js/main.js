// The Walled Garden: an endless garden of monads.
// The garden is one walled cell repeated by reflection without end. Over the pool of every cell
// floats one of the works, a cloud of points that is confused from far away and distinct up close.
// (Dec 22, Vadim: no jumping or flying from zone to zone, "we walk"; "we always start in the alley") The
// places of the garden lie one after another (see places.js), and one path runs through all of them, from the
// Alley of Mascarons to the Holy Cloud (see path.js). Scroll, swipe or hold to walk it; no gate is ever shut.

import { Renderer } from './render.js';
import { buildCell, obstructed, S, WALL_H, BASIN } from './garden.js';
import { ELEMENTS } from './elements.js';
import { PLACES, LINES, placeIndex, slotsOf, ROMAN } from './places.js';
import { loadWorks, loadWorkPoints } from './works.js';
import { Music } from './audio.js';
import { clamp, lerp, smooth, hexf, mix3, perspective, viewRot, hash2 } from './util.js';
import { Trail } from './trail.js';
import { Path } from './path.js';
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
  started: false, busy: false, q: MOBILE ? 0.6 : 0.9, dpr: Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2),
  bend: 0, dim: 1, burst: { key: '', v: 0 },
  workYaw: new Map(), clarOld: new Map(),
  cellKey: '', quoteT: 0,
  ledger: JSON.parse(localStorage.getItem('wg.ledger') || '{}'),
  visited: new Set(JSON.parse(localStorage.getItem('wg.visited') || '[]')),
  deepest: +(localStorage.getItem('wg.deepest') || 0),
  near: null,
  // where you are on the path, how fast you go, where you are going; looking aside from it; or off it, at a work
  s: 0, sv: 0, goal: 0, ride: false, side: 0, on: true, then: null, ended: false,
  mist: 0, // the haze that closes in as you set off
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
// (Dec 24, Vadim: the alley was too long) Before you set off it runs on without end; as you set off the haze
// closes in, and behind it the alley takes its real length, thirty-four metres, so you never see it change.
let alleyLen = 4;
const placeAtJ = (j) => (j >= -alleyLen ? 0 : Math.min(-j - alleyLen, PLACES.length - 1));
const path = new Path(START);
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
  // half and half in the gate itself
  return mixMood(moodOf(a), moodOf(b), 0.5 * smooth(5.5, 12, Math.abs(lz)));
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
    bend: st.bend, focal: Hh / (2 * tan), fogD: lerp(st.started ? m.fogD * L.fogK : 1 / 42, 1 / 13, st.mist), grain: m.size,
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
      if (dh > 9 || clar <= 0.7) return;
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
function walkTo(tx, tz, opts = {}) {
  const way = findPath(tx, tz);
  if (way) { st.move = { kind: 'walk', pts: way, k: 0, stuck: 0, fine: true, ...opts }; return; }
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
    const s = Math.min(d, SPEED * (m.slow || 1.25) * m.v * turn * (m.k === m.pts.length - 1 ? clamp(d + 0.1, 0.1, 1) : 1) * dt); // and you come to rest gently
    if (!tryMove(dx / d * s, dz / d * s)) { if ((m.stuck += dt) > 0.6) finish(); } else m.stuck = 0;
  }
}

/* --------------------------------------------------------- along the path */
const PACE = 6; // metres a second, the most a swipe can ask for
// go to a point of the path. ride: a longer walk the garden takes you on, gently; otherwise your own hand
function go(s, ride) {
  st.goal = clamp(s, 0, path.length); st.ride = !!ride;
  if (!st.on && !st.then) { // you stand before a work: walk back to the path first
    const b = path.nearest(st.x, st.z, st.s - 14, st.s + 14), p = path.at(b);
    st.then = true;
    walkTo(p.x, p.z, { done: () => { st.s = b; st.sv = 0; st.side = 0; st.on = true; st.then = null; } });
  }
}
// your hand pushes you along; it cannot run far ahead of your feet
function push(d) {
  const from = st.ride || Math.sign(d) !== Math.sign(st.goal - st.s) ? st.s : st.goal;
  go(clamp(from + d, st.s - 9, st.s + 9));
}
function alongPath(dt) {
  if (!st.on) return;
  const d = st.goal - st.s, dir = Math.sign(d) || 1, far = Math.abs(d);
  // a long ride goes faster, a bend slows you down
  if (st.ride && !st.top) st.top = clamp(far / 7, 3.4, 13);
  if (!st.ride) st.top = 0;
  const top = Math.min(st.ride ? st.top : PACE, 1.25 / Math.max(0.05, path.bend(st.s, dir)) * (st.ride ? Math.max(1, st.top / 6) : 1));
  const want = clamp(d * (st.ride ? 1.1 : 2.6), -top, top), acc = (st.ride ? 3 : 13) + Math.abs(st.sv) * 2.8;
  st.sv += clamp(want - st.sv, -acc * dt, acc * dt);
  st.s = clamp(st.s + st.sv * dt, 0, path.length);
  if (st.mist > 0 && alleyLen) st.s = Math.min(st.s, 5); // until the haze has closed
  if (far < 0.02 && Math.abs(st.sv) < 0.02) { st.sv = 0; st.ride = false; st.top = 0; }
  const p = path.at(st.s); st.x = p.x; st.z = p.z;
  // looking aside fades as you walk on, so that forward is always where the path goes
  if (!pointers.size || (press && press.way === 'walk') || holdWalk) st.side *= Math.exp(-dt * Math.min(3, Math.abs(st.sv)) * 0.45);
  aim.yaw = angleTo(aim.yaw, p.yaw) + st.side; aim.pitch = 0.02;
}
// the haze closes in, the alley takes its length, the haze opens
function setOff(dt) {
  if (alleyLen) { st.mist = Math.min(1, st.mist + dt / 1.5); if (st.mist === 1) alleyLen = 0; }
  else if (st.mist) st.mist = Math.max(0, st.mist - dt / 2.6);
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
  captionK = -1;
  wayBar();
  if (st.started && !back) arrive();
}

// the talking stones of the Belvedere: tap one and it speaks
function stoneAt(sx, sy, f) {
  if (place().key !== 'belvedere') return false;
  const [i, j] = cellOf(st.x, st.z);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4, pr = project(f, i * S + Math.cos(a) * 2.35 - st.x, 0.75 - st.y, j * S + Math.sin(a) * 2.35 - st.z);
    if (!pr || pr.d > 11 || Math.hypot(pr.x - sx, pr.y - sy) > Math.max(30, 0.7 * f.focal / st.dpr / pr.d)) continue;
    music.chime(k % 5); showQuote([LINES.belvedere.says[k], 'A talking stone']);
    return true;
  }
  return false;
}

// the end of the path: what the garden kept
function theEnd() {
  if (st.ended || st.s < path.length - 0.6) return;
  st.ended = true;
  const total = Object.values(st.ledger).reduce((a, b) => a + b, 0);
  setTimeout(() => showCard(ROMAN[st.place], place().name, LINES.holycloud.end.replace('{given}', fmt(total)), '', true), 1600);
}

function showCard(num, title, text, note, end) {
  $('f-num').textContent = num; $('f-title').textContent = title; $('f-text').textContent = text; $('f-note').textContent = note || '';
  $('f-path').hidden = !end;
  const fb = $('fable'); fb.hidden = false; requestAnimationFrame(() => fb.classList.add('on'));
}
function closeCard() { const fb = $('fable'); fb.classList.remove('on'); setTimeout(() => { fb.hidden = true; }, 700); }

// arriving in a place: its number, its name and one line, like the title of a chapter
let arriveTimer = 0;
function arrive() {
  const P = place(), q = LINES[P.key];
  $('a-num').textContent = ROMAN[st.place]; $('a-name').textContent = P.name; $('a-line').textContent = q ? q.line : '';
  const a = $('arrive'); a.classList.add('on');
  clearTimeout(arriveTimer);
  arriveTimer = setTimeout(() => a.classList.remove('on'), 3400);
}

/* -------------------------------------------------- the line of the places */
// at the foot of the screen, the whole garden as one line: where you are on it, and the way on. Tap a place
// and you walk there, along the path; tap the name of the next place and you walk into it
const ticks = PLACES.map((P, p) => {
  const b = document.createElement('button'), bar = document.createElement('i');
  b.setAttribute('aria-label', P.name); b.append(bar); $('places').append(b);
  b.addEventListener('click', () => ride(p));
  return { b, bar };
});
function ride(p) { done('walk'); st.ended = false; go(path.stop[p], true); }
// from the Cloud back to the alley: the light takes the picture, and you stand at the start
function again() {
  if (st.busy) return;
  st.busy = true; $('flash').classList.add('on');
  setTimeout(() => {
    Object.assign(st, { s: 0, sv: 0, side: 0, mist: 0, on: true, move: null, then: null, ended: false, vyaw: 0, vpitch: 0, yaw: 0, busy: false });
    alleyLen = 4; aim.yaw = aim.pitch = 0; $('flash').classList.remove('on'); go(4, true); enterPlace(0); arrive();
  }, 1100);
}
let wayText = '';
function wayBar() {
  const p = st.place;
  ticks.forEach(({ b, bar }, q) => {
    const a = path.from[q], z = q + 1 < PLACES.length ? path.from[q + 1] : path.length;
    bar.style.transform = `scaleX(${clamp((st.s - a) / (z - a), 0, 1).toFixed(3)})`;
    if (q === p) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  const text = !st.on ? 'Back to the path' : p + 1 < PLACES.length ? PLACES[p + 1].name : 'Walk it again';
  if (text !== wayText) { wayText = text; $('next-t').textContent = text; }
}
$('next').addEventListener('click', () => {
  if (!st.on) { go(st.s, true); } else if (st.place + 1 < PLACES.length) ride(st.place + 1); else again();
});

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
canvas.addEventListener('pointerdown', (e) => {
  if (!st.started) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  st.vyaw *= 0.3; if (st.on) st.side = aim.yaw - path.at(st.s).yaw - Math.round((aim.yaw - path.at(st.s).yaw) / TAU) * TAU; else letGo();
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (press && press.id === e.pointerId) press.moved += Math.abs(dx) + Math.abs(dy);
  if (!press || press.id !== e.pointerId || (press.moved < 6 && !holdWalk)) return;
  if (st.busy) return;
  // the first centimetre decides: up and down walks, as a page scrolls; to the sides looks round
  if (!press.way) press.way = holdWalk ? 'look' : Math.abs(e.clientY - press.y) > Math.abs(e.clientX - press.x) ? 'walk' : 'look';
  if (press.way === 'walk') { push(-dy * 0.024); flick(-dy * 0.024, e.timeStamp); done('walk'); return; }
  const k = MOBILE ? 0.0052 : 0.0034;
  if (press.moved > 60 && hinted.walk) done('look');
  if (st.on) st.side = clamp(st.side - dx * k, -2.6, 2.6);
  else {
    if (st.move && !st.then) { st.move = null; letGo(); }
    aim.yaw -= dx * k; aim.pitch = clamp(aim.pitch + dy * k, -1.2, 1.1);
  }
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
    if (press.moved > 12 && e.timeStamp - fl.t < 60) {
      if (press.way === 'walk') push(clamp(fl.v * 0.55, -7, 7));
      else if (st.on) st.side = clamp(st.side + clamp(fl.v * 0.14, -0.5, 0.5), -2.6, 2.6);
      else if (!st.move) aim.yaw += clamp(fl.v * 0.14, -0.5, 0.5);
    }
    if (holdWalk) go(st.s + st.sv * 0.4);
    fl.v = 0; press = null;
  }
  holdWalk = false;
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); if (!st.started) return;
  push(clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -240, 240) * 0.014); done('walk');
}, { passive: false });

const keys = new Set();
addEventListener('keydown', (e) => {
  if (!st.started || e.target.tagName === 'INPUT') return;
  keys.add(e.key.toLowerCase()); 
  if (e.key === 'Escape') { $('photo').hidden = true; $('info').hidden = true; }
  if (e.key === 'Enter' && $('caption').classList.contains('on')) openPhoto();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

let lastFrame;
function tap(sx, sy) {
  if (st.busy) return;
  const f = lastFrame; if (!f) return;
  if (stoneAt(sx, sy, f)) return;
  // a work?
  let best = null;
  const [ci, cj] = cellOf(st.x, st.z);
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
    const i = ci + di, j = cj + dj, ss = slotsFor(placeAtJ(j));
    for (let si = 0; si < ss.length; si++) {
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
  if (best) { st.on = false; st.then = null; st.ride = false; st.sv = 0; viewWork(best.t); return; }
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
  // you go along the path as far as the place you touched
  const to = path.nearest(st.x + dx * t, st.z + dz * t, st.s - 12, st.s + 34);
  ripple(sx, sy);
  go(to, true);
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
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (st.started) {
    // walking: hold, keys
    if (press && !holdWalk && press.moved < 10 && now - press.t > 380 && !st.busy) { holdWalk = true; done('walk'); }
    let fwd = holdWalk ? 1 : 0;
    if (keys.has('w') || keys.has('arrowup') || keys.has(' ')) fwd = 1;
    if (keys.has('s') || keys.has('arrowdown')) fwd = -1;
    const turn = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    if (turn) { if (st.on) st.side = clamp(st.side + turn * 1.6 * dt, -2.6, 2.6); else aim.yaw += turn * 1.6 * dt; }
    if (fwd) { go(st.s + fwd * 1.4); if (keys.size) done('walk'); }
    setOff(dt);
    st.fov = lerp(st.fov, FOV, Math.min(1, dt * 0.7));
    alongPath(dt);
    updateMove(dt); follow(dt);
    theEnd();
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
  if (st.started) { updateCaption(); wayBar(); trail.step(dt, st.x, st.z, 0); }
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
    h.textContent = P.name; sub.textContent = ROMAN[p] + ' · ' + LINES[P.key].line; h.append(sub); list.append(h);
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
  // (Dec 22, Vadim: "at the start we begin where the alley is, always") you stand in the alley,
  // on its axis, looking down it
  st.x = 0; st.z = START; st.y = EYE; st.yaw = 0; st.pitch = 0; st.fov = FOV_START;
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
  st.started = true; document.body.classList.add('walking');
  trail.t = 0;
  arrive();
  // and you take the first steps down the alley
  go(4, true);
  setTimeout(() => hint('walk'), 4200);
});

/* ------------------------------------------------- the hints, one at a time */
// (Dec 17, Vadim: not all at once. First how to walk; only after that, how to look around)
const HINTS = { walk: MOBILE ? 'Swipe up to walk' : 'Scroll to walk', look: MOBILE ? 'Swipe sideways to look around' : 'Drag sideways to look around', work: MOBILE ? 'Tap a work to come close' : 'Click a work to come close' };
const hinted = { walk: false, look: false, work: false };
let hintNow = null, hintTimer = 0;
function hint(which) {
  const el = $('hint');
  clearTimeout(hintTimer);
  if (!which) { el.classList.remove('on'); hintNow = null; return; }
  if (hinted[which]) return;
  hintNow = which; el.textContent = HINTS[which]; el.classList.add('on');
  hintTimer = setTimeout(() => done(which), which === 'walk' ? 16000 : 7000);
}
function done(which) {
  if (hinted[which]) return;
  hinted[which] = true;
  if (hintNow === which) { $('hint').classList.remove('on'); hintNow = null; }
  if (which === 'walk') setTimeout(() => hint('look'), 2600);
  if (which === 'look') setTimeout(() => hint('work'), 2600);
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
$('c-photo').addEventListener('click', openPhoto);
$('c-title').addEventListener('click', openPhoto);
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => { b.closest('.sheet').hidden = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if (!('DeviceOrientationEvent' in window) || !MOBILE) $('gyro').hidden = true;

boot();
