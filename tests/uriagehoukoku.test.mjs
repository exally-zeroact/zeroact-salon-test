// 売上報告書の数（定め＝docs/uriage-h1a.md・uriage-h1b.md・uriage-h1b2.md・uriage-h1b3.md・uriage-h1c.md）。正解は手で足した数を書く（関数の出しを写さない）
import assert from 'node:assert/strict';
import { uriageKami, kikan, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami } from '../js/uriagehoukoku.js';
import { apply } from '../js/ops.js';
import { goukei, henkinKazu, henkinOf } from '../js/regi.js';
import { nyukinNokori, nyukinHyou } from '../js/nyukin.js';
import { shimeKazu, kaiOf } from '../js/shime.js';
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
// ── レジの現金の動き（H1b）。店の口（ops）をそのまま通す ──
const mise = (henkinHi) => {
  let st = base(henkinHi), no = 0;
  const op = (na, a) => { const r = apply(st, na, { hitoId: 'a', now: 700, ...a }); assert.ok(r.ok, na + '：' + r.msg); st = r.state; return a.id; };
  const q = { get st() { return st; }, set st(v) { st = v; }, op,
    uru: (today, yen, kata = 'genkin') => op('finishSale', { id: 'u' + ++no, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: 's', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { genkin: 0, card: 0, qr: 0, point: 0, [kata]: yen }, azukari: kata === 'genkin' ? yen : null, shown: yen, today }),
    ire: (today, kind, yen, date = today) => op('tsukaiIre', { id: 't' + ++no, kind, date, na: 'x', mise: '', shurui: 'kai', ritsu: 10, yen, today }),
    kaesu: (today, id, yen, kata = 'genkin') => { const s = st.sales.find((x) => x.id === id); op('henkinSuru', { id, kazu: henkinKazu(s), nao: 0, wake: 'gaku', gyo: [{ ban: 0, yen }], kata, tanmatsu: kata !== 'genkin', shown: yen, today }); },
    modoru: (today, id) => { const s = st.sales.find((x) => x.id === id); op('henkinYame', { id, ban: 0, kazu: henkinKazu(s), nao: 0, tanmatsu: true, itsu: 'ima', today }); },
    // kazoe＝数えた額、asu＝明日のお釣り
    shime: (date, kazoe, asu, o = {}) => { const { today = date, ...k } = o, a = { date, kara: null, moto: null, sumi: null, kazoe, asu, tan: { card: null, qr: null }, ...k }; return op('shimeru', { id: 'z' + ++no, hitoko: '', ...a, mita: shimeKazu(st, st.shime.length, a), today, now: 1200 }); },
    yame: (today, id) => op('shimeYame', { id, today }) };
  return q;
};
const GEN = ['moto', 'uri', 'tsukau', 'ire', 'dasu', 'ginIre', 'ginTasu', 'aru', 'nokotta', 'sa'];
const gen = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = genkinKami(q.st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); return r.genkin; };
const gaku = (q, m, now) => { const g = gen(q, m, now); return GEN.map((k) => g[k]); };
const eMonth = () => { const q = mise(); q.uru('2027-03-10', 384800); q.ire('2027-03-10', 'tsukau', 18764); q.shime('2027-03-15', 416036, 50000, { moto: 50000, kara: '2027-03-01' }); q.uru('2027-03-31', 300000); q.ire('2027-03-31', 'tsukau', 2480); q.shime('2027-03-31', 347220, 78100); return q; };
const KARI = { moto: 10000, kara: '2027-03-01' };

t('現金：絵の月（50,000／684,800／21,244／635,156／78,400／78,100／−300）と次の月の月初め', () => {
  const q = eMonth(); assert.deepEqual(gaku(q), [50000, 684800, 21244, 0, 0, 635156, 0, 78400, 78100, -300]);
  const g = gen(q); assert.deepEqual([g.kazoeHajime, g.hi], ['2027-03-01', '2027-03-31']);
  q.uru('2027-04-02', 1000); q.shime('2027-04-02', 79100, 79100); // 6/10 から見た4月＝4/2 の後に開いていた日が無い
  assert.deepEqual(gaku(q, '2027-04'), [78100, 1000, 0, 0, 0, 0, 0, 79100, 79100, 0]); assert.equal(gen(q, '2027-04').kazoeHajime, null);
});
t('現金：締めた後の会計は次の締めの月へ。渡した月の表は変わらない', () => {
  const q = eMonth(), mae = gen(q); q.uru('2027-03-31', 5000); q.shime('2027-04-01', 83100, 83100);
  assert.deepEqual(gen(q), mae); assert.equal(gen(q, '2027-04').uri, 5000);
});
t('現金：4/1 に売ってから 3/31 を締めると、その額は3月の回に入る', () => {
  const q = mise(); q.uru('2027-03-31', 2000); q.uru('2027-04-01', 1000); q.shime('2027-03-31', 13000, 13000, { ...KARI, today: '2027-04-01' });
  assert.deepEqual(gaku(q), [10000, 3000, 0, 0, 0, 0, 0, 13000, 13000, 0]);
});
t('現金：2/20 の領収書は、入れた回の月に入る（4/5 に入れても3月の表は変わらない）', () => {
  const q = mise(); q.ire('2027-03-05', 'tsukau', 700, '2027-02-20'); q.shime('2027-03-31', 9300, 9300, KARI);
  const mae = gen(q); assert.equal(mae.tsukau, 700);
  q.ire('2027-04-05', 'tsukau', 400, '2027-02-20'); q.shime('2027-04-05', 8900, 8900); assert.deepEqual(gen(q), mae); assert.equal(gen(q, '2027-04').tsukau, 400);
});
t('現金：銀行へ2万の日とお釣りを3千足した日は、差し引きせず2つで持つ。足した・抜いたも別', () => {
  const q = mise(); q.uru('2027-03-02', 30000); q.shime('2027-03-02', 40000, 20000, KARI); q.ire('2027-03-31', 'ireru', 600); q.ire('2027-03-31', 'dasu', 100); q.shime('2027-03-31', 20500, 23500);
  assert.deepEqual(gaku(q), [10000, 30000, 0, 600, 100, 20000, 3000, 23500, 23500, 0]);
});
t('現金：締め直し（もう銀行へ2万・今度は300足す）は、入れた2万と足した300', () => {
  const q = mise(); q.uru('2027-03-31', 30000); const id = q.shime('2027-03-31', 40000, 20000, KARI); q.yame('2027-03-31', id); q.shime('2027-03-31', 20000, 20300, { ...KARI, sumi: 20000 });
  assert.deepEqual(gaku(q), [10000, 30000, 0, 0, 0, 20000, 300, 20300, 20300, 0]);
  // もう動かした額を打っていない締め（分からない額は null・残った額は出す）
  q.st = structuredClone(q.st); q.st.shime.at(-1).sumi = null;
  assert.deepEqual(gaku(q), [10000, 30000, 0, 0, 0, null, null, null, 20300, null]);
});
t('現金：末日の締めを取り消したまま＝締めが無いのと同じ。翌月の日付で締め直すと翌月の表へ', () => {
  const q = mise(); q.uru('2027-03-10', 1000); q.shime('2027-03-10', 11000, 11000, KARI); q.uru('2027-03-31', 2000); const id = q.shime('2027-03-31', 13000, 13000); q.yame('2027-04-01', id);
  const naka = [10000, 1000, 0, 0, 0, 0, 0, 11000, 11000, 0];
  assert.deepEqual(gaku(q), naka); assert.equal(gen(q).hi, '2027-03-10');
  q.shime('2027-04-02', 13000, 13000, { sumi: 0 }); assert.deepEqual(gaku(q), naka); assert.deepEqual(gaku(q, '2027-04').slice(0, 2), [11000, 2000]);
  const r = mise(); r.uru('2027-03-31', 2000); r.yame('2027-03-31', r.shime('2027-03-31', 12000, 12000, KARI)); assert.equal(gen(r), null);
});
t('現金：会計を前の締めへ移すと、その締めの月に入り差額が動く', () => {
  const q = eMonth(), id = q.uru('2027-03-31', 5000), s = q.st.sales.find((x) => x.id === id);
  q.op('kaiUtsusu', { nani: 'uri', id, kai: 1, smn: s.smn ?? 0, shimeKai: kaiOf(q.st.shime) });
  assert.deepEqual(gaku(q), [50000, 689800, 21244, 0, 0, 635156, 0, 83400, 78100, -5300]);
});
t('現金：返金と「お金が戻った」は、店の設定に関わらず動いた回の月', () => {
  for (const hi of ['kaeshita', 'moto']) {
    const q = mise(hi), id = q.uru('2027-02-20', 10000); q.shime('2027-02-20', 20000, 20000, { moto: 10000, kara: '2027-02-20' });
    q.kaesu('2027-03-20', id, 3000); q.shime('2027-03-31', 17000, 17000); q.modoru('2027-04-05', id); q.shime('2027-04-05', 20000, 20000);
    assert.deepEqual(['2027-02', M, '2027-04'].map((m) => gen(q, m).uri), [10000, -3000, 3000], hi); assert.deepEqual([gen(q).aru, gen(q).sa], [17000, 0]);
  }
});
t('現金：数え始めが前の月・月の途中（数え始める前の現金は入らない）', () => {
  const q = mise(); q.uru('2027-02-26', 500); q.shime('2027-03-02', 10500, 10500, { moto: 10000, kara: '2027-02-25' }); assert.deepEqual([gen(q).kazoeHajime, gen(q).uri], ['2027-02-25', 500]);
  const r = mise(); r.uru('2027-03-05', 300000); r.uru('2027-03-10', 800); r.shime('2027-03-31', 10800, 10800, { moto: 10000, kara: '2027-03-10' });
  assert.deepEqual(gaku(r), [10000, 800, 0, 0, 0, 0, 0, 10800, 10800, 0]); assert.equal(gen(r).kazoeHajime, '2027-03-10');
});
t('現金：その月の締めが無い＝null。壊れた記録と入口は断る', () => {
  const q = mise(); assert.equal(gen(q), null); q.uru('2027-03-05', 1000); assert.equal(gen(q), null); q.shime('2027-04-01', 11000, 11000, KARI); assert.equal(gen(q), null);
  const k = (f) => { const z = eMonth(), st = structuredClone(z.st); f(st); return genkinKami(st, M, NOW); };
  dame(k((st) => { st.shime[0].kazoe = -1; }), '読めない日締めがあります。'); dame(k((st) => { st.shime = undefined; }), '読めない日締めがあります。');
  dame(k((st) => { delete st.shime[0].sumi; }), '読めない日締めがあります。'); dame(k((st) => { st.sales[0].total = 1; }), '読めない会計があります。');
  dame(k((st) => { st.sales[0].henkin = [{}]; }), '読めない返金があります。'); dame(k((st) => { st.tsukai[0].yen = 'x'; }), 'レジの出し入れの記録を読めません。');
  dame(genkinKami(q.st, '2027-13', NOW), '月を確かめてください。'); dame(genkinKami(q.st, M, undefined), '今日の日付を読めません。'); dame(genkinKami(q.st, '2027-07', NOW), '先の月の売上報告書は出せません。');
});
// ── 使ったお金の表・締めていない日（H1b2）──
const tsuka = (st, m = M, now = NOW) => { const mae = JSON.stringify(st), r = tsukattaKami(st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(st), mae); return [r.gyo.map((g) => [g.shu, g.ken, g.yen]), r.kei]; };
const nai = (st, m = M, now = NOW) => { const mae = JSON.stringify(st), r = shimeteNai(st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(st), mae); return r.hi; };
const tsukau = (q, today, yen, shurui, date = today, kind = 'tsukau') => q.op('tsukaiIre', { id: 'k' + ++no, kind, date, na: 'x', mise: '', shurui, ritsu: 10, yen, today });
t('使ったお金：絵の月（買い出し 11件 18,764・交通費 4件 2,480・合計 21,244）', () => {
  const q = mise(); for (let i = 1; i <= 10; i++) tsukau(q, '2027-03-' + String(i + 10), 1800, 'kai'); tsukau(q, '2027-03-31', 764, 'kai'); // 18,000＋764
  tsukau(q, '2027-03-01', 620, 'kotsu'); for (const y of [620, 620, 620]) tsukau(q, '2027-03-20', y, 'kotsu'); // 620×4
  tsukau(q, '2027-02-28', 9000, 'kai'); tsukau(q, '2027-04-01', 8000, 'hoka'); tsukau(q, '2027-03-05', 7000, 'kai', '2027-03-05', 'dasu'); tsukau(q, '2027-03-05', 6000, 'kai', '2027-03-05', 'ireru');
  assert.deepEqual(tsuka(q.st), [[['kai', 11, 18764], ['kotsu', 4, 2480]], 21244]);
  assert.deepEqual(tsuka(q.st, '2027-04'), [[['hoka', 1, 8000]], 8000]); assert.deepEqual(tsuka(q.st, '2027-05'), [[], 0]);
});
t('使ったお金：種類の無い古い行は「ほか」・取り消した行は数えない・後から入れた領収書は使った日の月', () => {
  const q = mise(), a = tsukau(q, '2027-03-02', 300, 'kai'), b = tsukau(q, '2027-03-03', 500, 'kotsu'); tsukau(q, '2027-04-05', 200, 'hoka', '2027-03-30');
  const st = structuredClone(q.st); delete st.tsukai.find((r) => r.id === a).shurui; st.tsukai.find((r) => r.id === b).torikeshi = { date: '2027-03-04', time: 600, hitoId: 'a', hitoName: '青木' };
  assert.deepEqual(tsuka(st), [[['hoka', 2, 500]], 500]);
});
t('使ったお金：締めや会計が壊れていても出す。出し入れが壊れた時と入口は断る', () => {
  const q = mise(); tsukau(q, '2027-03-02', 300, 'kai'); const st = structuredClone(q.st); st.shime = null; st.sales = null; assert.deepEqual(tsuka(st), [[['kai', 1, 300]], 300]);
  st.tsukai[0].yen = -1; dame(tsukattaKami(st, M, NOW), 'レジの出し入れの記録を読めません。'); dame(tsukattaKami(q.st, M, null), '今日の日付を読めません。'); dame(tsukattaKami(q.st, '2027-07', NOW), '先の月の売上報告書は出せません。');
});
t('締めていない日：日締めを使っていない店は空・数え始める前と今日と出し入れだけの日は出ない', () => {
  const q = mise(); for (let i = 1; i <= 9; i++) q.uru('2027-03-0' + i, 100); assert.deepEqual(nai(q.st), []);
  const r = mise(); r.uru('2027-03-02', 100); r.uru('2027-03-05', 100); r.uru('2027-03-08', 100); r.shime('2027-03-08', 10200, 10200, { moto: 10000, kara: '2027-03-05' }); // 5日と8日をまとめて8日に締めた
  assert.deepEqual(nai(r.st), ['2027-03-05']);
  r.ire('2027-03-10', 'tsukau', 50, '2027-03-09'); r.ire('2027-03-10', 'ireru', 50); r.shime('2027-03-10', 10200, 10200); assert.deepEqual(nai(r.st), ['2027-03-05']);
  r.ire('2027-03-11', 'dasu', 50); assert.deepEqual(nai(r.st), ['2027-03-05']);
  r.uru('2027-03-12', 100); assert.deepEqual([nai(r.st, M, '2027-03-12'), nai(r.st, M, '2027-03-13')], [['2027-03-05'], ['2027-03-05', '2027-03-12']]);
});
t('締めていない日：カードの会計だけ・返金だけ・お金が戻っただけの日も出る。月の端・取り消した締め', () => {
  const q = mise(), id = q.uru('2027-02-28', 9000, 'card'); q.shime('2027-02-28', 10000, 10000, { moto: 10000, kara: '2027-02-01' });
  q.uru('2027-03-01', 900, 'card'); q.kaesu('2027-03-03', id, 300, 'card'); q.modoru('2027-03-05', id); q.uru('2027-03-31', 400, 'qr'); q.uru('2027-04-01', 400, 'qr');
  assert.deepEqual([nai(q.st, '2027-02'), nai(q.st), nai(q.st, '2027-04')], [[], ['2027-03-01', '2027-03-03', '2027-03-05', '2027-03-31'], ['2027-04-01']]);
  const z = q.shime('2027-03-31', 10000, 10000, { today: '2027-04-01' }); assert.deepEqual(nai(q.st), ['2027-03-01', '2027-03-03', '2027-03-05']);
  q.yame('2027-04-01', z); assert.equal(nai(q.st).at(-1), '2027-03-31');
});
t('締めていない日：壊れた会計・返金・締めと入口は断る', () => {
  const k = (f) => { const st = structuredClone(eMonth().st); f(st); return shimeteNai(st, M, NOW); };
  dame(k((st) => { st.sales[0].total = 1; }), '読めない会計があります。'); dame(k((st) => { st.sales[0].henkin = [{}]; }), '読めない返金があります。'); dame(k((st) => { st.shime[1].kazoe = null; }), '読めない日締めがあります。');
  dame(shimeteNai(base(), M, ''), '今日の日付を読めません。'); dame(shimeteNai(base(), '2027-3', NOW), '月を確かめてください。');
});
// ── 内訳の現金と、現金の表の違い（H1b3）。[種類, 月, 額] ──
const chi = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = genkinChigai(q.st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(q.st), mae); return r.chigai && [r.chigai.uri, r.chigai.tsukau].map((l) => l.map((g) => [g.shu, g.tsuki, g.yen])); };
t('現金：月末を締め忘れた月も、最後の日締めまでの残った額と差額を出す。翌月の月初めと同じ', () => {
  const q = mise(), A = '2027-04', Y = '2027-05'; q.uru('2027-03-15', 10000); q.shime('2027-03-15', 59700, 59700, { moto: 50000, kara: '2027-03-01' }); // あるはず 60,000・数えた額 59,700
  assert.deepEqual([gaku(q, M, '2027-03-15'), gen(q, M, '2027-03-15').hi], [[50000, 10000, 0, 0, 0, 0, 0, 60000, 59700, -300], '2027-03-15']); // 月の途中の紙
  q.uru('2027-03-17', 10300); q.shime('2027-03-17', 70000, 50000); // 銀行へ 20,000・差額 0
  const san = [50000, 20300, 0, 0, 0, 20000, 0, 50300, 50000, -300], mita = () => [gaku(q), gen(q).hi];
  assert.deepEqual(mita(), [san, '2027-03-17']);
  q.uru('2027-03-31', 5000); assert.deepEqual(mita(), [san, '2027-03-17']); assert.deepEqual(chi(q)[0], [['mada', null, 5000]]); // 締めていない分は混ぜない
  const mae = structuredClone(q.st);
  q.shime('2027-04-01', 55000, 55000); assert.deepEqual(mita(), [san, '2027-03-17']); assert.deepEqual(chi(q)[0], [['ato', A, 5000]]);
  assert.deepEqual([gaku(q, A), gen(q, A).kazoeHajime], [[50000, 5000, 0, 0, 0, 0, 0, 55000, 55000, 0], null]);
  // 4月に入ってから 3/31 の日付で締めた＝3月の残った額と4月の月初めが一緒に変わる
  q.st = mae; q.shime('2027-03-31', 54900, 54900, { today: '2027-04-01' }); assert.deepEqual(mita(), [[50000, 25300, 0, 0, 0, 20000, 0, 55300, 54900, -400], '2027-03-31']); assert.deepEqual(chi(q)[0], []);
  q.shime('2027-04-02', 54900, 54900); assert.equal(gen(q, A).moto, 54900);
  // 締めが0回の月・2か月続けて0回＝その月は出さず、次の月初めは前の最後の日締めの残った額
  for (const [uru, tsugi] of [['2027-04-30', Y], ['2027-05-31', '2027-06']]) {
    const w = mise(); w.uru('2027-03-17', 300); w.shime('2027-03-17', 10200, 10200, KARI); w.uru(uru, 700); w.shime(tsugi + '-02', 10900, 10900);
    assert.deepEqual(gaku(w), [10000, 300, 0, 0, 0, 0, 0, 10300, 10200, -100]); assert.equal(gen(w, A), null); if (tsugi !== Y) assert.equal(gen(w, Y), null);
    assert.deepEqual(gaku(w, tsugi), [10200, 700, 0, 0, 0, 0, 0, 10900, 10900, 0]);
  }
});
const K1 = { moto: 10000, kara: '2027-03-01' };
t('違い：絵の月は行なし・締めの無い月は null', () => { const q = eMonth(); assert.deepEqual(chi(q), [[], []]); assert.equal(chi(q, '2027-04'), null); });
t('違い：3/31 を締めた後の現金1,000と領収書200＝締める前は「まだ」、4月に締めたら3月は ato・4月は mae', () => {
  const q = eMonth(); q.uru('2027-03-31', 1000); q.ire('2027-03-31', 'tsukau', 200);
  assert.deepEqual(chi(q), [[['mada', null, 1000]], [['mada', null, 200]]]);
  q.shime('2027-04-02', 78900, 78900);
  assert.deepEqual(chi(q), [[['ato', '2027-04', 1000]], [['ato', '2027-04', 200]]]); assert.deepEqual(chi(q, '2027-04'), [[['mae', '2027-03', 1000]], [['mae', '2027-03', 200]]]);
});
t('違い：4月に1度も締めず5月に締めた', () => {
  const q = eMonth(); q.uru('2027-03-31', 1000); q.uru('2027-04-10', 300); q.shime('2027-05-02', 79400, 79400);
  assert.deepEqual(chi(q), [[['ato', '2027-05', 1000]], []]); assert.equal(chi(q, '2027-04'), null); assert.deepEqual(chi(q, '2027-05'), [[['mae', '2027-03', 1000], ['mae', '2027-04', 300]], []]);
});
t('違い：4/1 に売ってから 3/31 を締める＝3月は saki・4月は maeshime', () => {
  const q = mise(); q.uru('2027-03-31', 2000); q.uru('2027-04-01', 1000); q.shime('2027-03-31', 13000, 13000, { ...K1, today: '2027-04-01' }); q.shime('2027-04-02', 13000, 13000);
  assert.deepEqual(chi(q), [[['saki', '2027-04', 1000]], []]); assert.deepEqual(chi(q, '2027-04'), [[['maeshime', '2027-03', 1000]], []]);
});
t('違い：同じ月に ato 1,000 と mae 1,000 が在れば、差が0でも2行とも出る', () => {
  const q = mise(); q.shime('2027-02-28', 10000, 10000, { moto: 10000, kara: '2027-02-01' }); q.uru('2027-02-28', 1000); q.shime('2027-03-31', 11000, 11000); q.uru('2027-03-31', 1000); q.shime('2027-04-01', 12000, 12000);
  assert.deepEqual(chi(q), [[['ato', '2027-04', 1000], ['mae', '2027-02', 1000]], []]); assert.equal(gen(q).uri, 1000); assert.equal(uriageKami(q.st, M, NOW).uke[0].yen, 1000);
});
t('違い：2月の会計を3月に現金で返す。会計の日に引く店だけ違いが出る', () => {
  for (const [hi, feb, mar] of [['kaeshita', [[], []], [[], []]], ['moto', [[['ato', M, -3000]], []], [[['mae', '2027-02', -3000]], []]]]) {
    const q = mise(hi), id = q.uru('2027-02-20', 10000); q.shime('2027-02-28', 20000, 20000, { moto: 10000, kara: '2027-02-01' }); q.kaesu('2027-03-05', id, 3000); q.shime('2027-03-31', 17000, 17000);
    assert.deepEqual([chi(q, '2027-02'), chi(q)], [feb, mar], hi);
  }
});
t('違い：お金が戻った返金＝同じ月なら行なし、月またぎなら両方の月に modori', () => {
  const q = mise(), id = q.uru('2027-03-20', 10000); q.kaesu('2027-03-21', id, 3000); q.shime('2027-03-21', 17000, 17000, K1); q.modoru('2027-03-31', id); q.shime('2027-03-31', 20000, 20000); assert.deepEqual(chi(q), [[], []]);
  const r = mise(), i = r.uru('2027-03-20', 10000); r.kaesu('2027-03-21', i, 3000); r.shime('2027-03-31', 17000, 17000, K1); r.modoru('2027-04-02', i); r.shime('2027-04-02', 20000, 20000);
  assert.deepEqual([chi(r), chi(r, '2027-04')], [[[['modori', null, -3000]], []], [[['modori', null, 3000]], []]]);
});
t('違い：2/20 の領収書を 3/5 と 4/5 に入れる', () => {
  const q = mise(); q.shime('2027-02-28', 10000, 10000, { moto: 10000, kara: '2027-02-01' }); q.ire('2027-03-05', 'tsukau', 700, '2027-02-20'); q.shime('2027-03-31', 9300, 9300); q.ire('2027-04-05', 'tsukau', 400, '2027-02-20'); q.shime('2027-04-05', 8900, 8900);
  assert.deepEqual(['2027-02', M, '2027-04'].map((m) => chi(q, m)), [[[], [['ato', M, 700], ['ato', '2027-04', 400]]], [[], [['mae', '2027-02', 700]]], [[], [['mae', '2027-02', 400]]]]);
});
t('違い：3/5 に30万・3/10 から数え始め＝数え始める前の分。2月の分は3月の紙に出ない', () => {
  const q = mise(); q.uru('2027-02-10', 5000); q.uru('2027-03-05', 300000); q.ire('2027-03-06', 'tsukau', 80); q.uru('2027-03-10', 800); q.shime('2027-03-31', 10800, 10800, { moto: 10000, kara: '2027-03-10' });
  assert.deepEqual(chi(q), [[['kazoemae', null, 300000]], [['kazoemae', null, 80]]]);
  // 一番前の締めの後の回は、数え始めた日より前の日付の領収書でも数える（入れた日で見る）
  q.ire('2027-04-02', 'tsukau', 60, '2027-03-02'); q.shime('2027-04-02', 10740, 10740); assert.deepEqual(chi(q, '2027-04'), [[], [['mae', M, 60]]]);
});
t('違い：会計を前の締めへ移す・年の境・取り消した締めは飛ばして次の締め・カードは入らない', () => {
  const q = mise(); q.uru('2027-12-31', 2000); q.shime('2027-12-31', 12000, 12000, { moto: 10000, kara: '2027-12-01' }); q.uru('2028-01-02', 500); const id = q.uru('2028-01-02', 700), s = q.st.sales.find((x) => x.id === id); q.uru('2028-01-02', 9000, 'card');
  q.op('kaiUtsusu', { nani: 'uri', id, kai: 0, smn: s.smn ?? 0, shimeKai: kaiOf(q.st.shime) });
  const z = q.shime('2028-01-02', 12500, 12500); q.yame('2028-01-03', z); q.shime('2028-02-01', 12500, 12500, { sumi: 0 });
  assert.deepEqual(['2027-12', '2028-02'].map((m) => chi(q, m, '2028-03-01')), [[[['saki', '2028-01', 700]], []], [[['mae', '2028-01', 500]], []]]); assert.equal(chi(q, '2028-01', '2028-03-01'), null);
});
t('違い：どれかが読めなければ断る', () => {
  const k = (f) => { const st = structuredClone(eMonth().st); f(st); return genkinChigai(st, M, NOW); };
  dame(k((st) => { st.sales[0].total = 1; }), '読めない会計があります。'); dame(k((st) => { st.shime[0].kazoe = -1; }), '読めない日締めがあります。'); dame(k((st) => { st.tsukai[0].yen = 0; }), 'レジの出し入れの記録を読めません。'); dame(genkinChigai(base(), '2027-07', NOW), '先の月の売上報告書は出せません。');
});
// ── カード・QRの入金（H1c）。行＝[払い方, 売上, 手数料, 入金, まだ, 未記入の件, 未記入の円] ──
const nyu = (q, m = M, now = NOW) => {
  const mae = JSON.stringify(q.st), r = nyukinKami(q.st, m, now), h = nyukinHyou(q.st, m, now); assert.ok(r.ok, r.naze); assert.equal(JSON.stringify(q.st), mae);
  assert.deepEqual([r.kei.uri, r.kei.haitta, r.kei.mada, r.kei.mikinyu], [h.uri, h.haitta, h.mada, h.mikinyu]); // 入金の画面と同じ
  const l = (g) => [g.uri, g.tesu, g.haitta, g.mada, ...g.mikinyu]; return { gyo: r.gyo.map((g) => [g.kata, ...l(g)]), kei: l(r.kei), zure: Object.fromEntries(Object.entries(r.zure).filter(([, v]) => v)) };
};
const settei = (q, matome, card, qr = card) => { q.st = structuredClone(q.st); q.st.shop.nyukin = { matome, card, qr }; };
// 入金を打つ。uri＝何円分か・yen＝入った額（null＝全入金＝通帳の額が未記入）
const utsu = (q, today, kata, kara, made, uri, yen) => {
  const mita = nyukinNokori(q.st, { kata, kara, made }); assert.ok(mita.ok, mita.msg);
  const a = { id: 'n' + ++no, kata, kara, made, uri, yen: yen ?? uri, date: made, mita: mita.nokori, ...(yen === null && { zen: true }), today, now: 900 }, r = apply(q.st, 'nyukinIre', a);
  if (r.kiku) { q.op('nyukinIre', { ...a, mitometa: r.kiku }); return a.id; } assert.ok(r.ok, r.msg); q.st = r.state; return a.id;
};
const ZEN = ['2027-03-01', '2027-03-15'], KOU = ['2027-03-16', '2027-03-31'], TSUKI = ['2027-03-01', '2027-03-31'];
t('入金：絵の月（カード 1,297,300／16,995／549,505／730,800、QR 698,300／6,666／326,634／365,000）', () => {
  const q = mise(); q.uru('2027-03-10', 566500, 'card'); q.uru('2027-03-20', 730800, 'card'); q.uru('2027-03-11', 333300, 'qr'); q.uru('2027-03-21', 365000, 'qr');
  utsu(q, '2027-04-01', 'card', ...ZEN, 566500, 549505); utsu(q, '2027-04-01', 'qr', ...ZEN, 333300, 326634);
  assert.deepEqual(nyu(q), { gyo: [['card', 1297300, 16995, 549505, 730800, 0, 0], ['qr', 698300, 6666, 326634, 365000, 0, 0]], kei: [1995600, 23661, 876139, 1095800, 0, 0], zure: {} });
});
t('入金：記録の無い月＝手数料0・まだ。返金で減り、お金が戻ると元へ', () => {
  const q = mise(), id = q.uru('2027-03-05', 40000, 'card'); q.kaesu('2027-03-20', id, 10000, 'card');
  assert.deepEqual(nyu(q), { gyo: [['card', 30000, 0, 0, 30000, 0, 0], ['qr', 0, 0, 0, 0, 0, 0]], kei: [30000, 0, 0, 30000, 0, 0], zure: {} });
  q.modoru('2027-03-25', id); assert.deepEqual(nyu(q).kei, [40000, 0, 0, 40000, 0, 0]); assert.deepEqual(nyu(q).zure, {});
  const r = mise(), i = r.uru('2027-03-05', 40000, 'card'); r.kaesu('2027-03-05', i, 10000, 'card'); assert.deepEqual(nyu(r).kei, [30000, 0, 0, 30000, 0, 0]);
  const w = mise(), j = w.uru('2027-03-05', 40000, 'card'); w.kaesu('2027-03-20', j, 10000, 'card'); w.modoru('2027-04-02', j); // 月またぎで戻る：受け取りは4万のまま、入金は3月に引いて4月に足す
  assert.deepEqual([nyu(w).kei[0], nyu(w).zure, nyu(w, '2027-04').kei[0], nyu(w, '2027-04').zure], [30000, { henkin: 10000 }, 10000, { henkin: -10000 }]);
});
t('入金：全部入った後に別の日で1万返金＝まだ −10,000（負のまま出す）', () => {
  const q = mise(), id = q.uru('2027-03-05', 40000, 'card'); utsu(q, '2027-03-16', 'card', ...ZEN, 40000, 39000); q.kaesu('2027-03-20', id, 10000, 'card');
  assert.deepEqual(nyu(q).gyo[0], ['card', 30000, 1000, 39000, -10000, 0, 0]);
});
t('入金：会計の日に引く店で、3月のカードを 4/2 に返す', () => {
  const q = mise('moto'), id = q.uru('2027-03-10', 10000, 'card'); q.kaesu('2027-04-02', id, 3000, 'card');
  assert.deepEqual([nyu(q).kei[0], nyu(q).zure], [10000, { henkin: -3000 }]); assert.deepEqual([nyu(q, '2027-04').kei, nyu(q, '2027-04').zure], [[-3000, 0, 0, -3000, 0, 0], { henkin: 3000 }]);
  const k = mise('kaeshita'), j = k.uru('2027-03-10', 10000, 'card'); k.kaesu('2027-04-02', j, 3000, 'card'); assert.deepEqual([nyu(k).zure, nyu(k, '2027-04').zure], [{}, {}]);
});
t('入金：まとめての店＝「カード・QR」1行。打った後に払い方を直しても、まだは0', () => {
  const q = mise(); settei(q, true, '1'); assert.deepEqual(nyu(q).gyo, [['cardqr', 0, 0, 0, 0, 0, 0]]);
  const id = q.uru('2027-03-05', 30000, 'card'); q.uru('2027-03-06', 8000, 'qr'); const moto = q.st;
  utsu(q, '2027-04-01', 'cardqr', ...TSUKI, 35000, 34000); assert.deepEqual(nyu(q).gyo, [['cardqr', 38000, 1000, 34000, 3000, 0, 0]]);
  q.st = moto; utsu(q, '2027-04-01', 'cardqr', ...TSUKI, 38000, 37000); q.st = structuredClone(q.st); Object.assign(q.st.sales.find((s) => s.id === id).pays, { card: 0, qr: 30000 });
  assert.deepEqual(nyu(q).gyo, [['cardqr', 38000, 1000, 37000, 0, 0, 0]]); assert.deepEqual(nyu(q).zure, {});
});
t('入金：月の途中で設定を別々→まとめてに変えた月は、済みは記録の払い方・まだは今の設定', () => {
  const q = mise(); q.uru('2027-03-05', 30000, 'card'); q.uru('2027-03-20', 20000, 'card'); q.uru('2027-03-21', 5000, 'qr'); utsu(q, '2027-03-16', 'card', ...ZEN, 30000, 29000); settei(q, true, '2');
  assert.deepEqual(nyu(q).gyo, [['card', 30000, 1000, 29000, 0, 0, 0], ['cardqr', 25000, 0, 0, 25000, 0, 0]]);
});
t('入金：毎週金曜締めで 3/30 の2万は、3月の表に無く（次の月に入る分）4月の表に出る（前の月の売上の分）', () => {
  const q = mise(); settei(q, false, 'w5'); q.uru('2027-03-30', 20000, 'card');
  assert.deepEqual([nyu(q).kei, nyu(q).zure], [[0, 0, 0, 0, 0, 0], { ato: 20000 }]); assert.deepEqual([nyu(q, '2027-04').kei, nyu(q, '2027-04').zure], [[20000, 0, 0, 20000, 0, 0], { mae: 20000 }]);
  utsu(q, '2027-04-03', 'card', '2027-03-27', '2027-04-02', 20000, 19500); assert.deepEqual([nyu(q).zure, nyu(q, '2027-04').kei, nyu(q, '2027-04').zure], [{ ato: 20000 }, [20000, 500, 19500, 0, 0, 0], { mae: 20000 }]); // 打った後も同じ
});
t('入金：2月の入金が、3月の記録に取り残された分から取った時（2月は saki・3月は sumi）', () => {
  const q = mise(); settei(q, false, '1'); q.uru('2027-02-10', 5000, 'card'); q.uru('2027-03-10', 10000, 'card');
  utsu(q, '2027-04-10', 'card', ...TSUKI, 6000, 5900); utsu(q, '2027-04-10', 'card', '2027-02-01', '2027-02-28', 7000, 6800);
  assert.deepEqual(q.st.nyukin.at(-1).wake, [['2027-02-10', 'card', 5000], ['2027-03-10', 'card', 2000]]);
  assert.deepEqual([nyu(q, '2027-02').kei, nyu(q, '2027-02').zure], [[7000, 200, 6800, 0, 0, 0], { saki: 2000 }]); assert.deepEqual([nyu(q).kei, nyu(q).zure], [[8000, 100, 5900, 2000, 0, 0], { sumi: 2000 }]);
});
t('入金：通帳の額が未記入＝手数料は分からない（null）。混ざる月は分かる分だけ', () => {
  const q = mise(); q.uru('2027-03-05', 50000, 'card'); q.uru('2027-03-06', 3000, 'qr'); utsu(q, '2027-03-16', 'card', ...ZEN, 50000, null);
  assert.deepEqual(nyu(q), { gyo: [['card', 50000, null, 50000, 0, 1, 50000], ['qr', 3000, 0, 0, 3000, 0, 0]], kei: [53000, null, 50000, 3000, 1, 50000], zure: {} });
  q.uru('2027-03-20', 20000, 'card'); utsu(q, '2027-04-01', 'card', ...KOU, 20000, 19500);
  assert.deepEqual([nyu(q).gyo[0], nyu(q).kei], [['card', 70000, 500, 69500, 0, 1, 50000], [73000, 500, 69500, 3000, 1, 50000]]);
});
t('入金：多く打った記録はまだが負・取り消すと元へ', () => {
  const q = mise(); q.uru('2027-03-05', 10000, 'card'); const id = utsu(q, '2027-03-16', 'card', ...ZEN, 12000, 11800);
  assert.deepEqual(nyu(q).gyo[0], ['card', 10000, 200, 11800, -2000, 0, 0]); q.op('nyukinYame', { id, today: '2027-03-17' }); assert.deepEqual(nyu(q).gyo[0], ['card', 10000, 0, 0, 10000, 0, 0]);
});
t('入金：壊れた記録・設定・会計と入口は断る', () => {
  const k = (f) => { const q = mise(); q.uru('2027-03-05', 10000, 'card'); utsu(q, '2027-03-16', 'card', ...ZEN, 10000, 9900); const st = structuredClone(q.st); f(st); const r = nyukinKami(st, M, NOW); assert.equal(r.ok, false); assert.deepEqual(Object.keys(r).sort(), ['naze', 'ok']); assert.ok(r.naze); return r; };
  k((st) => { st.nyukin[0].wake[0][2] = 1; }); k((st) => { st.nyukin = {}; }); k((st) => { st.shop.nyukin = { matome: 1 }; }); dame(k((st) => { st.sales[0].total = 1; }), '読めない会計があります。');
  dame(nyukinKami(base(), '2027-13', NOW), '月を確かめてください。'); dame(nyukinKami(base(), M, 0), '今日の日付を読めません。'); dame(nyukinKami(base(), '2027-07', NOW), '先の月の売上報告書は出せません。');
});
console.log(`売上報告書 ${n}/${all}`);
if (!all) process.exitCode = 1;
