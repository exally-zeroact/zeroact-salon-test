// 月次の紙の並べ方（定め＝docs/gekkei-b3a1.md）。正解＝絵10を描いて測った位置（e10-ichi.json：字＝[字,x,真ん中のy,幅,大きさ,太字,色]・棒＝[x,y,w,h,色,角]）と手の数
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply } from '../js/ops.js';
import { hibou } from '../js/hibou.js';
import { gekkeiKami, narabe } from '../js/gekkeikami.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const E10 = JSON.parse(readFileSync(new URL('./e10-ichi.json', import.meta.url), 'utf8'));
const haba = (s, size) => [...s].reduce((w, c) => w + (c.charCodeAt(0) < 256 || c === '−' ? 0.56 : 1), 0) * size; // 字体の代わり（半角0.56・全角1）
const naka = (o) => o.y + (o.size * (o.size === 42 ? 1.15 : 1.5)) / 2;
const waku = (o, h = haba) => { const w = h(o.ji, o.size, o.futo), x = o.yose === 'r' ? o.x - w : o.yose === 'c' ? o.x - w / 2 : o.x; return [x, o.y, x + w, 2 * naka(o) - o.y]; };
const kasanari = (mono) => { const w = mono.filter((o) => o.ji).map((o) => [o.ji, waku(o)]), out = []; w.forEach(([p, a], i) => w.slice(i + 1).forEach(([q, b]) => { if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01) out.push(p + '×' + q); })); return out; };
const tadashii = (r) => { // どの紙でも守る事
  assert.ok(r.ok, r.msg); assert.deepEqual(kasanari(r.mono), []);
  for (const o of r.mono) {
    for (const v of Object.values(o)) assert.ok(v !== undefined && !(typeof v === 'number' && !Number.isFinite(v)) && !/NaN|undefined|null/.test(String(v)), JSON.stringify(o));
    const [a, b, c, d] = o.ji ? waku(o) : [o.x, o.y, o.x + o.w, o.y + o.h]; assert.ok(a >= 63.99 && c <= 730.01 && b >= 50 && d <= 1072, JSON.stringify(o));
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
t('5 入らない時は断る（11行・長い名前・長い店名・大きい額）', () => {
  const hai = { ok: false, msg: '1枚に入りません' }, gyo = (k) => { const o = d10(); o.fuda[2].gyo.unshift(...G(Array.from({ length: k }, (_, i) => ['足' + i, 1, 1]))); return narabe(o, haba); };
  tadashii(gyo(1)); assert.deepEqual(gyo(2), hai);
  const o = d10(); o.fuda[0].gyo[0].na = 'あ'.repeat(13); assert.deepEqual(narabe(o, haba), hai); assert.deepEqual(narabe({ ...d10(), mise: 'あ'.repeat(30) }, haba), hai); assert.deepEqual(narabe({ ...d10(), total: 1234567890123 }, haba), hai);
  assert.deepEqual(narabe({ ...d10(), total: -123456789 }, haba), hai); // 幅305.8＝右との間は空いていても300まで
});
t('6 字の幅が数でなければ止まる', () => { for (const v of [NaN, undefined, Infinity]) assert.throws(() => narabe(d10(), () => v), /字の幅/); });
t('6 小さい棒は最低2pxで、丸みは棒からはみ出さない', () => { const o = mai(d10(), [['02', 1]]); o.fuda[0].gyo[0].yen = 1; const m = tadashii(narabe(o, haba)), a = hiBou(m).find((x) => x.h === 2), b = hyou(m)[0]; assert.equal(a.maru, 2); assert.deepEqual([b.w, b.maru], [2, 1]); });

// ここから本物の会計（finishSale を通す）
const st0 = (name = 'x') => ({ v: 1, shop: { name, open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [{ id: 'cut', name: 'カット', price: 5500, min: 60, kbn: 'sejutsu' }], customers: [], bookings: [], shifts: {}, sales: [], shime: [] });
const uru = (st, id, today) => { const lines = [{ src: 'menu', menuId: 'cut', qty: 1, staffId: 'a' }], shown = 5500, r = apply(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines, pays: { card: shown }, azukari: null, shown, today, now: 900 }); assert.ok(r.ok, r.msg); return r.state; };
const kaesu = (st, id, date, yen) => { const k = structuredClone(st); k.sales.find((s) => s.id === id).henkin = [{ nao: 0, date, time: 1000, hitoId: 'a', hitoName: '青木', wake: 'henpin', gyo: [{ ban: 0, yen }], kata: 'card', dare: 'tantou', hi: 'kaeshita' }]; return k; };
t('2 月の途中は「16日まで」と16日ぶん・2月は28日ぶん・月末まで在れば何も付けない', () => {
  const st = uru(st0(), 'u1', '2027-03-03'), m = tadashii(gekkeiKami(st, '2027-03', '2027-03-16', haba)), hi = (k) => k.filter((o) => o.ji && o.y === 361.3);
  assert.ok(aru(m, 'x　2027年3月（16日まで）')); assert.equal(hi(m).length, 16); assert.ok(aru(m, '—') && aru(m, '¥5,500') && aru(m, '1日'));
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
const HON = 13; if (n !== HON || all !== HON) process.exitCode = 1;
console.log(`月次の紙 ${n}/${HON}`);
