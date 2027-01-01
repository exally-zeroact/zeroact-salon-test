// 売上明細の紙（絵13）：1会計1行・返金1件1行。書かない・st を変えない。台紙＝kamiban.js。定め＝docs/urimeisai.md
import { kikan, uriageKami } from './uriagehoukoku.js';
import { hiBetsu, tsukiMatome, henkinWari } from './regi.js';
import { hiNin } from './hitokazu.js';
import { namae } from './raiten.js';
import { dow } from './ops.js';
import { tsukiJi } from './uriagehyou.js';
import { makeKami, SUB, LINE, INK, L, R, SHITA, ORI, kazu } from './kamiban.js';
const HARAI = { genkin: '現金', card: 'カード', qr: 'QR決済' }, NICHI = '9A3B2C', NAI = '—';
const SEN = 91.9, UE = 118.3, TAKA = 26, KEI = 34, AKI = 4, JI = 12.5; // 頭の線・初めの行の上・1行・合計の高さ・隣との空き・字
const KYAKU = 133.3, MENU = 209.4, TAN = 402.3, PAY = 440.7, GAKU = [['ポイント', 540.9, 'point'], ['商品', 597.4, 'shohin'], ['値引き', 659.1, 'nebiki'], ['金額', R, 'total']]; // 字の欄は左端・額の欄は右端
const ng = (msg) => ({ ok: false, msg }), aru = (v) => typeof v === 'string' && !!v.trim(), wa = (l, f) => l.reduce((n, g) => n + f(g), 0);
const kyaku = (s) => (aru(s.custName) ? s.custName : '名前なし');

const kaikei = (s, no) => {
  const gyo = s.lines.filter((l) => l.src !== 'disc'), tan = new Map(), gaku = (f) => wa(s.lines.filter(f), (l) => l.price * l.qty);
  for (const l of gyo) if (aru(l.staffName)) tan.set(l.staffId, l.staffName);
  return { d: s.date, jun: [0, '', s.time, no, 0], kyaku: kyaku(s), menu: gyo.some((l) => aru(l.name)) ? namae(s) : NAI, tan: tan.size ? [...tan.values()] : [NAI], pay: Object.keys(HARAI).filter((k) => s.pays[k] > 0).map((k) => HARAI[k]),
    point: s.pays.point ?? 0, shohin: gaku((l) => l.src !== 'disc' && l.kbn === 'shohin'), nebiki: gaku((l) => l.src === 'disc'), total: s.total };
};
const henkin = (s, no, { h, yen, hi }, ban) => ({ d: hi, jun: [1, h.date, h.time, no, ban], kyaku: kyaku(s), menu: `返金（${s.date.slice(0, 4) === hi.slice(0, 4) ? '' : +s.date.slice(0, 4) + '/'}${+s.date.slice(5, 7)}/${+s.date.slice(8)}の会計）`,
  tan: [], pay: HARAI[h.kata] ? [HARAI[h.kata]] : [], point: h.kata === 'point' ? -yen : 0, shohin: 0, nebiki: 0, total: -yen });
const kuraberu = (a, b) => { if (a.d !== b.d) return a.d < b.d ? -1 : 1; const i = a.jun.findIndex((v, k) => v !== b.jun[k]); return i < 0 ? 0 : a.jun[i] < b.jun[i] ? -1 : 1; };

// 行の和 kei・日ごとの行が、月の売上 t（tsukiMatome）・日ごとの売上 hi（hiBetsu）・報告書の内訳 uchi（uriageKami）と合うか
export function meisaiAu(gyo, hi, nin, kei, t, uchi) {
  const m = {}; for (const g of gyo) { const o = (m[g.d] ??= { count: 0, total: 0 }); if (!g.jun[0]) o.count++; o.total += g.total; }
  const hibi = Object.keys(hi).length === Object.keys(m).length && Object.entries(hi).every(([d, g]) => m[d]?.count === g.count && m[d].total === g.total && (g.count ? nin[d] >= 1 && nin[d] <= g.count : !nin[d]));
  return hibi && Object.keys(nin).every((d) => hi[d]) && !!t.kata && kei.total === t.total && kei.count === t.count && kei.point === t.kata.point.yen && kei.shohin === uchi[1].yen && kei.nebiki === uchi[2].yen + uchi[3].yen;
}

// 出す行と合計。足して月の売上と合わなければ出さない
export function meisaiKazu(st, tsuki, today) {
  const q = kikan(tsuki, today, '売上明細');
  if (!q.ok) return ng(q.naze);
  const t = tsukiMatome(st, q.a, q.z), b = hiBetsu(st, q.a, q.z);
  if (!t.ok) return t;
  if (!b.ok) return b;
  const u = uriageKami(st, tsuki, today), nin = hiNin(st, q.a, q.z), naka = (d) => d >= q.a && d <= q.z, gyo = [];
  st.sales.forEach((s, no) => {
    if (naka(s.date)) gyo.push(kaikei(s, no));
    henkinWari(s).forEach((x, ban) => { if (naka(x.hi)) gyo.push(henkin(s, no, x, ban)); });
  });
  gyo.sort(kuraberu);
  const kei = { nin: wa(Object.values(nin), (n) => n), count: gyo.filter((g) => !g.jun[0]).length, ...Object.fromEntries(GAKU.map(([, , k]) => [k, wa(gyo, (g) => g[k])])) };
  if (!u.ok || !meisaiAu(gyo, b.hi, nin, kei, t, u.uchi)) return ng('数が合わないので、売上明細を出せません。');
  return { ok: true, tsuki: tsukiJi(q), gyo, kei };
}

// haba(字, 大きさ, 太字か)＝字の幅・renshu＝練習中か
export function uriageMeisai(st, tsuki, today, haba, renshu) {
  const r = meisaiKazu(st, tsuki, today);
  return r.ok ? narabeM({ ...r, mise: st.shop?.name || '—' }, haba, renshu) : r;
}
export function narabeM(d, habaMoto, renshu) {
  const k = makeKami('売上明細', d.mise, d.tsuki, habaMoto, renshu), { haba, ji, hako } = k;
  const sen = (y, iro = LINE) => hako(L, y, R - L, 1, iro), takasa = (n) => TAKA + ORI * (n - 1);
  if (!d.gyo.length) { sen(SEN, INK); ji(L, SEN + 29, JI, 'この月の会計はまだありません'); return k.owari(); }
  const atama = () => {
    sen(SEN, INK); sen(UE - 1);
    for (const [na, x] of [['日付', L], ['お客さま', KYAKU], ['メニュー', MENU], ['担当', TAN], ['支払い', PAY]]) ji(x, 96.6, 12, na, { iro: SUB });
    for (const [na, x] of GAKU) ji(x, 96.6, 12, na, { iro: SUB, yose: 'r' });
  };
  // 字の欄：縮めて1段に入らなければ0.85で折る。メニューは「、」の後を先に切る。返すのは [割合, 段]
  const kiru = (t, hiroi) => {
    const l = [''], s = JI * 0.85;
    for (const shina of t.split(/(?<=、)/)) {
      if (haba(l.at(-1) + shina, s, false) <= hiroi) { l[l.length - 1] += shina; continue; }
      if (l.at(-1)) l.push('');
      l.splice(-1, 1, ...k.oru(shina, s, hiroi));
    }
    return l;
  };
  const ran = (l, hiroi, oru = (t) => k.oru(t, JI * 0.85, hiroi)) => l.flatMap((t) => { const v = k.chijime(t, JI, hiroi); return v ? [[v, t]] : oru(t).map((x) => [0.85, x]); });
  const oku = (x, y, l) => l.forEach(([v, t], i) => ji(x, k.naka(y + i * ORI, JI, v), JI * v, t));
  // 額：左に在る字の端 hidari から空き4まで、0.7まで縮める
  const gaku = (g, y, hidari, futo) => GAKU.forEach(([, x, na], i) => {
    if (!g[na] && na !== 'total') return;
    const t = kazu(g[na]), hiroi = x - (i ? GAKU[i - 1][1] : hidari) - AKI, v = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7].find((w) => haba(t, JI * w, futo) <= hiroi);
    if (!v) throw new Error('額が欄に入らない：' + t);
    ji(x, k.naka(y, JI, v), JI * v, t, { futo, yose: 'r' });
  });
  const hizuke = (g, y) => {
    const na = `${+g.d.slice(5, 7)}/${+g.d.slice(8)}`, w = dow(g.d), yo = `（${'日月火水木金土'[w]}）`, v = k.chijime(na + yo, JI, KYAKU - L - AKI), yy = k.naka(y, JI, v);
    ji(L, yy, JI * v, na); ji(L + haba(na, JI * v, false), yy, JI * v, yo, w ? {} : { iro: NICHI });
  };
  let y = UE, hi = null; // hi＝この紙で最後に日付を出した日（null＝この紙に行がまだ無い）
  const tsugi = () => { k.atarashii(); atama(); y = UE; hi = null; };
  // 行の i 段目から n 段を置く。続きの紙にも日付と名を出し、額は初めの紙だけ
  const okuGyo = (g, r, i, n) => {
    const yj = y + (TAKA - JI * 1.5) / 2, na = r.kyaku.slice(i, i + n);
    if (g.d !== hi) { hizuke(g, yj); hi = g.d; }
    oku(KYAKU, yj, na.length ? na : r.kyaku.slice(0, n));
    for (const [x, l] of [[MENU, r.menu], [TAN, r.tan], [PAY, r.pay]]) oku(x, yj, l.slice(i, i + n));
    if (!i) gaku(g, yj, PAY + Math.max(0, ...r.pay.map(([v, t]) => haba(t, JI * v, false))), false);
    y += takasa(n); sen(y - 1);
  };
  atama();
  const zen = SHITA - k.sage - UE, hairu = Math.floor((zen - TAKA) / ORI) + 1; // 新しい紙の高さと、そこに入る段の数
  d.gyo.forEach((g, ban) => {
    const r = { kyaku: ran([g.kyaku], MENU - KYAKU - AKI), menu: ran([g.menu], TAN - MENU - AKI, (t) => kiru(t, TAN - MENU - AKI)), tan: ran(g.tan, PAY - TAN - AKI), pay: g.pay.map((t) => [1, t]) };
    const n = Math.max(1, ...Object.values(r).map((l) => l.length)), owari = ban === d.gyo.length - 1 ? KEI : 0; // 最後の行は合計と一緒に置く
    if (hi !== null && y + takasa(n) + owari > UE + zen) tsugi();
    let i = 0;
    while (y + takasa(n - i) + owari > UE + zen) { const m = Math.min(hairu, n - i - 1); okuGyo(g, r, i, m); i += m; tsugi(); }
    okuGyo(g, r, i, n - i);
  });
  const nin = kazu(d.kei.nin) + '人';
  ji(L, y + 7.4, JI, '合計', { futo: true }); ji(KYAKU, y + 7.4, JI, nin, { futo: true }); gaku(d.kei, y + 7.4, KYAKU + haba(nin, JI, true), true);
  return k.owari();
}
