// 売上報告書の数を、乱数の300の店で確かめる（手計算は uriagehoukoku.test.mjs）
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { uriageKami, genkinKami, genkinChigai, nyukinKami, tsukattaKami } from '../js/uriagehoukoku.js';
import { uriageHoukoku } from '../js/uriagekami.js';
import { uriageHyou } from '../js/uriagehyou.js';
import { hiKata, tsukiMatome } from '../js/regi.js';
import { hitoKazu } from '../js/hitokazu.js';
import { addDays } from '../js/ops.js';
import { ransu, cnt, haba, kasanari, yomiChigai, yomiHibi, yomiHyou } from './uriage-ransu.mjs';
const KUMI = 300, WAKE = 4; // 300の店を4つに分けて同時に数える（店の種は分け方で変わらない）
function kazoeru(hajime) {
  const mita = { hyou: 0, sa: 0, tsugi: 0, mise: 0, kami: 0, uhyou: 0, uhi: 0, uyasu: 0, hibi: 0, chiGen: 0, chiTsu: 0, chiNyu: 0, r10: 0, r8: 0, r1: 0, r0: 0 }, shu = {}, zure = {};
  for (let i = hajime; i < KUMI; i += WAKE) {
    mita.mise++;
    const { st, today } = ransu(1000 + i * 7919); let mae = null;
    for (const m of ['2027-02', '2027-03', '2027-04', '2027-05'].filter((v) => v <= today.slice(0, 7))) {
      const u = uriageKami(st, m, today); assert.ok(u.ok, `${i} ${m} ${u.naze}`);
      const y = nyukinKami(st, m, today); assert.ok(y.ok, `${i} ${m} ${y.naze}`); assert.ok(y.gyo.every((g) => g.tesu === null || g.uri === g.tesu + g.haitta + g.mada)); for (const [k, v] of Object.entries(y.zure)) if (v) zure[k] = (zure[k] ?? 0) + 1;
      const k = uriageHoukoku(st, m, today, haba, false); assert.ok(k.ok, `${i} ${m} ${k.msg}`); kasanari(k.mai); mita.kami++;
      // 日ごとの売上：読み直した和＝太字＝1枚目の大きい額、会計の数＝st.sales を日付で数え直した数
      const h = yomiHibi(k.mai); assert.equal(h === null, u.kara); if (h) { mita.hibi++; assert.equal(h.hi.length, u.hibi.length); assert.deepEqual([1, 2].map((x) => h.hi.reduce((a, v) => a + v[x], 0)), h.kei); assert.equal('¥' + h.kei[1].toLocaleString('ja-JP'), k.mai[0].find((o) => o.size > 25 && !o.suke).ji.replace('−¥', '¥-')); const ken = {}; for (const x of st.sales) if (x.date.startsWith(m)) { const d = +x.date.slice(5, 7) + '/' + +x.date.slice(8); ken[d] = (ken[d] ?? 0) + 1; } for (const [d, n] of h.hi) assert.equal(n, ken[d.split('（')[0]] ?? 0, `${i} ${m} ${d}`); }
      // 売上表：読み直した1行＝その日の hiKata と hitoKazu、合計＝tsukiMatome と売上報告書（定め＝docs/uriage-hyou.md）
      const uh = uriageHyou(st, m, today, haba, false); assert.ok(uh.ok, `${i} ${m} ${uh.msg}`); kasanari(uh.mai); const hy = yomiHyou(uh.mai); assert.equal(!!hy.kara, u.kara);
      if (!hy.kara) {
        const su = (s) => +s.replace(/,/g, '').replace('−', '-'), x = tsukiMatome(st, m + '-01', addDays(addDays(m + '-01', 31).slice(0, 7) + '-01', -1)); let nin = 0; mita.uhyou++;
        for (const r of hy.hi) { const d = `${m}-${r[0].split('/')[1].split('（')[0].padStart(2, '0')}`, q = hiKata(st, d), ni = hitoKazu(st, d, d, today, () => false).nin; nin += ni; if (r[6] === '定休日') { mita.uyasu++; assert.deepEqual([q.count, q.total, ni], [0, 0, 0]); } else { mita.uhi++; assert.deepEqual(r.slice(1).map(su), [ni, q.kata.genkin, q.kata.card, q.kata.qr, q.kata.point, q.total], `${i} ${d}`); } }
        assert.deepEqual(hy.kei.slice(1).map(su), [nin, ...['genkin', 'card', 'qr', 'point'].map((v) => x.kata[v].yen), u.uri]);
      }
      // 紙の違いの表を所で読み直す（上から足すと太字は yomiChigai が見る）。上の数＝受け取り・太字＝表の数・出る出ない＝H1 の行の有る無し
      const yomi = Object.fromEntries(yomiChigai(k.mai).map((v) => [v.na, v])), ukeY = (...l) => u.uke.filter((v) => l.includes(v.kata)).reduce((n, v) => n + v.yen, 0), onaji = (na, ken, ue, shita) => { assert.equal(yomi[na]?.gyo.length ?? 0, ken ? ken + 1 : 0, `${i} ${m} ${na}`); if (ken) assert.deepEqual([yomi[na].gyo[0][1], yomi[na].kei[1]], [ue, shita]); return ken ? 1 : 0; };
      mita.chiNyu += onaji('カード・QRの売上の違い', Object.values(y.zure).filter((v) => v).length, ukeY('card', 'qr'), y.kei.uri);
      // 税率ごとの額：控えから数え直した件数と額（定め＝docs/uriage-h5.md）
      const tk = tsukattaKami(st, m, today), moto = st.tsukai.filter((x) => x.kind === 'tsukau' && !x.torikeshi && x.date.startsWith(m)), rr = [10, 8, 1, 0].map((p) => ({ ritsu: p, ken: moto.filter((x) => x.ritsu === p).length, yen: moto.reduce((a, x) => a + (x.ritsu === p ? x.yen : 0), 0) })).filter((x) => x.ken);
      assert.ok(tk.ok, tk.naze); assert.deepEqual(tk.ritsu, rr, `${i} ${m}`); for (const x of rr) mita['r' + x.ritsu]++;
      const jl = k.mai.flat().filter((o) => o.ji !== undefined && !o.suke).map((o) => o.ji), ri = jl.indexOf('使ったお金の税率ごとの額（税込）'); assert.equal(ri >= 0, rr.length > 0);
      if (ri >= 0) assert.deepEqual(jl.slice(ri + 1, ri + 3 + rr.length * 3), [...rr.flatMap((x) => [{ 10: '10%', 8: '8%', 1: '1%', 0: '税なし' }[x.ritsu], x.ken + '件', x.yen.toLocaleString('ja-JP')]), '合計', moto.reduce((a, x) => a + x.yen, 0).toLocaleString('ja-JP')]);
      const r = genkinKami(st, m, today); assert.ok(r.ok, `${i} ${m} ${r.naze}`);
      const g = r.genkin; if (!g) { assert.ok(!yomi['現金の売上の違い'] && !yomi['使ったお金の違い']); continue; }
      mita.hyou++; if (g.sa !== null) mita.sa++;
      const c = genkinChigai(st, m, today); assert.ok(c.ok, `${i} ${m} ${c.naze}`); mita.chiGen += onaji('現金の売上の違い', c.chigai.uri.length, ukeY('genkin'), g.uri); mita.chiTsu += onaji('使ったお金の違い', c.chigai.tsukau.length, tsukattaKami(st, m, today).kei, g.tsukau);
      for (const [w, l] of Object.entries(c.chigai)) for (const v of l) shu[w + v.shu] = (shu[w + v.shu] ?? 0) + 1;
      const sn = st.shime.filter((x) => !x.torikeshi && x.date.startsWith(m)).at(-1);
      if (mae !== null) { mita.tsugi++; assert.equal(g.moto, mae); assert.equal(g.kazoeHajime, null); }
      mae = sn.asu; assert.deepEqual([g.nokotta, g.hi], [sn.asu, sn.date]); if (g.sa !== null) assert.equal(g.moto + g.uri - g.tsukau + g.ire - g.dasu - g.ginIre + g.ginTasu + g.sa, sn.asu);
    }
  }
  return { mita, shu, zure, cnt };
}
if (!isMainThread) parentPort.postMessage(kazoeru(workerData));
else {
  const mita = {}, shu = {}, zure = {}, kuchi = {}, tasu = (o, v) => { for (const [k, y] of Object.entries(v)) o[k] = (o[k] ?? 0) + y; };
  try {
    const l = await Promise.all(Array.from({ length: WAKE }, (_, i) => new Promise((ok, dame) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: i }); let r = null; w.on('message', (v) => { r = v; }); w.on('error', dame); w.on('exit', () => (r ? ok(r) : dame(new Error('数えずに終わった：' + i)))); })));
    for (const r of l) { tasu(mita, r.mita); tasu(shu, r.shu); tasu(zure, r.zure); tasu(kuchi, r.cnt); }
    assert.equal(mita.mise, KUMI);
    // 種類が全部出ている（出ていない種類は確かめた事にならない）
    for (const k of ['ato', 'mada', 'maeshime', 'kazoemae', 'mae', 'saki', 'modori']) assert.ok(shu['uri' + k] >= 10, '売上の' + k + 'が少ない：' + JSON.stringify(shu));
    for (const k of ['ato', 'mada', 'kazoemae', 'mae']) assert.ok(shu['tsukau' + k] >= 10, '使ったの' + k + 'が少ない：' + JSON.stringify(shu));
    for (const k of ['mae', 'ato', 'henkin']) assert.ok(zure[k] >= 10, '入金の' + k + 'が少ない：' + JSON.stringify(zure)); // saki・sumi は手計算の試験に在る
    for (const k of ['wakete', 'naosu', 'henkin', 'yame-ima', 'tsu', 'shime', 'shimeYame', 'utsusu', 'nyu']) assert.ok(kuchi[k] >= 100, '店の口 ' + k + ' が少ない：' + JSON.stringify(kuchi));
    assert.ok(mita.hyou > 300 && mita.sa > 100 && mita.tsugi > 100 && mita.kami >= 800 && mita.hibi >= 500 && mita.uhyou >= 500 && mita.uhi >= 10000 && mita.uyasu >= 1000 && mita.chiGen >= 100 && mita.chiTsu >= 50 && mita.chiNyu >= 100 && ['r10', 'r8', 'r1', 'r0'].every((k) => mita[k] >= 50), JSON.stringify(mita));
    console.log('売上報告書の乱数 ' + KUMI + '組 ' + JSON.stringify({ ...mita, shu, zure, kuchi }));
  } catch (e) { console.log('✗ 乱数\n' + e.stack); process.exitCode = 1; }
}
