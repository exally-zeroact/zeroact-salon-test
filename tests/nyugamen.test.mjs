// カード・QRの入金の画面（定め＝docs/gekkei-d2a.md・絵27）。期待値は絵と紙の字をそのまま置く
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { makeNyugamen, nyukinTsuki } from '../js/nyugamen.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-04-10';
const base = () => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
const run = (st, op, a) => { const r = apply(st, op, { today: KYOU, now: 900, ...a }); assert.ok(r.ok, op + '：' + r.msg); return r.state; };
const uru = (l) => l.reduce((st, [today, kata, yen], i) => run(st, 'finishSale', { id: 'u' + i, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { [kata]: yen }, azukari: null, shown: yen, today }), base());
const ire = (st, id, kata, kara, made, uri, yen, date, o) => run(st, 'nyukinIre', { id, kata, kara, made, uri, yen, date, mita: uri, ...o });
const settei = (st, matome, card, qr = card) => run(st, 'saveNyukin', { matome, card, qr });
// 画面を字にする：見出し・釦（押せない物は×）・4つの数・題・行
const miru = (st, m = '2027-03', today = KYOU) => {
  const mae = JSON.stringify(st), esc = (s) => String(s), html = makeNyugamen({ S: () => st, today: () => today, esc, yen: (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP'), btn: (j, a, o) => `<button data-a="${a}" data-m="${o.m}">${j}</button>`, top: (a, b, c) => `<div class="${c}"><h2>${a}</h2>${b}</div>` }).view({ m });
  assert.equal(JSON.stringify(st), mae); assert.ok(!/undefined|null|NaN/.test(html), html);
  const ji = (s) => s.replace(/<small>/g, ' ').replace(/<[^>]*>/g, ''), l = (re, s = html) => [...s.matchAll(re)].map((x) => x[1]);
  return { html, btn: [...html.matchAll(/<button([^>]*)>([^<]*)/g)].map(([, a, j]) => j + (/disabled/.test(a) ? '×' : '→' + a.match(/data-m="([^"]*)/)[1])), ue: l(/<div><p class="mut">[^<]*<\/p><b>([^<]*)/g), chigau: ji(html).includes('集計の売上とは、期間と返金の日の数え方が違います。'), dai: l(/<h3>([^<]*)/g)[0],
    gyo: l(/<tr role="row">(.*?)<\/tr>/g).slice(1).map((r) => l(/<t[hd][^>]*>(.*?)<\/t[hd]>/g, r).map(ji).join(' | ')), err: l(/<p class="err">([^<]*)/g)[0] };
};
const e27 = () => ire(ire(uru([['2027-03-10', 'card', 566500], ['2027-03-11', 'qr', 333300], ['2027-03-20', 'card', 730800], ['2027-03-21', 'qr', 365000]]), 'n1', 'card', '2027-03-01', '2027-03-15', 566500, 549505, '2027-03-31'), 'n2', 'qr', '2027-03-01', '2027-03-15', 333300, 326634, '2027-03-31');
const mise = () => uru([['2027-02-28', 'card', 10000], ['2027-03-02', 'card', 20000], ['2027-03-02', 'qr', 5000], ['2027-03-04', 'qr', 3000], ['2027-03-05', 'card', 40000]]);
const NASHI = 'この月に終わる期間に、カードとQRの売上はありません。', OWARU = '3月に終わる期間の分', URI = '3月の売上の分';

t('1 絵27の字のとおり。今日が終わりの日なら「3月31日まで」', () => {
  const r = miru(e27()), S = ['カード | 3月1日〜15日 | ¥566,500 | −¥16,995 | ¥549,505 | 3月31日 | ✓ 済み', 'QR決済 | 3月1日〜15日 | ¥333,300 | −¥6,666 | ¥326,634 | 3月31日 | ✓ 済み'];
  const M = (j) => [`カード | 3月16日〜31日 | ¥730,800 | まだ | まだ | まだ | ${j}`, `QR決済 | 3月16日〜31日 | ¥365,000 | まだ | まだ | まだ | ${j}`];
  assert.deepEqual([r.ue, r.chigau, r.dai, r.gyo], [['¥1,995,600', '−¥23,661', '¥876,139', '¥1,095,800'], false, URI, [...S, ...M('')]]);
  assert.deepEqual(miru(e27(), '2027-03', '2027-03-31').gyo, [...S, ...M('3月31日まで')]); assert.deepEqual(miru(e27(), '2027-03', '2027-04-01').gyo, [...S, ...M('')]);
});
t('2 まとめて・6回：題は嘘を言わない', () => {
  const s = settei(mise(), true, 'a6'), r = miru(s); assert.deepEqual([r.dai, r.chigau, r.gyo], [OWARU, true, ['カード・QR決済 | 2月28日〜3月4日 | ¥38,000 | まだ | まだ | まだ | ', 'カード・QR決済 | 3月5日〜9日 | ¥40,000 | まだ | まだ | まだ | ']]);
  const f = miru(s, '2027-02'); assert.deepEqual([f.dai, f.chigau, f.gyo, f.html.includes(NASHI), f.ue], ['2月に終わる期間の分', true, [], true, ['¥0', '¥0', '¥0', '¥0']]);
  const k = settei(uru([['2027-03-10', 'card', 30000], ['2027-03-31', 'card', 50000]]), true, 'a6'), a = miru(k), b = miru(k, '2027-04');
  assert.deepEqual([a.dai, a.chigau, a.gyo], [OWARU, true, ['カード・QR決済 | 3月10日〜14日 | ¥30,000 | まだ | まだ | まだ | ']]); assert.deepEqual([b.dai, b.gyo], ['4月に終わる期間の分', ['カード・QR決済 | 3月31日〜4月4日 | ¥50,000 | まだ | まだ | まだ | ']]);
});
t('2b 額が集計と同じでも、前の月から始まる行が在れば「終わる期間」', () => {
  const r = miru(settei(uru([['2027-03-02', 'card', 20000]]), true, 'a6')); assert.deepEqual([r.chigau, r.dai, r.gyo.length], [false, OWARU, 1]); assert.equal(miru(uru([])).dai, OWARU);
  const k = miru(settei(uru([['2027-03-02', 'card', 20000], ['2027-03-05', 'card', 40000]]), true, 'a6')); assert.deepEqual([k.chigau, k.dai, k.gyo.length], [false, OWARU, 2]); // 前の月から始まる行と、月の中の行が混ざる
});
t('3 一部だけ済み：残り', () => {
  const r = miru(ire(uru([['2027-03-02', 'card', 20000], ['2027-03-04', 'qr', 8000], ['2027-03-05', 'card', 40000]]), 'n1', 'card', '2027-03-01', '2027-03-04', 20000, 19000, '2027-04-09'));
  assert.deepEqual(r.gyo, ['カード | 3月1日〜4日 | ¥20,000 | −¥1,000 | ¥19,000 | 4月9日 | ✓ 済み', 'カード 残り | 3月1日〜15日 | ¥40,000 | まだ | まだ | まだ | ', 'QR決済 | 3月1日〜15日 | ¥8,000 | まだ | まだ | まだ | ']);
});
t('4 負の額・入った額が多い・手数料0・1日だけ・年が違う入金日', () => {
  const s = ire(uru([['2027-03-05', 'card', 40000]]), 'n1', 'card', '2027-03-01', '2027-03-07', 40000, 39000, '2027-04-09'), u = s.sales[0];
  const r = miru(run(s, 'henkinSuru', { id: u.id, kazu: henkinKazu(u), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 10000 }], kata: 'card', tanmatsu: true, shown: 10000, today: '2027-03-10' }));
  assert.deepEqual([r.ue[3], r.gyo[1]], ['−¥10,000', 'カード 残り | 3月1日〜15日 | −¥10,000 | まだ | まだ | まだ | ']);
  const v = uru([['2027-03-05', 'card', 40000]]), a = ['n1', 'card', '2027-03-05', '2027-03-05', 40000];
  const o = miru(ire(v, ...a, 40500, '2027-04-09', { mitometa: ['通帳に入った額 ¥40,500 は、売上 ¥40,000 より多いです。'] })); assert.deepEqual([o.ue[1], o.gyo], ['+¥500', ['カード | 3月5日 | ¥40,000 | +¥500 | ¥40,500 | 4月9日 | ✓ 済み']]);
  assert.deepEqual(miru(ire(v, ...a, 40000, '2027-04-09')).ue, ['¥40,000', '¥0', '¥40,000', '¥0']);
  const d = run(uru([['2027-12-20', 'card', 5000]]), 'nyukinIre', { id: 'n1', kata: 'card', kara: '2027-12-16', made: '2027-12-31', uri: 5000, yen: 4900, date: '2028-01-05', mita: 5000, today: '2028-01-06' });
  assert.equal(miru(d, '2027-12', '2028-01-06').gyo[0], 'カード | 12月16日〜31日 | ¥5,000 | −¥100 | ¥4,900 | 2028年1月5日 | ✓ 済み');
});
t('5 読めない時は文だけ。月は送れる', () => {
  for (const [f, j] of [[(s) => { s.nyukin = null; }, '入金の記録を読めません。'], [(s) => { s.shop.nyukin = null; }, '入金の期間の設定を読めません。選び直してください。'], [(s) => { s.sales[0].pays = null; }, '読めない会計があります。']]) {
    const s = mise(); f(s); const r = miru(s); assert.deepEqual([r.err, r.ue, r.dai, r.gyo, r.btn], [j, [], undefined, [], ['‹→2027-02', '2027年3月→2027-04', '›→2027-04']]);
  }
});
t('6 月の送りの端と、月の字の読み方', () => {
  assert.deepEqual(miru(base(), '2027-04').btn, ['‹→2027-03', '2027年4月×', '›×']); assert.deepEqual(miru(base(), '2000-01').btn, ['‹×', '2000年1月→2027-04', '›→2000-02']);
  for (const v of [undefined, '', '2027', '2027-03-05', '2027-05', '2027-13', '1999-12', '<b>']) assert.equal(nyukinTsuki(v, KYOU), '2027-04', String(v)); assert.equal(nyukinTsuki('2027-03', KYOU), '2027-03');
});
console.log(`入金の画面 ${n}/${all}`); if (n !== all || !all) process.exitCode = 1;
