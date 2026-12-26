// A small Excel (.xlsx) writer and reader, no library (THIET-KE-NHAP-XUAT-EXCEL.md).
// Writer: a zip without compression holding the workbook parts; text cells are inline strings, a few styles
// (header, wrapped text, red error cell, bold, meta), drop-down lists (data validation), hidden sheets and columns.
// Reader: unzips with the browser's DecompressionStream('deflate-raw') (Chrome, Edge, Safari 16.4+, Node 18+),
// reads shared and inline strings, numbers and the cached value of formulas. Returns every sheet as rows of strings.
// The XML parts are read with regular expressions (no DOMParser), so the same code runs in Node for the checks.

// ───── zip ─────
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export const enc = s => new TextEncoder().encode(s);
// files: [[name, Uint8Array, deflated?]] -> Uint8Array; an entry with its deflated bytes is stored compressed (method 8)
export function zip(files) {
  const parts = [], central = [];
  let off = 0;
  for (const [name, data, packed] of files) {
    const nm = enc(name), crc = crc32(data), body = packed || data, method = packed ? 8 : 0;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
    h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, body);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
    c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true);
    c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + body.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, size, true); e.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(e.buffer)];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0; for (const b of all) { out.set(b, p); p += b.length; }
  return out;
}
async function deflate(data) {
  const s = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function inflate(data) {
  if (typeof DecompressionStream === 'undefined') throw new Error('no_unzip');
  const s = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// want: the names to read (js/course-ppt.js also reads pictures)
export async function unzip(bytes, want = /\.(xml|rels)$/) {   // -> Map(name -> Uint8Array)
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let e = bytes.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not_xlsx');
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const out = new Map(), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('not_xlsx');
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nl));
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    const raw = bytes.subarray(start, start + csize);
    if (want.test(name)) out.set(name, method === 8 ? await inflate(raw) : method === 0 ? raw.slice() : null);
    p += 46 + nl + xl + cl;
  }
  return out;
}

// ───── write ─────
export const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const STYLE = { head: 1, wrap: 2, bad: 3, bold: 4, meta: 5, note: 6 };
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFECACA"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFF7D6"/></patternFill></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="7"><xf/>
<xf fontId="1" fillId="3" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf fillId="2" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf fillId="4" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf fontId="2" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>
</styleSheet>`;
function sheetXml(sh) {
  const rows = sh.rows.map((row, r) => {
    const cells = (row || []).map((c, k) => {
      const o = c != null && typeof c === 'object' ? c : { v: c };
      if (o.v == null || o.v === '') return o.s ? `<c r="${colName(k)}${r + 1}" s="${STYLE[o.s] || 0}"/>` : '';
      const s = o.s ? ` s="${STYLE[o.s] || 0}"` : '';
      if (typeof o.v === 'number' && Number.isFinite(o.v)) return `<c r="${colName(k)}${r + 1}"${s}><v>${o.v}</v></c>`;
      return `<c r="${colName(k)}${r + 1}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(o.v)}</t></is></c>`;
    }).join('');
    return `<row r="${r + 1}">${cells}</row>`;
  }).join('');
  const cols = sh.cols?.length ? `<cols>${sh.cols.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c.w || 12}" customWidth="1"${c.hidden ? ' hidden="1"' : ''}/>`).join('')}</cols>` : '';
  const freeze = sh.freeze ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sh.freeze - 1}" topLeftCell="A${sh.freeze}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : '';
  const dv = sh.validations?.length ? `<dataValidations count="${sh.validations.length}">${sh.validations.map(d =>
    `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="${esc(d.title || '')}" error="${esc(d.error || '')}" sqref="${d.sqref}"><formula1>"${esc(d.list.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${freeze}${cols}<sheetData>${rows}</sheetData>${dv}</worksheet>`;
}
// sheets: [{ name, rows: [[value | { v, s }]], cols: [{ w, hidden }], hidden, freeze: first scrolling row, validations: [{ sqref, list, title, error }] }]
export const writeXlsx = sheets => zip(parts(sheets));
// the same file, compressed (about 1/6 of the size) where the browser can (CompressionStream); else as writeXlsx
export async function packXlsx(sheets) {
  return packZip(parts(sheets));
}
// also used by js/pptx.js
export async function packZip(files) {
  if (typeof CompressionStream === 'undefined') return zip(files);
  return zip(await Promise.all(files.map(async ([n, d]) => [n, d, await deflate(d)])));
}
function parts(sheets) {
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name.slice(0, 31))}" sheetId="${i + 1}"${s.hidden ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ];
  return files.map(([n, x]) => [n, enc(x)]);
}

// ───── read ─────
const unesc = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1))
  : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()]));
const textOf = xml => { let s = ''; const re = /<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>|<(?:\w+:)?t(?:\s[^>]*)?\/>/g; let m; while ((m = re.exec(xml))) s += m[1] ? unesc(m[1]) : ''; return s; };
const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag); return m ? unesc(m[1]) : null; };
const colIndex = ref => { const m = /^([A-Z]+)/.exec(ref || ''); if (!m) return -1; let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
// -> { sheets: [{ name, hidden, rows: [[string]] }] } (row k of the array is Excel row k + 1)
export async function readXlsx(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('not_xlsx');
  const files = await unzip(bytes), dec = new TextDecoder();
  const get = n => { const b = files.get(n); return b ? dec.decode(b) : ''; };
  const wb = get('xl/workbook.xml');
  if (!wb) throw new Error('not_xlsx');
  const rels = new Map(); { const re = /<Relationship\b[^>]*>/g; let m; const x = get('xl/_rels/workbook.xml.rels'); while ((m = re.exec(x))) rels.set(attr(m[0], 'Id'), attr(m[0], 'Target')); }
  const shared = []; { const re = /<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g; let m; const x = get('xl/sharedStrings.xml'); while ((m = re.exec(x))) shared.push(textOf(m[1])); }
  const sheets = [];
  const sre = /<(?:\w+:)?sheet\b[^>]*>/g; let sm;
  while ((sm = sre.exec(wb))) {
    const name = attr(sm[0], 'name'), rid = attr(sm[0], 'r:id');
    let target = rels.get(rid) || '';
    target = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
    const x = get(target), rows = [];
    const rre = /<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g; let rm, rn = 0;
    while ((rm = rre.exec(x))) {
      const r = +(attr(`<row ${rm[1]}>`, 'r') || rn + 1); rn = r;
      const row = [];
      const cre = /<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g; let cm, cn = -1;
      while ((cm = cre.exec(rm[2] || ''))) {
        const tag = `<c ${cm[1]}>`, k = colIndex(attr(tag, 'r')); cn = k >= 0 ? k : cn + 1;
        const t = attr(tag, 't'), body = cm[2] || '';
        const vm = /<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/.exec(body), v = vm ? unesc(vm[1]) : '';
        row[cn] = t === 's' ? (shared[+v] ?? '') : t === 'inlineStr' ? textOf(body) : t === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : v;
      }
      rows[r - 1] = Array.from(row, c => c ?? '');
    }
    sheets.push({ name, hidden: attr(sm[0], 'state') === 'hidden', rows: Array.from(rows, r => r || []) });
  }
  return { sheets };
}

// Save bytes as a file in the browser
export function download(bytes, name, type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
