// Shared by the zone files (js/zones/zone-NN.js). Every visible text is a pair [Vietnamese, English].
// Words in {braces} are filled from the selected character (characters.js -> vocab):
//   {hero} name · {go} walk/swim · {item} one collectible · {items}/{itemS} plural · {rock}/{rockS}
//   {water}/{waterS} the blocking "~" tiles · {lake} · {tree} · {grove} · {place1}/{place2} · {dive} · {climbTitle} · {climb}
//   Capitalise the first letter ({Hero}, {Item}) to get a capitalised word.
// Map symbols: . empty · S start · B collectible · # rock · ~ water (or swamp / net) · T tree (or fern / coral)
// Loop levels (loops: true) have a block limit (maxBlocks) and a reference solution.
// Levels with `gen` are generated fresh each play (gen.js): kind 'spell' | 'hundred' | 'predict'.

export const L = (n, ...body) => ({ t: 'loop', n, body: body.map(b => (typeof b === 'string' ? { t: b } : b)) });
export const IF = (c, ...body) => ({ t: 'if', c, body: body.map(t => ({ t })) });
export const STAR = { t: 'call' };
export const P = (...b) => b.map(x => (typeof x === 'string' ? { t: x } : x));
export const FN_BLOCKS = ['up', 'right', 'down', 'left', 'call'];
// Big Bud Isle: the hero faces a way; Forward / Turn left / Turn right, Repeat until the goal, sensors
export const TURTLE = ['fwd', 'tl', 'tr'];
export const UNTIL = (...body) => ({ t: 'until', body: body.map(b => (typeof b === 'string' ? { t: b } : b)) });
// Event Tower (zone 12): an event rule "When c [body]" (c: 'F' wall · 'R' / 'U' pad · 'B' picked up), placed beside the main program
export const ON = (c, ...body) => ({ t: 'on', c, body: body.map(b => (typeof b === 'string' ? { t: b } : b)) });
