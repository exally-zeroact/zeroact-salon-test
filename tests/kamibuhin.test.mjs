// 月次の紙の下ごしらえ（定め＝docs/gekkei-b3b1.md）。正解＝手で決めた字と、字体から測った番号・幅。2人目の数え手＝pdf-lib
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
let n = 0, all = 0; const t = async (name, f) => { all++; try { await f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const LIB = new URL('../lib/', import.meta.url), yomu = (f) => new Uint8Array(readFileSync(new URL(f, LIB)));
// UMD の部品を、頁（window）に居る形で動かす
const ugokasu = (w, src) => new Function('window', 'self', 'globalThis', 'module', 'exports', 'define', src).call(w, w, w, w);
// 偽の頁。okuru(名, signal) が返す物を fetch の返事にする。tokei＝偽の時計
let okuru, kaisuu, tokei; const HONMONO = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
const nagare = (bytes, kizami = 65536, ms = 0, signal) => { let i = 0; return { ok: true, status: 200, body: { getReader: () => ({ read: async () => {
  if (ms && i < bytes.length) tokei.susumu(ms);
  signal?.throwIfAborted(); if (i >= bytes.length) return { done: true };
  const value = bytes.subarray(i, i += kizami); return { done: false, value };
} }) } }; };
const futsuu = (na, signal) => nagare(yomu(na), 65536, 0, signal);
const kumitate = () => {
  const w = {}, blobs = new Map(), yakusoku = new Map(); kaisuu = {}; okuru = futsuu; let ima = 0, id = 0, haitta = 0;
  tokei = { susumu(ms) { ima += ms; for (const [k, v] of [...yakusoku]) if (v.at <= ima) { yakusoku.delete(k); v.f(); } }, get ima() { return ima; } };
  globalThis.setTimeout = (f, ms) => { yakusoku.set(++id, { f, at: ima + ms }); return id; }; globalThis.clearTimeout = (k) => yakusoku.delete(k);
  globalThis.window = w; globalThis.fetch = async (u, { signal }) => { const na = u.split('/').at(-1); assert.ok(u.includes('/lib/')); kaisuu[na] = (kaisuu[na] ?? 0) + 1; return okuru(na, signal); };
  URL.createObjectURL = (b) => { const k = 'blob:' + ++id; blobs.set(k, b); return k; }; URL.revokeObjectURL = (k) => blobs.delete(k);
  globalThis.document = { createElement: () => ({ remove() { haitta--; } }), head: { append(s) { haitta++; blobs.get(s.src).text().then((src) => { try { ugokasu(w, w.kowasu ? '' : src); } catch { s.onerror(); return; } s.onload(); }); } } };
  return { w, nokori: () => [blobs.size, haitta, yakusoku.size] };
};
let ban = 0; const atarashii = () => import('../js/kamibuhin.js?' + ++ban);
const dame = async (p) => { const e = await p.then(() => null, (x) => x); assert.ok(e, '読めた事になった'); assert.equal(e.yomenai, true, e.stack); };
const goukei = 525099 + 758440 + 14000 + 3686980 + 3680724;

let A, M;
await t('1度に2回押しても1回だけ読む・進みは合計で終わる・後に物を残さない', async () => {
  const k = kumitate(); M = await atarashii(); const s = [];
  const [x, y] = await Promise.all([M.buhinYomu((v, z) => s.push([v, z])), M.buhinYomu()]); assert.equal(x, y); A = x; assert.equal(await M.buhinYomu(), x);
  assert.deepEqual(Object.values(kaisuu), [1, 1, 1, 1, 1]); assert.deepEqual(s.at(-1), [goukei, 8665243]); assert.ok(s.every(([v], i) => !i || v >= s[i - 1][0])); assert.deepEqual(k.nokori(), [0, 0, 0]);
});
await t('128kbps でも最後まで落ちる（約9分）', async () => {
  kumitate(); okuru = (na, sig) => nagare(yomu(na), 16000, 1000, sig); const m = await atarashii(); await m.buhinYomu(); assert.ok(tokei.ima > 530000 && tokei.ima < 560000, String(tokei.ima));
});
await t('30秒まったく来なければ切る・次は落とし終えた物を取り直さない', async () => {
  const k = kumitate(), m = await atarashii();
  const tomaru = (sig) => { let i = 0; return { ok: true, status: 200, body: { getReader: () => ({ read: () => i++ ? new Promise((_, ng) => { sig.addEventListener('abort', () => ng(sig.reason)); tokei.susumu(29999); assert.equal(sig.aborted, false); tokei.susumu(1); }) : Promise.resolve({ done: false, value: new Uint8Array(9) }) }) } }; };
  okuru = (na, sig) => (na === 'RkKami-Bold.ttf' ? tomaru(sig) : futsuu(na, sig));
  await dame(m.buhinYomu()); assert.deepEqual(k.nokori(), [0, 0, 0]); okuru = futsuu; await m.buhinYomu();
  assert.deepEqual(kaisuu, { 'pdf-lib.min.js': 1, 'fontkit.umd.min.js': 1, 'font-slim.js': 1, 'RkKami-Regular.ttf': 1, 'RkKami-Bold.ttf': 2 });
});
const html = new TextEncoder().encode('<html>ログインしてください</html>');
for (const [name, na, f] of [['404', 'font-slim.js', () => ({ ok: false, status: 404 })], ['網が切れた', 'pdf-lib.min.js', () => { throw new TypeError('Failed to fetch'); }], ['200 で別の頁', 'fontkit.umd.min.js', () => nagare(html)], ['字体が短い', 'RkKami-Regular.ttf', () => nagare(yomu('RkKami-Regular.ttf').subarray(0, 3686979))], ['字体が長い', 'RkKami-Bold.ttf', () => nagare(new Uint8Array(3680725))]])
  await t(name + '＝読めない・押し直せば読める', async () => { const k = kumitate(), m = await atarashii(); okuru = (x, sig) => x === na ? f() : futsuu(x, sig); await dame(m.buhinYomu()); okuru = futsuu; assert.ok((await m.buhinYomu()).fk.b); assert.equal(kaisuu[na], 2); assert.deepEqual(k.nokori(), [0, 0, 0]); });
await t('部品が動かない＝読めない・押し直せば読める', async () => { const k = kumitate(), m = await atarashii(); k.w.kowasu = true; await dame(m.buhinYomu()); k.w.kowasu = false; await m.buhinYomu(); assert.equal(kaisuu['pdf-lib.min.js'], 2); assert.equal(kaisuu['RkKami-Bold.ttf'], 1); });
Object.assign(globalThis, HONMONO);

const N = (s, futo = false) => { const r = M.naosu(s, A, futo); return [r.ji, r.nai]; };
await t('字の直し（手の表・細字と太字）', () => {
  for (const f of [false, true]) for (const [s, ji, nai = []] of [['か\u3099', '\u304C'], ['は\u200D\u3099', '\u3070'], ['e\u0301', '\u00E9'], ['\uFA19\uFA1B\uFA26髙﨑', '\uFA19\uFA1B\uFA26髙﨑'], ['葛\u{E0100}', '葛', ['葛\u{E0100}']], ['𠮷🙂𠮷', '〓〓〓', ['𠮷', '🙂']],
    ['❤\uFE0F', '〓', ['❤']], ['☎\uFE0F', '☎'], ['a\tb\nc', 'a b c'], ['', ''], ['\u200B', '〓', ['見えない字']], ['\u200E\u202Aカット\u2069\u0085', 'カット'], ['\uD842', '〓', ['\uD842']], ['−¥1,234 98.5% 12件（7日まで）・—', '−¥1,234 98.5% 12件（7日まで）・—']]) assert.deepEqual(N(s, f), [ji, nai], JSON.stringify(s));
  assert.throws(() => N(null)); assert.throws(() => N(1234));
});
// pdf-lib に描かせて、紙に入った字の番号を読む
const bangou = async (gyo) => {
  const { PDFDocument } = A.PDFLib, doc = await PDFDocument.create(); doc.registerFontkit(A.fontkit); const f = await doc.embedFont(A.r.slice(), { subset: false }), p = doc.addPage();
  const haba = gyo.map((s) => { p.drawText(s, { font: f, size: 10 }); return f.widthOfTextAtSize(s, 1000); });
  const b = Buffer.from(await doc.save({ useObjectStreams: false })), out = [];
  for (let i = 0; (i = b.indexOf('stream\n', i)) >= 0; i += 7) { if (b.subarray(i - 3, i).toString() === 'end') continue; try { const x = inflateSync(b.subarray(i + 7)).toString('latin1'); if (/ Tj/.test(x)) out.push(...[...x.matchAll(/<([0-9A-F]+)> Tj/g)].map((m) => m[1])); } catch { /* 圧縮していない所 */ } }
  return { out, haba };
};
await t('見えない字の後の「-」が消えない', async () => {
  const { out, haba } = await bangou([N('a\u00ADb')[0], N('A-1')[0]]); assert.equal(out[1], '0022000E0012'); assert.ok(Math.abs(haba[1] - 1510) < 1e-6);
  assert.equal((await bangou(['a\u00ADb', 'A-1'])).out[1], '002200010012', '直しを通さないと消える、という前提が変わった');
});
await t('幅は手の数・pdf-lib と同じ', async () => {
  const h = M.habaTsukuru(A); assert.equal(h('AVTo fi', 1000, false), 3212); assert.equal(h('AVTo fi', 1000, true), 3414); assert.equal(h('月次集計', 18, true), 72); assert.equal(h('𠮷', 10, false), 10); assert.equal(h('', 10, false), 0);
  const gyo = JSON.parse(readFileSync(new URL('./e10-ichi.json', import.meta.url), 'utf8')).ji.map((x) => x[0]); assert.ok(gyo.length > 100);
  const { haba } = await bangou(gyo); gyo.forEach((s, i) => assert.ok(Math.abs(h(s, 1000, false) - haba[i]) < 1e-6, s));
});
console.log(`kamibuhin ${n}/${all}`); if (!process.exitCode && all !== 12) { console.log('試験の本数が違う'); process.exitCode = 1; }
