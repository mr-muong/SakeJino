// Draws the turning cube on a plain 2D canvas (works on old iPads, any size N) and reads fingers on it.
// The cube is cut into the slab that turns and the slabs beside it; each slab is a box, so drawing the slabs from far
// to near is always right, without a 3D library.
import { COLORS, applyMove, parseMove, nameOf, copyCube } from './cube.js';

const HOME = { yaw: -0.56, pitch: 0.48 }, D = 5.2;   // the view: front, right and top are seen; D = distance of the eye
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const grey = c => { const n = parseInt(c.slice(1), 16), m = x => Math.round(x * 0.16 + 104 * 0.84); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
const DIM = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, grey(c)]));

// opts: fingers = turn layers with a finger, onTurn(name), onTap(sticker), dim(sticker), ring(sticker),
//   pin() = true: looking around only lasts while the finger is down, then the view goes back to where it was,
//   middle() = false: the layer with the centres does not turn (onMiddle() instead), mark = the word shown on the floor in front
export function cubeView(cv, cube, opts = {}) {
  const ctx = cv.getContext('2d');
  let c = copyCube(cube), yaw = HOME.yaw, pitch = HOME.pitch, W = 0, px = 1, shapes = [], glow = null, base = { ...HOME };
  let queue = [], anim = null, glide = null, frame = 0;

  // ── from the cube to the screen ──
  const toView = p => {
    const x = p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), z = -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw);
    return [x, p[1] * Math.cos(pitch) - z * Math.sin(pitch), p[1] * Math.sin(pitch) + z * Math.cos(pitch)];
  };
  const eye = () => {
    const y = D * Math.sin(pitch), z = D * Math.cos(pitch);
    return [-z * Math.sin(yaw), y, z * Math.cos(yaw)];
  };
  const spin = (v, a, ang) => {
    if (!ang) return v;
    const b = (a + 1) % 3, d = (a + 2) % 3, r = v.slice(), co = Math.cos(ang), si = Math.sin(ang);
    r[b] = v[b] * co - v[d] * si; r[d] = v[b] * si + v[d] * co;
    return r;
  };
  const toScreen = p => { const v = toView(p), k = W * 0.272 * D / (D - v[2]); return [W / 2 + v[0] * k, W * (0.5 - 0.065 * Math.sin(pitch)) - v[1] * k]; };

  function draw() {
    frame = 0;
    if (!cv.isConnected || !W) return;
    ctx.setTransform(px, 0, 0, px, 0, 0); ctx.clearRect(0, 0, W, W); ctx.lineJoin = 'round';
    shapes = [];
    const N = c.N, m = N - 1, e = eye(), ax = anim ? anim.mv.a : 1;
    let slabs = [{ lo: -m, hi: m, ang: 0 }];
    if (anim) {
      const { lo, hi } = anim.mv, k1 = (lo - 1) / N, k2 = (hi + 1) / N;
      const low = lo > -m && { lo: -m, hi: lo - 2, ang: 0 }, high = hi < m && { lo: hi + 2, hi: m, ang: 0 }, mid = { lo, hi, ang: anim.ang };
      slabs = (e[ax] > k2 ? [low, mid, high] : e[ax] < k1 ? [high, mid, low] : [low, high, mid]).filter(Boolean);
    }
    const quad = (o, u, v) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => o.map((x, k) => x + i * u[k] + j * v[k]));
    // the sign on the floor in front of the cube: it stays there however the child looks at the cube
    const sign = () => {
      const [x, y] = toScreen([0, -1, 1.5]), h = W * 0.075, w = h * 0.62 * opts.mark.length + h * 1.1;
      ctx.beginPath(); ctx.moveTo(x - w / 2 + h / 2, y - h / 2);
      ctx.arc(x + w / 2 - h / 2, y, h / 2, -Math.PI / 2, Math.PI / 2); ctx.arc(x - w / 2 + h / 2, y, h / 2, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = '#17191f'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round(h * 0.62)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`▲ ${opts.mark}`, x, y + h * 0.04);
    };
    if (opts.mark && e[2] <= 1) sign();
    const path = pts => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };
    for (const s of slabs) {
      const seen = (o, n) => { const oo = spin(o, ax, s.ang), nn = spin(n, ax, s.ang); return dot([e[0] - oo[0], e[1] - oo[1], e[2] - oo[2]], nn) > 0; };
      const show = pts => pts.map(p => toScreen(spin(p, ax, s.ang)));
      const from = (s.lo - 1) / N, to = (s.hi + 1) / N, half = [1, 1, 1], mid = [0, 0, 0];
      half[ax] = (to - from) / 2; mid[ax] = (to + from) / 2;
      for (let a = 0; a < 3; a++) for (const side of [1, -1]) {
        const n = [0, 0, 0]; n[a] = side;
        const o = mid.slice(); o[a] += side * half[a];
        if (!seen(o, n)) continue;
        const b = (a + 1) % 3, d = (a + 2) % 3, u = [0, 0, 0], v = [0, 0, 0]; u[b] = half[b]; v[d] = half[d];
        path(show(quad(o, u, v)));
        ctx.fillStyle = '#17191f'; ctx.strokeStyle = '#3c414d'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
      }
      for (const st of c.st) {
        if (st.p[ax] < s.lo || st.p[ax] > s.hi) continue;
        const o = st.p.map((x, k) => (x + st.n[k]) / N);
        if (!seen(o, st.n)) continue;
        const a = st.n.findIndex(Boolean), r = 0.82 / N, u = [0, 0, 0], v = [0, 0, 0]; u[(a + 1) % 3] = r; v[(a + 2) % 3] = r;
        const pts = show(quad(o, u, v)), col = opts.dim && opts.dim(st) ? DIM[st.c] : COLORS[st.c];
        path(pts); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = W * 0.009 * 3 / N; ctx.fill(); ctx.stroke();
        const lit = glow && st.p[glow.a] >= glow.lo && st.p[glow.a] <= glow.hi;
        if (lit || (opts.ring && opts.ring(st))) { ctx.strokeStyle = '#e6007e'; ctx.lineWidth = W * 0.014; ctx.stroke(); }
        shapes.push({ st, pts });
      }
    }
    if (opts.mark && e[2] > 1) sign();
  }
  const ask = () => { if (!frame) frame = requestAnimationFrame(tick); };
  let last = 0;
  function tick(now) {
    frame = 0;
    const dt = Math.min(100, now - (last || now)); last = now;
    if (!cv.isConnected) return;
    if (!anim && queue.length) { const j = queue.shift(); anim = { ...j, mv: parseMove(j.name, c.N), t: 0, ang: 0 }; }
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.ms);
      const k = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - 2 * (1 - anim.t) * (1 - anim.t);
      anim.ang = anim.mv.q * Math.PI / 2 * k;
      if (anim.t === 1) { const j = anim; anim = null; applyMove(c, j.mv); j.done(true); }
    }
    if (glide) {
      const k = Math.min(1, dt / 90); let dy = glide.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw += dy * k; pitch += (glide.pitch - pitch) * k;
      if (Math.abs(dy) + Math.abs(glide.pitch - pitch) < 0.01) { yaw = glide.yaw; pitch = glide.pitch; glide = null; }
    }
    draw();
    if (anim || queue.length || glide) ask(); else last = 0;
  }

  // ── fingers: drag a sticker to turn its layer, drag beside the cube to look around ──
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const inside = (pts, x, y) => {
    let hit = false;
    for (let i = 0, j = 3; i < 4; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const pick = (x, y) => { for (let i = shapes.length - 1; i >= 0; i--) if (inside(shapes[i].pts, x, y)) return shapes[i].st; return null; };
  // a finger that lands between two stickers or just beside the cube still means the nearest layer, not 'look around'
  const near = (x, y) => {
    const cell = W * 0.544 / c.N; let best = null, d = cell * 0.8, n = 0;
    for (const { st, pts } of shapes) { const k = Math.hypot(pts.reduce((a, p) => a + p[0], 0) / 4 - x, pts.reduce((a, p) => a + p[1], 0) / 4 - y); if (k < cell * 0.8) n++; if (k < d) { d = k; best = st; } }
    return n > 2 || d < cell * 0.6 ? best : null;   // between stickers there are several around; beside the cube only a narrow edge counts
  };
  function fingerTurn(st, dx, dy) {
    const o = st.p.map((x, k) => (x + st.n[k]) / c.N), s0 = toScreen(o); let best = null;
    for (let a = 0; a < 3; a++) {
      if (st.n[a]) continue;
      const t = [0, 0, 0]; t[a] = 0.3;
      const s1 = toScreen(o.map((x, k) => x + t[k])), vx = s1[0] - s0[0], vy = s1[1] - s0[1];
      const fit = (vx * dx + vy * dy) / (Math.hypot(vx, vy) || 1);
      if (!best || Math.abs(fit) > Math.abs(best.fit)) best = { fit, a };
    }
    const dir = [0, 0, 0]; dir[best.a] = Math.sign(best.fit) || 1;
    const w = cross(st.n, dir), a = w.findIndex(Boolean);
    if (st.p[a] === 0 && opts.middle && !opts.middle()) return null;
    return nameOf(c.N, a, st.p[a], w[a]);
  }
  // on pages with a stage the whole strip around the cube is there to look around, not only the canvas
  const area = cv.closest('.cu-stage') || cv;
  let down = null;
  area.addEventListener('pointerdown', e => {
    if (down || (e.target.closest && e.target.closest('button'))) return;
    const [x, y] = at(e);
    down = { id: e.pointerId, x, y, lx: x, ly: y, st: pick(x, y) || (opts.fingers ? near(x, y) : null), moved: false };
    if (area.setPointerCapture) try { area.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    e.preventDefault();
  });
  area.addEventListener('pointermove', e => {
    if (!down || down.id !== e.pointerId || down.used) return;
    const [x, y] = at(e), dx = x - down.x, dy = y - down.y;
    if (!down.moved && Math.hypot(dx, dy) < 12) return;
    down.moved = true;
    if (down.st && opts.fingers) {
      down.used = true;
      if (anim || queue.length) return;
      const m = fingerTurn(down.st, dx, dy);
      if (m) opts.onTurn(m); else opts.onMiddle();
      return;
    }
    glide = null;
    yaw += (x - down.lx) * 0.011; pitch = Math.max(-1.35, Math.min(1.35, pitch + (y - down.ly) * 0.011));
    down.lx = x; down.ly = y; ask();
  });
  const up = e => {
    if (!down || down.id !== e.pointerId) return;
    const d = down; down = null;
    if (d.moved && !d.used && opts.pin && opts.pin()) { glide = { ...base }; ask(); }
    if (e.type === 'pointerup' && !d.moved && d.st && opts.onTap) opts.onTap(d.st);
  };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);

  function fit() {
    if (!cv.isConnected) { window.removeEventListener('resize', fit); return; }
    W = cv.clientWidth; px = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(W * px); draw();
  }
  window.addEventListener('resize', fit);
  fit();

  const drop = () => { const old = queue; queue = []; if (anim) { old.unshift(anim); anim = null; } old.forEach(j => j.done(false)); };
  return {
    get cube() { return c; },
    get busy() { return !!anim || queue.length > 0; },
    // turn one layer; true when it has turned, false when the cube was set again before that
    turn: (name, ms = 230) => new Promise(done => { queue.push({ name, ms, done }); ask(); }),
    set(next) { drop(); c = copyCube(next); glow = null; ask(); },
    light(name) { glow = name ? parseMove(name, c.N) : null; ask(); },
    // 'front', 'back' (from below), or one side: 'F' 'R' 'B' 'L' 'U' 'D'
    look(where) {
      const q = Math.PI / 2, side = { F: [0, HOME.pitch], R: [-q, HOME.pitch], B: [2 * q, HOME.pitch], L: [q, HOME.pitch], U: [0, 1.05], D: [0, -0.95], back: [2 * q, -HOME.pitch] }[where] || [0, HOME.pitch];
      base = { yaw: HOME.yaw + side[0], pitch: side[1] }; glide = { ...base }; ask();
    },
    back: () => { glide = { ...base }; ask(); },   // to where it was before looking around
    // the colour in the middle of a side now (odd sizes), for the turn buttons
    sideColor(f) {
      if (c.N % 2 === 0) return null;
      const n = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] }[f];
      const s = c.st.find(x => dot(x.n, n) === 1 && x.p.every((v, k) => n[k] || v === 0));
      return s ? COLORS[s.c] : null;
    },
    redraw: ask,
  };
}

// The little cube picture for the menus (the cube emoji is too new for old iPads)
export function cubeIcon(size = 34) {
  const q = (o, u, v, cols) => cols.map((c, i) => {
    const a = i % 2, b = i >> 1, P = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t].map(x => x.toFixed(1)).join();
    return `<path d="M${P(a + .08, b + .08)}L${P(a + .92, b + .08)}L${P(a + .92, b + .92)}L${P(a + .08, b + .92)}Z" fill="${COLORS[c]}"/>`;
  }).join('');
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true"><path d="M24 2L44 13V35L24 46L4 35V13Z" fill="#17191f" stroke="#17191f" stroke-width="3" stroke-linejoin="round"/>
    ${q([24, 2], [10, 5.5], [-10, 5.5], ['Y', 'Y', 'O', 'Y'])}${q([4, 13], [10, 5.5], [0, 11], ['G', 'G', 'W', 'G'])}${q([24, 24], [10, -5.5], [0, 11], ['O', 'B', 'O', 'O'])}</svg>`;
}
