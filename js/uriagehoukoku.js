// 売上報告書の数を出す（絵12 v4）。書かない・st を変えない。定め＝docs/uriage-h1a.md（売上・内訳・受け取り・消費税・日ごと）・docs/uriage-h1b.md（レジの現金の動き）・docs/uriage-h1b2.md（使ったお金・締めていない日）
import { isDate, addDays } from './ops.js';
import { tsukiMatome, henkinWari, henkinModori, henkinOf, okSale } from './regi.js';
import { shimeYomu, shimeKazu, tsukaiYomu, SHURUI, shuruiOf } from './shime.js';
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
// 店が開いていた日＝会計・返金・返金したお金が戻った、のどれかが在る日（払い方を問わない）。出し入れだけの日は入れない（定め＝docs/uriage-h1b2.md の4）
function aitaHi(st) {
  if (!Array.isArray(st.sales) || !st.sales.every(okSale)) return ng('読めない会計があります。');
  const hi = new Set();
  for (const s of st.sales) {
    const l = henkinOf(s);
    if (!l) return ng('読めない返金があります。');
    hi.add(s.date);
    for (const h of l) if (!h.torikeshi) hi.add(h.date);
    for (const { h } of henkinModori(s)) { hi.add(h.date); hi.add(h.torikeshi.date); }
  }
  return { ok: true, hi: [...hi].sort() };
}
// レジの現金の動き。どの行も「この月の日付で締めた日締め」の回だけで数える（日付で数える行を混ぜない）。額は全部正で、引く行の「−」は紙が付ける。null＝分からない額
export function genkinKami(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const l = shimeYomu(st), aita = aitaHi(st);
  if (!l) return ng('読めない日締めがあります。');
  if (!aita.ok) return aita;
  if (!tsukaiYomu(st)) return ng('レジの出し入れの記録を読めません。');
  const kai = l.map((r, i) => [r, i]).filter(([r]) => !r.torikeshi && r.date >= q.a && r.date <= q.z);
  if (!kai.length) return { ok: true, genkin: null };
  const ks = kai.map(([r, i]) => shimeKazu(st, i, r)), dame = ks.find((k) => !k.ok);
  if (dame) return ng(dame.msg);
  const tasu = (f) => ks.reduce((n, k) => n + f(k), 0), sn = kai.at(-1)[0], moto = ks[0].moto;
  const uri = tasu((k) => k.genkin.iri - k.genkin.kaeshi), tsukau = tasu((k) => k.genkin.tsu), ire = tasu((k) => k.genkin.ire), dasu = tasu((k) => k.genkin.dasu);
  // 締め直す前に動かした額 sumi を打っていない締めが在る月は、銀行・あるはず・差額が分からない
  const wakaru = ks.every((k) => k.sa !== null), ugo = ks.flatMap((k) => [k.gin, k.sumi ?? 0]);
  const ginIre = wakaru ? ugo.reduce((n, v) => n + Math.max(v, 0), 0) : null, ginTasu = wakaru ? ugo.reduce((n, v) => n + Math.max(-v, 0), 0) : null;
  const aru = wakaru ? moto + uri - tsukau + ire - dasu - ginIre + ginTasu : null;
  const shimeta = sn.date === q.z || (today > q.z && !aita.hi.some((d) => d > sn.date && d <= q.z)), nokotta = shimeta ? sn.asu : null, sa = shimeta && wakaru ? nokotta - aru : null;
  if (sa !== null && sa !== tasu((k) => k.sa)) return ng('レジの現金の差額が、日締めと合いません。'); // 門：締めごとの差額の和と別の道で合わせる
  return { ok: true, genkin: { moto, kazoeHajime: ks[0].kara, uri, tsukau, ire, dasu, ginIre, ginTasu, aru, shimeta, hi: sn.date, nokotta, sa } };
}
// 使ったお金の表。お金を使った日付で数える（取り消した行は数えない）。締めが読めなくても出す
export function tsukattaKami(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const l = tsukaiYomu(st);
  if (!l) return ng('レジの出し入れの記録を読めません。');
  const naka = l.filter((r) => !r.torikeshi && r.kind === 'tsukau' && r.date >= q.a && r.date <= q.z);
  const gyo = SHURUI.map((shu) => { const v = naka.filter((r) => shuruiOf(r) === shu); return { shu, ken: v.length, yen: wa(v) }; }).filter((g) => g.ken);
  return { ok: true, gyo, kei: wa(gyo) };
}
// 締めていない日＝店が開いていたのに、その日付の生きた締めが無い日（今日と、数え始める前は入れない）。日締めを1つも使っていない店は空
export function shimeteNai(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const l = shimeYomu(st), aita = aitaHi(st);
  if (!l) return ng('読めない日締めがあります。');
  if (!aita.ok) return aita;
  const live = l.filter((r) => !r.torikeshi), shimeta = new Set(live.map((r) => r.date));
  return { ok: true, hi: live.length ? aita.hi.filter((d) => d >= q.a && d <= q.z && d < today && d >= live[0].kara && !shimeta.has(d)) : [] };
}
