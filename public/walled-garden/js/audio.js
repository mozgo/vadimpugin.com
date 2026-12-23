// The music of the garden. A ground bass with a harpsichord over it, in the key of the phase you
// are in: its note of the pentatonic scale is the tonic. Every note is placed on the world's clock,
// not on this page's, so whoever is in the garden anywhere hears the same chord at the same moment:
// a pre-established harmony. Over it, the small perceptions: droplets too small to hear one by one,
// which near the fountain add up to a roar.

import { hash2, clamp } from './util.js';
import { phrase, PHRASE_STEPS, PHRASES } from './chorale.js';

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
};
const PENTA = [0, 2, 4, 7, 9];
const BPM = { wood: 72, fire: 88, earth: 58, metal: 66, water: 56 }; // quarter notes a minute
const SEED = { wood: 1, fire: 2, earth: 3, metal: 4, water: 5 };
const PAN = [0, -0.35, 0.35, 0.1];  // bass, tenor, alto, soprano: each voice in its own place
const LOUD = [0.075, 0.05, 0.05, 0.065];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const epochNow = () => (performance.timeOrigin + performance.now()) / 1000;

function silentWavUrl() {
  const n = 2205, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true);
  v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

export class Music {
  constructor() { this.on = false; this.el = null; this.fountain = 0; this.clarity = 0; this.lastStep = -1; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not there */ }
    try { // lets the iPhone play through its silent switch
      const a = new Audio(silentWavUrl()); a.loop = true; a.setAttribute('playsinline', ''); a.volume = 0.01; a.play().catch(() => {}); this.unlock = a;
    } catch (e) { /* fine */ }
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.dry = ctx.createGain(); this.dry.connect(this.master);
    this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(3.4); this.wet = ctx.createGain(); this.wet.gain.value = 0.55;
    this.verb.connect(this.wet); this.wet.connect(this.master);
    this.send = ctx.createGain(); this.send.connect(this.verb);
    // the roar: noise through a band, as loud as the fountain is near
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
    this.roarF = ctx.createBiquadFilter(); this.roarF.type = 'bandpass'; this.roarF.frequency.value = 900; this.roarF.Q.value = 0.6;
    this.roar = ctx.createGain(); this.roar.gain.value = 0;
    ns.connect(this.roarF); this.roarF.connect(this.roar); this.roar.connect(this.dry); this.roar.connect(this.send); ns.start();
    this.noiseBuf = nb;
    this.on = true;
    this.master.gain.setTargetAtTime(0.85, ctx.currentTime, 1.5);
    this.timer = setInterval(() => this.tick(), 90);
    this.dropTimer = setInterval(() => this.drops(), 50);
  }

  impulse(sec) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    return b;
  }

  setMuted(m) {
    if (!this.ctx) return;
    this.muted = m;
    this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.3);
  }
  setElement(el) {
    this.el = el; this.scale = SCALES[el.mode]; this.lastStep = -1;
    // a place may tune its element otherwise (its own mode, tonic, tempo and room), so that two places of
    // one element still do not sound alike
    this.eighth = 30 / (el.bpm || BPM[el.key]); this.minor = el.mode === 'dorian' || el.mode === 'aeolian';
    if (this.ctx) this.wet.gain.setTargetAtTime(el.wet ?? (el.key === 'water' ? 0.9 : el.key === 'earth' ? 0.3 : 0.55), this.ctx.currentTime, 1);
  }
  setNear(fountain, clarity) {
    this.fountain = fountain; this.clarity = clarity;
    if (this.ctx) this.roar.gain.setTargetAtTime(0.004 + 0.07 * fountain * fountain, this.ctx.currentTime, 0.4);
  }

  note(deg, oct = 0) { // a degree of the scale (can run past 7) above the tonic
    const s = this.scale, o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7;
    return this.el.tonic + s[i] + 12 * (o + oct);
  }

  tick() {
    if (!this.ctx || !this.el || this.ctx.state !== 'running') return;
    const now = epochNow(), ac = this.ctx.currentTime, ahead = 0.35, E = this.eighth;
    const first = Math.ceil(now / E), last = Math.floor((now + ahead) / E);
    for (let st = Math.max(first, this.lastStep + 1); st <= last; st++) {
      this.lastStep = st;
      const when = ac + (st * E - now);
      this.step(st, when);
    }
  }

  // the chorale sounding now: phrase and chorale are counted on the world's clock
  step(st, when) {
    const el = this.el, E = this.eighth;
    const ph = Math.floor(st / PHRASE_STEPS), pos = st - ph * PHRASE_STEPS;
    const chorale = Math.floor(ph / PHRASES), p = ph - chorale * PHRASES;
    const music = phrase(el.tonic % 12, this.minor, chorale, p, SEED[el.key]);
    for (const n of music.notes) {
      if (n.at !== pos) continue;
      const m = n.midi;
      const loud = LOUD[n.voice] * (n.voice === 3 ? 1 + 0.6 * this.clarity : 1);
      this.sing(m, when, n.len * E, loud, n.voice);
    }
  }

  // one voice of the chorale: an organ where the phase is soft, a harpsichord or bells where it is bright
  sing(m, when, dur, gain, v) {
    const k = this.el.key;
    if (k === 'fire') return this.pluck(m, when, Math.max(dur * 1.6, 1.1), gain * 1.3, v === 0 ? 'bass' : 'lead', PAN[v]);
    if (k === 'metal') return this.pluck(m, when, Math.max(dur * 2.2, 1.6), gain * 1.2, v === 0 ? 'bass' : 'lead', PAN[v]);
    const ctx = this.ctx, f = mtof(m);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter(), out = ctx.createGain();
    o1.type = k === 'earth' ? 'square' : 'triangle'; o2.type = 'sine';
    o1.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = k === 'water' ? 0.15 : 0.3;
    lp.type = 'lowpass'; lp.frequency.value = k === 'earth' ? 1100 : k === 'water' ? 1500 : 2400; lp.Q.value = 0.4;
    const a = 0.035, rel = 0.12, hold = Math.max(dur - 0.02, a + 0.01);
    out.gain.setValueAtTime(0, when); out.gain.linearRampToValueAtTime(gain, when + a);
    out.gain.setValueAtTime(gain * 0.92, when + hold * 0.6); out.gain.linearRampToValueAtTime(gain * 0.85, when + hold);
    out.gain.linearRampToValueAtTime(0, when + hold + rel);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = PAN[v]; out.connect(pan); pan.connect(this.dry); pan.connect(this.send); }
    else { out.connect(this.dry); out.connect(this.send); }
    for (const o of [o1, o2]) { o.start(when); o.stop(when + hold + rel + 0.05); }
  }

  voice(type) {
    return { wood: ['triangle', 'sawtooth'], fire: ['sawtooth', 'square'], earth: ['square', 'triangle'], metal: ['sine', 'sine'], water: ['sine', 'triangle'] }[this.el.key];
  }

  pluck(m, when, dur, gain, role, panAt) {
    const ctx = this.ctx, f = mtof(m), el = this.el;
    const out = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    lp.type = 'lowpass';
    const bright = el.key === 'fire' ? 6500 : el.key === 'earth' ? 1800 : el.key === 'water' ? 2600 : 4200;
    lp.frequency.setValueAtTime(role === 'bass' ? 900 : bright, when);
    lp.frequency.exponentialRampToValueAtTime(role === 'bass' ? 220 : 700, when + 0.35);
    out.gain.setValueAtTime(0, when); out.gain.linearRampToValueAtTime(gain, when + 0.004);
    out.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    const [t1, t2] = this.voice();
    const nodes = [];
    if (el.key === 'metal') { // a bell: FM
      const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
      car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, when); mg.gain.exponentialRampToValueAtTime(f * 0.05, when + dur);
      mod.connect(mg); mg.connect(car.frequency); car.connect(lp); nodes.push(car, mod);
    } else {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o1.type = t1; o2.type = t2; o1.frequency.value = f; o2.frequency.value = f * 2.003; g2.gain.value = 0.35;
      o1.connect(lp); o2.connect(g2); g2.connect(lp); nodes.push(o1, o2);
    }
    lp.connect(out);
    if (pan) { pan.pan.value = panAt !== undefined ? panAt : role === 'bass' ? 0 : (hash2(Math.round(when * 100), 5) - 0.5) * 1.2; out.connect(pan); pan.connect(this.dry); pan.connect(this.send); }
    else { out.connect(this.dry); out.connect(this.send); }
    for (const n of nodes) { n.start(when); n.stop(when + dur + 0.05); }
  }

  pad(notes, when, dur) {
    const ctx = this.ctx;
    for (const m of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = this.el.key === 'fire' ? 'sawtooth' : 'triangle'; o.frequency.value = mtof(m);
      lp.type = 'lowpass'; lp.frequency.value = 700;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.022, when + 1.4); g.gain.linearRampToValueAtTime(0.0, when + dur + 0.8);
      o.connect(lp); lp.connect(g); g.connect(this.send); g.connect(this.dry);
      o.start(when); o.stop(when + dur + 1);
    }
  }

  drops() {
    if (!this.ctx || !this.el || this.muted || this.ctx.state !== 'running') return;
    const rate = 1.5 + 30 * this.fountain * this.fountain; // per second
    let n = 0; const p = rate * 0.05;
    n = Math.floor(p) + (Math.random() < p % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const ctx = this.ctx, when = ctx.currentTime + Math.random() * 0.05;
      const m = this.el.tonic + 24 + PENTA[(Math.random() * 5) | 0] + (Math.random() < 0.4 ? 12 : 0);
      const o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.type = 'sine'; o.frequency.setValueAtTime(mtof(m), when); o.frequency.exponentialRampToValueAtTime(mtof(m) * 0.82, when + 0.06);
      const gn = 0.006 + Math.random() * 0.018;
      g.gain.setValueAtTime(gn, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
      o.connect(g);
      if (pan) { pan.pan.value = Math.random() * 2 - 1; g.connect(pan); pan.connect(this.dry); pan.connect(this.send); } else { g.connect(this.dry); }
      o.start(when); o.stop(when + 0.09);
    }
  }

  chime(deg = 0) {
    if (!this.ctx || !this.el) return;
    const ctx = this.ctx, when = ctx.currentTime + 0.02, f = mtof(this.note(deg, 1));
    for (const [r, g0, d] of [[1, 0.06, 3.5], [2.76, 0.025, 1.6], [5.4, 0.012, 0.8]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * r; g.gain.setValueAtTime(g0, when); g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      o.connect(g); g.connect(this.dry); g.connect(this.send); o.start(when); o.stop(when + d);
    }
  }

  whoosh(up) {
    if (!this.ctx) return;
    const ctx = this.ctx, when = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(up ? 3000 : 180, when); f.frequency.exponentialRampToValueAtTime(up ? 150 : 5000, when + 1.6);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.5, when + 0.9); g.gain.linearRampToValueAtTime(0, when + 2.2);
    s.connect(f); f.connect(g); g.connect(this.dry); g.connect(this.send); s.start(when); s.stop(when + 2.3);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(up ? 110 : 880, when); o.frequency.exponentialRampToValueAtTime(up ? 880 : 55, when + 2);
    og.gain.setValueAtTime(0, when); og.gain.linearRampToValueAtTime(0.06, when + 0.6); og.gain.linearRampToValueAtTime(0, when + 2.2);
    o.connect(og); og.connect(this.send); o.start(when); o.stop(when + 2.3);
  }
}

export { clamp };
