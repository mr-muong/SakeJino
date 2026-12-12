// Playable characters. Each one brings its own world: hero art, collectible item,
// obstacle art, ground colours, home, story words and crash lines.
// Level texts use {tokens} (see `vocab`) so every level reads right for every character.
// To add a character: copy one entry, draw its SVGs, fill both languages, add it to CHARACTERS.

// ───────────────────────── Shared obstacle drawings (parameterised colours) ─────────────────────────
const rockArt = (fill, dark) => `
<svg class="tile-art" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M18 78 Q12 52 30 36 Q44 18 64 26 Q86 34 86 58 Q88 80 64 84 L30 84 Q20 84 18 78Z" fill="${fill}" stroke="${dark}" stroke-width="4"/>
  <path d="M36 44 Q46 36 58 40" stroke="#ffffff66" stroke-width="5" fill="none" stroke-linecap="round"/>
</svg>`;

const groundBlock = c => `<rect width="100" height="100" fill="${c}"/>`;

// ───────────────────────── Beep the robot ─────────────────────────
const bipSvg = (cls = '') => `
<svg class="bip hero hero-bip ${cls}" viewBox="0 0 100 100" aria-hidden="true">
  <line x1="50" y1="20" x2="50" y2="8" stroke="var(--bip-dark)" stroke-width="4" stroke-linecap="round"/>
  <circle class="bip-ant" cx="50" cy="8" r="6" fill="var(--accent)"/>
  <rect x="14" y="20" width="72" height="58" rx="20" fill="var(--bip-body)" stroke="var(--bip-dark)" stroke-width="4"/>
  <rect x="24" y="30" width="52" height="34" rx="12" fill="var(--bip-face)"/>
  <g class="bip-eyes">
    <ellipse cx="40" cy="46" rx="6" ry="7.5" fill="var(--bip-eye)"/>
    <ellipse cx="60" cy="46" rx="6" ry="7.5" fill="var(--bip-eye)"/>
    <circle cx="42" cy="43" r="2.2" fill="#fff"/><circle cx="62" cy="43" r="2.2" fill="#fff"/>
  </g>
  <path class="bip-mouth" d="M43 56 Q50 61 57 56" stroke="var(--bip-eye)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="26" y="78" width="14" height="12" rx="5" fill="var(--bip-dark)"/>
  <rect x="60" y="78" width="14" height="12" rx="5" fill="var(--bip-dark)"/>
  <circle cx="14" cy="50" r="6" fill="var(--bip-dark)"/><circle cx="86" cy="50" r="6" fill="var(--bip-dark)"/>
</svg>`;

const batterySvg = () => `
<svg class="tile-art item" viewBox="0 0 100 100" aria-hidden="true">
  <rect x="40" y="14" width="20" height="10" rx="3" fill="var(--bat-dark)"/>
  <rect x="28" y="22" width="44" height="64" rx="10" fill="var(--bat)" stroke="var(--bat-dark)" stroke-width="4"/>
  <path d="M54 32 L40 56 H50 L46 76 L62 48 H52 Z" fill="#fff8c4" stroke="var(--bat-dark)" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;

const riverSvg = () => `
<svg class="tile-art fill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  ${groundBlock('var(--water)')}
  <path class="wave" d="M0 35 Q12 27 25 35 T50 35 T75 35 T100 35" stroke="#ffffffaa" stroke-width="4" fill="none"/>
  <path class="wave w2" d="M0 68 Q12 60 25 68 T50 68 T75 68 T100 68" stroke="#ffffff77" stroke-width="4" fill="none"/>
</svg>`;

const palmSvg = () => `
<svg class="tile-art" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M50 92 Q46 66 52 40" stroke="#8a5a2b" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M52 40 Q30 24 12 38 Q32 32 52 42Z M52 40 Q74 22 90 38 Q70 32 52 42Z M52 40 Q40 14 22 16 Q42 22 52 42Z M52 40 Q66 12 84 16 Q62 22 52 42Z" fill="var(--leaf)" stroke="var(--leaf-dark)" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="48" cy="44" r="5" fill="#7a4a1e"/><circle cx="57" cy="45" r="5" fill="#7a4a1e"/>
</svg>`;

const pineSvg = () => `
<svg class="tile-art" viewBox="0 0 100 100" aria-hidden="true">
  <rect x="44" y="72" width="12" height="20" rx="3" fill="#8a5a2b"/>
  <path d="M50 8 L80 48 H64 L86 76 H14 L36 48 H20 Z" fill="var(--leaf)" stroke="var(--leaf-dark)" stroke-width="4" stroke-linejoin="round"/>
</svg>`;

const bipHome = stage => `
<svg class="home-art" viewBox="0 0 120 100" aria-hidden="true">
  <ellipse cx="60" cy="88" rx="54" ry="9" fill="var(--grass)"/>
  ${stage === 0 ? `<path d="M30 86 L60 50 L90 86Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="3"/><path d="M60 50 L60 86" stroke="var(--ink)" stroke-width="3"/>` : ''}
  ${stage >= 1 ? `<rect x="24" y="80" width="72" height="8" rx="2" fill="#b9a38a" stroke="var(--ink)" stroke-width="2.5"/>` : ''}
  ${stage >= 2 ? `<rect x="30" y="48" width="60" height="34" fill="#fff3dc" stroke="var(--ink)" stroke-width="3"/><rect x="54" y="62" width="14" height="20" rx="2" fill="var(--bip-body)" stroke="var(--ink)" stroke-width="2.5"/><rect x="36" y="56" width="12" height="11" fill="#bfe8ff" stroke="var(--ink)" stroke-width="2.5"/><rect x="73" y="56" width="12" height="11" fill="#bfe8ff" stroke="var(--ink)" stroke-width="2.5"/>` : ''}
  ${stage >= 3 ? `<path d="M22 50 L60 22 L98 50Z" fill="var(--roof)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>` : ''}
  ${stage >= 4 ? `<g transform="rotate(-8 70 30)"><rect x="62" y="24" width="24" height="12" fill="#2f4f8f" stroke="var(--ink)" stroke-width="2"/><path d="M70 24V36M78 24V36M62 30H86" stroke="#9fc3ff" stroke-width="1.5"/></g><circle cx="104" cy="14" r="8" fill="#ffd84a"/>` : ''}
  ${stage >= 5 ? `<path d="M14 84 V54" stroke="var(--ink)" stroke-width="2.5"/><path d="M14 54 L30 59 L14 64Z" fill="var(--accent)"/><circle cx="100" cy="82" r="5" fill="#ff7aa8"/><circle cx="108" cy="84" r="4" fill="#ffd84a"/><circle cx="92" cy="85" r="4" fill="#9b7bff"/>` : ''}
</svg>`;

// ───────────────────────── Rex the dinosaur ─────────────────────────
const REX = { body: '#6cc24a', dark: '#2f5f2a', belly: '#f6eaa8', spike: '#ffb347' };
const rexSvg = (cls = '') => `
<svg class="hero hero-rex ${cls}" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M34 60 Q14 66 4 50 Q16 58 32 52Z" fill="${REX.body}" stroke="${REX.dark}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M30 46 L34 36 L40 44 L46 32 L52 42 L58 30 L62 40Z" fill="${REX.spike}" stroke="${REX.dark}" stroke-width="3" stroke-linejoin="round"/>
  <rect x="32" y="70" width="11" height="18" rx="5" fill="${REX.body}" stroke="${REX.dark}" stroke-width="3.5"/>
  <rect x="50" y="70" width="11" height="18" rx="5" fill="${REX.body}" stroke="${REX.dark}" stroke-width="3.5"/>
  <ellipse cx="46" cy="60" rx="22" ry="17" fill="${REX.body}" stroke="${REX.dark}" stroke-width="3.5"/>
  <ellipse cx="50" cy="64" rx="12" ry="9" fill="${REX.belly}"/>
  <path d="M58 52 Q62 40 66 34" stroke="${REX.body}" stroke-width="16" stroke-linecap="round" fill="none"/>
  <ellipse cx="72" cy="32" rx="20" ry="15" fill="${REX.body}" stroke="${REX.dark}" stroke-width="3.5"/>
  <path d="M60 60 L66 66" stroke="${REX.dark}" stroke-width="4" stroke-linecap="round"/>
  <g class="bip-eyes"><circle cx="76" cy="27" r="5.5" fill="#fff" stroke="${REX.dark}" stroke-width="2"/><circle cx="77.5" cy="27.5" r="2.8" fill="#1d2a1a"/></g>
  <circle cx="88" cy="30" r="1.6" fill="${REX.dark}"/>
  <path class="bip-mouth" d="M68 40 Q78 45 88 38" stroke="${REX.dark}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="68" cy="36" r="3" fill="#ff9aa8" opacity=".7"/>
</svg>`;

const eggSvg = () => `
<svg class="tile-art item" viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="50" cy="56" rx="23" ry="29" fill="#fff6dc" stroke="#8a6d3b" stroke-width="4"/>
  <ellipse cx="42" cy="46" rx="5" ry="4" fill="#9fd17a"/><ellipse cx="58" cy="60" rx="6" ry="5" fill="#9fd17a"/><ellipse cx="44" cy="70" rx="4" ry="3" fill="#9fd17a"/>
  <path d="M40 36 Q46 30 52 32" stroke="#ffffffcc" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;

const swampSvg = () => `
<svg class="tile-art fill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  ${groundBlock('#7f9a52')}
  <ellipse cx="30" cy="30" rx="18" ry="8" fill="#6a8443"/><ellipse cx="70" cy="72" rx="20" ry="9" fill="#6a8443"/>
  <path d="M62 30 A12 9 0 1 1 74 26 L66 30Z" fill="#4fae4a" stroke="#2f5f2a" stroke-width="2"/>
  <circle class="bubble" cx="28" cy="68" r="3" fill="#b6c98d"/><circle class="bubble b2" cx="80" cy="44" r="2.5" fill="#b6c98d"/>
</svg>`;

const fernSvg = () => `
<svg class="tile-art" viewBox="0 0 100 100" aria-hidden="true">
  <g fill="#3fae5a" stroke="#1f5f30" stroke-width="3" stroke-linejoin="round">
    <path d="M50 90 Q30 60 14 34 Q36 48 50 86Z"/>
    <path d="M50 90 Q70 60 86 34 Q64 48 50 86Z"/>
    <path d="M50 90 Q44 50 50 10 Q58 50 50 90Z"/>
  </g>
  <path d="M50 88 V20" stroke="#1f5f30" stroke-width="2.5"/>
</svg>`;

const rexHome = stage => `
<svg class="home-art" viewBox="0 0 120 100" aria-hidden="true">
  ${stage >= 4 ? `<path d="M2 88 L24 40 L34 40 L56 88Z" fill="#8a6a4a" stroke="var(--ink)" stroke-width="2.5"/><path d="M24 40 Q29 30 34 40Z" fill="#ff7a3d"/><circle cx="26" cy="26" r="4" fill="#bbb"/><circle cx="32" cy="18" r="5" fill="#ccc"/><circle cx="106" cy="14" r="8" fill="#ffd84a"/>` : ''}
  <ellipse cx="60" cy="88" rx="54" ry="9" fill="#9fd17a"/>
  ${stage >= 3 ? `<path d="M34 88 Q34 44 60 40 Q86 44 86 88 L76 88 Q76 58 60 56 Q44 58 44 88Z" fill="#a3a9b6" stroke="var(--ink)" stroke-width="3"/>` : ''}
  ${stage >= 1 ? `<ellipse cx="60" cy="82" rx="26" ry="8" fill="#b07a45" stroke="var(--ink)" stroke-width="3"/><path d="M36 80 L84 84 M40 86 L80 78" stroke="#7a4f25" stroke-width="2"/>` : ''}
  <ellipse cx="60" cy="72" rx="9" ry="12" fill="#fff6dc" stroke="#8a6d3b" stroke-width="2.5"/><ellipse cx="57" cy="68" rx="2.5" ry="2" fill="#9fd17a"/>
  ${stage >= 2 ? `<ellipse cx="46" cy="76" rx="7" ry="9" fill="#fff6dc" stroke="#8a6d3b" stroke-width="2.5"/><ellipse cx="74" cy="76" rx="7" ry="9" fill="#fff6dc" stroke="#8a6d3b" stroke-width="2.5"/>` : ''}
  ${stage >= 5 ? `<path d="M100 86 V56" stroke="var(--ink)" stroke-width="2.5"/><path d="M100 56 L116 61 L100 66Z" fill="${REX.spike}"/><circle cx="14" cy="84" r="5" fill="#ff7aa8"/><circle cx="22" cy="87" r="4" fill="#ffd84a"/>` : ''}
</svg>`;

// ───────────────────────── Sharky the shark ─────────────────────────
const SHARK = { body: '#7fa3cf', dark: '#2b4466', belly: '#eef4fb' };
const sharkSvg = (cls = '') => `
<svg class="hero hero-shark ${cls}" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M20 52 L4 34 L10 52 L4 70Z" fill="${SHARK.body}" stroke="${SHARK.dark}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M46 34 L56 12 L66 34Z" fill="${SHARK.body}" stroke="${SHARK.dark}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M14 52 Q30 30 62 31 Q88 33 95 52 Q88 70 62 72 Q30 73 14 52Z" fill="${SHARK.body}" stroke="${SHARK.dark}" stroke-width="3.5"/>
  <path d="M30 58 Q56 74 90 58 Q64 70 30 58Z" fill="${SHARK.belly}"/>
  <path d="M50 64 L42 80 L60 66Z" fill="${SHARK.body}" stroke="${SHARK.dark}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M62 44 Q60 50 62 56 M67 44 Q65 50 67 56" stroke="${SHARK.dark}" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="bip-eyes"><circle cx="79" cy="45" r="5.5" fill="#fff" stroke="${SHARK.dark}" stroke-width="2"/><circle cx="80.5" cy="45.5" r="2.8" fill="#132033"/></g>
  <path class="bip-mouth" d="M74 58 Q83 63 91 56" stroke="${SHARK.dark}" stroke-width="3" fill="#fff" stroke-linejoin="round"/>
  <path d="M78 59 L80 62 L82 60 L84 62 L86 59" stroke="${SHARK.dark}" stroke-width="1.2" fill="none"/>
  <circle cx="72" cy="52" r="3" fill="#ff9aa8" opacity=".6"/>
</svg>`;

const fishSvg = () => `
<svg class="tile-art item" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M70 50 L90 34 L88 50 L90 66Z" fill="#ff9f43" stroke="#a5501a" stroke-width="3.5" stroke-linejoin="round"/>
  <ellipse cx="46" cy="50" rx="28" ry="18" fill="#ffb347" stroke="#a5501a" stroke-width="3.5"/>
  <path d="M46 34 Q50 50 46 66" stroke="#ff9f43" stroke-width="5" fill="none"/>
  <circle cx="30" cy="46" r="4.5" fill="#fff"/><circle cx="29" cy="46" r="2.3" fill="#3a1d08"/>
</svg>`;

const netSvg = () => `
<svg class="tile-art fill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <rect width="100" height="100" fill="#00000018"/>
  <path d="M0 0 L100 100 M25 0 L100 75 M50 0 L100 50 M75 0 L100 25 M0 25 L75 100 M0 50 L50 100 M0 75 L25 100
           M100 0 L0 100 M75 0 L0 75 M50 0 L0 50 M25 0 L0 25 M100 25 L25 100 M100 50 L50 100 M100 75 L75 100"
        stroke="#f1e2b8" stroke-width="3"/>
  <rect x="2" y="2" width="96" height="96" fill="none" stroke="#c9a96b" stroke-width="4"/>
  <circle cx="20" cy="6" r="5" fill="#ff7043"/><circle cx="80" cy="6" r="5" fill="#ff7043"/>
</svg>`;

const coralSvg = () => `
<svg class="tile-art" viewBox="0 0 100 100" aria-hidden="true">
  <g stroke="#c2185b" stroke-width="12" stroke-linecap="round" fill="none">
    <path d="M50 92 V50 M50 64 L30 44 M30 44 V26 M50 56 L70 36 M70 36 V20 M30 44 L18 34"/>
  </g>
  <g stroke="#ff7fa8" stroke-width="7" stroke-linecap="round" fill="none">
    <path d="M50 92 V50 M50 64 L30 44 M30 44 V26 M50 56 L70 36 M70 36 V20 M30 44 L18 34"/>
  </g>
</svg>`;

const sharkHome = stage => `
<svg class="home-art" viewBox="0 0 120 100" aria-hidden="true">
  <rect x="0" y="0" width="120" height="84" rx="10" fill="#bfe6ff" opacity=".5"/>
  <ellipse cx="60" cy="88" rx="56" ry="9" fill="#f2dfa6"/>
  ${stage === 0 ? `<path d="M50 86 Q60 66 70 86Z" fill="#ffc1d6" stroke="var(--ink)" stroke-width="2.5"/><path d="M55 86 L60 72 L65 86" stroke="var(--ink)" stroke-width="1.5" fill="none"/>` : ''}
  ${stage >= 1 ? `<path d="M8 88 Q10 70 22 72 Q32 74 30 88Z M94 88 Q96 74 106 74 Q116 76 114 88Z" fill="#8a97a8" stroke="var(--ink)" stroke-width="2.5"/>` : ''}
  ${stage >= 2 ? `<path d="M22 72 V56 M22 62 L14 52 M22 60 L30 50" stroke="#ff7fa8" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M104 74 V58 M104 64 L96 54" stroke="#ffb347" stroke-width="5" stroke-linecap="round" fill="none"/>` : ''}
  ${stage >= 3 ? `<g fill="#c7a6ff" stroke="var(--ink)" stroke-width="2.5"><rect x="40" y="50" width="40" height="36"/><rect x="34" y="34" width="14" height="52"/><rect x="72" y="34" width="14" height="52"/><path d="M34 34 h4 v-5 h6 v5 h4 M72 34 h4 v-5 h6 v5 h4" fill="none"/></g><path d="M54 86 V72 Q60 64 66 72 V86" fill="#5b3fa0" stroke="var(--ink)" stroke-width="2.5"/>` : ''}
  ${stage >= 4 ? `<rect x="86" y="78" width="16" height="10" rx="2" fill="#b07a45" stroke="var(--ink)" stroke-width="2"/><rect x="92" y="80" width="4" height="4" fill="#ffd84a"/><circle cx="20" cy="20" r="3" fill="#fff" opacity=".8"/><circle cx="26" cy="12" r="2" fill="#fff" opacity=".8"/><circle cx="96" cy="24" r="3" fill="#fff" opacity=".8"/>` : ''}
  ${stage >= 5 ? `<path d="M41 34 V14" stroke="var(--ink)" stroke-width="2"/><path d="M41 14 L54 18 L41 22Z" fill="#ff7043"/><path d="M79 34 V14" stroke="var(--ink)" stroke-width="2"/><path d="M79 14 L92 18 L79 22Z" fill="#26c6da"/><g transform="translate(6 30) scale(.22)">${'<ellipse cx="46" cy="50" rx="28" ry="18" fill="#ffb347"/><path d="M70 50 L90 34 L88 50 L90 66Z" fill="#ff9f43"/>'}</g>` : ''}
</svg>`;

// ───────────────────────── Character list ─────────────────────────
// vocab: [Vietnamese, English]. Lower-case keys; write {Key} in a text to get a capitalised word.
export const CHARACTERS = [
  {
    id: 'bip', icon: '🤖', name: ['Bíp', 'Beep'], about: ['Robot nhỏ mê pin', 'A little robot who loves batteries'],
    sideView: false, unlockStars: 0,
    svg: bipSvg, item: batterySvg, home: bipHome,
    tiles: { '#': () => rockArt('var(--rock)', 'var(--rock-dark)'), '~': riverSvg, T: { beach: palmSvg, forest: pineSvg } },
    ground: { beach: ['var(--ground-beach)', 'var(--ground-beach2)'], forest: ['var(--ground-forest)', 'var(--ground-forest2)'], cave: ['var(--ground-cave)', 'var(--ground-cave2)'], market: ['var(--ground-market)', 'var(--ground-market2)'], workshop: ['var(--ground-shop)', 'var(--ground-shop2)'], peak: ['var(--ground-peak)', 'var(--ground-peak2)'] },
    homeStages: [['Bãi đất trống', 'Empty lot'], ['Nền móng', 'Foundation'], ['Tường nhà', 'Walls'], ['Mái nhà', 'Roof'], ['Pin mặt trời', 'Solar panel'], ['Vườn và lá cờ', 'Garden & flag']],
    vocab: [
      { hero: 'Bíp', go: 'đi', item: 'cục pin', items: 'cục pin', itemS: 'pin', rock: 'tảng đá', rockS: 'đá', water: 'con sông', waterS: 'sông', lake: 'hồ', tree: 'cây dừa', grove: 'Rặng dừa', place1: 'bãi biển', place2: 'khu rừng', dive: 'Xuống thung lũng', climbTitle: 'Leo núi', climb: 'leo', home: 'Nhà của Bíp', tired: 'Bíp cần sạc pin rồi!',
        story: 'Bíp rơi xuống bãi biển và hết pin rồi! Hãy xếp các mũi tên để dẫn Bíp đi nhặt pin nhé.' },
      { hero: 'Beep', go: 'walk', item: 'battery', items: 'batteries', itemS: 'batteries', rock: 'rock', rockS: 'rocks', water: 'river', waterS: 'river', lake: 'lake', tree: 'palm tree', grove: 'Palm grove', place1: 'beach', place2: 'forest', dive: 'Into the valley', climbTitle: 'Mountain climb', climb: 'climbs', home: 'Beep\'s home', tired: 'Beep needs to recharge!',
        story: 'Beep crash-landed on the beach and ran out of power! Line up arrows to guide Beep to the batteries.' },
    ],
    crash: {
      rock: ['Cộp! Bíp đụng phải tảng đá rồi.', 'Bonk! Beep bumped into a rock.'],
      water: ['Ối! Bíp không biết bơi đâu.', 'Splash! Beep can\'t swim.'],
      tree: ['Bíp đụng phải cái cây rồi.', 'Beep walked into a tree.'],
      edge: ['Bíp suýt rơi ra khỏi đảo!', 'Beep almost fell off the island!'],
    },
  },
  {
    id: 'rex', icon: '🦖', name: ['Rex', 'Rex'], about: ['Khủng long con đi tìm trứng', 'A baby dinosaur hunting for eggs'],
    sideView: true, unlockStars: 0,
    svg: rexSvg, item: eggSvg, home: rexHome,
    tiles: { '#': () => rockArt('#b49b7a', '#6e5a40'), '~': swampSvg, T: fernSvg },
    ground: { beach: ['#ead9a8', '#e0cd98'], forest: ['#a6d98a', '#98cc7c'], cave: ['#cbbfa8', '#c0b39a'], market: ['#f2dcb0', '#ead09e'], workshop: ['#cfd6cf', '#c3cbc3'], peak: ['var(--ground-peak)', 'var(--ground-peak2)'] },
    homeStages: [['Một quả trứng', 'One egg'], ['Tổ bằng cành cây', 'Twig nest'], ['Tổ đầy trứng', 'Nest full of eggs'], ['Hang đá', 'Rock cave'], ['Núi lửa xa xa', 'Distant volcano'], ['Hoa và lá cờ', 'Flowers & flag']],
    vocab: [
      { hero: 'Rex', go: 'đi', item: 'quả trứng', items: 'quả trứng', itemS: 'trứng', rock: 'tảng đá', rockS: 'đá', water: 'đầm lầy', waterS: 'đầm lầy', lake: 'đầm lầy', tree: 'cây dương xỉ', grove: 'Rừng dương xỉ', place1: 'thung lũng', place2: 'rừng rậm', dive: 'Xuống hẻm núi', climbTitle: 'Leo đồi đá', climb: 'leo', home: 'Tổ của Rex', tired: 'Rex buồn ngủ rồi!',
        story: 'Mẹ của Rex làm lạc mất những quả trứng trong thung lũng! Hãy xếp các mũi tên để dẫn Rex đi tìm trứng nhé.' },
      { hero: 'Rex', go: 'walk', item: 'egg', items: 'eggs', itemS: 'eggs', rock: 'boulder', rockS: 'boulders', water: 'swamp', waterS: 'swamp', lake: 'swamp', tree: 'fern', grove: 'Fern grove', place1: 'valley', place2: 'jungle', dive: 'Into the canyon', climbTitle: 'Rocky hill climb', climb: 'climbs', home: 'Rex\'s nest', tired: 'Rex is sleepy!',
        story: 'Rex\'s mom lost her eggs all over the valley! Line up arrows to guide Rex to every egg.' },
    ],
    crash: {
      rock: ['Cộp! Rex vấp phải tảng đá.', 'Oof! Rex tripped over a boulder.'],
      water: ['Ối! Rex bị lún chân xuống đầm lầy.', 'Squelch! Rex got stuck in the swamp.'],
      tree: ['Rex vướng vào bụi dương xỉ rồi.', 'Rex got tangled in the ferns.'],
      edge: ['Rex suýt đi lạc khỏi thung lũng!', 'Rex almost wandered out of the valley!'],
    },
  },
  {
    id: 'shark', icon: '🦈', name: ['Sharky', 'Sharky'], about: ['Cá mập thân thiện, đói bụng', 'A friendly, hungry shark'],
    sideView: true, unlockStars: 0,
    svg: sharkSvg, item: fishSvg, home: sharkHome,
    tiles: { '#': () => rockArt('#5b6b7f', '#2e3a4a'), '~': netSvg, T: coralSvg },
    ground: { beach: ['#67b9e8', '#5dafdf'], forest: ['#3a86c4', '#347bb6'], cave: ['#2f5f8a', '#2a5680'], market: ['#4aa3c9', '#4397bd'], workshop: ['#3f7fa8', '#39749b'], peak: ['var(--ground-peak)', 'var(--ground-peak2)'] },
    homeStages: [['Vỏ sò nhỏ', 'Little shell'], ['Đá ngầm', 'Reef rocks'], ['Vườn san hô', 'Coral garden'], ['Lâu đài', 'Castle'], ['Rương báu', 'Treasure chest'], ['Cờ và bạn cá', 'Flags & fish friends']],
    vocab: [
      { hero: 'Sharky', go: 'bơi', item: 'con cá', items: 'con cá', itemS: 'cá', rock: 'đá ngầm', rockS: 'đá ngầm', water: 'lưới đánh cá', waterS: 'lưới', lake: 'bãi lưới', tree: 'san hô', grove: 'Rặng san hô', place1: 'rạn san hô', place2: 'biển sâu', dive: 'Lặn xuống sâu', climbTitle: 'Bơi lên mặt nước', climb: 'bơi', home: 'Lâu đài của Sharky', tired: 'Sharky cần nghỉ ngơi rồi!',
        story: 'Sharky đói bụng quá! Hãy xếp các mũi tên để dẫn Sharky bơi tới chỗ những con cá nhỏ nhé.' },
      { hero: 'Sharky', go: 'swim', item: 'fish', items: 'fish', itemS: 'fish', rock: 'reef rock', rockS: 'reef rocks', water: 'fishing net', waterS: 'net', lake: 'net field', tree: 'coral', grove: 'Coral reef', place1: 'reef', place2: 'deep sea', dive: 'Dive deep', climbTitle: 'Up to the surface', climb: 'swims', home: 'Sharky\'s castle', tired: 'Sharky needs a rest!',
        story: 'Sharky is hungry! Line up arrows to guide Sharky to the little fish.' },
    ],
    crash: {
      rock: ['Cộp! Sharky húc phải đá ngầm.', 'Bonk! Sharky bumped a reef rock.'],
      water: ['Ối! Sharky mắc vào lưới đánh cá!', 'Oh no! Sharky got caught in a net!'],
      tree: ['Sharky va vào san hô rồi.', 'Sharky bumped into the coral.'],
      edge: ['Sharky suýt bơi ra khỏi rạn san hô!', 'Sharky almost swam off the reef!'],
    },
  },
];

export const characterById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
