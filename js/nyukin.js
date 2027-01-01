// カード・QRの入金の記録と口（定め＝docs/gekkei-d1a.md・絵27。ポイント＝docs/uriage-h3a.md）。通帳の1行＝記録1本。売上・日締め・紙・集計・会計の中身は変えない
// 升＝（日・払い方）。まだ＝升の売上 − 生きた記録がその升から取った額。手数料＝uri − yen だけ
import { addDays, dow, isDate, toDate } from './ops.js';
import { henkinModori, henkinOf, henkinWari, kaku, okSale, tsukiMatome } from './regi.js';

const HARAI = { card: ['card'], qr: ['qr'], cardqr: ['card', 'qr'], point: ['point'] }, NMAX = 99999999, HABA = 92; // 両端を入れて93日
const ng = (msg, f) => ({ ok: false, msg, ...(f && { f }) });
const int = (v, a, z) => Number.isInteger(v) && v >= a && v <= z;
const itsu = (v) => !!v && typeof v === 'object' && isDate(v.date) && int(v.time, 0, 1439);
const ikiru = (r) => r.torikeshi === undefined;
const kataOk = (k) => typeof k === 'string' && Object.hasOwn(HARAI, k);
const kagi = (d, k) => d + '|' + k, hodoku = (g) => g.split('|');
const tasu = (m, g, yen) => m.set(g, (m.get(g) ?? 0) + yen);
const wa = (l) => l.reduce((n, v) => n + v, 0);

// ポイントの入金の設定（定め＝docs/uriage-h3a.md）。{ kime, ato:[[日, 真偽]…] }＝「この日の売上から」の履歴。無い＝ずっとお店が付けたポイント。形が外れる・無いのに記録だけ在る＝null（読めない）
export function pointYomu(st) {
  const p = st.pointNyukin;
  if (p === undefined) return Array.isArray(st.nyukin) && st.nyukin.some((r) => r?.kata === 'point') ? null : { kime: null, ato: [] };
  return p && typeof p === 'object' && KIME.includes(p.kime) && Array.isArray(p.ato)
    && p.ato.every((v, i) => Array.isArray(v) && v.length === 2 && isDate(v[0]) && v[1] === (i % 2 === 0) && (!i || p.ato[i - 1][0] < v[0])) ? p : null;
}
const pointHi = (p, d) => p.ato.findLast((v) => v[0] <= d)?.[1] ?? false; // その日の売上の設定。真＝後で入金がある
const kazoeru = (p, s) => (pointHi(p, s.date) ? ['card', 'qr', 'point'] : HARAI.cardqr); // その会計の、入金を数える払い方
// 受け取りのうち、後で入金がある分＝カード＋QR＋設定が真の日の会計のポイント。t＝その月の tsukiMatome
const ukeAto = (st, p, t, tsuki) => t.kata.card.yen + t.kata.qr.yen + (p.ato.length ? tsukiMatome({ ...st, sales: st.sales.filter((s) => pointHi(p, s.date)) }, tsuki + '-01', tsukiZ(tsuki)).kata.point.yen : 0);

// 会計1本の升を m に足す。ks＝数える払い方。返金が読めない＝false
function masuTasu(m, s, ks) {
  const l = henkinOf(s); if (l === null) return false;
  for (const k of ks) if (s.pays[k]) tasu(m, kagi(s.date, k), s.pays[k]);
  if (!l.length) return true;
  const modori = henkinModori(s); // お金が戻った取り消し＝引いたまま、取り消した日に足し戻す
  for (const h of l) if (ks.includes(h.kata) && (ikiru(h) || modori.some((v) => v.h === h))) tasu(m, kagi(h.date, h.kata), -wa(h.gyo.map((g) => g.yen)));
  for (const { h, yen } of modori) if (ks.includes(h.kata)) tasu(m, kagi(h.torikeshi.date, h.kata), yen);
  return true;
}
// 升ごとの売上。返金は返した払い方から、返した日に引く（店の設定 henkinHi は見ない）。{ ok, uri: Map('日|払い方' → 円) }
export function nyukinUri(st) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const p = pointYomu(st); if (!p) return ng('ポイントの設定を読めません。');
  const uri = new Map();
  for (const s of st.sales) if (!masuTasu(uri, s, kazoeru(p, s))) return ng('読めない返金があります。');
  return { ok: true, uri };
}

const okWake = (r) => Array.isArray(r.wake) && r.wake.every((w) => Array.isArray(w) && w.length === 3 && isDate(w[0]) && HARAI[r.kata].includes(w[1]) && Number.isSafeInteger(w[2]) && w[2] !== 0)
  && new Set(r.wake.map(([d, k]) => kagi(d, k))).size === r.wake.length && wa(r.wake.map((w) => w[2])) === r.uri;
const okGyo = (r) => !!r && typeof r === 'object' && typeof r.id === 'string' && !!r.id && kataOk(r.kata) && [r.kara, r.made, r.date].every((d) => isDate(d) && d >= '2000')
  && r.kara <= r.made && r.made <= addDays(r.kara, HABA) && r.made <= r.date && int(r.uri, 1, NMAX) && int(r.yen, 1, NMAX)
  && itsu({ date: r.iretaDate, time: r.iretaTime }) && r.made < r.iretaDate && r.date <= r.iretaDate && (ikiru(r) || itsu(r.torikeshi)) && okWake(r)
  && (r.zen === undefined || (r.zen === true && r.yen === r.uri)); // zen＝通帳の額は未記入（定め＝docs/zennyukin.md）。yen は売上と同じ額を仮に持つ
// 記録を読む。無い＝[]。1つでも形が外れたら null（読めない）
export function nyukinYomu(st) {
  const l = st.nyukin; if (l === undefined) return [];
  if (!Array.isArray(l) || !l.every(okGyo) || new Set(l.map((r) => r.id)).size !== l.length) return null;
  const naoshita = l.filter((r) => r.moto !== undefined);
  if (new Set(naoshita.map((r) => r.moto)).size !== naoshita.length) return null;
  return l.every((r, i) => r.moto === undefined || l.slice(0, i).some((v) => v.id === r.moto && !ikiru(v))) ? l : null;
}

const naka = (r, d) => d >= r.kara && d <= r.made;
// 升ごとのまだ。l＝数える生きた記録
const madaMap = (uri, l) => { const m = new Map(uri); for (const r of l) for (const [d, k, yen] of r.wake) tasu(m, kagi(d, k), -yen); return m; };
// 範囲（kata・kara・made）の升 [日, 払い方, まだ]。card の古い日 → qr の古い日。0の升は入れない
const hanni = (mada, a) => [...mada].map(([g, yen]) => [...hodoku(g), yen]).filter(([d, k, yen]) => yen !== 0 && HARAI[a.kata].includes(k) && naka(a, d))
  .sort((x, y) => (x[1] === y[1] ? (x[0] < y[0] ? -1 : 1) : x[1] === 'card' ? -1 : 1));
const nissu = (a, z) => Math.round((toDate(z) - toDate(a)) / 86400000);

// uri 円をどの升から取るか（定めの「取り方」①〜④）
function toru(mada, hoka, a) {
  const uchi = hanni(mada, a); if (wa(uchi.map((v) => v[2])) === a.uri) return uchi;
  const w = new Map(); let nokori = a.uri;
  const hiku = (d, k, yen) => { tasu(w, kagi(d, k), yen); nokori -= yen; };
  for (const [d, k, yen] of uchi) if (yen < 0) hiku(d, k, yen); // ①
  for (const [d, k, yen] of uchi) if (yen > 0 && nokori > 0) hiku(d, k, Math.min(yen, nokori)); // ②
  if (nokori > 0) { // ③ ほかの記録の期間に取り残された升。範囲に近い日から
    const tooi = (d) => (d < a.kara ? nissu(d, a.kara) : nissu(a.made, d));
    const soto = HARAI[a.kata].flatMap((k) => { const l = hoka.filter((r) => HARAI[r.kata].includes(k)); return [...mada].map(([g, yen]) => [...hodoku(g), yen]).filter(([d, q, yen]) => q === k && yen > 0 && !naka(a, d) && l.some((r) => naka(r, d))); });
    for (const [d, k, yen] of soto.sort((x, y) => tooi(x[0]) - tooi(y[0]) || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))) if (nokori > 0) hiku(d, k, Math.min(yen, nokori));
  }
  if (nokori > 0) hiku(a.made, HARAI[a.kata][0], nokori); // ④ まだが負になる
  return [...w].filter(([, yen]) => yen !== 0).map(([g, yen]) => [...hodoku(g), yen]);
}

const HIRAKI = '開き直して確かめてください。', YOMENAI = '入金の記録を読めません。', TOKEI = 'この端末の時計を確かめてください。';
const tokei = (a) => (isDate(a.today) && int(a.now, 0, 1439) ? null : ng(TOKEI));
const aite = (l, id) => { const r = l.find((v) => v.id === id); return !r ? ng('その入金がありません。') : ikiru(r) ? { ok: true, r } : ng('この入金は、もう取り消されています。'); };
function kikanDame(a) { // 期間だけの断り。画面がまだを出す前にも使う
  if (!kataOk(a.kata)) return ng('カードかQRかを選んでください。', 'kata');
  if (!isDate(a.kara) || !isDate(a.made)) return ng('売上の期間を入れてください。', isDate(a.kara) ? 'made' : 'kara');
  return null;
}
function hiDame(a) {
  const k = kikanDame(a); if (k) return k;
  if (!isDate(a.date)) return ng('入金日を入れてください。', 'date');
  const f = ['kara', 'made', 'date'].find((v) => a[v] < '2000'); if (f) return ng('日付の年を確かめてください。', f);
  if (a.kara > a.made) return ng('期間の初めと終わりが逆です。', 'made');
  if (a.made > addDays(a.kara, HABA)) return ng('期間は93日までです。', 'made');
  if (a.made >= a.today) return ng('期間の終わりは、昨日までにしてください。', 'made');
  if (a.date < a.made) return ng('入金日は、期間の終わりの日からにしてください。', 'date');
  return a.date > a.today ? ng('入金日は、今日までにしてください。', 'date') : null;
}
// 期間のまだの和 { ok, nokori }。a＝{ kata, kara, made, moto? }。moto＝直す元の行（その行の分を戻して数える）
export function nyukinNokori(st, a) {
  const l = nyukinYomu(st); if (!l) return ng(YOMENAI);
  const k = kikanDame(a); if (k) return k;
  const u = nyukinUri(st); if (!u.ok) return u;
  return { ok: true, nokori: wa(hanni(madaMap(u.uri, l.filter((r) => ikiru(r) && r.id !== a.moto)), a).map((v) => v[2])) };
}

// 打つ・直すの中身。a＝{ id, kata, kara, made, uri, yen, date, mita, mitometa, today, now }。moto＝直す元の id（打つ時は undefined）
function ireru(st, a, moto) {
  const l = nyukinYomu(st); if (!l) return ng(YOMENAI);
  if (typeof a.id !== 'string' || !a.id || a.id === moto) return ng(HIRAKI); // 新しい行には新しい id
  if (l.some((r) => r.id === a.id)) return { ok: true }; // 2度押し
  const t = tokei(a); if (t) return t;
  const m = moto === undefined ? null : aite(l, moto); if (m && !m.ok) return m;
  const h = hiDame(a); if (h) return h;
  if (!int(a.uri, 1, NMAX)) return ng('売上は1円から99,999,999円までで入れてください。', 'uri');
  if (!int(a.yen, 1, NMAX)) return ng('通帳に入った額は1円から99,999,999円までで入れてください。', 'yen');
  if (a.zen !== undefined && (a.zen !== true || a.yen !== a.uri || (m ? !m.r.zen : a.mita !== a.uri))) return ng(HIRAKI); // 未記入の印は、売上のまま入れた物と、それを直す時だけ
  const u = nyukinUri(st); if (!u.ok) return u;
  if (a.kata === 'point' && m?.r.kata !== 'point' && st.pointNyukin === undefined) return ng('開いている間に、ポイントの設定が変わりました。');
  const hoka = l.filter((r) => ikiru(r) && r !== m?.r), mada = madaMap(u.uri, hoka), nokori = wa(hanni(mada, a).map((v) => v[2]));
  if (a.mita !== nokori) return ng('開いている間に、売上が変わりました。');
  const kiku = [...(a.uri > nokori ? [`売上 ${kaku(a.uri)} は、この期間のまだの売上 ${kaku(nokori)} より多いです。`] : []), ...(a.yen > a.uri ? [`通帳に入った額 ${kaku(a.yen)} は、売上 ${kaku(a.uri)} より多いです。`] : [])];
  if (kiku.some((v) => !Array.isArray(a.mitometa) || !a.mitometa.includes(v))) return { ...ng(kiku.join('')), kiku }; // 額の入った文を認めた時だけ通す
  const r = { id: a.id, kata: a.kata, kara: a.kara, made: a.made, uri: a.uri, yen: a.yen, wake: toru(mada, hoka, a), date: a.date, iretaDate: a.today, iretaTime: a.now, ...(a.zen && { zen: true }), ...(m && { moto }) };
  if (m) m.r.torikeshi = { date: a.today, time: a.now };
  st.nyukin = [...l, r]; return { ok: true };
}
export const nyukinIre = (st, a) => ireru(st, a);
export const nyukinNaosu = (st, a) => ireru(st, a, a.moto ?? null);
export function nyukinYame(st, a) {
  const l = nyukinYomu(st); if (!l) return ng(YOMENAI);
  const t = tokei(a); if (t) return t;
  const m = aite(l, a.id); if (!m.ok) return m;
  m.r.torikeshi = { date: a.today, time: a.now }; return { ok: true };
}

// 期間の決め（定め＝docs/gekkei-d1b1.md）。期間の終わりの日を出す。z＝月末が何日か。w0〜w6＝毎週その曜日（0＝日）
const OWARI = { 1: (z) => [z], 2: (z) => [15, z], 3: (z) => [10, 20, z], a3: (z) => [9, 19, z - 1], a6: (z) => [4, 9, 14, 19, 24, z - 1] };
export const KIME = [...Object.keys(OWARI), ...[0, 1, 2, 3, 4, 5, 6].map((w) => 'w' + w)];
// 店の設定を読む。欄が無い＝初めの形・形が外れる＝null
export function nyukinSettei(shop) {
  const n = shop.nyukin; if (n === undefined) return { matome: false, card: '2', qr: '2' };
  return n && typeof n.matome === 'boolean' && KIME.includes(n.card) && KIME.includes(n.qr) ? { matome: n.matome, card: n.card, qr: n.qr } : null;
}
// その月に終わりの日が在る期間を全部 [[初め, 終わり]…]。初めは前の月に入ってよい。どの日も、ちょうど1つの期間に入る
const tsukiZ = (m) => addDays(addDays(m + '-28', 4).slice(0, 7) + '-01', -1); // その月の終わりの日
export function nyukinKikan(s, tsuki) {
  const hi = (m) => { // その月の終わりの日の一覧
    const z = +tsukiZ(m).slice(8), d = (i) => m + '-' + String(i).padStart(2, '0');
    return s[0] === 'w' ? Array.from({ length: z }, (_, i) => d(i + 1)).filter((v) => dow(v) === +s[1]) : OWARI[s](z).map(d);
  };
  let mae = hi(addDays(tsuki + '-01', -1).slice(0, 7)).at(-1);
  return hi(tsuki).map((made) => { const kara = addDays(mae, 1); mae = made; return [kara, made]; });
}
// まだの行の案内（定め＝docs/gekkei-d1b2b.md）。生きた記録が取った升が負＝naoshi（和が正でも付ける・aite に相手の記録を全部、別の月の物も）。取っていない升が負＝henkin（和が0以下の時だけ）
export const NAZE = { naoshi: '済みの入金と売上が合いません。その入金の期間か売上を直す・取り消す、または次の期間と合わせて打ってください。', henkin: '次の期間と合わせて打ってください。' };
function annai(iki, nokori, uri) {
  const totta = (r, d, k) => r.wake.some((w) => w[0] === d && w[1] === k), fu = nokori.filter((v) => v[2] < 0);
  const aite = iki.filter((r) => fu.some(([d, k]) => totta(r, d, k))).map(({ id, kata, kara, made }) => ({ id, kata, kara, made }));
  const henkin = uri <= 0 && fu.some(([d, k]) => !iki.some((r) => totta(r, d, k)));
  return { naze: [...(aite.length ? ['naoshi'] : []), ...(henkin ? ['henkin'] : [])], aite };
}
// まだの行に見せる期間（定め＝docs/gekkei-d2v2a.md）。済みの入金で片付いた日を、初めと終わりの端からだけ外す。一部だけ入った入金の日は外さない。
// kasanari＝外した後もまだ済みの入金と重なる時だけ：重なる日にまだが在る 'mo'／無い 'nozoku'
function miseru(iki, nokori, { kata, kara, made }) {
  const aru = (r, k) => HARAI[r.kata].includes(k), ks = HARAI[kata], kasanaru = (r) => r.kara <= made && r.made >= kara;
  const aite = iki.filter((r) => ks.some((k) => aru(r, k)) && kasanaru(r)), zumi = new Set(aite.filter((r) => !nokori.some(([d, k]) => aru(r, k) && naka(r, d))));
  const hazusu = (d) => { const l = aite.filter((r) => naka(r, d)); return l.every((r) => zumi.has(r)) && ks.every((k) => l.some((r) => aru(r, k))); };
  while (kara < made && hazusu(kara)) kara = addDays(kara, 1);
  while (kara < made && hazusu(made)) made = addDays(made, -1);
  const l = aite.filter(kasanaru);
  return { kara, made, kasanari: !l.length ? null : nokori.some(([d]) => l.some((r) => naka(r, d))) ? 'mo' : 'nozoku' };
}
// 入金を打つ時に渡す期間（定め＝docs/gekkei-d2c0.md）。見せる期間と同じ。ただし終わりが見ている月から外れる時は元の終わり＝打った行が隣の月の表へ移らない
const utsuKikan = (mise, made, tsuki) => ({ kara: mise.kara, made: mise.made.slice(0, 7) === tsuki ? mise.made : made });
// 手数料の引き算。両方が1〜99,999,999の整数の時だけ（負＝入った額の方が多い）。ほかは null
export const nyukinTesu = (uri, yen) => (int(uri, 1, NMAX) && int(yen, 1, NMAX) ? uri - yen : null);
// 升（日・払い方）が、今の設定でどの月の表に出るか＝その日が入る期間の終わりの月
const deruTsuki = (s, p) => {
  const owari = new Map(); // 締め日と月ごとに、最後の期間の終わりを1回だけ数える
  return (d, k) => { const m = d.slice(0, 7), kime = k === 'point' ? p.kime : s.matome ? s.card : s[k], g = kime + '|' + m; if (!owari.has(g)) owari.set(g, nyukinKikan(kime, m).at(-1)[1]); return owari.get(g) >= d ? m : addDays(tsukiZ(m), 1).slice(0, 7); };
};
// その月に終わるポイントの期間の、全部の日で「後で入金がある」か（定め＝docs/uriage-h3b1.md の3）。1日でも違う・設定が無い・読めない＝偽
export function pointZenbu(st, tsuki) {
  const p = pointYomu(st); if (!p?.kime) return false;
  const k = nyukinKikan(p.kime, tsuki), kara = k[0][0], made = k.at(-1)[1];
  return pointHi(p, kara) && !p.ato.some(([d, v]) => !v && d > kara && d <= made);
}
// ポイントの入金の設定を保存する（定め＝docs/uriage-h3a2.md・遅らせる時は uriage-h3a3.md）。a＝{ ato, kara, kime, mita, mitometa, today }。通れば { ok, hajime }＝kara の日に効いている行の日（無ければ null）
const onaji = (p, v) => !!v && typeof v === 'object' && JSON.stringify([p.kime, p.ato]) === JSON.stringify([v.kime, v.ato]);
const nenIru = (today, l) => l.some((d) => d.slice(0, 4) !== today.slice(0, 4)); // 1つの文の中に今日と違う年が在れば、全部に年を付ける
export function savePoint(st, a) {
  if (!isDate(a.today)) return ng(TOKEI);
  if (typeof a.ato !== 'boolean') return ng('ポイントの入金を選んでください。');
  if (a.ato && !KIME.includes(a.kime)) return ng('締め日を選んでください。');
  if (!isDate(a.kara) || a.kara < '2000' || a.kara > a.today) return ng('いつの売上からかを選んでください。');
  const l = nyukinYomu(st); if (l === null) return ng(YOMENAI);
  const mae = pointYomu(st); if (!mae) return ng('ポイントの設定を読めません。');
  const nokosu = mae.ato.filter((v) => v[0] < a.kara);
  // 遅らせる時（今の履歴の一番後の行が kara より前で、同じ真偽）だけ、その行を外して kara から始め直す。modoru＝戻る期間の初めの日
  const modoru = nokosu.length && nokosu.length === mae.ato.length && nokosu.at(-1)[1] === a.ato ? nokosu.at(-1)[0] : null, moto = modoru ? nokosu.slice(0, -1) : nokosu;
  const ima = { kime: a.ato ? a.kime : mae.kime, ato: a.ato === (moto.at(-1)?.[1] ?? false) ? moto : [...moto, [a.kara, a.ato]] };
  const ok = { ok: true, hajime: ima.ato.at(-1)?.[0] ?? null };
  if (onaji(ima, mae)) return ok; // 2度押し・2台で同じ物
  if (st.pointNyukin === undefined ? a.mita !== null : !onaji(mae, a.mita)) return ng('開いている間に、ポイントの設定が変わりました。閉じて、もう一度開いてください。');
  const go = { ...st, pointNyukin: ima }; if (!pointYomu(go)) return ng('ポイントの設定を読めません。');
  const s = nyukinSettei(st.shop); if (s === null) return ng('入金の期間の設定を読めません。選び直してください。');
  const u = nyukinUri(st), v = nyukinUri(go); if (!u.ok) return u; if (!v.ok) return v;
  const iki = l.filter(ikiru), hiJi = (...hi) => { const nen = nenIru(a.today, hi); return hi.map((d) => (nen ? d.slice(0, 4) + '/' : '') + +d.slice(5, 7) + '/' + +d.slice(8)); };
  if (!a.ato || modoru) { // お店のポイントに替わる会計の升を、入金の記録が取っていれば断る。案内の日＝偽にする時は一番後・遅らせる時は一番前の会計の日
    const toru = new Set(iki.flatMap((r) => r.wake.map(([d, k]) => kagi(d, k)))); let hi = '';
    for (const k of st.sales) if ((!hi || (a.ato ? k.date < hi : k.date > hi)) && pointHi(mae, k.date) && !pointHi(ima, k.date)) { const m = new Map(); masuTasu(m, k, HARAI.point); if ([...m].some(([g, yen]) => yen !== 0 && toru.has(g))) hi = k.date; }
    if (hi && a.ato) { const [s0] = hiJi(hi); return ng(`${s0} の売上の入金が打ってあります。${s0} までの日を選ぶか、先にその入金を取り消してください。`); }
    if (hi) {
      const tsugi = addDays(hi, 1), dame = tsugi > a.today, [h0, t0] = dame ? hiJi(hi) : hiJi(hi, tsugi);
      return ng(`${h0} までの売上の入金が打ってあります。${dame ? '先にその入金を取り消してください。' : t0 + ' からの日を選んでください。'}`);
    }
  }
  const kiku = [];
  if (modoru) kiku.push(`${hiJi(...new Set([modoru, addDays(a.kara, -1)])).join('〜')} の売上は、${a.ato ? 'お店が付けたポイント' : '後で入金があるポイント'}に戻ります。`);
  if (a.kara < a.today || modoru || (mae.kime && mae.kime !== ima.kime)) { // まだの額が変わる月が在れば確かめる
    const tsuki = (uri, p) => { const m = new Map(), deru = deruTsuki(s, p); for (const [g, yen] of madaMap(uri, iki)) if (yen) tasu(m, deru(...hodoku(g)), yen); return m; };
    const A = tsuki(u.uri, mae), B = tsuki(v.uri, ima), chigau = [...new Set([...A.keys(), ...B.keys()])].filter((m) => (A.get(m) ?? 0) !== (B.get(m) ?? 0)).sort();
    if (chigau.length) {
      const hashi = [...new Set([chigau[0], chigau.at(-1)])], nen = nenIru(a.today, hashi), goukei = (M) => wa(chigau.map((m) => M.get(m) ?? 0));
      const na = `${hashi.map((m) => (nen ? m.slice(0, 4) + '年' : '') + +m.slice(5) + '月').join('〜')}の まだの額`;
      kiku.push(goukei(A) === goukei(B) ? na + 'の、月ごとの分かれ方が変わります。' : `${na}が ${kaku(goukei(A))}→${kaku(goukei(B))} に変わります。`);
    }
  }
  if (kiku.some((t) => !Array.isArray(a.mitometa) || !a.mitometa.includes(t))) return { ...ng(kiku.join('')), kiku };
  st.pointNyukin = ima; return ok;
}
// 入金の表（定め＝docs/gekkei-d1b2a.md）。読むだけ。済み＝終わりの日がその月の生きた記録、まだ＝今の設定の期間ごとの升のまだの和
export function nyukinHyou(st, tsuki, today) {
  if (typeof tsuki !== 'string' || !/^\d{4}-\d\d$/.test(tsuki) || !isDate(tsuki + '-01') || !isDate(today)) return ng(TOKEI);
  const l = nyukinYomu(st); if (l === null) return ng(YOMENAI);
  const s = nyukinSettei(st.shop); if (s === null) return ng('入金の期間の設定を読めません。選び直してください。');
  const u = nyukinUri(st), p = pointYomu(st); if (!u.ok) return u;
  const iki = l.filter(ikiru), masu = madaMap(u.uri, iki);
  // 済みの行の、合わない分（負の升）が出ている月（定め＝docs/gekkei-d2b2.md）
  const deru = deruTsuki(s, p);
  const doko = (wake) => [...new Set(wake.filter(([d, k]) => masu.get(kagi(d, k)) < 0).map(([d, k]) => deru(d, k)))].sort();
  const sumi = iki.filter((r) => r.made.slice(0, 7) === tsuki).map(({ id, kata, kara, made, uri, yen, date, wake, zen }) => ({ id, kata, kara, made, uri, tesu: zen ? null : uri - yen, yen, date, zen: !!zen, ichibu: false, uteru: false, tochuu: false, naze: [], aite: [], doko: doko(wake), utsu: null }));
  const mada = [...(s.matome ? [['cardqr', s.card]] : [['card', s.card], ['qr', s.qr]]), ...(p.kime ? [['point', p.kime]] : [])].flatMap(([kata, kime]) => nyukinKikan(kime, tsuki).flatMap(([kara, made]) => {
    const han = { kata, kara, made }, nokori = hanni(masu, han); if (!nokori.length) return []; // ＋と−で和が0の行は出す
    const uri = wa(nokori.map((v) => v[2])), ichibu = iki.some((r) => r.wake.some(([d, k]) => HARAI[kata].includes(k) && naka(han, d))), mise = miseru(iki, nokori, han);
    // tochuu＝期間の途中でも、昨日までのまだが在る行（定め＝docs/gekkei-d2f.md）。「次の期間と合わせて」は釦と食い違うので付けない
    const tochuu = made >= today && wa(nokori.filter(([d]) => d < today).map((v) => v[2])) >= 1, an = annai(iki, nokori, uri); if (tochuu) an.naze = an.naze.filter((v) => v !== 'henkin');
    return [{ id: null, ...han, uri, tesu: null, yen: null, date: null, ichibu, uteru: made < today && uri >= 1, tochuu, ...an, mise, doko: [], utsu: utsuKikan(mise, made, tsuki) }];
  }));
  const jun = Object.keys(HARAI), gyo = [...sumi, ...mada].sort((a, b) => (a.kara < b.kara ? -1 : a.kara > b.kara ? 1 : jun.indexOf(a.kata) - jun.indexOf(b.kata)));
  const haitta = wa(sumi.map((r) => r.yen)), mi = sumi.filter((r) => r.zen), tesu = wa(sumi.filter((r) => !r.zen).map((r) => r.tesu)), nokori = wa(mada.map((r) => r.uri)), uri = haitta + tesu + nokori;
  // この月の日の額のうち、後の月の表に出る分 [[月, 円]…]（定め＝docs/gekkei-d2g.md）。まだ＝期間の終わりの月・済み＝記録の終わりの月。合計には入れない
  const ato = new Map(), okuri = (d, m, yen) => { if (d.slice(0, 7) === tsuki && m > tsuki) tasu(ato, m, yen); };
  for (const [g, yen] of masu) { const [d, k] = hodoku(g); okuri(d, deru(d, k), yen); }
  for (const r of iki) for (const [d, , yen] of r.wake) okuri(d, r.made.slice(0, 7), yen);
  const t = tsukiMatome(st, tsuki + '-01', tsukiZ(tsuki));
  return { ok: true, uri, tesu, haitta, mikinyu: [mi.length, wa(mi.map((r) => r.yen))], mada: nokori, chigau: !t.ok || !t.kata || ukeAto(st, p, t, tsuki) !== uri, gyo, ato: [...ato].filter((v) => v[1] >= 1).sort() };
}
// 受け取りのカード＋QR（日付で数える）と、入金の表の売上（期間の終わりの月で数える）が違う訳の実額（定め＝docs/uriage-h1c.md の7）。割り算も引き算の残りも使わない
// mae・saki＝前の月まで・次の月からの日の売上で、この表に入る分／ato・sumi＝この月の日の売上で、次の月から・前の月までの表に出る分／henkin＝返金を引く日の違い（受け取りは hi、入金は返した日）
export function nyukinZure(st, tsuki) { const r = zureNaka(st, tsuki); return r.ok ? { ok: true, ...r.z } : r; }
// z＝全部の払い方・pz＝そのうちポイントの分（紙にポイントの名を出すかを決めるだけ）
function zureNaka(st, tsuki) {
  const l = nyukinYomu(st), s = nyukinSettei(st.shop), u = nyukinUri(st), p = pointYomu(st);
  if (l === null || s === null) return ng(YOMENAI);
  if (!u.ok) return u;
  const iki = l.filter(ikiru), deru = deruTsuki(s, p), z = { mae: 0, saki: 0, ato: 0, sumi: 0, henkin: 0 }, pz = { ...z }, kono = (d) => d.slice(0, 7) === tsuki;
  const tasuZ = (na, k, yen) => { z[na] += yen; if (k === 'point') pz[na] += yen; };
  const oku = (d, k, m, yen) => { if (m === tsuki) { if (!kono(d)) tasuZ(d < tsuki ? 'mae' : 'saki', k, yen); } else if (kono(d)) tasuZ(m > tsuki ? 'ato' : 'sumi', k, yen); };
  for (const [g, yen] of madaMap(u.uri, iki)) { const [d, k] = hodoku(g); oku(d, k, deru(d, k), yen); }
  for (const r of iki) for (const [d, k, yen] of r.wake) oku(d, k, r.made.slice(0, 7), yen);
  const chigau = (v, kata, tasuHi, hikuHi, yen) => { if (kazoeru(p, v).includes(kata)) tasuZ('henkin', kata, (kono(tasuHi) ? yen : 0) - (kono(hikuHi) ? yen : 0)); };
  for (const v of st.sales) {
    for (const { h, yen, hi } of henkinWari(v)) chigau(v, h.kata, h.date, hi, yen);
    for (const { h, yen } of henkinModori(v)) chigau(v, h.kata, h.date, h.torikeshi.date, yen); // お金が戻った返金は、受け取りには無い
  }
  return { ok: true, z, pz };
}
// 売上報告書の受け取りのポイントを、会計の日の設定で2つに分ける（定め＝docs/uriage-h3c.md）。設定を読めない＝null
// ari＝紙に「後で入金がある」ポイントの行を出す月か・zenbu＝その月の全部の日が真か。入金の記録や締め日を読めない時は、設定と受け取りだけで決める
export function pointTsuki(st, tsuki, today) {
  const p = pointYomu(st); if (!p) return null;
  const a = tsuki + '-01', z = tsukiZ(tsuki), wake = (v) => tsukiMatome({ ...st, sales: st.sales.filter((s) => pointHi(p, s.date) === v) }, a, z).kata.point;
  const ato = wake(true), mise = wake(false), hajime = pointHi(p, a), naka = p.ato.filter(([d]) => d > a && d <= z);
  const gyoAru = () => { const h = nyukinHyou(st, tsuki, today); return h.ok && h.gyo.some((g) => g.kata === 'point'); }, zureAru = () => { const r = zureNaka(st, tsuki); return r.ok && Object.values(r.pz).some((v) => v !== 0); };
  return { ato, mise, zenbu: hajime && !naka.length, ari: hajime || naka.some((v) => v[1]) || ato.count !== 0 || ato.yen !== 0 || gyoAru() || zureAru() };
}
