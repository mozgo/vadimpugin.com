// A four-part chorale, written anew every few seconds by the rules Bach's pupils learned:
// functional harmony (tonic, predominant, dominant), cadences at the ends of phrases, and
// voice leading that forbids parallel fifths and octaves, resolves the leading tone up and the
// seventh down, keeps the voices in their ranges, apart and uncrossed, and moves them by step
// where it can. The voicing of a whole phrase is chosen at once, by the cheapest path through
// every possible spacing of its chords. Passing tones then fill the thirds in eighth notes.
// Everything is seeded by the world's clock, so everyone in the garden hears the same chorale.

import { rng } from './util.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const RANGE = [[40, 60], [48, 67], [55, 72], [60, 79]]; // bass, tenor, alto, soprano
const CENTRE = [50, 57, 64, 70];
export const PHRASE_STEPS = 20; // eight chords of two eighths, the last held under a fermata
export const PHRASES = 4;       // phrases in one chorale

// I ii iii IV V vi vii: where each chord likes to go next, with weights
const NEXT = {
  0: [[3, 2], [1, 2], [5, 2], [4, 3], [6, 1], [0, 1]],
  1: [[4, 5], [6, 1]],
  2: [[5, 3], [3, 2]],
  3: [[4, 4], [1, 2], [0, 1], [6, 1]],
  4: [[0, 6], [5, 2]],
  5: [[1, 3], [3, 3], [4, 1]],
  6: [[0, 5]],
};

function pick(r, opts) {
  let tot = 0; for (const [, w] of opts) tot += w;
  let x = r() * tot;
  for (const [v, w] of opts) { if ((x -= w) < 0) return v; }
  return opts[opts.length - 1][0];
}

// the key of each phrase of a chorale: home, then a neighbour, then another, then home
function phraseKey(homePc, minor, p) {
  if (minor) return [[homePc, true], [(homePc + 3) % 12, false], [(homePc + 7) % 12, true], [homePc, true]][p];
  return [[homePc, false], [(homePc + 7) % 12, false], [(homePc + 9) % 12, true], [homePc, false]][p];
}

function chordPcs(key, minor, deg, seventh) {
  const sc = minor ? MINOR : MAJOR;
  const pcs = [0, 2, 4, 6].slice(0, seventh ? 4 : 3).map((s) => {
    let pc = sc[(deg + s) % 7];
    if (minor && (deg === 4 || deg === 6) && pc === 10) pc = 11; // the raised leading tone
    return (key + pc) % 12;
  });
  return pcs; // root, third, fifth, (seventh)
}

function progression(r, minor, half) {
  const freeEnd = half ? 5 : 4; // the last chord chosen freely, before the cadence
  let ch;
  for (let tries = 0; tries < 40; tries++) {
    ch = [{ deg: 0, inv: 0 }];
    for (let k = 1; k <= freeEnd; k++) {
      const prev = ch[k - 1];
      let opts = NEXT[prev.deg];
      let deg = pick(r, opts);
      let inv = r() < 0.32 ? 1 : 0;
      if (deg === 6 || (minor && deg === 1)) inv = 1;           // vii°6, ii°6
      if (deg === 2 || deg === 5) inv = 0;
      if (deg === prev.deg && inv === prev.inv) inv = 1 - inv; // I to I6, not I to I
      if (deg === 6 && prev.deg === 4) deg = 0;
      ch.push({ deg, inv, seventh: deg === 4 && inv === 0 && r() < 0.3 });
    }
    const last = ch[freeEnd].deg;
    if (last === 0 || last === 5 || last === 2 || last === 3) break; // can lead to a predominant
  }
  const last = ch[freeEnd].deg;
  if (last === 4 || last === 6 || last === 1) ch[freeEnd] = { deg: 0, inv: 1 };
  let pre;
  if (ch[freeEnd].deg === 3) pre = { deg: 1, inv: 1 };
  else if (ch[freeEnd].deg === 2) pre = { deg: 3, inv: 0 };
  else pre = pick(r, [[{ deg: 1, inv: 1 }, 3], [{ deg: 3, inv: 0 }, 3], [{ deg: 3, inv: 1 }, 1]]);
  if (half) { ch.push(pre); ch.push({ deg: 4, inv: 0 }); }
  else { ch.push(pre); ch.push({ deg: 4, inv: 0, seventh: r() < 0.5 }); ch.push({ deg: 0, inv: 0, final: true }); }
  return ch;
}

const ivl = (a, b) => Math.abs(a - b) % 12;
const isPerfect = (a, b) => { const i = ivl(a, b); return i === 0 || i === 7; };

function voicings(c, key, minor) {
  const pcs = chordPcs(key, minor, c.deg, c.seventh);
  const lt = (key + 11) % 12;
  const bassPc = pcs[c.inv];
  const out = [];
  const tones = (lo, hi) => { const t = []; for (let m = lo; m <= hi; m++) if (pcs.includes(((m % 12) + 12) % 12)) t.push(m); return t; };
  const B = tones(...RANGE[0]).filter((m) => m % 12 === bassPc);
  const T = tones(...RANGE[1]), A = tones(...RANGE[2]), S = tones(...RANGE[3]);
  for (const b of B) for (const t of T) {
    if (t <= b || t - b > 19) continue;
    for (const a of A) {
      if (a <= t || a - t > 12) continue;
      for (const s of S) {
        if (s <= a || s - a > 12) continue;
        const v = [b, t, a, s], vp = v.map((m) => m % 12);
        const cnt = (pc) => vp.filter((x) => x === pc).length;
        if (!cnt(pcs[0]) || !cnt(pcs[1])) continue;
        if (c.seventh && cnt(pcs[3]) !== 1) continue;
        if (pcs.includes(lt) && cnt(lt) > 1) continue;
        let cost = 0;
        if (!cnt(pcs[2])) cost += c.seventh ? 1 : 3;
        if (cnt(pcs[1]) > 1) cost += c.inv === 1 ? 1.2 : 3;
        if (cnt(pcs[2]) > 1) cost += 1;
        if (c.final && vp[3] !== pcs[0]) cost += 40;
        for (let i = 0; i < 4; i++) cost += Math.abs(v[i] - CENTRE[i]) * 0.04;
        out.push({ v, cost });
      }
    }
  }
  return out;
}

function moveCost(p, n, pc, nc, key, sopTarget) {
  let cost = 0;
  const lt = (key + 11) % 12, tonic = key % 12;
  const pPcs = pc.pcs, sev = pc.chord.seventh ? pPcs[3] : -1;
  const dom = pc.chord.deg === 4 || pc.chord.deg === 6;
  for (let i = 0; i < 4; i++) {
    const d = n[i] - p[i], ad = Math.abs(d);
    if (ad === 6) cost += 30;
    if (ad === 3 && ((p[i] % 12 === (key + 8) % 12 && n[i] % 12 === lt) || (p[i] % 12 === lt && n[i] % 12 === (key + 8) % 12))) cost += 50; // augmented second
    if (i === 3) cost += ad === 0 ? 0.6 : ad <= 2 ? 0 : ad <= 4 ? 1.5 : ad === 5 ? 3 : ad <= 8 ? 7 : 40;
    else if (i === 0) cost += ad * 0.12 + (ad > 12 ? 40 : 0);
    else cost += ad * 0.6 + (ad > 4 ? 4 : 0) + (ad > 7 ? 30 : 0);
    // the leading tone rises to the tonic, the seventh falls
    if (dom && p[i] % 12 === lt && (nc.chord.deg === 0 || nc.chord.deg === 5)) {
      if (!(d === 1 && n[i] % 12 === tonic)) cost += i === 3 || i === 0 ? 60 : 6;
    }
    if (p[i] % 12 === sev && !(d === -1 || d === -2)) cost += 40;
    // overlapping: a voice may not pass where its neighbour just was
    if (i < 3 && n[i] >= p[i + 1]) cost += 15;
    if (i > 0 && n[i] <= p[i - 1]) cost += 15;
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const di = n[i] - p[i], dj = n[j] - p[j];
    if (!di && !dj) continue;
    if (isPerfect(n[j], n[i]) && isPerfect(p[j], p[i]) && ivl(n[j], n[i]) === ivl(p[j], p[i])) {
      cost += Math.sign(di) === Math.sign(dj) ? 1000 : 60; // parallel, or contrary, fifths and octaves
    }
  }
  const ds = n[3] - p[3], db = n[0] - p[0];
  if (ds && db && Math.sign(ds) === Math.sign(db) && isPerfect(n[3], n[0]) && Math.abs(ds) > 2) cost += 30; // hidden
  if (ds && db && Math.sign(ds) !== Math.sign(db)) cost -= 0.5;
  cost += Math.abs(n[3] - sopTarget) * 0.12;
  return cost;
}

// the cheapest voicing of a whole phrase, given where the voices stood before it
function voice(chords, key, minor, from, r) {
  const layers = chords.map((c) => ({ chord: c, pcs: chordPcs(key, minor, c.deg, c.seventh), vs: voicings(c, key, minor) }));
  const N = chords.length, arch = r() < 0.5;
  const targets = chords.map((c, k) => 67 + (arch ? Math.sin(Math.PI * k / (N - 1)) * 6 : (r() - 0.5) * 8) + (r() - 0.5) * 3);
  let prev = layers[0].vs.map((x) => ({ cost: x.cost + (from ? moveCost(from.v, x.v, from.layer, layers[0], key, targets[0]) : Math.abs(x.v[3] - targets[0]) * 0.12) + r() * 0.8, back: -1 }));
  const back = [prev];
  for (let k = 1; k < N; k++) {
    const L = layers[k], P = layers[k - 1], cur = [];
    for (let j = 0; j < L.vs.length; j++) {
      let best = 1e9, bi = -1;
      const nv = L.vs[j].v;
      for (let i = 0; i < P.vs.length; i++) {
        if (prev[i].cost >= best) continue;
        const c = prev[i].cost + moveCost(P.vs[i].v, nv, P, L, key, targets[k]);
        if (c < best) { best = c; bi = i; }
      }
      cur.push({ cost: best + L.vs[j].cost + r() * 0.8, back: bi });
    }
    back.push(cur); prev = cur;
  }
  let bi = 0; for (let j = 1; j < prev.length; j++) if (prev[j].cost < prev[bi].cost) bi = j;
  const out = new Array(N);
  for (let k = N - 1; k >= 0; k--) { out[k] = layers[k].vs[bi].v.slice(); bi = back[k][bi].back; }
  return { voicing: out, layers };
}

function scaleUp(key, minor) { return (minor ? [0, 2, 3, 5, 7, 9, 11] : MAJOR).map((x) => (x + key) % 12); }
function scaleDown(key, minor) { return (minor ? MINOR : MAJOR).map((x) => (x + key) % 12); }

const parallelBad = (a1, b1, a2, b2) => {
  const da = a2 - a1, db = b2 - b1;
  if (!da || !db || Math.sign(da) !== Math.sign(db)) return false;
  return isPerfect(a1, b1) && isPerfect(a2, b2) && ivl(a1, b1) === ivl(a2, b2);
};

const cache = new Map();

// one phrase of the chorale that is sounding at this moment: notes as {at, len, voice, midi} in eighths
export function phrase(homePc, minorHome, chorale, p, seedKey) {
  const id = `${seedKey}:${homePc}:${minorHome}:${chorale}:${p}`;
  if (cache.has(id)) return cache.get(id);
  const before = p > 0 ? phrase(homePc, minorHome, chorale, p - 1, seedKey) : null;
  const r = rng((chorale * 2654435761 + p * 97 + seedKey * 7919) >>> 0);
  const [key, minor] = phraseKey(homePc, minorHome, p);
  const half = p === 0;
  const chords = progression(r, minor, half);
  const from = before ? { v: before.last, layer: before.lastLayer } : null;
  const { voicing, layers } = voice(chords, key, minor, from, r);
  const last = voicing[voicing.length - 1].slice();
  if (p === PHRASES - 1 && minor) { // a Picardy third to close a chorale in minor
    const third = (key + 3) % 12;
    const fin = voicing[voicing.length - 1];
    for (let i = 0; i < 4; i++) if (fin[i] % 12 === third) fin[i] += 1;
  }
  // passing tones: fill a third in eighth notes where it breaks no rule
  const notes = [];
  const up = scaleUp(key, minor), down = scaleDown(key, minor);
  const N = voicing.length;
  for (let k = 0; k < N; k++) {
    const v = voicing[k], at = 2 * k, len = k === N - 1 ? PHRASE_STEPS - at : 2;
    if (k === N - 1) { for (let i = 0; i < 4; i++) notes.push({ at, len, voice: i, midi: v[i] }); break; }
    const nx = voicing[k + 1], second = v.slice(), used = [];
    for (const i of [3, 0, 2, 1]) {
      if (used.length >= 2) break;
      const d = nx[i] - v[i], ad = Math.abs(d);
      const prob = [0.5, 0.35, 0.35, 0.5][i];
      if ((ad === 3 || ad === 4) && r() < prob) {
        const sc = d > 0 ? up : down;
        let pass = -1;
        for (let m = Math.min(v[i], nx[i]) + 1; m < Math.max(v[i], nx[i]); m++) if (sc.includes(m % 12)) { if (pass < 0) pass = m; else { pass = -2; break; } }
        if (pass < 0) continue;
        const trial = second.slice(); trial[i] = pass;
        let ok = true;
        for (let j = 0; j < 4 && ok; j++) {
          if (j === i) continue;
          if (parallelBad(trial[i], trial[j], nx[i], nx[j]) || parallelBad(v[i], v[j], trial[i], trial[j])) ok = false;
          if ((j > i && trial[j] <= trial[i]) || (j < i && trial[j] >= trial[i])) ok = false;
        }
        if (ok) { second[i] = pass; used.push(i); }
      } else if (i === 0 && d === 0 && v[0] - 12 >= RANGE[0][0] && r() < 0.25) {
        second[0] = v[0] - 12; used.push(0); // the continuo drops an octave
      }
    }
    for (let i = 0; i < 4; i++) {
      if (second[i] !== v[i]) { notes.push({ at, len: 1, voice: i, midi: v[i] }); notes.push({ at: at + 1, len: 1, voice: i, midi: second[i] }); }
      else notes.push({ at, len, voice: i, midi: v[i] });
    }
  }
  const out = { notes, chords, voicing, key, minor, last, lastLayer: layers[layers.length - 1] };
  cache.set(id, out);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return out;
}
