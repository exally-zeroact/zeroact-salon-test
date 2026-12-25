// 来店の数え方に、手で書いた期待値を当てる（定め＝docs/regi-2a4.md）
import assert from 'node:assert/strict';
import { raiten } from '../js/raiten.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D0 = '2027-03-16', D = '2027-03-17', D2 = '2027-03-18'; // D＝今日
const bk = (o) => ({ id: 'k1', kind: 'cust', date: D, start: 840, staffId: 'a', custId: 'c1', status: 'kita', ...o });
const sl = (o) => ({ id: 's1', type: 'uri', bookingId: null, custId: 'c1', date: D, time: 900, staffId: 'b', staffName: '佐伯', total: 3300, ...o });
const mi = (bookings, sales, c = 'c1') => { const r = raiten({ bookings, sales }, D)(c); return [r.kai, r.mae?.date ?? null, r.mae ? r.mae.staffId ?? r.mae.staffName : null]; };

t('何も無い人は0回', () => assert.deepEqual(mi([], []), [0, null, null]));
t('予約なしの会計だけ＝1回・その日・担当', () => assert.deepEqual(mi([], [sl()]), [1, D, '佐伯']));
t('同じ日に来店の予約と別の会計＝1回・遅い方が前', () => { assert.deepEqual(mi([bk()], [sl()]), [1, D, '佐伯']); assert.deepEqual(mi([bk()], [sl({ time: 700 })]), [1, D, 'a']); });
t('同じ時刻なら会計', () => assert.deepEqual(mi([bk()], [sl({ time: 840 })]), [1, D, '佐伯']));
t('前の日の予約を今日払う＝予約の日で1回', () => assert.deepEqual(mi([bk({ date: D0 })], [sl({ bookingId: 'k1' })]), [1, D0, 'a']));
t('別の日に2つ＝2回', () => assert.deepEqual(mi([bk({ date: D0 })], [sl()]), [2, D, '佐伯']));
t('並びが逆でも一番新しい物', () => assert.deepEqual(mi([bk(), bk({ id: 'k2', date: D0, staffId: 'c' })], [sl({ date: D0, time: 1000 })]), [2, D, 'a']));
t('ほかの人・名前なしの会計は入らない', () => { for (const c of ['c2', null, undefined, '']) assert.deepEqual(mi([], [sl({ custId: c })]), [0, null, null]); });
t('未来の来店・明日の会計＝0回', () => assert.deepEqual(mi([bk({ date: D2 })], [sl({ date: D2 })]), [0, null, null]));
t('日にちが読めない物＝0回', () => { for (const d of [undefined, null, '', '2027-02-30', 20270317]) assert.deepEqual(mi([bk({ date: d })], [sl({ date: d })]), [0, null, null], String(d)); });
t('時刻だけ読めない会計＝1回・同じ日の別の物が前', () => { for (const x of [undefined, null, NaN, '9:00', -5, 1440]) { assert.deepEqual(mi([], [sl({ time: x })]), [1, D, '佐伯'], String(x)); assert.deepEqual(mi([bk({ start: 0 })], [sl({ time: x })]), [1, D, 'a'], String(x)); } });
t('額が読めない会計＝1回', () => assert.deepEqual(mi([], [sl({ total: undefined, lines: null })]), [1, D, '佐伯']));
t('担当の名が字でない会計＝1回・担当は空', () => assert.deepEqual(mi([], [sl({ staffName: null })]), [1, D, '']));
t('予約がどこにも無い会計＝1回', () => assert.deepEqual(mi([], [sl({ bookingId: 'kx' })]), [1, D, '佐伯']));
t('休憩・まだ・来なかった・取り消し＝0回', () => assert.deepEqual(mi([bk({ kind: 'block' }), bk({ status: 'yoyaku' }), bk({ status: 'konai' }), bk({ status: 'torikeshi' })], []), [0, null, null]));
t('読めない行が混ざっても落ちない', () => assert.deepEqual(mi([], [null, sl()]), [1, D, '佐伯']));

console.log(`${n === all && all === 16 ? '✓' : '✗'} raiten ${n}/${all}`); if (all !== 16) process.exitCode = 1;
