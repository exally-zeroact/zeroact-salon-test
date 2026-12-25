// レジの出し入れと動いたお金に、手で書いた期待値を当てる（定め＝docs/regi-4t.md）
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { KIND, tsukaiYomu, ugoki } from '../js/shime.js';
import { henkinKazu } from '../js/regi.js';
let n = 0, all = 0; const t = async (name, f) => { all++; try { await f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D = '2027-03-14', D2 = '2027-03-15', D3 = '2027-03-16', Z = { genkin: 0, card: 0, qr: 0, point: 0 };
const base = (o) => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [], ...o });
const run = (s, op, a) => { const r = apply(s, op, a); assert.ok(r.ok, r.msg); return r.state; };
const no = (s, op, a, msg, f) => { const mae = JSON.stringify(s), r = apply(s, op, a); assert.deepEqual([r.ok, r.msg, r.f, r.state], [false, msg, f, undefined]); assert.equal(JSON.stringify(s), mae); };
const T = (id, o) => ({ id, kind: 'tsukau', date: D, na: '洗剤', mise: 'マツキヨ', ritsu: 10, yen: 1280, today: D, now: 700, ...o });
const URI = (st, id, pays, today = D) => { const p = { ...Z, ...pays }, yen = p.genkin + p.card + p.qr + p.point; return run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '指名料', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: p, azukari: p.genkin || null, shown: yen, today, now: 900 }); };
const YOMENAI = 'レジの出し入れの記録を読めません。', SUMI = 'この行は、もう取り消されています。';
const U = (st, a, z = a) => { const u = ugoki(st, a, z); assert.ok(u.ok, u.msg); return u; }, KARA = { ok: true, iri: Z, kaeshi: Z, tsu: 0, ire: 0, dasu: 0, gyo: [], hi: [] };
const SHIME = (st) => { const k = structuredClone(st); k.shime.push({}); return k; };

await t('期待値1：1,280＋864。締めた後に 12,800 へ直す→元の回が 13,664・次の回は0', () => {
  const a = run(run(base(), 'tsukaiIre', T('t1')), 'tsukaiIre', T('t2', { na: ' お茶 ', mise: '', ritsu: 8, yen: 864, now: 710 }));
  assert.equal(U(a, 0).tsu, 2144); assert.deepEqual(a.tsukai[1], { id: 't2', kind: 'tsukau', date: D, na: 'お茶', mise: '', ritsu: 8, yen: 864, smn: 0, iretaDate: D, iretaTime: 710 });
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
    assert.deepEqual(U(b, 1), { ...KARA, kaeshi: { ...Z, genkin: 5500 }, hi: [D3] }); assert.deepEqual(U(b, 0), { ...KARA, iri: { ...Z, card: 5500 }, hi: [D] }); assert.deepEqual([U(b, 0, 1).iri.card, U(b, 0, 1).kaeshi.genkin, U(b, 0, 1).hi], [5500, 5500, [D, D3]]);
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
  const W = [{ smn: 'x' }, { smn: undefined }, { smn: -1 }, { yen: 0 }, { yen: '5' }, { id: 't1' }, { id: '' }, { kind: 'x' }, { date: 'x' }, { na: '' }, { na: ' a' }, { mise: null }, { ritsu: 5 }, { ritsu: 1 }, { kind: 'dasu' }, { iretaDate: 'x' }, { iretaTime: 1440 }, { torikeshi: null }, { torikeshi: { date: D } }, { moto: 'x' }, { moto: 't2' }];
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
if (n !== 8 || all !== 8) process.exitCode = 1;
console.log(`出し入れの決まり ${n}/8`);
