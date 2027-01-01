// カード・QRの入金の記録と口（定め＝docs/gekkei-d1a.md）。期待値は手で計算した数を置く（作りの関数で作らない）
import assert from 'node:assert/strict';
import { addDays, apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { KIME, NAZE, nyukinHyou, nyukinIre, nyukinKikan, nyukinNokori, nyukinSettei, nyukinTesu, nyukinUri, nyukinYomu } from '../js/nyukin.js';
import { hozonMono, naosu, onaji } from '../js/nyuuchi.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-04-10', Z = { genkin: 0, card: 0, qr: 0, point: 0 };
const base = (hi) => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru', ...(hi && { henkinHi: hi }) }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }],
  menus: [{ id: 'cut', name: 'カット', price: 5500, min: 60, kbn: 'sejutsu' }], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
const run = (st, op, a) => { const r = apply(st, op, { today: KYOU, now: 900, ...a }); assert.ok(r.ok, op + '：' + r.msg); return r.state; };
const uru = (st, id, today, pays) => { const shown = Object.values(pays).reduce((x, v) => x + v, 0);
  return run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: shown, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays, azukari: pays.genkin || null, shown, today }); };
// 2/28 カード10,000／3/2 カード20,000＋QR5,000／3/4 QR3,000／3/5 カード40,000
const mise = (hi) => [['u1', '2027-02-28', { card: 10000 }], ['u2', '2027-03-02', { card: 20000, qr: 5000 }], ['u3', '2027-03-04', { qr: 3000 }], ['u4', '2027-03-05', { card: 40000 }]].reduce((s, a) => uru(s, ...a), base(hi));
const uriNo = (st, id) => st.sales.find((s) => s.id === id);
const kaesu = (st, id, today, yen, kata = 'card') => run(st, 'henkinSuru', { id, kazu: henkinKazu(uriNo(st, id)), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen }], kata, tanmatsu: kata !== 'genkin', shown: yen, today });
const yameru = (st, id, today, itsu) => run(st, 'henkinYame', { id, kazu: henkinKazu(uriNo(st, id)), nao: 0, hitoId: 'a', tanmatsu: true, itsu, today });
const genkinNi = (st, id, pays) => { const s = uriNo(st, id); return run(st, 'naosu', { id, kazu: 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'a', pays: { ...Z, ...pays }, azukari: pays.genkin, shown: s.total, lines: s.lines.map((l, ban) => ({ ban, qty: l.qty, price: l.price, staffId: l.staffId })) }); };
const U = (st) => { const r = nyukinUri(st); assert.ok(r.ok, r.msg); return Object.fromEntries([...r.uri].filter(([, v]) => v).sort()); };
// 升のまだ。試験の側で「売上−取った額」を引き直す
const M = (st) => { const o = U(st); for (const r of st.nyukin ?? []) if (!r.torikeshi) for (const [d, k, y] of r.wake) o[d + '|' + k] = (o[d + '|' + k] ?? 0) - y; return Object.fromEntries(Object.entries(o).filter(([, v]) => v).sort()); };
const N = (st, kata, kara, made, moto) => { const r = nyukinNokori(st, { kata, kara, made, moto }); assert.ok(r.ok, r.msg); return r.nokori; };
const H = (kata, kara, made, uri, yen, o) => ({ id: 'n1', kata, kara, made, uri, yen, date: '2027-04-09', mita: uri, ...o });
const osu = (st, a, op = 'nyukinIre') => { const mae = JSON.stringify(st), r = apply(st, op, { today: KYOU, now: 900, ...a }); assert.equal(JSON.stringify(st), mae); return r; };
// 断り＝文が合い、中身を返さない（口に直に渡しても1字も変わらない事は最後の試験）
const dame = (st, a, msg, op) => { const r = osu(st, a, op); assert.deepEqual([r.ok, r.msg, r.state], [false, msg, undefined]); return r; };
const ireru = (st, a, op) => { const r = osu(st, a, op); assert.ok(r.ok, r.msg); assert.ok(nyukinYomu(r.state), '書いた記録が読めない'); const { nyukin: x, ...p } = st, { nyukin: y, ...q } = r.state; assert.deepEqual(q, p); return r.state; };
const mitomeru = (st, a, bun, op) => { assert.deepEqual(dame(st, a, bun.join(''), op).kiku, bun); return ireru(st, { ...a, mitometa: bun }, op); };
const YORI = (a, b) => `売上 ${a} は、この期間のまだの売上 ${b} より多いです。`, TSU = (a, b) => `通帳に入った額 ${a} は、売上 ${b} より多いです。`;
const F = '2027-02-28', T2 = '2027-03-02', T4 = '2027-03-04', T5 = '2027-03-05';
const hajime = () => ireru(mise(), H('cardqr', F, T4, 38000, 36765));

t('1 月をまたぐ1本：まだ・手数料・取った升', () => {
  const st = mise(); assert.deepEqual([N(st, 'cardqr', F, T4), N(st, 'card', F, T4), N(st, 'qr', F, T4)], [38000, 30000, 8000]);
  const k = hajime(), r = k.nyukin[0]; assert.equal(r.uri - r.yen, 1235);
  assert.deepEqual(r, { id: 'n1', kata: 'cardqr', kara: F, made: T4, uri: 38000, yen: 36765, wake: [[F, 'card', 10000], [T2, 'card', 20000], [T2, 'qr', 5000], [T4, 'qr', 3000]], date: '2027-04-09', iretaDate: KYOU, iretaTime: 900 });
  assert.deepEqual(M(k), { [T5 + '|card']: 40000 });
});
t('2 返金：返した日に引く。店の設定は見ない。現金で返せば変わらない', () => {
  const ato = { '2027-02-28|card': 10000, '2027-03-02|card': 20000, '2027-03-02|qr': 5000, '2027-03-04|qr': 3000, '2027-03-05|card': 40000 };
  for (const hi of [undefined, 'kaeshita', 'moto']) assert.deepEqual(U(kaesu(mise(hi), 'u4', '2027-03-20', 10000)), { ...ato, '2027-03-20|card': -10000 });
  assert.deepEqual(U(kaesu(mise(), 'u4', '2027-03-20', 10000, 'genkin')), ato);
  // 3 返金の取り消し
  const k = kaesu(mise(), 'u4', '2027-03-20', 10000);
  assert.deepEqual(U(yameru(k, 'u4', '2027-04-02', 'ima')), { ...ato, '2027-03-20|card': -10000, '2027-04-02|card': 10000 });
  assert.deepEqual(U(yameru(k, 'u4', '2027-04-02', 'mae')), ato);
  assert.deepEqual(U(yameru(k, 'u4', '2027-03-20')), ato); // その日のうちの取り消し
});
t('4 負の升：負のままの期間と、まとめて取って0', () => {
  const st = kaesu(mise(), 'u4', '2027-03-20', 10000); assert.deepEqual([N(st, 'card', '2027-03-20', '2027-03-31'), N(st, 'card', T5, '2027-03-31')], [-10000, 30000]);
  assert.deepEqual(M(ireru(st, H('card', T5, '2027-03-31', 30000, 29000))), { [F + '|card']: 10000, [T2 + '|card']: 20000, [T2 + '|qr']: 5000, [T4 + '|qr']: 3000 });
  const m = mitomeru(st, H('card', '2027-03-20', '2027-03-31', 1000, 900, { mita: -10000 }), [YORI('¥1,000', '−¥10,000')]);
  assert.deepEqual(m.nyukin[0].wake, [['2027-03-20', 'card', -10000], ['2027-03-31', 'card', 11000]]);
});
t('5 締めの違う2社：残した升だけが次に出る。取り終えた期間は文で止まる', () => {
  let st = ireru(mise(), H('cardqr', F, T4, 35000, 33900, { mita: 38000 })); assert.equal(st.nyukin[0].uri - st.nyukin[0].yen, 1100); assert.deepEqual(M(st), { [T4 + '|qr']: 3000, [T5 + '|card']: 40000 });
  assert.equal(N(st, 'qr', '2027-03-01', '2027-03-31'), 3000); st = ireru(st, H('qr', '2027-03-01', '2027-03-31', 3000, 2950, { id: 'n2' })); assert.equal(st.nyukin[1].uri - st.nyukin[1].yen, 50);
  assert.equal(N(st, 'qr', '2027-03-01', '2027-03-31'), 0); dame(st, H('qr', '2027-03-01', '2027-03-31', 4000, 3900, { id: 'n3', mita: 0 }), YORI('¥4,000', '¥0'));
});
const nisha = (st) => uru(st, 'u5', F, { qr: 4000 }), QF = ['qr', '2027-02-01', F];
t('5b 月の境の2社：隣の会社に取られた升を入れ替える。逆の順でも同じ', () => {
  const st = nisha(mise()); assert.equal(N(st, 'cardqr', F, T4), 42000);
  const a = ireru(st, H('cardqr', F, T4, 38000, 37000, { mita: 42000 })); assert.deepEqual(M(a), { [T2 + '|qr']: 1000, [T4 + '|qr']: 3000, [T5 + '|card']: 40000 }); assert.equal(N(a, ...QF), 0);
  const b = mitomeru(a, H(...QF, 4000, 3900, { id: 'n2', mita: 0 }), [YORI('¥4,000', '¥0')]); assert.deepEqual(b.nyukin[1].wake, [[T2, 'qr', 1000], [T4, 'qr', 3000]]); assert.deepEqual(M(b), { [T5 + '|card']: 40000 });
  const g = ireru(st, H(...QF, 4000, 3900)); assert.equal(N(g, 'cardqr', F, T4), 38000); assert.deepEqual(M(ireru(g, H('cardqr', F, T4, 38000, 37000, { id: 'n2' }))), { [T5 + '|card']: 40000 });
});
t('5c 前の月にほかの売上も在る時', () => {
  const a = ireru(uru(nisha(mise()), 'u6', '2027-02-10', { qr: 50000 }), H('cardqr', F, T4, 38000, 37000, { mita: 42000 })); assert.equal(N(a, ...QF), 50000);
  assert.deepEqual(M(mitomeru(a, H(...QF, 54000, 53000, { id: 'n2', mita: 50000 }), [YORI('¥54,000', '¥50,000')])), { [T5 + '|card']: 40000 });
});
t('5d 1社で多く打つ：最後の日が負になるだけ。③はほかの記録の期間の外を取らない', () => {
  const st = mitomeru(mise(), H('card', T5, T5, 45000, 44000, { mita: 40000 }), [YORI('¥45,000', '¥40,000')]);
  assert.deepEqual(st.nyukin[0].wake, [[T5, 'card', 45000]]); assert.deepEqual(M(st), { [F + '|card']: 10000, [T2 + '|card']: 20000, [T2 + '|qr']: 5000, [T4 + '|qr']: 3000, [T5 + '|card']: -5000 }); assert.notEqual(nyukinYomu(st), null);
});
t('5e 取り方の細かい決め：範囲に近い日から・範囲の升は2度取らない・払い方の違う記録の期間は見ない・0の升は書かない', () => {
  const W = (st, a, y, z) => mitomeru(st, a, [YORI(y, z)]).nyukin.at(-1).wake;
  const a = ireru(nisha(mise()), H('cardqr', F, T4, 38000, 37000, { mita: 42000 })); assert.deepEqual(W(a, H('qr', '2027-03-10', '2027-03-20', 3000, 2900, { id: 'n2', mita: 0 }), '¥3,000', '¥0'), [[T4, 'qr', 3000]]);
  const b = ireru(mise(), H('cardqr', F, T4, 35000, 33900, { mita: 38000 })); assert.deepEqual(W(b, H('qr', '2027-03-01', '2027-03-31', 4000, 3900, { id: 'n2', mita: 3000 }), '¥4,000', '¥3,000'), [[T4, 'qr', 3000], ['2027-03-31', 'qr', 1000]]);
  const c = ireru(mise(), H('card', F, T4, 30000, 29000)); assert.deepEqual(W(c, H('qr', '2027-02-01', '2027-02-27', 1000, 900, { id: 'n2', mita: 0 }), '¥1,000', '¥0'), [['2027-02-27', 'qr', 1000]]);
  const d = kaesu(mise(), 'u4', '2027-03-20', 10000); assert.deepEqual(W(d, H('card', T5, '2027-03-20', 40000, 39000, { mita: 30000 }), '¥40,000', '¥30,000'), [[T5, 'card', 40000]]);
  const e = ireru(ireru(hajime(), { id: 'n1' }, 'nyukinYame'), H('cardqr', F, T4, 38000, 36765, { id: 'n2', date: KYOU })); assert.deepEqual(M(e), { [T5 + '|card']: 40000 }); // 取り消して打ち直す・入金日が今日
});
t('6 入金の後に会計を直す：手数料は動かず、次の入金で0に戻る', () => {
  const st = genkinNi(hajime(), 'u2', { genkin: 20000, qr: 5000 }); assert.equal(st.nyukin[0].uri - st.nyukin[0].yen, 1235); assert.deepEqual(M(st), { [T2 + '|card']: -20000, [T5 + '|card']: 40000 });
  assert.deepEqual([N(st, 'cardqr', F, '2027-03-09'), N(st, 'cardqr', F, T4, 'n1')], [20000, 18000]); assert.deepEqual(M(ireru(st, H('cardqr', F, '2027-03-09', 20000, 19000, { id: 'n2' }))), {});
  const k = ireru(st, H('cardqr', F, T4, 18000, 17400, { id: 'n2', moto: 'n1', now: 950 }), 'nyukinNaosu');
  assert.deepEqual([k.nyukin[0].torikeshi, k.nyukin[1].moto, k.nyukin[1].iretaTime], [{ date: KYOU, time: 950 }, 'n1', 950]); assert.deepEqual(M(k), { [T5 + '|card']: 40000 });
});
t('6b QRを現金に直した後の、直しと取り消し', () => {
  const Q = ['qr', '2027-03-01', T4], a = genkinNi(ireru(mise(), H(...Q, 8000, 7800)), 'u3', { genkin: 3000 }); assert.deepEqual([N(a, ...Q), N(a, ...Q, 'n1')], [-3000, 5000]);
  const b = genkinNi(a, 'u2', { genkin: 25000 }); assert.equal(N(b, ...Q, 'n1'), 0);
  const c = ireru(b, { id: 'n1' }, 'nyukinYame'); assert.equal(N(c, ...Q), 0); assert.deepEqual([c.nyukin.length, c.nyukin[0].torikeshi, M(c)], [1, { date: KYOU, time: 900 }, { [F + '|card']: 10000, [T5 + '|card']: 40000 }]);
});
t('7 通帳の額が売上より多い：認めた文と額が違えばまた止まる。2つ当たれば2つとも出す', () => {
  const a = H('cardqr', F, T4, 38000, 60000), b = TSU('¥60,000', '¥38,000'); mitomeru(mise(), a, [b]);
  dame(mise(), { ...a, yen: 600000, mitometa: [b] }, TSU('¥600,000', '¥38,000'));
  const c = { ...a, uri: 39000, mita: 38000 }, l = [YORI('¥39,000', '¥38,000'), TSU('¥60,000', '¥39,000')]; mitomeru(mise(), c, l); for (const v of l) dame(mise(), { ...c, mitometa: [v] }, l.join(''));
});
t('8 日付と額の断り', () => {
  const st = mise(), a = H('cardqr', F, T4, 38000, 36765), owari = '期間の終わりは、昨日までにしてください。', nagai = '期間は93日までです。', kikan = '売上の期間を入れてください。';
  for (const [o, msg] of [[{ kata: '' }, 'カードかQRかを選んでください。'], [{ kata: 'genkin' }, 'カードかQRかを選んでください。'], [{ kata: 'toString' }, 'カードかQRかを選んでください。'], [{ kara: '' }, kikan], [{ made: '2027-02-30' }, kikan], [{ date: '' }, '入金日を入れてください。'],
    [{ kara: '1999-12-31' }, '日付の年を確かめてください。'], [{ kara: '2027-03-05' }, '期間の初めと終わりが逆です。'], [{ made: KYOU, date: KYOU }, owari], [{ date: '2027-03-03' }, '入金日は、期間の終わりの日からにしてください。'], [{ date: '2027-04-11' }, '入金日は、今日までにしてください。'],
    ...[null, 0, -1, 1.5, '38000', 100000000].flatMap((v) => [[{ uri: v }, '売上は1円から99,999,999円までで入れてください。'], [{ yen: v }, '通帳に入った額は1円から99,999,999円までで入れてください。']]),
    [{ mita: 37999 }, '開いている間に、売上が変わりました。'], [{ mita: undefined }, '開いている間に、売上が変わりました。'], [{ today: '' }, 'この端末の時計を確かめてください。'], [{ now: 1440 }, 'この端末の時計を確かめてください。'], [{ id: '' }, '開き直して確かめてください。']]) dame(st, { ...a, ...o }, msg);
  ireru(st, { ...a, date: T4 }); // 当日の入金
  ireru(st, { ...a, kara: '2027-01-01', made: '2027-04-03', uri: 78000, yen: 77000, mita: 78000 }); dame(st, { ...a, kara: '2027-01-01', made: '2027-04-04' }, nagai);
  const uruu = { today: '2028-04-10', kara: '2028-02-01', date: '2028-04-01', mita: 0, uri: 1, yen: 1, mitometa: [YORI('¥1', '¥0')] }; ireru(st, { ...a, ...uruu, made: '2028-02-29' }); dame(st, { ...a, ...uruu, made: '2028-02-30' }, kikan);
  ireru(st, { ...a, uri: 99999999, yen: 99999999, mita: 38000, mitometa: [YORI('¥99,999,999', '¥38,000')] });
});
t('9 2度押しは1本・相手の無い直しと取り消し', () => {
  const st = hajime(), a = H('cardqr', F, T4, 38000, 36765), r = osu(st, a); assert.deepEqual([r.ok, r.state], [true, st]);
  const nai = 'その入金がありません。', mou = 'この入金は、もう取り消されています。', nao = { ...a, id: 'n2', moto: 'n1', yen: 36000 };
  dame(st, { ...a, moto: 'n1' }, '開き直して確かめてください。', 'nyukinNaosu'); dame(st, { ...nao, moto: 'x' }, nai, 'nyukinNaosu'); dame(st, { ...nao, moto: undefined }, nai, 'nyukinNaosu'); dame(st, { id: 'x' }, nai, 'nyukinYame'); dame(st, { id: 'n1', now: -1 }, 'この端末の時計を確かめてください。', 'nyukinYame');
  const k = ireru(st, nao, 'nyukinNaosu'); assert.deepEqual([k.nyukin.length, k.nyukin[1].uri - k.nyukin[1].yen], [2, 2000]); assert.deepEqual(osu(k, nao, 'nyukinNaosu').state, k);
  dame(k, { ...nao, id: 'n3' }, mou, 'nyukinNaosu'); dame(k, { id: 'n1' }, mou, 'nyukinYame');
});
t('9b 読めない会計・返金・記録なら断る。取り消しは会計が読めなくても出来る', () => {
  const a = H('cardqr', F, T4, 38000, 36765), x = mise(), y = kaesu(mise(), 'u4', '2027-03-20', 10000); x.sales[3].total = 1; y.sales[3].henkin = 5; dame(x, a, '読めない会計があります。'); dame(y, a, '読めない返金があります。');
  const z = hajime(); z.sales[3].total = 1; assert.ok(osu(z, { id: 'n1' }, 'nyukinYame').ok);
  const w = hajime().nyukin[0], toru = { date: KYOU, time: 1 }; assert.deepEqual([nyukinYomu({}), nyukinYomu({ nyukin: [] })], [[], []]);
  const kowa = [null, {}, [null], [{ ...w, kata: 'x' }], [{ ...w, uri: 38001 }], [{ ...w, yen: 0 }], [{ ...w, made: F, kara: T4 }], [{ ...w, date: 'x' }], [{ ...w, wake: null }], [{ ...w, torikeshi: null }], [{ ...w, iretaTime: 1440 }],
    [{ ...w, wake: [['x', 'card', 38000]] }], [{ ...w, kata: 'card' }], [{ ...w, wake: [[F, 'card', 30000], [F, 'card', 8000]] }], [w, w], [{ ...w, moto: 'n0' }], [w, { ...w, id: 'n2', moto: 'n1' }], [{ ...w, id: 'n2', moto: 'n1' }, { ...w, torikeshi: toru }], [{ ...w, torikeshi: toru }, { ...w, id: 'n2', moto: 'n1' }, { ...w, id: 'n3', moto: 'n1' }]];
  for (const l of kowa) { assert.equal(nyukinYomu({ nyukin: l }), null, JSON.stringify(l)); for (const op of ['nyukinIre', 'nyukinNaosu', 'nyukinYame']) dame({ ...mise(), nyukin: l }, a, '入金の記録を読めません。', op); }
});
t('10 会計3,300件・記録150本で200ms以内', () => {
  const moto = uru(base(), 'u', '2027-01-01', { card: 1000 }).sales[0], hi = (i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10), st = base();
  st.sales = Array.from({ length: 3300 }, (_, i) => ({ ...structuredClone(moto), id: 'u' + i, date: hi(Math.floor(i / 3)) })); // 1日3件＝1,100日
  st.nyukin = Array.from({ length: 150 }, (_, i) => ({ id: 'k' + i, kata: 'card', kara: hi(i * 7), made: hi(i * 7 + 6), uri: 21000, yen: 20000, wake: Array.from({ length: 7 }, (_, j) => [hi(i * 7 + j), 'card', 3000]), date: hi(i * 7 + 8), iretaDate: hi(i * 7 + 8), iretaTime: 1 }));
  const a = { ...H('card', hi(1050), hi(1099), 150000, 149000), today: hi(1110), date: hi(1105), now: 1 }; let hayai = Infinity, r, kon;
  for (let i = 0; i < 5; i++) { const k = structuredClone(st), s = performance.now(); assert.ok(nyukinUri(k).ok); r = nyukinIre(k, a); kon = k; hayai = Math.min(hayai, performance.now() - s); }
  assert.ok(r.ok, r.msg); assert.equal(kon.nyukin.length, 151); console.log('入金の計算 ' + hayai.toFixed(1) + 'ms'); assert.ok(hayai <= 200, hayai + 'ms');
});
// 期間の設定と日の区切り（定め＝docs/gekkei-d1b1.md）。日付は暦から手で書いた物
const K = (s, m) => nyukinKikan(s, m).map(([a, z]) => a.slice(5) + '〜' + z.slice(5)).join(' ');
t('区1 2027年3月', () => {
  for (const [s, j] of [['1', '03-01〜03-31'], ['2', '03-01〜03-15 03-16〜03-31'], ['3', '03-01〜03-10 03-11〜03-20 03-21〜03-31'], ['a3', '02-28〜03-09 03-10〜03-19 03-20〜03-30'], ['a6', '02-28〜03-04 03-05〜03-09 03-10〜03-14 03-15〜03-19 03-20〜03-24 03-25〜03-30'],
    ['w3', '02-25〜03-03 03-04〜03-10 03-11〜03-17 03-18〜03-24 03-25〜03-31'], ['w1', '02-23〜03-01 03-02〜03-08 03-09〜03-15 03-16〜03-22 03-23〜03-29']]) assert.equal(K(s, '2027-03'), j, s);
});
t('区2 月末の前の日・閏・年またぎ・週', () => {
  assert.deepEqual(['2027-02', '2028-02', '2027-04'].map((m) => nyukinKikan('a6', m).at(-1)[1]), ['2027-02-27', '2028-02-28', '2027-04-29']);
  assert.deepEqual([nyukinKikan('a6', '2028-03')[0], nyukinKikan('a6', '2027-04')[0], nyukinKikan('a3', '2027-01')[0]], [['2028-02-29', '2028-03-04'], ['2027-03-31', '2027-04-04'], ['2026-12-31', '2027-01-09']]);
  assert.equal(K('w5', '2027-01'), '12-26〜01-01 01-02〜01-08 01-09〜01-15 01-16〜01-22 01-23〜01-29'); assert.equal(K('w0', '2027-02'), '02-01〜02-07 02-08〜02-14 02-15〜02-21 02-22〜02-28');
});
t('区3 12通りとも、2年の731日がちょうど1つの期間に入る・31日以内', () => {
  assert.deepEqual([...KIME].sort(), ['1', '2', '3', 'a3', 'a6', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6']);
  for (const s of KIME) {
    const kazu = {}; for (let i = 0; i < 25; i++) for (const [a, z] of nyukinKikan(s, 2027 + Math.floor(i / 12) + '-' + String((i % 12) + 1).padStart(2, '0'))) { let nagasa = 0; for (let d = a; d <= z; d = addDays(d, 1)) { kazu[d] = (kazu[d] ?? 0) + 1; nagasa++; } assert.ok(nagasa >= 1 && nagasa <= 31, s + a); }
    let hi = 0; for (let d = '2027-01-01'; d <= '2028-12-31'; d = addDays(d, 1)) { hi++; assert.equal(kazu[d], 1, s + ' ' + d); } assert.equal(hi, 731);
  }
});
t('設1 専用の口だけが変える。店の設定の保存は、古い値が来ても・壊れていても、前の値を残す', () => {
  const MISE = { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true }, A = { matome: true, card: 'a6', qr: '1' }, KOWA = [null, 'x', { matome: 'true', card: '2', qr: '2' }];
  assert.deepEqual(nyukinSettei({}), { matome: false, card: '2', qr: '2' }); assert.equal('nyukin' in run(base(), 'saveShop', MISE).shop, false);
  const st = run(base(), 'saveNyukin', { ...A, amari: 1 }), { nyukin: x, ...hoka } = st.shop; assert.deepEqual([x, hoka], [A, base().shop]);
  const k = run(st, 'saveShop', { ...MISE, name: 'y', nyukin: { matome: false, card: '2', qr: '2' } }); assert.deepEqual([k.shop.name, k.shop.nyukin], ['y', A]);
  for (const v of KOWA) { const b = base(); b.shop.nyukin = v; assert.equal(nyukinSettei(b.shop), null); assert.deepEqual(run(b, 'saveShop', MISE).shop.nyukin, v); assert.deepEqual(run(b, 'saveNyukin', A).shop.nyukin, A); }
  for (const o of [{ matome: undefined }, { matome: 'true' }, { card: '4' }, { card: 2 }, { card: ['2'] }, { qr: undefined }, { qr: 'w7' }, { qr: 'constructor' }]) dame(st, { ...A, ...o }, '入金の期間を選んでください。', 'saveNyukin');
});
// ── 入金の表（定め＝docs/gekkei-d1b2a.md）。数は紙に手で計算した物
const HY = (st, tsuki = '2027-03', today = KYOU) => { const mae = JSON.stringify(st), r = nyukinHyou(st, tsuki, today); assert.equal(JSON.stringify(st), mae); assert.ok(r.ok, r.msg); assert.equal(r.uri, r.tesu + r.haitta + r.mada); return r; };
// 行＝「払い方 期間 売上 済み(手数料/入金) か まだ(残り・打てる)」
const GY = (r) => r.gyo.map((g) => `${g.kata} ${g.kara.slice(5)}〜${g.made.slice(5)} ${g.uri} ` + (g.id ? `済${g.id} ${g.tesu}/${g.yen}` : 'まだ' + (g.ichibu ? '残' : '') + (g.uteru ? '打' : '')));
const UE = (r) => [r.uri, r.tesu, r.haitta, r.mada, r.chigau], SE = (st, matome, card, qr = card) => run(st, 'saveNyukin', { matome, card, qr });
const M1 = '2027-03-01';
t('表1 絵27の数・今日が終わりの日なら打てない', () => {
  let s = [['a', '2027-03-10', { card: 566500 }], ['b', '2027-03-11', { qr: 333300 }], ['c', '2027-03-20', { card: 730800 }], ['d', '2027-03-21', { qr: 365000 }]].reduce((q, a) => uru(q, ...a), base());
  s = ireru(s, H('qr', M1, '2027-03-15', 333300, 326634, { id: 'n2', date: '2027-03-31' })); s = ireru(s, H('card', M1, '2027-03-15', 566500, 549505, { date: '2027-03-31' }));
  const r = HY(s), SUMI = ['card 03-01〜03-15 566500 済n1 16995/549505', 'qr 03-01〜03-15 333300 済n2 6666/326634'];
  assert.deepEqual(UE(r), [1995600, 23661, 876139, 1095800, false]); assert.deepEqual(GY(r), [...SUMI, 'card 03-16〜03-31 730800 まだ打', 'qr 03-16〜03-31 365000 まだ打']);
  assert.deepEqual(GY(HY(s, '2027-03', '2027-03-31')), [...SUMI, 'card 03-16〜03-31 730800 まだ', 'qr 03-16〜03-31 365000 まだ']);
  assert.deepEqual([r.gyo[0], r.gyo[2]], [{ id: 'n1', kata: 'card', kara: M1, made: '2027-03-15', uri: 566500, tesu: 16995, yen: 549505, date: '2027-03-31', zen: false, ichibu: false, uteru: false, tochuu: false, naze: [], aite: [], doko: [], utsu: null }, { id: null, kata: 'card', kara: '2027-03-16', made: '2027-03-31', uri: 730800, tesu: null, yen: null, date: null, ichibu: false, uteru: true, tochuu: false, naze: [], aite: [], doko: [], mise: { kara: '2027-03-16', made: '2027-03-31', kasanari: null }, utsu: { kara: '2027-03-16', made: '2027-03-31' } }]);
});
t('表2 まとめて・6回と3回。終わりの日の月に、期間をまるごと出す', () => {
  const s = SE(mise(), true, 'a6', '1'), r = HY(s); assert.deepEqual(GY(r), ['cardqr 02-28〜03-04 38000 まだ打', 'cardqr 03-05〜03-09 40000 まだ打']); assert.deepEqual(UE(r), [78000, 0, 0, 78000, true]);
  assert.deepEqual([GY(HY(s, '2027-02')), UE(HY(s, '2027-02'))], [[], [0, 0, 0, 0, true]]); assert.deepEqual(GY(HY(SE(mise(), true, 'a3'))), ['cardqr 02-28〜03-09 78000 まだ打']);
});
t('表3 設定を変えても済みは変わらず、まだだけ組み直す', () => {
  const s = ireru(mise(), H('card', M1, T4, 20000, 19000)), S = 'card 03-01〜03-04 20000 済n1 1000/19000';
  assert.deepEqual(GY(HY(s)), [S, 'card 03-01〜03-15 40000 まだ残打', 'qr 03-01〜03-15 8000 まだ打']);
  assert.deepEqual(GY(HY(SE(s, false, '1'))), [S, 'card 03-01〜03-31 40000 まだ残打', 'qr 03-01〜03-31 8000 まだ打']); assert.deepEqual(GY(HY(SE(s, true, '1'))), [S, 'cardqr 03-01〜03-31 48000 まだ残打']);
  for (const v of [s, SE(s, false, '1'), SE(s, true, '1')]) assert.deepEqual(UE(HY(v)), [68000, 1000, 19000, 48000, false]);
});
t('表4・6 打った後に会計が変わると負の行。和が0でも升が残れば出す', () => {
  const s = genkinNi(hajime(), 'u2', { genkin: 20000, qr: 5000 }), a = SE(s, true, 'a6'), S = 'cardqr 02-28〜03-04 38000 済n1 1235/36765';
  assert.deepEqual(GY(HY(a)), [S, 'cardqr 02-28〜03-04 -20000 まだ残', 'cardqr 03-05〜03-09 40000 まだ打']); assert.deepEqual(UE(HY(a)), [58000, 1235, 36765, 20000, true]);
  const b = HY(ireru(a, H('cardqr', F, '2027-03-09', 20000, 19000, { id: 'n2' }))); assert.deepEqual(GY(b), [S, 'cardqr 02-28〜03-09 20000 済n2 1000/19000']); assert.equal(b.mada, 0);
  assert.deepEqual(GY(HY(SE(genkinNi(s, 'u4', { genkin: 20000, card: 20000 }), true, 'a3'))), [S, 'cardqr 02-28〜03-09 0 まだ残']);
});
t('表5 打った後の返金は、返した日の升から引く', () => {
  const s = kaesu(ireru(uru(base(), 'u4', T5, { card: 40000 }), H('card', M1, '2027-03-07', 40000, 39000)), 'u4', '2027-03-10', 10000), r = HY(s);
  assert.deepEqual(GY(r), ['card 03-01〜03-07 40000 済n1 1000/39000', 'card 03-01〜03-15 -10000 まだ残']); assert.deepEqual(UE(r), [30000, 1000, 39000, -10000, false]);
});
t('表6 取り消した記録は出さず、まだに戻す', () => {
  const r = HY(run(hajime(), 'nyukinYame', { id: 'n1' })); assert.deepEqual(GY(r), GY(HY(mise()))); assert.deepEqual(GY(r), ['card 03-01〜03-15 60000 まだ打', 'qr 03-01〜03-15 8000 まだ打']);
});
t('表7 読めない時は、表を丸ごと出さない（月と今日→記録→設定→会計）', () => {
  const no = (st, msg, tsuki = '2027-03', today = KYOU) => assert.deepEqual(nyukinHyou(st, tsuki, today), { ok: false, msg });
  const s = mise(), TO = 'この端末の時計を確かめてください。'; s.nyukin = null; s.shop.nyukin = null; s.sales[0].pays = null;
  for (const v of ['2027-13', '2027-3', '', null, 202703]) no(s, TO, v); for (const v of ['', null, '2027-02-30']) no(s, TO, '2027-03', v);
  no(s, '入金の記録を読めません。'); s.nyukin = []; no(s, '入金の期間の設定を読めません。選び直してください。'); delete s.shop.nyukin; no(s, '読めない会計があります。');
});
t('表8 乱数300組：全部の月の売上の和＝生の会計の和・打てる行は必ず打てる', () => {
  let seed = 7, uteta = 0, fu = 0, nao = 0, kakure = 0, hen = 0; const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k); };
  const TS = Array.from({ length: 25 }, (_, i) => 2027 + Math.floor(i / 12) + '-' + String((i % 12) + 1).padStart(2, '0')), TODAY = '2028-12-31', en = (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP');
  for (let i = 0; i < 300; i++) {
    let q = base([undefined, 'kaeshita', 'moto'][rnd(3)]), nama = 0; const settei = () => { q = SE(q, !!rnd(2), KIME[rnd(KIME.length)], KIME[rnd(KIME.length)]); };
    Array.from({ length: 6 }, () => addDays('2027-11-01', rnd(200))).sort().forEach((d, j) => { const p = [{ card: 1000 * (1 + rnd(40)) }, { qr: 1000 * (1 + rnd(40)) }, { card: 3000, qr: 2000 }][rnd(3)]; q = uru(q, 's' + j, d, p); nama += (p.card ?? 0) + (p.qr ?? 0); }); settei();
    for (let j = 0; j < 4; j++) {
      const kata = ['card', 'qr', 'cardqr'][rnd(3)], kara = addDays('2027-11-01', rnd(200)), made = addDays(kara, rnd(60)), nk = N(q, kata, kara, made), uri = Math.max(1, nk + [0, 0, -1000, 5000][rnd(4)]);
      const r = apply(q, 'nyukinIre', { now: 900, ...H(kata, kara, made, uri, uri), id: 'r' + j, date: TODAY, mita: nk, today: TODAY, mitometa: [YORI(en(uri), en(nk))] }); assert.ok(r.ok, r.msg); q = r.state;
    }
    for (let j = 0; j < 6; j++) { // カードだけの会計を、現金に直す・500円返す・返金を取り消す（ima＝今日戻す・mae＝無かった事にする。どちらも500円が戻る）
      const x = uriNo(q, 's' + j); if (rnd(3) || !x.pays.card || x.pays.qr) continue;
      if (rnd(2)) { q = genkinNi(q, x.id, { genkin: x.total }); nama -= x.total; continue; }
      q = kaesu(q, x.id, addDays(x.date, 1 + rnd(40)), 500); nama -= 500; if (rnd(2)) { q = yameru(q, x.id, '2028-08-01', ['ima', 'mae'][rnd(2)]); nama += 500; }
    }
    if (rnd(2)) settei();
    let wa = 0; for (const m of TS) {
      const r = HY(q, m, TODAY); wa += r.uri;
      for (const g of r.gyo) if (g.uteru) { uteta++; const v = apply(q, 'nyukinIre', { now: 900, ...H(g.kata, g.kara, g.made, g.uri, g.uri), id: 'z', date: TODAY, today: TODAY }); assert.ok(v.ok, v.msg); } else if (!g.id) { fu++; assert.ok(g.uri <= 0); }
      for (const g of r.gyo) { // 負の升を、記録の wake と生の会計から引き直して印と比べる
        const mi = g.id ? [] : Object.entries(M(q)).map(([x, y]) => [...x.split('|'), y]).filter(([d, k, y]) => y < 0 && d >= g.kara && d <= g.made && (g.kata === 'cardqr' || g.kata === k));
        const ai = q.nyukin.filter((v) => !v.torikeshi && v.wake.some(([d, k]) => mi.some((w) => w[0] === d && w[1] === k))).map((v) => v.id), kari = mi.filter(([d, k]) => !q.nyukin.some((v) => !v.torikeshi && v.wake.some((w) => w[0] === d && w[1] === k)));
        assert.deepEqual([g.naze, g.aite.map((v) => v.id)], [[...(ai.length ? ['naoshi'] : []), ...(kari.length && g.uri <= 0 ? ['henkin'] : [])], ai]); if (ai.length) { nao++; if (g.uri > 0) kakure++; } if (g.naze.includes('henkin')) hen++;
      }
    }
    assert.equal(wa, nama, '組' + i);
  }
  assert.ok(uteta > 1000 && fu > 50 && nao > 100 && kakure > 10 && hen > 20, [uteta, fu, nao, kakure, hen].join(' ')); // 空回りの見張り
});
t('表10 まだの行に見せる期間：作り物1,000通りを、1日ずつ数え直した物と比べる（docs/gekkei-d2v2a.md の15）', () => {
  let seed = 11; const kazu = { nashi: 0, mo: 0, nozoku: 0, hazure: 0, noNokori: 0, nazeHazure: 0 }, rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k); };
  const TODAY = '2027-12-31', en = (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP');
  for (let i = 0; i < 1000; i++) {
    let q = SE(base(), !!rnd(2), KIME[rnd(KIME.length)], KIME[rnd(KIME.length)]);
    const uriage = (j, d) => { q = uru(q, 's' + j, d, [{ card: 1000 * (1 + rnd(9)) }, { qr: 1000 * (1 + rnd(9)) }, { card: 3000, qr: 2000 }][rnd(3)]); };
    Array.from({ length: 4 }, () => addDays('2027-03-01', rnd(31))).sort().forEach((d, j) => uriage(j, d));
    for (let j = 0; j < 1 + rnd(3); j++) {
      const kata = ['card', 'qr', 'cardqr'][rnd(3)], kara = addDays('2027-02-25', rnd(35)), made = addDays(kara, rnd(12)), nk = N(q, kata, kara, made), uri = Math.max(1, nk + [0, 0, 0, -1000][rnd(4)]);
      const r = apply(q, 'nyukinIre', { now: 900, ...H(kata, kara, made, uri, uri), id: 'r' + j, date: TODAY, mita: nk, today: TODAY, mitometa: [YORI(en(uri), en(nk))] }); assert.ok(r.ok, r.msg); q = r.state;
    }
    if (!rnd(3)) uriage(9, '2027-03-31');
    const x = uriNo(q, 's' + rnd(4)); if (x.pays.card && !x.pays.qr) q = rnd(2) ? genkinNi(q, x.id, { genkin: x.total }) : kaesu(q, x.id, addDays(x.date, rnd(12)), 500);
    const masu = M(q), iki = q.nyukin.filter((v) => !v.torikeshi), HK = { card: ['card'], qr: ['qr'], cardqr: ['card', 'qr'] };
    for (const m of ['2027-02', '2027-03', '2027-04']) for (const g of HY(q, m, TODAY).gyo) {
      if (g.id) { assert.ok(!('mise' in g)); continue; }
      const hi = []; for (let d = g.kara; d <= g.made; d = addDays(d, 1)) hi.push(d);
      const ks = HK[g.kata], aru = (d, k) => !!masu[d + '|' + k], ga = (v, d) => v.kara <= d && d <= v.made && HK[v.kata].some((k) => ks.includes(k));
      const sumi = (v) => hi.every((d) => !ga(v, d) || ks.every((k) => !HK[v.kata].includes(k) || !aru(d, k)));
      const nokoru = hi.filter((d) => { const l = iki.filter((v) => ga(v, d)); return !(l.every(sumi) && ks.every((k) => l.some((v) => HK[v.kata].includes(k)))); });
      const kara = nokoru[0], made = nokoru.at(-1), kasa = hi.filter((d) => d >= kara && d <= made && iki.some((v) => ga(v, d)));
      const kasanari = !kasa.length ? null : kasa.some((d) => ks.some((k) => aru(d, k))) ? 'mo' : 'nozoku';
      assert.deepEqual(g.mise, { kara, made, kasanari }, '組' + i + ' ' + m); assert.ok(g.kara <= kara && kara <= made && made <= g.made); assert.equal(N(q, g.kata, kara, made), g.uri);
      const hazure = kara !== g.kara || made !== g.made; kazu[kasanari ?? 'nashi']++; if (hazure) kazu.hazure++; if (kasanari && !g.ichibu) kazu.noNokori++; if (hazure && g.naze.length) kazu.nazeHazure++;
    }
  }
  assert.ok(Object.values(kazu).every((v) => v >= 20), JSON.stringify(kazu)); console.log('  ' + JSON.stringify(kazu)); // 空回りの見張り
});
t('表11 済みの行の doko：乱数1,500組、全部の月の表のまだの行の相手（aite）から逆に引いた物と同じ（docs/gekkei-d2b2.md の5）', () => {
  let seed = 23; const kazu = { aru: 0, saki: 0, futatsu: 0, tooi: 0 }, rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k); };
  const TS = ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'], en = (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP'), nan = (m) => +m.slice(0, 4) * 12 + +m.slice(5);
  for (let i = 0; i < 1500; i++) {
    const TODAY = ['2027-03-30', '2027-04-10'][rnd(2)], sue = !rnd(3), hi = () => (sue ? addDays('2027-03-26', rnd(4)) : addDays('2026-12-01', rnd(120)));
    let q = SE(base(), !!rnd(2), KIME[rnd(KIME.length)], KIME[rnd(KIME.length)]);
    Array.from({ length: 4 }, hi).sort().forEach((d, j) => { q = uru(q, 's' + j, d, [{ card: 1000 * (1 + rnd(9)) }, { qr: 1000 * (1 + rnd(9)) }, { card: 3000, qr: 2000 }][rnd(3)]); });
    for (let j = 0; j < 2; j++) {
      const kata = ['card', 'qr', 'cardqr'][rnd(3)], kara = sue ? addDays('2027-03-25', rnd(5)) : addDays('2026-11-25', rnd(100)), nagasa = addDays(kara, sue ? rnd(6) : rnd(93)), made = nagasa > '2027-03-29' ? '2027-03-29' : nagasa, nk = N(q, kata, kara, made), uri = Math.max(1, nk + [0, 0, 3000, -1000][rnd(4)]);
      const r = apply(q, 'nyukinIre', { now: 900, ...H(kata, kara, made, uri, uri), id: 'r' + j, date: TODAY, mita: nk, today: TODAY, mitometa: [YORI(en(uri), en(nk))] }); assert.ok(r.ok, r.msg); q = r.state;
    }
    for (let j = 0; j < 4; j++) { const x = uriNo(q, 's' + j); if (rnd(2)) q = genkinNi(q, x.id, { genkin: x.total }); }
    if (!rnd(4)) q = SE(q, !!rnd(2), KIME[rnd(KIME.length)], KIME[rnd(KIME.length)]); // 打った後に設定を変えた店
    const hyou = TS.map((m) => [m, HY(q, m, TODAY).gyo]), saki = new Map();
    for (const [m, l] of hyou) for (const g of l) if (!g.id) { assert.deepEqual(g.doko, []); for (const a of g.aite) saki.set(a.id, [...new Set([...(saki.get(a.id) ?? []), m])]); }
    for (const [m, l] of hyou) for (const g of l) if (g.id) {
      assert.deepEqual(g.doko, saki.get(g.id) ?? [], '組' + i + ' ' + m); if (g.doko.length) kazu.aru++; if (g.doko.length > 1) kazu.futatsu++; if (g.doko.some((v) => v > TODAY.slice(0, 7))) kazu.saki++; if (g.doko.some((v) => Math.abs(nan(v) - nan(m)) >= 2)) kazu.tooi++;
    }
  }
  assert.ok(Object.values(kazu).every((v) => v >= 20), JSON.stringify(kazu)); console.log('  ' + JSON.stringify(kazu)); // 空回りの見張り
});
t('表9 速さ：会計3,300件・記録150本で200ms以内（3回の一番速い時）', () => {
  const s0 = uru(base(), 'u0', M1, { card: 3000, qr: 2000 }).sales[0], st = base(), A = '2026-04-01';
  st.sales = Array.from({ length: 3300 }, (_, i) => ({ ...structuredClone(s0), id: 'v' + i, date: addDays(A, i % 365) }));
  const u = U(st); st.nyukin = Array.from({ length: 150 }, (_, i) => { const d = addDays(A, i), k = d + '|card'; return { id: 'n' + i, kata: 'card', kara: d, made: d, uri: u[k], yen: u[k], wake: [[d, 'card', u[k]]], date: '2027-04-09', iretaDate: KYOU, iretaTime: 900 }; });
  let hayai = Infinity; for (let i = 0; i < 3; i++) { const a = performance.now(), r = HY(st, '2026-08'); hayai = Math.min(hayai, performance.now() - a); assert.equal(r.gyo.filter((g) => g.id).length, 28); }
  assert.ok(hayai <= 200, hayai + 'ms'); console.log('  表の速さ ' + hayai.toFixed(1) + 'ms');
});
t('表10 カードとQRで期間が違う店・月の終わりの日の会計も集計と合う', () => {
  const r = HY(SE(uru(mise(), 'u5', '2027-03-31', { card: 1000 }), false, '2', '1'));
  assert.deepEqual(GY(r), ['card 03-01〜03-15 60000 まだ打', 'qr 03-01〜03-31 8000 まだ打', 'card 03-16〜03-31 1000 まだ打']); assert.deepEqual(UE(r), [69000, 0, 0, 69000, false]);
});
// ── まだの行の案内（定め＝docs/gekkei-d1b2b.md）。案内のとおりに本物の口で動くと、印が消える
const AN = (r) => r.gyo.filter((g) => g.naze.length || g.aite.length).map((g) => [g.kata + ' ' + g.kara.slice(5) + '〜' + g.made.slice(5) + ' ' + g.uri + (g.uteru ? '打' : ''), g.naze.join(), g.aite]);
t('印1 打った後に会計が変わった。和が正の行に隠れても付ける', () => {
  const s = genkinNi(hajime(), 'u2', { genkin: 20000, qr: 5000 }), A = [{ id: 'n1', kata: 'cardqr', kara: F, made: T4 }];
  assert.deepEqual(AN(HY(SE(s, true, 'a6'))), [['cardqr 02-28〜03-04 -20000', 'naoshi', A]]); assert.deepEqual(AN(HY(s)), [['card 03-01〜03-15 20000打', 'naoshi', A]]);
  assert.deepEqual(AN(HY(SE(genkinNi(s, 'u4', { genkin: 20000, card: 20000 }), true, 'a3'))), [['cardqr 02-28〜03-09 0', 'naoshi', A]]);
  let q = uru(ireru(uru(base(), 'a', T2, { card: 20000 }), H('card', M1, '2027-03-09', 20000, 19400)), 'b', '2027-03-10', { card: 40000 }); q = genkinNi(q, 'a', { genkin: 20000 });
  assert.deepEqual(AN(HY(q)), [['card 03-01〜03-15 20000打', 'naoshi', [{ id: 'n1', kata: 'card', kara: M1, made: '2027-03-09' }]]]);
  const z = HY(run(q, 'nyukinYame', { id: 'n1' })); assert.deepEqual([AN(z), GY(z)], [[], ['card 03-01〜03-15 40000 まだ打']]);
});
t('印2 売上を多く認めて打った分は、期間を広げて直すと消える', () => {
  let q = uru(uru(base(), 'x', '2027-03-10', { card: 50000 }), 'y', '2027-03-16', { card: 8000 });
  q = mitomeru(q, H('card', M1, '2027-03-15', 58000, 56000, { mita: 50000 }), [YORI('¥58,000', '¥50,000')]);
  assert.deepEqual(GY(HY(q)), ['card 03-01〜03-15 58000 済n1 2000/56000', 'card 03-01〜03-15 -8000 まだ残', 'card 03-16〜03-31 8000 まだ打']); assert.deepEqual(AN(HY(q)), [['card 03-01〜03-15 -8000', 'naoshi', [{ id: 'n1', kata: 'card', kara: M1, made: '2027-03-15' }]]]);
  assert.deepEqual(GY(HY(ireru(q, H('card', M1, '2027-03-31', 58000, 56000, { id: 'n2', moto: 'n1' }), 'nyukinNaosu'))), ['card 03-01〜03-31 58000 済n2 2000/56000']);
});
t('印3 相手の記録が別の月でも返す', () => {
  const q = genkinNi(hajime(), 'u1', { genkin: 10000 }), r = HY(q, '2027-02'); assert.equal(r.gyo.length, 1); assert.deepEqual(AN(r), [['card 02-16〜02-28 -10000', 'naoshi', [{ id: 'n1', kata: 'cardqr', kara: F, made: T4 }]]]); assert.deepEqual(AN(HY(q)), []);
  assert.deepEqual(HY(ireru(q, H('cardqr', F, T4, 28000, 27000, { id: 'n2', moto: 'n1' }), 'nyukinNaosu'), '2027-02').gyo, []);
});
t('印5 取り消した記録は相手に出さない', () => {
  const q = genkinNi(ireru(run(hajime(), 'nyukinYame', { id: 'n1' }), H('cardqr', F, T4, 38000, 36765, { id: 'n2' })), 'u2', { genkin: 20000, qr: 5000 });
  assert.deepEqual(AN(HY(SE(q, true, 'a6'))), [['cardqr 02-28〜03-04 -20000', 'naoshi', [{ id: 'n2', kata: 'cardqr', kara: F, made: T4 }]]]);
});
t('印4 打った後の返金は、次の期間と合わせて打つと消える', () => {
  let q = kaesu(ireru(uru(base(), 'u4', T5, { card: 40000 }), H('card', M1, '2027-03-07', 40000, 39000)), 'u4', '2027-03-10', 10000); assert.deepEqual(AN(HY(q)), [['card 03-01〜03-15 -10000', 'henkin', []]]);
  q = uru(q, 'u5', '2027-03-20', { card: 30000 }); q = ireru(q, H('card', '2027-03-08', '2027-03-31', 20000, 19500, { id: 'n2' })); assert.deepEqual([AN(HY(q)), HY(q).mada], [[], 0]);
  q = kaesu(uru(base(), 'u6', T5, { card: 40000 }), 'u6', '2027-03-10', 10000); assert.deepEqual([AN(HY(q)), GY(HY(q))], [[], ['card 03-01〜03-15 30000 まだ打']]); // 和が正の返金は普通の差し引き
  assert.deepEqual(NAZE, { naoshi: '済みの入金と売上が合いません。その入金の期間か売上を直す・取り消す、または次の期間と合わせて打ってください。', henkin: '次の期間と合わせて打ってください。' });
});
// 打つ時に渡す期間と手数料（定め＝docs/gekkei-d2c0.md）
const UT = (r) => r.gyo.filter((g) => g.id === null).map((g) => `${g.kata} ${g.utsu.kara.slice(5)}〜${g.utsu.made.slice(5)} ${g.uri}`);
t('打1 済みで片付いた初めの日は、渡す期間からも外れる。記録が無ければ行の期間のまま・済みの行は null', () => {
  const q = uru(uru(base(), 'u1', '2027-03-02', { card: 20000 }), 'u2', '2027-03-10', { card: 5000 });
  assert.deepEqual(UT(HY(q)), ['card 03-01〜03-15 25000']);
  const r = HY(ireru(q, H('card', M1, '2027-03-04', 20000, 19400))); assert.deepEqual(UT(r), ['card 03-05〜03-15 5000']); assert.deepEqual(r.gyo.filter((g) => g.id !== null).map((g) => g.utsu), [null]);
});
const syu = (st) => ({ ...st, shop: { ...st.shop, nyukin: { matome: false, card: 'w3', qr: 'w3' } } });
t('打2 終わりが前の月へ外れる時は元の終わり＝打った後も3月の表に在り、3月の売上は動かない', () => {
  let q = syu(uru(uru(base(), 'u1', '2027-02-26', { card: 10000 }), 'u2', '2027-03-02', { card: 20000 }));
  q = ireru(q, H('card', M1, '2027-03-03', 20000, 19700));
  const m = HY(q), g = m.gyo.find((v) => v.id === null); assert.deepEqual([g.kara, g.made, g.mise.kara, g.mise.made, g.utsu, g.uri], ['2027-02-25', '2027-03-03', '2027-02-25', '2027-02-28', { kara: '2027-02-25', made: '2027-03-03' }, 10000]);
  assert.deepEqual([m.uri, m.tesu, m.mada], [30000, 300, 10000]);
  const a = HY(ireru(q, H('card', g.utsu.kara, g.utsu.made, 10000, 9700, { id: 'n2' }))); assert.deepEqual([a.uri, a.tesu, a.mada, UT(a)], [30000, 600, 0, []]);
  assert.deepEqual(nyukinHyou(q, '2027-02', KYOU).gyo, []);
});
t('打3 初めの側だけ外れる', () => {
  const q = ireru(syu(uru(uru(base(), 'u1', '2027-02-26', { card: 10000 }), 'u2', '2027-03-02', { card: 20000 })), H('card', '2027-02-25', '2027-02-28', 10000, 9700));
  assert.deepEqual(UT(HY(q)), ['card 03-01〜03-03 20000']);
});
t('打6 毎週の7つの曜日×月の境2つ：境の後の側だけ済みでも、打った行は同じ月の表に残る', () => {
  let tootta = 0;
  for (const w of [0, 1, 2, 3, 4, 5, 6]) for (const [mae, ato, tsuki] of [['2027-02-28', '2027-03-01', '2027-03'], ['2027-03-31', '2027-04-01', '2027-04']]) {
    const st = { ...base(), shop: { ...base().shop, nyukin: { matome: false, card: 'w' + w, qr: '2' } } };
    let q = uru(uru(st, 'u1', mae, { card: 7000 }), 'u2', ato, { card: 3000 });
    const g0 = HY(q, tsuki).gyo.find((g) => g.kata === 'card' && g.kara <= mae && g.made >= ato); if (!g0) continue; // 境でちょうど切れる曜日
    q = ireru(q, H('card', ato, g0.made, 3000, 2900)); const m = HY(q, tsuki), g = m.gyo.find((v) => v.id === null);
    assert.deepEqual([g.mise.made < ato, g.utsu, g.uri], [true, { kara: g0.kara, made: g0.made }, 7000], 'w' + w);
    const a = HY(ireru(q, H('card', g.utsu.kara, g.utsu.made, 7000, 6800, { id: 'n2' })), tsuki); assert.deepEqual([a.uri, a.tesu, a.mada], [m.uri, m.tesu + 200, m.mada - 7000], 'w' + w); tootta++;
  }
  assert.equal(tootta, 12); // 7曜日×2 から、境の前の日（2/28 は日曜・3/31 は水曜）で切れる2つを除く
});
t('打4 手数料の引き算と、出せない時の null', () => {
  assert.deepEqual([[730800, 708876], [730800, 7308000], [5, 5], [null, 5], [5, 0], [0, 5], [100000000, 5], ['5', 5], [5, 1.5], [99999999, 1]].map(([u, y]) => nyukinTesu(u, y)), [21924, -6577200, 0, null, null, null, null, null, null, 99999998]);
});
t('打5 乱数300組：打てる行の額＝渡す期間のまだの和。打つと売上の計は不変、まだはその額だけ減る', () => {
  let x = 20270101, uteta = 0, hazure = 0, tsukigoe = 0; const ran = (k) => (x = (x * 48271) % 2147483647) % k, kime = ['1', '2', 'w3', 'w5', 'a6'];
  for (let i = 0; i < 300; i++) {
    let q = base(); q.shop.nyukin = { matome: ran(4) === 0, card: kime[ran(5)], qr: kime[ran(5)] };
    for (let j = 0, k = 4 + ran(6); j < k; j++) q = uru(q, 's' + j, ran(2) ? addDays(['2027-02-25', '2027-03-28'][ran(2)], ran(9)) : addDays('2027-02-20', ran(45)), { [ran(2) ? 'card' : 'qr']: 1000 * (1 + ran(40)) });
    for (let j = 0; j < 4; j++) {
      const tsuki = ['2027-02', '2027-03', '2027-04'][ran(3)], e = nyukinHyou(q, tsuki, KYOU).gyo.filter((g) => g.uteru), c = e.length && e[ran(e.length)];
      if (c && ran(3)) { // 行の期間の初めか終わりの側だけを、先に全額打つ＝渡す期間が外れる場合を作る
        const k = c.kata === 'cardqr' && ran(2) ? 'card' : c.kata, d = addDays(c.kara, ran(Math.max(1, (new Date(c.made) - new Date(c.kara)) / 864e5))), a = ran(2) ? { kata: k, kara: c.kara, made: d } : { kata: k, kara: addDays(d, 1), made: c.made }, v = nyukinNokori(q, a);
        if (v.ok && v.nokori > 0) assert.ok(nyukinIre(q, { id: 'e' + j, ...a, uri: v.nokori, yen: v.nokori, date: KYOU, mita: v.nokori, today: KYOU, now: 900 }).ok);
      }
      const r = nyukinHyou(q, tsuki, KYOU), l = r.gyo.filter((g) => g.uteru); if (!l.length) continue;
      for (const g of l) { if (g.utsu.kara !== g.kara || g.utsu.made !== g.made) hazure++; if (g.utsu.made !== g.mise.made) tsukigoe++; const v = nyukinNokori(q, { kata: g.kata, ...g.utsu }); assert.deepEqual([v.ok, v.nokori], [true, g.uri], `${i}`); }
      const g = l[ran(l.length)], ichibu = ran(3) === 0 && g.uri > 1000, uri = ichibu ? 1000 : g.uri;
      const ato = nyukinIre(q = structuredClone(q), { id: 'r' + j, kata: g.kata, ...g.utsu, uri, yen: uri, date: KYOU, mita: g.uri, today: KYOU, now: 900 }); assert.ok(ato.ok, `${i} ${ato.msg}`);
      const z = nyukinHyou(q, tsuki, KYOU); assert.deepEqual([z.uri, z.mada], [r.uri, r.mada - uri], `${i} ${tsuki}`); uteta++;
    }
  }
  console.log('  打つ ' + JSON.stringify({ uteta, hazure, tsukigoe })); assert.ok(uteta > 400 && hazure > 50, '通っていない場合が在る');
});
// 後の月の表に出る分（定め＝docs/gekkei-d2g.md の期待値1〜10）。A＝[下の行, 表の売上]
const AT = (l) => l.reduce((s, [d, k, yen], i) => uru(s, 'g' + i, d, { [k]: yen }), base()), A = (st, m, today = '2027-05-20') => { const r = HY(st, m, today); return [r.ato, r.uri]; };
const DO = () => SE(AT([['2027-03-29', 'card', 80000], ['2027-03-30', 'card', 100000]]), false, 'w6', '1'), UTSU = (st, id, kara, made, uri, o) => run(st, 'nyukinIre', { id, kata: 'card', kara, made, uri, yen: uri, date: '2027-04-05', mita: uri, today: '2027-04-05', ...o });
const S4 = [['2027-04', 180000]], M3 = '2027-03', M4 = '2027-04';
t('後の月に出る分 1〜4・10 毎週土曜の月またぎ', () => {
  const st = DO(); assert.deepEqual(A(st, M3, '2027-03-31'), [S4, 0]); assert.deepEqual([A(st, M3, '2027-04-05'), A(st, M4, '2027-04-05')], [[S4, 0], [[], 180000]]); assert.deepEqual(GY(HY(st, M4, '2027-04-05')), ['card 03-28〜04-03 180000 まだ打']);
  const s2 = uru(st, 'x', '2027-04-02', { card: 5000 }); assert.deepEqual([A(s2, M3), A(s2, M4)], [[S4, 0], [[], 185000]]);
  const s3 = UTSU(st, 'n1', '2027-03-28', '2027-04-03', 180000); assert.deepEqual([A(s3, M3), A(s3, M4)], [[S4, 0], [[], 180000]]); const y = run(s3, 'nyukinYame', { id: 'n1' }); assert.deepEqual([A(y, M3), A(y, M4)], [[S4, 0], [[], 180000]]);
  const s4 = UTSU(st, 'n1', '2027-03-28', '2027-03-31', 180000); assert.deepEqual([A(s4, M3), A(s4, M4)], [[[], 180000], [[], 0]]);
  const s10 = UTSU(st, 'n1', '2027-03-28', '2027-03-31', 190000, { mita: 180000, mitometa: [YORI('¥190,000', '¥180,000')] }); assert.deepEqual([A(s10, M3), A(s10, M4)], [[[], 190000], [[], -10000]]);
});
t('後の月に出る分 5〜8 締め日・年またぎ・返金・長い期間', () => {
  const l = [['2027-03-29', 'card', 80000], ['2027-03-30', 'card', 100000], ['2027-03-29', 'qr', 7000]], G = (...s) => A(SE(AT(l), ...s), M3)[0], H4 = [['2027-04', 100000]];
  assert.deepEqual([A(AT(l), M3)[0], G(false, '1'), G(false, '2'), G(false, 'w6', '1'), G(true, 'w6')], [[], [], [], S4, [['2027-04', 187000]]]);
  assert.deepEqual(A(SE(AT([['2027-03-31', 'card', 10000]]), false, 'a3'), M3), [[['2027-04', 10000]], 0]); assert.deepEqual(A(SE(AT([['2027-12-31', 'card', 10000]]), false, 'a3'), '2027-12', '2027-12-31'), [[['2028-01', 10000]], 0]);
  const st = SE(AT([['2027-03-30', 'card', 100000]]), false, 'w6'); assert.deepEqual(A(kaesu(st, 'g0', '2027-03-30', 100000), M3), [[], 0]); const h = kaesu(st, 'g0', '2027-04-01', 100000); assert.deepEqual([A(h, M3), A(h, M4)], [[H4, 0], [[], 0]]);
  const n = run(SE(AT([['2027-03-20', 'card', 50000], ['2027-04-10', 'card', 7000]]), false, '1'), 'nyukinIre', { id: 'n1', kata: 'card', kara: '2027-03-16', made: '2027-04-15', uri: 57000, yen: 57000, date: '2027-04-20', mita: 57000, today: '2027-04-20' }); assert.deepEqual([A(n, M3), A(n, M4)], [[[['2027-04', 50000]], 0], [[], 57000]]);
  // カードとQRを足してから1円以上かを見る
  const f = UTSU(SE(AT([['2027-03-29', 'card', 80000], ['2027-03-30', 'qr', 10000]]), false, 'w6'), 'n1', '2027-03-28', '2027-03-31', 90000, { mita: 80000, mitometa: [YORI('¥90,000', '¥80,000')] }); assert.deepEqual([A(f, M3)[0], A(f, M4)[1]], [[], 0]);
});
t('後の月に出る分 9 会計から直に数えた額と合う（12通り×12通り×2）', () => {
  const hi = Array.from({ length: 61 }, (_, i) => addDays('2027-03-01', i)), st = AT(hi.flatMap((d, i) => [[d, 'card', 1000 + i * 7], [d, 'qr', 500 + i * 3]])), wa = (f) => st.sales.filter((s) => s.date.startsWith(f)).reduce((x, s) => x + s.pays.card + s.pays.qr, 0); let deta = 0;
  for (const matome of [false, true]) for (const c of KIME) for (const q of KIME) { const s = { ...st, shop: { ...st.shop, nyukin: { matome, card: c, qr: q } } }, [a3, u3] = A(s, M3), [a4, u4] = A(s, M4), W = (l) => l.reduce((x, v) => x + v[1], 0);
    assert.equal(u3 + W(a3), wa(M3), `${matome} ${c} ${q} 3月`); assert.equal(u3 + u4 + W(a4), wa('2027'), `${matome} ${c} ${q} 全部`); if (a3.length) deta++; }
  assert.ok(deta > 150, 'deta ' + deta);
});
// 通帳の額が未記入の入金（定め＝docs/zennyukin.md）。カード 3/10 50,000・期間 3/1〜3/15
const ZS = () => uru(base(), 'z', '2027-03-10', { card: 50000 }), ZK = { kata: 'card', kara: M1, made: '2027-03-15' };
const ZI = (st, uri, o) => run(st, 'nyukinIre', { id: 'z1', ...ZK, uri, yen: uri, date: KYOU, mita: uri, zen: true, ...o });
const ZU = (st) => { const r = nyukinHyou(st, '2027-03', KYOU); assert.ok(r.ok, r.msg); return [r.uri, r.haitta, r.tesu, r.mada, r.mikinyu]; };
// 直す窓を開いて、欄を打って、保存の口へ渡す所まで
const ZP = (st, d, id = 'z1') => { const g = nyukinHyou(st, '2027-03', KYOU).gyo.find((v) => v.id === id), P = naosu(g, 'z2', N(st, 'card', g.kara, g.made, id)); Object.assign(P.d, d); return P; };
const ZN = (st, d, o) => apply(st, 'nyukinNaosu', { ...hozonMono(ZP(st, d)), today: KYOU, now: 900, ...o });
t('未1 入れると まだ0・手数料は出さない・額を打つと普通の入金になる', () => {
  const s = ZI(ZS(), 50000); assert.deepEqual(ZU(s), [50000, 50000, 0, 0, [1, 50000]]);
  const g = nyukinHyou(s, '2027-03', KYOU).gyo[0]; assert.deepEqual([g.zen, g.tesu, g.yen], [true, null, 50000]);
  const a = ZN(s, { yen: '48375', date: '2027-03-31' }); assert.ok(a.ok, a.msg); assert.deepEqual(ZU(a.state), [50000, 48375, 1625, 0, [0, 0]]);
  const r = a.state.nyukin.at(-1); assert.deepEqual(['zen' in r, r.date, r.moto], [false, '2027-03-31', 'z1']);
  const b = ZN(s, { yen: '50000', date: '2027-03-31' }); assert.ok(b.ok, b.msg); assert.deepEqual(ZU(b.state), [50000, 50000, 0, 0, [0, 0]]); assert.equal(nyukinHyou(b.state, '2027-03', KYOU).gyo[0].tesu, 0);
});
t('未2 分かる入金と混ざる月は、手数料は分かる分だけ', () => {
  const s = run(ZS(), 'nyukinIre', { id: 'f', ...ZK, uri: 20000, yen: 19350, date: '2027-03-31', mita: 50000 });
  assert.deepEqual(ZU(ZI(s, 30000)), [50000, 49350, 650, 0, [1, 30000]]);
});
t('未3 直す窓：額と入金日は空・そのままなら変えた所なし・片方だけは断る', () => {
  const s = ZI(ZS(), 50000), P = ZP(s, {}); assert.deepEqual([P.d.yen, P.d.date, P.d.uri], ['', '', '50000']);
  assert.equal(onaji(P, s.nyukin[0]), true); assert.equal(onaji(ZP(s, { yen: '50000', date: KYOU }), s.nyukin[0]), false); // 同じ額・同じ日でも、打ったら普通の記録
  assert.equal(onaji(ZP(s, { uri: '40000' }), s.nyukin[0]), false);
  const d = ZN(s, { yen: '48375' }), y = ZN(s, { date: '2027-03-31' });
  assert.deepEqual([d.ok, d.msg, y.ok, y.msg], [false, '入金日を入れてください。', false, '通帳に入った額は1円から99,999,999円までで入れてください。']);
});
t('未4 両方空で売上か期間を変えたら、未記入のまま', () => {
  const s = ZI(ZS(), 50000), a = ZN(s, { uri: '40000' }); assert.ok(a.ok, a.msg);
  const r = a.state.nyukin.at(-1); assert.deepEqual([r.zen, r.uri, r.yen, r.date], [true, 40000, 40000, KYOU]); assert.deepEqual(ZU(a.state), [50000, 40000, 0, 10000, [1, 40000]]);
  const b = ZN(s, { made: '2027-04-15' }, { today: '2027-04-20' }); assert.ok(b.ok, b.msg); const q = b.state.nyukin.at(-1); assert.deepEqual([q.zen, q.made, q.date], [true, '2027-04-15', '2027-04-15']);
});
t('未5 取り消すと まだに戻り、跡が残る', () => {
  const s = run(ZI(ZS(), 50000), 'nyukinYame', { id: 'z1' }); assert.deepEqual(ZU(s), [50000, 0, 0, 50000, [0, 0]]); assert.deepEqual(s.nyukin[0].torikeshi, { date: KYOU, time: 900 });
});
t('未6 印の形が外れたら断る・読まない', () => {
  const ng = (st, op, o) => { const r = apply(st, op, { id: 'z1', ...ZK, uri: 50000, yen: 50000, date: KYOU, mita: 50000, zen: true, today: KYOU, now: 900, ...o }); return [r.ok, r.msg]; }, H1 = [false, '開き直して確かめてください。'];
  assert.deepEqual(ng(ZS(), 'nyukinIre', { yen: 49999 }), H1); assert.deepEqual(ng(ZS(), 'nyukinIre', { uri: 40000, yen: 40000 }), H1);
  for (const zen of [false, 1, 'true', null]) assert.deepEqual(ng(ZS(), 'nyukinIre', { zen }), H1);
  const f = run(ZS(), 'nyukinIre', { id: 'f', ...ZK, uri: 50000, yen: 48375, date: '2027-03-31', mita: 50000 }); assert.deepEqual(ng(f, 'nyukinNaosu', { moto: 'f' }), H1); // 普通の入金は未記入に戻せない
  for (const o of [{ yen: 49999 }, { zen: false }, { zen: 1 }]) { const s = structuredClone(ZI(ZS(), 50000)); Object.assign(s.nyukin[0], o); assert.equal(nyukinYomu(s), null); assert.equal(nyukinHyou(s, '2027-03', KYOU).msg, '入金の記録を読めません。'); }
});
console.log(`入金 ${n}/${all}`); if (n !== 51 || all !== 51) process.exitCode = 1;
