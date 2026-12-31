// 入金を打つカードの計算（定め＝docs/gekkei-d2c1k.md・支払いと期間を変える分＝d2c2k.md）。画面にも保存にも触らない。P は app.js の今の窓と同じ形
export const KAWATTA = { uri: '開いている間に、売上が変わりました。', utsu: '開いている間に、期間が変わりました。', hozon: 'この入金は保存してあります。表を確かめてください。', nai: 'この期間の入金は、もう打てません。表を確かめてください。' };
// g＝表のまだの行。kara・made は行を探す鍵（行の期間）、utsu は行が渡す期間、mita は見た額。d の kata・kara・made が保存へ渡す支払いと期間
export const hiraku = (g, id) => ({ k: 'nyuuchi', d: { uri: String(g.uri), yen: '', date: '', kata: g.kata, kara: g.utsu.kara, made: g.utsu.made }, m: { id, kata: g.kata, kara: g.kara, made: g.made, utsu: { ...g.utsu }, mita: g.uri } });
// カードを文だけにする。打ちかけは無い事にする（離れる時に訊かない）
const oshimai = (P, bun) => { P.owari = bun; P.err = ''; P.mitome = []; P.leave = false; P.snap = JSON.stringify(P.d); return true; };
// 支払いか期間を、行の物から変えているか。旗は持たない＝元の値に戻せば変えていない
export const kaeteru = ({ d, m }) => d.kata !== m.kata || d.kara !== m.utsu.kara || d.made !== m.utsu.made;
// 見た額を n に替える。触っていない売上の欄も替える（0以下は空）。打った額（yen）と、触った売上は残す
const mitaKae = (P, n) => { const s = JSON.parse(P.snap), uri = n >= 1 ? String(n) : ''; if (P.d.uri === s.uri) P.d.uri = uri; P.snap = JSON.stringify({ ...s, uri }); P.m.mita = n; };
// 支払いか期間を変えた直後。n＝今の記録と d で数えた、まだの和（nyukinNokori の nokori。数えられない時は null＝日付を打つ途中）
export function kaeta(P, n) { if (n === null) P.m.mita = null; else mitaKae(P, n); P.err = ''; P.mitome = []; }
// 開いている間に変わったか。r＝今の表、ids＝記録の id（取り消し済みも）、n＝kaeta と同じ（変えている時だけ見る）。true＝当たった（このまま保存しない）
export function hanji(P, r, ids, n) {
  const { d, m } = P; if (P.owari) return true;
  if (!r.ok) { P.err = r.msg; return true; }
  if (ids.includes(m.id)) return oshimai(P, KAWATTA.hozon);
  const g = r.gyo.find((v) => v.id === null && v.kata === m.kata && v.kara === m.kara && v.made === m.made);
  if (!g?.uteru) return oshimai(P, KAWATTA.nai);
  const kae = kaeteru(P), ima = kae ? n : g.uri, uri = ima !== null && ima !== m.mita, utsu = g.utsu.kara !== m.utsu.kara || g.utsu.made !== m.utsu.made; // kae は m.utsu を替える前に決める
  if (uri) mitaKae(P, ima);
  if (utsu) { m.utsu = { ...g.utsu }; if (!kae) { Object.assign(d, g.utsu); P.snap = JSON.stringify({ ...JSON.parse(P.snap), ...g.utsu }); } } // 変えた期間は残す
  if (!uri && (kae || !utsu)) return false;
  P.mitome = []; P.err = uri ? KAWATTA.uri : KAWATTA.utsu; return true;
}
const kazu = (s) => (/^\d+$/.test(s) ? +s : null);
// 保存の口（nyukinIre）へ渡す物。today・now は渡す側が足す
export const zairyou = ({ d, m, mitome }) => ({ id: m.id, kata: d.kata, kara: d.kara, made: d.made, uri: kazu(d.uri), yen: kazu(d.yen), date: d.date, mita: m.mita, mitometa: mitome });
