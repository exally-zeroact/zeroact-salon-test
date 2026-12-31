// 来店の数え方に、手で書いた期待値を当てる（定め＝docs/regi-2a4.md・regi-2a4b.md）
import assert from 'node:assert/strict';
import { raiten, kiroku, nankaime } from '../js/raiten.js';
import { okSale } from '../js/regi.js';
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

// 行と合計。ok1＝¥3,300・ok2＝¥5,500×2−¥1,000＝¥10,000（税は手で数えた内税）
const ln = (o) => ({ src: 'menu', menuId: 'ho', name: 'ヘアオイル', price: 3300, qty: 1, rate: 10, staffId: 'a', kbn: 'shohin', ...o });
const ok1 = (o) => sl({ lines: [ln()], total: 3300, tax: 300, pays: { genkin: 0, card: 3300, qr: 0, point: 0 }, azukari: null, otsuri: null, waribiki: 'wakeru', ...o });
const ok2 = (o) => ok1({ id: 's2', lines: [ln({ menuId: 'cut', name: 'カット', price: 5500, qty: 2, kbn: 'sejutsu' }), ln({ src: 'disc', menuId: null, name: '割引', price: -1000, staffId: null, kbn: 'sejutsu' })], total: 10000, tax: 909, pays: { genkin: 0, card: 10000, qr: 0, point: 0 }, ...o });
const kb = (o) => bk({ menuName: 'カラー', memo: 'メモ', ...o });
const ki = (bookings, sales, c = 'c1') => { const r = kiroku({ bookings, sales }, c); return [r.goukei, r.gyo.map((g) => [g.bookingId ?? g.saleId, g.name, g.gaku, g.date, g.time])]; };
t('見本にする会計は読める', () => { assert.ok(okSale(ok1())); assert.ok(okSale(ok2())); });
t('会計0件＝合計なし・行は予約だけ', () => assert.deepEqual(ki([kb()], []), [undefined, [['k1', 'カラー', undefined, D, 840]]]));
t('予約の会計と予約なしの会計＝合計は2件の和・割引の行は名前に出さない・新しい順', () => assert.deepEqual(ki([kb({ date: D0 })], [ok2({ bookingId: 'k1' }), ok1()]), [13300, [['s1', 'ヘアオイル', 3300, D, 900], ['k1', 'カット×2', 10000, D0, 840]]]));
t('名前なしで払った後に人を結んだ予約＝合計に入る', () => assert.deepEqual(ki([kb()], [ok1({ bookingId: 'k1', custId: null })]), [3300, [['k1', 'ヘアオイル', 3300, D, 840]]]));
t('ほかの人・名前なしの会計は、読めなくても入らない', () => assert.deepEqual(ki([], [ok1({ custId: 'c2' }), ok1({ custId: null }), ok1({ custId: 'c2', total: 1 })]), [undefined, []]));
t('読めない会計が1件＝合計 —・ほかの行は額が出る（順が逆でも）', () => { for (const f of [(l) => l, (l) => l.reverse()]) { const [g, l] = ki([], f([ok1(), ok2({ total: 1, time: 1000 })])); assert.equal(g, null); assert.deepEqual(l, [['s2', 'カット×2', null, D, 1000], ['s1', 'ヘアオイル', 3300, D, 900]]); } });
t('予約の読めない会計＝額も合計も —', () => assert.deepEqual(ki([kb()], [ok1({ bookingId: 'k1', lines: null })]), [null, [['k1', 'カラー', null, D, 840]]]));
t('予約がどこにも無い会計＝行が出て合計 —', () => assert.deepEqual(ki([], [ok1({ bookingId: 'kx' })]), [null, [['s1', 'ヘアオイル', 3300, D, 900]]]));
t('同じ予約に会計2件＝額も合計も —・行は1つ', () => assert.deepEqual(ki([kb()], [ok1({ bookingId: 'k1' }), ok2({ bookingId: 'k1' })]), [null, [['k1', 'カラー', null, D, 840]]]));
t('明日の会計＝行と合計に出る', () => assert.deepEqual(ki([], [ok1({ date: D2 })]), [3300, [['s1', 'ヘアオイル', 3300, D2, 900]]]));
t('時刻が読めない＝その日の最後・日にちが読めない＝一番最後', () => assert.deepEqual(ki([kb({ start: null }), kb({ id: 'k0', date: null }), kb({ id: 'k2', date: D0 })], [ok1()]), [3300, [['s1', 'ヘアオイル', 3300, D, 900], ['k1', 'カラー', undefined, D, -1], ['k2', 'カラー', undefined, D0, 840], ['k0', 'カラー', undefined, null, 840]]]));
t('休憩は出さず、来なかった・取り消しは出す', () => assert.deepEqual(ki([kb({ kind: 'block' }), kb({ id: 'k2', status: 'konai' }), kb({ id: 'k3', status: 'torikeshi' })], [])[1].map((v) => v[0]), ['k2', 'k3']));
t('名前が1つも読めない予約なしの会計', () => assert.deepEqual(ki([], [ok1({ lines: null })]), [null, [['s1', '名前が読めません', null, D, 900]]]));
t('返金した会計＝額も合計も返した後・読めない返金は —（定め＝docs/regi-3c1.md）', () => {
  const h = { nao: 0, date: D2, time: 700, hitoId: 'a', hitoName: '青木', wake: 'gaku', gyo: [{ ban: 0, yen: 300 }], kata: 'genkin', dare: 'tantou', hi: 'kaeshita' }, a = (l) => ok1({ staffName: '青木', lines: [ln({ staffName: '青木' })], henkin: l });
  const K = (l) => [ki([], [a(l)]), ki([kb()], [{ ...a(l), bookingId: 'k1' }])].map(([g, r]) => [g, r[0][2], r.length]); assert.deepEqual(K([h]), [[3000, 3000, 1], [3000, 3000, 1]]); assert.deepEqual(K([{ ...h, nao: 5 }]), [[null, null, 1], [null, null, 1]]);
});

// ○回目（定め＝docs/nankaime.md）
const nn = (bookings, sales, d, c = 'c1') => { const r = nankaime({ bookings, sales }, D)(c, d); return r && [r.kai, r.aru]; }, A = '2027-02-03', B = '2027-02-24', Y = { status: 'yoyaku' };
t('○回目 絵5＝2月3日・2月24日に来て今日が予約＝3回目', () => assert.deepEqual(nn([bk({ id: '1', date: A }), bk({ id: '2', date: B }), bk({ id: '3', ...Y })], [], D), [3, true]));
t('○回目 初めての予約＝1', () => { assert.deepEqual(nn([bk(Y)], [], D), [1, true]); assert.deepEqual(nn([], [], D), [1, false]); });
t('○回目 先の予約が2つ＝順に2と3・今日の分も数える', () => { const l = [bk({ id: '1', ...Y }), bk({ id: '2', date: D2, ...Y }), bk({ id: '3', date: '2027-03-30', ...Y })]; assert.deepEqual([D, D2, '2027-03-30'].map((d) => nn(l, [], d)[0]), [1, 2, 3]); });
t('○回目 昔の予約は、後の来店で増えない', () => assert.deepEqual(nn([bk({ id: '1', date: A }), bk({ id: '2', date: B }), bk({ id: '3' })], [], B), [2, true]));
t('○回目 過ぎた「まだ」・来なかった・取り消し・休憩・ほかの人は数えない', () => assert.deepEqual(nn([bk({ id: '1', date: A, ...Y }), bk({ id: '2', date: A, status: 'konai' }), bk({ id: '3', date: A, status: 'torikeshi' }), bk({ id: '4', date: A, kind: 'block' }), bk({ id: '5', date: A, custId: 'c2' })], [], D), [1, false]));
t('○回目 予約なしの会計は数える・同じ日は1回・予約の会計は予約の日だけ', () => { assert.deepEqual(nn([], [sl({ date: A }), sl({ id: 's2', date: A })], D), [2, false]); assert.deepEqual(nn([bk({ date: A })], [sl({ bookingId: 'k1', date: B })], D), [2, false]); });
t('○回目 名前なし・日が読めない＝出さない', () => { for (const c of [null, '']) assert.equal(nn([], [], D, c), null); for (const d of ['', null, '2027-02-30']) assert.equal(nn([], [], d), null); });
t('○回目 読めない日の行・空の行が在っても落ちない', () => assert.deepEqual(nn([bk({ date: null }), bk({ date: '2027-02-30' })], [null, sl({ date: undefined })], D), [1, false]));

console.log(`${n === all && all === 38 ? '✓' : '✗'} raiten ${n}/${all}`); if (all !== 38) process.exitCode = 1;
