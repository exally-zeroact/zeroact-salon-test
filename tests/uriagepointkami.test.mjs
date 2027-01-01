// 売上報告書の紙のポイントの入金（定め＝docs/uriage-h3c.md）。正解は手計算と、試験が自分で付けた控えからの数え直し（作る側の数は見ない）
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addDays } from '../js/ops.js';
import { uriageHoukoku } from '../js/uriagekami.js';
import { mise, settei, utsu } from './uriage-mise.mjs';
import { haba, kasanari, yomiChigai } from './uriage-ransu.mjs';
let kazu = 0;
const t = (na, f) => { try { f(); kazu++; } catch (e) { console.log('★赤★ ' + na); throw e; } };
const KYOU = '2027-05-10', P3 = 'カード・QR・ポイント';
const point = (q, kime, ...ato) => { q.st = { ...structuredClone(q.st), pointNyukin: { kime, ato } }; };
const kami = (q, m, today = KYOU) => { const mae = JSON.stringify(q.st), r = uriageHoukoku(q.st, m, today, haba, false); assert.ok(r.ok, r.msg); assert.equal(JSON.stringify(q.st), mae); kasanari(r.mai); return r.mai; };
const su = (s) => Number(s.replace(/[,件+]/g, '').replace('−', '-'));
// 題の下の表を、置かれた字だけで読む：[[名, 数…]…]（合計の行まで。断りの字だけの節は [[字]]）
function hyou(mai, dai, yoko) {
  const l = mai.find((v) => v.some((o) => dai.test(o.ji ?? ''))); if (!l) return null;
  const a = l.find((o) => dai.test(o.ji ?? '')), dan = new Map();
  for (const o of l) if (o.ji !== undefined && !o.suke && o.y > a.y && o.x >= a.x - 1 && o.x <= a.x + yoko + 1) { const y = Math.round(o.y + o.taka / 2); dan.set(y, [...(dan.get(y) ?? []), o]); }
  const out = []; for (const [, v] of [...dan].sort((p, q) => p[0] - q[0])) { const r = v.sort((p, q) => p.x - q.x).map((o) => o.ji); if (r[0] === '売上') continue; out.push([r[0], ...r.slice(1).map(su)]); if (r[0] === '合計' || r.length === 1) break; }
  return { dai: a.ji, gyo: out };
}
const uke = (mai) => hyou(mai, /^受け取りの内訳$/, 311).gyo, nyu = (mai) => hyou(mai, /の入金（\d+月に終わる期間の分）$/, 666), pu = (l) => l.filter(([na]) => na.startsWith('ポイント'));
const chi = (mai) => { const v = yomiChigai(mai).find((c) => c.na.startsWith('カード・QR')); return v ? [v.na, v.gyo, v.kei] : null; };
const ji = (mai) => mai.flat().map((o) => o.ji ?? '').join('\n');

t('手計算：締め日 w6・返す日の2通り・2月〜4月', () => {
  const SEIKAI = {
    kaeshita: { '2027-02': [1, 1000, [0, 0, 0, 0], [[1000], ['ato', -1000], [0]]], '2027-03': [2, 0, [0, 0, 0, 0], [[0], ['mae', 1000], ['ato', -1000], [0]]], '2027-04': [0, 0, [1000, 0, 0, 1000], [[0], ['mae', 1000], [1000]]] },
    moto: { '2027-02': [1, 0, [0, 0, 0, 0], [[0], ['ato', -1000], ['henkin', 1000], [0]]], '2027-03': [2, 1000, [0, 0, 0, 0], [[1000], ['mae', 1000], ['ato', -1000], ['henkin', -1000], [0]]], '2027-04': [0, 0, [1000, 0, 0, 1000], [[0], ['mae', 1000], [1000]]] } };
  const NA = { ato: '次の月からの入金に入る分', mae: '前の月までの売上の分', henkin: '月をまたいだ返金の分' };
  for (const hi in SEIKAI) {
    const q = mise(hi); settei(q, false, '1'); point(q, 'w6', ['2027-01-01', true]);
    const a = q.uru('2027-02-28', 1000, 'point'), b = q.uru('2027-03-02', 1000, 'point'); q.uru('2027-03-29', 1000, 'point'); q.kaesu('2027-03-03', b, 1000, 'point'); q.kaesu('2027-03-04', a, 1000, 'point');
    for (const m in SEIKAI[hi]) {
      const [ken, yen, n, c] = SEIKAI[hi][m], mai = kami(q, m), h = nyu(mai), na = hi + m;
      assert.deepEqual(uke(mai), [['現金', 0, 0], ['カード', 0, 0], ['QR決済', 0, 0], ['ポイント', ken, yen], ['合計', yen]], na);
      assert.equal(h.dai, `${P3}の入金（${+m.slice(5)}月に終わる期間の分）`); assert.deepEqual(h.gyo, [['カード', 0, 0, 0, 0], ['QR決済', 0, 0, 0, 0], ['ポイント', ...n], ['合計', ...n]], na);
      assert.deepEqual(chi(mai), [`${P3}の売上の違い`, [[`受け取りの${P3}`, c[0][0]], ...c.slice(1, -1).map(([k, v]) => [NA[k], v])], ['入金の表の売上', c.at(-1)[0]]], na);
    }
  }
});
t('途中で替えた月は2行・境の日・戻した後の返金は負・片付いた月は店の1行だけ', () => {
  for (const [ato, ue, shita] of [[[['2027-03-15', true]], [1, 400], [1, 30]], [[['2027-01-01', true], ['2027-03-15', false]], [1, 30], [1, 400]]]) {
    const q = mise(); point(q, '1', ...ato); q.uru('2027-03-14', 30, 'point'); const b = q.uru('2027-03-15', 400, 'point'), sen = q.st.sales[0].id;
    assert.deepEqual(pu(uke(kami(q, '2027-03'))), [['ポイント', ...ue], ['ポイント（お店）', ...shita]]);
    assert.deepEqual(nyu(kami(q, '2027-03')).gyo[2], ['ポイント', ue[1], 0, 0, ue[1]]);
    if (ato.length === 2) {
      q.kaesu('2027-04-02', sen, 30, 'point'); q.kaesu('2027-04-03', b, 400, 'point'); const mai = kami(q, '2027-04');
      assert.deepEqual(pu(uke(mai)), [['ポイント', 0, -30], ['ポイント（お店）', 0, -400]]); assert.deepEqual(nyu(mai).gyo.at(-2), ['ポイント', -30, 0, 0, -30]);
      q.uru('2027-05-02', 9, 'point'); const m5 = kami(q, '2027-05'), { pointNyukin, ...nashi } = q.st;
      assert.deepEqual(pu(uke(m5)), [['ポイント（お店）', 1, 9]]); assert.deepEqual(m5, uriageHoukoku(nashi, '2027-05', KYOU, haba, false).mai);
    } else assert.deepEqual(kami(q, '2027-02'), uriageHoukoku({ ...q.st, pointNyukin: undefined }, '2027-02', KYOU, haba, false).mai); // 始まりより前の月
  }
  const q = mise(); q.uru('2027-03-31', 50, 'point'); // 月の末日からと、次の月の1日から
  point(q, '1', ['2027-03-31', true]); assert.deepEqual(pu(uke(kami(q, '2027-03'))), [['ポイント', 1, 50], ['ポイント（お店）', 0, 0]]);
  point(q, '1', ['2027-04-01', true]); assert.deepEqual(pu(uke(kami(q, '2027-03'))), [['ポイント（お店）', 1, 50]]); assert.ok(!ji(kami(q, '2027-03')).includes(P3));
  point(q, '1'); assert.deepEqual(kami(q, '2027-03'), uriageHoukoku({ ...q.st, pointNyukin: undefined }, '2027-03', KYOU, haba, false).mai);
  point(q, '1', ['2027-03-01', true]); assert.deepEqual(pu(uke(kami(q, '2027-03'))), [['ポイント', 1, 50]]);
  point(q, '1', ['2027-03-01', true], ['2027-04-01', false]); assert.deepEqual(pu(uke(kami(q, '2027-03'))), [['ポイント', 1, 50]]);
});
t('表に行が在る・訳にだけ入る月も、ポイントの名を出す', () => {
  const q = mise(); settei(q, false, '1'); point(q, 'w6', ['2027-01-01', true], ['2027-04-01', false]); q.uru('2027-03-29', 1000, 'point'); // 4月は真の日も受け取りも無い
  const m4 = kami(q, '2027-04'); assert.deepEqual(pu(uke(m4)), [['ポイント', 0, 0], ['ポイント（お店）', 0, 0]]); assert.deepEqual(nyu(m4).gyo[2], ['ポイント', 1000, 0, 0, 1000]);
  // 入金を打った後に、会計を現金に直して始まりを遅らせた店：3月は訳の行にだけ ±3,000 が入る
  const r = mise(); settei(r, false, '1'); point(r, 'w6', ['2027-02-01', true]); r.uru('2027-03-30', 10000, 'point'); utsu(r, KYOU, 'point', '2027-03-28', '2027-04-03', 4000);
  const st = structuredClone(r.st), moto = st.nyukin[0]; st.nyukin.push({ ...structuredClone(moto), id: 'ooi', kara: '2027-02-14', made: '2027-02-20', uri: 3000, yen: 3000, wake: [['2027-03-30', 'point', 3000]] });
  const g = mise(); g.uru('2027-03-30', 10000); st.sales = g.st.sales; st.pointNyukin.ato = [['2027-05-01', true]]; r.st = st;
  const mai = kami(r, '2027-03'); assert.deepEqual(pu(uke(mai)), [['ポイント', 0, 0], ['ポイント（お店）', 0, 0]]);
  assert.deepEqual(chi(mai), [`${P3}の売上の違い`, [[`受け取りの${P3}`, 0], ['次の月からの入金に入る分', 3000], ['前の月までの入金に入った分', -3000]], ['入金の表の売上', 0]]);
});
t('会計が無くても、真の日が在る月は 0 の行を出す・和が0の行だけの月', () => {
  for (const [ato, n] of [[[['2027-01-01', true]], 1], [[['2027-03-31', true]], 2], [[['2027-04-01', true]], 0], [[['2027-01-01', true], ['2027-03-01', false]], 0]]) {
    const q = mise(); point(q, '1', ...ato); q.uru('2027-03-05', 700, 'card'); const p = pu(uke(kami(q, '2027-03')));
    assert.deepEqual(p, n === 1 ? [['ポイント', 0, 0]] : n ? [['ポイント', 0, 0], ['ポイント（お店）', 0, 0]] : [['ポイント（お店）', 0, 0]], ato.join()); assert.equal(nyu(kami(q, '2027-03')).gyo.some((g) => g[0] === 'ポイント'), n > 0);
  }
  const q = mise(); settei(q, false, '1'); point(q, 'w6', ['2027-01-01', true], ['2027-04-01', false]); const a = q.uru('2027-03-29', 1000, 'point'); q.kaesu('2027-03-30', a, 1000, 'point'); q.uru('2027-04-10', 700, 'card');
  const mai = kami(q, '2027-04'); assert.deepEqual(nyu(mai).gyo[2], ['ポイント', 0, 0, 0, 0]); assert.deepEqual(pu(uke(mai)), [['ポイント', 0, 0], ['ポイント（お店）', 0, 0]]);
});
t('本物の字体の幅でも組める（一番長い名・12月・まとめての店）', () => {
  const mo = { exports: {} }; new Function('module', 'exports', readFileSync(new URL('../lib/fontkit.umd.min.js', import.meta.url), 'utf8'))(mo, mo.exports); const fk = mo.exports, F = ['Regular', 'Bold'].map((v) => (fk.default ?? fk).create(readFileSync(new URL(`../lib/RkKami-${v}.ttf`, import.meta.url))));
  const hon = (s, size, futo) => { const f = F[futo ? 1 : 0]; return (f.layout(s).advanceWidth * size) / f.unitsPerEm; };
  for (const matome of [false, true]) { const q = mise(); settei(q, matome, '1'); point(q, 'w6', ['2026-01-01', true]); q.uru('2026-12-30', 9999999, 'point'); const r = uriageHoukoku(q.st, '2026-12', KYOU, hon, false); assert.ok(r.ok, r.msg); const j = ji(r.mai); assert.ok(j.includes(`受け取りの${P3}`) && j.includes(`${P3}の入金（12月に終わる期間の分）`)); }
});
t('まとめての店・手数料・通帳の額が未記入の注', () => {
  const q = mise(); settei(q, true, '1'); point(q, '2', ['2027-01-01', true]); q.uru('2027-03-05', 5000, 'card'); q.uru('2027-03-05', 2000, 'qr'); q.uru('2027-03-06', 4000, 'point'); q.uru('2027-03-20', 3000, 'point');
  utsu(q, KYOU, 'point', '2027-03-01', '2027-03-15', 4000, 3800);
  assert.deepEqual(nyu(kami(q, '2027-03')).gyo, [['カード・QR', 7000, 0, 0, 7000], ['ポイント', 7000, -200, 3800, 3000], ['合計', 14000, -200, 3800, 10000]]);
  utsu(q, KYOU, 'point', '2027-03-16', '2027-03-31', 3000, null); const mai = kami(q, '2027-03');
  assert.deepEqual(nyu(mai).gyo[1], ['ポイント', 7000, -200, 6800, 0]); assert.match(ji(mai), /未記入：ポイント 1件 3,000（/); assert.equal(chi(mai), null);
});
t('読めない時：投げずに、入金の節だけ断る', () => {
  const q = mise(); q.uru('2027-03-05', 1000, 'point'); point(q, '1', ['2027-03-01', true]); const st = q.st;
  for (const [ng, pt, naze] of [[{ nyukin: 'x' }, [['ポイント', 1, 1000]], /入金の記録を読めません/], [{ nyukin: [null] }, [['ポイント', 1, 1000]], /入金の記録を読めません/], [{ shop: { ...st.shop, nyukin: { matome: false, card: 'zz', qr: '1' } } }, [['ポイント', 1, 1000]], /入金の期間の設定を読めません/],
    ...[null, 'x', { kime: 'zz', ato: [] }].map((pointNyukin) => [{ pointNyukin }, [['ポイント', 1, 1000]], /ポイントの設定を読めません/])]) {
    for (const [ato, kaesu, p] of [[[['2027-01-01', true], ['2027-02-01', false]], false, [['ポイント（お店）', 1, 1000]]], [[['2027-01-01', true], ['2027-02-01', false]], true, [['ポイント', 0, -300], ['ポイント（お店）', 1, 1000]]]]) { // お店に戻した後の月
      if ('pointNyukin' in ng) break; const m = mise(); point(m, '1', ...ato); const a = m.uru('2027-01-05', 300, 'point'); m.uru('2027-03-05', 1000, 'point'); if (kaesu) m.kaesu('2027-03-06', a, 300, 'point'); m.st = { ...m.st, ...ng }; const k = kami(m, '2027-03'); assert.deepEqual(pu(uke(k)), p); assert.match(ji(k), naze);
    }
    q.st = { ...st, ...ng }; const mai = kami(q, '2027-03'); assert.deepEqual(pu(uke(mai)), pt); assert.match(ji(mai), naze); assert.ok(!ji(mai).includes(P3)); assert.ok(ji(mai).split('\n').includes('カード・QRの入金')); assert.ok(ji(mai).includes('日ごとの売上'));
  }
});
// 乱数の店：控え（日・額・真か）を試験が自分で付け、紙の字と比べる
const mita = { kami: 0, futatsu: 0, tenka: 0, nashi: 0, zure: 0, henkin: 0, sumi: 0 };
t('乱数の店', () => {
  let x = 20270101; const rnd = (n) => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return Math.floor((x / 4294967296) * n); };
  const ms = ['2027-01', '2027-02', '2027-03', '2027-04'];
  for (let i = 0; i < 120; i++) {
    const moto = !!rnd(2), q = mise(moto ? 'moto' : 'kaeshita'), w = !!rnd(2), nanka = ['2027-01-01', '2027-02-10', '2027-03-15', '2027-04-01'], h = rnd(4), ato = [[nanka[h], true]];
    if (rnd(2) && h < 3) ato.push([nanka[h + 1 + rnd(3 - h)], false]);
    settei(q, !!rnd(2), '1'); point(q, w ? 'w6' : '1', ...ato); const shin = (d) => ato.reduce((v, [hi, s]) => (hi <= d ? s : v), false);
    const owari = (d) => (w ? addDays(d, 6 - new Date(d + 'T00:00:00Z').getUTCDay()) : d).slice(0, 7), uk = [], hy = [], kaeru = []; // uk＝受け取り [月, 真, 件, 円]・hy＝入金の表 [月, 円]
    for (let d = '2027-01-01'; d < '2027-05-01'; d = addDays(d, 1 + rnd(5))) {
      const yen = 1000 * (1 + rnd(9)), kata = ['point', 'point', 'card', 'genkin'][rnd(4)], id = q.uru(d, yen, kata), s = shin(d);
      if (kata === 'point') { uk.push([d.slice(0, 7), s, 1, yen]); if (s) hy.push([owari(d), yen]); kaeru.push([id, d, yen, s]); }
      if (!rnd(3) && kaeru.length) { const [[kid, hi, kyen, ks]] = kaeru.splice(rnd(kaeru.length), 1), y = rnd(2) ? kyen : 500; q.kaesu(d, kid, y, 'point'); uk.push([(moto ? hi : d).slice(0, 7), ks, 0, -y]); if (ks) hy.push([owari(d), -y]); mita.henkin++; }
    }
    for (const m of ms) if (!w && rnd(2)) { const made = addDays(addDays(m + '-28', 4).slice(0, 7) + '-01', -1), n = hy.filter((v) => v[0] === m).reduce((a, v) => a + v[1], 0); if (n > 0) { utsu(q, KYOU, 'point', m + '-01', made, n); mita.sumi++; } }
    for (const m of ms) {
      const mai = kami(q, m), wa = (s, k) => uk.filter((v) => v[0] === m && v[1] === s).reduce((n, v) => n + v[k], 0), h2 = hy.filter((v) => v[0] === m).reduce((n, v) => n + v[1], 0), p = pu(uke(mai)), c = chi(mai), n = nyu(mai), na = `${i} ${m}`;
      const hiru = Array.from({ length: 31 }, (_, k) => addDays(m + '-01', k)).filter((d) => d.slice(0, 7) === m).map(shin), A = ['ポイント', wa(true, 2), wa(true, 3)], B = ['ポイント（お店）', wa(false, 2), wa(false, 3)];
      const g = n.gyo.find((v) => v[0] === 'ポイント'); mita.kami++;
      if (p.some((v) => v[0] === 'ポイント')) {
        assert.deepEqual(p, hiru.every(Boolean) && !B[1] && !B[2] ? [A] : [A, B], na); assert.equal(g[1], h2, na); assert.ok(n.dai.startsWith(P3)); mita[p.length === 2 ? 'futatsu' : 'tenka']++;
        if (c) { assert.equal(c[0], `${P3}の売上の違い`); mita.zure++; }
      } else { assert.ok(!hiru.some(Boolean) && !A[1] && !A[2] && !h2, na); assert.deepEqual(p, [B], na); assert.ok(!g && !ji(mai).includes(P3)); mita.nashi++; }
    }
  }
});
for (const k in mita) assert.ok(mita[k] >= 20, '数えた数が少ない ' + k + ' ' + mita[k]);
console.log(`uriagepointkami 手計算 ${kazu - 1}件・乱数の店 緑 ${JSON.stringify(mita)}`);
