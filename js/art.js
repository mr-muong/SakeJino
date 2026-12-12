// Drawing helpers. Everything character-specific comes from characters.js,
// so the board, map and home follow whichever character the child picked.
import { state } from './store.js';
import { characterById } from './characters.js';

export const current = () => characterById(state.hero);

// Hero picture. `who` lets a picker draw a character that is not selected yet.
export const hero = (cls = '', who = current()) => who.svg(cls);

// Kept for places that always mean the robot mascot (app icon, brand).
export const bip = (cls = '') => characterById('bip').svg(cls);

export const item = () => current().item();

export function tileArt(c, zoneTheme) {
  const ch = current();
  if (c === 'B') return ch.item();
  const art = ch.tiles[c];
  if (!art) return '';
  if (typeof art === 'function') return art();
  return (art[zoneTheme] || Object.values(art)[0])();
}

export const ground = zoneTheme => {
  const g = current().ground;
  return g[zoneTheme] || Object.values(g)[0];
};

// ── Home: 6 stages by total stars ──
export const HOME_STEPS = [0, 5, 15, 25, 40, 55];
export const homeStage = stars => HOME_STEPS.filter(s => stars >= s).length - 1;
export const home = stage => current().home(stage);

// ── Island map: positions of the 6 zones ──
export const ZONE_POS = [
  { x: 18, y: 70 }, { x: 38, y: 46 }, { x: 22, y: 26 }, { x: 56, y: 22 }, { x: 78, y: 40 }, { x: 74, y: 70 },
];

export const islandMap = () => `
<svg class="island-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M8 62 Q4 30 26 14 Q50 2 74 10 Q96 20 94 48 Q96 82 70 90 Q40 98 20 88 Q8 80 8 62Z" fill="var(--sand)" stroke="var(--sand-dark)" stroke-width="1.2"/>
  <path d="M14 60 Q12 34 30 22 Q50 12 70 18 Q88 26 87 48 Q88 76 66 82 Q40 88 24 80 Q14 72 14 60Z" fill="var(--grass)"/>
  <path d="M${ZONE_POS.map(p => `${p.x} ${p.y}`).join(' L')}" stroke="var(--path)" stroke-width="1.2" stroke-dasharray="2 2" fill="none" stroke-linecap="round"/>
</svg>`;
