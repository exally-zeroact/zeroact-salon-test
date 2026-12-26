// 月次集計のお金の数（定め＝docs/gekkei-a.md）。手で書いた期待値と、既存の日ごとの関数との突き合わせ
import assert from 'node:assert/strict';
import { tsukiMatome, tsukiKei, hiKata, hiTantou, goukei } from '../js/regi.js';
import { apply, addDays } from '../js/ops.js';
import { gekkei, maeKara, tsukiYomu, tsukiZure, hani } from '../js/shukei.js';
import { hibou, hibouFuda } from '../js/hibou.js';
import { hitoKazu, nochiNa } from '../js/hitokazu.js';
import { atamaKazu } from '../js/shukei.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const base = (wari = 'wakeru') => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: wari }, staff: ['a', 'b'].map((id) => ({ id, name: id === 'a' ? '青木' : '佐伯', start: 600, end: 1200, offDow: [] })),
  menus: [{ id: 'cut', name: 'カット', price: 5500, min: 60, kbn: 'sejutsu' }, { id: 'ho', name: 'ヘアオイル', price: 3300, min: 0, kbn: 'shohin' }], customers: [], bookings: [], shifts: {}, sales: [], shime: [] });
const CUT = (staffId = 'a', price) => ({ src: 'menu', menuId: 'cut', qty: 1, staffId, ...(price === undefined ? {} : { price }) }), HO = (staffId = 'a') => ({ src: 'menu', menuId: 'ho', qty: 1, staffId }), W = (yen) => ({ src: 'disc', name: '値引き', price: -yen, qty: 1, kbn: 'sejutsu' });
const uru = (st, id, today, lines, pays, src) => {
  const shown = goukei(lines.map((l) => ({ kbn: l.menuId === 'ho' ? 'shohin' : 'sejutsu', price: l.menuId === 'ho' ? 3300 : 5500, ...l }))).total;
  const r = apply(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines, pays: pays ?? { card: shown }, azukari: pays?.genkin || null, shown, today, now: 900 }); assert.ok(r.ok, r.msg);
  if (src) { r.state.bookings.push({ id: 'b' + id, src }); r.state.sales.at(-1).bookingId = 'b' + id; } return r.state; // 入口だけを見る予約
};
const kaesu = (st, id, date, yen, o) => { const k = structuredClone(st); (k.sales.find((s) => s.id === id).henkin ??= []).push({ nao: 0, date, time: 1000, hitoId: 'a', hitoName: '青木', wake: 'henpin', gyo: [{ ban: 0, yen }], kata: 'card', dare: 'tantou', hi: 'kaeshita', ...o }); return k; };
const M3 = ['2027-03-01', '2027-03-31'], M4 = ['2027-04-01', '2027-04-30'], g = (yen, count) => ({ yen, count });
// 日ごとの既存の関数を足した物と同じか
const awase = (st, [a, z]) => {
  const m = tsukiMatome(st, a, z), k = tsukiKei(st, z); assert.ok(m.ok, m.msg); assert.deepEqual([m.total, m.count], [k.total, k.count]);
  assert.deepEqual(Object.fromEntries(Object.entries(m.kata).map(([i, v]) => [i, v.yen])), k.kata); assert.deepEqual(Object.fromEntries(Object.entries(m.kata).map(([i, v]) => [i, v.count])), k.ken);
  const staff = {}; let mise = 0; for (let d = a; d <= z; d = addDays(d, 1)) { const h = hiKata(st, d), q = hiTantou(st, d); assert.ok(q.ok, q.msg); assert.deepEqual(m.hi[d] ?? g(0, 0), g(h.total, h.count)); mise += q.mise; for (const [i, y] of Object.entries(q.staff)) staff[i] = (staff[i] ?? 0) + y; }
  assert.equal(m.mise, mise); for (const i of new Set([...Object.keys(staff), ...Object.keys(m.tantou)])) assert.equal(m.tantou[i]?.yen ?? 0, staff[i] ?? 0); assert.equal(Object.values(m.iri).reduce((x, v) => x + v.yen, 0), m.total); return m;
};
t('1 だれからも引かない割引：返金が無くても、お店の分が出る', () => { const m = awase(uru(base('mise'), 'u1', '2027-03-03', [CUT(), W(500)]), M3); assert.deepEqual([m.total, m.tantou, m.mise], [5000, { a: g(5500, 1) }, -500]); });
t('2 3月の予約なし会計を4月に1,000円返す', () => {
  const st = uru(base(), 'u1', '2027-03-03', [CUT()]), k = kaesu(st, 'u1', '2027-04-05', 1000), m = awase(k, M4); assert.deepEqual([m.total, m.count, m.iri.nashi, m.tantou, m.kata.card, m.hi], [-1000, 0, g(-1000, 0), { a: g(-1000, 0) }, g(-1000, 0), { '2027-04-05': g(-1000, 0) }]); assert.equal(awase(k, M3).total, 5500);
  const o = kaesu(st, 'u1', '2027-04-05', 1000, { hi: 'moto' }); assert.deepEqual([awase(o, M3).total, awase(o, M4).total, awase(o, M4).hi], [4500, 0, {}]);
});
t('3 ポイント払いを翌月にポイントで返す', () => { const k = kaesu(uru(base(), 'u1', '2027-03-03', [CUT()], { point: 5500 }), 'u1', '2027-04-05', 5500, { kata: 'point' }), m = awase(k, M4); assert.deepEqual([m.kata.point, awase(k, M3).kata.point], [g(-5500, 0), g(5500, 1)]); });
t('4 カード2件・現金で返金', () => { const k = kaesu(uru(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u2', '2027-03-04', [CUT()]), 'u1', '2027-03-05', 5500, { kata: 'genkin' }), m = awase(k, M3); assert.deepEqual([m.total, m.count, m.kata.card, m.kata.genkin], [5500, 2, g(11000, 2), g(-5500, 0)]); });
t('5 2つの払い方・0円の会計', () => {
  const m = awase(uru(base(), 'u1', '2027-03-03', [CUT()], { genkin: 5000, point: 500 }), M3); assert.deepEqual([m.count, m.zero, m.kata.genkin, m.kata.point], [1, 0, g(5000, 1), g(500, 1)]);
  const z = awase(uru(base(), 'u1', '2027-03-03', [CUT(), W(5500)], {}), M3); assert.deepEqual([z.total, z.count, z.zero, Object.values(z.kata).reduce((x, v) => x + v.count, 0), z.hi], [0, 1, 1, 0, { '2027-03-03': g(0, 1) }]);
});
t('入口：4つと、予約なし・見つからない予約・知らない入口。返金は元の入口から', () => {
  let st = base(); ['LINE', 'HPB', 'TEL', 'TEN', 'XX', null].forEach((s, i) => { st = uru(st, 'u' + i, '2027-03-0' + (i + 3), [CUT()], undefined, s); }); st = uru(st, 'u9', '2027-03-10', [CUT()]); st.sales.at(-1).bookingId = 'kieta';
  const m = awase(kaesu(st, 'u0', '2027-03-20', 2000), M3); assert.deepEqual(m.iri, { LINE: g(3500, 1), HPB: g(5500, 1), TEL: g(5500, 1), TEN: g(5500, 1), nashi: g(16500, 3) });
});
t('手伝いの人も1件・同じ人の2行は1件', () => { const m = awase(uru(base(), 'u1', '2027-03-03', [CUT('a'), HO('a'), CUT('b')]), M3); assert.deepEqual([m.count, m.tantou], [1, { a: g(8800, 1), b: g(5500, 1) }]); });
t('月の境：1日・31日・28日・前の月と次の月', () => { let st = base(); ['2027-02-28', '2027-03-01', '2027-03-31', '2027-04-01'].forEach((d, i) => { st = uru(st, 'u' + i, d, [CUT()]); }); assert.deepEqual([M3, M4, ['2027-02-01', '2027-02-28'], ['2027-03-01', '2027-03-01']].map((r) => awase(st, r).count), [2, 1, 1, 1]); });
t('会計0件の月は全部0', () => { const m = awase(base(), M3); assert.deepEqual([m.total, m.count, m.hi, m.tantou, m.mise], [0, 0, {}, {}, 0]); });
t('読めない会計・返金が1件でも在れば、別の月でも出さない', () => {
  const st = uru(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u2', '2027-04-03', [CUT()]), a = structuredClone(st), b = structuredClone(st); a.sales[1].total = 1; b.sales[1].henkin = 5;
  assert.deepEqual([tsukiMatome(a, ...M3), tsukiMatome(b, ...M3)].map((r) => [r.ok, r.msg, r.total]), [[false, tsukiKei(a, M3[1]).msg, undefined], [false, tsukiKei(b, M3[1]).msg, undefined]]);
});
// メニューと商品（定め＝docs/gekkei-b1.md）。行＝[種類, 名前, 件, 額]
const MN = (st, r) => { const m = awase(st, r); assert.ok(m.menu); assert.equal(m.menu.reduce((x, v) => x + v.yen, 0), m.total); return m.menu.map((v) => [v.shu, v.na, v.count, v.yen]); };
const FEE = (name, price) => ({ src: 'fee', name, price, qty: 1, kbn: 'sejutsu', staffId: 'a' }), cutK = ['sejutsu', 'カット'], hoK = ['shohin', '商品'], neK = ['waribiki', '値引き'], ryK = ['ryou', '追加料金'];
t('メ1 施術・商品・値引き', () => { assert.deepEqual(MN(uru(base(), 'u1', '2027-03-03', [CUT(), HO(), W(500)]), M3), [[...cutK, 1, 5500], [...hoK, 1, 3300], [...neK, 1, -500]]); });
t('メ2 割引した会計を、全部・一部返す', () => {
  const st = uru(base(), 'u1', '2027-03-03', [CUT(), W(500)]); assert.deepEqual(MN(kaesu(st, 'u1', '2027-03-04', 5000), M3), [[...cutK, 1, 0], [...neK, 1, 0]]); assert.deepEqual(MN(kaesu(st, 'u1', '2027-03-04', 2500), M3), [[...cutK, 1, 2750], [...neK, 1, -250]]);
});
t('メ3 次の月に全部返す・引く日の設定・だれから引くか', () => {
  const st = uru(base(), 'u1', '2027-03-03', [CUT(), W(500)]);
  for (const dare of ['tantou', 'mise']) { const k = kaesu(st, 'u1', '2027-04-05', 5000, { dare }); assert.deepEqual([MN(k, M3), MN(k, M4)], [[[...cutK, 1, 5500], [...neK, 1, -500]], [[...cutK, 0, -5500], [...neK, 0, 500]]]); const o = kaesu(st, 'u1', '2027-04-05', 5000, { dare, hi: 'moto' }); assert.deepEqual([MN(o, M3), MN(o, M4)], [[[...cutK, 1, 0], [...neK, 1, 0]], []]); }
});
t('メ4 2個でも、2行でも、1つの会計は1件', () => { assert.deepEqual(MN(uru(base(), 'u1', '2027-03-03', [{ ...CUT(), qty: 2 }]), M3), [[...cutK, 1, 11000]]); assert.deepEqual(MN(uru(base(), 'u1', '2027-03-03', [CUT('a'), CUT('b')]), M3), [[...cutK, 1, 11000]]); });
t('メ5 打った料金は名前で分けない', () => { assert.deepEqual(MN(uru(uru(base(), 'u1', '2027-03-03', [CUT(), FEE('指名料', 1100)]), 'u2', '2027-03-04', [CUT(), FEE('延長', 550)]), M3), [[...cutK, 2, 11000], [...ryK, 2, 1650]]); assert.deepEqual(MN(uru(base(), 'u1', '2027-03-03', [CUT(), FEE('指名料', 1100), FEE('延長', 550)]), M3), [[...cutK, 1, 5500], [...ryK, 1, 1650]]); });
t('メ6 名前は会計の写し・種類が違えば混ぜない・区分や入口の読めない行は全部断る', () => {
  const st = uru(uru(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u2', '2027-03-04', [{ ...CUT(), qty: 2 }, HO()]), 'u3', '2027-03-05', [CUT()]); st.sales[1].lines[0].name = ' カットA '; st.sales[2].lines[0].name = '商品'; assert.deepEqual(MN(st, M3), [['sejutsu', 'カットA', 1, 11000], ['sejutsu', 'カット', 1, 5500], ['sejutsu', '商品', 1, 5500], [...hoK, 1, 3300]]);
  for (const f of [(l) => { delete l.kbn; }, (l) => { l.src = 'xx'; }]) { const k = structuredClone(st); f(k.sales[0].lines[0]); assert.equal(tsukiMatome(k, ...M3).msg, '読めない会計があります。'); }
});
t('メ7 割引した会計を3回で返し切る', () => { let k = uru(base(), 'u1', '2027-03-03', [CUT(), W(500)]); for (const y of [1, 999, 4000]) k = kaesu(k, 'u1', '2027-03-04', y); assert.deepEqual(MN(k, M3), [[...cutK, 1, 0], [...neK, 1, 0]]); });
t('メ8 0円まで引いた行は返金に載らないので、行も割引も残る', () => { assert.deepEqual(MN(kaesu(uru(base(), 'u1', '2027-03-03', [CUT(), W(5500), HO()]), 'u1', '2027-03-04', 3300, { gyo: [{ ban: 2, yen: 3300 }] }), M3), [[...cutK, 1, 5500], [...hoK, 1, 0], [...neK, 1, -5500]]); });
// 前の月から（定め＝docs/gekkei-b2.md）。l＝[日, 額]。負の額は、その日に返した分
const MAE = (l, m = '2027-03', today = '2027-05-01') => {
  let st = base(); l.forEach(([d, y], i) => { st.menus[0].price = Math.abs(y); st = y < 0 ? kaesu(uru(st, 'u' + i, '2026-10-01', [CUT('a', -y)]), 'u' + i, d, -y) : uru(st, 'u' + i, d, [CUT('a', y)]); }); return maeKara(st, m, today);
};
const JI = (...p) => { const r = MAE(...p); assert.equal(r.ok, true, r.msg); return r.ji; }, F = '2027-02-10', G = '2027-03-10', MUKASHI = ['2026-10-01', 1000];
t('前1 四捨五入・符号・負・1,000%・比べられない時', () => {
  for (const [ima, ji] of [[96600, '−3.4%'], [100050, '+0.1%'], [99950, '−0.1%'], [100049, '0.0%'], [99951, '0.0%'], [100000, '0.0%'], [-10000, '−110.0%'], [1100000, '+1,000.0%']]) assert.equal(JI([MUKASHI, [F, 100000], [G, ima]]), ji);
  assert.equal(JI([MUKASHI, [F, 100000]]), '−100.0%'); assert.deepEqual([JI([MUKASHI, [G, 5000]]), JI([MUKASHI, [F, 1000], [F, -1000], [G, 5000]]), JI([MUKASHI, [F, -1000], [G, 5000]])], ['—', '—', '—']);
});
t('前2 月の途中は出さない・月末の日は出す・年の境', () => { const l = [MUKASHI, [F, 10000], ['2027-03-01', 11000]]; assert.deepEqual([JI(l, '2027-03', '2027-03-16'), JI(l, '2027-03', '2027-03-30'), JI(l, '2027-03', '2027-03-31')], ['—', '—', '+10.0%']); assert.equal(JI([['2026-11-30', 1000], ['2026-12-01', 4000], ['2026-12-31', 6000], ['2027-01-31', 9000]], '2027-01'), '−10.0%'); });
t('前3 使い始めの月とは比べない', () => { const A = ['2027-04-10', 9000]; assert.deepEqual(['2027-03-20', '2027-03-01'].map((d) => JI([[d, 3000], A], '2027-04')), ['—', '—']); assert.equal(JI([['2027-02-28', 1000], ['2027-03-05', 3000], A], '2027-04'), '+200.0%'); });
t('前4 読めない会計は、比べられない月でも断りが先', () => { const st = uru(base(), 'u1', '2027-03-03', [CUT()]); st.sales[0].total = 1; for (const d of ['2027-03-16', '2027-04-30']) assert.deepEqual(maeKara(st, '2027-03', d), { ok: false, msg: '読めない会計があります。' }); });
t('設定の全部の組×2か月で、既存の関数と同じ', () => {
  let kumi = 0; for (const wari of ['wakeru', 'tantou', 'mise']) for (const dare of ['tantou', 'mise']) for (const hi of ['kaeshita', 'moto']) {
    let st = uru(base(wari), 'u1', '2027-03-03', [CUT('b'), HO('a'), W(700)], undefined, 'LINE'); st = uru(st, 'u2', '2027-03-20', [CUT('a'), CUT('b')], { genkin: 6000, qr: 5000 }); st = uru(st, 'u3', '2027-04-02', [CUT('b')], undefined, 'HPB');
    st = kaesu(kaesu(kaesu(st, 'u1', '2027-03-04', 1000, { dare, hi }), 'u1', '2027-04-06', 800, { dare, hi, kata: 'genkin' }), 'u2', '2027-04-06', 5500, { dare, hi, kata: 'qr', gyo: [{ ban: 1, yen: 5000 }] });
    const a = awase(st, M3), b = awase(st, M4); MN(st, M3); MN(st, M4); assert.equal(a.total + b.total, 8100 + 11000 + 5500 - 6800); assert.equal(a.total, hi === 'moto' ? 12300 : 18100); kumi++; } assert.equal(kumi, 12);
});
t('速さ：会計3,300件・返金と予約つき・31日で 60ms 以内（3回の一番速い時）', () => {
  let st = uru(base('mise'), 'u0', '2027-03-01', [CUT('b'), HO('a'), W(700)], undefined, 'LINE'); const s0 = st.sales[0]; st.sales = Array.from({ length: 3300 }, (_, i) => ({ ...structuredClone(s0), id: 'v' + i, bookingId: 'w' + i, date: addDays('2026-04-01', i % 365) })); st.bookings = st.sales.map((s) => ({ id: s.bookingId, src: 'TEL' })); for (let i = 0; i < 3300; i += 20) st.sales[i].henkin = kaesu({ sales: [st.sales[i]] }, st.sales[i].id, st.sales[i].date, 1000).sales[0].henkin;
  let ms = 1e9; for (let i = 0; i < 3; i++) { const a = performance.now(), m = tsukiMatome(st, ...M3); ms = Math.min(ms, performance.now() - a); assert.ok(m.ok && m.count > 200 && m.kata.card.yen === m.total); } console.log('  速さ ' + ms.toFixed(1) + 'ms'); assert.ok(ms <= 60, ms + 'ms');
});
// 画面に出す行（js/shukei.js）。行＝[名前, 件数, 額, 棒%]
const gyo = (r, i) => r.fuda[i].gyo.map((v) => [v.na, v.count, v.yen, Math.round(v.bou)]);
t('画面1 お店の分の行・棒は0より大きい額の中の割合', () => {
  const r = gekkei(uru(base('mise'), 'u1', '2027-03-03', [CUT(), W(500)]), '2027-03', '2027-03-16'); assert.deepEqual([r.total, r.hiSu, r.a, r.z], [5000, 1, '2027-03-01', '2027-03-16']);
  assert.deepEqual(gyo(r, 0), [['青木', 1, 5500, 100], ['佐伯', 0, 0, 0], ['お店の分', null, -500, 0]]); assert.deepEqual(gyo(r, 1), [['LINE', 0, 0, 0], ['ホットペッパー', 0, 0, 0], ['電話・店頭', 0, 0, 0], ['予約なし', 1, 5000, 100]]); assert.deepEqual(gyo(r, 2), [['現金', 0, 0, 0], ['カード', 1, 5000, 100], ['QR決済', 0, 0, 0]]);
  assert.deepEqual(r.fuda.map((f) => f.chu), [[], [], []]);
});
t('画面2 返金だけの月・営業0日・棒なし', () => { const r = gekkei(kaesu(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u1', '2027-04-05', 1000), '2027-04', '2027-05-02'); assert.deepEqual([r.total, r.hiSu, gyo(r, 1)[3], gyo(r, 0)], [-1000, 0, ['予約なし', 0, -1000, 0], [['青木', 0, -1000, 0], ['佐伯', 0, 0, 0]]]); });
t('画面3 ポイントの行は額か件数が在る時だけ・全額返した日も営業した日', () => {
  const k = kaesu(uru(base(), 'u1', '2027-03-03', [CUT()], { point: 5500 }), 'u1', '2027-04-05', 5500, { kata: 'point' }); assert.deepEqual(gyo(gekkei(k, '2027-04', '2027-04-30'), 2), [['現金', 0, 0, 0], ['カード', 0, 0, 0], ['QR決済', 0, 0, 0], ['ポイント', 0, -5500, 0]]);
  const z = gekkei(kaesu(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u1', '2027-03-03', 5500), '2027-03', '2027-03-16'); assert.deepEqual([z.total, z.hiSu, gyo(z, 2)[1]], [0, 1, ['カード', 1, 0, 0]]);
});
t('画面4 カード2件・現金で返金', () => { const r = gekkei(kaesu(uru(uru(base(), 'u1', '2027-03-03', [CUT()]), 'u2', '2027-03-04', [CUT()]), 'u1', '2027-03-05', 5500, { kata: 'genkin' }), '2027-03', '2027-03-16'); assert.deepEqual([r.total, r.hiSu, gyo(r, 2)], [5500, 2, [['現金', 0, -5500, 0], ['カード', 2, 11000, 100], ['QR決済', 0, 0, 0]]]); });
t('画面5 件数の断りの字', () => {
  const WAKE = '1つの会計を分けた時は、それぞれに1件と数えます', c = (...a) => gekkei(a.reduce((st, [l, p], i) => uru(st, 'u' + i, '2027-03-03', l, p), base()), '2027-03', '2027-03-16').fuda.map((f) => f.chu);
  assert.deepEqual(c([[CUT()], { genkin: 5000, point: 500 }]), [[], [], [WAKE]]); assert.deepEqual(c([[CUT(), W(5500)], {}]), [[], [], ['0円の会計 1件は入っていません']]); assert.deepEqual(c([[CUT('a'), CUT('b')]]), [[WAKE], [], []]);
});
t('画面6 入口は電話と店頭を1行に・やめた担当は額か件数が在る月だけ', () => {
  let st = base(); ['TEL', 'TEN', 'LINE'].forEach((s, i) => { st = uru(st, 'u' + i, '2027-03-0' + (i + 3), [CUT('b')], undefined, s); }); st.staff[1].del = true;
  assert.deepEqual([gyo(gekkei(st, '2027-03', '2027-04-01'), 1), gyo(gekkei(st, '2027-03', '2027-04-01'), 0), gyo(gekkei(st, '2027-04', '2027-04-01'), 0)], [[['LINE', 1, 5500, 33], ['ホットペッパー', 0, 0, 0], ['電話・店頭', 2, 11000, 67]], [['青木', 0, 0, 0], ['佐伯', 3, 16500, 100]], [['青木', 0, 0, 0]]]);
});
t('画面7 月の字と範囲', () => {
  const T = '2027-03-16'; assert.deepEqual(['2027-02', '2027-03', '2027-04', '2027-05', '2027-13', '2027-2', '', undefined, '<b>'].map((s) => tsukiYomu(s, T)), ['2027-02', ...Array(8).fill('2027-03')]);
  assert.deepEqual([hani('2027-03', '2027-03-01'), hani('2027-02', T), hani('2028-02', '2028-03-01'), hani('2026-12', T), hani('2027-03', '2027-03-31')], [['2027-03-01', '2027-03-01'], ['2027-02-01', '2027-02-28'], ['2028-02-01', '2028-02-29'], ['2026-12-01', '2026-12-31'], ['2027-03-01', '2027-03-31']]);
  let m = '2027-01'; const l = []; for (let i = 0; i < 24; i++) { assert.equal(tsukiZure(tsukiZure(m, 1), -1), m); l.push(m); m = tsukiZure(m, 1); } assert.deepEqual([m, new Set(l).size, tsukiZure('2027-01', -1)], ['2029-01', 24, '2026-12']);
});
t('画面8 読めない返金が1件でも在れば、数を返さない', () => { const st = uru(base(), 'u1', '2027-03-03', [CUT()]); st.sales[0].henkin = 5; const r = gekkei(st, '2027-04', '2027-04-30'); assert.deepEqual([r.ok, r.msg, r.total, r.fuda], [false, '読めない返金があります。', undefined, undefined]); });
// 日ごとの棒（定め＝docs/gekkei-a3.md）。o＝{日:[額,件数]}
const hb = (o, a = '2027-01-01', z = '2027-01-31', yasumi = () => false) => hibou(Object.fromEntries(Object.entries(o).map(([d, [yen, count]]) => [a.slice(0, 8) + d.padStart(2, '0'), { yen, count }])), a, z, yasumi), Y = (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP'), ji = (r, k) => r.hi.slice(0, k).map((x) => x.ji), koi = (r) => r.hi.flatMap((x, i) => (x.koi ? [i + 1] : [])), J = (d) => '2027-01-' + d;
t('棒1 千円に丸める字・棒の高さ・マイナスの日', () => { const r = hb({ 1: [10000, 1], 2: [2000, 1], 3: [-3000, 1], 4: [500, 1], 5: [499, 1], 6: [1500, 1], 7: [-499, 0], 8: [-500, 0], 9: [-1500, 0] });
  assert.deepEqual([ji(r, 10), r.tani, r.hi.length], [['10', '2', '−3', '1', '0', '2', '0', '−1', '−2', '0'], '千円', 31]); assert.deepEqual(r.hi.slice(0, 10).map((x) => Math.round(x.bou * 100) / 100), [100, 20, 0, 5, 4.99, 15, 0, 0, 0, 0]);
  assert.deepEqual([r.ue, r.mai, koi(r)], [{ d: J('01'), yen: 10000 }, [{ d: J('03'), yen: -3000 }, { d: J('07'), yen: -499 }, { d: J('08'), yen: -500 }, { d: J('09'), yen: -1500 }], [1]]); });
t('棒2 1,000円に届かない月は円のまま', () => { const r = hb({ 2: [300, 1], 3: [-999, 0] }); assert.deepEqual([r.tani, ji(r, 3), r.hi[1].bou], ['円', ['0', '300', '−999'], 100]); assert.equal(hb({ 2: [300, 1], 3: [-1000, 0] }).tani, '千円'); });
t('棒3 全部0以下の月・同じ最高額の2日', () => { const r = hb({ 1: [0, 1], 2: [-5000, 0] }); assert.deepEqual([r.kara, r.ue, koi(r), r.hi.some((x) => x.bou)], [false, null, [], false]); const q = hb({ 4: [7000, 1], 9: [7000, 1] }); assert.deepEqual([koi(q), q.ue.d, q.hi[8].bou], [[4], J('04'), 100]); });
t('棒4 休みの印は、額も会計も無い日だけ', () => { const r = hb({ 2: [5000, 1], 9: [0, 1] }, J('01'), J('16'), (d) => ['02', '09', '16'].includes(d.slice(8))); assert.deepEqual([r.hi[1].ji, r.hi[8].ji, r.hi[15].ji, r.hi[14].ji], ['5', '0', '休', '0']); assert.deepEqual(r.hi.map((x) => x.yasumi).filter(Boolean).length, 1); });
t('棒5 広い形に変わる幅', () => { const M = { 1: [123000, 1] }; assert.equal(hb(M).sakai, 750); assert.equal(hb({ ...M, 2: [-123000, 0] }).sakai, 1100); assert.equal(hb({ 1: [100000000, 1] }).sakai, 0); assert.equal(hb({ 1: [10000, 1] }).sakai, 600); assert.equal(hb(M, '2027-02-01', '2027-02-28').sakai, 650); assert.equal(hb(M, J('01'), J('01')).sakai, 600); });
t('棒6 会計の無い月は1文だけ', () => { const r = hb({}, J('01'), J('31'), () => true), h = hibouFuda(r, Y); assert.deepEqual([r, h.includes('この月の会計はまだありません'), h.includes('hbd')], [{ kara: true }, true, false]); assert.deepEqual(hb({ 3: [0, 0] }), { kara: true }); });
t('棒7 字の行は1円まで', () => { const h = hibouFuda(hb({ 3: [-3000, 1], 4: [-5000, 0], 10: [123200, 2] }), Y).replaceAll(/<wbr>|<span class="nb">|<\/span>/g, ''); assert.ok(h.includes('<p class="mut">一番高い日 10日 ¥123,200</p>'), h); assert.ok(h.includes('<p class="mut">売上より返金が多い日 3日 −¥3,000・4日 −¥5,000</p>'), h); const k = hibouFuda(hb({ 3: [-3000, 1] }), Y); assert.ok(!k.includes('一番高い日')); assert.ok(!hibouFuda(hb({ 3: [3000, 1] }), Y).includes('返金が多い')); });
t('棒8 画面の部品から：12,000円売って10,000円返した日', () => { const k = kaesu(uru(base(), 'u1', '2027-03-03', [{ src: 'fee', kbn: 'sejutsu', name: 'カット', qty: 1, staffId: 'a', price: 12000 }]), 'u1', '2027-03-03', 10000), r = gekkei(k, '2027-03', '2027-03-04'), b = hibou(r.hi, r.a, r.z, () => false); assert.deepEqual([ji(b, 4), b.mai, b.ue], [['0', '0', '2', '0'], [], { d: '2027-03-03', yen: 2000 }]); });
// 人の数（定め＝docs/gekkei-a2.md）。k＝[会計の日, お客さま, 予約の id]・y＝[id, 日, お客さま, 印]
const hito = (k, y, a, z, o = {}) => { const h = hitoKazu({ sales: k.map(([date, custId = null, bookingId = null], i) => ({ id: 's' + i, date, custId, bookingId, time: 700 })), bookings: y.map(([id, date, custId, status = 'kita']) => ({ id, date, custId, status, start: 600 })) }, a, z, o.today ?? '2027-05-31', o.tsugi ?? (() => false)); return [h.nin, h.hajime, h.nikai, h.nanashi]; }, M2 = ['2027-02-01', '2027-02-28'];
t('人1 予約2/28・会計3/1 は3月のはじめて', () => { const k = [['2027-03-01', 'c1', 'y1']], y = [['y1', '2027-02-28', 'c1']]; assert.deepEqual([hito(k, y, ...M2), hito(k, y, ...M3)], [[0, 0, 0, 0], [1, 1, 0, 0]]); });
t('人2 会計なしの来店が前に在れば2回目から・来なかった予約は数えない', () => { const k = [['2027-03-01', 'c1', 'y1']], y = [['y1', '2027-02-28', 'c1']]; assert.deepEqual([hito(k, [...y, ['y0', '2027-01-10', 'c1']], ...M3), hito(k, [...y, ['y0', '2027-01-10', 'c1', 'konai']], ...M3)], [[1, 0, 1, 0], [1, 1, 0, 0]]);
  assert.deepEqual(hito([['2027-03-20', 'c1', 'y1'], ['2027-03-01', 'c1']], y, ...M3), [1, 0, 1, 0]); }); // 早い会計は3/1・その前の2/28に来ている
t('人3 月に2回来ても1人・翌月は2回目から', () => { const k = [['2027-03-20', 'c1'], ['2027-03-02', 'c1'], ['2027-04-02', 'c1']]; assert.deepEqual([hito(k, [], ...M3), hito(k, [], ...M4)], [[1, 1, 0, 0], [1, 0, 1, 0]]); });
t('人4 名前なしは、予約に名前を付けると1人になる', () => { const k = [['2027-03-02', null, 'y1'], ['2027-03-09', null, 'y2']], y = (c) => [['y1', '2027-03-02', c], ['y2', '2027-03-09', c]]; assert.deepEqual([hito(k, y(null), ...M3), hito(k, y('c1'), ...M3)], [[2, 0, 0, 2], [1, 1, 0, 0]]); });
t('人5 上の札の数と並び', () => { const k = [['2027-02-27'], ['2027-04-01'], ['2027-03-02'], ['2027-03-03', 'c1'], ['2027-02-03', 'c2'], ['2027-03-04', 'c2']]; assert.deepEqual(hito(k, [], ...M3), [3, 1, 1, 1]);
  const h = { nin: 3, hajime: 1, nikai: 1, nanashi: 1, tsugi: 1 }; assert.deepEqual(atamaKazu({ total: 10000, hiSu: 3 }, h, true), [['お客さま', 3, '人'], ['1人あたり', '¥3,333', ''], ['営業した日', 3, '日'], ['はじめて', 1, '人'], ['2回目から', 1, '人'], ['名前なし', 1, '人'], ['次の予約あり', 50, '%']]); assert.equal(atamaKazu({ total: 10000, hiSu: 3 }, h, false).some(([x]) => x === '次の予約あり'), false); });
t('人6 次の予約が在る人だけ数える', () => { const st = { sales: [{ date: '2027-03-02', custId: 'c1' }, { date: '2027-03-02', custId: 'c1' }, { date: '2027-03-02', custId: 'c2' }, { date: '2027-02-02', custId: 'c3' }], bookings: [] }; assert.equal(hitoKazu(st, ...M3, '2027-03-31', (id) => id !== 'c2').tsugi, 1); });
t('人7 0人の月は「—」', () => { const h = { nin: 0, hajime: 0, nikai: 0, nanashi: 0, tsugi: 0 }; assert.deepEqual(hito([], [], ...M3), [0, 0, 0, 0]); assert.deepEqual(atamaKazu({ total: 0, hiSu: 0 }, h, true), [['お客さま', 0, '人'], ['1人あたり', '—', ''], ['営業した日', 0, '日'], ['はじめて', 0, '人'], ['2回目から', 0, '人'], ['次の予約あり', '—', '']]); });
// 1日の画面（定め＝docs/gekkei-c1.md）。会計：c1 12/31 5,500 現金／c1 1/10 5,500 カード／c2 3/10 12,000 現金／c1 3/10 3,000 現金／1/10 の会計を 2/5 に現金で1,000円返金
const c1St = (hi = 'kaeshita') => { let st = base(); const u = (id, d, yen, kata, c) => { st = uru(st, id, d, [{ src: 'fee', kbn: 'sejutsu', name: 'カット', qty: 1, staffId: 'a', price: yen }], { [kata]: yen }); st.sales.at(-1).custId = c; };
  u('u1', '2026-12-31', 5500, 'genkin', 'c1'); u('u2', '2027-01-10', 5500, 'card', 'c1'); u('u3', '2027-03-10', 12000, 'genkin', 'c2'); u('u4', '2027-03-10', 3000, 'genkin', 'c1'); return kaesu(st, 'u2', '2027-02-05', 1000, { kata: 'genkin', hi }); };
const hi1 = (st, d, T = '2027-03-16') => { const r = gekkei(st, d, T); assert.ok(r.ok, r.msg); return { r, ue: atamaKazu(r, hitoKazu(st, r.a, r.z, T, () => false), d === T, true).map(([k, v, t]) => k + v + t), kin: gyo(r, 2)[0] }; };
t('日1 1日の数：売上・人・支払い', () => { const a = hi1(c1St(), '2027-03-10'); assert.deepEqual([a.r.total, a.ue, a.kin], [15000, ['お客さま2人', '1人あたり¥7,500', 'はじめて1人', '2回目から1人'], ['現金', 2, 15000, 100]]); });
t('日2 返金だけの日・会計した日で引く設定', () => { const a = hi1(c1St(), '2027-02-05'); assert.deepEqual([a.r.total, a.ue, a.kin], [-1000, ['お客さま0人', '1人あたり—', 'はじめて0人', '2回目から0人'], ['現金', 0, -1000, 0]]); assert.deepEqual([hi1(c1St('moto'), '2027-02-05').r.total, hi1(c1St('moto'), '2027-01-10').r.total], [0, 4500]); });
t('日3 会計の無い今日は0・次の予約の欄は今日だけ', () => { const a = hi1(c1St(), '2027-03-16'); assert.deepEqual([a.r.total, a.ue], [0, ['お客さま0人', '1人あたり—', 'はじめて0人', '2回目から0人', '次の予約あり—']]); });
t('日4 日の字・範囲・ずらす', () => { const T = '2027-03-16'; assert.deepEqual(['2027-03-16', '2027-02-28', '2000-01-01', '2027-02-29', '2027-03-17', '1999-12-31', '2027-3', '202', '2027-03-1', '2027-03-10x'].map((s) => tsukiYomu(s, T)), ['2027-03-16', '2027-02-28', '2000-01-01', ...Array(7).fill('2027-03')]);
  assert.deepEqual([hani('2027-02-05', T), tsukiZure('2027-03-01', -1), tsukiZure('2027-01-01', -1), tsukiZure('2028-02-28', 1), tsukiZure('2028-02-29', 1)], [['2027-02-05', '2027-02-05'], '2027-02-28', '2026-12-31', '2028-02-29', '2028-03-01']); });
t('日5 後で予約に名前を付けた日だけ、紙と人数が違い得る印', () => { const S = (c) => ({ sales: [{ id: 'a', date: '2027-03-10', custId: null, bookingId: 'y1' }, { id: 'b', date: '2027-03-10', custId: null, bookingId: 'y2' }, { id: 'c', date: '2027-03-11', custId: 'c1', bookingId: 'y3' }], bookings: [{ id: 'y1', date: '2027-03-10', custId: c, status: 'kita', start: 600 }, { id: 'y2', date: '2027-03-10', custId: c, status: 'kita', start: 700 }, { id: 'y3', date: '2027-03-11', custId: 'c1', status: 'kita', start: 600 }] }), k = (c) => hitoKazu(S(c), '2027-03-10', '2027-03-10', '2027-03-16', () => false).nin;
  assert.deepEqual([k(null), k('c1'), nochiNa(S(null), '2027-03-10'), nochiNa(S('c1'), '2027-03-10'), nochiNa(S('c1'), '2027-03-11'), nochiNa(S('c1'), '2027-03-09')], [2, 1, false, true, false, false]); });
t('日6 設定の全部の組で、1ヶ月＝日の和（4つの内訳とメニュー）・1日＝hiKata', () => {
  let kumi = 0; const tasu = (o, k, v) => { const q = (o[k] ??= [0, 0]); q[0] += v.yen; q[1] += v.count; }, narasu = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v[0] || v[1]).sort(([a], [b]) => (a < b ? -1 : 1)));
  const tori = (m, o) => { for (const k of ['tantou', 'iri', 'kata']) for (const [i, v] of Object.entries(m[k])) tasu(o, k + i, v); for (const v of m.menu) tasu(o, 'menu' + v.shu + v.na, v); tasu(o, 'mise', { yen: m.mise, count: 0 }); tasu(o, 'total', { yen: m.total, count: m.count }); return o; };
  for (const wari of ['wakeru', 'tantou', 'mise']) for (const dare of ['tantou', 'mise']) for (const hi of ['kaeshita', 'moto']) {
    let st = uru(base(wari), 'u1', '2027-03-03', [CUT('b'), HO('a'), W(700)], undefined, 'LINE'); st = uru(st, 'u2', '2027-03-20', [CUT('a'), CUT('b')], { genkin: 6000, qr: 5000 }); st = uru(st, 'u3', '2027-04-02', [CUT('b')], undefined, 'HPB');
    st = kaesu(kaesu(st, 'u1', '2027-03-04', 1000, { dare, hi }), 'u2', '2027-04-06', 5500, { dare, hi, kata: 'qr', gyo: [{ ban: 1, yen: 5000 }] });
    const nn = {}, y = gekkei(st, '2027', '2027-12-31'); let tk = 0; for (let i = 1; i <= 12; i++) { const m = '2027-' + String(i).padStart(2, '0'), q = gekkei(st, m, '2027-12-31'); tori(tsukiMatome(st, q.a, q.z), nn); assert.equal(hibou(y.hi, y.a, y.z, () => false, true).ue === null, false); const s = Object.entries(y.hi).filter(([d]) => d.startsWith(m)).reduce((x, [, v]) => x + v.yen, 0); assert.equal(s, q.total); tk += q.total; } assert.deepEqual([narasu(nn), tk], [narasu(tori(tsukiMatome(st, y.a, y.z), {})), y.total]);
    for (const [a, z] of [M3, M4]) { const o = {}; for (let d = a; d <= z; d = addDays(d, 1)) { const m = tsukiMatome(st, d, d); assert.ok(m.ok); assert.equal(m.total, hiKata(st, d).total); tori(m, o); } assert.deepEqual(narasu(o), narasu(tori(tsukiMatome(st, a, z), {}))); } kumi++; } assert.equal(kumi, 12); });
// 1年（定め＝docs/gekkei-c2.md）。会計は c1St
const nen = (st, y, T = '2027-03-16') => { const r = gekkei(st, y, T); assert.ok(r.ok, r.msg); const b = hibou(r.hi, r.a, r.z, () => true, true); return { r, b, ue: atamaKazu(r, hitoKazu(st, r.a, r.z, T, () => false), y === T.slice(0, 4)).map(([k, v, t]) => k + v + t) }; }, en = (n) => (n < 0 ? '−' : '') + '¥' + Math.abs(n).toLocaleString('ja-JP');
t('年1 今年：売上・人・月ごとの棒', () => { const { r, b, ue } = nen(c1St(), '2027'); assert.deepEqual([r.a, r.z, r.total, ue], ['2027-01-01', '2027-03-16', 19500, ['お客さま2人', '1人あたり¥9,750', '営業した日2日', 'はじめて1人', '2回目から1人', '次の予約あり0%']]);
  assert.deepEqual([b.hi.map((x) => [x.d, x.ji, x.koi, x.yasumi, x.bou > 0]), b.tani, b.ue, b.mai], [[['2027-01', '6', false, false, true], ['2027-02', '−1', false, false, false], ['2027-03', '15', true, false, true]], '千円', { d: '2027-03', yen: 15000 }, [{ d: '2027-02', yen: -1000 }]]);
  const h = hibouFuda(b, en, true); for (const s of ['月ごとの売上', '一番高い月 <span class="nb">3月 ¥15,000', '売上より返金が多い月 <span class="nb">2月 −¥1,000']) assert.ok(h.includes(s), s); assert.ok(!/日|休/.test(h.replace(/<[^>]*>/g, ''))); assert.equal((h.match(/class="hbn"/g) ?? []).length, 3);
  assert.deepEqual(nen(c1St('moto'), '2027').b.hi.map((x) => x.ji), ['5', '0', '15']); });
t('年2 過ぎた年は12本・空の年は文', () => { const a = nen(c1St(), '2026'), k = nen(c1St(), '2025'); assert.deepEqual([a.r.total, a.r.z, a.b.hi.map((x) => x.ji), a.ue.some((x) => x.startsWith('次の予約'))], [5500, '2026-12-31', [...Array(11).fill('0'), '6'], false]); assert.deepEqual([k.r.total, k.b.kara], [0, true]); assert.ok(hibouFuda(k.b, en, true).includes('この年の会計はまだありません')); });
t('年3 年の字・範囲・ずらす・0円ちょうどの月', () => { const T = '2027-03-16'; assert.deepEqual(['2027', '2026', '2000', '2028', '1999', '202', '20270', ''].map((s) => tsukiYomu(s, T)), ['2027', '2026', '2000', ...Array(5).fill('2027-03')]); assert.deepEqual([hani('2027', T), hani('2026', T), hani('2024', T), tsukiZure('2027', -1), tsukiZure('2027', 1), tsukiZure('2000', -1)], [['2027-01-01', T], ['2026-01-01', '2026-12-31'], ['2024-01-01', '2024-12-31'], '2026', '2028', '1999']);
  const b = hibou({ '2026-05-01': g(3000, 1), '2026-05-09': g(-3000, 0) }, '2026-01-01', '2026-12-31', () => false, true); assert.deepEqual([b.kara, b.hi.length, b.hi[4].ji, b.ue, b.mai], [false, 12, '0', null, []]); });
if (n !== 56 || all !== 56) process.exitCode = 1;
console.log(`月次集計 ${n}/56`);
