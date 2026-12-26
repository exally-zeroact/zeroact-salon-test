// 月次の紙を PDF に描く所（定め＝docs/gekkei-b3b2.md）。出来た PDF を読み戻し、並びの元（mai）・手の数と当てる。場所の式は この試験が自分で持つ
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { narabe } from '../js/gekkeikami.js';
import { habaTsukuru } from '../js/kamibuhin.js';
import { hibou } from '../js/hibou.js';
import { egaku } from '../js/gekkeipdf.js';
let n = 0, all = 0; const t = async (name, f) => { all++; try { await f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const yomu = (f) => new Uint8Array(readFileSync(new URL('../lib/' + f, import.meta.url)));
const buhin = (f) => { const m = { exports: {} }; new Function('module', 'exports', 'define', 'window', 'self', Buffer.from(yomu(f)).toString('utf8')).call({}, m, m.exports, undefined, {}, {}); return m.exports.default ?? m.exports; };
const PDFLib = buhin('pdf-lib.min.js'), fontkit = buhin('fontkit.umd.min.js'), FontSlim = buhin('font-slim.js'), r = yomu('RkKami-Regular.ttf'), b = yomu('RkKami-Bold.ttf');
const MOTO = { r: fontkit.create(r.slice()), b: fontkit.create(b.slice()) }, A = { PDFLib, fontkit, FontSlim, r, b, fk: { r: fontkit.create(r.slice()), b: fontkit.create(b.slice()) } }, haba = habaTsukuru(A);
// 絵10の月
const E10 = JSON.parse(readFileSync(new URL('./e10-ichi.json', import.meta.url), 'utf8')), hi = {};
for (const [x, , w, h] of E10.bou) if (w < 18) hi[`2027-03-${String(Math.round((x - 64) / 21.61) + 1).padStart(2, '0')}`] = { yen: Math.round(((h / 92) * 132000) / 100) * 100, count: 1 };
const G = (l) => l.map(([na, count, yen]) => ({ na, count, yen }));
const d10 = () => ({ mise: 'サンプルサロン', tsuki: '2027年3月', total: 2688400, migi: [['前の月から', '−3.4%'], ['お客さま', '275人'], ['1人あたり', '¥9,776'], ['営業した日', '26日']], hibou: hibou(hi, '2027-03-01', '2027-03-31', () => false), fuda: [
  { na: '担当ごと', chu: [], gyo: G([['青木', 106, 1002100], ['佐伯', 80, 808500], ['水野', 89, 877800]]) }, { na: '予約の入口ごと', chu: [], gyo: G([['LINE', 85, 854700], ['ホットペッパー', 145, 1391500], ['電話・店頭', 45, 442200]]) },
  { na: 'メニューと商品', chu: [], gokei: 2688400, gyo: G([['カット＋カラー', 58, 765600], ['縮毛矯正', 28, 462000], ['カット＋パーマ', 27, 386100], ['カット', 65, 357500], ['カット＋トリートメント', 28, 246400], ['カラー', 31, 238700], ['ヘッドスパ', 38, 167200], ['商品', 24, 79200], ['値引き', 13, -14300]]) }] });
const M10 = narabe(d10(), haba, false).mai;
const nagai = (renshu) => { const d = d10(); d.fuda[2].gyo = G(Array.from({ length: 40 }, (_, i) => ['とても長い長いメニューの名前ですよ' + i, i, 1234 * i])); return narabe(d, haba, renshu).mai; };

// 読み戻し：q〜Q の1組＝1つの物
const kakeru = ([a, b2, c, d, e, f], [A2, B, C, D, E, F]) => [a * A2 + b2 * C, a * B + b2 * D, c * A2 + d * C, c * B + d * D, e * A2 + f * C + E, e * B + f * D + F];
const modosu = async (bytes) => {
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
const K = 595.28 / 794, H = 841.89, chikai = (a, z, na) => assert.ok(Math.abs(a - z) <= 0.01, `${na} ${a} ≠ ${z}`);
const bangou = (s, futo) => [...s].map((c) => MOTO[futo ? 'b' : 'r'].glyphForCodePoint(c.codePointAt(0)).id.toString(16).toUpperCase().padStart(4, '0')).join('');
const nagasa = (s, size, futo) => [...s].reduce((w, c) => w + MOTO[futo ? 'b' : 'r'].glyphForCodePoint(c.codePointAt(0)).advanceWidth, 0) / 1000 * size;
const awasu = async (bytes, mai) => {
  const { kami } = await modosu(bytes); assert.equal(kami.length, mai.length); let ji = 0, hako = 0;
  kami.forEach((p, i) => {
    assert.deepEqual([p.w, p.h], [595.28, 841.89]); assert.equal(p.mono.length, mai[i].length);
    p.mono.forEach((x, j) => {
      const o = mai[i][j], na = `${i + 1}枚目 ${j} ${o.ji ?? '箱'}`; [0, 2, 4].forEach((k, l) => assert.ok(Math.abs(x.iro[l] * 255 - parseInt(o.iro.slice(k, k + 2), 16)) < 1e-6, na + ' 色'));
      if (o.ji !== undefined) {
        ji++; assert.equal(x.gid, bangou(o.ji, o.futo), na + ' 字'); assert.ok(x.sho.startsWith(o.futo ? 'RkKami-Bold-' : 'RkKami-Regular-'), na + ' 太さ'); chikai(x.size, o.size * K, na + ' 大きさ');
        const w = nagasa(o.ji, o.size, o.futo), [a, b2, c, d, e, f] = x.tm;
        if (o.suke) { // 字の箱の真ん中（幅の半分・足元から 0.436）を元の点へ戻す
          const s3 = Math.sqrt(3) / 2; [a, b2, c, d].forEach((v, k) => chikai(v, [s3, 0.5, -0.5, s3][k], na + ' 傾き')); const p2 = (w / 2) * K, q2 = 0.436 * o.size * K; chikai(e + p2 * s3 - q2 * 0.5, o.x * K, na + ' x'); chikai(f + p2 * 0.5 + q2 * s3, H - o.y * K, na + ' y');
        } else { assert.deepEqual([a, b2, c, d], [1, 0, 0, 1]); chikai(e, (o.x - { l: 0, r: w, c: w / 2 }[o.yose]) * K, na + ' x'); chikai(f, H - (o.y + o.taka / 2 + 0.436 * o.size) * K, na + ' y'); }
      } else {
        hako++; assert.ok(x.nuri, na + ' 塗り'); const xs = x.ten.map((q) => q[0]), ys = x.ten.map((q) => q[1]), l = Math.min(...xs), u = Math.max(...ys);
        chikai(l, o.x * K, na + ' x'); chikai(u, H - o.y * K, na + ' y'); chikai(Math.max(...xs) - l, o.w * K, na + ' 幅'); chikai(u - Math.min(...ys), o.h * K, na + ' 高さ');
        assert.equal(x.maga, o.maru ? (o.ue ? 2 : 4) : 0, na + ' 角の数'); if (o.maru) { chikai(x.ten[0][0] - l, o.maru * K, na + ' 丸み'); chikai(x.ten[0][1], u, na + ' 丸み'); }
      }
    });
  });
  return [ji, hako];
};

let P10;
await t('1 絵10の月：字126・箱56 が全部、元の通りの場所・大きさ・色・太さ', async () => { P10 = await egaku(A, M10); assert.deepEqual(P10.nai, []); assert.deepEqual(await awasu(P10.bytes, M10), [126, 56]); });
await t('1 手の数：題の場所・右端の揃い', async () => {
  const [{ mono }] = (await modosu(P10.bytes)).kami, x = mono[0]; assert.equal(M10[0][0].ji, '月次集計'); chikai(x.tm[4], 47.98, 'x'); chikai(x.tm[5], 788.4, 'y'); chikai(x.size, 13.495, '大きさ');
  const hashi = (px) => M10[0].flatMap((o, i) => (o.ji !== undefined && o.yose === 'r' && o.x === px ? [mono[i].tm[4] + nagasa(o.ji, mono[i].size, o.futo)] : []));
  const a = hashi(730), c = hashi(610.1); assert.equal(a.length, 19); assert.equal(c.length, 15); a.forEach((v) => chikai(v, 547.3, '右端')); c.forEach((v) => chikai(v, 457.41, '件の右端'));
});
await t('1 わざと壊すと赤', async () => {
  const kowasu = async (na, f) => { const m = structuredClone(M10); f(m[0]); const { bytes } = await egaku(A, m); await assert.rejects(awasu(bytes, M10), assert.AssertionError, na + 'を見逃した'); }, sagasu = (m, s) => m.find((o) => o.ji === s) ?? assert.fail(s);
  await kowasu('額の1字', (m) => { sagasu(m, '1,002,100').ji = '1,002,200'; }); await kowasu('2行の入れ替え', (m) => { const x = sagasu(m, '青木'), y = sagasu(m, '佐伯'); [x.ji, y.ji] = [y.ji, x.ji]; });
  await kowasu('色', (m) => { sagasu(m, '青木').iro = '1C1C1D'; }); await kowasu('太さ', (m) => { sagasu(m, '合計').futo = false; }); await kowasu('箱の幅', (m) => { m.find((o) => o.h === 7).w += 1; }); await kowasu('丸み', (m) => { m.find((o) => o.h === 7).maru = 2; });
});
await t('2 練習の印：3枚とも一番下に1つ・本物の紙には無い', async () => {
  const m = nagai(true); assert.equal(m.length, 3); for (const l of m) { assert.equal(l[0].ji, '練習'); assert.equal(l.filter((o) => o.ji === '練習').length, 1); } await awasu((await egaku(A, m)).bytes, m);
  const h = nagai(false); assert.equal(h.length, 3); const { bytes } = await egaku(A, h); await awasu(bytes, h); const g = bangou('練習', true); for (const p of (await modosu(bytes)).kami) assert.ok(!p.mono.some((x) => x.gid === g));
});
await t('3 紙の字の形が、埋めた字体の中に元の形で在る', async () => {
  for (const { bytes } of [P10, await egaku(A, nagai(true))]) {
    const { doc, kami } = await modosu(bytes), { PDFName, PDFRawStream } = PDFLib, tsukau = { b: new Set(), r: new Set() };
    for (const p of kami) for (const x of p.mono) if (x.gid) for (const g of x.gid.match(/.{4}/g)) tsukau[x.sho.startsWith('RkKami-Bold') ? 'b' : 'r'].add(parseInt(g, 16));
    const ume = {}; for (const [, o] of doc.context.enumerateIndirectObjects()) { const na = o.get?.(PDFName.of('FontName')), ff = o.get?.(PDFName.of('FontFile2')) ?? o.get?.(PDFName.of('FontFile3')); if (ff) { const s = doc.context.lookup(ff); assert.ok(s instanceof PDFRawStream); const k = /Bold/.test(String(na)) ? 'b' : 'r'; assert.ok(!ume[k], '同じ太さが2つ'); ume[k] = fontkit.create(new Uint8Array(PDFLib.decodePDFRawStream(s).decode())); } }
    for (const k of ['r', 'b']) { assert.ok(tsukau[k].size > 5); const kara = new Set([0x20, 0x3000].map((c) => MOTO[k].glyphForCodePoint(c).id)); for (const g of tsukau[k]) { const e = ume[k].getGlyph(g).path.toSVG(); assert.equal(e, MOTO[k].getGlyph(g).path.toSVG(), k + g); assert.ok(e || kara.has(g), '形が空 ' + k + g); } }
  }
});
await t('3 無い字は〓で描いて知らせる', async () => {
  const m = structuredClone(M10); m[0].find((o) => o.ji === '青木').ji = '𠮷田'; const x = await egaku(A, m); assert.deepEqual(x.nai, ['𠮷']); const e = structuredClone(m); e[0].find((o) => o.ji === '𠮷田').ji = '〓田'; await awasu(x.bytes, e);
});
await t('4 字体を小さくできなくても同じ紙', async () => { const { bytes } = await egaku({ ...A, FontSlim: { slim: () => null } }, M10); assert.ok(bytes.length > 1e6); assert.deepEqual(await awasu(bytes, M10), [126, 56]); });
await t('5 読めない物が在れば止まる', async () => {
  const J = { x: 1, y: 1, size: 10, taka: 15, futo: false, iro: '1C1C1C', yose: 'l', ji: 'あ' }, B = { x: 1, y: 1, w: 9, h: 9, iro: '1C1C1C', maru: 0, ue: false }; await egaku(A, [[J, B]]);
  for (const mai of [undefined, null, [], [[]], [[J], []], [[null]], [[{ ...J, x: NaN }]], [[{ ...J, size: undefined }]], [[{ ...J, taka: undefined }]], [[{ ...J, iro: undefined }]], [[{ ...J, iro: 'xyzxyz' }]], [[{ ...J, iro: '#1C1C1C' }]], [[{ ...J, yose: 'm' }]], [[{ ...J, futo: undefined }]], [[{ ...J, ji: null }]], [[{ ...J, ji: 12 }]], [[{ ...J, ji: undefined }]], [[{ ...B, w: Infinity }]], [[{ ...B, h: -1 }]], [[{ ...B, maru: undefined }]]]) await assert.rejects(egaku(A, mai), undefined, JSON.stringify(mai));
  const kara = await egaku(A, [[{ ...J, ji: '' }, B]]); assert.equal((await modosu(kara.bytes)).kami[0].mono.length, 1);
});
await t('6 大きさと、書き残す事', async () => {
  assert.ok(P10.bytes.length < 120 * 1024, String(P10.bytes.length)); const { doc } = await modosu(P10.bytes); assert.equal(doc.getTitle(), '月次集計'); assert.deepEqual([doc.getAuthor(), doc.getCreationDate(), doc.getModificationDate(), doc.getSubject(), doc.getKeywords()], Array(5).fill(undefined));
});
console.log(`gekkeipdf ${n}/${all}`); if (!process.exitCode && all !== 9) { console.log('試験の本数が違う'); process.exitCode = 1; }
