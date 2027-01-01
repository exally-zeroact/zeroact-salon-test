// 店の紙（PDF）の台紙：題・店名・大きい額・練習の印・ページの番号と、置く手。どの紙も同じ物を使う（月次集計＝gekkeikami.js）。px で返すだけで、描かない・足し引きしない
// 字の y は枠の上端で、taka＝枠の高さ（大きさ×1.5・大きい額だけ1.15）。箱の maru は角の丸み、ue は上の角だけ丸い
export const INK = '1C1C1C', SUB = '625C53', LINE = 'E7E3DB', L = 64, R = 730, SHITA = 1072, CHU = 18, ORI = 17;
const OCHI = [1, 0.95, 0.9, 0.85];
export const kazu = (n) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ja-JP'), yen = (n) => (n < 0 ? '−¥' : '¥') + Math.abs(n).toLocaleString('ja-JP');

// dai＝紙の名・mise＝店名・tsuki＝年月（期間）。返す台の B＝次に置く所・sage＝店名が折れた分だけ下げる
export function makeKami(dai, mise, tsuki, habaMoto, renshu) {
  if (renshu !== true && renshu !== false) throw new Error('練習中かどうかが渡っていない');
  const haba = (...a) => { const w = habaMoto(...a); if (!Number.isFinite(w)) throw new Error('字の幅が数でない'); return w; };
  const mai = []; let mono;
  const ji = (x, y, size, t, o = {}) => mono.push({ x, y: y + k.sage, size, taka: size * 1.5, futo: false, iro: INK, yose: 'l', ...o, ji: t });
  const hako = (x, y, w, h, iro, maru = 0, ue = false) => mono.push({ x, y: y + k.sage, w, h, iro, maru: ue ? Math.min(maru, w / 2, h) : Math.min(maru, w / 2, h / 2), ue });
  const chijime = (t, size, hiroi) => OCHI.find((v) => haba(t, size * v, false) <= hiroi); // 入る大きさの割合（無ければ undefined＝折る）
  const oru = (t, size, hiroi) => { const l = ['']; for (const c of t) { if (l.at(-1) && haba(l.at(-1) + c, size, false) > hiroi) l.push(c); else l[l.length - 1] += c; } return l; };
  const naka = (y, size, v) => y + (size * 1.5 * (1 - v)) / 2; // 縮めても枠の真ん中を動かさない
  // 題（どの紙にも）。店名が折れたら、年月は割らずに下の1行へ
  const daiji = `${mise}　${tsuki}`, dk = chijime(daiji, 13, 330), dg = dk ? [daiji] : [...oru(mise, 13 * 0.85, 330), tsuki];
  const atarashii = () => {
    mono = []; mai.push(mono); k.sage = 0;
    if (renshu) mono.push({ x: 397, y: 561, size: 200, futo: true, iro: 'F0EDE7', yose: 'c', ji: '練習', suke: true }); // 真ん中の点・描く側が斜めに敷く
    ji(L, 50, 18, dai, { futo: true }); dg.forEach((t, i) => ji(R, naka(55.75, 13, dk ?? 0.85) + i * ORI, 13 * (dk ?? 0.85), t, { iro: SUB, yose: 'r' }));
    k.sage = (dg.length - 1) * ORI; k.B = 77;
  };
  // 大きい額と、右に並べる物 [名, 字]（右から詰める）・下の線
  const ooji = (total, l) => {
    const gaku = yen(total), migi = []; let x = R;
    for (const [na, v] of [...l].reverse()) { migi.push([x, na, v]); x -= Math.max(haba(na, 12, false), haba(v, 17, false)) + 32; }
    const hiroi = Math.min(300, x + 32 - 16 - L); let v = 1;
    while (haba(gaku, 42 * v, false) > hiroi) { v = +(v - 0.05).toFixed(2); if (v < 0.3) throw new Error('大きい額が入らない'); }
    ji(L, 97, 12, '売上（税込）', { iro: SUB }); ji(L, 115 + (42 * 1.15 * (1 - v)) / 2, 42 * v, gaku, { taka: 42 * v * 1.15 });
    for (const [mx, na, t] of migi) { ji(mx, 115.25, 12, na, { iro: SUB, yose: 'r' }); ji(mx, 133.25, 17, t, { yose: 'r' }); }
    hako(L, 179.3, R - L, 1, INK);
  };
  const owari = () => {
    if (mai.length > 1) mai.forEach((l, i) => l.push({ x: 397, y: 1085, size: 10, taka: 15, futo: false, iro: SUB, yose: 'c', ji: `${i + 1} / ${mai.length} ページ` }));
    return { ok: true, mai };
  };
  const k = { B: 0, sage: 0, mai, haba, ji, hako, chijime, oru, naka, atarashii, ooji, owari };
  atarashii();
  return k;
}
