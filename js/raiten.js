// お客さまの来店を数える。予約の来店と、予約なしの会計（定め＝docs/regi-2a4.md）。読むだけ
import { isDate } from './ops.js';

const fun = (v) => (Number.isInteger(v) && v >= 0 && v < 1440 ? v : -1); // 時刻だけ読めない物は、その日の一番早い物

// 予約の会計か（予約の日で数えるので、会計の日では数えない）。予約がどこにも無い時は、予約なしの会計と同じに扱う
const yoyakuNo = (ids, s) => !!s.bookingId && ids.has(s.bookingId);

// お客さまの id → { kai: 来た日の数, mae: 一番新しい来店 { date, time, staffId か staffName } }
export function raiten(st, today) {
  const m = new Map(), ids = new Set(st.bookings.map((b) => b.id));
  const kita = (custId, v) => {
    if (!custId || !isDate(v.date) || v.date > today) return;
    const o = m.get(custId) ?? { hi: new Set(), mae: null }, a = o.mae;
    o.hi.add(v.date); m.set(custId, o);
    if (!a || v.date > a.date || (v.date === a.date && v.time >= a.time)) o.mae = v; // 同じ時刻なら、後に見る会計
  };
  for (const b of st.bookings) if (b.kind !== 'block' && b.status === 'kita') kita(b.custId, { date: b.date, time: fun(b.start), staffId: b.staffId });
  for (const s of st.sales) if (s && !yoyakuNo(ids, s)) kita(s.custId, { date: s.date, time: fun(s.time), staffName: typeof s.staffName === 'string' ? s.staffName : '' });
  return (custId) => { const o = m.get(custId); return { kai: o?.hi.size ?? 0, mae: o?.mae ?? null }; };
}
