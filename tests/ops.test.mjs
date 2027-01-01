import assert from 'node:assert/strict';
import { hanbun, nobasu, kariOf, hm, habaOf, konaiMae, motoOf, apply, busy, workOf, num, raku, kaneji, norm, rowOf, addDays, dow, md, isDate, resiOf } from '../js/ops.js';
import { sample } from '../js/sample.js';
let n = 0; const t = (name, f) => { try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.message); process.exitCode = 1; } };
const base = () => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }, { id: 'b', name: '佐伯', start: 600, end: 1200, offDow: [1] }],
  menus: [{ id: 'cut', name: 'カット', price: 5500, min: 60, waitAt: 0, waitLen: 0, line: true, desc: '' }, { id: 'cc', name: 'カット＋カラー', price: 13200, min: 120, waitAt: 60, waitLen: 30, line: true, desc: '' }], customers: [{ id: 'c1', name: '石川 美咲', yomi: 'いしかわ みさき', tel: '090-0000-2154' }], bookings: [], shifts: {}, sales: [] });
const W = '2027-03-17', T = '2027-03-01'; // 水・今日とみなす日
const bk = (o) => ({ id: 'k1', isNew: true, date: W, start: 840, len: 120, staffId: 'a', menuId: 'cc', custId: 'c1', src: 'TEL', ...o });
const run = (s, op, a) => { const r = apply(s, op, a); assert.ok(r.ok, r.msg); return r.state; };
const no = (s, op, a, re) => { const r = apply(s, op, a); assert.equal(r.ok, false); assert.match(r.msg, re); return r; };
t('日付', () => { assert.equal(dow(W), 3); assert.equal(addDays('2027-02-28', 1), '2027-03-01'); assert.equal(addDays('2027-12-31', 1), '2028-01-01'); assert.equal(md(W), '3月17日（水）'); assert.ok(!isDate('2027-02-30')); });
t('日付の確かめ', () => {
  for (const s of ['2027-02-28', '2028-02-29', '2000-02-29', '2027-12-31', '2027-04-30']) assert.equal(isDate(s), true, s);
  for (const s of ['2027-02-29', '2100-02-29', '2027-04-31', '2027-13-01', '2027-00-10', '2027-01-00', '2027-1-1', '2027-01-01 ', '2027-01-01\n', '２０２７-01-01', '', null, undefined, 20270101, ['2027-01-01']]) assert.equal(isDate(s), false, String(s));
  const moto = (s) => { const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; }, p = (v, k) => String(v).padStart(k, '0'); let kazu = 0; // 暦の正解＝Date
  for (const y of [0, 1900, 2000, 2026, 2027, 2028, 2100, 9999]) for (let m = 0; m <= 13; m++) for (let d = 0; d <= 32; d++) { const s = p(y, 4) + '-' + p(m, 2) + '-' + p(d, 2); assert.equal(isDate(s), moto(s), s); kazu++; }
  assert.equal(kazu, 3696);
});
t('数の読み', () => { assert.equal(num('１３，２００円'), 13200); assert.equal(num('¥5,500'), 5500); assert.equal(num(''), null); assert.equal(num('-5'), null); assert.equal(num('5.5'), null); assert.equal(num('abc'), null); assert.deepEqual(['20000', '¥20,000', '２００００', '05', '0', '', '999', '1000000'].map(kaneji), ['¥20,000', '¥20,000', '¥20,000', '¥5', '¥0', '', '¥999', '¥1,000,000']); assert.deepEqual(['¥20,000', 'あ', '-5', ''].map(raku), ['20000', 'あ', '-5', '']); });
t('検索の字と行', () => { assert.equal(norm('イシカワ ミサキ'), 'いしかわみさき'); assert.equal(rowOf('がとう'), 'か'); assert.equal(rowOf('イシ'), 'あ'); assert.equal(rowOf(''), 'ほか'); });
t('店の時間の外も、1回だけ訊いて入れる（定め＝docs/heiten-toi.md）', () => {
  const MISE = 'お店の時間（10:00〜20:00）からはみ出します。', KIN = (a, b) => `青木 の勤務（${a}:00〜${b}:00）`, D = 'からはみ出します。';
  const mise = (a, b) => { const s = base(); s.staff[0].start = a * 60; s.staff[0].end = b * 60; return s; }, f = (h, m = 0) => h * 60 + m;
  const kiku = (s, o, msg) => { const mae = JSON.stringify(s); for (const force of [undefined, false, [], [msg + ' '], msg]) { const r = no(s, 'saveBooking', bk({ ...o, force }), /./); assert.deepEqual([r.msg, r.canForce], [msg, true]); } assert.equal(JSON.stringify(s), mae); const r = apply(s, 'saveBooking', bk({ ...o, force: [msg] })); assert.ok(r.ok, r.msg); return r.state; };
  const toru = (s, o) => run(s, 'saveBooking', bk(o)), y = (a, b) => ({ start: a, len: b - a });
  const s21 = mise(10, 21), iri = kiku(s21, y(f(19, 30), f(20, 30)), MISE); toru(s21, y(f(19), f(20))); toru(s21, y(f(10), f(12))); // ちょうど開店・閉店は訊かない
  kiku(mise(9, 20), y(f(9, 30), f(10, 30)), MISE); kiku(mise(9, 21), y(f(9, 30), f(20, 30)), MISE);
  for (const [a, b, o, msg] of [[10, 21, y(f(20, 30), f(21, 30)), KIN(10, 21) + 'と、' + MISE], [10, 18, y(f(17, 30), f(19)), KIN(10, 18) + D], [10, 18, y(f(17, 30), f(20, 30)), KIN(10, 18) + 'と、' + MISE], [10, 20, y(f(19, 30), f(20, 30)), KIN(10, 20) + D], [10, 21, y(f(9, 30), f(20, 30)), KIN(10, 21) + 'と、' + MISE], [11, 21, y(f(10, 30), f(20, 30)), KIN(11, 21) + 'と、' + MISE], [11, 20, y(f(9, 30), f(11, 30)), KIN(11, 20) + 'と、' + MISE], [10, 20, y(f(9, 30), f(10, 30)), KIN(10, 20) + D], [11, 20, y(f(10, 30), f(11, 30)), KIN(11, 20) + D]]) kiku(mise(a, b), o, msg);
  kiku(s21, { kind: 'block', title: '掃除', menuId: null, custId: null, ...y(f(19, 30), f(20, 30)) }, MISE); // 予約でない時間の枠
  // 状態の戻しは訊かない・直す時は毎回訊く
  const modo = run(run(iri, 'setStatus', { id: 'k1', status: 'torikeshi' }), 'setStatus', { id: 'k1', status: 'yoyaku' }); assert.equal(modo.bookings[0].status, 'yoyaku'); kiku(modo, { isNew: false, memo: 'あ', ...y(f(19, 30), f(20, 30)) }, MISE);
  // 同じ電話と、店の時間は1つずつ
  const denwa = '同じ電話番号の 石川 美咲 様がいます。', q = (force) => apply(s21, 'saveBooking', bk({ ...y(f(19, 30), f(20, 30)), custId: undefined, newCust: { id: 'n1', name: '新井 涼', yomi: '', tel: '090-0000-2154', force }, force })); assert.deepEqual([q().msg, q([denwa]).msg, q([denwa, MISE]).ok], [denwa, MISE, true]);
  // 重なりと休みが先・店の時間を短くする保存は、残る予約を知らせる（定め＝docs/jikan-soto.md）
  no(iri, 'saveBooking', bk({ id: 'k2', ...y(f(19, 30), f(20, 30)) }), /重なります/); assert.equal(no(toru(s21, y(f(19), f(20))), 'saveShop', { ...s21.shop, close: f(19), today: T }, /^時間の外に残る予約が1件/).canForce, true);
});
t('待ちを抜いた手のふさがり', () => assert.deepEqual(busy(base(), { start: 840, len: 120, waitAt: 60, waitLen: 30 }), [[840, 900], [930, 960]]));
t('重なりは断る・隣り合わせは入る・待ちには入る', () => {
  let s = run(base(), 'saveBooking', bk());
  no(s, 'saveBooking', bk({ id: 'k2', start: 870, len: 60, menuId: 'cut' }), /重なります/);
  assert.ok(apply(s, 'saveBooking', bk({ id: 'k3', start: 900, len: 30, menuId: 'cut' })).ok);
  assert.ok(apply(s, 'saveBooking', bk({ id: 'k3', start: 960, len: 60, menuId: 'cut' })).ok);
  assert.ok(apply(s, 'saveBooking', bk({ id: 'k3', start: 780, len: 60, menuId: 'cut' })).ok);
  assert.ok(apply(s, 'saveBooking', bk({ id: 'k3', staffId: 'b' })).ok);
  s.shop.waitDouble = false; no(s, 'saveBooking', bk({ id: 'k3', start: 900, len: 30, menuId: 'cut' }), /重なります/);
});
t('名前はあとで＝空のままと同じ形', () => { const f = (mode) => run(base(), 'saveBooking', bk({ custId: null, newCust: null, q: '', mode })).bookings; assert.equal(JSON.stringify(f('ato')), JSON.stringify(f('find'))); assert.equal(f('ato').at(-1).custId, null); });
t('2度押しは1件', () => { let s = run(base(), 'saveBooking', bk()); s = run(s, 'saveBooking', bk()); assert.equal(s.bookings.length, 1); });
t('休み・定休日・はみ出し', () => {
  no(base(), 'saveBooking', bk({ date: '2027-03-16' }), /休み/); no(base(), 'saveBooking', bk({ date: '2027-03-15', staffId: 'b' }), /休み/);
  assert.ok(no(base(), 'saveBooking', bk({ start: 1140 }), /はみ出します/).canForce); assert.ok(apply(base(), 'saveBooking', bk({ start: 1140, force: true })).ok);
  no(base(), 'saveBooking', bk({ start: 1380, force: true }), /時間/);
});
t('値段を変えても入っている予約は前の値段', () => {
  let s = run(base(), 'saveBooking', bk()); s = run(s, 'saveMenu', { ...s.menus[1], price: '15000' });
  s = run(s, 'saveBooking', { ...bk({ isNew: false, start: 870 }) }); assert.equal(s.bookings[0].price, 13200); assert.equal(s.bookings[0].start, 870);
  s = run(s, 'delMenu', { id: 'cc' }); s = run(s, 'saveBooking', bk({ isNew: false })); assert.equal(s.bookings[0].menuName, 'カット＋カラー');
  s = run(s, 'saveBooking', bk({ isNew: false, menuId: 'cut', len: 60 })); assert.equal(s.bookings[0].price, 5500);
});
t('取り消しは枠を空け、戻す時に重なりを見る', () => {
  let s = run(base(), 'saveBooking', bk()); s = run(s, 'setStatus', { id: 'k1', status: 'torikeshi' }); s = run(s, 'saveBooking', bk({ id: 'k2' }));
  no(s, 'setStatus', { id: 'k1', status: 'yoyaku' }, /重なります/); s = run(s, 'setStatus', { id: 'k2', status: 'konai' }); run(s, 'setStatus', { id: 'k1', status: 'yoyaku' });
  const u = apply(s, 'saveBooking', bk({ isNew: false, status: 'yoyaku', start: 600 })); assert.equal(u.state.bookings[0].status, 'yoyaku'); assert.equal(u.state.bookings[0].start, 600);
});
t('新しいお客さまと予約は一緒に入るか、どちらも入らない', () => {
  const nc = { id: 'n1', name: '新井 涼', yomi: 'あらい りょう', tel: '09000009999' };
  const s = run(base(), 'saveBooking', bk({ newCust: nc })); assert.equal(s.customers.length, 2); assert.equal(s.bookings[0].custId, 'n1');
  const r = apply(base(), 'saveBooking', bk({ newCust: nc, date: '2027-03-16' })); assert.equal(r.ok, false); assert.equal(r.state, undefined);
  assert.equal(no(base(), 'saveBooking', bk({ newCust: { ...nc, tel: '０９０００００２１５４' } }), /同じ電話/).sameId, 'c1');
});
t('断りが2つ在る時は、認めた文の断りだけ通す', () => {
  const D = '同じ電話番号の 石川 美咲 様がいます。', H = '青木 の勤務（10:00〜20:00）からはみ出します。', nc = { id: 'n1', name: '新井 涼', yomi: '', tel: '090-0000-2154' };
  const mae = base(), ya = (m, o = {}, s = mae) => apply(s, 'saveBooking', bk({ start: 1140, newCust: { ...nc, force: m }, force: m, ...o }));
  const kotowari = (r, msg, can) => { assert.equal(r.ok, false); assert.equal(r.msg, msg); assert.equal(!!r.canForce, can); assert.equal(r.state, undefined); assert.equal(mae.customers.length, 1); assert.equal(mae.bookings.length, 0); };
  const hairu = (r) => { assert.ok(r.ok, r.msg); assert.equal(r.state.customers.length, 2); assert.equal(r.state.bookings.length, 1); assert.equal(r.state.bookings[0].custId, 'n1'); };
  for (const m of [false, undefined, [], '', D + H, {}]) kotowari(ya(m), D, true);
  kotowari(ya([D]), H, true); kotowari(ya([H]), D, true); hairu(ya([D, H])); hairu(ya([H, D])); hairu(ya(true));
  const kae = base(); kae.customers[0].name = '石川 花'; kotowari(ya([D, H], {}, kae), '同じ電話番号の 石川 花 様がいます。', true);
  const kin = base(); kin.staff[0].end = 1140; kotowari(ya([D, H], {}, kin), '青木 の勤務（10:00〜19:00）と、お店の時間（10:00〜20:00）からはみ出します。', true);
  const kasa = run(base(), 'saveBooking', bk({ id: 'k0', start: 1080 })); const r = apply(kasa, 'saveBooking', bk({ start: 1140, force: [D, H] })); assert.equal(r.ok, false); assert.match(r.msg, /重なります/); assert.ok(!r.canForce);
  assert.ok(apply(base(), 'saveCustomer', { ...nc, isNew: true, force: [D] }).ok); no(base(), 'saveCustomer', { ...nc, isNew: true, force: [H] }, /同じ電話/);
});
t('年が打ちかけの予約は残さない（定め＝docs/yoyaku-nen.md）', () => {
  const NG = '日にちの年を確かめてください。', AT = base(); AT.shop.closedDow = []; AT.staff.forEach((x) => { x.offDow = []; });
  const dame = (st, o) => { const r = apply(st, 'saveBooking', bk(o)); assert.equal(r.msg, NG, JSON.stringify(o)); assert.equal(r.ok, false); assert.equal(r.state, undefined); assert.ok(!r.canForce); };
  const s = run(AT, 'saveBooking', bk()), yotei = { kind: 'block', title: '会議' };
  for (const y of ['0000', '0002', '0020', '0202', '1999', '2100', '9999']) {
    const date = y + '-12-26';
    for (const force of [false, true]) { dame(AT, { date, force }); dame(AT, { date, force, ...yotei }); for (const status of ['yoyaku', 'kita', 'konai', 'torikeshi']) dame(s, { isNew: false, date, force, status }); }
  }
  for (const date of ['2000-01-01', '2099-12-31']) { const r = run(AT, 'saveBooking', bk({ date })); assert.equal(r.bookings[0].date, date); }
  dame(base(), { date: '0002-12-26', staffId: 'zz' }); // 担当・休みの断りより先
  dame(AT, { date: '0002-12-26', custId: null, newCust: { id: 'n1', name: '新井 花', yomi: '', tel: '' } }); assert.equal(AT.customers.length, base().customers.length);
  const f = structuredClone(s); f.bookings[0].date = '0002-12-26'; // 前に残った物
  const m = run(run(f, 'setStatus', { id: 'k1', status: 'torikeshi' }), 'setStatus', { id: 'k1', status: 'yoyaku' }); assert.equal(m.bookings[0].status, 'yoyaku');
  dame(f, { isNew: false, date: '0002-12-26', memo: '窓側' }); assert.equal(run(f, 'saveBooking', bk({ isNew: false })).bookings[0].date, W);
});
t('日にちと時間が読めない予約は、来なかった・取り消しでも残さない', () => {
  const s = run(base(), 'saveBooking', bk()), nao = (o, st = s) => apply(st, 'saveBooking', bk({ isNew: false, ...o }));
  for (const status of ['konai', 'torikeshi']) {
    for (const date of ['', undefined, null, '2027-02-30']) { const r = nao({ status, date }); assert.equal(r.msg, '日にちを選んでください。'); assert.equal(r.state, undefined); assert.ok(!r.canForce); }
    for (const o of [{ start: null }, { len: 0 }, { start: 1380 }]) { const r = nao({ status, ...o }); assert.equal(r.msg, '時間を確かめてください。'); assert.equal(r.state, undefined); }
    const y = nao({ status, date: '2027-03-16' }); assert.ok(y.ok, y.msg); assert.equal(y.state.bookings[0].date, '2027-03-16'); assert.equal(y.state.bookings[0].status, status);
    const g = structuredClone(s); g.staff[0].del = true; assert.ok(nao({ status }, g).ok);
  }
  const f = structuredClone(s); Object.assign(f.bookings[0], { date: '', status: 'konai' });
  assert.equal(nao({ status: 'konai', date: W }, f).state.bookings[0].date, W); assert.equal(run(f, 'setStatus', { id: 'k1', status: 'torikeshi' }).bookings[0].status, 'torikeshi');
});
t('半日＝いつもの勤務を真ん中で切る', () => {
  for (const [s, e, c] of [[600, 1200, 900], [600, 1140, 870], [600, 1110, 840], [720, 1200, 960], [600, 660, 630]]) assert.deepEqual(hanbun({ start: s, end: e }), [[s, c], [c, e]], `${s}-${e}`);
  for (const [s, e] of [[600, 630], [600, 600], [660, 600], [undefined, 600]]) assert.deepEqual(hanbun({ start: s, end: e }), [], `${s}-${e}`);
});
t('休みにする時・スタッフとお客さまを外す時は残った予約で止まる', () => {
  const s = run(base(), 'saveBooking', bk());
  no(s, 'setShift', { date: W, staffId: 'a', val: { off: true }, today: T }, /石川/); no(s, 'saveStaff', { ...s.staff[0], offDow: [3], today: T }, /石川/);
  no(s, 'saveShop', { ...s.shop, closedDow: [2, 3], today: T }, /石川/); no(s, 'delStaff', { id: 'a', today: T }, /石川/); no(s, 'delCustomer', { id: 'c1', today: T }, /石川/);
  run(s, 'setShift', { date: W, staffId: 'a', val: { off: true }, today: '2027-03-18' });
  const u = run(base(), 'setShift', { date: '2027-03-16', staffId: 'a', val: { s: 600, e: 900 }, today: T }); assert.deepEqual(workOf(u, '2027-03-16', 'a'), { s: 600, e: 900 });
});
t('時間を短くした時、外に残る予約を知らせる（定め＝docs/jikan-soto.md）', () => {
  const H = (x) => Math.round(x * 60), yo = (id, a, b, o = {}) => ({ id, kind: 'cust', date: W, start: H(a), len: H(b - a), staffId: 'a', custId: 'c1', menuId: 'cut', status: 'yoyaku', ...o });
  const mk = (l, kin = null, o = {}) => { const s = base(); s.shop.closedDow = []; s.bookings = l; if (kin) s.shifts[W + '|a'] = { s: H(kin[0]), e: H(kin[1]) }; return Object.assign(s, o); };
  const KIN = (v, o = {}) => ['setShift', { date: W, staffId: 'a', val: v && (v === 'off' ? { off: true } : { s: H(v[0]), e: H(v[1]) }), today: T, ...o }], MISE = (s, a, b, o = {}) => ['saveShop', { ...s.shop, open: H(a), close: H(b), today: T, ...o }], HITO = (s, a, b, o = {}) => ['saveStaff', { ...s.staff[0], start: H(a), end: H(b), today: T, ...o }];
  // 答え＝残る件数。通れば0
  const kazu = (s, [op, a]) => { const mae = JSON.stringify(s), r = apply(s, op, a); assert.equal(JSON.stringify(s), mae); if (r.ok) { assert.deepEqual(r.state.bookings, s.bookings); return 0; } assert.equal(r.canForce, true, r.msg); return +r.msg.match(/^時間の外に残る予約が(\d+)件あります。/)[1]; };
  const s1 = mk([yo('k1', 14, 16)]), M1 = '時間の外に残る予約が1件あります。3月17日（水） 14:00 石川 美咲';
  for (const [v, k] of [[[10, 15], 1], [[14.5, 20], 1], [[10, 16], 0], [[14, 20], 0]]) assert.equal(kazu(s1, KIN(v)), k, 'いつもの' + v);
  assert.equal(apply(s1, ...KIN([10, 15])).msg, M1);
  for (const [force, k] of [[[M1], 0], [true, 0], [[M1 + ' '], 1], [M1, 1], [[], 1], [false, 1]]) assert.equal(kazu(s1, KIN([10, 15], { force })), k, String(force));
  const s3 = mk([yo('k1', 19, 21)]); assert.equal(kazu(s3, KIN([12, 20])), 0); assert.equal(kazu(s3, KIN([10, 19])), 1);
  const nozoku = mk([yo('n1', 16, 17, { kind: 'block', custId: null, title: '休憩' }), yo('n2', 16, 17, { status: 'kita' }), yo('n3', 16, 17, { status: 'torikeshi' }), yo('n4', 16, 17, { status: 'konai' }), yo('n5', 16, 17), yo('n6', 16, 17, { date: '2027-02-28' })], null, { sales: [{ id: 's', bookingId: 'n5' }] });
  nozoku.shifts['2027-02-28|a'] = { s: 600, e: 1200 }; assert.equal(kazu(nozoku, KIN([10, 15])), 0); assert.equal(kazu(nozoku, HITO(nozoku, 10, 15)), 0); assert.equal(kazu(nozoku, MISE(nozoku, 10, 15)), 0);
  const s5 = mk([yo('k2', 18, 19), yo('k1', 16, 17)]); assert.equal(apply(s5, ...KIN([10, 15])).msg, '時間の外に残る予約が2件あります。3月17日（水） 16:00 石川 美咲 ほか1件');
  const s6 = mk([yo('k1', 16, 17), yo('k2', 16, 17, { date: '2027-03-18' }), yo('k3', 16, 17, { staffId: 'b' })]); assert.equal(kazu(s6, HITO(s6, 10, 15)), 2); assert.equal(kazu({ ...s6, shifts: { [W + '|a']: { s: 600, e: 1200 } } }, HITO(s6, 10, 15)), 1); assert.equal(kazu(s6, HITO(s6, 10, 15, { id: 'z', name: '新人', isNew: true })), 0);
  assert.equal(kazu(s6, MISE(s6, 10, 15)), 3); const s7 = mk([yo('k1', 14, 15)]); assert.equal(kazu(s7, MISE(s7, 10, 15)), 0); assert.equal(kazu(s7, MISE(s7, 14.5, 20)), 1);
  // 通せない断りが先
  const s8 = mk([yo('k1', 16, 17), yo('k2', 16, 17, { date: '2027-03-18' })]), off = { offDow: [3] }; assert.equal(no(s8, ...HITO(s8, 10, 15, off), /^先に予約を動かしてください。3月17日/).canForce, undefined); s8.bookings.shift(); assert.equal(kazu(s8, HITO(s8, 10, 15, off)), 1);
  const s8b = mk([yo('k1', 14, 16, { waitAt: 60, waitLen: 30 }), yo('k2', 15, 15.5)]); assert.equal(no(s8b, ...MISE(s8b, 10, 14, { waitDouble: false }), /^待ち時間に入れた予約/).canForce, undefined);
  // 店の外を承知で入れた予約＝勤務の側だけで増える
  const s9 = mk([yo('k1', 20, 21)], [10, 21]); assert.equal(kazu(s9, KIN(null)), 1); assert.equal(kazu(s9, KIN([10, 20.5])), 1); assert.equal(kazu(s9, KIN([10, 20])), 1); const s9b = mk([yo('k1', 17, 18)], [10, 21]); assert.equal(kazu(s9b, KIN(null)), 0); assert.equal(kazu(s9b, KIN([10, 20.5])), 0); assert.equal(kazu(mk([yo('k1', 9, 10)], [9, 20]), KIN(null)), 1);
  // 勤務の外を承知で入れた予約＝店の側だけで増える
  const sa = mk([yo('k1', 16, 17)], [10, 15]); for (const [e, k] of [[15, 1], [16.5, 1], [17, 0]]) assert.equal(kazu(sa, MISE(sa, 10, e)), k, '閉店' + e); const sb = mk([yo('k1', 10, 11)], [12, 20]); assert.equal(kazu(sb, MISE(sb, 12, 20)), 1); assert.equal(kazu(sb, MISE(sb, 10, 20)), 0);
});
t('待ちに入れた予約がある間は「入れない」に切れない', () => {
  let s = run(base(), 'saveBooking', bk()); s = run(s, 'saveBooking', bk({ id: 'k2', start: 900, len: 30, menuId: 'cut' })); no(s, 'saveShop', { ...s.shop, waitDouble: false, today: T }, /待ち時間/);
});
t('メニューの打ち間違い', () => {
  const m = { id: 'm', isNew: true, name: 'パーマ', price: '8800', min: '90', waitAt: '30', waitLen: '30', line: true };
  run(base(), 'saveMenu', m); no(base(), 'saveMenu', { ...m, name: ' ' }, /名前/); no(base(), 'saveMenu', { ...m, name: 'カット' }, /同じ名前/); no(base(), 'saveMenu', { ...m, price: '' }, /値段/);
  { const s = sample('2027-03-17', 800); assert.ok(s.menus.some((v) => !v.min) && s.menus.some((v) => v.line)); for (const v of s.menus) { const a = { ...v, line: !v.line }; if (!v.min) { no(s, 'saveMenu', a, /LINEの予約に出すには/); continue; } // 一覧の入切＝見ている中身に line だけ替えて渡す
    const t = run(s, 'saveMenu', a); assert.equal(JSON.stringify(t), JSON.stringify({ ...s, menus: s.menus.map((u) => (u.id === v.id ? a : u)) })); assert.equal(JSON.stringify(run(t, 'saveMenu', v)), JSON.stringify(s)); }
    const o = base(), k = o.menus[0]; assert.equal(k.kbn, undefined); assert.deepEqual(run(o, 'saveMenu', { ...k, line: !k.line }).menus[0], { ...k, line: !k.line, kbn: 'sejutsu' }); } // 種類の無い古い物は、窓の保存と同じに施術と書かれる
  no(base(), 'saveMenu', { ...m, waitLen: '90' }, /長く/); no(base(), 'saveMenu', { ...m, min: '', waitAt: '', waitLen: '' }, /かかる時間/); run(base(), 'saveMenu', { ...m, min: '', waitAt: '', waitLen: '', line: false });
});
t('見本の予約に重なりも休みの日の予約も無い（7つの曜日で）', () => {
  for (let i = 0; i < 7; i++) {
    const s = sample(addDays(W, i), 800); assert.ok(s.bookings.length > 200);
    for (const b of s.bookings) { assert.ok(workOf(s, b.date, b.staffId), b.date); assert.ok(b.custId && b.price > 0); }
    const live = s.bookings.filter((b) => ['yoyaku', 'kita'].includes(b.status));
    for (const a of live) for (const b of live) if (a.id < b.id && a.date === b.date && a.staffId === b.staffId) assert.ok(a.start + a.len <= b.start || b.start + b.len <= a.start, a.id + b.id);
  }
});
t('レシートの店の情報（定め＝docs/regi-2c1.md・期待値は手書き）', () => {
  const T1 = 'T1234567890123', R = (o) => ({ addr: '', tel: '', inv: true, toroku: T1, ...o }), sv = (o, s = base()) => run(s, 'saveResi', R(o)).shop, ng = (o, re) => no(base(), 'saveResi', R(o), re);
  for (const v of ['Ｔ1234567890123', '1234567890123', 't 1234-5678-90123', 'T1234ー5678−90123']) assert.equal(sv({ toroku: v }).toroku, T1, v);
  for (const v of ['T123456789012', 'T12345678901234', '12345678901234', 'X1234567890123', '', undefined]) ng({ toroku: v }, /Tと13桁/);
  for (const v of ['０３−１２３４−５６７８', '03ー1234ー5678']) assert.equal(sv({ tel: v }).tel, '03-1234-5678', v);
  for (const v of ['abc', '--', '03-1234-5678（内線）']) ng({ tel: v }, /電話を確かめて/);
  assert.equal(sv({ tel: '12345678901234567890' }).tel, '12345678901234567890'); ng({ tel: '123456789012345678901' }, /20字まで/);
  assert.equal(sv({ addr: ' ' + 'あ'.repeat(60) + ' ' }).addr, 'あ'.repeat(60)); ng({ addr: 'あ'.repeat(61) }, /60字まで/);
  for (const inv of [null, undefined, '', 'false', 'nashi']) ng({ inv }, /あるかないか/);
  // なし＝前の番号を残し、打ちかけは見ない。字でなければ空
  let s = run(base(), 'saveResi', R({ addr: '見本市1', tel: '000' })); s = run(s, 'saveResi', R({ inv: false, toroku: 'T9' })); assert.deepEqual([s.shop.inv, s.shop.toroku, s.shop.addr], [false, T1, '']);
  const k = base(); k.shop.toroku = 5; assert.equal(sv({ inv: false }, k).toroku, '');
  // お店を直しても4つは残る。窓の古い値からは取らない。レシートを直しても、ほかは変わらない
  s = run(base(), 'saveResi', R({ addr: '見本市1', tel: '000' })); const a = run(s, 'saveShop', { ...s.shop, name: 'y', addr: '古い', tel: '9', inv: false, toroku: '', today: T }).shop; assert.deepEqual([a.name, a.addr, a.tel, a.inv, a.toroku], ['y', '見本市1', '000', true, T1]);
  assert.equal('inv' in run(base(), 'saveShop', { ...base().shop, inv: true, today: T }).shop, false);
  assert.deepEqual({ ...s, shop: base().shop }, base()); assert.deepEqual(s.shop, { ...base().shop, addr: '見本市1', tel: '000', inv: true, toroku: T1 });
  assert.deepEqual(resiOf({}), { addr: '', tel: '', inv: null, toroku: '' }); for (const o of [{ addr: 1 }, { tel: {} }, { toroku: 5 }, { inv: 'true' }, { inv: true }, { inv: true, toroku: 'T1' }]) assert.equal(resiOf(o), null, JSON.stringify(o));
});
t('ポイントを使った時の領収書の額（定め＝docs/regi-2c3c.md）', () => {
  const R = (o) => ({ addr: '', tel: '', inv: false, toroku: '', ...o }), g = run(base(), 'saveResi', R({ ryogaku: 'goukei' })), S1 = (s) => run(s, 'saveShop', { ...s.shop, name: 'y', ryogaku: 'uketori', today: T });
  assert.equal(g.shop.ryogaku, 'goukei'); assert.equal(run(g, 'saveResi', R({ ryogaku: 'uketori' })).shop.ryogaku, 'uketori'); assert.equal(run(g, 'saveResi', R()).shop.ryogaku, 'goukei'); assert.equal(S1(g).shop.ryogaku, 'goukei');
  assert.equal('ryogaku' in run(base(), 'saveResi', R()).shop, false); assert.equal('ryogaku' in S1(base()).shop, false);
  // 返金の設定（定め＝docs/regi-3c2.md）：欄なしのまま・替える・古い画面では残る・知らない値は断る
  const HK = (s, o) => run(s, 'saveShop', { name: 'y', open: s.shop.open, close: s.shop.close, closedDow: s.shop.closedDow, waitDouble: s.shop.waitDouble, today: T, ...o }), h1 = HK(base(), { henkinDare: 'mise', henkinHi: 'moto' });
  assert.equal('henkinDare' in HK(base()).shop || 'henkinHi' in HK(base()).shop, false); assert.deepEqual([HK(h1), HK(h1, { henkinDare: 'tantou' }), run(h1, 'saveResi', R())].map((s) => [s.shop.henkinDare, s.shop.henkinHi]), [['mise', 'moto'], ['tantou', 'moto'], ['mise', 'moto']]);
  for (const v of ['', null, 'x', 1]) { no(base(), 'saveShop', { ...base().shop, name: 'y', today: T, henkinDare: v }, /^返金した分を、だれの売上から/); no(base(), 'saveShop', { ...base().shop, name: 'y', today: T, henkinHi: v }, /^返金を、どの日の売上から/); }
  for (const v of ['', null, 'x', 1]) no(base(), 'saveResi', R({ ryogaku: v }), /^ポイントを使った時の領収書の額を選んでください。$/);
});
// 開店の準備（docs/kaiten-b.md）
t('開店の日の見本', () => { const s = sample(W, 800, true); assert.deepEqual([s.bookings.length, s.sales.length, s.shime.length, s.tsukai.length, s.shop.tsuri, s.shop.junbi], [0, 0, 0, 0, 50000, true]); const m = sample(W, 800); assert.deepEqual([s.menus, s.staff, s.customers], [m.menus, m.staff, m.customers]); assert.ok(!('junbi' in m.shop) && !('tsuri' in m.shop)); });
t('最初のお釣りと準備の終わり', () => {
  const J = (o = {}) => { const s = base(); Object.assign(s.shop, { junbi: true }, o); return s; }, HANI = /^最初のお釣りを、0円から9,999,999円までで入れてください。$/;
  for (const v of [0, 50000, 9999999]) assert.equal(run(J(), 'saveTsuri', { tsuri: v }).shop.tsuri, v);
  for (const v of [null, undefined, '', '50000', -1, 10000000, 0.5]) no(J(), 'saveTsuri', { tsuri: v }, HANI);
  for (const v of [undefined, false, 1, 'true']) no(J({ junbi: v }), 'saveTsuri', { tsuri: 5 }, /^開店の準備は終わっています。$/);
  no(J(), 'owaruJunbi', {}, /^まだ決めていない準備があります。$/); { const s = J({ tsuri: 0 }); s.staff.forEach((p) => { p.del = true; }); no(s, 'owaruJunbi', {}, /^まだ決めていない準備があります。$/); }
  const z = run(J({ tsuri: 0 }), 'owaruJunbi', {}); assert.ok(!('junbi' in z.shop)); assert.equal(z.shop.tsuri, 0); assert.deepEqual(run(z, 'owaruJunbi', {}), z); assert.deepEqual(run(base(), 'owaruJunbi', {}), base());
  const h = run(J({ tsuri: 700 }), 'saveShop', { ...base().shop, name: 'y', today: T }); assert.deepEqual([h.shop.name, h.shop.junbi, h.shop.tsuri], ['y', true, 700]);
});
t('状態だけを変える前に、見ていた予約と同じかを比べる（定め＝docs/konai.md）', () => {
  const s = run(base(), 'saveBooking', bk({ id: 'k1' })), b = s.bookings[0], m = motoOf(b), kae = (st, status, moto) => apply(st, 'setStatus', { id: 'k1', status, moto });
  assert.deepEqual(m, { status: 'yoyaku', date: b.date, start: b.start, len: b.len, staffId: b.staffId, custId: b.custId ?? null });
  for (const v of ['kita', 'konai']) assert.equal(kae(s, v, m).state.bookings[0].status, v);
  for (const [k, v] of Object.entries({ status: 'kita', date: '2027-03-24', start: b.start + 30, len: b.len + 30, staffId: 'zz', custId: 'zz' })) {
    const c = structuredClone(s); c.bookings[0][k] = v; const r = kae(c, 'konai', m);
    assert.deepEqual([k, r.ok, r.msg, r.kawatta, r.state], [k, false, 'この予約は別の所で変わりました。開き直してください。', true, undefined]);
    assert.ok(kae(c, 'torikeshi').ok); // moto の無い呼びは今のまま
  }
  // 付け間違えた来店は、担当を外した後・その曜日やその日を休みにした後でも 来なかった に直せる。戻すのは断られる
  const k = kae(s, 'kita', m).state;
  for (const f of [(c) => { c.staff.find((x) => x.id === b.staffId).del = true; }, (c) => { c.staff.find((x) => x.id === b.staffId).offDow = [3]; }, (c) => { c.shifts = run(k, 'setShift', { date: b.date, staffId: b.staffId, val: { off: true }, today: '2027-03-18' }).shifts; }]) {
    const c = structuredClone(k); f(c); const r = kae(c, 'konai', motoOf(c.bookings[0])); assert.ok(r.ok, r.msg); assert.ok(!kae(r.state, 'kita').ok);
  }
});
t('勤務の窓で担当を変える（定め＝docs/shift-tantou.md）', () => {
  const s0 = base(); s0.staff = ['a', 'b', 'c'].map((id, i) => ({ id, name: ['青木', '佐伯', '水野'][i], start: 600, end: 1140, offDow: [] }));
  const B = { id: 'k1', kind: 'cust', src: 'LINE', date: W, start: 600, len: 120, staffId: 'b', custId: 'c1', menuId: 'cut', menuName: 'カット', price: 5500, waitAt: 0, waitLen: 0, shimei: true, memo: '前髪', status: 'yoyaku' };
  const mk = (b = {}, f) => { const s = structuredClone(s0); s.bookings = [{ ...B, ...b }]; f?.(s); return s; };
  const kae = (s, o = {}) => apply(s, 'setTantou', { id: 'k1', staffId: 'c', moto: motoOf(s.bookings[0]), today: T, now: 600, ...o });
  const dame = (s, o, re, x = {}) => { const mae = JSON.stringify(s), r = kae(s, o); assert.equal(r.ok, false); assert.match(r.msg, re); assert.equal(!!r.canForce, !!x.toi); assert.equal(!!r.kawatta, !!x.kawatta); assert.equal(JSON.stringify(s), mae); return r; };
  // 1 staffId だけが変わる
  const r1 = kae(mk()); assert.ok(r1.ok); assert.deepEqual(r1.state.bookings, [{ ...B, staffId: 'c' }]); assert.deepEqual({ ...r1.state, bookings: 0 }, { ...s0, bookings: 0 });
  assert.deepEqual(kae(mk(), { staffId: 'b' }).state.bookings, [B]);
  // 2 重なりと、待ちの中
  const c1 = (o) => (s) => s.bookings.push({ ...B, id: 'k2', staffId: 'c', ...o });
  dame(mk({}, c1({ start: 690, len: 60 })), {}, /./);
  const machi = (on) => mk({ start: 660, len: 60 }, (s) => { s.shop.waitDouble = on; c1({ start: 600, len: 180, waitAt: 60, waitLen: 60 })(s); });
  assert.equal(kae(machi(true)).state.bookings[0].staffId, 'c'); dame(machi(false), {}, /./);
  // 3 休み・定休日・外した人・勤務の外
  dame(mk({}, (s) => { s.shifts[W + '|c'] = { off: true }; }), {}, /水野 が休み/); dame(mk({}, (s) => { s.shop.closedDow = [3]; }), {}, /休み/); dame(mk({}, (s) => { s.staff[2].del = true; }), {}, /担当を選んで/); dame(mk(), { staffId: 'x' }, /担当を選んで/);
  const hiru = mk({}, (s) => { s.staff[2].start = 720; }), q = dame(hiru, {}, /水野/, { toi: 1 }); dame(hiru, { force: ['別の文'] }, /水野/, { toi: 1 }); assert.deepEqual(kae(hiru, { force: [q.msg] }).state.bookings, [{ ...B, staffId: 'c' }]);
  // 4 変えてはいけない物
  dame(mk({}, (s) => s.sales.push({ id: 's1', bookingId: 'k1' })), {}, /会計済み/);
  for (const status of ['kita', 'torikeshi', 'konai']) dame(mk({ status }), {}, /変えられません/);
  dame(mk(), { today: '2027-03-18' }, /過ぎた日/); assert.ok(kae(mk(), { today: W }).ok); dame(mk(), { today: undefined }, /過ぎた日/);
  dame(mk(), { id: 'nai' }, /見つかりません/, { kawatta: 1 }); dame(mk(), { moto: undefined }, /別の所で/, { kawatta: 1 }); dame(mk(), { moto: { ...motoOf(B), start: 630 } }, /別の所で/, { kawatta: 1 }); dame(mk(), { moto: { ...motoOf(B), staffId: 'a' } }, /別の所で/, { kawatta: 1 });
  // 5 全部変えると休みにできる。1件残すと今の断り
  const yasumi = (s) => apply(s, 'setShift', { date: W, staffId: 'b', val: { off: true }, today: T, now: 600 });
  const futari = mk({}, (s) => s.bookings.push({ ...B, id: 'k3', start: 780, len: 60 })), h1 = kae(futari).state; assert.match(yasumi(h1).msg, /先に予約/);
  const h2 = apply(h1, 'setTantou', { id: 'k3', staffId: 'a', moto: motoOf(h1.bookings[1]), today: T, now: 600 }).state; assert.ok(yasumi(h2).ok);
  // 6 直す窓で担当だけ変えた時と、全部の欄が同じ。休憩も移せる
  const s6 = run(run(base(), 'saveBooking', bk({ id: 'k1', shimei: true, memo: '前髪', today: T, now: 600 })), 'saveBooking', bk({ id: 'k5', kind: 'block', title: '昼休み', src: 'BLK', custId: null, menuId: null, start: 720, len: 60, today: T, now: 600 }));
  for (const b of s6.bookings) assert.deepEqual(apply(s6, 'setTantou', { id: b.id, staffId: 'b', moto: motoOf(b), today: T, now: 600 }).state, run(s6, 'saveBooking', { ...b, isNew: false, staffId: 'b', today: T, now: 600 }));
});
t('来なかった を決める前に見せる事（定め＝docs/konai-2.md）', () => {
  const s = run(base(), 'saveBooking', bk({ id: 'k1' })), b = s.bookings[0], c0 = s.customers.find((c) => !c.del).id, now = b.start + 10, k = (f, o = {}) => { const c = structuredClone(s); c.bookings[0].custId = c0; f?.(c, c.bookings[0]); return konaiMae(c, 'k1', { today: b.date, now, ...o }); };
  const hoka = (o) => (c, x) => c.bookings.push({ ...x, id: 'k9', ...o }), e = b.start + b.len;
  assert.deepEqual(k(), { aku: true, modosu: 'ato' });
  // 空くか：終わりを過ぎた・前の日・今から終わりまでに別の予約か休憩
  assert.ok(!k(null, { now: e }).aku); assert.ok(k(null, { now: e - 1 }).aku); assert.ok(!k((c, x) => { x.date = '2027-01-01'; }).aku);
  for (const o of [{ start: e - 1 }, { start: b.start, len: 11 }, { kind: 'block', title: '休憩', custId: null, start: e - 1, len: 30 }, { start: b.start - 60, len: 600, waitAt: 30, waitLen: 500 }, { start: e - 1, status: 'kita' }]) assert.ok(!k(hoka(o)).aku, JSON.stringify(o));
  for (const o of [{ start: e }, { start: b.start, len: 10 }, { start: e - 1, staffId: 'zz' }, { start: e - 1, status: 'konai' }, { start: e - 1, status: 'torikeshi' }, { start: e - 1, date: '2027-01-01' }]) assert.ok(k(hoka(o)).aku, JSON.stringify(o));
  assert.ok(!k((c, x) => { x.waitAt = 0; x.waitLen = b.len; hoka({ start: b.start, waitAt: null, waitLen: null })(c, x); }).aku); // 自分の待ち時間に入れた別の予約
  // 戻せるか：断られる が先、次に お客さま無し・消したお客さま
  const yasumi = (c) => { c.staff.find((x) => x.id === b.staffId).offDow = [0, 1, 2, 3, 4, 5, 6]; }, hazusu = (c) => { c.staff.find((x) => x.id === b.staffId).del = true; }, nashi = (c, x) => { x.custId = null; };
  for (const f of [yasumi, hazusu, hoka({ start: b.start }), (c, x) => { nashi(c, x); hazusu(c); }]) assert.equal(k(f).modosu, 'dame');
  assert.equal(k(nashi).modosu, 'sugu'); assert.notEqual(k((c) => { c.customers.find((x) => x.id === c0).del = true; }).modosu, 'ato'); assert.equal(k((c, x) => { x.status = 'kita'; }).modosu, 'ato');
});
t('表と窓の時刻の幅＝店の時間・いつもの勤務・その日の勤務・表に出る予約を含む一番狭い幅（30分に広げる）', () => {
  const D = '2027-03-20', D2 = '2027-03-21', ten = () => ({ shop: { open: 600, close: 1200, closedDow: [] }, shifts: {}, bookings: [], staff: [{ id: 'a', start: 600, end: 1200, offDow: [] }, { id: 'b', start: 630, end: 1140, offDow: [] }] });
  const bk = (start, len, x) => ({ id: 'k' + start, date: D, status: 'yoyaku', staffId: 'a', start, len, ...x });
  const h = (f, ds = [D], sids = ['a', 'b'], moto) => { const c = ten(); f(c); return habaOf(c, ds, sids, moto).join('-'); }, yo = (...a) => (c) => { c.bookings = [bk(...a)]; };
  assert.equal(h(() => {}), '600-1200');
  assert.equal(h((c) => { c.staff[1].end = 1290; }), '600-1290'); assert.equal(h((c) => { c.staff[1].start = 540; }), '540-1200');
  assert.equal(h((c) => { c.shop.open = 570; c.shop.close = 1260; }), '570-1260'); assert.equal(h((c) => { c.staff[1].end = 1290; c.shifts[D + '|b'] = { off: true }; }), '600-1290'); // 休みの日も、いつもの勤務は数える
  assert.equal(h((c) => { c.staff.push({ id: 'x', del: true, start: 480, end: 1320, offDow: [] }); c.shifts[D + '|x'] = { s: 420, e: 1380 }; }), '600-1200'); // 外した人
  assert.equal(h(yo(480, 60)), '480-1200'); assert.equal(h(yo(1260, 60)), '600-1320');
  assert.equal(h(yo(1170, 45)), '600-1230'); assert.equal(h(yo(1200, 50)), '600-1260'); assert.equal(h(yo(1230, 55)), '600-1290'); assert.equal(h(yo(1260, 15)), '600-1290'); // 半端な終わりは切り上げ
  assert.equal(h(yo(1140, 60)), '600-1200'); assert.equal(h(yo(575, 30)), '570-1200'); // 30分ちょうどは広げない・初めは切り下げ
  for (const x of [{ status: 'torikeshi' }, { status: 'konai' }, { date: D2 }, { staffId: 'x' }]) assert.equal(h(yo(480, 60, x)), '600-1200', JSON.stringify(x));
  assert.equal(h(yo(480, 60, { status: 'kita' })), '480-1200'); assert.equal(h(yo(480, 60, { kind: 'block' })), '480-1200');
  assert.equal(h(yo(480, 60), [D], ['b']), '600-1200'); assert.equal(h(yo(480, 60), [D], []), '600-1200'); // 週の表で見せていない人・新しい予約の初めの時刻
  const nobi = (c) => { c.shifts[D + '|b'] = { s: 480, e: 1320 }; };
  assert.equal(h(nobi), '480-1320'); assert.equal(h(nobi, [D2]), '600-1200'); assert.equal(h(nobi, [D2, D]), '480-1320'); assert.equal(h(nobi, [D], []), '480-1320');
  assert.equal(h((c) => { c.shifts[D + '|b'] = { off: true }; c.shifts[D + '|a'] = { off: true }; }), '600-1200'); assert.equal(h((c) => { c.shop.closedDow = [dow(D)]; c.bookings = [bk(480, 60)]; }), '480-1200');
  assert.equal(h((c) => { c.shifts[D + '|b'] = { s: '480', e: 1320 }; }), '600-1320'); assert.equal(h((c) => { c.shifts[D + '|b'] = { s: 480 }; c.staff[0].start = null; }), '480-1200'); // 読めない値だけ数えない
  assert.equal(h((c) => { nobi(c); c.bookings = [bk(480, 60)]; }, ['']), '600-1200'); assert.equal(h(() => {}, [D], ['a'], { start: 510, len: 20 }), '510-1200'); assert.equal(h(() => {}, [D], ['a'], { start: 1230, len: 45 }), '600-1290');
  assert.equal(h(yo(0, 30)), '0-1200'); assert.equal(h(yo(1410, 60)), '600-1440'); assert.equal(h(yo(-10, 30)), '0-1200');
});
t('新しい予約の仮の枠（定め＝docs/kariwaku.md）', () => {
  const c = base(), D = { kind: 'cust', src: 'TEL', date: W, start: 810, len: 60, staffId: 'a', menuId: null, shimei: false }, k = (o) => kariOf(c, { ...D, ...o }), g = (o) => { const x = k(o); return x && `${x.src} ${x.start}+${x.len} ${x.waitAt}/${x.waitLen} ${x.na} ${x.ji}`; };
  c.menus = [{ id: 'cut', name: 'カット', price: 5500, min: 60, waitAt: 0, waitLen: 0 }, { id: 'cc', name: 'カット＋カラー', price: 13200, min: 120, waitAt: 60, waitLen: 30 }, { id: 'x', name: '消した物', price: 1, min: 30, waitAt: 10, waitLen: 10, del: true }];
  const mae = JSON.stringify(c);
  assert.equal(g({ menuId: 'cut' }), 'TEL 810+60 0/0 新しい予約 13:30〜14:30　カット');
  assert.equal(g({ menuId: 'cc', len: 120, src: 'TEN' }), 'TEN 810+120 60/30 新しい予約 13:30〜15:30　カット＋カラー');
  assert.equal(g({ len: null }), 'TEL 810+30 0/0 新しい予約 13:30〜'); assert.equal(g({ menuId: 'x' }), 'TEL 810+60 0/0 新しい予約 13:30〜14:30');
  assert.equal(g({ kind: 'block', menuId: 'cc' }), 'BLK 810+60 0/0 新しい予定 13:30〜14:30');
  for (const o of [{ staffId: null }, { start: null }, { date: '' }, { date: '2027-02-30' }]) assert.equal(k(o), null, JSON.stringify(o));
  assert.equal(k({ start: 0 }).start, 0); assert.equal(k({ shimei: true }).shimei, true); assert.equal(k({ kind: 'block', shimei: true }).shimei, false);
  assert.equal(JSON.stringify(c), mae);
});
t('何時まで延ばせるか（定め＝docs/nobasu.md）', () => {
  // 担当 10〜19時・店 10〜20時・自分 j は 14:00〜16:00（カット＋カラー＝60分後から30分の待ち）
  const X = (start, len, o) => ({ id: 'x', kind: 'cust', date: W, start, len, staffId: 'a', menuId: 'cut', menuName: 'カット', price: 5500, waitAt: 0, waitLen: 0, custId: 'c1', src: 'TEL', shimei: false, memo: '', status: 'yoyaku', ...o });
  const J = (o) => X(840, 120, { id: 'j', menuId: 'cc', menuName: 'カット＋カラー', price: 13200, waitAt: 60, waitLen: 30, ...o });
  const ten = (xs, j, f) => { const c = base(); c.staff[0].end = 1140; c.bookings = [J(j), ...xs]; if (f) f(c); return c; };
  let kata = 0;
  // 字の元＝「届く時刻 限り 訳 相手の始まり」。在る形は全部、保存の口とも突き合わせる（9）
  const h = (xs, { j, f, d } = {}) => {
    const c = ten(xs, j, f), e = { ...c.bookings[0], ...d }, mae = JSON.stringify([c, e]), q = nobasu(c, e), hozon = (len) => apply(c, 'saveBooking', { ...e, len });
    assert.equal(JSON.stringify([c, e]), mae, '渡した物を変えない');
    if (!q) return '空';
    kata++;
    assert.ok(hozon(q.made - e.start).ok, '届く時刻まで延ばして保存できる');
    const koe = hozon(q.kagiri + 1 - e.start);
    if (q.naze === 'yoyaku') { assert.equal(koe.ok, false); assert.match(koe.msg, /重なります/); } else if (q.kagiri === 1440) assert.match(koe.msg, /時間を確かめて/); else if (q.naze === 'hata') assert.ok(koe.ok); /* 720分は釦だけの上限 */ else assert.equal(koe.canForce, true);
    return [hm(q.made), hm(q.kagiri), q.naze, q.x ? hm(q.x.start) : '-'].join(' ');
  };
  const e = (a, b) => assert.equal(a, b);
  e(h([X(990, 90)]), '16:30 16:30 yoyaku 16:30');
  e(h([X(960, 60)]), '16:00 16:00 yoyaku 16:00'); e(h([X(975, 60)]), '16:00 16:15 yoyaku 16:15'); e(h([X(1005, 60)]), '16:30 16:45 yoyaku 16:45');
  e(h([X(1080, 60), X(990, 30, { id: 'y' })]), '16:30 16:30 yoyaku 16:30'); // 後から入れた予約が先に来る
  e(h([]), '19:00 19:00 kinmu -'); e(h([], { j: { start: 1080, len: 60 } }), '19:00 19:00 kinmu -');
  e(h([], { f: (c) => { c.staff[0].end = 1260; } }), '20:00 20:00 mise -'); e(h([], { f: (c) => { c.staff[0].end = 1200; } }), '20:00 20:00 kinmu -');
  e(h([], { f: (c) => { c.shifts[W + '|a'] = { s: 600, e: 1035 }; } }), '17:00 17:15 kinmu -'); // その日だけの勤務
  e(h([X(1140, 60)]), '19:00 19:00 yoyaku 19:00'); // 勤務の終わりと同じ時刻の予約は、予約を言う
  e(h([X(900, 30), X(1020, 60, { id: 'y' })]), '17:00 17:00 yoyaku 17:00');
  e(h([X(900, 30), X(1020, 60, { id: 'y' })], { f: (c) => { c.shop.waitDouble = false; } }), '空');
  e(h([X(900, 30)], { f: (c) => { c.menus[0].min = 120; }, d: { menuId: 'cut' } }), '空');
  e(h([X(990, 90, { waitLen: 30 })]), '17:00 17:00 yoyaku 16:30'); // 次が待ちから始まる
  e(h([X(930, 60)], { j: { len: 60, waitLen: 60 } }), '16:00 16:00 yoyaku 15:30'); // 今の終わりが自分の待ちの中
  for (const o of [{ status: 'torikeshi' }, { status: 'konai' }, { staffId: 'b' }, { date: '2027-03-18' }]) e(h([X(990, 90, o)]), '19:00 19:00 kinmu -');
  e(h([X(990, 90, { status: 'kita' })], { f: (c) => { c.sales = [{ id: 's', bookingId: 'x' }]; } }), '16:30 16:30 yoyaku 16:30');
  e(h([X(990, 90)], { j: { kind: 'block', title: '休憩', waitAt: undefined, waitLen: undefined } }), '16:30 16:30 yoyaku 16:30');
  const nagai = (c) => { c.shop.open = 0; c.shop.close = 1440; c.staff[0].start = 0; c.staff[0].end = 1440; };
  e(h([], { j: { start: 60, len: 60 }, f: nagai }), '13:00 13:00 hata -'); e(h([], { j: { start: 60, len: 720 }, f: nagai }), '13:00 13:00 hata -'); e(h([], { f: nagai }), '24:00 24:00 kinmu -');
  // 空：保存が断るか訊く形
  e(h([], { j: { start: 600, len: 60 }, f: (c) => { c.staff[0].start = 660; } }), '空'); e(h([], { j: { start: 570, len: 60 }, f: (c) => { c.staff[0].start = 540; } }), '空');
  e(h([], { j: { start: 1110, len: 60 } }), '空'); e(h([X(930, 60)]), '空');
  for (const d of [{ date: '0202-03-17' }, { date: '1999-03-17' }, { date: '2100-03-17' }, { date: '' }, { date: '2027-03-16' }, { start: null }, { len: null }, { staffId: null }, { menuId: 'nai' }]) e(h([], { d }), '空');
  e(kata, 23); // 上の、空でない形の数
});
if (n !== 32) process.exitCode = 1;
console.log(`予約の決まり ${n}/32`);
