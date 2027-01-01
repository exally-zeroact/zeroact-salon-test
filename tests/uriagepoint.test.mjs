// ポイントの入金の数（定め＝docs/uriage-h3a.md・試験の紙＝docs/uriage-h3a-shiken.md の数える分。保存の分は H3a2）。正解は手計算と、会計の控えからの数え直し
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { KIME, nyukinHyou, nyukinKikan, nyukinNokori, nyukinUri, nyukinZure, pointYomu } from '../js/nyukin.js';
import { nyukinKami } from '../js/uriagehoukoku.js';
import { mise, settei, utsu } from './uriage-mise.mjs';
let kazu = 0;
const t = (na, f) => { try { f(); kazu++; } catch (e) { console.log('★赤★ ' + na); throw e; } };
const KYOU = '2027-05-10';
const point = (q, kime, ...ato) => { q.st = { ...structuredClone(q.st), pointNyukin: { kime, ato } }; };
const U = (st) => { const r = nyukinUri(st); assert.ok(r.ok, r.msg); return Object.fromEntries([...r.uri].filter(([, v]) => v).sort()); };
const H = (st, m, today = KYOU) => { const r = nyukinHyou(st, m, today); assert.ok(r.ok, r.msg); return r; };
const Z = (st, m) => { const { ok, ...z } = nyukinZure(st, m); assert.ok(ok); return z; };
const pg = (r) => r.gyo.filter((g) => g.kata === 'point').map((g) => [g.kara, g.made, g.uri]);
const iki = (st) => st.nyukin.filter((r) => !r.torikeshi);

function tegaki() {
t('設定の形', () => {
  const y = (p) => pointYomu({ pointNyukin: p });
  assert.deepEqual(pointYomu({}), { kime: null, ato: [] });
  assert.equal(KIME.length, 12);
  for (const kime of KIME) { const p = { kime, ato: [['2027-03-01', true], ['2027-03-02', false], ['2028-02-29', true]] }; assert.equal(y(p), p); }
  assert.ok(y({ kime: '1', ato: [] }));
  for (const p of [null, 'x', 1, true, [], {}, { kime: '1' }, { kime: 'w7', ato: [] }, { kime: null, ato: [] }, { kime: 1, ato: [] }, { kime: '1', ato: 'x' }, { kime: '1', ato: {} },
    ...[[null], ['2027-03-01'], [['2027-03-01']], [['2027-03-01', true, 1]], [['2027-03-01', 1]], [['2027-02-29', true]], [['2027-3-1', true]], [['2027-03-01', false]], [['2027-03-01', true], ['2027-03-02', true]],
      [['2027-03-02', true], ['2027-03-01', false]], [['2027-03-01', true], ['2027-03-01', false]]].map((ato) => ({ kime: '1', ato }))]) assert.equal(y(p), null, JSON.stringify(p));
});

t('1〜3月に各10,000円のポイント', () => {
  const q = mise(); for (const m of ['01', '02', '03']) q.uru(`2027-${m}-10`, 10000, 'point');
  const mada = () => ['01', '02', '03'].map((m) => H(q.st, '2027-' + m).mada);
  assert.deepEqual([U(q.st), mada()], [{}, [0, 0, 0]]); // 欄が無い＝お店のポイント
  point(q, '1'); assert.deepEqual([U(q.st), mada()], [{}, [0, 0, 0]]);
  point(q, '1', ['2027-04-01', true]); assert.deepEqual([U(q.st), mada()], [{}, [0, 0, 0]]);
  point(q, '1', ['2027-01-01', true]); assert.deepEqual(mada(), [10000, 10000, 10000]);
  assert.deepEqual(pg(H(q.st, '2027-02')), [['2027-02-01', '2027-02-28', 10000]]);
  point(q, '1', ['2027-01-01', true], ['2027-04-01', false]); assert.deepEqual(mada(), [10000, 10000, 10000]); // お店に戻しても前のまだは残る
  utsu(q, '2027-04-05', 'point', '2027-03-01', '2027-03-31', 10000, 9500);
  const h = H(q.st, '2027-03'); assert.deepEqual([h.uri, h.tesu, h.haitta, h.mada, h.chigau], [10000, 500, 9500, 0, false]);
});

t('境の日と、返した日の設定は見ない事', () => {
  const q = mise(); q.uru('2027-03-14', 1000, 'point'); q.uru('2027-03-15', 2000, 'point');
  point(q, '1', ['2027-03-15', true]); assert.deepEqual(U(q.st), { '2027-03-15|point': 2000 });
  point(q, '1', ['2027-03-01', true], ['2027-03-15', false]); assert.deepEqual(U(q.st), { '2027-03-14|point': 1000 });
  const r = mise(), a = r.uru('2027-03-20', 10000, 'point'), b = r.uru('2027-04-20', 8000, 'point');
  r.kaesu('2027-04-05', a, 3000, 'point'); r.kaesu('2027-05-02', b, 1000, 'point');
  point(r, '1', ['2027-03-01', true], ['2027-04-01', false], ['2027-05-01', true]);
  assert.deepEqual(U(r.st), { '2027-03-20|point': 10000, '2027-04-05|point': -3000 }); // 真の日の会計を偽の日に返す＝引く／偽の日の会計を真の日に返す＝引かない
  r.modoru('2027-04-08', a); r.modoru('2027-05-04', b); // お金が戻った取り消し
  assert.deepEqual(U(r.st), { '2027-03-20|point': 10000, '2027-04-05|point': -3000, '2027-04-08|point': 3000 });
});

t('お店に戻した後に、3/5 の入金を直す', () => {
  const q = mise(); q.uru('2027-03-05', 10000, 'point'); point(q, '1', ['2027-03-01', true]);
  const moto = utsu(q, '2027-04-02', 'point', '2027-03-01', '2027-03-31', 6000); assert.equal(H(q.st, '2027-03').mada, 4000);
  const modosu = [['2027-03-01', true], ['2027-04-01', false]]; point(q, '1', ...modosu);
  const mae = q.st;
  for (const made of ['2027-03-31', '2027-04-10']) { // 額だけ・期間も延ばす
    q.st = mae; const han = { kata: 'point', kara: '2027-03-01', made }, n = nyukinNokori(q.st, { ...han, moto }); assert.equal(n.nokori, 10000);
    q.op('nyukinNaosu', { ...han, id: 'nn', moto, uri: 10000, yen: 10000, date: made, mita: 10000, today: KYOU });
    for (const ato of [modosu, [...modosu, ['2027-05-01', true]]]) {
      point(q, '1', ...ato); assert.deepEqual(iki(q.st).map((r) => r.wake), [[['2027-03-05', 'point', 10000]]]);
      for (const m of ['2027-03', '2027-04']) { const h = H(q.st, m); assert.equal(h.mada, 0); assert.ok(h.gyo.every((g) => !g.doko.length)); }
    }
  }
});

t('打つ・直すの断りと2度押し', () => {
  const q = mise(); q.uru('2027-03-05', 5000, 'card'); q.uru('2027-03-06', 5000, 'point');
  const KAWATTA = '開いている間に、ポイントの設定が変わりました。', han = { kara: '2027-03-01', made: '2027-03-31' }, a = { ...han, id: 'p1', kata: 'point', uri: 5000, yen: 5000, date: '2027-04-01', mita: 5000, today: KYOU, now: 900 };
  const ng = (st, na, v, msg) => { const mae = JSON.stringify(st), r = apply(st, na, v); assert.deepEqual([r.ok, r.msg], [false, msg]); assert.equal(JSON.stringify(st), mae); };
  ng(q.st, 'nyukinIre', a, KAWATTA);
  const moto = utsu(q, KYOU, 'card', han.kara, han.made, 5000);
  ng(q.st, 'nyukinNaosu', { ...a, moto }, KAWATTA);
  point(q, '1', ['2027-03-01', true]);
  ng(q.st, 'nyukinIre', { ...a, mita: 4000 }, '開いている間に、売上が変わりました。'); // 2台目の古い画面
  const mae = q.st; q.op('nyukinIre', a); const ato = JSON.stringify(q.st); q.op('nyukinIre', a); assert.equal(JSON.stringify(q.st), ato); // 2度押し
  q.op('nyukinYame', { id: 'p1', today: KYOU }); assert.equal(H(q.st, '2027-03').mada, 5000);
  q.st = mae; q.op('nyukinNaosu', { ...a, moto }); // card の行を point に直す
  assert.deepEqual(iki(q.st).map((r) => [r.kata, r.wake]), [['point', [['2027-03-06', 'point', 5000]]]]); assert.equal(H(q.st, '2027-03').mada, 5000);
});

t('締め日がカードと違う・まとめての店・全入金・月またぎ', () => {
  const q = mise(); settei(q, true, '1'); q.uru('2027-03-05', 1000, 'card'); q.uru('2027-03-06', 2000, 'qr'); q.uru('2027-03-07', 4000, 'point'); q.uru('2027-03-16', 8000, 'point');
  point(q, '2', ['2027-01-01', true]);
  const gyo = () => H(q.st, '2027-03').gyo.map((g) => [g.kata, g.kara, g.made, g.uri]).sort();
  assert.deepEqual(gyo(), [['cardqr', '2027-03-01', '2027-03-31', 3000], ['point', '2027-03-01', '2027-03-15', 4000], ['point', '2027-03-16', '2027-03-31', 8000]]);
  assert.equal(nyukinNokori(q.st, { kata: 'cardqr', kara: '2027-03-01', made: '2027-03-31' }).nokori, 3000);
  utsu(q, KYOU, 'point', '2027-03-01', '2027-03-15', 4000, null);
  const h = H(q.st, '2027-03'); assert.deepEqual([h.mikinyu, h.mada, h.uri, h.chigau], [[1, 4000], 11000, 15000, false]);
  const r = mise(); settei(r, false, '1'); r.uru('2027-03-30', 700, 'point'); point(r, 'w6', ['2027-01-01', true]); // 3/28（日）〜4/3（土）
  assert.deepEqual([pg(H(r.st, '2027-03')), pg(H(r.st, '2027-04')), H(r.st, '2027-03').ato], [[], [['2027-03-28', '2027-04-03', 700]], [['2027-04', 700]]]);
  assert.deepEqual([H(r.st, '2027-03').chigau, Z(r.st, '2027-03')], [true, { mae: 0, saki: 0, ato: 700, sumi: 0, henkin: 0 }]);
  utsu(r, KYOU, 'point', '2027-03-28', '2027-04-03', 700); assert.deepEqual(Z(r.st, '2027-04'), { mae: 700, saki: 0, ato: 0, sumi: 0, henkin: 0 });
});

  const DENAI = 'ポイントの入金がある店の報告書は、まだ出せません。';
t('報告書は断る・和が0の月', () => {
  for (const [hi, chigau, henkin] of [['kaeshita', false, 0], ['moto', true, 1000]]) {
    const q = mise(hi); settei(q, false, '1'); const a = q.uru('2027-02-28', 1000, 'point'), b = q.uru('2027-03-02', 1000, 'point'); q.uru('2027-03-29', 1000, 'point');
    q.kaesu('2027-03-03', b, 1000, 'point'); q.kaesu('2027-03-04', a, 1000, 'point');
    assert.equal(nyukinKami(q.st, '2027-03', KYOU).ok, true); // 欄が無ければ今まで通り出る
    point(q, 'w6', ['2027-01-01', true]); const h = H(q.st, '2027-03');
    assert.deepEqual([pg(h), h.uri, h.chigau], [[['2027-02-28', '2027-03-06', 0]], 0, chigau]);
    assert.deepEqual(Z(q.st, '2027-03'), { mae: 1000, saki: 0, ato: 1000, sumi: 0, henkin });
    for (const st of [q.st, { ...q.st, pointNyukin: { kime: '1', ato: [] } }]) { const r = nyukinKami(st, '2027-03', KYOU); assert.deepEqual([r.ok, r.naze], [false, DENAI]); }
  }
});

t('設定を読めない時は、投げずに断る', () => {
  const q = mise(); q.uru('2027-03-05', 1000, 'point'); q.uru('2027-03-05', 1000, 'card'); utsu(q, KYOU, 'card', '2027-03-01', '2027-03-31', 400);
  point(q, '1', ['2027-03-01', true]); const id = utsu(q, KYOU, 'point', '2027-03-01', '2027-03-31', 400);
  const nashi = (st) => { const { pointNyukin, ...o } = st; return o; }, ikita = nashi(q.st); q.op('nyukinYame', { id, today: KYOU });
  const han = { kata: 'point', kara: '2027-03-01', made: '2027-03-31' }, a = { ...han, id: 'x', uri: 600, yen: 600, date: '2027-04-01', mita: 600, today: KYOU, now: 900 };
  for (const st of [ikita, nashi(q.st), ...[null, 'x', [], { kime: '1' }, { kime: '1', ato: [['2027-03-01', false]] }].map((p) => ({ ...q.st, pointNyukin: p }))]) {
    const mae = JSON.stringify(st), moto = st.nyukin.find((r) => r.kata === 'card').id;
    for (const r of [nyukinUri(st), nyukinHyou(st, '2027-03', KYOU), nyukinZure(st, '2027-03'), nyukinNokori(st, han), nyukinNokori(st, { ...han, kata: 'card' }), apply(st, 'nyukinIre', a), apply(st, 'nyukinIre', { ...a, kata: 'card' }), apply(st, 'nyukinNaosu', { ...a, kata: 'card', moto })]) assert.deepEqual([r.ok, r.msg], [false, 'ポイントの設定を読めません。']);
    const k = nyukinKami(st, '2027-03', KYOU); assert.deepEqual([k.ok, k.naze], [false, 'ポイントの設定を読めません。']);
    assert.equal(JSON.stringify(st), mae);
  }
});

t('古いタブの店の保存・締め日の保存では変わらない', () => {
  const q = mise(); q.uru('2027-03-05', 1000, 'point'); point(q, '2', ['2027-03-01', true]); const p = JSON.stringify(q.st.pointNyukin), h = H(q.st, '2027-03');
  q.op('saveNyukin', { matome: false, card: '2', qr: '2' }); q.op('saveShop', { ...q.st.shop, name: 'べつの名', today: KYOU });
  assert.equal(q.st.shop.name, 'べつの名'); assert.equal(JSON.stringify(q.st.pointNyukin), p); assert.deepEqual(H(q.st, '2027-03'), h);
});
}

// 乱数の店。出来事を先に全部決め、店の口へ通す。控え（hikae）は試験の側で付け、正解はこの控えだけから数える
let sd = 0; const rnd = (n) => { sd = (sd * 1103515245 + 12345) % 2147483648; return Math.floor((sd / 2147483648) * n); };
const hiNo = (n) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10), pick = (l) => l[rnd(l.length)];
const KATA = ['genkin', 'card', 'qr', 'point'], TSUKI = ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
function dekigoto() {
  const ato = () => { let n = -1; return Array.from({ length: 1 + rnd(4) }, (_, i) => [hiNo(n += 1 + rnd(40)), i % 2 === 0]); };
  const o = { hi: pick(['kaeshita', 'moto']), nyu: [!!rnd(2), pick(KIME), pick(KIME)], kime: pick(KIME), ato: ato(), ato2: rnd(3) ? null : ato(), uri: [], kae: [], ire: [] };
  for (let i = 0, z = 8 + rnd(12); i < z; i++) { const pays = {}; for (const k of rnd(3) ? [pick(KATA)] : KATA.filter(() => rnd(2))) pays[k] = 100 + rnd(9000); if (!Object.keys(pays).length) pays.point = 500; o.uri.push({ id: 'u' + i, n: rnd(118), pays }); }
  for (const u of o.uri) if (!rnd(3)) { const kata = pick(Object.keys(u.pays)), n = u.n + rnd(9); o.kae.push({ id: u.id, kata, yen: 1 + rnd(u.pays[kata]), n, modoru: rnd(3) ? null : n + 1 + rnd(5), itsu: pick(['mae', 'ima']) }); }
  for (let i = 0; i < 16; i++) o.ire.push({ id: 'n' + i, kata: pick(['card', 'qr', 'cardqr', 'point', 'point']), tsuki: pick(TSUKI.slice(0, 4)), nan: rnd(9), wari: pick([1, 0.5, 0.3, 1.7, 3]), zen: !rnd(4) });
  return o;
}
function tsukuru(o, { ran = true, aru = true } = {}) { // ran＝pointNyukin の欄が在る／aru＝偽：ポイントの会計を全部抜いた店
  const q = mise(o.hi), hikae = []; settei(q, ...o.nyu); if (ran) point(q, o.kime, ...o.ato);
  for (const u of o.uri) {
    const pays = { genkin: 0, card: 0, qr: 0, point: 0, ...u.pays }; if (!aru) pays.point = 0;
    const total = KATA.reduce((n, k) => n + pays[k], 0), today = hiNo(u.n); if (!total) continue;
    q.op('finishSale', { id: u.id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: 's', price: total, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays, azukari: pays.genkin || null, shown: total, today });
    for (const k of KATA) if (pays[k]) hikae.push({ uru: today, nyu: today, uke: today, k, yen: pays[k] });
  }
  for (const h of o.kae) {
    if (!aru && h.kata === 'point') continue;
    const s = () => q.st.sales.find((v) => v.id === h.id), uru = s().date, hi = hiNo(h.n), tanmatsu = h.kata !== 'genkin';
    q.op('henkinSuru', { id: h.id, kazu: henkinKazu(s()), nao: 0, wake: 'gaku', gyo: [{ ban: 0, yen: h.yen }], kata: h.kata, tanmatsu, shown: h.yen, today: hi });
    if (h.modoru !== null) q.op('henkinYame', { id: h.id, ban: 0, kazu: henkinKazu(s()), nao: 0, tanmatsu: true, itsu: h.itsu, today: hiNo(h.modoru) });
    if (h.modoru !== null && h.itsu === 'mae') continue; // 返していなかった＝無かった事
    hikae.push({ uru, nyu: hi, uke: h.modoru !== null ? null : o.hi === 'moto' ? uru : hi, k: h.kata, yen: -h.yen, kaeshi: true });
    if (h.modoru !== null) hikae.push({ uru, nyu: hiNo(h.modoru), uke: null, k: h.kata, yen: h.yen, kaeshi: true });
  }
  let utta = 0;
  for (const i of o.ire) {
    if (i.kata === 'point' && !ran) continue;
    const l = nyukinKikan(i.kata === 'point' ? o.kime : i.kata === 'qr' ? o.nyu[2] : o.nyu[1], i.tsuki), [kara, made] = l[i.nan % l.length];
    const r = nyukinNokori(q.st, { kata: i.kata, kara, made }); assert.ok(r.ok, r.msg); if (r.nokori < 1) continue;
    const uri = Math.max(1, Math.floor(r.nokori * i.wari)), a = { id: i.id, kata: i.kata, kara, made, uri, yen: uri, date: made, mita: r.nokori, ...(i.zen && uri === r.nokori && { zen: true }), today: KYOU, now: 900 };
    let v = apply(q.st, 'nyukinIre', a); if (v.kiku) v = apply(q.st, 'nyukinIre', { ...a, mitometa: v.kiku }); // まだより多く打つ＝ほかの記録に取り残された分から取る
    assert.ok(v.ok, v.msg); q.st = v.state; if (i.kata === 'point') utta++;
  }
  if (ran && o.ato2) point(q, o.kime, ...o.ato2); // 打った後に設定が変わった店
  return { st: q.st, hikae, utta };
}
const KUMI = 300, WAKE = 4, mita = { mise: 0, utta: 0, mae: 0, saki: 0, ato: 0, sumi: 0, henkin: 0, chigau: 0, onaji: 0, gyo: 0 };
function ransuu(hajime) { // 300の店を4つに分けて同時に数える（店の種は分け方で変わらない）
  const card = (h) => h.gyo.filter((g) => g.kata !== 'point');
  for (let i = hajime; i <= KUMI; i += WAKE) {
    sd = i * 7919; const o = dekigoto(), { st, hikae, utta } = tsukuru(o), nai = tsukuru(o, { ran: false }).st, nuki = tsukuru(o, { ran: false, aru: false }).st;
    mita.mise++; mita.utta += utta;
    const ato = o.ato2 ?? o.ato, hon = (d) => { let v = false; for (const [n, b] of ato) if (n <= d) v = b; return v; }, kazoe = hikae.filter((h) => h.k === 'card' || h.k === 'qr' || (h.k === 'point' && hon(h.uru)));
    const uri = {}; for (const h of kazoe) uri[h.nyu + '|' + h.k] = (uri[h.nyu + '|' + h.k] ?? 0) + h.yen;
    assert.deepEqual(U(st), Object.fromEntries(Object.entries(uri).filter(([, v]) => v).sort()), '升 種' + i);
    const mada = { ...uri }, toru = []; for (const r of st.nyukin ?? []) for (const [d, k, yen] of r.wake) { mada[d + '|' + k] = (mada[d + '|' + k] ?? 0) - yen; toru.push([d, r.made.slice(0, 7), yen]); }
    const kimeNo = (k) => (k === 'point' ? o.kime : o.nyu[0] || k === 'card' ? o.nyu[1] : o.nyu[2]);
    const hyouNo = (d, k) => [...TSUKI, '2027-06'].find((m) => nyukinKikan(kimeNo(k), m).some(([a, z]) => a <= d && d <= z));
    const zenbu = [...Object.entries(mada).map(([g, yen]) => { const [d, k] = g.split('|'); return [d, hyouNo(d, k), yen]; }), ...toru];
    for (const m of TSUKI) {
      const h = H(st, m), z = { mae: 0, saki: 0, ato: 0, sumi: 0, henkin: 0 }, kono = (d) => d !== null && d.slice(0, 7) === m; let hyou = 0;
      for (const [d, mm, yen] of zenbu) { const dm = d.slice(0, 7); if (mm === m) hyou += yen; if (mm === m && dm < m) z.mae += yen; if (mm === m && dm > m) z.saki += yen; if (dm === m && mm > m) z.ato += yen; if (dm === m && mm < m) z.sumi += yen; }
      const uke = kazoe.reduce((n, v) => n + (kono(v.uke) ? v.yen : 0), 0);
      for (const v of kazoe) if (v.kaeshi) z.henkin += (kono(v.uke) ? v.yen : 0) - (kono(v.nyu) ? v.yen : 0);
      assert.deepEqual(Z(st, m), z, `訳 種${i} ${m}`); assert.equal(h.uri, hyou, `表 種${i} ${m}`); assert.equal(h.chigau, uke !== hyou, `違い 種${i} ${m}`);
      assert.equal(uke, hyou - z.mae - z.saki + z.ato + z.sumi + z.henkin, `式 種${i} ${m}`);
      for (const g of h.gyo) if (g.id === null) { const ks = g.kata === 'cardqr' ? ['card', 'qr'] : [g.kata]; assert.equal(g.uri, Object.entries(mada).reduce((n, [v, yen]) => { const [d, k] = v.split('|'); return n + (ks.includes(k) && d >= g.kara && d <= g.made ? yen : 0); }, 0), `行 種${i} ${m}`); if (g.kata === 'point') mita.gyo++; }
      for (const k in z) if (z[k]) mita[k]++;
      if (h.chigau) mita.chigau++;
      const a = H(nai, m); assert.deepEqual(a, H(nuki, m), `欄なし 種${i} ${m}`); assert.deepEqual(Z(nai, m), Z(nuki, m)); assert.deepEqual(card(h), card(a), `カードの行 種${i} ${m}`); mita.onaji++;
    }
  }
  return mita;
}
if (!isMainThread) parentPort.postMessage(ransuu(workerData));
else {
  tegaki();
  const l = await Promise.all(Array.from({ length: WAKE }, (_, i) => new Promise((ok, ng) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: i + 1 }); w.once('message', ok); w.once('error', ng); w.once('exit', (c) => c && ng(new Error('乱数の組が止まった ' + c))); })));
  for (const v of l) for (const k in v) mita[k] += v[k];
  assert.equal(mita.mise, KUMI);
  for (const k in mita) assert.ok(mita[k] >= 20, '数えた数が少ない ' + k + ' ' + mita[k]);
  console.log(`uriagepoint 手計算 ${kazu}件・乱数の店 緑 ${JSON.stringify(mita)}`);
}
