// 売上表の紙（絵9）：1日1行で、人数と払い方ごとの額。書かない・st を変えない。台紙＝kamiban.js。定め＝docs/uriage-hyou.md
import { kikan } from './uriagehoukoku.js';
import { hiBetsu, tsukiMatome } from './regi.js';
import { hiNin } from './hitokazu.js';
import { addDays, dow, workOf } from './ops.js';
import { makeKami, SUB, LINE, L, R, kazu } from './kamiban.js';
const KATA = ['genkin', 'card', 'qr', 'point'], NICHI = '9A3B2C', TAKA = 25, UE = 211.3; // 25＝31日と2行の店名で1枚に入る高さ
const RETSU = [['人数', 230.7], ['現金', 330.7], ['カード', 436.7], ['QR決済', 536.7], ['ポイント', 616.7], ['売上', R]], HI_HABA = 84; // 名と右端・日付の字の幅
export const tsukiJi = (q) => `${+q.tsuki.slice(0, 4)}年${+q.tsuki.slice(5)}月` + (q.owari === q.z ? '' : `（${+q.owari.slice(8)}日まで）`); // 紙の頭の月（kikan の答えから）
const ng = (msg) => ({ ok: false, msg });

// 日ごとの数 hi・人数 nin・合計 kei が、月の売上 t（tsukiMatome）と合うか
export function hyouAu(hi, nin, kei, t) {
  const hibi = Object.entries(hi).every(([d, g]) => KATA.reduce((m, k) => m + g.kata[k], 0) === g.total && (g.count ? nin[d] >= 1 && nin[d] <= g.count : !nin[d]));
  return hibi && Object.keys(nin).every((d) => hi[d]) && !!t.kata && kei.total === t.total && kei.count === t.count && KATA.every((k) => kei.kata[k] === t.kata[k].yen);
}

// 出す行と合計。足して月の売上と合わなければ出さない
export function hyouKazu(st, tsuki, today) {
  const q = kikan(tsuki, today, '売上表');
  if (!q.ok) return ng(q.naze);
  const t = tsukiMatome(st, q.a, q.z), b = hiBetsu(st, q.a, q.z);
  if (!t.ok) return t;
  if (!b.ok) return b;
  const nin = hiNin(st, q.a, q.z), gyo = [], kei = { nin: 0, count: 0, total: 0, kata: { genkin: 0, card: 0, qr: 0, point: 0 } };
  const teikyu = (d) => st.shop.closedDow.includes(dow(d)) && st.staff.every((s) => !workOf(st, d, s.id)); // 1ヶ月の画面の棒の「休」と同じ見方
  for (let d = q.a; d <= q.z; d = addDays(d, 1)) {
    const g = b.hi[d], n = nin[d] ?? 0;
    if (!g) { if (d <= q.owari) gyo.push({ d, nin: 0, total: 0, kata: { genkin: 0, card: 0, qr: 0, point: 0 }, yasumi: teikyu(d) }); continue; }
    gyo.push({ d, nin: n, total: g.total, kata: g.kata, yasumi: false });
    kei.nin += n; kei.count += g.count; kei.total += g.total; for (const k of KATA) kei.kata[k] += g.kata[k];
  }
  if (!hyouAu(b.hi, nin, kei, t)) return ng('数が合わないので、売上表を出せません。');
  return { ok: true, tsuki: tsukiJi(q), total: t.total, kara: !Object.keys(b.hi).length, gyo, kei };
}

// haba(字, 大きさ, 太字か)＝字の幅・renshu＝練習中か
export function uriageHyou(st, tsuki, today, haba, renshu) {
  const r = hyouKazu(st, tsuki, today);
  return r.ok ? narabeH({ ...r, mise: st.shop?.name || '—' }, haba, renshu) : r;
}
export function narabeH(d, habaMoto, renshu) {
  const k = makeKami('売上表', d.mise, d.tsuki, habaMoto, renshu), { haba, ji, hako } = k;
  k.ooji(d.total, []);
  if (d.kara) { ji(L, 208.3, 12.5, 'この月の会計はまだありません'); return k.owari(); }
  const sen = (y) => hako(L, y - 1, R - L, 1, LINE);
  const suu = (g, y, zenbu) => [g.nin, ...KATA.map((v) => g.kata[v]), g.total].forEach((n, i) => {
    const t = kazu(n), futo = zenbu || i === 5, hiroi = RETSU[i][1] - (i ? RETSU[i - 1][1] : L + HI_HABA) - 8, v = [1, 0.95, 0.9, 0.85].find((w) => haba(t, 12.5 * w, futo) <= hiroi);
    if (!v) throw new Error('額が欄に入らない：' + t);
    ji(RETSU[i][1], k.naka(y, 12.5, v), 12.5 * v, t, { futo, yose: 'r' });
  });
  ji(L, 189.7, 12, '日付', { iro: SUB }); for (const [na, x] of RETSU) ji(x, 189.7, 12, na, { iro: SUB, yose: 'r' });
  sen(UE);
  d.gyo.forEach((g, i) => {
    const y = UE + i * TAKA, na = `${+g.d.slice(5, 7)}/${+g.d.slice(8)}`, w = dow(g.d);
    ji(L, y + 2.6, 12.5, na); ji(L + haba(na, 12.5, false), y + 2.6, 12.5, `（${'日月火水木金土'[w]}）`, w ? {} : { iro: NICHI });
    if (g.yasumi) ji(R, y + 2.6, 12.5, '定休日', { iro: SUB, yose: 'r' }); else suu(g, y + 2.6, false);
    sen(y + TAKA);
  });
  const y = UE + d.gyo.length * TAKA + 7.4;
  ji(L, y, 12.5, '合計', { futo: true }); suu(d.kei, y, true);
  return k.owari();
}
