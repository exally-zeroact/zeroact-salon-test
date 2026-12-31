// 入金を打つカードの計算（定め＝docs/gekkei-d2c1k.md）。画面にも保存にも触らない。P は app.js の今の窓と同じ形
export const KAWATTA = { uri: '開いている間に、売上が変わりました。', utsu: '開いている間に、期間が変わりました。', hozon: 'この入金は保存してあります。表を確かめてください。', nai: 'この期間の入金は、もう打てません。表を確かめてください。' };
// g＝表のまだの行。kara・made は行を探す鍵（行の期間）、utsu は渡す期間、mita は見た額
export const hiraku = (g, id) => ({ k: 'nyuuchi', d: { uri: String(g.uri), yen: '', date: '' }, m: { id, kata: g.kata, kara: g.kara, made: g.made, utsu: { ...g.utsu }, mita: g.uri } });
// カードを文だけにする。打ちかけは無い事にする（離れる時に訊かない）
const oshimai = (P, bun) => { P.owari = bun; P.err = ''; P.mitome = []; P.leave = false; P.snap = JSON.stringify(P.d); return true; };
// 開いている間に変わったか。r＝今の表、ids＝記録の id（取り消し済みも）。true＝当たった（このまま保存しない）
export function hanji(P, r, ids) {
  const { d, m } = P; if (P.owari) return true;
  if (!r.ok) { P.err = r.msg; return true; }
  if (ids.includes(m.id)) return oshimai(P, KAWATTA.hozon);
  const g = r.gyo.find((v) => v.id === null && v.kata === m.kata && v.kara === m.kara && v.made === m.made);
  if (!g?.uteru) return oshimai(P, KAWATTA.nai);
  const uri = g.uri !== m.mita, utsu = g.utsu.kara !== m.utsu.kara || g.utsu.made !== m.utsu.made; if (!uri && !utsu) return false;
  if (uri) { // 打った額（yen）と、触った売上は残す
    const s = JSON.parse(P.snap), atarashii = String(g.uri);
    if (d.uri === s.uri) d.uri = atarashii;
    P.snap = JSON.stringify({ ...s, uri: atarashii }); m.mita = g.uri;
  }
  m.utsu = { ...g.utsu }; P.mitome = []; P.err = uri ? KAWATTA.uri : KAWATTA.utsu; return true;
}
const kazu = (s) => (/^\d+$/.test(s) ? +s : null);
// 保存の口（nyukinIre）へ渡す物。today・now は渡す側が足す
export const zairyou = ({ d, m, mitome }) => ({ id: m.id, kata: m.kata, kara: m.utsu.kara, made: m.utsu.made, uri: kazu(d.uri), yen: kazu(d.yen), date: d.date, mita: m.mita, mitometa: mitome });
