// レジの出し入れと動いたお金（定め＝docs/regi-4t.md）、日締め（定め＝docs/regi-4b.md・regi-4b2.md・regi-4b3.md）。現金は日付でなく「何回目の日締めの後か」の印 smn で数える
import { isDate } from './ops.js';
import { henkinModori, henkinWari, hiKata, okSale, tsukiKei, UTSUTTA, utsutta } from './regi.js';
const MAX = 9999999, PAYS = ['genkin', 'card', 'qr', 'point'];
export const KIND = ['tsukau', 'ireru', 'dasu'], RITSU = [10, 8, 1, 0]; // 使った・途中で足した・途中で抜いた／0＝税なし
// 使ったお金の種類（定め＝docs/tsukai-shurui.md）。鍵の無い行は、欄が出来る前に打った物＝ほか。使ったお金でない行は null
export const SHURUI = ['kai', 'kotsu', 'hoka'], shuruiOf = (r) => (r.kind === 'tsukau' ? r.shurui ?? 'hoka' : null);
const ng = (msg, f) => ({ ok: false, msg, ...(f && { f }) });
const int = (v, a, z) => Number.isInteger(v) && v >= a && v <= z;
const ji = (v, a, z) => typeof v === 'string' && v === v.trim() && int([...v].length, a, z); // 字の数。前後に空白の無い物だけ
const YOMENAI = 'レジの出し入れの記録を読めません。';
const uchikake = (d) => d < '2000'; // 年が打ちかけ（0002年など）。断るのは口だけ＝読む側へ足すと、前に残った1行で日締め全体が読めなくなる（定め＝docs/regi-nen.md）
const itsu = (v) => !!v && typeof v === 'object' && isDate(v.date) && int(v.time, 0, 1439);
const ikiru = (r) => r.torikeshi === undefined;
const maeBan = (l, ban) => l.slice(0, ban).findLastIndex(ikiru); // ban より前の、最後の生きた締め。無ければ −1
// 開いた時の締め＝[数, 生きた数]。違えば、別のタブが締めたか取り消した（定め＝docs/regi-4c2d.md）
export const kaiOf = (l) => [l.length, l.filter(ikiru).length];
const kawatta = (st, a) => a.kai !== undefined && JSON.stringify(a.kai) !== JSON.stringify(kaiOf(st.shime)) && ng('ほかの画面で日締めが変わりました。閉じて、開き直してください。');
// 食品の1%は 2027-04-01〜2029-03-31 の領収書だけ（国税庁）
export const ritsuYoi = (ritsu, date) => RITSU.includes(ritsu) && (ritsu !== 1 || (date >= '2027-04-01' && date <= '2029-03-31'));

function okGyo(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || !KIND.includes(r.kind) || !isDate(r.date) || !ji(r.na, 1, 30) || !int(r.yen, 1, MAX)) return false;
  if (r.kind === 'tsukau' ? !ji(r.mise, 0, 30) || !ritsuYoi(r.ritsu, r.date) || (r.shurui !== undefined && !SHURUI.includes(r.shurui)) : r.mise !== '' || r.ritsu !== null || r.shurui !== undefined) return false;
  return Number.isSafeInteger(r.smn) && r.smn >= 0 && isDate(r.iretaDate) && int(r.iretaTime, 0, 1439) && (ikiru(r) || itsu(r.torikeshi));
}
// 出し入れの全部の行。null＝読めない。直した行 moto は、前に在る・取り消した行を、1回だけ指す
export function tsukaiYomu(st) {
  const l = st.tsukai;
  if (!Array.isArray(l) || !l.every(okGyo) || new Set(l.map((r) => r.id)).size !== l.length) return null;
  const naoshita = l.filter((r) => r.moto !== undefined);
  if (new Set(naoshita.map((r) => r.moto)).size !== naoshita.length) return null;
  return l.every((r, i) => r.moto === undefined || l.slice(0, i).some((v) => v.id === r.moto && !ikiru(v))) ? l : null;
}
// 打った中身 → 残す形。断る時は1字も変えない
function nakami(a) {
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  if (typeof a.id !== 'string' || !a.id || !KIND.includes(a.kind)) return ng('使った・足した・抜いたを選んでください。', 'kind');
  if (!isDate(a.date)) return ng('日付を入れてください。', 'date');
  if (uchikake(a.date)) return ng('日付の年を確かめてください。', 'date');
  if (a.date > a.today) return ng('今日より後の日付は入れられません。', 'date');
  const na = String(a.na ?? '').trim(), tsukau = a.kind === 'tsukau', mise = tsukau ? String(a.mise ?? '').trim() : '';
  if (!na) return ng('何のお金かを入れてください。', 'na');
  if (!ji(na, 1, 30)) return ng('何のお金かは、30字までで入れてください。', 'na');
  if (!ji(mise, 0, 30)) return ng('お店の名前は、30字までで入れてください。', 'mise');
  if (tsukau && !SHURUI.includes(a.shurui)) return ng('種類を選んでください。', 'shurui');
  if (tsukau && !RITSU.includes(a.ritsu)) return ng('税率を選んでください。', 'ritsu');
  if (tsukau && !ritsuYoi(a.ritsu, a.date)) return ng('1%は、2027年4月1日から2029年3月31日までの領収書だけです。', 'ritsu');
  if (!int(a.yen, 1, MAX)) return ng('額は1円から9,999,999円までで入れてください。', 'yen');
  return { ok: true, r: { id: a.id, kind: a.kind, date: a.date, na, mise, ritsu: tsukau ? a.ritsu : null, yen: a.yen, ...(tsukau && { shurui: a.shurui }) } };
}
export function tsukaiIre(st, a) {
  const l = tsukaiYomu(st);
  if (!l) return ng(YOMENAI);
  if (l.some((r) => r.id === a.id)) return { ok: true }; // 2度押し
  const w = kawatta(st, a);
  if (w) return w;
  const n = nakami(a);
  if (!n.ok) return n;
  l.push({ ...n.r, smn: st.shime.length, iretaDate: a.today, iretaTime: a.now });
  return { ok: true };
}
const ikiteru = (l, id) => { const r = l.find((v) => v.id === id); return !r ? ng('その行がありません。') : ikiru(r) ? { ok: true, r } : ng('この行は、もう取り消されています。'); };
// 前の行に取り消しの印を付け、同じ印 smn・同じ入れた日時で1行足す＝締めた後に直しても、元の回の数が直る
export function tsukaiNaosu(st, a) {
  const l = tsukaiYomu(st);
  if (!l) return ng(YOMENAI);
  if (a.id === a.moto) return ng('開き直して確かめてください。'); // 新しい行には新しい id
  if (l.some((r) => r.id === a.id)) return { ok: true };
  const w = kawatta(st, a);
  if (w) return w;
  const m = ikiteru(l, a.moto);
  if (!m.ok) return m;
  if (utsutta(a.smn, m.r.smn)) return ng(UTSUTTA);
  const n = nakami(a);
  if (!n.ok) return n;
  m.r.torikeshi = { date: a.today, time: a.now };
  l.push({ ...n.r, smn: m.r.smn, iretaDate: m.r.iretaDate, iretaTime: m.r.iretaTime, moto: a.moto });
  return { ok: true };
}
export function tsukaiYame(st, a) {
  const l = tsukaiYomu(st);
  if (!l) return ng(YOMENAI);
  const w = kawatta(st, a);
  if (w) return w;
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const m = ikiteru(l, a.id);
  if (!m.ok) return m;
  if (utsutta(a.smn, m.r.smn)) return ng(UTSUTTA);
  m.r.torikeshi = { date: a.today, time: a.now };
  return { ok: true };
}
// 印が a〜z の行の選び。合計（ugoki）と一覧（ugokiGyo）が同じ物を使う。uri＝会計・kae＝返した物・kaeri＝「お金が戻った」の戻り・gyo＝出し入れ。kara より前の日の物は除く（定め＝docs/regi-4c4c1.md）
function erabu(st, a, z, kara) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const wari = st.sales.map(henkinWari), l = tsukaiYomu(st);
  if (wari.includes(null)) return ng('読めない返金があります。');
  if (!l) return ng(YOMENAI);
  const naka = (v) => (v.smn ?? 0) >= a && (v.smn ?? 0) <= z, modo = st.sales.flatMap(henkinModori);
  return { ok: true, uri: st.sales.filter((s) => naka(s) && s.date >= kara), kae: [...wari.flat(), ...modo].filter((x) => naka(x.h) && x.h.date >= kara), kaeri: modo.filter((x) => naka(x.h.torikeshi) && x.h.torikeshi.date >= kara), gyo: l.filter((r) => ikiru(r) && naka(r) && r.iretaDate >= kara) };
}
// 印が a〜z の、動いたお金。iri＝会計の今の払い方・kaeshi＝返した払い方（取り消してお金が戻った分は引く＝負も在る）・tsu/ire/dasu＝出し入れ・hi＝入れた日・kinHi＝その内の会計と返金の日。会社の設定は見ない。kara＝初めての締めだけに渡す日で、入れた日がそれより前の物を除く
export function ugoki(st, a, z, kara = '') {
  const e = erabu(st, a, z, kara);
  if (!e.ok) return e;
  const { uri, kae, kaeri, gyo } = e, wa = (v, f) => v.reduce((n, x) => n + f(x), 0), goto = (f) => Object.fromEntries(PAYS.map((k) => [k, f(k)]));
  const kinHi = [...uri.map((s) => s.date), ...kae.map((x) => x.h.date), ...kaeri.map((x) => x.h.torikeshi.date)], narabe = (v) => [...new Set(v)].sort(), dake = (kind) => wa(gyo.filter((r) => r.kind === kind), (r) => r.yen);
  return { ok: true, iri: goto((k) => wa(uri, (s) => s.pays[k] ?? 0)), kaeshi: goto((k) => wa(kae, (x) => (x.h.kata === k ? x.yen : 0)) - wa(kaeri, (x) => (x.h.kata === k ? x.yen : 0))),
    tsu: dake('tsukau'), ire: dake('ireru'), dasu: dake('dasu'), gyo, hi: narabe([...kinHi, ...gyo.map((r) => r.iretaDate)]), kinHi: narabe(kinHi) };
}

// ── 日締め。打った物だけを正とし、額は毎回数え直す ──
export const YOMENAI_S = '前の日締めを読めません。';
const TOKEI = 'この端末の時計を確かめてください。', HIRAKI = '開き直して確かめてください。';
const gaku = (v) => int(v, 0, MAX), tanOk = (v) => v === null || int(v, -MAX, MAX), moji = (v) => typeof v === 'string' && !!v;
const karaOk = (v, date) => isDate(v) && v <= date;
export const tsukihi = (d) => `${+d.slice(5, 7)}月${+d.slice(8)}日`;
const okShime = (r) => !!r && typeof r === 'object' && moji(r.id) && isDate(r.date) && (r.moto === null || gaku(r.moto)) && (r.kara === null || karaOk(r.kara, r.date)) && tanOk(r.sumi) && gaku(r.kazoe) && gaku(r.asu) && !!r.tan && tanOk(r.tan.card) && tanOk(r.tan.qr)
  && moji(r.hitoId) && moji(r.hitoName) && ji(r.hitoko, 0, 200) && isDate(r.iretaDate) && int(r.iretaTime, 0, 1439) && !!r.utsushi && typeof r.utsushi === 'object' && (ikiru(r) || (itsu(r.torikeshi) && moji(r.torikeshi.hitoId) && moji(r.torikeshi.hitoName)));
// 締めの全部。null＝読めない。生きた締めは日の順で、開けた時のお釣り moto と数え始めた日 kara を打ってあるのは一番前の1つだけ
export function shimeYomu(st) {
  const l = st.shime;
  if (!Array.isArray(l) || !l.every(okShime) || new Set(l.map((r) => r.id)).size !== l.length) return null;
  return l.filter(ikiru).every((r, i, v) => (i ? r.moto === null && r.kara === null && r.date > v[i - 1].date : r.moto !== null && r.kara !== null)) ? l : null;
}
// この回の物で、前の締めの日までの事だったかもしれない物（saki＝移す先）と、前の締め・取り消した締めの「入れる額・足す額」をまた打ったかもしれない行（gins＝その額）。止めない・気づかせるだけ
function kizuki(st, l, p, ban, gyo, gins) {
  const niju = gyo.filter((r) => (r.kind === 'dasu' && gins.includes(r.yen)) || (r.kind === 'ireru' && gins.includes(-r.yen))).map((r) => r.id);
  if (p < 0) return { mae: [], niju };
  const naka = (v) => (v.smn ?? 0) > p && (v.smn ?? 0) <= ban, saki = (d) => l.findIndex((r, i) => i <= p && ikiru(r) && r.date >= d);
  const yoyaku = (s) => { const d = st.bookings.find((b) => b.id === s.bookingId)?.date; return isDate(d) && s.date > d ? d : null; };
  const hi = [...st.sales.filter(naka).map((s) => ({ nani: 'uri', id: s.id, d: yoyaku(s) })), ...gyo.map((r) => ({ nani: 'tsu', id: r.id, d: r.date }))];
  return { mae: hi.filter((x) => x.d && saki(x.d) >= 0).map(({ d, ...x }) => ({ ...x, saki: saki(d) })), niju };
}
// ban 番目の締めの数。u＝打った物 {date,kara,moto,sumi,kazoe,asu,tan}（打っている途中の空は null）。これから締める時の ban は st.shime の数
export function shimeKazu(st, ban, u) {
  const l = shimeYomu(st);
  if (!l) return ng(YOMENAI_S);
  if (!isDate(u.date)) return ng('日付を入れてください。', 'date');
  const p = maeBan(l, ban), utta = (v) => (gaku(v) ? v : null);
  if (p >= 0 && (u.moto ?? null) !== null) return ng('開けた時のお釣りは、前の日締めの「明日のお釣り」です。' + HIRAKI, 'moto');
  if (p >= 0 && (u.kara ?? null) !== null) return ng('開けた時のお釣りは、前の日締めの「明日のお釣り」です。' + HIRAKI, 'kara');
  if (p < 0 && !karaOk(u.kara, u.date)) return ng('数え始めた日を確かめてください。', 'kara');
  // tori＝この回の取り消した締め。在れば、日締めで出た額としてもうレジから出した合計 sumi を人が打つ（足した分は引く）
  const kara = p < 0 ? u.kara : null, tori = l.slice(p + 1, ban).filter((r) => !ikiru(r) && (p >= 0 || r.date >= kara)).map((r) => ({ date: r.date, gin: r.kazoe - r.asu, sumi: r.sumi }));
  if (!tori.length && (u.sumi ?? null) !== null) return ng(HIRAKI, 'sumi');
  const sumi = int(u.sumi, -MAX, MAX) ? u.sumi : null, gins = [...(p >= 0 ? [l[p].kazoe - l[p].asu] : []), ...(sumi !== 0 ? tori.map((r) => r.gin) : [])];
  const g = ugoki(st, p + 1, ban, kara ?? undefined), uri = hiKata(st, u.date), tsuki = tsukiKei(st, u.date);
  for (const k of [g, uri, tsuki]) if (!k.ok) return k;
  const moto = p < 0 ? utta(u.moto) : l[p].asu, kazoe = utta(u.kazoe), asu = utta(u.asu), hiku = (a, b) => (a === null || b === null ? null : a - b);
  const genkin = { iri: g.iri.genkin, kaeshi: g.kaeshi.genkin, tsu: g.tsu, ire: g.ire, dasu: g.dasu };
  const aru = moto === null || (tori.length && sumi === null) ? null : moto + genkin.iri - genkin.kaeshi - genkin.tsu + genkin.ire - genkin.dasu - (sumi ?? 0);
  const app = { card: g.iri.card - g.kaeshi.card, qr: g.iri.qr - g.kaeshi.qr }, tan = { card: u.tan?.card ?? null, qr: u.tan?.qr ?? null };
  return { ok: true, date: u.date, kara, moto, sumi, tori, genkin, aru, kazoe, asu, sa: hiku(kazoe, aru), gin: hiku(kazoe, asu), app, tan, tanSa: { card: hiku(tan.card, app.card), qr: hiku(tan.qr, app.qr) },
    uri, tsuki, gyo: g.gyo, hoka: g.kinHi.filter((d) => d !== u.date), ...kizuki(st, l, p, ban, g.gyo, gins) };
}
// 回 ban の、現金・カード・QR が動いた行（新しい順）。kara＝画面に出ている shimeKazu の答えの kara（null は範囲なし）。smn・ban は kaiUtsusu へそのまま渡す。出し入れの時刻は入れた時の物なので出さない
export function ugokiGyo(st, ban, kara) {
  const l = shimeYomu(st);
  if (!l) return ng(YOMENAI_S);
  if (!int(ban, 0, l.length)) return ng('その日締めがありません。');
  const e = erabu(st, maeBan(l, ban) + 1, ban, kara ?? '');
  if (!e.ok) return e;
  const moto = new Map(st.sales.flatMap((s) => (s.henkin ?? []).map((h, i) => [h, { id: s.id, ban: i, na: s.custName }])));
  const hara = (v) => Object.fromEntries(['genkin', 'card', 'qr'].flatMap((k) => (v[k] ? [[k, v[k]]] : [])));
  const gyo = [...e.uri.map((s) => ({ nani: 'uri', id: s.id, smn: s.smn ?? 0, date: s.date, time: s.time, na: s.custName, pays: hara(s.pays) })),
    ...e.kae.map(({ h, yen }) => ({ nani: 'hen', ...moto.get(h), smn: h.smn ?? 0, date: h.date, time: h.time, pays: hara({ [h.kata]: -yen }) })),
    ...e.kaeri.map(({ h, yen }) => ({ nani: 'mod', ...moto.get(h), smn: h.torikeshi.smn, date: h.torikeshi.date, time: h.torikeshi.time, pays: hara({ [h.kata]: yen }) })),
    ...e.gyo.map((r) => ({ nani: 'tsu', id: r.id, smn: r.smn, date: r.date, time: null, na: r.na, mise: r.mise, kind: r.kind, ireta: r.iretaDate, pays: { genkin: r.kind === 'ireru' ? r.yen : -r.yen } }))].filter((g) => Object.keys(g.pays).length);
  return { ok: true, gyo: gyo.map((g, i) => [g, i]).sort(([a, i], [b, j]) => (a.date === b.date ? (b.time ?? -1) - (a.time ?? -1) || j - i : a.date < b.date ? 1 : -1)).map(([g]) => g) };
}
// 締める日でない日の内、カードか QR が動いた日（tan）と現金が動いた日（gen）。出し入れは入れない。k＝shimeKazu の答え。k.hoka はポイントだけの日も入るので、画面の字には使わない（定め＝docs/regi-4d3.md）
export function hokaHi(st, ban, k) {
  const g = ugokiGyo(st, ban, k.kara);
  if (!g.ok) return { tan: k.hoka, gen: k.hoka };
  const hi = (f) => [...new Set(g.gyo.filter((r) => r.nani !== 'tsu' && r.date !== k.date && f(r.pays)).map((r) => r.date))].sort();
  return { tan: hi((p) => p.card || p.qr), gen: hi((p) => p.genkin) };
}
const kazuDake = (k) => { if (!k || typeof k !== 'object') return null; const { mae, niju, ...v } = k; return v; }; // 気づかせる一覧は、数が変わったかの比べに入れない
// 出し入れの行の smn は比べない（締め直した日の行は、外して移すと smn だけ変わる）。写しに残す形（kazuDake）と記録の行は変えない
const smnNuki = (k) => { const v = kazuDake(k); return Array.isArray(v?.gyo) ? { ...v, gyo: v.gyo.map((r) => (r ? { ...r, smn: undefined } : r)) } : v; };
const onaji = (a, b) => JSON.stringify(smnNuki(a)) === JSON.stringify(smnNuki(b));
const tsukiNuki = (k) => { const v = kazuDake(k); if (v) delete v.tsuki; return v; }; // 写しは書き換えない（kazuDake が作った別の入れ物から抜く）
const KAWARI = '締めた後の直しで、数が変わりました。';
// 締めてある物の今の数と、締めた時から変わったか。kawari＝月の合計も見る・kawariHi＝その日の数だけ（締めた日の画面は月の合計を出さない）
export function shimeMiru(st, ban) {
  const l = shimeYomu(st);
  if (!l) return ng(YOMENAI_S);
  if (!l[ban]) return ng('その日締めがありません。');
  const kazu = shimeKazu(st, ban, l[ban]);
  return kazu.ok ? { ok: true, kazu, kawari: onaji(kazu, l[ban].utsushi) ? '' : KAWARI, kawariHi: onaji(tsukiNuki(kazu), tsukiNuki(l[ban].utsushi)) ? '' : KAWARI } : kazu;
}
const dare = (st, id) => st.staff.find((p) => p.id === id && !p.del);
const HITO = '入れた人を選んでください。';
export function shimeru(st, a) { // a.mita＝画面に出ていた shimeKazu の答え
  if (moji(a.id) && Array.isArray(st.shime) && st.shime.some((r) => r?.id === a.id)) return { ok: true }; // 2度押し
  const l = shimeYomu(st);
  if (!l) return ng(YOMENAI_S);
  if (!moji(a.id)) return ng(HIRAKI);
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng(TOKEI);
  if (!isDate(a.date)) return ng('日付を入れてください。', 'date');
  if (a.date > a.today) return ng('今日より後の日付は締められません。', 'date');
  const mae = l.findLast(ikiru);
  if (mae && mae.date >= a.date) return ng(`${tsukihi(mae.date)}を締めてあります。締め直す時は、先に締めを取り消してください。`, 'date');
  const k = shimeKazu(st, l.length, a);
  if (!k.ok) return k;
  if (k.kara !== null && uchikake(k.kara)) return ng('数え始めた日を確かめてください。', 'kara');
  if (!onaji(k, a.mita)) return ng('数が変わりました。もう一度確かめてください。');
  const han = (f, na) => !gaku(a[f]) && ng(`${na}を、0円から9,999,999円までで入れてください。`, f);
  const dame = (!mae && han('moto', '開けた時のお釣り')) || (k.tori.length > 0 && k.sumi === null && ng('もう動かしたお金を入れてください。無い時は0です。', 'sumi')) || han('kazoe', '数えた額') || han('asu', '明日のお釣り');
  if (dame) return dame;
  if (!tanOk(k.tan.card) || !tanOk(k.tan.qr)) return ng('端末の合計を確かめてください。', 'tan');
  const hitoko = String(a.hitoko ?? '').trim(), hito = dare(st, a.hitoId);
  if (!ji(hitoko, 0, 200)) return ng('ひとことは、200字までで入れてください。', 'hitoko');
  if (!hito) return ng(HITO, 'hito');
  // 写しは切り離す（出し入れの行と同じ物を指すと、後の直しが写しにも入り「変わりました」が出ない）
  l.push({ id: a.id, date: a.date, kara: k.kara, moto: mae ? null : a.moto, sumi: k.sumi, kazoe: a.kazoe, asu: a.asu, tan: k.tan, hitoId: hito.id, hitoName: hito.name, hitoko, iretaDate: a.today, iretaTime: a.now, utsushi: structuredClone(kazuDake(k)) });
  return { ok: true };
}
// 取り消せるのは、生きた最後の締めだけ。会計が読めなくても取り消せる
export function shimeYame(st, a) {
  const l = shimeYomu(st);
  if (!l) return ng(YOMENAI_S);
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng(TOKEI);
  const r = l.find((v) => v.id === a.id), ato = l.findLast(ikiru);
  if (!r) return ng('その日締めがありません。');
  if (!ikiru(r)) return ng('この日締めは、もう取り消されています。');
  if (r !== ato) return ng(`先に、${tsukihi(ato.date)}の締めを取り消してください。`);
  const hito = dare(st, a.hitoId);
  if (!hito) return ng(HITO, 'hito');
  r.torikeshi = { date: a.today, time: a.now, hitoId: hito.id, hitoName: hito.name };
  return { ok: true };
}
// 締める前に動いていたお金を、その締めの回へ移す（kai＝st.shime の数 なら今の回へ戻す）。書き換えるのは印 smn だけ
export function kaiUtsusu(st, a) { // a＝{nani:'uri'|'hen'|'mod'|'tsu', id, ban（返金が何番目か）, kai＝移す先, smn＝描いた時の回, shimeKai＝描いた時の kaiOf}。mod＝お金が戻った返金の、戻りの方（docs/regi-4b4b.md）
  const yomu = ugoki(st, 0, 0), l = shimeYomu(st), { nani, id, ban, kai } = a, suru = (v) => { if ((v.smn ?? 0) === kai) return { ok: true }; if (utsutta(a.smn, v.smn)) return ng(UTSUTTA); v.smn = kai; return { ok: true }; };
  if (!yomu.ok) return yomu;
  if (!l) return ng(YOMENAI_S);
  const ima = (h) => h.torikeshi?.itsu === 'ima', s = ['uri', 'hen', 'mod'].includes(nani) ? st.sales.find((v) => v.id === id) : null;
  const m = nani === 'tsu' ? ikiteru(st.tsukai, id) : nani === 'hen' ? ikiteru((s?.henkin ?? []).map((h, i) => ({ id: i, torikeshi: ima(h) ? undefined : h.torikeshi, h })), ban) : nani === 'mod' ? ikiteru((s?.henkin ?? []).flatMap((h, i) => (ima(h) ? [{ id: i, h: h.torikeshi }] : [])), ban) : s ? { ok: true, r: s } : ng('その行がありません。');
  if (!m.ok) return m;
  const w = kawatta(st, { kai: a.shimeKai });
  if (w) return w;
  if (!int(kai, 0, l.length)) return ng('その日締めがありません。');
  if (kai < l.length && !ikiru(l[kai])) return ng('その締めは、取り消されています。');
  return suru(m.r.h ?? m.r);
}
