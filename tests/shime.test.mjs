// レジの出し入れと動いたお金に、手で書いた期待値を当てる（定め＝docs/regi-4t.md）。日締めは docs/regi-4b.md・regi-4b3.md・regi-4b4.md・regi-4b4b.md・regi-4b2.md
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { makeDashiire } from '../js/dashiire.js';
import { KIND, shuruiOf, hokaHi, shimeKazu, shimeMiru, shimeYomu, tsukaiYomu, ugoki, ugokiGyo } from '../js/shime.js';
import { erabiHajime, erabiOsu, henkinKazu, henkinModori, henRireki, ireNaoseru, itsuKiku, yameHajime, yameOsu } from '../js/regi.js';
let n = 0, all = 0; const t = async (name, f) => { all++; try { await f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D = '2027-03-14', D2 = '2027-03-15', D3 = '2027-03-16', Z = { genkin: 0, card: 0, qr: 0, point: 0 };
const base = (o) => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [], ...o });
const run = (s, op, a) => { const r = apply(s, op, a); assert.ok(r.ok, r.msg); return r.state; };
const no = (s, op, a, msg, f) => { const mae = JSON.stringify(s), r = apply(s, op, a); assert.deepEqual([r.ok, r.msg, r.f, r.state], [false, msg, f, undefined]); assert.equal(JSON.stringify(s), mae); };
const T = (id, o) => ({ id, kind: 'tsukau', date: D, na: '洗剤', mise: 'マツキヨ', shurui: 'kai', ritsu: 10, yen: 1280, today: D, now: 700, ...o });
const URI = (st, id, pays, today = D) => { const p = { ...Z, ...pays }, yen = p.genkin + p.card + p.qr + p.point; return run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '指名料', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: p, azukari: p.genkin || null, shown: yen, today, now: 900 }); };
const YOMENAI = 'レジの出し入れの記録を読めません。', SUMI = 'この行は、もう取り消されています。';
const U = (st, a, z = a) => { const u = ugoki(st, a, z); assert.ok(u.ok, u.msg); return u; }, KARA = { ok: true, iri: Z, kaeshi: Z, tsu: 0, ire: 0, dasu: 0, gyo: [], hi: [], kinHi: [] };
const SHIME = (st) => { const k = structuredClone(st); k.shime.push({}); return k; };

await t('期待値1：1,280＋864。締めた後に 12,800 へ直す→元の回が 13,664・次の回は0', () => {
  const a = run(run(base(), 'tsukaiIre', T('t1')), 'tsukaiIre', T('t2', { na: ' お茶 ', mise: '', ritsu: 8, yen: 864, now: 710 }));
  assert.equal(U(a, 0).tsu, 2144); assert.deepEqual(a.tsukai[1], { id: 't2', kind: 'tsukau', date: D, na: 'お茶', mise: '', shurui: 'kai', ritsu: 8, yen: 864, smn: 0, iretaDate: D, iretaTime: 710 });
  const b = run(SHIME(a), 'tsukaiNaosu', T('t3', { moto: 't1', yen: 12800, today: D3, now: 800 }));
  assert.deepEqual([U(b, 0).tsu, U(b, 0).gyo.map((r) => r.id), U(b, 0).hi, U(b, 1)], [13664, ['t2', 't3'], [D], KARA]); assert.equal(b.tsukai.length, 3);
  assert.deepEqual(b.tsukai[0], { ...a.tsukai[0], torikeshi: { date: D3, time: 800 } }); assert.deepEqual(b.tsukai[2], { ...a.tsukai[0], id: 't3', yen: 12800, moto: 't1' });
  no(b, 'tsukaiNaosu', T('t4', { moto: 't1' }), SUMI); no(b, 'tsukaiYame', { id: 't1', today: D3, now: 1 }, SUMI); no(b, 'tsukaiNaosu', T('t4', { moto: 'x' }), 'その行がありません。'); no(b, 'tsukaiYame', { id: 'x', today: D3, now: 1 }, 'その行がありません。');
  const c = run(b, 'tsukaiNaosu', T('t5', { moto: 't3', yen: 1, today: D3 })); assert.deepEqual([U(c, 0).tsu, c.tsukai[3].iretaDate, c.tsukai[3].smn], [865, D, 0]); // 直しの直し
  const y = run(c, 'tsukaiYame', { id: 't5', today: D3, now: 801 }); assert.deepEqual([U(y, 0).tsu, y.tsukai.length, y.tsukai[3].torikeshi], [864, 4, { date: D3, time: 801 }]);
  assert.deepEqual(run(b, 'tsukaiNaosu', T('t3', { moto: 't1', yen: 5 })), b); no(b, 'tsukaiNaosu', T('t3', { moto: 't3' }), '開き直して確かめてください。');
});
await t('期待値2：1%は 2027-04-01〜2029-03-31 の領収書だけ', () => {
  const s = '1%は、2027年4月1日から2029年3月31日までの領収書だけです。', o = (date) => T('t1', { date, ritsu: 1, today: '2029-12-31' });
  for (const d of ['2027-03-31', '2029-04-01']) no(base(), 'tsukaiIre', o(d), s, 'ritsu'); for (const d of ['2027-04-01', '2029-03-31']) assert.equal(run(base(), 'tsukaiIre', o(d)).tsukai[0].ritsu, 1);
  for (const r of [10, 8, 0]) assert.equal(run(base(), 'tsukaiIre', T('t1', { ritsu: r })).tsukai[0].ritsu, r); for (const r of [5, null, undefined, '10']) no(base(), 'tsukaiIre', T('t1', { ritsu: r }), '税率を選んでください。', 'ritsu');
});
await t('期待値3：現金の会計を、締めた後にカードへ直す→元の回だけ動く', () => {
  const a = SHIME(URI(base(), 'u1', { genkin: 5500 })), s = a.sales[0]; assert.deepEqual([U(a, 0).iri, U(a, 1)], [{ ...Z, genkin: 5500 }, KARA]);
  const b = run(a, 'naosu', { id: 'u1', kazu: 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'a', pays: { ...Z, card: 5500 }, azukari: null, shown: 5500, today: D3, now: 600, lines: s.lines.map((l, ban) => ({ ban, qty: l.qty, price: l.price, staffId: l.staffId })) });
  assert.deepEqual([U(b, 0).iri, U(b, 0).hi, U(b, 1)], [{ ...Z, card: 5500 }, [D], KARA]);
});
await t('期待値4：カードの会計を、次の回に現金で返す（会社の設定がどちらでも同じ）・取り消すと0', () => {
  for (const hi of ['kaeshita', 'moto']) {
    const a = SHIME(URI(base(), 'u1', { card: 5500 })); a.shop.henkinHi = hi; const b = run(a, 'henkinSuru', { id: 'u1', kazu: henkinKazu(a.sales[0]), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5500 }], kata: 'genkin', shown: 5500, today: D3, now: 700 });
    assert.deepEqual(U(b, 1), { ...KARA, kaeshi: { ...Z, genkin: 5500 }, hi: [D3], kinHi: [D3] }); assert.deepEqual(U(b, 0), { ...KARA, iri: { ...Z, card: 5500 }, hi: [D], kinHi: [D] }); assert.deepEqual([U(b, 0, 1).iri.card, U(b, 0, 1).kaeshi.genkin, U(b, 0, 1).hi], [5500, 5500, [D, D3]]);
    assert.deepEqual(U(run(b, 'henkinYame', { id: 'u1', kazu: henkinKazu(b.sales[0]), nao: 0, hitoId: 'a', tanmatsu: true, today: D3, now: 800 }), 1), KARA);
  }
});
await t('期待値5・7：足した・抜いた・同じ id は1行・種類を替えて直す', () => {
  const o = { mise: '来た字', ritsu: 10 }, a = run(run(base(), 'tsukaiIre', T('t1', { ...o, kind: 'ireru', na: 'お釣り', yen: 2144 })), 'tsukaiIre', T('t2', { ...o, kind: 'dasu', na: '両替', yen: 30000, date: '2027-03-01' }));
  assert.deepEqual([U(a, 0).tsu, U(a, 0).ire, U(a, 0).dasu, U(a, 0).hi], [0, 2144, 30000, [D]]); assert.deepEqual(a.tsukai.map((r) => [r.mise, r.ritsu]), [['', null], ['', null]]);
  assert.deepEqual(run(a, 'tsukaiIre', T('t1', { yen: 9 })), a);
  const b = run(a, 'tsukaiNaosu', T('t3', { moto: 't2', yen: 30000 })); assert.deepEqual([U(b, 0).tsu, U(b, 0).dasu], [30000, 0]); assert.equal(run(SHIME(base()), 'tsukaiIre', T('t9')).tsukai[0].smn, 1);
});
await t('断る文と欄・境目（断る時は1字も変えない）', () => {
  const d = (o, msg, f) => no(base(), 'tsukaiIre', T('t1', o), msg, f), y = (o) => run(base(), 'tsukaiIre', T('t1', o)).tsukai[0], GAKU = '額は1円から9,999,999円までで入れてください。';
  d({ date: '2027-02-30' }, '日付を入れてください。', 'date'); d({ date: '' }, '日付を入れてください。', 'date'); d({ date: D2 }, '今日より後の日付は入れられません。', 'date');
  for (const na of ['', ' 　 ', null, undefined]) d({ na }, '何のお金かを入れてください。', 'na'); d({ na: 'あ'.repeat(31) }, '何のお金かは、30字までで入れてください。', 'na'); assert.equal(y({ na: '𠮷'.repeat(30) }).na, '𠮷'.repeat(30));
  d({ mise: 'あ'.repeat(31) }, 'お店の名前は、30字までで入れてください。', 'mise'); assert.equal(y({ mise: undefined }).mise, '');
  for (const yen of [0, -1, 1.5, 10000000, '100', null, NaN]) d({ yen }, GAKU, 'yen'); for (const yen of [1, 9999999]) assert.equal(y({ yen }).yen, yen);
  for (const o of [{ kind: 'x' }, { id: '' }, { id: undefined }]) d(o, '使った・足した・抜いたを選んでください。', 'kind'); assert.equal(KIND.length, 3);
  d({ today: 'x' }, 'この端末の時計を確かめてください。'); d({ now: 1440 }, 'この端末の時計を確かめてください。'); no(run(base(), 'tsukaiIre', T('t1')), 'tsukaiYame', { id: 't1', today: D, now: -1 }, 'この端末の時計を確かめてください。');
  d({ date: '', na: '', yen: 0 }, '日付を入れてください。', 'date'); d({ na: '', ritsu: 5, yen: 0 }, '何のお金かを入れてください。', 'na'); d({ ritsu: 5, yen: 0 }, '税率を選んでください。', 'ritsu');
});
await t('期待値6：形の合わない行が1つでも在れば、足す・直す・取り消す・数えるの全部を止める', () => {
  const a = run(run(base(), 'tsukaiIre', T('t1')), 'tsukaiNaosu', T('t2', { moto: 't1' })), M = (i, o) => { const k = structuredClone(a); Object.assign(k.tsukai[i], o); return k; }; assert.equal(tsukaiYomu(a).length, 2);
  const W = [{ smn: 'x' }, { smn: undefined }, { smn: -1 }, { yen: 0 }, { yen: '5' }, { id: 't1' }, { id: '' }, { kind: 'x' }, { date: 'x' }, { na: '' }, { na: ' a' }, { mise: null }, { ritsu: 5 }, { ritsu: 1 }, { shurui: 'x' }, { kind: 'dasu' }, { iretaDate: 'x' }, { iretaTime: 1440 }, { torikeshi: null }, { torikeshi: { date: D } }, { moto: 'x' }, { moto: 't2' }];
  for (const k of [...W.map((o) => M(1, o)), M(0, { torikeshi: undefined }), { ...a, tsukai: [...a.tsukai, { ...a.tsukai[1], id: 't3' }] }, { ...a, tsukai: [a.tsukai[1], a.tsukai[0]] }, { ...a, tsukai: [...a.tsukai, null] }, { ...a, tsukai: {} }]) {
    assert.equal(ugoki(k, 0, 0).msg, YOMENAI); no(k, 'tsukaiIre', T('t9'), YOMENAI); no(k, 'tsukaiNaosu', T('t9', { moto: 't2' }), YOMENAI); no(k, 'tsukaiYame', { id: 't2', today: D, now: 1 }, YOMENAI);
  }
  const u = URI(base(), 'u1', { genkin: 100 }), x = structuredClone(u); x.sales[0].total = 5; assert.equal(ugoki(x, 0, 0).msg, '読めない会計があります。'); u.sales[0].henkin = [{}]; assert.equal(ugoki(u, 0, 0).msg, '読めない返金があります。');
  const f = URI(base(), 'u1', { genkin: 100 }); delete f.sales[0].smn; assert.deepEqual([U(f, 0).iri.genkin, U(f, 1).iri.genkin], [100, 0]);
});
await t('置き場：出し入れの無い古い保存は空で読む・配列でなければ壊れた中身', async () => {
  let v = null; globalThis.localStorage = { getItem: () => v, setItem: (k, x) => { v = x; } }; const { store } = await import('../js/store.js');
  const s = base(); delete s.tsukai; delete s.shime; v = JSON.stringify(s); assert.deepEqual([store.load().tsukai, store.load().shime], [[], []]);
  for (const x of [null, {}, 'a', 0]) { v = JSON.stringify(base({ tsukai: x })); const mae = v; assert.throws(() => store.load(), /broken/); assert.equal((await store.run('tsukaiIre', T('t1'))).ok, false); assert.equal(v, mae); }
  v = null; assert.deepEqual(store.load('2027-03-17', 700).tsukai, []);
});
// ── 日締め（4b）。A＝3/14 初めて moto 50,000・現金49,500・使った2,144・数えた97,356・asu 50,000 ──
const KAWARI = '締めた後の直しで、数が変わりました。', YOMES = '前の日締めを読めません。', TN = { card: null, qr: null };
const UTSU = (st, o) => { const u = { id: 's' + st.shime.length, date: D, ...(st.shime.some((r) => !r.torikeshi) ? { kara: null, moto: null } : { kara: D, moto: 50000 }), sumi: null, kazoe: 97356, asu: 50000, tan: TN, hitoId: 'a', hitoko: '', today: o?.date ?? D, now: 1200, ...o }; return { mita: shimeKazu(st, st.shime.length, u), ...u }; };
const SM = (st, o) => run(st, 'shimeru', UTSU(st, o)), YAME = (st, id, today = D2) => run(st, 'shimeYame', { id, hitoId: 'a', today, now: 600 });
const K = (st, ban) => { const k = shimeMiru(st, ban); assert.ok(k.ok, k.msg); return k; }, SU = (st, ban) => { const { kazu: k } = K(st, ban); return [k.aru, k.sa, k.gin]; };
const MAE = () => run(URI(URI(base(), 'u1', { genkin: 44000 }), 'u2', { genkin: 5500 }), 'tsukaiIre', T('t1', { yen: 2144 })), A = () => SM(MAE());
const HEN = (st, id, today, kata = 'genkin') => { const s = st.sales.find((v) => v.id === id); return run(st, 'henkinSuru', { id, kazu: henkinKazu(s), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5500 }], kata, tanmatsu: true, shown: 5500, today, now: 700 }); };
const CARD = (st, id, today) => { const s = st.sales.find((v) => v.id === id); return run(st, 'naosu', { id, kazu: 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'a', pays: { ...Z, card: s.total }, azukari: null, shown: s.total, today, now: 600, lines: s.lines.map((l, ban) => ({ ban, qty: l.qty, price: l.price, staffId: l.staffId })) }); };

await t('日締めA：97,356・差0・入れる額47,356。残す形も', () => {
  const a = A(), { utsushi, ...r } = a.shime[0]; assert.deepEqual(SU(a, 0), [97356, 0, 47356]); assert.equal(K(a, 0).kawari, '');
  assert.deepEqual(r, { id: 's0', date: D, kara: D, moto: 50000, sumi: null, kazoe: 97356, asu: 50000, tan: TN, hitoId: 'a', hitoName: '青木', hitoko: '', iretaDate: D, iretaTime: 1200 });
  assert.deepEqual([utsushi.genkin, utsushi.uri.total, utsushi.tsuki.total, utsushi.gyo.map((g) => g.id), utsushi.hoka], [{ iri: 49500, kaeshi: 0, tsu: 2144, ire: 0, dasu: 0 }, 49500, 49500, ['t1'], []]);
  assert.deepEqual(run(a, 'shimeru', { id: 's0' }), a); // 2度押し
  const f = SM(URI(MAE(), 'u0', { genkin: 700 }, '2027-03-13')); assert.deepEqual([SU(f, 0), K(f, 0).kazu.tsuki.total], [[97356, 0, 47356], 50200]); // 初めての締めは、前の日に入れた会計を数えない
  const g = HEN(URI(MAE(), 'u0', { genkin: 5500 }, '2027-03-12'), 'u0', '2027-03-13'), h = run(MAE(), 'tsukaiIre', T('t2', { date: '2027-03-01', today: '2027-03-13' })); for (const v of [g, h]) assert.equal(shimeKazu(v, 0, UTSU(v)).aru, 97356);
});
await t('日締めB・C・D：締めた後の会計は次の回・後の現金の返金は返した回・カードへ直すと前の締めが変わる', () => {
  const b = URI(URI(A(), 'u3', { genkin: 5500 }), 'u4', { genkin: 3300 }, D2); assert.equal(K(b, 0).kawari, KAWARI); // 3/14 の売上が増えた
  const b15 = SM(b, { date: D2, kazoe: 58800 }), b16 = SM(b, { date: D3, kazoe: 58800 }); assert.deepEqual([SU(b15, 1), SU(b16, 1), SU(b15, 0)], [[58800, 0, 8800], [58800, 0, 8800], [97356, 0, 47356]]);
  assert.deepEqual([b15.shime[1].moto, K(b15, 1).kazu.moto, K(b15, 1).kazu.genkin.iri, K(b15, 1).kazu.uri.kata.genkin, K(b15, 1).kazu.hoka, K(b16, 1).kazu.hoka], [null, 50000, 8800, 3300, [D], [D, D2]]);
  const c = SM(HEN(A(), 'u2', D3), { date: D3, kazoe: 44500, asu: 44500 }); assert.deepEqual([SU(c, 1), K(c, 1).kazu.genkin.kaeshi, SU(c, 0)], [[44500, 0, 0], 5500, [97356, 0, 47356]]);
  const d = CARD(A(), 'u2', D2); assert.deepEqual([SU(d, 0), K(d, 0).kawari, shimeKazu(d, 1, UTSU(d, { date: D2 })).aru], [[91856, 5500, 47356], KAWARI, 50000]);
});
await t('日締めE・F・G・H・K：取り消して締め直す・足す額', () => {
  const e0 = YAME(URI(A(), 'u3', { genkin: 3300 }), 's0'), e = SM(e0, { sumi: 47356, kazoe: 53300, asu: 53300 }); for (const date of [D, D2]) assert.deepEqual(SU(SM(e0, { date, sumi: 47356, kazoe: 53300 }), 1), [53300, 0, 3300]);
  assert.deepEqual([SU(e, 1), e.shime.length, e.shime[0].torikeshi], [[53300, 0, 0], 2, { date: D2, time: 600, hitoId: 'a', hitoName: '青木' }]);
  const f0 = SM(MAE(), { date: D2, kara: D2 }); no(f0, 'shimeru', UTSU(f0), '3月15日を締めてあります。締め直す時は、先に締めを取り消してください。', 'date');
  const f = SM(YAME(f0, 's0'), { sumi: 0, today: D2, now: 10 }); assert.deepEqual([SU(f, 1), K(f, 1).kazu], [[97356, 0, 47356], { ...K(A(), 0).kazu, sumi: 0, tori: [{ date: D2, gin: 47356, sumi: null }] }]);
  const g0 = run(base(), 'tsukaiIre', T('t1', { yen: 2144 })), g = SM(g0, { kazoe: 47856 }), g2 = run(SM(g0, { kazoe: 47856, asu: 47856 }), 'tsukaiIre', T('t2', { kind: 'ireru', na: 'お釣り', yen: 2144, today: D2 }));
  assert.deepEqual([SU(g, 0), SU(g2, 0), shimeKazu(g2, 1, UTSU(g2, { date: D2 })).aru], [[47856, 0, -2144], [47856, 0, 0], 50000]); assert.deepEqual(SU(SM(YAME(g, 's0'), { sumi: -2144, kazoe: 50000 }), 1), [50000, 0, 0]);
  const k0 = YAME(run(A(), 'tsukaiIre', T('t2', { kind: 'dasu', na: '銀行', yen: 47356, date: D2, today: D2 })), 's0'), k = (sumi) => { const v = SM(k0, { sumi, kazoe: 50000, today: D2 }); return [SU(v, 1), K(v, 1).kazu.niju]; }; assert.deepEqual([k(0), k(47356)], [[[50000, 0, 0], []], [[2644, 47356, 0], ['t2']]]);
});
await t('日締めI：端末との差・返金だけの日・QR も・負のあるはずの額', () => {
  const s = URI(base(), 'u1', { card: 31900, qr: 800 }), x = (tan) => shimeKazu(s, 0, UTSU(s, { tan })).tanSa; assert.deepEqual([x(TN), x({ card: 31000, qr: 0 }), x({ card: null, qr: 800 })], [TN, { card: -900, qr: -800 }, { card: null, qr: 0 }]);
  const r = HEN(SM(s, { kazoe: 50000 }), 'u1', D2, 'card'), k = K(SM(r, { date: D2, kazoe: 50000, tan: { card: -5500, qr: null } }), 1).kazu; assert.deepEqual([k.app, k.tanSa], [{ card: -5500, qr: 0 }, { card: 0, qr: null }]);
  const m = run(base(), 'tsukaiIre', T('t1', { yen: 60000 })); assert.deepEqual(SU(SM(m, { kazoe: 0, asu: 0 }), 0), [-10000, 10000, 0]);
});
await t('日締めの断り：順・空と0・人・見た数', () => {
  const s = MAE(), q = (o, msg, f) => no(s, 'shimeru', UTSU(s, o), msg, f), KZ = '数が変わりました。もう一度確かめてください。', han = (na) => na + 'を、0円から9,999,999円までで入れてください。';
  q({ id: '' }, '開き直して確かめてください。'); q({ now: 1440 }, 'この端末の時計を確かめてください。'); q({ today: 'x' }, 'この端末の時計を確かめてください。'); q({ date: '2027-02-30', today: D }, '日付を入れてください。', 'date'); q({ date: D2, today: D }, '今日より後の日付は締められません。', 'date');
  q({ mita: undefined, kazoe: null }, KZ); no(URI(s, 'u9', { genkin: 1 }), 'shimeru', UTSU(s), KZ);
  for (const [f, na] of [['moto', '開けた時のお釣り'], ['kazoe', '数えた額'], ['asu', '明日のお釣り']]) for (const v of [null, undefined, '', '5', -1, 1.5, 10000000]) q({ [f]: v, hitoId: 'x' }, han(na), f);
  for (const v of ['5', 1.5, 10000000]) q({ tan: { card: null, qr: v } }, '端末の合計を確かめてください。', 'tan');
  q({ hitoko: '😀'.repeat(201) }, 'ひとことは、200字までで入れてください。', 'hitoko'); assert.equal(SM(s, { hitoko: ' ' + '😀'.repeat(200) + '\n' }).shime[0].hitoko, '😀'.repeat(200)); q({ hitoId: 'x' }, '入れた人を選んでください。', 'hito');
  const del = structuredClone(s); del.staff[0].del = true; no(del, 'shimeru', UTSU(del), '入れた人を選んでください。', 'hito');
  const u = UTSU(s, { kazoe: null, moto: null, asu: null }).mita; assert.deepEqual([u.ok, u.moto, u.aru, u.sa, u.gin], [true, null, null, null, null]); // 打っている途中
  const a = A(); no(a, 'shimeru', UTSU(a), '3月14日を締めてあります。締め直す時は、先に締めを取り消してください。', 'date'); no(a, 'shimeru', UTSU(a, { date: D2, moto: 50000 }), '開けた時のお釣りは、前の日締めの「明日のお釣り」です。開き直して確かめてください。', 'moto');
});
await t('締めの取り消し：生きた最後だけ・会計が読めなくても取り消せる', () => {
  const a = SM(A(), { date: D2, kazoe: 50000 }), y = (o) => ({ id: 's1', hitoId: 'a', today: D3, now: 1, ...o });
  no(a, 'shimeYame', y({ id: 's0' }), '先に、3月15日の締めを取り消してください。'); no(a, 'shimeYame', y({ id: 'x' }), 'その日締めがありません。'); no(a, 'shimeYame', y({ hitoId: 'x' }), '入れた人を選んでください。', 'hito'); no(a, 'shimeYame', y({ now: -1 }), 'この端末の時計を確かめてください。');
  const b = run(a, 'shimeYame', y()); no(b, 'shimeYame', y(), 'この日締めは、もう取り消されています。'); assert.ok(run(b, 'shimeYame', y({ id: 's0' })).shime[0].torikeshi);
  const x = A(); x.sales[0].total = 5; assert.deepEqual([shimeMiru(x, 0).msg, shimeKazu(x, 1, UTSU(A(), { date: D2 })).msg], ['読めない会計があります。', '読めない会計があります。']); assert.ok(YAME(x, 's0').shime[0].torikeshi); assert.equal(shimeMiru(a, 9).msg, 'その日締めがありません。');
});
await t('写しは切り離してある：締めた後に出し入れを直す・取り消すと「変わりました」', () => {
  const b = run(A(), 'tsukaiYame', { id: 't1', today: D2, now: 1 }); assert.deepEqual([b.shime[0].utsushi.gyo[0].torikeshi, SU(b, 0), K(b, 0).kawari], [undefined, [99500, -2144, 47356], KAWARI]);
  const c = run(A(), 'tsukaiNaosu', T('t2', { moto: 't1', yen: 2144, na: '別の名', today: D2 })); assert.deepEqual([SU(c, 0), K(c, 0).kawari], [[97356, 0, 47356], KAWARI]);
});
await t('使ったお金の種類：3つだけ・足した抜いたには付けない・額に入らない（定め＝docs/tsukai-shurui.md）', () => {
  const S = '種類を選んでください。', G = (st) => st.tsukai.map((r) => ['shurui' in r ? r.shurui : '鍵なし', shuruiOf(r)]);
  for (const shurui of ['kai', 'kotsu', 'hoka']) assert.deepEqual(G(run(base(), 'tsukaiIre', T('t1', { shurui }))), [[shurui, shurui]]);
  for (const shurui of [undefined, null, '', 'x', 0]) no(base(), 'tsukaiIre', T('t1', { shurui }), S, 'shurui');
  no(base(), 'tsukaiIre', T('t1', { shurui: '', mise: 'あ'.repeat(31) }), 'お店の名前は、30字までで入れてください。', 'mise'); no(base(), 'tsukaiIre', T('t1', { shurui: '', ritsu: null, yen: 0 }), S, 'shurui');
  const d = run(run(base(), 'tsukaiIre', T('t1', { kind: 'ireru' })), 'tsukaiIre', T('t2', { kind: 'dasu' })); assert.deepEqual(G(d), [['鍵なし', null], ['鍵なし', null]]);
  no(d, 'tsukaiNaosu', T('t3', { moto: 't2', shurui: '' }), S, 'shurui');
  // 欄が出来る前の行：読める・ほか・読むだけでは変わらない・締めた後も「変わりました」が出ない
  const f = run(run(base(), 'tsukaiIre', T('t1')), 'tsukaiIre', T('t2', { ritsu: 8, yen: 864 })); f.tsukai.forEach((r) => delete r.shurui); const mae = JSON.stringify(f);
  assert.deepEqual([tsukaiYomu(f).length, G(f), U(f, 0).tsu], [2, [['鍵なし', 'hoka'], ['鍵なし', 'hoka']], 2144]); assert.equal(JSON.stringify(f), mae);
  const s = SM(f, { kazoe: 47856, asu: 47856 }), smae = JSON.stringify(s); assert.deepEqual([K(s, 0).kawari, JSON.stringify(s)], ['', smae]);
  const g = run(f, 'tsukaiNaosu', T('t3', { moto: 't1', shurui: 'kotsu' })); assert.deepEqual([G(g), U(g, 0).tsu], [[['鍵なし', 'hoka'], ['鍵なし', 'hoka'], ['kotsu', 'kotsu']], 2144]);
  // 締めた後：次の日に外して、種類だけ直して、前の締めへ移す。額は同じで、名前を直した時と同じ文
  const tori = (o) => run(s, 'tsukaiNaosu', T('t3', { moto: 't1', today: D2, ...o })), a = tori({ shurui: 'kotsu' }), b = tori({ na: '別の名', shurui: 'hoka' });
  assert.deepEqual([SU(a, 0), K(a, 0).kawari, K(b, 0).kawari], [SU(s, 0), KAWARI, KAWARI]);
  // 読めない値
  for (const shurui of [null, '', 'x']) { const k = structuredClone(f); k.tsukai[1].shurui = shurui; assert.equal(tsukaiYomu(k), null); } const k = structuredClone(d); k.tsukai[1].shurui = 'hoka'; assert.equal(tsukaiYomu(k), null);
});
await t('読めない締め：締める・取り消す・見るの全部が止まる', () => {
  const a = SM(A(), { date: D2, kazoe: 50000 }); assert.equal(shimeYomu(a).length, 2);
  const e = (f) => { const k = structuredClone(a); f(k.shime, k); return k; }, warui = [(l) => l.push({}), (l) => l.push(null), (l, k) => { k.shime = {}; }, (l) => { l[1].id = 's0'; }, (l) => { l[1].date = D; }, (l) => { l[1].moto = 5; }, (l) => { l[0].moto = null; }, (l) => { l[0].torikeshi = { date: D, time: 1 }; }, (l) => { l[0].torikeshi = { date: D, time: 1, hitoId: 'a', hitoName: 'x' }; },
    ...[['id', ''], ['date', 'x'], ['moto', -1], ['kazoe', null], ['asu', 'x'], ['tan', null], ['tan', { card: 'x', qr: null }], ['tan', { card: null }], ['hitoId', ''], ['hitoName', null], ['hitoko', undefined], ['iretaDate', ''], ['iretaTime', 1440], ['utsushi', null]].map(([f, v]) => (l) => { l[0][f] = v; })];
  warui.forEach((f, i) => { const k = e(f); assert.equal(shimeYomu(k), null, 'warui ' + i); no(k, 'shimeru', { ...UTSU(a, { id: 'z', date: D3 }) }, YOMES); no(k, 'shimeYame', { id: 's1', hitoId: 'a', today: D3, now: 1 }, YOMES); assert.deepEqual([shimeMiru(k, 1).msg, shimeKazu(k, 2, { date: D3 }).msg], [YOMES, YOMES]); });
});
// ── 前の締めへ移す（4b2） ──
const UT = (st, nani, id, kai, ban) => run(st, 'kaiUtsusu', { nani, id, kai, ban }), IMA = (st, date) => shimeKazu(st, st.shime.length, UTSU(st, { date }));
const WASURE = (o) => run(SM(MAE(), { kazoe: 96076 }), 'tsukaiIre', T('w', { today: D2, ...o })); // 洗剤1,280を打ち忘れて締めた（数えた96,076）
await t('移す1・4・5：打ち忘れた出し入れ。戻すと元の数・締めを取り消して締め直しても同じ', () => {
  const a = WASURE(), b = UT(a, 'tsu', 'w', 0); assert.deepEqual([SU(a, 0), IMA(a, D2).aru, IMA(a, D2).mae], [[97356, -1280, 46076], 48720, [{ nani: 'tsu', id: 'w', saki: 0 }]]);
  assert.deepEqual([SU(b, 0), K(b, 0).kawari, IMA(b, D2).aru, IMA(b, D2).mae], [[96076, 0, 46076], KAWARI, 50000, []]);
  const { smn, ...x } = b.tsukai[1], { smn: moto, ...y } = a.tsukai[1]; assert.deepEqual([x, smn, moto], [y, 0, 1]); assert.deepEqual(UT(b, 'tsu', 'w', 1), a); assert.deepEqual(UT(b, 'tsu', 'w', 0), b);
  assert.deepEqual(SU(SM(YAME(b, 's0'), { sumi: 0, kazoe: 96076 }), 1), [96076, 0, 46076]);
});
await t('移す2：予約の会計の打ち忘れ。売上の日は変わらず、その返金も動かない', () => {
  const a = URI(SM(MAE(), { kazoe: 102856 }), 'w', { genkin: 5500 }, D2); a.sales[2].bookingId = 'b1'; a.bookings.push({ id: 'b1', date: D });
  assert.deepEqual([SU(a, 0), IMA(a, D2).aru, IMA(a, D2).mae], [[97356, 5500, 52856], 55500, [{ nani: 'uri', id: 'w', saki: 0 }]]);
  const b = UT(a, 'uri', 'w', 0); assert.deepEqual([SU(b, 0), IMA(b, D2).aru, IMA(b, D2).uri.total, b.sales[2].date], [[102856, 0, 52856], 50000, 5500, D2]);
  a.bookings[0].date = D2; assert.deepEqual(IMA(a, D3).mae, []); a.bookings = []; assert.deepEqual(IMA(a, D2).mae, []); // 会計の日の予約・予約が無い
  const yoru = URI(A(), 'y', { genkin: 5500 }); yoru.sales[2].bookingId = 'b1'; yoru.bookings.push({ id: 'b1', date: D }); assert.deepEqual(IMA(yoru, D2).mae, []); // 締めた後の、その日の夜の会計
  const c = UT(HEN(a, 'w', D3), 'uri', 'w', 0); assert.deepEqual([c.sales[2].smn, c.sales[2].henkin[0].smn], [0, 1]);
  a.bookings = [{ id: 'b1', date: D }]; const go = SM(a, { date: D2, kazoe: 55500 }), ato = URI(go, 'z', { genkin: 100 }, D3); ato.sales[3].bookingId = 'b1'; assert.deepEqual([IMA(go, D3).mae, K(ato, 1).kazu.mae.map((v) => v.id), IMA(ato, D3).mae.map((v) => v.id)], [[], ['w'], ['z']]); // 前の回・後の回の会計は出ない
  const f = structuredClone(b); delete f.sales[2].smn; assert.deepEqual(UT(f, 'uri', 'w', 0), f); assert.equal(UT(f, 'uri', 'w', 1).sales[2].smn, 1); // 印の無い会計＝0
});
await t('移す3：間に締めた日が在っても、起きた日の締めへ。取り消した締めは移す先に出ない', () => {
  const m = SM(SM(MAE(), { kazoe: 96076 }), { date: D2, kazoe: 50000 }), a = run(m, 'tsukaiIre', T('w', { today: D3 })), b = UT(a, 'tsu', 'w', 0);
  assert.deepEqual([IMA(a, D3).mae, IMA(a, D3).aru], [[{ nani: 'tsu', id: 'w', saki: 0 }], 48720]); assert.deepEqual([SU(b, 0), SU(b, 1), IMA(b, D3).aru], [[96076, 0, 46076], [50000, 0, 0], 50000]);
  assert.deepEqual(IMA(run(m, 'tsukaiIre', T('w', { date: D2, today: D3 })), D3).mae, [{ nani: 'tsu', id: 'w', saki: 1 }]); assert.deepEqual(IMA(run(m, 'tsukaiIre', T('w', { date: D3, today: D3 })), D3).mae, []);
  assert.deepEqual([K(a, 1).kazu.mae, IMA(a, D3).mae.length], [[], 1]); // 後の回の物は、締めた回の一覧に出ない
  const n = SM(SM(run(A(), 'tsukaiIre', T('w', { date: D3, today: D3 })), { date: D2, today: D3, kazoe: 48720, asu: 48720 }), { date: D3, kazoe: 48720, asu: 48720 }); assert.deepEqual(K(n, 1).kazu.mae, []); // 後の締めは移す先に出ない
  const c = SM(YAME(SM(MAE(), { kazoe: 96076 }), 's0'), { sumi: 0, kazoe: 96076 }); assert.deepEqual(IMA(run(c, 'tsukaiIre', T('w', { today: D2 })), D2).mae, [{ nani: 'tsu', id: 'w', saki: 1 }]);
});
await t('移す6：前の締めの額と同じ「抜いた」「足した」は気づかせる。止めない', () => {
  const g = (st, id, kind, yen, date = D2) => run(st, 'tsukaiIre', T(id, { kind, na: '銀行', yen, date, today: date })), a = g(A(), 'x', 'dasu', 47356); assert.deepEqual([IMA(a, D2).niju, IMA(a, D2).aru], [['x'], 2644]);
  assert.deepEqual([IMA(run(a, 'tsukaiYame', { id: 'x', today: D2, now: 1 }), D2).niju, IMA(run(a, 'tsukaiYame', { id: 'x', today: D2, now: 1 }), D2).aru], [[], 50000]); for (const [k, y] of [['ireru', 47356], ['dasu', 47355], ['tsukau', 47356]]) assert.deepEqual(IMA(g(A(), 'x', k, y), D2).niju, []);
  const h = SM(g(MAE(), 'x', 'dasu', 30000, D), { kazoe: 67356 }); assert.deepEqual([SU(h, 0), K(h, 0).kazu.niju, IMA(h, D2).niju], [[67356, 0, 17356], [], []]);
  const f = SM(MAE(), { kazoe: 47856 }); assert.deepEqual([IMA(g(f, 'x', 'ireru', 2144), D2).niju, IMA(g(f, 'x', 'dasu', 2144), D2).niju], [['x'], []]);
  assert.deepEqual(Object.keys(f.shime[0].utsushi).filter((k) => k === 'mae' || k === 'niju'), []); const b = SM(a, { date: D2, kazoe: 2644, asu: 2644 }); assert.equal(K(b, 1).kawari, ''); // 一覧は比べに入れない
  const w = WASURE(), z = SM(w, { date: D2, kazoe: 48720, asu: 48720 }); assert.deepEqual([K(z, 1).kazu.mae.length, K(z, 1).kawari], [1, '']);
});
await t('移す7：返金の打ち忘れ。返金だけが移る', () => {
  const a = HEN(HEN(SM(MAE(), { kazoe: 91856 }), 'u2', D2), 'u1', D2), b = UT(a, 'hen', 'u2', 0, 0); assert.deepEqual([SU(a, 0), IMA(a, D2).aru], [[97356, -5500, 41856], 39000]);
  assert.deepEqual([SU(b, 0), IMA(b, D2).aru, b.sales[1].smn, b.sales[1].henkin[0].smn, b.sales[1].henkin[0].date], [[91856, 0, 41856], 44500, 0, 0, D2]); assert.deepEqual(UT(b, 'hen', 'u2', 1, 0), a);
});
await t('移す：断り', () => {
  const a = SM(YAME(WASURE(), 's0'), { sumi: 0, kazoe: 96076 }), q = (o, msg, st = a) => no(st, 'kaiUtsusu', { nani: 'tsu', id: 'w', kai: 1, ...o }, msg), NAI = 'その行がありません。';
  q({ kai: 0 }, 'その締めは、取り消されています。'); for (const kai of [3, -1, null, undefined, '1']) q({ kai }, 'その日締めがありません。'); for (const o of [{ id: 'x' }, { nani: 'uri', id: 'x' }, { nani: 'hen', id: 'x', ban: 0 }, { nani: 'hen', id: 'u1', ban: 0 }, { nani: 'x', id: 'u1' }]) q(o, NAI);
  const h = HEN(a, 'u2', D3), y = run(h, 'henkinYame', { id: 'u2', kazu: henkinKazu(h.sales[1]), nao: 0, hitoId: 'a', tanmatsu: true, today: D3, now: 800 }); q({ nani: 'hen', id: 'u2', ban: 0 }, SUMI, y); q({}, SUMI, run(a, 'tsukaiYame', { id: 'w', today: D3, now: 1 }));
  const e = (f) => { const k = structuredClone(a); f(k); return k; }; q({}, YOMES, e((k) => { k.shime[0].asu = null; })); q({}, YOMENAI, e((k) => { k.tsukai.push({}); })); q({}, '読めない会計があります。', e((k) => { k.sales[0].total = 5; })); q({}, '読めない返金があります。', e((k) => { k.sales[0].henkin = [{}]; }));
});
// ── 締め直す時に、もう動かしたお金と数え始めた日を打つ（4b3） ──
const NAOSHI = (st, o) => { const v = SM(st, { kazoe: 50000, ...o }), ban = v.shime.length - 1; assert.equal(K(v, ban).kawari, ''); return SU(v, ban); }, GIN = (st, o) => shimeKazu(st, st.shime.length, UTSU(st, o)).tori.map((x) => x.gin);
await t('締め直しL・M・R・T：打ち間違い・2度の締め直し・袋に置いた・動かさずに2度', () => {
  assert.deepEqual(NAOSHI(YAME(SM(MAE(), { kazoe: 97556 }), 's0'), { sumi: 47356 }), [50000, 0, 0]);
  const e = SM(YAME(URI(A(), 'u3', { genkin: 3300 }), 's0'), { sumi: 47356, kazoe: 53300 }); assert.deepEqual(NAOSHI(YAME(e, 's1'), { sumi: 50656 }), [50000, 0, 0]);
  const r = SM(YAME(A(), 's0'), { sumi: 47356, kazoe: 50000 }); assert.deepEqual([SU(r, 1), r.shime[1].kara, r.shime[1].sumi, r.shime[1].utsushi.tori], [[50000, 0, 0], D, 47356, [{ date: D, gin: 47356, sumi: null }]]);
  const x = YAME(SM(YAME(SM(MAE(), { kazoe: 97556 }), 's0'), { sumi: 0 }), 's1'); assert.deepEqual([GIN(x), IMA(x, D).tori.map((v) => v.sumi)], [[47556, 47356], [null, 0]]);
  const g = (yen) => run(x, 'tsukaiIre', T('g', { kind: 'dasu', na: '銀行', yen })); for (const y of [47556, 47356]) assert.deepEqual(shimeKazu(g(y), 2, UTSU(g(y), { sumi: 1 })).niju, ['g']);
});
await t('締め直しN・N2：2日とも、または後の日だけ取り消す', () => {
  const n = SM(URI(A(), 'u3', { genkin: 3300 }, D2), { date: D2, kazoe: 53300 }), a = YAME(n, 's1', D3), b = YAME(a, 's0', D3); assert.deepEqual(SU(n, 1), [53300, 0, 3300]);
  for (const date of [D, D2]) { assert.deepEqual(NAOSHI(b, { date, sumi: 50656 }), [50000, 0, 0]); const v = IMA(SM(b, { date, sumi: 50656, kazoe: 50000 }), D3); assert.deepEqual([v.aru, v.sumi, v.kara, v.tori], [50000, null, null, []]); }
  for (const date of [D2, D3]) assert.deepEqual([NAOSHI(a, { date, sumi: 3300 }), GIN(a, { date })], [[50000, 0, 0], [3300]]);
});
await t('締め直しQ・S：試しの締めは数え始めた日より前なら訊かない・数え始めた後に出て行った分だけ', () => {
  const q = YAME(SM(base(), { date: '2027-03-01', kara: '2027-03-01', kazoe: 50000 }), 's0', '2027-03-02'), m = run(URI(q, 'u1', { genkin: 49500 }), 'tsukaiIre', T('t1', { yen: 2144 })); assert.deepEqual([NAOSHI(m, { kazoe: 97356 }), GIN(m)], [[97356, 0, 47356], []]);
  const s = URI(YAME(SM(MAE(), { date: D2, kara: D2 }), 's0'), 'u3', { genkin: 3300 }, D2); assert.deepEqual([NAOSHI(s, { date: D2, kara: D2, sumi: 0, kazoe: 53300 }), GIN(s, { date: D2, kara: D2 })], [[53300, 0, 3300], [47356]]);
});
await t('年が打ちかけの日付は、入れる・直す・締めるで断り、前に残った物は読める（定め＝docs/regi-nen.md）', () => {
  const HD = '日付の年を確かめてください。', HK = '数え始めた日を確かめてください。', DAME = ['0002-12-26', '0020-12-26', '0202-12-26', '1999-12-31'], YOI = '2000-01-01', a = run(base(), 'tsukaiIre', T('t1'));
  for (const date of DAME) { no(base(), 'tsukaiIre', T('t1', { date, na: '', ritsu: 1 }), HD, 'date'); no(a, 'tsukaiNaosu', T('t2', { moto: 't1', date }), HD, 'date'); no(MAE(), 'shimeru', UTSU(MAE(), { kara: date }), HK, 'kara'); no(MAE(), 'shimeru', { ...UTSU(MAE(), { kara: date }), mita: null }, HK, 'kara'); }
  assert.equal(run(base(), 'tsukaiIre', T('t1', { date: YOI })).tsukai[0].date, YOI); assert.equal(SM(MAE(), { kara: YOI }).shime[0].kara, YOI);
  const f = structuredClone(a); f.tsukai[0].date = DAME[0]; assert.equal(tsukaiYomu(f)?.length, 1); no(f, 'tsukaiNaosu', T('t2', { moto: 't1', date: DAME[0], yen: 5 }), HD, 'date'); assert.equal(run(f, 'tsukaiNaosu', T('t2', { moto: 't1' })).tsukai.at(-1).date, D);
  const g = A(); g.shime[0].kara = DAME[0]; const k = shimeMiru(g, 0); assert.ok(k.ok, k.msg); assert.equal(SM(g, { date: D2 }).shime.length, 2); assert.ok(YAME(g, 's0').shime[0].torikeshi);
});
await t('締め直しの断り：数え始めた日 → お釣り → もう動かしたお金 → 数えた額。要らない時に来た物', () => {
  const m = MAE(), y = YAME(A(), 's0'), a = A(), q = (st, o, msg, f) => no(st, 'shimeru', UTSU(st, o), msg, f), UGO = 'もう動かしたお金を入れてください。無い時は0です。', HI = '開き直して確かめてください。';
  for (const kara of [null, undefined, '', '2027-02-30', D2]) q(m, { kara, moto: null }, '数え始めた日を確かめてください。', 'kara');
  q(y, { moto: null }, '開けた時のお釣りを、0円から9,999,999円までで入れてください。', 'moto'); for (const sumi of [null, undefined, '', '0', 1.5, 10000000, -10000000]) q(y, { sumi, kazoe: null }, UGO, 'sumi'); q(y, { sumi: 0, kazoe: null }, '数えた額を、0円から9,999,999円までで入れてください。', 'kazoe');
  for (const sumi of [9999999, -9999999]) assert.equal(SM(y, { sumi }).shime[1].sumi, sumi);
  for (const sumi of [0, 5]) { q(m, { sumi }, HI, 'sumi'); q(a, { date: D2, sumi }, HI, 'sumi'); } q(a, { date: D2, kara: D2 }, '開けた時のお釣りは、前の日締めの「明日のお釣り」です。' + HI, 'kara');
  const k = IMA(y, D); assert.deepEqual([k.ok, k.aru, k.sa, k.gin], [true, null, null, 47356]); const u = UTSU(y, { sumi: 0 }); no(y, 'shimeru', { ...u, sumi: 1 }, '数が変わりました。もう一度確かめてください。');
});
await t('締め直し：読めない締め', () => {
  const s = SM(YAME(A(), 's0'), { sumi: 0 }), w = SM(s, { date: D2, kazoe: 50000 }), yo = (f) => { const k = structuredClone(w); f(k.shime); return shimeYomu(k); }; assert.ok(yo(() => {}));
  for (const f of [(l) => { l[1].kara = 'x'; }, (l) => { l[1].kara = D2; }, (l) => { l[1].kara = null; }, (l) => { delete l[1].kara; }, (l) => { l[2].kara = D; }, (l) => { l[0].kara = D2; }, (l) => { l[1].sumi = '0'; }, (l) => { l[1].sumi = 1.5; }, (l) => { delete l[1].sumi; }]) assert.equal(yo(f), null);
});
// ── 締めた後の返金の取り消し：打ち間違いの直しか、お金が戻ったか（4b4）。元の会計 c は 3/13 の11,000・カード ──
const MC = () => URI(MAE(), 'c', { card: 11000 }, '2027-03-13'), CS = (st) => st.sales.find((v) => v.id === 'c');
const KAE = (st, kata, yen = 5500, today = D2, o) => run(st, 'henkinSuru', { id: 'c', kazu: henkinKazu(CS(st)), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen }], kata, tanmatsu: true, shown: yen, today, now: 700, ...o });
const TO = (st, o) => ({ id: 'c', kazu: henkinKazu(CS(st)), nao: 0, hitoId: 'a', tanmatsu: true, today: D2, now: 660, ...o }), TORI = (st, itsu, today = D2) => run(st, 'henkinYame', TO(st, { itsu, today }));
const SK = (st, ban) => { const { kazu: v } = K(st, ban); return [v.aru, v.sa, v.app.card]; }, IK = (st, date = D2) => { const v = IMA(st, date); return [v.aru, v.app.card]; };
const SHIMETA = (kata, kazoe, yen) => SM(KAE(MC(), kata, yen, D), { kazoe }), REI1 = () => KAE(TORI(SHIMETA('card', 97356), 'ima'), 'genkin');
await t('返金の取り消し1〜4：お金が戻った。前の締めは動かず、今の回に戻る', () => {
  assert.deepEqual([SK(REI1(), 0), K(REI1(), 0).kazu.uri.total, IK(REI1())], [[97356, 0, -5500], 49500, [44500, 5500]]);
  const b = SHIMETA('genkin', 91856), c = KAE(TORI(b, 'ima'), 'card'); assert.deepEqual([SK(b, 0), SK(c, 0), IK(c)], [[91856, 0, 0], [91856, 0, 0], [55500, -5500]]);
  const d = KAE(TORI(b, 'ima'), 'genkin', 3300); assert.deepEqual([SK(d, 0), IK(d)], [[91856, 0, 0], [52200, 0]]);
  const e = KAE(TORI(SHIMETA('card', 97356), 'ima'), 'card', 3300); assert.deepEqual([SK(e, 0), IK(e)], [[97356, 0, -5500], [50000, 2200]]);
  assert.deepEqual(IMA(TORI(b, 'ima'), D3).hoka, [D2]); const z = SM(c, { date: D2, kazoe: 55500, tan: { card: -5500, qr: null } }); assert.deepEqual([SK(z, 1), K(z, 1).kawari], [[55500, 0, -5500], '']);
});
await t('返金の取り消し5：打ち間違いの直しは、前の回から消えて、入れ直しも前の回に入る', () => {
  const a = SHIMETA('card', 91856), b = TORI(a, 'mae'), c = KAE(b, 'genkin', 5500, D2, { moto: 0 }); assert.deepEqual([SK(a, 0), SK(b, 0), IK(b)], [[97356, -5500, -5500], [97356, -5500, 0], [50000, 0]]);
  assert.deepEqual([SK(c, 0), IK(c), CS(c).henkin[1].date], [[91856, 0, 0], [50000, 0], D]); assert.deepEqual(ireNaoseru(CS(b), D2), [0]);
});
await t('返金の取り消し6・10：締め直した後も同じ。数え始めた日より前の返金は、戻った分だけ数える', () => {
  const zen = KAE(TORI(SM(KAE(MC(), 'card', 5500, '2027-03-13')), 'ima'), 'genkin'); for (const st of [REI1(), zen]) assert.deepEqual(NAOSHI(YAME(st, 's0'), { sumi: 47356, kazoe: 44500 }), [44500, 0, -5500]);
  assert.equal(GIN(YAME(zen, 's0')).length, 1); assert.equal(IMA(YAME(zen, 's0'), D).app.card, 5500); assert.equal(IMA(YAME(REI1(), 's0'), D).app.card, 0);
  const j = TORI(KAE(URI(base(), 'c', { card: 11000 }, '2027-03-13'), 'genkin', 5500, '2027-03-13'), 'ima', D); assert.equal(shimeKazu(j, 0, UTSU(j, { moto: 44500 })).aru, 50000);
  const y = TORI(KAE(URI(base(), 'c', { card: 11000 }, '2027-03-12'), 'genkin', 5500, '2027-03-12'), 'ima', '2027-03-13'); assert.equal(shimeKazu(y, 0, UTSU(y)).aru, 50000); // 返したのも戻ったのも、数え始めた日より前
});
await t('返金の取り消し8：訊く時と、残す形', () => {
  const kata = (st, o) => Object.keys(CS(run(st, 'henkinYame', TO(st, o))).henkin[0].torikeshi), YON = ['date', 'time', 'hitoId', 'hitoName'], ITS = [...YON, 'itsu', 'smn'], kyou = KAE(MC(), 'card'), sh = SHIMETA('card', 97356);
  for (const itsu of ['mae', 'ima', 'x', undefined]) assert.deepEqual(kata(kyou, { itsu }), YON); // 今日の返金・締めていない
  assert.deepEqual([kata(kyou, { itsu: 'mae', today: D3 }), kata(sh, { itsu: 'ima', today: D })], [ITS, ITS]); no(sh, 'henkinYame', TO(sh), 'お金が動いたかを選んでください。', 'itsu'); // 後の日・同じ日でも締めた後・選ばなければ断る
  assert.deepEqual([kata(YAME(sh, 's0'), { itsu: 'ima', today: D }), kata(KAE(SM(MC()), 'card'), { itsu: 'ima' })], [YON, YON]); // 締めは取り消してある・締めた後の回の返金
  assert.deepEqual(CS(TORI(sh, 'ima')).henkin[0].torikeshi, { date: D2, time: 660, hitoId: 'a', hitoName: '青木', itsu: 'ima', smn: 1 }); const ko = structuredClone(sh); ko.shime = [{}]; assert.deepEqual(kata(ko, { itsu: 'mae', today: D }), ITS); // 壊れた締めでも取り消せる
  for (const itsu of ['', null, undefined, 'x', 0]) no(sh, 'henkinYame', TO(sh, { itsu, tanmatsu: false }), 'お金が動いたかを選んでください。', 'itsu'); no(sh, 'henkinYame', TO(sh, { itsu: 'x', hitoId: 'x' }), '取り消した人を選んでください。', 'hito');
});
await t('返金の取り消し：戻った返金は入れ直せない・読めない印・売上はどちらも同じ', () => {
  const a = TORI(SHIMETA('card', 97356), 'ima'), m = TORI(SHIMETA('card', 97356), 'mae'); assert.deepEqual([ireNaoseru(CS(a), D2), henkinModori(CS(a)).map((x) => x.yen), henkinModori(CS(m))], [[], [5500], []]);
  no(a, 'henkinSuru', { id: 'c', kazu: henkinKazu(CS(a)), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5500 }], kata: 'genkin', shown: 5500, today: D2, now: 700, moto: 0 }, 'お金が戻った返金は、入れ直せません。新しい返金を入れてください。', 'moto');
  const w = (f) => { const v = structuredClone(a); f(CS(v).henkin[0].torikeshi); return ugoki(v, 0, 9).msg; }; assert.equal(w(() => {}), undefined);
  for (const f of [(x) => { delete x.smn; }, (x) => { delete x.itsu; }, (x) => { x.itsu = 'x'; }, (x) => { x.smn = -1; }, (x) => { x.smn = 1.5; }, (x) => { x.smn = '1'; }]) assert.equal(w(f), '読めない返金があります。');
  assert.deepEqual([K(a, 0).kazu.uri, K(a, 0).kazu.tsuki], [K(m, 0).kazu.uri, K(m, 0).kazu.tsuki]);
});
// ── 「お金が戻ったか」の選び直しと、戻りを別の締めへ移す（4b4b）。つながり＝入れ直しでつながる返金の全部 ──
const ERA = (st, itsu, ban = 0, today = D2) => run(st, 'henkinErabi', { id: 'c', ban, itsu, hitoId: 'a', today, now: 720 }), IRE = (st, kata, ban = 0) => KAE(st, kata, 5500, D2, { moto: ban });
const FURUI = (st) => { const v = structuredClone(TORI(st, 'mae')), t = CS(v).henkin.at(-1).torikeshi; delete t.itsu; delete t.smn; return v; }; // 選ぶ所が無かった頃の取り消し
const eNo = (st, o, msg, f) => no(st, 'henkinErabi', { id: 'c', ban: 0, itsu: 'ima', hitoId: 'a', today: D2, now: 720, ...o }, msg, f), IKI = '入れ直した返金を、先に取り消してください。', FUTA = '入れ直した返金か、元の返金が「お金が戻った」になっています。先に、そちらを選び直してください。', IRENAI = 'お金が戻った返金は、入れ直せません。新しい返金を入れてください。';
const ireNo = (st, moto, msg) => no(st, 'henkinSuru', { id: 'c', kazu: henkinKazu(CS(st)), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5500 }], kata: 'card', tanmatsu: true, shown: 5500, today: D2, now: 700, moto }, msg, 'moto');
await t('選び直し7・11：戻りと新しい返金を、前の締めへ移す', () => {
  const a = UT(UT(REI1(), 'mod', 'c', 0, 0), 'hen', 'c', 0, 1); assert.deepEqual([SK(a, 0).filter((_, i) => i !== 1), IK(a)], [[91856, 0], [50000, 0]]);
  const b = SM(SHIMETA('genkin', 91856), { date: D2, kazoe: 55500 }), c = TORI(b, 'ima', D3), d = UT(c, 'mod', 'c', 1, 0);
  assert.deepEqual([SK(c, 0), SK(c, 1), IK(c, D3)], [[91856, 0, 0], [50000, 5500, 0], [55500, 0]]); assert.deepEqual([SK(d, 0), SK(d, 1), IK(d, D3)], [[91856, 0, 0], [55500, 0, 0], [50000, 0]]);
  assert.deepEqual(UT(d, 'mod', 'c', 2, 0), c); // 戻せば元の通り
  const e = UT(c, 'hen', 'c', 1, 0); assert.deepEqual([CS(e).henkin[0].smn, CS(e).henkin[0].torikeshi.smn], [1, 2]); // 返した方だけが動く
});
await t('選び直し：移す時の断り', () => {
  const q = (st, nani, msg, ban = 0) => no(st, 'kaiUtsusu', { nani, id: 'c', kai: 0, ban }, msg), NAI = 'その行がありません。', sh = SHIMETA('card', 97356);
  for (const v of [TORI(sh, 'mae'), FURUI(sh)]) { q(v, 'mod', NAI); q(v, 'hen', SUMI); } q(sh, 'mod', NAI); q(TORI(sh, 'ima'), 'mod', NAI, 1); no(sh, 'kaiUtsusu', { nani: 'mod', id: 'x', kai: 0, ban: 0 }, NAI);
  no(TORI(sh, 'ima'), 'kaiUtsusu', { nani: 'mod', id: 'c', kai: 5, ban: 0 }, 'その日締めがありません。'); no(YAME(TORI(sh, 'ima'), 's0'), 'kaiUtsusu', { nani: 'mod', id: 'c', kai: 0, ban: 0 }, 'その締めは、取り消されています。');
});
await t('選び直し9・9c・9d：選び間違いを直すと、初めから正しく選んだ時と同じ数', () => {
  const a = TORI(SHIMETA('genkin', 91856), 'mae'), b = ERA(a, 'ima'), c = KAE(b, 'card'); assert.deepEqual([SK(a, 0), IK(a)], [[97356, -5500, 0], [50000, 0]]);
  assert.deepEqual([SK(b, 0), IK(b), SK(c, 0), IK(c)], [[91856, 0, 0], [55500, 0], [91856, 0, 0], [55500, -5500]]);
  const s = SM(a, { date: D2, kazoe: 55500 }), z = ERA(s, 'ima', 0, D3); assert.deepEqual([SK(s, 1), SK(z, 1), IK(s, D3), IK(z, D3)], [[50000, 5500, 0], [55500, 0, 0], [50000, 0], [50000, 0]]);
  const d = TORI(SHIMETA('card', 91856), 'ima'), e = IRE(ERA(d, 'mae'), 'genkin'); assert.deepEqual([SK(d, 0), IK(d)], [[97356, -5500, -5500], [50000, 5500]]); assert.deepEqual([SK(e, 0), IK(e)], [[91856, 0, 0], [50000, 0]]);
});
await t('選び直し9b・ア・イ・ウ：つながりの中で、生きた物かお金が戻った物は1つまで', () => {
  const a = IRE(TORI(SHIMETA('genkin', 91856), 'mae'), 'card'); eNo(a, {}, IKI);
  const b = ERA(TORI(a, 'mae'), 'ima'), c = KAE(b, 'card'); assert.deepEqual([SK(c, 0), IK(c)], [[91856, 0, 0], [55500, -5500]]);
  assert.deepEqual([ireNaoseru(CS(TORI(a, 'mae')), D2), ireNaoseru(CS(b), D2)], [[1], []]); ireNo(b, 1, IRENAI);
  const i = ERA(TORI(IRE(TORI(SHIMETA('card', 91856), 'mae'), 'genkin'), 'mae'), 'ima', 1); assert.deepEqual([SK(i, 0), IK(i)], [[91856, 0, 0], [55500, 0]]); eNo(i, {}, FUTA); assert.deepEqual(ireNaoseru(CS(i), D2), []);
  eNo(b, { ban: 1 }, FUTA); assert.deepEqual(CS(ERA(ERA(b, 'mae'), 'ima', 1)).henkin.map((h) => h.torikeshi.itsu), ['mae', 'ima']);
  assert.equal(CS(ERA(TORI(KAE(TORI(SHIMETA('card', 97356), 'mae'), 'card'), 'ima', D3), 'ima')).henkin.filter((h) => h.torikeshi.itsu === 'ima').length, 2); // つながっていない返金は、別に選べる
});
await t('選び直し：残す形・同じ値・断りと、その順', () => {
  const a = TORI(SHIMETA('card', 97356), 'mae'), T0 = CS(a).henkin[0].torikeshi, b = ERA(a, 'ima', 0, D3), er = (date, o) => ({ date, time: 720, hitoId: 'a', hitoName: '青木', ...o });
  assert.deepEqual(CS(b).henkin[0].torikeshi, { ...T0, itsu: 'ima', erabi: er(D3) }); assert.deepEqual([ERA(a, 'mae', 0, D3), ERA(b, 'ima', 0, D2)], [a, b]); assert.deepEqual(CS(ERA(b, 'mae')).henkin[0].torikeshi, { ...T0, erabi: er(D2) });
  const NAI = 'その行がありません。', TOKEI = 'この端末の時計を確かめてください。', HITO = '替えた人を選んでください。', ITSU = 'お金が動いたかを選んでください。', sh = SHIMETA('card', 97356);
  for (const ban of [1, -1, 0.5, '0', null, undefined]) eNo(a, { ban, today: 'x' }, NAI); eNo(sh, { now: -1 }, NAI); eNo(FURUI(sh), {}, NAI); eNo(a, { today: 'x', hitoId: 'x' }, TOKEI); eNo(a, { now: 1440 }, TOKEI);
  eNo(a, { hitoId: 'x', itsu: 'x' }, HITO, 'hito'); const k = structuredClone(a); k.staff[0].del = true; eNo(k, {}, HITO, 'hito'); for (const itsu of ['', null, undefined, 'x', 0]) eNo(IRE(a, 'card'), { itsu }, ITSU, 'itsu');
  eNo(a, { id: 'x', ban: 9 }, 'この会計は読めません。選び直していません。'); const w = (f, msg) => { const v = structuredClone(b); f(CS(v).henkin[0].torikeshi); eNo(v, { ban: 9 }, msg); return ugoki(v, 0, 9).msg; }, YO = '返金の控えを読めません。選び直していません。';
  for (const f of [(x) => { x.erabi = null; }, (x) => { x.erabi.date = 'x'; }, (x) => { x.erabi.time = 1440; }, (x) => { x.erabi.hitoId = ''; }, (x) => { delete x.erabi.hitoName; }, (x) => { delete x.itsu; delete x.smn; }]) assert.equal(w(f, YO), '読めない返金があります。'); assert.equal(w(() => {}, NAI), undefined);
});
await t('選び直し：乱数で混ぜても、つながりごとに生きた物かお金が戻った物は1つまで・いつも読める', () => {
  let r = 20271226; const R = (k) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return Math.floor((r / 4294967296) * k); }, kazu = { kaesu: 0, tori: 0, ire: 0, era: 0, ikiNo: 0, futaNo: 0, ireNo: 0 }, KT = ['genkin', 'card'], IT = ['mae', 'ima'];
  for (let g = 0; g < 60; g++) {
    let st = SHIMETA(KT[R(2)], 97356, 100); const yaru = (op, a, na, ngs = {}) => { const x = apply(st, op, a); if (x.ok) { if (x.state !== st) st = x.state; kazu[na]++; } else { assert.ok(ngs[x.msg], op + ' ' + x.msg); kazu[ngs[x.msg]]++; } };
    for (let i = 0; i < 25; i++) {
      const l = CS(st).henkin, n = l.length, iki = l.some((h) => !h.torikeshi), sumi = new Set(l.map((h) => h.moto)), k = R(4), H = { id: 'c', kazu: henkinKazu(CS(st)), nao: 0, hitoId: 'a', tanmatsu: true, today: D2, now: 700 }, K1 = { ...H, wake: 'henpin', gyo: [{ ban: 0, yen: 100 }], kata: KT[R(2)], shown: 100 };
      if (k === 0 && n < 12) yaru('henkinSuru', K1, 'kaesu'); else if (k === 1 && iki) yaru('henkinYame', { ...H, today: D3, itsu: IT[R(2)] }, 'tori');
      else if (k === 2) { const m = l.flatMap((h, j) => (h.torikeshi && !sumi.has(j) ? [j] : [])); if (m.length) { const moto = m[R(m.length)], dekiru = ireNaoseru(CS(st), D2).includes(moto), mae = kazu.ire; yaru('henkinSuru', { ...K1, moto }, 'ire', { [IRENAI]: 'ireNo' }); assert.equal(kazu.ire > mae, dekiru); } }
      else { const m = l.flatMap((h, j) => (h.torikeshi ? [j] : [])); if (m.length) yaru('henkinErabi', { id: 'c', ban: m[R(m.length)], itsu: IT[R(2)], hitoId: 'a', today: D3, now: 1 }, 'era', { [IKI]: 'ikiNo', [FUTA]: 'futaNo' }); }
      const v = CS(st).henkin, ne = []; v.forEach((h, j) => { ne[j] = h.moto === undefined ? j : ne[h.moto]; }); const atta = v.flatMap((h, j) => (!h.torikeshi || h.torikeshi.itsu === 'ima' ? [ne[j]] : []));
      assert.equal(new Set(atta).size, atta.length, JSON.stringify(v)); assert.ok(ugoki(st, 0, 9).ok);
    }
  }
  for (const [na, k] of Object.entries({ kaesu: 100, tori: 100, ire: 60, era: 100, ikiNo: 20, futaNo: 20, ireNo: 20 })) assert.ok(kazu[na] >= k, JSON.stringify(kazu));
});
// ── 取り消しの窓と、選び直す窓（4b5）──
await t('返金の取り消し12：締める前に客が戻し、打ち忘れて締めた＝記録だけの直しで、差が消える', () => {
  const a = SHIMETA('genkin', 97356); assert.deepEqual([SK(a, 0)[0], SK(a, 0)[1]], [91856, 5500]);
  const b = TORI(a, 'mae'); assert.deepEqual([SK(b, 0)[0], SK(b, 0)[1], IK(b)[0]], [97356, 0, 50000]);
});
await t('窓で訊く字の元：訊かない・返した日・締めの日・読めない日・取り消した後の締めは見ない', () => {
  const q = (st, today = D, ban = 0) => itsuKiku(st, 'c', ban, today), kyou = KAE(MC(), 'card', 5500, D), sh = SHIMETA('card', 97356);
  assert.deepEqual([q(kyou), q(kyou, D2), q(sh), q(sh, D2)], [null, { date: D, shime: null }, { date: D, shime: D }, { date: D, shime: D }]);
  assert.deepEqual([q(sh, D2, 1), q(sh, D2, -1), itsuKiku(sh, 'x', 0, D2), itsuKiku(MC(), 'c', 0, D2)], [null, null, null, null]); // 無い行・無い会計・返金なし
  assert.deepEqual([q(YAME(sh, 's0')), q(YAME(sh, 's0'), D2)], [null, { date: D, shime: null }]); // 締めは取り消してある
  assert.deepEqual([q(YAME(TORI(sh, 'ima', D), 's0')), q(KAE(SM(MC()), 'card'), D3)], [{ date: D, shime: null }, { date: D2, shime: null }]); // 取り消した後に、締めの方も取り消した・締めた後の回の返金
  for (const r of [{}, null, { date: '3/14' }]) { const v = structuredClone(sh); v.shime = [r]; assert.deepEqual(q(v), { date: D, shime: '' }); }
  const t1 = TORI(kyou, 'mae'), ato = SM(t1, { date: D2, today: D2, kazoe: 1 }); assert.deepEqual([q(t1, D3), q(ato, D3)], [{ date: D, shime: null }, { date: D, shime: null }]); assert.equal(ato.shime.length, 1); // 取り消した後に締めても、字は変わらない
  const s2 = TORI(sh, 'ima'); assert.deepEqual([q(s2, D3), q(SM(s2, { date: D2, today: D2, kazoe: 1 }), D3)], [{ date: D, shime: D }, { date: D, shime: D }]);
});
await t('選び直す窓：初めの値・送る物・開かない時', () => {
  const sh = SHIMETA('card', 97356), a = TORI(sh, 'mae'), mita = (st) => ({ kazu: henkinKazu(CS(st)), nao: 0 }), h = (st, o, ban = 0, id = 'c') => erabiHajime(st, id, ban, { ...mita(st), ...o }), NAI = 'その行がありません。', KA = 'ほかの画面で会計が変わっています。開き直して確かめてください。';
  for (const itsu of ['mae', 'ima']) { const v = TORI(sh, itsu), r = h(v); assert.ok(r.ok, r.msg); assert.deepEqual([r.d, r.m.itsu, r.m.ban, r.m.hito, r.m.h, r.m.moto], [{ hito: '', itsu }, itsu, 0, [['a', '青木']], henRireki(CS(v))[0], CS(v)]); assert.notEqual(r.m.moto, CS(v)); assert.equal(r.m.h.tori.itsu, itsu); }
  const r = h(a), b = run(a, 'henkinErabi', { ...erabiOsu(r.m, { hito: 'a', itsu: 'ima' }), today: D2, now: 720 }); assert.deepEqual(b, ERA(a, 'ima')); assert.equal(CS(b).henkin[0].torikeshi.itsu, 'ima');
  no(a, 'henkinErabi', { ...erabiOsu(r.m, { hito: '', itsu: 'ima' }), today: D2, now: 720 }, '替えた人を選んでください。', 'hito');
  const ng = (x, msg) => assert.deepEqual([x.ok, x.msg], [false, msg]);
  ng(h(sh), NAI); ng(h(FURUI(sh)), NAI); ng(h(a, {}, 1), NAI); ng(h(a, {}, null), NAI); ng(h(a, { kazu: 0 }), KA); ng(h(a, { nao: 1 }), KA); ng(erabiHajime(a, 'c', 0), KA); ng(h(a, {}, 0, 'x'), 'この会計は読めません。選び直していません。');
  const ko = structuredClone(a); CS(ko).henkin[0].torikeshi.smn = -1; ng(erabiHajime(ko, 'c', 0, mita(a)), '返金の控えを読めません。選び直していません。');
});
await t('取り消しの窓：初めは選んでいない・選んだ物だけを送る', () => {
  const sh = SHIMETA('card', 97356), r = yameHajime(sh, 'c', { kazu: henkinKazu(CS(sh)), nao: 0 }), o = (itsu) => ({ ...yameOsu(r.m, { hito: 'a', tan: true, itsu }), today: D2, now: 660 }); assert.ok(r.ok, r.msg); assert.equal(r.d.itsu, '');
  assert.equal('itsu' in o(''), false); no(sh, 'henkinYame', o(''), 'お金が動いたかを選んでください。', 'itsu'); for (const itsu of ['mae', 'ima']) assert.deepEqual(run(sh, 'henkinYame', o(itsu)), TORI(sh, itsu));
});
await t('出し入れの口の kai：開いた時から締めが替わっていれば3つとも断る', () => {
  const M = 'ほかの画面で日締めが変わりました。閉じて、開き直してください。', YA = (id, kai) => ({ id, today: D, now: 900, ...(kai !== undefined && { kai }) });
  const a = run(run(base(), 'tsukaiIre', T('k1', { kai: [0, 0] })), 'tsukaiNaosu', T('k2', { moto: 'k1', yen: 864, kai: [0, 0] })), b = run(a, 'tsukaiYame', YA('k2', [0, 0]));
  assert.deepEqual([b.tsukai.map((r) => 'kai' in r), b.tsukai.map((r) => r.torikeshi !== undefined)], [[false, false], [true, true]]);
  const c = run(run(base(), 'tsukaiIre', T('k1')), 'shimeru', UTSU(run(base(), 'tsukaiIre', T('k1')), {})), y = YAME(c, c.shime[0].id);
  for (const [s, dame, yoi] of [[c, [[0, 0], [1, 0], 1, null, '1,1'], [1, 1]], [y, [[0, 0], [1, 1]], [1, 0]]]) {
    for (const kai of dame) { no(s, 'tsukaiIre', T('k3', { kai }), M); no(s, 'tsukaiNaosu', T('k3', { moto: 'k1', kai }), M); no(s, 'tsukaiYame', YA('k1', kai), M); }
    for (const kai of [yoi, undefined]) { assert.equal(run(s, 'tsukaiIre', T('k3', { kai })).tsukai[1].smn, 1); assert.equal(run(s, 'tsukaiNaosu', T('k3', { moto: 'k1', kai })).tsukai[1].smn, 0); run(s, 'tsukaiYame', YA('k1', kai)); }
    assert.deepEqual(run(s, 'tsukaiIre', T('k1', { kai: [9, 9] })).tsukai, s.tsukai); assert.deepEqual(run(s, 'tsukaiNaosu', T('k1', { moto: 'k0', kai: [9, 9] })).tsukai, s.tsukai);
  }
});
await t('ほかの日の分：0:10 に足した出し入れでは出さない。会計・返金・返金の取り消しなら出す', () => {
  const H = (s) => { const k = shimeKazu(s, s.shime.length, { date: D, kara: D, moto: 50000, sumi: null, kazoe: null, asu: null, tan: { card: null, qr: null } }); assert.ok(k.ok, k.msg); return k.hoka; };
  const a = URI(base(), 'u1', { genkin: 5500 }), b = run(a, 'tsukaiIre', T('k1', { today: D2, now: 10 }));
  assert.deepEqual([U(b, 0).hi, U(b, 0).kinHi, H(b)], [[D, D2], [D], []]);
  assert.deepEqual(H(URI(b, 'u2', { genkin: 100 }, D2)), [D2]); const h = HEN(b, 'u1', D2); assert.deepEqual(H(h), [D2]);
  const y = run(h, 'henkinYame', { id: 'u1', kazu: henkinKazu(h.sales[0]), nao: 0, hitoId: 'a', itsu: 'ima', today: D3, now: 600 }); assert.deepEqual(H(y), [D2, D3]);
});
await t('4d3 ほかの日の分：端末の札はカードと QR の日だけ・現金の札は現金の日だけ', () => {
  const D11 = '2027-03-11', D12 = '2027-03-12', D13 = '2027-03-13', NAI = { tan: [], gen: [] }, T13 = { tan: [D13], gen: [] }, G13 = { tan: [], gen: [D13] };
  const S12 = SM(URI(base(), 'u0', { card: 5500 }, D12), { date: D12, kara: D12, kazoe: 50000, tan: { card: 5500, qr: null } }), H = (st) => { const k = shimeKazu(st, st.shime.length, UTSU(st)); assert.ok(k.ok, k.msg); return hokaHi(st, st.shime.length, k); };
  // 打つ時と、締めた後の画面で同じ
  const ko = (st, m) => { assert.deepEqual(H(st), m); const z = SM(st), b = z.shime.length - 1; assert.deepEqual(hokaHi(z, b, K(z, b).kazu), m); };
  const po = URI(S12, 'p', { point: 100 }, D13); assert.deepEqual(shimeKazu(po, 1, UTSU(po)).hoka, [D13]); ko(po, NAI); // 1（写しの hoka の意味は今まで通り）
  ko(URI(S12, 'a', { genkin: 100 }, D13), G13); ko(URI(S12, 'a', { card: 100 }, D13), T13); ko(URI(S12, 'a', { qr: 100 }, D13), T13); // 2・3
  ko(URI(S12, 'a', { genkin: 100, card: 200 }, D13), { tan: [D13], gen: [D13] }); // 4
  ko(HEN(S12, 'u0', D13), G13); ko(HEN(S12, 'u0', D13, 'card'), T13); // 5
  ko(run(S12, 'tsukaiIre', T('k', { date: D13, today: D13 })), NAI); ko(URI(S12, 'a', { genkin: 1, card: 2 }), NAI); // 6・8
  const s = URI(URI(URI(base(), 'c', { card: 3 }, D11), 'b', { card: 2 }, D13), 'd', { card: 4 }, D13), G = (kara) => hokaHi(s, 0, shimeKazu(s, 0, UTSU(s, { kara }))); assert.deepEqual([G(D11), G(D13)], [{ tan: [D11, D13], gen: [] }, T13]); // 7
});
await t('締めた日の「変わりました」：月の合計だけが変わった日の kawariHi は空。その日の数が変わった日は出る', () => {
  const a = SM(URI(base(), 'u0', { genkin: 5500 }, '2027-03-05'), { date: '2027-03-05', kara: '2027-03-05', kazoe: 55500 }), b = SM(URI(a, 'u1', { genkin: 44000 }), { kazoe: 94000 });
  const KA = (st) => [0, 1].map((i) => { const m = K(st, i); return [m.kawari, m.kawariHi]; });
  assert.deepEqual(KA(b), [['', ''], ['', '']]); const c = CARD(b, 'u0', D2), z = JSON.stringify(c); assert.deepEqual(KA(c), [[KAWARI, KAWARI], [KAWARI, '']]); assert.equal(JSON.stringify(c), z); // 見ただけで記録は変わらない
  const d = URI(b, 'u2', { genkin: 1000 }); assert.deepEqual(KA(d), [['', ''], [KAWARI, KAWARI]]);
});
// 別のタブで締めを移した行（4c4a・期待値＝docs/regi-4c4a-shiken.md・手計算）
const UTSUTTA = 'この行は、ほかの画面で別の日締めへ移されました。閉じて、確かめてください。', KAIK = 'ほかの画面で日締めが変わりました。閉じて、開き直してください。';
const A2 = () => run(A(), 'tsukaiIre', T('t2', { yen: 3000, today: D2 })), YA = (id, o) => ({ id, today: D2, now: 900, ...o }), NA = (id, moto, o) => T(id, { moto, today: D2, ...o }), S0 = (st) => SU(st, 0).slice(0, 2), I = (st) => IMA(st, D2).aru;
const YH2 = (st) => { const v = st.sales.find((x) => x.id === 'u2'), r = yameHajime(st, 'u2', { kazu: henkinKazu(v), nao: 0 }); assert.ok(r.ok, r.msg); return (itsu) => ({ ...yameOsu(r.m, { hito: 'a', tan: true, itsu }), today: D2, now: 660 }); };
const EH2 = (st) => { const v = st.sales.find((x) => x.id === 'u2'), r = erabiHajime(st, 'u2', 0, { kazu: henkinKazu(v), nao: 0 }); assert.ok(r.ok, r.msg); return (itsu) => ({ ...erabiOsu(r.m, { hito: 'a', itsu }), today: D2, now: 720 }); };
await t('移した行の出し入れ：古い窓からの直し・取り消しは断り、数は変わらない（1〜4）', () => {
  const a = A2(); assert.deepEqual([S0(a), I(a)], [[97356, 0], 47000]);
  const b = UT(a, 'tsu', 't2', 0); assert.deepEqual([S0(b), I(b)], [[94356, 3000], 50000]);
  no(b, 'tsukaiNaosu', NA('t3', 't2', { yen: 4000, smn: 1 }), UTSUTTA); no(b, 'tsukaiYame', YA('t2', { smn: 1 }), UTSUTTA); assert.deepEqual([S0(b), I(b)], [[94356, 3000], 50000]);
  const c = run(UT(b, 'tsu', 't2', 1), 'tsukaiNaosu', NA('t3', 't2', { yen: 4000, smn: 1 })), d = UT(c, 'tsu', 't3', 0); assert.deepEqual([S0(d), I(d)], [[93356, 4000], 50000]);
  const e = UT(A(), 'tsu', 't1', 1); assert.deepEqual([S0(e)[0], I(e)], [99500, 47856]);
  for (const smn of [0, null, '1']) { no(e, 'tsukaiNaosu', NA('t3', 't1', { smn }), UTSUTTA); no(e, 'tsukaiYame', YA('t1', { smn }), UTSUTTA); }
  const g = UT(a, 'tsu', 't1', 1); assert.deepEqual([S0(g)[0], I(g)], [99500, 44856]); no(g, 'tsukaiYame', YA('t1', { smn: 0 }), UTSUTTA);
});
await t('移した行の出し入れ：移していなければ今まで通り・印の無い行は読めない・断りの順（5・6）', () => {
  const a = A2(), kowa = structuredClone(a); delete kowa.tsukai[1].smn;
  for (const smn of [1, undefined]) { assert.equal(I(run(a, 'tsukaiNaosu', NA('t3', 't2', { yen: 4000, smn }))), 46000); assert.equal(I(run(a, 'tsukaiYame', YA('t2', { smn }))), 50000); no(kowa, 'tsukaiNaosu', NA('t3', 't2', { smn }), YOMENAI); no(kowa, 'tsukaiYame', YA('t2', { smn }), YOMENAI); }
  const b = UT(a, 'tsu', 't2', 0), c = YAME(b, 's0'), d = run(b, 'tsukaiYame', YA('t2'));
  no(c, 'tsukaiNaosu', NA('t3', 't2', { smn: 1, kai: [1, 1] }), KAIK); no(c, 'tsukaiYame', YA('t2', { smn: 1, kai: [1, 1] }), KAIK);
  no(d, 'tsukaiNaosu', NA('t3', 't2', { smn: 1, kai: [1, 1] }), SUMI); no(d, 'tsukaiYame', YA('t2', { smn: 1, kai: [1, 1] }), SUMI);
  no(b, 'tsukaiNaosu', NA('t3', 't2', { smn: 1, yen: 0 }), UTSUTTA); // 中身より先に、移されたを言う
});
await t('一覧から移す口：描いた時の回と締めの数を比べる。2度押しは良し（7〜9）', () => {
  const U4 = (st, nani, id, kai, ban, smn, shimeKai) => ['kaiUtsusu', { nani, id, kai, ban, smn, shimeKai }], yo = (st, ...a) => run(st, ...U4(st, ...a)), da = (st, a, msg) => no(st, ...U4(st, ...a), msg), KK = [1, 1];
  const a = A2(), b = yo(a, 'tsu', 't2', 0, undefined, 1, KK); assert.deepEqual([S0(b), I(b)], [[94356, 3000], 50000]); assert.deepEqual(yo(b, 'tsu', 't2', 0, undefined, 1, KK), b);
  da(b, ['tsu', 't2', 1, undefined, 1, KK], UTSUTTA);
  const c = SM(a, { date: D2, today: D2, kazoe: 47000 }); da(c, ['tsu', 't1', 1, undefined, 0, KK], KAIK); assert.equal(yo(c, 'tsu', 't1', 1, undefined, 0).tsukai[0].smn, 1); da(c, ['tsu', 't2', 1, undefined, 1, KK], KAIK);
  const h = HEN(A(), 'u2', D), m = run(h, 'henkinYame', YH2(h)('ima')), H = (st) => st.sales[1].henkin[0];
  const h0 = yo(h, 'hen', 'u2', 0, 0, 1, KK); assert.equal(H(h0).smn, 0); assert.deepEqual(yo(h0, 'hen', 'u2', 0, 0, 1, KK), h0); da(h0, ['hen', 'u2', 1, 0, 1, KK], UTSUTTA);
  const m0 = yo(m, 'mod', 'u2', 0, 0, 1, KK); assert.deepEqual([H(m0).smn, H(m0).torikeshi.smn], [1, 0]); assert.deepEqual(yo(m0, 'mod', 'u2', 0, 0, 1, KK), m0); da(m, ['mod', 'u2', 0, 0, 0, KK], UTSUTTA);
  const u = structuredClone(A()); delete u.sales[0].smn; assert.equal(yo(u, 'uri', 'u1', 1, undefined, 0, KK).sales[0].smn, 1); da(u, ['uri', 'u1', 1, undefined, 1, KK], UTSUTTA); assert.deepEqual(yo(u, 'uri', 'u1', 0, undefined, 1, KK), u);
});
await t('移した返金：古い窓からの取り消しは断り、数は変わらない（10・12）', () => {
  const h = HEN(A(), 'u2', D), o = YH2(h); assert.deepEqual([S0(h), I(h)], [[97356, 0], 44500]);
  const b = UT(h, 'hen', 'u2', 0, 0); assert.deepEqual([S0(b), I(b)], [[91856, 5500], 50000]); assert.equal(o('mae').smn, 1);
  no(b, 'henkinYame', o('mae'), UTSUTTA); no(b, 'henkinYame', { ...o('mae'), hitoId: '' }, UTSUTTA); assert.deepEqual(S0(run(b, 'henkinYame', { ...o('mae'), smn: undefined })), [97356, 0]); // 守りが無い時の数
  assert.equal(I(run(h, 'henkinYame', o('mae'))), 50000); const f = structuredClone(b); delete f.sales[1].henkin[0].smn; assert.equal(YH2(f)('mae').smn, 0); assert.deepEqual(S0(run(f, 'henkinYame', YH2(f)('mae'))), [97356, 0]);
});
await t('移した返金と戻り：古い窓からの選び直しは断り、数は変わらない（11・12）', () => {
  const h = HEN(A(), 'u2', D), m = run(h, 'henkinYame', YH2(h)('ima')), o = EH2(m)('mae'); assert.deepEqual([S0(m), I(m)], [[97356, 0], 50000]); assert.deepEqual([o.smn, o.modoSmn], [1, 1]);
  const b = UT(m, 'hen', 'u2', 0, 0); assert.deepEqual([S0(b)[0], I(b)], [91856, 55500]); no(b, 'henkinErabi', o, UTSUTTA); no(b, 'henkinErabi', { ...o, hitoId: '' }, UTSUTTA);
  no(UT(m, 'mod', 'u2', 0, 0), 'henkinErabi', o, UTSUTTA); assert.equal(I(run(m, 'henkinErabi', o)), 50000);
});
await t('出し入れの窓：開いた時の回を渡す。保存する時に読み直さない・足す窓は渡さない', async () => {
  let st = A2(), p = null; const oku = [], x = { S: () => st, P: () => p, uid: () => 'n1', hiraku: () => D2, open: (v) => { p = v; }, run: async (op, a) => { oku.push([op, a]); return { ok: true }; }, tomeru() {}, shut() {}, toast() {}, draw() {} }, { A: G } = makeDashiire(x);
  G.dsnao({ id: 't2' }); p.snap = JSON.stringify(p.d); p.d.yen = '4000'; st = UT(st, 'tsu', 't2', 0); assert.equal('smn' in p.d, false); await G.dsosu(); assert.deepEqual([oku[0][0], oku[0][1].smn, oku[0][1].kai, oku[0][1].yen], ['tsukaiNaosu', 1, [1, 1], 4000]); no(st, 'tsukaiNaosu', { ...oku[0][1], today: D2, now: 900 }, UTSUTTA);
  G.dsyame(); assert.equal(oku.length, 1); await G.dsyame(); assert.deepEqual([oku[1][0], oku[1][1]], ['tsukaiYame', { id: 't2', kai: [1, 1], smn: 1 }]);
  G.dsnao({ id: 't1' }); p.ask2 = true; await G.dsyame(); assert.equal(oku[2][1].smn, 0);
  G.dstasu(); await G.dsosu(); assert.deepEqual([oku[3][0], 'smn' in oku[3][1]], ['tsukaiIre', false]);
});
// ── 一覧の行（4c4c1・定め＝docs/regi-4c4c1.md、期待値＝docs/regi-4c4c-shiken.md）。画面と同じく、shimeKazu の答えの kara を渡す ──
const G = (st, ban, kara = null) => { const g = ugokiGyo(st, ban, kara); assert.ok(g.ok, g.msg); return g.gyo; }, KG = (st, ban) => G(st, ban, K(st, ban).kazu.kara), NAG = (v) => v.map((g) => [g.nani, g.id, g.smn]);
await t('一覧1・2：打ち忘れた出し入れ。領収書の日だけで、時は出さない・入れた日を添える・外すと元に戻る', () => {
  const a = WASURE(), b = UT(a, 'tsu', 'w', 0); assert.deepEqual(G(a, 1), [{ nani: 'tsu', id: 'w', smn: 1, date: D, time: null, na: '洗剤', mise: 'マツキヨ', kind: 'tsukau', ireta: D2, pays: { genkin: -1280 } }]);
  assert.deepEqual(NAG(KG(a, 0)), [['uri', 'u2', 0], ['uri', 'u1', 0], ['tsu', 't1', 0]]); assert.deepEqual(NAG(KG(b, 0)), [['uri', 'u2', 0], ['uri', 'u1', 0], ['tsu', 'w', 0], ['tsu', 't1', 0]]); assert.deepEqual(G(b, 1), []);
  assert.deepEqual([SU(b, 0), IMA(b, D2).aru], [[96076, 0, 46076], 50000]); assert.deepEqual(UT(b, 'tsu', 'w', 1), a);
});
await t('一覧3・11：払い方は現金・カード・QR だけ。ポイントだけの会計は出ない', () => {
  const a = URI(URI(A(), 'm', { genkin: 2500, card: 3000, point: 500 }, D2), 'p', { point: 700 }, D2), b = UT(a, 'uri', 'm', 0), v = (st) => { const k = IMA(st, D2); return [k.aru, k.app.card]; };
  assert.deepEqual(G(a, 1).map(({ time, ...g }) => [Number.isInteger(time), g]), [[true, { nani: 'uri', id: 'm', smn: 1, date: D2, na: '', pays: { genkin: 2500, card: 3000 } }]]); assert.deepEqual([v(a), v(b), G(b, 1)], [[52500, 3000], [50000, 0], []]);
  assert.deepEqual([K(b, 0).kazu.aru - K(a, 0).kazu.aru, K(b, 0).kazu.app.card - K(a, 0).kazu.app.card, NAG(KG(b, 0))[0]], [2500, 3000, ['uri', 'm', 0]]);
  assert.deepEqual(G(URI(base(), 'q', { qr: 900 }), 0).map((g) => g.pays), [{ qr: 900 }]);
});
await t('一覧4：お金が戻った返金は、返金と戻りの2行。番と smn はそれぞれの物で、そのまま移せる', () => {
  const m = TORI(KAE(SM(MC()), 'card'), 'ima', D3), k = G(m, 1); assert.deepEqual(k, [{ nani: 'mod', id: 'c', ban: 0, na: '', smn: 1, date: D3, time: 660, pays: { card: 5500 } }, { nani: 'hen', id: 'c', ban: 0, na: '', smn: 1, date: D2, time: 700, pays: { card: -5500 } }]);
  const b = UT(m, 'hen', 'c', 0, k[1].ban); assert.deepEqual([NAG(G(b, 1)), NAG(KG(b, 0)).at(0)], [[['mod', 'c', 1]], ['hen', 'c', 0]]); assert.deepEqual([IMA(b, D3).app.card, K(b, 0).kazu.app.card], [5500, -5500]); // 会計 c は 3/13＝数え始めた日より前なので、3/14 には返金だけが入る
  const n = KAE(TORI(KAE(SM(MC()), 'card'), 'mae'), 'genkin', 5500, D3); assert.deepEqual(G(n, 1).map((g) => [g.nani, g.ban, g.pays]), [['hen', 1, { genkin: -5500 }]]); // 打ち間違いで取り消した0番は出ない
});
await t('一覧5：取り消した締めの分も、今の回に入る', () => {
  const a = URI(YAME(SM(URI(A(), 'x1', { genkin: 1000 }, D2), { date: D2, kazoe: 51000 }), 's1'), 'x2', { genkin: 2000 }, D2); assert.deepEqual(NAG(G(a, 2)), [['uri', 'x2', 2], ['uri', 'x1', 1]]);
  const b = UT(a, 'uri', 'x1', 0); assert.deepEqual([NAG(G(b, 2)), NAG(KG(b, 0))[0], G(b, 1)], [[['uri', 'x2', 2]], ['uri', 'x1', 0], []]);
});
await t('一覧11：初めての締めは、合計が使った数え始めた日から。2回目からは範囲なし', () => {
  const a = URI(URI(base(), 'k1', { genkin: 1000 }, '2027-03-12'), 'k2', { genkin: 2000 }), v = (kara) => { const k = shimeKazu(a, 0, UTSU(a, { kara })); return [k.genkin.iri, NAG(G(a, 0, k.kara))]; };
  assert.deepEqual(v(D), [2000, [['uri', 'k2', 0]]]); assert.deepEqual(v('2027-03-12'), [3000, [['uri', 'k2', 0], ['uri', 'k1', 0]]]);
  const b = URI(SM(a, { kazoe: 52000 }), 'k3', { genkin: 500 }, D2); assert.deepEqual([shimeKazu(b, 1, UTSU(b, { date: D2 })).kara, NAG(G(b, 1))], [null, [['uri', 'k3', 1]]]); assert.deepEqual(NAG(KG(b, 0)), [['uri', 'k2', 0]]);
});
await t('一覧16・19：締め直した日の行を外して移しても「変わりました」は残らない。写しと記録の smn はそのまま', () => {
  const a = SM(YAME(SM(run(base(), 'tsukaiIre', T('t')), { kazoe: 48720 }), 's0'), { sumi: 0, kazoe: 48720 }), w = (st) => { const k = K(st, 1); return [k.kazu.aru, k.kazu.sa, k.kawari, k.kawariHi]; };
  const b = UT(a, 'tsu', 't', 2), c = UT(b, 'tsu', 't', 1); assert.deepEqual([w(a), w(b), w(c)], [[48720, 0, '', ''], [50000, -1280, KAWARI, KAWARI], [48720, 0, '', '']]); assert.deepEqual([c.tsukai[0].smn, c.shime], [1, a.shime]);
  assert.equal(a.shime[1].utsushi.gyo[0].smn, 0); assert.equal('mae' in a.shime[1].utsushi, false); const x = structuredClone(c), u = structuredClone(c); x.shime[1].utsushi.gyo[0].yen = 1281; assert.equal(w(x)[2], KAWARI); u.shime[1].utsushi.gyo[0] = null; assert.equal(w(u)[2], KAWARI);
  const s = WASURE(), o = UTSU(s, { date: D2, kazoe: 48720 }), d = UT(s, 'tsu', 'w', 0); no(d, 'shimeru', o, '数が変わりました。もう一度確かめてください。'); assert.equal(run(s, 'shimeru', o).shime[1].utsushi.gyo[0].smn, 1);
});
await t('一覧：読めない記録は、合計と同じ文で断る', () => {
  const a = A(), z = (f, msg) => { const k = structuredClone(a); f(k); assert.deepEqual(ugokiGyo(k, 1, null), { ok: false, msg }); };
  z((k) => { k.sales[0].date = 'x'; }, '読めない会計があります。'); z((k) => { k.tsukai[0].yen = 'x'; }, YOMENAI); z((k) => { k.shime = [{}]; }, YOMES); for (const ban of [-1, 2, '1', null]) assert.deepEqual(ugokiGyo(a, ban, null), { ok: false, msg: 'その日締めがありません。' });
});
await t('一覧9：乱数でも、行の和は合計と同じ・保存した締めは変わらない', () => {
  let r = 20261226; const R = (m) => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor((r / 2147483648) * m); }, kai = { uri: 0, tsu: 0, hen: 0, tori: 0, shime: 0, yame: 0, utsu: 0 }, hi = (d) => new Date(Date.UTC(2027, 2, 14 + d)).toISOString().slice(0, 10);
  for (let g = 0; g < 40; g++) {
    let st = base(), d = 0; const su = (na, op, a) => { const mae = st.shime.map((v) => JSON.stringify(v.utsushi)), k = apply(st, op, a); if (!k.ok) return; st = k.state; kai[na]++; mae.forEach((v, i) => assert.equal(JSON.stringify(st.shime[i].utsushi), v)); };
    for (let i = 0; i < 40; i++) {
      const today = hi(d), w = R(12), s = st.sales[R(st.sales.length)], kata = ['genkin', 'card', 'qr', 'point'][R(4)];
      if (w < 3) { st = URI(st, `g${i}`, { [kata]: 5500, [['genkin', 'qr'][R(2)]]: 1000 + R(900) }, today); kai.uri++; }
      else if (w < 5) su('tsu', 'tsukaiIre', T(`y${i}`, { kind: KIND[0], date: hi(R(d + 1)), yen: 1 + R(3000), today }));
      else if (w < 6 && s) su('hen', 'henkinSuru', { id: s.id, kazu: henkinKazu(s), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 500 }], kata, tanmatsu: true, shown: 500, today, now: 700 });
      else if (w < 8 && s) su('tori', 'henkinYame', { id: s.id, kazu: henkinKazu(s), nao: 0, hitoId: 'a', tanmatsu: true, today, now: 660, itsu: ['ima', 'mae'][R(2)] });
      else if (w < 9) { const ato = st.shime.findLast((v) => !v.torikeshi); if (!ato || ato.date < today) su('shime', 'shimeru', UTSU(st, { date: today, kazoe: R(99999), asu: R(999), sumi: IMA(st, today).tori.length ? 0 : null })); if (st.shime.length && !st.shime.at(-1).torikeshi) d++; }
      else if (w < 10 && R(2)) { const v = st.shime.findLast((x) => !x.torikeshi); if (v) su('yame', 'shimeYame', { id: v.id, hitoId: 'a', today, now: 600 }); }
      else { const b = [st.shime.length, ...st.shime.flatMap((v, i) => (v.torikeshi ? [] : [i]))][R(1 + st.shime.filter((v) => !v.torikeshi).length)], k = G(st, b, b < st.shime.length ? st.shime[b].kara : null), g = k[R(k.length)]; if (g) su('utsu', 'kaiUtsusu', { nani: g.nani, id: g.id, ban: g.ban, smn: g.smn, kai: R(st.shime.length + 1), shimeKai: [st.shime.length, st.shime.filter((v) => !v.torikeshi).length] }); }
      for (let b = 0; b <= st.shime.length; b++) {
        if (st.shime[b]?.torikeshi) continue; // 取り消した締めは開けない。その分は次の回に入る
        const k = b < st.shime.length ? K(st, b).kazu : IMA(st, hi(d + 1)); assert.ok(k.ok, k.msg); const v = G(st, b, k.kara), wa = (f) => v.reduce((n, x) => n + (x.pays[f] ?? 0), 0), { iri, kaeshi, tsu, ire, dasu } = k.genkin;
        assert.deepEqual([wa('genkin'), wa('card'), wa('qr')], [iri - kaeshi - tsu + ire - dasu, k.app.card, k.app.qr]);
      }
    }
  }
  for (const [na, min] of Object.entries({ uri: 200, tsu: 100, hen: 30, tori: 20, shime: 40, yame: 10, utsu: 60 })) assert.ok(kai[na] >= min, `${na} が ${kai[na]} 回だけ`);
  if (process.env.KAISUU) console.log(JSON.stringify(kai));
});
if (n !== 62 || all !== 62) process.exitCode = 1;
console.log(`出し入れと日締めの決まり ${n}/62`);
