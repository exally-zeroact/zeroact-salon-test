// 売上報告書の数を出す（絵12 v4）。書かない・st を変えない。定め＝docs/uriage-h1a.md（売上・内訳・受け取り・消費税・日ごと）
import { isDate, addDays } from './ops.js';
import { tsukiMatome, henkinWari } from './regi.js';
const ng = (naze) => ({ ok: false, naze });
const KATA = ['genkin', 'card', 'qr', 'point'], wa = (l, k = 'yen') => l.reduce((n, g) => n + g[k], 0);
// 入口の断り。期間はいつも1日〜末日で数え、紙に出す終わりの日 owari だけ今日で止める
export function kikan(tsuki, today) {
  const a = tsuki + '-01';
  if (typeof tsuki !== 'string' || !isDate(a)) return ng('月を確かめてください。');
  if (!isDate(today)) return ng('今日の日付を読めません。');
  if (tsuki > today.slice(0, 7)) return ng('先の月の売上報告書は出せません。');
  const z = addDays(addDays(a, 31).slice(0, 7) + '-01', -1), tochu = tsuki === today.slice(0, 7);
  return { ok: true, tsuki, a, z, owari: tochu ? today : z, tochu };
}
// 内訳の行 [名前, src が disc か, 区分]。返金は在る月だけ、この後ろに足す
const UCHI = [['施術', false, 'sejutsu'], ['商品', false, 'shohin'], ['施術の値引き', true, 'sejutsu'], ['商品の値引き', true, 'shohin']];
export function uriageKami(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const t = tsukiMatome(st, q.a, q.z);
  if (!t.ok) return ng(t.msg);
  const naka = (d) => d >= q.a && d <= q.z, uchi = UCHI.map(([na]) => ({ na, ken: 0, yen: 0 })), kaeshi = { na: '返金', ken: 0, yen: 0 };
  for (const s of st.sales) {
    if (naka(s.date)) {
      const deta = new Set();
      for (const l of s.lines) {
        const i = UCHI.findIndex(([, disc, kbn]) => disc === (l.src === 'disc') && kbn === l.kbn);
        if (i < 0 || l.rate !== 10) return ng('売上の内訳に分けられない会計があります。');
        uchi[i].yen += l.price * l.qty; deta.add(i);
      }
      for (const i of deta) uchi[i].ken++;
    }
    for (const x of henkinWari(s)) if (naka(x.hi)) { kaeshi.yen -= x.yen; kaeshi.ken++; } // 読めない返金は tsukiMatome が先に断っている
  }
  if (kaeshi.ken) uchi.push(kaeshi);
  if (!t.kata) return ng('受け取りの合計が、売上と合いません。');
  const uri = t.total, uke = KATA.map((kata) => ({ kata, ken: t.kata[kata].count, yen: t.kata[kata].yen }));
  const hibi = [], hi = (d) => ({ hi: d, ken: t.hi[d]?.count ?? 0, yen: t.hi[d]?.yen ?? 0 });
  for (let d = q.a; d <= q.z; d = addDays(d, 1)) if (d <= q.owari || t.hi[d]) hibi.push(hi(d));
  // 門：3つの表の和が売上と違えば、数を1つも出さない
  if (!Number.isSafeInteger(uri) || wa(uchi) !== uri) return ng('売上の内訳が、合計と合いません。');
  if (wa(uke) !== uri) return ng('受け取りの合計が、売上と合いません。');
  if (wa(hibi) !== uri || wa(hibi, 'ken') !== t.count) return ng('日ごとの売上が、合計と合いません。');
  const zei = Math.floor((Math.abs(uri) * 10) / 110) * (uri < 0 ? -1 : 1) || 0; // 月の合計から1回だけ（割戻し）。|| 0 は −0 を 0 に
  return { ...q, kara: !t.count && !kaeshi.ken, ken: t.count, uri, zei, nuki: uri - zei, uchi, uke, hibi };
}
