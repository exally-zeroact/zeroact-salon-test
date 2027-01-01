// カード・QRの入金の画面（定め＝docs/gekkei-d2a.md・絵27）。期待値は絵と紙の字をそのまま置く
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { makeNyugamen, nyukinTsuki } from '../js/nyugamen.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-04-10';
const base = () => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
const run = (st, op, a) => { const r = apply(st, op, { today: KYOU, now: 900, ...a }); assert.ok(r.ok, op + '：' + r.msg); return r.state; };
const uru = (l) => l.reduce((st, [today, kata, yen], i) => run(st, 'finishSale', { id: 'u' + i, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { [kata]: yen }, azukari: null, shown: yen, today }), base());
const ire = (st, id, kata, kara, made, uri, yen, date, o) => run(st, 'nyukinIre', { id, kata, kara, made, uri, yen, date, mita: uri, ...o });
const settei = (st, matome, card, qr = card) => run(st, 'saveNyukin', { matome, card, qr });
// 画面を字にする：見出し・釦（押せない物は×）・4つの数・題・行
const miru = (st, m = '2027-03', today = KYOU) => {
  const mae = JSON.stringify(st), esc = (s) => String(s), html = makeNyugamen({ S: () => st, today: () => today, esc, yen: (v) => (v < 0 ? '−' : '') + '¥' + Math.abs(v).toLocaleString('ja-JP'), btn: (j, a, o) => `<button data-a="${a}" ${Object.entries(o).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>${j}</button>`, top: (a, b, c) => `<div class="${c}"><h2>${a}</h2>${b}</div>` }).view({ m });
  assert.equal(JSON.stringify(st), mae); assert.ok(!/undefined|null|NaN/.test(html), html);
  const ji = (s) => s.replace(/<small>/g, ' ').replace(/<[^>]*>/g, ''), l = (re, s = html) => [...s.matchAll(re)].map((x) => x[1]);
  return { html, btn: [...html.matchAll(/<button([^>]*)>([^<]*)/g)].filter(([, a]) => !/nkutsu|nknao|nkzen|nkmodo/.test(a)).map(([, a, j]) => j + (/disabled/.test(a) ? '×' : '→' + a.match(/data-[mv]="([^"]*)/)[1])), ue: l(/<div><p class="mut">[^<]*<\/p><b>([^<]*)/g), chigau: ji(html).includes('集計の売上とは、期間と返金の日の数え方が違います。'), dai: l(/<h3>([^<]*)/g)[0],
    gyo: l(/<tr role="row">(.*?)<\/tr>/g).slice(1).map((r) => l(/<t[hd][^>]*>(.*?)<\/t[hd]>/g, r).map(ji).join(' | ')), err: l(/<p class="err">([^<]*)/g)[0] };
};
const e27 = () => ire(ire(uru([['2027-03-10', 'card', 566500], ['2027-03-11', 'qr', 333300], ['2027-03-20', 'card', 730800], ['2027-03-21', 'qr', 365000]]), 'n1', 'card', '2027-03-01', '2027-03-15', 566500, 549505, '2027-03-31'), 'n2', 'qr', '2027-03-01', '2027-03-15', 333300, 326634, '2027-03-31');
const mise = () => uru([['2027-02-28', 'card', 10000], ['2027-03-02', 'card', 20000], ['2027-03-02', 'qr', 5000], ['2027-03-04', 'qr', 3000], ['2027-03-05', 'card', 40000]]);
const NASHI = 'この月に終わる期間に、カードとQRの売上はありません。', OWARU = '3月に終わる期間の分', URI = '3月の売上の分';

t('1 絵27の字のとおり。今日が終わりの日なら「3月31日まで」と、昨日までの分の釦', () => {
  const r = miru(e27()), S = ['カード | 3月1日〜15日 | ¥566,500 | −¥16,995 | ¥549,505 | 3月31日 | ✓ 済み直す', 'QR決済 | 3月1日〜15日 | ¥333,300 | −¥6,666 | ¥326,634 | 3月31日 | ✓ 済み直す'];
  const M = (j) => [`カード | 3月16日〜31日 | ¥730,800 | まだ | まだ | まだ | ${j}`, `QR決済 | 3月16日〜31日 | ¥365,000 | まだ | まだ | まだ | ${j}`];
  assert.deepEqual([r.ue, r.chigau, r.dai, r.gyo], [['¥1,995,600', '−¥23,661', '¥876,139', '¥1,095,800'], false, URI, [...S, ...M('全入金入金を打つ')]]);
  assert.deepEqual(miru(e27(), '2027-03', '2027-03-31').gyo, [...S, ...M('3月31日まで入金を打つ')]); assert.deepEqual(miru(e27(), '2027-03', '2027-04-01').gyo, [...S, ...M('全入金入金を打つ')]);
});
t('2 まとめて・6回：題は嘘を言わない', () => {
  const s = settei(mise(), true, 'a6'), r = miru(s); assert.deepEqual([r.dai, r.chigau, r.gyo], [OWARU, true, ['カード・QR決済 | 2月28日〜3月4日 | ¥38,000 | まだ | まだ | まだ | 全入金入金を打つ', 'カード・QR決済 | 3月5日〜9日 | ¥40,000 | まだ | まだ | まだ | 全入金入金を打つ']]);
  const f = miru(s, '2027-02'); assert.deepEqual([f.dai, f.chigau, f.gyo, f.html.replace(/<[^>]*>/g, '').includes(NASHI), f.ue], ['2月に終わる期間の分', true, [], true, ['¥0', '¥0', '¥0', '¥0']]);
  const k = settei(uru([['2027-03-10', 'card', 30000], ['2027-03-31', 'card', 50000]]), true, 'a6'), a = miru(k), b = miru(k, '2027-04');
  assert.deepEqual([a.dai, a.chigau, a.gyo], [OWARU, true, ['カード・QR決済 | 3月10日〜14日 | ¥30,000 | まだ | まだ | まだ | 全入金入金を打つ']]); assert.deepEqual([b.dai, b.gyo], ['4月に終わる期間の分', ['カード・QR決済 | 3月31日〜4月4日 | ¥50,000 | まだ | まだ | まだ | 全入金入金を打つ']]);
});
t('2b 額が集計と同じでも、前の月から始まる行が在れば「終わる期間」', () => {
  const r = miru(settei(uru([['2027-03-02', 'card', 20000]]), true, 'a6')); assert.deepEqual([r.chigau, r.dai, r.gyo.length], [false, OWARU, 1]); assert.equal(miru(uru([])).dai, OWARU);
  const k = miru(settei(uru([['2027-03-02', 'card', 20000], ['2027-03-05', 'card', 40000]]), true, 'a6')); assert.deepEqual([k.chigau, k.dai, k.gyo.length], [false, OWARU, 2]); // 前の月から始まる行と、月の中の行が混ざる
});
t('3 一部だけ済み：残り', () => {
  const r = miru(ire(uru([['2027-03-02', 'card', 20000], ['2027-03-04', 'qr', 8000], ['2027-03-05', 'card', 40000]]), 'n1', 'card', '2027-03-01', '2027-03-04', 20000, 19000, '2027-04-09'));
  assert.deepEqual(r.gyo, ['カード | 3月1日〜4日 | ¥20,000 | −¥1,000 | ¥19,000 | 4月9日 | ✓ 済み直す', 'カード 残り | 3月5日〜15日 | ¥40,000 | まだ | まだ | まだ | 全入金入金を打つ', 'QR決済 | 3月1日〜15日 | ¥8,000 | まだ | まだ | まだ | 全入金入金を打つ']);
});
t('4 負の額・入った額が多い・手数料0・1日だけ・年が違う入金日', () => {
  const s = ire(uru([['2027-03-05', 'card', 40000]]), 'n1', 'card', '2027-03-01', '2027-03-07', 40000, 39000, '2027-04-09'), u = s.sales[0];
  const r = miru(run(s, 'henkinSuru', { id: u.id, kazu: henkinKazu(u), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 10000 }], kata: 'card', tanmatsu: true, shown: 10000, today: '2027-03-10' }));
  assert.deepEqual([r.ue[3], r.gyo[1]], ['−¥10,000', 'カード 残り | 3月8日〜15日 | −¥10,000 | まだ | まだ | まだ | ']);
  const v = uru([['2027-03-05', 'card', 40000]]), a = ['n1', 'card', '2027-03-05', '2027-03-05', 40000];
  const o = miru(ire(v, ...a, 40500, '2027-04-09', { mitometa: ['通帳に入った額 ¥40,500 は、売上 ¥40,000 より多いです。'] })); assert.deepEqual([o.ue[1], o.gyo], ['+¥500', ['カード | 3月5日 | ¥40,000 | +¥500 | ¥40,500 | 4月9日 | ✓ 済み直す']]);
  assert.deepEqual(miru(ire(v, ...a, 40000, '2027-04-09')).ue, ['¥40,000', '¥0', '¥40,000', '¥0']);
  const d = run(uru([['2027-12-20', 'card', 5000]]), 'nyukinIre', { id: 'n1', kata: 'card', kara: '2027-12-16', made: '2027-12-31', uri: 5000, yen: 4900, date: '2028-01-05', mita: 5000, today: '2028-01-06' });
  assert.equal(miru(d, '2027-12', '2028-01-06').gyo[0], 'カード | 12月16日〜31日 | ¥5,000 | −¥100 | ¥4,900 | 2028年1月5日 | ✓ 済み直す');
});
t('5 読めない時は文と釦1つだけ。訳が設定の時だけ「設定を開く」。月は送れる', () => {
  const KI = '入金の記録を読めません。', SE = '入金の期間の設定を読めません。選び直してください。', kowasu = (...k) => (s) => { if (k.includes('ki')) s.nyukin = null; if (k.includes('se')) s.shop.nyukin = null; if (k.includes('kai')) s.sales[0].pays = null; };
  for (const [f, j, b = 'もう一度読む→2027-03'] of [[kowasu('ki', 'se'), KI], [kowasu('se', 'kai'), SE, '設定を開く→set/shop'], [kowasu('ki', 'se', 'kai'), KI], [(s) => { s.nyukin = null; }, '入金の記録を読めません。'], [kowasu('se'), SE, '設定を開く→set/shop'], [(s) => { s.sales[0].pays = null; }, '読めない会計があります。'], [(s) => { s.sales[3].henkin = 5; }, '読めない返金があります。']]) {
    const s = mise(); f(s); const r = miru(s); assert.deepEqual([r.err, r.ue, r.dai, r.gyo, r.btn], [j, [], undefined, [], ['‹→2027-02', '2027年3月→2027-04', '›→2027-04', b]]); assert.ok(!r.html.includes('¥'));
  }
});
t('6 締め日を変えた後の表（定め＝docs/gekkei-d2e.md 1〜6）', () => {
  const YON = ['¥1,995,600', '−¥23,661', '¥876,139', '¥1,095,800'], sumi = (k) => (k ? 'QR決済 | 3月1日〜15日 | ¥333,300 | −¥6,666 | ¥326,634 | 3月31日 | ✓ 済み直す' : 'カード | 3月1日〜15日 | ¥566,500 | −¥16,995 | ¥549,505 | 3月31日 | ✓ 済み直す'), mada = (k, y) => `${k} | 3月16日〜31日 | ${y} | まだ | まだ | まだ | 全入金入金を打つ`;
  const HAJIME = [sumi(0), sumi(1), mada('カード', '¥730,800'), mada('QR決済', '¥365,000')], m = settei(e27(), true, '2');
  assert.deepEqual([miru(e27()).ue, miru(e27()).gyo], [YON, HAJIME]);
  const r = miru(settei(e27(), false, '1')); assert.deepEqual([r.ue, r.gyo], [YON, [sumi(0), mada('カード 残り', '¥730,800'), sumi(1), mada('QR決済 残り', '¥365,000')]]);
  assert.deepEqual([miru(m).ue, miru(m).gyo], [YON, [sumi(0), sumi(1), mada('カード・QR決済', '¥1,095,800')]]);
  assert.deepEqual(miru(settei(m, false, '2')).gyo, HAJIME);
  const a = settei(uru([['2027-03-31', 'card', 10000]]), false, 'a3'); assert.deepEqual([miru(a).gyo, miru(a).ue[0], miru(a, '2027-04').gyo], [[], '¥0', ['カード | 3月31日〜4月9日 | ¥10,000 | まだ | まだ | まだ | 全入金入金を打つ']]);
  const D31 = '2027-03-31', w = settei(uru([['2027-03-29', 'card', 80000], ['2027-03-30', 'card', 100000]]), false, 'w6'), q = miru(w, '2027-03', D31);
  assert.deepEqual([q.gyo, q.ue.map((x) => x === '¥0' || x === '−¥0'), q.html.replace(/<[^>]*>/g, '').includes(NASHI)], [[], [true, true, true, true], true]);
  const s = miru(w, '2027-04', '2027-04-01'); assert.deepEqual([s.gyo.length, s.gyo[0].split(' | ').slice(0, 3), s.ue[0]], [1, ['カード', '3月28日〜4月3日', '¥180,000'], '¥180,000']);
});
// ここから d2b1（合わない行の案内・定め＝docs/gekkei-d2b1.md）。文は字で持つ
const NAO = '済みの入金と売上が合いません。その入金の期間か売上を直す・取り消す、または次の期間と合わせて打ってください。', HEN = '次の期間と合わせて打ってください。';
const naosu = (st, i, pays) => { const s = st.sales.find((v) => v.id === 'u' + i); return run(st, 'naosu', { id: s.id, kazu: 0, mai: 0, hitoId: 'a', wake: 'oshi', staffId: 'a', pays: { genkin: 0, card: 0, qr: 0, point: 0, ...pays }, azukari: pays.genkin || null, shown: s.total, lines: s.lines.map((l, ban) => ({ ban, qty: l.qty, price: l.price, staffId: l.staffId })) }); };
// 案内の段 [すぐ上の行の支払いと期間と売上, 文と相手…, 釦…]
const annai = (st, m, today = KYOU) => { const h = miru(st, m, today).html, ji = (s) => s.replace(/<[^>]*>/g, ''), r = [...h.matchAll(/<tr role="row"( class="nkan")?>(.*?)<\/tr>/g)]; return r.flatMap((v, i) => (v[1] ? [[[...r[i - 1][2].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].slice(0, 3).map((x) => ji(x[1])).join(' '), ...[...v[2].matchAll(/<p>(.*?)<\/p>/g)].map((x) => ji(x[1])), ...[...v[2].matchAll(/data-m="([^"]*)">([^<]*)/g)].map((x) => x[2] + '→' + x[1])]] : [])); };
const AWA = 'この入金に入れた売上に、合わない分が在ります。', KONO = AWA + 'この表のまだの行に出ています。';
const D = '2027-04-09', F27 = '2027-02-27', F28 = '2027-02-28';
t('d2b1-1 月をまたぐ相手：2月の行の下に案内と3月への釦。戻すと消える', () => {
  const a = ire(uru([[F28, 'card', 38000]]), 'n1', 'cardqr', F28, '2027-03-04', 38000, 37000, D), b = naosu(a, 0, { genkin: 10000, card: 28000 });
  assert.deepEqual(annai(a, '2027-02'), []); assert.deepEqual(annai(b, '2027-02'), [['カード残り済みの期間の分も 2月16日〜28日 −¥10,000', NAO, '済みの入金：カード・QR決済 2月28日〜3月4日', '3月の表を見る→2027-03']]);
  assert.deepEqual(annai(a, '2027-03'), []); assert.deepEqual(annai(b, '2027-03'), [['カード・QR決済 2月28日〜3月4日 ¥38,000', AWA + '2月の表に出ています。', '2月の表を見る→2027-02']]); // ここから下の済みの行は d2b2
});
t('d2b1-2 同じ月の相手は釦なし。合っている行に案内なし', () => {
  const s = ire(uru([['2027-03-10', 'card', 50000], ['2027-03-16', 'card', 8000]]), 'n1', 'card', '2027-03-01', '2027-03-15', 58000, 57000, D, { mita: 50000, mitometa: ['売上 ¥58,000 は、この期間のまだの売上 ¥50,000 より多いです。'] });
  assert.deepEqual(annai(s, '2027-03'), [['カード 3月1日〜15日 ¥58,000', KONO], ['カード残り済みの期間の分も 3月1日〜15日 −¥8,000', NAO, '済みの入金：カード 3月1日〜15日']]); assert.equal(miru(s).html.match(/data-m/g).length, 3);
});
const kaeshi = (l) => { const s = uru(l), v = ire(s, 'n1', 'card', '2027-03-01', '2027-03-15', 20000, 19000, D), u = v.sales[0]; return run(v, 'henkinSuru', { id: u.id, kazu: henkinKazu(u), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5000 }], kata: 'card', tanmatsu: true, shown: 5000, today: '2027-03-20' }); };
t('d2b1-3・5 返金だけ＝henkin の文だけ。両方の訳＝2段落と相手', () => {
  assert.deepEqual(annai(kaeshi([['2027-03-02', 'card', 20000]]), '2027-03'), [['カード 3月16日〜31日 −¥5,000', HEN]]);
  const s = naosu(ire(kaeshi([['2027-03-02', 'card', 20000], ['2027-03-16', 'card', 1000]]), 'n2', 'card', '2027-03-16', '2027-03-16', 1000, 900, D), 1, { genkin: 1000 });
  assert.deepEqual(annai(s, '2027-03'), [['カード 3月16日 ¥1,000', KONO], ['カード残り済みの期間の分も 3月16日〜31日 −¥6,000', NAO, HEN, '済みの入金：カード 3月16日']]);
});
t('d2b1-4 和が正でも案内', () => {
  const s = naosu(ire(uru([['2027-03-02', 'card', 20000], ['2027-03-10', 'card', 40000]]), 'n1', 'card', '2027-03-01', '2027-03-09', 20000, 19000, D), 0, { genkin: 20000 });
  assert.deepEqual(annai(s, '2027-03'), [['カード 3月1日〜9日 ¥20,000', KONO], ['カード残り済みの期間の分も 3月1日〜15日 ¥20,000', NAO, '済みの入金：カード 3月1日〜9日']]);
});
const nen = () => naosu(ire(uru([['2026-12-31', 'card', 9000]]), 'n1', 'cardqr', '2026-12-31', '2027-01-04', 9000, 8900, '2027-01-05'), 0, { genkin: 5000, card: 4000 });
t('d2b1-6 年またぎは年を付ける。今月より先の月へは釦を出さない', () => {
  assert.deepEqual(annai(nen(), '2026-12'), [['カード残り済みの期間の分も 12月16日〜31日 −¥5,000', NAO, '済みの入金：カード・QR決済 2026年12月31日〜2027年1月4日', '2027年1月の表を見る→2027-01']]);
  assert.equal(annai(nen(), '2026-12', '2026-12-31')[0].length, 3);
  assert.deepEqual(annai(nen(), '2027-01'), [['カード・QR決済 12月31日〜1月4日 ¥9,000', AWA + '2026年12月の表に出ています。', '2026年12月の表を見る→2026-12']]);
});
t('d2b1-7 相手が複数', () => {
  const s = [[2, 'n1', 'card', F28], [1, 'n2', 'qr', F28], [0, 'n3', 'card', F27]].reduce((v, [i, id, k, d]) => ire(v, id, k, d, d, v.sales[i].total, 900, D), uru([[F27, 'card', 5000], [F28, 'qr', 7000], [F28, 'card', 6000]]));
  const g = [[0, 5000], [1, 7000], [2, 6000]].reduce((v, [i, y]) => naosu(v, i, { genkin: y }), s);
  assert.deepEqual(annai(g, '2027-02'), [['カード残り済みの期間の分も 2月16日〜28日 −¥11,000', NAO, '済みの入金：カード 2月28日', '済みの入金：カード 2月27日'], ['QR決済残り済みの期間の分も 2月16日〜28日 −¥7,000', NAO, '済みの入金：QR決済 2月28日'], ['カード 2月27日 ¥5,000', KONO], ['カード 2月28日 ¥6,000', KONO], ['QR決済 2月28日 ¥7,000', KONO]]);
  const w = ire(ire(uru([[F27, 'card', 5000], [F28, 'card', 6000]]), 'n1', 'cardqr', F27, '2027-03-04', 5000, 4900, D, { mita: 11000 }), 'n2', 'cardqr', F28, '2027-03-05', 6000, 5900, D);
  assert.deepEqual(annai(naosu(naosu(w, 0, { genkin: 5000 }), 1, { genkin: 6000 }), '2027-02'), [['カード残り済みの期間の分も 2月16日〜28日 −¥11,000', NAO, '済みの入金：カード・QR決済 2月27日〜3月4日', '済みの入金：カード・QR決済 2月28日〜3月5日', '3月の表を見る→2027-03', '3月の表を見る→2027-03']]);
});
// ここから d2b2（済みの行の案内・定め＝docs/gekkei-d2b2.md の期待値の番号）
const doyou = (d, a, z, date) => naosu(ire(settei(uru([[d, 'card', 9000]]), true, 'w6'), 'n1', 'cardqr', a, z, 9000, 8900, date), 0, { genkin: 9000 });
t('d2b2-3・3b 先の月は「○月になると」で釦なし。その月に入れば釦', () => {
  const s = doyou('2027-03-28', '2027-03-28', '2027-03-29', '2027-03-30'), G = 'カード・QR決済 3月28日〜29日 ¥9,000';
  assert.deepEqual(annai(s, '2027-03', '2027-03-30'), [[G, AWA + '4月になると、4月の表に出ます。']]); assert.deepEqual(annai(s, '2027-03', '2027-04-01'), [[G, AWA + '4月の表に出ています。', '4月の表を見る→2027-04']]);
  assert.deepEqual(annai(s, '2027-04', '2027-04-01'), [['カード・QR決済残り済みの期間の分も 3月28日〜4月3日 −¥9,000', NAO, '済みの入金：カード・QR決済 3月28日〜29日', '3月の表を見る→2027-03']]);
  assert.deepEqual(annai(doyou('2026-12-27', '2026-12-27', '2026-12-29', '2026-12-30'), '2026-12', '2026-12-30'), [['カード・QR決済 12月27日〜29日 ¥9,000', AWA + '2027年1月になると、2027年1月の表に出ます。']]);
});
t('d2b2-3c・3d 正しい記録にも付く。離れた月は年つき', () => {
  const s = ire(ire(uru([['2027-03-15', 'card', 50000]]), 'n1', 'card', '2027-03-01', '2027-03-15', 50000, 49000, D), 'n2', 'card', '2027-03-15', '2027-03-15', 8000, 7900, D, { mita: 0, mitometa: ['売上 ¥8,000 は、この期間のまだの売上 ¥0 より多いです。'] });
  assert.deepEqual(annai(s, '2027-03'), [['カード 3月1日〜15日 ¥50,000', KONO], ['カード残り済みの期間の分も 3月1日〜15日 −¥8,000', NAO, '済みの入金：カード 3月1日〜15日', '済みの入金：カード 3月15日'], ['カード 3月15日 ¥8,000', KONO]]);
  const v = naosu(ire(uru([['2026-12-29', 'card', 9000], ['2027-03-31', 'card', 1000]]), 'n1', 'card', '2026-12-29', '2027-03-31', 10000, 9900, D), 0, { genkin: 9000 });
  assert.deepEqual(annai(v, '2027-03'), [['カード 12月29日〜3月31日 ¥10,000', AWA + '2026年12月の表に出ています。', '2026年12月の表を見る→2026-12']]);
});
// ここから v2a（まだの行に見せる期間・定め＝docs/gekkei-d2v2a.md の期待値の番号）
const M = (d) => '2027-03-' + String(d).padStart(2, '0'), iremita = (st, id, kata, a, b, uri, mita = uri) => ire(st, id, kata, M(a), M(b), uri, uri, D, { mita });
const mada = (st) => miru(st).gyo.filter((g) => !g.endsWith('✓ 済み直す')).map((g) => g.split(' | ').slice(0, 3).join(' | ')), an = (st) => annai(st, '2027-03').map((v) => v.slice(1, 2));
const C = (d, y) => [M(d), 'card', y], Q = (d, y) => [M(d), 'qr', y], kae = (st, i, yen, d) => { const u = st.sales.find((v) => v.id === 'u' + i); return run(st, 'henkinSuru', { id: u.id, kazu: henkinKazu(u), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen }], kata: 'card', tanmatsu: true, shown: yen, today: M(d) }); };
const tasu = (st, d, k, y, id) => run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '施術', price: y, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { [k]: y }, azukari: null, shown: y, today: M(d) });
const v1 = () => iremita(uru([C(2, 20000), C(10, 5000)]), 'n1', 'card', 1, 4, 20000);
t('v2a-1・7・8 済んだ日を外す。取り消すと戻る。後から売上が入ると外さない', () => {
  assert.deepEqual(mada(v1()), ['カード 残り | 3月5日〜15日 | ¥5,000']);
  assert.deepEqual(mada(run(v1(), 'nyukinYame', { id: 'n1' })), ['カード | 3月1日〜15日 | ¥25,000']);
  assert.deepEqual(mada(tasu(v1(), 3, 'card', 400, 'a')), ['カード 残り 済みの期間の分も | 3月1日〜15日 | ¥5,400']);
});
t('v2a-2〜4 一部だけ・真ん中・終わりの側', () => {
  assert.deepEqual(mada(iremita(uru([C(2, 20000), C(10, 5000)]), 'n1', 'card', 1, 15, 20000, 25000)), ['カード 残り 済みの期間の分も | 3月1日〜15日 | ¥5,000']);
  assert.deepEqual(mada(iremita(uru([C(2, 1000), C(6, 2000), C(12, 3000)]), 'n1', 'card', 5, 8, 2000)), ['カード 残り 済みの期間を除く | 3月1日〜15日 | ¥4,000']);
  assert.deepEqual(mada(iremita(uru([C(2, 1000), C(14, 2000)]), 'n1', 'card', 14, 20, 2000)), ['カード 残り | 3月1日〜13日 | ¥1,000']);
});
t('v2a-5・6 相手が2本・まとめて打つ店でQRが残る', () => {
  assert.deepEqual(mada(iremita(iremita(uru([C(2, 1000), C(14, 2000), C(18, 500)]), 'n1', 'card', 1, 4, 1000), 'n2', 'card', 16, 20, 500)), ['カード 残り | 3月5日〜15日 | ¥2,000']);
  assert.deepEqual(mada(iremita(settei(uru([C(2, 1000), Q(2, 700), C(10, 300)]), true, '2'), 'n1', 'card', 1, 4, 1000)), ['カード・QR決済 残り 済みの期間の分も | 3月1日〜15日 | ¥1,000']);
});
t('v2a-10・11 負の行でも同じ決まり。案内は変わらない', () => {
  const a = kae(iremita(uru([C(5, 40000)]), 'n1', 'card', 1, 7, 40000), 0, 10000, 10), b = kae(iremita(uru([C(2, 1000), C(6, 5000)]), 'n1', 'card', 5, 8, 5000), 1, 4000, 12);
  assert.deepEqual([mada(a), an(a)], [['カード 残り | 3月8日〜15日 | −¥10,000'], [[HEN]]]); assert.deepEqual([mada(b), an(b)], [['カード 残り 済みの期間を除く | 3月1日〜15日 | −¥3,000'], [[HEN]]]);
});
t('v2a-12・13 「残り」が無くても、済みと重なれば字を出す', () => {
  assert.deepEqual(mada(iremita(uru([C(2, 1000), C(12, 3000), Q(6, 500)]), 'n1', 'cardqr', 5, 8, 500)), ['カード 済みの期間を除く | 3月1日〜15日 | ¥4,000']);
  assert.deepEqual(mada(tasu(iremita(uru([C(2, 1000), C(18, 500)]), 'n1', 'card', 14, 20, 500), 14, 'card', 300, 'a')), ['カード 済みの期間の分も | 3月1日〜15日 | ¥1,300']);
});
t('v2a-14 一部だけ入った相手の日は外さない', () => {
  assert.deepEqual(mada(iremita(iremita(uru([C(1, 100), C(3, 1000), C(6, 2000), C(12, 50)]), 'n1', 'card', 3, 6, 2000, 3000), 'n2', 'card', 1, 4, 100)), ['カード 残り 済みの期間の分も | 3月3日〜15日 | ¥1,050']);
});
t('d2b1-8 合っている表には段を出さない', () => { for (const s of [e27(), mise(), settei(mise(), true, 'a6')]) assert.ok(!miru(s).html.includes('nkan')); });
t('v2b-1〜4 上の手数料：まだの行だけの月は「まだ」。済みが1本でも在る・行が無い月は額', () => {
  const ue = (s) => miru(s).ue; assert.deepEqual(ue(uru([['2027-03-20', 'card', 5000]])), ['¥5,000', 'まだ', '¥0', '¥5,000']);
  assert.equal(ue(e27())[1], '−¥23,661'); assert.equal(ue(iremita(uru([['2027-03-02', 'card', 700]]), 'n1', 'card', 1, 15, 700))[1], '¥0'); assert.equal(ue(base())[1], '¥0');
});
t('ポイント（定め＝docs/uriage-h3b1.md）：行は同じ形、売上が無い字は期間の全部の日が「後で入金」の月だけ', () => {
  const P = (st, kime, ...ato) => ({ ...structuredClone(st), pointNyukin: { kime, ato } }), J = '2027-01-01', G = '2027-05-10', s = uru([['2027-03-10', 'point', 700], ['2027-03-11', 'card', 900]]);
  assert.deepEqual(miru(P(s, '1', [J, true])).gyo, ['カード | 3月1日〜15日 | ¥900 | まだ | まだ | まだ | 全入金入金を打つ', 'ポイント | 3月1日〜31日 | ¥700 | まだ | まだ | まだ | 全入金入金を打つ']);
  const SHIN = 'この月に終わる期間に、カードとQRとポイントの売上はありません。', ji = (st, m = '2027-04') => { const h = miru(st, m, G).html.replace(/<[^>]*>/g, ''); assert.notEqual(h.includes(NASHI), h.includes(SHIN)); return h.includes(SHIN); };
  const ten = uru([['2027-04-10', 'point', 700]]), nai = base();
  assert.ok(!ji(P(ten, '1', ['2027-04-15', true]))); assert.ok(!ji(P(ten, '1', [J, true], ['2027-04-05', false])));
  const c = P(nai, '1', ['2027-04-01', true]); assert.deepEqual(['2027-02', '2027-03', '2027-04', '2027-05'].map((m) => ji(c, m)), [false, false, true, true]);
  for (const [ato, v] of [[[[J, true], ['2027-04-30', false]], false], [[[J, true], ['2027-05-01', false]], true], [[['2027-04-02', true]], false], [[[J, true], ['2027-04-10', false], ['2027-04-11', true]], false], [[[J, true], ['2027-02-01', false], ['2027-04-01', true]], true]]) assert.equal(ji(P(nai, '1', ...ato)), v, JSON.stringify(ato));
  // 日曜締めの4月＝3/29〜4/25
  assert.deepEqual(['2027-03-29', '2027-03-30'].map((d) => ji(P(nai, 'w0', [d, true]))), [true, false]); assert.ok(ji(P(nai, 'w0', [J, true], ['2027-04-26', false])));
  for (const st of [nai, P(nai, '1')]) assert.equal(miru(st, '2027-04', G).html, miru(nai, '2027-04', G).html); assert.ok(!ji(nai));
  // 月に2つの期間（15日・月末）＝後の期間の中で戻しても、全部の日ではない
  assert.deepEqual(['2027-04-20', '2027-05-01'].map((d) => ji(P(nai, '2', [J, true], [d, false]))), [false, true]);
});
t('入金を打つ時の支払いの釦（定め＝docs/uriage-h3b1.md の2）：ポイントは、設定が1度でも在る店か、記録か今の支払いがポイントの時だけ', () => {
  const M3 = ['カード', 'QR決済', 'カード・QR決済'], M4 = [...M3, 'ポイント'], J = '2027-01-01';
  const sg = (pointNyukin, moto = 'card', ima = 'card') => {
    const d = { kata: ima, kara: '2027-03-01', made: '2027-03-31', uri: '¥700', yen: '', date: KYOU }, m = { kata: moto, kara: d.kara, made: d.made, mita: 700 }, st = { ...base(), ...(pointNyukin === undefined ? {} : { pointNyukin }) };
    let deta; const P = { k: 'nyuuchi', d, m, hiraki: true, mitome: [] }; makeNyugamen({ S: () => st, P: () => P, today: () => KYOU, esc: String, yen: String, btn: () => '', sg: (l) => { deta = l.map(([, na]) => na); return ''; }, fl: (l, h) => h, inp: () => '', kane: () => '', ashi: (h) => h, top: () => '', R: () => ({}), kaneji: String }).kado(); return deta;
  };
  assert.deepEqual(sg(undefined), M3); assert.deepEqual(sg({ kime: '1', ato: [] }), M3); assert.deepEqual(sg({ kime: 'x', ato: [] }), M3); // 読めない設定でも止まらない
  assert.deepEqual(sg({ kime: '1', ato: [[J, true]] }), M4); assert.deepEqual(sg({ kime: '1', ato: [[J, true], ['2027-02-01', false]] }), M4); // お店のポイントに戻した後も、前の分を打てる
  assert.deepEqual(sg(undefined, 'point', 'card'), M4); assert.deepEqual(sg(undefined, 'card', 'point'), M4);
});
t('6 月の送りの端と、月の字の読み方', () => {
  assert.deepEqual(miru(base(), '2027-04').btn, ['‹→2027-03', '2027年4月×', '›×']); assert.deepEqual(miru(base(), '2000-01').btn, ['‹×', '2000年1月→2027-04', '›→2000-02']);
  for (const v of [undefined, '', '2027', '2027-03-05', '2027-05', '2027-13', '1999-12', '<b>']) assert.equal(nyukinTsuki(v, KYOU), '2027-04', String(v)); assert.equal(nyukinTsuki('2027-03', KYOU), '2027-03');
});
// 表の下の「後の月の表に出る分」（定め＝docs/gekkei-d2g.md）
const ATO = (st, m, today) => { const h = miru(st, m, today).html, i = h.indexOf('<div class="nkat">'); return i < 0 ? [] : [h.slice(0, i).endsWith('</table>') ? '表の下' : h.slice(0, i).replace(/<[^>]*>/g, '').endsWith(NASHI) ? '字の下' : '違う所', ...[...h.slice(i).matchAll(/<div><span class="mut">([^<]*)<\/span><span class="nkay">([^<]*)<\/span><\/div>/g)].map((x) => x[1] + ' ' + x[2]), (h.match(/class="nkat"/g)).length]; };
t('d2g 後の月の表に出る分：表の下か断りの字の下に1行。0なら出ない・年が違えば年つき・月ごとに並ぶ', () => {
  const D1 = [['2027-03-29', 'card', 80000], ['2027-03-30', 'card', 100000]], st = settei(uru(D1), false, 'w6', '1');
  assert.deepEqual([ATO(st, '2027-03', '2027-03-31'), ATO(st, '2027-03', '2027-04-05'), ATO(st, '2027-04', '2027-04-05'), ATO(uru(D1))], [['字の下', '4月の表に出る分 ¥180,000', 1], ['字の下', '4月の表に出る分 ¥180,000', 1], [], []]);
  assert.deepEqual(ATO(settei(uru([['2027-03-10', 'card', 5000], ...D1]), false, 'w6', '1')), ['表の下', '4月の表に出る分 ¥180,000', 1]);
  assert.deepEqual(ATO(settei(uru([['2027-12-31', 'card', 10000]]), false, 'a3', '1'), '2027-12', '2027-12-31'), ['字の下', '2028年1月の表に出る分 ¥10,000', 1]);
  const n = ire(settei(uru([...D1, ['2027-03-20', 'qr', 7000]]), false, 'w6', '1'), 'n1', 'qr', '2027-03-16', '2027-05-31', 7000, 6900, '2027-06-01', { today: '2027-06-01' });
  assert.deepEqual(ATO(n, '2027-03', '2027-06-01'), ['字の下', '4月の表に出る分 ¥180,000', '5月の表に出る分 ¥7,000', 1]);
});
t('未記入の入金：手数料と入金日は「―」、上の数は分かる分と件数（定め＝docs/zennyukin.md）', () => {
  const S = uru([['2027-03-10', 'card', 50000]]), Z = (s, yen) => ire(s, 'z1', 'card', '2027-03-01', '2027-03-15', yen, yen, KYOU, { zen: true }), sho = (s) => [...miru(s).html.matchAll(/<\/b><small>(.*?)<\/small><\/div>/g)].map((v) => v[1].replace(/<[^>]*>/g, ''));
  const a = Z(S, 50000); assert.deepEqual(miru(a).ue, ['¥50,000', '―', '¥50,000', '¥0']); assert.deepEqual(sho(a), ['うち通帳未記入 ¥50,000']);
  assert.deepEqual(miru(a).gyo, ['カード | 3月1日〜15日 | ¥50,000 | ― | ¥50,000 通帳は未記入 | ― | ✓ 全入金直す']);
  const b = Z(ire(S, 'f', 'card', '2027-03-01', '2027-03-15', 20000, 19350, '2027-03-31', { mita: 50000 }), 30000);
  assert.deepEqual(miru(b).ue, ['¥50,000', '−¥650', '¥49,350', '¥0']); assert.deepEqual(sho(b), ['未記入 1件を除く', 'うち通帳未記入 ¥30,000']);
  assert.ok(!miru(e27()).html.includes('未記入'));
});
t('［全入金］は打てて案内の無い行だけ・額を持つ（定め＝docs/zennyukin-b.md）', () => {
  const Z = (st, m, d) => [...miru(st, m, d).html.matchAll(/data-a="nkzen" ([^>]*)/g)].map((v) => v[1]);
  assert.deepEqual(Z(e27()), ['data-k="card" data-f="2027-03-16" data-t="2027-03-31" data-y="730800"', 'data-k="qr" data-f="2027-03-16" data-t="2027-03-31" data-y="365000"']);
  assert.deepEqual(Z(e27(), '2027-03', '2027-03-31'), []); // 期間の途中
  const s = ire(uru([['2027-03-02', 'card', 5000], ['2027-03-03', 'card', 9000]]), 'n1', 'card', '2027-03-01', '2027-03-02', 6000, 6000, '2027-03-09', { mita: 5000, mitometa: ['売上 ¥6,000 は、この期間のまだの売上 ¥5,000 より多いです。'] });
  assert.equal(miru(s).html.includes('nkutsu'), true); assert.deepEqual(Z(s), []); // 済みと合わない行（案内が在る）
  assert.ok(!miru(e27()).html.includes('nkmodo'));
});
console.log(`入金の画面 ${n}/${all}`); if (n !== all || !all) process.exitCode = 1;
