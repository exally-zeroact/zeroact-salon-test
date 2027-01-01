// 月次集計の紙（絵10）の並べ方。px で返すだけで、描かない・足し引きしない・書かない。定め＝docs/gekkei-b3a1.md・gekkei-b3a2.md
// 返す mai＝紙1枚ごとの物の並び。字の y は枠の上端で、taka＝枠の高さ（大きさ×1.5・大きい額だけ1.15）。箱の maru は角の丸み、ue は上の角だけ丸い
import { gekkei, maeKara, atamaKazu, hani, tsukiZure } from './shukei.js';
import { hitoKazu } from './hitokazu.js';
import { hibou } from './hibou.js';
import { addDays, dow } from './ops.js';
import { makeKami, INK, SUB, LINE, L, R, SHITA, CHU, ORI, kazu, yen } from './kamiban.js';
const BAR = 'D8D2C8', KOI = '8C8374', NICHI = '9A3B2C', HI_SOKO = 356.3, NAGASA = 306, HABA31 = (R - L - 30 * 4) / 31;
const hiJi = (d) => String(+d.slice(8));

// st から紙に載る数を集める。m は tsukiYomu を通した月。haba(字, 大きさ, 太字か)＝字の幅・renshu＝練習中か（渡し忘れは止める＝本物と練習の紙を取り違えない）
export function gekkeiKami(st, m, today, haba, renshu) {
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
    fuda: [tan, iri, { na: 'メニューと商品', gyo: r.menu, chu: [], gokei: r.total }] }, haba, renshu);
}

export function narabe(d, habaMoto, renshu) {
  const k = makeKami('月次集計', d.mise, d.tsuki, habaMoto, renshu), { haba, mai, ji, hako, chijime, oru, naka } = k;
  k.ooji(d.total, d.migi);
  if (d.hibou.kara) { ji(L, 208.3, 12.5, 'この月の会計はまだありません'); return { ok: true, mai }; }
  // 3 日ごとの売上（いつも1枚目）
  ji(L, 208.3, 14, '日ごとの売上', { futo: true });
  d.hibou.hi.forEach((g, i) => {
    const bx = L + i * (HABA31 + 4), n = bx + HABA31 / 2, h = g.bou > 0 ? Math.max((g.bou / 100) * 92, 2) : 0, w = dow(g.d);
    if (h) hako(bx, HI_SOKO - h, HABA31, h, g.koi ? KOI : BAR, 3, true);
    if (g.koi) { const t = yen(d.hibou.ue.yen), hw = haba(t, 11, false) / 2; ji(Math.min(Math.max(n, L + hw), R - hw), HI_SOKO - h - 16.5, 11, t, { yose: 'c' }); }
    ji(n, 361.3, 10, hiJi(g.d), { iro: SUB, yose: 'c' }); ji(n, 376.3, 10, '日月火水木金土'[w], { iro: w ? SUB : NICHI, yose: 'c' });
  });
  k.B = 391.3;
  if (d.hibou.mai.length) { // 1日ぶんの中では割らない
    const gyo = ['売上より返金が多い日'];
    d.hibou.mai.forEach((g, i) => { const t = `${hiJi(g.d)}日 ${yen(g.yen)}`, tsugi = gyo.at(-1) + (i ? '・' : '　') + t; if (haba(tsugi, 12, false) <= R - L) gyo[gyo.length - 1] = tsugi; else gyo.push(t); });
    for (const t of gyo) { ji(L, k.B, 12, t, { iro: SUB }); k.B += CHU; }
  }
  // 4 表。katamari＝割らずに一緒に動かす物の組。入らなければ、見出しから次の紙へ
  for (const f of d.fuda) {
    const katamari = [], ue = Math.max(0, ...(f.gyo ?? []).map((g) => g.yen)), chu = (t) => ({ h: CHU, kaku: () => ji(L, k.B, 12, t, { iro: SUB }) });
    const tsukeru = (o) => { if (katamari.length) katamari.at(-1).push(o); else katamari.push([o]); }; // 前の行と離さない
    for (const g of f.gyo ?? []) {
      const nk = chijime(g.na, 12.5, 152), ng = nk ? [g.na] : oru(g.na, 12.5 * 0.85, 152), h = 30 + ORI * (ng.length - 1);
      katamari.push([{ h, kaku: () => {
        ng.forEach((t, i) => ji(L, naka(k.B + 4.5, 12.5, nk ?? 0.85) + i * ORI, 12.5 * (nk ?? 0.85), t));
        if (g.yen > 0) hako(223.8, k.B + 11.4, Math.max((g.yen / ue) * NAGASA, 2), 7, BAR, 3.5);
        if (g.count !== null) ji(610.1, k.B + 4.5, 12.5, kazu(g.count) + '件', { yose: 'r' });
        ji(R, k.B + 4.5, 12.5, kazu(g.yen), { yose: 'r' }); hako(L, k.B + h - 1, R - L, 1, LINE);
      } }]);
    }
    if (!f.gyo) katamari.push([chu('内訳を出せませんでした')]);
    else {
      f.chu.forEach((t, i) => (i ? katamari.push([chu(t)]) : tsukeru(chu(t))));
      if (f.gokei !== undefined) tsukeru({ h: 34, kaku: () => { ji(L, k.B + 7, 12.5, '合計', { futo: true }); ji(R, k.B + 7, 12.5, kazu(f.gokei), { futo: true, yose: 'r' }); } });
    }
    const midashi = (t) => { ji(L, k.B + 28, 14, t, { futo: true }); k.B += 53; };
    katamari.forEach((g, i) => {
      const h = g.reduce((n, o) => n + o.h, 0);
      if (k.B + k.sage + (i ? 0 : 53) + h > SHITA + 1e-6) { k.atarashii(); midashi(f.na + (i ? '（続き）' : '')); } else if (!i) midashi(f.na);
      for (const o of g) { o.kaku(); k.B += o.h; }
    });
  }
  return k.owari();
}
