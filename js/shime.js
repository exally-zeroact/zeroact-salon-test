// レジの出し入れと、動いたお金（定め＝docs/regi-4t.md）。現金は日付でなく「何回目の日締めの後か」の印 smn で数える
import { isDate } from './ops.js';
import { henkinWari, okSale } from './regi.js';
const MAX = 9999999, PAYS = ['genkin', 'card', 'qr', 'point'];
export const KIND = ['tsukau', 'ireru', 'dasu'], RITSU = [10, 8, 1, 0]; // 使った・途中で足した・途中で抜いた／0＝税なし
const ng = (msg, f) => ({ ok: false, msg, ...(f && { f }) });
const int = (v, a, z) => Number.isInteger(v) && v >= a && v <= z;
const ji = (v, a, z) => typeof v === 'string' && v === v.trim() && int([...v].length, a, z); // 字の数。前後に空白の無い物だけ
const YOMENAI = 'レジの出し入れの記録を読めません。';
const itsu = (v) => !!v && typeof v === 'object' && isDate(v.date) && int(v.time, 0, 1439);
const ikiru = (r) => r.torikeshi === undefined;
// 食品の1%は 2027-04-01〜2029-03-31 の領収書だけ（国税庁）
const ritsuYoi = (ritsu, date) => RITSU.includes(ritsu) && (ritsu !== 1 || (date >= '2027-04-01' && date <= '2029-03-31'));

function okGyo(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || !KIND.includes(r.kind) || !isDate(r.date) || !ji(r.na, 1, 30) || !int(r.yen, 1, MAX)) return false;
  if (r.kind === 'tsukau' ? !ji(r.mise, 0, 30) || !ritsuYoi(r.ritsu, r.date) : r.mise !== '' || r.ritsu !== null) return false;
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
  if (a.date > a.today) return ng('今日より後の日付は入れられません。', 'date');
  const na = String(a.na ?? '').trim(), tsukau = a.kind === 'tsukau', mise = tsukau ? String(a.mise ?? '').trim() : '';
  if (!na) return ng('何のお金かを入れてください。', 'na');
  if (!ji(na, 1, 30)) return ng('何のお金かは、30字までで入れてください。', 'na');
  if (!ji(mise, 0, 30)) return ng('お店の名前は、30字までで入れてください。', 'mise');
  if (tsukau && !RITSU.includes(a.ritsu)) return ng('税率を選んでください。', 'ritsu');
  if (tsukau && !ritsuYoi(a.ritsu, a.date)) return ng('1%は、2027年4月1日から2029年3月31日までの領収書だけです。', 'ritsu');
  if (!int(a.yen, 1, MAX)) return ng('額は1円から9,999,999円までで入れてください。', 'yen');
  return { ok: true, r: { id: a.id, kind: a.kind, date: a.date, na, mise, ritsu: tsukau ? a.ritsu : null, yen: a.yen } };
}
export function tsukaiIre(st, a) {
  const l = tsukaiYomu(st);
  if (!l) return ng(YOMENAI);
  if (l.some((r) => r.id === a.id)) return { ok: true }; // 2度押し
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
  const m = ikiteru(l, a.moto);
  if (!m.ok) return m;
  const n = nakami(a);
  if (!n.ok) return n;
  m.r.torikeshi = { date: a.today, time: a.now };
  l.push({ ...n.r, smn: m.r.smn, iretaDate: m.r.iretaDate, iretaTime: m.r.iretaTime, moto: a.moto });
  return { ok: true };
}
export function tsukaiYame(st, a) {
  const l = tsukaiYomu(st);
  if (!l) return ng(YOMENAI);
  if (!isDate(a.today) || !int(a.now, 0, 1439)) return ng('この端末の時計を確かめてください。');
  const m = ikiteru(l, a.id);
  if (!m.ok) return m;
  m.r.torikeshi = { date: a.today, time: a.now };
  return { ok: true };
}
// 印が a〜z の、動いたお金。iri＝会計の今の払い方・kaeshi＝返した払い方・tsu/ire/dasu＝出し入れ・hi＝入れた日。日付も会社の設定も見ない
export function ugoki(st, a, z) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const wari = st.sales.map(henkinWari), l = tsukaiYomu(st);
  if (wari.includes(null)) return ng('読めない返金があります。');
  if (!l) return ng(YOMENAI);
  const naka = (v) => (v.smn ?? 0) >= a && (v.smn ?? 0) <= z, wa = (v, f) => v.reduce((n, x) => n + f(x), 0), goto = (f) => Object.fromEntries(PAYS.map((k) => [k, f(k)]));
  const uri = st.sales.filter(naka), kae = wari.flat().filter((x) => naka(x.h)), gyo = l.filter((r) => ikiru(r) && naka(r)), dake = (kind) => wa(gyo.filter((r) => r.kind === kind), (r) => r.yen);
  return { ok: true, iri: goto((k) => wa(uri, (s) => s.pays[k] ?? 0)), kaeshi: goto((k) => wa(kae, (x) => (x.h.kata === k ? x.yen : 0))),
    tsu: dake('tsukau'), ire: dake('ireru'), dasu: dake('dasu'), gyo, hi: [...new Set([...uri.map((s) => s.date), ...kae.map((x) => x.h.date), ...gyo.map((r) => r.iretaDate)])].sort() };
}
