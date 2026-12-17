// The places of the garden. Each phase of the five is its own place, with its own architecture
// (built in garden.js) and its own works (Dec 17, Vadim: the places and the works in them must differ
// by theme). You start at the Gate. Enter a work and you go down into the place the work belongs to,
// so the garden is entered work by work. Now and then a cell holds a work from another place: a door.

export const PLACES = [
  { key: 'gate', element: 'earth', name: 'The Gate', works: ['the-gatekeeper', 'the-walled-garden'] },
  { key: 'labyrinth', element: 'wood', name: 'The Labyrinth', works: ['fold', 'engagement'] },
  { key: 'theatre', element: 'fire', name: 'The Theatre', works: ['baroque-opera', 'the-pan-and-his-arms'] },
  { key: 'belvedere', element: 'metal', name: 'The Belvedere', works: ['supreme-misleader', 'attachment'] },
  { key: 'grotto', element: 'water', name: 'The Grotto', works: ['profiling', 'watch-bird'] },
];

// which place each work belongs to, by index into works.json; works no place names go to the Gate
export function placeIndex(works) {
  const own = PLACES.map(() => []), of = works.map(() => 0);
  works.forEach((w, k) => {
    let p = PLACES.findIndex((P) => P.works.includes(w.id));
    if (p < 0) p = 0;
    own[p].push(k); of[k] = p;
  });
  return { own, of };
}
