// 日締めを打つ画面の、画面の無い決め（定め＝docs/regi-4c2a.md 行き先・docs/regi-4c2h.md 下書き）。中身も下書きも書き換えない
// ★下書き H は1つだけで、1つの日 H.hi の物。打った数は別の日へ移らない★
import { addDays, isDate, kaneji, num, raku, tsuriOf } from './ops.js';
import { YOMENAI_S, kaiOf, shimeKazu, shimeYomu, tsukihi, ugoki } from './shime.js';
const ikiru = (r) => r.torikeshi === undefined, hayai = (a, b) => (a < b ? a : b);
// 触った欄の字と釦。kata＝もう動かしたお金の［出した］［足した］［まだ］・Fu＝［−］の印
const JI = ['kara', 'moto', 'kazoe', 'asu', 'sumi', 'kata', 'card', 'qr', 'hito', 'hitoko'], FU = ['cardFu', 'qrFu'], KATA = ['', 'dashita', 'tashita', 'mada'];
const okJi = (j) => !!j && typeof j === 'object' && !Array.isArray(j) && Object.entries(j).every(([k, v]) => (FU.includes(k) ? typeof v === 'boolean' : JI.includes(k) && typeof v === 'string' && (k !== 'kata' || KATA.includes(v))));
const okH = (h) => !!h && typeof h === 'object' && typeof h.id === 'string' && !!h.id && isDate(h.hi) && isDate(h.tsukutta) && Array.isArray(h.kai) && h.kai.length === 2 && h.kai.every((n) => Number.isSafeInteger(n) && n >= 0) && (h.kara === null || (isDate(h.kara) && h.kara <= h.hi)) && okJi(h.ji);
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
  const hajime = hayai(p >= 0 ? addDays(l[p].date, 1) : u.hi[0] ?? today, today), ato = hayai(u.kinHi.at(-1) ?? u.hi[0] ?? today, today);
  return { ok: true, hajime, shoki: ato < hajime ? hajime : ato, his: u.hi };
}
// 日締めの画面で何を出すか。ban＝番地の日（無ければ null）・h＝hodoku の答え。答え H を残し、答え hi が番地と違えば番地を替える
// nani：dame＝口の文だけ／shimeta＝締めた日（shimeBan＝その日の生きた締めの番。0も在る。無ければ1行だけ）／betsu＝別の日を打ちかけている1行／utsu＝打つ画面（furui＝作った日が今日でない。出すのは開いた時だけ＝画面が決める）
export function michi(st, ban, h, today) {
  const l = shimeYomu(st), d = isDate(ban) ? ban : null;
  if (!l) return { nani: 'dame', hi: ban, msg: YOMENAI_S, H: h };
  const { H, bun } = yomu(l, h, today), mae = l.findLast(ikiru);
  const shimeta = (v) => {
    if (!mae || v > mae.date) return null;
    const shimeBan = l.findIndex((r) => ikiru(r) && r.date === v), s = { nani: 'shimeta', hi: v, H };
    return shimeBan < 0 ? { ...s, msg: `${tsukihi(mae.date)}までを締めてあります。` } : { ...s, msg: `${tsukihi(v)}を締めてあります。`, shimeBan };
  };
  const s = d && shimeta(d);
  if (s) return s;
  const n = hani(st, l, today);
  if (!n.ok) return { nani: 'dame', hi: ban, msg: n.msg, H };
  const naka = d !== null && d >= n.hajime && d <= today, utsu = (hi) => ({ nani: 'utsu', hi, bun, furui: H !== null && H.tsukutta !== today, H });
  if (H) return naka && d !== H.hi ? { nani: 'betsu', hi: d, modoru: H.hi, msg: `${tsukihi(H.hi)}の日締めを打ちかけています。`, H } : utsu(H.hi);
  return naka ? utsu(d) : shimeta(n.shoki) ?? utsu(n.shoki);
}

// ‹ › の行き先 [前, 次]。無ければ ''（定め＝docs/regi-4c3c.md）。締めた日どうしは、間の締めの無い日を飛ばす
export function tonari(st, hi, h, today) {
  const l = shimeYomu(st); if (!l) return ['', ''];
  const hiru = l.filter(ikiru).map((r) => r.date), owari = hiru.at(-1);
  const iku = (v) => { const m = michi(st, v, h, today); return m.hi === v && (['utsu', 'betsu'].includes(m.nani) || m.shimeBan !== undefined) ? v : ''; };
  if (owari === undefined || hi > owari) return [iku(addDays(hi, -1)), iku(addDays(hi, 1))];
  return [hiru.findLast((v) => v < hi) ?? '', hiru.find((v) => v > hi) ?? iku(addDays(owari, 1))];
}

// 数え始めた日と開けた時のお釣りの、触っていない時の元。前の生きた締めが在れば、どちらも無い（口が前の締めから取る）
function moto(st, l, hi, today) {
  const mae = l.findLast(ikiru), n = hani(st, l, today);
  if (!n.ok) return n;
  const M = mae ? undefined : l.findLast((r) => r.kara !== null); // 2回目以後の締めは kara も moto も null
  return { ok: true, mae, M, l: l.slice(l.findLastIndex(ikiru) + 1), his: n.his, kara: mae ? null : hayai(M ? M.kara : n.shoki, hi) };
}
// 欄に出す字の全部（触った物は打った字のまま）と、数えていない日の知らせ bun。michi が utsu の時だけ呼ぶ
export function ran(st, H, hi, today) {
  const m = moto(st, shimeYomu(st), hi, today); // m.l＝今の回の、取り消した締め
  if (!m.ok) return m;
  const ji = H?.ji ?? {}, kara = m.mae ? null : ji.kara ?? (H ? H.kara : m.kara);
  // お釣りは数え始めた日の朝の額＝取り消した締めの物は、数え始める日が同じ時だけ使う（違う日の物を使うと、現金を2重に数える）
  const nuke = isDate(kara) ? m.his.findLast((d) => d < kara) : undefined;
  // 初めての日締め（取り消した締めも無い）で、数え始めた日より前にお金が動いていない時だけ、開店の準備で決めた額を使う（定め＝docs/kaiten-b.md）
  const saisho = !m.l.length && !m.mae && isDate(kara) && !nuke ? tsuriOf(st.shop) : null;
  const tsuri = m.mae ? null : ji.moto ?? (m.M && kara === m.M.kara ? String(m.M.moto) : String(saisho ?? ''));
  // ひとこと＝今の回に、この日で締めて取り消した物の一番後。明日のお釣りは、日を問わず一番後の取り消した締め C と違ったら空（黙って替えず、打ってもらう）。端末は数えた額と同じ「今を測る物」＝入れない
  const C = m.l.at(-1), hajime = m.mae ? String(m.mae.asu) : tsuri;
  return { ok: true, bun: nuke ? `${tsukihi(nuke)}までの分は数えていません。入れる時は、数え始めた日を変えてください。` : '',
    ran: { kazoe: '', sumi: '', kata: '', card: '', cardFu: false, qr: '', qrFu: false, hito: '', hitoko: m.l.findLast((r) => r.date === hi)?.hitoko ?? '', asu: C && C.asu !== suji(hajime) ? '' : hajime, ...ji, kara, moto: tsuri } };
}
// 触った（打った）物を足した下書き。無ければ、その日の物として作る。★人が触った欄だけを渡す★（初めの字を入れると、後の見直しが止まる）
export function fureru(st, H, { id, hi, today }, ji = {}) {
  if (H) return { ...H, ji: { ...H.ji, ...ji } };
  const l = shimeYomu(st), m = moto(st, l, hi, today);
  return m.ok ? { id, hi, tsukutta: today, kai: kaiOf(l), kara: m.kara, ji: { ...ji } } : null;
}

// ── 打った字→渡す値と、現金の行（定め＝docs/regi-4c2k.md）。数は全部 shimeKazu の答え ──
const SHIRUSHI = /^[-−▲△]/, fu = (v) => (v ? -v : 0); // 0 を −0 にしない
// 空＝null・読めない字＝'x'（空と分ける。口は x を断り、数は「—」）
const suji = (s) => (s === null || raku(s) === '' ? null : num(s) ?? 'x');
// 端末の合計の欄に打った字：頭の − や ▲ は印に移し、字は数字だけ残す。印が無ければ、今の印に触らない
export function tanJi(key, s) {
  const t = String(s ?? '').normalize('NFKC').replace(/[,\s¥\\円]/g, '');
  return SHIRUSHI.test(t) ? { [key]: raku(t.slice(1)), [key + 'Fu']: true } : { [key]: raku(s) };
}
// もう動かしたお金の釦。［まだ］は額の字も消す
export const kataOsu = (kata) => (kata === 'mada' ? { kata, sumi: '' } : { kata });
const tanSu = (s, m) => { const v = suji(s); return m && Number.isInteger(v) ? fu(v) : v; };
function sumiSu({ kata, sumi }) {
  if (kata === 'mada') return 0;
  const v = kata ? suji(sumi) : null;
  return kata === 'tashita' && Number.isInteger(v) ? fu(v) : v;
}
// 打つ画面の数。u＝口へ渡す値・k＝shimeKazu の答え（見せる数も mita もこれ1つ）・r＝欄の字と知らせ
export function utsuKazu(st, H, hi, today) {
  const r = ran(st, H, hi, today);
  if (!r.ok) return r;
  const v = r.ran, ban = st.shime.length, u = { date: hi, kara: v.kara, moto: suji(v.moto), sumi: null, kazoe: suji(v.kazoe), asu: suji(v.asu), tan: { card: tanSu(v.card, v.cardFu), qr: tanSu(v.qr, v.qrFu) } };
  let k = shimeKazu(st, ban, u);
  if (k.ok && k.tori.length) { u.sumi = sumiSu(v); k = shimeKazu(st, ban, u); } // 取り消した締めが無い回に、もう動かしたお金は無い
  return { ok: true, r, u, k };
}
// レジの現金の行。足すと「あるはずの額」。0円の行は、売上と使ったの2つだけ残す
export function genkinGyo(k) {
  const g = k.genkin, l = [['開けた時のお釣り', k.moto], ['現金の売上', g.iri], [g.kaeshi < 0 ? '戻ったお金' : '返したお金', fu(g.kaeshi)], ['使ったお金', fu(g.tsu)], ['足したお金', g.ire], ['抜いたお金', fu(g.dasu)], [k.sumi < 0 ? 'もうレジに足した額' : 'もうレジから出した額', fu(k.sumi ?? 0)]];
  return l.filter(([, yen], i) => i < 2 || i === 3 || yen !== 0).map(([na, yen]) => ({ na, yen }));
}
export const ginNa = (k) => (k.gin < 0 ? 'レジに足す額' : '銀行に入れる額'); // 画面と紙で同じ判じ
// 開いている日と年が違えば、年も付ける
export const nenHi = (d, hi) => (d.slice(0, 4) === hi.slice(0, 4) ? '' : +d.slice(0, 4) + '年') + tsukihi(d);
// 前の日締めの分かもしれない行を気づかせる札（定め＝docs/regi-4c4b.md）。k＝shimeKazu の答え・oboe＝［いいえ］［このまま］の鍵
// smn と shimeKai は★描いた時の物★＝押した時に口が今の物と比べる。1つの行は1枚。両方に当たる行は niju が先
export function fudaKazu(st, k, hi, oboe) {
  const UGOKI = { tsukau: '使った', ireru: '足した', dasu: '抜いた' }, en = (v) => kaneji(String(v)), shimeKai = kaiOf(st.shime), dasu = (kagi, o) => (oboe.has(kagi) ? [] : [{ kagi, shimeKai, ...o }]);
  const niju = k.niju.flatMap((id) => {
    const g = k.gyo.find((r) => r.id === id), nuku = g.kind === 'dasu';
    return dasu('niju・' + id, { kata: 'niju', id, smn: g.smn ?? 0, atama: `${nuku ? 'レジから抜いた' : 'レジに足した'}　${g.na}　${en(g.yen)}`, bun: `日締めの${nuku ? '銀行に入れる額' : 'レジに足す額'}と同じ額です。日締めで数えた分なら、取り消してください。` });
  });
  const mae = k.mae.flatMap(({ nani, id, saki }) => {
    if (nani === 'tsu' && niju.some((v) => v.id === id)) return [];
    const s = st.shime[saki], d = nenHi(s.date, hi), o = { kata: 'mae', nani, id, saki, d }, kiku = (v) => `${d}の日締めで数えた時に、もう${v}ですか。`, kagi = ['mae', nani, id, s.id].join('・');
    if (nani === 'tsu') {
      const g = k.gyo.find((r) => r.id === id);
      return dasu(kagi, { ...o, smn: g.smn ?? 0, atama: `${UGOKI[g.kind]}　${g.na}　${en(g.yen)}（${nenHi(g.date, hi)}）`, bun: kiku(g.kind === 'ireru' ? 'レジに入っていたお金' : 'レジから出ていたお金') });
    }
    const u = st.sales.find((v) => v.id === id), kane = [['genkin', '現金'], ['card', 'カード'], ['qr', 'QR']].filter(([p]) => u.pays[p]).map(([p, na]) => `${na} ${en(u.pays[p])}`);
    if (!kane.length || u.henkin?.length) return []; // 移るのは会計だけ。返金が残ると数が合わない
    const na = typeof u.custName === 'string' && u.custName.trim() ? u.custName + ' 様　' : '';
    return dasu(kagi, { ...o, smn: u.smn ?? 0, atama: `会計　${na}${kane.join('・')}（${nenHi(st.bookings.find((b) => b.id === u.bookingId).date, hi)}の予約）`, bun: kiku(u.pays.genkin ? 'レジに入っていたお金' : '済んでいた会計') });
  });
  const l = [...niju, ...mae];
  return { fuda: l.slice(0, 3), hoka: Math.max(0, l.length - 3) };
}
// 口 shimeru へ渡す物の全部（定め＝docs/regi-4c2t.md）。K＝今 画面に出ている utsuKazu の答え。★画面では足さない・抜かない★
export const wataseru = (H, K, today, now) => ({ ...K.u, id: H.id, mita: K.k, hitoId: K.r.ran.hito, hitoko: K.r.ran.hitoko, today, now });
