// 日締めを打つ画面の、画面の無い決め（定め＝docs/regi-4c2a.md 行き先・docs/regi-4c2h.md 下書き）。中身も下書きも書き換えない
// ★下書き H は1つだけで、1つの日 H.hi の物。打った数は別の日へ移らない★
import { addDays, isDate } from './ops.js';
import { YOMENAI_S, shimeYomu, tsukihi, ugoki } from './shime.js';
const ikiru = (r) => r.torikeshi === undefined, hayai = (a, b) => (a < b ? a : b);
// 触った欄の字と釦。kata＝もう動かしたお金の［出した］［足した］［まだ］・Fu＝［−］の印
const JI = ['kara', 'moto', 'kazoe', 'asu', 'sumi', 'kata', 'card', 'qr', 'hito', 'hitoko'], FU = ['cardFu', 'qrFu'], KATA = ['', 'dashita', 'tashita', 'mada'];
const okJi = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && Object.entries(j).every(([k, v]) => (FU.includes(k) ? typeof v === 'boolean' : JI.includes(k) && typeof v === 'string' && (k !== 'kata' || KATA.includes(v))));
const okH = (h) => !!h && typeof h === 'object' && typeof h.id === 'string' && !!h.id && isDate(h.hi) && isDate(h.tsukutta) && Array.isArray(h.kai) && h.kai.length === 2 && h.kai.every((n) => Number.isSafeInteger(n) && n >= 0) && (h.kara === null || (isDate(h.kara) && h.kara <= h.hi)) && okJi(h.ji);
const kaiOf = (l) => [l.length, l.filter(ikiru).length];
// 残した字 → 下書き。null＝無い。読めない字は、michi が①で捨てる物にする
export const hodoku = (raw) => { if (raw === null) return null; try { return JSON.parse(raw) ?? 'x'; } catch { return 'x'; } };

// 下書きを読む。H＝残す物（null＝無い）・bun＝捨てた訳
function yomu(l, h, today) {
  if (h === null) return { H: null, bun: '' };
  if (!okH(h)) return { H: null, bun: '打ちかけを読めませんでした。' };
  if (l.some((r) => r.id === h.id)) return { H: null, bun: '' }; // もう締めた物
  if (String(h.kai) !== String(kaiOf(l))) return { H: null, bun: 'ほかの画面で日締めが変わりました。もう一度打ってください。' };
  if (h.hi > today) return { H: null, bun: '今日より後の日の打ちかけだったので、消しました。' };
  return { H: h, bun: '' };
}
// 締められる日の範囲 hajime〜今日 と、初めに開く日 shoki。his＝今の回に入れた日
function hani(st, l, today) {
  const p = l.findLastIndex(ikiru), u = ugoki(st, p + 1, l.length);
  if (!u.ok) return u;
  const hajime = hayai(p >= 0 ? addDays(l[p].date, 1) : u.hi[0] ?? today, today), ato = hayai(u.hi.at(-1) ?? today, today);
  return { ok: true, hajime, shoki: ato < hajime ? hajime : ato, his: u.hi };
}
// 日締めの画面で何を出すか。ban＝番地の日（無ければ null）・h＝hodoku の答え。答え H を残し、答え hi が番地と違えば番地を替える
// nani：dame＝口の文だけ／shimeta＝締めた1行／betsu＝別の日を打ちかけている1行／utsu＝打つ画面（furui＝作った日が今日でない。出すのは開いた時だけ＝画面が決める）
export function michi(st, ban, h, today) {
  const l = shimeYomu(st), d = isDate(ban) ? ban : null;
  if (!l) return { nani: 'dame', hi: ban, msg: YOMENAI_S, H: h };
  const { H, bun } = yomu(l, h, today), mae = l.findLast(ikiru);
  const shimeta = (v) => (!mae || v > mae.date ? null : { nani: 'shimeta', hi: v, msg: l.some((r) => ikiru(r) && r.date === v) ? `${tsukihi(v)}を締めてあります。` : `${tsukihi(mae.date)}までを締めてあります。`, H });
  const s = d && shimeta(d);
  if (s) return s;
  const n = hani(st, l, today);
  if (!n.ok) return { nani: 'dame', hi: ban, msg: n.msg, H };
  const naka = d !== null && d >= n.hajime && d <= today, utsu = (hi) => ({ nani: 'utsu', hi, bun, furui: H !== null && H.tsukutta !== today, H });
  if (H) return naka && d !== H.hi ? { nani: 'betsu', hi: d, modoru: H.hi, msg: `${tsukihi(H.hi)}の日締めを打ちかけています。`, H } : utsu(H.hi);
  return naka ? utsu(d) : shimeta(n.shoki) ?? utsu(n.shoki);
}

// 数え始めた日と開けた時のお釣りの、触っていない時の元。前の生きた締めが在れば、どちらも無い（口が前の締めから取る）
function moto(st, l, hi, today) {
  const mae = l.findLast(ikiru), n = hani(st, l, today);
  if (!n.ok) return n;
  const M = mae ? undefined : l.findLast((r) => r.kara !== null); // 2回目以後の締めは kara も moto も null
  return { ok: true, mae, M, his: n.his, kara: mae ? null : hayai(M ? M.kara : n.shoki, hi) };
}
// 欄に出す字の全部（触った物は打った字のまま）と、数えていない日の知らせ bun。michi が utsu の時だけ呼ぶ
export function ran(st, H, hi, today) {
  const m = moto(st, shimeYomu(st), hi, today);
  if (!m.ok) return m;
  const ji = H?.ji ?? {}, kara = m.mae ? null : ji.kara ?? (H ? H.kara : m.kara);
  // お釣りは数え始めた日の朝の額＝取り消した締めの物は、数え始める日が同じ時だけ使う（違う日の物を使うと、現金を2重に数える）
  const tsuri = m.mae ? null : ji.moto ?? (m.M && kara === m.M.kara ? String(m.M.moto) : '');
  const nuke = isDate(kara) ? m.his.findLast((d) => d < kara) : undefined;
  return { ok: true, bun: nuke ? `${tsukihi(nuke)}までの分は数えていません。入れる時は、数え始めた日を変えてください。` : '',
    ran: { kazoe: '', sumi: '', kata: '', card: '', cardFu: false, qr: '', qrFu: false, hito: '', hitoko: '', asu: m.mae ? String(m.mae.asu) : tsuri, ...ji, kara, moto: tsuri } };
}
// 触った（打った）物を足した下書き。無ければ、その日の物として作る。★人が触った欄だけを渡す★（初めの字を入れると、後の見直しが止まる）
export function fureru(st, H, { id, hi, today }, ji = {}) {
  if (H) return { ...H, ji: { ...H.ji, ...ji } };
  const l = shimeYomu(st), m = moto(st, l, hi, today);
  return m.ok ? { id, hi, tsukutta: today, kai: kaiOf(l), kara: m.kara, ji: { ...ji } } : null;
}
