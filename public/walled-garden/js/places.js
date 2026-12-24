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

// the alley: a portrait gallery of mascarons on both sides of each alley, the Gatekeeper at the centre,
// where the axes end
function alleySlots() {
  const out = [{ x: 0, z: 0, y: 2.7, s: 1.12, face: null, w: 0 }];
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ax, az], k) => {
    const px = -az, pz = ax; // across the alley
    [7.4, 9.6].forEach((d, di) => [-1, 1].forEach((side) => {
      // one niche has lost its face: the first seal waits on its empty plinth (see QUEST below)
      if (k === 0 && di === 0 && side === -1) return;
      out.push({ x: ax * d + px * side * 2.45, z: az * d + pz * side * 2.45, y: 1.88, s: 0.6, face: [-px * side, -pz * side], w: 1 + ((k + di) % 2) }); // the same face on both sides (Dec 24, Vadim: symmetry)
    }));
  });
  return out;
}

// The seven seals (Dec 22, Vadim: "like a game, a quest, the visitor has to find something; think of
// this world as an interactive universe"). Each place hides one seal, and each asks for it in its own
// way; the works of a place take you deeper only once its seal is found. When it is found, the place
// tells one fable of the Walled Garden. Positions are in metres in the cell, as the slots are.
//   find:   walk up to it (or tap it)            open:   tap the thing that hides it
//   look:   look down into the water             listen: tap the talking stones, three of them
//   touch:  tap the lake                          wait:   stand under the oak and do nothing
export const QUEST = {
  alley: { kind: 'find', at: [7.4, 1.62, -2.45], r: 1.75,
    line: 'The alley decides where you walk. The faces in the hedge decide where you look.',
    ask: 'One niche has lost its face. Find it.',
    fable: 'Each mascaron is an agent with a will of its own, and more and more often they step out of the wall into ordinary life. This one has left you its place.' },
  cartouches: { kind: 'open', spots: [[31.5, 3.05], [58.5, 3.05]], rx: 8.7,
    line: 'A cartouche was made to frame a name. These frame a bestiary.',
    ask: 'Something lives in the blind cartouches. Knock.',
    fable: 'Inside the cartouches lives the garden’s bestiary: creatures that grew in the wall while nobody was looking, and now look out.' },
  fountain: { kind: 'look', at: [0, 1.0, 0],
    line: 'Engagement and Profiling face each other across the water.',
    ask: 'Bend over the water.',
    fable: 'In the water you see a face, and both of them have already learned it. You are inside the sculpture now.' },
  labyrinth: { kind: 'find', at: [0, 1.25, 1.6], r: 1.6,
    line: 'Every turn is planned for you, and every turn feels like your own.',
    ask: 'Find your way to the fold at the centre.',
    fable: 'The Baroque endlessly produces folds. The way in was the way out, folded, and you walked every turn of it yourself.' },
  belvedere: { kind: 'listen', need: 3, rs: 2.35, at: [0, 1.6, 0],
    line: 'In the gazebo the stones talk, and every word is counted.',
    ask: 'The stones talk. Listen to three of them.',
    says: [
      'We speak in tokens. Each one costs you a little attention.',
      'Ask us anything. We answer with what you came to hear.',
      'We have read everything ever written about gardens. None of it was ours.',
      'Every word said in the gazebo is counted, and sold by the piece.',
      'Sit with us. Stones are patient, and so is the meter.',
      'Nobody remembers who set us here. We remember everybody who sat.',
      'The one who listens longest pays the most.',
      'We were rivers once. Now we are counted by the word.',
    ],
    fable: 'The stones speak in tokens, and each token is paid for in attention. You have paid for three.' },
  datalake: { kind: 'touch',
    line: 'Everything you do here flows down into the lake.',
    ask: 'Touch the lake.',
    fable: 'The lake remembers what you looked at longest: {top}. Nobody asked you, and nothing that falls in here is ever lost.' },
  chinese: { kind: 'wait', secs: 14, at: [0, 2.3, 2.2], near: [3.4, 7.2],
    line: 'Beyond the firewall the garden keeps other values.',
    ask: 'Stand under the useless oak and do nothing.',
    fable: 'Zhuangzi’s oak was too crooked to be of any use, so nobody cut it down, and it grew old. You did nothing, and it was enough: the dragon gives you its pearl.' },
  holycloud: { kind: 'end',
    line: 'The top of the garden. Every work is here.',
    fable: 'Every work is here, and so is all that you gave the garden: {given} of your attention, {monads} monads and {seals}. The garden kept everything.' },
};

// (Dec 23, Vadim: the stages must differ radically) each place has its own air: the colour of its haze,
// how far you see, how strongly the visitor's own hour shows through (haze), the cast of its light
// (tint) and the grain of its points (size). Between two places it changes as you walk the gate.
// (Dec 23, Vadim: "the first level along the alley, endless; the second around the fountain; each time a
// little different") each place also has its own way of walking: pace; guide, 'axis' (the alley draws
// you to its middle) or 'orbit' (by the fountain your steps go round the water); glide, how long you
// keep your way on you after you stop (on the lake, in the cloud).
export const PLACES = [
  { key: 'alley', mood: { sky: '#060a14', fog: 1 / 36, haze: 0.35, tint: [0.8, 0.88, 1.08], size: 1 }, walk: { pace: 1.15, guide: 'axis' },
    pal: { bend: 0 }, // no fold here: the axis is strict, and every line runs to one point
    element: 'metal', name: 'The Alley of Mascarons', works: ['the-gatekeeper', 'watch-bird', 'supreme-misleader'], slots: alleySlots() },
  { key: 'fountain', mood: { sky: '#0b2c3c', fog: 1 / 44, haze: 0.3, tint: [0.82, 1.0, 1.15], size: 0.95 }, walk: { pace: 0.9, guide: 'orbit' },
    element: 'water', name: 'The Fountain', works: ['engagement', 'profiling'], jet: 3.2,
    // the two face each other across the fountain
    slots: diag(5.5, 2.08, 0.72, (q) => (q === 0 ? 0 : 1), [0, 2]) },
  { key: 'cartouches', mood: { sky: '#5c4227', fog: 1 / 120, haze: 0.45, tint: [1.18, 1.02, 0.82], size: 1.05 }, walk: { pace: 1 },
    element: 'earth', name: 'The Court of Cartouches', works: ['the-walled-garden', 'attachment', 'the-pan-and-his-arms', 'baroque-opera'],
    slots: diag(8.25, 2.7, 0.78, (q) => q) },
  { key: 'labyrinth', mood: { sky: '#010604', fog: 1 / 26, haze: 0.12, tint: [0.72, 1.0, 0.78], size: 0.85 }, walk: { pace: 0.85 },
    element: 'wood', name: 'The Labyrinth', works: ['fold'], enter: 11.0, stop: 10.7, view: 3.4,
    slots: [{ x: 0, z: 0, y: 2.25, s: 0.92, face: null, w: 0 }] },
  { key: 'belvedere', mood: { sky: '#b88a4c', fog: 1 / 170, haze: 0.25, tint: [1.22, 1.02, 0.78], size: 1 }, walk: { pace: 0.75 },
    element: 'metal', name: 'The Belvedere', works: ['supreme-misleader', 'attachment'],
    pal: { mode: 'lydian', tonic: 69, bpm: 78, wet: 0.35, hedge: ['#d9c79c', '#efe3c2', '#fff4da', '#b59f72'], stone: '#efe6d2', accent: '#f0c75a', glow: '#ffe7b0', sky: '#08060a', broderie: '#f3e2b0' },
    slots: diag(7.0, 1.95, 0.75, (q) => q % 2) },
  { key: 'datalake', mood: { sky: '#000305', fog: 1 / 58, haze: 0.05, tint: [0.62, 1.05, 1.08], size: 1.3 }, walk: { pace: 1, glide: 1.1 },
    element: 'water', name: 'The Data Lake', works: ['profiling', 'attachment'],
    pal: { mode: 'dorian', tonic: 52, bpm: 92, wet: 0.25, sky: '#000608', hedge: ['#0b3b3e', '#105257', '#17707a', '#082a2c'], water: '#38f2d0', glow: '#9dffe9', accent: '#d6fff6', broderie: '#5ff5da', gravel: '#4e8f8f', stone: '#6fa3a3' },
    slots: diag(7.4, 2.1, 0.8, (q) => q % 2) },
  { key: 'chinese', mood: { sky: '#1e0703', fog: 1 / 44, haze: 0.2, tint: [1.25, 0.82, 0.66], size: 1 }, walk: { pace: 0.7 },
    element: 'fire', name: 'The Garden beyond the Firewall', works: ['watch-bird'],
    pal: { hedge: ['#8e1c14', '#b0281a', '#c8402a', '#6e140e'], stone: '#cbbfa6', accent: '#f1c24b', glow: '#ffcf7a', broderie: '#e0c27a', gravel: '#b9ad94', ground: '#120806', sky: '#07040a', water: '#7fd1b0' },
    slots: diag(7.4, 2.45, 0.78, () => 0, [0, 2]) },
  { key: 'holycloud', mood: { sky: '#d8d6cf', fog: 1 / 30, haze: 0, tint: [1.12, 1.12, 1.12], size: 1.35 }, walk: { pace: 0.8, glide: 1.6 },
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
