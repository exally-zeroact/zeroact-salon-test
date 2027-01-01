// 売上報告書の数を出す（絵12 v4）。書かない・st を変えない。定め＝docs/uriage-h1a.md（売上・内訳・受け取り・消費税・日ごと）・docs/uriage-h1b.md（レジの現金の動き）・docs/uriage-h1b2.md（使ったお金・締めていない日）・docs/uriage-h1b3.md（内訳と現金の表の違い）・docs/uriage-h1c.md（カード・QRの入金）
import { isDate, addDays } from './ops.js';
import { tsukiMatome, henkinWari, henkinModori, henkinOf, okSale } from './regi.js';
import { shimeYomu, shimeKazu, tsukaiYomu, SHURUI, shuruiOf, RITSU } from './shime.js';
import { nyukinHyou, nyukinSettei, nyukinZure, pointTsuki } from './nyukin.js';
const ng = (naze) => ({ ok: false, naze });
const KATA = ['genkin', 'card', 'qr', 'point'], wa = (l, k = 'yen') => l.reduce((n, g) => n + g[k], 0);
// 入口の断り。期間はいつも1日〜末日で数え、紙に出す終わりの日 owari だけ今日で止める
export function kikan(tsuki, today, na = '売上報告書') {
  const a = tsuki + '-01';
  if (typeof tsuki !== 'string' || !isDate(a)) return ng('月を確かめてください。');
  if (!isDate(today)) return ng('今日の日付を読めません。');
  if (tsuki > today.slice(0, 7)) return ng(`先の月の${na}は出せません。`);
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
  const uri = t.total, gyo = (kata, v) => ({ kata, ken: v.count, yen: v.yen }), uke = KATA.map((kata) => gyo(kata, t.kata[kata]));
  // ポイントの行：pointato＝後で入金がある分・point＝お店の分・pointfumei＝設定を読めず分けられない（定め＝docs/uriage-h3c.md の1・2・6）
  const pt = pointTsuki(st, tsuki, today), pg = uke.at(-1);
  if (!pt) pg.kata = 'pointfumei';
  else if (pt.ato.count + pt.mise.count !== pg.ken || pt.ato.yen + pt.mise.yen !== pg.yen) return ng('受け取りの合計が、売上と合いません。');
  else if (pt.ari) uke.splice(-1, 1, gyo('pointato', pt.ato), ...(pt.zenbu && !pt.mise.count && !pt.mise.yen ? [] : [gyo('point', pt.mise)]));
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
  const nokotta = sn.asu, sa = wakaru ? nokotta - aru : null; // 最後の日締め（hi の日）までの額。月末を締めていない月も同じ（定め＝docs/uriage-h1b.md の6・7）
  if (sa !== null && sa !== tasu((k) => k.sa)) return ng('レジの現金の差額が、日締めと合いません。'); // 門：締めごとの差額の和と別の道で合わせる
  return { ok: true, genkin: { moto, kazoeHajime: ks[0].kara, uri, tsukau, ire, dasu, ginIre, ginTasu, aru, hi: sn.date, nokotta, sa } };
}
// 使ったお金の表と、税率ごとの件数と額（定め＝docs/uriage-h5.md）。お金を使った日付で数える（取り消した行は数えない）。締めが読めなくても出す
export function tsukattaKami(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const l = tsukaiYomu(st);
  if (!l) return ng('レジの出し入れの記録を読めません。');
  const naka = l.filter((r) => !r.torikeshi && r.kind === 'tsukau' && r.date >= q.a && r.date <= q.z);
  const gyo = SHURUI.map((shu) => { const v = naka.filter((r) => shuruiOf(r) === shu); return { shu, ken: v.length, yen: wa(v) }; }).filter((g) => g.ken);
  const ritsu = RITSU.map((p) => { const v = naka.filter((r) => r.ritsu === p); return { ritsu: p, ken: v.length, yen: wa(v) }; }).filter((g) => g.ken);
  if (wa(ritsu) !== wa(gyo) || wa(ritsu, 'ken') !== wa(gyo, 'ken')) return ng('使ったお金の税率の合計が合いません。');
  return { ok: true, gyo, kei: wa(gyo), ritsu };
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
// 現金の1件ずつ { uri（売上か、使ったお金か）, d（日の月。null＝受け取りに無い「お金が戻った」返金）, r（締めの月・'mada'・'kazoemae'）, yen }
function genkinKen(st) {
  const live = shimeYomu(st).map((r, i) => [r, i]).filter(([r]) => !r.torikeshi), [hajime, ban0] = live[0], tsuki = (d) => d.slice(0, 7), out = [];
  // 締めの月＝印 smn が入る生きた締め（番が smn 以上で一番前）。一番前の回は、数え始めた日より前に動いた物を数えない
  const kai = (smn = 0, ugoita) => { const f = live.find(([, i]) => i >= smn); return !f ? 'mada' : f[1] === ban0 && ugoita < hajime.kara ? 'kazoemae' : tsuki(f[0].date); };
  for (const s of st.sales) {
    if (s.pays.genkin) out.push({ uri: true, d: tsuki(s.date), r: kai(s.smn, s.date), yen: s.pays.genkin });
    for (const { h, yen, hi } of henkinWari(s)) if (h.kata === 'genkin') out.push({ uri: true, d: tsuki(hi), r: kai(h.smn, h.date), yen: -yen });
    for (const { h, yen } of henkinModori(s)) if (h.kata === 'genkin') for (const [v, y] of [[h, -yen], [h.torikeshi, yen]]) out.push({ uri: true, d: null, r: kai(v.smn, v.date), yen: y });
  }
  for (const r of st.tsukai) if (!r.torikeshi && r.kind === 'tsukau') out.push({ uri: false, d: tsuki(r.date), r: kai(r.smn, r.iretaDate), yen: r.yen });
  return out;
}
// 受け取り（日付で数える）と現金の表（締めの回で数える）の違いの行。ato・mada・maeshime・kazoemae＝受け取りに在って表に無い（足す）／mae・saki・modori＝表に在って受け取りに無い（引く）。違う種類どうしは差し引かない
const CHIGAI = ['ato', 'mada', 'maeshime', 'kazoemae', 'mae', 'saki', 'modori'];
export function genkinChigai(st, tsuki, today) {
  const g = genkinKami(st, tsuki, today), u = uriageKami(st, tsuki, today), k = tsukattaKami(st, tsuki, today), dame = [g, u, k].find((v) => !v.ok);
  if (dame) return dame;
  if (!g.genkin) return { ok: true, chigai: null };
  const ken = genkinKen(st), chigai = {};
  for (const [na, uri, uke, hyou] of [['uri', true, u.uke.find((v) => v.kata === 'genkin').yen, g.genkin.uri], ['tsukau', false, k.kei, g.genkin.tsukau]]) {
    const gyo = new Map(), naka = ken.filter((v) => v.uri === uri);
    for (const { d, r, yen } of naka) {
      if ((d === tsuki) === (r === tsuki)) continue;
      const [shu, t] = d === tsuki ? (r === 'mada' || r === 'kazoemae' ? [r, null] : [r > tsuki ? 'ato' : 'maeshime', r]) : d === null ? ['modori', null] : [d < tsuki ? 'mae' : 'saki', d];
      const v = gyo.get(shu + t) ?? { shu, tsuki: t, yen: 0 }; v.yen += yen; gyo.set(shu + t, v);
    }
    const l = [...gyo.values()].filter((v) => v.yen).sort((p, q) => CHIGAI.indexOf(p.shu) - CHIGAI.indexOf(q.shu) || (p.tsuki < q.tsuki ? -1 : 1));
    // 門：回の決めが日締めと同じか・違いの行で受け取りと表がちょうど繋がるか
    if (wa(naka.filter((v) => v.r === tsuki)) !== hyou || uke !== l.reduce((n, v) => n + (CHIGAI.indexOf(v.shu) < 4 ? v.yen : -v.yen), hyou)) return ng('売上の現金と、レジの現金の動きが合いません。');
    chigai[na] = l;
  }
  return { ok: true, chigai };
}
// カード・QRの入金（この月に終わる期間の分）。数は入金の画面と同じ nyukinHyou から取り、払い方ごとにまとめるだけ
// uri＝tesu＋haitta＋mada。tesu＝正が引かれた額。null＝済みが全部「通帳の額が未記入」で分からない。mikinyu＝未記入の [件, 円]
function nyukinGyo(l) {
  const sumi = l.filter((g) => g.id !== null), mi = sumi.filter((g) => g.zen), wakaru = sumi.filter((g) => !g.zen), mada = wa(l.filter((g) => g.id === null), 'uri');
  return { uri: wa(sumi, 'uri') + mada, tesu: mi.length && !wakaru.length ? null : wa(wakaru, 'uri') - wa(wakaru), haitta: wa(sumi), mada, mikinyu: [mi.length, wa(mi)] };
}
export function nyukinKami(st, tsuki, today) {
  const q = kikan(tsuki, today);
  if (!q.ok) return q;
  const h = nyukinHyou(st, tsuki, today), t = tsukiMatome(st, q.a, q.z);
  if (!h.ok) return ng(h.msg);
  if (!t.ok) return ng(t.msg);
  if (!t.kata) return ng('受け取りの合計が、売上と合いません。');
  const z = nyukinZure(st, tsuki);
  if (!z.ok) return ng(z.msg);
  const { ok, ...zure } = z, pt = pointTsuki(st, tsuki, today), itsumo = [...(nyukinSettei(st.shop).matome ? ['cardqr'] : ['card', 'qr']), ...(pt.ari ? ['point'] : [])]; // 0でも出す行
  const gyo = ['card', 'qr', 'cardqr', 'point'].map((kata) => [kata, h.gyo.filter((g) => g.kata === kata)]).filter(([kata, l]) => l.length || itsumo.includes(kata)).map(([kata, l]) => ({ kata, ...nyukinGyo(l) })), kei = nyukinGyo(h.gyo);
  // 門：画面の合計と同じか・受け取りのカード＋QRと、訳の行でちょうど繋がるか
  if (kei.uri !== h.uri || kei.haitta !== h.haitta || kei.mada !== h.mada || ['uri', 'haitta', 'mada'].some((k) => wa(gyo, k) !== kei[k])) return ng('入金の合計が、入金の画面と合いません。');
  if (t.kata.card.yen + t.kata.qr.yen + pt.ato.yen !== kei.uri - zure.mae - zure.saki + zure.ato + zure.sumi + zure.henkin) return ng('受け取りのカード・QRと、入金の売上が合いません。');
  return { ok, gyo, kei, zure };
}
