// A small PowerPoint (.pptx) writer, no library (THIET-KE-POWERPOINT.md). It writes what js/course-pptx.js lays out:
// slides of 960 × 540 points (16:9) with text boxes, cards and circles, all of them real, editable PowerPoint objects.
// Colours are theme colours, so the teacher can still change the theme in PowerPoint; the title of a slide is a
// title placeholder (outline view, screen readers); the background and its shapes sit on the slide master.
//
// deck: { title, theme, slides: [{ cover, boxes: [box], notes, main, trig, noClick, hidden, key }] }
// theme: { name, font, ink, bg, head, card, accent, on, two, deep, t1, t2, num: { y, h, color } (the slide number),
//   deco: [{ shape: 'rect' | 'ellipse', x, y, w, h, color }], bgImage: { bytes, type, w, h } (over the whole slide) }
// box: { x, y, w, h, size, paras: [string | [[text, { color, bold, size, tab, flat }]]], bold, color, fill, clear (invisible, still
//   takes clicks), line: { color, w, alpha }, align: 'l' | 'ctr' | 'r', anchor: 't' | 'ctr' | 'b', pad, gap, hang, round, oval, title,
//   name, hide (hidden until its turn), jump: 'next' | key of a slide, link: the jump is on the text, so a visited one turns grey }
// a paragraph with a tab piece hangs: its lines start at `hang`; flat: this paragraph does not
// main: [click: [[box number, 'in' | 'out', ms, delay, filter]]] what each click on the slide does
// trig: [[box number, [click, …]]] what each click on that box does
// colours of boxes are the names of the theme's colours: ink, bg, head, card, accent, on, two, deep, t1, t2.
import { enc, esc, packZip } from './xlsx.js';

export const PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const E = pt => Math.round(pt * 12700);
const CLR = { ink: 'tx1', bg: 'bg1', head: 'tx2', card: 'bg2', accent: 'accent1', on: 'accent2', two: 'accent3', deep: 'accent4', t1: 'accent5', t2: 'accent6' };
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const CT = 'application/vnd.openxmlformats-officedocument.presentationml';

const fillOf = (c, alpha = 1) => `<a:solidFill><a:schemeClr val="${CLR[c]}"${alpha < 1 ? `><a:alpha val="${Math.round(alpha * 100000)}"/></a:schemeClr>` : '/>'}</a:solidFill>`;
const xfrm = (b, tag = 'a') => `<${tag}:xfrm><a:off x="${E(b.x)}" y="${E(b.y)}"/><a:ext cx="${E(b.w)}" cy="${E(b.h)}"/></${tag}:xfrm>`;
const run = (s, size, bold, color, link = '') => `<a:r><a:rPr lang="vi-VN" sz="${Math.round(size * 100)}" b="${bold ? 1 : 0}" dirty="0">${fillOf(color)}${link}</a:rPr><a:t>${esc(s)}</a:t></a:r>`;
const para = (p, b, link) => { const list = (Array.isArray(p) ? p : [[p]]).filter(x => x[0] !== ''), hang = list.some(x => x[1] && x[1].flat) ? 0 : E(b.hang || 0);
  return `<a:p><a:pPr marL="${hang}" indent="${-hang}" algn="${b.align || 'l'}"><a:spcBef><a:spcPts val="${Math.round((b.gap || 0) * 100)}"/></a:spcBef><a:buNone/></a:pPr>${
    list.map(([s, o = {}]) => run(s, o.size || b.size, o.bold ?? b.bold, o.color || b.color || 'ink', link)).join('')}<a:endParaRPr lang="vi-VN" sz="${Math.round(b.size * 100)}" dirty="0"/></a:p>`; };
const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

const hlink = (to, rel) => (to === 'next' ? '<a:hlinkClick r:id="" action="ppaction://hlinkshowjump?jump=nextslide"/>' : `<a:hlinkClick r:id="${rel}" action="ppaction://hlinksldjump"/>`);
// rel(key): the relationship id of the slide with that key
function boxXml(b, id, cover, rel) {
  const pad = E(b.pad || 0), link = b.jump ? hlink(b.jump, rel(b.jump)) : '', shape = b.fill || b.line, name = `name="${esc(b.name || `Text ${id}`)}"`;
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" ${name}${link && !b.link ? `>${link}</p:cNvPr>` : '/>'}<p:cNvSpPr${b.title ? '><a:spLocks noGrp="1"/></p:cNvSpPr>' : shape ? '/>' : ' txBox="1"/>'}<p:nvPr>${
    b.title ? `<p:ph type="${cover ? 'ctrTitle' : 'title'}"/>` : ''}</p:nvPr></p:nvSpPr><p:spPr>${xfrm(b)}<a:prstGeom prst="${b.oval ? 'ellipse' : b.round ? 'roundRect' : 'rect'}"><a:avLst>${
    b.round && !b.oval ? `<a:gd name="adj" fmla="val ${Math.min(50000, Math.round(12 / Math.min(b.w, b.h) * 100000))}"/>` : ''}</a:avLst></a:prstGeom>${b.fill ? fillOf(b.fill, b.clear ? 0 : 1) : '<a:noFill/>'}${
    b.line ? `<a:ln w="${E(b.line.w)}">${fillOf(b.line.color, b.line.alpha)}</a:ln>` : '<a:ln><a:noFill/></a:ln>'}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${pad}" tIns="${E(Math.min(b.pad || 0, 4))}" rIns="${pad}" bIns="${E(Math.min(b.pad || 0, 4))}" anchor="${b.anchor || 't'}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${
    (b.paras.length ? b.paras : ['']).map(s => para(s, b, b.link ? link : '')).join('')}</p:txBody></p:sp>`;
}

// ───── animation: the timing tree of a slide ─────
const DUR = 400;
function timingXml(s) {
  if (!s.main && !s.trig) return '';
  let n = 1; const nid = () => ++n, turns = {}, sid = i => i + 2;
  const effect = ([box, kind, ms = DUR, delay = 0, filter = 'fade'], first) => {
    const sp = sid(box), on = kind === 'in', grp = turns[box] = (turns[box] ?? -1) + 1, wipe = filter.startsWith('wipe');
    const id = nid(), tgt = `<p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl>`;
    const set = () => `<p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="${on ? 0 : ms - 1}"/></p:stCondLst></p:cTn>${tgt}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${on ? 'visible' : 'hidden'}"/></p:to></p:set>`;
    const anim = () => `<p:animEffect transition="${kind}" filter="${filter}"><p:cBhvr><p:cTn id="${nid()}" dur="${ms}"/>${tgt}</p:cBhvr></p:animEffect>`;
    return `<p:par><p:cTn id="${id}" presetID="${wipe ? 22 : 10}" presetClass="${on ? 'entr' : 'exit'}" presetSubtype="${filter.includes('right') ? 2 : 0}" fill="hold" grpId="${grp}" nodeType="${first ? 'clickEffect' : 'withEffect'}"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${on ? set() + anim() : anim() + set()}</p:childTnLst></p:cTn></p:par>`;
  };
  const click = (list, own) => `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="${own ? 0 : 'indefinite'}"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${list.map((e, i) => effect(e, i === 0)).join('')}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
  const edge = (tag, evt) => `<p:${tag}><p:cond evt="${evt}" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:${tag}>`;
  let x = '';
  if (s.main && s.main.length) x += `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${nid()}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${s.main.map(c => click(c, false)).join('')}</p:childTnLst></p:cTn>${edge('prevCondLst', 'onPrev')}${edge('nextCondLst', 'onNext')}</p:seq>`;
  for (const [box, clicks] of s.trig || []) {
    const cond = `<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="${sid(box)}"/></p:tgtEl></p:cond>`;
    x += `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${nid()}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq"><p:stCondLst>${cond}</p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>${clicks.map(c => click(c, true)).join('')}</p:childTnLst></p:cTn><p:nextCondLst>${cond}</p:nextCondLst></p:seq>`;
  }
  if (!x) return '';
  const build = Object.keys(turns).map(Number).flatMap(b => Array.from({ length: turns[b] + 1 }, (_, g) => `<p:bldP spid="${sid(b)}" grpId="${g}"${s.boxes[b].fill || s.boxes[b].line ? ' animBg="1"' : ''}/>`)).join('');
  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>${x}</p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>${build}</p:bldLst></p:timing>`;
}
const numberXml = (id, num) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Slide number"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm({ x: 895, y: num.y, w: 50, h: num.h })}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="vi-VN" sz="1300" b="1">${fillOf(num.color)}</a:rPr><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="vi-VN" sz="1300"/></a:p></p:txBody></p:sp>`;
// the slides a slide jumps to, each once
const jumpsOf = s => [...new Set(s.boxes.map(b => b.jump).filter(j => j && j !== 'next'))];
const slideXml = (s, th) => { const first = s.notes ? 3 : 2, jumps = jumpsOf(s), rel = k => `rId${first + jumps.indexOf(k)}`;
  return `${XML}<p:sld ${NS}${s.hidden ? ' show="0"' : ''}><p:cSld><p:spTree>${GROUP}${s.boxes.map((b, i) => boxXml(b, i + 2, s.cover, rel)).join('')}${th.num ? numberXml(s.boxes.length + 2, th.num) : ''}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>${s.noClick ? '<p:transition advClick="0"/>' : ''}${timingXml(s)}</p:sld>`; };

const ph = (id, type, b, size, anchor) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${type}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="${type}"/></p:nvPr></p:nvSpPr><p:spPr>${xfrm(b)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle><a:lvl1pPr><a:defRPr sz="${size * 100}"/></a:lvl1pPr></a:lstStyle><a:p><a:r><a:rPr lang="vi-VN"/><a:t>…</a:t></a:r></a:p></p:txBody></p:sp>`;
const TITLE = { x: 40, y: 14, w: 880, h: 56 }, COVER = { x: 40, y: 120, w: 880, h: 170 };
const deco = list => (list || []).map((d, i) => `<p:sp><p:nvSpPr><p:cNvPr id="${i + 10}" name="Deco ${i + 1}"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr>${xfrm(d)}<a:prstGeom prst="${d.shape || 'rect'}"><a:avLst/></a:prstGeom>${fillOf(d.color)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>`).join('');
const levels = (color, size) => Array.from({ length: 9 }, (_, i) => `<a:lvl${i + 1}pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${size * 100}">${fillOf(color)}<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl${i + 1}pPr>`).join('');
const CLRMAP = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
const BG = '<p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>';
// the school's own background fills the slide; what sticks out is cut off
const bgXml = im => { if (!im) return BG; const r = im.w / im.h / (16 / 9), cut = Math.round((1 - (r > 1 ? 1 / r : r)) * 50000), side = r > 1 ? `l="${cut}" r="${cut}"` : `t="${cut}" b="${cut}"`;
  return `<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId4"/><a:srcRect${cut > 200 ? ` ${side}` : ''}/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>`; };
const masterXml = th => `${XML}<p:sldMaster ${NS}><p:cSld>${bgXml(th.bgImage)}<p:spTree>${GROUP}${deco(th.deco)}${ph(2, 'title', TITLE, 34, 'ctr')}</p:spTree></p:cSld>${CLRMAP}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/><p:sldLayoutId id="2147483650" r:id="rId2"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:buNone/><a:defRPr sz="3200" b="1">${fillOf('head')}<a:latin typeface="+mj-lt"/><a:ea typeface="+mj-ea"/><a:cs typeface="+mj-cs"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle>${levels('ink', 24)}</p:bodyStyle><p:otherStyle>${levels('ink', 18)}</p:otherStyle></p:txStyles></p:sldMaster>`;
const layoutXml = (type, name, sp) => `${XML}<p:sldLayout ${NS} type="${type}" preserve="1"><p:cSld name="${name}"><p:spTree>${GROUP}${sp}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
const hex = c => `<a:srgbClr val="${c.replace('#', '').toUpperCase()}"/>`;
const themeXml = th => `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${esc(th.name)}"><a:themeElements><a:clrScheme name="${esc(th.name)}"><a:dk1>${hex(th.ink)}</a:dk1><a:lt1>${hex(th.bg)}</a:lt1><a:dk2>${hex(th.head)}</a:dk2><a:lt2>${hex(th.card)}</a:lt2><a:accent1>${hex(th.accent)}</a:accent1><a:accent2>${hex(th.on)}</a:accent2><a:accent3>${hex(th.two)}</a:accent3><a:accent4>${hex(th.deep)}</a:accent4><a:accent5>${hex(th.t1)}</a:accent5><a:accent6>${hex(th.t2)}</a:accent6><a:hlink>${hex(th.head)}</a:hlink><a:folHlink>${hex('#a7b0ab')}</a:folHlink></a:clrScheme><a:fontScheme name="${esc(th.font)}"><a:majorFont><a:latin typeface="${esc(th.font)}"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="${esc(th.font)}"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

// speaker notes: a notes master (with its own theme) and a page per slide that has notes
const NOTE_IMG = { x: 60, y: 60, w: 420, h: 236 }, NOTE_TXT = { x: 60, y: 330, w: 420, h: 330 };
const noteShapes = body => `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"${body ? '' : ' idx="2"'}/></p:nvPr></p:nvSpPr><p:spPr>${body ? '' : `${xfrm(NOTE_IMG)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="9525"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:ln>`}</p:spPr></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body"${body ? ' idx="1"' : ' sz="quarter" idx="3"'}/></p:nvPr></p:nvSpPr><p:spPr>${body ? '' : `${xfrm(NOTE_TXT)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`}</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>${body || '<a:p><a:r><a:rPr lang="vi-VN"/><a:t>…</a:t></a:r></a:p>'}</p:txBody></p:sp>`;
const notesMaster = () => `${XML}<p:notesMaster ${NS}><p:cSld>${BG}<p:spTree>${GROUP}${noteShapes('')}</p:spTree></p:cSld>${CLRMAP}<p:notesStyle>${levels('ink', 12)}</p:notesStyle></p:notesMaster>`;
const notesXml = text => `${XML}<p:notes ${NS}><p:cSld><p:spTree>${GROUP}${noteShapes(String(text).split('\n').map(s => `<a:p><a:r><a:rPr lang="vi-VN" dirty="0"/><a:t>${esc(s)}</a:t></a:r></a:p>`).join(''))}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
const PLAIN = { name: 'Notes', font: 'Arial', ink: '#000000', bg: '#ffffff', head: '#222222', card: '#eeeeee', accent: '#4f5bd5', on: '#ffffff', two: '#0d7a5f', deep: '#222222', t1: '#eeeeee', t2: '#eeeeee' };

const rels = list => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${type.includes('/') ? type : `${REL}/${type}`}" Target="${target}"/>`).join('')}</Relationships>`;

// the parts of the package: [[name, bytes]]
export function pptxParts({ title, theme, slides }) {
  const n = slides.length, noted = slides.map((s, i) => (s.notes ? i + 1 : 0)).filter(Boolean), hasNotes = noted.length > 0;
  const im = theme.bgImage, imName = im && `image1.${im.type === 'image/png' ? 'png' : 'jpeg'}`, at = new Map(slides.map((s, i) => [s.key, i + 1]));
  const over = (part, type) => `<Override PartName="/${part}" ContentType="${type}"/>`;
  const now = `${new Date().toISOString().slice(0, 19)}Z`;
  const files = [
    ['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${im ? `<Default Extension="${imName.split('.')[1]}" ContentType="${im.type}"/>` : ''}${
      over('ppt/presentation.xml', `${CT}.presentation.main+xml`)}${over('ppt/slideMasters/slideMaster1.xml', `${CT}.slideMaster+xml`)}${[1, 2].map(i => over(`ppt/slideLayouts/slideLayout${i}.xml`, `${CT}.slideLayout+xml`)).join('')}${
      over('ppt/theme/theme1.xml', 'application/vnd.openxmlformats-officedocument.theme+xml')}${slides.map((_, i) => over(`ppt/slides/slide${i + 1}.xml`, `${CT}.slide+xml`)).join('')}${
      hasNotes ? over('ppt/notesMasters/notesMaster1.xml', `${CT}.notesMaster+xml`) + over('ppt/theme/theme2.xml', 'application/vnd.openxmlformats-officedocument.theme+xml') + noted.map(i => over(`ppt/notesSlides/notesSlide${i}.xml`, `${CT}.notesSlide+xml`)).join('') : ''}${
      over('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml')}${over('docProps/app.xml', 'application/vnd.openxmlformats-officedocument.extended-properties+xml')}</Types>`],
    ['_rels/.rels', rels([['officeDocument', 'ppt/presentation.xml'], ['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['extended-properties', 'docProps/app.xml']])],
    ['docProps/core.xml', `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`],
    ['docProps/app.xml', `${XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Slides>${n}</Slides></Properties>`],
    ['ppt/presentation.xml', `${XML}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${hasNotes ? `<p:notesMasterIdLst><p:notesMasterId r:id="rId${n + 2}"/></p:notesMasterIdLst>` : ''}<p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${E(960)}" cy="${E(540)}"/><p:notesSz cx="${E(540)}" cy="${E(720)}"/></p:presentation>`],
    ['ppt/_rels/presentation.xml.rels', rels([['slideMaster', 'slideMasters/slideMaster1.xml'], ...slides.map((_, i) => ['slide', `slides/slide${i + 1}.xml`]), ...(hasNotes ? [['notesMaster', 'notesMasters/notesMaster1.xml']] : []), ['theme', 'theme/theme1.xml']])],
    ['ppt/theme/theme1.xml', themeXml(theme)],
    ['ppt/slideMasters/slideMaster1.xml', masterXml(theme)],
    ['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['slideLayout', '../slideLayouts/slideLayout2.xml'], ['theme', '../theme/theme1.xml'], ...(im ? [['image', `../media/${imName}`]] : [])])],
    ...(im ? [[`ppt/media/${imName}`, im.bytes]] : []),
    ['ppt/slideLayouts/slideLayout1.xml', layoutXml('title', 'Title', ph(2, 'ctrTitle', COVER, 54, 'b'))],
    ['ppt/slideLayouts/slideLayout2.xml', layoutXml('titleOnly', 'Content', ph(2, 'title', TITLE, 34, 'ctr'))],
    ...[1, 2].map(i => [`ppt/slideLayouts/_rels/slideLayout${i}.xml.rels`, rels([['slideMaster', '../slideMasters/slideMaster1.xml']])]),
    ...slides.flatMap((s, i) => [[`ppt/slides/slide${i + 1}.xml`, slideXml(s, theme)],
      [`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels([['slideLayout', `../slideLayouts/slideLayout${s.cover ? 1 : 2}.xml`], ...(s.notes ? [['notesSlide', `../notesSlides/notesSlide${i + 1}.xml`]] : []), ...jumpsOf(s).map(k => ['slide', `slide${at.get(k)}.xml`])])]]),
    ...(hasNotes ? [['ppt/theme/theme2.xml', themeXml(PLAIN)], ['ppt/notesMasters/notesMaster1.xml', notesMaster()], ['ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([['theme', '../theme/theme2.xml']])],
      ...noted.flatMap(i => [[`ppt/notesSlides/notesSlide${i}.xml`, notesXml(slides[i - 1].notes)], [`ppt/notesSlides/_rels/notesSlide${i}.xml.rels`, rels([['notesMaster', '../notesMasters/notesMaster1.xml'], ['slide', `../slides/slide${i}.xml`]])]])] : []),
  ];
  return files.map(([name, x]) => [name, typeof x === 'string' ? enc(x) : x]);
}
export const packPptx = deck => packZip(pptxParts(deck));
