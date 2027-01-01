// 売上表の紙（定め＝docs/uriage-hyou.md）。正解は手計算。紙に置かれた字を所で読み直して比べる。乱数の店は uriageran.test.mjs
import assert from 'node:assert/strict';
import { uriageHyou, narabeH, hyouKazu, hyouAu } from '../js/uriagehyou.js';
import { tsukiMatome } from '../js/regi.js';
import { hiNin } from '../js/hitokazu.js';
import { hibou } from '../js/hibou.js';
import { workOf, addDays } from '../js/ops.js';
import { mise } from './uriage-mise.mjs';
import { haba, kasanari, yomiHyou as yomu } from './uriage-ransu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const M = '2027-03', NOW = '2027-06-10', KARA = ['', '', '', '', '', '定休日'];
const kami = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = uriageHyou(q.st, m, now, haba, false); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); kasanari(r.mai); return r.mai; };
const hi = (h, d) => { const g = h.hi.find((r) => r[0].startsWith(d + '（')); return g && [...g].slice(1); };
const ireru = (q, f) => { q.st = structuredClone(q.st); f(q.st); };

t('31日の月：列の名と順、0は「0」、合計は上の行の和、日曜だけ赤い', () => {
  const q = mise(); q.uru('2027-03-01', 1000); q.uru('2027-03-01', 2500, 'card'); q.uru('2027-03-28', 700, 'point'); q.uru('2027-03-31', 12000, 'qr'); const h = yomu(kami(q));
  assert.deepEqual(h.atama, ['日付', '人数', '現金', 'カード', 'QR決済', 'ポイント', '売上']); assert.equal(h.hi.length, 31); assert.equal(h.maru, '¥16,200'); assert.equal(h.tsuki, 'x　2027年3月');
  assert.deepEqual([...h.hi[0]], ['3/1（月）', '2', '1,000', '2,500', '0', '0', '3,500']); assert.deepEqual(hi(h, '3/3'), ['0', '0', '0', '0', '0', '0']); assert.deepEqual(hi(h, '3/28'), ['1', '0', '0', '0', '700', '700']); assert.deepEqual(hi(h, '3/31'), ['1', '0', '0', '12,000', '0', '12,000']);
  assert.deepEqual(h.kei, ['合計', '4', '1,000', '2,500', '12,000', '700', '16,200']);
  const aka = h.hi.flatMap((r) => r.os).filter((o) => o.iro === '9A3B2C'); assert.deepEqual(aka.map((o) => o.ji), Array(4).fill('（日）')); assert.deepEqual(h.hi.filter((r) => r.os.some((o) => o.iro === '9A3B2C')).map((r) => r[0]), ['3/7（日）', '3/14（日）', '3/21（日）', '3/28（日）']);
  for (const r of h.hi) for (const o of r.os) assert.equal(!!o.futo, o.x === 730 && o.ji !== '定休日', r[0] + o.ji);
});
t('定休日：会計の無い定休日だけ。会計が在る日・返金だけの日・出勤を入れて開けた日は数の行。定休日でない全員休みは0の行', () => {
  const q = mise(), id = q.uru('2027-03-01', 9000, 'card'); q.uru('2027-03-09', 500); q.kaesu('2027-03-16', id, 3000, 'card');
  ireru(q, (st) => { st.shifts['2027-03-23|a'] = { s: 600, e: 900 }; st.shifts['2027-03-24|a'] = { off: true }; }); const h = yomu(kami(q));
  assert.deepEqual(hi(h, '3/2'), KARA); assert.deepEqual(hi(h, '3/30'), KARA); assert.deepEqual(hi(h, '3/9'), ['1', '500', '0', '0', '0', '500']); assert.deepEqual(hi(h, '3/16'), ['0', '0', '−3,000', '0', '0', '−3,000']);
  for (const d of ['3/23', '3/24']) assert.deepEqual(hi(h, d), ['0', '0', '0', '0', '0', '0'], d);
  assert.deepEqual(h.kei, ['合計', '2', '500', '6,000', '0', '0', '6,500']);
  // 定休日の曜日の日は、画面の棒の「休」と同じ
  const bo = hibou(tsukiMatome(q.st, '2027-03-01', '2027-03-31').hi, '2027-03-01', '2027-03-31', (d) => q.st.staff.every((s) => !workOf(q.st, d, s.id))).hi.filter((g) => [2, 9, 16, 23, 30].includes(+g.d.slice(8)));
  assert.deepEqual(bo.map((g) => g.ji === '休'), ['3/2', '3/9', '3/16', '3/23', '3/30'].map((d) => hi(h, d)[5] === '定休日'));
  ireru(q, (st) => { st.staff.push({ id: 'b', name: '馬場', start: 600, end: 1200, offDow: [] }); st.shifts['2027-03-30|b'] = { s: 600, e: 900 }; }); assert.deepEqual(hi(yomu(kami(q)), '3/30'), ['0', '0', '0', '0', '0', '0'], '1人でも出ていれば定休日でない');
  ireru(q, (st) => { st.staff[1].del = true; }); assert.deepEqual(hi(yomu(kami(q)), '3/30'), KARA, 'やめた人の出勤は見ない');
});
t('返金：返した日に引く店・会計の日に引く店。返した払い方から引く。人数は減らない', () => {
  for (const [moto, f5, f20, kei] of [['kaeshita', ['1', '0', '10,000', '0', '0', '10,000'], ['0', '−3,000', '0', '0', '0', '−3,000'], ['1', '−3,000', '10,000', '0', '0', '7,000']], ['moto', ['1', '−3,000', '10,000', '0', '0', '7,000'], ['0', '0', '0', '0', '0', '0'], ['1', '−3,000', '10,000', '0', '0', '7,000']]]) {
    const q = mise(moto), id = q.uru('2027-03-05', 10000, 'card'); q.kaesu('2027-03-20', id, 3000, 'genkin'); const h = yomu(kami(q)); assert.deepEqual(hi(h, '3/5'), f5, moto); assert.deepEqual(hi(h, '3/20'), f20, moto); assert.deepEqual(h.kei.slice(1), kei, moto);
  }
  const q = mise(), id = q.uru('2027-02-20', 10000); q.kaesu('2027-03-05', id, 3000); const h = yomu(kami(q)); assert.equal(h.maru, '−¥3,000'); assert.deepEqual(h.kei, ['合計', '0', '−3,000', '0', '0', '0', '−3,000']); assert.deepEqual(hi(yomu(kami(q, '2027-02')), '2/20'), ['1', '10,000', '0', '0', '0', '10,000']);
});
t('人数：同じ人の2回は1人・名前なしは1件1人・予約に後で付けた名前も同じ人・0円の会計も1人。2つの払い方', () => {
  const q = mise(); for (const y of [100, 200, 300, 400, 500]) q.uru('2027-03-03', y);
  const g = { name: 's', qty: 1, kbn: 'sejutsu', staffId: 'a' }; q.op('finishSale', { id: 'zero', bookingId: null, custId: null, staffId: 'a', lines: [{ ...g, src: 'fee', price: 700 }, { ...g, src: 'disc', price: -700 }], pays: { genkin: 0, card: 0, qr: 0, point: 0 }, azukari: null, shown: 0, today: '2027-03-03' }); q.uru('2027-03-04', 50);
  ireru(q, (st) => { const s = st.sales; st.bookings.push({ id: 'b1', date: '2027-03-03', custId: 'c1', src: 'TEL', status: 'kita' }); s[0].custId = s[1].custId = 'c1'; s[2].bookingId = 'b1'; s[6].custId = 'c1'; Object.assign(s[4].pays, { genkin: 200, card: 300 }); if (s[4].azukari !== null) s[4].azukari = 200; });
  const h = yomu(kami(q)); assert.deepEqual(hi(h, '3/3'), ['4', '1,200', '300', '0', '0', '1,500']); assert.deepEqual(hi(h, '3/4'), ['1', '50', '0', '0', '0', '50']); assert.equal(h.kei[1], '5', '合計は行の和');
});
t('月の途中は今日まで。今日より後でも会計が在る日は出す。うるう2月・30日の月・月の1日', () => {
  const f = (d, m, now) => { const q = mise(); q.uru(d, 500); const h = yomu(kami(q, m, now)); assert.equal(h.kei[6], '500'); return [h.hi.length, h.hi.at(-1)[0], h.tsuki]; };
  assert.deepEqual(f('2027-03-10', M, '2027-03-15'), [15, '3/15（月）', 'x　2027年3月（15日まで）']); assert.deepEqual(f('2027-03-20', M, '2027-03-15'), [16, '3/20（土）', 'x　2027年3月（15日まで）']); assert.deepEqual(f('2027-03-01', M, '2027-03-01'), [1, '3/1（月）', 'x　2027年3月（1日まで）']);
  assert.deepEqual(f('2028-02-29', '2028-02', '2028-03-05'), [29, '2/29（火）', 'x　2028年2月']); assert.deepEqual(f('2027-04-30', '2027-04', '2027-04-30'), [30, '4/30（金）', 'x　2027年4月']);
});
t('会計も返金も無い月・断り・隣の月は混ざらない', () => {
  const q = mise(); q.uru('2027-02-28', 100); q.uru('2027-04-01', 200); assert.deepEqual(yomu(kami(q)), { maru: '¥0', tsuki: 'x　2027年3月', kara: true });
  const msg = (st, m, now) => { const r = uriageHyou(st, m, now, haba, false); assert.equal(r.ok, false); return r.msg; };
  assert.equal(msg(q.st, '2027-07', NOW), '先の月の売上表は出せません。'); assert.equal(msg(q.st, '2027-13', NOW), '月を確かめてください。'); assert.equal(msg(q.st, M, 'x'), '今日の日付を読めません。');
  const k = structuredClone(q.st); k.sales[0].total = 'x'; assert.equal(msg(k, M, NOW), '読めない会計があります。');
  const p = mise(), id = p.uru('2027-03-05', 1000); p.kaesu('2027-03-06', id, 100); const h = structuredClone(p.st); h.sales[0].henkin[0].gyo[0].yen = 'x'; assert.equal(msg(h, M, NOW), '読めない返金があります。');
  assert.throws(() => uriageHyou(q.st, M, NOW, haba)); // 練習中かの渡し忘れ
});
t('店名30字・31日でも1枚に入る。大きい額は縮め、入らなければ作らない。練習の印', () => {
  const q = mise(); q.uru('2027-03-31', 500, 'card'); ireru(q, (st) => { st.shop.name = '店'.repeat(30); }); assert.equal(yomu(kami(q)).hi.length, 31);
  const d = { ...hyouKazu(q.st, M, NOW), mise: 'x' }, oki = (v) => { const u = structuredClone(d); u.kei.kata.point = v; const r = narabeH(u, haba, false); kasanari(r.mai); return r.mai[0].find((o) => o.x === 616.7 && o.futo); };
  assert.equal(oki(999999).size, 12.5); assert.ok(oki(-99999999).size < 12.5); assert.throws(() => oki(99999999999), /欄に入らない/);
  assert.ok(uriageHyou(q.st, M, NOW, haba, true).mai[0].some((o) => o.ji === '練習'));
});
t('門：1つでも合わなければ出さない', () => {
  const kata = () => ({ genkin: 300, card: 200, qr: 100, point: 50 }), D = '2027-03-03', E = '2027-03-04', moto = () => [{ [D]: { count: 2, total: 650, kata: kata() }, [E]: { count: 0, total: 0, kata: { genkin: -10, card: 10, qr: 0, point: 0 } } }, { [D]: 2 }, { total: 650, count: 2, kata: { ...kata(), genkin: 290, card: 210 } }, { total: 650, count: 2, kata: { genkin: { yen: 290 }, card: { yen: 210 }, qr: { yen: 100 }, point: { yen: 50 } } }];
  assert.equal(hyouAu(...moto()), true);
  const kowasu = { 日の払い方の和: (a) => { a[0][D].total++; }, 人数が0: (a) => { a[1][D] = 0; }, 人数が無い: (a) => { delete a[1][D]; }, 人数が会計より多い: (a) => { a[1][D] = 3; }, 返金だけの日に人数: (a) => { a[1][E] = 1; }, 行の無い日に人数: (a) => { a[1]['2027-03-05'] = 1; }, 内訳が無い: (a) => { a[3].kata = null; }, 売上: (a) => { a[3].total++; }, 件数: (a) => { a[3].count++; }, ...Object.fromEntries(['genkin', 'card', 'qr', 'point'].map((k) => [k, (a) => { a[3].kata[k].yen++; }])) };
  for (const [na, f] of Object.entries(kowasu)) { const a = moto(); f(a); assert.equal(hyouAu(...a), false, na); }
});
t('会計1万件・月500件の店でも500ms まで', () => {
  const q = mise(); q.uru('2027-03-01', 1000); const s = q.st.sales[0]; ireru(q, (st) => { st.sales = Array.from({ length: 10000 }, (_, i) => ({ ...structuredClone(s), id: 'k' + i, date: addDays('2025-08-15', Math.floor(i / 16.5)) })); });
  let hayai = Infinity; for (let i = 0; i < 3; i++) { const a = performance.now(); uriageHyou(q.st, M, NOW, haba, false); hayai = Math.min(hayai, performance.now() - a); } assert.ok(hayai < 500, hayai + 'ms'); assert.ok(Object.keys(hiNin(q.st, '2027-03-01', '2027-03-31')).length === 31);
});
console.log(`uriagehyou ${n}/${all}`); if (!all || n !== all) process.exitCode = 1;
