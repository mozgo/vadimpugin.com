// The way out (Dec 17, Vadim): the garden shows you your own path, from above. Where you went, where
// you stopped, which works you looked at and for how long: the report a platform keeps on each of us.
// Here it lives only in this page's memory, is drawn on this screen and is gone when you leave.
export class Trail {
  constructor() { this.pts = []; this.stops = []; this.looks = new Map(); this.dives = []; this.t = 0; this.acc = 0; this.still = 0; this.start = performance.now(); }
  // every quarter second, where you are
  step(dt, x, z, depth) {
    this.t += dt; this.acc += dt;
    if (this.acc < 0.25) return;
    const last = this.pts[this.pts.length - 1];
    const moved = last && last.d === depth ? Math.hypot(x - last.x, z - last.z) : 1;
    if (moved < 0.04) {
      this.still += this.acc;
      const s = this.stops[this.stops.length - 1];
      if (s && s.d === depth && Math.hypot(s.x - x, s.z - z) < 0.6) s.t += this.acc;
      else if (this.still > 1.5) this.stops.push({ x, z, d: depth, t: this.still });
    } else { this.still = 0; if (this.pts.length < 40000) this.pts.push({ x, z, d: depth }); }
    this.acc = 0;
  }
  look(key, k, x, z, depth, dt) {
    const o = this.looks.get(key) || { k, x, z, d: depth, t: 0 };
    o.t += dt; this.looks.set(key, o);
  }
  dive(x, z, depth) { this.dives.push({ x, z, d: depth }); }

  draw(canvas, works, S, ink, accent) {
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    const Wc = Math.max(10, Math.floor(box.width * dpr)), Hc = Math.max(10, Math.floor(box.height * dpr));
    canvas.width = Wc; canvas.height = Hc;
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, Wc, Hc);
    const all = [...this.pts, ...this.stops, ...this.dives, ...this.looks.values()];
    if (!all.length) return;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of all) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const pad = S * 0.7, span = Math.max(x1 - x0, z1 - z0, S) + pad * 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = Math.min(Wc, Hc) / span;
    const X = (x) => Wc / 2 + (x - cx) * k, Z = (z) => Hc / 2 + (z - cz) * k;
    // the walls and the pools of the cells, faint
    c.strokeStyle = ink; c.globalAlpha = 0.16; c.lineWidth = dpr;
    const i0 = Math.floor((cx - span / 2) / S) - 1, i1 = Math.ceil((cx + span / 2) / S) + 1;
    const j0 = Math.floor((cz - span / 2) / S) - 1, j1 = Math.ceil((cz + span / 2) / S) + 1;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const ox = X(i * S), oz = Z(j * S), h = S * 0.5 * k, g = 1.1 * k;
      c.beginPath();
      // four walls with a gate in the middle of each
      for (const [ax, az, bx, bz] of [[-h, -h, -g, -h], [g, -h, h, -h], [h, -h, h, -g], [h, g, h, h], [h, h, g, h], [-g, h, -h, h], [-h, h, -h, g], [-h, -g, -h, -h]]) { c.moveTo(ox + ax, oz + az); c.lineTo(ox + bx, oz + bz); }
      c.stroke();
      c.beginPath(); c.arc(ox, oz, 3.35 * k, 0, Math.PI * 2); c.stroke();
    }
    // the path: one hairline, fainter in each deeper garden
    c.globalAlpha = 1; c.lineWidth = 1.2 * dpr; c.lineJoin = 'round'; c.lineCap = 'round';
    let prev = null;
    for (const p of this.pts) {
      if (prev && prev.d === p.d && Math.hypot(p.x - prev.x, p.z - prev.z) < S * 0.6) {
        c.strokeStyle = ink; c.globalAlpha = Math.max(0.25, 0.9 - p.d * 0.18);
        c.beginPath(); c.moveTo(X(prev.x), Z(prev.z)); c.lineTo(X(p.x), Z(p.z)); c.stroke();
      }
      prev = p;
    }
    // where you stopped, sized by how long
    c.strokeStyle = accent; c.fillStyle = accent;
    for (const s of this.stops) {
      const r = Math.min(26, 3 + Math.sqrt(s.t) * 2.4) * dpr;
      c.globalAlpha = 0.18; c.beginPath(); c.arc(X(s.x), Z(s.z), r, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.8; c.lineWidth = dpr; c.stroke();
    }
    // the works you looked at, with the seconds you gave them
    c.globalAlpha = 1; c.fillStyle = ink; c.textBaseline = 'middle';
    const fs = Math.round(11 * dpr);
    for (const o of this.looks.values()) {
      if (o.t < 1) continue;
      const ox = X(o.x), oz = Z(o.z);
      c.beginPath(); c.arc(ox, oz, 3 * dpr, 0, Math.PI * 2); c.fill();
      c.font = `italic ${Math.round(14 * dpr)}px "Cormorant Garamond", Georgia, serif`;
      const title = (works[o.k] && works[o.k].title) || '';
      const right = ox < Wc * 0.62;
      c.textAlign = right ? 'left' : 'right';
      c.fillText(title, ox + (right ? 8 : -8) * dpr, oz - 6 * dpr);
      c.font = `${fs}px ui-monospace, Menlo, monospace`; c.globalAlpha = 0.65;
      c.fillText(fmt(o.t), ox + (right ? 8 : -8) * dpr, oz + 9 * dpr);
      c.globalAlpha = 1;
    }
    // where you went down into a work: the mark, small
    c.strokeStyle = accent; c.lineWidth = 1.1 * dpr;
    for (const v of this.dives) {
      const ox = X(v.x), oz = Z(v.z), a = 9 * dpr;
      c.beginPath();
      for (let s = 0; s <= 120; s++) { const t = s / 120 * Math.PI * 2, px = ox + a * Math.sin(2 * t), pz = oz - a * Math.sin(3 * t); s ? c.lineTo(px, pz) : c.moveTo(px, pz); }
      c.stroke();
    }
  }
  summary(works) {
    const looks = [...this.looks.values()].filter((o) => o.t >= 1).sort((a, b) => b.t - a.t);
    const parts = [fmt(this.t)];
    parts.push(looks.length + (looks.length === 1 ? ' work seen' : ' works seen'));
    if (looks[0] && works[looks[0].k]) parts.push('longest: ' + works[looks[0].k].title + ', ' + fmt(looks[0].t));
    return parts.join(' · ');
  }
}
const fmt = (s) => (s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min ' + String(Math.round(s % 60)).padStart(2, '0') + ' s');
