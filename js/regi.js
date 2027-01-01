// 会計の決まり（定め＝docs/regi-1.md・regi-1b.md・regi-2a2.md・regi-3a.md・regi-3a2.md・regi-3c1.md・regi-3c2.md）。円は整数だけ。読めない数を 0 とは呼ばない。
import { isDate, LIVE, num, resiOf, TOROKU } from './ops.js';
const MAX = 9999999, PAYS = ['genkin', 'card', 'qr', 'point'], KBN = ['sejutsu', 'shohin'];
export const WARI = ['wakeru', 'tantou', 'mise'];
const ng = (msg, f) => ({ ok: false, msg, ...(f && { f }) });
const int = (v, a, z) => Number.isInteger(v) && v >= a && v <= z;
const kara = (v) => v === null || v === undefined || v === '';
export const kbnOf = (m) => m?.kbn ?? 'sejutsu'; // 区分の無い古いメニューは施術
export const paid = (st, bookingId) => st.sales.some((s) => s.bookingId === bookingId);

// 行 → 合計と うち消費税（1会計に1回・1円未満は切り捨て）
export function goukei(lines) {
  if (!Array.isArray(lines) || !int(lines.length, 1, 50)) return ng('会計の行を確かめてください。', 'lines');
  const kei = { sejutsu: 0, shohin: 0 }, hiku = { sejutsu: 0, shohin: 0 };
  let mono = 0;
  for (const l of lines) {
    if (!l || !KBN.includes(l.kbn) || !int(l.qty, 1, 99)) return ng('会計の行を確かめてください。', 'lines');
    const [a, z] = l.src === 'disc' ? [-MAX, -1] : l.src === 'fee' ? [1, MAX] : l.src === 'bk' || l.src === 'menu' ? [0, MAX] : [1, 0];
    if (!int(l.price, a, z)) return ng('金額を確かめてください。', 'lines');
    if (l.src === 'disc') hiku[l.kbn] -= l.price * l.qty; else { mono++; kei[l.kbn] += l.price * l.qty; }
  }
  if (!mono) return ng('割引だけの会計はできません。', 'lines');
  for (const k of KBN) if (hiku[k] > kei[k]) return ng(`割引が、${k === 'sejutsu' ? '施術' : '商品'}の金額より大きくなっています。`, 'lines');
  const total = kei.sejutsu + kei.shohin - hiku.sejutsu - hiku.shohin;
  if (!int(total, 0, MAX)) return ng('合計が大きすぎます。', 'lines');
  return { ok: true, total, tax: Math.floor((total * 10) / 110) };
}
// 画面と保存で同じ1本
export function calc(lines, pays, azukari) {
  const g = goukei(lines);
  if (!g.ok) return g;
  if (!pays || PAYS.some((k) => !int(pays[k], 0, MAX))) return ng('支払いの金額を確かめてください。', 'pays');
  if (PAYS.reduce((n, k) => n + pays[k], 0) !== g.total) return ng('支払いの合計が、会計の合計と合いません。', 'pays');
  if (!pays.genkin) return azukari === null ? { ...g, otsuri: null } : ng('現金が無い会計に、お預かりは入れられません。', 'azukari');
  if (!int(azukari, pays.genkin, MAX)) return ng('お預かりを、現金の金額以上で入れてください。', 'azukari');
  return { ...g, otsuri: azukari - pays.genkin };
}

// 支払い方を押した時。選んだ中で最初の物が「残り全部」＝打つ額を持たない（役が替わった時に、前に打った額を戻さない）
export const PNAME = { genkin: '現金', card: 'カード', qr: 'QR', point: 'ポイント' };
const yaku = (on) => PAYS.find((k) => on.includes(k)) ?? null;
export function oshita(on, gaku, k) {
  const n = PAYS.filter((x) => (x === k ? !on.includes(k) : on.includes(x))), y = yaku(n);
  return { on: n, gaku: Object.fromEntries(n.filter((x) => x !== y).map((x) => [x, gaku[x] ?? ''])) };
}
// お預かりの候補。現金より大きい、一番近い千円の倍と1万円の倍
export const kouho = (n) => [...new Set([1000, 10000].map((k) => (Math.floor(n / k) + 1) * k))].filter((v) => v <= MAX);
// 選んだ支払い方と打った字 → それぞれの額・残り・おつり。読めない額を0にしない（null のまま止める）
export function shiharai(total, on, gaku, azu) {
  const o = { ok: false, y: yaku(on), pays: Object.fromEntries(PAYS.map((k) => [k, 0])), nokori: null, azukari: null, otsuri: null };
  if (!int(total, 0, MAX)) return { ...o, msg: '' };
  if (!total) return { ...o, ok: true, y: null, nokori: 0 };
  if (!o.y) return { ...o, nokori: total, msg: '支払い方を選んでください。' };
  const hoka = PAYS.filter((k) => k !== o.y && on.includes(k));
  for (const k of hoka) o.pays[k] = num(gaku[k]) || null;
  const nai = hoka.find((k) => o.pays[k] === null);
  if (nai) return { ...o, pays: { ...o.pays, [o.y]: null }, msg: `${PNAME[nai]}の金額を入れてください。` };
  const rest = total - hoka.reduce((n, k) => n + o.pays[k], 0);
  if (rest < 0) return { ...o, pays: { ...o.pays, [o.y]: null }, nokori: rest, msg: `支払いが ¥${(-rest).toLocaleString('ja-JP')} 多いです。`, aka: true };
  o.pays[o.y] = rest; o.nokori = 0;
  if (!rest) return { ...o, msg: `${PNAME[o.y]}は0円です。使わないなら外してください。` };
  if (!o.pays.genkin) return { ...o, ok: true };
  o.azukari = kara(azu) ? null : num(azu);
  if (o.azukari === null) return { ...o, msg: kara(azu) ? 'お預かりを入れてください。' : 'お預かりの金額を確かめてください。', aka: !kara(azu) };
  if (o.azukari < o.pays.genkin) return { ...o, msg: 'お預かりが足りません。', aka: true };
  return { ...o, ok: true, otsuri: o.azukari - o.pays.genkin };
}
// 会計しようとしている予約が、今も会計できるか。保存の時も画面も、この1本で見る。moto＝開いた時の予約
export function yoyakuDou(st, a, today) {
  const b = st.bookings.find((x) => x.id === a.bookingId), no = (kind, msg) => ({ kind, msg });
  if (!b || b.kind !== 'cust') return no('nai', 'この予約は見つかりません。');
  if (paid(st, b.id)) return no('sumi', '会計済みです。');
  if (!LIVE.includes(b.status)) return no('nai', '取り消し・来なかった の予約は会計できません。');
  if (b.date > today) return no('nai', '明日からの予約は、まだ会計できません。');
  if (a.moto && ['staffId', 'menuId', 'custId'].some((k) => (b[k] || null) !== (a.moto[k] || null))) return no('kawari', '予約が変わりました。会計を開き直してください。');
  return null;
}

// 料金と割引の名前の整え方。会計と直しで同じ1本
const KESHITA = '消したメニューです。選び直してください。', NAGAI = '名前は30字までで入れてください。', namae = (l) => String(l.name ?? '').trim() || (l.src === 'fee' ? '追加料金' : '割引');
// 入力を、残す物と同じ形に整える（押し直しを比べる・計算する・残すのは、全部この値）
function seiri(a) {
  if (typeof a.id !== 'string' || !a.id) return ng('会計を開き直してください。');
  if (!Array.isArray(a.lines)) return ng('会計の行を確かめてください。', 'lines');
  const lines = [];
  for (const l of a.lines) {
    if (!l || !['bk', 'menu', 'fee', 'disc'].includes(l.src)) return ng('会計の行を確かめてください。', 'lines');
    if (l.src === 'bk' || l.src === 'menu') { lines.push({ src: l.src, menuId: l.menuId ?? null, qty: l.qty, staffId: l.staffId ?? null }); }
    else {
      const name = namae(l);
      if (name.length > 30) return ng(NAGAI, 'lines');
      lines.push({ src: l.src, menuId: null, kbn: l.kbn, name, price: l.price, qty: l.qty, staffId: l.src === 'disc' ? null : (l.staffId ?? null) });
    }
    if (l.src !== 'menu' && l.qty !== 1) return ng('個数を確かめてください。', 'lines');
  }
  const p = a.pays ?? {};
  if (typeof p !== 'object' || Object.keys(p).some((k) => !PAYS.includes(k))) return ng('支払いの金額を確かめてください。', 'pays');
  return { ok: true, v: { id: a.id, bookingId: a.bookingId || null, custId: a.custId || null, staffId: a.staffId ?? null, lines, pays: Object.fromEntries(PAYS.map((k) => [k, kara(p[k]) ? 0 : p[k]])), azukari: kara(a.azukari) ? null : a.azukari } };
}
// 押し直しを比べる欄だけを抜く（整えた入力にも、残した会計にも当てる）
const kagi = (s) => JSON.stringify([s.bookingId, s.custId, s.staffId, PAYS.map((k) => s.pays[k]), s.azukari,
  s.lines.map((l) => (l.src === 'fee' || l.src === 'disc' ? [l.src, l.name, l.price, l.kbn, l.qty, l.staffId] : [l.src, l.menuId, l.qty, l.staffId]))]);

// 予約なしの会計をする時に当たる、今日のまだ会計していない予約。betsu＝「別の会計にする」と押した予約。読めない betsu は [] ＝当たる側
export function ataru(st, { custId, betsu, today }) {
  const yoi = Array.isArray(betsu) ? betsu : [];
  return st.bookings.filter((b) => b.kind === 'cust' && b.date === today && LIVE.includes(b.status) && !paid(st, b.id) && (!b.custId || b.custId === custId) && !yoi.includes(b.id)).sort((p, q) => p.start - q.start);
}
// 予約の会計の時に知らせる、予約なしの会計（予約の日から今日まで。日にちの読めない物も黙って落とさない）。違う名前どうしの時だけ出さない。止めるのには使わない
export function nashi(st, b, today) {
  return b ? st.sales.filter((s) => !s.bookingId && (!isDate(s.date) || (b.date <= s.date && s.date <= today)) && (!s.custId || !b.custId || s.custId === b.custId)) : [];
}
export function finishSale(st, a) { // a.today・a.now は store.run が保存の時に取り直した時計
  const n = seiri(a);
  if (!n.ok) return n;
  const v = n.v, old = st.sales.find((s) => s.id === v.id);
  if (old) { // 直した後に元の押し直しが来ても、初めの会計と比べる
    const nl = naoshiOf(old);
    return nl && kagi(nl.length ? { ...old, ...nl[0].mae } : old) === kagi(v) ? { ok: true, dup: true } : ng('この会計は、もう違う中身で終わっています。');
  }
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const waribiki = st.shop.waribiki ?? 'wakeru';
  if (!WARI.includes(waribiki)) return ng('割引の設定を読めません。設定を確かめてください。');
  if (!resiOf(st.shop)) return ng('レシートの設定を読めません。設定を確かめてください。');

  let b = null;
  if (v.bookingId) {
    b = st.bookings.find((x) => x.id === v.bookingId);
    const d = yoyakuDou(st, { bookingId: v.bookingId, moto: a.moto }, a.today);
    if (d) return ng(d.msg);
    if (b.staffId !== v.staffId || v.lines.some((l) => l.src === 'bk' && l.menuId !== b.menuId)) return ng('予約が変わりました。会計を開き直してください。');
    if (b.custId && b.custId !== v.custId) return ng('予約のお客さまと違います。会計を開き直してください。');
  }
  const bks = v.lines.filter((l) => l.src === 'bk').length;
  if (bks > 1 || (bks && !b)) return ng('会計の行を確かめてください。', 'lines');
  const cust = v.custId ? st.customers.find((c) => c.id === v.custId) : null;
  if (v.custId && (!cust || (cust.del && b?.custId !== cust.id))) return ng('お客さまが見つかりません。');
  const dare = (id) => st.staff.find((p) => p.id === id && (!p.del || p.id === b?.staffId)); // 今いる人か、その予約の担当
  const tantou = dare(v.staffId);
  if (!tantou) return ng('担当を選んでください。', 'staff');

  const lines = [];
  for (const l of v.lines) {
    const p = l.src === 'disc' ? null : dare(l.staffId);
    if (l.src !== 'disc' && !p) return ng('行の担当を選んでください。', 'lines');
    let x = l;
    if (l.src === 'bk') x = { kbn: kbnOf(st.menus.find((m) => m.id === b.menuId)), name: b.menuName, price: b.price };
    if (l.src === 'menu') {
      const m = st.menus.find((y) => y.id === l.menuId && !y.del);
      if (!m) return ng('メニューを選び直してください。', 'lines');
      x = { kbn: kbnOf(m), name: m.name, price: m.price };
    }
    lines.push({ src: l.src, menuId: l.menuId, kbn: x.kbn, name: x.name, price: x.price, qty: l.qty, staffId: p?.id ?? null, staffName: p?.name ?? null, rate: 10 });
  }
  const g = goukei(lines);
  if (!g.ok) return g;
  if (a.shown !== g.total) return ng('金額が変わりました。合計を確かめてください。', 'lines');
  const c = calc(lines, v.pays, v.azukari);
  if (!c.ok) return c;
  if (!b && ataru(st, { custId: v.custId, betsu: a.betsu, today: a.today }).length) return { ...ng('今日の予約があります。予約の会計にするか、別の会計にするかを選んでください。'), kind: 'yoyaku' };

  if (b) { b.status = 'kita'; if (!b.custId) b.custId = v.custId; }
  st.sales.push({ id: v.id, type: 'uri', date: a.today, time: a.now, bookingId: v.bookingId, custId: v.custId, custName: cust?.name ?? '', staffId: tantou.id, staffName: tantou.name, lines, total: c.total, tax: c.tax, pays: v.pays, azukari: v.azukari, otsuri: c.otsuri, waribiki,
    shop: misesha(st.shop), smn: st.shime.length }); // 会計した時の店の写しと、何回目の締めの後か（定め＝docs/regi-4a.md）
  return { ok: true };
}

// 何回目の締めの後に動いたお金か。無い＝0（印が出来る前の物）。在るのに数でなければ読めない（定め＝docs/regi-4a.md）
const smnYomeru = (v) => v.smn === undefined || (Number.isSafeInteger(v.smn) && v.smn >= 0);
// 残っている会計を読んでよいか（計算し直して照らす）
export function okSale(s) {
  if (!s || s.type !== 'uri' || typeof s.id !== 'string' || !s.id || !isDate(s.date) || !int(s.time, 0, 1439)) return false;
  if (typeof s.staffId !== 'string' || !s.staffId || !WARI.includes(s.waribiki) || !Array.isArray(s.lines) || !smnYomeru(s)) return false;
  if (s.lines.some((l) => !l || typeof l.name !== 'string' || l.rate !== 10 || (l.src === 'disc' ? l.staffId !== null : typeof l.staffId !== 'string' || !l.staffId))) return false;
  const c = calc(s.lines, s.pays, s.azukari);
  return c.ok && c.total === s.total && c.tax === s.tax && c.otsuri === s.otsuri;
}
// 終えた会計を直す（定め＝docs/regi-3a.md）。会計は新しい値に替え、直す前の8つを跡 sale.naoshi の末へ足す。跡を消す口は無い
const YATSU = ['staffId', 'staffName', 'lines', 'total', 'tax', 'pays', 'azukari', 'otsuri'], GYO = ['src', 'menuId', 'kbn', 'name', 'price', 'qty', 'staffId', 'staffName', 'rate'];
const WAKE = ['oshi', 'gaku', 'wasure'], aru = (v) => typeof v === 'string' && !!v.trim();
// 直す時の読めるか。直す前・直した後・跡の、どれにもこの1本を当てる。okSale は変えない＝名だけ無い会計の売上は今まで通り出る
export const kichin = (s) => okSale(s) && aru(s.staffName) && s.lines.every((l) => l.src === 'disc' || aru(l.staffName));
export function naoshiOf(s) { // null＝壊れ。欠けた欄を今の会計の値で埋めない
  const l = s.naoshi, mai = s.ryoshu === undefined ? 0 : Array.isArray(s.ryoshu) ? s.ryoshu.length : null;
  if (l === undefined) return [];
  if (!Array.isArray(l) || !l.length || mai === null) return null;
  let m = 0;
  for (const n of l) {
    if (!n || !isDate(n.date) || !int(n.time, 0, 1439) || !aru(n.hitoId) || !aru(n.hitoName) || !WAKE.includes(n.wake) || !int(n.ryo, m, mai)) return null;
    if (!n.mae || typeof n.mae !== 'object' || YATSU.some((k) => !Object.hasOwn(n.mae, k)) || !kichin({ ...s, ...n.mae })) return null;
    m = n.ryo;
  }
  return l;
}
// 8つが同じか。欄の並びの違いや知らない欄は「変わった」と数えない
const onajiYatsu = (a, b) => YATSU.every((k) => k === 'pays' ? PAYS.every((p) => a.pays[p] === b.pays[p]) : k === 'lines' ? a.lines.length === b.lines.length && a.lines.every((l, i) => GYO.every((g) => l[g] === b.lines[i][g])) : a[k] === b[k]);
const YOME = 'この会計は読めません。直していません。', HITO = '直した人を選んでください。', DOUSHITE = '直す訳を選んでください。', ONAJI = '変わった所がありません。';
// 直せる会計か。a（開いた時の跡の数 kazu・領収書の枚数 mai）が来たら、開いた後に動いていないかも見る
function naoseru(st, id, a) {
  const s = st.sales.find((v) => v?.id === id);
  if (!kichin(s)) return ng(YOME);
  const ato = naoshiOf(s);
  if (!ato) return ng('直した跡を読めません。直していません。');
  const kami = ryoshuOf(s);
  if (!kami) return ng('領収書の控えを読めません。直していません。'); // 枚数を跡に残せない
  if (!henkinOf(s)) return ng('返金の控えを読めません。直していません。');
  if (a && a.kazu !== ato.length) return ng('ほかの画面で会計が直されています。開き直して確かめてください。');
  if (a && a.mai !== undefined && a.mai !== kami.length) return ng('ほかの画面で領収書を出しています。開き直して確かめてください。'); // 古い額の領収書を回収しないまま直さない
  return { ok: true, s, ato, mai: kami.length };
}
// その会計に居た人。名前は写しのまま（今の会計→新しい跡→古い跡）
function itaHito(s, ato) {
  const ita = new Map();
  for (const v of [s, ...ato.map((n) => n.mae).reverse()]) for (const w of [v, ...v.lines]) if (w.staffId && !ita.has(w.staffId)) ita.set(w.staffId, w.staffName);
  return ita;
}
export function naosu(st, a) { // a.today・a.now は保存の時の時計。断る時は1字も変えない
  const y = naoseru(st, a.id, a);
  if (!y.ok) return y;
  const { s, ato } = y;
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const hito = st.staff.find((p) => p.id === a.hitoId && !p.del);
  if (!hito) return ng(HITO);
  if (!WAKE.includes(a.wake)) return ng(DOUSHITE);
  const n = naoshita(st, s, ato, a);
  if (!n.ok) return n;
  const { ato8 } = n;
  if (onajiYatsu(s, ato8)) return ng(ONAJI);
  const mae = structuredClone(Object.fromEntries(YATSU.map((k) => [k, s[k]])));
  const naoshi = [...ato, { date: a.today, time: a.now, hitoId: hito.id, hitoName: hito.name, wake: a.wake, ryo: s.ryoshu?.length ?? 0, mae }], kari = { ...s, ...ato8, naoshi };
  if (!kichin(kari) || !ryoshuOf(kari)) return ng(YOME); // 読めない会計・跡・控えを、自分で書かない
  Object.assign(s, ato8, { naoshi });
  return { ok: true };
}
// 直した後の8つの欄。書かない。窓で見せる「変わる所」も保存もこの1本
export function naoshita(st, s, ato, a) {
  const GYOU = '会計の行を確かめてください。', TAN = '担当を選んでください。';
  const ita = itaHito(s, ato), dare = (id) => ita.has(id) ? { id, name: ita.get(id) } : st.staff.find((p) => p.id === id && !p.del);
  if (!Array.isArray(a.lines)) return ng(GYOU, 'lines');
  const lines = [];
  for (const l of a.lines) {
    if (!l || (l.ban !== undefined && l.src !== undefined)) return ng(GYOU, 'lines');
    let x;
    if (l.ban !== undefined) { // 前から在る行。今のメニューとは比べない
      x = Number.isInteger(l.ban) ? s.lines[l.ban] : null;
      if (!x) return ng(GYOU, 'lines');
    } else if (l.src === 'menu') {
      const m = st.menus.find((y) => y.id === l.menuId && !y.del);
      if (!m) return ng(KESHITA, 'lines');
      if ((l.name !== undefined && l.name !== m.name) || (l.kbn !== undefined && l.kbn !== kbnOf(m))) return ng(`${l.name ?? m.name}の名前か種類が変わっています。その行を外して、足し直してください。`, 'lines'); // 窓で見せた字と違う物を保存しない
      x = { src: 'menu', menuId: m.id, kbn: kbnOf(m), name: m.name, rate: 10 };
    } else if (l.src === 'fee' || l.src === 'disc') {
      const name = namae(l);
      if (name.length > 30) return ng(NAGAI, 'lines');
      x = { src: l.src, menuId: null, kbn: l.kbn, name, rate: 10 };
    } else return ng(GYOU, 'lines');
    if (!int(l.qty, 1, x.src === 'menu' ? 99 : 1)) return ng(GYOU, 'lines');
    const p = x.src === 'disc' ? null : dare(l.staffId);
    if (x.src !== 'disc' && !p) return ng(TAN, 'lines');
    lines.push({ src: x.src, menuId: x.menuId, kbn: x.kbn, name: x.name, price: l.price, qty: l.qty, staffId: p?.id ?? null, staffName: p?.name ?? null, rate: x.rate });
  }
  const t = dare(a.staffId);
  if (!t) return ng(TAN, 'staff');
  if (Object.keys(a.pays ?? {}).some((k) => !PAYS.includes(k))) return ng('支払いの金額を確かめてください。', 'pays');
  const c = calc(lines, a.pays, a.azukari);
  if (!c.ok) return c;
  if (a.shown !== c.total) return ng('金額が変わりました。もう一度確かめてください。', 'lines');
  const ato8 = { staffId: t.id, staffName: t.name, lines, total: c.total, tax: c.tax, pays: Object.fromEntries(PAYS.map((k) => [k, a.pays[k]])), azukari: a.azukari, otsuri: c.otsuri };
  if (henkinAru(s)) { // 返金は行の番で持つので、行と額は動かさない
    if (!onajiGyo(lines, s.lines)) return ng('返金した会計は、担当と支払い方だけ直せます。', 'lines');
    if (!henkinOf({ ...s, ...ato8 })) return ng('カード・QR・ポイントは、返した額より少なくできません。', 'pays');
  }
  return { ok: true, ato8 };
}
const TOCHUU = { ire: '', nm: '', yn: '', kb: '' }; // 足す途中の割引・料金。普段は空
// 直す窓（定め＝docs/regi-3b2a.md・行の増減は regi-3b3a.md）。m＝開いた時の写し・d＝打つ値（字）。保存に渡す値を作るのは madoMiru だけ
export function madoHajime(st, id) {
  const y = naoseru(st, id);
  if (!y.ok) return y;
  const moto = structuredClone(y.s), ita = itaHito(moto, y.ato), ima = st.staff.filter((p) => !p.del);
  const hito = [...ima.map((p) => [p.id, ita.get(p.id) ?? p.name]), ...[...ita].filter(([k]) => !ima.some((p) => p.id === k))];
  const on = PAYS.filter((k) => moto.pays[k]), d = { main: moto.staffId, on, azu: moto.azukari === null ? '' : String(moto.azukari), naoHito: ima.length === 1 ? ima[0].id : '', wake: '' };
  for (const k of PAYS) d['g_' + k] = on.includes(k) && k !== yaku(on) ? String(moto.pays[k]) : '';
  moto.lines.forEach((l, i) => { d['p' + i] = String(Math.abs(l.price)); d['t' + i] = l.src === 'disc' || l.staffId === moto.staffId ? '' : l.staffId; });
  d.gyo = moto.lines.map((l, i) => ({ i, ban: i, kara: i, src: l.src, menuId: l.menuId, kbn: l.kbn, name: l.name, qty: l.qty, hazu: false }));
  Object.assign(d, TOCHUU);
  return { ok: true, m: { moto, kazu: y.ato.length, mai: y.mai, hito, betsu: moto.lines.length > 1 || moto.lines.some((l) => l.src !== 'disc' && l.staffId !== moto.staffId) }, d };
}
// 行の名前（定め＝docs/regi-3b3b.md）。外した行も数えて決めるので、外しても個数を替えても変わらない。返金する窓も同じ字
export function gname(m, d) {
  const moto = (g) => g.name + (g.src === 'disc' ? `（${g.kbn === 'shohin' ? '商品' : '施術'}）` : ''), all = d.gyo.map(moto), mita = new Map();
  return new Map(d.gyo.map((g, j) => {
    const ue = m.moto.lines[g.i], futatsu = all.filter((v) => v === all[j]).length > 1, n = all[j] + (!futatsu ? '' : !ue ? '（足した分）' : g.src === 'disc' ? '' : `（${ue.staffName}）`), k = (mita.get(n) ?? 0) + 1;
    mita.set(n, k); return [g.i, n + (k > 1 ? ` ${k}つ目` : '')];
  }));
}
export const madoTan = (d, i) => d['t' + i] || d.main; // 行の担当。空＝会計の担当と同じ
export function madoPay(d, k) {
  const o = oshita(d.on, Object.fromEntries(PAYS.map((x) => [x, d['g_' + x]])), k);
  return { ...d, on: o.on, ...Object.fromEntries(PAYS.map((x) => ['g_' + x, o.gaku[x] ?? ''])), azu: o.on.includes('genkin') ? d.azu : '' };
}
// 行の増減（定め＝docs/regi-3b3a.md）。d.gyo＝窓の行。i が開いた時の行の数以上なら足した行・kara＝分ける前の行
const iru = (d) => d.gyo.filter((g) => !g.hazu), TOCHU = '足す途中の行が在ります。足すか、やめるかを選んでください。', GYO50 = '行は50までです';
const kaeru = (d, i, o) => ({ ...d, gyo: d.gyo.map((g) => (g.i === i ? { ...g, ...o } : g)) });
function fuyasu(d, o, p, t, ato) { // ato＝この行のすぐ下。無ければ末
  if (iru(d).length >= 50) return ng(GYO50);
  const i = Math.max(...d.gyo.map((g) => g.i)) + 1, gyo = [...d.gyo], doko = ato === undefined ? gyo.length : gyo.findIndex((g) => g.i === ato) + 1;
  gyo.splice(doko, 0, { ban: null, kara: i, menuId: null, qty: 1, hazu: false, ...o, i });
  return { ok: true, d: { ...d, gyo, ['p' + i]: p, ['t' + i]: t } };
}
export function madoTasu(st, d, menuId) {
  if (d.ire) return ng(TOCHU);
  const m = st.menus.find((v) => v.id === menuId && !v.del);
  return m ? fuyasu(d, { src: 'menu', menuId: m.id, kbn: kbnOf(m), name: m.name }, int(m.price, 0, MAX) ? String(m.price) : '', '') : ng(KESHITA);
}
export const madoAkeru = (d, src) => (d.ire ? d : { ...d, ...TOCHUU, ire: src, kb: 'sejutsu' });
export const madoYame = (d) => ({ ...d, ...TOCHUU });
export function madoIre(d) {
  if (!['disc', 'fee'].includes(d.ire)) return ng('会計の行を確かめてください。');
  const name = namae({ src: d.ire, name: d.nm }), yen = num(d.yn);
  if (!int(yen, 1, MAX)) return ng('金額を1円以上で入れてください。');
  if (name.length > 30) return ng(NAGAI);
  return fuyasu(madoYame(d), { src: d.ire, kbn: d.kb, name }, String(yen), '');
}
export function madoWakeru(d, i) { // 2個以上から1個を、すぐ下の行へ。元の額・名前のまま
  const g = iru(d).find((v) => v.i === i);
  if (g?.src !== 'menu' || g.qty < 2) return { ok: true, d };
  return fuyasu(kaeru(d, i, { qty: g.qty - 1 }), { ...g, qty: 1 }, d['p' + i], d['t' + i], i);
}
export function madoKosu(d, i, n) {
  const g = iru(d).find((v) => v.i === i);
  return g?.src === 'menu' && int(g.qty + n, 1, 99) ? kaeru(d, i, { qty: g.qty + n }) : d;
}
export const madoBetsu = (m, d) => m.betsu || d.gyo.some((g) => g.i >= m.moto.lines.length || (!g.hazu && g.src !== 'disc' && madoTan(d, g.i) !== d.main));
const soroeru = (m, d) => (madoBetsu(m, d) ? d : { ...d, ...Object.fromEntries(d.gyo.filter((g) => d['t' + g.i] === d.main).map((g) => ['t' + g.i, ''])) }); // 見えなくなった担当が、後から効かない
export function madoHiku(m, d, i) {
  if (i < m.moto.lines.length) return soroeru(m, kaeru(d, i, { hazu: true }));
  const { ['p' + i]: _p, ['t' + i]: _t, ...n } = d;
  return soroeru(m, { ...n, gyo: d.gyo.filter((g) => g.i !== i) });
}
export const madoModosu = (m, d, i) => (iru(d).length >= 50 ? ng(GYO50) : { ok: true, d: soroeru(m, kaeru(d, i, { hazu: false })) });
// 紙に出る行。順と担当は見ない
const kamiGyo = (l) => {
  const kazu = new Map();
  for (const x of l) { const k = JSON.stringify([x.name, x.kbn, ['disc', 'fee'].includes(x.src) ? x.src : '', x.price]); kazu.set(k, (kazu.get(k) ?? 0) + x.qty); }
  return JSON.stringify([...kazu].sort((a, b) => (a[0] < b[0] ? -1 : 1)));
};
export function madoMiru(st, m, d) {
  const { moto } = m, y = naoseru(st, moto.id, m), l = [];
  for (const g of iru(d)) {
    const n = num(d['p' + g.i]), disc = g.src === 'disc', price = n !== null && disc ? -n : n, staffId = disc ? null : madoTan(d, g.i);
    const a = l.find((x) => x.kara === g.kara && x.price === price && x.staffId === staffId); // 分けただけの行は1行に戻す
    if (a) a.qty += g.qty; else l.push({ ...g, price, staffId });
  }
  const lines = l.map(({ ban, src, menuId, kbn, name, qty, price, staffId }) => ({ ...(ban === null ? { src, menuId, kbn, name } : { ban }), qty, price, staffId }));
  const g = !l.length ? ng('行を1つは残してください。') : goukei(l), total = g.ok ? g.total : null;
  const s = shiharai(total, d.on, Object.fromEntries(PAYS.map((k) => [k, d['g_' + k]])), d.azu);
  const a = { id: moto.id, kazu: m.kazu, mai: m.mai, hitoId: d.naoHito, wake: d.wake, staffId: d.main, lines, pays: s.pays, azukari: s.azukari, shown: total };
  const n = !y.ok ? y : l.length && d.ire ? ng(TOCHU) : !g.ok ? g : !s.ok ? s : naoshita(st, y.s, y.ato, a), onaji = n.ok && onajiYatsu(moto, n.ato8);
  const kami = total !== moto.total || s.azukari !== moto.azukari || PAYS.some((k) => s.pays[k] !== moto.pays[k]) || kamiGyo(l) !== kamiGyo(moto.lines);
  return { a, total, s, kotowari: n.ok ? null : n.msg, onaji, kami, kawari: !n.ok ? null : onaji ? [] : kawari(moto, { ...moto, ...n.ato8 }) };
}
// 締めた後の会計のお金を変える時の知らせ（定め＝docs/regi-4c1.md）。null＝出さない。答え＝最初の生きた締めの日（読めない日は ''）。r＝今の madoMiru の答え。会計の回 smn は開いた時の写しでなく今の中身で見る
export function shimeZumi(st, m, r) {
  if (r.kotowari !== null || !['genkin', 'card', 'qr'].some((k) => r.s.pays[k] !== m.moto.pays[k])) return null;
  const s = st.shime.slice(st.sales.find((v) => v.id === m.moto.id).smn ?? 0).find((v) => v?.torikeshi === undefined);
  return s === undefined ? null : isDate(s?.date) ? s.date : '';
}
export const madoOsu = (r, d) => r.kotowari ?? (r.onaji ? ONAJI : !r.kawari ? '変わる所を出せません。' : !d.naoHito ? HITO : !WAKE.includes(d.wake) ? DOUSHITE : null);
// 今の設定から作る店の写し。会計と出し直しで同じ1本。toroku は null＝登録の有無が未設定・''＝なし。設定が読めなければ null
export function misesha(shop) {
  const r = resiOf(shop);
  return r && { name: shop.name, addr: r.addr, tel: r.tel, toroku: r.inv === null ? null : r.inv ? r.toroku : '' };
}
const RAN = ['name', 'addr', 'tel', 'toroku'], bango = (h) => typeof h?.toroku === 'string' && TOROKU.test(h.toroku);
const okSha = (h) => !!h && [h.name, h.addr, h.tel].every((v) => typeof v === 'string') && !!h.name.trim() && (h.toroku === null || h.toroku === '' || bango(h));
const onaji = (a, b) => !!a && !!b && RAN.every((k) => a[k] === b[k]);
const modoshita = (a) => !!a && isDate(a.date) && int(a.time, 0, 1439) && a.shop === null; // 「会計した時の物に戻した」の印。shop の欄が無いのは印でなく壊れ
// レシートに使う店の写し（定め＝docs/regi-2c2b.md）。出し直しが在れば最後の物。読めない時は元へ黙って戻さない
export function tsukau(s) {
  const d = s.saihakko, a = Array.isArray(d) ? d.at(-1) : null;
  if (d === undefined || (Array.isArray(d) && !d.length) || modoshita(a)) return s.shop === undefined || s.shop === null ? ng('この会計には、お店の情報が残っていません。') : okSha(s.shop) ? { ok: true, shop: s.shop, dashi: null } : ng('レシートを読めません。');
  return a && isDate(a.date) && int(a.time, 0, 1439) && okSha(a.shop) ? { ok: true, shop: a.shop, dashi: a.date } : ng('レシートを読めません。');
}
// 今の店の写し ima で出し直せるか。釦と保存で同じ1本。s は okSale を通った会計
export function dashinaoseru(s, ima) {
  if (!okSha(ima) || ima.toroku === null || (s.saihakko !== undefined && !Array.isArray(s.saihakko))) return false;
  const u = tsukau(s);
  if (!ima.toroku && (u.ok ? [u.shop] : [s.shop, ...(s.saihakko ?? []).map((v) => v?.shop)]).some(bango)) return false; // 載っていた番号を消させない
  return !u.ok || !onaji(u.shop, ima);
}
export function dashinaosu(st, a) { // a.today・a.now は保存の時の時計。会計の行・額・元の写し sale.shop は変えない
  const s = st.sales.find((v) => v?.id === a.id);
  if (!okSale(s) || (s.saihakko !== undefined && !Array.isArray(s.saihakko))) return ng('この会計は読めません。出し直していません。');
  if ((s.saihakko ?? []).length !== a.kazu) return ng('ほかの画面で出し直されています。開き直して確かめてください。');
  const ima = misesha(st.shop);
  if (!onaji(ima, a.shop)) return ng('お店の情報が変わりました。開き直して確かめてください。');
  if (!dashinaoseru(s, ima)) return ng('今のお店の情報では出し直せません。設定を確かめてください。');
  s.saihakko = [...(s.saihakko ?? []), { date: a.today, time: a.now, shop: ima }];
  return { ok: true };
}
// 出し直しを、会計した時の物に戻せるか（定め＝docs/regi-2c2b2.md）。釦と保存で同じ1本。最後の物が壊れていても戻せる。番号が消えるのも止めない＝載せ間違いの直し口
export const modoseru = (s) => Array.isArray(s.saihakko) && s.saihakko.length > 0 && !modoshita(s.saihakko.at(-1)) && okSha(s.shop);
export function modosu(st, a) {
  const s = st.sales.find((v) => v?.id === a.id);
  if (!okSale(s) || (s.saihakko !== undefined && !Array.isArray(s.saihakko))) return ng('この会計は読めません。戻していません。');
  if ((s.saihakko ?? []).length !== a.kazu) return ng('ほかの画面で出し直されています。開き直して確かめてください。');
  if (!modoseru(s)) return ng('会計した時の物には戻せません。');
  s.saihakko = [...s.saihakko, { date: a.today, time: a.now, shop: null }];
  return { ok: true };
}
// 載せてはいけない登録番号を、済んだ会計から外せるか（定め＝docs/regi-3e.md）。釦と保存で同じ1本。今の設定は見ない。s は okSale を通った会計
export const hazuseru = (s) => { const u = tsukau(s); return u.ok && !!u.shop.toroku; }; // 読めない saihakko は tsukau が断る
export function hazusu(st, a) { // 今使っている写しから番号だけを消した物を、末へ足す
  const s = st.sales.find((v) => v?.id === a.id);
  if (!okSale(s) || (s.saihakko !== undefined && !Array.isArray(s.saihakko))) return ng('この会計は読めません。外していません。');
  if ((s.saihakko ?? []).length !== a.kazu) return ng('ほかの画面で出し直されています。開き直して確かめてください。');
  if (!hazuseru(s)) return ng('この会計のレシートに、登録番号は載っていません。');
  const { name, addr, tel } = tsukau(s).shop;
  s.saihakko = [...(s.saihakko ?? []), { date: a.today, time: a.now, shop: { name, addr, tel, toroku: '' } }];
  return { ok: true };
}
// 店の写し h に足りない物。レシートと領収書で同じ1本
const tari = (h) => h.toroku === null ? 'toroku' : h.toroku && !h.addr.trim() && !h.tel.trim() ? 'mise' : null;
const harai = (s) => ['point', 'qr', 'card', 'genkin'].filter((k) => s.pays[k]).map((k) => [PNAME[k], s.pays[k]]); // 現金を最後に＝レシートはお預かり・おつりが続く
// レシートに出す物（定め＝docs/regi-2c2.md）。会計に残った物だけから作る＝今の設定やメニューは見ない。s は okSale を通った会計
export function reshito(s) {
  const u = tsukau(s), h = u.shop;
  if (!u.ok) return u;
  if (!henkinOf(s)) return ng('返金の控えを読めないので、レシートは出せません。');
  const yome = ng('レシートを読めません。');
  const gyo = [];
  for (const l of s.lines) {
    const kg = ['bk', 'menu'].includes(l.src) ? JSON.stringify([l.menuId, l.name, l.price, l.kbn]) : null, a = kg && gyo.find((g) => g.kg === kg); // 料金と割引はまとめない
    if (a) { a.qty += l.qty; a.gaku += l.price * l.qty; } else gyo.push({ kg, name: l.name, qty: l.qty, gaku: l.price * l.qty });
  }
  if (gyo.reduce((n, g) => n + g.gaku, 0) !== s.total) return yome;
  return { ok: true, name: h.name, addr: h.addr, tel: h.tel, toroku: h.toroku || '', gyo: gyo.map(({ name, qty, gaku }) => ({ name, qty, gaku })), total: s.total, tax: s.tax,
    pays: harai(s),
    azukari: s.azukari, otsuri: s.otsuri, dashi: u.dashi, tarinai: tari(h) };
}
// 領収書（定め＝docs/regi-2c3a.md）。控え sale.ryoshu は末へ足すだけ。mae＝前のを客に渡したか（1枚目は null）
const KEI = ['様', '御中'], JI = 40, ji = (v) => typeof v === 'string' ? v.trim() : '';
// ポイントを使った会計の領収書の額（定め＝docs/regi-2c3c.md）。uketori＝受け取った額・goukei＝合計。税はどちらでも会計のまま
export const RYOGAKU = ['uketori', 'goukei'];
export const ryogakuOf = (shop) => shop.ryogaku === undefined ? 'uketori' : RYOGAKU.includes(shop.ryogaku) ? shop.ryogaku : null; // null＝読めない
export const ryoshuGaku = (s, kata) => kata === 'uketori' ? s.total - s.pays.point : s.total;
const okKata = (s, kata) => s.pays.point ? RYOGAKU.includes(kata) && ryoshuGaku(s, kata) > 0 : kata === undefined; // ポイントなしの控えには残さない
const okHikae = (r, i, s) => !!r && okKata(s, r.kata) && isDate(r.date) && int(r.time, 0, 1439) && typeof r.atena === 'string' && r.atena.length <= JI && KEI.includes(r.kei) && typeof r.tadashi === 'string' && !!r.tadashi.trim() && r.tadashi.length <= JI && (i ? typeof r.mae === 'boolean' : r.mae === null) && okSha(r.shop);
// i 枚目（0から）の領収書を出した時の会計（定め＝docs/regi-3a2.md）。会計を直しても、渡した紙は変えない
export const toki = (s, i) => { const n = naoshiOf(s)?.find((v) => v.ryo > i); return n ? { ...s, ...n.mae } : s; };
export const ryoshuOf = (s) => !naoshiOf(s) ? null : s.ryoshu === undefined ? [] : Array.isArray(s.ryoshu) && s.ryoshu.every((r, i) => okHikae(r, i, toki(s, i))) ? s.ryoshu : null; // null＝控えか跡の壊れ
export function ryoshuDaseru(s, kata) { // 釦と保存で同じ1本
  if (!okSale(s)) return ng('この会計は読めません。領収書は出していません。');
  if (!henkinOf(s)) return ng('返金の控えを読めません。領収書は出していません。');
  if (henkinAru(s)) return ng('返金した会計の領収書は出せません。');
  const e = reshito(s);
  if (!e.ok) return e;
  if (s.total < 1) return ng('受け取ったお金が無いので、領収書は出せません。');
  if (s.pays.point && !RYOGAKU.includes(kata)) return ng('領収書の額の設定を読めません。設定を確かめてください。');
  if (s.pays.point && ryoshuGaku(s, kata) < 1) return ng('ポイントだけで払った会計です。受け取ったお金が無いので、領収書は出せません。合計の額で出す時は、設定の「お店」で変えてください。');
  return ryoshuOf(s) ? { ok: true } : ng('領収書の控えを読めません。');
}
export function ryoshuNai(s, ima) { // 出す前の知らせ（定め＝docs/regi-2c3b.md）。noru＝今すぐ出し直せば本当に載る。s は ryoshuDaseru を通った会計
  const nai = tari(tsukau(s).shop);
  return { nai, noru: !!nai && dashinaoseru(s, ima) && bango(ima) && tari(ima) === null };
}
export function tadashiHajime(s) {
  const a = (k) => s.lines.some((l) => l.src !== 'disc' && l.price * l.qty && l.kbn === k);
  return [a('sejutsu') && '美容代', a('shohin') && '商品代'].filter(Boolean).join('・');
}
// 窓を開いた時の、但し書きの初めの字と前の額。何の代金かが前の1枚と同じなら前の字、違えば今の会計から作る。s は ryoshuDaseru を通った会計
export function ryoshuMae(s) {
  const l = ryoshuOf(s), m = l.at(-1);
  if (!m) return { tadashi: tadashiHajime(s), maeGaku: null };
  const t = toki(s, l.length - 1), nani = (v) => JSON.stringify([...new Set(v.lines.filter((x) => x.src !== 'disc' && x.price * x.qty).map((x) => JSON.stringify([x.kbn, x.name])))].sort());
  return { tadashi: nani(t) === nani(s) ? m.tadashi : tadashiHajime(s), maeGaku: ryoshuGaku(t, m.kata) };
}
export function ryoshuKami(ima, n) { // n 枚目（1から）。控えと、出した時の会計だけから作る＝今の設定は見ない
  const l = okSale(ima) ? ryoshuOf(ima) : null, r = l?.[n - 1];
  if (!r) return ng('領収書を読めません。');
  const s = toki(ima, n - 1);
  const sai = l.slice(0, n).some((v) => v.mae === true), { name, addr, tel, toroku } = r.shop; // 1度でも渡っていれば、後は全部「再発行」
  return { ok: true, name, addr, tel, toroku: toroku || '', date: s.date, hakko: sai || r.date !== s.date ? r.date : null, sai, atena: r.atena, kei: r.kei, tadashi: r.tadashi, gaku: ryoshuGaku(s, r.kata), point: s.pays.point, kata: r.kata, total: s.total, tax: s.tax, pays: harai(s), tarinai: tari(r.shop) };
}
export function ryoshuDasu(st, a) { // a.today・a.now は保存の時の時計
  const s = st.sales.find((v) => v?.id === a.id);
  if (!okSale(s)) return ng('この会計は読めません。領収書は出していません。');
  if (!ryoshuOf(s)) return ng('領収書の控えを読めません。');
  const kazu = ryoshuOf(s).length;
  if (kazu !== a.kazu) return ng('ほかの画面で領収書を出しています。開き直して確かめてください。');
  if (a.nao !== naoshiOf(s).length) return ng('ほかの画面で会計が直されています。開き直して確かめてください。'); // 見せた額と違う額で残さない
  const d = ryoshuDaseru(s, a.kata);
  if (!d.ok) return d;
  const shop = tsukau(s).shop, atena = ji(a.atena), tadashi = ji(ji(a.tadashi).replace(/として$/, ''));
  if (!onaji(shop, a.shop)) return ng('レシートが出し直されています。開き直して確かめてください。');
  if (atena.length > JI) return ng('宛名は40字までで入れてください。');
  if (!tadashi) return ng('但し書きを入れてください。');
  if (tadashi.length > JI) return ng('但し書きは40字までで入れてください。');
  if (!KEI.includes(a.kei)) return ng('敬称を選んでください。');
  if (kazu && typeof a.mae !== 'boolean') return ng('前の領収書を渡したか選んでください。');
  s.ryoshu = [...(s.ryoshu ?? []), { date: a.today, time: a.now, atena, kei: a.kei, tadashi, mae: kazu ? a.mae : null, shop: { ...shop }, ...(s.pays.point ? { kata: a.kata } : {}) }];
  return { ok: true };
}
// 収入印紙の知らせを出すか：現金・QR・カードで5万円以上（ポイントは受け取ったお金でないので足さない。国税庁 No.7105）
export const inshi = (s) => s.pays.genkin + s.pays.qr + s.pays.card >= 50000;
// 1件でも読めない会計が在れば、日に関わらず数を出さない（少ない売上を本当の数に見せない）
// その日の会計の一覧（定め＝docs/regi-3b1.md）。読めない会計も抜かずに末へ。fumei＝日にちが読めない数
export function hiNoKaikei(st, date) {
  const gyo = st.sales.filter((s) => s?.date === date && isDate(date)).map((s) => ({ s, yomeru: kichin(s) }));
  return { gyo: gyo.sort((a, b) => b.yomeru - a.yomeru || (a.yomeru ? a.s.time - b.s.time : 0)), fumei: st.sales.filter((s) => !isDate(s?.date)).length };
}

export function daySales(st, date) {
  const k = kikan(st, date, date);
  return k.ok ? { ok: true, count: k.count, total: k.total } : k;
}
// a〜z の日の売上を、払い方ごとに（定め＝docs/regi-4a.md）。返金は、会社の設定で決まる日に、返した払い方から引く。ken＝その払い方が1円以上の会計の数
function kikan(st, a, z) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const l = st.sales.filter((s) => s.date >= a && s.date <= z), modoshi = st.sales.map(henkinWari), naka = (h) => h.hi >= a && h.hi <= z;
  if (modoshi.includes(null)) return ng(YOMENAI);
  const h = modoshi.flat().filter(naka), wa = (v, f) => v.reduce((n, x) => n + f(x), 0), goto = (f) => Object.fromEntries(PAYS.map((k) => [k, f(k)]));
  return { ok: true, count: l.length, total: wa(l, (s) => s.total) - wa(h, (x) => x.yen),
    kata: goto((k) => wa(l, (s) => s.pays[k] ?? 0) - wa(h, (x) => (x.h.kata === k ? x.yen : 0))), ken: goto((k) => l.filter((s) => s.pays[k] > 0).length) };
}
// a〜z の日ごとの売上 { 日: { count, total, kata } }。kikan と同じ数え方を1回の読みで（定め＝docs/uriage-hyou.md 5）。会計も返金も無い日は入れない
export function hiBetsu(st, a, z) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const hi = {}, naka = (d) => d >= a && d <= z, no = (d) => (hi[d] ??= { count: 0, total: 0, kata: { genkin: 0, card: 0, qr: 0, point: 0 } });
  for (const s of st.sales) {
    const h = henkinWari(s); if (!h) return ng(YOMENAI);
    if (naka(s.date)) { const g = no(s.date); g.count++; g.total += s.total; for (const k of PAYS) g.kata[k] += s.pays[k] ?? 0; }
    for (const x of h) if (naka(x.hi)) { const g = no(x.hi); g.total -= x.yen; g.kata[x.h.kata] -= x.yen; }
  }
  return { ok: true, hi };
}
export const hiKata = (st, date) => kikan(st, date, date);
export const tsukiKei = (st, date) => kikan(st, date.slice(0, 8) + '01', date); // 月初〜その日
// 行ごとの額と、その行の割引の分 e（施術は施術、商品は商品の中で、額の割合。切り捨て→余りの大きい順→上の行）。割引の行は出さない
function gyoGaku(s) {
  const out = [];
  for (const k of KBN) {
    const rows = s.lines.map((l, ban) => ({ l, ban })).filter(({ l }) => l.src !== 'disc' && l.kbn === k).map(({ l, ban }) => ({ ban, id: l.staffId, kbn: k, yen: l.price * l.qty, e: 0 }));
    const hiku = s.lines.reduce((n, l) => (l.src === 'disc' && l.kbn === k ? n - l.price * l.qty : n), 0); // 割引が2つ以上でも、足してから1回だけ割る
    if (hiku) kubaru(rows.map((r) => r.yen), hiku).forEach((h, i) => { rows[i].e = h; });
    out.push(...rows);
  }
  return out.sort((a, b) => a.ban - b.ban);
}
// yen を omomi の割合で配る。切り捨て→余りの大きい順→上から1円ずつ
function kubaru(omomi, yen) {
  const kei = omomi.reduce((n, v) => n + v, 0), w = omomi.map((v, i) => ({ i, h: Math.floor((v * yen) / kei), amari: (v * yen) % kei }));
  let nokori = yen - w.reduce((n, x) => n + x.h, 0);
  for (const x of [...w].sort((a, b) => b.amari - a.amari || a.i - b.i)) if (nokori > 0) { x.h++; nokori--; }
  return w.map((x) => x.h);
}
// 1つの会計を担当ごとに分ける（税込）。★返金の前の数★＝日の担当の数は hiTantou を使う。割引をだれから引くかは、会計した時の設定（sale.waribiki）。いつも Σstaff＋mise＝合計
export function tantouUri(s) {
  if (!okSale(s)) return ng('読めない会計があります。');
  const staff = {}, tasu = (id, yen) => { staff[id] = (staff[id] ?? 0) + yen; };
  const gyo = gyoGaku(s);
  let mise = 0;
  for (const k of KBN) {
    const rows = gyo.filter((r) => r.kbn === k), hiku = rows.reduce((n, r) => n + r.e, 0);
    rows.forEach((r) => tasu(r.id, r.yen));
    if (!hiku) continue;
    if (s.waribiki === 'mise') mise -= hiku;
    else if (s.waribiki === 'tantou') tasu(s.staffId, -hiku); // 自分の行より大きければマイナスになる（0で止めない）
    else rows.forEach((r) => { if (r.e) tasu(r.id, -r.e); });
  }
  if (Object.values(staff).reduce((n, x) => n + x, mise) !== s.total) return ng('担当ごとの売上が、合計と合いません。');
  return { ok: true, staff, mise };
}
// 返金（定め＝docs/regi-3c1.md）。会計の sale.henkin の末へ足すだけ・元の会計の行と額は変えない
const YOMENAI = '読めない返金があります。', HWAKE = ['henpin', 'gaku', 'hoka'];
export const DARE = ['tantou', 'mise'], HI = ['kaeshita', 'moto'];
const itsuDare = (v) => !!v && typeof v === 'object' && isDate(v.date) && int(v.time, 0, 1439) && aru(v.hitoId) && aru(v.hitoName);
const ikiru = (h) => h.torikeshi === undefined;
// 取り消しの印の itsu（定め＝docs/regi-4b4.md）：mae＝打ち間違いの直し（お金は動いていない）・ima＝お金が戻った。smn＝取り消した時の締めの数。2つは、両方在るか両方無い。erabi＝選び直した人と時（docs/regi-4b4b.md）
const ITSU = ['mae', 'ima'], toriOk = (t) => itsuDare(t) && (t.itsu === undefined ? t.smn === undefined : ITSU.includes(t.itsu) && Number.isSafeInteger(t.smn) && t.smn >= 0) && (t.erabi === undefined || (t.itsu !== undefined && itsuDare(t.erabi)));
// どちらかを訊くか＝返した日が今日より前か、返した回をもう締めてある。締めの中身は読まない（壊れていても返金は取り消せる）
export const itsuIru = (st, h, today) => h.date < today || st.shime.slice(h.smn ?? 0).some((r) => r?.torikeshi === undefined);
// 窓で訊く時の字の元（定め＝docs/regi-4b5.md）。null＝訊かない。shime＝返した後に在る最初の生きた締めの日（読めない日は ''・締めていなければ null）。取り消し済みの物は、取り消すより前の締めだけを見る
export function itsuKiku(st, id, ban, today) {
  const h = st.sales.find((v) => v?.id === id)?.henkin?.[ban];
  if (!h || (ikiru(h) && !itsuIru(st, h, today))) return null;
  const r = st.shime.slice(h.smn ?? 0, h.torikeshi?.smn).find((v) => v?.torikeshi === undefined), aru = r !== undefined;
  return { date: h.date, shime: !aru ? null : isDate(r?.date) ? r.date : '' };
}
// お金が戻った返金。前の回では出たまま・取り消した回に同じ額が戻る。形の読めない会計は henkinWari が先に null を返す
export const henkinModori = (s) => (henkinKatachi(s) ?? []).filter((h) => h.torikeshi?.itsu === 'ima').map((h) => ({ h, yen: h.gyo.reduce((n, g) => n + g.yen, 0) }));
// 入れ直し（moto）でつながる返金の全部（元も先も）。この中で、生きた物か ima は1つまで＝同じ返金を2回数えない（定め＝docs/regi-4b4b.md）
const hajime = (l, i) => (l[i].moto === undefined ? i : hajime(l, l[i].moto));
const tsunagari = (l, ban) => l.filter((_, i) => hajime(l, i) === hajime(l, ban));
const modotta = (h) => h.torikeshi?.itsu === 'ima';
const henkinAru = (s) => (henkinOf(s) ?? []).some(ikiru); // 生きている返金が在るか。読めない物は、呼ぶ前に断る
const onajiGyo = (a, b) => a.length === b.length && a.every((v, i) => GYO.every((k) => k === 'staffId' || k === 'staffName' || v[k] === b[i][k])); // 担当のほかは同じか
const tojiLines = (s, ato, h) => (h.nao < ato.length ? ato[h.nao].mae.lines : s.lines); // 返した時の行
// 返金の形だけを読む（null＝形が読めない）。行が合わなくなった会計でも取り消せるように、取り消す口と henkinKazu はこちらを使う
function henkinKatachi(s) {
  if (s?.henkin === undefined) return [];
  const l = s.henkin, ato = kichin(s) ? naoshiOf(s) : null;
  if (!ato || !Array.isArray(l) || !l.length) return null;
  const moto = new Set(); // 入れ直しに使った番
  let m = 0;
  for (const [i, h] of l.entries()) {
    if (!itsuDare(h) || !int(h.nao, m, ato.length) || !HWAKE.includes(h.wake) || !PAYS.includes(h.kata) || !DARE.includes(h.dare) || !HI.includes(h.hi) || !smnYomeru(h)) return null;
    if (h.torikeshi !== undefined && !toriOk(h.torikeshi)) return null;
    if (h.moto !== undefined && (!int(h.moto, 0, i - 1) || ikiru(l[h.moto]) || moto.has(h.moto))) return null;
    moto.add(h.moto);
    m = h.nao;
    const toji = tojiLines(s, ato, h);
    if (!Array.isArray(h.gyo) || !h.gyo.length || new Set(h.gyo.map((g) => g?.ban)).size !== h.gyo.length) return null;
    if (h.gyo.some((g) => !g || !int(g.ban, 0, toji.length - 1) || toji[g.ban].src === 'disc' || !int(g.yen, 1, MAX))) return null;
  }
  return l;
}
// null＝読めない。形は全部見る。生きている物は、返した時の行が担当のほかは今と同じか・返せる額と払った額（現金は見ない）を超えないかも見る
export function henkinOf(s) {
  const l = henkinKatachi(s);
  if (!l?.length) return l;
  const ato = naoshiOf(s), gyo = new Map(gyoGaku(s).map((g) => [g.ban, g.yen - g.e])), harau = { ...s.pays };
  for (const h of l) {
    if (!ikiru(h)) continue;
    if (!onajiGyo(tojiLines(s, ato, h), s.lines)) return null;
    for (const g of h.gyo) { gyo.set(g.ban, gyo.get(g.ban) - g.yen); harau[h.kata] -= g.yen; }
    if (h.gyo.some((g) => gyo.get(g.ban) < 0) || (h.kata !== 'genkin' && harau[h.kata] < 0)) return null;
  }
  return l;
}
// 行の返せる額 [{ ban, nokori }]。null＝読めない
export function kaeseru(s) {
  const l = kichin(s) ? henkinOf(s) : null;
  if (!l) return null;
  const mae = l.filter(ikiru).flatMap((h) => h.gyo);
  return gyoGaku(s).map((g) => ({ ban: g.ban, nokori: g.yen - g.e - mae.reduce((n, v) => (v.ban === g.ban ? n + v.yen : n), 0) }));
}
// 返し方ごとの、あと返せる額。現金は残り全部（カードやポイントで払った分も現金で返せる）。ほかは、それで払った額まで。null＝読めない
export function kaeseruKata(s) {
  const l = kaeseru(s);
  if (!l) return null;
  const nokori = l.reduce((n, g) => n + g.nokori, 0), mae = (k) => henkinOf(s).filter((h) => ikiru(h) && h.kata === k).reduce((n, h) => n + h.gyo.reduce((m, g) => m + g.yen, 0), 0);
  return Object.fromEntries(PAYS.map((k) => [k, k === 'genkin' ? nokori : Math.min(nokori, s.pays[k] - mae(k))]));
}
export const henkinKazu = (s) => henkinKatachi(s)?.reduce((n, h) => n + (ikiru(h) ? 1 : 2), 0) ?? null; // 返金の数＋取り消しの数。増えるだけ＝古い画面を止める
// 店の設定。欄が無ければ初めの値、知らない値は null
export function henkinSettei(shop) {
  const dare = shop.henkinDare === undefined ? 'tantou' : shop.henkinDare, hi = shop.henkinHi === undefined ? 'kaeshita' : shop.henkinHi;
  return DARE.includes(dare) && HI.includes(hi) ? { dare, hi } : null;
}
const kataKoe = (k, ue) => ng(`${PNAME[k]}で返せる額は${kaku(ue)}までです。`, 'kata');
const HATA = { card: 'カードの端末でも取り消してから、印を付けてください。', qr: 'QRの方でも取り消してから、印を付けてください。', point: 'ポイントを戻してから、印を付けてください。' };
const AWASE = { card: 'カードの端末', qr: 'QR', point: 'ポイント' }, awase = (kata) => `${AWASE[kata]}の記録と合わせてから、印を付けてください。`; // 端末は済んでいる時の字。もう1度返させない
const NAI = '返金していません。';
function henYomu(st, id) { // 返金できる形で読めるか。窓を開く時と、返金する時で同じ1本
  const s = st.sales.find((v) => v?.id === id);
  if (!kichin(s)) return ng('この会計は読めません。' + NAI);
  const ato = naoshiOf(s);
  if (!ato) return ng('直した跡を読めません。' + NAI);
  if (!ryoshuOf(s)) return ng('領収書の控えを読めません。' + NAI);
  if (!henkinOf(s)) return ng('返金の控えを読めません。' + NAI);
  return { ok: true, s, ato };
}
// 返金する（定め＝docs/regi-3c2.md）。a.moto＝入れ直す、取り消した返金の番（docs/regi-3c2b.md）。a.today・a.now は保存の時の時計。断る時は1字も変えない
export function henkinSuru(st, a) {
  const y = henYomu(st, a.id), { s, ato } = y;
  if (!y.ok) return y;
  if (a.kazu !== henkinKazu(s) || a.nao !== ato.length) return ng('ほかの画面で会計が変わっています。開き直して確かめてください。');
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const ire = a.moto !== undefined, mo = ire ? s.henkin?.[a.moto] : null; // 入れ直しは、日・時刻・だれから・どの日からを前の返金から写す＝数が動かない
  if (ire && (!mo || ikiru(mo) || s.henkin.some((h) => h.moto === a.moto))) return ng('入れ直す返金を選び直してください。', 'moto');
  if (ire && tsunagari(s.henkin, a.moto).some(modotta)) return ng('お金が戻った返金は、入れ直せません。新しい返金を入れてください。', 'moto');
  const { date, time } = mo ?? { date: a.today, time: a.now }, smn = mo ? mo.smn ?? 0 : st.shime.length;
  if (date < s.date) return ng('会計の日より前の日付です。この端末の時計を確かめてください。');
  const hito = st.staff.find((p) => p.id === a.hitoId && !p.del);
  if (!hito) return ng('返金した人を選んでください。', 'hito');
  if (!HWAKE.includes(a.wake)) return ng('返金の訳を選んでください。', 'wake');
  const e = new Map(kaeseru(s).map((g) => [g.ban, g.nokori])), gyo = Array.isArray(a.gyo) ? a.gyo.map((g) => ({ ban: g?.ban, yen: g?.yen })) : [];
  if (!gyo.length || gyo.some((g) => !e.has(g.ban)) || new Set(gyo.map((g) => g.ban)).size !== gyo.length) return ng('返す行を選んでください。', 'gyo');
  if (gyo.some((g) => !int(g.yen, 1, MAX))) return ng('返す額を確かめてください。', 'yen');
  const koe = gyo.find((g) => g.yen > e.get(g.ban)), wa = gyo.reduce((n, g) => n + g.yen, 0);
  if (koe) return ng(`「${s.lines[koe.ban].name}」の返せる額は${kaku(e.get(koe.ban))}までです。`, 'yen');
  if (!PAYS.includes(a.kata)) return ng('返し方を選んでください。', 'kata');
  if (a.kata !== 'genkin') {
    const ue = kaeseruKata(s)[a.kata];
    if (!s.pays[a.kata]) return ng(`${PNAME[a.kata]}で払っていない会計です。`, 'kata');
    if (wa > ue) return kataKoe(a.kata, ue);
    if (a.tanmatsu !== true) return ng(ire ? awase(a.kata) : HATA[a.kata], 'tanmatsu');
  }
  if (a.shown !== wa) return ng('金額が変わりました。もう一度確かめてください。', 'yen');
  const settei = mo ? { dare: mo.dare, hi: mo.hi } : henkinSettei(st.shop);
  if (!settei) return ng('返金の設定を読めません。設定を確かめてください。');
  if (a.mita !== undefined && (!a.mita || a.mita.date !== date || a.mita.dare !== settei.dare || a.mita.hi !== settei.hi)) return ng('返金の日か、返金の設定が変わりました。もう一度確かめてください。'); // 窓に出した時の日と設定（定め＝docs/regi-3d2m.md）。欄が無い呼びは比べない
  const henkin = [...(s.henkin ?? []), { nao: ato.length, date, time, hitoId: hito.id, hitoName: hito.name, wake: a.wake, gyo, kata: a.kata, smn, ...settei, ...(ire && { moto: a.moto }) }];
  if (!henkinOf({ ...s, henkin })) return ng('この会計は読めません。' + NAI); // 読めない返金を、自分で書かない
  s.henkin = henkin;
  return { ok: true, ban: henkin.length - 1 }; // 控えの画面へ移る時の番（定め＝docs/regi-3d3b.md）。後から数えると、別のタブの1件を開く
}
// 窓を開いた後に、別のタブがその行を別の締めへ移したか（定め＝docs/regi-4c4a.md）。mita＝開いた時の smn。渡さなければ比べない
export const utsutta = (mita, smn) => mita !== undefined && mita !== (smn ?? 0);
export const UTSUTTA = 'この行は、ほかの画面で別の日締めへ移されました。閉じて、確かめてください。';
// 最後の生きている返金を取り消す（定め＝docs/regi-3c2b.md）。消さずに印を足す。行や額が合わない会計も立て直せるように、形だけを見る
const TORINAI = '取り消していません。';
function yameYomu(st, id, a) { // 取り消せる形で読めるか。窓を開く時と、取り消す時で同じ1本。a＝描いた時の kazu と nao
  const s = st.sales.find((v) => v?.id === id);
  if (!kichin(s)) return ng('この会計は読めません。' + TORINAI);
  const ato = naoshiOf(s);
  if (!ato) return ng('直した跡を読めません。' + TORINAI);
  const l = henkinKatachi(s);
  if (!l) return ng('返金の控えを読めません。' + TORINAI);
  if (a?.kazu !== henkinKazu(s) || a.nao !== ato.length) return ng('ほかの画面で会計が変わっています。開き直して確かめてください。');
  const ban = l.findLastIndex(ikiru);
  return ban < 0 ? ng('取り消す返金がありません。') : { ok: true, s, l, ban };
}
const shirushi = (l, ban, tori) => l.map((h, i) => (i === ban ? { ...h, torikeshi: tori } : h)); // 1件に取り消しの印を足した写し
export function henkinYame(st, a) {
  const y = yameYomu(st, a.id, a);
  if (!y.ok) return y;
  const { s, l, ban } = y;
  if (utsutta(a.smn, l[ban].smn)) return ng(UTSUTTA);
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const hito = st.staff.find((p) => p.id === a.hitoId && !p.del);
  if (!hito) return ng('取り消した人を選んでください。', 'hito');
  const iru = itsuIru(st, l[ban], a.today); // 要らない時に来た itsu は残さない
  if (iru && !ITSU.includes(a.itsu)) return ng('お金が動いたかを選んでください。', 'itsu');
  if (l[ban].kata !== 'genkin' && a.tanmatsu !== true) return ng(awase(l[ban].kata), 'tanmatsu');
  const henkin = shirushi(l, ban, { date: a.today, time: a.now, hitoId: hito.id, hitoName: hito.name, ...(iru && { itsu: a.itsu, smn: st.shime.length }) });
  if (!henkinKatachi({ ...s, henkin })) return ng('この会計は読めません。' + TORINAI); // 読めない印を、自分で書かない
  s.henkin = henkin;
  return { ok: true };
}
// 取り消した返金の「お金が戻ったか」を選び直す（定め＝docs/regi-4b4b.md）。取り消した時の回 smn は動かさない。同じ値なら何も変えない
const ERABINAI = '選び直していません。';
function eraYomu(st, id, ban) { // 選び直せる形で読めるか。窓を開く時と、替える時で同じ1本
  const s = st.sales.find((v) => v?.id === id);
  if (!kichin(s)) return ng('この会計は読めません。' + ERABINAI);
  const l = henkinKatachi(s);
  if (!l) return ng('返金の控えを読めません。' + ERABINAI);
  const t = Number.isInteger(ban) ? l[ban]?.torikeshi : undefined;
  return t?.itsu ? { ok: true, s, l, t } : ng('その行がありません。');
}
export function henkinErabi(st, a) { // a＝{id, ban, itsu, hitoId, today, now}
  const y = eraYomu(st, a.id, a.ban), { l, t } = y;
  if (!y.ok) return y;
  if (utsutta(a.smn, l[a.ban].smn) || utsutta(a.modoSmn, t.smn)) return ng(UTSUTTA);
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const hito = st.staff.find((p) => p.id === a.hitoId && !p.del);
  if (!hito) return ng('替えた人を選んでください。', 'hito');
  if (!ITSU.includes(a.itsu)) return ng('お金が動いたかを選んでください。', 'itsu');
  if (a.itsu === t.itsu) return { ok: true };
  if (a.itsu === 'ima') {
    const hoka = tsunagari(l, a.ban); // 自分は今 mae なので、当たらない
    if (hoka.some(ikiru)) return ng('入れ直した返金を、先に取り消してください。');
    if (hoka.some(modotta)) return ng('入れ直した返金か、元の返金が「お金が戻った」になっています。先に、そちらを選び直してください。');
  }
  t.itsu = a.itsu;
  t.erabi = { date: a.today, time: a.now, hitoId: hito.id, hitoName: hito.name };
  return { ok: true };
}
// 「返す額」1つを、選んだ行へ返せる額の割合で分ける。0円になった行は入れない
export function henkinWake(s, bans, yen) {
  const l = kaeseru(s);
  if (!l) return ng('この会計は読めません。返金していません。');
  const e = Array.isArray(bans) ? l.filter((g) => bans.includes(g.ban)) : [];
  if (!e.length || e.length !== bans.length) return ng('返す行を選んでください。', 'gyo');
  const kei = e.reduce((n, g) => n + g.nokori, 0);
  if (!kei) return ng('選んだ行に、返せる額がありません。', 'gyo');
  if (!int(yen, 1, MAX)) return ng('返す額を確かめてください。', 'yen');
  if (yen > kei) return ng(`返せる額は${kaku(kei)}までです。`, 'yen');
  return { ok: true, gyo: kubaru(e.map((g) => g.nokori), yen).map((v, i) => ({ ban: e[i].ban, yen: v })).filter((g) => g.yen) };
}
// 生きている返金を1件ずつ { h, yen, tax, hi（引く日）, staff, mise } に。staff・mise は売上に足す数（引くので負）。gyo＝行ごとの { ban, yen, w（戻す割引） }。税も担当も累計の差＝全部返すと元の会計とちょうど消し合う
export function henkinWari(s) {
  const l = henkinOf(s);
  if (!l) return null;
  if (!l.length) return [];
  const gyo = new Map(gyoGaku(s).map((g) => [g.ban, { ...g, n: g.yen - g.e, r: 0 }])), zei = (n) => Math.floor((n * 10) / 110);
  let nokori = s.total;
  return l.filter(ikiru).map((h) => {
    const staff = {}, gyoW = [], tasu = (id, n) => { if (n) staff[id] = (staff[id] ?? 0) + n; }, yen = h.gyo.reduce((n, g) => n + g.yen, 0);
    let mise = 0;
    for (const { ban, yen: y } of h.gyo) {
      const g = gyo.get(ban), E = (r) => Math.floor((g.e * r) / g.n), w = E(g.r + y) - E(g.r); // w＝戻す割引
      g.r += y; gyoW.push({ ban, yen: y, w });
      if (h.dare === 'mise') { mise -= y; continue; }
      tasu(g.id, -(y + w));
      if (s.waribiki === 'mise') mise += w; else tasu(s.waribiki === 'tantou' ? s.staffId : g.id, w);
    }
    const tax = zei(nokori) - zei(nokori - yen);
    nokori -= yen;
    return { h, yen, tax, hi: h.hi === 'moto' ? s.date : h.date, staff, mise, gyo: gyoW };
  });
}
// 返金する窓（定め＝docs/regi-3d2a.md）。m＝開いた時の写し・d＝選んだ物と打った額。書かない
// 入れ直せる返金の番（定め＝docs/regi-3d2e.md）。取り消してあり、まだ入れ直しに使っていない物。今日より後の日付の物は入れ直さない
export function ireNaoseru(s, today) {
  const l = henkinKatachi(s) ?? [], sumi = new Set(l.map((h) => h.moto));
  return l.flatMap((h, ban) => (!ikiru(h) && !tsunagari(l, ban).some(modotta) && !sumi.has(ban) && h.date <= today ? [ban] : []));
}
// 入れ直しの初めの値。行と額は、今の割り振りが前の行ごとの額と全部同じ時だけ入れる＝違う担当の売上から引かない
function ireHajime({ m, d }, ire, today) {
  const { moto, kazu, nao } = m;
  if (ire?.kazu !== kazu || ire.nao !== nao) return ng('ほかの画面で会計が変わっています。開き直して確かめてください。');
  if (!ireNaoseru(moto, today).includes(ire.ban)) return ng('入れ直す返金を選び直してください。', 'moto');
  const h = moto.henkin[ire.ban], bans = h.gyo.map((g) => g.ban), yen = h.gyo.reduce((n, g) => n + g.yen, 0), w = h.nao === nao ? henkinWake(moto, bans, yen) : null;
  const onaji = !!w?.ok && w.gyo.length === h.gyo.length && w.gyo.every((g) => h.gyo.some((v) => v.ban === g.ban && v.yen === g.yen));
  return {
    ok: true, m: { ...m, ire: { ban: ire.ban, date: h.date, time: h.time, dare: h.dare, hi: h.hi, h: henRireki(moto)[ire.ban] } },
    d: { ...d, bans: onaji ? bans : [], yen: onaji ? yen : '', kata: kaeseruKata(moto)[h.kata] > 0 ? h.kata : '', wake: h.wake, hito: m.hito.some(([id]) => id === h.hitoId) ? h.hitoId : '' },
  };
}
export function henHajime(st, id, ire, today) { // ire＝入れ直す時だけ。押した釦を描いた時の { ban, kazu, nao }
  const y = henYomu(st, id);
  if (!y.ok) return y;
  const moto = structuredClone(y.s), ue = kaeseruKata(moto), hoka = PAYS.filter((k) => k !== 'genkin' && ue[k] > 0);
  if (!ue.genkin) return ng('返せる額はありません。');
  const kata = !hoka.length ? 'genkin' : PAYS.filter((k) => moto.pays[k]).length === 1 ? hoka[0] : '';
  const r = { ok: true, m: { moto, kazu: henkinKazu(moto), nao: y.ato.length, hito: st.staff.filter((p) => !p.del).map((p) => [p.id, p.name]) }, d: { bans: [], yen: '', kata, wake: '', hito: '', tan: false } };
  return ire === undefined ? r : ireHajime(r, ire, today);
}
export function henErabu(m, d, ban) { // 選ぶ・外す。額は選んだ行の返せる額の和
  const bans = kaeseru(m.moto).filter((g) => g.nokori && d.bans.includes(g.ban) !== (g.ban === ban)), l = bans.map((g) => g.ban);
  return { ...d, bans: l, yen: l.length ? bans.reduce((n, g) => n + g.nokori, 0) : '', tan: false };
}
export const henKata = (d, kata) => ({ ...d, kata, tan: false });
export const henYen = (d, yen) => ({ ...d, yen, tan: false });
// 窓に出す物を全部。会計は m.moto だけで計算し、st からは設定だけ取る（別のタブで会計が変わった断りは口に任せる）
export function henMiru(st, m, d, kyou, ima) {
  const { date: today, time: now } = m.ire ?? { date: kyou, time: ima }; // 入れ直しは、日も設定も前の返金の物
  const { moto } = m, na = gname(m, { gyo: moto.lines.map((l, i) => ({ ...l, i })) }), ue = kaeseruKata(moto), settei = m.ire ? { dare: m.ire.dare, hi: m.ire.hi } : henkinSettei(st.shop);
  const gyo = kaeseru(moto).map(({ ban, nokori }) => { const l = moto.lines[ban]; return { ban, na: na.get(ban), qty: l.qty, yen: l.price * l.qty, nokori }; });
  const w = henkinWake(moto, d.bans, d.yen), k = w.ok && d.kata && d.yen > ue[d.kata] ? kataKoe(d.kata, ue[d.kata]) : w;
  const wake = k.ok ? k.gyo.map((g) => ({ ...g, na: na.get(g.ban) })) : [], ato = k.ok && settei && today >= moto.date ? henAto(m, k.gyo, settei, today, now) : null, u = tsukau(moto);
  return {
    hikae: { msg: u.ok ? null : u.msg, watasu: !!(u.ok && u.shop.toroku) && Number.isInteger(ato?.sashi) && moto.total - ato.sashi >= 10000 }, // 控えを出せるか。watasu＝今回を足した返金の和が1万円以上
    gyo, kata: PAYS.filter((v) => v === 'genkin' || ue[v] > 0).map((v) => ({ kata: v, ue: ue[v] })), wake, msg: k.ok ? null : k.msg, f: k.ok ? null : k.f,
    total: moto.total, mae: henkinMise(moto).gyo, ato, mita: settei && { date: today, ...settei },
  };
}
// 押した時に henkinSuru へ渡す物（定め＝docs/regi-3d2m.md）。mieta＝最後に画面へ描いた mita。押した時に計算し直した物は渡さない
export const henOsu = (r, m, d, mieta) => (r.msg ? ng(r.msg, r.f) : { ok: true, a: { id: m.moto.id, kazu: m.kazu, nao: m.nao, hitoId: d.hito, wake: d.wake, gyo: r.wake.map(({ ban, yen }) => ({ ban, yen })), kata: d.kata, tanmatsu: d.tan, shown: d.yen, mita: mieta ?? null, ...(m.ire && { moto: m.ire.ban }) } });
function henAto(m, gyo, settei, today, now) { // 返した後の数。写しへ1件足して、保存した後と同じ henkinWari に当てる。訳・人・返し方は数を変えないので仮の値
  const { moto } = m, s = { ...moto, henkin: [...(moto.henkin ?? []), { nao: m.nao, date: today, time: now, hitoId: moto.staffId, hitoName: moto.staffName, wake: 'gaku', gyo, kata: 'genkin', ...settei }] };
  const h = henkinWari(s)?.at(-1);
  if (!h) return null;
  return { yen: h.yen, hiku: h.hi, tan: tanNarabe(moto, h), mise: h.mise, sashi: nokoruGaku(s) };
}
function tanNarabe(moto, h) { // 行の順、その後に行に居ない主の担当（割引を持つ人）
  const na = new Map([...moto.lines.filter((l) => l.src !== 'disc'), moto].map((l) => [l.staffId, l.staffName]));
  return [...na].filter(([id]) => h.staff[id]).map(([id, n]) => ({ id, na: n, yen: h.staff[id] }));
}
// 返金を全部、足した順に（取り消した物も）。形だけ読む。品の名と額は、返した時の行の物。null＝形が読めない
export function henRireki(s) {
  const l = henkinKatachi(s), ato = l && l.length ? naoshiOf(s) : [];
  return l && l.map((h, ban) => {
    const lines = tojiLines(s, ato, h), na = gname({ moto: { lines } }, { gyo: lines.map((v, i) => ({ ...v, i })) }), t = h.torikeshi;
    return { ban, date: h.date, time: h.time, yen: h.gyo.reduce((n, g) => n + g.yen, 0), kata: PNAME[h.kata], hitoName: h.hitoName, wake: h.wake, shina: h.gyo.map((g) => ({ na: na.get(g.ban), yen: g.yen })), tori: t ? { date: t.date, time: t.time, hitoName: t.hitoName, ...(t.itsu && { itsu: t.itsu }) } : null };
  });
}
// 返金を取り消す窓（定め＝docs/regi-3d2c.md）。mita＝押した釦を描いた時の { kazu, nao }。違えば開かない＝押した行と違う返金を取り消さない
export function yameHajime(st, id, mita) {
  const y = yameYomu(st, id, mita);
  if (!y.ok) return y;
  const moto = structuredClone(y.s);
  return { ok: true, m: { moto, kazu: mita.kazu, nao: mita.nao, smn: y.l[y.ban].smn ?? 0, h: henRireki(moto)[y.ban], kata: y.l[y.ban].kata, mae: y.l.filter(ikiru).length - 1, hito: st.staff.filter((p) => !p.del).map((p) => [p.id, p.name]) }, d: { hito: '', tan: false, itsu: '' } };
}
// 「お金が戻ったか」を選び直す窓（定め＝docs/regi-4b5.md）。mita は取り消しの窓と同じ
export function erabiHajime(st, id, ban, mita) {
  const y = eraYomu(st, id, ban);
  if (!y.ok) return y;
  if (mita?.kazu !== henkinKazu(y.s) || mita.nao !== naoshiOf(y.s)?.length) return ng('ほかの画面で会計が変わっています。開き直して確かめてください。');
  const moto = structuredClone(y.s);
  return { ok: true, m: { moto, ban, smn: y.l[ban].smn ?? 0, modoSmn: y.t.smn ?? 0, h: henRireki(moto)[ban], itsu: y.t.itsu, hito: st.staff.filter((p) => !p.del).map((p) => [p.id, p.name]) }, d: { hito: '', itsu: y.t.itsu } };
}
export const erabiOsu = (m, d) => ({ id: m.moto.id, ban: m.ban, smn: m.smn, modoSmn: m.modoSmn, itsu: d.itsu, hitoId: d.hito });
export function yameMiru(m) { // 取り消した後の数。ato＝戻る1件（今の控えが読めない時は null）・nokoru＝残る返金（まだ読めない時は null）
  const { moto, h } = m, w = okSale(moto) ? henkinWari(moto)?.at(-1) : null, gyaku = (n) => (n ? -n : 0);
  const s = { ...moto, henkin: shirushi(moto.henkin, h.ban, { date: h.date, time: h.time, hitoId: moto.staffId, hitoName: moto.staffName }) }; // 印の日と人は数を変えないので仮の値
  return {
    h, mae: m.mae, total: moto.total, nokoru: henkinMise(s), mada: henkinOf(s) === null,
    ato: w ? { yen: w.yen, hiku: w.hi, dare: w.h.dare, tan: tanNarabe(moto, w).map((v) => ({ ...v, yen: gyaku(v.yen) })), mise: gyaku(w.mise) } : null,
  };
}
export const yameOsu = (m, d) => ({ id: m.moto.id, kazu: m.kazu, nao: m.nao, smn: m.smn, hitoId: d.hito, tanmatsu: d.tan, ...(d.itsu && { itsu: d.itsu }) });
// 返した後に残る額。null＝読めない
// 返金の控えの紙（定め＝docs/regi-3d3a.md・知らせは regi-3d3n.md）。watasu＝番号が在って、この会計の生きている返金の和が1万円以上（返還インボイスを渡す義務は元の会計の単位で見る）。会計に残った物だけから作る。ban＝s.henkin の番。税は henkinWari の同じ返金から取る＝何番目かで引くと、取り消した物が在る時にずれる
export function henkinKami(s, ban) {
  if (!s) return ng('この会計は見つかりません。');
  if (!okSale(s)) return ng('この会計は読めません。');
  const l = henkinOf(s), b = l?.[ban];
  if (!l) return ng('返金の控えを読めないので、紙は出せません。');
  if (!b) return ng('この返金は見つかりません。');
  if (!ikiru(b)) return ng('この返金は取り消されています。');
  const u = tsukau(s);
  if (!u.ok) return u;
  const wari = henkinWari(s), w = wari.find((v) => v.h === b), lines = tojiLines(s, naoshiOf(s), b), gyo = new Map(), { name, addr, tel, toroku } = u.shop;
  for (const g of b.gyo) { const na = lines[g.ban].name; gyo.set(na, (gyo.get(na) ?? 0) + g.yen); } // 担当の名は載せない。同じ名は1行
  return { ok: true, name, addr, tel, toroku: toroku || '', tarinai: tari(u.shop), atena: ji(s.custName), date: b.date, motoDate: s.date, gyo: [...gyo].map(([na, yen]) => ({ na, yen })), yen: w.yen, tax: w.tax, kata: b.kata, inv: !!toroku, dashi: u.dashi,
    watasu: !!toroku && wari.reduce((n, v) => n + v.yen, 0) >= 10000, hoka: wari.filter((v) => v !== w).map((v) => ({ ban: l.indexOf(v.h), date: v.h.date, yen: v.yen })) };
}
export const nokoruGaku = (s) => { const l = okSale(s) ? henkinWari(s) : null; return l && l.reduce((n, h) => n - h.yen, s.total); };
// 返金の見せ方（定め＝docs/regi-3d1.md）。生きている返金を足した順に1件ずつ。null＝読めない
export function henkinMise(s) {
  const l = okSale(s) ? henkinWari(s) : null;
  return l && { gyo: l.map(({ h, yen, hi }) => ({ date: h.date, time: h.time, yen, kata: PNAME[h.kata], hitoName: h.hitoName, hi })), nokori: nokoruGaku(s) };
}
// その日に返した、別の日の会計の返金。時刻の順
export const betsuNoHenkin = (st, date) => st.sales.flatMap((s) => (s?.date === date ? [] : henkinMise(s)?.gyo ?? []).filter((h) => h.date === date).map((h) => ({ s, h }))).sort((a, b) => a.h.time - b.h.time);
export const henkinYomenai = (st) => st.sales.filter((s) => henkinOf(s) === null); // 返金の控えを読めない会計を全部
// その日の担当ごとの売上（税込・返金を引いた後）。日の担当の数はこの1本だけで出す。いつも Σstaff＋mise＝daySales の合計
export function hiTantou(st, date) {
  const d = daySales(st, date);
  if (!d.ok) return d;
  const staff = {};
  let mise = 0;
  const tasu = (v) => { for (const [id, n] of Object.entries(v.staff)) staff[id] = (staff[id] ?? 0) + n; mise += v.mise; };
  for (const s of st.sales) {
    if (s.date === date) { const t = tantouUri(s); if (!t.ok) return t; tasu(t); }
    henkinWari(s).forEach((h) => { if (h.hi === date) tasu(h); });
  }
  if (Object.values(staff).reduce((n, x) => n + x, mise) !== d.total) return ng('担当ごとの売上が、合計と合いません。');
  return { ok: true, staff, mise };
}
// a〜z の日の売上を1回でまとめる（月次集計・定め＝docs/gekkei-a.md）。日の決め・割引と返金の割り方は上の部品のまま。件数は会計の数で、返金では減らない
// menu＝メニューと商品（定め＝docs/gekkei-b1.md）の行 { shu, na, yen, count }。額は割引前で、割引は「値引き」の1行。返金は元の行から yen＋w を引き、値引きへ w を足す
// 内訳の4つ（tantou・iri・kata・menu）は、額の和が total と違えば null＝その札は額を出さない。zero＝0円の会計の数
export const IRI = ['LINE', 'HPB', 'TEL', 'TEN'];
const SHU = { sejutsu: null, shohin: '商品', ryou: '追加料金', waribiki: '値引き' }, shuOf = (l) => (l.src === 'disc' ? 'waribiki' : l.src === 'fee' ? 'ryou' : l.kbn); // 施術だけ名前で分ける
function menuNarabe(menu) {
  const jun = Object.keys(SHU);
  return [...menu.values()].sort((p, q) => jun.indexOf(p.shu) - jun.indexOf(q.shu) || q.yen - p.yen || (p.na < q.na ? -1 : 1));
}
export function tsukiMatome(st, a, z) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const naka = (d) => d >= a && d <= z, src = new Map((Array.isArray(st.bookings) ? st.bookings : []).map((b) => [b?.id, b?.src]));
  const out = { ok: true, total: 0, count: 0, zero: 0, hi: {}, tantou: {}, mise: 0, iri: {}, kata: {} }, menu = new Map();
  const tasu = (o, k, yen, n = 0) => { const g = (o[k] ??= { yen: 0, count: 0 }); g.yen += yen; g.count += n; };
  const menuTasu = (l, yen, n = 0) => { const shu = shuOf(l), na = SHU[shu] ?? String(l.name).trim(), k = shu + ' ' + na, g = menu.get(k) ?? { shu, na, yen: 0, count: 0 }; g.yen += yen; g.count += n; menu.set(k, g); return k; };
  for (const k of [...IRI, 'nashi']) tasu(out.iri, k, 0); for (const k of PAYS) tasu(out.kata, k, 0);
  for (const s of st.sales) {
    const h = henkinWari(s), iri = IRI.includes(src.get(s.bookingId)) ? src.get(s.bookingId) : 'nashi';
    if (!h) return ng(YOMENAI);
    if (naka(s.date)) {
      const t = tantouUri(s); if (!t.ok) return t;
      out.total += s.total; out.count++; if (!s.total) out.zero++;
      tasu(out.hi, s.date, s.total, 1); tasu(out.iri, iri, s.total, 1);
      for (const [id, yen] of Object.entries(t.staff)) tasu(out.tantou, id, yen);
      for (const id of new Set(s.lines.filter((l) => l.src !== 'disc').map((l) => l.staffId))) tasu(out.tantou, id, 0, 1);
      out.mise += t.mise; for (const k of PAYS) if (s.pays[k]) tasu(out.kata, k, s.pays[k], 1);
      const deta = new Set(s.lines.map((l) => menuTasu(l, l.price * l.qty))); for (const k of deta) menu.get(k).count++;
    }
    for (const x of h) if (naka(x.hi)) {
      out.total -= x.yen; tasu(out.hi, x.hi, -x.yen); tasu(out.iri, iri, -x.yen); tasu(out.kata, x.h.kata, -x.yen);
      for (const [id, yen] of Object.entries(x.staff)) tasu(out.tantou, id, yen);
      out.mise += x.mise; for (const v of x.gyo) { menuTasu(s.lines[v.ban], -(v.yen + v.w)); if (v.w) menuTasu({ src: 'disc' }, v.w); }
    }
  }
  const wa = (o, n = 0) => Object.values(o).reduce((m, g) => m + g.yen, n);
  if (wa(out.hi) !== out.total) return ng('日ごとの売上が、合計と合いません。');
  if (wa(out.tantou, out.mise) !== out.total) out.tantou = null;
  if (wa(out.iri) !== out.total) out.iri = null;
  if (wa(out.kata) !== out.total) out.kata = null;
  out.menu = menuNarabe(menu); if (wa(out.menu) !== out.total) out.menu = null;
  return out;
}
// 直した所を字にする（定め＝docs/regi-3b1k.md）。a＝前・b＝後の会計。null＝担当の売上を数えられない
export const kaku = (n) => (n < 0 ? '−' : '') + '¥' + Math.abs(n).toLocaleString('ja-JP'), KNAME = { sejutsu: '施術', shohin: '商品' };
const gyoJi = (l, s, itsumo) => l.name + (l.src === 'fee' || l.src === 'disc' || l.kbn === 'shohin' ? `（${KNAME[l.kbn]}）` : '') + (l.qty > 1 ? '×' + l.qty : '') + ' ' + kaku(l.price * l.qty) + (l.src !== 'disc' && (itsumo || l.staffId !== s.staffId) ? `（担当 ${l.staffName}）` : '');
const haraiJi = (p) => { const l = PAYS.filter((k) => p[k]); return !l.length ? 'なし' : l.length === 1 ? PNAME[l[0]] : l.map((k) => PNAME[k] + ' ' + kaku(p[k])).join('＋'); };
export function kawari(a, b) {
  const ua = tantouUri(a), ub = tantouUri(b);
  if (!ua.ok || !ub.ok) return null;
  const out = [], push = (na, mae, ato) => out.push({ na, mae, ato });
  const zen = (s) => s.lines.every((l) => l.src === 'disc' || l.staffId === s.staffId), hitori = zen(a) && zen(b), itsumo = !hitori && a.staffId !== b.staffId;
  // 行を結ぶ。同じ名前が前に2行以上在る物は、どちらの行か字で分からないので、字に出る物が全部同じ行だけ
  const pair = new Map(), used = new Set(), musubu = (i, onaji) => { if (pair.has(i)) return; const j = b.lines.findIndex((m, k) => !used.has(k) && onaji(a.lines[i], m)); if (j >= 0) { used.add(j); pair.set(i, j); } };
  const onajiKa = (l) => (x, y) => l.every((g) => x[g] === y[g]);
  a.lines.forEach((l, i) => musubu(i, onajiKa(['name', 'kbn', 'price', 'qty', ...(hitori ? [] : ['staffId'])])));
  a.lines.forEach((l, i) => { if (a.lines.filter((x) => x.name === l.name).length === 1) musubu(i, onajiKa(['src', 'menuId', 'name'])); });
  if (a.total !== b.total) push('金額', kaku(a.total), kaku(b.total));
  if (a.staffId !== b.staffId) push(hitori ? '担当' : '会計の担当', a.staffName, b.staffName);
  const hitotsu = [a, b].every((s) => s.lines.length === 1 && s.lines[0].qty === 1);
  a.lines.forEach((l, i) => {
    if (!pair.has(i)) return;
    const m = b.lines[pair.get(i)];
    if (l.price !== m.price && !hitotsu) push(l.name + (l.qty > 1 || m.qty > 1 ? ' 1個' : ''), kaku(l.price), kaku(m.price));
    if (l.qty !== m.qty) push(l.name, l.qty + '個', m.qty + '個');
    if (l.staffId !== m.staffId && !hitori) push(l.name + 'の担当', l.staffName, m.staffName);
    if (l.kbn !== m.kbn) push(l.name + 'の種類', KNAME[l.kbn], KNAME[m.kbn]);
  });
  a.lines.forEach((l, i) => { if (!pair.has(i)) push('外した行', gyoJi(l, a, itsumo), null); });
  b.lines.forEach((l, j) => { if (!used.has(j)) push('足した行', null, gyoJi(l, b, itsumo)); });
  if (!hitori || ua.mise || ub.mise) { // 売上の行き先
    const na = new Map([a, b].flatMap((s) => [s, ...s.lines]).filter((w) => w.staffId).map((w) => [w.staffId, w.staffName]));
    for (const [id, n] of na) if ((ua.staff[id] ?? 0) !== (ub.staff[id] ?? 0)) push(n + 'の売上', kaku(ua.staff[id] ?? 0), kaku(ub.staff[id] ?? 0));
    if (ua.mise !== ub.mise) push('お店の売上', kaku(ua.mise), kaku(ub.mise));
  }
  const ha = haraiJi(a.pays), hb = haraiJi(b.pays);
  if (ha !== hb) push('支払い', ha, hb);
  if (a.pays.genkin && b.pays.genkin && a.azukari !== b.azukari) push('お預かり', kaku(a.azukari), kaku(b.azukari));
  if (!out.length) push([...pair].some(([i, j]) => i !== j) ? '行の並び' : a.lines.some((l, i) => l.src !== b.lines[i].src || l.menuId !== b.lines[i].menuId) ? 'メニューの選び直し' : '名前の写し', null, null);
  return out;
}
// 全部の会計の直した跡。新しい順（定め＝docs/regi-3b1t.md）。koware＝跡を読めない会計の数
export function atoIchiran(st) {
  const ken = [];
  let koware = 0;
  st.sales.forEach((s, i) => {
    if (!s || typeof s !== 'object' || s.naoshi === undefined) return;
    const l = kichin(s) ? naoshiOf(s) : null, k = l?.map((n, j) => kawari({ ...s, ...n.mae }, j + 1 < l.length ? { ...s, ...l[j + 1].mae } : s));
    if (!k || k.includes(null)) { koware++; return; }
    l.forEach((n, j) => ken.push({ s, n, kawari: k[j], i, j }));
  });
  ken.sort((a, b) => (a.n.date < b.n.date ? 1 : a.n.date > b.n.date ? -1 : b.n.time - a.n.time || b.i - a.i || b.j - a.j));
  return { ken: ken.map(({ s, n, kawari: k }) => ({ s, n, kawari: k })), koware };
}
// その日の見込み＝終わった会計＋まだ会計していない予約
export function mikomi(st, date) {
  const d = daySales(st, date);
  if (!d.ok) return d;
  const l = st.bookings.filter((b) => b.kind === 'cust' && b.date === date && LIVE.includes(b.status) && !paid(st, b.id));
  if (l.some((b) => !int(b.price, 0, MAX))) return ng('値段の読めない予約があります。');
  return { ok: true, total: d.total + l.reduce((n, b) => n + b.price, 0) };
}
