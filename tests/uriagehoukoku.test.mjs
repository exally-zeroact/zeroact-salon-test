// 売上報告書の数（定め＝docs/uriage-h1a.md）。正解は手で足した数を書く（関数の出しを写さない）
import assert from 'node:assert/strict';
import { uriageKami, kikan } from '../js/uriagehoukoku.js';
import { apply } from '../js/ops.js';
import { goukei, henkinKazu, henkinOf } from '../js/regi.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const base = (henkinHi = 'kaeshita') => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru', henkinHi }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
// 会計の行は、保存された形のまま手で置く（メニューの登録を通さず額を自由に決めるため）。税と釣りだけ店の関数で付ける
const G = (src, kbn, price, qty = 1) => ({ src, menuId: src === 'menu' ? 'm' : null, kbn, name: src, price, qty, staffId: src === 'disc' ? null : 'a', staffName: src === 'disc' ? null : '青木', rate: 10 });
const S = (p, q) => G('menu', 'sejutsu', p, q), H = (p, q) => G('menu', 'shohin', p, q), SW = (p) => G('disc', 'sejutsu', -p), HW = (p) => G('disc', 'shohin', -p);
let no = 0;
const uru = (st, date, lines, pays) => {
  const g = goukei(lines); assert.ok(g.ok, g.msg);
  const p = { genkin: 0, card: 0, qr: 0, point: 0, ...(pays ?? { card: g.total }) };
  st.sales.push({ id: 's' + ++no, type: 'uri', date, time: 600, bookingId: null, custId: null, staffId: 'a', staffName: '青木', waribiki: 'wakeru', lines, total: g.total, tax: g.tax, pays: p, azukari: p.genkin || null, otsuri: p.genkin ? 0 : null }); return st.sales.at(-1).id;
};
const kaesu = (st, id, today, yen, kata = 'card') => { const s = st.sales.find((x) => x.id === id), r = apply(st, 'henkinSuru', { id, kazu: henkinKazu(s), nao: 0, hitoId: 'a', wake: 'gaku', gyo: [{ ban: 0, yen }], kata, tanmatsu: kata !== 'genkin', shown: yen, today, now: 800 }); assert.ok(r.ok, r.msg); return r.state; };
const yame = (st, id, today) => { const s = st.sales.find((x) => x.id === id), r = apply(st, 'henkinYame', { id, ban: 0, kazu: henkinKazu(s), nao: 0, hitoId: 'a', tanmatsu: true, itsu: 'mae', today, now: 850 }); assert.ok(r.ok, r.msg); assert.ok(henkinOf(r.state.sales.find((x) => x.id === id))[0].torikeshi); return r.state; };
const NOW = '2027-06-10', M = '2027-03';
const ok = (st, m = M, now = NOW) => { const mae = JSON.stringify(st), r = uriageKami(st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(st), mae, 'st が変わった'); return r; };
const dame = (r, naze) => { assert.equal(r.ok, false); assert.equal(r.naze, naze); assert.deepEqual(Object.keys(r).sort(), ['naze', 'ok']); };
const uchi = (r) => r.uchi.map((g) => [g.na, g.ken, g.yen]), uke = (r) => r.uke.map((g) => [g.kata, g.ken, g.yen]), ugoita = (r) => r.hibi.filter((g) => g.ken || g.yen).map((g) => [g.hi, g.ken, g.yen]);

t('絵の月（2,688,400）', () => {
  const st = base();
  // 施術 2,500,000／商品 236,400／施術の値引き −40,000／商品の値引き −8,000＝2,688,400
  uru(st, '2027-03-01', [S(1000000), SW(40000)], { genkin: 960000 });
  uru(st, '2027-03-15', [S(1500000), H(236400), HW(8000)], { card: 1000000, qr: 700000, point: 28400 });
  const r = ok(st);
  assert.deepEqual([r.uri, r.zei, r.nuki, r.ken], [2688400, 244400, 2444000, 2]);
  assert.deepEqual(uchi(r), [['施術', 2, 2500000], ['商品', 1, 236400], ['施術の値引き', 1, -40000], ['商品の値引き', 1, -8000]]);
  assert.deepEqual(uke(r), [['genkin', 1, 960000], ['card', 1, 1000000], ['qr', 1, 700000], ['point', 1, 28400]]);
  assert.deepEqual(ugoita(r), [['2027-03-01', 1, 960000], ['2027-03-15', 1, 1728400]]);
  assert.deepEqual([r.tsuki, r.a, r.z, r.owari, r.tochu, r.kara, r.hibi.length], ['2027-03', '2027-03-01', '2027-03-31', '2027-03-31', false, false, 31]);
});
t('追加料金は区分の行へ・個数は額に掛けて件数は会計の数', () => {
  const st = base(); uru(st, '2027-03-02', [S(5000), G('fee', 'sejutsu', 1000), H(2000, 3), G('fee', 'shohin', 300)]);
  const r = ok(st); assert.equal(r.uri, 12300);
  assert.deepEqual(uchi(r), [['施術', 1, 6000], ['商品', 1, 6300], ['施術の値引き', 0, 0], ['商品の値引き', 0, 0]]);
});
t('返金：同じ月', () => {
  let st = base(); const id = uru(st, '2027-03-05', [S(10000)]); st = kaesu(st, id, '2027-03-08', 3000, 'genkin');
  const r = ok(st); assert.deepEqual([r.uri, r.zei, r.ken], [7000, 636, 1]);
  assert.deepEqual(uchi(r).at(-1), ['返金', 1, -3000]); assert.equal(r.uchi[0].yen, 10000);
  assert.deepEqual(uke(r), [['genkin', 0, -3000], ['card', 1, 10000], ['qr', 0, 0], ['point', 0, 0]]);
  assert.deepEqual(ugoita(r), [['2027-03-05', 1, 10000], ['2027-03-08', 0, -3000]]);
});
t('返金：前の月の会計。返した日で引く店は負の月になり、元の日で引く店は前の月から引く', () => {
  for (const [hi, mae, kono] of [['kaeshita', 10000, -3000], ['moto', 7000, 0]]) {
    let st = base(hi); const id = uru(st, '2027-02-27', [S(10000)]); st = kaesu(st, id, '2027-03-03', 3000);
    const f = ok(st, '2027-02'), r = ok(st);
    assert.deepEqual([f.uri, r.uri], [mae, kono], hi);
    if (hi === 'kaeshita') { assert.deepEqual([r.zei, r.nuki, r.ken, r.kara], [-272, -2728, 0, false]); assert.deepEqual(uchi(r).at(-1), ['返金', 1, -3000]); assert.equal(f.uchi.length, 4); }
    else { assert.equal(r.kara, true); assert.equal(r.uchi.length, 4); assert.deepEqual(uchi(f).at(-1), ['返金', 1, -3000]); assert.deepEqual(ugoita(f), [['2027-02-27', 1, 7000]]); }
  }
});
t('取り消した返金は数えない', () => {
  let st = base(); const id = uru(st, '2027-03-05', [S(10000)]); st = yame(kaesu(st, id, '2027-03-08', 3000), id, '2027-03-09');
  const r = ok(st); assert.equal(r.uri, 10000); assert.equal(r.uchi.length, 4);
});
t('5円だけ返した月の消費税は 0（−0 にしない）', () => {
  let st = base(); const id = uru(st, '2027-02-27', [S(10000)]); st = kaesu(st, id, '2027-03-03', 5);
  const r = ok(st); assert.deepEqual([r.uri, r.nuki], [-5, -5]); assert.ok(Object.is(r.zei, 0));
});
t('消費税は月の合計から1回（1,000円2件＝181。90＋90 ではない）', () => {
  const st = base(); uru(st, '2027-03-01', [S(1000)]); uru(st, '2027-03-02', [S(1000)]);
  const r = ok(st); assert.deepEqual([r.zei, r.nuki], [181, 1819]);
});
t('0円の会計は件数に入り、受け取りのどこにも入らない', () => {
  const st = base(); uru(st, '2027-03-04', [S(5000), SW(5000)], {});
  const r = ok(st); assert.deepEqual([r.ken, r.uri, r.kara], [1, 0, false]); assert.ok(Object.is(r.zei, 0));
  assert.deepEqual(r.uke.map((g) => g.ken), [0, 0, 0, 0]); assert.deepEqual(ugoita(r), [['2027-03-04', 1, 0]]);
});
t('月の初日と末日・うるう年の2月・12月', () => {
  const st = base(); for (const [d, y] of [['2027-02-28', 100], ['2027-03-01', 200], ['2027-03-31', 300], ['2027-04-01', 400]]) uru(st, d, [S(y)]);
  assert.deepEqual([ok(st).uri, ok(st, '2027-02').uri, ok(st, '2027-04').uri], [500, 100, 400]);
  const u = base(); uru(u, '2028-02-29', [S(700)]); const r = ok(u, '2028-02', '2028-03-01'); assert.deepEqual([r.uri, r.z, r.hibi.length], [700, '2028-02-29', 29]);
  assert.deepEqual(kikan('2027-12', '2028-01-01'), { ok: true, tsuki: '2027-12', a: '2027-12-01', z: '2027-12-31', owari: '2027-12-31', tochu: false });
});
t('当月は今日まで。今日より後の日は、会計が在る日だけ足す', () => {
  const st = base(); uru(st, '2027-03-02', [S(1000)]);
  const r = ok(st, M, '2027-03-10'); assert.deepEqual([r.tochu, r.owari, r.z, r.hibi.length], [true, '2027-03-10', '2027-03-31', 10]);
  uru(st, '2027-03-20', [S(500)]); const q = ok(st, M, '2027-03-10');
  assert.deepEqual([q.uri, q.hibi.length, q.hibi.at(-1)], [1500, 11, { hi: '2027-03-20', ken: 1, yen: 500 }]);
  assert.equal(ok(st, M, '2027-03-31').tochu, true); assert.equal(ok(st, M, '2027-04-01').tochu, false);
});
t('会計の無い月は全部0と kara', () => {
  const r = ok(base()); assert.deepEqual([r.kara, r.ken, r.uri, r.zei, r.nuki, r.hibi.length], [true, 0, 0, 0, 0, 31]); assert.ok(Object.is(r.zei, 0));
});
t('断り：月・今日・先の月', () => {
  const st = base();
  for (const m of ['2027-3', '2027-13', '2027-00', '2027', '2027-03-01', '', undefined, null, 202703]) dame(uriageKami(st, m, NOW), '月を確かめてください。');
  for (const d of [undefined, null, '', '2027-06', '2027-02-30']) dame(uriageKami(st, M, d), '今日の日付を読めません。');
  dame(uriageKami(st, '2027-07', NOW), '先の月の売上報告書は出せません。'); ok(st, '2027-06');
});
t('断り：読めない会計・返金・税率・区分が1件でも在れば、別の月でも数を出さない', () => {
  const kowasu = (f) => { const st = base(); uru(st, '2027-03-01', [S(1000)]); uru(st, '2026-12-01', [S(2000)]); f(st.sales[1], st); return uriageKami(st, M, NOW); };
  const Y = '読めない会計があります。';
  dame(kowasu((s) => { s.total = 1; }), Y); dame(kowasu((s) => { s.lines[0].rate = 8; }), Y); dame(kowasu((s) => { delete s.lines[0].rate; }), Y); dame(kowasu((s) => { delete s.lines[0].kbn; }), Y); dame(kowasu((s, st) => { st.sales = null; }), Y);
  const h = kowasu((s) => { s.henkin = [{ yen: 'x' }]; }); assert.equal(h.ok, false); assert.ok(h.naze);
});
console.log(`売上報告書 ${n}/${all}`);
if (!all) process.exitCode = 1;
