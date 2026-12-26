// 月次集計の人の数（定め＝docs/gekkei-a2.md・絵7）。元は会計だけ。読むだけ
import { raiten } from './raiten.js';

// a〜z の会計の人を数える。人＝会計のお客さま、無ければ結んだ予約のお客さま、どちらも無ければ名前なし。tsugi(id)＝次の予約が在るか
// nin＝hajime＋nikai＋nanashi
export function hitoKazu(st, a, z, today, tsugi) {
  const yo = new Map(st.bookings.map((b) => [b.id, b])), rt = raiten(st, today), m = new Map(); let nanashi = 0;
  for (const s of st.sales) {
    const b = yo.get(s.bookingId), id = s.custId || b?.custId, naka = s.date >= a && s.date <= z;
    if (!id) { if (naka) nanashi++; continue; }
    const hi = b && b.date < s.date ? b.date : s.date, o = m.get(id) ?? { naka: false, ichi: s.date, hi };
    if (s.date < o.ichi || (s.date === o.ichi && hi < o.hi)) { o.ichi = s.date; o.hi = hi; } // 一番早い会計の日と、その予約の日の早い方
    o.naka ||= naka; m.set(id, o);
  }
  const l = [...m].filter(([, o]) => o.naka), hajime = l.filter(([id, o]) => { const h = rt(id).hajime; return o.ichi >= a && !(h && h < o.hi); }).length;
  return { nin: l.length + nanashi, nanashi, hajime, nikai: l.length - hajime, tsugi: l.filter(([id]) => tsugi(id)).length };
}

// その日に、会計の後で予約に名前を付けた会計が在るか。日締めの紙（hikami.js の ninzu）は会計の custId だけを見るので、人数が違い得る
export function nochiNa(st, d) {
  const yo = new Map(st.bookings.map((b) => [b.id, b]));
  return st.sales.some((s) => s.date === d && !s.custId && !!yo.get(s.bookingId)?.custId);
}
