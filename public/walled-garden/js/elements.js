// The five phases (wu xing). Each depth of the garden is one of them, in the generating
// order: wood feeds fire, fire makes earth, earth bears metal, metal carries water, water feeds wood.
// In the Walled Garden: wood = algorithms, fire = energy, earth = processors, metal = interfaces,
// water = data; attention sits in the centre. Each phase has its note of the pentatonic scale
// (jue, zhi, gong, shang, yu), the tonic of its music.

export const ELEMENTS = [
  {
    key: 'wood', han: '木', name: 'Wood', realm: 'algorithms', note: 'jue', tonic: 64, // E4
    sky: '#020d0a', horizon: '#0d2b22', fog: 0.018,
    hedge: ['#1f5236', '#2f6e43', '#4c8a4a', '#24452c'], ground: '#0c1a13', gravel: '#a9b48f',
    fill: '#3a1d17', broderie: '#c9bf78', stone: '#b9c1a6', water: '#7fe6c4', glow: '#c8ffe1',
    accent: '#ffe08a', eye: '#1a0c05', bend: 0.0055, motion: 'sway', broderieStyle: 'scroll',
    topiary: 'cone', arch: 'leaf', mode: 'major',
  },
  {
    key: 'fire', han: '火', name: 'Fire', realm: 'energy', note: 'zhi', tonic: 67, // G4
    sky: '#0d0206', horizon: '#3b0f0a', fog: 0.02,
    hedge: ['#6e1a10', '#9a2c14', '#c4501c', '#4a120c'], ground: '#160504', gravel: '#e2a76a',
    fill: '#2a0805', broderie: '#ffd060', stone: '#e8b47c', water: '#ffb04a', glow: '#ffd88a',
    accent: '#ff5a26', eye: '#ffde6a', bend: 0.011, motion: 'rise', broderieStyle: 'flame',
    topiary: 'flame', arch: 'gold', mode: 'lydian',
  },
  {
    key: 'earth', han: '土', name: 'Earth', realm: 'processors', note: 'gong', tonic: 60, // C4
    sky: '#0b0804', horizon: '#2b2012', fog: 0.017,
    hedge: ['#7d5a33', '#93693a', '#a97d4b', '#5d4226'], ground: '#17110a', gravel: '#dcc8a0',
    fill: '#3b2410', broderie: '#f0dfb4', stone: '#d3be93', water: '#e6c470', glow: '#ffe6a6',
    accent: '#c8642e', eye: '#2b1405', bend: 0.0, motion: 'still', broderieStyle: 'circuit',
    topiary: 'cube', arch: 'brick', mode: 'dorian',
  },
  {
    key: 'metal', han: '金', name: 'Metal', realm: 'interfaces', note: 'shang', tonic: 62, // D4
    sky: '#05060a', horizon: '#1d222b', fog: 0.016,
    hedge: ['#8f98a3', '#b4bcc6', '#d9dee5', '#6a727c'], ground: '#0a0c0f', gravel: '#c7ccd4',
    fill: '#101318', broderie: '#ffffff', stone: '#e6eaef', water: '#d2ecff', glow: '#ffffff',
    accent: '#8fb8ff', eye: '#0a1a40', bend: -0.0035, motion: 'glint', broderieStyle: 'star',
    topiary: 'crystal', arch: 'drape', mode: 'mixolydian',
  },
  {
    key: 'water', han: '水', name: 'Water', realm: 'data', note: 'yu', tonic: 57, // A3
    sky: '#01030a', horizon: '#05142c', fog: 0.012,
    hedge: ['#0f335e', '#17497e', '#1f629a', '#0b2444'], ground: '#020710', gravel: '#5f8cbf',
    fill: '#030b1c', broderie: '#86d6ff', stone: '#7395bb', water: '#5cc9ff', glow: '#a8ecff',
    accent: '#ffffff', eye: '#d9f6ff', bend: 0.021, motion: 'flow', broderieStyle: 'wave',
    topiary: 'drop', arch: 'drip', mode: 'aeolian',
  },
];

export const elementAt = (depth) => ELEMENTS[((depth % 5) + 5) % 5];
