// ポイントの入金の設定の保存（定め＝docs/uriage-h3a2.md・遅らせる時は docs/uriage-h3a3.md・試験の紙＝docs/uriage-h3a-shiken.md）。正解は手計算と、入金の表の数
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { KIME, nyukinHyou, pointYomu } from '../js/nyukin.js';
import { mise, settei, utsu } from './uriage-mise.mjs';
let kazu = 0;
const t = async (na, f) => { try { await f(); kazu++; } catch (e) { console.log('★赤★ ' + na); throw e; } };
const KYOU = '2027-05-10', KAWATTA = '開いている間に、ポイントの設定が変わりました。閉じて、もう一度開いてください。', YOMENU = 'ポイントの設定を読めません。';
const A = (st, ato, kara, o = {}) => ({ ato, kara, kime: '1', mita: st.pointNyukin ?? null, today: KYOU, ...o });
const S = (st, ato, kara, o) => { const mae = JSON.stringify(st), r = apply(st, 'savePointNyukin', A(st, ato, kara, o)); assert.equal(JSON.stringify(st), mae); return r; };
const ng = (r, msg) => { assert.deepEqual([r.ok, r.msg, r.state], [false, msg, undefined]); return r; };
// 通る。kaku＝先に出る確かめの文（1つか並び。無い＝訊かない）。全部を認めるまで書かず、いつも全部を返す
const ok = (q, ato, kara, hajime, kaku, o = {}) => {
  let r = S(q.st, ato, kara, o);
  if (kaku) { const l = [kaku].flat(), miru = (x) => { ng(x, l.join('')); assert.deepEqual(x.kiku, l); }; miru(r); for (const mitometa of [[], 'x', l.join(''), [l[0] + ' '], ...l.map((_, n) => l.filter((_, m) => m !== n))]) miru(S(q.st, ato, kara, { ...o, mitometa })); r = S(q.st, ato, kara, { ...o, mitometa: r.kiku }); }
  assert.ok(r.ok, r.msg); assert.deepEqual(Object.keys(r).sort(), ['hajime', 'ok', 'state']); assert.equal(r.hajime, hajime);
  const { pointNyukin: x, ...a } = q.st, { pointNyukin: y, ...b } = r.state; assert.deepEqual(a, b); // ほかは1字も変わらない
  q.st = r.state; return q.st.pointNyukin;
};
const point = (q, kime, ...ato) => { q.st = { ...structuredClone(q.st), pointNyukin: { kime, ato } }; };
const mada = (st, l, today = KYOU) => l.map((m) => { const h = nyukinHyou(st, m, today); assert.ok(h.ok, h.msg); return h.mada; });
const WAKARE = '3月〜4月の まだの額の、月ごとの分かれ方が変わります。', OMISE = (a) => a + ' の売上は、お店が付けたポイントに戻ります。', ATO = (a) => a + ' の売上は、後で入金があるポイントに戻ります。';
const M4 = ['2027-01', '2027-02', '2027-03', '2027-04'];

await t('1〜3月に各10,000円', () => {
  const q = mise(); for (const m of ['01', '02', '03']) q.uru(`2027-${m}-10`, 10000, 'point'); const moto = q.st;
  assert.deepEqual(ok(q, true, KYOU, KYOU), { kime: '1', ato: [[KYOU, true]] }); assert.deepEqual(mada(q.st, M4), [0, 0, 0, 0]);
  q.st = moto; ok(q, true, '2027-01-01', '2027-01-01', '1月〜3月の まだの額が ¥0→¥30,000 に変わります。'); assert.deepEqual(mada(q.st, M4), [10000, 10000, 10000, 0]);
  const shin = q.st; assert.deepEqual(ok(q, false, KYOU, KYOU), { kime: '1', ato: [['2027-01-01', true], [KYOU, false]] }); assert.deepEqual(mada(q.st, M4), [10000, 10000, 10000, 0]); // まだは残る
  utsu(q, KYOU, 'point', '2027-03-01', '2027-03-31', 10000); assert.deepEqual(mada(q.st, M4), [10000, 10000, 0, 0]); // 後で打てる
  q.st = shin; ok(q, false, '2027-03-10', '2027-03-10', '3月の まだの額が ¥10,000→¥0 に変わります。');
  q.st = shin; ok(q, false, '2027-03-11', '2027-03-11'); // 違う月が0＝訊かない
  q.st = shin; assert.deepEqual(ok(q, false, '2027-01-01', null, '1月〜3月の まだの額が ¥30,000→¥0 に変わります。'), { kime: '1', ato: [] });
  // 締め日だけ：合計が同じでも、月が動けば出す。今日からでも、前の月のまだが動けば出す
  const r = mise(); r.uru('2027-03-31', 10000, 'point'); point(r, '1', ['2027-01-01', true]); const mae = r.st;
  ok(r, true, '2027-01-01', '2027-01-01', WAKARE, { kime: 'a3' }); assert.deepEqual(mada(r.st, M4), [0, 0, 0, 10000]);
  r.st = mae; ok(r, false, KYOU, KYOU); ok(r, true, KYOU, '2027-01-01', WAKARE, { kime: 'a3' });
  r.st = mae; ok(r, false, '2027-04-10', '2027-04-10'); const kiri = r.st; ok(r, true, KYOU, KYOU, WAKARE, { kime: 'a3' }); r.st = kiri; ok(r, true, KYOU, KYOU); // 締め日が同じなら訊かない
  // 日が今日なら、今日の売上のまだが動いても訊かない（初めて真にする・締め日を変えずにお店へ戻す）
  const n = mise(); n.uru(KYOU, 600, 'point'); ok(n, true, KYOU, KYOU); assert.deepEqual(mada(n.st, ['2027-05']), [600]); point(n, '1', ['2027-01-01', true]); ok(n, false, KYOU, KYOU); assert.deepEqual(mada(n.st, ['2027-05']), [0]);
  const c = mise(); c.uru('2027-03-05', 700, 'card'); c.uru('2027-03-05', 300, 'point'); settei(c, true, '2'); ok(c, true, '2027-03-01', '2027-03-01', '3月の まだの額が ¥700→¥1,000 に変わります。');
});

await t('始まりの日と、行の持ち方', () => {
  const q = mise(); point(q, '1', ['2027-01-01', true]); const a = q.st.pointNyukin;
  assert.deepEqual(ok(q, true, '2027-04-01', '2027-04-01', OMISE('1/1〜3/31')), { kime: '1', ato: [['2027-04-01', true]] }); // ポイントの売上0でも訊く
  point(q, '1', ['2027-01-01', true]); assert.deepEqual(ok(q, true, '2027-04-01', '2027-04-01', OMISE('1/1〜3/31'), { kime: '2' }), { kime: '2', ato: [['2027-04-01', true]] });
  point(q, '1', ['2027-01-01', true], ['2027-06-01', false]); assert.deepEqual(ok(q, true, '2027-04-01', '2027-01-01', null, { today: '2027-06-10' }), a);
  const r = mise(); assert.equal(ok(r, false, KYOU, null), undefined); assert.ok(!Object.hasOwn(r.st, 'pointNyukin'));
  assert.deepEqual(ok(r, true, '2027-04-01', '2027-04-01'), { kime: '1', ato: [['2027-04-01', true]] });
  ok(r, false, '2027-04-01', null); assert.deepEqual(r.st.pointNyukin, { kime: '1', ato: [] }); ok(r, false, KYOU, null); // 同じ日に2回＝後の物／空でも欄は残る
  ok(r, true, '2027-04-01', '2027-04-01'); ok(r, false, '2027-04-03', '2027-04-03', null, { kime: 'x' }); assert.equal(r.st.pointNyukin.kime, '1'); // 偽は締め日を見ない・変えない
  ok(r, true, '2027-04-05', '2027-04-05'); assert.deepEqual(r.st.pointNyukin.ato, [['2027-04-01', true], ['2027-04-03', false], ['2027-04-05', true]]);
  ok(r, false, '2027-04-04', '2027-04-03'); assert.deepEqual(r.st.pointNyukin.ato, [['2027-04-01', true], ['2027-04-03', false]]); // 後の行は外れ、前と同じ真偽の行は足さない
});

await t('遅らせる時は1回で、打った日が始まり', () => {
  const q = mise(), h = (...ato) => point(q, '1', ...ato), ato = () => q.st.pointNyukin.ato, J = '2027-01-01', o = { today: '2027-09-20' };
  h(['2027-03-01', true]); ok(q, true, '2027-04-01', '2027-04-01', OMISE('3/1〜3/31')); assert.deepEqual(ato(), [['2027-04-01', true]]);
  h([J, true], ['2027-06-01', false]); ok(q, false, '2027-08-01', '2027-08-01', ATO('6/1〜7/31'), o); assert.deepEqual(ato(), [[J, true], ['2027-08-01', false]]);
  h([J, true], ['2027-06-01', false], ['2027-09-01', true]); ok(q, true, '2027-03-01', J, null, o); assert.deepEqual(ato(), [[J, true]]);
  h([J, true], ['2027-04-01', false], ['2027-06-01', true]); ok(q, true, '2027-04-01', J, null, o); assert.deepEqual(ato(), [[J, true]]);
  h([J, true], ['2027-04-01', false], ['2027-06-01', true]); ok(q, true, '2027-07-01', '2027-07-01', OMISE('6/1〜6/30'), o); assert.deepEqual(ato(), [[J, true], ['2027-04-01', false], ['2027-07-01', true]]);
  h([J, true]); ok(q, false, '2027-06-20', '2027-06-20', null, o); ok(q, true, '2027-06-20', J, null, o); assert.deepEqual(ato(), [[J, true]]);
  h(['2027-03-31', true]); ok(q, true, '2027-04-01', '2027-04-01', OMISE('3/31')); // 1日だけ
  h(['2026-12-01', true]); q.uru('2027-01-20', 500, 'point'); ok(q, true, '2027-02-01', '2027-02-01', [OMISE('2026/12/1〜2027/1/31'), '1月の まだの額が ¥500→¥0 に変わります。']); // 年は文ごと
  // 日が今日でも訊く・2度押し
  const r = mise(); r.uru('2027-03-10', 1000, 'point'); point(r, '1', [J, true]); const mita = r.st.pointNyukin; ok(r, true, KYOU, KYOU, [OMISE('1/1〜5/9'), '3月の まだの額が ¥1,000→¥0 に変わります。']);
  const ni = S(r.st, true, KYOU, { mita }); assert.ok(ni.ok); assert.deepEqual(ni.state, r.st); ng(S(r.st, true, '2027-05-09', { mita }), KAWATTA);
  // お店のポイントの側を遅らせる
  const s = mise(); s.uru('2027-03-10', 500, 'point'); point(s, '1', [J, true], ['2027-03-01', false]); ok(s, false, '2027-04-01', '2027-04-01', [ATO('3/1〜3/31'), '3月の まだの額が ¥0→¥500 に変わります。']);
  // 早めても、前の行より昔のまだは替わらない
  const u = mise(); u.uru('2027-01-10', 1000, 'point'); u.uru('2027-03-15', 2000, 'point'); point(u, '1', [J, true], ['2027-03-01', false], ['2027-04-01', true]);
  ok(u, true, '2027-03-10', '2027-03-10', '3月の まだの額が ¥0→¥2,000 に変わります。'); assert.deepEqual(mada(u.st, M4), [1000, 0, 2000, 0]);
});

await t('入金を打った店で遅らせる', () => {
  const DAN = (s) => `${s} の売上の入金が打ってあります。${s} までの日を選ぶか、先にその入金を取り消してください。`;
  const q = mise(); q.uru('2027-02-10', 300, 'point'); q.uru('2027-03-15', 1000, 'point'); q.uru('2027-03-20', 2000, 'point'); point(q, '1', ['2027-01-01', true]); utsu(q, KYOU, 'point', '2027-03-01', '2027-03-31', 3000); const st = q.st;
  for (const d of ['2027-04-01', '2027-03-21', '2027-03-16', KYOU]) ng(S(st, true, d), DAN('3/15')); // 一番前の会計の日
  ng(S(st, true, '2027-04-01', { mitometa: [OMISE('1/1〜3/31')] }), DAN('3/15'));
  ok(q, true, '2027-03-15', '2027-03-15', [OMISE('1/1〜3/14'), '2月の まだの額が ¥300→¥0 に変わります。']); assert.deepEqual(mada(q.st, M4), [0, 0, 0, 0]);
  q.st = st; ok(q, false, '2027-04-20', '2027-04-20'); ok(q, true, '2027-04-20', '2027-01-01'); assert.deepEqual(q.st, st); // 同じ日に戻せば元のまま
  q.op('nyukinYame', { id: st.nyukin[0].id, today: KYOU }); ok(q, true, '2027-04-01', '2027-04-01', [OMISE('1/1〜3/31'), '2月〜3月の まだの額が ¥3,300→¥0 に変わります。']); // 取り消した入金は見ない
  const n = mise(); n.uru('2026-12-05', 400, 'point'); point(n, '1', ['2026-12-01', true]); utsu(n, KYOU, 'point', '2026-12-01', '2026-12-31', 400); ng(S(n.st, true, '2027-01-01'), DAN('2026/12/5'));
});

await t('入力の断り', () => {
  const q = mise(), st = q.st; for (const kime of KIME) assert.equal(S(st, true, KYOU, { kime }).state.pointNyukin.kime, kime);
  for (const kime of ['', undefined, null, 1, '4', 'w7', 'constructor', ['1']]) ng(S(st, true, KYOU, { kime }), '締め日を選んでください。');
  for (const v of [undefined, null, 1, 0, 'true', '']) ng(S(st, v, KYOU), 'ポイントの入金を選んでください。');
  for (const v of [undefined, null, '', '1999-12-31', '2027-05-11', '2027-02-29', '2027-5-1', 20270501]) for (const b of [true, false]) ng(S(st, b, v), 'いつの売上からかを選んでください。');
  assert.equal(S(st, true, '2000-01-01').hajime, '2000-01-01');
  for (const today of [undefined, '', '2027-13-01']) ng(S(st, true, KYOU, { today }), 'この端末の時計を確かめてください。');
});

await t('2台・2度押し', () => {
  const q = mise(); const saki = S(q.st, true, KYOU).state;
  assert.deepEqual(S(saki, true, KYOU, { mita: null }).state, saki); // 同じ物＝何も書かず ok
  ng(S(saki, true, KYOU, { mita: null, kime: '2' }), KAWATTA); ng(S(saki, false, KYOU, { mita: null }), KAWATTA);
  for (const mita of [undefined, 'x', {}, { kime: '1', ato: [] }, { kime: '2', ato: [[KYOU, true]] }]) ng(S(saki, false, KYOU, { mita }), KAWATTA);
  for (const mita of [undefined, { kime: '1', ato: [] }]) ng(S(q.st, true, KYOU, { mita }), KAWATTA);
  assert.ok(S(saki, false, KYOU, { mita: { ato: [[KYOU, true]], kime: '1' } }).ok); // 並びが違うだけ
  const c = mise(); c.uru('2027-03-05', 500, 'point'); point(c, '1', ['2027-01-01', true]); utsu(c, KYOU, 'point', '2027-03-01', '2027-03-31', 500);
  ng(S(c.st, false, '2027-03-01', { mita: null }), KAWATTA); // 断りの順：mita が先
});

await t('打ってある入金と、お店に戻す日', () => {
  const DAN = (a, b) => `${a} までの売上の入金が打ってあります。${b} からの日を選んでください。`;
  const q = mise(), a = q.uru('2027-03-20', 10000, 'point'); q.uru('2027-04-02', 2000, 'point'); q.kaesu('2027-04-05', a, 3000, 'point'); point(q, '1', ['2027-01-01', true]);
  utsu(q, KYOU, 'point', '2027-03-16', '2027-04-10', 7000); const st = q.st;
  assert.deepEqual([...st.nyukin[0].wake].sort(), [['2027-03-20', 'point', 10000], ['2027-04-05', 'point', -3000]]);
  ok(q, false, '2027-04-01', '2027-04-01', '4月の まだの額が ¥2,000→¥0 に変わります。'); assert.deepEqual(mada(q.st, M4), [0, 0, 0, 0]);
  for (const d of ['2027-03-15', '2027-03-20', '2027-01-01']) ng(S(st, false, d), DAN('3/20', '3/21'));
  q.st = st; ok(q, false, '2027-03-21', '2027-03-21', '4月の まだの額が ¥2,000→¥0 に変わります。');
  q.st = st; q.op('nyukinYame', { id: st.nyukin[0].id, today: KYOU }); assert.ok(S(q.st, false, '2027-03-15').kiku); // 取り消した記録は見ない
  const r = mise(), b = r.uru('2027-04-02', 5000, 'point'); r.kaesu('2027-04-05', b, 1000, 'point'); point(r, '1', ['2027-01-01', true]); utsu(r, KYOU, 'point', '2027-04-01', '2027-04-30', 4000);
  ng(S(r.st, false, '2027-04-01'), DAN('4/2', '4/3')); ok(r, false, '2027-04-03', '2027-04-03');
  // 打った会計より前の日から戻す・元からお店の会計
  const z = mise(), c = z.uru('2027-04-02', 5000, 'point'); z.uru('2027-04-06', 800, 'point'); z.kaesu('2027-04-06', c, 1000, 'point'); z.modoru('2027-04-06', c); point(z, '1', ['2027-01-01', true]); utsu(z, KYOU, 'point', '2027-04-06', '2027-04-06', 800);
  ng(S(z.st, false, '2027-04-01'), DAN('4/6', '4/7'));
  point(z, '1', ['2027-04-01', true], ['2027-04-06', false], ['2027-04-07', true]); // 4/6 の会計は元からお店＝替わらない
  assert.equal(S(z.st, false, '2027-04-01').msg, '4月の まだの額が ¥4,200→¥-800 に変わります。'.replace('¥-', '−¥'));
  // 替わる会計の和が0の日（4/10＝戻った1,000と、返し直した1,000）だけを入金が取っている＝断らない
  const y = mise(), d1 = y.uru('2027-03-31', 3000, 'point'), d2 = y.uru('2027-04-02', 5000, 'point'); y.kaesu('2027-03-31', d1, 3000, 'point'); y.kaesu('2027-04-03', d2, 1000, 'point'); y.modoru('2027-04-10', d1); y.modoru('2027-04-10', d2); y.kaesu('2027-04-10', d2, 1000, 'point'); point(y, '1', ['2027-01-01', true]);
  utsu(y, KYOU, 'point', '2027-04-06', '2027-04-15', 3000); assert.deepEqual(y.st.nyukin[0].wake, [['2027-04-10', 'point', 3000]]);
  ok(y, false, '2027-04-02', '2027-04-02', '4月の まだの額が ¥4,000→¥0 に変わります。');
  // 売った日は取られていないが、返した日（4/10）を入金が取っている＝断る
  const x = mise(), e1 = x.uru('2027-03-31', 3000, 'point'), e2 = x.uru('2027-04-02', 5000, 'point'); x.kaesu('2027-03-31', e1, 3000, 'point'); x.kaesu('2027-04-10', e2, 1000, 'point'); x.modoru('2027-04-10', e1); point(x, '1', ['2027-01-01', true]);
  utsu(x, KYOU, 'point', '2027-04-06', '2027-04-15', 2000); assert.deepEqual(x.st.nyukin[0].wake, [['2027-04-10', 'point', 2000]]); ng(S(x.st, false, '2027-04-02'), DAN('4/2', '4/3')); ok(x, false, '2027-04-03', '2027-04-03');
  // カードの入金は関わらない
  const k = mise(); k.uru('2027-03-05', 900, 'card'); k.uru('2027-03-05', 400, 'point'); point(k, '1', ['2027-01-01', true]); utsu(k, KYOU, 'card', '2027-03-01', '2027-03-31', 900); ok(k, false, '2027-03-01', '2027-03-01', '3月の まだの額が ¥400→¥0 に変わります。');
  // 次の日が今日より後
  const s = mise(); s.uru(KYOU, 600, 'point'); point(s, '1', ['2027-01-01', true]); utsu(s, '2027-05-11', 'point', KYOU, KYOU, 600);
  ng(S(s.st, false, KYOU), '5/10 までの売上の入金が打ってあります。先にその入金を取り消してください。'); ok(s, false, '2027-05-11', '2027-05-11', null, { today: '2027-05-11' });
});

await t('字の年', () => {
  const q = mise(); q.uru('2026-03-10', 1000, 'point'); ok(q, true, '2026-01-01', '2026-01-01', '2026年3月の まだの額が ¥0→¥1,000 に変わります。');
  const r = mise(); r.uru('2026-12-10', 1000, 'point'); r.uru('2027-02-10', 1000, 'point'); ok(r, true, '2026-01-01', '2026-01-01', '2026年12月〜2027年2月の まだの額が ¥0→¥2,000 に変わります。');
  for (const [hi, bun] of [['2026-03-31', '2026/3/31 までの売上の入金が打ってあります。2026/4/1 からの日を選んでください。'], ['2026-12-31', '2026/12/31 までの売上の入金が打ってあります。2027/1/1 からの日を選んでください。']]) {
    const s = mise(); s.uru(hi, 1000, 'point'); point(s, '1', ['2026-01-01', true]); utsu(s, '2027-01-01', 'point', hi, hi, 1000); ng(S(s.st, false, '2026-01-01'), bun); ng(S(s.st, false, '2026-01-01', { today: '2027-01-01' }), bun);
  }
});

await t('読めない時は、投げずに断って何も書かない', () => {
  const q = mise(); q.uru('2027-03-05', 1000, 'point'); point(q, '1', ['2027-01-01', true]); const st = q.st;
  for (const ny of [null, [null], 'x', {}]) for (const b of [true, false]) ng(S({ ...st, nyukin: ny }, b, KYOU), '入金の記録を読めません。');
  for (const p of [null, 'x', [], {}, { kime: '1' }, { kime: '1', ato: [['2027-03-01', false]] }]) for (const b of [true, false]) { const w = { ...st, pointNyukin: p }; assert.equal(pointYomu(w), null); ng(S(w, b, KYOU), YOMENU); }
  utsu(q, KYOU, 'point', '2027-03-01', '2027-03-31', 1000); const { pointNyukin, ...nai } = q.st; ng(S(nai, true, '2027-01-01'), YOMENU); // 無いのに記録が在る
  for (const b of [true, false]) for (const kara of ['2027-03-01', KYOU]) {
    const p = b ? { kime: '1', ato: [] } : st.pointNyukin, kowa = [{ ...st.sales[0], henkin: 'x' }];
    ng(S({ ...st, pointNyukin: p, sales: [...st.sales, null] }, b, kara), '読めない会計があります。');
    const r = S({ ...st, pointNyukin: p, sales: kowa }, b, kara); assert.equal(r.ok, false); assert.match(r.msg, /^読めない(会計|返金)があります。$/);
    ng(S({ ...st, pointNyukin: p, shop: { ...st.shop, nyukin: null } }, b, kara), '入金の期間の設定を読めません。選び直してください。');
  }
});

// 乱数の店：案内の日で必ず通る・確かめの額＝入金の表の まだ・訊かない時は表が動かない
await t('乱数の店', () => {
  let sd = 0; const rnd = (n) => { sd = (sd * 1103515245 + 12345) % 2147483648; return Math.floor((sd / 2147483648) * n); }, hiNo = (n) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10), TS = ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'];
  const c = { kaku: 0, dame: 0, sugu: 0, toru: 0, okure: 0, okureDame: 0, nikai: 0, wakare: 0 }, yomu = (s) => +s.replace('−', '-').replace(/[¥,]/g, '');
  for (let i = 1; i <= 80; i++) {
    sd = i * 7919; const q = mise(rnd(2) ? 'moto' : 'kaeshita'); settei(q, !!rnd(2), KIME[rnd(12)], KIME[rnd(12)]);
    for (let k = 0; k < 10; k++) { const n = rnd(170), y = 500 + rnd(9000), ka = rnd(4) ? 'point' : 'card', id = q.uru(hiNo(n), y, ka); if (!rnd(3)) { const m = n + rnd(9); q.kaesu(hiNo(m), id, 1 + rnd(y), ka); if (!rnd(3)) q.modoru(hiNo(m + 1 + rnd(4)), id); } }
    let d = rnd(60); const ato = Array.from({ length: 1 + rnd(3) }, (_, k) => [hiNo(d += 1 + rnd(50)), k % 2 === 0]); point(q, KIME[rnd(12)], ...ato);
    for (const g of TS.slice(1, 7)) for (const y of nyukinHyou(q.st, g, KYOU).gyo) if (y.id === null && y.uteru && y.kata === 'point' && rnd(2)) { utsu(q, KYOU, 'point', y.kara, y.made, y.uri); c.toru++; }
    for (let k = 0; k < 6; k++) {
      const b = !rnd(3), kara = hiNo(rnd(185)), o = { kime: KIME[rnd(12)] }; let r = S(q.st, b, kara, o), kr = kara;
      if (!r.ok && !r.kiku) { const m = r.msg.match(b ? /(?:(\d{4})\/)?(\d+)\/(\d+) までの日/ : /(?:(\d{4})\/)?(\d+)\/(\d+) からの日/); assert.ok(m, r.msg); kr = `${m[1] ?? '2027'}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; assert.ok(b ? kr < kara : kr > kara); if (b) c.okureDame++; r = S(q.st, b, kr, o); assert.ok(r.ok || r.kiku, r.msg); c.dame++; }
      // 遅らせる時＝一番後の行が kr より前で、同じ真偽。その行の日から kr の前の日までが戻る
      const rireki = q.st.pointNyukin.ato, ato1 = rireki.at(-1), okure = !!ato1 && ato1[0] < kr && ato1[1] === b, kiku = r.kiku ?? [], modoru = kiku.filter((x) => x.includes('に戻ります。')), bun = kiku.find((x) => x.includes('まだの額'));
      assert.equal(modoru.length, +okure); assert.equal(kiku.length, modoru.length + !!bun);
      if (okure) { const zen = new Date(Date.parse(kr) - 864e5).toISOString().slice(0, 10), hi = [...new Set([ato1[0], zen])], nen = hi.some((v) => v < '2027'), ji = hi.map((v) => (nen ? v.slice(0, 4) + '/' : '') + +v.slice(5, 7) + '/' + +v.slice(8)).join('〜'); assert.equal(modoru[0], (b ? OMISE : ATO)(ji)); assert.equal(kiku[0], modoru[0]); c.okure++; }
      if (kiku.length) r = S(q.st, b, kr, { ...o, mitometa: kiku }); assert.ok(r.ok, r.msg);
      const mae = mada(q.st, TS), go = mada(r.state, TS), chigau = TS.filter((_, n) => mae[n] !== go[n]); assert.equal(!!bun, chigau.length > 0, '種' + i);
      if (bun) {
        const w = (l) => l.reduce((s, v, n) => s + (mae[n] !== go[n] ? v : 0), 0), g = bun.match(/が (\S+)→(\S+) に/); if (w(mae) === w(go)) { assert.match(bun, /の まだの額の、月ごとの分かれ方が変わります。$/); c.wakare++; } else assert.deepEqual([yomu(g[1]), yomu(g[2])], [w(mae), w(go)]);
        const na = bun.split('の ')[0].split('〜').map((s) => +s.match(/(\d+)月/)[1]); assert.deepEqual([na[0], na.at(-1)], [+chigau[0].slice(5), +chigau.at(-1).slice(5)]); c.kaku++;
      } else c.sugu++;
      const p = pointYomu(r.state), hon = (l, v) => l.findLast((e) => e[0] <= v)?.[1] ?? false; assert.ok(p); if (okure) assert.equal(r.hajime, kr);
      for (let n = 0; n < 190; n++) assert.equal(hon(p.ato, hiNo(n)), hiNo(n) >= kr ? b : okure && hiNo(n) >= ato1[0] ? !b : hon(rireki, hiNo(n)));
      // 遅らせた1回＝2回に分けた保存（一番後の行を消してから、kr から始める）
      if (okure) { let st = q.st; const fumu = (v, d, kime) => { let x = S(st, v, d, { kime }); if (x.kiku) { assert.ok(!x.msg.includes('に戻ります。')); x = S(st, v, d, { kime, mitometa: x.kiku }); } if (x.ok) st = x.state; return x.ok; }; if (fumu(!b, ato1[0], q.st.pointNyukin.kime) && fumu(b, kr, o.kime)) { assert.deepEqual(r.state, st); assert.deepEqual(go, mada(st, TS)); c.nikai++; } }
      if (!rnd(3)) q.st = r.state;
    }
  }
  for (const k in c) assert.ok(c[k] >= (k === 'wakare' ? 5 : 20), k + ' ' + c[k]); console.log(JSON.stringify(c));
});

await t('3年9,000件でも1秒以内', () => {
  const q = mise(); q.uru('2024-06-01', 1000, 'point'); const s = q.st.sales[0], hi = (n) => new Date(Date.UTC(2024, 5, 1 + (n % 1070))).toISOString().slice(0, 10);
  q.st = { ...q.st, sales: Array.from({ length: 9000 }, (_, n) => ({ ...structuredClone(s), id: 's' + n, date: hi(n) })) };
  const ji = [0, 1, 2].map(() => { const t0 = performance.now(), r = apply(q.st, 'savePointNyukin', A(q.st, true, '2024-06-01')); assert.equal(r.kiku[0], '2024年6月〜2027年5月の まだの額が ¥0→¥9,000,000 に変わります。'); return performance.now() - t0; });
  assert.ok(Math.min(...ji) < 1000, String(ji)); console.log('9,000件 ' + Math.round(Math.min(...ji)) + 'ms');
});

await t('練習の店：履歴は写り、練習中は変えられない', async () => {
  const oki = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  globalThis.localStorage = oki(); globalThis.sessionStorage = oki(); globalThis.location = { pathname: '/renshu.html' };
  const { store, clock, RENSHU } = await import('../js/store.js'); assert.equal(RENSHU, true); const { today, now } = clock(), q = mise(); point(q, '2', ['2027-01-01', true]);
  const yomu = store.load, utsushi = () => JSON.parse(sessionStorage.getItem('salon-renshu-1')).s;
  const r0 = mise().st; store.load = () => structuredClone(r0); store.hajimeru(today, now); assert.ok(!Object.hasOwn(utsushi(), 'pointNyukin'));
  store.load = () => structuredClone(q.st); assert.equal(store.hajimeru(today, now), true); assert.deepEqual(utsushi().pointNyukin, q.st.pointNyukin);
  store.load = yomu; assert.equal(store.hiraku(), ''); const mae = sessionStorage.getItem('salon-renshu-1');
  const r = await store.run('savePointNyukin', A(q.st, false, today, { today }), today, now); assert.deepEqual([r.ok, r.msg], [false, '練習中は変えられません。練習を終わってから変えてください。']); assert.equal(sessionStorage.getItem('salon-renshu-1'), mae);
});
console.log(`pointhozon ${kazu}件 緑`);
