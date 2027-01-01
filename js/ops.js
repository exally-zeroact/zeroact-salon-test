// 予約の決まり（画面から切り離した計算だけ・同じ入力なら同じ答え）。
// 倉庫につなぐ時（作る順番の3）は、この ops を倉庫の関数に置き換える＝画面は変えない。
import { DARE, dashinaosu, finishSale, hazusu, henkinErabi, henkinSuru, henkinYame, HI, kbnOf, modosu, naosu, paid, RYOGAKU, ryoshuDasu, WARI } from './regi.js';
import { kaiUtsusu, shimeru, shimeYame, tsukaiIre, tsukaiNaosu, tsukaiYame } from './shime.js';
import { nyukinIre, nyukinNaosu, nyukinSettei, nyukinYame, savePoint } from './nyukin.js';
export const STEP = 30;
export const LIVE = ['yoyaku', 'kita']; // 時間を使う予約（取り消し・来なかった は使わない）
const DAY = 86400000;
export const toDate = (s) => new Date(s + 'T00:00:00Z');
const TSUKI_HI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// 会計を読むたびに何万回も呼ぶので、Date を作らずに数で見る（答えは Date で見るのと同じ＝tests/ops.test.mjs）
export const isDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8), uru = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  return d >= 1 && d <= (m === 2 && uru ? 29 : TSUKI_HI[m - 1] ?? 0);
};
export const addDays = (s, n) => new Date(+toDate(s) + n * DAY).toISOString().slice(0, 10);
export const dow = (s) => toDate(s).getUTCDay();
// いつもの勤務を真ん中で2つに切る（定め＝docs/hanjitsu.md）。切れない時は []
export const hanbun = ({ start: s, end: e }) => { const c = Math.floor((s + e) / 2 / STEP) * STEP; return s < c && c < e ? [[s, c], [c, e]] : []; };
export const hm = (m) => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
export const md = (s) => +s.slice(5, 7) + '月' + +s.slice(8, 10) + '日（' + '日月火水木金土'[dow(s)] + '）';

const kana = (s) => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export const norm = (s) => kana(String(s ?? '').normalize('NFKC')).toLowerCase().replace(/[\s\-‐−–—ー()]/g, '');
export const telKey = (s) => String(s ?? '').normalize('NFKC').replace(/\D/g, '');
// 打たれた数（全角・カンマ・円記号も読む）。読めない時は null＝0 とは呼ばない
export const num = (s) => {
  const t = String(s ?? '').normalize('NFKC').replace(/[,\s¥\\円分]/g, '');
  return /^\d{1,7}$/.test(t) ? +t : null;
};
// お金を打つ欄の字。覚えるのは数字だけ（raku）・見せるのは ¥20,000（kaneji）。数で無い字は打ったまま残す（黙って消さない）
export const raku = (s) => {
  const t = String(s ?? '').normalize('NFKC').replace(/[,\s¥\\円]/g, '');
  return t === '' ? '' : /^\d+$/.test(t) ? t.replace(/^0+(?=\d)/, '') : String(s);
};
export const kaneji = (s) => { const t = raku(s); return /^\d+$/.test(t) ? '¥' + t.replace(/\B(?=(\d{3})+$)/g, ',') : t; };
// 最初のお釣り。0円は「在る」・読めない物は「まだ」（null）
export const tsuriOf = (shop) => (Number.isInteger(shop.tsuri) && shop.tsuri >= 0 && shop.tsuri <= 9999999 ? shop.tsuri : null);
const ROWS = ['あいうえお', 'かきくけこがぎぐげご', 'さしすせそざじずぜぞ', 'たちつてとだぢづでど', 'なにぬねの', 'はひふへほばびぶべぼぱぴぷぺぽ', 'まみむめも', 'やゆよ', 'らりるれろ', 'わをん'];
export const rowOf = (yomi) => {
  const c = kana(String(yomi || '').normalize('NFKC').trim())[0];
  const i = c ? ROWS.findIndex((r) => r.includes(c)) : -1;
  return i < 0 ? 'ほか' : ROWS[i][0];
};

// その日その人の勤務。休みは null
export function workOf(st, date, staffId) {
  const p = st.staff.find((x) => x.id === staffId);
  if (!p || p.del) return null;
  const o = st.shifts[date + '|' + staffId];
  if (o) return o.off ? null : { s: o.s, e: o.e };
  if (st.shop.closedDow.includes(dow(date)) || p.offDow.includes(dow(date))) return null;
  return { s: p.start, e: p.end };
}
// 予約の表と窓の、時刻の幅 [初め, 終わり]（30分のマスに広げる。定め＝docs/heiten-haba.md）
// ds＝出す日。sids＝予約も入れる時の、表に列の在る人（入れない時は空）。moto＝窓で開いている、保存してある予約
export function habaOf(st, ds, sids = [], moto = null) {
  const l = [[st.shop.open, st.shop.close]], hi = ds.filter(isDate);
  for (const p of st.staff) if (!p.del) { l.push([p.start, p.end]); for (const d of hi) { const w = workOf(st, d, p.id); if (w) l.push([w.s, w.e]); } }
  if (sids.length) for (const b of st.bookings) if (hi.includes(b.date) && LIVE.includes(b.status) && sids.includes(b.staffId)) l.push([b.start, b.start + b.len]);
  if (moto) l.push([moto.start, moto.start + moto.len]);
  const t = (i) => l.map((x) => x[i]).filter(Number.isInteger);
  return [Math.max(0, Math.floor(Math.min(...t(0)) / STEP) * STEP), Math.min(1440, Math.ceil(Math.max(...t(1)) / STEP) * STEP)];
}
// 手がふさがっている時間。待ち時間に別の予約を入れてよい店では、待ちを抜く
export function busy(st, b) {
  const s = b.start, e = b.start + b.len;
  if (!st.shop.waitDouble || !b.waitLen) return [[s, e]];
  const a = s + b.waitAt, z = Math.min(a + b.waitLen, e);
  return [[s, Math.min(a, e)], [z, e]].filter(([x, y]) => y > x);
}
export const hits = (st, a, b) => busy(st, a).some(([s, e]) => busy(st, b).some(([x, y]) => s < y && x < e));
export const clash = (st, b) => st.bookings.find((x) => x.id !== b.id && x.date === b.date && x.staffId === b.staffId && LIVE.includes(x.status) && hits(st, x, b));
export const nameOf = (st, b) => (b.kind === 'block' ? b.title : b.custId ? (st.customers.find((c) => c.id === b.custId)?.name ?? '名前なし') : '名前はあとで');

const ng = (msg, x) => ({ ok: false, msg, ...x });
// レシートに載せる店の情報（定め＝docs/regi-2c1.md）。無い欄は未設定・型か番号の形が違えば null（読めない）
const YOKO = /[‐‑−–—―ー-]/g, han = (v) => String(v ?? '').normalize('NFKC');
export const TOROKU = /^T\d{13}$/;
export const RESI = ['addr', 'tel', 'inv', 'toroku'];
export function resiOf(shop) {
  const r = { addr: shop.addr ?? '', tel: shop.tel ?? '', inv: shop.inv ?? null, toroku: shop.toroku ?? '' };
  if ([r.addr, r.tel, r.toroku].some((v) => typeof v !== 'string') || ![null, true, false].includes(r.inv)) return null;
  return r.inv && !TOROKU.test(r.toroku) ? null : r;
}
const text = (v, n) => String(v ?? '').trim().slice(0, n);
// 断りは、画面に出して認めた文だけを通す。true は全部通す（定め＝docs/soredemo-2.md）
const mita = (force, msg) => force === true || (Array.isArray(force) && force.includes(msg));
// 日にちと時間が読めない予約は、どの様子でも残さない（定め＝docs/hizuke-kara.md）
function katachi(b) {
  if (!isDate(b.date)) return ng('日にちを選んでください。');
  if (!Number.isInteger(b.start) || b.start < 0 || !Number.isInteger(b.len) || b.len < 5 || b.start + b.len > 1440) return ng('時間を確かめてください。');
  return null;
}
// 予約に入れるメニューの値。前と同じメニューなら、受けた時の値段と待ちのまま。選べないメニューは null
const menuBun = (st, old, a) => {
  const m = old && old.menuId === a.menuId ? { ...old, id: old.menuId, name: old.menuName } : st.menus.find((x) => x.id === a.menuId && !x.del);
  return m ? { menuId: m.id, menuName: m.name, price: m.price, waitAt: m.waitAt, waitLen: m.waitLen } : null;
};
// 新しい予約の窓で選んでいる物を、表に仮に置く枠（定め＝docs/kariwaku.md）。置けない時は null。保存には使わない
export function kariOf(st, d) {
  if (!d.staffId || !isDate(d.date) || !Number.isInteger(d.start)) return null;
  const blk = d.kind === 'block', m = blk ? null : menuBun(st, null, d), kimeta = Number.isInteger(d.len) && d.len > 0;
  return { kari: true, kind: d.kind, src: blk ? 'BLK' : d.src, date: d.date, start: d.start, len: kimeta ? d.len : STEP, staffId: d.staffId, shimei: !blk && !!d.shimei, waitAt: m?.waitAt ?? 0, waitLen: m?.waitLen ?? 0, na: blk ? '新しい予定' : '新しい予約', ji: `${hm(d.start)}〜${kimeta ? hm(d.start + d.len) : ''}${m ? '　' + m.menuName : ''}` };
}
const nenOk = (d) => d >= '2000' && d < '2100';
// 在る予約を何時まで延ばせるか（定め＝docs/nobasu.md）。null＝今のままで保存が断るか訊く。
// kagiri＝限り（予約 x・勤務・店・端）の時刻、made＝30分の釦で届く時刻、owari＝今の終わり
export function nobasu(st, d) {
  const old = st.bookings.find((x) => x.id === d.id);
  if (!old || !isDate(d.date) || !nenOk(d.date) || katachi(d)) return null;
  const w = workOf(st, d.date, d.staffId), m = d.kind === 'block' ? {} : menuBun(st, old, d), { open, close } = st.shop, owari = d.start + d.len;
  if (!w || !m) return null;
  const sue = Math.min(w.e, close), hata = Math.min(d.start + 720, 1440);
  if (d.start < w.s || d.start < open || owari > sue) return null;
  const aite = st.bookings.filter((x) => x.id !== d.id && x.date === d.date && x.staffId === d.staffId && LIVE.includes(x.status)).sort((a, b) => a.start - b.start);
  const ataru = (e) => aite.find((x) => hits(st, x, { start: d.start, len: e - d.start, waitAt: m.waitAt, waitLen: m.waitLen }));
  if (ataru(owari)) return null;
  const saki = Math.max(owari, Math.min(sue, hata));
  let kagiri = owari, x = null;
  while (!(x = ataru(kagiri + 1)) && kagiri < saki) kagiri++;
  return { owari, kagiri, made: owari + Math.floor((kagiri - owari) / STEP) * STEP, naze: x ? 'yoyaku' : kagiri < sue ? 'hata' : w.e <= close ? 'kinmu' : 'mise', x: x || null };
}
function put(st, b, force) {
  const p = st.staff.find((x) => x.id === b.staffId);
  if (!p || p.del) return ng('担当を選んでください。');
  const k = katachi(b);
  if (k) return k;
  const w = workOf(st, b.date, b.staffId);
  if (!w) return ng(`${md(b.date)}は ${p.name} が休みです。`);
  const c = clash(st, b);
  if (c) return ng(`${hm(c.start)}〜${hm(c.start + c.len)} の ${nameOf(st, c)} と重なります。`);
  // 勤務と店の時間の外（定め＝docs/heiten-toi.md）。訊くのは1回だけ＝勤務の字に出ていない店の外が在れば、1つの文に両方書く
  const { open, close } = st.shop, e = b.start + b.len, mae = b.start < w.s, ato = e > w.e, saki = b.start < open, sue = e > close, mise = `お店の時間（${hm(open)}〜${hm(close)}）からはみ出します。`;
  const ryo = (saki && w.s !== open) || (sue && w.e !== close), kin = `${p.name} の勤務（${hm(w.s)}〜${hm(w.e)}）`;
  const hami = mae || ato ? kin + (ryo ? 'と、' + mise : 'からはみ出します。') : saki || sue ? mise : '';
  if (hami && !mita(force, hami)) return ng(hami, { canForce: true });
  return { ok: true };
}
const later = (st, today, f) => st.bookings.filter((b) => b.date >= today && b.status === 'yoyaku' && f(b)).sort((a, b) => (a.date + String(a.start).padStart(4, '0')).localeCompare(b.date + String(b.start).padStart(4, '0')));
const ichiban = (st, l) => `${md(l[0].date)} ${hm(l[0].start)} ${nameOf(st, l[0])}${l.length > 1 ? ` ほか${l.length - 1}件` : ''}`, nokori = (st, l) => `先に予約を動かしてください。${ichiban(st, l)}`;
// 勤務を変えた後に「休みの日の予約」が残るなら止める
function offCheck(st, next, today) {
  const l = later(st, today, (b) => workOf(st, b.date, b.staffId) && !workOf(next, b.date, b.staffId));
  return l.length ? ng(nokori(st, l)) : null;
}

// 時間を短くした後、外に残る予約を知らせる（定め＝docs/jikan-soto.md）。勤務とお店は別々に比べる＝合わせて見ると、片方のはみ出しがもう片方を隠す
function soto(st, next, a) {
  const deru = (s, b, w) => [[w.s, w.e], [s.shop.open, s.shop.close]].flatMap(([h, o]) => [Math.max(0, h - b.start), Math.max(0, b.start + b.len - o)]);
  const l = later(st, a.today, (b) => {
    const w0 = workOf(st, b.date, b.staffId), w1 = workOf(next, b.date, b.staffId); if (b.kind === 'block' || !w0 || !w1) return false;
    const mae = deru(st, b, w0); return deru(next, b, w1).some((v, i) => v > mae[i]) && !paid(st, b.id);
  });
  const msg = l.length && `時間の外に残る予約が${l.length}件あります。${ichiban(st, l)}`;
  return msg && !mita(a.force, msg) ? ng(msg, { canForce: true }) : null;
}

// 会計済みの予約＝メモと、名前なしの予約にお客さまを結ぶ事だけ。担当を外した後や休みの日でも直せるよう put は通さない
function saveKaikeizumi(st, old, a) {
  const to = a.newCust ? a.newCust.id : a.custId || null;
  const same = (a.kind === 'block' ? 'block' : 'cust') === old.kind && ['date', 'start', 'len', 'staffId', 'menuId', 'src'].every((k) => a[k] === old[k]) && !!a.shimei === !!old.shimei && (a.status === undefined || a.status === old.status);
  if (!same || (old.custId && to !== old.custId)) return ng('会計済みです。メモだけ直せます。');
  if (a.newCust && !old.custId) {
    const r = OPS.saveCustomer(st, { ...a.newCust, isNew: true });
    if (!r.ok) return r;
  }
  if (!old.custId && to && !st.customers.some((c) => c.id === to && !c.del)) return ng('お客さまが見つかりません。');
  old.custId = to;
  old.memo = text(a.memo, 300);
  return { ok: true };
}

export const OPS = {
  finishSale: (st, a) => finishSale(st, a),
  dashinaosu: (st, a) => dashinaosu(st, a),
  naosu: (st, a) => naosu(st, a),
  henkinSuru: (st, a) => henkinSuru(st, a),
  henkinYame: (st, a) => henkinYame(st, a),
  henkinErabi: (st, a) => henkinErabi(st, a),
  modosu: (st, a) => modosu(st, a),
  hazusu: (st, a) => hazusu(st, a),
  ryoshuDasu: (st, a) => ryoshuDasu(st, a),
  tsukaiIre: (st, a) => tsukaiIre(st, a),
  tsukaiNaosu: (st, a) => tsukaiNaosu(st, a),
  tsukaiYame: (st, a) => tsukaiYame(st, a),
  nyukinIre: (st, a) => nyukinIre(st, a), // カード・QRの入金（js/nyukin.js）
  nyukinNaosu: (st, a) => nyukinNaosu(st, a),
  nyukinYame: (st, a) => nyukinYame(st, a),
  shimeru: (st, a) => shimeru(st, a),
  shimeYame: (st, a) => shimeYame(st, a),
  kaiUtsusu: (st, a) => kaiUtsusu(st, a),
  saveBooking(st, a) {
    const old = st.bookings.find((x) => x.id === a.id);
    if (old && a.isNew) return { ok: true, dup: true }; // 2度押し＝1件のまま
    if (!old && !a.isNew) return ng('この予約は見つかりません。');
    if (old && paid(st, old.id)) return saveKaikeizumi(st, old, a);
    const b = { id: a.id, kind: a.kind === 'block' ? 'block' : 'cust', date: a.date, start: a.start, len: a.len, staffId: a.staffId, src: a.src, shimei: !!a.shimei, memo: text(a.memo, 300), status: !old ? 'yoyaku' : ['yoyaku', 'kita', 'konai', 'torikeshi'].includes(a.status) ? a.status : old.status };
    if (b.kind === 'block') {
      b.title = text(a.title, 30) || '休憩';
    } else {
      const m = menuBun(st, old, a);
      if (!m) return ng('メニューを選んでください。');
      Object.assign(b, m);
      if (a.newCust) {
        const r = OPS.saveCustomer(st, { ...a.newCust, isNew: true });
        if (!r.ok) return r;
        b.custId = a.newCust.id;
      } else {
        b.custId = a.custId || null;
        if (b.custId && !st.customers.some((c) => c.id === b.custId)) return ng('お客さまが見つかりません。');
      }
    }
    if (isDate(b.date) && !nenOk(b.date)) return ng('日にちの年を確かめてください。'); // 打ちかけの年（0002年など）は残さない（定め＝docs/yoyaku-nen.md）
    if (LIVE.includes(b.status)) {
      const r = put(st, b, a.force);
      if (!r.ok) return r;
    } else { // 済んだ事の記録＝休み・重なり・担当は見ない
      const k = katachi(b);
      if (k) return k;
    }
    if (old) Object.assign(old, b); else st.bookings.push(b);
    return { ok: true };
  },
  setStatus(st, a) {
    const b = st.bookings.find((x) => x.id === a.id);
    if (!b) return ng('この予約は見つかりません。');
    if (a.moto && chigau(b, a.moto)) return { ...ng('この予約は別の所で変わりました。開き直してください。'), kawatta: true };
    if (!['yoyaku', 'kita', 'konai', 'torikeshi'].includes(a.status)) return ng('変えられません。');
    if (a.status !== 'kita' && paid(st, b.id)) return ng('会計済みです。');
    if (LIVE.includes(a.status) && !LIVE.includes(b.status)) { // 戻す時は、空いた所に別の予約が入っていないか
      const r = put(st, b, true);
      if (!r.ok) return r;
    }
    b.status = a.status;
    return { ok: true };
  },
  // 担当だけを変える。見ていた予約と違っていたら変えない（定め＝docs/shift-tantou.md）
  setTantou(st, a) {
    const b = st.bookings.find((x) => x.id === a.id);
    if (!b) return { ...ng('この予約は見つかりません。'), kawatta: true };
    if (!a.moto || chigau(b, a.moto)) return { ...ng('この予約は別の所で変わりました。開き直してください。'), kawatta: true };
    if (paid(st, b.id)) return ng('会計済みです。');
    if (b.status !== 'yoyaku') return ng('変えられません。');
    if (!(b.date >= a.today)) return ng('過ぎた日の予約は変えられません。');
    if (b.staffId === a.staffId) return { ok: true };
    const r = put(st, { ...b, staffId: a.staffId }, a.force);
    if (!r.ok) return r;
    b.staffId = a.staffId;
    return { ok: true };
  },
  saveCustomer(st, a) {
    const old = st.customers.find((x) => x.id === a.id);
    if (old && a.isNew) return { ok: true, dup: true };
    if (!old && !a.isNew) return ng('お客さまが見つかりません。');
    const c = { id: a.id, name: text(a.name, 40), yomi: text(a.yomi, 40), tel: text(a.tel, 20), note: text(a.note, 500), memo: text(a.memo, 1000) };
    if (!c.name) return ng('お名前を入れてください。');
    const k = telKey(c.tel);
    if (c.tel && (k.length < 9 || k.length > 11)) return ng('電話番号の数字を確かめてください。');
    const same = k && st.customers.find((x) => x.id !== c.id && !x.del && telKey(x.tel) === k);
    const onaji = same && `同じ電話番号の ${same.name} 様がいます。`;
    if (same && !mita(a.force, onaji)) return ng(onaji, { canForce: true, sameId: same.id });
    if (old) Object.assign(old, c); else st.customers.push(c);
    return { ok: true };
  },
  delCustomer(st, a) {
    const c = st.customers.find((x) => x.id === a.id);
    if (!c) return ng('お客さまが見つかりません。');
    const l = later(st, a.today, (b) => b.custId === c.id);
    if (l.length) return ng(nokori(st, l));
    c.del = true;
    return { ok: true };
  },
  saveMenu(st, a) {
    const old = st.menus.find((x) => x.id === a.id);
    if (old && a.isNew) return { ok: true, dup: true };
    if (!old && !a.isNew) return ng('このメニューは見つかりません。');
    const m = { id: a.id, name: text(a.name, 40), price: num(a.price), min: String(a.min ?? '').trim() === '' ? 0 : num(a.min), waitAt: String(a.waitAt ?? '').trim() === '' ? 0 : num(a.waitAt), waitLen: String(a.waitLen ?? '').trim() === '' ? 0 : num(a.waitLen), line: !!a.line, desc: text(a.desc, 300), kbn: a.kbn ?? kbnOf(old) };
    if (!['sejutsu', 'shohin'].includes(m.kbn)) return ng('施術か商品かを選んでください。');
    if (!m.name) return ng('名前を入れてください。');
    if (st.menus.some((x) => x.id !== m.id && !x.del && norm(x.name) === norm(m.name))) return ng('同じ名前のメニューがあります。');
    if (m.price === null) return ng('値段は数字で入れてください。');
    if (m.min === null || m.min > 720) return ng('かかる時間は 720分までの数字で入れてください。');
    if (m.waitAt === null || m.waitLen === null) return ng('待ち時間は数字で入れてください。');
    if (!m.waitLen) m.waitAt = 0;
    if (m.waitAt + m.waitLen > m.min) return ng('待ち時間が、かかる時間より長くなっています。');
    if (m.line && !m.min) return ng('LINEの予約に出すには、かかる時間が要ります。');
    if (old) Object.assign(old, m); else st.menus.push(m);
    return { ok: true };
  },
  delMenu(st, a) { // 入っている予約は、受けた時の名前と値段のまま残る
    const m = st.menus.find((x) => x.id === a.id);
    if (!m) return ng('このメニューは見つかりません。');
    m.del = true;
    return { ok: true };
  },
  saveStaff(st, a) {
    const old = st.staff.find((x) => x.id === a.id);
    if (old && a.isNew) return { ok: true, dup: true };
    if (!old && !a.isNew) return ng('スタッフが見つかりません。');
    const p = { id: a.id, name: text(a.name, 10), start: a.start, end: a.end, offDow: [...new Set(a.offDow)].sort() };
    if (!p.name) return ng('名前を入れてください。');
    if (st.staff.some((x) => x.id !== p.id && !x.del && norm(x.name) === norm(p.name))) return ng('同じ名前のスタッフがいます。');
    if (!(p.start < p.end)) return ng('帰りの時間を、出勤より後にしてください。');
    const next = { ...st, staff: old ? st.staff.map((x) => (x.id === p.id ? p : x)) : [...st.staff, p] };
    const r = old && (offCheck(st, next, a.today) || soto(st, next, a));
    if (r) return r;
    st.staff = next.staff;
    return { ok: true };
  },
  delStaff(st, a) {
    const p = st.staff.find((x) => x.id === a.id);
    if (!p) return ng('スタッフが見つかりません。');
    if (st.staff.filter((x) => !x.del).length < 2) return ng('最後の1人は外せません。');
    const l = later(st, a.today, (b) => b.staffId === p.id);
    if (l.length) return ng(nokori(st, l));
    p.del = true;
    return { ok: true };
  },
  setShift(st, a) { // val＝null（いつも通り）／{off:true}／{s,e}
    const k = a.date + '|' + a.staffId;
    if (a.val && !a.val.off && !(a.val.s < a.val.e)) return ng('帰りの時間を、出勤より後にしてください。');
    const shifts = { ...st.shifts };
    if (a.val) shifts[k] = a.val; else delete shifts[k];
    const r = offCheck(st, { ...st, shifts }, a.today) || soto(st, { ...st, shifts }, a);
    if (r) return r;
    st.shifts = shifts;
    return { ok: true };
  },
  saveShop(st, a) {
    const s = { name: text(a.name, 30), open: a.open, close: a.close, closedDow: [...new Set(a.closedDow)].sort(), waitDouble: !!a.waitDouble, waribiki: a.waribiki ?? st.shop.waribiki ?? 'wakeru' };
    for (const k of [...RESI, 'ryogaku', 'junbi', 'tsuri', 'nyukin']) if (k in st.shop) s[k] = st.shop[k]; // レシートの4つと領収書の額は saveResi だけ・開店の準備の2つは下の2つだけが変える
    for (const k of ['henkinDare', 'henkinHi']) { const v = a[k] === undefined ? st.shop[k] : a[k]; if (v !== undefined) s[k] = v; } // 返金の設定。欄の来ない古い画面では、前の値を残す
    if (!s.name) return ng('お店の名前を入れてください。');
    if (s.henkinDare !== undefined && !DARE.includes(s.henkinDare)) return ng('返金した分を、だれの売上から引くか選んでください。');
    if (s.henkinHi !== undefined && !HI.includes(s.henkinHi)) return ng('返金を、どの日の売上から引くか選んでください。');
    if (!WARI.includes(s.waribiki)) return ng('割引した分を、だれの売上から引くか選んでください。');
    if (!(s.open < s.close)) return ng('閉店を、開店より後にしてください。');
    const r = offCheck(st, { ...st, shop: s }, a.today);
    if (r) return r;
    if (st.shop.waitDouble && !s.waitDouble) { // 待ちに入れた予約が残っているのに切ると、重なりが黙って出来る
      const n = { ...st, shop: s };
      const l = later(st, a.today, (b) => clash(n, b));
      if (l.length) return ng('待ち時間に入れた予約が残っています。' + nokori(st, l));
    }
    const so = soto(st, { ...st, shop: s }, a);
    if (so) return so;
    st.shop = s;
    return { ok: true };
  },
  saveNyukin(st, a) { // カード・QRの入金の期間（定め＝docs/gekkei-d1b1.md）。変えるのはここだけ＝saveShop は前の値を残す
    const nyukin = nyukinSettei({ nyukin: { matome: a.matome, card: a.card, qr: a.qr } });
    if (!nyukin) return ng('入金の期間を選んでください。');
    st.shop = { ...st.shop, nyukin }; return { ok: true };
  },
  savePointNyukin: (st, a) => savePoint(st, a), // ポイントの入金（定め＝docs/uriage-h3a2.md）。店の中（shop）には置かない
  saveTsuri(st, a) { // 最初のお釣り（定め＝docs/kaiten-b.md）
    if (st.shop.junbi !== true) return ng('開店の準備は終わっています。');
    if (tsuriOf({ tsuri: a.tsuri }) === null) return ng('最初のお釣りを、0円から9,999,999円までで入れてください。');
    st.shop.tsuri = a.tsuri;
    return { ok: true };
  },
  owaruJunbi(st) {
    if (st.shop.junbi !== true) return { ok: true }; // 2度押し
    if (!st.menus.some((m) => !m.del) || !st.staff.some((p) => !p.del) || tsuriOf(st.shop) === null) return ng('まだ決めていない準備があります。');
    delete st.shop.junbi;
    return { ok: true };
  },
  saveResi(st, a) { // 長すぎる物は切らずに断る（番号や電話が、黙って別の物になるため）
    const addr = String(a.addr ?? '').trim(), tel = han(a.tel).replace(YOKO, '-').trim();
    if ([...addr].length > 60) return ng('住所は60字までで入れてください。');
    if (tel && !(/^[\d\s+()-]+$/.test(tel) && /\d/.test(tel))) return ng('電話を確かめてください。');
    if (tel.length > 20) return ng('電話は20字までで入れてください。');
    if (a.inv !== true && a.inv !== false) return ng('インボイスの登録が、あるかないかを選んでください。');
    let toroku = typeof st.shop.toroku === 'string' ? st.shop.toroku : '';
    if (a.inv) {
      toroku = han(a.toroku).replace(YOKO, '').replace(/\s/g, '').toUpperCase().replace(/^(?=\d{13}$)/, 'T');
      if (!TOROKU.test(toroku)) return ng('登録番号は、Tと13桁の数字で入れてください。');
    }
    if (a.ryogaku !== undefined && !RYOGAKU.includes(a.ryogaku)) return ng('ポイントを使った時の領収書の額を選んでください。');
    Object.assign(st.shop, { addr, tel, inv: a.inv, toroku }, a.ryogaku === undefined ? {} : { ryogaku: a.ryogaku }); // 欄の来ない古い画面では、前の値を残す
    return { ok: true };
  },
};
// 途中で断った時に半分だけ変わらないよう、写しに当ててから返す
// 状態だけを変える前の比べ（定め＝docs/konai.md）。画面が見ていた予約と、保存してある予約が同じか
const MOTO = ['status', 'date', 'start', 'len', 'staffId', 'custId'];
export const motoOf = (b) => Object.fromEntries(MOTO.map((k) => [k, b[k] ?? null]));
export const chigau = (b, m) => MOTO.some((k) => (b[k] ?? null) !== m[k]);

// 「来なかった」を決める前に見せる事（定め＝docs/konai-2.md）。aku＝今から終わりまで担当の手が空くか（待ち時間は見ない）・modosu＝dame 戻せない／sugu すぐ後だけ／ato あとで戻せる
export function konaiMae(st, id, { today, now }) {
  const b = st.bookings.find((x) => x.id === id), end = b.start + b.len, c = b.custId && st.customers.find((x) => x.id === b.custId && !x.del);
  const aku = b.date === today && end > now && !st.bookings.some((x) => x.id !== id && x.date === b.date && x.staffId === b.staffId && LIVE.includes(x.status) && x.start < end && x.start + x.len > now);
  const r = apply(st, 'setStatus', { id, status: 'konai', today, now }), ato = r.ok && apply(r.state, 'setStatus', { id, status: b.status, today, now }).ok;
  return { aku, modosu: !ato ? 'dame' : c ? 'ato' : 'sugu' };
}
export function apply(state, op, args) {
  const st = structuredClone(state);
  const r = OPS[op](st, args);
  return r.ok ? { ...r, state: st } : r;
}
