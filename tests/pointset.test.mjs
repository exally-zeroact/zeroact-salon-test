// ポイントの入金の設定の札と窓の字・渡す物（定め＝docs/uriage-h3b2.md）。保存の断りと額は pointhozon.test.mjs
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { makePointset } from '../js/pointset.js';
import { mise, settei, utsu } from './uriage-mise.mjs';
let n = 0; const t = (na, f) => { try { f(); n++; } catch (e) { console.log('✗ ' + na + '\n' + e.stack); process.exitCode = 1; } };
const KYOU = '2027-05-10', MISE = 'お店が付けたポイント', ATO = '後で入金がある（ホットペッパー等）', W = 'ポイントで払った分', BI = [['1', '月末'], ['2', '15日・月末'], ['w6', '毎週 土曜']];
let P;
const ps = makePointset({ shimebi: BI, fl: (l, x) => `[${l}]${x}`, sg: (l, on) => l.map(([k, j]) => (k === on ? '●' : '○') + j).join(''), erabu: (f, l, o) => `[${l}]${o.find(([k]) => k === P.d[f])?.[1] ?? '選んでください'}`, inp: (f, l, o) => `[${l}]${P.d[f]}<i ${o}></i>`, btn: (j, a) => `<button data-a="${a}">${j}</button>` });
const fuda = (st, today = KYOU) => { const h = ps.fuda(st, today); return { gyo: [...h.matchAll(/<div class="row rs"><span class="mut">(.*?)<\/span><span>(.*?)<\/span>/g)].map((m) => [m[1], m[2]]), err: h.match(/class="err">(.*?)</)?.[1] ?? null, nao: /data-a="pointset">直す</.test(h) }; };
const ji = () => { const [na, naka, shita] = ps.mado(P); return [na, naka.replace(/<[^>]*>/g, ''), [...shita.matchAll(/<p class="err" role="alert">(.*?)<\/p>/g)].map((m) => m[1]), shita.match(/<button data-a="save">(.*?)</)[1]]; };
const erabu = (v) => { P.d.kara = ps.hiKae(P, v, KYOU); P.d.kata = v; P.mitome = []; };
const hozon = (q, today = KYOU) => { const r = apply(q.st, 'savePointNyukin', { ...ps.okuru(P), today, now: 700 }); if (r.ok) q.st = r.state; P.mitome = r.kiku ?? []; return r; };
const point = (kime, ...ato) => ({ pointNyukin: { kime, ato } });
const mi = () => { const q = mise(); settei(q, true, '1'); q.uru('2027-03-10', 1000, 'point'); q.uru('2027-04-05', 500, 'point'); return q; };

t('札：4つの形と年', () => {
  assert.deepEqual(fuda({}), { gyo: [[W, MISE]], err: null, nao: true }); assert.deepEqual(fuda(point('1')), { gyo: [[W, MISE]], err: null, nao: true });
  assert.deepEqual(fuda(point('1', ['2027-03-01', true])).gyo, [[W, ATO], ['始まり', '3/1 の売上から'], ['締め日', '月末']]);
  assert.deepEqual(fuda(point('1', ['2027-03-01', true], ['2027-06-01', false])).gyo, [[W, MISE], ['始まり', '6/1 の売上から']]);
  assert.deepEqual(fuda(point('w6', ['2026-12-01', true])).gyo, [[W, ATO], ['始まり', '2026/12/1 の売上から'], ['締め日', '毎週 土曜']]);
  for (const st of [{ pointNyukin: null }, point('x', ['2027-03-01', true]), point('1', ['2027-03-01', false]), { nyukin: [{ kata: 'point' }] }]) { assert.deepEqual(fuda(st), { gyo: [], err: 'ポイントの設定を読めません。', nao: false }); assert.equal(ps.hajime(st, KYOU), null); }
});
t('窓の初めの値', () => {
  P = ps.hajime({}, KYOU); assert.deepEqual([P.k, P.mita, P.d], ['pointset', null, { kata: 'mise', kara: KYOU, kime: '' }]); assert.deepEqual(ji(), ['ポイントの入金', `[${W}]●${MISE}○${ATO}[いつの売上から]${KYOU}`, [], '保存する']);
  const st = point('2', ['2027-03-01', true]); P = ps.hajime(st, KYOU); assert.deepEqual([P.mita, P.d], [st.pointNyukin, { kata: 'ato', kara: '2027-03-01', kime: '2' }]); assert.equal(ji()[1], `[${W}]○${MISE}●${ATO}[締め日]15日・月末[いつの売上から]2027-03-01`);
  st.pointNyukin.ato.push(['2027-04-01', false]); assert.equal(P.mita.ato.length, 1); // 写し＝後で変わっても、開いた時のまま
  P = ps.hajime(st, KYOU); assert.deepEqual(P.d, { kata: 'mise', kara: '2027-04-01', kime: '2' });
  assert.match(ps.mado(P)[1], /type="date"/);
});
t('選び替えた時の日', () => {
  P = ps.hajime(point('1', ['2027-03-01', true]), KYOU); erabu('mise'); assert.equal(P.d.kara, KYOU); erabu('ato'); assert.equal(P.d.kara, '2027-03-01');
  P.d.kara = '2027-03-05'; erabu('ato'); assert.equal(P.d.kara, '2027-03-05'); erabu('mise'); P.d.kara = '2027-04-02'; erabu('mise'); assert.equal(P.d.kara, '2027-04-02');
  P = ps.hajime({}, KYOU); erabu('ato'); assert.equal(P.d.kara, KYOU); assert.ok(ji()[1].includes('[締め日]選んでください'));
});
t('保存の口まで：確かめ→見せた文だけ認める→知らせと札の日', () => {
  const q = mi(); P = ps.hajime(q.st, KYOU); erabu('ato'); assert.equal(hozon(q).msg, '締め日を選んでください。'); P.d.kime = '1'; P.d.kara = '2027-03-01';
  const A = '3月〜4月の まだの額が ¥0→¥1,500 に変わります。'; let r = hozon(q); assert.deepEqual(r.kiku, [A]); assert.deepEqual(ji().slice(2), [[A], 'それでも保存する']);
  P.d.kara = '2027-04-01'; r = hozon(q); const B = '4月の まだの額が ¥0→¥500 に変わります。'; assert.deepEqual(r.kiku, [B]); // 前の文を認めていても、別の文は訊き直す
  P.d.kara = '2027-03-01'; hozon(q); r = hozon(q); assert.ok(r.ok); assert.equal(ps.shirase('ato', r.hajime, KYOU), '3/1 の売上から、後で入金があるポイントです'); assert.deepEqual(fuda(q.st).gyo[1], ['始まり', '3/1 の売上から']);
  // 遅らせる＝確かめ2つ→打った日
  P = ps.hajime(q.st, KYOU); P.d.kara = '2027-03-20'; r = hozon(q); assert.deepEqual(ji()[2], ['3/1〜3/19 の売上は、お店が付けたポイントに戻ります。', '3月の まだの額が ¥1,000→¥0 に変わります。']); r = hozon(q); assert.equal(ps.shirase('ato', r.hajime, KYOU), '3/20 の売上から、後で入金があるポイントです'); assert.deepEqual(fuda(q.st).gyo[1], ['始まり', '3/20 の売上から']);
  // お店のポイントへ戻す
  P = ps.hajime(q.st, KYOU); erabu('mise'); r = hozon(q); assert.ok(r.ok); assert.equal(ps.shirase('mise', r.hajime, KYOU), '5/10 の売上から、お店が付けたポイントです'); assert.deepEqual(fuda(q.st).gyo, [[W, MISE], ['始まり', '5/10 の売上から']]);
});
t('知らせ：戻る日が無い・年', () => {
  assert.equal(ps.shirase('mise', null, KYOU), 'お店が付けたポイントです'); assert.equal(ps.shirase('ato', '2026-12-01', KYOU), '2026/12/1 の売上から、後で入金があるポイントです');
  const q = mi(); q.st = { ...q.st, ...point('1', ['2027-03-01', true]) }; P = ps.hajime(q.st, KYOU); erabu('mise'); P.d.kara = '2027-03-01'; hozon(q); const r = hozon(q); assert.equal(ps.shirase('mise', r.hajime, KYOU), 'お店が付けたポイントです'); assert.deepEqual(fuda(q.st).gyo, [[W, MISE]]);
});
t('断りは打った物を残し、2台で先に変わったら断る', () => {
  const q = mi(); q.st = { ...q.st, ...point('1', ['2027-03-01', true]) }; utsu(q, KYOU, 'point', '2027-03-01', '2027-03-31', 1000); P = ps.hajime(q.st, KYOU); erabu('mise'); P.d.kara = '2027-03-01';
  assert.equal(hozon(q).msg, '3/10 までの売上の入金が打ってあります。3/11 からの日を選んでください。'); assert.deepEqual([P.d.kata, P.d.kara, ji()[3]], ['mise', '2027-03-01', '保存する']);
  P = ps.hajime(q.st, KYOU); q.st = { ...q.st, ...point('2', ['2027-03-01', true]) }; P.d.kara = '2027-02-01'; assert.equal(hozon(q).msg, '開いている間に、ポイントの設定が変わりました。閉じて、もう一度開いてください。');
  P = ps.hajime({}, KYOU); P.d.kara = ''; assert.equal(hozon(q).msg, 'いつの売上からかを選んでください。');
});
console.log(n + '/6 緑'); if (n !== 6) process.exitCode = 1;
