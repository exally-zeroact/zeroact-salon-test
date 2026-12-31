// 入金を打つカードの計算（定め＝docs/gekkei-d2c1k.md）。期待値は手で計算した数と文を置く
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { nyukinHyou, nyukinIre, nyukinNaosu, nyukinNokori, nyukinYame } from '../js/nyukin.js';
import { hanji, hiraku, hirakuTochuu, kaeta, kaeteru, naosu, onaji, utenai, zairyou } from '../js/nyuuchi.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-04-10', URI = '開いている間に、売上が変わりました。', KIKAN = '開いている間に、期間が変わりました。', HOZON = 'この入金は保存してあります。表を確かめてください。', NAI = 'この期間の入金は、もう打てません。表を確かめてください。';
const gyo = (o) => ({ id: null, kata: 'card', kara: '2027-03-16', made: '2027-03-31', uri: 730800, uteru: true, utsu: { kara: '2027-03-16', made: '2027-03-31' }, ...o });
const hyou = (...g) => ({ ok: true, gyo: [gyo({ kata: 'qr', uri: 365000 }), ...g] });
const aku = (o) => { const P = hiraku(gyo(o), 'n1'); P.snap = JSON.stringify(P.d); return P; }; // app.js の open がする事
const KI = (...l) => l.map((id) => ({ id }));
const GYO = { kata: 'card', kara: '2027-03-16', made: '2027-03-31' };
const dirty = (P) => JSON.stringify(P.d) !== P.snap;
t('開く：売上だけ入り、ほかは空。渡す期間は行の写し', () => {
  const g = gyo({ utsu: { kara: '2027-03-17', made: '2027-03-31' } }), P = hiraku(g, 'n1');
  assert.deepEqual(P, { k: 'nyuuchi', d: { uri: '730800', yen: '', date: '', kata: 'card', kara: '2027-03-17', made: '2027-03-31' }, m: { id: 'n1', kata: 'card', kara: '2027-03-16', made: '2027-03-31', utsu: { kara: '2027-03-17', made: '2027-03-31' }, mita: 730800 } });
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
  assert.deepEqual([P.d, P.m.mita, P.err, dirty(P)], [{ uri: '700000', yen: '690000', date: '', ...GYO }, 700000, URI, true]);
});
t('1 売上を 650,000 に触った：そのまま残り、見た額だけ替わる。2回続けて変わっても残る', () => {
  const P = aku(); P.d.uri = '650000';
  for (const uri of [700000, 600000]) { assert.equal(hanji(P, hyou(gyo({ uri })), []), true); assert.deepEqual([P.d.uri, P.m.mita, P.err, dirty(P)], ['650000', uri, URI, true]); }
});
t('2 同じ id が在る：行が消えていても「保存してあります」。取り消し済みの id でも', () => {
  for (const r of [hyou(), hyou(gyo())]) { const P = aku(); P.d.yen = '1'; assert.equal(hanji(P, r, KI('x', 'n1')), true); assert.deepEqual([P.owari, dirty(P), P.err], [HOZON, false, '']); }
});
t('3 返金で 0・−5,000、同じ期間の済みの行だけ、行なし→もう打てない', () => {
  for (const g of [gyo({ uri: 0, uteru: false }), gyo({ uri: -5000, uteru: false }), gyo({ id: 'r9', uteru: false, utsu: null }), gyo({ kara: '2027-03-01' }), gyo({ made: '2027-03-30' })]) {
    const P = aku(); P.d.yen = '1'; P.err = 'あ'; P.leave = true; assert.equal(hanji(P, hyou(g), []), true); assert.deepEqual([P.owari, dirty(P), P.err, P.leave], [NAI, false, '', false]);
  }
});
t('一部だけ入金した後：同じ期間の済みの行が前に在っても、まだの行を見る', () => { const P = aku(); assert.equal(hanji(P, hyou(gyo({ id: 'r9', uri: 1000, uteru: false, utsu: null }), gyo()), KI('r9')), false); assert.equal(P.owari, undefined); });
t('3 終わったカードは、行が戻っても終わったまま（保存へ進まない）', () => { const P = aku(); hanji(P, hyou(), []); assert.equal(hanji(P, hyou(gyo()), []), true); assert.equal(P.owari, NAI); });
t('4 渡す期間だけ変わった：売上は不変。額も違えば売上の文で、期間も新しい', () => {
  for (const utsu of [{ kara: '2027-03-17', made: '2027-03-31' }, { kara: '2027-03-16', made: '2027-03-30' }]) {
    const P = aku(); P.mitome = ['い']; P.d.yen = '5'; assert.equal(hanji(P, hyou(gyo({ utsu })), []), true);
    assert.deepEqual([P.d, P.m.utsu, P.m.mita, P.err, P.mitome], [{ uri: '730800', yen: '5', date: '', kata: 'card', ...utsu }, utsu, 730800, KIKAN, []]);
    assert.equal(hanji(P, hyou(gyo({ utsu })), []), false);
    const Q = aku(); hanji(Q, hyou(gyo({ utsu, uri: 700000 })), []); assert.deepEqual([Q.m.utsu, Q.m.mita, Q.d.uri, Q.err], [utsu, 700000, '700000', URI]);
    assert.deepEqual([Q.m.kara, Q.m.made], ['2027-03-16', '2027-03-31']); // 行を探す鍵は変えない
  }
});
t('5 表を読めない→その文。打った字も、見た額も変わらない', () => {
  const P = aku(); P.d.yen = '5'; const { d, m, snap } = structuredClone(P);
  assert.equal(hanji(P, { ok: false, msg: 'よめない' }, KI('n1')), true); assert.deepEqual([P.d, P.m, P.snap, P.err, P.owari], [d, m, snap, 'よめない', undefined]);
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
  const ima = () => nyukinHyou(st, '2027-03', KYOU), ids = () => st.nyukin || [], ireru = (P) => nyukinIre(st, { ...zairyou(P), today: KYOU, now: 900 });
  uru('s1', 10000); const g = ima().gyo.find((v) => v.uteru && v.kata === 'card'), P = hiraku(g, 'n1'); P.snap = JSON.stringify(P.d); P.d.yen = '14500'; P.d.date = '2027-04-05'; assert.equal(hanji(P, ima(), ids()), false);
  st = structuredClone(st); uru('s2', 5000); assert.equal(ireru(P).ok, false); // 見た額が古い＝保存の口も断る
  assert.equal(hanji(P, ima(), ids()), true); assert.deepEqual([P.d.uri, P.d.yen, P.err], ['15000', '14500', URI]);
  st = structuredClone(st); const r = ireru(P); assert.ok(r.ok, r.msg); assert.deepEqual(st.nyukin.map((v) => [v.id, v.uri, v.yen, v.date]), [['n1', 15000, 14500, '2027-04-05']]);
  const Q = structuredClone(P); assert.equal(hanji(P, ima(), ids()), true); assert.equal(P.owari, HOZON);
  const y = nyukinYame(st, { id: 'n1', today: KYOU, now: 901 }); assert.ok(y.ok, y.msg); assert.equal(hanji(Q, ima(), ids()), true); assert.equal(Q.owari, HOZON);
});
// 支払いと期間を変える（docs/gekkei-d2c2k.md）。絵27 の記録・カード 3/16〜31 730,800 の行から
const Z0 = { genkin: 0, card: 0, qr: 0, point: 0 };
const mise27 = (qr = 365000, tasu = []) => { let st = { v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] };
  const uru = (l) => { for (const [today, k, yen] of l) { const r = apply(st, 'finishSale', { id: 's' + st.sales.length, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { ...Z0, [k]: yen }, azukari: null, shown: yen, today, now: 900 }); assert.ok(r.ok, r.msg); st = structuredClone(r.state); } };
  uru([['2027-03-10', 'card', 566500], ['2027-03-11', 'qr', 333300], ['2027-03-20', 'card', 730800], ['2027-03-21', 'qr', qr]]);
  sumi(st, 'r1', 'card', '2027-03-01', '2027-03-15', 566500, 549505); sumi(st, 'r2', 'qr', '2027-03-01', '2027-03-15', 333300, 326634); uru(tasu); return st; };
const sumi = (st, id, kata, kara, made, uri, yen, mita = uri, mitometa = []) => { const r = nyukinIre(st, { id, kata, kara, made, uri, yen, date: '2027-03-31', mita, mitometa, today: KYOU, now: 700 }); assert.ok(r.ok, r.msg); };
const nokori = (st, P) => { const r = nyukinNokori(st, P.d); return r.ok ? r.nokori : null; };
const hi = (st, P) => hanji(P, nyukinHyou(st, '2027-03', KYOU), st.nyukin, nokori(st, P));
const akeru = (st) => { const P = hiraku(nyukinHyou(st, '2027-03', KYOU).gyo.find((g) => g.uteru && g.kata === 'card' && g.kara === '2027-03-16'), 'n1'); P.snap = JSON.stringify(P.d); P.d.date = '2027-04-10'; assert.equal(P.d.uri, '730800'); return P; };
const kae = (st, P, o) => { Object.assign(P.d, o); P.err = 'あ'; P.mitome = ['い']; kaeta(P, nokori(st, P)); assert.deepEqual([P.err, P.mitome], ['', []]); };
const utsu = (st, P) => { assert.equal(hi(st, P), false); return nyukinIre(st, { ...zairyou(P), today: KYOU, now: 900 }); };
const mada = (st, m = '2027-03') => nyukinHyou(st, m, KYOU).gyo.filter((g) => g.id === null).map((g) => [g.kata, g.uri]);
const kiroku = (st) => st.nyukin.filter((r) => r.id === 'n1').map((r) => [r.kata, r.kara, r.made, r.uri, r.yen]);
const RYOU = { kata: 'cardqr' };
t('変1 支払い→カード・QR決済：1,095,800 で済みになり、まだは残らない', () => {
  const st = mise27(), P = akeru(st); kae(st, P, RYOU); assert.deepEqual([P.d.uri, P.m.mita, P.m.kata, kaeteru(P)], ['1095800', 1095800, 'card', true]);
  P.d.yen = '1068000'; const r = utsu(st, P); assert.ok(r.ok, r.msg); assert.deepEqual(kiroku(st), [['cardqr', '2027-03-16', '2027-03-31', 1095800, 1068000]]);
  const h = nyukinHyou(st, '2027-03', KYOU); assert.deepEqual([mada(st), h.uri, h.tesu, h.haitta, h.mada], [[], 1995600, 51461, 1944139, 0]);
});
t('変2 終わり→3/19 は空で口が断る。3/20 に直すと 730,800', () => {
  const st = mise27(), P = akeru(st); P.d.yen = '1'; kae(st, P, { made: '2027-03-19' }); assert.deepEqual([P.d.uri, P.m.mita], ['', 0]);
  const r = utsu(st, P); assert.deepEqual([r.ok, r.msg, r.f, kiroku(st)], [false, '売上は1円から99,999,999円までで入れてください。', 'uri', []]);
  kae(st, P, { made: '2027-03-20' }); assert.deepEqual([P.d.uri, P.m.mita], ['730800', 730800]);
});
t('変3 終わり→4/9：3月のカードのまだが無くなり、4月に済みの行', () => {
  const st = mise27(), P = akeru(st); P.d.yen = '700000'; kae(st, P, { made: '2027-04-09' }); assert.equal(P.d.uri, '730800'); const r = utsu(st, P); assert.ok(r.ok, r.msg);
  assert.deepEqual([mada(st), nyukinHyou(st, '2027-04', KYOU).gyo.filter((g) => g.id === 'n1').map((g) => [g.kata, g.made, g.uri])], [[['qr', 365000]], [['card', '2027-04-09', 730800]]]);
});
t('変4 触った売上は残り、見た額だけ替わる。残りはまだに出る', () => {
  const st = mise27(), P = akeru(st); P.d.uri = '700000'; P.d.yen = '680000'; kae(st, P, RYOU); assert.deepEqual([P.d.uri, P.m.mita, dirty(P)], ['700000', 1095800, true]);
  const r = utsu(st, P); assert.ok(r.ok, r.msg); assert.deepEqual(mada(st), [['card', 30800], ['qr', 365000]]);
});
t('変5 日付の間違いは口の文と、その欄の名', () => {
  for (const [o, msg, f] of [[{ made: '2027-04-10' }, '期間の終わりは、昨日までにしてください。', 'made'], [{ made: '' }, '売上の期間を入れてください。', 'made'], [{ kara: '' }, '売上の期間を入れてください。', 'kara'], [{ kara: '2027-04-01' }, '期間の初めと終わりが逆です。', 'made'], [{ kara: '2026-12-01' }, '期間は93日までです。', 'made']]) {
    const st = mise27(), P = akeru(st); P.d.yen = '700000'; kae(st, P, o); if (!P.d.kara || !P.d.made) assert.deepEqual([P.d.uri, P.m.mita], ['730800', null]); // 打つ途中は売上に触らない
    const r = utsu(st, P); assert.deepEqual([r.ok, r.msg, r.f, kiroku(st)], [false, msg, f, []]);
  }
});
t('変7 変えた後、別の所で QR が 300,000 に：1度止まり、もう1度で1本', () => {
  const st = mise27(), P = akeru(st); kae(st, P, RYOU); P.d.yen = '1000000'; const s2 = mise27(300000); P.mitome = ['い'];
  assert.equal(hi(s2, P), true); assert.deepEqual([P.err, P.mitome, P.d.uri, P.m.mita, P.d.kata, P.d.yen], [URI, [], '1030800', 1030800, 'cardqr', '1000000']);
  const r = utsu(s2, P); assert.ok(r.ok, r.msg); assert.deepEqual(kiroku(s2), [['cardqr', '2027-03-16', '2027-03-31', 1030800, 1000000]]);
});
t('変8 変えていても、元の行が済みになれば打てない', () => { const st = mise27(), P = akeru(st); kae(st, P, RYOU); sumi(st, 'r3', 'card', '2027-03-16', '2027-03-31', 730800, 700000); assert.equal(hi(st, P), true); assert.equal(P.owari, NAI); });
t('変10 変えて元の値に戻す：打ちかけでない', () => {
  const st = mise27(), P = akeru(st); P.d.date = ''; for (const [o, moto] of [[RYOU, { kata: 'card' }], [{ made: '2027-03-19' }, { made: '2027-03-31' }], [{ kara: '' }, { kara: '2027-03-16' }]]) { kae(st, P, o); assert.equal(dirty(P), true); kae(st, P, moto); assert.deepEqual([P.d.uri, P.m.mita, dirty(P), kaeteru(P)], ['730800', 730800, false, false]); }
});
t('変11 変えた後に打ち直した売上は、次に期間を変えても残る', () => {
  const st = mise27(), P = akeru(st); P.d.uri = '700000'; kae(st, P, RYOU); P.d.uri = '730800'; kae(st, P, { made: '2027-03-30' }); assert.deepEqual([P.d.uri, P.m.mita], ['730800', 1095800]);
});
t('変12 変えていない時は、行が渡す期間が替わると d も替わる。変えている時は d を残し、止めない', () => {
  const st = mise27(365000, [['2027-03-12', 'card', 1000]]), P = akeru(st), Q = akeru(st); kae(st, Q, RYOU); const mita = Q.m.mita, U = { kara: '2027-03-18', made: '2027-03-31' };
  sumi(st, 'r3', 'card', '2027-03-16', '2027-03-17', 1000, 900, 0, ['売上 ¥1,000 は、この期間のまだの売上 ¥0 より多いです。']);
  assert.equal(hi(st, P), true); assert.deepEqual([P.d.uri, P.d.kara, P.d.made, P.m.utsu, P.err], ['730800', U.kara, U.made, U, KIKAN]); const { kara, made } = JSON.parse(P.snap); assert.deepEqual({ kara, made }, U);
  assert.equal(hi(st, Q), false); assert.deepEqual([Q.d.kara, Q.d.kata, Q.m.utsu, Q.m.mita], ['2027-03-16', 'cardqr', U, mita]);
  P.d.yen = '700000'; const r = utsu(st, P); assert.ok(r.ok, r.msg); assert.deepEqual(kiroku(st), [['card', '2027-03-18', '2027-03-31', 730800, 700000]]);
});
// 済みの入金を直す（定め＝docs/gekkei-d2dk.md）
const MOTO = 'この入金は、別の所で直したか取り消してあります。表を確かめてください。';
const uru1 = (st, yen, today = '2027-03-12') => { const r = apply(st, 'finishSale', { id: 's' + st.sales.length, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { ...Z0, card: yen }, azukari: null, shown: yen, today, now: 900 }); assert.ok(r.ok, r.msg); return structuredClone(r.state); };
const nokoriM = (st, P) => { const r = nyukinNokori(st, { ...P.d, moto: P.m.moto }); return r.ok ? r.nokori : null; };
const hiM = (st, P) => hanji(P, nyukinHyou(st, '2027-03', KYOU), Array.isArray(st.nyukin) ? st.nyukin : [], nokoriM(st, P));
const naoshi = (st, moto = 'r1', id = 'x1') => { const g = nyukinHyou(st, '2027-03', KYOU).gyo.find((v) => v.id === moto), P = naosu(g, id, nokoriM(st, { d: g, m: { moto } })); P.snap = JSON.stringify(P.d); return P; };
const kaeM = (st, P, o) => { Object.assign(P.d, o); kaeta(P, nokoriM(st, P)); };
const hozonM = (st, P) => { assert.equal(hiM(st, P), false); return nyukinNaosu(st, { ...zairyou(P), today: KYOU, now: 900 }); };
const ue = (st) => { const h = nyukinHyou(st, '2027-03', KYOU); assert.ok(h.ok, h.msg); return [h.tesu, h.haitta, h.mada]; };
const moto = (st, id = 'r1') => st.nyukin.find((r) => r.id === id);
t('直1 開く：記録の値が入り、変えた所は無い', () => {
  const st = mise27(), P = naoshi(st);
  assert.deepEqual(P.d, { uri: '566500', yen: '549505', date: '2027-03-31', kata: 'card', kara: '2027-03-01', made: '2027-03-15' });
  assert.deepEqual([P.k, P.m.id, P.m.moto, P.m.mita, P.m.jido, dirty(P), kaeteru(P), onaji(P, moto(st)), hiM(st, P)], ['nyuuchi', 'x1', 'r1', 566500, true, false, false, true, false]);
  for (const [f, v] of Object.entries({ uri: '566501', yen: '549504', date: '2027-04-01', kata: 'qr', kara: '2027-03-02', made: '2027-03-14' })) { const Q = structuredClone(P); Q.d[f] = v; assert.equal(onaji(Q, moto(st)), false, f); }
});
t('直2 通帳を 550,000 に：前の記録は取り消し済み、新しい記録が1本', () => {
  const st = mise27(), P = naoshi(st); P.d.yen = '550000'; const r = hozonM(st, P); assert.ok(r.ok, r.msg);
  assert.deepEqual(st.nyukin.map((v) => [v.id, v.uri, v.yen, v.moto, !!v.torikeshi]), [['r1', 566500, 549505, undefined, true], ['r2', 333300, 326634, undefined, false], ['x1', 566500, 550000, 'r1', false]]);
  assert.deepEqual(ue(st), [23166, 876634, 1095800]);
});
t('直3・4 支払いと期間を変える：自分の分を戻した、まだの和', () => {
  const st = mise27(), P = naoshi(st); kaeM(st, P, RYOU); assert.deepEqual([P.d.uri, P.m.mita], ['566500', 566500]);
  kaeM(st, P, { made: '2027-03-31' }); assert.deepEqual([P.d.uri, P.m.mita], ['1662300', 1662300]);
  const Q = naoshi(st); kaeM(st, Q, { made: '2027-03-31' }); assert.equal(Q.d.uri, '1297300'); Q.d.yen = '1260000'; const r = hozonM(st, Q); assert.ok(r.ok, r.msg);
  assert.deepEqual(mada(st), [['qr', 365000]]);
});
t('直5 わざと分けて入れた額：売上の欄に、その後ずっと触らない', () => {
  let st = mise27(); const r = nyukinIre(st, { id: 'r3', kata: 'card', kara: '2027-03-16', made: '2027-03-31', uri: 700000, yen: 680000, date: '2027-04-10', mita: 730800, mitometa: [], today: KYOU, now: 800 }); assert.ok(r.ok, r.msg);
  const P = naoshi(st, 'r3'); assert.deepEqual([P.m.mita, P.m.jido], [730800, false]);
  const Q = structuredClone(P); kaeM(st, Q, RYOU); assert.deepEqual([Q.d.uri, Q.m.mita, JSON.parse(Q.snap).uri], ['700000', 1095800, '700000']);
  st = uru1(st, 1000, '2027-03-22'); assert.equal(hiM(st, P), true); assert.deepEqual([P.d.uri, P.m.mita, P.err, dirty(P), hiM(st, P)], ['700000', 731800, URI, false, false]);
});
t('直6 別の所で取り消した・直した：文だけで終わる。自分の id が在れば「保存してあります」', () => {
  for (const f of [(st) => nyukinYame(st, { id: 'r1', today: KYOU, now: 800 }), (st) => { const B = naoshi(st, 'r1', 'b1'); B.d.yen = '1'; return hozonM(st, B); }]) {
    const st = mise27(), P = naoshi(st); P.d.yen = '5'; const r = f(st); assert.ok(r.ok, r.msg); assert.equal(hiM(st, P), true); assert.deepEqual([P.owari, dirty(P), P.err], [MOTO, false, '']);
  }
  const st = mise27(), P = naoshi(st); P.d.yen = '5'; assert.ok(hozonM(st, P).ok); assert.equal(hiM(st, P), true); assert.equal(P.owari, HOZON);
  const S = mise27(), Q = naoshi(S); S.nyukin = S.nyukin.filter((v) => v.id !== 'r1'); assert.equal(hiM(S, Q), true); assert.equal(Q.owari, MOTO);
});
t('直7 開いている間に売れた：1度だけ止まる。打っていなくても、新しい売上で保存する', () => {
  for (const yen of [null, '550000']) {
    let st = mise27(); const P = naoshi(st); if (yen) P.d.yen = yen; P.mitome = ['い']; st = uru1(st, 1000);
    assert.equal(hiM(st, P), true); assert.deepEqual([P.d.uri, P.m.mita, P.d.yen, P.err, P.mitome, dirty(P), onaji(P, moto(st))], ['567500', 567500, yen ?? '549505', URI, [], !!yen, false]);
    const r = hozonM(st, P); assert.ok(r.ok, r.msg); assert.deepEqual([moto(st, 'x1').uri, !!moto(st).torikeshi], [567500, true]);
  }
});
t('直8 まだの売上より多い額：訊いてから、認めれば入る', () => {
  const st = mise27(), P = naoshi(st); P.d.uri = '600000'; const r = hozonM(st, P); assert.equal(r.ok, false); assert.deepEqual(r.kiku, ['売上 ¥600,000 は、この期間のまだの売上 ¥566,500 より多いです。']); assert.equal(st.nyukin.length, 2);
  P.mitome = r.kiku; const q = hozonM(st, P); assert.ok(q.ok, q.msg); assert.equal(moto(st, 'x1').uri, 600000);
});
t('直9 続けて2回直す：生きた行は最後の1本', () => {
  const st = mise27(); for (const [m, id, yen] of [['r1', 'a', '550000'], ['a', 'b', '551000']]) { const P = naoshi(st, m, id); P.d.yen = yen; const r = hozonM(st, P); assert.ok(r.ok, r.msg); }
  assert.deepEqual(st.nyukin.filter((v) => !v.torikeshi).map((v) => [v.id, v.yen]), [['r2', 326634], ['b', 551000]]);
});
t('直11 記録・会計・期間の決めが読めない：文を出すだけで、打った字は残り、終わりにしない', () => {
  for (const kowasu of [(st) => { st.nyukin = 'x'; }, (st) => { st.sales[0] = null; }, (st) => { st.shop.nyukin = 5; }]) {
    const st = mise27(), P = naoshi(st); P.d.yen = '5'; const d = { ...P.d }; kowasu(st); const h = nyukinHyou(st, '2027-03', KYOU); if (h.ok) assert.fail('壊れていない ' + kowasu);
    assert.equal(hiM(st, P), true); assert.deepEqual([P.d, P.err, P.owari], [d, h.msg, undefined]);
  }
});
// 期間の途中の行から打つ（docs/gekkei-d2f.md の期待値の番号）。月末締めだけの店・今日 4/10
const D = (n) => '2027-04-' + String(n).padStart(2, '0');
const tsukiMise = (l = [[D(3), 'card', 10000], [D(9), 'card', 20000], [D(10), 'card', 5000]], ny = {}) => { let st = mise27(); st.sales = []; delete st.nyukin; st.shop.nyukin = { matome: false, card: '1', qr: '1', ...ny }; return l.reduce((s, v) => uruD(s, ...v), st); };
const uruD = (st, today, k, yen) => { const r = apply(st, 'finishSale', { id: 't' + st.sales.length, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { ...Z0, [k]: yen }, azukari: null, shown: yen, today, now: 900 }); assert.ok(r.ok, r.msg); return structuredClone(r.state); };
const kaesu = (st, i, yen) => { const r = apply(st, 'henkinSuru', { id: st.sales[i].id, kazu: henkinKazu(st.sales[i]), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen }], kata: 'card', tanmatsu: true, shown: yen, today: D(10), now: 900 }); assert.ok(r.ok, r.msg); return structuredClone(r.state); };
const hyo4 = (st, today = D(10)) => { const r = nyukinHyou(st, '2027-04', today); assert.ok(r.ok, r.msg); return r; };
const gyo4 = (st, today) => hyo4(st, today).gyo.map((g) => [g.id, g.kara.slice(5), g.made.slice(5), g.uri, g.uteru, g.tochuu]);
const aku4 = (st) => { const P = hirakuTochuu(hyo4(st).gyo.find((g) => g.tochuu), 'n1'); P.snap = JSON.stringify(P.d); return P; };
const hi4 = (st, P) => hanji(P, hyo4(st), st.nyukin ?? [], nokori(st, P)), owari = (st, P, made) => { P.d.made = made; kaeta(P, nokori(st, P)); };
const ireru = (st, P) => { const s = structuredClone(st), r = nyukinIre(s, { ...zairyou(P), today: D(10), now: 900 }); return { r, s }; };
t('途1〜4 途中の行を開く→終わり 4/9 で 30,000→保存→残りの行は翌日まで釦なし', () => {
  const st = tsukiMise(); assert.deepEqual(gyo4(st), [[null, '04-01', '04-30', 35000, false, true]]);
  const P = aku4(st); assert.deepEqual([P.d, P.m.mita, P.hiraki, utenai(P), dirty(P), kaeteru(P)], [{ uri: '', yen: '', date: '', kata: 'card', kara: D(1), made: '' }, null, true, true, false, true]);
  owari(st, P, D(9)); assert.deepEqual([P.d.uri, P.m.mita, utenai(P)], ['30000', 30000, false]);
  P.d.yen = '29000'; P.d.date = D(10); assert.equal(hi4(st, P), false); const { r, s } = ireru(st, P); assert.ok(r.ok, r.msg);
  assert.deepEqual(gyo4(s), [['n1', '04-01', '04-09', 30000, false, false], [null, '04-01', '04-30', 5000, false, false]]);
  const h = hyo4(s); assert.deepEqual([h.uri, h.tesu, h.haitta, h.mada, h.gyo[1].mise.kara], [35000, 1000, 29000, 5000, D(10)]);
  assert.deepEqual(gyo4(s, D(11))[1], [null, '04-01', '04-30', 5000, false, true]);
});
t('途5・6 終わりが空・今日・売上の無い期間は口が断る。4/9 に直すと 30,000', () => {
  const st = tsukiMise(), P = aku4(st); P.d.date = D(10); assert.equal(hi4(st, P), false);
  let q = ireru(st, P); assert.deepEqual([q.r.ok, q.r.f, q.s.nyukin], [false, 'made', undefined]);
  owari(st, P, D(10)); q = ireru(st, P); assert.deepEqual([q.r.ok, q.r.f, q.s.nyukin], [false, 'made', undefined]);
  const Q = aku4(st); Q.d.date = D(10); Q.d.yen = '1'; owari(st, Q, D(2)); assert.deepEqual([Q.d.uri, Q.m.mita, utenai(Q)], ['', 0, true]); q = ireru(st, Q); assert.deepEqual([q.r.ok, q.r.f], [false, 'uri']);
  owari(st, Q, D(9)); assert.deepEqual([Q.d.uri, utenai(Q)], ['30000', false]);
});
t('途7・8 開いている間：売れたら1度止まる（終わりが空なら止めない）。別の所で済みなら終わり', () => {
  const st = tsukiMise(), s2 = uruD(st, D(5), 'card', 1000), P = aku4(st); owari(st, P, D(9)); P.d.yen = '29000';
  assert.equal(hi4(s2, P), true); assert.deepEqual([P.d.uri, P.d.yen, P.err], ['31000', '29000', URI]); assert.equal(hi4(s2, P), false);
  const Q = aku4(st); assert.equal(hi4(s2, Q), false); owari(s2, Q, D(9)); assert.equal(Q.d.uri, '31000');
  const s3 = structuredClone(st), r = nyukinIre(s3, { id: 'b', kata: 'card', kara: D(1), made: D(9), uri: 30000, yen: 29000, date: D(10), mita: 30000, mitometa: [], today: D(10), now: 800 }); assert.ok(r.ok, r.msg);
  const R = aku4(st); assert.equal(hi4(s3, R), true); assert.equal(R.owari, NAI);
});
t('途9 直した売上は残る。今日の返金で行が負でも打てる。今日の分だけなら釦なし', () => {
  const st = tsukiMise(), P = aku4(st); owari(st, P, D(9)); P.d.uri = '29500'; owari(st, P, ''); assert.deepEqual([P.d.uri, utenai(P)], ['29500', false]); owari(st, P, D(9)); assert.deepEqual([P.d.uri, P.m.mita], ['29500', 30000]);
  const mae = tsukiMise([['2027-03-20', 'card', 40000], [D(3), 'card', 30000]]), ato = kaesu(mae, 0, 40000), g = hyo4(ato).gyo[0]; assert.deepEqual([g.uri, g.uteru, g.tochuu, g.naze], [-10000, false, true, []]);
  const Q = aku4(mae); owari(mae, Q, D(9)); Object.assign(Q.d, { yen: '29000', date: D(10) }); assert.equal(hi4(ato, Q), false); assert.equal(Q.d.uri, '30000'); const { r } = ireru(ato, Q); assert.ok(r.ok, r.msg);
  assert.deepEqual(gyo4(tsukiMise([[D(10), 'card', 5000]])), [[null, '04-01', '04-30', 5000, false, false]]);
});
t('途10 ふつうに開いた時は、売上の欄はいつも打てる', () => { const P = aku(); assert.equal(utenai(P), false); P.d.uri = ''; P.m.mita = null; assert.equal(utenai(P), false); });
console.log(`入金を打つ ${n}/${all}`); if (n !== 37 || all !== 37) process.exitCode = 1;
