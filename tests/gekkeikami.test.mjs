// 月次の紙の並べ方（定め＝docs/gekkei-b3a1.md・gekkei-b3a2.md）。正解＝絵10を描いて測った位置（e10-ichi.json：字＝[字,x,真ん中のy,幅,大きさ,太字,色]・棒＝[x,y,w,h,色,角]）と手の数
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply } from '../js/ops.js';
import { hibou } from '../js/hibou.js';
import { createHash } from 'node:crypto';
import { gekkeiKami as kamiMoto, narabe as narabeMoto } from '../js/gekkeikami.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const E10 = JSON.parse(readFileSync(new URL('./e10-ichi.json', import.meta.url), 'utf8'));
const haba = (s, size) => [...s].reduce((w, c) => w + (c.charCodeAt(0) < 256 || c === '−' ? 0.56 : c.isWellFormed() ? 1 : 0.2), 0) * size; // 字体の代わり（半角0.56・全角1・割れた字0.2）
const naka = (o) => o.y + o.taka / 2;
// 1枚の紙：mono で受ける。2枚になったら落とす
const ichi = (r) => { if (!r.ok) return r; assert.equal(r.mai.length, 1); return { ok: true, mono: r.mai[0] }; }, narabe = (d, h) => ichi(narabeMoto(d, h, false)), gekkeiKami = (...a) => ichi(kamiMoto(...a, false));
const waku = (o, h = haba) => { const w = h(o.ji, o.size, o.futo), x = o.yose === 'r' ? o.x - w : o.yose === 'c' ? o.x - w / 2 : o.x; return [x, o.y, x + w, 2 * naka(o) - o.y]; };
const kasanari = (mono) => { const w = mono.filter((o) => o.ji && !o.suke).map((o) => [o.ji, waku(o)]), out = []; w.forEach(([p, a], i) => w.slice(i + 1).forEach(([q, b]) => { if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01) out.push(p + '×' + q); })); return out; };
const tadashii = (r) => { // どの紙でも守る事
  assert.ok(r.ok, r.msg); assert.deepEqual(kasanari(r.mono), []);
  for (const o of r.mono) {
    if (o.suke) continue;
    for (const v of Object.values(o)) assert.ok(v !== undefined && !(typeof v === 'number' && !Number.isFinite(v)) && !/NaN|undefined|null/.test(String(v)), JSON.stringify(o));
    const [a, b, c, d] = o.ji ? waku(o) : [o.x, o.y, o.x + o.w, o.y + o.h]; assert.ok(a >= 63.99 && c <= 730.01 && b >= 50 && d <= (o.ji?.endsWith(' ページ') ? 1100 : 1072), JSON.stringify(o));
  }
  return r.mono;
};
const jiL = (mono) => mono.filter((o) => o.ji).map((o) => o.ji), aru = (mono, s) => mono.find((o) => o.ji === s), hyou = (mono) => mono.filter((o) => o.h === 7), hiBou = (mono) => mono.filter((o) => o.ue);
// 絵10の数（日ごとは棒の高さから100円の位で戻した物）
const hiE10 = {}; for (const [x, , w, h] of E10.bou) if (w < 18) hiE10[`2027-03-${String(Math.round((x - 64) / 21.61) + 1).padStart(2, '0')}`] = { yen: Math.round(((h / 92) * 132000) / 100) * 100, count: 1 };
const G = (l) => l.map(([na, count, yen]) => ({ na, count, yen }));
const d10 = () => ({ mise: 'サンプルサロン', tsuki: '2027年3月', total: 2688400, migi: [['前の月から', '−3.4%'], ['お客さま', '275人'], ['1人あたり', '¥9,776'], ['営業した日', '26日']], hibou: hibou(hiE10, '2027-03-01', '2027-03-31', () => false), fuda: [
  { na: '担当ごと', chu: [], gyo: G([['青木', 106, 1002100], ['佐伯', 80, 808500], ['水野', 89, 877800]]) },
  { na: '予約の入口ごと', chu: [], gyo: G([['LINE', 85, 854700], ['ホットペッパー', 145, 1391500], ['電話・店頭', 45, 442200]]) },
  { na: 'メニューと商品', chu: [], gokei: 2688400, gyo: G([['カット＋カラー', 58, 765600], ['縮毛矯正', 28, 462000], ['カット＋パーマ', 27, 386100], ['カット', 65, 357500], ['カット＋トリートメント', 28, 246400], ['カラー', 31, 238700], ['ヘッドスパ', 38, 167200], ['商品', 24, 79200], ['値引き', 13, -14300]]) }] });
const mai = (o, l) => { const hi = structuredClone(hiE10); for (const [d, y] of l) hi[`2027-03-${d}`] = { yen: y, count: 0 }; return { ...o, hibou: hibou(hi, '2027-03-01', '2027-03-31', () => false) }; };

t('1 絵10の字が全部、同じ所・大きさ・太さ・色に在る', () => {
  const w10 = new Map(E10.ji.map((e) => [e[0] + '|' + e[4], e[3]])), h10 = (s, size) => w10.get(s + '|' + size) ?? haba(s, size), l = narabe(d10(), h10).mono.filter((o) => o.ji);
  assert.equal(l.length, E10.ji.length);
  for (const [s, x, y, , size, futo, iro] of E10.ji) assert.ok(l.some((o) => o.ji === s && o.size === size && o.futo === futo && o.iro === iro && Math.abs(naka(o) - y) <= 1.5 && Math.abs(waku(o, h10)[0] - x) <= 1.5), `${s} x${x} y${y}`);
});
t('1 絵10の棒が全部、同じ所・色・角に在る', () => {
  const l = narabe(d10(), haba).mono.filter((o) => o.ue || o.h === 7); assert.equal(l.length, E10.bou.length);
  for (const [x, y, w, h, iro, kado] of E10.bou) assert.ok(l.some((o) => [o.x - x, o.y - y, o.w - w, o.h - h].every((v) => Math.abs(v) <= 1.5) && o.iro === iro && (o.ue ? o.maru === 3 && kado === '3px 3px 0px 0px' : o.maru === 3.5 && kado === '4px')), `x${x} y${y} w${w} ${kado}`);
});
t('1 線と表の終わりは手の数', () => {
  const m = tadashii(narabe(d10(), haba)), sen = m.filter((o) => o.h === 1).map((o) => +(o.y + 1).toFixed(2));
  assert.deepEqual(sen, [180.3, 474.3, 504.3, 534.3, 617.3, 647.3, 677.3, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => +(730.3 + 30 * i).toFixed(2))]);
  assert.deepEqual(hyou(m).slice(0, 3).map((o) => +o.w.toFixed(1)), [306, 246.9, 268]); assert.equal(+hyou(m).at(-1).w.toFixed(1), 31.7); assert.equal(hyou(m).length, 14); assert.equal(+aru(m, '合計').y.toFixed(1), 1007.3);
});
t('2 一番高い日が1日・31日でも額の字が中に在る', () => { for (const d of ['01', '31']) { const m = tadashii(narabe(mai(d10(), [[d, 99999900]]), haba)); assert.ok(aru(m, '¥99,999,900')); assert.equal(hiBou(m).filter((o) => o.iro === '8C8374').length, 1); } });
t('3 返金の行：3日なら1行で下が18下がる・10日なら全部在って途中で切れない', () => {
  const m = tadashii(narabe(mai(d10(), [['02', -3000], ['09', -5000], ['16', -100]]), haba));
  assert.equal(aru(m, '売上より返金が多い日　2日 −¥3,000・9日 −¥5,000・16日 −¥100').y, 391.3); assert.equal(+aru(m, '担当ごと').y.toFixed(1), 437.3);
  const l = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'], m2 = tadashii(narabe(mai(d10(), l.map((d) => [d, -10000])), haba)), gyo = m2.filter((o) => o.ji && o.ji.includes('−¥10,000'));
  assert.deepEqual(gyo.flatMap((o) => o.ji.replace('売上より返金が多い日　', '').split('・')), l.map((d) => `${+d}日 −¥10,000`)); assert.equal(gyo.length, 2);
});
t('5 内訳が出せない札だけ断り・メニューなら合計も出さない', () => {
  const o = d10(); o.fuda[2].gyo = null; const m = tadashii(narabe(o, haba)); assert.equal(jiL(m).filter((s) => s === '内訳を出せませんでした').length, 1); assert.ok(!aru(m, '合計') && aru(m, '青木'));
  const p = d10(); p.fuda[0].gyo = null; const k = tadashii(narabe(p, haba)); assert.ok(aru(k, '合計') && !aru(k, '青木') && aru(k, 'LINE'));
});
// 書き換える前（eb60c26）の出力の指紋。1枚に入る月は1つも動かさない
const JUN = ['x', 'y', 'w', 'h', 'size', 'futo', 'iro', 'yose', 'maru', 'ue', 'ji'], yubi = (mono) => mono.length + ':' + createHash('sha256').update(JSON.stringify(mono.map((o) => JUN.map((k) => (typeof o[k] === 'number' ? +o[k].toFixed(3) : o[k] ?? null))))).digest('hex').slice(0, 16);
t('B1 1枚に入る月は、書き換える前と全部同じ', () => {
  const dan = d10(); dan.fuda[2].gyo = null;
  assert.deepEqual([d10(), mai(d10(), [['02', -3000], ['31', 99999900]]), dan, { ...d10(), hibou: { kara: true } }].map((d) => yubi(narabe(d, haba).mono)), ['182:506a1fc8f526b0b5', '183:76dcd0ac6b0ae5bd', '137:487ba96d3acd132d', '14:08874f0487ff3688']);
});
// 何枚でも：1枚ずつ守る事を見て、表の行（名前の所の字）を紙ごとに返す
const maiL = (d, renshu = false) => { const r = narabeMoto(d, haba, renshu); r.mai.forEach((mono) => tadashii({ ok: true, mono })); return r.mai; };
const menu = (k) => { const o = d10(); o.fuda[2].gyo = G(Array.from({ length: k }, (_, i) => ['足' + (i + 1), 1, 1000 - i])); o.fuda[2].gokei = o.fuda[2].gyo.reduce((n, g) => n + g.yen, 0); return o; };
const gyoL = (mono, re) => mono.filter((o) => o.ji && re.test(o.ji) && o.yose === 'l').map((o) => o.ji), mida = (mono) => mono.filter((o) => o.size === 14).map((o) => o.ji);
t('B2 40行は 11・29＋合計／42行は 11・30・1＋合計。どの行も1回ずつ', () => {
  for (const [k, kazuL] of [[10, [10]], [11, [10, 1]], [40, [11, 29]], [42, [11, 30, 1]]]) {
    const m = maiL(menu(k)); assert.deepEqual(m.map((p) => gyoL(p, /^足/).length), kazuL, k + '行'); assert.deepEqual(m.flatMap((p) => gyoL(p, /^足/)), Array.from({ length: k }, (_, i) => '足' + (i + 1)));
    assert.deepEqual(m.map((p) => gyoL(p, /^合計$/).length), kazuL.map((_, i) => +(i === kazuL.length - 1)));
    assert.deepEqual(m.slice(1).map(mida), kazuL.slice(1).map(() => ['メニューと商品（続き）'])); assert.deepEqual(m.map((p) => p.filter((o) => /ページ$/.test(o.ji ?? '')).map((o) => o.ji)), kazuL.map((_, i) => (kazuL.length > 1 ? [`${i + 1} / ${kazuL.length} ページ`] : [])));
  }
  const m = maiL(menu(40)), p = m[1], g = p.find((o) => o.ji === '合計'); assert.equal(p.find((o) => o.ji === '足12').y, 134.5); assert.equal(g.y - 7 + 34, 1034); assert.equal(p.find((o) => o.size === 14).y, 105);
  assert.deepEqual(m.map((q) => q.filter((o) => o.ji === '月次集計' || o.ji === 'サンプルサロン　2027年3月').length), [2, 2]);
  assert.equal(+p.find((o) => o.h === 7).w.toFixed(2), +((989 / 1000) * 306).toFixed(2)); // 棒の物差しは表全体の一番
});
t('B3 長い名前は縮めて、まだなら字の境で折る（消えた字0）', () => {
  const na = (s) => { const o = d10(); o.fuda[0].gyo[0].na = s; const m = maiL(o)[0], y = m.find((q) => q.ji === '106件').y - 4.5, l = m.filter((q) => q.ji && q.x === 64 && q.yose === 'l' && naka(q) > y && naka(q) < m.find((r) => r.ji === '佐伯').y); return { l, m, y }; };
  const a = na('あ'.repeat(13)); assert.deepEqual([a.l.length, a.l[0].size], [1, 11.25]); assert.ok(Math.abs(naka(a.l[0]) - (a.y + 13.875)) < 0.01);
  assert.deepEqual(na('あ'.repeat(14)).l.map((o) => o.size), [10.625]); assert.deepEqual(na('あ'.repeat(15)).l.map((o) => [o.ji.length, o.size]), [[14, 10.625], [1, 10.625]]);
  const n40 = Array.from({ length: 40 }, (_, i) => String.fromCharCode(0x3042 + i)).join(''), b = na(n40); assert.deepEqual(b.l.map((o) => o.ji.length), [14, 14, 12]); assert.equal(b.l.map((o) => o.ji).join(''), n40); assert.equal(+(b.m.find((r) => r.ji === '佐伯').y - 4.5 - b.y).toFixed(2), 64);
  assert.ok(b.m.some((o) => o.h === 1 && Math.abs(o.y - (b.y + 63)) < 0.01) && !b.m.some((o) => o.h === 1 && Math.abs(o.y - (b.y + 29)) < 0.01));
  const e = na('あ' + '𠮷'.repeat(30)); assert.equal(e.l.map((o) => o.ji).join(''), 'あ' + '𠮷'.repeat(30)); for (const o of e.l) assert.ok(o.ji.isWellFormed());
});
t('B4 長い店名：年月は割らずに1つの字・折れた分だけ下が全部下がる', () => {
  const s = (mise, tsuki, d = d10()) => maiL({ ...d, mise, tsuki }), T = '2027年12月（16日まで）', y = (m, j) => +m.find((o) => o.ji === j).y.toFixed(2);
  const a = s('店'.repeat(30), T)[0]; assert.deepEqual(a.filter((o) => /^店+$/.test(o.ji ?? '')).map((o) => o.ji.length), [29, 1]); assert.ok(a.some((o) => o.ji === T)); assert.equal(y(a, '売上（税込）'), 131); assert.equal(y(a, '担当ごと'), 453.3);
  const b = s('店'.repeat(20), T)[0]; assert.deepEqual(b.filter((o) => /^店+$/.test(o.ji ?? '')).map((o) => o.ji.length), [20]); assert.ok(b.some((o) => o.ji === T)); assert.equal(y(b, '売上（税込）'), 114);
  const c = s('店'.repeat(20), '2027年12月')[0].find((o) => o.ji === '店'.repeat(20) + '　2027年12月'); assert.equal(c.size, 12.35);
  const e = s('店'.repeat(30), T, menu(40)); assert.equal(y(e[1], 'メニューと商品（続き）'), 139); assert.deepEqual(e.flatMap((p) => gyoL(p, /^足/)).length, 40);
});
t('B5 大きい額は入るまで縮める（真ん中は動かない）・右の4つは縮めない', () => {
  const m = maiL({ ...d10(), total: -123456789 })[0], g = m.find((o) => o.ji === '−¥123,456,789' && o.size > 20); assert.equal(+g.size.toFixed(2), 39.9); assert.ok(Math.abs(naka(g) - 139.15) < 0.01); assert.equal(+g.taka.toFixed(3), 45.885);
  const o = d10(); o.migi[0][1] = '+1,000,000,000.0%'; const k = maiL(o)[0], h = k.find((q) => q.ji === '¥2,688,400' && q.size > 20); assert.ok(waku(h)[2] + 16 <= waku(k.find((q) => q.ji === o.migi[0][1]))[0]); assert.ok(h.size < 42); assert.equal(k.filter((q) => q.size === 17).length, 4);
  assert.throws(() => maiL({ ...d10(), total: 1e40 }), /大きい額/);
});
t('B6 担当25人は「担当ごと（続き）」・入口は普通の見出し・見出しだけが紙の終わりに残らない', () => {
  const o = d10(); o.fuda[0].gyo = G(Array.from({ length: 25 }, (_, i) => ['人' + i, 1, 100])); o.fuda[0].chu = ['1つの会計を分けた時は、それぞれに1件と数えます']; const m = maiL(o);
  assert.deepEqual(m.map((p) => gyoL(p, /^人/).length), [20, 5]); assert.deepEqual(m.map(mida), [['日ごとの売上', '担当ごと'], ['担当ごと（続き）', '予約の入口ごと', 'メニューと商品']]);
  o.fuda[0].gyo.length = 20; o.fuda[0].chu = []; assert.deepEqual(maiL(o).map(mida), [['日ごとの売上', '担当ごと'], ['予約の入口ごと', 'メニューと商品']]);
  for (let k = 1; k < 60; k++) for (const chu of [[], ['断り1'], ['断り1', '断り2']]) { // 終わりの所を1行ずつずらして全部見る
    const q = d10(); q.fuda[0].gyo = G(Array.from({ length: k }, (_, i) => ['人' + i, 1, 100])); q.fuda[0].chu = chu; const ps = maiL(q);
    assert.deepEqual(ps.flatMap((p) => gyoL(p, /^人/)).length, k); assert.equal(ps.flatMap((p) => gyoL(p, /^断り/)).length, chu.length);
    for (const p of ps) { const saki = p.filter((r) => r.ji && !/ページ$/.test(r.ji)).at(-1); assert.notEqual(saki.size, 14, k + '人'); const kami = ps.find((r) => r.some((v) => v.ji === '断り1')); if (chu.length) assert.ok(kami.some((v) => v.ji === '人' + (k - 1))); }
  }
});
t('6 字の幅が数でなければ止まる', () => { for (const v of [NaN, undefined, Infinity]) assert.throws(() => narabe(d10(), () => v), /字の幅/); });
t('6 小さい棒は最低2pxで、丸みは棒からはみ出さない', () => { const o = mai(d10(), [['02', 1]]); o.fuda[0].gyo[0].yen = 1; const m = tadashii(narabe(o, haba)), a = hiBou(m).find((x) => x.h === 2), b = hyou(m)[0]; assert.equal(a.maru, 2); assert.deepEqual([b.w, b.maru], [2, 1]); });

// ここから本物の会計（finishSale を通す）
const st0 = (name = 'x') => ({ v: 1, shop: { name, open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [{ id: 'cut', name: 'カット', price: 5500, min: 60, kbn: 'sejutsu' }], customers: [], bookings: [], shifts: {}, sales: [], shime: [] });
const uru = (st, id, today) => { const lines = [{ src: 'menu', menuId: 'cut', qty: 1, staffId: 'a' }], shown = 5500, r = apply(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines, pays: { card: shown }, azukari: null, shown, today, now: 900 }); assert.ok(r.ok, r.msg); return r.state; };
const kaesu = (st, id, date, yen) => { const k = structuredClone(st); k.sales.find((s) => s.id === id).henkin = [{ nao: 0, date, time: 1000, hitoId: 'a', hitoName: '青木', wake: 'henpin', gyo: [{ ban: 0, yen }], kata: 'card', dare: 'tantou', hi: 'kaeshita' }]; return k; };
t('2 月の途中は「16日まで」と16日ぶん・2月は28日ぶん・月末まで在れば何も付けない', () => {
  const st = uru(st0(), 'u1', '2027-03-03'), m = tadashii(gekkeiKami(st, '2027-03', '2027-03-16', haba)), hi = (k) => k.filter((o) => o.ji && o.y === 361.3);
  assert.ok(aru(m, 'x　2027年3月（16日まで）')); assert.equal(hi(m).length, 16); assert.equal(m.filter((o) => o.size === 17).length, 4); assert.ok(aru(m, '—') && aru(m, '¥5,500') && aru(m, '1日'));
  const f = tadashii(gekkeiKami(uru(st0(), 'u1', '2027-02-03'), '2027-02', '2027-03-16', haba)); assert.ok(aru(f, 'x　2027年2月')); assert.equal(hi(f).length, 28); assert.equal(+hiBou(f)[0].w.toFixed(1), 17.6);
  const y = m.filter((o) => o.y === 376.3); assert.deepEqual(y.slice(0, 7).map((o) => o.ji).join(''), '月火水木金土日'); assert.deepEqual(y.filter((o) => o.iro === '9A3B2C').map((o) => o.ji), ['日', '日']);
});
t('4 前の月から・メニューの札が本物の会計から出る', () => { let st = uru(st0(), 'u0', '2027-01-05'); st = uru(st, 'u1', '2027-02-03'); st = uru(uru(st, 'u2', '2027-03-03'), 'u3', '2027-03-04'); const m = tadashii(gekkeiKami(st, '2027-03', '2027-04-02', haba)); assert.ok(aru(m, '+100.0%') && aru(m, '¥11,000') && aru(m, 'カット') && aru(m, '合計')); assert.deepEqual(m.filter((o) => o.size === 14).map((o) => o.ji), ['日ごとの売上', '担当ごと', '予約の入口ごと', 'メニューと商品']); assert.equal(jiL(m).filter((s) => s === '11,000').length, 4); });
t('4 返金だけの月は負・棒なし・返金の行', () => { const m = tadashii(gekkeiKami(kaesu(uru(st0(), 'u1', '2027-03-03'), 'u1', '2027-04-02', 5500), '2027-04', '2027-05-02', haba)); assert.ok(aru(m, '−¥5,500') && aru(m, '売上より返金が多い日　2日 −¥5,500')); assert.equal(m.filter((o) => o.ue || o.h === 7).length, 0); });
t('4 会計の無い月は1文だけ・読めない会計はその断り・店名なしは「—」', () => {
  const m = tadashii(gekkeiKami(st0(), '2027-03', '2027-03-16', haba)); assert.equal(m.at(-1).ji, 'この月の会計はまだありません'); assert.ok(!aru(m, '日ごとの売上') && !aru(m, '担当ごと') && aru(m, '¥0') && aru(m, '0人'));
  const st = uru(st0(), 'u1', '2027-03-03'); st.sales[0].total = 1; assert.deepEqual([gekkeiKami(st, '2027-03', '2027-03-16', haba)].map((r) => [r.ok, r.msg])[0], [false, '読めない会計があります。']);
  assert.ok(aru(tadashii(gekkeiKami(st0(''), '2027-02', '2027-03-16', haba)), '—　2027年2月'));
});
t('B7 練習はどの紙にも1つ・先頭／本物は0／渡し忘れは止まる', () => {
  const m = maiL(menu(42), true); assert.equal(m.length, 3); for (const p of m) { assert.equal(p.filter((o) => o.ji === '練習').length, 1); assert.deepEqual(p[0], { x: 397, y: 561, size: 200, futo: true, iro: 'F0EDE7', yose: 'c', ji: '練習', suke: true }); }
  assert.ok(!maiL(menu(42)).flat().some((o) => o.ji === '練習' || o.suke)); for (const v of [undefined, null, 1]) assert.throws(() => narabeMoto(d10(), haba, v), /練習/); assert.throws(() => kamiMoto(st0(), '2027-03', '2027-03-16', haba), /練習/); assert.equal(kamiMoto(st0(), '2027-03', '2027-03-16', haba, true).mai[0][0].ji, '練習');
});
const HON = 19; if (n !== HON || all !== HON) process.exitCode = 1;
console.log(`月次の紙 ${n}/${HON}`);
