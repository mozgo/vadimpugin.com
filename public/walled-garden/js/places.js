// The places of the garden, one for each dimension (Dec 18, Vadim: "each time a different location",
// not one garden whose colour changes). Enter any work and you go one dimension down, into the next
// place: the alley of mascarons, the fountain, the court of cartouches, the labyrinth, the belvedere
// where the talking stones sit, the data lake, the Chinese garden beyond the firewall, and last, the
// Holy Cloud at the top of the garden, which holds every work and has no garden under it.
//
// Each place keeps its own works, and says where they stand in its cell: slots, in metres from the
// centre of the cell, each with a height, a size and the way it faces (null: it turns to you).
// The plans come from Vadim's Baroque Garden Cutter: the allée with its palissades and niches, the
// exedra, the round point with its fountain, the snail and the maze, the gloriette, the water parterre.

const Q = Math.SQRT1_2;
const ring = (n, r, y, s, a0 = 0, w = (k) => k) => Array.from({ length: n }, (_, k) => {
  const a = a0 + k / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
  return { x, z, y, s, face: [-Math.cos(a), -Math.sin(a)], w: w(k) };
});
const diag = (r, y, s, w, which = [0, 1, 2, 3]) => which.map((q) => {
  const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
  return { x: sx * r * Q, z: sz * r * Q, y, s, face: [-sx * Q, -sz * Q], w: w(q) };
});

// the alley (Dec 24, Vadim: "make the first story an endless alley that you walk along"): one straight walk
// between two hedges, a mascaron in every niche, the same face on both sides
export const NICHES = [-10, -6, -2, 2, 6, 10];
function alleySlots() {
  const out = [];
  NICHES.forEach((z, k) => [-1, 1].forEach((side) => out.push({ x: side * 2.75, z, y: 1.88, s: 0.6, face: [-side, 0], w: k % 3 })));
  return out;
}

// what each place says as you come in. (Dec 24, Vadim: the search for the missing face and its floating seal
// were unclear) Nothing has to be found and no gate is shut: every place is open, and you walk on when you like
export const LINES = {
  alley: { line: 'The alley decides where you walk. The faces in the hedge decide where you look.' },
  cartouches: { line: 'A cartouche was made to frame a name. These frame a bestiary.' },
  fountain: { line: 'Engagement and Profiling face each other across the water.' },
  labyrinth: { line: 'Every turn is planned for you, and every turn feels like your own.' },
  belvedere: { line: 'In the gazebo the stones talk, and every word is counted.',
    says: [
      'We speak in tokens. Each one costs you a little attention.',
      'Ask us anything. We answer with what you came to hear.',
      'We have read everything ever written about gardens. None of it was ours.',
      'Every word said in the gazebo is counted, and sold by the piece.',
      'Sit with us. Stones are patient, and so is the meter.',
      'Nobody remembers who set us here. We remember everybody who sat.',
      'The one who listens longest pays the most.',
      'We were rivers once. Now we are counted by the word.',
    ] },
  datalake: { line: 'Everything you do here flows down into the lake.' },
  chinese: { line: 'Beyond the firewall the garden keeps other values.' },
  holycloud: { line: 'The top of the garden. Every work is here.',
    end: 'Every work is here, and so is all that you gave the garden: {given} of your attention. The garden kept everything.' },
};

// (Dec 23, Vadim: the stages must differ radically) each place has its own air: the colour of its haze,
// how far you see, how strongly the visitor's own hour shows through (haze), the cast of its light
// (tint) and the grain of its points (size). Between two places it changes as you walk the gate.
export const PLACES = [
  { key: 'alley', mood: { sky: '#060a14', fog: 1 / 30, haze: 0.35, tint: [0.8, 0.88, 1.08], size: 1 },
    pal: { bend: 0 }, // no fold here: the axis is strict, and every line runs to one point
    element: 'metal', name: 'The Alley of Mascarons', works: ['the-gatekeeper', 'watch-bird', 'supreme-misleader'], slots: alleySlots() },
  { key: 'fountain', mood: { sky: '#0b2c3c', fog: 1 / 44, haze: 0.3, tint: [0.82, 1.0, 1.15], size: 0.95 },
    element: 'water', name: 'The Fountain', works: ['engagement', 'profiling'], jet: 3.2,
    // the two face each other across the fountain
    slots: diag(5.5, 2.08, 0.72, (q) => (q === 0 ? 0 : 1), [0, 2]) },
  { key: 'cartouches', mood: { sky: '#5c4227', fog: 1 / 120, haze: 0.45, tint: [1.18, 1.02, 0.82], size: 1.05 },
    element: 'earth', name: 'The Court of Cartouches', works: ['the-walled-garden', 'attachment', 'the-pan-and-his-arms', 'baroque-opera'],
    slots: diag(8.25, 2.7, 0.78, (q) => q) },
  { key: 'labyrinth', mood: { sky: '#010604', fog: 1 / 26, haze: 0.12, tint: [0.72, 1.0, 0.78], size: 0.85 },
    element: 'wood', name: 'The Labyrinth', works: ['fold'], enter: 11.0, stop: 10.7, view: 3.4,
    slots: [{ x: 0, z: 0, y: 2.25, s: 0.92, face: null, w: 0 }] },
  { key: 'belvedere', mood: { sky: '#b88a4c', fog: 1 / 170, haze: 0.25, tint: [1.22, 1.02, 0.78], size: 1 },
    element: 'metal', name: 'The Belvedere', works: ['supreme-misleader', 'attachment'],
    pal: { mode: 'lydian', tonic: 69, bpm: 78, wet: 0.35, hedge: ['#d9c79c', '#efe3c2', '#fff4da', '#b59f72'], stone: '#efe6d2', accent: '#f0c75a', glow: '#ffe7b0', sky: '#08060a', broderie: '#f3e2b0' },
    slots: diag(7.0, 1.95, 0.75, (q) => q % 2) },
  { key: 'datalake', mood: { sky: '#000305', fog: 1 / 58, haze: 0.05, tint: [0.62, 1.05, 1.08], size: 1.3 },
    element: 'water', name: 'The Data Lake', works: ['profiling', 'attachment'],
    pal: { mode: 'dorian', tonic: 52, bpm: 92, wet: 0.25, sky: '#000608', hedge: ['#0b3b3e', '#105257', '#17707a', '#082a2c'], water: '#38f2d0', glow: '#9dffe9', accent: '#d6fff6', broderie: '#5ff5da', gravel: '#4e8f8f', stone: '#6fa3a3' },
    slots: diag(7.4, 2.1, 0.8, (q) => q % 2) },
  { key: 'chinese', mood: { sky: '#1e0703', fog: 1 / 44, haze: 0.2, tint: [1.25, 0.82, 0.66], size: 1 },
    element: 'fire', name: 'The Garden beyond the Firewall', works: ['watch-bird'],
    pal: { hedge: ['#8e1c14', '#b0281a', '#c8402a', '#6e140e'], stone: '#cbbfa6', accent: '#f1c24b', glow: '#ffcf7a', broderie: '#e0c27a', gravel: '#b9ad94', ground: '#120806', sky: '#07040a', water: '#7fd1b0' },
    slots: diag(7.4, 2.45, 0.78, () => 0, [0, 2]) },
  { key: 'holycloud', mood: { sky: '#d8d6cf', fog: 1 / 30, haze: 0, tint: [1.12, 1.12, 1.12], size: 1.35 },
    element: 'metal', name: 'The Holy Cloud', works: 'all', last: true, open: true,
    pal: { mode: 'major', tonic: 72, bpm: 40, wet: 0.95, sky: '#2a2c36', hedge: ['#f4f1ea', '#e6e2da', '#ffffff', '#d8d3c8'], ground: '#d9d6cf', gravel: '#ffffff', stone: '#f3efe6', glow: '#fff7e0', accent: '#ffd98a', water: '#ffffff' },
    slots: [] },
];
// the Holy Cloud holds every work, in a ring
export function slotsOf(p, nWorks) {
  const P = PLACES[p];
  if (P.key === 'holycloud') return ring(Math.max(1, nWorks), 7.6, 2.45, 0.72, 0); // none on the axes: the way in stays clear
  return P.slots;
}

// the works of each place, by index into works.json, in the order the place names them
export function placeIndex(works) {
  const ix = (id) => works.findIndex((w) => w.id === id);
  const own = PLACES.map((P) => (P.works === 'all' ? works.map((w, k) => k) : P.works.map(ix).filter((k) => k >= 0)));
  return { own };
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
