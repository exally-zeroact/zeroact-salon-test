// 売上明細の紙（定め＝docs/urimeisai.md）。正解は手計算。紙に置かれた字を、横の線と所だけで読み直して比べる。幅は本物の字体
import assert from 'node:assert/strict';
import { uriageMeisai, narabeM, meisaiKazu, meisaiAu } from '../js/uriagemeisai.js';
import { uriageHyou } from '../js/uriagehyou.js';
import { habaTsukuru } from '../js/kamibuhin.js';
import { henkinKazu } from '../js/regi.js';
import { apply, addDays } from '../js/ops.js';
import { mise } from './uriage-mise.mjs';
import { yomiHyou } from './uriage-ransu.mjs';
import { A } from './yomimodosu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const M = '2027-03', NOW = '2027-06-10', haba = habaTsukuru(A), Z = { genkin: 0, card: 0, qr: 0, point: 0 };
const MIGI = [540.9, 597.4, 659.1, 730], HIDARI = [133.3, 209.4, 402.3, 440.7], KARA = ['', '', '', ''];
const hashi = (o) => { const w = haba(o.ji, o.size, o.futo); return o.yose === 'r' ? [o.x - w, o.x] : o.yose === 'c' ? [o.x - w / 2, o.x + w / 2] : [o.x, o.x + w]; };
// 重なり0・紙の外0（下は1072、ページの番号だけその下）。段の間は17で、字の枠は18.75＝枠だけ1.75重なる（字の高さは12.5）
const kasanari = (mai) => { for (const l of mai) { const js = l.filter((o) => o.ji !== undefined && !o.suke).map((o) => [...hashi(o), o.y, o.y + o.taka, o.ji]).sort((a, b) => a[2] - b[2]); js.forEach(([a, b, y, z, s], i) => { assert.ok(a >= 63.99 && b <= 730.01, '横の外：' + s); if (!/ページ$/.test(s)) assert.ok(z <= 1072, '下の外：' + s); for (let k = i + 1; k < js.length && js[k][2] < z - 1.8; k++) assert.ok(js[k][0] >= b - 0.01 || js[k][1] <= a + 0.01, `重なり：${s}｜${js[k][4]}`); }); for (const o of l) if (o.h) assert.ok(o.y + o.h <= 1072.01, '線が下の外'); } };
// 1枚＝{ atama, gyo:[{ hi, kyaku, menu, tan, pay, gaku, os, ue, shita }], kei }
const yomu = (mai) => mai.map((l) => {
  const sen = l.filter((o) => o.h === 1).map((o) => o.y).sort((a, b) => a - b), ji = l.filter((o) => o.ji !== undefined && !o.suke && !/ページ$/.test(o.ji)), kukan = (a, b) => ji.filter((o) => o.y >= a - 0.1 && o.y < b - 0.1).sort((a, b) => a.y - b.y || a.x - b.x);
  const yoko = (os) => { const g = { hi: '', kyaku: [], menu: [], tan: [], pay: [], gaku: [...KARA], os }; for (const o of os) { if (o.yose === 'r') { const i = MIGI.indexOf(o.x); assert.ok(i >= 0 && !g.gaku[i], '列の外：' + o.ji); g.gaku[i] = o.ji; } else { const i = HIDARI.indexOf(o.x); if (i < 0) { assert.ok(o.x < 133.3, '列の外：' + o.ji); g.hi += o.ji; } else g[['kyaku', 'menu', 'tan', 'pay'][i]].push(o.ji); } } return g; };
  const [ue, atama, ...gyo] = sen, r = { ue: kukan(0, ue).map((o) => o.ji), atama: atama === undefined ? null : kukan(ue, atama).map((o) => o.ji), gyo: [], kei: null }; let mae = atama;
  for (const y of gyo) { r.gyo.push({ ...yoko(kukan(mae, y)), ue: mae + 1, shita: y + 1 }); mae = y; }
  const ato = kukan(mae ?? ue, 2000); if (ato.length) r.kei = mae === undefined ? ato.map((o) => o.ji) : yoko(ato); return r;
});
const kami = (q, m = M, now = NOW) => { const mae = JSON.stringify(q.st), r = uriageMeisai(q.st, m, now, haba, false); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); kasanari(r.mai); return yomu(r.mai); };
const hitotsu = (q, ...a) => { const k = kami(q, ...a); assert.equal(k.length, 1); return k[0]; };
const nuki = (g) => [g.hi, g.kyaku.join('|'), g.menu.join('|'), g.tan.join('|'), g.pay.join('|'), ...g.gaku];
const ireru = (q, f) => { q.st = structuredClone(q.st); f(q.st); };
let no = 0;
const se = (name, price, staffId = 'a') => ({ src: 'fee', name, price, qty: 1, kbn: 'sejutsu', staffId }), sho = (name, price, staffId = 'a') => ({ ...se(name, price, staffId), kbn: 'shohin' }), hiku = (name, yen, kbn = 'sejutsu') => ({ src: 'disc', name, price: -yen, qty: 1, kbn });
const uru = (q, today, now, lines, pays, custId = null, staffId = 'a') => q.op('finishSale', { id: 'm' + ++no, bookingId: null, custId, staffId, lines, pays: { ...Z, ...pays }, azukari: pays.genkin || null, shown: Object.values(pays).reduce((a, b) => a + b, 0), today, now });
const tana = (hi) => { const q = mise(hi); ireru(q, (st) => { st.staff.push({ id: 'b', name: '長谷川', start: 600, end: 1200, offDow: [] }, { id: 'c', name: '水野', start: 600, end: 1200, offDow: [] }); st.customers.push({ id: 'k1', name: '佐々木 遥' }, { id: 'k2', name: '桜井 千晶' }); st.menus.push({ id: 'oil', name: 'オイル', price: 1650, kbn: 'shohin', min: 0 }); }); return q; };
const kaesu = (q, today, id, ban, yen, kata, now = 700) => { const s = q.st.sales.find((x) => x.id === id); q.op('henkinSuru', { id, kazu: henkinKazu(s), nao: 0, wake: 'gaku', gyo: [{ ban, yen }], kata, tanmatsu: kata !== 'genkin', shown: yen, today, now }); };

t('絵13の行：列の名と順・日付は日の初めだけ・0は空・時刻の順・日曜だけ赤い・合計は太字', () => {
  const q = tana(); uru(q, '2027-03-28', 720, [se('カット＋カラー', 13200), hiku('値引き', 1100)], { card: 11600, point: 500 }, 'k2'); uru(q, '2027-03-28', 660, [se('カット', 5500, 'c')], { card: 5500 }, 'k1', 'c'); uru(q, '2027-03-29', 600, [se('カット＋カラー', 13200), { src: 'menu', menuId: 'oil', qty: 2, staffId: 'a' }], { qr: 16500 }); uru(q, '2027-03-29', 660, [se('カット', 5500)], { genkin: 5500 }, 'k1');
  const h = hitotsu(q); assert.deepEqual(h.ue, ['売上明細', 'x　2027年3月']); assert.deepEqual(h.atama, ['日付', 'お客さま', 'メニュー', '担当', '支払い', 'ポイント', '商品', '値引き', '金額']);
  assert.deepEqual(h.gyo.map(nuki), [['3/28（日）', '佐々木 遥', 'カット', '水野', 'カード', '', '', '', '5,500'], ['', '桜井 千晶', 'カット＋カラー', '青木', 'カード', '500', '', '−1,100', '12,100'], ['3/29（月）', '名前なし', 'カット＋カラー、オイル×2', '青木', 'QR決済', '', '3,300', '', '16,500'], ['', '佐々木 遥', 'カット', '青木', '現金', '', '', '', '5,500']]);
  assert.deepEqual(nuki(h.kei), ['合計', '4人', '', '', '', '500', '3,300', '−1,100', '39,600']); assert.ok(h.kei.os.every((o) => o.futo)); assert.ok(h.gyo.every((g) => g.os.every((o) => !o.futo && o.size === 12.5)));
  assert.deepEqual(h.gyo.flatMap((g) => g.os).filter((o) => o.iro === '9A3B2C').map((o) => o.ji), ['（日）']); assert.ok(h.gyo.every((g) => Math.abs(g.shita - g.ue - 26) < 0.01)); assert.ok(Math.abs(h.gyo[0].ue - 118.3) < 0.01);
});
t('払い方2つ・担当2人は1つ1段、同じ人は1回。3文字の担当は1段。ポイントだけ・0円は支払いが空', () => {
  const q = tana(); uru(q, '2027-03-01', 600, [se('カット', 5000), se('パーマ', 6000, 'b'), se('カラー', 100)], { genkin: 1100, card: 5000, qr: 4000, point: 1000 }); uru(q, '2027-03-01', 610, [se('カット', 700, 'b')], { point: 700 }, null, 'b'); uru(q, '2027-03-01', 620, [se('カット', 700), hiku('お詫び', 700)], {});
  const h = hitotsu(q); assert.deepEqual(h.gyo.map(nuki), [['3/1（月）', '名前なし', 'カット、パーマ、カラー', '青木|長谷川', '現金|カード|QR決済', '1,000', '', '', '11,100'], ['', '名前なし', 'カット', '長谷川', '', '700', '', '', '700'], ['', '名前なし', 'カット', '青木', '', '', '', '−700', '0']]);
  assert.ok(Math.abs(h.gyo[0].shita - h.gyo[0].ue - 60) < 0.01, '3段＝26＋17×2'); assert.ok(Math.abs(h.gyo[1].shita - h.gyo[1].ue - 26) < 0.01); assert.deepEqual(nuki(h.kei), ['合計', '3人', '', '', '', '1,700', '', '−700', '11,800']);
});
t('名が無い・空白だけ・字でない：客は「名前なし」、担当とメニューは「—」。後で予約に付けた名は出さない', () => {
  const q = tana(); for (let i = 0; i < 5; i++) uru(q, '2027-03-01', 600 + i, [se('カット', 1000)], { genkin: 1000 }, 'k1');
  ireru(q, (st) => { const s = st.sales; delete s[0].custName; s[0].custName = undefined; s[1].custName = '　 '; s[2].custName = 5; s[3].custName = null; s[3].bookingId = 'b9'; st.bookings.push({ id: 'b9', date: '2027-03-01', custId: 'k2', src: 'TEL', status: 'kita' }); delete s[0].lines[0].staffName; s[1].lines[0].staffName = ' '; s[2].lines[0].staffName = 7; s[0].lines[0].name = ''; s[1].lines[0].name = '　'; });
  uru(q, '2027-03-01', 610, [se('カット', 1000), hiku('お詫び', 100)], { genkin: 900 }, 'k1'); ireru(q, (st) => { st.sales.at(-1).lines[0].name = ' '; });
  assert.deepEqual(hitotsu(q).gyo.map((g) => nuki(g).slice(1, 4)), [['名前なし', '—', '—'], ['名前なし', '—', '—'], ['名前なし', 'カット', '—'], ['名前なし', 'カット', '青木'], ['佐々木 遥', 'カット', '青木'], ['佐々木 遥', '—', '青木']]);
});
t('返金：引く日の設定・商品・ポイント・年またぎ・取り消し。会計の後に並ぶ。商品と値引きは空・担当も空', () => {
  for (const moto of ['kaeshita', 'moto']) {
    const q = tana(moto), id = uru(q, '2027-03-05', 700, [se('カット', 5000), sho('オイル', 3000)], { card: 7500, point: 500 }, 'k1'); uru(q, '2027-03-05', 800, [se('カラー', 2000)], { genkin: 2000 }); uru(q, '2027-03-20', 900, [se('カラー', 2000)], { genkin: 2000 });
    kaesu(q, '2027-03-20', id, 1, 3000, 'card', 650); kaesu(q, '2027-03-21', id, 0, 500, 'point', 600); const k = hitotsu(q), g = k.gyo.map(nuki), r1 = ['佐々木 遥', '返金（3/5の会計）', '', 'カード', '', '', '', '−3,000'], r2 = ['佐々木 遥', '返金（3/5の会計）', '', '', '−500', '', '', '−500'], a = ['3/5（金）', '佐々木 遥', 'カット、オイル', '青木', 'カード', '500', '3,000', '', '8,000'], b = ['', '名前なし', 'カラー', '青木', '現金', '', '', '', '2,000'], c = ['3/20（土）', ...b.slice(1)];
    assert.deepEqual(g, moto === 'moto' ? [a, b, ['', ...r1], ['', ...r2], c] : [a, b, c, ['', ...r1], ['3/21（日）', ...r2]], moto); assert.deepEqual(nuki(k.kei), ['合計', '3人', '', '', '', '', '3,000', '', '8,500']);
  }
  const q = tana(), id = uru(q, '2026-12-05', 700, [se('カット', 5000)], { genkin: 5000 }, 'k1'); kaesu(q, '2027-03-05', id, 0, 1000, 'genkin'); const k = hitotsu(q); assert.deepEqual(k.gyo.map(nuki), [['3/5（金）', '佐々木 遥', '返金（2026/12/5の会計）', '', '現金', '', '', '', '−1,000']]); assert.deepEqual(nuki(k.kei), ['合計', '0人', '', '', '', '', '', '', '−1,000']);
  const p = mise(), i2 = p.uru('2027-03-05', 1000); p.kaesu('2027-03-05', i2, 400); p.modoru('2027-03-05', i2); assert.deepEqual(hitotsu(p).gyo.map((g) => g.gaku[3]), ['1,000'], '取り消した返金は出さない');
});
t('同じ時刻は保存の順・先の日も出す・途中の月の字・隣の月は混ざらない・2桁の日付が名に重ならない', () => {
  const q = tana(); for (const x of ['い', 'ろ', 'は']) uru(q, '2027-03-03', 700, [se(x, 100)], { genkin: 100 }); uru(q, '2027-03-20', 700, [se('に', 100)], { genkin: 100 }); uru(q, '2027-02-28', 700, [se('ほ', 100)], { genkin: 100 }); uru(q, '2027-04-01', 700, [se('へ', 100)], { genkin: 100 });
  const h = hitotsu(q, M, '2027-03-10'); assert.deepEqual(h.gyo.map((g) => g.menu[0]), ['い', 'ろ', 'は', 'に']); assert.equal(h.ue[1], 'x　2027年3月（10日まで）');
  const p = tana(); for (const d of ['2025-12-31', '2025-12-28']) uru(p, d, 700, [se('カット', 100)], { genkin: 100 }, 'k1'); const g = hitotsu(p, '2025-12').gyo; assert.deepEqual(g.map((x) => x.hi), ['12/28（日）', '12/31（水）']); for (const x of g) { const o = x.os.filter((v) => v.x < 133); assert.ok(Math.max(...o.map((v) => hashi(v)[1])) <= 129.31); assert.ok(o[0].size < 12.5); }
});
t('会計も返金も無い月・断り・練習の印', () => {
  const q = mise(); q.uru('2027-02-28', 100); assert.deepEqual(kami(q), [{ ue: ['売上明細', 'x　2027年3月'], atama: null, gyo: [], kei: ['この月の会計はまだありません'] }]);
  const msg = (st, m, now) => { const r = uriageMeisai(st, m, now, haba, false); assert.equal(r.ok, false); return r.msg; };
  assert.equal(msg(q.st, '2027-07', NOW), '先の月の売上明細は出せません。'); assert.equal(msg(q.st, '2027-13', NOW), '月を確かめてください。'); assert.equal(msg(q.st, M, 'x'), '今日の日付を読めません。');
  const k = structuredClone(q.st); k.sales[0].total = 'x'; assert.equal(msg(k, M, NOW), '読めない会計があります。'); const p = mise(), id = p.uru('2027-03-05', 1000); p.kaesu('2027-03-06', id, 100); const h = structuredClone(p.st); h.sales[0].henkin[0].gyo[0].yen = 'x'; assert.equal(msg(h, M, NOW), '読めない返金があります。');
  assert.throws(() => uriageMeisai(q.st, M, NOW, haba)); assert.ok(uriageMeisai(p.st, M, NOW, haba, true).mai[0].some((o) => o.ji === '練習'));
});
const G = (o = {}) => ({ d: '2027-03-01', jun: [0, '', 0, 0, 0], kyaku: '佐々木 遥', menu: 'カット', tan: ['青木'], pay: ['QR決済'], point: 0, shohin: 0, nebiki: 0, total: 100, ...o }), D = (gyo, kei = {}, na = 'x') => ({ mise: na, tsuki: '2027年3月', gyo, kei: { nin: 1, count: 1, point: 0, shohin: 0, nebiki: 0, total: 100, ...kei } }), naraberu = (d) => { const r = narabeM(d, haba, false); kasanari(r.mai); return yomu(r.mai); };
t('大きい合計も本物の字体で入る（0.7まで縮める）。入らなければ作らない', () => {
  for (const [na, yen, size] of [['shohin', 1000000, 0.85], ['shohin', 10000000, 0.7], ['nebiki', -1000000, 0.85], ['nebiki', -10000000, 0.7], ['total', 100000000, 0.85]]) { const k = naraberu(D([G()], { point: 99999, [na]: yen }))[0].kei, o = k.os.find((x) => x.x === MIGI[['point', 'shohin', 'nebiki', 'total'].indexOf(na)]); assert.equal(o.ji, (yen < 0 ? '−' : '') + Math.abs(yen).toLocaleString('ja-JP')); assert.ok(Math.abs(o.size / 12.5 - size) < 0.051, na + yen + '＝' + o.size / 12.5); }
  naraberu(D([G({ point: 99999999 })])); naraberu(D([G({ point: 999999, shohin: 9999999, nebiki: -9999999, total: 99999999 })], { nin: 99999, point: 9999999, shohin: 99999999, nebiki: -99999999, total: 999999999 })); assert.throws(() => naraberu(D([G()], { shohin: 1e12 })), /欄に入らない/);
});
t('長い名とメニュー：「、」の後で先に切り、1品が長ければ字で切る。字は1つも抜けない', () => {
  const l = ['カット＋カラー＋トリートメント', 'ヘッドスパ（30分）', 'オイル×2', 'あ'.repeat(30), 'ブロー'], g = naraberu(D([G({ menu: l.join('、'), kyaku: '長'.repeat(20), tan: ['とても長い名の人'] })]))[0].gyo[0];
  assert.equal(g.menu.join(''), l.join('、')); assert.equal(g.kyaku.join(''), '長'.repeat(20)); assert.equal(g.tan.join(''), 'とても長い名の人'); assert.ok(g.menu[0].endsWith('、') && g.menu[1].startsWith('ヘッドスパ'), g.menu.join('|')); assert.ok(naraberu(D([G({ menu: 'い'.repeat(30) })]))[0].gyo[0].menu.every((v) => v), '空の段'); assert.ok(g.os.filter((o) => o.x === 209.4).every((o) => Math.abs(o.size - 10.625) < 0.01));
});
t('紙の境目：段1〜130の行を初め・途中・最後に。段の抜けと重なり0・合計の上に必ず行が在る・頭だけの紙0', () => {
  let kire = 0;
  for (const na of ['x', '店'.repeat(30)]) for (const mae of [0, 1, 20, 33, 34, 35, 36, 40]) for (const ato of [0, 1]) for (let dan = 1; dan <= 130; dan++) {
    const nagai = Array.from({ length: dan }, (_, i) => 'D' + i), r = narabeM(D([...Array.from({ length: mae }, () => G()), G({ pay: nagai, total: 777 }), ...Array.from({ length: ato }, () => G({ d: '2027-03-02' }))], {}, na), haba, false), k = yomu(r.mai), id = `店名${na.length} 前${mae} 後${ato} 段${dan}`;
    const shita = Math.max(...r.mai.flatMap((l) => l.filter((o) => !/ページ$/.test(o.ji ?? '')).map((o) => o.y + (o.h ?? o.taka)).filter((v) => v < 2000))); assert.ok(shita <= 1072.01, id + ' 下の外 ' + shita);
    assert.deepEqual(k.flatMap((p) => p.gyo.flatMap((g) => g.pay)).filter((v) => v[0] === 'D'), nagai, id); assert.ok(k.every((p) => p.gyo.length && p.atama.length === 9 && p.gyo[0].hi && p.gyo[0].kyaku[0]), id + ' 紙の頭'); assert.ok(k.every((p, i) => !!p.kei === (i === k.length - 1)), id + ' 合計'); assert.equal(k.flatMap((p) => p.gyo).filter((g) => g.gaku[3]).length, mae + 1 + ato, id + ' 額は1回');
    if (ato) k.forEach((p, i) => { const g = p.gyo.at(-1); if (k[i + 1] && !k[i + 1].gyo[0].gaku[3]) assert.ok(g.shita + 17 > 1071.9, id + ' 切った紙に空きが残る ' + g.shita); });
    if (k.flatMap((p) => p.gyo).length > mae + 1 + ato) { kire++; assert.ok(dan > 50, id + ' 短い行を切った'); }
  }
  assert.ok(kire > 1000, '切れた店 ' + kire);
});
t('50行×40字に近い会計と、8枚の月：ページの番号・どの紙にも列の名と日付', () => {
  const q = tana(); uru(q, '2027-03-01', 600, Array.from({ length: 50 }, (_, i) => se(String(i).padStart(2, '0') + 'あ'.repeat(28), 10)), { genkin: 500 }); const k = kami(q); assert.ok(k.length > 1); assert.equal(k.flatMap((p) => p.gyo.flatMap((g) => g.menu)).join(''), q.st.sales[0].lines.map((l) => l.name).join('、'));
  const p = naraberu(D(Array.from({ length: 275 }, (_, i) => G({ d: addDays('2027-03-01', Math.floor(i / 9)) })))); assert.equal(p.length, 8); assert.ok(p.every((x) => x.gyo[0].hi)); assert.equal(p.flatMap((x) => x.gyo).length, 275);
});
t('門：1つでも合わなければ出さない', () => {
  const q = tana(), id = uru(q, '2027-03-03', 600, [se('カット', 5000), sho('オイル', 3000), hiku('a', 100), hiku('b', 200, 'shohin')], { card: 7000, point: 700 }); kaesu(q, '2027-03-04', id, 1, 500, 'point'); const d = meisaiKazu(q.st, M, NOW); assert.ok(d.ok); assert.deepEqual(d.kei, { nin: 1, count: 1, point: 200, shohin: 3000, nebiki: -300, total: 7200 });
  const A3 = '2027-03-03', A4 = '2027-03-04', moto = () => structuredClone([d.gyo, { [A3]: { count: 1, total: 7700 }, [A4]: { count: 0, total: -500 } }, { [A3]: 1 }, d.kei, { total: 7200, count: 1, kata: { point: { yen: 200 } } }, [{ yen: 5000 }, { yen: 3000 }, { yen: -100 }, { yen: -200 }]]); assert.equal(meisaiAu(...moto()), true);
  const kowasu = { 日の売上: (a) => { a[1][A3].total++; }, 日の件数: (a) => { a[1][A3].count++; a[2][A3] = 1; }, 日が無い: (a) => { delete a[1][A4]; }, 余る日: (a) => { a[1]['2027-03-05'] = { count: 0, total: 0 }; }, 人数0: (a) => { a[2][A3] = 0; }, 人数が多い: (a) => { a[2][A3] = 2; }, 返金の日に人: (a) => { a[2][A4] = 1; }, 行の無い日に人: (a) => { a[2]['2027-03-06'] = 1; }, 内訳が無い: (a) => { a[4].kata = null; }, 売上: (a) => { a[4].total++; }, 件数: (a) => { a[4].count++; }, ポイント: (a) => { a[4].kata.point.yen++; }, 商品: (a) => { a[5][1].yen++; }, 値引き: (a) => { a[5][2].yen++; }, 商品の値引き: (a) => { a[5][3].yen++; } };
  for (const [na, f] of Object.entries(kowasu)) { const a = moto(); f(a); assert.equal(meisaiAu(...a), false, na); }
});
t('読む途中で数が変わっても、合わない紙は出さない', () => {
  const q = mise(); q.uru('2027-03-01', 1000, 'point'); const msg = new Set(); for (let i = 0; i < 80; i++) { const st = structuredClone(q.st); let yon = 0; Object.defineProperty(st.sales[0], 'total', { enumerable: true, get: () => (yon++ < i ? 1000 : 1001) }); let r; try { r = meisaiKazu(st, M, NOW); } catch { continue; } if (r.ok) assert.equal(r.kei.total, 1000); else msg.add(r.msg); }
  assert.ok(msg.has('数が合わないので、売上明細を出せません。'), [...msg].join());
});
t('乱数の店：紙の字の和＝会計から別に数え直した和、日ごとの和＝売上表の行。混ぜた物が全部出ている', () => {
  let sd = 20270301; const rnd = (k) => { sd = (sd * 48271) % 2147483647; return sd % k; }, deta = { 二行: 0, 商品: 0, 商品の追加料金: 0, 施術の値引き: 0, 商品の値引き: 0, 商品の返金: 0, ポイントの返金: 0, 名の在る: 0, 取り消し: 0, 月またぎ: 0 }, su = (s) => (s === '' ? 0 : +s.replace('−', '-').replaceAll(',', ''));
  for (let mi = 0; mi < 60; mi++) {
    const q = tana(rnd(2) ? 'moto' : 'kaeshita'); q.st.shop.waribiki = ['wakeru', 'tantou', 'mise'][rnd(3)]; let hi = '2027-02-20';
    for (let i = 0; i < 45; i++) {
      hi = addDays(hi, rnd(3)); const sales = q.st.sales;
      if (sales.length && !rnd(4)) { const s = sales[rnd(sales.length)], ban = rnd(s.lines.length), l = s.lines[ban], kata = ['genkin', 'card', 'qr', 'point'][rnd(4)], a = { id: s.id, kazu: henkinKazu(s), nao: 0, wake: 'gaku', gyo: [{ ban, yen: 1 + rnd(900) }], kata, tanmatsu: kata !== 'genkin', hitoId: 'a', today: hi, now: rnd(1440) }; a.shown = a.gyo[0].yen; const r = apply(q.st, 'henkinSuru', a); if (r.ok) { q.st = r.state; if (l.kbn === 'shohin') deta.商品の返金++; if (kata === 'point') deta.ポイントの返金++; if (s.date.slice(0, 7) !== hi.slice(0, 7)) deta.月またぎ++; } continue; }
      if (sales.length && !rnd(12)) { const s = sales.find((x) => x.henkin?.length === 1 && !x.henkin[0].torikeshi); if (s) { const r = apply(q.st, 'henkinYame', { id: s.id, ban: 0, kazu: henkinKazu(s), nao: 0, tanmatsu: true, itsu: 'ima', hitoId: 'a', today: hi, now: 700 }); if (r.ok) { q.st = r.state; deta.取り消し++; } } continue; }
      const sf = () => 'abc'[rnd(3)], l = [se('カット', 1000 + rnd(9000), sf())]; if (rnd(2)) { l.push(se('カラー', 1 + rnd(9000), sf())); deta.二行++; } if (!rnd(3)) { l.push({ src: 'menu', menuId: 'oil', qty: 1 + rnd(3), staffId: sf() }); deta.商品++; } if (!rnd(4)) { l.push(sho('包み', 1000 + rnd(500), sf())); deta.商品の追加料金++; }
      if (!rnd(4)) { l.push(hiku('a', 1 + rnd(900))); deta.施術の値引き++; } if (l.some((x) => x.kbn === 'shohin') && !rnd(2)) { l.push(hiku('b', 1 + rnd(900), 'shohin')); deta.商品の値引き++; }
      const kei = l.reduce((a, x) => a + (x.src === 'menu' ? 1650 : x.price) * x.qty, 0), p = rnd(3) ? 0 : rnd(Math.min(kei, 900)), c = rnd(2) ? rnd(kei - p) : 0, k = [null, 'k1', 'k2'][rnd(3)]; if (k) deta.名の在る++;
      uru(q, hi, rnd(1440), l, { point: p, card: c, [['genkin', 'qr'][rnd(2)]]: kei - p - c }, k, sf());
    }
    for (const m of ['2027-02', M, '2027-04']) {
      const k = kami(q, m), g = k.flatMap((x) => x.gyo), machi = [0, 0, 0, 0], ne = (d) => d.slice(0, 7) === m; let ken = 0;
      for (const s of q.st.sales) { if (ne(s.date)) { ken++; machi[0] += s.pays.point; for (const l of s.lines) { if (l.src === 'disc') machi[2] += l.price * l.qty; else if (l.kbn === 'shohin') machi[1] += l.price * l.qty; machi[3] += l.price * l.qty; } } for (const h of s.henkin ?? []) if (h.torikeshi === undefined && ne(h.hi === 'moto' ? s.date : h.date)) { const y = h.gyo.reduce((a, v) => a + v.yen, 0); ken++; machi[3] -= y; if (h.kata === 'point') machi[0] -= y; } }
      assert.equal(g.length, ken, m); if (!ken) continue; for (const i of [0, 1, 2, 3]) { assert.equal(g.reduce((a, x) => a + su(x.gaku[i]), 0), machi[i], `${mi} ${m} 列${i}`); assert.equal(su(k.at(-1).kei.gaku[i]), machi[i], `${mi} ${m} 合計${i}`); }
      const hibi = {}; let d = ''; for (const x of g) { d = x.hi || d; const v = (hibi[d] ??= [0, 0]); v[0] += su(x.gaku[0]); v[1] += su(x.gaku[3]); } const r = uriageHyou(q.st, m, NOW, haba, false); assert.ok(r.ok); const hy = yomiHyou(r.mai); for (const x of hy.hi) { if (x[6] === '定休日') assert.equal(hibi[x[0]], undefined); else assert.deepEqual(hibi[x[0]] ?? [0, 0], [su(x[5]), su(x[6])], x[0]); delete hibi[x[0]]; } assert.deepEqual(hibi, {}); assert.equal(k.at(-1).kei.kyaku[0], hy.kei[1] + '人');
    }
  }
  assert.ok(Object.values(deta).every((v) => v > 5), JSON.stringify(deta)); console.log(JSON.stringify(deta));
});
t('会計1万件・月1000件の店で、並べるまで500ms', () => {
  const q = tana(); uru(q, '2027-03-01', 600, [se('カット＋カラー', 1000)], { genkin: 1000 }, 'k1'); const s = q.st.sales[0]; ireru(q, (st) => { st.sales = Array.from({ length: 10000 }, (_, i) => ({ ...structuredClone(s), id: 'k' + i, date: addDays('2026-08-05', Math.floor(i / 33)) })); });
  let hayai = Infinity, mai; for (let i = 0; i < 3; i++) { const a = performance.now(); mai = uriageMeisai(q.st, M, NOW, haba, false).mai; hayai = Math.min(hayai, performance.now() - a); } assert.ok(mai.length > 25, mai.length); assert.ok(hayai < 500, hayai + 'ms'); console.log(`${mai.length}枚 ${Math.round(hayai)}ms`);
});
console.log(`uriagemeisai ${n}/${all}`); if (!all || n !== all) process.exitCode = 1;
