// 日締めを打つ画面の、行き先（docs/regi-4c2a.md）と下書き（docs/regi-4c2h.md）と打った字→数（docs/regi-4c2k.md）に、手で書いた期待値を当てる
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { shimeKazu, shimeYomu } from '../js/shime.js';
import { henkinKazu, yameHajime, yameOsu } from '../js/regi.js';
import { madoHajime, makeUgoki } from '../js/ugoki.js';
import { fudaKazu, fureru, genkinGyo, hodoku, kataOsu, michi, ran, tanJi, tonari, utsuKazu, wataseru } from '../js/shimeshita.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D0 = '2027-03-13', D = '2027-03-14', D2 = '2027-03-15', D3 = '2027-03-16', D20 = '2027-03-20';
const base = () => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [], waitDouble: true }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
const run = (s, op, a) => { const r = apply(s, op, a); assert.ok(r.ok, r.msg); return r.state; };
const URI = (st, id, yen, today = D, kata = 'genkin') => run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '指名料', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { genkin: 0, card: 0, qr: 0, point: 0, [kata]: yen }, azukari: kata === 'genkin' ? yen : null, shown: yen, today, now: 900 });
const TSU = (st, id, yen, today = D) => run(st, 'tsukaiIre', { id, kind: 'tsukau', date: today, na: '洗剤', mise: '', shurui: 'kai', ritsu: 10, yen, today, now: 700 });
const SM = (st, id, o) => { const u = { date: D, kara: null, moto: null, sumi: null, tan: { card: null, qr: null }, ...o }; return run(st, 'shimeru', { ...u, id, hitoId: 'a', hitoko: '', today: o.today ?? u.date, now: 1100, mita: shimeKazu(st, st.shime.length, u) }); };
const YAME = (st, id, today = D2) => run(st, 'shimeYame', { id, hitoId: 'a', today, now: 600 });
const F = (st, H, hi, today, ji, id = 'h1') => fureru(st, H, { id, hi, today }, ji);
const M = (st, ban, H, today) => { const mae = JSON.stringify([st, H]), m = michi(st, ban, H, today); assert.equal(JSON.stringify([st, H]), mae); return m; };
const mi = (st, ban, H, today) => { const m = M(st, ban, H, today); return m.nani === 'utsu' ? ['utsu', m.hi] : [m.nani, m.msg]; };
const R = (st, H, hi, today) => { const r = ran(st, H, hi, today); assert.ok(r.ok, r.msg); return r; };
const KM = (r) => [r.ran.kara, r.ran.moto], suji = (s) => (s === '' || s === null ? null : +s);
// あるはずの額。出した額 sumi は手で渡す
const ARU = (st, hi, r, sumi = null) => { const k = shimeKazu(st, st.shime.length, { date: hi, kara: r.ran.kara, moto: suji(r.ran.moto), sumi, kazoe: null, asu: null }); assert.ok(k.ok, k.msg); return k.aru; };
const A = () => TSU(URI(base(), 'u1', 49500), 't1', 2144); // 3/14 現金 49,500・使った 2,144
const AS = () => SM(A(), 's1', { kara: D, moto: 50000, kazoe: 97356, asu: 50000 });
const MADE = '3月14日までを締めてあります。', SUMI = '3月14日を締めてあります。', KAWARI = 'ほかの画面で日締めが変わりました。もう一度打ってください。', KOWARE = '打ちかけを読めませんでした。';

t('行き先1：番地なし・0件・締めた後・翌日・前の日', () => {
  assert.deepEqual([mi(A(), null, null, D), mi(base(), null, null, D), mi(A(), 'abc', null, D), mi(A(), '2027-02-30', null, D)], [['utsu', D], ['utsu', D], ['utsu', D], ['utsu', D]]);
  const s = AS(); assert.deepEqual([mi(s, null, null, D), mi(s, D, null, D), mi(s, null, null, D2), mi(s, D, null, D2), mi(s, D0, null, D2), mi(s, D2, null, D2)], [['shimeta', SUMI], ['shimeta', SUMI], ['utsu', D2], ['shimeta', SUMI], ['shimeta', MADE], ['utsu', D2]]);
  assert.equal(M(s, null, null, D).hi, D);
  // 締めた後に 3/14 の会計が入って 3/15＝次の日を開く（締めた日へ戻らない）。何も入らず 3/16＝今日（前の回の日を見ない）
  assert.deepEqual([mi(URI(s, 'u2', 100), null, null, D2), mi(URI(s, 'u2', 100), null, null, D3), mi(s, null, null, D3)], [['utsu', D2], ['utsu', D2], ['utsu', D3]]);
});
t('行き先2：0:10 は前の日・締めた後もその日の1行', () => { assert.deepEqual([mi(A(), null, null, D2), mi(A(), D2, null, D2), mi(AS(), D, null, D2)], [['utsu', D], ['utsu', D2], ['shimeta', SUMI]]); });
t('行き先3：範囲の外・入れた日が今日より後・先の日の締め', () => {
  assert.deepEqual([mi(A(), D0, null, D2), mi(A(), D3, null, D2)], [['utsu', D], ['utsu', D]]);
  assert.deepEqual([mi(URI(base(), 'u', 100, D20), null, null, D2), mi(URI(A(), 'u', 100, D20), null, null, D2)], [['utsu', D2], ['utsu', D2]]);
  assert.deepEqual(mi(SM(URI(base(), 'u', 100, D20), 's', { date: D20, kara: D20, moto: 0, kazoe: 100, asu: 0 }), null, null, D2), ['shimeta', '3月20日までを締めてあります。']);
});
t('行き先4：打った数は別の日へ移らない（番地なし→打った日・別の日の番地→1行だけ）', () => {
  const s = URI(A(), 'u2', 3300, D2), H = F(s, null, D, D2, { kazoe: '97356', card: '5500', cardFu: true });
  assert.deepEqual([mi(s, null, null, D2), mi(s, null, H, D2), mi(s, D, H, D2), mi(s, D3, H, D2), mi(s, D0, H, D2)], [['utsu', D2], ['utsu', D], ['utsu', D], ['utsu', D], ['utsu', D]]);
  assert.deepEqual(M(s, D2, H, D2), { nani: 'betsu', hi: D2, modoru: D, msg: '3月14日の日締めを打ちかけています。', H }); assert.equal(R(s, H, D, D2).ran.kazoe, '97356');
  assert.deepEqual([mi(s, D2, null, D2), R(s, null, D2, D2).ran.kazoe], [['utsu', D2], '']); assert.equal(R(s, null, D2, D2).ran.cardFu, false); // 消してこの日を打つ
});
t('行き先5：0件の日に打って日を越す→同じ日のまま・古い印', () => {
  const s = base(), H = F(s, null, D, D, { moto: '50000' }); assert.equal(M(s, D, H, D).furui, false);
  for (const b of [D, null]) { const m = M(s, b, H, D2); assert.deepEqual([m.nani, m.hi, m.furui, m.H, m.bun], ['utsu', D, true, H, '']); } assert.equal(M(s, null, null, D2).hi, D2);
});
t('行き先6：ほかの画面で締めた・取り消した・自分の締め・時計を戻した', () => {
  const H = F(A(), null, D, D, { kazoe: '1' }), s = AS(); let m = M(s, D, H, D); assert.deepEqual([m.nani, m.msg, m.H], ['shimeta', SUMI, null]);
  m = M(s, D2, H, D2); assert.deepEqual([m.nani, m.hi, m.bun, m.H], ['utsu', D2, KAWARI, null]);
  m = M(YAME(s, 's1'), D, F(s, null, D2, D2, { kazoe: '1' }), D2); assert.deepEqual([m.nani, m.hi, m.bun, m.H], ['utsu', D, KAWARI, null]); // 締めた数は同じ1・生きた数が違う
  m = M(YAME(s, 's1'), D, F(A(), null, D, D, {}, 's1'), D2); assert.deepEqual([m.nani, m.bun, m.H], ['utsu', '', null]);
  m = M(base(), null, F(base(), null, D2, D2, { kazoe: '1' }), D); assert.deepEqual([m.nani, m.hi, m.bun, m.H], ['utsu', D, '今日より後の日の打ちかけだったので、消しました。', null]);
});
t('行き先7：読めない締め・読めない会計は口の文だけ。下書きは残り、直れば字が戻る', () => {
  const s = A(), H = F(s, null, D, D, { kazoe: '97356' }), k = structuredClone(s), u = structuredClone(s), w = structuredClone(s); k.shime = [{}]; u.sales[0].pays = null; w.tsukai = null;
  for (const [x, msg] of [[k, '前の日締めを読めません。'], [u, '読めない会計があります。'], [w, 'レジの出し入れの記録を読めません。']]) for (const b of [D, null]) assert.deepEqual(M(x, b, H, D), { nani: 'dame', hi: b, msg, H });
  assert.deepEqual([mi(s, D, H, D), R(s, H, D, D).ran.kazoe], [['utsu', D], '97356']);
  const a = AS(); a.sales[0].pays = null; assert.deepEqual(mi(a, D, null, D), ['shimeta', SUMI]); // 会計が読めなくても、締めた1行は出る
});
t('下書き1：壊れた形は捨てて知らせる。残した字は読み直しても同じ', () => {
  const s = A(), H = F(s, null, D, D, { card: '5500', cardFu: true, sumi: '47356', kata: 'dashita', asu: '', hito: 'a', hitoko: 'x' });
  assert.deepEqual(H, { id: 'h1', hi: D, tsukutta: D, kai: [0, 0], kara: D, ji: { card: '5500', cardFu: true, sumi: '47356', kata: 'dashita', asu: '', hito: 'a', hitoko: 'x' } });
  const h = hodoku(JSON.stringify(H)), r = R(s, F(s, h, D, D, { moto: '50000' }), D, D).ran; assert.deepEqual(h, H); assert.deepEqual([r.card, r.cardFu, r.sumi, r.kata, r.asu, r.moto, r.qr, r.qrFu], ['5500', true, '47356', 'dashita', '', '50000', '', false]);
  assert.equal(hodoku(null), null); const w = (f) => { const v = structuredClone(H); f(v); return v; };
  for (const x of [hodoku('{'), hodoku('null'), hodoku('3'), hodoku('[]'), w((v) => { v.id = ''; }), w((v) => { v.hi = '3/14'; }), w((v) => { delete v.hi; }), w((v) => { v.tsukutta = 1; }), w((v) => { v.kai = '0,0'; }), w((v) => { v.kai = [0]; }), w((v) => { v.kai = [0, -1]; }), w((v) => { delete v.kara; }), w((v) => { v.kara = D2; }), w((v) => { v.ji = null; }), w((v) => { v.ji = []; }), w((v) => { v.ji.kazoe = 5; }), w((v) => { v.ji.cardFu = 'x'; }), w((v) => { v.ji.kata = 'x'; }), w((v) => { v.ji.nazo = ''; })]) { const m = M(s, D, x, D); assert.deepEqual([m.nani, m.hi, m.H, m.bun], ['utsu', D, null, KOWARE]); }
});
t('下書き2：0:10 に触った日は 3/14 から数える。後の会計で変わらない', () => {
  const s = A(), H = F(s, null, D2, D2, { moto: '50000' }), r = R(s, H, D2, D2); assert.deepEqual([KM(r), ARU(s, D2, r), r.ran.asu, r.bun], [[D, '50000'], 97356, '50000', '']);
  const b = URI(s, 'u2', 3300, D2), q = R(b, H, D2, D2); assert.deepEqual([KM(q), ARU(b, D2, q)], [[D, '50000'], 100656]); assert.deepEqual(KM(R(b, null, D2, D2)), [D2, '']);
});
t('下書き3：初めての2日まとめ。数えていない日を知らせ、日を変えると消える', () => {
  const s = URI(A(), 'u2', 3300, D2), H = F(s, null, D2, D2, { moto: '50000' }), r = R(s, H, D2, D2); assert.deepEqual([KM(r), ARU(s, D2, r), r.bun], [[D2, '50000'], 53300, '3月14日までの分は数えていません。入れる時は、数え始めた日を変えてください。']);
  const q = R(s, F(s, H, D2, D2, { kara: D }), D2, D2); assert.deepEqual([ARU(s, D2, q), q.bun], [100656, '']); assert.deepEqual([R(s, F(s, H, D2, D2, { kara: '' }), D2, D2).bun, R(s, null, D, D2).ran.kara], ['', D]);
});
const N2 = () => YAME(YAME(SM(URI(AS(), 'u2', 3300, D2), 's2', { date: D2, kazoe: 53300, asu: 50000 }), 's2'), 's1');
t('下書き4：前の締めが在れば kara・moto は無い。2つとも取り消すと初めの締めの物に戻る', () => {
  const a = URI(AS(), 'u2', 3300, D2), H = F(a, null, D2, D2, {}); assert.deepEqual([H.kara, KM(R(a, H, D2, D2)), R(a, H, D2, D2).ran.asu, R(a, H, D2, D2).bun, ARU(a, D2, R(a, H, D2, D2))], [null, [null, null], '50000', '', 53300]);
  const s = N2(); for (const d of [D, D2]) { const r = R(s, null, d, D2); assert.deepEqual([KM(r), r.ran.asu, ARU(s, d, r), ARU(s, d, r, 50656)], [[D, '50000'], '50000', null, 50000]); }
  const z = YAME(SM(s, 's3', { date: D, today: D2, kara: D, moto: 30000, sumi: 50656, kazoe: 30000, asu: 30000 }), 's3'); for (const d of [D, D2]) assert.deepEqual(KM(R(z, null, d, D2)), [D, '30000']); // 並びで一番後の締め直し
});
t('下書き5：数え始める日が違う締めのお釣りは使わない（148,012 にしない）', () => {
  const s = YAME(SM(URI(A(), 'u2', 3300, D2), 's1', { date: D2, kara: D2, moto: 97356, kazoe: 100656, asu: 50000 }), 's1');
  const r = R(s, null, D, D2); assert.deepEqual([KM(r), r.ran.asu, ARU(s, D, r, 0)], [[D, ''], '', null]); assert.equal(ARU(s, D, R(s, F(s, null, D, D2, { moto: '50000' }), D, D2), 0), 100656);
  let H = F(s, null, D2, D2, {}); const e = (ji) => { H = hodoku(JSON.stringify(F(s, H, D2, D2, ji))); return KM(R(s, H, D2, D2)); };
  assert.deepEqual([e({}), e({ kara: D }), e({ kara: '' }), e({ kara: D2 }), e({ moto: '1' }), e({ kara: D })], [[D2, '97356'], [D, ''], ['', ''], [D2, '97356'], [D2, '1'], [D, '1']]);
});
t('手順を乱して歩く：2つの画面・日またぎ・時計を戻す／進める・読めない会計', () => {
  let x = 7; const rnd = (k) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >>> 12) % k; }, HI = Array.from({ length: 12 }, (_, i) => `2027-03-${10 + i}`); const kazu = { utsu: 0, betsu: 0, shimeta: 0, dame: 0 };
  for (let w = 0; w < 1000; w++) {
    let st = base(), ima = 3, id = 0; const G = [{ H: null, b: null, f: '' }, { H: null, b: null, f: '' }];
    for (let k = 0; k < 24; k++) {
      const g = G[rnd(2)], nani = rnd(9), today = HI[ima];
      if (nani === 0) st = URI(st, 'u' + ++id, 100, today); else if (nani === 1) ima = Math.min(ima + 1 + rnd(3), 11); else if (nani === 2) ima = Math.max(ima - 1, 0); else if (nani === 3) g.b = null; else if (nani === 4) g.b = HI[rnd(2) ? rnd(12) : Math.max(0, ima - rnd(3))];
      else if (nani === 5) { const v = shimeYomu(st).findLast((r) => !r.torikeshi); if (v) st = YAME(st, v.id, today); }
      const kowa = rnd(12) === 0 ? { ...st, sales: [{}] } : st, T = HI[ima], m = M(kowa, g.b, g.H, T), l = shimeYomu(st), mae = l.findLast((r) => !r.torikeshi); kazu[m.nani]++;
      assert.deepEqual(m.nani === 'dame' ? [m.nani, m.msg, m.H] : michi(kowa, m.hi, m.H, T).nani, m.nani === 'dame' ? ['dame', '読めない会計があります。', m.H] : m.nani); // もう一度見ても同じ＝回らない
      if (g.H && !m.H) assert.ok(m.bun || m.nani === 'dame' || m.nani === 'shimeta' || l.some((r) => r.id === g.H.id), '黙って消えた');
      if (m.H) assert.deepEqual([m.H, m.H.ji.kazoe], [g.H, 'na' + m.H.hi]);
      if (m.nani !== 'dame') g.b = m.hi; g.H = m.H;
      if (m.nani === 'betsu') { assert.notEqual(m.H.hi, m.hi); if (rnd(2)) { g.H = null; assert.deepEqual([michi(st, m.hi, null, T).nani, michi(st, m.hi, null, T).hi], ['utsu', m.hi]); } else assert.equal(michi(st, m.modoru, m.H, T).nani, 'utsu'); }
      if (m.nani !== 'utsu') continue;
      assert.ok(m.hi <= T && (!mae || m.hi > mae.date) && (!m.H || m.H.hi === m.hi)); const r = R(st, m.H, m.hi, T); assert.equal(r.ran.kazoe, m.H ? 'na' + m.hi : ''); assert.ok(mae ? r.ran.kara === null : r.ran.kara <= m.hi);
      if (nani === 6) g.H = F(st, m.H, m.hi, T, { kazoe: 'na' + m.hi }, 'h' + ++id);
      if (nani === 7) { const h = m.H ?? F(st, null, m.hi, T, {}, 'h' + ++id), q = R(st, h, m.hi, T).ran, tori = shimeKazu(st, l.length, { date: m.hi, kara: q.kara }).tori; st = SM(st, h.id, { date: m.hi, today: T, kara: q.kara, moto: mae ? null : suji(q.moto) ?? 0, sumi: tori.length ? 0 : null, kazoe: 500, asu: 500 }); g.H = null; assert.equal(michi(st, m.hi, null, T).nani, 'shimeta'); }
    }
  }
  for (const [k, v] of Object.entries(kazu)) assert.ok(v >= 50, `${k} が ${v} 回しか出ていない`);
});
const CS = (st, id) => st.sales.find((v) => v.id === id), URU = () => URI(TSU(URI(base(), 'u1', 44000), 't1', 2144), 'u2', 5500), URUS = (kazoe = 97356) => SM(URU(), 's1', { kara: D, moto: 50000, kazoe, asu: 50000 });
const HEN = (st, today, kata) => run(st, 'henkinSuru', { id: 'u2', kazu: henkinKazu(CS(st, 'u2')), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 5500 }], kata, tanmatsu: true, shown: 5500, today, now: 700 });
const MODO = (st) => { const m = yameHajime(st, 'u2', { kazu: henkinKazu(CS(st, 'u2')), nao: 0 }); assert.ok(m.ok, m.msg); return run(st, 'henkinYame', { ...yameOsu(m.m, { hito: 'a', tan: true, itsu: 'ima' }), today: D2, now: 660 }); };
// 打った字 → 数。現金の行は、いつも足して「あるはずの額」になる
const KZ = (st, hi, ji) => { const mae = JSON.stringify(st), H = F(st, null, hi, hi, ji), v = utsuKazu(st, H, hi, hi); assert.ok(v.ok && v.k.ok, v.msg ?? v.k?.msg); assert.equal(JSON.stringify(st), mae); if (v.k.aru !== null) assert.equal(genkinGyo(v.k).reduce((a, g) => a + g.yen, 0), v.k.aru); return v; };
const G = (v) => genkinGyo(v.k).map((g) => [g.na, g.yen]), OSU = (st, v) => apply(st, 'shimeru', { ...v.u, id: 'zz', hitoId: 'a', hitoko: '', today: v.u.date, now: 1100, mita: v.k });
t('数1：97,356・ぴったり・銀行へ 47,356。明日のお釣りは開けた時の額に連れて動く', () => {
  const s = URU(), v = KZ(s, D, { moto: '50000', kazoe: '¥97,356' }); assert.deepEqual([v.k.aru, v.k.sa, v.k.asu, v.k.gin, v.r.ran.asu], [97356, 0, 50000, 47356, '50000']);
  assert.deepEqual(G(v), [['開けた時のお釣り', 50000], ['現金の売上', 49500], ['使ったお金', -2144]]); assert.ok(OSU(s, v).ok);
  assert.equal(KZ(s, D, { moto: '30000' }).k.asu, 30000); assert.equal(KZ(s, D, { moto: '50000', kazoe: '96,076' }).k.sa, -1280); assert.equal(KZ(s, D, { moto: '50000', kazoe: '47856' }).k.gin, -2144);
  const k = KZ(base(), D, {}); assert.deepEqual([k.k.aru, G(k)], [null, [['開けた時のお釣り', null], ['現金の売上', 0], ['使ったお金', 0]]]); assert.ok(G(k).every(([, y]) => !Object.is(y, -0)));
});
t('数2：取り消した後の、もう動かしたお金（出した・足した・まだ・片方だけ）', () => {
  const s = HEN(YAME(URUS(), 's1'), D2, 'genkin'), q = (ji) => KZ(s, D2, { moto: '50000', kazoe: '44500', ...ji }), a = q({ kata: 'dashita', sumi: '47,356' });
  assert.deepEqual([a.u.sumi, a.k.aru, a.k.sa, G(a)], [47356, 44500, 0, [['開けた時のお釣り', 50000], ['現金の売上', 49500], ['返したお金', -5500], ['使ったお金', -2144], ['もうレジから出した額', -47356]]]); assert.ok(OSU(s, a).ok);
  const b = q({ sumi: '9', ...kataOsu('mada') }); assert.deepEqual([b.r.ran.sumi, b.u.sumi, b.k.aru, G(b).length], ['', 0, 91856, 4]); const c = q({ ...kataOsu('tashita'), sumi: '1000' }); assert.deepEqual([c.u.sumi, c.k.aru, G(c)[4]], [-1000, 92856, ['もうレジに足した額', 1000]]);
  for (const ji of [{}, { kata: 'dashita' }, { sumi: '47356' }, { kata: '', sumi: '1' }]) { const v = q(ji), o = OSU(s, v); assert.deepEqual([v.u.sumi, v.k.aru, o.f], [null, null, 'sumi']); } const x = q({ kata: 'tashita', sumi: 'abc' }); assert.deepEqual([x.u.sumi, x.k.aru, OSU(s, x).f], ['x', null, 'sumi']);
  const n = KZ(URU(), D, { moto: '50000', kata: 'dashita', sumi: '47356' }); assert.deepEqual([n.u.sumi, n.k.aru], [null, 97356]); // 取り消した締めが無い回は渡さない
});
t('数3：前の回の返金が戻った回は「戻ったお金」', () => { const s = MODO(SM(HEN(URU(), D, 'genkin'), 's1', { kara: D, moto: 50000, kazoe: 91856, asu: 50000 })), v = KZ(s, D2, { kazoe: '55500' }); assert.deepEqual([v.u.kara, v.u.moto, v.k.aru, v.k.sa, G(v)], [null, null, 55500, 0, [['開けた時のお釣り', 50000], ['現金の売上', 0], ['戻ったお金', 5500], ['使ったお金', 0]]]); });
t('数4：足した・抜いたお金の行と符号', () => { let s = URU(); for (const [id, kind, yen] of [['t2', 'ireru', 3000], ['t3', 'dasu', 700]]) s = run(s, 'tsukaiIre', { id, kind, date: D, na: '両替', mise: '', ritsu: null, yen, today: D, now: 700 }); const v = KZ(s, D, { moto: '50000' }); assert.deepEqual([v.k.aru, G(v).slice(2)], [99656, [['使ったお金', -2144], ['足したお金', 3000], ['抜いたお金', -700]]]); });
t('数5：端末の合計は、どの − でも負。印が無ければ正・読めない字は断る', () => {
  const s = HEN(SM(URI(TSU(URI(base(), 'u1', 44000), 't1', 2144), 'u2', 5500, D, 'card'), 's1', { kara: D, moto: 50000, kazoe: 91856, asu: 50000 }), D2, 'card'), q = (ji) => KZ(s, D2, { kazoe: '50000', ...ji });
  for (const x of ['-5500', '−5,500', '▲5500', '△5500', '-5500', '¥-5,500', '-¥5500']) { assert.deepEqual(tanJi('card', x), { card: '5500', cardFu: true }); const v = q(tanJi('card', x)); assert.deepEqual([v.u.tan.card, v.k.tanSa.card], [-5500, 0]); }
  assert.deepEqual(tanJi('qr', '5,500'), { qr: '5500' }); assert.deepEqual([q({ card: '5500' }).k.tanSa.card, q({ card: '5500', cardFu: true }).k.tanSa.card, q({ qr: '5500', qrFu: true }).k.tanSa.qr], [11000, 0, -5500]);
  assert.deepEqual([q(tanJi('card', '-')).u.tan, q({ card: '0', cardFu: true }).u.tan], [{ card: null, qr: null }, { card: 0, qr: null }]); assert.ok(OSU(s, q({})).ok);
  for (const x of ['abc', '-abc', '12345678', '5-5']) { const v = q(tanJi('card', x)), o = OSU(s, v); assert.deepEqual([v.u.tan.card, Number.isInteger(v.k.tanSa.card), o.ok, o.f], ['x', false, false, 'tan']); }
});
t('数6：お釣り・数えた額・明日の読めない字は「—」で断る。空とは分ける', () => {
  const s = URU(), OKJ = { moto: '50000', kazoe: '97356', asu: '50000' }; assert.ok(OSU(s, KZ(s, D, OKJ)).ok);
  for (const [f, dame] of [['moto', 'aru'], ['kazoe', 'sa'], ['asu', 'gin']]) for (const [x, u] of [['abc', 'x'], ['12345678', 'x'], ['', null]]) { const v = KZ(s, D, { ...OKJ, [f]: x }); assert.deepEqual([v.u[f], v.k[dame], OSU(s, v).f], [u, null, f]); }
  assert.equal(utsuKazu(s, F(s, null, D, D, { ...OKJ, kara: D2 }), D, D).k.f, 'kara'); const w = structuredClone(s); w.sales[0].pays = null; assert.deepEqual([utsuKazu(w, null, D, D).ok, utsuKazu(w, null, D, D).msg], [false, '読めない会計があります。']);
});
t('渡す物：13個ちょうど。そのまま締まり、人・ひとこと・時刻が残る', () => {
  const s = URU(), H = F(s, null, D, D, { moto: '50000', kazoe: '97356', hito: 'a', hitoko: '雨' }, 'h9'), a = wataseru(H, utsuKazu(s, H, D, D), D, 1290);
  assert.deepEqual(Object.keys(a).sort(), ['asu', 'date', 'hitoId', 'hitoko', 'id', 'kara', 'kazoe', 'mita', 'moto', 'now', 'sumi', 'tan', 'today']);
  const r = apply(s, 'shimeru', a); assert.ok(r.ok, r.msg); const v = r.state.shime.at(-1);
  assert.deepEqual([v.id, v.date, v.kara, v.moto, v.kazoe, v.asu, v.aru ?? 97356, v.hitoId, v.hitoName, v.hitoko, v.iretaDate, v.iretaTime], ['h9', D, D, 50000, 97356, 50000, 97356, 'a', '青木', '雨', D, 1290]);
  assert.equal(apply(r.state, 'shimeru', a).state.shime.length, 1);
  const H0 = F(s, null, D, D, {}); assert.equal(apply(s, 'shimeru', wataseru(H0, utsuKazu(s, H0, D, D), D, 1290)).f, 'moto');
});
t('出し入れを足しても、締める日と数え始めた日は動かない（定め＝docs/regi-4c2n.md）', () => {
  const NAI = (d) => `${d}までの分は数えていません。入れる時は、数え始めた日を変えてください。`, IRE = (st, id, yen, date, today, now) => run(st, 'tsukaiIre', { id, kind: 'tsukau', date, na: '洗剤', mise: '', shurui: 'kai', ritsu: 10, yen, today, now });
  // 番地 ban で開いた時の [締める日・数え始めた日・現金の売上・使った・あるはずの額・知らせ]
  const MI = (st, today, ban = null) => { const m = M(st, ban, null, today); assert.equal(m.nani, 'utsu'); const r = R(st, null, m.hi, today), k = shimeKazu(st, st.shime.length, { date: m.hi, kara: r.ran.kara, moto: r.ran.kara === null ? null : 50000, sumi: null, kazoe: null, asu: null }); assert.ok(k.ok, k.msg); return [m.hi, r.ran.kara, k.genkin.iri, k.genkin.tsu, k.aru, r.bun]; };
  const u = URI(base(), 'u1', 49500), U1 = [D, 49500, 1280, 98220, ''];
  for (const date of [D, D2, '2027-02-20']) { const s = IRE(u, 'k1', 1280, date, D2, 10); assert.deepEqual([MI(s, D2), MI(s, D2, D2)], [[D, ...U1], [D2, ...U1]]); }
  assert.deepEqual(MI(IRE(IRE(base(), 'k1', 1280, D, D, 700), 'k2', 864, D, D2, 10), D2), [D, D, 0, 2144, 47856, '']);
  assert.deepEqual(MI(IRE(base(), 'k1', 1280, '2027-02-20', D, 700), D), [D, D, 0, 1280, 48720, '']);
  assert.deepEqual(MI(URI(TSU(base(), 'k1', 500, '2027-03-10'), 'u1', 49500), D), [D, D, 49500, 0, 99500, NAI('3月10日')]);
  assert.deepEqual(MI(URI(URI(base(), 'u0', 1000, D0), 'u1', 49500), D), [D, D, 49500, 0, 99500, NAI('3月13日')]);
  const s = SM(URI(base(), 'u0', 1000, D0), 's0', { date: D0, kara: D0, moto: 50000, kazoe: 51000, asu: 50000 }), v = IRE(URI(s, 'u1', 49500), 'k1', 1280, D2, D2, 900);
  assert.deepEqual([MI(v, D2), MI(v, D2, D2)], [[D, null, 49500, 1280, 98220, ''], [D2, null, 49500, 1280, 98220, '']]);
  const h = run(u, 'henkinSuru', { id: 'u1', kazu: henkinKazu(u.sales[0]), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 500 }], kata: 'genkin', shown: 500, today: D2, now: 700 }); assert.equal(M(h, null, null, D2).hi, D2);
  assert.equal(M(TSU(base(), 'k1', 500, D20), null, null, D2).hi, D2);
  const y = run(IRE(TSU(base(), 'k1', 1280), 'k2', 864, D2, D2, 10), 'tsukaiYame', { id: 'k1', today: D2, now: 20 }); assert.deepEqual(MI(y, D2), [D2, D2, 0, 864, 49136, '']);
  assert.equal(mi(TSU(URI(base(), 'u1', 49500), 'k1', 500, '2027-03-10'), '2027-03-10', null, D)[1], '2027-03-10'); // 範囲の初めは出し入れの日も入れる
});
t('締めた日の番 shimeBan（docs/regi-4c3a.md）：生きた締めの番だけ。取り消した物は飛ばす・番0も在る・無い日は付けない', () => {
  const B = (st, ban, today = D) => { const m = michi(st, ban, null, today); return [m.nani, m.hi, m.shimeBan, 'shimeBan' in m]; };
  const a = SM(URI(base(), 'u1', 1000), 's0', { kara: D, moto: 0, kazoe: 1000, asu: 0 }); assert.deepEqual([B(a, D), B(a, null), B(a, D0)], [['shimeta', D, 0, true], ['shimeta', D, 0, true], ['shimeta', D0, undefined, false]]);
  const y = SM(YAME(a, 's0', D), 's1', { kara: D, moto: 0, sumi: 0, kazoe: 1000, asu: 0 }); assert.deepEqual([B(y, D), B(y, null)], [['shimeta', D, 1, true], ['shimeta', D, 1, true]]);
});

// ── 取り消した日を打ち直す（docs/regi-4c3b1.md の期待値） ──
const KS = () => URI(URI(URI(base(), 'k1', 44000), 'k2', 5500), 'k3', 3300, D, 'card'), KT = () => TSU(KS(), 't1', 2144);
// その日を締めて取り消す。o に ikasu を入れると生きたまま
const TORI = (st, id, o = {}) => { const { ikasu, hitoko = '雨', ...w } = o, mae = st.shime.some((r) => !r.torikeshi), u = { date: D, kara: mae ? null : D, moto: mae ? null : 50000, sumi: null, kazoe: 98856, asu: 50000, tan: { card: 3000, qr: null }, ...w };
  const z = run(st, 'shimeru', { ...u, id, hitoId: 'a', hitoko, today: D2, now: 600, mita: shimeKazu(st, st.shime.length, u) }); return ikasu ? z : YAME(z, id); };
const KARA = { kazoe: '', sumi: '', kata: '', card: '', cardFu: false, qr: '', qrFu: false, hito: '' };
t('打ち直し1・2・3：ひとことだけ入る・端末と数えた額は空・触った欄が勝つ・日が違えば空', () => {
  const s = TORI(KT(), 's1'), K = utsuKazu(s, null, D, D2);
  assert.deepEqual(K.r.ran, { ...KARA, hitoko: '雨', asu: '50000', kara: D, moto: '50000' });
  assert.deepEqual([K.u.tan, K.k.tan, K.k.tanSa, K.u.kazoe], [{ card: null, qr: null }, { card: null, qr: null }, { card: null, qr: null }, null]);
  for (const j of ['', '晴']) assert.equal(R(s, F(s, null, D, D2, { hitoko: j }), D, D2).ran.hitoko, j);
  assert.deepEqual(F(s, null, D, D2, { kazoe: '1' }).ji, { kazoe: '1' }); // 触っていない欄は下書きに入れない
  const b = R(s, null, D2, D2).ran; assert.deepEqual([b.hitoko, b.asu], ['', '50000']);
});
t('打ち直し4・5：2回取り消したら後の物・前の締めが生きていても入る', () => {
  const a = TORI(KT(), 's1'), b = TORI(a, 's2', { sumi: 0, hitoko: '雪' }); assert.equal(R(b, null, D, D2).ran.hitoko, '雪');
  const c = TORI(URI(KT(), 'k0', 1000, D0), 's0', { date: D0, kara: D0, kazoe: 51000, ikasu: true, hitoko: '前' }), d = TORI(c, 's1'); assert.equal(d.shime[1].kara, null);
  const r = R(d, null, D, D2).ran; assert.deepEqual([r.hitoko, r.asu, r.card, r.kara], ['雨', '50000', '', null]);
  const e = TORI(d, 's2', { sumi: 0, ikasu: true, hitoko: '' }), f = R(e, null, D2, D2).ran; assert.deepEqual([f.hitoko, f.asu], ['', '50000']);
});
t('打ち直し6：明日のお釣りが違ったら空＝そのままでは締められない。打てば締まる', () => {
  const s = TORI(KT(), 's1', { asu: 30000 }), SH = (H) => apply(s, 'shimeru', wataseru(H, utsuKazu(s, H, D, D2), D2, 700)), ji = { kata: 'mada', kazoe: '98856', hito: 'a' }, H = F(s, null, D, D2, ji);
  assert.equal(R(s, null, D, D2).ran.asu, ''); assert.deepEqual([SH(H).ok, SH(H).f], [false, 'asu']);
  const g = SH(F(s, H, D, D2, { asu: '30000' })); assert.ok(g.ok, g.msg); assert.equal(g.state.shime[1].asu, 30000);
  // 前の締めが生きている時は、その明日のお釣りと比べる
  const c = TORI(URI(KT(), 'k0', 1000, D0), 's0', { date: D0, kara: D0, kazoe: 51000, asu: 40000, ikasu: true });
  assert.deepEqual([R(TORI(c, 's1'), null, D, D2).ran.asu, R(TORI(c, 's1', { asu: 40000 }), null, D, D2).ran.asu], ['', '40000']);
});
t('打ち直し7：取り消した後に前の日を締めたら、前の回の物は使わない', () => {
  const a = TORI(URI(KT(), 'k0', 1000, D0), 's1', { kara: D, asu: 30000 }), b = TORI(a, 's0', { date: D0, kara: D0, kazoe: 51000, asu: 20000, sumi: 0, ikasu: true });
  const r = R(b, null, D, D2).ran; assert.deepEqual([r.hitoko, r.asu], ['', '20000']);
});
t('打ち直し8・9：青木が締め直す数・数え始めた日を替えたら明日も空', () => {
  const s = TORI(KT(), 's1'), H = F(s, null, D, D2, { kata: 'mada', kazoe: '98856', card: '3000', hito: 'a' }), g = apply(s, 'shimeru', wataseru(H, utsuKazu(s, H, D, D2), D2, 700));
  assert.ok(g.ok, g.msg); const v = g.state.shime[1];
  assert.deepEqual([v.hitoko, v.utsushi.aru, v.utsushi.sa, v.utsushi.tanSa.card, v.utsushi.gin, v.tan.card], ['雨', 97356, 1500, -300, 48856, 3000]);
  const r = R(s, F(s, null, D, D2, { kara: D0 }), D, D2).ran; assert.deepEqual([r.moto, r.asu, r.hitoko], ['', '', '雨']);
});
t('打ち直し10・11・12：明日のお釣りは、別の日を開いても、一番後の取り消した締めと比べる', () => {
  const E = (st, hi) => { const r = R(st, null, hi, D2).ran; return [r.moto, r.asu, r.hitoko]; };
  assert.deepEqual(E(TORI(base(), 's1', { kazoe: 50000, asu: 30000, tan: { card: null, qr: null } }), D2), ['50000', '', '']);
  assert.deepEqual(E(TORI(KT(), 's1', { asu: 30000 }), D2), ['50000', '', '']);
  const a = TORI(KT(), 's1', { ikasu: true }), b = YAME(TORI(a, 's2', { date: D2, kazoe: 50000, asu: 30000, hitoko: '雪' }), 's1');
  assert.deepEqual([E(b, D), E(b, D2)], [['50000', '', '雨'], ['50000', '', '雪']]);
});
t('‹ › の行き先（docs/regi-4c3c.md 1〜10・手書き）', () => {
  let s = SM(URI(base(), 'u0', 1000, D0), 's1', { date: D0, kara: D0, moto: 50000, kazoe: 51000, asu: 50000 }); s = SM(URI(URI(s, 'u1', 2000, D), 'u2', 3000, D2), 's2', { date: D2, kazoe: 55000, asu: 50000 });
  s = YAME(SM(s, 's3', { date: D3, kazoe: 50000, asu: 50000 }), 's3', D3); const Y = (st, hi, h = null, today = D20) => { const m = JSON.stringify([st, h]), r = tonari(st, hi, h, today); assert.equal(JSON.stringify([st, h]), m); return r; }, D17 = '2027-03-17', D18 = '2027-03-18';
  assert.deepEqual([D3, D2, D, D0, '2027-03-10'].map((v) => Y(s, v)), [[D2, D17], [D0, D3], [D0, D2], ['', D2], ['', D0]]);
  assert.deepEqual(Y(s, D2, null, D2), [D0, '']); const H = F(s, null, D17, D20, { kazoe: '777' }); assert.deepEqual([Y(s, D2, H), Y(s, D17, H)], [[D0, D3], [D3, D18]]);
  const u = structuredClone(s), w = structuredClone(s); u.sales[0].pays = null; w.shime = [{}]; assert.deepEqual([Y(u, D2), Y(w, D2)], [[D0, ''], ['', '']]);
  const k = URI(URI(base(), 'u1', 2000, D), 'u2', 3000, D2); assert.deepEqual([Y(k, D, null, D2), Y(k, D2, null, D2)], [['', D2], [D, '']]);
});
// 気づかせる札（定め＝docs/regi-4c4b.md・頭の数字は docs/regi-4c4b-shiken.md の番号）
const FU = (st, hi, oboe = []) => { const k = shimeKazu(st, st.shime.length, { date: hi, kara: null, moto: null, sumi: null, kazoe: null, asu: null }); assert.ok(k.ok, k.msg); const mae = JSON.stringify([st, k]), f = fudaKazu(st, k, hi, new Set(oboe)); assert.equal(JSON.stringify([st, k]), mae); return f; };
const IRE = (st, id, kind, yen, date, today = D2, na = '電球') => run(st, 'tsukaiIre', { id, kind, date, na, mise: '', shurui: 'kai', ritsu: kind === 'tsukau' ? 10 : null, yen, today, now: 700 });
const JI = (f) => f.fuda.map((v) => [v.atama, v.bun]);
const YOYAKU = (yen, kata, custName = '') => { const s = structuredClone(URI(AS(), 'u9', yen, D2, kata)); Object.assign(s.sales.at(-1), { bookingId: 'b1', custName }); s.bookings.push({ id: 'b1', date: D }); return s; };
t('札：出し入れ（1・4・5・6・11・13）', () => {
  assert.deepEqual(FU(AS(), D2), { fuda: [], hoka: 0 });
  assert.deepEqual(FU(IRE(AS(), 't2', 'tsukau', 3000, D), D2), { hoka: 0, fuda: [{ kagi: 'mae・tsu・t2・s1', shimeKai: [1, 1], kata: 'mae', nani: 'tsu', id: 't2', saki: 0, d: '3月14日', smn: 1, atama: '使った　電球　¥3,000（3月14日）', bun: '3月14日の日締めで数えた時に、もうレジから出ていたお金ですか。' }] });
  assert.deepEqual(JI(FU(IRE(AS(), 't2', 'ireru', 3000, D, D2, '<b>"'), D2)), [['足した　<b>"　¥3,000（3月14日）', '3月14日の日締めで数えた時に、もうレジに入っていたお金ですか。']]);
  assert.deepEqual(JI(FU(IRE(AS(), 't2', 'dasu', 3000, D), D2)), [['抜いた　電球　¥3,000（3月14日）', '3月14日の日締めで数えた時に、もうレジから出ていたお金ですか。']]);
  const g = IRE(AS(), 't2', 'dasu', 47356, D), G = ['レジから抜いた　電球　¥47,356', '日締めの銀行に入れる額と同じ額です。日締めで数えた分なら、取り消してください。'];
  assert.deepEqual([JI(FU(g, D2)), FU(g, D2).fuda[0].smn, FU(g, D2).fuda[0].shimeKai], [[G], 1, [1, 1]]);
  assert.deepEqual(FU(g, D2, ['niju・t2']).fuda.map((v) => v.kagi), ['mae・tsu・t2・s1']); assert.deepEqual(FU(g, D2, ['niju・t2', 'mae・tsu・t2・s1']).fuda, []);
  const a = IRE(SM(A(), 's1', { kara: D, moto: 50000, kazoe: 40000, asu: 50000 }), 't2', 'ireru', 10000, D2);
  assert.deepEqual(JI(FU(a, D2)), [['レジに足した　電球　¥10,000', '日締めのレジに足す額と同じ額です。日締めで数えた分なら、取り消してください。']]);
});
t('札：会計（2・12・14）と枚数（7）', () => {
  assert.deepEqual(JI(FU(YOYAKU(5500, 'genkin', '山田 花子'), D2)), [['会計　山田 花子 様　現金 ¥5,500（3月14日の予約）', '3月14日の日締めで数えた時に、もうレジに入っていたお金ですか。']]);
  assert.deepEqual(JI(FU(YOYAKU(5500, 'card'), D2)), [['会計　カード ¥5,500（3月14日の予約）', '3月14日の日締めで数えた時に、もう済んでいた会計ですか。']]);
  const y = YOYAKU(5500, 'genkin'), k = shimeKazu(y, 1, { date: D2, kara: null, moto: null, sumi: null, kazoe: null, asu: null }), P = (o) => { const s = structuredClone(y); Object.assign(s.sales.at(-1), o); return fudaKazu(s, k, D2, new Set()).fuda.map((v) => v.atama); };
  assert.deepEqual(P({ pays: { genkin: 1500, card: 3000, qr: 1000, point: 0 } }), ['会計　現金 ¥1,500・カード ¥3,000・QR ¥1,000（3月14日の予約）']);
  assert.deepEqual([P({ pays: { genkin: 0, card: 0, qr: 0, point: 5500 } }), P({ henkin: [{}] }), P({ henkin: [{ torikeshi: {} }] }), P({ henkin: [] }).length], [[], [], [], 1]);
  let m = IRE(AS(), 'n1', 'dasu', 47356, D); for (const i of [1, 2, 3, 4]) m = IRE(m, 'm' + i, 'tsukau', 100 * i, D);
  const v = (f) => [f.fuda.map((x) => x.kagi.split('・').at(x.kata === 'niju' ? 1 : 2)), f.hoka];
  assert.deepEqual([v(FU(m, D2)), v(FU(m, D2, ['niju・n1'])), v(FU(m, D2, ['niju・n1', 'mae・tsu・n1・s1'])), v(FU(m, D2, ['niju・n1', 'mae・tsu・n1・s1', 'mae・tsu・m1・s1']))], [[['n1', 'm1', 'm2'], 2], [['n1', 'm1', 'm2'], 2], [['m1', 'm2', 'm3'], 1], [['m2', 'm3', 'm4'], 0]]);
  const O = '2026-12-31', N = '2027-01-01', q = IRE(SM(URI(base(), 'u1', 5500, O), 's1', { date: O, kara: O, moto: 50000, kazoe: 55500, asu: 50000 }), 't2', 'tsukau', 300, O, N);
  assert.deepEqual([JI(FU(q, N)), FU(q, N).fuda[0].d], [[['使った　電球　¥300（2026年12月31日）', '2026年12月31日の日締めで数えた時に、もうレジから出ていたお金ですか。']], '2026年12月31日']);
});
// 「お金の動き」の窓の写し（docs/regi-4c4c2.md・番号は docs/regi-4c4c-shiken.md）
const TSU2 = (st, id, o) => run(st, 'tsukaiIre', { id, kind: 'tsukau', date: D, na: '洗剤', mise: '', shurui: 'kai', ritsu: 10, yen: 1280, today: D2, now: 700, ...o }), URP = (st, id, pays, today) => { const yen = Object.values(pays).reduce((v, w) => v + w, 0); return run(st, 'finishSale', { id, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: '指名料', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays, azukari: pays.genkin || null, shown: yen, today, now: 860 }); }, GYO = (m) => m.l.map((g) => g.atama + '｜' + g.kane), SAKI = (m) => m.saki.map((v) => v.kai + v.d);
t('窓の写し：打ち忘れた物を後の日に入れた行（1）', () => {
  const a = TSU2(SM(URI(base(), 'u1', 44000), 's0', { kara: D, moto: 50000, kazoe: 94000, asu: 50000 }), 't'), m = madoHajime(a, 1, null, D2);
  assert.deepEqual(m, { ok: true, l: [{ nani: 'tsu', id: 't', ban: undefined, smn: 1, atama: '3月14日（3月15日に入れた）　使った　洗剤', kane: '現金 −¥1,280', chui: '' }], saki: [{ kai: 0, d: '3月14日' }], shimeKai: [1, 1], ima: 1, shime: null });
  const b = madoHajime(a, 0, D, D); assert.deepEqual([GYO(b), b.shime, b.ima], [['3月14日 15:00　会計｜現金 ¥44,000'], '3月14日', 1]);
  assert.deepEqual(GYO(madoHajime(TSU2(TSU2(base(), 'x', { date: D2, kind: 'ireru', ritsu: null, na: '両替', yen: 500 }), 'y', { date: D2, mise: 'サンプル店', yen: 300 }), 0, D, D2)), ['3月15日　使った　洗剤　サンプル店｜現金 −¥300', '3月15日　足した　両替｜現金 ¥500']);
});
t('窓の写し：名・払い方・ポイント（3・11）', () => {
  const a = URP(URP(base(), 'u1', { genkin: 2500, card: 3000, qr: 0, point: 500 }, D2), 'u2', { genkin: 0, card: 0, qr: 0, point: 700 }, D2); a.sales[0].custName = '田中';
  assert.deepEqual(GYO(madoHajime(a, 0, D2, D2)), ['3月15日 14:20　会計　田中 様｜現金 ¥2,500・カード ¥3,000']);
  a.sales[0].custName = ' '; assert.deepEqual(GYO(madoHajime(a, 0, D2, D2)), ['3月15日 14:20　会計｜現金 ¥2,500・カード ¥3,000']);
});
t('窓の写し：移す先は生きた締めだけ・新しい順・年またぎ（5・10）', () => {
  let a = SM(URI(base(), 'u1', 1000), 's0', { kara: D, moto: 50000, kazoe: 51000, asu: 50000 }); a = SM(URI(a, 'u2', 1000, D2), 's1', { date: D2, kazoe: 51000, asu: 50000 });
  const b = madoHajime(a, 2, null, D3); assert.deepEqual([SAKI(b), b.shimeKai], [['13月15日', '03月14日'], [2, 2]]);
  const c = madoHajime(URI(YAME(a, 's1'), 'u3', 700, D2), 2, null, D2); assert.deepEqual([SAKI(c), c.shimeKai, c.l.map((g) => [g.id, g.smn])], [['03月14日'], [2, 1], [['u3', 2], ['u2', 1]]]);
  assert.deepEqual(SAKI(madoHajime(a, 2, null, '2028-01-04')), ['12027年3月15日', '02027年3月14日']); assert.equal(madoHajime(a, 0, D, '2028-01-04').shime, '2027年3月14日');
  assert.equal(madoHajime(a, 3, null, D3).ok, false);
});
t('窓の写し：返金と戻りは別の行・注意（4・12）', () => {
  const u = SM(URI(base(), 'u2', 5500), 's0', { kara: D, moto: 50000, kazoe: 55500, asu: 50000 }), h = HEN(u, D2, 'genkin'), HC = '返金は別の行です。一緒に動いたお金なら、その行も移してください。', MC = '返金の戻りは別の行です。一緒に動いたお金なら、その行も移してください。', L = (m) => m.l.map((g) => [g.nani, g.ban, g.smn, g.kane, g.chui]);
  assert.deepEqual([L(madoHajime(u, 0, D, D)), L(madoHajime(h, 0, D, D)), L(madoHajime(h, 1, null, D2))], [[['uri', undefined, 0, '現金 ¥5,500', '']], [['uri', undefined, 0, '現金 ¥5,500', HC]], [['hen', 0, 1, '現金 −¥5,500', '']]]);
  const v = URP(base(), 'u2', { genkin: 2500, card: 2000, qr: 0, point: 1000 }, D), kae = (kata) => madoHajime(run(v, 'henkinSuru', { id: 'u2', kazu: henkinKazu(v.sales[0]), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen: 500 }], kata, tanmatsu: true, shown: 500, today: D, now: 900 }), 0, D, D).l.find((g) => g.nani === 'uri').chui;
  assert.deepEqual([kae('card'), kae('point')], [HC, '']);
  const m = MODO(SM(h, 's1', { date: D2, kazoe: 44500, asu: 44500 })), z = madoHajime(m, 2, null, D3); assert.deepEqual([L(z), z.l[0].atama], [[['mod', 0, 2, '現金 ¥5,500', '']], '3月15日 11:00　返金の戻り']);
  assert.deepEqual([L(madoHajime(m, 1, null, D2)), madoHajime(m, 0, D, D).l[0].chui], [[['hen', 0, 1, '現金 −¥5,500', MC]], HC]);
});
await (async () => { // 写しに印が無い時・回が読めない時は送らない（18）。送る値は写しだけ
  let P = null, okuri = [], S = TSU2(SM(URI(base(), 'u1', 1000), 's0', { kara: D, moto: 50000, kazoe: 51000, asu: 50000 }), 't'); globalThis.document = { querySelector: () => ({ scrollTop: 0, focus() {} }) };
  const x = { S: () => S, P: () => P, esc: String, btn: (j) => j, open: (p) => { P = p; }, shut: () => { P = null; }, draw() {}, toast() {}, tomeru() {}, yominaosu: () => true, hiraku: () => D2, run: async (o, a) => { okuri.push([o, a]); return { ok: true }; } }, { A } = makeUgoki(x);
  const oku = async (f) => { okuri = []; A.ugaku({ ban: '1', kara: '', na: 'お金の動き' }); A.ugera({ i: '0' }); f(P); await A.ugosu({ kai: '0' }); return [okuri, P?.err]; }, DAME = [[], '閉じて、開き直してください。'];
  const l = [await oku(() => {}), await oku((p) => { delete p.m.l[0].smn; }), await oku((p) => { p.m.shimeKai = 1; }), await oku(() => { S = structuredClone(S); S.tsukai[0].smn = 0; })];
  t('窓から口へ渡す値は写しだけ・写しが欠けたら送らない（17・18）', () => { const yoi = [[['kaiUtsusu', { nani: 'tsu', id: 't', ban: undefined, kai: 0, smn: 1, shimeKai: [1, 1] }]], undefined]; assert.deepEqual(l, [yoi, DAME, DAME, yoi]); });
})();
// 開店の準備で決めた最初のお釣り（docs/kaiten-b.md）
t('初めての日締めの、開けた時のお釣り', () => {
  const B = (v) => { const s = base(); if (v !== undefined) s.shop.tsuri = v; return s; }, r = (s, H, hi, today = hi) => { const { moto, asu, kara } = R(s, H, hi, today).ran; return [moto, asu, kara]; };
  assert.deepEqual(r(URI(B(50000), 'u', 3300), null, D), ['50000', '50000', D]); assert.deepEqual(r(B(0), null, D), ['0', '0', D]); assert.deepEqual(r(B(), null, D), ['', '', D]);
  for (const v of ['50000', -1, 10000000, 0.5, null]) assert.deepEqual(r(B(v), null, D), ['', '', D]);
  // 3日続けて会計して、3日目に初めて締める＝空。数え始めた日を1日目に直すと入る
  let s = B(50000); for (const [i, d] of [D, D2, D3].entries()) s = URI(s, 'v' + i, 1000, d);
  assert.deepEqual(r(s, null, D3), ['', '', D3]); let H = fureru(s, null, { id: 'z', hi: D3, today: D3 }, { kara: D }); assert.deepEqual(r(s, H, D3), ['50000', '50000', D]); H = fureru(s, H, { id: 'z', hi: D3, today: D3 }, { kara: D2 }); assert.deepEqual(r(s, H, D3), ['', '', D2]);
  // 打った字が先
  H = fureru(s, H, { id: 'z', hi: D3, today: D3 }, { kara: D, moto: '30000' }); assert.deepEqual(r(s, H, D3), ['30000', '30000', D]); H = fureru(s, H, { id: 'z', hi: D3, today: D3 }, { moto: '' }); assert.deepEqual(r(s, H, D3), ['', '', D]);
  // 締めた後は前の締め・取り消した後は取り消した締め（どちらも tsuri を見ない）
  const u = URI(B(50000), 'u', 3300), G = fureru(u, null, { id: 'w', hi: D, today: D }, { moto: '40000', kazoe: '43300', asu: '20000', hito: 'a' }), z = run(u, 'shimeru', wataseru(G, utsuKazu(u, G, D, D), D, 1200));
  assert.deepEqual(r(z, null, D2), [null, '20000', null]); const y = run(z, 'shimeYame', { id: 'w', hitoId: 'a', today: D, now: 1210 }); assert.deepEqual(r(y, null, D), ['40000', '', D]); { const q = fureru(y, null, { id: 'q', hi: D, today: D }, { kara: D0 }); assert.deepEqual(r(y, q, D), ['', '', D0]); }
});
if (n !== 37 || all !== 37) process.exitCode = 1;
console.log(`日締めの行き先と下書き ${n}/37`);
