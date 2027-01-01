// 売上報告書の日ごとの売上（定め＝docs/uriage-h4.md）。正解は手計算。紙に置かれた字を所で読み直して比べる
import assert from 'node:assert/strict';
import { uriageHoukoku, uriageKumu, hibiSetsu, narabeU } from '../js/uriagekami.js';
import { uriageKami, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami } from '../js/uriagehoukoku.js';
import { mise, settei } from './uriage-mise.mjs';
import { haba, kasanari, yomiHibi, yomiChigai } from './uriage-ransu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const M = '2027-03', NOW = '2027-06-10';
const kami = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = uriageHoukoku(q.st, m, now, haba, false); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); kasanari(r.mai); return r.mai; };
const yomi = (...a) => yomiHibi(kami(...a)), aru = (h) => h.hi.filter(([, k, y]) => k || y);
const maru = (mai) => mai[0].find((o) => o.size > 25 && !o.suke).ji;

t('31日の月：会計の無い日も0で並び、曜日が付き、日曜だけ赤い。太字＝1枚目の大きい額', () => {
  const q = mise(); q.uru('2027-03-01', 1000); q.uru('2027-03-01', 2500, 'card'); q.uru('2027-03-28', 700, 'point'); q.uru('2027-03-31', 12000, 'qr'); const mai = kami(q), h = yomiHibi(mai);
  assert.equal(h.hi.length, 31); assert.deepEqual(h.hi.slice(0, 3), [['3/1（月）', 2, 3500], ['3/2（火）', 0, 0], ['3/3（水）', 0, 0]]); assert.deepEqual(aru(h), [['3/1（月）', 2, 3500], ['3/28（日）', 1, 700], ['3/31（水）', 1, 12000]]);
  assert.deepEqual(h.hi.map(([d]) => parseInt(d.split('/')[1], 10)), Array.from({ length: 31 }, (_, i) => i + 1)); assert.deepEqual(h.nichi, ['3/7', '3/14', '3/21', '3/28']); assert.deepEqual(h.kei, [4, 16200]); assert.equal(maru(mai), '¥16,200'); assert.equal(mai.length, 2);
});
t('28日・29日（閏）・30日・月の途中・月の1日', () => {
  const f = (d, m, now) => { const q = mise(); q.uru(d, 500); const h = yomi(q, m, now); assert.deepEqual(h.kei, [1, 500]); return [h.hi.length, h.hi.at(-1)]; };
  assert.deepEqual(f('2027-02-10', '2027-02', NOW), [28, ['2/28（日）', 0, 0]]); assert.deepEqual(f('2028-02-29', '2028-02', '2028-03-05'), [29, ['2/29（火）', 1, 500]]); assert.deepEqual(f('2027-04-30', '2027-04', NOW), [30, ['4/30（金）', 1, 500]]);
  assert.deepEqual(f('2027-03-10', M, '2027-03-17'), [17, ['3/17（水）', 0, 0]]); assert.deepEqual(f('2027-03-01', M, '2027-03-01'), [1, ['3/1（月）', 1, 500]]);
});
t('返金：返した日に引く店＝その日は会計0で負・月の売上が負。会計の日に引く店＝会計の日が減る', () => {
  for (const [hi, feb, mar] of [['kaeshita', [['2/20（土）', 1, 10000]], [['3/5（金）', 0, -3000]]], ['moto', [['2/20（土）', 1, 7000]], null]]) {
    const q = mise(hi), id = q.uru('2027-02-20', 10000, 'card'); q.kaesu('2027-03-05', id, 3000, 'card'); assert.deepEqual(aru(yomi(q, '2027-02')), feb, hi);
    const mai = kami(q), h = yomiHibi(mai); if (!mar) assert.equal(h, null); else { assert.deepEqual(aru(h), mar); assert.deepEqual(h.kei, [0, -3000]); assert.equal(maru(mai), '−¥3,000'); }
  }
});
t('会計も返金も無い月は紙を足さない。使ったお金だけの月も', () => {
  const q = mise(); assert.equal(yomi(q), null); q.ire('2027-03-05', 'tsukau', 100); const mai = kami(q); assert.equal(yomiHibi(mai), null); assert.equal(mai.length, 1);
});
t('店名30字・31日・12桁の額でも1枚に入り、重ならない', () => {
  const q = mise(); q.uru('2027-03-31', 500, 'card'); q.st = structuredClone(q.st); q.st.shop.name = '店'.repeat(30); const mai = kami(q), h = yomiHibi(mai); assert.equal(mai.length, 2); assert.equal(h.hi.length, 31); assert.deepEqual(h.kei, [1, 500]);
  const Y = 999999999999, u = structuredClone(uriageKami(q.st, M, NOW)); u.hibi[30].yen = Y; u.uri = Y; // 12桁は店の額の上限を超えるので、並べる所だけで見る
  const r = narabeU({ mise: '店'.repeat(30), tsuki: '2027年3月1日〜31日', total: Y, migi: [], kara: false, dan: [], nyukin: { na: 'カード・QRの入金', gyo: [], dame: 'x' }, zure: [], hibi: hibiSetsu(u) }, haba, false);
  assert.ok(r.ok, r.msg); kasanari(r.mai); const h2 = yomiHibi(r.mai); assert.deepEqual(h2.hi.at(-1), ['3/31（水）', 1, Y]); assert.deepEqual(h2.kei, [1, Y]); assert.equal(r.mai.length, 2);
});
t('違いの表が何枚に続いても、一覧は最後の新しい紙', () => {
  const q = mise(); q.shime('2024-12-31', 10000, 10000, { moto: 10000, kara: '2024-12-01' }); for (let i = 0; i < 26; i++) q.uru(`${2025 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}-03`, 100); q.uru('2027-03-02', 50); q.shime('2027-03-02', 12650, 12650);
  settei(q, false, 'w5'); q.uru('2027-03-30', 20000, 'card'); const mai = kami(q); assert.deepEqual(yomiChigai(mai).map((v) => v.na), ['現金の売上の違い', 'カード・QRの売上の違い']); assert.ok(mai.length >= 3); assert.ok(mai.some((l) => ['', '（続き）'].every((z) => l.some((o) => o.ji === '現金の売上の違い' + z))), '続きが同じ紙に入る形を見ていない'); assert.equal(yomiChigai(mai)[0].kire.length, 2); assert.deepEqual(aru(yomiHibi(mai)), [['3/2（火）', 1, 50], ['3/30（火）', 1, 20000]]);
  assert.ok(mai.at(-1).every((o) => o.ji !== 'カード・QRの売上の違い'));
});
t('足して合わない時は、表の代わりに断りの字（会計の数・売上のどちらでも）', () => {
  const q = mise(); q.uru('2027-03-05', 1000); const D = '日ごとの売上が、合計と合いません。', H = [genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami].map((f) => f(q.st, M, NOW));
  for (const k of ['ken', 'yen']) { const u = structuredClone(uriageKami(q.st, M, NOW)); u.hibi[3][k]++; assert.deepEqual(hibiSetsu(u), { na: '日ごとの売上', gyo: [], dame: D }); const [g, t2, s, c, ny] = H, r = uriageKumu(q.st, M, { u, g, t: t2, s, c, n: ny }, haba, false), l = r.mai.at(-1).filter((o) => o.ji).map((o) => o.ji); assert.ok(l.includes(D) && !l.includes('日にち'), l.join('｜')); }
});
console.log(`日ごとの売上 ${n}/${all}`);
if (!all) process.exitCode = 1;
