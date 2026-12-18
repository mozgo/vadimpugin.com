// The places of the garden, one for each dimension (Dec 18, Vadim: "each time a different location",
// not one garden whose colour changes). Enter any work and you go one dimension down, into the next
// place: the alley of mascarons, the court of cartouches, the fountain, the labyrinth, the belvedere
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
      out.push({ x: ax * d + px * side * 2.45, z: az * d + pz * side * 2.45, y: 1.88, s: 0.6, face: [-px * side, -pz * side], w: 1 + ((k + di + (side > 0 ? 1 : 0)) % 2) });
    }));
  });
  return out;
}

export const PLACES = [
  { key: 'alley', element: 'metal', name: 'The Alley of Mascarons', works: ['the-gatekeeper', 'watch-bird', 'supreme-misleader'], slots: alleySlots() },
  { key: 'cartouches', element: 'earth', name: 'The Court of Cartouches', works: ['the-walled-garden', 'attachment', 'the-pan-and-his-arms', 'baroque-opera'],
    slots: diag(8.25, 2.7, 0.78, (q) => q) },
  { key: 'fountain', element: 'water', name: 'The Fountain', works: ['engagement', 'profiling'], jet: 3.2,
    // the two face each other across the fountain
    slots: diag(5.5, 2.08, 0.72, (q) => (q === 0 ? 0 : 1), [0, 2]) },
  { key: 'labyrinth', element: 'wood', name: 'The Labyrinth', works: ['fold'], start: 8.95, view: 3.4,
    slots: [{ x: 0, z: 0, y: 2.25, s: 0.92, face: null, w: 0 }] },
  { key: 'belvedere', element: 'metal', name: 'The Belvedere', works: ['supreme-misleader', 'attachment'],
    pal: { hedge: ['#d9c79c', '#efe3c2', '#fff4da', '#b59f72'], stone: '#efe6d2', accent: '#f0c75a', glow: '#ffe7b0', sky: '#08060a', broderie: '#f3e2b0' },
    slots: diag(7.0, 1.95, 0.75, (q) => q % 2) },
  { key: 'datalake', element: 'water', name: 'The Data Lake', works: ['profiling', 'attachment'],
    pal: { sky: '#000608', hedge: ['#0b3b3e', '#105257', '#17707a', '#082a2c'], water: '#38f2d0', glow: '#9dffe9', accent: '#d6fff6', broderie: '#5ff5da', gravel: '#4e8f8f', stone: '#6fa3a3' },
    slots: diag(7.4, 2.1, 0.8, (q) => q % 2) },
  { key: 'chinese', element: 'fire', name: 'The Garden beyond the Firewall', works: ['watch-bird'],
    pal: { hedge: ['#8e1c14', '#b0281a', '#c8402a', '#6e140e'], stone: '#cbbfa6', accent: '#f1c24b', glow: '#ffcf7a', broderie: '#e0c27a', gravel: '#b9ad94', ground: '#120806', sky: '#07040a', water: '#7fd1b0' },
    slots: diag(7.4, 2.45, 0.78, () => 0, [0, 2]) },
  { key: 'holycloud', element: 'metal', name: 'The Holy Cloud', works: 'all', last: true, open: true,
    pal: { sky: '#2a2c36', hedge: ['#f4f1ea', '#e6e2da', '#ffffff', '#d8d3c8'], ground: '#d9d6cf', gravel: '#ffffff', stone: '#f3efe6', glow: '#fff7e0', accent: '#ffd98a', water: '#ffffff' },
    slots: [] },
];
// the Holy Cloud holds every work, in a ring
export function slotsOf(p, nWorks) {
  const P = PLACES[p];
  if (P.key === 'holycloud') return ring(Math.max(1, nWorks), 7.6, 2.45, 0.72, Math.PI / 10);
  return P.slots;
}

// the works of each place, by index into works.json, in the order the place names them
export function placeIndex(works) {
  const ix = (id) => works.findIndex((w) => w.id === id);
  const own = PLACES.map((P) => (P.works === 'all' ? works.map((w, k) => k) : P.works.map(ix).filter((k) => k >= 0)));
  return { own };
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
