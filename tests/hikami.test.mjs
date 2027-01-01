// 日締めの紙の中身（docs/regi-4d1.md）に、手で書いた期待値（docs/regi-4d-shiken.md の 1〜7h・9・10・12）を当てる。記録は全部、本物の口（会計→締め→返金→移す）で作る
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { kaiOf, shimeKazu } from '../js/shime.js';
import { henkinKazu } from '../js/regi.js';
import { hikami, hikamiHtml } from '../js/hikami.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const D = '2027-03-14', D1 = '2027-03-01', D10 = '2027-03-10', D12 = '2027-03-12', D13 = '2027-03-13', D15 = '2027-03-15', D16 = '2027-03-16';
let st, ban;
const run = (op, a) => { const r = apply(st, op, a); assert.ok(r.ok, op + ' ' + r.msg); st = r.state; };
const kara0 = (shop = {}) => { ban = 0; st = { v: 1, shop: { name: 'サンプルサロン', open: 600, close: 1200, closedDow: [], waitDouble: true, ...shop }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: Array.from({ length: 12 }, (_, i) => ({ id: 'c' + i, name: 'お客' + i, kana: '', tel: '' })), bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] }; };
const uri = (pays, today = D, custId = null, now = 900) => { const p = { genkin: 0, card: 0, qr: 0, point: 0, ...pays }, y = p.genkin + p.card + p.qr + p.point, id = 'u' + ++ban;
  run('finishSale', { id, bookingId: null, custId, betsu: true, staffId: 'a', lines: [{ src: 'fee', name: '指名料', price: y || 1000, qty: 1, kbn: 'sejutsu', staffId: 'a' }, ...(y ? [] : [{ src: 'disc', name: '値引き', price: -1000, qty: 1, kbn: 'sejutsu', staffId: null }])], pays: p, azukari: p.genkin || null, shown: y, today, now }); return id; };
const K = (id) => henkinKazu(st.sales.find((s) => s.id === id));
const hen = (id, yen, kata, today) => run('henkinSuru', { id, kazu: K(id), nao: 0, hitoId: 'a', wake: 'henpin', gyo: [{ ban: 0, yen }], kata, tanmatsu: true, shown: yen, today, now: 1000 });
const modoru = (id, today) => run('henkinYame', { id, kazu: K(id), nao: 0, hitoId: 'a', tanmatsu: true, itsu: 'ima', today, now: 1100 });
const tsu = (kind, na, yen, today = D) => run('tsukaiIre', { id: 't' + ++ban, kind, date: today, na, mise: '', shurui: 'kai', ritsu: kind === 'tsukau' ? 10 : null, yen, today, now: 700 });
const shime = (date = D, { card = null, qr = null, ...o } = {}) => { const h = !st.shime.length, u = { id: 's' + ++ban, date, kara: h ? date : null, moto: h ? 50000 : null, sumi: null, kazoe: 50000, asu: 50000, tan: { card, qr }, hitoId: 'a', hitoko: '', today: date, now: 1182, ...o }; run('shimeru', { ...u, mita: shimeKazu(st, st.shime.length, u) }); };
const kami = (b = 0) => { const mae = JSON.stringify(st), d = hikami(st, b); assert.equal(JSON.stringify(st), mae); assert.ok(d.ok, d.msg); return d; };
const card = (d) => d.chigai?.gyo[1].slice(1);
const UE = { kazoe: 97356, card: 31900, qr: 30800, hitoko: '洗剤の買い置きが残り1本。' };
const dodai = (o = {}) => { kara0(); uri({ genkin: 9999 }, '2027-02-28'); uri({ genkin: 1000 }, D1); let c = 0;
  for (const [k, l] of [['genkin', [10000, 12000, 13500, 14000]], ['card', [5000, 7000, 8900, 11000]], ['qr', [15000, 15800]]]) for (const v of l) uri({ [k]: v }, D, 'c' + c++);
  tsu('tsukau', 'タオル用の洗剤', 1280); tsu('tsukau', 'お客さま用のお茶', 864); shime(D, { ...UE, ...o }); };
const BUN = (a, b = '') => `日締めに入る額は、${a}からこの日締めまでの分です。この間に返した額は引き、返金の取り消しで戻った額は足してあります。日締めを移した分は、移した先に入ります。${b}`, HAJIME = '数え始めて', MAE = '前の日締めの後', KAWARI = '締めた後の直しで、数が変わりました。';
const FUTATSU = '2つ以上の払い方で払った会計は、件数がそれぞれに入ります。', ZERO = '0円の会計は、合計の件数だけに入ります。';

t('1 絵11と同じ日の、紙の全部', () => { dodai(); assert.deepEqual(kami(), {
  ok: true, mise: 'サンプルサロン', hi: '2027年3月14日（日）', kawari: '', uri: '¥112,200', nin: '10人', ate: '¥11,220',
  kata: [['現金', '4件', '49,500', '5件', '50,500'], ['カード', '4件', '31,900', '4件', '31,900'], ['QR決済', '2件', '30,800', '2件', '30,800'], ['ポイント', '0件', '0', '0件', '0']], kei: ['合計', '10件', '112,200', '11件', '113,200'], kenBun: '', chigai: null,
  genkin: [['開けた時のお釣り', '50,000'], ['現金の売上', '49,500'], ['使ったお金', '−2,144'], ['あるはずの額', '97,356'], ['数えた額', '97,356']], sa: ['差額', '0'], ato: [['銀行に入れる額', '47,356'], ['明日のお釣り', '50,000']],
  tsukau: [['タオル用の洗剤', '1,280'], ['お客さま用のお茶', '864']], tsukauKei: ['合計', '2,144'], tasu: [], hitoko: '洗剤の買い置きが残り1本。', shimeta: '19:42 に締めました　青木' }); });
t('2 人数と1人あたり', () => { const f = (l) => { kara0(); for (const [y, c] of l) uri({ card: y }, D, c); shime(); const d = kami(); return [d.nin, d.ate]; };
  assert.deepEqual([f([[1000, 'c1'], [2000, 'c1'], [3000, null], [4000, null]]), f([[10000, 'c1'], [5000, 'c2'], [5000, 'c3']]), f([[3000, 'c1'], [3000, 'c2'], [4000, 'c3']])], [['3人', '¥3,333'], ['3人', '¥6,667'], ['3人', '¥3,333']]);
  kara0(); const u = uri({ card: 20000 }, D12); shime(D12); for (const c of ['c1', 'c2', 'c3']) uri({ card: 5000 }, D, c); hen(u, 20000, 'card', D); shime(); assert.deepEqual([kami(1).uri, kami(1).ate], ['−¥5,000', '−¥1,667']);
  kara0(); const w = uri({ card: 15 }, D12); shime(D12); uri({ card: 5 }, D, 'c1'); uri({ card: 5 }, D, 'c2'); hen(w, 15, 'card', D); shime(); assert.equal(kami(1).ate, '−¥3'); });
t('3 返金だけの日', () => { kara0(); const u = uri({ genkin: 5500 }, D12); shime(D12); hen(u, 5500, 'genkin', D); shime(); const d = kami(1); assert.deepEqual([d.nin, d.ate, d.uri, d.kata[0].slice(0, 3)], ['0人', '—', '−¥5,500', ['現金', '0件', '−5,500']]); });
t('4 件数の文', () => { kara0(); uri({ point: 500, genkin: 16000 }); shime(); let d = kami(); assert.deepEqual([d.kata[0][1], d.kata[3][1], d.kei[1], d.kenBun], ['1件', '1件', '1件', FUTATSU]);
  kara0(); uri({ card: 500, genkin: 500 }, D1); uri({ card: 100 }); shime(); assert.equal(kami().kenBun, FUTATSU);
  kara0(); uri({ card: 500, genkin: 500 }, '2027-02-28'); uri({ card: 100 }); shime(); uri({}, D15); assert.equal(kami().kenBun, ''); });
t('4b 0円の会計', () => { kara0(); uri({}); uri({ genkin: 1000, card: 1000 }); shime(); let d = kami(); assert.deepEqual([d.kata[0][1], d.kata[1][1], d.kei[1], d.kenBun], ['1件', '1件', '2件', FUTATSU + ZERO]);
  dodai(); uri({}); d = kami(); assert.deepEqual([d.kata.map((r) => r[1]), d.kei[1], d.nin, d.kenBun], [['4件', '4件', '2件', '0件'], '11件', '11人', ZERO]); });
t('5 差額と、銀行・レジに足す額', () => { dodai({ kazoe: 97856 }); assert.deepEqual([kami().sa[1], kami().ato[0]], ['＋500', ['銀行に入れる額', '47,856']]); dodai({ kazoe: 40000 }); assert.deepEqual([kami().sa[1], kami().ato[0]], ['−57,356', ['レジに足す額', '10,000']]); });
t('6 端末と合わない時の表', () => { dodai({ card: 32400 }); assert.deepEqual(kami().chigai, { atama: ['', '3月14日の売上', '日締めに入る額', '端末の合計', '端末との差'], gyo: [['現金', '49,500', '49,500', '', ''], ['カード', '31,900', '31,900', '32,400', '＋500'], ['QR決済', '30,800', '30,800', '30,800', '0']], bun: BUN(HAJIME) });
  dodai({ card: 31400 }); assert.equal(card(kami())[3], '−500'); dodai({ card: null }); assert.deepEqual(card(kami()), ['31,900', '31,900', '打っていません', '—']); kara0(); uri({ genkin: 100 }); shime(); assert.equal(kami().chigai, null); });
t('7 締めた後に入った現金', () => { dodai(); uri({ genkin: 1000 }); const d = kami(); assert.deepEqual([d.uri, d.kei[1], d.kata[0].slice(1, 3), d.genkin[1], d.kawari, d.chigai.gyo[0], d.chigai.bun], ['¥113,200', '11件', ['5件', '50,500'], ['現金の売上', '49,500'], KAWARI, ['現金', '50,500', '49,500', '', ''], BUN(HAJIME)]); });
t('7b 締めた後に入ったカード', () => { dodai(); uri({ card: 3300 }); assert.deepEqual(card(kami()), ['35,200', '31,900', '31,900', '0']); });
const futsuka = (p) => { kara0(); uri({ genkin: 100 }, D12); shime(D12); uri(p, D13); uri({ card: 31900 }); shime(D, { card: 31900 }); return kami(1); };
t('7c 締めない日が挟まる', () => { const d = futsuka({ card: 5500 }); assert.deepEqual([card(d), d.chigai.bun, d.kata[1][2]], [['31,900', '37,400', '31,900', '−5,500'], BUN(MAE, '3月13日の分も入っています。'), '31,900']); });
t('7d 挟まる日がポイントだけ', () => assert.equal(futsuka({ point: 3000 }).chigai, null));
t('7e 返金を会計の日から引く店', () => { kara0({ henkinHi: 'moto' }); const u = uri({ card: 31900 }, D12); shime(D12, { card: 31900 }); hen(u, 5500, 'card', D); assert.deepEqual(card(kami()), ['26,400', '31,900', '31,900', '0']); });
t('7f 締めた後にお金が戻った返金', () => { kara0(); const u = uri({ card: 31900 }, D10); shime(D10, { card: 31900 }); hen(u, 5500, 'card', D); shime(D, { card: -5500 }); modoru(u, D16); shime(D16, { card: 5500 }); assert.deepEqual(card(kami(2)), ['0', '5,500', '5,500', '0']); });
t('7g 前の日締めへ移した会計', () => { kara0(); uri({ genkin: 100 }); shime(); const u = uri({ card: 3300 }, D15); shime(D15); run('kaiUtsusu', { nani: 'uri', id: u, kai: 0, smn: 1, shimeKai: kaiOf(st.shime) }); assert.deepEqual([card(kami(1)), kami(0).chigai.bun], [['3,300', '0', '打っていません', '—'], BUN(HAJIME, '3月15日の分も入っています。')]); });
t('7h 数え始めた日より前の会計・日の並びは古い順', () => { kara0(); uri({ card: 7000 }, D10); uri({ card: 100 }); shime(D, { card: 100 }); assert.equal(kami().chigai, null);
  kara0(); uri({ genkin: 100 }, D12); shime(D12); const u = uri({ card: 500 }, D13); hen(u, 500, 'card', D13); shime(D, { card: 0 }); assert.deepEqual([card(kami(1)), kami(1).chigai.bun], [['0', '0', '0', '0'], BUN(MAE, '3月13日の分も入っています。')]);
  kara0(); uri({ genkin: 100 }, D10); shime(D10); uri({ card: 1 }, D12); uri({ card: 2 }, D13); uri({ card: 3 }); shime(D, { card: 6 }); assert.ok(kami(1).chigai.bun.endsWith('入ります。3月12日・3月13日の分も入っています。')); });
t('8 月の合計だけが変わった', () => { dodai(); uri({ genkin: 1000 }, D1); const d = kami(); assert.deepEqual([d.uri, d.kei[4], d.kawari], ['¥112,200', '114,200', KAWARI]); });
t('9 夜中と年またぎ・数え始めた日', () => { dodai({ today: D15, now: 10 }); assert.equal(kami().shimeta, '3月15日 0:10 に締めました　青木'); kara0(); uri({ card: 1 }, '2027-12-31'); shime('2027-12-31', { today: '2028-01-01', now: 10 }); assert.equal(kami().shimeta, '2028年1月1日 0:10 に締めました　青木');
  dodai({ kara: '2027-03-13' }); assert.deepEqual([kami().genkin[0], kami().genkin[1]], [['数え始めた日', '3月13日'], ['開けた時のお釣り', '50,000']]); });
t('10 足した・抜いた・返した・ほかの日の買い物', () => { kara0(); const u = uri({ genkin: 49500 }); tsu('tsukau', '洗剤', 2144); tsu('ireru', '両替', 10000); tsu('dasu', '店主へ', 3000); hen(u, 2000, 'genkin', D); shime(D, { kazoe: 102356 }); let d = kami();
  assert.equal(d.chigai, null); assert.deepEqual([d.genkin, d.sa[1], d.tasu], [[['開けた時のお釣り', '50,000'], ['現金の売上', '49,500'], ['返したお金', '−2,000'], ['使ったお金', '−2,144'], ['足したお金', '10,000'], ['抜いたお金', '−3,000'], ['あるはずの額', '102,356'], ['数えた額', '102,356']], '0', [['両替', '＋10,000'], ['店主へ', '−3,000']]]);
  kara0(); uri({ genkin: 1 }, D12); shime(D12); tsu('tsukau', '布', 300, D13); shime(); assert.deepEqual(kami(1).tsukau, [['布（3月13日）', '300']]); assert.equal(kami(1).chigai, null); });
t('11 読めない時は断りだけ', () => { dodai(); st.sales[0].total = 'x'; const d = hikami(st, 0); assert.deepEqual([d, hikamiHtml(d, String)], [{ ok: false, msg: '読めない会計があります。' }, '']); assert.equal(hikami(st, 5).ok, false); });
t('12 字は全部 esc を通す・全部の字が紙に在る', () => { dodai({ card: 1, hitoko: '<u>5' }); st.shop.name = '<u>1'; st.tsukai[0].na = '<u>2'; st.shime[0].hitoName = '<u>3'; const d = kami(), esc = (s) => String(s).replaceAll('<', '&lt;'), h = hikamiHtml(d, esc);
  for (const v of ['<u>1', '<u>2', '<u>3', '<u>5']) assert.ok(!h.includes(v) && h.includes(esc(v)), v);
  for (const v of [d.kawari, d.hi, d.uri, d.nin, d.ate, d.shimeta, d.chigai.bun, ...[...d.kata, d.kei, ...d.chigai.gyo, d.chigai.atama, ...d.genkin, d.sa, ...d.ato, ...d.tsukau, d.tsukauKei].flat()]) assert.ok(h.includes(esc(v)), v);
  kara0(); uri({ card: 1 }); shime(D, { card: 1 }); const k = hikamiHtml(kami(), esc); assert.ok(k.includes('ありません') && !k.includes('ひとこと') && !k.includes('違い') && !k.includes('足した・')); });
if (n !== 20 || all !== 20) process.exitCode = 1;
console.log(`日締めの紙の中身 ${n}/20`);
