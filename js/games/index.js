// All mini-games (no map, no arrows): one file per game in this folder, each exporting
//   export default { kind, icon, gen, screen, check, text, css }
//   kind   : the name used in a level's gen.kind (zones/zone-NN.js) and in the puzzle it makes (lv.kind)
//   gen    : (def, r, opts) -> puzzle, or null to try again. Pure: same seed -> same puzzle.
//   screen : (def, lv, H) -> stop(). Draws the game with kit.js (frame, dragDrop) and ends with H.win().
//   check  : (lv, id, bad) -> one-line summary. Used by tools/kiem-tra-man.mjs on 150 puzzles per level.
//   text   : extra UI words { key: [vi, en] }, merged into i18n.js; css: its own styles, added once to the page.
// A game may have only a gen (vorder makes an 'order' puzzle) or only a screen.
// To add a game: copy a small one (e.g. compound.js), then add it to the list below.
import order from './order.js';
import guess from './guess.js';
import jigsaw from './jigsaw.js';
import fixsum from './fixsum.js';
import sort from './sort.js';
import rules from './rules.js';
import pay from './pay.js';
import listen from './listen.js';
import pattern from './pattern.js';
import machine from './machine.js';
import group from './group.js';
import compound from './compound.js';
import pyramid from './pyramid.js';
import sudoku from './sudoku.js';
import balance from './balance.js';
import crossword from './crossword.js';
import cipher from './cipher.js';
import builder from './builder.js';
import place from './place.js';
import clock from './clock.js';
import jugs from './jugs.js';
import weigh from './weigh.js';
import lab from './lab.js';
import box from './box.js';
import piggy from './piggy.js';
import secret from './secret.js';
import signs from './signs.js';
import cashier from './cashier.js';
import bars from './bars.js';
import numword from './numword.js';
import vspell from './vspell.js';
import vsort from './vsort.js';
import punct from './punct.js';
import pairs from './pairs.js';
import vread from './vread.js';
import vorder from './vorder.js';
import coord from './coord.js';
import gridword from './gridword.js';
import fence from './fence.js';
import compass from './compass.js';
import polyline from './polyline.js';
import measure from './measure.js';
import calendar from './calendar.js';
import chart from './chart.js';
import chance from './chance.js';
import shapes from './shapes.js';
import wordprob from './wordprob.js';
import abc from './abc.js';
import lines from './lines.js';
import dayhours from './dayhours.js';
import mtable from './mtable.js';
import speak from './speak.js';
import read from './read.js';
import write from './write.js';
import num100 from './num100.js';
import sum3 from './sum3.js';
import solids from './solids.js';
import findx from './findx.js';
import part from './part.js';
import math3 from './math3.js';
import own from './own.js';

export const GAMES = [
  order, guess, jigsaw, fixsum, sort, rules, pay, listen,                          // zones 1-4
  pattern, machine, group, compound,                                                // zone 5
  pyramid, sudoku, balance, crossword, cipher, builder,                             // zone 6
  place, clock, jugs, weigh,                                                        // zones 7-8
  lab, box, piggy, secret, signs, cashier, bars, numword,                           // zone 9
  vspell, vsort, punct, pairs, vread, vorder,                                       // Vietnamese
  coord, gridword, fence, compass,                                                  // zone 10
  polyline, measure, calendar, chart, chance, shapes,                               // zone 11
  wordprob, abc, lines, dayhours, mtable, sum3, solids, num100, findx, part, math3, own, speak, read, write,                                                                    // school (door 1)
];

const byKind = (key) => Object.fromEntries(GAMES.filter(g => g[key]).map(g => [g.kind, g[key]]));
export const MINI_GENS = byKind('gen');            // gen.kind -> generator
export const SCREENS = byKind('screen');           // lv.kind -> screen
export const CHECKS = byKind('check');             // lv.kind -> check
export const GAME_ICONS = byKind('icon');
export const GAME_TEXT = Object.assign({}, ...GAMES.map(g => g.text || {}));
export const MINI_KINDS = new Set(Object.keys(SCREENS));

export const renderGame = (def, lv, H) => SCREENS[lv.kind](def, lv, H);

// Each game's own CSS, once, after css/style.css.
if (typeof document !== 'undefined' && !document.getElementById('games-css')) {
  const st = document.createElement('style');
  st.id = 'games-css';
  st.textContent = GAMES.filter(g => g.css).map(g => `/* ${g.kind} */\n${g.css}`).join('\n');
  document.head.append(st);
}
