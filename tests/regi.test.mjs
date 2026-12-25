// 会計の決まりに、手で書いた期待値を当てる（定め＝docs/regi-1.md・regi-1b.md）
import assert from 'node:assert/strict';
import { hiKata, tsukiKei } from '../js/regi.js';
import { apply, addDays } from '../js/ops.js';
import { shimeZumi, henkinKami, ireNaoseru, henRireki, yameHajime, yameMiru, yameOsu, henHajime, henErabu, henKata, henYen, henMiru, henOsu, henkinMise, betsuNoHenkin, henkinYomenai, henkinKazu, kaeseruKata, henkinOf, henkinWake, henkinWari, kaeseru, nokoruGaku, hiTantou, kawari, atoIchiran, hiNoKaikei, calc, goukei, daySales, mikomi, okSale, tantouUri, oshita, shiharai, yoyakuDou, ataru, kouho, nashi as nashiNo, reshito, inshi, misesha, dashinaoseru, modoseru, hazuseru, ryoshuDaseru, tadashiHajime, ryoshuKami, ryoshuNai, ryogakuOf, naosu, madoHajime, madoTan, madoPay, madoMiru, madoOsu, madoTasu, madoAkeru, madoYame, madoIre, madoWakeru, madoKosu, madoHiku, madoModosu, madoBetsu, naoshiOf, kichin, finishSale, ryoshuMae, toki, ryoshuGaku } from '../js/regi.js';
import { sample } from '../js/sample.js';
let n = 0, all = 0; const t = async (name, f) => { all++; try { await f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D = '2027-03-17', D2 = '2027-03-18'; // 水・木
const bk = (o) => ({ id: 'k1', kind: 'cust', date: D, start: 840, len: 60, staffId: 'a', menuId: 'cut', menuName: 'カット', price: 5500, waitAt: 0, waitLen: 0, custId: 'c1', src: 'TEL', shimei: false, memo: '', status: 'yoyaku', ...o });
const base = (...b) => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }, { id: 'b', name: '佐伯', start: 600, end: 1200, offDow: [] }],
  menus: [{ id: 'cut', name: 'カット', price: 6000, min: 60, kbn: 'sejutsu' }, { id: 'co', name: 'カラー', price: 7700, min: 60 }, { id: 'ho', name: 'ヘアオイル', price: 3300, min: 0, kbn: 'shohin' }, { id: 'old', name: '前の品', price: 100, min: 0, del: true }],
  customers: [{ id: 'c1', name: '石川 美咲' }, { id: 'c2', name: '新井 涼' }, { id: 'cx', name: '消した 人', del: true }], bookings: b.length ? b : [bk()], shifts: {}, sales: [], shime: [] });
const L = (o) => ({ src: 'bk', menuId: 'cut', qty: 1, staffId: 'a', ...o }), M = (o) => ({ src: 'menu', menuId: 'ho', qty: 1, staffId: 'a', ...o });
const F = (o) => ({ src: 'fee', name: '指名料', price: 1000, qty: 1, kbn: 'sejutsu', staffId: 'a', ...o }), W = (o) => ({ src: 'disc', name: '値引き', price: -500, qty: 1, kbn: 'sejutsu', ...o });
const uri = (o) => ({ id: 'u1', bookingId: 'k1', custId: 'c1', staffId: 'a', lines: [L()], pays: { card: 5500 }, azukari: null, shown: 5500, today: D, now: 900, ...o });
const nashi = (o) => uri({ bookingId: null, custId: null, lines: [F()], pays: { card: 1000 }, shown: 1000, ...o });
const run = (s, a, op = 'finishSale') => { const r = apply(s, op, a); assert.ok(r.ok, r.msg); return r.state; };
const no = (s, a, re, f, op = 'finishSale') => { const r = apply(s, op, a); assert.equal(r.ok, false, '止まるはず'); assert.match(r.msg, re); if (f) assert.equal(r.f, f); assert.equal(r.state, undefined); };
const G = (price, qty = 1) => [{ src: 'menu', kbn: 'sejutsu', price, qty }];

// レジ2a（定め＝docs/regi-2a2.md）
await t('支払いの表：カード→＋現金→カード10,000→現金を外す→現金を戻す', () => {
  let k = oshita([], {}, 'card'); const S = (azu = '') => shiharai(16500, k.on, k.gaku, azu), P = (r) => [r.pays.genkin, r.pays.card, r.nokori, r.msg];
  assert.deepEqual([S().ok, ...P(S())], [true, 0, 16500, 0, undefined]);
  k = oshita(k.on, k.gaku, 'genkin'); assert.deepEqual([S().ok, ...P(S())], [false, null, null, null, 'カードの金額を入れてください。']);
  k.gaku.card = '10,000'; assert.deepEqual(P(S()).slice(0, 3), [6500, 10000, 0]); assert.equal(S().ok, false); assert.equal(S('7000').otsuri, 500); assert.equal(S('7000').ok, true);
  k = oshita(k.on, k.gaku, 'genkin'); assert.deepEqual([S('20000').ok, S('20000').azukari, ...P(S('20000')).slice(0, 3)], [true, null, 0, 16500, 0]);
  k = oshita(k.on, k.gaku, 'genkin'); assert.deepEqual(k, { on: ['genkin', 'card'], gaku: { card: '' } });
});
await t('支払い：ポイント500と現金・多い・0円・足りない・読めない', () => {
  const r = shiharai(16500, ['genkin', 'point'], { point: '500' }, '20000'); assert.deepEqual([r.ok, r.pays, r.azukari, r.otsuri], [true, { genkin: 16000, card: 0, qr: 0, point: 500 }, 20000, 4000]);
  const m = (g, a = '20000', on = ['genkin', 'point']) => { const x = shiharai(16500, on, { point: g }, a); return [x.ok, x.msg]; };
  assert.deepEqual(m('17000'), [false, '支払いが ¥500 多いです。']); assert.deepEqual(m('16500'), [false, '現金は0円です。使わないなら外してください。']);
  assert.deepEqual(m('500', '15999'), [false, 'お預かりが足りません。']); assert.deepEqual(m('500', ''), [false, 'お預かりを入れてください。']); assert.deepEqual(m('500', 'abc'), [false, 'お預かりの金額を確かめてください。']);
  for (const v of ['', '0', 'abc', '-500', null, undefined]) assert.deepEqual(m(v), [false, 'ポイントの金額を入れてください。'], String(v));
  assert.deepEqual(m('', '', []), [false, '支払い方を選んでください。']); assert.equal(shiharai(16500, [], {}, '').nokori, 16500);
  const z = shiharai(0, ['genkin'], {}, '20000'); assert.deepEqual([z.ok, z.azukari, z.pays.genkin], [true, null, 0]);
  for (const v of [null, undefined, NaN, -1]) assert.equal(shiharai(v, ['card'], {}, '').ok, false);
});
await t('会計中に予約が変わったら止まる（名前を外した・付いた・担当・メニュー）', () => {
  const moto = { staffId: 'a', menuId: 'cut', custId: 'c1' };
  assert.equal(yoyakuDou(base(), { bookingId: 'k1', moto }, D), null); run(base(), uri({ moto }));
  for (const o of [{ custId: null }, { custId: 'c2' }, { staffId: 'b' }, { menuId: 'co' }]) { const s = base(bk(o)); assert.equal(yoyakuDou(s, { bookingId: 'k1', moto }, D).kind, 'kawari'); no(s, uri({ moto }), /予約が変わりました/); assert.equal(s.sales.length, 0); assert.deepEqual(s.bookings[0], bk(o)); }
  no(base(), uri({ moto: { ...moto, custId: null }, custId: null }), /予約が変わりました/); run(base(bk({ custId: null })), uri({ moto: { ...moto, custId: null }, custId: null }));
  no(base(), uri({ moto, custId: null }), /お客さまと違います/); no(base(), uri({ moto, custId: 'c2' }), /お客さまと違います/); no(base(), uri({ moto, staffId: 'b' }), /予約が変わりました/); no(base(), uri({ moto, lines: [L({ menuId: 'co' })] }), /予約が変わりました/); // 今までの比べは残る
  assert.equal(yoyakuDou(run(base(), uri({ moto })), { bookingId: 'k1', moto }, D).kind, 'sumi');
  for (const s of [base(bk({ status: 'torikeshi' })), base(bk({ status: 'konai' })), base(bk({ date: D2 })), base(bk({ id: 'z' }))]) assert.equal(yoyakuDou(s, { bookingId: 'k1', moto }, D).kind, 'nai');
});

await t('うち消費税は1円未満を切り捨て', () => { for (const [a, z] of [[16500, 1500], [5500, 500], [100, 9], [10, 0], [11, 1], [16000, 1454], [0, 0]]) assert.equal(goukei(G(a)).tax, z, a); });
await t('絵6の会計＝16,500・ポイント500と現金16,000・お預かり20,000でおつり4,000', () => {
  const s = run(base(), uri({ lines: [L(), M({ menuId: 'co', staffId: 'b' }), M()], pays: { genkin: 16000, point: 500 }, azukari: 20000, shown: 16500 })), u = s.sales[0];
  assert.deepEqual([u.total, u.tax, u.otsuri, u.azukari], [16500, 1500, 4000, 20000]); assert.deepEqual(u.pays, { genkin: 16000, card: 0, qr: 0, point: 500 });
  assert.deepEqual(u.lines.map((l) => [l.src, l.kbn, l.name, l.price, l.staffName, l.rate]), [['bk', 'sejutsu', 'カット', 5500, '青木', 10], ['menu', 'sejutsu', 'カラー', 7700, '佐伯', 10], ['menu', 'shohin', 'ヘアオイル', 3300, '青木', 10]]);
  assert.deepEqual([u.date, u.time, u.custName, u.staffName, u.waribiki, s.bookings[0].status], [D, 900, '石川 美咲', '青木', 'wakeru', 'kita']); assert.ok(okSale(u)); assert.deepEqual(daySales(s, D), { ok: true, count: 1, total: 16500 });
});
await t('金額の境目と読めない数', () => {
  assert.equal(goukei(G(9999999)).total, 9999999); assert.equal(goukei(G(9999999, 2)).ok, false); assert.equal(goukei(G(100, 99)).total, 9900);
  for (const v of [-1, 10000000, 1.5, NaN, null, undefined, '', '100']) assert.equal(goukei(G(v)).ok, false, String(v));
  for (const q of [0, 100, 1.5, '1', null]) assert.equal(goukei(G(100, q)).ok, false, String(q));
  assert.equal(goukei([]).ok, false); assert.equal(goukei(Array(50).fill(G(1)[0])).total, 50); assert.equal(goukei(Array(51).fill(G(1)[0])).ok, false);
  no(base(), nashi({ lines: [F({ price: 0 })], shown: 0, pays: {} }), /金額/, 'lines'); no(base(), nashi({ lines: [F({ price: -5 })] }), /金額/, 'lines');
});
await t('割引＝同じ区分の額まで・プラスは断る・100%は0円で支払い無し', () => {
  assert.equal(run(base(), uri({ lines: [L(), W()], pays: { card: 5000 }, shown: 5000 })).sales[0].total, 5000);
  const z = run(base(), uri({ lines: [L(), W({ price: -5500, name: ' ' })], pays: {}, shown: 0 })).sales[0]; assert.deepEqual([z.total, z.tax, z.lines[1].name, z.lines[1].staffId], [0, 0, '割引', null]);
  no(base(), uri({ lines: [L(), W({ price: -5501 })] }), /施術/, 'lines'); no(base(), uri({ lines: [L(), M(), W({ price: -3301, kbn: 'shohin' })] }), /商品/, 'lines');
  no(base(), uri({ lines: [L(), W({ price: 500 })] }), /金額/, 'lines'); no(base(), nashi({ lines: [W()] }), /割引だけ/, 'lines'); no(base(), uri({ lines: [L(), W({ kbn: undefined })] }), /行/, 'lines');
});
await t('支払いとお預かり', () => {
  const c = (p, a) => calc(G(5500), { genkin: 0, card: 0, qr: 0, point: 0, ...p }, a);
  assert.equal(c({ genkin: 5500 }, 5500).otsuri, 0); assert.equal(c({ genkin: 5500 }, 5499).f, 'azukari'); assert.equal(c({ genkin: 5500 }, null).f, 'azukari'); assert.equal(c({ genkin: 5500 }, 10000000).f, 'azukari');
  assert.equal(c({ card: 5500 }, null).otsuri, null); assert.equal(c({ card: 5500 }, 5500).f, 'azukari'); assert.equal(c({ card: 5499 }, null).f, 'pays'); assert.equal(c({ card: 5501, qr: -1 }, null).f, 'pays');
  no(base(), uri({ pays: { card: '5500' } }), /支払い/, 'pays'); no(base(), uri({ pays: { card: 5500, tsuke: 100 } }), /支払い/, 'pays'); no(base(), uri({ pays: null }), /支払い/, 'pays');
});
await t('押し直し＝1件のまま・中身が違えば止まる', () => {
  let s = run(base(), uri()); s = run(s, uri({ now: 901 })); assert.equal(s.sales.length, 1); assert.equal(s.sales[0].time, 900);
  no(s, uri({ pays: { qr: 5500 } }), /違う中身/); no(s, uri({ id: 'u2' }), /会計済み/);
  const a = nashi({ lines: [F({ name: '' })], pays: { qr: 1000, card: '' }, azukari: '' }); s = run(run(base(), a), a); assert.equal(s.sales.length, 1); assert.equal(s.sales[0].lines[0].name, '追加料金');
  const w = uri({ lines: [L(), W({ staffId: 'a' })], pays: { card: 5000 }, shown: 5000 }); assert.equal(run(run(base(), w), w).sales.length, 1);
});
await t('会計できない予約', () => {
  for (const x of ['torikeshi', 'konai']) no(base(bk({ status: x })), uri(), /会計できません/);
  no(base(bk({ date: D2 })), uri(), /明日/); no(base(bk({ kind: 'block' })), uri(), /見つかりません/); no(base(), uri({ bookingId: 'zz' }), /見つかりません/);
  assert.equal(run(base(), uri({ today: D2 })).sales[0].date, D2); assert.deepEqual(daySales(run(base(), uri({ today: D2 })), D), { ok: true, count: 0, total: 0 });
  no(base(), uri({ now: undefined }), /時計/); no(base(), uri({ today: '2027-02-30' }), /時計/);
});
await t('会計の途中で予約・値段・人が変わったら止まる', () => {
  no(base(bk({ staffId: 'b' })), uri(), /予約が変わりました/); no(base(bk({ menuId: 'co' })), uri(), /予約が変わりました/); no(base(bk({ price: 5600 })), uri(), /金額が変わりました/, 'lines');
  no(base(), uri({ lines: [M({ menuId: 'old' })], shown: 100, pays: { card: 100 } }), /選び直して/, 'lines'); no(base(), uri({ shown: undefined }), /金額が変わりました/);
  const s = base(); s.staff[0].del = true; assert.equal(run(s, uri()).sales[0].staffName, '青木'); no(s, nashi(), /担当/, 'staff'); no(s, nashi({ staffId: 'b' }), /担当/, 'lines');
});
await t('fee の qty 2・31字の名前・予約なしの bk 行・bk 2つは止まる', () => {
  no(base(), nashi({ lines: [F({ qty: 2 })], shown: 2000, pays: { card: 2000 } }), /個数/, 'lines'); no(base(), nashi({ lines: [F({ name: 'あ'.repeat(31) })] }), /30字/, 'lines'); run(base(), nashi({ lines: [F({ name: 'あ'.repeat(30) })] }));
  no(base(), uri({ bookingId: null }), /行/, 'lines'); no(base(), uri({ lines: [L(), L()], shown: 11000, pays: { card: 11000 } }), /行/, 'lines');
});
await t('お客さまの結び付き', () => {
  const s = run(base(bk({ custId: null })), uri()); assert.equal(s.bookings[0].custId, 'c1'); assert.equal(s.sales[0].custId, 'c1');
  no(base(), uri({ custId: 'c2' }), /お客さま/); no(base(), uri({ custId: null }), /お客さま/); no(base(), nashi({ custId: 'cx' }), /見つかりません/); no(base(bk({ custId: null })), uri({ custId: 'cx' }), /見つかりません/);
  assert.equal(run(base(bk({ custId: 'cx' })), uri({ custId: 'cx' })).sales[0].custName, '消した 人'); assert.equal(run(base(bk({ custId: null })), uri({ custId: null })).sales[0].custName, '');
});
await t('会計済みの予約＝メモと、空→誰か だけ通る', () => {
  const s = run(base(), uri()), g = { ...s.bookings[0], title: '', q: '', mode: 'find' }, sv = 'saveBooking';
  s.staff[0].del = true; const u = run(s, { ...g, memo: '次は短め' }, sv); assert.equal(u.bookings[0].memo, '次は短め'); assert.equal(u.bookings[0].price, 5500);
  for (const o of [{ shimei: true }, { staffId: 'b' }, { menuId: 'co' }, { date: D2 }, { start: 600 }, { len: 90 }, { src: 'LINE' }, { status: 'torikeshi' }, { kind: 'block' }, { custId: 'c2' }, { custId: null }]) no(s, { ...g, ...o }, /会計済み/, null, sv);
  const e = run(base(bk({ custId: null })), uri({ custId: null })), h = e.bookings[0]; assert.equal(run(e, { ...h, custId: 'c2' }, sv).bookings[0].custId, 'c2'); no(e, { ...h, custId: 'cx' }, /見つかりません/, null, sv);
  const w = run(e, { ...h, newCust: { id: 'n1', name: '森下 舞' } }, sv); assert.equal(w.bookings[0].custId, 'n1'); assert.equal(w.customers.length, 4); assert.equal(w.sales[0].custId, null);
  for (const x of ['yoyaku', 'konai', 'torikeshi']) no(s, { id: 'k1', status: x }, /会計済み/, null, 'setStatus'); run(s, { id: 'k1', status: 'kita' }, 'setStatus');
});
await t('ホーム（2d）：ポイント払い・予約なし・昨日の予約の今日会計も入れて 売上17,600・見込み29,700', () => {
  let s = run(base(bk(), bk({ id: 'k3', date: '2027-03-16', price: 8800 }), bk({ id: 'k4', price: 7700, start: 600 }), bk({ id: 'k5', price: 4400, status: 'kita', staffId: 'b' }), bk({ id: 'k6', price: 6600, status: 'torikeshi' }), bk({ id: 'k7', price: 6600, status: 'konai' }), bk({ id: 'k8', kind: 'block', price: undefined }), bk({ id: 'k9', price: 9900, date: D2 })), uri({ pays: { point: 500, genkin: 5000 }, azukari: 5000 }));
  s = run(s, nashi({ id: 'u2', lines: [F({ price: 3300 })], pays: { card: 3300 }, shown: 3300 })); s = run(s, uri({ id: 'u3', bookingId: 'k3', pays: { card: 8800 }, shown: 8800 })); s = run(s, nashi({ id: 'u4', lines: [F({ price: 2200 })], pays: { card: 2200 }, shown: 2200, today: '2027-03-16' }));
  assert.deepEqual(daySales(s, D), { ok: true, count: 3, total: 17600 }); assert.deepEqual(mikomi(s, D), { ok: true, total: 29700 });
});
await t('見込み＝会計済み5,500＋未会計7,700（休憩と取り消しは入れない）＝13,200', () => {
  let s = run(base(bk(), bk({ id: 'k2', price: 7700 }), bk({ id: 'k3', kind: 'block', price: undefined }), bk({ id: 'k4', price: 4400, status: 'torikeshi' }), bk({ id: 'k5', price: 9000, date: D2 })), uri());
  assert.deepEqual(mikomi(s, D), { ok: true, total: 13200 }); s.bookings[1].price = null; assert.equal(mikomi(s, D).ok, false);
});
await t('読めない会計が1件でも在れば、日に関わらず数を出さない', () => {
  const s = run(base(), uri());
  for (const o of [{ date: '2027-02-30' }, { date: D2, total: 5501 }, { tax: 499 }, { otsuri: 1 }, { type: 'x' }, { lines: null }, { lines: [null] }, { pays: null }, { time: '15:00' }, { waribiki: 'x' }, { staffId: null }]) { const u = structuredClone(s); Object.assign(u.sales[0], o); for (const d of [D, D2]) { assert.equal(daySales(u, d).ok, false, JSON.stringify(o)); assert.equal(mikomi(u, d).ok, false); } }
  assert.equal(daySales({ ...s, sales: [...s.sales, null] }, D).ok, false); assert.equal(daySales({ ...s, sales: {} }, D).ok, false);
});
await t('割引の設定は写す・知らない値は止める', () => { const s = base(); s.shop.waribiki = 'mise'; assert.equal(run(s, uri()).sales[0].waribiki, 'mise'); s.shop.waribiki = 'zz'; no(s, uri(), /設定/); });
await t('メニューの区分', () => {
  const m = { id: 'co', name: 'カラー', price: '7700', min: '60' }, sv = 'saveMenu', k = (s, id) => s.menus.find((x) => x.id === id).kbn;
  assert.equal(k(run(base(), m, sv), 'co'), 'sejutsu'); assert.equal(k(run(base(), { ...m, kbn: 'shohin' }, sv), 'co'), 'shohin'); assert.equal(k(run(base(), { id: 'ho', name: 'ヘアオイル', price: '3300' }, sv), 'ho'), 'shohin'); no(base(), { ...m, kbn: 'x' }, /施術か商品/, null, sv);
});
await t('見本の会計は全部読める・終わった来店の数だけ在る（7つの曜日で）', () => {
  for (let i = 0; i < 7; i++) {
    const s = sample(addDays(D, i), 800), owari = s.bookings.filter((b) => b.status === 'kita' && (b.date < addDays(D, i) || b.start + b.len <= 800)); assert.ok(s.sales.every(okSale)); assert.ok(s.sales.length > 100);
    assert.deepEqual(s.sales.map((x) => x.bookingId).sort(), owari.map((b) => b.id).sort()); assert.ok(daySales(s, addDays(D, i)).ok); assert.ok(s.menus.filter((m) => m.kbn === 'shohin').length === 3);
  }
});
await t('置き場＝会計の無い古い中身を読む・配列でなければ壊れた中身・時計は保存の時・例外でも変えない', async () => {
  let v = null; globalThis.localStorage = { getItem: () => v, setItem: (k, x) => { v = x; } };
  const { store, clock } = await import('../js/store.js'), c = clock(), put = (s) => { v = JSON.stringify(s); };
  const s = base(bk({ date: c.today })); delete s.sales; put(s); assert.deepEqual(store.load().sales, []);
  const s4 = base(bk({ date: c.today })); delete s4.shime; put(s4); assert.deepEqual(store.load().shime, []); for (const x of [null, {}, 'a', 0]) { put({ ...base(), shime: x }); const mae = v; assert.throws(() => store.load(), /broken/); assert.equal((await store.run('finishSale', uri())).ok, false); assert.equal(v, mae); }
  put(s);
  const r = await store.run('finishSale', uri({ today: '2020-01-01', now: 1 })); assert.ok(r.ok, r.msg); assert.equal(JSON.parse(v).sales.length, 1); assert.ok(r.state.sales[0].date >= c.today); assert.notEqual(r.state.sales[0].date, '2020-01-01');
  for (const x of [null, {}, 'a']) { put({ ...base(), sales: x }); const mae = v; assert.throws(() => store.load(), /broken/); assert.equal((await store.run('finishSale', uri())).ok, false); assert.equal(v, mae); }
  put({ ...base(bk({ date: c.today })), customers: [null] }); const mae = v, e = await store.run('finishSale', uri()); assert.equal(e.ok, false); assert.match(e.msg, /何も変えていません/); assert.equal(v, mae);
});
const kai = (waribiki, lines, staffId = 'a') => { const g = goukei(lines); return { id: 'u', type: 'uri', date: D, time: 900, bookingId: null, custId: null, custName: '', staffId, staffName: 'x', lines, total: g.total, tax: g.tax, pays: { genkin: 0, card: g.total, qr: 0, point: 0 }, azukari: null, otsuri: null, waribiki }; };
const R = (staffId, price, kbn = 'sejutsu', qty = 1) => ({ src: 'menu', menuId: 'm', kbn, name: 'n', price, qty, staffId, staffName: 'x', rate: 10 }), H = (price, kbn = 'sejutsu') => ({ src: 'disc', menuId: null, kbn, name: '割引', price: -price, qty: 1, staffId: null, staffName: null, rate: 10 });
const E6 = [R('a', 5500), R('b', 7700), R('a', 3300, 'shohin')], wake = (w, l, z, id) => assert.deepEqual(tantouUri(kai(w, l, id)), { ok: true, ...z });
await t('割引をだれの売上から引くか（3つの設定）', () => {
  wake('wakeru', [...E6, H(500)], { staff: { a: 8592, b: 7408 }, mise: 0 }); wake('tantou', [...E6, H(500)], { staff: { a: 8300, b: 7700 }, mise: 0 }); wake('mise', [...E6, H(500)], { staff: { a: 8800, b: 7700 }, mise: -500 });
  { // 同じメニューを担当で2行に分けた時（docs/regi-2a5.md）
    const B = [R('a', 5500), R('a', 3300, 'shohin'), R('b', 3300, 'shohin')], h = H(300, 'shohin');
    wake('wakeru', B, { staff: { a: 8800, b: 3300 }, mise: 0 }); wake('wakeru', [...B, h], { staff: { a: 8650, b: 3150 }, mise: 0 }); wake('tantou', [...B, h], { staff: { a: 8500, b: 3300 }, mise: 0 }); wake('mise', [...B, h], { staff: { a: 8800, b: 3300 }, mise: -300 });
    wake('wakeru', [R('a', 3300, 'shohin', 2), R('c', 3300, 'shohin'), H(200, 'shohin')], { staff: { a: 6467, c: 3233 }, mise: 0 }); wake('wakeru', [R('a', 3300, 'shohin'), R('a', 3300, 'shohin'), R('c', 3300, 'shohin'), H(200, 'shohin')], { staff: { a: 6466, c: 3234 }, mise: 0 });
  }
  wake('wakeru', [...E6, H(13200)], { staff: { a: 3300, b: 0 }, mise: 0 }); wake('wakeru', [...E6, H(500), H(300, 'shohin')], { staff: { a: 8292, b: 7408 }, mise: 0 });
  wake('wakeru', [R('a', 5500), R('b', 3300, 'shohin'), H(300, 'shohin')], { staff: { a: 5500, b: 3000 }, mise: 0 });
  wake('tantou', [R('a', 5500), R('b', 3300, 'shohin'), H(300, 'shohin')], { staff: { a: 5200, b: 3300 }, mise: 0 });
  wake('tantou', [R('b', 5500), H(500)], { staff: { a: -500, b: 5500 }, mise: 0 }); wake('mise', E6, { staff: { a: 8800, b: 7700 }, mise: 0 });
});
await t('割引の端数＝余りの大きい行から・同じなら上の行・行はマイナスにならない', () => {
  wake('wakeru', [R('a', 100), R('b', 100), H(1)], { staff: { a: 99, b: 100 }, mise: 0 }); wake('wakeru', [R('b', 100), R('a', 100), H(1)], { staff: { a: 100, b: 99 }, mise: 0 });
  wake('wakeru', [R('a', 1), R('b', 1), H(1), H(1)], { staff: { a: 0, b: 0 }, mise: 0 }); wake('wakeru', [R('a', 0), R('b', 100), H(10)], { staff: { a: 0, b: 90 }, mise: 0 }); wake('wakeru', [R('a', 0)], { staff: { a: 0 }, mise: 0 });
  wake('wakeru', [R('a', 100, 'sejutsu', 3), R('a', 50)], { staff: { a: 350 }, mise: 0 });
  assert.equal(tantouUri({ ...kai('wakeru', E6), total: 1 }).ok, false); assert.equal(tantouUri(kai('zz', E6)).ok, false);
});
await t('割引の設定＝無ければ前の値・知らない値は断る・終わった会計は変えない', () => {
  const h = { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, today: D }, sv = 'saveShop'; assert.equal(run(base(), h, sv).shop.waribiki, 'wakeru');
  let s = run(run(base(), uri()), { ...h, waribiki: 'mise' }, sv); assert.equal(s.shop.waribiki, 'mise'); assert.equal(s.sales[0].waribiki, 'wakeru'); s = run(s, h, sv); assert.equal(s.shop.waribiki, 'mise');
  assert.equal(run(s, nashi({ id: 'u9' })).sales[1].waribiki, 'mise'); for (const x of ['', 'zz', 1]) no(base(), { ...h, waribiki: x }, /だれの売上/, null, sv);
});
await t('見本の会計は全部、担当ごとの和が合計と合う', () => { for (const x of sample(D, 800).sales) { const r = tantouUri(x); assert.ok(r.ok); assert.equal(Object.values(r.staff).reduce((p, q) => p + q, r.mise), x.total); } });
// レジ2a3：二重にもらわない守り
const OIL = (o) => nashi({ id: 'n1', custId: 'c1', lines: [M()], pays: { card: 3300 }, shown: 3300, ...o });
const yoy = (s, a) => { const r = apply(s, 'finishSale', a); assert.equal(r.ok, false); assert.equal(r.kind, 'yoyaku'); assert.match(r.msg, /今日の予約があります/); assert.equal(s.sales.length, 0); };
await t('予約なしの会計は、選んだ人か名前なしの今日の予約が在れば断る', () => { yoy(base(), OIL()); yoy(base(bk({ status: 'kita' })), OIL()); for (const c of [null, '', undefined]) { yoy(base(bk({ custId: c })), OIL()); yoy(base(bk({ custId: c })), OIL({ custId: null })); } });
await t('別の会計にすると言えば通り、後から足された予約でまた断る', () => { const s = run(base(), OIL({ betsu: ['k1'] })); assert.equal(s.sales.length, 1); assert.equal(s.sales[0].total, 3300); assert.equal('betsu' in s.sales[0], false); assert.equal(s.bookings[0].status, 'yoyaku'); yoy(base(bk(), bk({ id: 'k2', start: 960 })), OIL({ betsu: ['k1'] })); });
await t('読めない「別の会計」は断る側', () => { for (const x of ['k1', {}, null, undefined, [null]]) yoy(base(), OIL({ betsu: x })); });
await t('当たらない予約では断らない', () => { for (const o of [{ kind: 'block', custId: null }, { date: '2027-03-16' }, { date: D2 }, { status: 'torikeshi' }, { status: 'konai' }, { custId: 'c2' }]) assert.equal(run(base(bk(o)), OIL()).sales.length, 1, JSON.stringify(o)); assert.equal(run(base(), OIL({ custId: null })).sales.length, 1); assert.equal(run(run(base(), uri()), OIL()).sales.length, 2); });
await t('同じ会計の押し直しは、後から予約が足されていても1件', () => { const s = run(base(bk({ custId: 'c2' })), OIL()); s.bookings.push(bk({ id: 'k9' })); const r = apply(s, 'finishSale', OIL()); assert.ok(r.ok && r.dup); assert.equal(s.sales.length, 1); });
await t('予約の会計は、同じ人の別の今日の予約が在っても通る', () => { assert.equal(run(base(bk(), bk({ id: 'k2', start: 960 })), uri()).sales.length, 1); });
await t('当たる予約は時刻の順', () => { assert.deepEqual(ataru(base(bk({ id: 'x', start: 960 }), bk({ id: 'y', start: 660, custId: null })), { custId: 'c1', today: D }).map((b) => b.id), ['y', 'x']); });
await t('予約の会計で、予約の日から今日までの予約なしの会計を知らせる', () => {
  const g = (bd, bc, sd, sc, o) => nashiNo({ sales: [{ id: 's', bookingId: null, date: sd, custId: sc, ...o }] }, bk({ date: bd, custId: bc }), D).length;
  assert.equal(g(D, 'c1', D, null), 1); assert.equal(g(D, null, D, 'c2'), 1); assert.equal(g(D, 'c1', D, 'c1'), 1); assert.equal(g(D, 'c1', D, 'c2'), 0);
  assert.equal(g('2027-03-15', 'c1', '2027-03-16', 'c1'), 1); assert.equal(g('2027-03-16', 'c1', '2027-03-16', 'c1'), 1); assert.equal(g('2027-03-16', 'c1', D, null), 1);
  assert.equal(g('2027-03-16', 'c1', '2027-03-15', 'c1'), 0); assert.equal(g(D, 'c1', D2, 'c1'), 0); assert.equal(g(D, 'c1', D, 'c1', { bookingId: 'k5' }), 0); assert.deepEqual(nashiNo({ sales: [] }, undefined, D), []);
  for (const d of [null, undefined, '', '2026-13-40']) { assert.equal(g(D, 'c1', d, 'c1'), 1); assert.equal(g(D, 'c1', d, null), 1); assert.equal(g(D, 'c1', d, 'c2'), 0); assert.equal(g(D, 'c1', d, 'c1', { bookingId: 'k5' }), 0); } // 日にちの読めない会計も黙って落とさない
});
await t('お預かりの候補＝現金より大きい千円の倍と1万円の倍', () => { for (const [g, l] of [[16000, [17000, 20000]], [5500, [6000, 10000]], [9500, [10000]], [10000, [11000, 20000]], [1, [1000, 10000]], [9999500, []]]) assert.deepEqual(kouho(g), l); });
await t('会計に店の写し（定め＝docs/regi-2c1.md）', () => {
  const T1 = 'T1234567890123', T2 = 'T2222222222222', set = (s, o) => run(s, { addr: '見本市1', tel: '000', ...o }, 'saveResi'), u = (s, id) => run(s, nashi({ id })), sh = (s) => s.sales.map((x) => x.shop);
  let s = u(base(), 'm0'); s = u(set(s, { inv: true, toroku: T1 }), 'm1'); s = u(set(s, { inv: true, toroku: T2 }), 'm2'); s = u(set(s, { inv: false }), 'm3');
  const W = (toroku) => ({ name: 'x', addr: '見本市1', tel: '000', toroku }); assert.deepEqual(sh(s), [{ name: 'x', addr: '', tel: '', toroku: null }, W(T1), W(T2), W('')]); assert.equal(s.shop.toroku, T2);
  assert.deepEqual(sh(u(s, 'm1')), sh(s)); assert.ok(s.sales.every(okSale)); // 同じ会計の2度目は、写しも変わらない
  for (const o of [{ addr: 1 }, { inv: 'true' }, { inv: true, toroku: 'T1' }]) { const k = base(); Object.assign(k.shop, o); no(k, nashi(), /レシートの設定を読めません/); }
});
const LN = (src, name, price, o) => ({ src, menuId: null, kbn: 'sejutsu', name, price, qty: 1, staffId: src === 'disc' ? null : 'a', staffName: src === 'disc' ? null : '青木', rate: 10, ...o }), MISE = { name: 'サンプルサロン', addr: '見本市中央町1-2-3', tel: '000-000-0000', toroku: 'T0000000000000' };
const UR = (lines, total, tax, pays, azukari, otsuri, shop) => ({ id: 'u1', type: 'uri', date: D, time: 964, bookingId: null, custId: null, custName: '', staffId: 'a', staffName: '青木', lines, total, tax, pays: { genkin: 0, card: 0, qr: 0, point: 0, ...pays }, azukari, otsuri, waribiki: 'tantou', shop });
const CUT = LN('bk', 'カット', 5500, { menuId: 'cut', kbn: 'sejutsu' }), COL = LN('menu', 'カラー', 7700, { menuId: 'co', kbn: 'sejutsu' }), ABURA = LN('menu', 'ヘアオイル', 3300, { menuId: 'ho', kbn: 'shohin' });
const E24 = (shop = MISE) => UR([CUT, COL, ABURA], 16500, 1500, { point: 500, genkin: 16000 }, 20000, 4000, shop);
await t('レシート：絵24 の数', () => {
  const s = E24(), mae = JSON.stringify(s); assert.equal(okSale(s), true);
  assert.deepEqual(reshito(s), { ok: true, ...MISE, gyo: [{ name: 'カット', qty: 1, gaku: 5500 }, { name: 'カラー', qty: 1, gaku: 7700 }, { name: 'ヘアオイル', qty: 1, gaku: 3300 }], total: 16500, tax: 1500, pays: [['ポイント', 500], ['現金', 16000]], azukari: 20000, otsuri: 4000, dashi: null, tarinai: null });
  assert.equal(JSON.stringify(s), mae); // 会計を書き換えない
});
await t('レシート：同じ物はまとめ、料金と割引はまとめない', () => {
  const g = (l, n) => { const r = reshito(UR(l, n, 0, { card: n }, null, null, MISE)); assert.equal(r.ok, true); return r.gyo.map((v) => [v.name, v.qty, v.gaku]); };
  assert.deepEqual(g([ABURA, { ...ABURA, staffId: 'b', staffName: '佐伯' }], 6600), [['ヘアオイル', 2, 6600]]);
  assert.deepEqual(g([CUT, ABURA, { ...CUT, src: 'menu' }], 14300), [['カット', 2, 11000], ['ヘアオイル', 1, 3300]]);
  assert.deepEqual(g([CUT, { ...CUT, src: 'menu', price: 6000 }], 11500), [['カット', 1, 5500], ['カット', 1, 6000]]);
  assert.deepEqual(g([{ ...ABURA, qty: 2 }, ABURA], 9900), [['ヘアオイル', 3, 9900]]);
  assert.deepEqual(g([CUT, LN('disc', '割引', -500), LN('disc', '割引', -500)], 4500), [['カット', 1, 5500], ['割引', 1, -500], ['割引', 1, -500]]);
  assert.deepEqual(g([LN('fee', '追加', 1000), LN('fee', '追加', 1000)], 2000), [['追加', 1, 1000], ['追加', 1, 1000]]);
});
await t('レシート：カードだけなら、お預かりもおつりも無い', () => { const r = reshito(UR([CUT], 5500, 500, { card: 5500 }, null, null, MISE)); assert.deepEqual([r.pays, r.azukari, r.otsuri], [[['カード', 5500]], null, null]); });
await t('レシート：足りない店の情報', () => {
  const f = (o) => { const r = reshito(E24({ ...MISE, ...o })); return [r.ok, r.toroku, r.tarinai]; };
  assert.deepEqual(f({ toroku: null }), [true, '', 'toroku']); assert.deepEqual(f({ toroku: '' }), [true, '', null]); assert.deepEqual(f({ toroku: '', addr: '', tel: '' }), [true, '', null]);
  assert.deepEqual(f({ addr: '', tel: ' ' }), [true, 'T0000000000000', 'mise']); assert.deepEqual(f({ addr: '' }), [true, 'T0000000000000', null]);
});
await t('レシート：出せない時', () => {
  for (const h of [undefined, null]) assert.deepEqual([reshito({ ...E24(), shop: h }).ok, reshito({ ...E24(), shop: h }).msg], [false, 'この会計には、お店の情報が残っていません。']);
  for (const h of ['x', 1, {}, { ...MISE, name: ' ' }, { ...MISE, addr: 1 }, { ...MISE, tel: null }, { ...MISE, toroku: 'T1' }, { ...MISE, toroku: undefined }, { ...MISE, toroku: false }, { ...MISE, toroku: ['T0000000000000'] }]) assert.equal(reshito(E24(h)).msg, 'レシートを読めません。', JSON.stringify(h));
  assert.equal(reshito({ ...E24(), total: 16501 }).msg, 'レシートを読めません。');
});
await t('収入印紙の知らせの境目', () => { for (const [p, z] of [[{ genkin: 49999 }, false], [{ genkin: 50000 }, true], [{ genkin: 30000, qr: 20000 }, true], [{ genkin: 30000, card: 30000 }, true], [{ card: 60000 }, true], [{ point: 60000 }, false], [{ genkin: 49999, point: 10000 }, false]]) assert.equal(inshi(UR([], 0, 0, p)), z, JSON.stringify(p)); });
// 出し直し（定め＝docs/regi-2c2b.md）。期待値は紙の手書き
const BAN1 = 'T1234567890123', BAN2 = 'T9999999999999', MS = (toroku, o) => ({ name: 'x', addr: '見本市1', tel: '000', toroku, ...o }), SD = (shop, d) => ({ date: '2027-03-01', time: 600, shop, ...d });
const DS = (moto, ima, d) => { const s = base(); Object.assign(s.shop, { name: ima.name, addr: ima.addr, tel: ima.tel, inv: ima.toroku === null ? null : ima.toroku !== '', toroku: ima.toroku || '' }); s.sales.push({ ...E24(), shop: moto, ...(d !== undefined && { saihakko: d }) }); return s; };
const DA = (s, o) => ({ id: s.sales[0].id, shop: misesha(s.shop), kazu: s.sales[0].saihakko?.length ?? 0, today: '2027-03-18', now: 700, ...o });
await t('出し直し：未設定だった会計に番号が載り、元の写しと額は変わらない', () => {
  const s = DS(MS(null), MS(BAN1)), mae = JSON.parse(JSON.stringify(s.sales[0])), r = run(s, DA(s), 'dashinaosu');
  assert.deepEqual(r.sales, [{ ...mae, saihakko: [{ date: '2027-03-18', time: 700, shop: MS(BAN1) }] }]);
  const e = reshito(r.sales[0]); assert.deepEqual([e.toroku, e.tarinai, e.dashi, e.total, e.tax], [BAN1, null, '2027-03-18', 16500, 1500]);
  assert.deepEqual(daySales(r, mae.date), daySales(s, mae.date)); assert.deepEqual({ ...r, sales: 0 }, { ...s, sales: 0 });
  r.shop.name = 'y'; const r2 = run(r, DA(r, { today: '2027-03-19' }), 'dashinaosu'); assert.deepEqual(r2.sales[0].saihakko.map((v) => [v.date, v.shop.name]), [['2027-03-18', 'x'], ['2027-03-19', 'y']]); // 末へ足すだけ
  no(r2, DA(r2), /今のお店の情報では出し直せません/, null, 'dashinaosu'); // 同じなら足さない
});
await t('出し直し：出し直せる時の表（釦と保存で同じ）', () => {
  const kowa = { ...MS(BAN1), name: '' };
  for (const [na, moto, ima, d, z] of [['T1→なし', MS(BAN1), MS(''), undefined, false], ['T1→T2', MS(BAN1), MS(BAN2), undefined, true], ['なし→名前だけ違う', MS(''), MS('', { name: 'y' }), undefined, true], ['なし→住所だけ違う', MS(''), MS('', { addr: '' }), undefined, true], ['なし→電話だけ違う', MS(''), MS('', { tel: '1' }), undefined, true],
    ['今が未設定', MS(''), MS(null, { name: 'y' }), undefined, false], ['同じ', MS(BAN1), MS(BAN1), undefined, false], ['空の配列で同じ', MS(BAN1), MS(BAN1), [], false], ['未設定→なし', MS(null), MS(''), undefined, true], ['店の名前が空', MS(''), MS('', { name: ' ' }), undefined, false],
    ['名前の空いた元に番号・今なし', kowa, MS(''), undefined, false], ['名前の空いた元に番号・今T1', kowa, MS(BAN1), undefined, true], ['店の写しが無い・今なし', undefined, MS(''), undefined, true], ['店の写しが無い・今T1', undefined, MS(BAN1), undefined, true],
    ['元T1・最後が壊れ・今なし', MS(BAN1), MS(''), [null], false], ['元T1・最後が壊れ・今T1', MS(BAN1), MS(BAN1), [null], true], ['途中に番号・最後が壊れ・今なし', MS(null), MS(''), [SD(MS(BAN1)), null, SD('x')], false], ['壊れた最後に番号・今なし', MS(null), MS(''), [SD(kowa)], false], ['番号はどこにも無い・最後が壊れ・今なし', MS(null), MS(''), [SD(MS(5))], true],
    ['出し直しで番号・今なし', MS(null), MS(''), [SD(MS(BAN1))], false], ['配列でない', MS(null), MS(BAN1), {}, false], ['null', MS(null), MS(BAN1), null, false]]) {
    const s = DS(moto, ima, d); assert.equal(dashinaoseru(s.sales[0], misesha(s.shop)), z, na); const r = apply(s, 'dashinaosu', DA(s)); assert.equal(r.ok, z, na + '（保存）' + r.msg); if (z) assert.equal(reshito(r.state.sales[0]).toroku, ima.toroku, na);
  }
});
await t('出し直し：断りの文と順・読めない時に元へ戻さない', () => {
  const s = DS(MS(null), MS(BAN1)), d = (st, o, re) => no(st, DA(st, o), re, null, 'dashinaosu'), YO = /^この会計は読めません。出し直していません。$/;
  d(s, { id: 'nai' }, YO); d(DS(MS(null), MS(BAN1), {}), {}, YO); { const k = DS(MS(null), MS(BAN1)); k.sales[0].total = 1; d(k, {}, YO); }
  d(s, { kazu: 1, shop: null }, /^ほかの画面で出し直されています。/); for (const shop of [null, undefined, MS(BAN2), MS(BAN1, { name: 'y' }), MS(BAN1, { addr: '' }), MS(BAN1, { tel: '' })]) d(s, { shop }, /^お店の情報が変わりました。/);
  d(DS(MS(BAN1), MS('')), {}, /^今のお店の情報では出し直せません。設定を確かめてください。$/); { const k = DS(MS(null), MS(BAN1)); k.shop.inv = 'x'; assert.equal(misesha(k.shop), null); assert.equal(dashinaoseru(k.sales[0], null), false); d(k, { shop: null }, /^お店の情報が変わりました。/); }
  for (const v of [null, {}, 'x', [null], [SD(undefined)], [SD(null, { date: 'x' })], [SD(null, { time: 1440 })], [SD(MS('T1'))], [SD(MS(BAN1), { date: 'x' })], [SD(MS(BAN1), { time: 1440 })], [SD(MS(BAN1)), 5]]) assert.equal(reshito({ ...E24(MS(BAN1)), saihakko: v }).msg, 'レシートを読めません。', JSON.stringify(v));
  assert.equal(reshito({ ...E24(MS(BAN1)), saihakko: [] }).dashi, null);
});
// 会計した時の物に戻す（定め＝docs/regi-2c2b2.md）
await t('戻す：元の写しのレシートに戻り、前の控えと額は残り、また出し直せる', () => {
  const s = DS(MS(null), MS(BAN1), [SD(MS(BAN1))]), mae = JSON.parse(JSON.stringify(s.sales[0])), r = run(s, DA(s), 'modosu');
  assert.deepEqual(r.sales, [{ ...mae, saihakko: [SD(MS(BAN1)), { date: '2027-03-18', time: 700, shop: null }] }]); assert.deepEqual({ ...r, sales: 0 }, { ...s, sales: 0 }); assert.deepEqual(daySales(r, mae.date), daySales(s, mae.date));
  const e = reshito(r.sales[0]); assert.deepEqual([e.ok, e.toroku, e.tarinai, e.dashi, e.total, e.tax], [true, '', 'toroku', null, 16500, 1500]);
  no(r, DA(r), /^会計した時の物には戻せません。$/, null, 'modosu'); no(r, DA(r, { kazu: 1 }), /^ほかの画面で出し直されています。/, null, 'dashinaosu'); // 開いたままの古い窓
  const r2 = run(r, DA(r), 'dashinaosu'); assert.deepEqual([r2.sales[0].saihakko.length, reshito(r2.sales[0]).toroku], [3, BAN1]);
  const k = DS(MS(BAN1), MS(''), [SD(MS(BAN2))]), k2 = run(k, DA(k), 'modosu'); assert.equal(reshito(k2.sales[0]).toroku, BAN1); assert.equal(dashinaoseru(k2.sales[0], misesha(k2.shop)), false);
});
await t('戻す：戻せる時の表と断りの文', () => {
  const M = SD(null);
  for (const [na, moto, d, z] of [['壊れた最後', MS(''), [null], true], ['印の日付が壊れ', MS(''), [SD(null, { date: 'x' })], true], ['shop の欄なし', MS(''), [SD(undefined)], true], ['普通', MS(''), [SD(MS(BAN1))], true], ['無し', MS(''), undefined, false], ['空', MS(''), [], false], ['もう戻した', MS(''), [SD(MS(BAN1)), M], false], ['元の写しが無い', undefined, [SD(MS(BAN1))], false], ['元の名前が空', MS('', { name: '' }), [SD(MS(BAN1))], false], ['配列でない', MS(''), {}, false]]) {
    const s = DS(moto, MS(BAN1), d); assert.equal(modoseru(s.sales[0]), z, na); const r = apply(s, 'modosu', DA(s)); assert.equal(r.ok, z, na + '（保存）' + r.msg); if (z) assert.deepEqual([reshito(r.state.sales[0]).ok, reshito(r.state.sales[0]).toroku], [true, ''], na);
  }
  const s = DS(MS(''), MS(BAN1), [SD(MS(BAN1))]), d = (st, o, re) => no(st, DA(st, o), re, null, 'modosu'), YO = /^この会計は読めません。戻していません。$/;
  d(s, { id: 'nai' }, YO); d(DS(MS(''), MS(BAN1), {}), {}, YO); d(s, { kazu: 0 }, /^ほかの画面で出し直されています。開き直して確かめてください。$/); { const k = DS(MS(''), MS(BAN1), [SD(MS(BAN1))]); k.sales[0].total = 1; d(k, {}, YO); }
});
// 登録番号を外す（定め＝docs/regi-3e.md）。期待値は手書き
const HZ = (toroku, o) => ({ date: '2027-03-18', time: 700, shop: MS(toroku, o) });
await t('番号を外す：末へ1個足すだけ。番号のほかは同じ', () => {
  const s = DS(MS(BAN1), MS('', { name: '新しい名前' })), mae = structuredClone(s.sales[0]), r = run(s, DA(s), 'hazusu');
  assert.deepEqual(r.sales, [{ ...mae, saihakko: [HZ('')] }]); assert.deepEqual({ ...r, sales: 0 }, { ...s, sales: 0 }); assert.deepEqual(daySales(r, mae.date), daySales(s, mae.date));
  const e = reshito(r.sales[0]); assert.deepEqual([e.ok, e.toroku, e.tarinai, e.dashi, e.name, e.total, e.tax], [true, '', null, '2027-03-18', 'x', 16500, 1500]);
  for (const [na, moto, d, n] of [['写し無し・[T1]', undefined, [SD(MS(BAN1))], 2], ['元T1・[T2]', MS(BAN1), [SD(MS(BAN2, { name: 'y', addr: 'z', tel: '9' }))], 2], ['元T1・[T2・戻した]', MS(BAN1), [SD(MS(BAN2)), SD(null)], 3], ['元T1・空の配列', MS(BAN1), [], 1]]) {
    const k = DS(moto, MS(BAN2), d), k2 = run(k, DA(k), 'hazusu').sales[0]; assert.deepEqual([k2.saihakko.length, k2.saihakko.slice(0, -1), k2.shop, reshito(k2).toroku], [n, d, moto, ''], na); assert.deepEqual(k2.saihakko.at(-1), na === '元T1・[T2]' ? HZ('', { name: 'y', addr: 'z', tel: '9' }) : HZ(''), na);
  }
});
await t('番号を外す：外した後に戻す・出し直す', () => {
  for (const d of [undefined, [SD(MS(BAN2))]]) {
    const s = DS(MS(BAN1), MS(''), d), r = run(s, DA(s), 'hazusu'); no(r, DA(r), /^この会計のレシートに、登録番号は載っていません。$/, null, 'hazusu'); assert.equal(dashinaoseru(r.sales[0], misesha(r.shop)), false);
    assert.equal(modoseru(r.sales[0]), true); const m = run(r, DA(r), 'modosu'); assert.equal(reshito(m.sales[0]).toroku, BAN1); assert.equal(hazuseru(m.sales[0]), true);
  }
  const s = DS(MS(BAN1), MS(BAN1)), r = run(s, DA(s), 'hazusu'); assert.equal(reshito(run(r, DA(r), 'dashinaosu').sales[0]).toroku, BAN1);
});
await t('番号を外す：外せる時の表と断りの順', () => {
  const NAI = /^この会計のレシートに、登録番号は載っていません。$/, YO = /^この会計は読めません。外していません。$/, KA = /^ほかの画面で出し直されています。開き直して確かめてください。$/, d = (st, o, re) => { const mae = JSON.stringify(st); no(st, DA(st, o), re, null, 'hazusu'); assert.equal(JSON.stringify(st), mae); };
  for (const [na, moto, l, z] of [['元T1', MS(BAN1), undefined, true], ['元なし', MS(''), undefined, false], ['元が未設定', MS(null), undefined, false], ['写し無し', undefined, undefined, false], ['写しが null', null, undefined, false], ['最後が壊れ', MS(BAN1), [null], false], ['最後の日付が壊れ', MS(BAN1), [SD(MS(BAN1), { date: 'x' })], false], ['もう外した', MS(BAN1), [SD(MS(''))], false], ['元の名前が空', MS(BAN1, { name: '' }), undefined, false]]) { const s = DS(moto, MS(BAN1), l); assert.equal(hazuseru(s.sales[0]), z, na); if (z) run(s, DA(s), 'hazusu'); else d(s, {}, NAI); }
  for (const v of [{}, null, 'x']) { const s = DS(MS(BAN1), MS(BAN1), v); assert.equal(hazuseru(s.sales[0]), false); d(s, { kazu: 9 }, YO); }
  const s = DS(MS(BAN1), MS(BAN1)); d(s, { id: 'nai', kazu: 9 }, YO); d(DS(MS(''), MS(BAN1)), { kazu: 1 }, KA); const k = structuredClone(s); k.sales[0].total = 1; d(k, { kazu: 9 }, YO);
});
// 領収書（定め＝docs/regi-2c3a.md）。額と税は手で出した数
const RY = (lines, total, tax, o, shop = MISE) => { const s = base(); s.sales.push({ ...UR(lines, total, tax, { genkin: total }, total, 0, shop), ...o }); return s; };
const RS = () => RY([CUT, COL, ABURA], 16500, 1500), RA = (s, o) => { const v = s.sales[0], k = v.ryoshu?.length ?? 0; return { id: v.id, kazu: k, nao: v.naoshi?.length ?? 0, atena: '石川 美咲', kei: '様', tadashi: '美容代', mae: k ? false : null, shop: v.shop, today: D, now: 970, ...o }; };
const dasu = (s, o) => run(s, RA(s, o), 'ryoshuDasu'), RK = (s, n = s.sales[0].ryoshu.length) => ryoshuKami(s.sales[0], n);
await t('領収書：紙に出す物と、会計が変わらない事', () => {
  const s = RS(), a = dasu(s, { atena: ' 株式会社 見本 ', kei: '御中', tadashi: '美容代・商品代として' });
  assert.deepEqual(RK(a), { ok: true, name: 'サンプルサロン', addr: MISE.addr, tel: MISE.tel, toroku: MISE.toroku, date: D, hakko: null, sai: false, atena: '株式会社 見本', kei: '御中', tadashi: '美容代・商品代', gaku: 16500, point: 0, kata: undefined, total: 16500, tax: 1500, pays: [['現金', 16500]], tarinai: null });
  const { ryoshu, ...hoka } = a.sales[0]; assert.deepEqual(hoka, s.sales[0]); assert.equal(ryoshu.length, 1); assert.equal(s.sales[0].ryoshu, undefined);
  const w = dasu(RY([CUT, COL, ABURA, LN('disc', '値引き', -1500)], 15000, 1363)); assert.deepEqual([RK(w).total, RK(w).tax], [15000, 1363]);
  assert.equal(RK(dasu(s, { today: D2 })).hakko, D2); assert.equal(RK(dasu(s, { atena: '  ' })).atena, ''); assert.match(RK(a, 2).msg, /^領収書を読めません。$/); assert.equal(RK(a, 0).ok, false);
});
await t('領収書：再発行の印', () => {
  const a = dasu(RS(), { mae: true }), sai = (s) => s.sales[0].ryoshu.map((_, i) => RK(s, i + 1).sai); assert.equal(a.sales[0].ryoshu[0].mae, null);
  assert.deepEqual(sai(dasu(a)), [false, false]); const b = dasu(a, { mae: true, today: D2 }); assert.deepEqual(sai(b), [false, true]); assert.equal(RK(b).hakko, D2);
  const c = dasu(b, { mae: false }); assert.deepEqual(sai(c), [false, true, true]); assert.equal(RK(c).hakko, D); assert.deepEqual(c.sales[0].ryoshu.slice(0, 2), b.sales[0].ryoshu);
});
await t('領収書：但し書き', () => {
  const h = (...l) => tadashiHajime({ lines: l }), fee = (kbn) => LN('fee', '料金', 3300, { kbn });
  assert.deepEqual([h(CUT), h(ABURA), h(CUT, COL, ABURA), h(fee('sejutsu'), ABURA), h(fee('shohin')), h(CUT, LN('disc', '値引き', -5500), ABURA), h({ ...CUT, price: 0 }, ABURA)], ['美容代', '商品代', '美容代・商品代', '美容代・商品代', '商品代', '美容代・商品代', '商品代']);
  const s = RS(); for (const [i, z] of [['美容代として', '美容代'], [' 美容代 として ', '美容代'], ['代として', '代'], ['あ'.repeat(40) + 'として', 'あ'.repeat(40)]]) assert.equal(RK(dasu(s, { tadashi: i })).tadashi, z, i);
});
await t('領収書：番号を外した後も、前の控えには番号が残り、次の1枚は番号なし', () => {
  const s = RS(); s.sales[0].shop = MS(BAN1); const a = dasu(s), b = run(a, { id: a.sales[0].id, kazu: 0, today: '2027-03-18', now: 700 }, 'hazusu'), c = dasu(b, { shop: MS('') }); assert.deepEqual([RK(b).toroku, RK(c, 1).toroku, RK(c).toroku], [BAN1, BAN1, '']);
});
await t('領収書：店を出し直した後も、前の控えはそのまま', () => {
  const s = DS(MS(null), MS(BAN1)); Object.assign(s.sales[0], { pays: { genkin: 16500, card: 0, qr: 0, point: 0 }, azukari: 20000, otsuri: 3500 });
  const a = dasu(s), b = run(a, DA(a), 'dashinaosu'); assert.deepEqual([RK(b).toroku, RK(b).tarinai], ['', 'toroku']); assert.equal(reshito(b.sales[0]).toroku, BAN1);
  no(b, RA(b), /^レシートが出し直されています。開き直して確かめてください。$/, null, 'ryoshuDasu'); const c = dasu(b, { shop: misesha(b.shop) }); assert.deepEqual([RK(c).toroku, RK(c).tarinai, RK(c, 1).toroku], [BAN1, null, '']);
  assert.equal(RK(dasu(RY([CUT], 5500, 500, {}, MS(BAN1, { addr: '', tel: ' ' })))).tarinai, 'mise');
});
await t('領収書：断りの文と順', () => {
  const s = RS(), d = (st, o, re) => { const mae = JSON.stringify(st); no(st, RA(st, o), re, null, 'ryoshuDasu'); assert.equal(JSON.stringify(st), mae); }, W = { shop: MISE, atena: 'あ'.repeat(41), tadashi: ' として ', kei: 'さん' };
  const YO = /^この会計は読めません。領収書は出していません。$/, HOKA = /^ほかの画面で領収書を出しています。開き直して確かめてください。$/, PO = /^領収書の額の設定を読めません。設定を確かめてください。$/, KO = /^領収書の控えを読めません。$/;
  d(s, { id: 'nai', kazu: 9 }, YO); { const k = RS(); k.sales[0].total = 1; d(k, { kazu: 9 }, YO); }
  const p = base(); p.sales.push(E24()); d(p, { kazu: 1 }, HOKA); d(p, { shop: null }, PO); assert.match(ryoshuDaseru(p.sales[0]).msg, PO);
  const z = RY([CUT, LN('disc', '値引き', -5500)], 0, 0, { azukari: null, otsuri: null }); d(z, {}, /^受け取ったお金が無いので、領収書は出せません。$/);
  d(s, { ...W, shop: MS('') }, /^レシートが出し直されています。/); d(s, W, /^宛名は40字までで入れてください。$/); d(s, { ...W, atena: '' }, /^但し書きを入れてください。$/); d(s, { kei: 'さん', tadashi: 'あ'.repeat(41) }, /^但し書きは40字までで入れてください。$/); d(s, { kei: 'さん' }, /^敬称を選んでください。$/);
  const a = dasu(s); d(a, { mae: null }, /^前の領収書を渡したか選んでください。$/); d(a, { kazu: 0 }, HOKA); assert.equal(ryoshuDaseru(a.sales[0]).ok, true);
  const h = a.sales[0].ryoshu[0]; for (const r of [{}, null, [null], [{ ...h, mae: true }], [h, h], [{ ...h, tadashi: '' }], [{ ...h, shop: null }], [{ ...h, date: 'x' }], [{ ...h, atena: 'あ'.repeat(41) }], [{ ...h, kei: '' }]]) { const k = RS(); k.sales[0].ryoshu = r; d(k, { kazu: Array.isArray(r) ? r.length : 0, mae: false }, KO); assert.equal(RK(k, 1).ok, false); }
});
await t('領収書：出す前の知らせの表', () => {
  const BJ = MS(BAN1), BN = MS(BAN1, { addr: '', tel: '' }), NJ = MS(''), MJ = MS(null);
  for (const [na, sha, ima, nai, noru] of [['未設定×番号と住所', MJ, BJ, 'toroku', true], ['未設定×番号だけ', MJ, BN, 'toroku', false], ['未設定×なし', MJ, NJ, 'toroku', false], ['未設定×未設定', MJ, MJ, 'toroku', false], ['番号だけ×番号と住所', BN, BJ, 'mise', true], ['番号だけ×番号だけ', BN, BN, 'mise', false], ['番号だけ×なし', BN, NJ, 'mise', false], ['番号だけ×未設定', BN, MJ, 'mise', false], ['番号と住所×なし', BJ, NJ, null, false], ['なし×番号と住所', NJ, BJ, null, false]]) {
    const s = DS(sha, ima); assert.deepEqual(ryoshuNai(s.sales[0], misesha(s.shop)), { nai, noru }, na);
    if (noru) assert.equal(reshito(run(s, DA(s), 'dashinaosu').sales[0]).tarinai, null, na + '（押せば載る）');
  }
});
// ポイントを使った会計の領収書（定め＝docs/regi-2c3c.md）
const PT = (point, o, lines = [CUT, COL, ABURA], total = 16500, tax = 1500) => RY(lines, total, tax, { pays: { genkin: 0, card: 0, qr: 0, point, ...o }, azukari: o?.genkin ? o.genkin : null, otsuri: o?.genkin ? 0 : null });
const KG = (s, n) => { const k = RK(s, n); assert.equal(k.ok, true, k.msg); return [k.gaku, k.point, k.total, k.tax]; };
await t('領収書：受け取った額と合計', () => {
  for (const [na, s, u, p] of [['500と現金', PT(500, { genkin: 16000 }), 16000, 500], ['1とカード', PT(1, { card: 16499 }), 16499, 1], ['16,499と現金1', PT(16499, { genkin: 1 }), 1, 16499]]) {
    assert.deepEqual(KG(dasu(s, { kata: 'uketori' })), [u, p, 16500, 1500], na); assert.deepEqual(KG(dasu(s, { kata: 'goukei' })), [16500, p, 16500, 1500], na);
  }
  assert.deepEqual(RK(dasu(PT(500, { genkin: 16000 }), { kata: 'uketori' })).pays, [['ポイント', 500], ['現金', 16000]]);
  assert.deepEqual(KG(dasu(PT(16500), { kata: 'goukei' })), [16500, 16500, 16500, 1500]);
  for (const kata of ['uketori', 'goukei', null, undefined]) { const a = dasu(RS(), { kata }); assert.deepEqual(KG(a), [16500, 0, 16500, 1500]); assert.equal('kata' in a.sales[0].ryoshu[0], false); }
  assert.equal(inshi(PT(10000, { genkin: 49999 }, [LN('fee', '料金', 59999, { kbn: 'sejutsu' })], 59999, 5454).sales[0]), false);
});
await t('領収書：額の決め方を替えても、前の紙は変わらない', () => {
  const s = PT(500, { genkin: 16000 }), a = dasu(s, { kata: 'goukei' }), b = dasu(a, { kata: 'uketori', mae: true });
  assert.deepEqual([KG(b, 1)[0], KG(b, 2)[0], RK(b, 2).sai], [16500, 16000, true]); assert.deepEqual({ ...b.sales[0], ryoshu: undefined }, { ...s.sales[0], ryoshu: undefined });
});
await t('領収書：ポイントの断りと、控えの壊れ', () => {
  const d = (st, o, re) => { const mae = JSON.stringify(st); no(st, RA(st, o), re, null, 'ryoshuDasu'); assert.equal(JSON.stringify(st), mae); }, YO = /^領収書の額の設定を読めません。設定を確かめてください。$/;
  const s = PT(500, { genkin: 16000 }); for (const kata of [null, undefined, '', 'x']) d(s, { kata }, YO);
  d(PT(16500), { kata: 'uketori' }, /^ポイントだけで払った会計です。受け取ったお金が無いので、領収書は出せません。合計の額で出す時は、設定の「お店」で変えてください。$/);
  const h = dasu(s, { kata: 'uketori' }).sales[0].ryoshu[0], KO = /^領収書の控えを読めません。$/;
  for (const [st, r] of [[s, { ...h, kata: undefined }], [s, { ...h, kata: 'x' }], [s, { ...h, kata: null }], [PT(16500), h], [RS(), h]]) { const k = structuredClone(st); k.sales[0].ryoshu = [r]; assert.equal(RK(k, 1).ok, false); d(k, { kata: 'goukei', mae: false }, KO); }
});
await t('領収書の額の設定', () => {
  assert.deepEqual([{}, { ryogaku: undefined }, { ryogaku: 'uketori' }, { ryogaku: 'goukei' }, { ryogaku: null }, { ryogaku: '' }, { ryogaku: 1 }].map(ryogakuOf), ['uketori', 'uketori', 'uketori', 'goukei', null, null, null]);
});

// レジ3a（定め＝docs/regi-3a.md）。会計を直す口はまだ画面に無いので、naosu を直に呼ぶ
const PY = (o) => ({ genkin: 0, card: 0, qr: 0, point: 0, ...o }), HI = '2027-03-19';
const NS = (lines, pays, azukari, shown, o) => { // 予約なしの会計を1つ終えた状態。水野（c）も居る
  const s = base(); s.bookings = []; s.staff.push({ id: 'c', name: '水野', start: 600, end: 1200, offDow: [] }); s.menus[0].price = 5500; s.menus.push({ id: 'sp', name: 'シャンプー', price: 5500, min: 0, kbn: 'shohin' });
  return run(s, uri({ bookingId: null, custId: null, lines, pays, azukari, shown, ...o }));
};
const KAT = (o) => M({ menuId: 'cut', ...o }), CASH = () => NS([KAT()], { genkin: 5500 }, 10000, 5500);
const NA = (st, o) => { const s = st.sales[0]; return { id: 'u1', kazu: s.naoshi?.length ?? 0, hitoId: 'a', wake: 'gaku', staffId: s.staffId, lines: s.lines.map((l, i) => ({ ban: i, price: l.price, qty: l.qty, staffId: l.staffId })), pays: PY(s.pays), azukari: s.azukari, shown: s.total, today: HI, now: 610, ...o }; };
const nao = (st, o) => { const k = structuredClone(st), v = naosu(k, NA(st, o)); assert.deepEqual(v, { ok: true }, v.msg); const j = JSON.parse(JSON.stringify(k)); assert.ok(kichin(j.sales[0])); assert.ok(naoshiOf(j.sales[0])); return j; }; // 保存して読み直した形で見る
const nn = (st, o, msg) => { const mae = JSON.stringify(st), v = naosu(st, NA(st, o)); assert.deepEqual([v.ok, v.msg], [false, msg]); assert.equal(JSON.stringify(st), mae); };
const YOM = 'この会計は読めません。直していません。', GYOU = '会計の行を確かめてください。', TAN = '担当を選んでください。', HOKA = 'ほかの画面で会計が直されています。開き直して確かめてください。', PAYM = '支払いの金額を確かめてください。', TOK = 'この端末の時計を確かめてください。';
const TU = (st) => tantouUri(st.sales[0]).staff;
await t('直す：現金→カード・跡に前の中身が残る・変えない欄', () => {
  const a = CASH(), b = nao(a, { pays: PY({ card: 5500 }), azukari: null }), s = b.sales[0], v = s.naoshi[0];
  assert.deepEqual([s.total, s.tax, s.pays, s.azukari, s.otsuri], [5500, 500, PY({ card: 5500 }), null, null]);
  assert.deepEqual([s.naoshi.length, v.date, v.time, v.hitoId, v.hitoName, v.wake, v.ryo], [1, '2027-03-19', 610, 'a', '青木', 'gaku', 0]);
  assert.deepEqual(Object.keys(v.mae).sort(), ['azukari', 'lines', 'otsuri', 'pays', 'staffId', 'staffName', 'tax', 'total']);
  assert.deepEqual([v.mae.staffId, v.mae.staffName, v.mae.total, v.mae.tax, v.mae.pays, v.mae.azukari, v.mae.otsuri], ['a', '青木', 5500, 500, PY({ genkin: 5500 }), 10000, 4500]); assert.deepEqual(v.mae.lines, a.sales[0].lines);
  for (const k of ['id', 'type', 'date', 'time', 'bookingId', 'custId', 'custName', 'waribiki', 'shop']) assert.deepEqual(s[k], a.sales[0][k], k);
  assert.equal(reshito(s).pays[0][0], 'カード');
});
await t('直す：割引を足す・個数を増やす・足した行の名前と区分', () => {
  const a = NS([M({ menuId: 'co' })], { card: 7700 }, null, 7700), b = nao(a, { lines: [{ ban: 0, price: 7700, qty: 1, staffId: 'a' }, { src: 'disc', name: ' ', kbn: 'sejutsu', price: -1100, qty: 1 }], pays: PY({ card: 6600 }), shown: 6600 }).sales[0];
  assert.deepEqual([b.total, b.tax, b.lines[1].name, b.lines[1].staffId], [6600, 600, '割引', null]);
  const c = NS([M({ menuId: 'sp' })], { card: 5500 }, null, 5500), d = nao(c, { lines: [{ ban: 0, price: 5500, qty: 2, staffId: 'a' }], pays: PY({ card: 11000 }), shown: 11000 }).sales[0]; assert.deepEqual([d.total, d.tax], [11000, 1000]);
  const e = nao(c, { lines: [{ ban: 0, price: 5500, qty: 1, staffId: 'a' }, { src: 'menu', menuId: 'ho', price: 3000, qty: 1, staffId: 'b' }, { src: 'fee', name: ' 指名料 ', kbn: 'sejutsu', price: 500, qty: 1, staffId: 'c' }], pays: PY({ card: 9000 }), shown: 9000 }).sales[0]; // 値段は窓の額（メニューは3,300）
  assert.deepEqual(e.lines.slice(1).map((l) => [l.src, l.menuId, l.kbn, l.name, l.price, l.staffName, l.rate]), [['menu', 'ho', 'shohin', 'ヘアオイル', 3000, '佐伯', 10], ['fee', null, 'sejutsu', '指名料', 500, '水野', 10]]); assert.deepEqual([e.total, e.tax], [9000, 818]);
});
await t('直す：担当を替える・外した人へ戻せる・主だけ替えても数は行のまま', () => {
  const a = NS([KAT({ staffId: 'b' })], { card: 5500 }, null, 5500, { staffId: 'b' }), mi = (id) => ({ staffId: id, lines: [{ ban: 0, price: 5500, qty: 1, staffId: id }] });
  const b = nao(a, mi('c')); assert.deepEqual([b.sales[0].total, b.sales[0].tax, b.sales[0].staffName, TU(b)], [5500, 500, '水野', { c: 5500 }]);
  b.staff[1].del = true; b.staff[1].name = '名前替え'; const c = nao(b, mi('b')); assert.deepEqual([TU(c), c.sales[0].staffName, c.sales[0].lines[0].staffName], [{ b: 5500 }, '佐伯', '佐伯']);
  a.staff[1].name = '新しい名'; assert.equal(nao(a, { staffId: 'c' }).sales[0].lines[0].staffName, '佐伯'); a.staff[1].name = '佐伯'; // 今いる人でも、会計に居た人の名前は写しのまま
  const d = nao(a, { staffId: 'c' }); assert.deepEqual([d.sales[0].staffName, TU(d)], ['水野', { b: 5500 }]);
  a.staff[2].del = true; nn(a, { staffId: 'c' }, TAN); nn(a, { lines: [{ ban: 0, price: 5500, qty: 1, staffId: 'c' }] }, TAN); // 居なかった外した人は選べない
});
await t('直す：売上は会計した日のまま変わる', () => {
  const b = nao(CASH(), { lines: [{ ban: 0, price: 4400, qty: 1, staffId: 'a' }], pays: PY({ genkin: 4400 }), azukari: 5000, shown: 4400 });
  assert.deepEqual([daySales(b, D).total, daySales(b, D).count, daySales(b, HI).count, b.sales[0].otsuri], [4400, 1, 0, 600]);
});
await t('直す：現金→カード→現金で初めと同じ額・跡は2件', () => {
  const a = CASH(), b = nao(a, { pays: PY({ card: 5500 }), azukari: null }), c = nao(b, { pays: PY({ genkin: 5500 }), azukari: 10000 }), s = c.sales[0];
  assert.deepEqual({ ...s, naoshi: undefined }, { ...a.sales[0], naoshi: undefined }); assert.deepEqual(s.naoshi.map((v) => [v.mae.pays.genkin, v.mae.pays.card, v.mae.otsuri]), [[5500, 0, 4500], [0, 5500, null]]);
});
await t('直す：消したメニューの2個を、1個ずつ別の担当に分ける', () => {
  const a = NS([M({ menuId: 'sp', qty: 2, staffId: 'b' })], { card: 11000 }, null, 11000, { staffId: 'b' }); a.menus.find((m) => m.id === 'sp').del = true;
  const b = nao(a, { lines: ['b', 'c'].map((q) => ({ ban: 0, price: 5500, qty: 1, staffId: q })) }), s = b.sales[0];
  assert.deepEqual([s.total, TU(b)], [11000, { b: 5500, c: 5500 }]); assert.deepEqual(s.lines.map((l) => [l.name, l.kbn, l.menuId]), [['シャンプー', 'shohin', 'sp'], ['シャンプー', 'shohin', 'sp']]);
  nn(a, { lines: [{ src: 'menu', menuId: 'sp', price: 5500, qty: 2, staffId: 'b' }] }, '消したメニューです。選び直してください。');
});
await t('直す：断りの文と、断る順', () => {
  const s = CASH(), l = { ban: 0, price: 5500, qty: 1, staffId: 'a' };
  nn(s, { id: 'x' }, YOM); nn(s, { kazu: 1 }, HOKA); nn(s, { kazu: undefined }, HOKA);
  for (const o of [{ today: 'x' }, { now: null }, { now: 1440 }]) nn(s, o, TOK);
  for (const hitoId of [null, undefined, 'x']) nn(s, { hitoId }, '直した人を選んでください。'); const k = CASH(); k.staff[1].del = true; nn(k, { hitoId: 'b' }, '直した人を選んでください。');
  for (const wake of [undefined, null, 'x']) nn(s, { wake }, '直す訳を選んでください。');
  for (const lines of [null, 'x', [], [null], [{ ...l, ban: 1 }], [{ ...l, ban: -1 }], [{ ...l, ban: '0' }], [{ ...l, ban: null }], [{ ...l, ban: 0.5 }], [{ ...l, src: 'menu' }], [{ ...l, ban: undefined }], [{ ...l, ban: undefined, src: 'bk' }], [{ ...l, qty: 0 }], [{ ...l, qty: 100 }], [{ ...l, qty: '1' }], [l, { src: 'fee', name: 'x', kbn: 'sejutsu', price: 1, qty: 2, staffId: 'a' }], Array(51).fill(l)]) nn(s, { lines }, GYOU);
  nn(s, { lines: [l, { src: 'menu', menuId: 'old', price: 100, qty: 1, staffId: 'a' }] }, '消したメニューです。選び直してください。'); nn(s, { lines: [l, { src: 'fee', name: 'あ'.repeat(31), kbn: 'sejutsu', price: 1, qty: 1, staffId: 'a' }] }, '名前は30字までで入れてください。');
  for (const id of [null, undefined, 'x']) { nn(s, { staffId: id }, TAN); nn(s, { lines: [{ ...l, staffId: id }] }, TAN); }
  for (const price of [null, '5500', -1, 1.5, 10000000]) nn(s, { lines: [{ ...l, price }] }, '金額を確かめてください。');
  nn(s, { lines: [l, { src: 'disc', name: '', kbn: 'sejutsu', price: -5501, qty: 1 }] }, '割引が、施術の金額より大きくなっています。');
  for (const pays of [null, undefined, 5500, {}, { genkin: 5500 }, { ...PY({ genkin: 5500 }), gift: 0 }, PY({ genkin: '5500' })]) nn(s, { pays }, PAYM);
  nn(s, { pays: PY({ genkin: 5499 }) }, '支払いの合計が、会計の合計と合いません。'); nn(s, { azukari: 5499 }, 'お預かりを、現金の金額以上で入れてください。'); nn(s, { pays: PY({ card: 5500 }) }, '現金が無い会計に、お預かりは入れられません。');
  nn(s, { shown: 5499, azukari: 6000 }, '金額が変わりました。もう一度確かめてください。');
  nn(s, {}, '変わった所がありません。'); nn(s, { pays: { point: 0, qr: 0, card: 0, genkin: 5500 } }, '変わった所がありません。'); // 欄の並びの違いは数えない
  const b = nao(s, { azukari: 6000 }); nn(b, { kazu: 0, azukari: 7000 }, HOKA); // 二重押し・2つの窓
  nn(s, { kazu: 9, today: 'x', hitoId: 'x', wake: 'x', lines: null }, HOKA); nn(s, { today: 'x', hitoId: 'x', wake: 'x', lines: null }, TOK); nn(s, { hitoId: 'x', wake: 'x', lines: null }, '直した人を選んでください。'); nn(s, { wake: 'x', lines: null }, '直す訳を選んでください。');
});
await t('直す：控えが壊れた会計は直せない・跡を先に見る', () => {
  const HK = '領収書の控えを読めません。直していません。', s = dasu(RS());
  for (const v of [null, 'x', [null], [{ ...s.sales[0].ryoshu[0], kei: 'x' }]]) { const k = CASH(); k.sales[0].ryoshu = v; nn(k, { azukari: 6000, kazu: 9 }, HK); const y = nao(s, { staffId: 'b' }); y.sales[0].ryoshu = v; y.sales[0].naoshi[0].mae = {}; nn(y, { staffId: 'a' }, '直した跡を読めません。直していません。'); }
});
await t('直す：壊れた跡は、売上を止めず、直しと押し直しを止める', () => {
  const s = nao(CASH(), { pays: PY({ card: 5500 }), azukari: null }), osu = uri({ bookingId: null, custId: null, lines: [KAT()], pays: { genkin: 5500 }, azukari: 10000 });
  const kowa = (f) => { const k = structuredClone(s); f(k.sales[0].naoshi[0], k.sales[0]); assert.equal(naoshiOf(k.sales[0]), null); assert.deepEqual([daySales(k, D).ok, daySales(k, D).total], [true, 5500]); nn(k, { azukari: null, kazu: 1 }, '直した跡を読めません。直していません。'); const m = JSON.stringify(k), v = finishSale(k, osu); assert.deepEqual([v.ok, v.msg], [false, 'この会計は、もう違う中身で終わっています。']); assert.equal(JSON.stringify(k), m); };
  for (const mae of [{}, null, undefined, 'x', []]) kowa((v) => { v.mae = mae; });
  for (const k of ['staffId', 'staffName', 'lines', 'total', 'tax', 'pays', 'azukari', 'otsuri']) kowa((v) => { delete v.mae[k]; });
  kowa((v) => { v.mae.staffName = 5; }); kowa((v) => { v.mae.total = 5499; }); kowa((v) => { v.mae.lines[0].staffName = ' '; });
  for (const [k, v] of [['date', 'x'], ['time', 1440], ['hitoId', ''], ['hitoName', 5], ['wake', 'x'], ['ryo', 1], ['ryo', -1], ['ryo', null]]) kowa((w) => { w[k] = v; });
  for (const v of [null, [], {}, 'x', [null]]) kowa((_, x) => { x.naoshi = v; });
});
await t('直す：直した後に元の押し直しが来ても、2件にならない', () => {
  const s = nao(nao(CASH(), { pays: PY({ card: 5500 }), azukari: null }), { staffId: 'b' }), osu = uri({ bookingId: null, custId: null, lines: [KAT()], pays: { genkin: 5500 }, azukari: 10000 }), m = JSON.stringify(s);
  assert.deepEqual(finishSale(s, osu), { ok: true, dup: true }); assert.equal(JSON.stringify(s), m); no(s, { ...osu, azukari: 6000 }, /もう違う中身/); no(s, { ...osu, staffId: 'b', pays: { card: 5500 }, azukari: null }, /もう違う中身/);
});
await t('直す：読めない会計や跡を自分で書かない', () => {
  const o = { azukari: 6000 }, w = (f, x, msg) => { const k = CASH(); f(k, k.sales[0]); nn(k, x, msg); assert.deepEqual([daySales(k, D).ok, daySales(k, D).total], [true, 5500]); };
  w((k, s) => { delete s.staffName; }, o, YOM); w((k, s) => { delete s.staffName; }, { ...o, kazu: 9 }, YOM); w((k, s) => { s.lines[0].staffName = ''; }, o, YOM);
  for (const name of ['', undefined, 5]) { w((k) => { k.staff[1].name = name; }, { staffId: 'b' }, YOM); w((k) => { k.staff[1].name = name; }, { lines: [{ ban: 0, price: 5500, qty: 1, staffId: 'b' }] }, YOM); w((k) => { k.staff[1].name = name; }, { ...o, hitoId: 'b' }, YOM); }
  w((k) => { delete k.menus[1].name; }, { lines: [{ ban: 0, price: 5500, qty: 1, staffId: 'a' }, { src: 'menu', menuId: 'co', price: 1, qty: 1, staffId: 'a' }], pays: PY({ card: 5501 }), azukari: null, shown: 5501 }, YOM);
  w(() => {}, { ...o, today: undefined, now: undefined }, TOK);
});

// レジ3a2（定め＝docs/regi-3a2.md）
const GY = (st) => st.sales[0].lines.map((l, i) => ({ ban: i, price: l.price, qty: l.qty, staffId: l.staffId })), CU = [{ ban: 0, price: 5500, qty: 1, staffId: 'a' }], KIJI = (st) => st.sales[0].ryoshu.map((_, i) => JSON.stringify(RK(st, i + 1)));
await t('渡した紙：ポイントを外し、行を減らしても、前の紙は1字も変わらない', () => {
  const a = dasu(PT(500, { genkin: 16000 }), { kata: 'uketori' }), k1 = KIJI(a); assert.deepEqual(KG(a, 1), [16000, 500, 16500, 1500]);
  const b = nao(a, { pays: PY({ genkin: 16500 }), azukari: 16500 }); assert.deepEqual([KIJI(b), b.sales[0].naoshi[0].ryo, ryoshuMae(b.sales[0]).maeGaku, b.sales[0].total], [k1, 1, 16000, 16500]);
  const c = dasu(b, { mae: true }), k2 = KIJI(c); assert.deepEqual([k2[0], KG(c, 2), 'kata' in c.sales[0].ryoshu[1], RK(c, 2).sai], [k1[0], [16500, 0, 16500, 1500], false, true]);
  const d = nao(c, { lines: CU, pays: PY({ genkin: 5500 }), azukari: 5500, shown: 5500 }); assert.deepEqual([KIJI(d), d.sales[0].naoshi.map((v) => v.ryo), ryoshuMae(d.sales[0]).maeGaku], [k2, [1, 2], 16500]);
  const e = dasu(d, { mae: true }); assert.deepEqual([KIJI(e).slice(0, 2), KG(e, 3), RK(e, 1).pays, RK(e, 3).pays], [k2, [5500, 0, 5500, 500], [['ポイント', 500], ['現金', 16000]], [['現金', 5500]]]);
});
await t('渡した紙：ポイントなし→あり・続けて2回直す・担当だけ', () => {
  const a = dasu(PT(0, { genkin: 16500 })), k = KIJI(a), b = nao(a, { pays: PY({ genkin: 16000, point: 500 }), azukari: 16000 }); assert.deepEqual([KIJI(b), KG(b, 1)], [k, [16500, 0, 16500, 1500]]); assert.deepEqual(KG(dasu(b, { kata: 'uketori' }), 2), [16000, 500, 16500, 1500]);
  const c = nao(b, { lines: CU, pays: PY({ card: 5500 }), azukari: null, shown: 5500 }); assert.deepEqual([KIJI(c), c.sales[0].naoshi.map((v) => v.ryo), ryoshuMae(c.sales[0]).maeGaku], [k, [1, 1], 16500]);
  const d = nao(a, { staffId: 'b' }); assert.deepEqual([KIJI(d), ryoshuMae(d.sales[0]).maeGaku, ryoshuGaku(d.sales[0])], [k, 16500, 16500]);
  const e = dasu(nao(PT(0, { genkin: 16500 }), { lines: CU, pays: PY({ card: 5500 }), azukari: null, shown: 5500 })); assert.deepEqual([e.sales[0].naoshi[0].ryo, KG(e, 1)], [0, [5500, 0, 5500, 500]]); // 直した後に初めて出した紙は、今の会計
});
await t('渡した紙：全部ポイント・0円に直しても前の紙は残り、新しい1枚だけ断る', () => {
  const a = dasu(PT(500, { genkin: 16000 }), { kata: 'uketori' }), k = KIJI(a);
  const b = nao(a, { pays: PY({ point: 16500 }), azukari: null }); assert.deepEqual(KIJI(b), k); no(b, RA(b, { kata: 'uketori' }), /^ポイントだけで払った会計です。/, null, 'ryoshuDasu');
  const c = nao(a, { lines: [{ ban: 0, price: 0, qty: 1, staffId: 'a' }], pays: PY(), azukari: null, shown: 0 }); assert.deepEqual(KIJI(c), k); no(c, RA(c), /^受け取ったお金が無いので、領収書は出せません。$/, null, 'ryoshuDasu');
});
await t('渡した紙：壊れた跡なら今の額で代えない・レシートと売上は止めない', () => {
  const s = nao(dasu(PT(500, { genkin: 16000 }), { kata: 'uketori' }), { pays: PY({ genkin: 16500 }), azukari: 16500 }), KO = /^領収書の控えを読めません。$/;
  for (const f of [(v) => { v.mae = {}; }, (v) => { delete v.mae.azukari; }, (v) => { v.ryo = 2; }, (v, x) => { x.naoshi = []; }, (v, x) => { x.naoshi.push({ ...v, ryo: 0 }); }, (v) => { v.ryo = 0; }, (v, x) => { delete x.naoshi; }]) { const k = structuredClone(s); f(k.sales[0].naoshi[0], k.sales[0]); assert.deepEqual([RK(k, 1).ok, ryoshuDaseru(k.sales[0], 'uketori').msg, daySales(k, D).total, reshito(k.sales[0]).ok], [false, '領収書の控えを読めません。', 16500, true]); no(k, RA(k, { kazu: 9, nao: 9 }), KO, null, 'ryoshuDasu'); }
});
await t('渡した紙：窓を開いた後に会計が直されていたら断る', () => {
  const HO = /^ほかの画面で会計が直されています。開き直して確かめてください。$/, s = RS(), b = nao(s, { staffId: 'b' });
  no(b, RA(b, { nao: 0 }), HO, null, 'ryoshuDasu'); for (const v of [undefined, null, '0', 1]) no(s, RA(s, { nao: v }), HO, null, 'ryoshuDasu');
  no(s, RA(s, { kazu: 1, nao: 9 }), /^ほかの画面で領収書を出しています。/, null, 'ryoshuDasu'); no(b, RA(b, { nao: 0, kei: 'x', tadashi: '' }), HO, null, 'ryoshuDasu'); run(b, RA(b), 'ryoshuDasu');
});
await t('渡した紙：但し書きの初めの字', () => {
  const T = (st) => ryoshuMae(st.sales[0]).tadashi, a = NS([KAT()], { card: 5500 }, null, 5500); assert.deepEqual([T(a), ryoshuMae(a.sales[0]).maeGaku], ['美容代', null]);
  const OIL = { src: 'menu', menuId: 'ho', price: 5500, qty: 1, staffId: 'a' }, b = nao(dasu(a), { lines: [OIL] }); assert.equal(T(b), '商品代');
  const h = dasu(NS([M({ qty: 2 })], { card: 6600 }, null, 6600), { tadashi: 'ヘアオイル代' }), g = GY(h)[0]; assert.equal(T(h), 'ヘアオイル代');
  const hoka = [{ pays: PY({ qr: 6600 }) }, { lines: [g, { src: 'menu', menuId: 'sp', price: 0, qty: 1, staffId: 'a' }] }, { staffId: 'b' }, { lines: [{ ...g, price: 1000 }], pays: PY({ card: 2000 }), shown: 2000 }, { lines: [{ ...g, qty: 1 }], pays: PY({ card: 3300 }), shown: 3300 }, { lines: ['a', 'b'].map((q) => ({ ...g, qty: 1, staffId: q })) }, { lines: [g, { src: 'disc', name: '', kbn: 'shohin', price: -600, qty: 1 }], pays: PY({ card: 6000 }), shown: 6000 }];
  for (const o of hoka) assert.equal(T(nao(h, o)), 'ヘアオイル代', JSON.stringify(o));
  assert.equal(T(nao(h, { lines: [g, { src: 'menu', menuId: 'sp', price: 5500, qty: 1, staffId: 'a' }], pays: PY({ card: 12100 }), shown: 12100 })), '商品代');
});
await t('渡した紙：印紙の知らせは、見せている紙の会計の額', () => {
  const s = nao(dasu(PT(0, { genkin: 50000 }, [LN('fee', '料金', 50000)], 50000, 4545)), { lines: [{ ban: 0, price: 40000, qty: 1, staffId: 'a' }], pays: PY({ genkin: 40000 }), azukari: 40000, shown: 40000 }).sales[0]; assert.deepEqual([inshi(toki(s, 0)), inshi(s)], [true, false]);
});
// レジ3b1（定め＝docs/regi-3b1.md）。日ごとの一覧
await t('日ごとの一覧：その日だけ・時刻の早い順・読めない会計は末に残る・日にちを読めない数', () => {
  const s0 = CASH().sales[0], K = (id, date, time, o) => ({ ...structuredClone(s0), id, date, time, ...o }), F = (st, d) => { const r = hiNoKaikei(st, d); return [r.gyo.map((g) => g.s.id + (g.yomeru ? '' : '×')).join(), r.fumei]; };
  const st = { sales: [K('a', '2027-03-10', 660), K('b', '2027-03-10', 600), K('c', '2027-03-11', 600), K('d', '2027-03-10', 660)] };
  assert.deepEqual(F(st, '2027-03-10'), ['b,a,d', 0]); assert.deepEqual(F(st, '2027-03-12'), ['', 0]);
  st.sales.unshift(K('w', '2027-03-10', 1, { total: 3300 }), K('n', '2027-03-10', 2, { staffName: '' }));
  assert.deepEqual(F(st, '2027-03-10'), ['b,a,d,w×,n×', 0]); assert.deepEqual(F(st, '2027-03-11'), ['c', 0]);
  st.sales.push(K('z', null, 600), null, K('y', '2027-02-30', 600));
  for (const d of ['2027-03-10', '2027-03-11', '2027-03-12', '2027-02-30']) assert.equal(F(st, d)[1], 3);
  assert.equal(F(st, '2027-02-30')[0], ''); const mae = JSON.stringify(st); hiNoKaikei(st, '2027-03-10'); assert.equal(JSON.stringify(st), mae);
});
{ // 3b1k 直した所を字にする（定め＝docs/regi-3b1k.md）。佐伯 s・水野 m・田中 t
const KS = [['s', '佐伯'], ['m', '水野'], ['t', '田中']].map(([id, name]) => ({ id, name })), KM = [['cut', 'カット', 'sejutsu'], ['col', 'カラー', 'sejutsu'], ['oil', 'オイル', 'shohin']].map(([id, name, kbn]) => ({ id, name, kbn, price: 5500 }));
const KL = (src, name, price, staffId = 's', o) => { const m = KM.find((v) => src !== 'fee' && v.name === name), d = src === 'disc'; return { src, menuId: m?.id ?? null, kbn: m?.kbn ?? 'sejutsu', name, price, qty: 1, staffId: d ? null : staffId, staffName: d ? null : KS.find((v) => v.id === staffId).name, rate: 10, ...o }; };
const KAI = (lines, main = 's', waribiki = 'wakeru', pays) => { const total = goukei(lines).total; return { id: 'x', type: 'uri', date: '2027-03-16', time: 600, custName: '田辺 由佳', bookingId: null, custId: null, shop: null, staffId: main, staffName: KS.find((v) => v.id === main).name, waribiki, lines, total, tax: Math.floor(total * 10 / 110), pays: { genkin: 0, card: total, qr: 0, point: 0, ...pays }, azukari: null, otsuri: null }; };
const knao = (s0, { main = s0.staffId, lines = s0.lines.map((_, i) => KB(s0, i)), pays, azukari = null, ...o } = {}) => { // 本物の naosu で直す
  const st = { sales: [structuredClone(s0)], staff: KS, menus: KM }, total = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const r = naosu(st, { id: 'x', kazu: s0.naoshi?.length ?? 0, hitoId: 's', wake: 'gaku', staffId: main, lines, pays: pays ?? { genkin: 0, card: total, qr: 0, point: 0 }, azukari, shown: total, today: '2027-03-17', now: 1100, ...o }); return r.ok ? st.sales[0] : r; };
const KB = (s, ban, o) => ({ ban, price: s.lines[ban].price, qty: s.lines[ban].qty, staffId: s.lines[ban].staffId, ...o }), kji = (l) => l.map((c) => c.mae !== null && c.ato !== null ? `${c.na} ${c.mae} → ${c.ato}` : [c.na, c.mae ?? c.ato].filter((v) => v !== null).join(' '));
const KT = (s, o, ...kitai) => { const b = knao(s, o); assert.ok(b.naoshi, b.msg); const mae = JSON.stringify([s, b]); assert.deepEqual(kji(kawari(s, b)), kitai); assert.equal(JSON.stringify([s, b]), mae); };
const M = { staffId: 'm' }, WA = (name, price, kbn = 'sejutsu') => ({ src: 'disc', kbn, name, price, qty: 1 }), cc = () => KAI([KL('menu', 'カット', 5500), KL('menu', 'カラー', 7700)]);
await t('3b1k 支払い・お預かり・並び・名前の写し', () => {
  const g = KAI([KL('menu', 'カット', 5500)], 's', 'wakeru', { genkin: 5500, card: 0 }); Object.assign(g, { azukari: 10000, otsuri: 4500 });
  KT(g, {}, '支払い 現金 → カード'); KT(g, { pays: { genkin: 5000, card: 0, qr: 0, point: 500 }, azukari: 10000 }, '支払い 現金 → 現金 ¥5,000＋ポイント ¥500');
  KT(g, { pays: g.pays, azukari: 6000 }, 'お預かり ¥10,000 → ¥6,000'); KT(cc(), { lines: [KB(cc(), 1), KB(cc(), 0)] }, '行の並び');
  assert.deepEqual(kawari(g, { ...g, staffName: '佐伯 花' }), [{ na: '名前の写し', mae: null, ato: null }]);
  KT(g, { lines: [KB(g, 0), WA('割引', -5500)], pays: { genkin: 0, card: 0, qr: 0, point: 0 } }, '金額 ¥5,500 → ¥0', '足した行 割引（施術） −¥5,500', '支払い 現金 → なし');
});
await t('3b1k 額・個数・割引', () => {
  const o = KAI([KL('menu', 'カラー', 7700)]), z = KAI([KL('menu', 'オイル', 5500, 's', { qty: 2 })]);
  KT(o, { lines: [KB(o, 0, { price: 6600 })] }, '金額 ¥7,700 → ¥6,600'); KT(o, { lines: [KB(o, 0), WA('', -1100)] }, '金額 ¥7,700 → ¥6,600', '足した行 割引（施術） −¥1,100');
  KT({ ...o, waribiki: 'mise' }, { lines: [KB(o, 0), WA('', -1100)] }, '金額 ¥7,700 → ¥6,600', '足した行 割引（施術） −¥1,100', 'お店の売上 ¥0 → −¥1,100');
  KT(cc(), { lines: [KB(cc(), 0, { price: 5000 }), KB(cc(), 1, { price: 8200 })] }, 'カット ¥5,500 → ¥5,000', 'カラー ¥7,700 → ¥8,200');
  KT(z, { lines: [KB(z, 0, { price: 5000 })] }, '金額 ¥11,000 → ¥10,000', 'オイル 1個 ¥5,500 → ¥5,000'); KT(z, { lines: [KB(z, 0, { qty: 1 })] }, '金額 ¥11,000 → ¥5,500', 'オイル 2個 → 1個');
  KT(cc(), { lines: [KB(cc(), 0), { src: 'menu', menuId: 'oil', price: 5500, qty: 2, staffId: 's' }] }, '金額 ¥13,200 → ¥16,500', '外した行 カラー ¥7,700', '足した行 オイル（商品）×2 ¥11,000');
});
await t('3b1k 担当と売上の行き先', () => {
  const c = cc(), z = KAI([KL('menu', 'オイル', 5500, 's', { qty: 2 })]), l2 = [KB(c, 0, M), KB(c, 1, M)], f = KAI([KL('fee', '追加料金', 3000), KL('fee', '追加料金', 1000)]), w = KAI([KL('bk', 'カット', 5500), KL('menu', 'カット', 5500)]);
  const u = ['佐伯の売上 ¥13,200 → ¥7,700', '水野の売上 ¥0 → ¥5,500'];
  KT(c, { main: 'm', lines: l2 }, '担当 佐伯 → 水野'); KT(c, { main: 'm' }, '会計の担当 佐伯 → 水野'); KT(c, { lines: [l2[0], KB(c, 1)] }, 'カットの担当 佐伯 → 水野', ...u);
  KT(c, { main: 'm', lines: [l2[0], KB(c, 1)] }, '会計の担当 佐伯 → 水野', 'カットの担当 佐伯 → 水野', ...u); KT(c, { main: 'm', lines: [...l2, WA('割引', -1100)] }, '金額 ¥13,200 → ¥12,100', '担当 佐伯 → 水野', '足した行 割引（施術） −¥1,100');
  KT(w, { main: 'm', lines: [KB(w, 0, M), KB(w, 1, M)] }, '担当 佐伯 → 水野');
  KT(w, { main: 'm', lines: [KB(w, 0, M), KB(w, 1)] }, '会計の担当 佐伯 → 水野', '外した行 カット ¥5,500（担当 佐伯）', '足した行 カット ¥5,500（担当 水野）', '佐伯の売上 ¥11,000 → ¥5,500', '水野の売上 ¥0 → ¥5,500');
  KT(w, { lines: [{ src: 'menu', menuId: 'cut', price: 5500, qty: 1, staffId: 's' }, KB(w, 1)] }, 'メニューの選び直し');
  KT(z, { lines: [KB(z, 0, { qty: 1 }), KB(z, 0, { qty: 1, ...M })] }, 'オイル 2個 → 1個', '足した行 オイル（商品） ¥5,500（担当 水野）', '佐伯の売上 ¥11,000 → ¥5,500', '水野の売上 ¥0 → ¥5,500');
  KT(f, { lines: [KB(f, 0, M), KB(f, 1)] }, '外した行 追加料金（施術） ¥3,000', '足した行 追加料金（施術） ¥3,000（担当 水野）', '佐伯の売上 ¥4,000 → ¥1,000', '水野の売上 ¥0 → ¥3,000');
  KT(f, { lines: [KB(f, 0), KB(f, 1, M)] }, '外した行 追加料金（施術） ¥1,000', '足した行 追加料金（施術） ¥1,000（担当 水野）', '佐伯の売上 ¥4,000 → ¥3,000', '水野の売上 ¥0 → ¥1,000');
});
await t('3b1k 区分と割引の名前', () => {
  const f1 = KAI([KL('fee', '指名料', 500)]), F = (name, price, kbn) => ({ src: 'fee', kbn, name, price, qty: 1, staffId: 's' }), f = KAI([KL('fee', '追加料金', 3000), KL('fee', '追加料金', 1000)]), h = [KL('menu', 'カット', 5500), KL('menu', 'オイル', 5500)], d = KAI([...h, KL('disc', '割引', -500)]), d2 = KAI([...h, KL('disc', '割引', -500), KL('disc', '紹介割引', -500)]);
  KT(f1, { lines: [F('指名料', 500, 'shohin')] }, '指名料の種類 施術 → 商品'); KT(f, { lines: [F('追加料金', 3000, 'shohin'), KB(f, 1)] }, '外した行 追加料金（施術） ¥3,000', '足した行 追加料金（商品） ¥3,000');
  KT(d, { lines: [KB(d, 0), KB(d, 1), WA('割引', -500, 'shohin')] }, '割引の種類 施術 → 商品'); KT(d, { lines: [KB(d, 0), KB(d, 1), WA('紹介割引', -500)] }, '外した行 割引（施術） −¥500', '足した行 紹介割引（施術） −¥500');
  KT(d2, { lines: [KB(d2, 0), KB(d2, 1), KB(d2, 2), WA('紹介割引', -500, 'shohin')] }, '紹介割引の種類 施術 → 商品');
});
await t('3b1k 違う直しは、字も違う（乱数）', () => {
  let seed = 7; const R = (n) => (seed = (seed * 48271) % 2147483647) % n, P = (a) => a[R(a.length)], who = ['s', 'm', 't'], K = ['sejutsu', 'shohin'];
  const gyo = () => { const k = P(['menu', 'menu', 'bk', 'fee', 'disc']), w = P(who); return k === 'fee' ? KL(k, P(['追加料金', '指名料']), P([1000, 3000]), w, { kbn: P(K) }) : k === 'disc' ? KL(k, P(['割引', '紹介割引']), P([-500, -1100]), w, { kbn: P(K) }) : k === 'bk' ? KL(k, 'カット', 5500, w) : KL(k, P(['カット', 'カラー', 'オイル']), P([5500, 3000]), w, { qty: P([1, 1, 2]) }); };
  const naka = (s) => { const u = tantouUri(s); return JSON.stringify([s.total, s.staffId, s.pays, Object.entries(u.staff).filter((e) => e[1]).sort(), u.mise, s.lines.map((l) => [l.name, l.kbn, l.price, l.qty, l.staffId].join()).sort()]); };
  let kazu = 0;
  for (let i = 0; i < 160; i++) {
    const hito = R(2) ? P(who) : null, ls = [KL('menu', 'カット', 5500, hito ?? P(who)), ...Array.from({ length: R(4) }, gyo)].map((l) => hito && l.src !== 'disc' ? { ...l, staffId: hito, staffName: KS.find((v) => v.id === hito).name } : l), s = KAI(ls, hito ?? P(who), P(['wakeru', 'tantou', 'mise'])), mita = new Map();
    if (!kichin(s) || !tantouUri(s).ok) continue;
    for (let u = 0; u < 90; u++) {
      let l = s.lines.map((_, j) => KB(s, j)), main = s.staffId;
      for (let n = 1 + R(3); n > 0; n--) { const op = R(8), j = R(l.length || 1); if (op < 2 && l[j]) l[j] = { ...l[j], staffId: P(who) }; else if (op === 2) main = P(who); else if (op === 3) l.splice(j, 1); else if (op === 4) { const g = gyo(); l.push({ src: g.src === 'bk' ? 'menu' : g.src, menuId: g.menuId, kbn: g.kbn, name: g.name, price: g.price, qty: g.qty, staffId: P(who) }); } else if (op === 5 && l[j]?.ban !== undefined && s.lines[l[j].ban].src !== 'menu' && s.lines[l[j].ban].src !== 'bk') { const g = s.lines[l[j].ban]; l[j] = { src: g.src, kbn: P(K), name: g.name, price: g.price, qty: 1, staffId: g.staffId }; } else if (op === 6 && l[j]) l[j] = { ...l[j], price: l[j].price + P([100, -100]) }; else if (op === 7) { main = P(who); l = l.map((v) => ({ ...v, staffId: main })); } }
      const total = l.reduce((n, v) => n + v.price * v.qty, 0), q = R(4) || total < 1000 ? null : { genkin: 0, card: total - 500, qr: 0, point: 500 }, b = knao(s, { main, lines: l, ...(q && { pays: q }) });
      if (!b.naoshi) continue;
      const k = kawari(s, b), j = kji(k).join(' / '), v = naka(b); kazu++; assert.ok(k.length && j);
      const soto = k.filter((c) => c.na === '外した行').map((c) => c.mae); assert.ok(!k.some((c) => c.na === '足した行' && soto.includes(c.ato)), j); // 同じ字の行を外して足したと言わない
      if (mita.has(j)) assert.equal(v, mita.get(j), j); else mita.set(j, v);
    }
  }
  assert.ok(kazu > 5000, String(kazu));
});
await t('3b1t 直した跡の一覧', () => {
  const g = KAI([KL('menu', 'カット', 5500)], 's', 'wakeru', { genkin: 5500, card: 0 }); Object.assign(g, { azukari: 5500, otsuri: 0 });
  const b = knao(knao(g), { pays: g.pays, azukari: 5500 }), A = (...sales) => { const st = { sales }, mae = JSON.stringify(st), r = atoIchiran(st); assert.equal(JSON.stringify(st), mae); return [r.ken.map((v) => v.s.id + ' ' + kji(v.kawari)), r.koware]; };
  assert.deepEqual(A(b), [['x 支払い カード → 現金', 'x 支払い 現金 → カード'], 0]); assert.equal(atoIchiran({ sales: [b] }).ken[0].n, b.naoshi[1]);
  const y = { ...knao(g), id: 'y' }, z = { ...knao(g, { today: '2027-03-18', now: 5 }), id: 'z' }, w = { ...knao(g, { now: 1101 }), id: 'w' };
  assert.deepEqual(A(z, b, w, y)[0].map((v) => v[0]).join(''), 'zwyxx'); // 日→時→保存の順の後が上
  assert.deepEqual(A(null, g, { ...g, total: 1 }, 'a', 5), [[], 0]);
  for (const v of [null, [], [null], 'a', [{ ...b.naoshi[0], wake: 'x' }], [{ ...b.naoshi[0], mae: null }]]) assert.deepEqual(A({ ...b, naoshi: v }, y), [['y 支払い 現金 → カード'], 1]);
  assert.deepEqual(A({ ...b, total: 1 }), [[], 1]);
});
}
{ // 3b2a 直す窓の決まり（定め＝docs/regi-3b2a.md）。青木 a・佐伯 b・水野 c
const W = (st, id) => { const r = madoHajime(st, id ?? st.sales[0].id); assert.ok(r.ok, r.msg); return r; };
const V = (st, m, d) => { const mae = JSON.stringify([st, m, d]), r = madoMiru(st, m, d); assert.equal(JSON.stringify([st, m, d]), mae); return r; };
const J = (r) => r.kawari?.map((c) => `${c.na} ${c.mae} → ${c.ato}`), URI = (l) => { const o = { a: 0, b: 0, c: 0 }; for (const x of l) o[x.staffId] += x.price * x.qty; return o; };
const HO = (st, r, d, o) => { const v = apply(st, 'naosu', { ...r.a, hitoId: d.naoHito || 'a', wake: d.wake || 'gaku', today: HI, now: 610, ...o }); return [v, v.ok ? v.state : st]; };
const CARD = (lines, total, o) => NS(lines, { card: total }, null, total, o), KC = (staffId, price) => M({ menuId: 'co', staffId, ...(price && { price }) });
await t('3b2a 開いてすぐ・お預かり・ポイント', () => {
  const st = CASH(), { m, d } = W(st), r = V(st, m, d);
  assert.deepEqual([d.on, d.azu, d.main, d.p0, d.t0, d.naoHito, d.wake, m.kazu, m.mai, m.betsu], [['genkin'], '10000', 'a', '5500', '', '', '', 0, 0, false]);
  assert.deepEqual([r.total, r.s.otsuri, r.onaji, r.kami, r.kotowari, r.kawari, madoOsu(r, d)], [5500, 4500, true, false, null, [], '変わった所がありません。']);
  const p = NS([KAT()], { genkin: 5000, point: 500 }, 10000, 5500), w = W(p), z = (v) => V(p, w.m, { ...w.d, p0: v });
  assert.deepEqual([w.d.on, w.d.g_point, w.d.g_genkin, V(p, w.m, w.d).onaji], [['genkin', 'point'], '500', '', true]);
  assert.equal(z('500').kotowari, '現金は0円です。使わないなら外してください。'); assert.equal(z('500').kawari, null);
  assert.deepEqual([z('4400').a.pays, z('4400').s.otsuri, z('4400').kotowari], [PY({ genkin: 3900, point: 500 }), 6100, null]);
  for (const v of ['', 'x', '-1', '1.5']) assert.deepEqual([z(v).total, z(v).kotowari, z(v).kawari, z(v).onaji], [null, '金額を確かめてください。', null, false]);
});
await t('3b2a 担当', () => {
  const st = CARD([KAT(), KC('b')], 13200), { m, d } = W(st), U = (o) => URI(V(st, m, { ...d, ...o }).a.lines);
  assert.deepEqual([m.betsu, d.t0, d.t1], [true, '', 'b']); assert.equal(V(st, m, { ...d, main: 'a' }).onaji, true); // 佐伯→青木と戻した形
  assert.deepEqual(U({ main: 'c' }), { a: 0, b: 7700, c: 5500 }); assert.deepEqual(U({ main: 'b' }), { a: 0, b: 13200, c: 0 });
  const s2 = CARD([KAT(), KC('a')], 13200), w = W(s2), U2 = (o) => URI(V(s2, w.m, { ...w.d, ...o }).a.lines);
  assert.deepEqual(U2({ t0: 'c', main: 'b' }), { a: 0, b: 7700, c: 5500 }); assert.deepEqual(U2({ t0: 'a', main: 'b' }), { a: 5500, b: 7700, c: 0 });
  assert.equal(madoTan({ ...w.d, main: 'b' }, 0), 'b'); assert.equal(madoTan({ ...w.d, t0: 'a', main: 'b' }, 0), 'a');
  const s3 = CARD([KAT({ staffId: 'b' })], 5500), q = W(s3), r = V(s3, q.m, { ...q.d, main: 'c' }); // 主 青木・カット1行 佐伯
  assert.equal(q.m.betsu, true); assert.deepEqual(URI(r.a.lines), { a: 0, b: 5500, c: 0 }); assert.deepEqual(J(r), ['会計の担当 青木 → 水野']);
  const s4 = CARD([KAT()], 5500), e = W(s4); s4.staff[0].del = true; s4.staff.splice(2, 1); // 外した人は、その会計に居た人だけ選べる
  assert.deepEqual(W(s4).m.hito, [['b', '佐伯'], ['a', '青木']]); assert.equal(W(s4).d.naoHito, 'b'); assert.deepEqual(J(V(s4, e.m, { ...e.d, main: 'b' })), ['担当 青木 → 佐伯']);
});
await t('3b2a 0円・紙・支払いの釦・押した時の断り', () => {
  const z = NS([KAT(), { src: 'disc', kbn: 'sejutsu', name: '', price: -5500, qty: 1 }], {}, null, 0), w = W(z), d1 = { ...w.d, p1: '1100' };
  assert.deepEqual([w.d.on, w.d.p1, V(z, w.m, w.d).onaji], [[], '5500', true]); assert.equal(V(z, w.m, d1).kotowari, '支払い方を選んでください。');
  const c1 = V(z, w.m, madoPay(d1, 'card')); assert.deepEqual([c1.total, c1.kotowari, c1.a.pays.card, c1.a.lines[1].price], [4400, null, 4400, -1100]);
  for (const p1 of ['', '0']) assert.equal(V(z, w.m, { ...w.d, p1 }).kotowari, '金額を確かめてください。');
  const st = CARD([KAT(), KC('b')], 13200), { m, d } = W(st), k = V(st, m, { ...d, p0: '5000', p1: '8200' });
  assert.deepEqual([k.total, k.kami, k.onaji], [13200, true, false]); assert.equal(V(st, m, { ...d, main: 'c' }).kami, false);
  const g = W(CASH()).d, gp = madoPay(g, 'point'); assert.deepEqual([gp.on, gp.g_point, gp.azu], [['genkin', 'point'], '', '10000']);
  assert.deepEqual(madoPay({ ...gp, g_point: '500' }, 'genkin'), { ...g, on: ['point'], azu: '' });
  const dd = { ...d, main: 'c' }, rr = V(st, m, dd);
  assert.deepEqual([madoOsu(rr, dd), madoOsu(rr, { ...dd, naoHito: 'a' }), madoOsu(rr, { ...dd, naoHito: 'a', wake: 'x' }), madoOsu(rr, { ...dd, naoHito: 'a', wake: 'oshi' }), madoOsu({ ...rr, kawari: null }, dd)], ['直した人を選んでください。', '直す訳を選んでください。', '直す訳を選んでください。', null, '変わる所を出せません。']);
});
await t('3b2a 開いた後に動いた', () => {
  const RYO = 'ほかの画面で領収書を出しています。開き直して確かめてください。', st = CASH(), { m, d } = W(st), d5 = { ...d, p0: '5000', naoHito: 'a', wake: 'gaku' };
  const id = st.sales[0].id, ok = V(st, m, d5); assert.equal(madoOsu(ok, d5), null);
  const mita = (k, msg) => { const mae = JSON.stringify(k), r = V(k, m, d5); assert.deepEqual([r.kotowari, r.kawari, madoOsu(r, d5)], [msg, null, msg]); const [v, a] = HO(k, r, d5); assert.deepEqual([v.ok, v.msg], [false, msg]); assert.equal(JSON.stringify(a), mae); };
  const [v1, nk] = HO(st, ok, d5); assert.ok(v1.ok, v1.msg); mita(nk, HOKA);
  const rk = dasu(st); assert.equal(rk.sales[0].ryoshu.length, 1); mita(rk, RYO);
  assert.equal(W(rk).m.mai, 1); assert.equal(HO(rk, V(rk, W(rk).m, d5), d5)[0].ok, true);
  mita({ ...st, sales: [] }, YOM); assert.deepEqual(madoHajime({ ...st, sales: [] }, id), { ok: false, msg: YOM });
  for (const [o, msg] of [[{ naoshi: 'x' }, '直した跡を読めません。直していません。'], [{ ryoshu: 'x' }, '領収書の控えを読めません。直していません。']]) { const k = structuredClone(st); Object.assign(k.sales[0], o); assert.equal(madoHajime(k, id).msg, msg); mita(k, msg); }
});
await t('3b2a 乱数：窓が通した物は必ず保存でき、見せた物と同じ', () => {
  let x = 7; const R = (l) => l[(x = (x * 48271) % 2147483647) % l.length];
  let tootta = 0, kotowatta = 0;
  for (let j = 0; j < 4000; j++) {
    const st = R([CASH, () => CARD([KAT(), KC('b')], 13200), () => CARD([KAT(), M({ qty: 2, staffId: 'c' })], 12100), () => NS([KAT(), { src: 'disc', kbn: 'sejutsu', name: '', price: -500, qty: 1 }], { genkin: 4000, point: 1000 }, 5000, 5000)])();
    const { m, d: d0 } = W(st); let d = { ...d0, naoHito: 'a', wake: 'gaku' };
    for (let i = 0; i < 4; i++) { const k = R(Object.keys(d)); d = k === 'on' ? madoPay(d, R(['genkin', 'card', 'qr', 'point'])) : /^p/.test(k) || /^g_/.test(k) || k === 'azu' ? { ...d, [k]: R(['', '0', '500', '1000', '5500', '20000', 'x']) } : /^t|main/.test(k) ? { ...d, [k]: R(['a', 'b', 'c']) } : d; }
    const r = V(st, m, d), osu = madoOsu(r, d), [v, k] = HO(st, r, d);
    if (osu !== null) { kotowatta++; assert.ok(!v.ok || r.kotowari !== null, osu); continue; }
    tootta++; assert.ok(v.ok, v.msg); const s = k.sales[0]; assert.ok(kichin(s) && naoshiOf(s).length === 1);
    assert.deepEqual(kawari({ ...s, ...s.naoshi[0].mae }, s), r.kawari); assert.equal(s.total, r.total);
    const o = s.naoshi[0].mae; assert.equal(r.kami, JSON.stringify([o.lines.map((l) => l.price), o.total, o.pays, o.azukari]) !== JSON.stringify([s.lines.map((l) => l.price), s.total, s.pays, s.azukari]));
  }
  assert.ok(tootta > 400 && kotowatta > 400, `${tootta}/${kotowatta}`);
});
// 3b3a 行を足す・外す・個数・分ける（定め＝docs/regi-3b3a.md）。ヘアオイル（商品）は3,000円の店
const OIL = (st) => { const k = structuredClone(st); k.menus.find((v) => v.id === 'ho').price = 3000; return k; };
const OK = (v) => { assert.equal(v.ok, true, v.msg); return v.d; }, TA = (st, d) => OK(madoTasu(st, d, 'ho')), IR = (d, src, o) => madoIre({ ...madoAkeru(d, src), ...o });
const OILS = (qty, o) => { const k = OIL({ ...base(), bookings: [] }); k.staff.push({ id: 'c', name: '水野', start: 600, end: 1200, offDow: [] }); return run(k, uri({ bookingId: null, custId: null, lines: [M({ menuId: 'ho', qty, ...o })], pays: { card: 3000 * qty }, azukari: null, shown: 3000 * qty })); };
const SA = (d) => ({ ...d, naoHito: 'a', wake: 'gaku' }), TOCHU = '足す途中の行が在ります。足すか、やめるかを選んでください。';
const HOZON = (st, m, d) => { const e = SA(d), q = V(st, m, e); assert.equal(madoOsu(q, e), null); const [v, k] = HO(st, q, e); assert.ok(v.ok, v.msg); return k.sales[0]; };
await t('3b3a 足す：合計・おつり・担当の売上・割引の分け方', () => {
  const st = OIL(CASH()), { m, d } = W(st), a = TA(st, d), q = V(st, m, a);
  assert.deepEqual([q.total, q.s.otsuri, q.kotowari, q.kami, q.onaji], [8500, 1500, null, true, false]); assert.deepEqual(q.a.lines[1], { src: 'menu', menuId: 'ho', kbn: 'shohin', name: 'ヘアオイル', qty: 1, price: 3000, staffId: 'a' });
  assert.deepEqual(J(q), ['金額 ¥5,500 → ¥8,500', '足した行 null → ヘアオイル（商品） ¥3,000']);
  assert.deepEqual(tantouUri(HOZON(st, m, a)).staff, { a: 8500 }); assert.deepEqual(tantouUri(HOZON(st, m, { ...a, t1: 'b' })).staff, { a: 5500, b: 3000 });
  const s2 = CARD([KAT(), KC('b')], 13200), w = W(s2), w1 = OK(IR(w.d, 'disc', { nm: ' 紹介 ', yn: '1320' })), h = HOZON(s2, w.m, w1);
  assert.deepEqual([h.total, h.lines[2].name, h.lines[2].price, tantouUri(h).staff], [11880, '紹介', -1320, { a: 4950, b: 6930 }]);
  const f1 = HOZON(s2, w.m, OK(IR(w.d, 'fee', { yn: '1000' }))); assert.deepEqual([f1.total, f1.lines[2].name, f1.lines[2].staffId], [14200, '追加料金', 'a']);
  const s3 = OIL(CASH()); s3.menus.find((v) => v.id === 'ho').price = 3300; s3.sales[0] = HOZON(st, m, a); delete s3.sales[0].naoshi; // 前に3,000で売った品が今3,300
  const e = W(s3), e1 = TA(s3, e.d); assert.deepEqual(V(s3, e.m, e1).a.lines.map((l) => l.price), [5500, 3000, 3300]);
});
await t('3b3a 個数・外す・戻す', () => {
  const st = OILS(2), { m, d } = W(st), T = (x) => V(st, m, x).total;
  assert.deepEqual([T(madoKosu(d, 0, 1)), T(madoKosu(d, 0, -1)), madoKosu(madoKosu(d, 0, -1), 0, -1).gyo[0].qty, madoKosu({ ...d, gyo: [{ ...d.gyo[0], qty: 99 }] }, 0, 1).gyo[0].qty], [9000, 3000, 1, 99]);
  const kr = V(st, m, { ...madoKosu(d, 0, 1), p0: '2000' }); assert.deepEqual([kr.total, kr.kami], [6000, true]); // 合計は同じでも紙は変わる
  const s2 = CASH(), w = W(s2), h = madoHiku(w.m, w.d, 0); assert.equal(V(s2, w.m, h).kotowari, '行を1つは残してください。'); assert.equal(V(s2, w.m, h).kawari, null);
  const md = OK(madoModosu(w.m, h, 0)); assert.equal(JSON.stringify(md), JSON.stringify(w.d)); assert.equal(V(s2, w.m, md).onaji, true);
  assert.equal(madoKosu(TA(OIL(s2), w.d), 0, 1).gyo[0].qty, 2);
  const by = run(base(), uri({ pays: { genkin: 5500 }, azukari: 10000 })), y = W(by); assert.deepEqual([y.d.gyo[0].src, madoKosu(y.d, 0, 1)], ['bk', y.d]); // 予約の行は個数なし
  const c = OK(madoTasu(by, madoHiku(y.m, y.d, 0), 'co')), cr = V(by, y.m, c); assert.deepEqual([cr.total, cr.s.otsuri], [7700, 2300]);
  const [cv, ck] = HO(by, cr, c); assert.ok(cv.ok, cv.msg); assert.deepEqual(ck.bookings, by.bookings); assert.deepEqual([ck.sales[0].bookingId, ck.sales[0].lines.map((l) => l.name)], ['k1', ['カラー']]);
  const z = NS([KAT(), { src: 'disc', kbn: 'sejutsu', name: '', price: -5500, qty: 1 }], {}, null, 0), q = W(z); assert.equal(V(z, q.m, madoHiku(q.m, q.d, 1)).kotowari, '支払い方を選んでください。');
});
await t('3b3a 分ける：元の額と名前のまま・分けただけなら変わらない', () => {
  for (const ugoku of [() => {}, (k) => { k.menus.find((v) => v.id === 'ho').del = true; }, (k) => { Object.assign(k.menus.find((v) => v.id === 'ho'), { price: 3300, name: '新しい名' }); }]) {
    const st = OILS(2); ugoku(st); const { m, d } = W(st), a = OK(madoWakeru(d, 0));
    assert.deepEqual(a.gyo.map((g) => [g.i, g.ban, g.kara, g.qty]), [[0, 0, 0, 1], [1, 0, 0, 1]]); assert.deepEqual([V(st, m, a).onaji, V(st, m, a).kami], [true, false]);
    const b = { ...a, t1: 'b' }, q = V(st, m, b); assert.deepEqual([q.total, q.kami], [6000, false]); assert.deepEqual(tantouUri(HOZON(st, m, b)).staff, { a: 3000, b: 3000 });
    const g = madoHiku(m, b, 0); assert.deepEqual(URI(V(st, m, g).a.lines), { a: 0, b: 3000, c: 0 }); // 元の行を外す→戻す→個数
    assert.deepEqual(URI(V(st, m, madoKosu(OK(madoModosu(m, g, 0)), 1, 1)).a.lines), { a: 3000, b: 6000, c: 0 }); assert.equal(V(st, m, madoHiku(m, a, 1)).total, 3000);
  }
  const s1 = OILS(1), w = W(s1); assert.equal(OK(madoWakeru(w.d, 0)), w.d);
  const s3 = OILS(3), x = W(s3), y = OK(madoWakeru({ ...OK(madoWakeru(x.d, 0)), p1: '2500' }, 0)); assert.deepEqual(y.gyo.map((g) => g.i), [0, 2, 1]); assert.deepEqual(V(s3, x.m, y).a.lines.map((l) => [l.qty, l.price]), [[2, 3000], [1, 2500]]);
});
await t('3b3a 見えない担当・足して外すと元の字', () => {
  const st = OIL(CASH()), { m, d } = W(st), a = TA(st, d); assert.deepEqual([madoBetsu(m, d), madoBetsu(m, a)], [false, true]);
  assert.deepEqual(V(st, m, TA(st, a)).a.lines.map((l) => l.qty), [1, 1, 1]); // 別々に足した同じ品は、まとめない
  assert.equal(JSON.stringify(madoHiku(m, a, 1)), JSON.stringify(d)); const h = madoHiku(m, { ...a, t0: 'a' }, 1); assert.equal(JSON.stringify(h), JSON.stringify(d));
  assert.deepEqual(URI(V(st, m, { ...h, main: 'b' }).a.lines), { a: 0, b: 5500, c: 0 }); assert.equal(madoBetsu(m, madoHiku(m, { ...a, t0: 'b' }, 1)), true);
  const k = OK(madoModosu(m, madoHiku(m, madoHiku(m, { ...a, t0: 'a' }, 0), 1), 0)); assert.equal(JSON.stringify(k), JSON.stringify(d));
});
await t('3b3a 断り：途中・50行・品が変わった・割引の区分', () => {
  const st = OIL(CASH()), { m, d } = W(st), i = { ...madoAkeru(d, 'disc'), yn: '500' };
  assert.deepEqual([i.ire, i.kb, madoAkeru(i, 'fee'), madoTasu(st, i, 'ho'), V(st, m, i).kotowari], ['disc', 'sejutsu', i, { ok: false, msg: TOCHU }, TOCHU]); assert.equal(JSON.stringify(madoYame(i)), JSON.stringify(d));
  const [vi, ki] = HO(st, V(st, m, { ...d, p0: '' }), SA(d)); assert.equal(vi.ok, false); assert.equal(ki, st);
  for (const yn of ['', '0', '-5', '1.5', 'x', '10000000']) assert.equal(IR(d, 'disc', { yn }).msg, '金額を1円以上で入れてください。');
  assert.equal(IR(d, 'fee', { yn: '1', nm: 'あ'.repeat(31) }).msg, '名前は30字までで入れてください。'); assert.equal(IR(d, 'fee', { yn: '1', nm: ' ' + 'あ'.repeat(30) + ' ' }).ok, true); assert.equal(madoIre(d).ok, false);
  assert.equal(V(st, m, OK(IR(d, 'disc', { yn: '100', kb: 'shohin' }))).kotowari, '割引が、商品の金額より大きくなっています。');
  let f = d; for (let j = 0; j < 49; j++) f = TA(st, f); const G = '行は50までです';
  assert.equal(V(st, m, f).total, 5500 + 49 * 3000); assert.deepEqual([madoTasu(st, f, 'ho').msg, IR(f, 'fee', { yn: '1' }).msg, madoWakeru(madoKosu(f, 1, 1), 1).msg], [G, G, G]);
  const f2 = TA(st, madoHiku(m, f, 0)); assert.equal(madoModosu(m, f2, 0).msg, G);
  assert.equal(madoTasu(st, d, 'zz').msg, '消したメニューです。選び直してください。'); const nk = structuredClone(st); nk.menus.find((v) => v.id === 'ho').price = null; assert.equal(V(nk, m, TA(nk, d)).kotowari, '金額を確かめてください。');
  const a = TA(st, d);
  for (const [o, msg] of [[{ name: '新しい名' }, 'ヘアオイルの名前か種類が変わっています。その行を外して、足し直してください。'], [{ kbn: 'sejutsu' }, 'ヘアオイルの名前か種類が変わっています。その行を外して、足し直してください。'], [{ del: true }, '消したメニューです。選び直してください。']]) {
    const k = structuredClone(st); Object.assign(k.menus.find((v) => v.id === 'ho'), o); assert.equal(V(k, m, a).kotowari, msg);
    const [v, n2] = HO(k, V(st, m, a), SA(a)); assert.deepEqual([v.ok, v.msg, n2], [false, msg, k]); // 窓を見た後に変わった
  }
});
await t('3b3a 紙の知らせ', () => {
  const st = OIL(CASH()), { m, d } = W(st), h = madoHiku(m, d, 0), D5 = (id, p) => ({ ...OK(madoTasu(st, h, id)), p1: p });
  assert.equal(V(st, m, D5('cut', '5500')).kami, false); assert.equal(V(st, m, D5('co', '5500')).kami, true); // 同じ名・同じ額なら紙は同じ
  assert.equal(V(st, m, { ...OK(IR(h, 'fee', { nm: 'カット', yn: '5500' })) }).kami, true);
});
await t('3b3a 乱数：行の増減でも、通した物は必ず保存でき、紙の知らせは紙と合う', () => {
  let x = 11; const R = (l) => l[(x = (x * 48271) % 2147483647) % l.length];
  const KM = (s) => { const v = reshito(s); assert.ok(v.ok, v.msg); return JSON.stringify([v.gyo.map((g) => JSON.stringify(g)).sort(), v.total, v.tax, v.pays, s.azukari, v.otsuri]); };
  const naka = { tootta: 0, kotowatta: 0, kami: 0, nashi: 0, wakeru: 0 };
  for (let j = 0; j < 6000; j++) {
    const st = R([() => OIL(CASH()), () => OILS(3), () => OIL(CARD([KAT(), KC('b')], 13200)), () => OIL(run(base(), uri()))])();
    const { m, d: d0 } = W(st); let d = SA(d0); const U = (v) => { if (v.ok) d = v.d; };
    for (let i = 0; i < 6; i++) {
      const g = R(d.gyo).i, op = R(['tasu', 'ire', 'wake', 'ko', 'hiku', 'modo', 't', 'p', 'main', 'pay']);
      if (op === 'tasu') U(madoTasu(st, d, R(['cut', 'co', 'ho']))); else if (op === 'ire') U(IR(d, R(['disc', 'fee']), { yn: R(['500', '1100']), kb: R(['sejutsu', 'shohin']) }));
      else if (op === 'wake') { const mae = d; U(madoWakeru(d, g)); if (d !== mae) naka.wakeru++; } else if (op === 'ko') d = madoKosu(d, g, R([1, -1])); else if (op === 'hiku') d = madoHiku(m, d, g); else if (op === 'modo') U(madoModosu(m, d, g));
      else if (op === 't' && d.gyo.find((v) => v.i === g).src !== 'disc') d = { ...d, ['t' + g]: R(['a', 'b', 'c']) }; else if (op === 'p') d = { ...d, ['p' + g]: R(['', '500', '3000', '5500']) }; else if (op === 'main') d = { ...d, main: R(['a', 'b', 'c']) }; else if (op === 'pay') d = madoPay(d, R(['card', 'qr']));
    }
    if (!madoBetsu(m, d)) for (const g of d.gyo) if (!g.hazu && g.src !== 'disc') assert.equal(madoTan(d, g.i), d.main);
    const r = V(st, m, d), osu = madoOsu(r, d), [v, k] = HO(st, r, d); if (osu !== null) { naka.kotowatta++; if (r.kotowari) assert.equal(v.ok, false, osu); continue; }
    naka.tootta++; assert.ok(v.ok, v.msg); const s = k.sales[0], o = { ...s, ...s.naoshi[0].mae }; assert.ok(kichin(s));
    assert.equal(s.total, d.gyo.reduce((y, g) => (g.hazu ? y : y + (g.src === 'disc' ? -1 : 1) * Number(d['p' + g.i]) * g.qty), 0)); // 窓に見えている額を足した物
    assert.deepEqual(kawari(o, s), r.kawari); const nk = (z) => JSON.stringify([...new Set(z.lines.map((l) => l.name + l.kbn))].sort());
    assert.equal(r.kami, KM(o) !== KM(s) || nk(o) !== nk(s)); naka[r.kami ? 'kami' : 'nashi']++;
  }
  assert.ok(naka.tootta > 600 && naka.kotowatta > 600 && naka.kami > 300 && naka.nashi > 50 && naka.wakeru > 300, JSON.stringify(naka));
});
}
// レジ3c1 返金の値と数え方（定め＝docs/regi-3c1.md）。書く口はまだ無いので、値を手で足して読む
{
  const D3 = '2027-03-20', CUT = (o) => M({ menuId: 'cut', ...o }), COL = (o) => M({ menuId: 'co', staffId: 'b', ...o });
  const S = (lines, pays, wari = 'wakeru', o) => { const st = base(); st.menus.find((m) => m.id === 'cut').price = 5500; st.shop.waribiki = wari; const shown = goukei(lines.map((l) => ({ kbn: l.menuId === 'ho' ? 'shohin' : 'sejutsu', price: { cut: 5500, co: 7700, ho: 3300 }[l.menuId], ...l }))).total; return run(st, nashi({ lines, pays: pays ?? { genkin: shown }, azukari: (pays ? pays.genkin : shown) || null, shown, ...o })); };
  const H = (gyo, o) => ({ nao: 0, date: D2, time: 700, hitoId: 'a', hitoName: '青木', wake: 'henpin', gyo: gyo.map(([ban, yen]) => ({ ban, yen })), kata: 'genkin', dare: 'tantou', hi: 'kaeshita', ...o });
  const K = (st, ...h) => { const k = structuredClone(st); k.sales[0].henkin = h; return k; }, SU = (l) => l.map((h) => [h.yen, h.tax, h.staff, h.mise]);
  const REI = (w) => S([CUT(), COL(), W({ price: -1320 })], null, w), TORI = { date: D3, time: 1, hitoId: 'b', hitoName: '佐伯' };
  await t('3c1 期待値1・2：カットを返す（割引の3つの引き方・だれからも引かない）', () => {
    const st = REI('wakeru'), s = st.sales[0]; assert.deepEqual([s.total, s.tax], [11880, 1080]);
    assert.deepEqual(kaeseru(s), [{ ban: 0, nokori: 4950 }, { ban: 1, nokori: 6930 }]);
    const R = (w, o) => SU(henkinWari(K(REI(w), H([[0, 4950]], o)).sales[0]))[0];
    assert.deepEqual(R('wakeru'), [4950, 450, { a: -4950 }, 0]); assert.deepEqual(R('tantou'), [4950, 450, { a: -4950 }, 0]); assert.deepEqual(R('mise'), [4950, 450, { a: -5500 }, 550]);
    for (const w of ['wakeru', 'tantou', 'mise']) assert.deepEqual(R(w, { dare: 'mise' }), [4950, 450, {}, -4950]);
  });
  await t('3c1 期待値3：続けてカラーを半分、残りも返す＝税の和1,080・担当は全部0', () => {
    const R = (w) => K(REI(w), H([[0, 4950]]), H([[1, 3465]]), H([[1, 3465]])), J = (w) => SU(henkinWari(R(w).sales[0]))[1].slice(2);
    assert.deepEqual(J('wakeru'), [{ b: -3465 }, 0]); assert.deepEqual(J('tantou'), [{ b: -3850, a: 385 }, 0]); assert.deepEqual(J('mise'), [{ b: -3850 }, 385]);
    for (const w of ['wakeru', 'tantou', 'mise']) { const k = R(w), l = henkinWari(k.sales[0]), u = tantouUri(k.sales[0]); assert.equal(l.reduce((n, h) => n + h.tax, 0), 1080); assert.equal(nokoruGaku(k.sales[0]), 0); for (const id of ['a', 'b']) assert.equal(l.reduce((n, h) => n + (h.staff[id] ?? 0), u.staff[id]), 0); assert.equal(l.reduce((n, h) => n + h.mise, u.mise), 0); }
  });
  await t('3c1 期待値4：17日 16,500 カード→18日にオイル 3,300。引く日は設定の写し・件数は同じ', () => {
    const st = S([CUT(), COL(), M()], { card: 16500 }), P = (o) => { const k = K(st, H([[2, 3300]], { kata: 'card', ...o })); return [D, D2].flatMap((d) => { const v = daySales(k, d), h = hiTantou(k, d); assert.ok(h.ok, h.msg); return [v.count, v.total, h.staff.a ?? 0, h.staff.b ?? 0, h.mise]; }); };
    assert.deepEqual(P(), [1, 16500, 8800, 7700, 0, 0, -3300, -3300, 0, 0]); assert.deepEqual(P({ hi: 'moto' }), [1, 13200, 5500, 7700, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(P({ dare: 'mise' }), [1, 16500, 8800, 7700, 0, 0, -3300, 0, 0, -3300]); assert.deepEqual(P({ torikeshi: TORI }), [1, 16500, 8800, 7700, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(mikomi({ ...K(st, H([[2, 3300]])), bookings: [] }, D2), { ok: true, total: -3300 });
  });
  await t('3c1 期待値5：2行へ 1,000 を分ける・断り', () => {
    const s = REI().sales[0], N = (b, y, re, x = s) => { const r = henkinWake(x, b, y); assert.equal(r.ok, false); assert.match(r.msg, re); };
    assert.deepEqual(henkinWake(s, [0, 1], 1000), { ok: true, gyo: [{ ban: 0, yen: 417 }, { ban: 1, yen: 583 }] }); assert.deepEqual(henkinWake(s, [0, 1], 1).gyo, [{ ban: 1, yen: 1 }]); assert.ok(henkinWake(s, [0], 4950).ok);
    N([0], 4951, /返せる額は¥4,950まで/); for (const y of [0, -1, 1.5, null, NaN]) N([0], y, /返す額を確かめて/); for (const b of [[], [2], [9], [0, 0], null, [0, 2]]) N(b, 1, /返す行を選んで/);
    assert.equal(henkinWake(K(REI(), H([[0, 4950]], { torikeshi: TORI })).sales[0], [0], 4950).ok, true); // 取り消した返金の分は、また返せる
    N([0], 1, /返せる額がありません/, K(REI(), H([[0, 4950]])).sales[0]); N([0], 1, /読めません/, K(REI(), 5).sales[0]);
  });
  await t('3c1 読む守り：形・額・払った額・行の違い', () => {
    const st = REI(), Y = (...h) => henkinOf(K(st, ...h).sales[0]) !== null, g = [[0, 1000]];
    assert.deepEqual(henkinOf(st.sales[0]), []); assert.ok(Y(H(g))); assert.ok(Y(H([[0, 4950]]))); assert.equal(Y(H([[0, 4951]])), false); assert.equal(Y(H([[0, 4000]]), H([[0, 951]])), false); assert.ok(Y(H([[0, 4950]], { torikeshi: TORI }), H([[0, 4950]])));
    assert.equal(Y(), false); for (const v of [null, {}, 'x', 0]) { const k = structuredClone(st); k.sales[0].henkin = v; assert.equal(henkinOf(k.sales[0]), null); }
    for (const o of [{ nao: 1 }, { nao: -1 }, { nao: undefined }, { date: 'x' }, { time: 1440 }, { hitoId: '' }, { hitoName: ' ' }, { wake: 'x' }, { kata: 'x' }, { dare: 'x' }, { dare: undefined }, { hi: 'x' }, { torikeshi: null }, { torikeshi: { ...TORI, date: 'x' } }, { gyo: [] }, { gyo: null }, { gyo: [null] }]) { assert.equal(Y(H(g, o)), false, JSON.stringify(o)); if (!('torikeshi' in o)) assert.equal(Y(H(g, { torikeshi: TORI, ...o })), false, '取り消し ' + JSON.stringify(o)); }
    for (const b of [[[2, 1]], [[3, 1]], [[-1, 1]], [[0, 0]], [[0, 1.5]], [[0, 1], [0, 1]]]) assert.equal(Y(H(b)), false, JSON.stringify(b));
    const c = S([CUT()], { genkin: 3000, card: 2500 }), C = (...h) => henkinOf(K(c, ...h).sales[0]) !== null; assert.ok(C(H([[0, 2500]], { kata: 'card' }))); assert.equal(C(H([[0, 2501]], { kata: 'card' })), false); assert.equal(C(H([[0, 2000]], { kata: 'card' }), H([[0, 501]], { kata: 'card' })), false); assert.ok(C(H([[0, 5500]]))); assert.equal(C(H([[0, 1]], { kata: 'qr' })), false);
  });
  await t('3c1 会計を直した後：担当だけなら返金は直した後の担当から・行が変われば読めない・取り消した物は比べない', () => {
    const st = K(S([CUT()], { card: 5500 }), H([[0, 5500]], { kata: 'card' })), PY = (card) => ({ genkin: 0, card, qr: 0, point: 0 }), NA = (k, o) => run(k, { id: 'u1', kazu: k.sales[0].naoshi?.length ?? 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'a', pays: PY(5500), shown: o?.pays?.card ?? 5500, azukari: null, today: D3, now: 600, lines: [{ ban: 0, qty: 1, price: 5500, staffId: 'a' }], ...o }, 'naosu');
    const b = NA(st, { lines: [{ ban: 0, qty: 1, price: 5500, staffId: 'b' }] }); assert.equal(b.sales[0].naoshi.length, 1); assert.deepEqual(hiTantou(b, D2), { ok: true, staff: { b: -5500 }, mise: 0 }); assert.equal(daySales(b, D3).total, 0);
    const KAWARU = (o) => { const k = NA(S([CUT()], { card: 5500 }), { lines: [{ ban: 0, qty: 1, price: 6000, staffId: 'a' }], pays: PY(6000) }); k.sales[0].henkin = [H([[0, 500]], o)]; return k; };
    const k = KAWARU(); assert.equal(henkinOf(k.sales[0]), null); assert.notEqual(henkinOf(KAWARU({ nao: 1 }).sales[0]), null); assert.notEqual(henkinOf(KAWARU({ torikeshi: TORI }).sales[0]), null); assert.equal(henkinOf({ ...KAWARU({ nao: 1 }).sales[0], henkin: [H([[0, 1]], { nao: 1 }), H([[0, 1]], { nao: 0, torikeshi: TORI })] }), null);
    for (const f of [daySales, hiTantou, mikomi]) assert.equal(f(k, '2027-01-01').msg, '読めない返金があります。'); assert.equal(nokoruGaku(k.sales[0]), null); assert.equal(henkinWari(k.sales[0]), null);
    no(k, { id: 'u1', kazu: 1, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'b', pays: PY(6000), shown: 6000, azukari: null, lines: [{ ban: 0, qty: 1, price: 6000, staffId: 'b' }], today: D3, now: 600 }, /返金の控えを読めません/, undefined, 'naosu'); assert.match(ryoshuDaseru(k.sales[0]).msg, /返金の控えを読めません/);
  });
  await t('3c1 乱数：何回かに分けて全部返す。素朴な数え方と比べる', () => {
    let x = 7; const R = (n) => (x = (x * 48271) % 2147483647) % n, naka = { ken: 0, mise: 0, zero: 0 };
    for (let j = 0; j < 4000; j++) {
      const w = ['wakeru', 'tantou', 'mise'][j % 3], dare = j % 2 ? 'tantou' : 'mise', id = () => 'ab'[R(2)], gy = Array.from({ length: 1 + R(5) }, () => (R(3) ? F({ price: 1 + R(R(2) ? 20 : 9000), staffId: id(), kbn: R(3) ? 'sejutsu' : 'shohin' }) : R(2) ? COL({ price: 7700, kbn: 'sejutsu', qty: 1 + R(3), staffId: id() }) : M({ price: 3300, kbn: 'shohin', qty: 1 + R(3), staffId: id() })));
      for (const k of ['sejutsu', 'shohin']) { const g = gy.filter((l) => l.kbn === k).reduce((n, l) => n + l.price * l.qty, 0); if (g && R(3)) { const y = R(4) ? 1 + R(g) : g; if (y) gy.push(W({ kbn: k, price: -y })); } }
      const total = gy.reduce((n, l) => n + l.price * l.qty, 0); if (!total) { naka.zero++; continue; }
      const st = S(gy, { genkin: total }, w), s = st.sales[0], K0 = kaeseru(s), un = tantouUri(s), wa = { a: 0, b: 0, mise: 0, tax: 0 }, sum = {}; s.henkin = [];
      const KEI = (k) => gy.filter((l) => l.kbn === k && l.src !== 'disc').reduce((n, l) => n + l.price * l.qty, 0), HI = (k) => -gy.filter((l) => l.kbn === k && l.src === 'disc').reduce((n, l) => n + l.price, 0);
      for (const v of K0) { const l = gy[v.ban], n = l.price * l.qty; assert.ok(Math.abs(n - v.nokori - (n * HI(l.kbn)) / KEI(l.kbn)) < 1); } assert.equal(K0.reduce((n, v) => n + v.nokori, 0), total);
      for (let nokori = total; nokori > 0;) {
        const y = R(3) ? 1 + R(nokori) : nokori, r = henkinWake(s.henkin.length ? s : { ...s, henkin: undefined }, K0.map((v) => v.ban), y); assert.ok(r.ok, r.msg); assert.equal(r.gyo.reduce((n, g) => n + g.yen, 0), y);
        s.henkin.push(H([], { gyo: r.gyo, dare, date: [D2, D3][R(2)], hi: ['kaeshita', 'moto'][R(2)] })); nokori -= y; for (const g of r.gyo) sum[g.ban] = (sum[g.ban] ?? 0) + g.yen;
        const l = henkinWari(s); assert.ok(l); const now = l.at(-1); assert.equal((now.staff.a ?? 0) + (now.staff.b ?? 0) + now.mise, -y); assert.equal(nokoruGaku(s), nokori);
        const T = { a: 0, b: 0, mise: 0 }, z = l.reduce((o, h) => ({ a: o.a + (h.staff.a ?? 0), b: o.b + (h.staff.b ?? 0), mise: o.mise + h.mise, tax: o.tax + h.tax }), wa); // T＝割合のまま（端数あり）で配る素朴な数
        for (const v of K0) if (sum[v.ban]) { const g = gy[v.ban], e = ((g.price * g.qty - v.nokori) * sum[v.ban]) / v.nokori; if (dare === 'mise') { T.mise -= sum[v.ban]; continue; } T[g.staffId] -= sum[v.ban] + e; T[w === 'mise' ? 'mise' : w === 'tantou' ? 'a' : g.staffId] += e; }
        for (const k of ['a', 'b', 'mise']) assert.ok(Math.abs(T[k] - z[k]) < K0.length + 1e-6, k); assert.equal(z.tax, s.tax - Math.floor(nokori / 11)); naka.ken++;
        if (!nokori) { assert.equal(z.tax, s.tax); if (dare === 'mise') { naka.mise++; assert.deepEqual([z.a, z.b, z.mise], [0, 0, -total]); } else { const Z = { a: un.staff.a ?? 0, b: un.staff.b ?? 0, mise: un.mise }; for (const v of K0) if (!v.nokori) { const g = gy[v.ban], n = g.price * g.qty; Z[g.staffId] -= n; Z[w === 'mise' ? 'mise' : w === 'tantou' ? 'a' : g.staffId] += n; } assert.deepEqual([z.a, z.b, z.mise].map((v) => v + 0), [-Z.a, -Z.b, -Z.mise].map((v) => v + 0)); } }
      }
      let hi = 0; for (const d of [D, D2, D3]) { const v = daySales(st, d), h = hiTantou(st, d); assert.ok(h.ok, h.msg); assert.equal(Object.values(h.staff).reduce((n, q) => n + q, h.mise), v.total); hi += v.total; } assert.equal(hi, 0);
    }
    assert.ok(naka.ken > 6000 && naka.mise > 1000, JSON.stringify(naka));
  });
  // レジ3c2 返金する口（定め＝docs/regi-3c2.md）
  const KA = (st, gyo, o) => { const s = st.sales[0]; return { id: 'u1', kazu: henkinKazu(s), nao: s.naoshi?.length ?? 0, hitoId: 'a', wake: 'henpin', gyo: gyo.map(([ban, yen]) => ({ ban, yen })), kata: 'genkin', tanmatsu: true, shown: gyo.reduce((n, g) => n + g[1], 0), today: D2, now: 700, ...o }; };
  const HS = (st, gyo, o) => run(st, KA(st, gyo, o), 'henkinSuru'), HN = (st, gyo, re, o, f) => { const mae = JSON.stringify(st); no(st, KA(st, gyo, o), re, f, 'henkinSuru'); assert.equal(JSON.stringify(st), mae); };
  const PY = (o) => ({ genkin: 0, card: 0, qr: 0, point: 0, ...o }), NAO = (st, o) => { const s = st.sales[0]; return { id: 'u1', kazu: s.naoshi?.length ?? 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: s.staffId, pays: s.pays, azukari: s.azukari, shown: s.total, today: D3, now: 600, lines: s.lines.map((l, ban) => ({ ban, qty: l.qty, price: l.price, staffId: l.staffId })), ...o }; };
  await t('3c2 期待値6・8：返し方の上限・ポイントで払った分は、ポイント・現金・分けるのどれでも', () => {
    const c = S([CUT()], PY({ genkin: 3000, card: 2500 })); HN(c, [[0, 2501]], /^カードで返せる額は¥2,500までです。$/, { kata: 'card' }, 'kata'); assert.equal(nokoruGaku(HS(c, [[0, 2500]], { kata: 'card' }).sales[0]), 3000); assert.equal(nokoruGaku(HS(c, [[0, 5500]]).sales[0]), 0);
    const p = S([CUT()], PY({ genkin: 3000, point: 2500 })); assert.deepEqual(kaeseruKata(p.sales[0]), { genkin: 5500, card: 0, qr: 0, point: 2500 }); HN(p, [[0, 2501]], /^ポイントで返せる額は¥2,500までです。$/, { kata: 'point' }, 'kata');
    for (const l of [[['point', 2500], ['genkin', 3000]], [['genkin', 5500]], [['genkin', 4000], ['point', 1500]]]) { let k = p; for (const [kata, y] of l) k = HS(k, [[0, y]], { kata }); assert.deepEqual(kaeseruKata(k.sales[0]), PY()); assert.equal(henkinWari(k.sales[0]).reduce((n, h) => n + h.tax, 0), 500); assert.deepEqual([daySales(k, D).total, daySales(k, D2).total], [5500, -5500]); for (const kata of ['genkin', 'point', 'card', 'qr']) HN(k, [[0, 1]], /返せる額は¥0まで/, { kata }); }
    assert.deepEqual(kaeseruKata(HS(p, [[0, 4000]]).sales[0]), { genkin: 1500, card: 0, qr: 0, point: 1500 }); HN(HS(p, [[0, 1000]], { kata: 'point' }), [[0, 1501]], /¥1,500まで/, { kata: 'point' });
  });
  await t('3c2 書いた物の形・設定の写し・設定を変えても前の返金は動かない', () => {
    const st = S([CUT(), COL(), M()], { card: 16500 }), a = HS(st, [[2, 3300]], { kata: 'card', wake: 'hoka', hitoId: 'b' });
    assert.deepEqual(a.sales[0].henkin, [{ nao: 0, date: D2, time: 700, hitoId: 'b', hitoName: '佐伯', wake: 'hoka', gyo: [{ ban: 2, yen: 3300 }], kata: 'card', smn: 0, dare: 'tantou', hi: 'kaeshita' }]); assert.deepEqual({ ...a.sales[0], henkin: 0 }, { ...st.sales[0], henkin: 0 }); assert.deepEqual({ ...a, sales: 0 }, { ...st, sales: 0 });
    Object.assign(a.shop, { henkinDare: 'mise', henkinHi: 'moto' }); const b = HS(a, [[0, 1000]], { today: D3 }); assert.deepEqual(b.sales[0].henkin.map((h) => [h.dare, h.hi]), [['tantou', 'kaeshita'], ['mise', 'moto']]); assert.deepEqual([D, D2, D3].map((d) => daySales(b, d).total), [15500, -3300, 0]); assert.deepEqual(hiTantou(b, D).mise, -1000);
    for (const o of [{ henkinDare: 'x' }, { henkinHi: 'x' }, { henkinDare: null }]) { const k = structuredClone(st); Object.assign(k.shop, o); HN(k, [[0, 1]], /返金の設定を読めません/); }
  });
  await t('3c2 断り', () => {
    const st = S([CUT(), COL(), W({ price: -1320 })], PY({ genkin: 11880 })), g = [[0, 100]], b = (f) => { const k = structuredClone(st); f(k.sales[0]); return k; };
    HN(st, g, /会計は読めません。返金していません/, { id: 'x' }); HN(b((s) => { s.staffName = ''; }), g, /会計は読めません。返金/, { kazu: 0 }); HN(b((s) => { s.naoshi = 5; }), g, /直した跡を読めません。返金/, { kazu: 0, nao: 0 }); HN(b((s) => { s.ryoshu = 5; }), g, /領収書の控えを読めません。返金/, { kazu: 0 }); HN(b((s) => { s.henkin = 5; }), g, /返金の控えを読めません。返金/, { kazu: null });
    for (const o of [{ kazu: 1 }, { kazu: undefined }, { nao: 1 }, { nao: undefined }]) HN(st, g, /^ほかの画面で会計が変わっています/, o); for (const o of [{ today: 'x' }, { now: 1440 }]) HN(st, g, /端末の時計を確かめて/, o); HN(st, g, /会計の日より前の日付/, { today: '2027-03-16' }); assert.ok(HS(st, g, { today: D }));
    HN(st, g, /返金した人を/, { hitoId: 'x' }, 'hito'); { const k = structuredClone(st); k.staff[1].del = true; HN(k, g, /返金した人を/, { hitoId: 'b' }, 'hito'); } HN(st, g, /返金の訳を/, { wake: 'oshi' }, 'wake');
    for (const v of [[], [[2, 1]], [[9, 1]], [[0, 1], [0, 1]]]) HN(st, v, /返す行を選んで/, {}, 'gyo'); HN(st, g, /返す行を選んで/, { gyo: null }); HN(st, g, /返す行を選んで/, { gyo: [null] }); for (const y of [0, -1, 1.5, '5', null]) HN(st, [[0, y]], /返す額を確かめて/, {}, 'yen'); HN(st, [[0, 4951]], /^「カット」の返せる額は¥4,950までです。$/, {}, 'yen');
    HN(st, g, /返し方を選んで/, { kata: 'x' }, 'kata'); HN(st, g, /^カードで払っていない会計です。$/, { kata: 'card' }); HN(st, g, /金額が変わりました/, { shown: 99 }); assert.ok(HS(st, g, { tanmatsu: false }));
    for (const [kata, re] of [['card', /^カードの端末でも取り消してから/], ['qr', /^QRの方でも取り消してから/], ['point', /^ポイントを戻してから/]]) for (const v of [false, undefined, 1]) HN(S([CUT()], PY({ [kata]: 5500 })), g, re, { kata, tanmatsu: v }, 'tanmatsu');
  });
  await t('3c2 期待値9：2度押し・別の画面で直した', () => {
    const st = S([CUT()], PY({ card: 5500 })), a = KA(st, [[0, 100]], { kata: 'card' }), k = run(st, a, 'henkinSuru'); no(k, a, /ほかの画面で/, undefined, 'henkinSuru'); assert.equal(k.sales[0].henkin.length, 1);
    const n = run(st, NAO(st, { staffId: 'b' }), 'naosu'); no(n, a, /ほかの画面で/, undefined, 'henkinSuru'); assert.deepEqual([undefined, [{}], [{ torikeshi: TORI }], [{ torikeshi: TORI }, {}]].map((l) => henkinKazu(l ? K(st, ...l.map((o) => H([[0, 1]], o))).sales[0] : st.sales[0])), [0, 1, 2, 3]);
  });
  await t('3c2 期待値7：返金した会計は担当と支払い方だけ直せる・領収書は出せない', () => {
    const st = S([CUT(), COL()], PY({ card: 13200 })), k = HS(st, [[0, 5500]], { kata: 'card' }), s = k.sales[0], L2 = (o) => NAO(k).lines.map((l) => (l.ban ? l : { ...l, ...o })), NN = (o, re) => no(k, NAO(k, o), re, undefined, 'naosu');
    const b = run(k, NAO(k, { lines: L2({ staffId: 'b' }) }), 'naosu'); assert.deepEqual([D2, D3].map((d) => hiTantou(b, d).staff), [{ b: -5500 }, {}]); assert.equal(b.sales[0].henkin[0].date, D2);
    const c = run(k, NAO(k, { pays: PY({ card: 5500, qr: 7700 }) }), 'naosu'); assert.deepEqual(kaeseruKata(c.sales[0]), { genkin: 7700, card: 0, qr: 7700, point: 0 }); NN({ pays: PY({ card: 5499, qr: 7701 }) }, /返した額より少なくできません/);
    const DAKE = /^返金した会計は、担当と支払い方だけ直せます。$/; NN({ lines: L2({ price: 5600 }), shown: 13300, pays: PY({ card: 13300 }) }, DAKE); NN({ lines: L2({}).slice(1), shown: 7700, pays: PY({ card: 7700 }) }, DAKE); NN({ lines: [...L2({}), { src: 'menu', menuId: 'ho', qty: 1, staffId: 'a', price: 3300 }], shown: 16500, pays: PY({ card: 16500 }) }, DAKE);
    assert.equal(ryoshuDaseru(s).msg, '返金した会計の領収書は出せません。'); assert.ok(ryoshuDaseru(st.sales[0]).ok); assert.ok(ryoshuDaseru(K(st, H([[0, 1]], { torikeshi: TORI })).sales[0]).ok); const T2 = K(st, H([[0, 1]], { torikeshi: TORI })); assert.ok(run(T2, NAO(T2, { lines: NAO(T2).lines.map((l) => (l.ban ? l : { ...l, price: 5600 })), shown: 13300, pays: PY({ card: 13300 }) }), 'naosu'));
    const h = madoHajime(k, 'u1'), m = h.m, d = { ...h.d, wake: 'oshi', naoHito: 'a' }; assert.equal(madoOsu(madoMiru(k, m, { ...d, p0: '5600' }), { ...d, p0: '5600' }), '返金した会計は、担当と支払い方だけ直せます。'); // 窓も押す前に同じ字で断る
  });
  await t('3c2 乱数：返す・担当と支払いを直す・日を混ぜても、担当の和＋店＝日の売上、日の和＝残る額', () => {
    let x = 5; const R = (n) => (x = (x * 48271) % 2147483647) % n, naka = { kaeshi: 0, nao: 0, ng: 0 };
    for (let j = 0; j < 900; j++) {
      const p = 1 + R(13000); let k = S([CUT({ staffId: 'ab'[R(2)] }), COL({ staffId: 'ab'[R(2)] }), M(), W({ price: -p })], PY({ card: 16500 - p }), ['wakeru', 'tantou', 'mise'][R(3)]);
      for (let i = 0; i < 6; i++) {
        const s = k.sales[0]; Object.assign(k.shop, { henkinDare: ['tantou', 'mise'][R(2)], henkinHi: ['kaeshita', 'moto'][R(2)] }); let r;
        if (R(3)) { const w = henkinWake(s, [0, 1, 2].filter(() => R(2)), 1 + R(4000)); if (!w.ok) continue; r = apply(k, 'henkinSuru', KA(k, w.gyo.map((g) => [g.ban, g.yen]), { kata: ['genkin', 'card', 'point'][R(3)], today: [D, D2, D3][R(3)] })); if (r.ok) naka.kaeshi++; }
        else { const po = R(s.total + 1); r = apply(k, 'naosu', NAO(k, { staffId: 'ab'[R(2)], pays: PY({ card: s.total - po, point: po }), lines: NAO(k).lines.map((l) => (l.staffId ? { ...l, staffId: 'ab'[R(2)] } : l)) })); if (r.ok) naka.nao++; }
        if (!r.ok) { naka.ng++; continue; } k = r.state; const z = k.sales[0], l = henkinOf(z) ?? assert.fail('読めない'), Y = (f) => l.filter(f).reduce((n, h) => n + h.gyo.reduce((m, g) => m + g.yen, 0), 0);
        assert.equal(z.total - Y(() => true), nokoruGaku(z)); for (const c of ['card', 'qr', 'point']) assert.ok(Y((h) => h.kata === c) <= z.pays[c]); let wa = 0; for (const d of [D, D2, D3]) { const v = daySales(k, d), h = hiTantou(k, d); assert.ok(h.ok, h.msg); assert.equal(Object.values(h.staff).reduce((n, q) => n + q, h.mise), v.total); assert.equal(v.total, (d === D ? z.total : 0) - Y((q) => (q.hi === 'moto' ? D : q.date) === d)); wa += v.total; } assert.equal(wa, nokoruGaku(z));
      }
    }
    assert.ok(naka.kaeshi > 800 && naka.nao > 500 && naka.ng > 300, JSON.stringify(naka));
  });
  // レジ3c2b 返金を取り消す口・入れ直し（定め＝docs/regi-3c2b.md）
  const YA = (st, o) => { const s = st.sales[0]; return { id: 'u1', kazu: henkinKazu(s), nao: s.naoshi?.length ?? 0, hitoId: 'b', tanmatsu: true, itsu: 'mae', today: D3, now: 800, ...o }; }, YM = (st, o) => run(st, YA(st, o), 'henkinYame');
  const YN = (st, re, o, f) => { const mae = JSON.stringify(st); no(st, YA(st, o), re, f, 'henkinYame'); assert.equal(JSON.stringify(st), mae); }, BI = (st) => [D, D2, D3].map((d) => daySales(st, d).total), HT = (st, d) => { const h = hiTantou(st, d); assert.ok(h.ok, h.msg); return [h.staff, h.mise]; };
  const FURUI = (st, o) => { const k = structuredClone(st), h = k.sales[0].henkin; delete k.sales[0].henkin; const r = run(k, NAO(k, o), 'naosu'); r.sales[0].henkin = h; return r; }; // 返金を知らない古い画面が直した
  const E3 = (pays) => S([CUT(), COL(), M()], PY(pays ?? { card: 16500 })), AWA = { card: 'カードの端末の記録と合わせてから、印を付けてください。', qr: 'QRの記録と合わせてから、印を付けてください。', point: 'ポイントの記録と合わせてから、印を付けてください。' }, ERABI = /^入れ直す返金を選び直してください。$/;
  await t('3c2b 期待値1：取り消すと全部の数が元と同じ・行も直せる・後ろから順に取り消す', () => {
    const st = E3(), a = HS(st, [[0, 1000]], { kata: 'card' }), b = HS(a, [[1, 700]], { kata: 'card' }), c = YM(b);
    assert.deepEqual(c.sales[0].henkin, [a.sales[0].henkin[0], { ...b.sales[0].henkin[1], torikeshi: { date: D3, time: 800, hitoId: 'b', hitoName: '佐伯', itsu: 'mae', smn: 0 } }]); assert.deepEqual({ ...c, sales: 0 }, { ...b, sales: 0 });
    const d = YM(c); assert.ok(d.sales[0].henkin[0].torikeshi); assert.deepEqual(BI(d), [16500, 0, 0]); assert.deepEqual([D, D2, D3].map((x) => HT(d, x)), [D, D2, D3].map((x) => HT(st, x))); assert.deepEqual([nokoruGaku(d.sales[0]), kaeseru(d.sales[0]), kaeseruKata(d.sales[0])], [16500, kaeseru(st.sales[0]), kaeseruKata(st.sales[0])]);
    const e = run(d, NAO(d, { lines: NAO(d).lines.slice(1), shown: 11000, pays: PY({ card: 11000 }) }), 'naosu').sales[0]; assert.equal(nokoruGaku(e), 11000); assert.equal(e.naoshi[e.henkin[0].nao].mae.lines[0].name, st.sales[0].lines[0].name); assert.notEqual(e.lines[0].name, st.sales[0].lines[0].name); YN(d, /^取り消す返金がありません。$/); YN(st, /^取り消す返金がありません。$/);
  });
  await t('3c2b 期待値2・3：古い画面が行やカードを直して合わなくなった会計も、2回取り消せば売上が戻る', () => {
    const b = HS(HS(E3(), [[0, 1000]], { kata: 'card' }), [[0, 1000]], { kata: 'card' }), l = NAO(b).lines.map((g) => (g.ban ? g : { ...g, price: 5600 }));
    for (const [o, uri] of [[{ lines: l, shown: 16600, pays: PY({ card: 16600 }) }, 16600], [{ pays: PY({ card: 500, qr: 16000 }) }, 16500]]) {
      const k = FURUI(b, o); assert.equal(henkinOf(k.sales[0]), null); assert.equal(nokoruGaku(k.sales[0]), null); assert.equal(henkinKazu(k.sales[0]), 2); const a = YA(k), x = YM(k); assert.equal(henkinOf(x.sales[0]), null);
      no(x, a, /^ほかの画面で会計が変わっています/, undefined, 'henkinYame'); assert.equal(x.sales[0].henkin.filter((h) => !h.torikeshi).length, 1); const y = YM(x); assert.equal(nokoruGaku(y.sales[0]), uri); assert.deepEqual(BI(y), [uri, 0, 0]); run(y, NAO(y, { staffId: 'b' }), 'naosu');
    }
    const n = run(b, NAO(b, { staffId: 'b' }), 'naosu'); no(n, YA(b), /^ほかの画面で/, undefined, 'henkinYame');
  });
  await t('3c2b 期待値4・5：入れ直しは日・時刻・設定を前の返金から写す', () => {
    const st = E3(), a = HS(st, [[0, 3000]], { kata: 'card' }), c = YM(a), g = [[0, 3300]], o = { kata: 'card', today: D3, now: 900, hitoId: 'b' };
    assert.deepEqual(BI(c), [16500, 0, 0]); const m = HS(c, g, { ...o, moto: 0 }); assert.deepEqual(m.sales[0].henkin[1], { nao: 0, date: D2, time: 700, hitoId: 'b', hitoName: '佐伯', wake: 'henpin', gyo: [{ ban: 0, yen: 3300 }], kata: 'card', smn: 0, dare: 'tantou', hi: 'kaeshita', moto: 0 });
    assert.deepEqual(BI(m), [16500, -3300, 0]); assert.deepEqual(HT(m, D2), [{ a: -3300 }, 0]); const s = HS(c, g, o); assert.deepEqual(BI(s), [16500, 0, -3300]); assert.ok(!('moto' in s.sales[0].henkin[1]));
    for (const w of [{ henkinDare: 'mise', henkinHi: 'moto' }, { henkinDare: 'x' }]) { const k = structuredClone(c); Object.assign(k.shop, w); const r = HS(k, g, { ...o, moto: 0 }); assert.deepEqual(BI(r), [16500, -3300, 0]); assert.deepEqual(HT(r, D2), [{ a: -3300 }, 0]); }
    assert.ok(HS(c, g, { ...o, today: '2027-03-16', moto: 0 })); HN(c, g, /端末の時計を確かめて/, { ...o, moto: 0, today: 'x' });
    const f = HS(st, g, { kata: 'card', today: '2027-03-28' }), z = YM(f, { today: D2 }); assert.equal(z.sales[0].henkin[0].torikeshi.date, D2); assert.equal(HS(z, g, { kata: 'card' }).sales[0].henkin[1].date, D2);
  });
  await t('3c2b 期待値6・7：入れ直しの端末の字・同じ返金を2度入れ直せない', () => {
    for (const kata of ['card', 'qr', 'point']) { const a = HS(S([CUT()], PY({ [kata]: 5500 })), [[0, 100]], { kata }); for (const v of [false, undefined, 1]) { const mae = JSON.stringify(a), r = apply(a, 'henkinYame', YA(a, { tanmatsu: v })); assert.deepEqual([r.ok, r.msg, r.f], [false, AWA[kata], 'tanmatsu']); assert.equal(JSON.stringify(a), mae); const c = YM(a), q = apply(c, 'henkinSuru', KA(c, [[0, 200]], { kata, moto: 0, tanmatsu: v })); assert.deepEqual([q.ok, q.msg, q.f], [false, AWA[kata], 'tanmatsu']); } }
    const g = [[0, 1300]], a = HS(E3(), [[0, 1000]]), b = HS(YM(a, { tanmatsu: undefined }), [[0, 1200]], { moto: 0 }), c = HS(YM(b), g, { moto: 1 }); assert.deepEqual(BI(c), [16500, -1300, 0]); assert.deepEqual(HT(c, D2), [{ a: -1300 }, 0]); for (const moto of [0, 1, 2, 3, -1, null, 'x']) HN(c, g, ERABI, { moto }, 'moto');
    const d = YM(c); for (const moto of [0, 1]) HN(d, g, ERABI, { moto }, 'moto'); assert.deepEqual(BI(HS(d, g, { moto: 2 })), [16500, -1300, 0]); HN(E3(), g, ERABI, { moto: 0 }, 'moto'); HN(YM(a), g, /読めません。返金していません/, { moto: '0' });
  });
  await t('3c2b 断り・形の読み', () => {
    const st = HS(E3(), [[0, 100]]), b = (f) => { const k = structuredClone(st); f(k.sales[0], k); return k; }; YN(st, /^この会計は読めません。取り消していません。$/, { id: 'x' }); YN(b((s) => { s.staffName = ''; }), /^この会計は読めません。取り消して/, { kazu: 1 }); YN(b((s) => { s.naoshi = 5; }), /^直した跡を読めません。取り消して/, { kazu: 1, nao: 0 }); YN(b((s) => { s.henkin = 5; }), /^返金の控えを読めません。取り消して/, { kazu: null });
    for (const o of [{ kazu: 0 }, { kazu: undefined }, { nao: 1 }, { nao: undefined }]) YN(st, /^ほかの画面で会計が変わっています/, o); for (const o of [{ today: 'x' }, { now: 1440 }]) YN(st, /^この端末の時計を確かめて/, o); YN(st, /^取り消した人を選んで/, { hitoId: 'x' }, 'hito'); YN(b((s, k) => { k.staff[1].del = true; }), /^取り消した人を選んで/, {}, 'hito'); YN(b((s, k) => { k.staff[1].name = ''; }), /^この会計は読めません。取り消して/);
    const T = { torikeshi: TORI }, F = (...l) => henkinKazu(K(E3(), ...l.map((o) => H([[0, 1]], o))).sales[0]); assert.deepEqual([F(T, { moto: 0 }), F(T, { ...T, moto: 0 }, { moto: 1 })], [3, 5]); for (const l of [[{ moto: 0 }], [T, { moto: 1 }], [{}, { moto: 0 }], [T, { moto: null }], [T, { moto: '0' }], [T, { ...T, moto: 0 }, { moto: 0 }]]) assert.equal(F(...l), null);
  });
  await t('3c2b 乱数：返す・取り消す・入れ直す・直すを混ぜても、担当の和＋店＝日の売上、日の和＝残る額', () => {
    let x = 11; const R = (n) => (x = (x * 48271) % 2147483647) % n, naka = { kaeshi: 0, yame: 0, ire: 0, nao: 0, ng: 0 };
    for (let j = 0; j < 500; j++) {
      const p = 1 + R(9000); let k = S([CUT(), COL(), M(), W({ price: -p })], PY({ card: 16500 - p }), ['wakeru', 'tantou', 'mise'][R(3)]);
      for (let i = 0; i < 9; i++) {
        const s = k.sales[0]; Object.assign(k.shop, { henkinDare: ['tantou', 'mise'][R(2)], henkinHi: ['kaeshita', 'moto'][R(2)] }); const q = R(6), mae = BI(k); let r, moto;
        if (q < 2) r = apply(k, 'henkinYame', YA(k, { itsu: ['mae', 'ima'][R(2)] })); else if (q === 5) r = apply(k, 'naosu', NAO(k, { staffId: 'ab'[R(2)], lines: NAO(k).lines.map((l) => (l.staffId ? { ...l, staffId: 'ab'[R(2)] } : l)) }));
        else { const w = henkinWake(s, [0, 1, 2].filter(() => R(2)), 1 + R(3000)); if (!w.ok) continue; if (R(2) && s.henkin) moto = R(s.henkin.length); r = apply(k, 'henkinSuru', KA(k, w.gyo.map((g) => [g.ban, g.yen]), { kata: ['genkin', 'card'][R(2)], today: [D, D2, D3][R(3)], ...(moto !== undefined && { moto }) })); }
        if (!r.ok) { naka.ng++; assert.doesNotMatch(r.msg, /読めません/); continue; } naka[q < 2 ? 'yame' : q === 5 ? 'nao' : moto === undefined ? 'kaeshi' : 'ire']++; k = r.state; const z = k.sales[0], l = henkinOf(z) ?? assert.fail('読めない'), iki = l.filter((h) => !h.torikeshi), Y = (f) => iki.filter(f).reduce((n, h) => n + h.gyo.reduce((m, g) => m + g.yen, 0), 0);
        assert.equal(z.total - Y(() => true), nokoruGaku(z)); if (q === 5) assert.deepEqual(BI(k), mae); let wa = 0; for (const d of [D, D2, D3]) { const v = daySales(k, d).total, h = HT(k, d); assert.equal(Object.values(h[0]).reduce((n, y) => n + y, h[1]), v); assert.equal(v, (d === D ? z.total : 0) - Y((y) => (y.hi === 'moto' ? D : y.date) === d)); wa += v; } assert.equal(wa, nokoruGaku(z));
        const ne = iki.map((h) => { let y = l.indexOf(h); while (l[y].moto !== undefined) y = l[y].moto; return y; }); assert.equal(new Set(ne).size, ne.length);
      }
    }
    assert.ok(naka.kaeshi > 400 && naka.yame > 300 && naka.ire > 80 && naka.nao > 200 && naka.ng > 200, JSON.stringify(naka));
  });
  const MI = (st) => { const r = henkinMise(st.sales[0]); return r && [r.gyo.map((h) => [h.date, h.yen, h.kata, h.hitoName, h.hi]), r.nokori]; }, BE = (st) => [D, D2, D3].map((d) => betsuNoHenkin(st, d).map(({ s, h }) => [s.id, h.date, h.yen]));
  await t('3d1 期待値1〜5：返金は1件ずつ・足した順・返した日と引く日・取り消した物は出ない', () => {
    const st = E3(), CA = { kata: 'card' };
    assert.deepEqual(MI(st), [[], 16500]); assert.deepEqual(BE(st), [[], [], []]);
    const a = HS(st, [[2, 3300]], CA); assert.deepEqual(MI(a), [[[D2, 3300, 'カード', '青木', D2]], 13200]); assert.deepEqual(BE(a), [[], [['u1', D2, 3300]], []]);
    const b = HS(st, [[2, 3300]], { ...CA, today: D, now: 1400 }); assert.deepEqual(MI(b), [[[D, 3300, 'カード', '青木', D]], 13200]); assert.deepEqual(BE(b), [[], [], []]);
    const c = HS(HS(st, [[0, 1000]], { ...CA, today: D, now: 1400 }), [[2, 3300]], CA); assert.deepEqual(MI(c), [[[D, 1000, 'カード', '青木', D], [D2, 3300, 'カード', '青木', D2]], 12200]); assert.deepEqual(BE(c), [[], [['u1', D2, 3300]], []]);
    const m = structuredClone(st); m.shop.henkinHi = 'moto'; const d = HS(m, [[2, 3300]], CA); assert.deepEqual(MI(d), [[[D2, 3300, 'カード', '青木', D]], 13200]); assert.deepEqual(BE(d), [[], [['u1', D2, 3300]], []]);
    const e = YM(c); assert.deepEqual(MI(e), [[[D, 1000, 'カード', '青木', D]], 15500]); assert.deepEqual(BE(e), [[], [], []]); assert.deepEqual(MI(YM(e)), [[], 16500]);
    for (const [v, u] of [[a, [16500, -3300]], [b, [13200, 0]], [c, [15500, -3300]], [d, [13200, 0]]]) assert.deepEqual(BI(v).slice(0, 2), u);
  });
  await t('3d1 別の日の会計の返金は、返した時刻の順（会計の順ではない）', () => {
    const st = HS(E3(), [[2, 3300]], { kata: 'card', now: 900 }), k = structuredClone(st.sales[0]); k.id = 'u2'; k.henkin[0].time = 600; st.sales.push(k);
    assert.deepEqual(betsuNoHenkin(st, D2).map(({ s, h }) => [s.id, h.time]), [['u2', 600], ['u1', 900]]);
  });
  await t('3d1 期待値6：読めない返金は、額を出さない・レシートを出さない・会計を全部並べる', () => {
    const st = HS(E3(), [[2, 3300]], { kata: 'card' }), ok = reshito(st.sales[0]); assert.ok(ok.ok); assert.equal(ok.total, 16500); assert.deepEqual(henkinYomenai(st), []);
    for (const w of [5, null, [{ ...st.sales[0].henkin[0], gyo: [{ ban: 2, yen: 3301 }] }], [{ ...st.sales[0].henkin[0], nao: 1 }]]) {
      const k = structuredClone(st); k.sales[0].henkin = w; k.sales.push({ ...structuredClone(k.sales[0]), id: 'u2', date: null }, E3().sales[0]);
      assert.equal(henkinMise(k.sales[0]), null); assert.deepEqual(reshito(k.sales[0]), { ok: false, msg: '返金の控えを読めないので、レシートは出せません。' });
      assert.deepEqual(henkinYomenai(k).map((s) => s.id), ['u1', 'u2']); assert.deepEqual(betsuNoHenkin(k, D2), []); assert.equal(daySales(k, D).ok, false);
    }
  });
  // レジ3d2a 返金する窓に出す値（定め＝docs/regi-3d2a.md）
  const HJ = (st) => { const r = henHajime(st, 'u1'); assert.ok(r.ok, r.msg); return r; }, ER = (m, d, ...b) => b.reduce((v, x) => henErabu(m, v, x), d), HM = (st, m, d, o) => henMiru(st, m, d, o?.today ?? D2, 700);
  const AT = (r) => r.ato && [r.ato.yen, r.ato.hiku, r.ato.tan.map((v) => [v.na, v.yen]), r.ato.mise, r.ato.sashi], NG = (st, re) => { const r = henHajime(st, 'u1'); assert.equal(r.ok, false); assert.match(r.msg, re); };
  const OIL = [3300, D2, [['青木', -3300]], 0, 13200];
  await t('3d2a 期待値1・2：選ぶと額が入る・人も訳も印も無くても数が出る・2行に分ける・断りの字', () => {
    const st = E3(), mae = JSON.stringify(st), { m, d } = HJ(st);
    assert.deepEqual(d, { bans: [], yen: '', kata: 'card', wake: '', hito: '', tan: false }); assert.deepEqual([m.kazu, m.nao, m.hito[0]], [0, 0, ['a', '青木']]);
    const o = ER(m, { ...d, tan: true }, 2); assert.deepEqual([o.bans, o.yen, o.tan], [[2], 3300, false]);
    for (const kata of ['card', '', 'genkin']) assert.deepEqual(AT(HM(st, m, henKata(o, kata))), OIL);
    assert.deepEqual(HM(st, m, o).wake.map((g) => g.yen), [3300]); assert.deepEqual(HM(st, m, o).mita, { date: D2, dare: 'tantou', hi: 'kaeshita' });
    assert.deepEqual(HM(st, m, d).kata, [{ kata: 'genkin', ue: 16500 }, { kata: 'card', ue: 16500 }]);
    assert.deepEqual(HM(st, m, d).gyo.map((g) => [g.ban, g.qty, g.yen, g.nokori]), [[0, 1, 5500, 5500], [1, 1, 7700, 7700], [2, 1, 3300, 3300]]);
    const two = ER(m, d, 1, 0); assert.deepEqual([two.bans, two.yen], [[0, 1], 13200]);
    const r = HM(st, m, henYen(two, 6600)); assert.deepEqual(r.wake.map((g) => g.yen), [2750, 3850]); assert.deepEqual(AT(r), [6600, D2, [['青木', -2750], ['佐伯', -3850]], 0, 9900]);
    for (const [y, msg] of [[20000, '返せる額は¥13,200までです。'], ['', '返す額を確かめてください。'], [0, '返す額を確かめてください。'], [1.5, '返す額を確かめてください。']]) { const x = HM(st, m, henYen(two, y)); assert.deepEqual([x.msg, x.f, x.ato, x.wake], [msg, 'yen', null, []]); }
    const no0 = ER(m, d, 2, 2); assert.deepEqual([no0.bans, no0.yen], [[], '']); assert.deepEqual([HM(st, m, no0).msg, HM(st, m, no0).ato], ['返す行を選んでください。', null]);
    assert.equal(henKata({ ...d, tan: true }, 'genkin').tan, false); assert.equal(henYen({ ...d, tan: true }, 1).tan, false); assert.equal(JSON.stringify(st), mae);
    const kau = HS(st, [[2, 3300]], { kata: 'card' }); assert.deepEqual(BI(kau).slice(0, 2), [16500, -3300]);
  });
  await t('3d2a 期待値3：割引の3つの引き方・行に居ない主の担当も出る', () => {
    const A = (l, w, b, y) => { const st = S(l, null, w, { staffId: 'a' }); st.sales[0].lines.forEach((v) => { v.kbn = 'sejutsu'; }); const { m, d } = HJ(st), e = ER(m, d, b), r = HM(st, m, y ? henYen(e, y) : e); assert.equal(r.ato.tan.reduce((n, v) => n + v.yen, r.ato.mise), -r.ato.yen); return [r.gyo.find((g) => g.ban === b).nokori, AT(r)]; }, W3 = [CUT(), COL(), M(), W({ price: -1650 })];
    assert.deepEqual(A(W3, 'wakeru', 2), [2970, [2970, D2, [['青木', -2970]], 0, 11880]]);
    assert.deepEqual(A(W3, 'mise', 2), [2970, [2970, D2, [['青木', -3300]], 330, 11880]]);
    assert.deepEqual(A(W3, 'tantou', 1), [6930, [6930, D2, [['青木', 770], ['佐伯', -7700]], 0, 7920]]);
    assert.deepEqual(A([CUT({ staffId: 'b' }), COL(), W({ price: -1320 })], 'tantou', 1), [6930, [6930, D2, [['佐伯', -7700], ['青木', 770]], 0, 4950]]);
  });
  await t('3d2a 期待値4：返し方の初め・上限・全部返した後は開けない', () => {
    const st = E3({ genkin: 10000, point: 6500 }), { m, d } = HJ(st); assert.equal(d.kata, '');
    const z = ER(m, d, 0, 1, 2); assert.deepEqual(AT(HM(st, m, z)).slice(0, 2), [16500, D2]);
    const p = HM(st, m, henKata(z, 'point')); assert.deepEqual([p.msg, p.f, p.ato, p.wake], ['ポイントで返せる額は¥6,500までです。', 'kata', null, []]);
    const a = HS(st, [[0, 5500], [1, 1000]], { kata: 'point' }), h = HJ(a); assert.equal(h.d.kata, 'genkin'); assert.deepEqual(HM(a, h.m, h.d).kata, [{ kata: 'genkin', ue: 10000 }]); assert.deepEqual(HM(a, h.m, h.d).gyo.map((g) => g.nokori), [0, 6700, 3300]);
    assert.deepEqual(ER(h.m, h.d, 0).bans, []);
    NG(HS(a, [[1, 6700], [2, 3300]]), /^返せる額はありません。$/); assert.equal(HJ(E3({ genkin: 16500 })).d.kata, 'genkin'); assert.equal(HJ(E3({ card: 10000, qr: 6500 })).d.kata, '');
    for (const [k, v, re] of [['henkin', 5, /^返金の控えを読めません。返金していません。$/], ['naoshi', 5, /^直した跡を読めません。/], ['ryoshu', 5, /^領収書の控えを読めません。/], ['total', 1, /^この会計は読めません。/]]) { const x = E3(); x.sales[0][k] = v; NG(x, re); }
  });
  await t('3d2a 期待値5：どの日から・だれから。設定が読めない・時計が前の時は数を出さない', () => {
    const st = E3(), { m, d } = HJ(st), o = ER(m, d, 2), Q = (k, v) => { const x = structuredClone(st); x.shop[k] = v; return HM(x, m, o); };
    assert.deepEqual(AT(Q('henkinHi', 'moto')), [3300, D, [['青木', -3300]], 0, 13200]); assert.equal(Q('henkinHi', 'moto').mita.hi, 'moto');
    assert.deepEqual(AT(Q('henkinDare', 'mise')), [3300, D2, [], -3300, 13200]); assert.deepEqual([Q('henkinDare', 'x').ato, Q('henkinDare', 'x').mita], [null, null]);
    assert.equal(HM(st, m, o, { today: '2027-03-16' }).ato, null); assert.equal(HM(st, m, o, { today: D }).ato.hiku, D);
  });
  await t('3d2a 期待値6・乱数：窓の数＝口で保存した後の数（割引・跡・前の返金が重なる会計）', () => {
    const st0 = HS(E3(), [[0, 1000]], { kata: 'card' }), h0 = HJ(st0); assert.equal(HM(st0, h0.m, h0.d).gyo[0].nokori, 4500); assert.equal(HM(st0, h0.m, h0.d).mae.length, 1);
    let x = 7, kai = 0; const ran = (n) => (x = (x * 48271) % 2147483647) % n;
    for (let i = 0; i < 150; i++) {
      let st = S([CUT({ staffId: 'ab'[ran(2)] }), COL({ staffId: 'ab'[ran(2)] }), M(), W({ price: -1 - ran(5000) })], null, ['wakeru', 'tantou', 'mise'][ran(3)], { staffId: 'ab'[ran(2)] });
      if (ran(2)) st = run(st, NAO(st, { staffId: 'ab'[ran(2)], lines: st.sales[0].lines.map((l, ban) => ({ ban, qty: l.qty, price: ban ? l.price : 5000, staffId: l.src === 'disc' ? null : 'ab'[ran(2)] })), pays: PY({ genkin: st.sales[0].total - 500 }), azukari: st.sales[0].total - 500, shown: st.sales[0].total - 500 }), 'naosu');
      st.shop.henkinDare = ['tantou', 'mise'][ran(2)]; st.shop.henkinHi = ['kaeshita', 'moto'][ran(2)];
      for (let j = 0; j < 3; j++) {
        const { m, d } = HJ(st), bans = m.moto.lines.map((l, b) => b).filter((b) => m.moto.lines[b].src !== 'disc' && ran(2)), e = ER(m, d, ...bans); if (!e.bans.length) continue;
        const v = HM(st, m, henYen(e, 1 + ran(e.yen))); if (nokoruGaku(m.moto) === v.ato.yen) break;
        const HI = (k) => { const r = hiTantou(k, v.ato.hiku); return [r.staff.a ?? 0, r.staff.b ?? 0, r.mise]; }, mae = HI(st);
        st = HS(st, v.wake.map((g) => [g.ban, g.yen]), { kata: 'genkin', wake: 'hoka' }); const w = henkinWari(st.sales[0]).at(-1), T = (id) => v.ato.tan.find((q) => q.id === id)?.yen ?? 0; kai++;
        assert.deepEqual([v.ato.yen, v.ato.hiku, T('a'), T('b'), v.ato.mise, v.ato.sashi], [w.yen, w.hi, w.staff.a || 0, w.staff.b || 0, w.mise, nokoruGaku(st.sales[0])]);
        assert.deepEqual(HI(st), [mae[0] + T('a'), mae[1] + T('b'), mae[2] + v.ato.mise]);
      }
    }
    assert.ok(kai > 200, String(kai));
  });
  await t('3d2a 期待値7・8：開いた後に会計が変わる・消えても開いた時の値・同じ名は担当と番で分ける', () => {
    const st = E3(), { m, d } = HJ(st), o = ER(m, d, 2), kie = structuredClone(st); kie.sales = [];
    assert.notEqual(m.moto, st.sales[0]); assert.deepEqual(m.moto, st.sales[0]);
    for (const v of [HS(st, [[2, 3300]], { kata: 'card' }), kie]) assert.deepEqual([AT(HM(v, m, o)), HM(v, m, o).msg], [OIL, null]);
    const s2 = S([CUT(), CUT({ staffId: 'b' }), CUT()]), h = HJ(s2), r = HM(s2, h.m, ER(h.m, h.d, 1)); assert.deepEqual(r.gyo.map((g) => g.na), ['カット（青木）', 'カット（佐伯）', 'カット（青木） 2つ目']);
    assert.deepEqual([r.wake[0].na, r.ato.tan.map((v) => v.na)], ['カット（佐伯）', ['佐伯']]);
  });
  // レジ3d2m 返金を押した時に渡す物と、口の mita（定め＝docs/regi-3d2m.md）
  const OS = (st, m, d, mieta) => { const r = HM(st, m, d), o = henOsu(r, m, d, mieta === undefined ? r.mita : mieta); assert.ok(o.ok, o.msg); return { ...o.a, today: D2, now: 700 }; }, NO = (st, a, re, f) => { const mae = JSON.stringify(st); no(st, a, re, f, 'henkinSuru'); assert.equal(JSON.stringify(st), mae); };
  const KAWA = /^返金の日か、返金の設定が変わりました。もう一度確かめてください。$/, HOKA = /^ほかの画面で会計が変わっています。/, YOI = (m, d, o) => ({ ...ER(m, d, 2), wake: 'henpin', hito: 'a', tan: true, ...o });
  await t('3d2m 期待値1・3・4：足りない物は口が断る・揃えば通る・2回目は断る・額の断りは化けない', () => {
    const st = E3(), { m, d } = HJ(st), y = YOI(m, d);
    for (const [o, re, f] of [[{ tan: false }, /^カードの端末でも取り消してから、印を付けてください。$/, 'tanmatsu'], [{ wake: '' }, /^返金の訳を選んでください。$/, 'wake'], [{ hito: '' }, /^返金した人を選んでください。$/, 'hito'], [{ kata: '' }, /^返し方を選んでください。$/, 'kata']]) NO(st, OS(st, m, { ...y, ...o }), re, f);
    const a = OS(st, m, y), go = run(st, a, 'henkinSuru'); assert.deepEqual(BI(go).slice(0, 2), [16500, -3300]); NO(go, a, HOKA);
    NO(run(st, NAO(st, { staffId: 'b' }), 'naosu'), a, HOKA); const kie = structuredClone(st); kie.sales = []; NO(kie, a, /^この会計は読めません。返金していません。$/);
    const n2 = HJ(go), y2 = { ...ER(n2.m, n2.d, 0), wake: 'gaku', hito: 'b', tan: true }; assert.equal(nokoruGaku(run(go, OS(go, n2.m, y2), 'henkinSuru').sales[0]), 7700);
    const e = henYen(ER(m, d, 0, 1), 20000); assert.deepEqual(henOsu(HM(st, m, e), m, e, null), { ok: false, msg: '返せる額は¥13,200までです。', f: 'yen' });
  });
  await t('3d2m 期待値2・5：描いた後に設定か日が変わる・出していない時は断る。欄が無い呼びは今のまま', () => {
    const st = E3(), { m, d } = HJ(st), y = YOI(m, d), mieta = HM(st, m, y).mita;
    for (const [k, v] of [['henkinDare', 'mise'], ['henkinHi', 'moto']]) { const x = structuredClone(st); x.shop[k] = v; NO(x, OS(x, m, y, mieta), KAWA); assert.ok(run(x, OS(x, m, y), 'henkinSuru')); }
    NO(st, { ...OS(st, m, y), today: D3 }, KAWA); NO(st, OS(st, m, y, null), KAWA); const r = HM(st, m, y); assert.equal(henOsu(r, m, y).a.mita, null); NO(st, { ...henOsu(r, m, y).a, today: D2, now: 700 }, KAWA);
    const { mita, ...furui } = OS(st, m, y); assert.ok(mita); assert.equal(run(st, { ...furui, today: D3 }, 'henkinSuru').sales[0].henkin.length, 1);
  });
  // レジ3d2c 返金の取り消しで画面に出す値（定め＝docs/regi-3d2c.md）。正解は手計算の字
  const YMI = (st) => ({ kazu: henkinKazu(st.sales[0]), nao: st.sales[0].naoshi?.length ?? 0 }), YH = (st, mita = YMI(st)) => { const mae = JSON.stringify(st), r = yameHajime(st, 'u1', mita); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(st), mae); return r; };
  const YV = (m) => { const mae = JSON.stringify(m), v = yameMiru(m); assert.equal(JSON.stringify(m), mae); return v; }, YG = (st, re, mita = YMI(st), id = 'u1') => { const r = yameHajime(st, id, mita); assert.equal(r.ok, false); assert.match(r.msg, re); assert.equal(r.m, undefined); };
  const YT = (v) => v.ato && [v.ato.yen, v.ato.hiku, v.ato.dare, v.ato.tan.map((x) => [x.na, x.yen]), v.ato.mise], YO = (st, r, o) => run(st, { ...yameOsu(r.m, { hito: 'b', tan: true, itsu: 'mae' }), today: D3, now: 800, ...o }, 'henkinYame'), RI = (st) => henRireki(st.sales[0]);
  await t('3d2c 1：カードの1件を取り消す前に出す数と、取り消した後の日ごと・担当ごとの数', () => {
    const st = HS(E3(), [[2, 3300]], { kata: 'card' }), x = YH(st), v = YV(x.m); assert.deepEqual(BI(st), [16500, -3300, 0]); assert.deepEqual(HT(st, D2), [{ a: -3300 }, 0]);
    assert.deepEqual([x.m.mae, x.m.kata, x.d], [0, 'card', { hito: '', tan: false, itsu: '' }]); assert.deepEqual(x.m.h, RI(st)[0]); assert.deepEqual([v.h.date, v.h.yen, v.h.kata, v.h.shina, v.h.tori], [D2, 3300, 'カード', [{ na: 'ヘアオイル', yen: 3300 }], null]);
    assert.deepEqual(YT(v), [3300, D2, 'tantou', [['青木', 3300]], 0]); assert.deepEqual([v.total, v.nokoru, v.mada], [16500, { gyo: [], nokori: 16500 }, false]);
    no(st, { ...yameOsu(x.m, x.d), today: D3, now: 800 }, /^取り消した人を選んでください。$/, 'hito', 'henkinYame'); no(st, { ...yameOsu(x.m, { hito: 'b', tan: false, itsu: 'mae' }), today: D3, now: 800 }, /^カードの端末の記録と合わせてから/, 'tanmatsu', 'henkinYame');
    const y = YO(st, x); assert.deepEqual(BI(y), [16500, 0, 0]); assert.deepEqual(HT(y, D2), [{}, 0]); assert.deepEqual(HT(y, D), [{ a: 8800, b: 7700 }, 0]); assert.deepEqual(RI(y)[0].tori, { date: D3, time: 800, hitoName: '佐伯', itsu: 'mae' }); assert.equal(RI(y)[0].yen, 3300); assert.equal(ryoshuDaseru(st.sales[0]).msg, '返金した会計の領収書は出せません。'); assert.equal(ryoshuDaseru(y.sales[0]).ok, true); YG(y, /^取り消す返金がありません。$/);
    assert.deepEqual(BI(YO(st, x, { today: D })), [16500, 0, 0]); // 返した日より前の日の時計でも通る（3c2b）
  });
  await t('3d2c 2・8：2件は後ろから。釦を描いた後に返金が増えたら開かない', () => {
    const a = HS(E3(), [[0, 1000]], { kata: 'card' }), furui = YMI(a), b = HS(a, [[1, 2300]], { kata: 'card' }), KW = /^ほかの画面で会計が変わっています。開き直して確かめてください。$/;
    YG(b, KW, furui); YG(b, KW, null); YG(b, KW, {}); YG(b, KW, { kazu: '2', nao: 0 }); YG(b, KW, { kazu: 2, nao: 1 }); YG(b, /^この会計は読めません。取り消していません。$/, YMI(b), 'nai');
    const x = YH(b), v = YV(x.m); assert.deepEqual([x.m.mae, v.mae, v.h.ban, v.h.yen], [1, 1, 1, 2300]); assert.deepEqual(YT(v), [2300, D2, 'tantou', [['佐伯', 2300]], 0]); assert.deepEqual([v.nokoru.nokori, v.nokoru.gyo.map((g) => g.yen)], [15500, [1000]]);
    const c = YO(b, x), z = YH(c); assert.deepEqual([z.m.h.ban, z.m.h.yen, z.m.mae], [0, 1000, 0]); assert.deepEqual(BI(c), [16500, -1000, 0]); assert.equal(YV(z.m).nokoru.nokori, 16500); no(c, { ...yameOsu(x.m, { hito: 'b', tan: true }), today: D3, now: 800 }, KW, undefined, 'henkinYame'); assert.deepEqual(BI(YO(c, z)), [16500, 0, 0]);
  });
  await t('3d2c 3：戻る先は返した時の設定。今の設定を替えても同じ', () => {
    const s = E3(); s.shop.henkinDare = 'mise'; s.shop.henkinHi = 'moto'; const st = HS(s, [[2, 3300]], { kata: 'card' }); assert.deepEqual(BI(st), [13200, 0, 0]); st.shop.henkinDare = 'tantou'; st.shop.henkinHi = 'kaeshita';
    const x = YH(st), v = YV(x.m); assert.deepEqual(YT(v), [3300, D, 'mise', [], 3300]); assert.ok(YV(YH(HS(E3(), [[2, 3300]], { kata: 'card' })).m).ato.mise === 0 && !Object.is(YV(YH(HS(E3(), [[2, 3300]], { kata: 'card' })).m).ato.mise, -0)); assert.deepEqual(BI(YO(st, x)), [16500, 0, 0]); assert.deepEqual(HT(YO(st, x), D), [{ a: 8800, b: 7700 }, 0]);
    const w = HS(S([CUT(), COL(), { src: 'disc', kbn: 'sejutsu', name: '割引', price: -1200, qty: 1 }], PY({ card: 12000 }), 'mise'), [[0, 5000]], { kata: 'card' }), o = YH(w); assert.deepEqual(HT(w, D2), [{ a: -5500 }, 500]); assert.deepEqual(YT(YV(o.m)), [5000, D2, 'tantou', [['青木', 5500]], -500]); assert.deepEqual(HT(YO(w, o), D2), [{}, 0]); assert.deepEqual(HT(YO(w, o), D), [{ a: 5500, b: 7700 }, -1200]); // 割引1,200 は店が持つ。カット 5,500 の割引分は 500
  });
  await t('3d2c 4：古い画面が行を直して読めない会計は、2回で戻る。読めない数は null', () => {
    const b = HS(HS(E3(), [[0, 1000]], { kata: 'card' }), [[0, 700]], { kata: 'card' }), k = FURUI(b, { lines: NAO(b).lines.map((g) => (g.ban ? g : { ...g, price: 5600 })), shown: 16600, pays: PY({ card: 16600 }) });
    const x = YH(k), v = YV(x.m); assert.deepEqual([v.ato, v.nokoru, v.mada, v.h.yen, v.mae], [null, null, true, 700, 1]); const c = YO(k, x), z = YH(c), w = YV(z.m); assert.deepEqual([w.ato, w.mada, w.nokoru, w.h.yen], [null, false, { gyo: [], nokori: 16600 }, 1000]); assert.deepEqual(BI(YO(c, z)), [16600, 0, 0]);
    for (const h of [[], null, [{}]]) { const q = structuredClone(b); q.sales[0].henkin = h; assert.equal(henRireki(q.sales[0]), null); YG(q, /^返金の控えを読めません。取り消していません。$/, { kazu: 2, nao: 0 }); } assert.deepEqual(RI(E3()), []); YG(E3(), /^取り消す返金がありません。$/);
  });
  await t('3d2c 5・9：品の名と額は返した時のまま（同じ名の行・2行・後で行と担当を直す）', () => {
    const a = HS(S([CUT(), CUT({ src: 'menu', staffId: 'b' }), M()], PY({ card: 14300 })), [[0, 1000], [1, 700]], { kata: 'card' }), SH = [{ na: 'カット（青木）', yen: 1000 }, { na: 'カット（佐伯）', yen: 700 }]; assert.deepEqual(RI(a)[0].shina, SH);
    const tan = run(a, NAO(a, { lines: NAO(a).lines.map((g) => ({ ...g, staffId: 'b' })) }), 'naosu'); assert.equal(tan.sales[0].lines[0].staffId, 'b'); assert.deepEqual(RI(tan)[0].shina, SH);
    const y = YO(a, YH(a)), n = run(y, NAO(y, { lines: NAO(y).lines.slice(1), shown: 8800, pays: PY({ card: 8800 }) }), 'naosu'); assert.equal(n.sales[0].lines.length, 2); assert.deepEqual(RI(n)[0].shina, SH); assert.equal(RI(n)[0].yen, 1700);
  });
  // レジ3d2e 入れ直し（定め＝docs/regi-3d2e.md）。会計は D(17日)、返金は D2(18日)、取り消しと入れ直しは D3(20日)
  const IM = (st, ban) => ({ ban, ...YMI(st) }), IH = (st, ban = 0, today = D3) => { const r = henHajime(st, 'u1', IM(st, ban), today); assert.ok(r.ok, r.msg); return r; }, IV = (st, r, d) => henMiru(st, r.m, { ...r.d, ...d }, D3, 800);
  const IO = (st, r, d) => { const e = { ...r.d, tan: true, ...d }, v = IV(st, r, e), o = henOsu(v, r.m, e, v.mita); assert.ok(o.ok, o.msg); return run(st, { ...o.a, today: D3, now: 800 }, 'henkinSuru'); }, KESHI = (st) => YO(st, YH(st)), CA = { kata: 'card' };
  await t('3d2e 1・2・3：前の返金の日と設定で入る。窓の数と保存した後の数は手計算の字', () => {
    const a = KESHI(HS(E3(), [[2, 3000]], CA)); a.shop.henkinDare = 'mise'; a.shop.henkinHi = 'moto'; assert.deepEqual(BI(a), [16500, 0, 0]);
    const r = IH(a); assert.deepEqual(r.d, { bans: [2], yen: 3000, kata: 'card', wake: 'henpin', hito: 'a', tan: false }); const v = IV(a, r, { yen: 3300 });
    assert.deepEqual([v.mita, v.ato.yen, v.ato.hiku, v.ato.tan.map((x) => [x.na, x.yen]), v.ato.mise, v.ato.sashi], [{ date: D2, dare: 'tantou', hi: 'kaeshita' }, 3300, D2, [['青木', -3300]], 0, 13200]);
    const b = IO(a, r, { yen: 3300 }), h = b.sales[0].henkin[1]; assert.deepEqual([h.moto, h.date, h.time, h.hitoId], [0, D2, 700, 'a']); assert.deepEqual(BI(b), [16500, -3300, 0]); assert.deepEqual(HT(b, D2), [{ a: -3300 }, 0]);
    a.shop.henkinDare = 'nani'; assert.equal(IV(a, r, { yen: 3300 }).ato.sashi, 13200); a.shop.henkinDare = 'mise';
    const x = henHajime(a, 'u1'), e = { ...x.d, bans: [2], yen: 3300, wake: 'gaku', hito: 'a', tan: true }, w = henMiru(a, x.m, e, D3, 800), o = henOsu(w, x.m, e, w.mita); assert.equal('moto' in o.a, false); assert.deepEqual(BI(run(a, { ...o.a, today: D3, now: 800 }, 'henkinSuru')), [13200, 0, 0]);
    const c = KESHI(HS(E3(), [[0, 2750], [1, 3850]], CA)), q = IH(c); assert.deepEqual([q.d.bans, q.d.yen], [[0, 1], 6600]); assert.deepEqual(IO(c, q, { yen: 5500 }).sales[0].henkin[1].gyo, [{ ban: 0, yen: 2292 }, { ban: 1, yen: 3208 }]);
  });
  await t('3d2e 4・9：割り振りが前と違うか、行を直した会計は、行も額も空で始まる', () => {
    for (const [l, ato] of [[[[0, 2750], [1, 3850]], [[0, 5000]]], [[[0, 2750], [2, 1650]], [[2, 3300]]]]) { const a = HS(KESHI(HS(E3(), l, CA)), ato, CA), r = IH(a); assert.deepEqual([r.d.bans, r.d.yen, r.d.kata, r.d.wake], [[], '', 'card', 'henpin']); assert.match(IV(a, r).msg, /^返す行を選んでください。$/); }
    const k = KESHI(HS(E3(), [[0, 1000]], CA)), n = run(k, NAO(k, { lines: NAO(k).lines.map((g) => (g.ban ? g : { ...g, price: 5600 })), shown: 16600, pays: PY({ card: 16600 }) }), 'naosu'), r = IH(n); assert.deepEqual([r.d.bans, r.d.yen, r.m.ire.h.shina], [[], '', [{ na: 'カット', yen: 1000 }]]);
    assert.deepEqual(BI(IO(n, r, { bans: [0], yen: 1100 })), [16600, -1100, 0]);
  });
  await t('3d2e 5・6：使った番・古い釦・開いたままの窓は断る。入れ直した方を取り消すと、その番から', () => {
    const N = (st) => ireNaoseru(st.sales[0], D3), KW = /^ほかの画面で会計が変わっています。開き直して確かめてください。$/, HG = (st, re, ire, today = D3) => { const r = henHajime(st, 'u1', ire, today); assert.equal(r.ok, false); assert.match(r.msg, re); assert.equal(r.m, undefined); };
    const a = KESHI(KESHI(HS(HS(E3(), [[0, 1000]], CA), [[1, 2000]], CA))); assert.deepEqual(N(a), [0, 1]); const r = IH(a, 1), b = IO(a, r); assert.deepEqual([N(b), BI(b)], [[0], [16500, -2000, 0]]);
    HG(b, KW, IM(a, 0)); HG(b, KW, null); HG(b, KW, { ...IM(b, 0), kazu: '3' }); HG(b, ERABI, IM(b, 1)); HG(b, ERABI, IM(b, 2)); HG(b, ERABI, IM(b, '0')); HG(b, ERABI, IM(b, 9));
    const e = { ...r.d, tan: true }, v = IV(a, r, e); no(b, { ...henOsu(v, r.m, e, v.mita).a, today: D3, now: 800 }, KW, undefined, 'henkinSuru'); const c = KESHI(b); assert.deepEqual(N(c), [0, 2]); assert.deepEqual(BI(IO(c, IH(c, 2))), [16500, -2000, 0]); assert.deepEqual(ireNaoseru({ ...a.sales[0], henkin: [{}] }, D3), []); assert.deepEqual(N(E3()), []);
  });
  await t('3d2e 7・10：返し方が今は出せなければ空（現金にしない）。先の日付は入れ直さない。居ない人は空', () => {
    const a = HS(KESHI(HS(E3({ genkin: 10000, card: 6500 }), [[2, 3000]], CA)), [[0, 5500], [1, 1000]], CA), r = IH(a); assert.deepEqual([r.d.kata, r.d.bans, r.d.yen], ['', [2], 3000]); const e = { ...r.d, tan: true }, v = IV(a, r, e); no(a, { ...henOsu(v, r.m, e, v.mita).a, today: D3, now: 800 }, /^返し方を選んでください。$/, 'kata', 'henkinSuru');
    const s = HS(E3(), [[2, 3300]], { ...CA, today: '2027-03-28' }), k = run(s, YA(s, { today: D2 }), 'henkinYame'); assert.deepEqual([ireNaoseru(k.sales[0], D2), ireNaoseru(k.sales[0], '2027-03-28'), ireNaoseru(k.sales[0])], [[], [0], []]); assert.equal(henHajime(k, 'u1', IM(k, 0), D2).ok, false);
    const d = KESHI(HS(E3(), [[2, 3300]], CA)); d.staff.find((p) => p.id === 'a').del = true; assert.equal(IH(d).d.hito, '');
  });
  // レジ3d3a 返金の控えの紙（定め＝docs/regi-3d3a.md）。数は手計算
  const MISE = { name: '店', addr: '住所', tel: '000', toroku: 'T1234567890123' }, EK = (o) => { const k = E3(); Object.assign(k.sales[0], { shop: { ...MISE }, custName: ' 高田 ', ...o }); return k; }, KM = (st, ban = 0) => { const mae = JSON.stringify(st), r = henkinKami(st.sales[0], ban); assert.equal(JSON.stringify(st), mae); return r; }, KZ = (st, ban) => { const r = KM(st, ban); assert.ok(r.ok, r.msg); return [r.yen, r.tax]; }, KN = (st, ban, msg) => assert.deepEqual([KM(st, ban).ok, KM(st, ban).msg], [false, msg]);
  await t('3d3a 1・2・3・5：税は累計の差。取り消した番が間に在っても自分の番の税。日付は前の返金の日', () => {
    assert.deepEqual(KM(HS(EK(), [[2, 3300]], CA)), { ok: true, ...MISE, tarinai: null, atena: '高田', date: D2, motoDate: D, gyo: [{ na: EK().sales[0].lines[2].name, yen: 3300 }], yen: 3300, tax: 300, kata: 'card', inv: true, dashi: null, watasu: false, hoka: [] });
    const a = HS(HS(EK(), [[2, 3000]], CA), [[0, 2750], [1, 3850]], CA); assert.deepEqual([KZ(a, 0), KZ(a, 1)], [[3000, 273], [6600, 600]]);
    const k = KESHI(a), b = IO(k, IH(k, 1)); assert.deepEqual([KZ(b, 0), KZ(b, 2), KM(b, 2).date], [[3000, 273], [6600, 600], D2]); KN(b, 1, 'この返金は取り消されています。');
    const c = HS(b, [[0, 1000]], { ...CA, today: D3 }); assert.deepEqual([0, 2, 3].map((v) => KZ(c, v)), [[3000, 273], [6600, 600], [1000, 91]]); // 後ろにもう1件在っても自分の税（627−536）
    assert.deepEqual(KZ(HS(EK(), [[0, 5500], [1, 7700], [2, 3300]], CA), 0), [16500, 1500]);
  });
  await t('3e 番号を外す：返金の控えから番号・適格・1万円の知らせが消える', () => {
    const s = HS(EK(), [[0, 5500], [1, 7700]], CA), a = KM(s), r = run(s, { id: s.sales[0].id, kazu: 0, today: D3, now: 1 }, 'hazusu'), b = KM(r);
    assert.deepEqual([a.yen, a.toroku, a.inv, a.watasu], [13200, 'T1234567890123', true, true]); assert.deepEqual(b, { ...a, toroku: '', inv: false, watasu: false, dashi: D3 });
  });
  await t('3d3a 4：番号なし・未設定・出し直し・写しなし', () => {
    const inv = (toroku) => { const r = KM(HS(EK({ shop: { ...MISE, toroku } }), [[2, 3300]], CA)); return [r.ok, r.toroku, r.inv, r.tarinai]; };
    assert.deepEqual([inv(''), inv(null)], [[true, '', false, null], [true, '', false, 'toroku']]);
    const k = HS(EK({ shop: { ...MISE, toroku: null } }), [[2, 3300]], CA); Object.assign(k.shop, { toroku: 'T1234567890123' }); assert.equal(KM(k).inv, false); k.sales[0].saihakko = [{ date: D3, time: 1, shop: { ...MISE, name: '新しい店' } }]; assert.deepEqual([KM(k).name, KM(k).toroku, KM(k).inv], ['新しい店', 'T1234567890123', true]);
    const n = HS(EK(), [[2, 3300]], CA); delete n.sales[0].shop; KN(n, 0, 'この会計には、お店の情報が残っていません。');
  });
  await t('3d3a 6・8：同じ名は1行で担当の名は出ない。行を外した後も返した時の名', () => {
    const f = S([CUT(), CUT({ staffId: 'b' })], PY({ card: 11000 })); f.sales[0].shop = { ...MISE }; const r = KM(HS(f, [[0, 5500], [1, 5500]], CA)); assert.deepEqual(r.gyo, [{ na: f.sales[0].lines[0].name, yen: 11000 }]); assert.ok(!/青木|佐伯/.test(JSON.stringify(r)));
    const k = HS(EK(), [[2, 3300]], CA); k.sales[0].staffId = 'b'; k.sales[0].staffName = '佐伯'; assert.deepEqual(KZ(k, 0), [3300, 300]);
    // カットを返して取り消し→カットの行を外す（番が1つずつ詰まる）→今の番0（カラー）を返す
    const g = KESHI(HS(EK(), [[0, 1000]], CA)), u = g.sales[0], [, co, oil] = u.lines, T = co.price + oil.price, e = run(g, { id: 'u1', kazu: 0, mai: 0, nao: 0, hitoId: 'a', wake: 'oshi', staffId: u.staffId, pays: { ...u.pays, card: T }, azukari: null, shown: T, lines: [1, 2].map((ban) => ({ ban, qty: 1, price: u.lines[ban].price, staffId: u.lines[ban].staffId })), today: D3, now: 900 }, 'naosu');
    assert.equal(e.sales[0].lines[0].name, co.name); const b = HS(e, [[0, 500]], { ...CA, today: D3 }); assert.equal(KM(b, 1).gyo[0].na, co.name); const nao = structuredClone(b); delete nao.sales[0].henkin[0].torikeshi; assert.equal(henkinKami(nao.sales[0], 0).ok, false); // 行を外した会計の古い返金が生き返っても、違う名では刷らない
  });
  await t('3d3a 7：断り', () => {
    const k = HS(EK(), [[2, 3300]], CA); for (const b of [1, -1, null, 'len', '']) KN(k, b, 'この返金は見つかりません。'); KN(EK(), 0, 'この返金は見つかりません。'); KN(KESHI(k), 0, 'この返金は取り消されています。');
    assert.equal(henkinKami(undefined, 0).msg, 'この会計は見つかりません。'); const y = structuredClone(k); y.sales[0].henkin[0].gyo = []; KN(y, 0, '返金の控えを読めないので、紙は出せません。'); y.sales[0].total = 'x'; KN(y, 0, 'この会計は読めません。');
  });
  await t('3d3n 1〜5：1万円は、会計の生きている返金の和で見る。ほかの控えは番で開ける', () => {
    const W = (st, ban = 0) => { const v = KM(st, ban); assert.ok(v.ok, v.msg); return [v.watasu, v.hoka]; }, A = [[0, 5500], [1, 2500]], B = [[1, 5200], [2, 3300]];
    assert.deepEqual([W(HS(EK(), [[0, 5500], [1, 4500]], CA)), W(HS(EK(), [[0, 5500], [1, 4499]], CA))], [[true, []], [false, []]]);
    const a = HS(EK(), A, CA), b = HS(a, B, { ...CA, today: D3 }); assert.deepEqual([W(a), W(b), W(b, 1)], [[false, []], [true, [{ ban: 1, date: D3, yen: 8500 }]], [true, [{ ban: 0, date: D2, yen: 8000 }]]]); assert.deepEqual([KZ(b, 0), KZ(b, 1)], [[8000, 728], [8500, 772]]);
    const k = KESHI(b); assert.deepEqual(W(k), [false, []]); assert.deepEqual(W(IO(k, IH(k, 1))), [true, [{ ban: 2, date: D3, yen: 8500 }]]);
    for (const toroku of ['', null]) { const s = HS(EK({ shop: { ...MISE, toroku } }), [[0, 5500], [1, 7700], [2, 3300]], CA); assert.equal(W(s)[0], false); s.sales[0].saihakko = [{ date: D3, time: 1, shop: { ...MISE } }]; assert.deepEqual([W(s)[0], KM(s).tarinai, KM(s).dashi], [true, null, D3]); }
  });
  await t('3d3b：控えを出せるか・今回を足した1万円・保存した1件の番', () => {
    const X = (st, yen, bans = [0, 1]) => { const x = henHajime(st, 'u1'); assert.ok(x.ok, x.msg); return henMiru(st, x.m, { ...x.d, bans, yen, kata: 'card' }, D3, 800).hikae; }, W = (...a) => X(...a).watasu;
    assert.deepEqual([X(EK(), 9999), X(EK(), 10000), X(EK(), 99999), X(EK(), null)], [false, true, false, false].map((watasu) => ({ msg: null, watasu })));
    const a = HS(EK(), [[0, 5500], [1, 2500]], CA); assert.deepEqual([W(a, 1999, [1]), W(a, 2000, [1]), W(KESHI(a), 9000)], [false, true, false]);
    for (const toroku of ['', null]) assert.deepEqual(X(EK({ shop: { ...MISE, toroku } }), 13200), { msg: null, watasu: false });
    assert.deepEqual(X(EK({ shop: undefined }), 13200), { msg: 'この会計には、お店の情報が残っていません。', watasu: false }); assert.deepEqual(X(EK({ shop: { ...MISE, name: '' } }), 13200), { msg: 'レシートを読めません。', watasu: false });
    const B = (st) => apply(st, 'henkinSuru', KA(st, [[2, 100]], CA)).ban; assert.deepEqual([B(EK()), B(a), B(KESHI(a))], [0, 1, 1]);
  });
  // レジ4a（定め＝docs/regi-4a.md）
  const U4 = (st, id, today, pays) => { const p = PY(pays), yen = p.genkin + p.card + p.qr + p.point; return run(st, nashi({ id, today, lines: [F({ price: yen })], pays: p, azukari: p.genkin || null, shown: yen })); };
  const HI4 = (st) => [['g1', 12000], ['g2', 12500], ['g3', 5000], ['g4', 20000]].reduce((k, [id, genkin]) => U4(k, id, '2027-03-14', { genkin }), [['c1', 1900], ['c2', 10000], ['c3', 15000], ['c4', 5000]].reduce((k, [id, card]) => U4(k, id, '2027-03-14', { card }), [['q1', 800], ['q2', 30000]].reduce((k, [id, qr]) => U4(k, id, '2027-03-14', { qr }), st)));
  const NA4 = { genkin: 0, card: 0, qr: 0, point: 0 };
  await t('4a 期待値1・2・7：日と月の売上を払い方ごとに・件数', () => {
    const a = HI4(base()), z = { ok: true, count: 10, total: 112200, kata: { genkin: 49500, card: 31900, qr: 30800, point: 0 }, ken: { genkin: 4, card: 4, qr: 2, point: 0 } }; assert.deepEqual(hiKata(a, '2027-03-14'), z); assert.deepEqual(daySales(a, '2027-03-14'), { ok: true, count: 10, total: 112200 });
    assert.deepEqual(hiKata(U4(base(), 'p', D, { genkin: 16000, point: 500 }), D), { ok: true, count: 1, total: 16500, kata: { ...NA4, genkin: 16000, point: 500 }, ken: { ...NA4, genkin: 1, point: 1 } });
    const m = U4(U4(U4(a, 'x1', '2027-03-01', { genkin: 1000 }), 'x2', '2027-02-28', { genkin: 9999 }), 'x3', '2027-03-15', { genkin: 500 });
    assert.deepEqual(tsukiKei(m, '2027-03-14'), { ok: true, count: 11, total: 113200, kata: { genkin: 50500, card: 31900, qr: 30800, point: 0 }, ken: { genkin: 5, card: 4, qr: 2, point: 0 } }); assert.deepEqual(hiKata(m, '2027-03-14'), z);
    assert.deepEqual(hiKata(m, '2027-03-13'), { ok: true, count: 0, total: 0, kata: NA4, ken: NA4 });
  });
  await t('4a 期待値3：カードの会計を、後の日に現金で返す（返した日の店・会計の日の店）', () => {
    for (const [hi, moto, ato] of [['kaeshita', [5500, { ...NA4, card: 5500 }], [-5500, { ...NA4, genkin: -5500 }]], ['moto', [0, { ...NA4, genkin: -5500, card: 5500 }], [0, NA4]]]) {
      const st = S([CUT()], PY({ card: 5500 })); st.shop.henkinHi = hi; const a = HS(st, [[0, 5500]], { today: D3 }), g = (d) => { const k = hiKata(a, d); return [k.total, k.kata]; };
      assert.deepEqual([g(D), g(D3)], [moto, ato], hi); assert.deepEqual([hiKata(a, D).count, hiKata(a, D).ken.card, hiKata(a, D3).count, hiKata(a, D3).ken.genkin], [1, 1, 0, 0]); assert.deepEqual([tsukiKei(a, D3).total, tsukiKei(a, D3).kata], [0, { ...NA4, genkin: -5500, card: 5500 }]);
    }
  });
  await t('4a 期待値4・5：印は入れた時の締めの数。直す・戻す・外す・取り消すでは動かず、入れ直しは前の印を写す', () => {
    const st = base(); st.shime = [{}, {}]; assert.equal(U4(st, 'a1', D, { genkin: 100 }).sales[0].smn, 2); assert.equal(U4(base(), 'a1', D, { genkin: 100 }).sales[0].smn, 0);
    const e = E3(); e.sales[0].smn = 2; e.shime = [{}, {}, {}]; const nk = run(e, NAO(e, { pays: PY({ genkin: 16500 }), azukari: 16500 }), 'naosu'); assert.equal(nk.sales[0].naoshi.length, 1); assert.deepEqual([nk.sales[0].smn, hiKata(nk, D).kata], [2, { ...NA4, genkin: 16500 }]);
    for (const [op, k] of [['modosu', DS(MS(null), MS(BAN1), [SD(MS(BAN1))])], ['hazusu', DS(MS(BAN1), MS(''))]]) { k.sales[0].smn = 2; k.shime = [{}, {}, {}]; const r = run(k, DA(k), op); assert.notDeepEqual(r.sales[0], k.sales[0]); assert.equal(r.sales[0].smn, 2, op); }
    const b = E3(); b.shime = [{}]; const h = HS(b, [[0, 3000]], { kata: 'card' }); assert.deepEqual([h.sales[0].smn, h.sales[0].henkin[0].smn], [0, 1]); h.shime = [{}, {}]; const y = YM(h); assert.equal(y.sales[0].henkin[0].smn, 1);
    const i = HS(y, [[0, 3000]], { kata: 'card', today: D3, moto: 0 }); assert.deepEqual(i.sales[0].henkin.map((x) => x.smn), [1, 1]); assert.deepEqual(HS(i, [[1, 100]], { kata: 'card', today: D3 }).sales[0].henkin.map((x) => x.smn), [1, 1, 2]);
    const f = structuredClone(y); delete f.sales[0].henkin[0].smn; assert.equal(HS(f, [[0, 3000]], { kata: 'card', today: D3, moto: 0 }).sales[0].henkin[1].smn, 0); // 印の無い古い返金の入れ直しは0
  });
  await t('4a 期待値6：印が数でない会計・返金は読めない。印の無い古い物は読める', () => {
    const h = HS(E3(), [[0, 3000]], { kata: 'card' });
    for (const [x, z] of [[-1, false], ['x', false], [1.5, false], [null, false], [0, true], [3, true], [undefined, true]]) {
      const a = structuredClone(h), b = structuredClone(h); a.sales[0].smn = x; b.sales[0].henkin[0].smn = x;
      assert.equal(okSale(a.sales[0]), z, 'uri ' + x); assert.equal(henkinOf(b.sales[0]) !== null, z, 'hen ' + x); for (const k of [a, b]) for (const g of [hiKata, tsukiKei, daySales]) assert.equal(g(k, D).ok, z);
    }
    const a = structuredClone(h); a.sales[0].smn = -1; assert.equal(hiKata(a, D3).msg, '読めない会計があります。');
  });
  await t('締めた後の会計のお金を変える時だけ、日締めが済んでいると出す（docs/regi-4c1.md）', () => {
    const IK = (date) => ({ date }), KE = (date) => ({ date, torikeshi: {} }), G5 = { genkin: 5500 }, C5 = { card: 5500 };
    const Z = (pays, shime, o, smn) => { const st = E3({ card: 16500 }); Object.assign(st.sales[0], { lines: [{ ...st.sales[0].lines[0], price: 5500, qty: 1 }], total: 5500, tax: 500, pays: PY(pays), azukari: pays.genkin ? 5500 : null, otsuri: pays.genkin ? 0 : null }); st.shime = shime; if (smn !== undefined) st.sales[0].smn = smn; else delete st.sales[0].smn; const { m, d } = madoHajime(st, st.sales[0].id), r = madoMiru(st, m, { ...d, ...o }); return [shimeZumi(st, m, r), r.kotowari === null]; };
    const M14 = [IK('2027-03-14')], CA = { on: ['card'], azu: '' }, QR = { on: ['qr'], azu: '' };
    assert.deepEqual(Z(G5, M14, CA), ['2027-03-14', true]); assert.deepEqual(Z(G5, M14, CA, 0), ['2027-03-14', true]); assert.deepEqual(Z(C5, M14, QR), ['2027-03-14', true]); assert.deepEqual(Z(C5, M14, { p0: '6600' }), ['2027-03-14', true]); assert.deepEqual(Z({ qr: 5500 }, M14, { p0: '6600' }), ['2027-03-14', true]);
    assert.deepEqual(Z(G5, M14, { main: 'b' }), [null, true]); assert.deepEqual(Z(G5, M14, {}), [null, true]); assert.deepEqual(Z(G5, M14, { azu: '6000' }), [null, true]); // 担当だけ・そのまま・お預かりだけ
    assert.deepEqual(Z(G5, [], CA), [null, true]); assert.deepEqual(Z(G5, [KE('2027-03-14')], CA), [null, true]); assert.deepEqual(Z(G5, M14, CA, 1), [null, true]); // 締め0件・取り消した後・締めた後の会計
    assert.deepEqual(Z(G5, [KE('2027-03-14'), IK('2027-03-15'), IK('2027-03-16')], CA), ['2027-03-15', true]); assert.deepEqual(Z(G5, [IK('2027-03-14'), IK('2027-03-15')], CA, 1), ['2027-03-15', true]);
    for (const g of ['', '6000']) assert.deepEqual(Z(G5, M14, { on: ['genkin', 'card'], g_card: g }), [null, false]); // カードの額が空・合計を超えた
    for (const k of [{}, null, { date: 'x' }]) assert.deepEqual(Z(G5, [k], CA), ['', true]); // 壊れた締めも、済んでいる側
  });
}
if (n !== 148 || all !== 148) process.exitCode = 1;
console.log(`会計の決まり ${n}/148`);
