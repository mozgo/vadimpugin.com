// The passage into a work (Dec 17, Vadim: "with lines"). The garden is cut into engraved lines, as
// in the mark: each line swells where the picture is bright, like a burin line on a plate. Then the
// lines lose the picture and run as waves on a 2:3 swing; inside the work they gather again, into
// the world of the work.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Engraving {
  constructor(el) {
    this.el = el; this.ctx = el.getContext('2d');
    this.snap = document.createElement('canvas');
    this.sctx = this.snap.getContext('2d', { willReadFrequently: true });
    this.lum = null; this.cols = 0; this.rows = 0; this.shown = false;
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    this.d = Math.min(devicePixelRatio || 1, 2);
    this.el.width = Math.floor(innerWidth * this.d); this.el.height = Math.floor(innerHeight * this.d);
  }
  // the frame just drawn, small, as brightness (call right after the frame is rendered)
  capture(src) {
    const cols = 120, rows = Math.max(40, Math.round(cols * innerHeight / Math.max(1, innerWidth)));
    if (this.snap.width !== cols || this.snap.height !== rows) { this.snap.width = cols; this.snap.height = rows; }
    try { this.sctx.drawImage(src, 0, 0, cols, rows); } catch (e) { return; }
    const px = this.sctx.getImageData(0, 0, cols, rows).data, n = cols * rows;
    if (!this.lum || this.lum.length !== n) this.lum = new Float32Array(n);
    for (let k = 0; k < n; k++) this.lum[k] = Math.pow((0.2126 * px[k * 4] + 0.7152 * px[k * 4 + 1] + 0.0722 * px[k * 4 + 2]) / 255, 0.55);
    this.cols = cols; this.rows = rows;
  }
  sample(u, v) {
    if (!this.lum) return 0.3;
    const x = clamp(Math.floor(u * this.cols), 0, this.cols - 1), y = clamp(Math.floor(v * this.rows), 0, this.rows - 1);
    return this.lum[y * this.cols + x];
  }
  // a: how much of the plate covers the garden; form: how far the lines follow the picture;
  // swell: how far they are thrown into waves; t: seconds; ink: the colour of the lines
  draw(a, form, swell, t, ink) {
    const c = this.ctx, d = this.d, Wp = this.el.width, Hp = this.el.height;
    if (a <= 0.002) { if (this.shown) { c.clearRect(0, 0, Wp, Hp); this.el.style.opacity = 0; this.shown = false; } return; }
    if (!this.shown) { this.el.style.opacity = 1; this.shown = true; }
    c.clearRect(0, 0, Wp, Hp);
    c.globalAlpha = a;
    c.fillStyle = '#050504'; c.fillRect(0, 0, Wp, Hp);
    c.fillStyle = ink;
    const gap = 6.5 * d, step = 5 * d, n = Math.ceil(Hp / gap) + 6, m = Math.ceil(Wp / step) + 1;
    const top = new Float32Array(m + 1), bot = new Float32Array(m + 1);
    c.beginPath();
    for (let r = -3; r < n; r++) {
      const y0 = r * gap, v = y0 / Hp;
      for (let k = 0; k <= m; k++) {
        const x = k * step, u = x / Wp;
        // the swing: two against three, as in the mark
        const wave = swell * gap * 4.5 * Math.sin(u * TAU * 2 + t * 1.1 + v * 7.0) * Math.sin(v * TAU * 3 - t * 0.8 + u * 5.0);
        const y = y0 + wave + swell * gap * 0.6 * Math.sin(u * 40 + r);
        const L = this.sample(u, clamp(y / Hp, 0, 0.999));
        const w = d * 0.45 + (1 - form) * d * 0.8 + form * L * gap * 0.82;
        top[k] = y - w / 2; bot[k] = y + w / 2;
      }
      c.moveTo(0, top[0]);
      for (let k = 1; k <= m; k++) c.lineTo(k * step, top[k]);
      for (let k = m; k >= 0; k--) c.lineTo(k * step, bot[k]);
      c.closePath();
    }
    c.fill();
    c.globalAlpha = 1;
  }
}
