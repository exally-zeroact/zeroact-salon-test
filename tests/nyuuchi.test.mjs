// 入金を打つカードの計算（定め＝docs/gekkei-d2c1k.md）。期待値は手で計算した数と文を置く
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { nyukinHyou, nyukinIre, nyukinYame } from '../js/nyukin.js';
import { hanji, hiraku, zairyou } from '../js/nyuuchi.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-04-10', URI = '開いている間に、売上が変わりました。', KIKAN = '開いている間に、期間が変わりました。', HOZON = 'この入金は保存してあります。表を確かめてください。', NAI = 'この期間の入金は、もう打てません。表を確かめてください。';
const gyo = (o) => ({ id: null, kata: 'card', kara: '2027-03-16', made: '2027-03-31', uri: 730800, uteru: true, utsu: { kara: '2027-03-16', made: '2027-03-31' }, ...o });
const hyou = (...g) => ({ ok: true, gyo: [gyo({ kata: 'qr', uri: 365000 }), ...g] });
const aku = (o) => { const P = hiraku(gyo(o), 'n1'); P.snap = JSON.stringify(P.d); return P; }; // app.js の open がする事
const dirty = (P) => JSON.stringify(P.d) !== P.snap;
t('開く：売上だけ入り、ほかは空。渡す期間は行の写し', () => {
  const g = gyo({ utsu: { kara: '2027-03-17', made: '2027-03-31' } }), P = hiraku(g, 'n1');
  assert.deepEqual(P, { k: 'nyuuchi', d: { uri: '730800', yen: '', date: '' }, m: { id: 'n1', kata: 'card', kara: '2027-03-16', made: '2027-03-31', utsu: { kara: '2027-03-17', made: '2027-03-31' }, mita: 730800 } });
  g.utsu.kara = 'x'; assert.equal(P.m.utsu.kara, '2027-03-17');
});
t('何も変わらない→当たらず、P は1字も変わらない（打ちかけ・断り・認めも）', () => {
  const P = aku(); P.d.yen = '700000'; P.err = 'あ'; P.mitome = ['い']; const mae = structuredClone(P);
  assert.equal(hanji(P, hyou(gyo()), []), false); assert.deepEqual(P, mae);
});
t('1 売上が変わった：触らず＝替わる・打っていない', () => {
  const P = aku(); P.mitome = ['い']; assert.equal(hanji(P, hyou(gyo({ uri: 700000 })), []), true);
  assert.deepEqual([P.d.uri, P.m.mita, P.err, P.mitome, dirty(P), P.owari], ['700000', 700000, URI, [], false, undefined]);
  const mae = structuredClone(P); assert.equal(hanji(P, hyou(gyo({ uri: 700000 })), []), false); assert.deepEqual(P, mae);
});
t('1 yen だけ打ち：売上は替わり、yen は残る（打ちかけのまま）', () => {
  const P = aku(); P.d.yen = '690000'; hanji(P, hyou(gyo({ uri: 700000 })), []);
  assert.deepEqual([P.d, P.m.mita, P.err, dirty(P)], [{ uri: '700000', yen: '690000', date: '' }, 700000, URI, true]);
});
t('1 売上を 650,000 に触った：そのまま残り、見た額だけ替わる。2回続けて変わっても残る', () => {
  const P = aku(); P.d.uri = '650000';
  for (const uri of [700000, 600000]) { assert.equal(hanji(P, hyou(gyo({ uri })), []), true); assert.deepEqual([P.d.uri, P.m.mita, P.err, dirty(P)], ['650000', uri, URI, true]); }
});
t('2 同じ id が在る：行が消えていても「保存してあります」。取り消し済みの id でも', () => {
  for (const r of [hyou(), hyou(gyo())]) { const P = aku(); P.d.yen = '1'; assert.equal(hanji(P, r, ['x', 'n1']), true); assert.deepEqual([P.owari, dirty(P), P.err], [HOZON, false, '']); }
});
t('3 返金で 0・−5,000、同じ期間の済みの行だけ、行なし→もう打てない', () => {
  for (const g of [gyo({ uri: 0, uteru: false }), gyo({ uri: -5000, uteru: false }), gyo({ id: 'r9', uteru: false, utsu: null }), gyo({ kara: '2027-03-01' }), gyo({ made: '2027-03-30' })]) {
    const P = aku(); P.d.yen = '1'; P.err = 'あ'; P.leave = true; assert.equal(hanji(P, hyou(g), []), true); assert.deepEqual([P.owari, dirty(P), P.err, P.leave], [NAI, false, '', false]);
  }
});
t('一部だけ入金した後：同じ期間の済みの行が前に在っても、まだの行を見る', () => { const P = aku(); assert.equal(hanji(P, hyou(gyo({ id: 'r9', uri: 1000, uteru: false, utsu: null }), gyo()), ['r9']), false); assert.equal(P.owari, undefined); });
t('3 終わったカードは、行が戻っても終わったまま（保存へ進まない）', () => { const P = aku(); hanji(P, hyou(), []); assert.equal(hanji(P, hyou(gyo()), []), true); assert.equal(P.owari, NAI); });
t('4 渡す期間だけ変わった：売上は不変。額も違えば売上の文で、期間も新しい', () => {
  for (const utsu of [{ kara: '2027-03-17', made: '2027-03-31' }, { kara: '2027-03-16', made: '2027-03-30' }]) {
    const P = aku(); P.mitome = ['い']; P.d.yen = '5'; assert.equal(hanji(P, hyou(gyo({ utsu })), []), true);
    assert.deepEqual([P.d, P.m.utsu, P.m.mita, P.err, P.mitome], [{ uri: '730800', yen: '5', date: '' }, utsu, 730800, KIKAN, []]);
    assert.equal(hanji(P, hyou(gyo({ utsu })), []), false);
    const Q = aku(); hanji(Q, hyou(gyo({ utsu, uri: 700000 })), []); assert.deepEqual([Q.m.utsu, Q.m.mita, Q.d.uri, Q.err], [utsu, 700000, '700000', URI]);
    assert.deepEqual([Q.m.kara, Q.m.made], ['2027-03-16', '2027-03-31']); // 行を探す鍵は変えない
  }
});
t('5 表を読めない→その文。打った字も、見た額も変わらない', () => {
  const P = aku(); P.d.yen = '5'; const { d, m, snap } = structuredClone(P);
  assert.equal(hanji(P, { ok: false, msg: 'よめない' }, ['n1']), true); assert.deepEqual([P.d, P.m, P.snap, P.err, P.owari], [d, m, snap, 'よめない', undefined]);
});
t('6 渡す物：期間は渡す期間。数でない字は null', () => {
  const P = aku({ utsu: { kara: '2027-03-17', made: '2027-03-31' } }); P.d.yen = '99999999'; P.d.date = '2027-04-05'; P.mitome = ['い'];
  assert.deepEqual(zairyou(P), { id: 'n1', kata: 'card', kara: '2027-03-17', made: '2027-03-31', uri: 730800, yen: 99999999, date: '2027-04-05', mita: 730800, mitometa: ['い'] });
  for (const s of ['', '12a', '1.5', '-5', ' ']) { P.d.uri = P.d.yen = s; const z = zairyou(P); assert.deepEqual([z.uri, z.yen], [null, null], s); }
});
t('本物の会計で通す：開く→別の所で会計が増える→売上が替わる→保存できる→同じカードは「保存してあります」→取り消し後も', () => {
  const Z = { genkin: 0, card: 0, qr: 0, point: 0 };
  let st = { v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] };
  const uru = (id, yen) => { const r = apply(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { ...Z, card: yen }, azukari: null, shown: yen, today: '2027-03-20', now: 900 }); assert.ok(r.ok, r.msg); st = r.state; };
  const ima = () => nyukinHyou(st, '2027-03', KYOU), ids = () => (st.nyukin || []).map((r) => r.id), ireru = (P) => nyukinIre(st, { ...zairyou(P), today: KYOU, now: 900 });
  uru('s1', 10000); const g = ima().gyo.find((v) => v.uteru && v.kata === 'card'), P = hiraku(g, 'n1'); P.snap = JSON.stringify(P.d); P.d.yen = '14500'; P.d.date = '2027-04-05'; assert.equal(hanji(P, ima(), ids()), false);
  st = structuredClone(st); uru('s2', 5000); assert.equal(ireru(P).ok, false); // 見た額が古い＝保存の口も断る
  assert.equal(hanji(P, ima(), ids()), true); assert.deepEqual([P.d.uri, P.d.yen, P.err], ['15000', '14500', URI]);
  st = structuredClone(st); const r = ireru(P); assert.ok(r.ok, r.msg); assert.deepEqual(st.nyukin.map((v) => [v.id, v.uri, v.yen, v.date]), [['n1', 15000, 14500, '2027-04-05']]);
  const Q = structuredClone(P); assert.equal(hanji(P, ima(), ids()), true); assert.equal(P.owari, HOZON);
  const y = nyukinYame(st, { id: 'n1', today: KYOU, now: 901 }); assert.ok(y.ok, y.msg); assert.equal(hanji(Q, ima(), ids()), true); assert.equal(Q.owari, HOZON);
});
console.log(`入金を打つ ${n}/${all}`); if (n !== 13 || all !== 13) process.exitCode = 1;
