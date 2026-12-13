// Zones and levels: one file per zone in js/zones/ (zone card + levels in play order).
// To add a zone: write js/zones/zone-NN.js (copy one), then add it to the list below.
// A zone not built yet has ready: false and no levels.
import * as z01 from './zones/zone-01.js';
import * as z02 from './zones/zone-02.js';
import * as z03 from './zones/zone-03.js';
import * as z04 from './zones/zone-04.js';
import * as z05 from './zones/zone-05.js';
import * as z06 from './zones/zone-06.js';
import * as z07 from './zones/zone-07.js';
import * as z08 from './zones/zone-08.js';
import * as z09 from './zones/zone-09.js';
import * as z10 from './zones/zone-10.js';
import * as z11 from './zones/zone-11.js';
import * as z12 from './zones/zone-12.js';

// Two islands per age: the first one easier, the second one harder (and it starts by reviewing the year before).
// `id` is only used inside the app (zone files say `isle: 'choi2'`); stars are kept per level, not per island.
export const ISLANDS = [
  { id: 'mam1', name: ['Đảo Mầm Non', 'Little Sprout Isle'], age: '5–6', icon: '🌱', ready: false },
  { id: 'mam2', name: ['Đảo Mầm Lớn', 'Big Sprout Isle'], age: '5–6', icon: '🌱', ready: false },
  { id: 'choi', name: ['Đảo Chồi Non', 'Little Bud Isle'], age: '7–8', icon: '🌿', ready: true },
  { id: 'choi2', name: ['Đảo Chồi Lớn', 'Big Bud Isle'], age: '7–8', icon: '🍃', ready: true },
  { id: 'la1', name: ['Đảo Lá Non', 'Little Leaf Isle'], age: '9–10', icon: '🍀', ready: false },
  { id: 'la2', name: ['Đảo Lá Lớn', 'Big Leaf Isle'], age: '9–10', icon: '🍀', ready: false },
  { id: 'cay1', name: ['Đảo Cây Non', 'Little Tree Isle'], age: '11–12', icon: '🌳', ready: false },
  { id: 'cay2', name: ['Đảo Cây Lớn', 'Big Tree Isle'], age: '11–12', icon: '🌳', ready: false },
  { id: 'rung1', name: ['Đảo Rừng Non', 'Young Forest Isle'], age: '13+', icon: '🏝️', ready: false },
  { id: 'rung2', name: ['Đảo Rừng Già', 'Old Forest Isle'], age: '13+', icon: '🏝️', ready: false },
];

const BUILT = [z01, z02, z03, z04, z05, z06, z07, z08, z09, z10, z11, z12];

export const ZONES = BUILT.map(m => m.zone);
export const LEVELS = BUILT.flatMap(m => m.levels);

export const levelById = id => LEVELS.find(l => l.id === id);
export const levelsOfZone = z => LEVELS.filter(l => l.zone === z);
export const zoneById = id => ZONES.find(z => z.id === id);
