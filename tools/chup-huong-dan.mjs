// Pictures of the user guide (js/guide.js): opens the real pages in Edge (headless, phone size) on a throw-away server with
// sample children, frames in orange what to tap and saves img/huong-dan/<vi|en>/<lesson>-<step>.webp.
// Run again when one of these pages changes:  node tools/chup-huong-dan.mjs
// (one browser per lesson, three at a time; <lesson> alone: just that one)
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from '../server/serve.mjs';

const LESSON_IDS = ['them-be', 'cho-be-choi', 'cham-bai', 'dat-qua', 'nhap-de'];
if (!process.argv[2]) {
  const left = [...LESSON_IDS]; let bad = 0;
  await Promise.all([1, 2, 3].map(async () => { for (let id; (id = left.shift());) bad += await new Promise(r => spawn(process.execPath, ['--no-warnings', fileURLToPath(import.meta.url), id], { stdio: 'inherit' }).on('exit', c => r(c ? 1 : 0))); }));
  process.exit(bad ? 1 : 0);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv[2];
const dataDir = mkdtempSync(join(tmpdir(), 'dkp-chup-'));
writeFileSync(join(dataDir, 'config.json'), JSON.stringify({ inviteCode: 'chup-hinh' }));
const server = await start({ port: 0, root, dataDir, quiet: true });
const base = `http://localhost:${server.address().port}`;
const wait = ms => new Promise(r => setTimeout(r, ms));

// ── the browser (DevTools protocol, no packages) ──
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
const { existsSync, readFileSync } = await import('node:fs');
const prof = join(dataDir, 'edge');
const edge = spawn(EDGE.find(existsSync), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
let port = 0;
for (let i = 0; i < 100 && !port; i++) { await wait(100); try { port = +readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* starting */ } }
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let seq = 0; const open = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (open.has(m.id)) { open.get(m.id)(m); open.delete(m.id); } };
const cdp = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; setTimeout(() => no(new Error(`${method}: quá 8 giây`)), 8000).unref(); open.set(id, m => (m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const js = async code => {
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
await cdp('Page.enable'); await cdp('Network.enable'); await cdp('Network.setBypassServiceWorker', { bypass: true });
await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 1500, deviceScaleFactor: 2, mobile: true });
// the test reader is not running here: the import page shows as if it were
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ const f = window.fetch; window.fetch = (u, o) => (String(u).endsWith('/api/lib/scan') && (!o || !o.method || o.method === 'GET')
  ? Promise.resolve(new Response(JSON.stringify({ ok: true, used: 0, quota: 10 }), { headers: { 'Content-Type': 'application/json' } })) : f(u, o)); }` });
const load = async url => { await cdp('Page.navigate', { url }); await wait(1500); };

// ── sample family (lives only as long as this run) ──
const pass = `mau-${Math.random().toString(36).slice(2)}A1`;
await load(base);
const sample = await js(`
  const api = async (m, p, b) => { const r = await fetch('/api' + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw new Error(p + ' ' + JSON.stringify(j)); return j; };
  await api('POST', '/register', { invite: 'chup-hinh', username: 'nha-mau', password: '${pass}' });
  await api('POST', '/guide-seen', {});
  const now = Date.now(), test = await api('POST', '/lib/mine', { test: { grade: 2, subject: 'toan', term: 1, title: 'Phiếu ôn tuần 8', questions: [
    { number: 1, type: 'choice', prompt: 'Số liền sau của 39 là:', options: ['38', '40', '41'], correct: 1, points: 1 },
    { number: 2, type: 'manual', prompt: 'Viết một câu có phép cộng 25 + 17 rồi tính.', answer: '25 + 17 = 42', points: 2 }] } });
  const at = now - 3600e3, exam = { best: 3.5, bestSec: 300, last: 3.5, sec: 300, tries: 1, at, late: 0, name: 'Phiếu ôn tuần 8', subject: 'toan', term: 1, miss: [], hist: [{ at, score: 3.5, sec: 300, ans: [1, 'Có 25 quả cam và 17 quả cam là 42 quả cam.'], marks: { 1: 'skip' }, late: 0 }], runs: [[at, 3.5]] };
  const gift = (status, name) => ({ id: now - 5000, from: now - 9e8, at: now, name, goal: { type: 'cards', n: 10 }, status });
  const an = await api('POST', '/kids', { name: 'An', hero: 'rex', age: 'choi', grade: 2, data: { hero: 'rex', exams: { [test.id]: exam }, examStop: true } });
  const bo = await api('POST', '/kids', { name: 'Bo', hero: 'shark', age: 'mam', grade: 1, data: { gifts: [gift('reached', 'Đi sở thú cuối tuần')] } });
  return { an: an.id, bo: bo.id };`);

// ── the pictures: page, what to do first, the part shown (box), what gets the frame (hot) ──
const fill = o => Object.entries(o).map(([s, v]) => `{ const e = $('${s}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); }`).join('');
const DRAFT = `$('[data-a="blank"]')?.click(); await sleep(300);` + fill({ '[data-f="title"]': 'Phiếu ôn tuần 9', '[data-k="prompt"]': '27 + 5 = ?', '[data-opt="0"]': '32', '[data-opt="1"]': '22' }) + `$('[data-right="0"]').click(); document.activeElement.blur();`;
const SHOTS = {
  'them-be': [
    { hash: '#/ba-me', box: '.ppage', h: 230, hot: '.kid-chip.add' },
    { hash: '#/be-moi', prep: fill({ '#kname': 'Na' }), box: '.kid-form', h: 420, hot: '#kname, #kage, #kgrade' },
    { hash: '#/be-moi', prep: fill({ '#kname': 'Na' }), box: '.kid-form', end: true, h: 420, hot: '[data-group="lock"], [data-act="savekid"]' },
    { hash: '#/ba-me/be/AN/hoc', box: '.ppage', h: 420, hot: '.ptabs a.on, .plimit' }],
  'cho-be-choi': [
    { hash: '#/ba-me', box: '.ppage', h: 230, hot: '.pbar .pbtn.primary' },
    { hash: '#/ai-choi', box: '.setup-card', h: 460, hot: '.hero-cards' },
    { play: true, screen: 800, hash: '#/', box: '#app', h: 460, hot: '.tabbar a[href="#/"], .tabbar a[href="#/nang-khieu"]' },
    { play: true, hash: '#/', prep: `$('[data-act="kidmenu"]').click(); await sleep(500);`, box: '.sheet', h: 560, hot: '.km-tile.t1, a.km-row[href="#/ba-me"]' }],
  'cham-bai': [
    { hash: '#/ba-me', box: '.ppage', h: 480, hot: '.pnote[href="#/ba-me/thi"]' },
    { hash: '#/ba-me/thi', box: '.ppage', h: 300, hot: '[data-mark-tab="todo"], [data-exam-mark]' },
    { hash: '#/ba-me/thi', prep: `$('[data-exam-mark]').click(); await sleep(700); $('.co-markq [data-m="1"]').click();`, box: '.exam-markl', h: 520, hot: '.co-pick .co-opt' },
    { hash: '#/ba-me/thi', prep: `$('[data-exam-mark]').click(); await sleep(700); $('.co-markq [data-m="1"]').click();`, box: '.exam-markl', end: true, h: 230, hot: '[data-m2="save"]' }],
  'dat-qua': [
    { hash: '#/ba-me', box: '.ppage', end: true, h: 560, hot: '.prow[href="#/ba-me/qua"]' },
    { hash: '#/ba-me/qua', box: '.ppage', h: 220, hot: '[data-g="add"]' },
    { hash: '#/ba-me/qua', prep: `$('[data-g="add"]').click(); await sleep(300);` + fill({ '[name="name"]': 'Xe đạp mới' }) + `document.activeElement.blur();`, box: '.gf-form', h: 560, hot: '[name="name"], [data-g="save"]' },
    { kid: 'BO', hash: '#/ba-me/qua', prep: `$('[data-g="cancel"]')?.click(); await sleep(200);`, box: '.ppage', h: 300, hot: '[data-give]' }],
  'nhap-de': [
    { hash: '#/ba-me/de', box: '.ppage', h: 460, hot: '.prow.plain.accent' },
    { hash: '#/ba-me/de/nhap', box: '.ppage', h: 560, hot: '#imp-file, [data-a="read"]' },
    { hash: '#/ba-me/de/nhap', prep: DRAFT, box: '.aqs', h: 560, hot: '[data-k="prompt"], [data-right="0"]' },
    { hash: '#/ba-me/de/nhap', prep: DRAFT, box: '.ppage', end: true, h: 220, hot: '[data-a="publish"]' },
    { hash: '#/ba-me/de', prep: `$('[data-lib-assign]').click(); await sleep(600);`, box: '.aassign', h: 520, hot: '.aa-kids, [data-m="due"]' }],
};
const bad = [];
let n = 0, bytes = 0;
for (const lang of ['vi', 'en']) for (const [id, list] of Object.entries(SHOTS)) {
  if (only && only !== id) continue;
  await load(base);
  mkdirSync(join(root, 'img/huong-dan', lang), { recursive: true });
  for (const [i, s] of list.entries()) {
    const name = `${lang}/${id}-${i + 1}`, kid = s.kid === 'BO' ? sample.bo : sample.an;
    try {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: s.screen || 1500, deviceScaleFactor: 2, mobile: true });
      const clip = await js(`
        const $ = q => document.querySelector(q), sleep = ms => new Promise(r => setTimeout(r, ms));
        const { state, save } = await import('/js/store.js'), acc = await import('/js/account.js');
        document.querySelectorAll('.modal-wrap, .sheet-wrap').forEach(x => x.remove());
        await acc.unlockParent('${pass}');   // the who-plays page locks the corner
        location.hash = '#/ba-me/tai-khoan'; await sleep(250);
        ${s.play ? `await acc.enterKid(${kid}, '').catch(() => {});` : ''}
        state.lang = '${lang}'; save();
        ${s.play ? '' : `location.hash = '#/ba-me/be/${kid}'; await sleep(700); state.lang = '${lang}'; save();`}
        location.hash = '${s.hash.replace('AN', sample.an)}'; await sleep(900);
        ${s.prep || ''}
        await sleep(300);
        const hot = [...document.querySelectorAll(${JSON.stringify(s.hot)})].filter(e => e.getClientRects().length), box = $('${s.box}');
        if (!box || !hot.length) return { err: 'not found: ' + (box ? 'hot' : 'box') + ' at ' + location.hash };
        const st = document.createElement('style');
        st.id = 'gd-shot'; st.textContent = '.gd-hot { outline: 4px solid #f59e0b !important; outline-offset: 3px !important; } .kid-chip.gd-hot, .plist > .gd-hot { outline-offset: -4px !important; } #toast, .toast { display: none !important; } *, *::before, *::after { animation: none !important; transition: none !important; }';
        $('#gd-shot')?.remove(); document.head.append(st);
        document.querySelectorAll('.gd-hot').forEach(e => e.classList.remove('gd-hot')); hot.forEach(e => e.classList.add('gd-hot'));
        window.scrollTo(0, 0); await sleep(100);
        const b = box.getBoundingClientRect(), hs = hot.map(e => e.getBoundingClientRect());
        const x = 0, w = 390, pad = 10, H = ${s.h};
        let y = Math.max(0, b.top - pad), y2 = Math.min(b.bottom + pad, y + H);
        const last = Math.max(...hs.map(r => r.bottom)), top = Math.min(...hs.map(r => r.top));
        if (${!!s.end}) { y2 = last + 20; y = Math.max(b.top - pad, 0, Math.min(y2 - H, top - 20)); }
        else y2 = Math.max(y2, last + 20);
        return { x, y: y + scrollY, width: w, height: y2 - y, ov: document.documentElement.scrollWidth };`);
      if (clip.err) { bad.push(`${name}: ${clip.err}`); continue; }
      const shoot = () => cdp('Page.captureScreenshot', { format: 'webp', quality: 72, clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height, scale: 1 }, captureBeyondViewport: true });
      const { data } = await shoot().catch(() => cdp('Page.bringToFront').then(shoot));   // now and then the first try hangs
      const buf = Buffer.from(data, 'base64');
      writeFileSync(join(root, 'img/huong-dan', `${name}.webp`), buf); n++; bytes += buf.length;
    } catch (e) { bad.push(`${name}: ${e.message.split('\n')[0]}`); }
  }
}
console.log(`${only || ''}: ${n} hình, ${Math.round(bytes / 1024)} KB${bad.length ? `\nTHIẾU:\n  ${bad.join('\n  ')}` : ''}`);
ws.close(); edge.kill(); server.close();
process.exit(bad.length ? 1 : 0);
