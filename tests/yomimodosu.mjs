// 出来た PDF を読み戻す（gekkeipdf.test.mjs と scripts/e2e.mjs が使う。試験そのものではない）
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const yomu = (f) => new Uint8Array(readFileSync(new URL('../lib/' + f, import.meta.url)));
const buhin = (f) => { const m = { exports: {} }; new Function('module', 'exports', 'define', 'window', 'self', Buffer.from(yomu(f)).toString('utf8')).call({}, m, m.exports, undefined, {}, {}); return m.exports.default ?? m.exports; };
const PDFLib = buhin('pdf-lib.min.js'), fontkit = buhin('fontkit.umd.min.js'), FontSlim = buhin('font-slim.js'), r = yomu('RkKami-Regular.ttf'), b = yomu('RkKami-Bold.ttf');
export { PDFLib, fontkit };
export const MOTO = { r: fontkit.create(r.slice()), b: fontkit.create(b.slice()) }, A = { PDFLib, fontkit, FontSlim, r, b, fk: { r: fontkit.create(r.slice()), b: fontkit.create(b.slice()) } };

// 読み戻し：q〜Q の1組＝1つの物
const kakeru = ([a, b2, c, d, e, f], [A2, B, C, D, E, F]) => [a * A2 + b2 * C, a * B + b2 * D, c * A2 + d * C, c * B + d * D, e * A2 + f * C + E, e * B + f * D + F];
export const modosu = async (bytes) => {
  const doc = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
  return { doc, kami: doc.getPages().map((p) => {
    const c = p.node.Contents(), s = (c.asArray ? c.asArray().map((x) => doc.context.lookup(x)) : [c]).map((x) => Buffer.from(PDFLib.decodePDFRawStream(x).decode()).toString('latin1')).join('\n');
    const mono = []; let o, tsumi = [];
    for (const w of s.split(/\s+/).filter(Boolean)) {
      if (!/^[A-Za-z*]+$/.test(w)) { tsumi.push(w); continue; }
      const k = tsumi.map(Number); tsumi = [];
      if (w === 'q') o = { cm: [1, 0, 0, 1, 0, 0], ten: [], maga: 0 };
      else if (w === 'Q') { mono.push(o); o = null; }
      else if (w === 'cm') o.cm = kakeru(k, o.cm);
      else if (w === 'rg') o.iro = k;
      else if (w === 'Tf') { o.size = k[1]; o.moto = s; }
      else if (w === 'Tm') o.tm = k;
      else if (w === 'm' || w === 'l' || w === 'c') { const [x, y] = k.slice(-2), q = kakeru([1, 0, 0, 1, x, y], o.cm); o.ten.push([q[4], q[5]]); if (w === 'c') o.maga++; }
      else if (w === 'f') o.nuri = true;
      else assert.ok(['BT', 'ET', 'TL', 'w', 'd', 'h', 'T*', 'Tj'].includes(w), '知らない命令 ' + w);
    }
    // 字の列と書体の名は数でないので、別に順に拾う
    const tj = [...s.matchAll(/\/(\S+) \S+ Tf[\s\S]*?<([0-9A-F]*)> Tj/g)]; let i = 0;
    for (const x of mono) if (x.tm) { [, x.sho, x.gid] = tj[i++]; delete x.moto; } assert.equal(i, tj.length);
    return { mono, w: p.getWidth(), h: p.getHeight() };
  }) };
};
export const bangou = (s, futo) => [...s].map((c) => MOTO[futo ? 'b' : 'r'].glyphForCodePoint(c.codePointAt(0)).id.toString(16).toUpperCase().padStart(4, '0')).join('');
