// 売上報告書の違いの表（定め＝docs/uriage-h2a2.md）。正解は手で足した数と、手で書いた行の名。紙に置かれた字を読み直して比べる
import assert from 'node:assert/strict';
import { uriageHoukoku, uriageKumu, chigaiHyou, chigaiDan } from '../js/uriagekami.js';
import { uriageKami, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami } from '../js/uriagehoukoku.js';
import { kaiOf } from '../js/shime.js';
import { base, mise, settei, utsu } from './uriage-mise.mjs';
import { haba, kasanari, yomiChigai } from './uriage-ransu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const M = '2027-03', A = '2027-04', F = '2027-02', NOW = '2027-06-10';
const kami = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = uriageHoukoku(q.st, m, now, haba, false); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); kasanari(r.mai); return r.mai; };
// 表ごとに [一番上の数, [名, 数]…, 太字の数]。見出し・上の行・太字の名は決まった字
const NA = { 現金の売上の違い: ['g', '受け取りの現金', 'レジの現金の売上'], 使ったお金の違い: ['t', '使ったお金', 'レジで使ったお金'], 'カード・QRの売上の違い': ['k', '受け取りのカード・QR', '入金の表の売上'] };
const hyou = (...a) => Object.fromEntries(yomiChigai(kami(...a)).map((v) => { const [k, ue, shita] = NA[v.na]; assert.deepEqual([v.gyo[0][0], v.kei[0]], [ue, shita]); return [k, [v.gyo[0][1], ...v.gyo.slice(1), v.kei[1]]]; }));
const eMonth = () => { const q = mise(); q.uru('2027-03-10', 384800); q.ire('2027-03-10', 'tsukau', 18764); q.shime('2027-03-15', 416036, 50000, { moto: 50000, kara: '2027-03-01' }); q.uru('2027-03-31', 300000); q.ire('2027-03-31', 'tsukau', 2480); q.shime('2027-03-31', 347220, 78100); return q; };
const K1 = { moto: 10000, kara: '2027-03-01' }, K2 = { moto: 10000, kara: '2027-02-01' };
const ATO = '次の月の日締めに入る分', MADA = 'まだ締めていない分', URI0 = '前の月の売上の分', TSU0 = '前の月に使った分', MODORI = '取り消した返金の分', HENKIN = '月をまたいだ返金の分';

t('違いの無い月は、表も見出しも出ない', () => { const q = eMonth(); assert.deepEqual(hyou(q), {}); assert.ok(!JSON.stringify(kami(q)).includes('違い')); });
t('締めた後の現金1,000と領収書200：まだ→次の月の日締め、4月は前の月の分', () => {
  const q = eMonth(); q.uru('2027-03-31', 1000); q.ire('2027-03-31', 'tsukau', 200);
  assert.deepEqual(hyou(q), { g: [685800, [MADA, -1000], 684800], t: [21444, [MADA, -200], 21244] });
  q.shime('2027-04-02', 78900, 78900);
  assert.deepEqual(hyou(q), { g: [685800, [ATO, -1000], 684800], t: [21444, [ATO, -200], 21244] }); assert.deepEqual(hyou(q, A), { g: [0, [URI0, 1000], 1000], t: [0, [TSU0, 200], 200] });
});
t('2か月離れたら月の名（3月・5月）。1つの表に2行', () => {
  const q = eMonth(); q.uru('2027-03-31', 1000); q.uru('2027-04-10', 300); q.shime('2027-05-02', 79400, 79400);
  assert.deepEqual(hyou(q), { g: [685800, ['5月の日締めに入る分', -1000], 684800] }); assert.deepEqual(hyou(q, '2027-05'), { g: [0, ['3月の売上の分', 1000], [URI0, 300], 1300] });
});
t('4/1 に売ってから 3/31 を締める：3月は次の月の売上、4月は前の月の日締めに入った分', () => {
  const q = mise(); q.uru('2027-03-31', 2000); q.uru('2027-04-01', 1000); q.ire('2027-04-01', 'tsukau', 50); q.shime('2027-03-31', 12950, 12950, { ...K1, today: '2027-04-01' }); q.shime('2027-04-02', 12950, 12950);
  assert.deepEqual(hyou(q), { g: [2000, ['次の月の売上の分', 1000], 3000], t: [0, ['次の月に使った分', 50], 50] }); assert.deepEqual(hyou(q, A), { g: [1000, ['前の月の日締めに入った分', -1000], 0], t: [50, ['前の月の日締めに入った分', -50], 0] });
});
t('両向き同じ額なら、差が0でも2行とも出る', () => {
  const q = mise(); q.shime('2027-02-28', 10000, 10000, K2); q.uru('2027-02-28', 1000); q.shime('2027-03-31', 11000, 11000); q.uru('2027-03-31', 1000); q.shime('2027-04-01', 12000, 12000);
  assert.deepEqual(hyou(q), { g: [1000, [ATO, -1000], [URI0, 1000], 1000] });
});
t('会計の日に引く店の返金・お金が戻った返金＝負の行', () => {
  const q = mise('moto'), id = q.uru('2027-02-20', 10000); q.shime('2027-02-28', 20000, 20000, K2); q.kaesu('2027-03-05', id, 3000); q.shime('2027-03-31', 17000, 17000);
  assert.deepEqual([hyou(q, F), hyou(q)], [{ g: [7000, [ATO, 3000], 10000] }, { g: [0, [URI0, -3000], -3000] }]);
  const r = mise(), i = r.uru('2027-03-20', 10000); r.kaesu('2027-03-21', i, 3000); r.shime('2027-03-31', 17000, 17000, K1); r.modoru('2027-04-02', i); r.shime('2027-04-02', 20000, 20000);
  assert.deepEqual([hyou(r), hyou(r, A)], [{ g: [10000, [MODORI, -3000], 7000] }, { g: [0, [MODORI, 3000], 3000] }]);
});
t('数え始める前の分', () => {
  const q = mise(); q.uru('2027-03-05', 300000); q.ire('2027-03-06', 'tsukau', 80); q.uru('2027-03-10', 800); q.shime('2027-03-31', 10800, 10800, { moto: 10000, kara: '2027-03-10' });
  assert.deepEqual(hyou(q), { g: [300800, ['数え始める前の分', -300000], 800], t: [80, ['数え始める前の分', -80], 0] });
});
t('使ったお金だけ違う：右だけに出る。離れた月は「2月に使った分」', () => {
  const q = mise(); q.shime('2027-02-28', 10000, 10000, K2); q.ire('2027-03-05', 'tsukau', 700, '2027-02-20'); q.shime('2027-03-31', 9300, 9300); q.ire('2027-04-05', 'tsukau', 400, '2027-02-20'); q.shime('2027-04-05', 8900, 8900);
  assert.deepEqual([F, M, A].map((m) => hyou(q, m)), [{ t: [1100, [ATO, -700], ['4月の日締めに入る分', -400], 0] }, { t: [0, [TSU0, 700], 700] }, { t: [0, ['2月に使った分', 400], 400] }]);
  assert.equal(yomiChigai(kami(q))[0].x, 419);
});
t('年またぎ：12月→1月は「次の月」、11月→翌2月は年も付く', () => {
  const q = mise(), N = '2028-03-01'; q.uru('2027-12-31', 2000); q.shime('2027-12-31', 12000, 12000, { moto: 10000, kara: '2027-12-01' }); q.uru('2028-01-02', 500); const id = q.uru('2028-01-02', 700), s = q.st.sales.find((x) => x.id === id);
  q.op('kaiUtsusu', { nani: 'uri', id, kai: 0, smn: s.smn ?? 0, shimeKai: kaiOf(q.st.shime) }); q.shime('2028-01-03', 13200 - 700, 13200 - 700);
  assert.deepEqual([hyou(q, '2027-12', N), hyou(q, '2028-01', N)], [{ g: [2000, ['次の月の売上の分', 700], 2700] }, { g: [1200, ['前の月の日締めに入った分', -700], 500] }]);
  const w = mise(); w.shime('2027-11-30', 10000, 10000, { moto: 10000, kara: '2027-11-01' }); w.uru('2027-11-30', 1000); w.ire('2027-11-30', 'tsukau', 90); w.uru('2028-01-31', 40); w.shime('2028-02-01', 10950, 10950);
  assert.deepEqual([hyou(w, '2027-11', N), hyou(w, '2028-02', N)], [{ g: [1000, ['2028年2月の日締めに入る分', -1000], 0], t: [90, ['2028年2月の日締めに入る分', -90], 0] }, { g: [0, ['2027年11月の売上の分', 1000], [URI0, 40], 1040], t: [0, ['2027年11月に使った分', 90], 90] }]);
});
t('入金：期間が月をまたぐ（カードとQRを足す）・取り残しから取った・返金', () => {
  const q = mise(); settei(q, false, 'w5'); q.uru('2027-03-30', 20000, 'card'); q.uru('2027-03-30', 3000, 'qr');
  assert.deepEqual([hyou(q), hyou(q, A)], [{ k: [23000, ['次の月からの入金に入る分', -23000], 0] }, { k: [0, ['前の月までの売上の分', 23000], 23000] }]);
  const w = mise(); settei(w, false, '1'); w.uru('2027-02-10', 5000, 'card'); w.uru('2027-03-10', 10000, 'card'); utsu(w, '2027-04-10', 'card', '2027-03-01', '2027-03-31', 6000, 5900); utsu(w, '2027-04-10', 'card', '2027-02-01', '2027-02-28', 7000, 6800);
  assert.deepEqual([hyou(w, F), hyou(w)], [{ k: [5000, ['次の月からの売上の分', 2000], 7000] }, { k: [10000, ['前の月までの入金に入った分', -2000], 8000] }]);
  const r = mise(), j = r.uru('2027-03-05', 40000, 'card'); r.kaesu('2027-03-20', j, 10000, 'card'); r.modoru('2027-04-02', j);
  assert.deepEqual([hyou(r), hyou(r, A)], [{ k: [40000, [HENKIN, -10000], 30000] }, { k: [0, [HENKIN, 10000], 10000] }]);
  const v = mise('moto'), i = v.uru('2027-03-10', 10000, 'card'); v.kaesu('2027-04-02', i, 3000, 'card');
  assert.deepEqual([hyou(v), hyou(v, A)], [{ k: [7000, [HENKIN, 3000], 10000] }, { k: [0, [HENKIN, -3000], -3000] }]);
});
t('売上も入金も0でも、行が在れば「まだありません」にしない', () => {
  const q = mise('moto'); settei(q, false, 'w5'); const i = q.uru('2027-03-30', 5000, 'card'); q.kaesu('2027-04-02', i, 5000, 'card');
  const mai = kami(q, A), l = yomiChigai(mai); assert.equal(uriageKami(q.st, A, NOW).kara, true); assert.equal(l.length, 1); assert.equal(l[0].kei[1], 0); assert.ok(l[0].gyo.length >= 3); assert.ok(!JSON.stringify(mai).includes('まだありません'));
});
t('3つとも在る月：現金と使ったお金は2段目の下に並び、カード・QRは入金の表の下の左', () => {
  const q = eMonth(); settei(q, false, 'w5'); q.uru('2027-03-31', 1000); q.ire('2027-03-31', 'tsukau', 200); q.uru('2027-03-30', 20000, 'card');
  assert.deepEqual(hyou(q), { g: [685800, [MADA, -1000], 684800], t: [21444, [MADA, -200], 21244], k: [20000, ['次の月からの入金に入る分', -20000], 0] });
  const mai = kami(q), l = yomiChigai(mai), sho = (ji) => { for (const [i, m] of mai.entries()) { const o = m.find((v) => v.ji?.startsWith(ji)); if (o) return i * 2000 + o.y; } assert.fail(ji); }, y = l.map((v) => v.mai * 2000 + v.y);
  assert.deepEqual(l.map((v) => [v.na, v.x]), [['現金の売上の違い', 64], ['使ったお金の違い', 419], ['カード・QRの売上の違い', 64]]); assert.equal(y[0], y[1]);
  assert.ok(sho('差額（') < y[0] && y[0] < sho('カード・QRの入金（') && sho('まだの額は、') < y[2]);
});
t('60行：24行ずつで紙を分け、続きは見出しに（続き）。太字は最後の行と同じ紙', () => {
  const q = mise(); let wa = 0; q.shime('2022-02-28', 10000, 10000, { moto: 10000, kara: '2022-02-01' });
  for (let i = 0; i < 60; i++) { const y = 2022 + Math.floor((i + 2) / 12), m = (i + 2) % 12 + 1; wa += 101 + i; q.uru(`${y}-${String(m).padStart(2, '0')}-03`, 101 + i); } // 101〜160＝7,830
  assert.equal(wa, 7830); q.ire('2027-02-03', 'tsukau', 30); q.shime('2027-03-01', 17800, 17800);
  const mai = kami(q), [g, u] = yomiChigai(mai); assert.deepEqual(g.kire, [25, 24, 12]); assert.deepEqual(u.kire, [2]); assert.equal(g.gyo.length, 61); assert.deepEqual([g.gyo[0][1], g.gyo[1], g.gyo[24], g.gyo[25], g.gyo[60], g.kei[1]], [0, ['2022年3月の売上の分', 101], ['2024年2月の売上の分', 124], ['2024年3月の売上の分', 125], [URI0, 160], 7830]);
  assert.equal(JSON.stringify(mai).split('現金の売上の違い（続き）').length, 3);
});
t('切る所：24行は1組・25行は2組。0行は組なし。足して合わなければ null', () => {
  const f = (k, z = 0) => chigaiHyou('x', ['上', 5], Array.from({ length: k }, (_, i) => ['r' + i, 1]), ['下', 5 + k + z]);
  assert.deepEqual([0, 1, 24, 25, 48, 49].map((k) => f(k).map((v) => v.gyo.length)), [[], [2], [25], [25, 1], [25, 24], [25, 24, 1]]); assert.deepEqual(f(25).map((v) => [v.na, v.kei]), [['x', undefined], ['x（続き）', { na: '下', v: '30' }]]);
  assert.equal(f(3, 1), null); assert.equal(f(0, 1), null); assert.equal(f(0, -1), null);
});
t('足して合わない節は断りの字に替え、ほかの節はそのまま', () => {
  const q = eMonth(); settei(q, false, 'w5'); q.uru('2027-03-31', 1000); q.ire('2027-03-31', 'tsukau', 200); q.uru('2027-03-30', 20000, 'card');
  const [u, g, t2, c, nn] = [uriageKami, genkinKami, tsukattaKami, genkinChigai, nyukinKami].map((f) => f(q.st, M, NOW)), d = (f = () => {}) => { const o = structuredClone({ u, g, t: t2, c, n: nn }); f(o); return chigaiDan(o, M); };
  const G = '売上の現金と、レジの現金の動きが合いません。', N = '受け取りのカード・QRと、入金の売上が合いません。', mita = (o) => [o.gNg?.naze ?? null, o.nNg?.naze ?? null, o.chigai.length, o.zure.length];
  assert.deepEqual(mita(d()), [null, null, 1, 1]);
  for (const f of [(o) => { o.g.genkin.uri++; }, (o) => { o.g.genkin.tsukau++; }, (o) => { o.t.kei++; }, (o) => { o.c.chigai.uri[0].yen++; }]) assert.deepEqual(mita(d(f)), [G, null, 0, 1]);
  for (const f of [(o) => { o.n.kei.uri++; }, (o) => { o.n.zure.ato++; }, (o) => { o.u.uke.find((v) => v.kata === 'qr').yen++; }]) assert.deepEqual(mita(d(f)), [null, N, 1, 0]);
  assert.deepEqual(mita(d((o) => { o.gDame = { ok: false, naze: 'だめ' }; })), ['だめ', null, 0, 1]);
  assert.deepEqual(mita(d((o) => { o.n = { ok: false, naze: '読めない' }; })), [null, '読めない', 1, 0]);
  // 紙まで：その節は見出しと断りの字だけ（数は出ない）
  const s = shimeteNai(q.st, M, NOW), ji = (f) => { const o = structuredClone({ u, g, t: t2, s, c, n: nn }); f(o); const r = uriageKumu(q.st, M, o, haba, false); assert.ok(r.ok); kasanari(r.mai); return r.mai.flatMap((l) => l.filter((v) => v.ji).map((v) => v.ji)); };
  let l = ji((o) => { o.g.genkin.uri++; }); assert.ok(l.join('').includes(G) && !l.join('').includes(N) && !l.includes('あるはずの額') && !l.includes('現金の売上の違い') && l.includes('カード・QRの売上の違い'));
  l = ji((o) => { o.n.kei.uri++; }); assert.ok(l.join('').includes(N) && !l.join('').includes(G) && !l.includes('入金された額') && !l.includes('カード・QRの売上の違い') && l.includes('あるはずの額') && l.includes('現金の売上の違い'));
});
t('読めない節の違いの表は出ない。ほかの節の違いは出る', () => {
  const q = eMonth(); settei(q, false, 'w5'); q.uru('2027-03-31', 1000); q.uru('2027-03-30', 20000, 'card'); const moto = q.st, f = (g) => { const st = structuredClone(moto); g(st); return hyou({ st }); };
  assert.deepEqual(Object.keys(f((s) => { s.shime[0].kazoe = -1; })), ['k']); assert.deepEqual(Object.keys(f((s) => { s.nyukin = [{}]; })), ['g']);
  assert.deepEqual(hyou({ st: base() }), {});
});
console.log(`売上報告書の違い ${n}/${all}`);
if (!all) process.exitCode = 1;
