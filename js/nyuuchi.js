// 入金を打つカードの計算（定め＝docs/gekkei-d2c1k.md・支払いと期間を変える分＝d2c2k.md・済みの入金を直す分＝d2dk.md）。画面にも保存にも触らない。P は app.js の今の窓と同じ形
export const KAWATTA = { uri: '開いている間に、売上が変わりました。', utsu: '開いている間に、期間が変わりました。', hozon: 'この入金は保存してあります。表を確かめてください。', nai: 'この期間の入金は、もう打てません。表を確かめてください。', moto: 'この入金は、別の所で直したか取り消してあります。表を確かめてください。' };
// g＝表のまだの行。kara・made は行を探す鍵（行の期間）、utsu は行が渡す期間、mita は見た額。d の kata・kara・made が保存へ渡す支払いと期間
export const hiraku = (g, id) => ({ k: 'nyuuchi', d: { uri: String(g.uri), yen: '', date: '', kata: g.kata, kara: g.utsu.kara, made: g.utsu.made }, m: { id, kata: g.kata, kara: g.kara, made: g.made, utsu: { ...g.utsu }, mita: g.uri } });
// 期間の途中の行から開く（定め＝docs/gekkei-d2f.md）。終わりと売上は空＝打つ人が明細の期間を選ぶと、売上が入る
export const hirakuTochuu = (g, id) => { const P = hiraku(g, id); Object.assign(P.d, { uri: '', made: '' }); Object.assign(P.m, { mita: null, tochuu: true }); P.hiraki = true; return P; };
// 売上の欄を打てなくする間＝途中の行から開いて、終わりを選ぶ前（先に打った額が残って、違う額が保存されるのを防ぐ）
export const utenai = ({ d, m }) => !!m.tochuu && d.uri === '' && !(m.mita >= 1);
// 通帳の額が未記入の行（g.zen・定め＝docs/zennyukin.md）は、額と入金日を空で開く。m.zen＝元の記録の date
// 済みの行を直す。g＝表の済みの行（id＝直す元の記録）、n＝自分の分を戻した、まだの和（nyukinNokori に moto を渡した nokori）
// jido＝開いた時の売上が n と同じ。違う時はわざと分けて入れた額なので、その後ずっと売上の欄に触らない
export const naosu = (g, id, n) => { const { kata, kara, made } = g, uri = String(g.uri);
  return { k: 'nyuuchi', d: { uri, yen: g.zen ? '' : String(g.yen), date: g.zen ? '' : g.date, kata, kara, made }, m: { id, moto: g.id, ...(g.zen && { zen: g.date }), kata, kara, made, utsu: { kara, made }, mita: n, jido: uri === uriJi(n) } }; };
// カードを文だけにする。打ちかけは無い事にする（離れる時に訊かない）
const oshimai = (P, bun) => { P.owari = bun; P.err = ''; P.mitome = []; P.leave = false; P.snap = JSON.stringify(P.d); return true; };
// 支払いか期間を、行の物から変えているか。旗は持たない＝元の値に戻せば変えていない
export const kaeteru = ({ d, m }) => d.kata !== m.kata || d.kara !== m.utsu.kara || d.made !== m.utsu.made;
const uriJi = (n) => (n >= 1 ? String(n) : '');
// 見た額を n に替える。触っていない売上の欄も替える（0以下は空）。打った額（yen）と、触った売上は残す。直す時の jido が偽なら、見た額だけ
const mitaKae = (P, n) => { if (P.m.jido === false) { P.m.mita = n; return; } const s = JSON.parse(P.snap), uri = uriJi(n); if (P.d.uri === s.uri) P.d.uri = uri; P.snap = JSON.stringify({ ...s, uri }); P.m.mita = n; };
// 支払いか期間を変えた直後。n＝今の記録と d で数えた、まだの和（nyukinNokori の nokori。数えられない時は null＝日付を打つ途中）
export function kaeta(P, n) { if (n === null) P.m.mita = null; else mitaKae(P, n); P.err = ''; P.mitome = []; }
// 開いている間に変わったか。r＝今の表、l＝記録の並び（取り消し済みも）、n＝kaeta と同じ（打つ時は、変えている時だけ見る）。true＝当たった（このまま保存しない）
export function hanji(P, r, l, n) {
  const { d, m } = P; if (P.owari) return true;
  if (!r.ok) { P.err = r.msg; return true; }
  if (l.some((v) => v.id === m.id)) return oshimai(P, KAWATTA.hozon);
  if (m.moto) {
    if (!l.some((v) => v.id === m.moto && !v.torikeshi)) return oshimai(P, KAWATTA.moto);
    if (n === null || n === m.mita) return false;
    mitaKae(P, n); P.mitome = []; P.err = KAWATTA.uri; return true;
  }
  const g = r.gyo.find((v) => v.id === null && v.kata === m.kata && v.kara === m.kara && v.made === m.made);
  if (!g?.uteru && !g?.tochuu) return oshimai(P, KAWATTA.nai);
  const kae = kaeteru(P), ima = kae ? n : g.uri, uri = ima !== null && ima !== m.mita, utsu = g.utsu.kara !== m.utsu.kara || g.utsu.made !== m.utsu.made; // kae は m.utsu を替える前に決める
  if (uri) mitaKae(P, ima);
  if (utsu) { m.utsu = { ...g.utsu }; if (!kae) { Object.assign(d, g.utsu); P.snap = JSON.stringify({ ...JSON.parse(P.snap), ...g.utsu }); } } // 変えた期間は残す
  if (!uri && (kae || !utsu)) return false;
  P.mitome = []; P.err = uri ? KAWATTA.uri : KAWATTA.utsu; return true;
}
const kazu = (s) => (/^\d+$/.test(s) ? +s : null);
// 保存の口（nyukinIre・moto が在れば nyukinNaosu）へ渡す物。today・now は渡す側が足す
export const zairyou = ({ d, m, mitome }) => ({ id: m.id, kata: d.kata, kara: d.kara, made: d.made, uri: kazu(d.uri), yen: kazu(d.yen), date: d.date, mita: m.mita, mitometa: mitome, ...(m.moto && { moto: m.moto }) });
// 保存へ渡す前の読み替え。未記入の行で、額も入金日も空のまま＝未記入のまま（額＝売上・日＝元の日と期間の終わりの遅い方）。片方だけ空は、口が断る
export const hozonMono = (P) => { const z = zairyou(P), { d, m } = P; return m.zen && d.yen === '' && d.date === '' ? { ...z, yen: z.uri, date: z.made > m.zen ? z.made : m.zen, zen: true } : z; };
// 記録（直す元）と同じ中身か。売上が替わった時は snap も替わるので、打ちかけの有無では決めない
export const onaji = (P, r) => { const z = hozonMono(P); return ['uri', 'yen', 'date', 'kata', 'kara', 'made', 'zen'].every((f) => z[f] === r[f]); };
