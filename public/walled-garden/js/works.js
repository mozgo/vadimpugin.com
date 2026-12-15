// The works, as points. A photo cut from its studio wall becomes a relief: each kept pixel is a
// point, pushed forward by its distance from the silhouette's edge, so the object has a body when
// you walk round it. A photo of a room or a landscape is set in an oval cartouche with a gilt frame.

import { rng, shuffleInPlace } from './util.js';

const BASE = new URL('../', import.meta.url).href;

export async function loadWorks() {
  const res = await fetch(BASE + 'works.json');
  return res.json();
}

export function loadWorkPoints(work, gold) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, w, h).data;
      resolve(toPoints(work, px, w, h, gold));
    };
    img.onerror = reject;
    img.src = BASE + 'works/' + work.id + '.png';
  });
}

function toPoints(work, px, w, h, gold) {
  const cut = work.cut;
  const height = cut ? 2.7 : 2.5;
  const s = height / Math.max(h, w * 0.8);
  const keep = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (cut) keep[i] = px[i * 4 + 3] > 128 ? 1 : 0;
    else { const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h * 2 - 1; keep[i] = u * u + v * v < 1 ? 1 : 0; }
  }
  // distance from the edge (two-pass chamfer), for the relief
  const INF = 1e6, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = keep[i] ? INF : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!d[i]) continue;
    let m = d[i];
    if (x > 0) m = Math.min(m, d[i - 1] + 1); else m = Math.min(m, 1);
    if (y > 0) m = Math.min(m, d[i - w] + 1); else m = Math.min(m, 1);
    if (x > 0 && y > 0) m = Math.min(m, d[i - w - 1] + 1.414);
    if (x < w - 1 && y > 0) m = Math.min(m, d[i - w + 1] + 1.414);
    d[i] = m;
  }
  let dmax = 1;
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!d[i]) continue;
    let m = d[i];
    if (x < w - 1) m = Math.min(m, d[i + 1] + 1); else m = Math.min(m, 1);
    if (y < h - 1) m = Math.min(m, d[i + w] + 1); else m = Math.min(m, 1);
    if (x < w - 1 && y < h - 1) m = Math.min(m, d[i + w + 1] + 1.414);
    if (x > 0 && y < h - 1) m = Math.min(m, d[i + w - 1] + 1.414);
    d[i] = m; if (m > dmax) dmax = m;
  }
  const R = rng(w * 977 + h);
  const pos = [], col = [];
  // two points per pixel, a little apart, so a close look stays dense
  const per = cut ? 2 : 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!keep[i]) continue;
    const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2];
    const lum = (r + gg + b) / 765;
    for (let k = 0; k < per; k++) {
      const jx = (R() - 0.5), jy = (R() - 0.5);
      const X = (x + 0.5 + jx - w / 2) * s, Y = (h / 2 - y - 0.5 - jy) * s;
      let Z;
      if (cut) Z = Math.sqrt(d[i] / dmax) * 0.34 + (lum - 0.5) * 0.06;
      else { const u = X / (w * s / 2), v = Y / (h * s / 2); Z = 0.12 * (1 - u * u - v * v); }
      pos.push(X, Y, Z); col.push(r, gg, b, 0);
    }
  }
  if (!cut) { // a gilt cartouche frame, with little scrolls
    const A = w * s / 2, B = h * s / 2;
    for (let i = 0; i < 2600; i++) {
      const a = R() * Math.PI * 2, ring = R();
      const bump = 1 + 0.035 * Math.max(0, Math.sin(a * 12)) ** 3;
      const rr = (1.02 + ring * 0.1) * bump;
      const shine = 0.55 + 0.45 * Math.sin(ring * 9 + a * 3) ** 2;
      pos.push(Math.cos(a) * A * rr, Math.sin(a) * B * rr, 0.06 + Math.sin(ring * Math.PI) * 0.08);
      col.push(gold[0] * shine, gold[1] * shine, gold[2] * shine, 1);
    }
    // a shell crest on top
    for (let i = 0; i < 500; i++) {
      const a = Math.PI * (0.15 + 0.7 * R()), r = R() * 0.42;
      pos.push(Math.cos(a) * r, B * 1.12 + Math.sin(a) * r, 0.1);
      const f = 0.6 + 0.4 * Math.abs(Math.sin(a * 11));
      col.push(gold[0] * f, gold[1] * f, gold[2] * f, 1);
    }
  }
  const n = pos.length / 3;
  const P = new Float32Array(pos), Cc = new Uint8Array(col);
  shuffleInPlace(n, 0, [[P, 3], [Cc, 4]], R);
  return { pos: P, col: Cc, n, height: h * s, width: w * s };
}
