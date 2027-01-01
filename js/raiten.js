// お客さまの来店を数える・並べる。予約の来店と、予約なしの会計（定め＝docs/regi-2a4.md・regi-2a4b.md）。読むだけ
import { isDate, hm, md, addDays } from './ops.js';
import { nokoruGaku } from './regi.js';

const fun = (v) => (Number.isInteger(v) && v >= 0 && v < 1440 ? v : -1); // 時刻だけ読めない物は、その日の一番早い物

// 予約の会計か（予約の日で数えるので、会計の日では数えない）。予約がどこにも無い時は、予約なしの会計と同じに扱う
const yoyakuNo = (ids, s) => !!s.bookingId && ids.has(s.bookingId);

// お客さまの id → { kai: 来た日の数, hajime: 一番早い来た日, mae: 一番新しい来店 { date, time, staffId か staffName } }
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
  return (custId) => { const o = m.get(custId); return { kai: o?.hi.size ?? 0, hajime: o ? [...o.hi].sort()[0] : null, mae: o?.mae ?? null }; };
}

// 会計の来店が、前回からどれだけ空いたか。「3週間」の字。前回が無い・分からない時は ''（定め＝docs/zenkai.md）
export function zenkaiKara(st, s) {
  const b = s.bookingId && st.bookings.find((v) => v.id === s.bookingId), d = b ? b.date : s.date;
  if (!s.custId || !isDate(d)) return '';
  const z = raiten(st, addDays(d, -1))(s.custId).mae?.date; if (!z) return '';
  const hi = Math.round((Date.parse(d) - Date.parse(z)) / 864e5), t = (v) => v.slice(0, 4) * 12 + +v.slice(5, 7), m = t(d) - t(z) - (d.slice(8) < z.slice(8) ? 1 : 0), y = Math.floor(m / 12);
  return hi < 14 ? `${hi}日` : m < 3 ? `${Math.round(hi / 7)}週間` : `${y ? y + '年' : ''}${m % 12 ? (m % 12) + 'ヶ月' : ''}`;
}

// (お客さまの id, 日) → その日の来店が何回目か。来た日と、今日から先の「まだ」の予約の日を数える（定め＝docs/nankaime.md）。分からなければ null
export function nankaime(st, today) {
  const m = new Map(), ids = new Set(st.bookings.map((b) => b.id)), add = (c, d) => { if (c && isDate(d)) m.set(c, (m.get(c) ?? new Set()).add(d)); };
  for (const b of st.bookings) if (b.kind !== 'block' && (b.status === 'kita' ? b.date <= today : b.status === 'yoyaku' && b.date >= today)) add(b.custId, b.date);
  for (const s of st.sales) if (s && !yoyakuNo(ids, s) && s.date <= today) add(s.custId, s.date);
  return (custId, d) => (custId && isDate(d) ? { kai: [...(m.get(custId) ?? [])].filter((x) => x < d).length + 1, aru: !!m.get(custId)?.has(d) } : null);
}

// 日にちの字。今年でない時だけ年を付ける。mijikai＝曜日なし（定め＝docs/konai-3.md）
export const hiJi = (d, today, mijikai) => (d.slice(0, 4) === today.slice(0, 4) ? '' : d.slice(0, 4) + '年') + (mijikai ? md(d).replace(/（.*$/, '') : md(d));

// 過ぎた予約を開いた時の知らせの2行。b＝保存してある日と始まり
export function sugiJi(b, today, now) {
  const mae = b.date < today, m = Math.max(0, now - b.start), h = Math.floor(m / 60);
  return [`${mae ? hiJi(b.date, today) : ''}${hm(b.start)} の予約の時間を過ぎました`, mae ? '来たかどうかを選んでください。' : `${h ? h + '時間' : ''}${m % 60 || !h ? (m % 60) + '分' : ''}たっています。`];
}

// 来なかった予約。kai＝回数、ji＝カルテの行の字、saigo＝一番新しい読める1つの字（無ければ null）
export function konaiKazu(st, custId, today) {
  const l = custId ? st.bookings.filter((b) => b.kind !== 'block' && b.custId === custId && b.status === 'konai') : [];
  const y = l.filter((b) => isDate(b.date)).sort((a, b) => b.date.localeCompare(a.date) || fun(b.start) - fun(a.start)), nai = l.length - y.length, s = y[0];
  const hi = [...y.slice(0, 3).map((b) => hiJi(b.date, today, true)), ...(nai && y.length < 4 ? [`日にちが読めない${nai}回`] : [])].join('・') + (y.length > 3 ? ' ほか' : '');
  return { kai: l.length, ji: l.length + '回' + (hi && `（${hi}）`), saigo: s ? [hiJi(s.date, today) + (fun(s.start) < 0 ? '' : hm(s.start)), s.menuName].filter(Boolean).join(' ') : null };
}

// 会計の行の名前。割引は出さない。1つも読めなければ空
export const namae = (s) => (Array.isArray(s.lines) ? s.lines : []).filter((l) => l && l.src !== 'disc' && typeof l.name === 'string' && l.name).map((l) => l.name + (l.qty > 1 ? `×${l.qty}` : '')).join('、');

// カルテの「来店の記録」。gyo＝新しい順（日にちが読めない物は最後）、goukei＝会計の和（会計が無ければ undefined・1件でも読めない、結べない、二重なら null）
// 行の gaku も同じ。額は返金を引いた後（会計なし＝undefined・読めない＝null）
export function kiroku(st, custId) {
  const ids = new Set(st.bookings.map((b) => b.id)), sales = st.sales.filter(Boolean), gyo = [];
  let goukei;
  const tasu = (n) => { goukei = n === null || goukei === null ? null : (goukei ?? 0) + n; };
  const add = (v, d, tm) => gyo.push({ ...v, date: isDate(d) ? d : null, time: fun(tm) });
  for (const b of st.bookings) {
    if (b.kind === 'block' || b.custId !== custId) continue;
    const l = sales.filter((s) => s.bookingId === b.id), gaku = !l.length ? undefined : l.length === 1 ? nokoruGaku(l[0]) : null;
    if (l.length) tasu(gaku);
    add({ bookingId: b.id, b, name: (l.length === 1 && namae(l[0])) || b.menuName || '', gaku }, b.date, b.start);
  }
  for (const s of sales) {
    if (s.custId !== custId || yoyakuNo(ids, s)) continue;
    const gaku = nokoruGaku(s); tasu(s.bookingId ? null : gaku);
    add({ saleId: s.id, name: namae(s) || '名前が読めません', staffName: typeof s.staffName === 'string' ? s.staffName : '', gaku }, s.date, s.time);
  }
  gyo.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || b.time - a.time);
  return { gyo, goukei };
}
