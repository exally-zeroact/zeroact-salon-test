// 月次集計の紙（絵10）の並べ方。px で返すだけで、描かない・足し引きしない・書かない。定め＝docs/gekkei-b3a1.md
// 字の y は「大きさ×1.5（大きい額だけ1.15）」の枠の上端。箱の maru は角の丸み、ue は上の角だけ丸い
import { gekkei, maeKara, atamaKazu, hani, tsukiZure } from './shukei.js';
import { hitoKazu } from './hitokazu.js';
import { hibou } from './hibou.js';
import { addDays, dow } from './ops.js';
const INK = '1C1C1C', SUB = '625C53', LINE = 'E7E3DB', BAR = 'D8D2C8', KOI = '8C8374', NICHI = '9A3B2C';
const L = 64, R = 730, HI_SOKO = 356.3, NAGASA = 306, SHITA = 1072, CHU = 18, HABA31 = (R - L - 30 * 4) / 31;
const kazu = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ja-JP'), yen = (n) => (n < 0 ? '−¥' : '¥') + Math.abs(n).toLocaleString('ja-JP');
const hiJi = (d) => String(+d.slice(8)), HAIRAN = { ok: false, msg: '1枚に入りません' };

// st から紙に載る数を集める。m は tsukiYomu を通した月。haba(字, 大きさ, 太字か)＝字の幅
export function gekkeiKami(st, m, today, haba) {
  const r = gekkei(st, m, today);
  if (!r.ok) return r;
  const mae = maeKara(st, m, today);
  if (!mae.ok) return mae;
  const nin = hitoKazu(st, r.a, r.z, today, () => false);
  if (nin.ok === false) return nin;
  const h = hibou(r.hi, r.a, r.z, () => false);
  if (h.ok === false) return h;
  const migi = atamaKazu(r, nin, false).slice(0, 3).map(([na, v, tani]) => [na, (typeof v === 'number' ? kazu(v) : v) + tani]);
  const [tan, iri] = r.fuda, tsukiji = `${+m.slice(0, 4)}年${+m.slice(5)}月`, saigo = addDays(tsukiZure(m, 1) + '-01', -1);
  return narabe({ mise: st.shop?.name || '—', tsuki: tsukiji + (r.z === saigo ? '' : `（${hiJi(r.z)}日まで）`), total: r.total, migi: [['前の月から', mae.ji], ...migi], hibou: h,
    fuda: [tan, iri, { na: 'メニューと商品', gyo: r.menu, chu: [], gokei: r.total }] }, haba);
}

export function narabe(d, habaMoto) {
  const mono = [];
  const haba = (...a) => { const w = habaMoto(...a); if (!Number.isFinite(w)) throw new Error('字の幅が数でない'); return w; };
  const ji = (x, y, size, t, o = {}) => mono.push({ x, y, size, futo: false, iro: INK, yose: 'l', ...o, ji: t });
  const hako = (x, y, w, h, iro, maru = 0, ue = false) => mono.push({ x, y, w, h, iro, maru: ue ? Math.min(maru, w / 2, h) : Math.min(maru, w / 2, h / 2), ue });
  // 1 題
  const daiji = `${d.mise}　${d.tsuki}`;
  if (haba(daiji, 13, false) > 330) return HAIRAN;
  ji(L, 50, 18, '月次集計', { futo: true }); ji(R, 55.75, 13, daiji, { iro: SUB, yose: 'r' });
  // 2 大きい額と右の4つ（右から詰める）
  const gaku = yen(d.total), gakuW = haba(gaku, 42, false);
  ji(L, 97, 12, '売上（税込）', { iro: SUB }); ji(L, 115, 42, gaku);
  let x = R;
  for (const [na, v] of [...d.migi].reverse()) { ji(x, 115.25, 12, na, { iro: SUB, yose: 'r' }); ji(x, 133.25, 17, v, { yose: 'r' }); x -= Math.max(haba(na, 12, false), haba(v, 17, false)) + 32; }
  if (gakuW > 300 || x + 32 - (L + gakuW) < 16) return HAIRAN;
  hako(L, 179.3, R - L, 1, INK);
  if (d.hibou.kara) { ji(L, 208.3, 12.5, 'この月の会計はまだありません'); return { ok: true, mono }; }
  // 3 日ごとの売上
  ji(L, 208.3, 14, '日ごとの売上', { futo: true });
  d.hibou.hi.forEach((g, i) => {
    const bx = L + i * (HABA31 + 4), naka = bx + HABA31 / 2, h = g.bou > 0 ? Math.max((g.bou / 100) * 92, 2) : 0, w = dow(g.d);
    if (h) hako(bx, HI_SOKO - h, HABA31, h, g.koi ? KOI : BAR, 3, true);
    if (g.koi) { const t = yen(d.hibou.ue.yen), hw = haba(t, 11, false) / 2; ji(Math.min(Math.max(naka, L + hw), R - hw), HI_SOKO - h - 16.5, 11, t, { yose: 'c' }); }
    ji(naka, 361.3, 10, hiJi(g.d), { iro: SUB, yose: 'c' }); ji(naka, 376.3, 10, '日月火水木金土'[w], { iro: w ? SUB : NICHI, yose: 'c' });
  });
  let B = 391.3;
  if (d.hibou.mai.length) { // 1日ぶんの中では割らない
    const gyo = ['売上より返金が多い日'];
    d.hibou.mai.forEach((g, i) => { const t = `${hiJi(g.d)}日 ${yen(g.yen)}`, tsugi = gyo.at(-1) + (i ? '・' : '　') + t; if (haba(tsugi, 12, false) <= R - L) gyo[gyo.length - 1] = tsugi; else gyo.push(t); });
    for (const t of gyo) { ji(L, B, 12, t, { iro: SUB }); B += CHU; }
  }
  // 4 表
  for (const f of d.fuda) {
    ji(L, B + 28, 14, f.na, { futo: true }); B += 53;
    if (!f.gyo) { ji(L, B, 12, '内訳を出せませんでした', { iro: SUB }); B += CHU; continue; }
    const ue = Math.max(0, ...f.gyo.map((g) => g.yen));
    for (const g of f.gyo) {
      if (haba(g.na, 12.5, false) > 152) return HAIRAN;
      ji(L, B + 4.5, 12.5, g.na);
      if (g.yen > 0) hako(223.8, B + 11.4, Math.max((g.yen / ue) * NAGASA, 2), 7, BAR, 3.5);
      if (g.count !== null) ji(610.1, B + 4.5, 12.5, kazu(g.count) + '件', { yose: 'r' });
      ji(R, B + 4.5, 12.5, kazu(g.yen), { yose: 'r' }); hako(L, B + 29, R - L, 1, LINE); B += 30;
    }
    for (const t of f.chu) { ji(L, B, 12, t, { iro: SUB }); B += CHU; }
    if (f.gokei !== undefined) { ji(L, B + 7, 12.5, '合計', { futo: true }); ji(R, B + 7, 12.5, kazu(f.gokei), { futo: true, yose: 'r' }); B += 34; }
  }
  return B > SHITA ? HAIRAN : { ok: true, mono };
}
