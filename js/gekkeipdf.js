// 月次集計の紙（gekkeikami.js の mai）を PDF に描く。部品 a は kamibuhin.js の buhinYomu が返す物。定め＝docs/gekkei-b3b2.md
// 数は足さない・直さない。読めない物が1つでも在れば止める（途中まで描いた紙は返さない）
import { naosu, habaTsukuru } from './kamibuhin.js';
const PT_W = 595.28, PT_H = 841.89, K = PT_W / 794, SAGE = 0.436; // SAGE＝枠の真ん中から字の足元まで（大きさに対する割合・字体の高さから）
const NANAME = Math.PI / 6; // 「練習」の傾き30度

const tashika = (o) => {
  const dame = (w) => { throw new Error('紙に描けない物：' + w); }, kazu = (...n) => n.every(Number.isFinite) || dame('数でない');
  if (!o || typeof o !== 'object') dame('空');
  if (!/^[0-9A-F]{6}$/i.test(o.iro)) dame('色');
  if (o.ji === undefined) { kazu(o.x, o.y, o.w, o.h, o.maru); if (o.w < 0 || o.h < 0 || o.maru < 0) dame('負の大きさ'); return; }
  kazu(o.x, o.y, o.size, ...(o.suke ? [] : [o.taka]));
  if (!['l', 'r', 'c'].includes(o.yose)) dame('寄せ');
  if (typeof o.futo !== 'boolean') dame('太さ');
};
// 角の丸い箱（左上が 0,0・y は下向き）。ue＝上の角だけ丸い
const kado = ({ w, h, maru: r, ue }) => {
  const b = ue ? 0 : r;
  return `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - b}${b ? ` A ${b} ${b} 0 0 1 ${w - b} ${h}` : ''} H ${b}${b ? ` A ${b} ${b} 0 0 1 0 ${h - b}` : ''} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
};

// dai＝PDF の題（紙の種類の名）。→ {bytes, nai}。nai＝元のままでは出せなかった字（呼んだ側が客に知らせる）
export async function egaku(a, mai, dai) {
  if (typeof dai !== 'string' || !dai) throw new Error('紙の題が無い');
  if (!Array.isArray(mai) || !mai.length || !mai.every((m) => Array.isArray(m) && m.length)) throw new Error('紙の中身が空');
  mai.flat().forEach(tashika);
  const { PDFDocument, rgb, degrees } = a.PDFLib, haba = habaTsukuru(a), nai = new Set(), tsukau = [new Set(), new Set()];
  const kami = mai.map((m) => m.map((o) => {
    if (o.ji === undefined) return o;
    const r = naosu(o.ji, a, o.futo); r.nai.forEach((c) => nai.add(c)); for (const c of r.ji) tsukau[+o.futo].add(c);
    return { ...o, ji: r.ji };
  }));
  const doc = await PDFDocument.create({ updateMetadata: false }); doc.registerFontkit(a.fontkit); doc.setTitle(dai); // 日付・店・客の名は入れない
  // 使った字だけの字体にして埋める（小さくできなければ丸ごと。見た目は同じ）
  const ume = async (moto, fk, ji) => {
    if (!ji.size) return null;
    const kumi = [...ji.add('〓')].map((c) => [c.codePointAt(0), fk.glyphForCodePoint(c.codePointAt(0)).id]);
    return doc.embedFont(a.FontSlim.slim(moto.slice(), kumi.map((k) => k[1]), kumi) ?? moto.slice(), { subset: false });
  };
  const jitai = [await ume(a.r, a.fk.r, tsukau[0]), await ume(a.b, a.fk.b, tsukau[1])];
  const iro = (h) => rgb(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
  for (const m of kami) {
    const p = doc.addPage([PT_W, PT_H]);
    for (const o of m) {
      const color = iro(o.iro);
      if (o.ji === undefined) {
        if (o.maru) p.drawSvgPath(kado(o), { x: o.x * K, y: PT_H - o.y * K, scale: K, color });
        else p.drawRectangle({ x: o.x * K, y: PT_H - (o.y + o.h) * K, width: o.w * K, height: o.h * K, color });
        continue;
      }
      if (!o.ji) continue;
      const w = haba(o.ji, o.size, o.futo), kihon = { font: jitai[+o.futo], size: o.size * K, color };
      if (o.suke) { // 真ん中の点（x,y）を軸に、左下から右上へ
        const c = Math.cos(NANAME), s = Math.sin(NANAME), v = SAGE * o.size;
        p.drawText(o.ji, { ...kihon, rotate: degrees(30), x: (o.x - (w / 2) * c + v * s) * K, y: PT_H - (o.y + (w / 2) * s + v * c) * K });
      } else p.drawText(o.ji, { ...kihon, x: (o.x - (o.yose === 'r' ? w : o.yose === 'c' ? w / 2 : 0)) * K, y: PT_H - (o.y + o.taka / 2 + SAGE * o.size) * K });
    }
  }
  return { bytes: await doc.save(), nai: [...nai] };
}
