// 売上報告書の紙の並べ方（定め＝docs/uriage-h2a1.md）。位置の正解＝絵12 を描いて測った e12-ichi.json、字と額の正解＝手で書いた一覧
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply } from '../js/ops.js';
import { goukei } from '../js/regi.js';
import { shimeKazu } from '../js/shime.js';
import { nyukinNokori } from '../js/nyukin.js';
import { uriageHoukoku, uriageKumu, narabeU } from '../js/uriagekami.js';
import { uriageKami, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami } from '../js/uriagehoukoku.js';
import { haba, kasanari } from './uriage-ransu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const G = (src, kbn, price) => ({ src, menuId: src === 'menu' ? 'm' : null, kbn, name: src, price, qty: 1, staffId: src === 'disc' ? null : 'a', staffName: src === 'disc' ? null : '青木', rate: 10 });
const mise = (name = 'サンプルサロン') => {
  let no = 0, st = { v: 1, shop: { name, open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru', henkinHi: 'kaeshita' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] };
  const op = (na, a) => { const r = apply(st, na, { hitoId: 'a', now: 700, ...a }); assert.ok(r.ok || r.kiku, na + '：' + r.msg); if (r.kiku) return op(na, { ...a, mitometa: r.kiku }); st = r.state; };
  return { get st() { return st; }, set st(v) { st = v; },
    uru: (date, pays, { shohin = 0, hiku = 0 } = {}) => { // 施術＝残り
      const uri = Object.values(pays).reduce((a, b) => a + b, 0), lines = [G('menu', 'sejutsu', uri + hiku - shohin), ...(shohin ? [G('menu', 'shohin', shohin)] : []), ...(hiku ? [G('disc', 'sejutsu', -hiku)] : [])], g = goukei(lines);
      st.sales.push({ id: 's' + ++no, type: 'uri', date, time: 600, bookingId: null, custId: null, staffId: 'a', staffName: '青木', waribiki: 'wakeru', lines, total: g.total, tax: g.tax, pays: { genkin: 0, card: 0, qr: 0, point: 0, ...pays }, azukari: pays.genkin || null, otsuri: pays.genkin ? 0 : null, ...(st.shime.length && { smn: st.shime.length }) });
    },
    ire: (today, yen, shurui = 'kai', kind = 'tsukau', ritsu = 10) => op('tsukaiIre', { id: 't' + ++no, kind, date: today, na: 'x', mise: '', shurui, ritsu, yen, today }),
    shime: (date, kazoe, asu, o = {}) => { const a = { date, kara: null, moto: null, sumi: null, kazoe, asu, tan: { card: null, qr: null }, ...o }; op('shimeru', { id: 'z' + ++no, hitoko: '', ...a, mita: shimeKazu(st, st.shime.length, a), today: date, now: 1200 }); },
    yame: (today) => op('shimeYame', { id: st.shime.at(-1).id, today }),
    nyu: (kata, kara, made, uri, yen) => { const m = nyukinNokori(st, { kata, kara, made }); assert.ok(m.ok, m.msg); op('nyukinIre', { id: 'n' + ++no, kata, kara, made, uri, yen: yen ?? uri, date: made, mita: m.nokori, ...(yen === null && { zen: true }), today: '2027-04-01', now: 900 }); } };
};
const M = '2027-03', NOW = '2027-04-05', HAJIME = { moto: 50000, kara: '2027-03-01' };
// 日ごとの売上の紙（uriagehibi.test.mjs で見る）と、ページの番号を外した残り
const mae = (mai) => mai.filter((l) => !l.some((o) => o.ji === '日ごとの売上')).map((l) => l.filter((o) => !/ページ$/.test(o.ji ?? '')));
const dasu = (q, tsuki = M, today = NOW, renshu = false) => { const mae = JSON.stringify(q.st), r = uriageHoukoku(q.st, tsuki, today, haba, renshu); assert.equal(JSON.stringify(q.st), mae, 'st が変わった'); return r; };
const kami = (...a) => { const r = dasu(...a); assert.ok(r.ok, r.msg); kasanari(r.mai); return mae(r.mai); };
const ji = (mai) => mai.flatMap((l) => l.filter((o) => o.ji !== undefined && !o.suke).map((o) => o.ji));
// 見出し a から見出し b の手前まで（b が無ければ終わりまで）の字
const setsu = (mai, a, b) => { const l = ji(mai), i = l.indexOf(a), j = b ? l.indexOf(b) : l.length; assert.ok(i >= 0 && j > i, a + '〜' + b + '：' + l.join('｜')); return l.slice(i + 1, j); };
const eMonth = () => { // 絵12 の3月：会計275・現金71・カード132・QR72・ポイント11
  const q = mise(); let i = 0; const PT = [700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 1000];
  const uru = (date, kata, ken, yen, owari) => { for (let k = 0; k < ken; k++, i++) { const g = kata === 'genkin'; q.uru(date, { [kata]: k < ken - 1 ? yen : owari, ...(g && PT[k] && { point: PT[k] }) }, { shohin: g && k < 24 ? 3300 : 0, hiku: g && k < 13 ? 1100 : 0 }); } };
  q.shime('2027-02-28', 50000, 50000, { moto: 50000, kara: '2027-02-28' });
  uru('2027-03-15', 'card', 66, 8500, 14000); uru('2027-03-15', 'qr', 36, 9200, 11300); q.shime('2027-03-15', 50000, 50000);
  uru('2027-03-31', 'card', 66, 11000, 15800); uru('2027-03-31', 'qr', 36, 10000, 15000); uru('2027-03-31', 'genkin', 71, 9600, 12800); assert.equal(i, 275);
  for (let k = 0; k < 10; k++) q.ire('2027-03-31', 1800); q.ire('2027-03-31', 764); for (let k = 0; k < 4; k++) q.ire('2027-03-31', 620, 'kotsu');
  q.shime('2027-03-31', 713256, 78100); // あるはず 713,556・数えた額 −300・銀行へ 635,156
  q.nyu('card', '2027-03-01', '2027-03-15', 566500, 549505); q.nyu('qr', '2027-03-01', '2027-03-15', 333300, 326634); return q;
};
t('絵12 の月：絵と同じ字が、同じ所・大きさ・太さ・色で出る', () => {
  const E = JSON.parse(readFileSync(new URL('./e12-ichi.json', import.meta.url), 'utf8')).ji, KAWARI = { '3/31 に数えた額': 'レジに残った額（3/31）', 差額: '差額（3/31 まで）', 'カード・QR・ポイントの入金（3月の売上の分）': 'カード・QRの入金（3月に終わる期間の分）' };
  // コンサルの決めで絵から変わった所：上の名3つ・受け取りの「ポイント（お店）」・入金の表にポイントの行が無い（下の2行は30上がり、合計は8,000少ない）
  const KEI = { '2,003,600': '1,995,600', '1,103,800': '1,095,800' }, seikai = E.filter(([, , y]) => Math.abs(y - 817.42) > 1).map(([s, x, y, w, size, futo, iro]) => {
    const j = KAWARI[s] ?? (s === 'ポイント' ? 'ポイント（お店）' : y > 830 && KEI[s]) ?? s, t2 = (j || s).replace(/－/g, '−'); return { ji: t2, x, migi: x + w, y: y > 830 ? y - 30 : y, size, futo, iro }; });
  // 税率ごとの額（docs/uriage-h5.md）は絵に無い節＝「現金で使ったお金」の 147 下（見出し53＋2行60＋合計34）に、同じ欄で並ぶ。ほかの字は1つも動かない
  for (const [s, migi, y, futo, size = 12.5] of [['使ったお金の税率ごとの額（税込）', null, 578.3, true, 14], ['10%', null, 607.17, false], ['15件', 618.02, 607.17, false], ['21,244', 730, 607.17, false], ['合計', null, 639.67, true], ['21,244', 730, 639.67, true]]) seikai.push({ ji: s, x: 419, migi, y, size, futo, iro: '1C1C1C' });
  const HABA = new Map(E.map(([s, , , w, size]) => [s.replace(/－/g, '−') + size, w])), zen = uriageHoukoku(eMonth().st, M, NOW, (s, size) => HABA.get(s + size) ?? haba(s, size), false).mai, mai = mae(zen); assert.equal(zen.length, 2); assert.equal(zen[0].at(-1).ji, '1 / 2 ページ'); assert.equal(mai.length, 1); const l = mai[0].filter((o) => o.ji !== undefined); assert.equal(l.length, seikai.length, ji(mai).join('｜'));
  for (const e of seikai) {
    const o = l.find((v) => v.ji === e.ji && Math.abs(v.y + v.taka / 2 - e.y) <= 1.5 && Math.abs(v.yose === 'r' ? v.x - e.migi : v.x - e.x) <= 1.5);
    assert.ok(o, `絵の所に無い：${e.ji} ${e.x}〜${e.migi},${e.y}｜` + l.filter((v) => v.ji === e.ji).map((v) => `${v.yose}${v.x},${v.y + v.taka / 2}`)); assert.ok(Math.abs(o.size - e.size) < 0.26, e.ji + ' の大きさ ' + o.size); assert.equal(o.futo, e.futo, e.ji); assert.equal(o.iro, e.iro, e.ji); l.splice(l.indexOf(o), 1);
  }
  assert.deepEqual(l, []);
});
const kosoku = () => { const q = mise(); q.uru('2027-03-15', { genkin: 10000 }); q.shime('2027-03-15', 59700, 59700, HAJIME); q.uru('2027-03-17', { genkin: 10300 }); q.shime('2027-03-17', 70000, 50000); return q; };
const GENKIN = ['月初めの現金', '50,000', '現金の売上', '20,300', '現金で使ったお金', '0', '銀行に入れた額', '−20,000', 'あるはずの額', '50,300', 'レジに残った額（3/17）', '50,000', '差額（3/17 まで）', '−300'], NAMAE = 'レジの現金の動き', TSUKAU = '現金で使ったお金';
const genkin = (mai) => { const l = ji(mai), i = l.indexOf(NAMAE), j = l.findIndex((s, k) => k > i && s.startsWith('カード・QRの入金')); assert.ok(i >= 0 && j > i); const u = l.slice(i + 1, j); return u.slice(0, u.lastIndexOf(TSUKAU)); };
const hajimeta = (l) => ['3/1 に数え始めた額', ...l.slice(1)];
t('月の途中・月末を締めていない月：最後の日締めの日付で、残った額と差額を出す', () => {
  const q = kosoku(); let mai = kami(q, M, '2027-03-20'); assert.deepEqual(genkin(mai), hajimeta(GENKIN)); assert.ok(ji(mai).includes('サンプルサロン　2027年3月1日〜20日'));
  q.uru('2027-03-31', { card: 5000 }); mai = kami(q); assert.deepEqual(genkin(mai), ['31日は締めていません', ...hajimeta(GENKIN)]); assert.ok(ji(mai).includes('サンプルサロン　2027年3月1日〜31日'));
  const w = mise(); w.uru('2027-03-01', { card: 100 }); mai = kami(w, M, '2027-03-01'); assert.ok(ji(mai).includes('サンプルサロン　2027年3月1日')); // 1日だけ
  const v = kosoku(); v.uru('2027-04-01', { genkin: 700 }); v.shime('2027-04-01', 50700, 50700); assert.deepEqual(genkin(kami(v, '2027-04')).slice(0, 4), ['月初めの現金', '50,000', '現金の売上', '700']); // 3月の残った額と同じ
});
t('足した・抜いた・レジに足した額は在る時だけ。分からない額は「―」', () => {
  const q = mise(); q.ire('2027-03-10', 3000, null, 'ireru'); q.ire('2027-03-10', 500, null, 'dasu'); q.ire('2027-03-10', 200, 'hoka'); q.shime('2027-03-10', 52300, 53000, HAJIME);
  assert.deepEqual(genkin(kami(q)), ['3/1 に数え始めた額', '50,000', '現金の売上', '0', '現金で使ったお金', '−200', '足したお金', '3,000', '抜いたお金', '−500', '銀行に入れた額', '0', 'レジに足した額', '700', 'あるはずの額', '53,000', 'レジに残った額（3/10）', '53,000', '差額（3/10 まで）', '0']);
  const w = kosoku(); w.yame('2027-03-17'); w.shime('2027-03-17', 70000, 50000, { sumi: 0 }); w.st = structuredClone(w.st); w.st.shime.at(-1).sumi = null;
  assert.deepEqual(genkin(kami(w)).slice(6), ['銀行に入れた額', '―', 'あるはずの額', '―', 'レジに残った額（3/17）', '50,000', '差額（3/17 まで）', '―']);
});
t('差額が多い時は＋（日締めの紙と同じ）', () => { const q = mise(); q.shime('2027-03-05', 50300, 50300, HAJIME); assert.deepEqual(genkin(kami(q)).slice(-2), ['差額（3/5 まで）', '＋300']); });
t('日締めが1回も無い月：締めていない日の知らせだけ。「・」の後で折り、字は欠けない', () => {
  const q = mise(); q.uru('2027-02-28', { card: 100 }); q.shime('2027-02-28', 50000, 50000, { moto: 50000, kara: '2027-02-28' }); for (let d = 1; d <= 30; d++) q.uru(`${M}-${String(d).padStart(2, '0')}`, { card: 100 });
  const l = genkin(kami(q)); assert.equal(l.join(''), Array.from({ length: 30 }, (_, i) => `${i + 1}日`).join('・') + 'は締めていません'); assert.ok(l.length > 2 && l.slice(0, -1).every((s) => s.endsWith('日・')), l.join('｜'));
  const w = mise(); w.uru('2027-03-05', { card: 100 }); assert.ok(!ji(kami(w)).includes(NAMAE)); // 日締めを使っていない店は、見出しごと無い
});
const nyuJi = (q) => setsu(kami(q), 'カード・QRの入金（3月に終わる期間の分）').slice(4), SHITA = 'まだの額は、手数料を引く前の額です。';
t('入金：未記入だけ＝手数料「―」・混ざる・戻りが多い手数料は「+」', () => {
  const q = mise(); q.uru('2027-03-05', { card: 50000 }); q.uru('2027-03-06', { qr: 3000 }); q.nyu('card', '2027-03-01', '2027-03-15', 50000, null);
  const M1 = (s) => `入金された額のうち、通帳の額が未記入：${s}（手数料に入っていません）`, ato = (l) => { const i = l.indexOf(SHITA); return [l.slice(0, i), l.slice(i + 1).join('')]; };
  assert.deepEqual(ato(nyuJi(q)), [['カード', '50,000', '―', '50,000', '0', 'QR決済', '3,000', '0', '0', '3,000', '合計', '53,000', '―', '50,000', '3,000'], M1('カード 1件 50,000')]);
  q.uru('2027-03-20', { card: 10000 }); q.nyu('card', '2027-03-16', '2027-03-31', 10000, 9700); q.nyu('qr', '2027-03-01', '2027-03-15', 3000, null);
  assert.deepEqual(ato(nyuJi(q)), [['カード', '60,000', '−300', '59,700', '0', 'QR決済', '3,000', '―', '3,000', '0', '合計', '63,000', '−300', '62,700', '0'], M1('カード 1件 50,000・QR決済 1件 3,000')]);
  const w = mise(); w.uru('2027-03-05', { card: 40000 }); w.nyu('card', '2027-03-01', '2027-03-15', 40000, 41000);
  assert.deepEqual(nyuJi(w), ['カード', '40,000', '+1,000', '41,000', '0', 'QR決済', '0', '0', '0', '0', '合計', '40,000', '+1,000', '41,000', '0', SHITA]);
});
t('読めない表は、見出しの下に断りの字だけ（数は出さない）。ほかの表は出す。会計が読めなければ紙を出さない', () => {
  const KN = 'カード・QRの入金', f = (g) => { const q = kosoku(); q.uru('2027-03-17', { card: 800 }); q.st = structuredClone(q.st); g(q.st); return q; };
  let mai = kami(f((s) => { s.shime[0].kazoe = 'x'; })); assert.deepEqual(genkin(mai), ['読めない日締めがあります。']); assert.deepEqual(setsu(mai, '受け取りの内訳', NAMAE).slice(0, 3), ['現金', '2件', '20,300']); assert.ok(ji(mai).includes(KN + '（3月に終わる期間の分）'));
  mai = kami(f((s) => { s.tsukai = [{}]; })); const D = 'レジの出し入れの記録を読めません。'; assert.deepEqual(ji(mai).filter((s) => s === D).length, 2); assert.deepEqual(genkin(mai), [D]);
  mai = kami(f((s) => { s.nyukin = [{}]; })); const l = setsu(mai, KN); assert.ok(l.length >= 1 && !/\d/.test(l.join('')), l.join('｜')); assert.deepEqual(genkin(mai), hajimeta(GENKIN));
  const r = dasu(f((s) => { s.sales[0].total = 1; })); assert.deepEqual(r, { ok: false, msg: '読めない会計があります。' });
});
t('何も無い月＝1文だけ。使ったお金・締め・入金のどれか1つでも在れば普通の紙', () => {
  const KARA = 'この月の会計はまだありません', q = mise(); assert.deepEqual(ji(kami(q)), ['売上報告書', 'サンプルサロン　2027年3月1日〜31日', '売上（税込）', '¥0', '売上に含まれる消費税（10%）', '¥0', '税抜き', '¥0', KARA]);
  const w = mise(); w.ire('2027-03-05', 100); w.st.shime.length || assert.ok(!ji(kami(w)).includes(KARA)); const v = mise(); v.shime('2027-03-05', 50000, 50000, HAJIME); assert.ok(!ji(kami(v)).includes(KARA));
  const u = mise(); u.st.shop.name = ''; assert.equal(ji(kami(u))[1], '—　2027年3月1日〜31日');
  assert.equal(dasu(q, '2027-05').msg, '先の月の売上報告書は出せません。');
});
const RITSU = '使ったお金の税率ごとの額（税込）', ato = (mai, na, n) => { const l = ji(mai), i = l.indexOf(na); assert.ok(i >= 0, na); return l.slice(i + 1, i + 1 + n); };
t('税率ごとの額：4つの税率・左より高い時は下の節が下がる・使ったお金が無い月は出ない・読めない時と合わない時は出さない', () => {
  const q = mise(), M4 = '2027-04', T = '2027-05-01', y = (mai, na) => mai[0].find((o) => o.ji === na).y; q.uru('2027-04-05', { genkin: 50000 }); q.shime('2027-04-05', 100000, 50000, { moto: 50000, kara: '2027-04-01' });
  const mae0 = mae(kami(q, M4, T)); assert.ok(!ji(mae0).includes(RITSU));
  q.ire('2027-04-06', 1100, 'kai', 'tsukau', 10); q.ire('2027-04-06', 540, 'kotsu', 'tsukau', 8); q.ire('2027-04-06', 101, 'hoka', 'tsukau', 1); q.ire('2027-04-06', 30, 'hoka', 'tsukau', 0); q.ire('2027-04-06', 20, 'kai', 'tsukau', 10); q.shime('2027-04-06', 48209, 48209);
  const a = kami(q, M4, T); kasanari(a); assert.deepEqual(ato(a, RITSU, 14), ['10%', '2件', '1,120', '8%', '1件', '540', '1%', '1件', '101', '税なし', '1件', '30', '合計', '1,791']);
  const NY = 'カード・QRの入金（4月に終わる期間の分）', h = 53 + 3 * 30 + 34 + 53 + 4 * 30 + 34, hidari = 53 + 6 * 30 + 34; assert.ok(Math.abs(y(a, NY) - y(a, NAMAE) - h) < 0.01); assert.ok(Math.abs(y(mae0, NY) - y(mae0, NAMAE) - hidari) < 0.01); assert.ok(Math.abs(y(a, RITSU) - y(a, NAMAE) - (53 + 3 * 30 + 34)) < 0.01);
  const st = q.st, H = [uriageKami, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami].map((f) => f(st, M4, T)), D = { ok: false, naze: '使ったお金の税率の合計が合いません。' }, [u, g, , s, , n2] = H;
  const d = uriageKumu(st, M4, { u, g, t: D, s, c: D, n: n2 }, haba, false).mai; kasanari(d); assert.ok(!ji(d).includes(RITSU)); assert.deepEqual(ji(d).filter((v) => v === D.naze).length, 2); assert.deepEqual(genkin(d), [D.naze]);
  const w = structuredClone(st); w.tsukai[0].yen = -1; assert.ok(!ji(kami({ st: w }, M4, T)).includes(RITSU));
});
t('練習の印・渡し忘れ・長い店名・壊れた字の幅', () => {
  const q = eMonth(); assert.ok(kami(q, M, NOW, true).every((l) => l.some((o) => o.ji === '練習' && o.suke))); assert.ok(!kami(q)[0].some((o) => o.suke));
  assert.throws(() => uriageHoukoku(q.st, M, NOW, haba), /練習中かどうか/); assert.throws(() => uriageHoukoku(q.st, M, NOW, () => NaN, false), /幅が数でない/);
  q.st.shop.name = 'とても長い名前の美容室'.repeat(5); const mai = kami(q); assert.ok(ji(mai).join('').includes(q.st.shop.name)); assert.ok(ji(mai).includes('2027年3月1日〜31日'));
});
const KUMI = (v, gyo = 4) => ({ na: '売上の内訳', gyo: Array.from({ length: gyo }, () => ({ na: 'QR決済', ken: '9,999件', v })), kei: { na: '合計', v } });
const D0 = (o) => ({ mise: 'x', tsuki: '2027年3月1日〜31日', total: 1, migi: [], kara: false, dan: [[KUMI('1'), KUMI('1')]], nyukin: null, ...o });
t('12桁の額は縮めて収める。収まらない額・名・1枚を超える表は止める', () => {
  const V = '−999,999,999,999', R4 = [V, V, V, V]; const mai = narabeU(D0({ total: 999999999999, dan: [[KUMI(V), KUMI(V)]] }), haba, false).mai; kasanari(mai); assert.equal(ji(mai).filter((s) => s === V).length, 10);
  const r = narabeU(D0({ nyukin: { na: 'カード・QRの入金', atama: ['売上', '手数料', '入金された額', 'まだの額'], gyo: [{ na: 'カード', retsu: R4 }], kei: { na: '合計', retsu: R4 } } }), haba, false); kasanari(r.mai);
  assert.throws(() => narabeU(D0({ dan: [[KUMI('9'.repeat(30)), KUMI('1')]] }), haba, false), /額が欄に入らない/); assert.throws(() => narabeU(D0({ dan: [[{ ...KUMI('1'), gyo: [{ na: '長'.repeat(20), v: '1' }] }, null]] }), haba, false), /名が欄に入らない/);
  assert.throws(() => narabeU(D0({ dan: [[KUMI('1', 40), null]] }), haba, false), /紙に入らない/);
});
t('入らない組は見出しごと次の紙へ（左右一緒）・ページの番号', () => {
  const mai = narabeU(D0({ dan: [[KUMI('1', 20), KUMI('1', 3)], [KUMI('2', 3), KUMI('3', 9)]] }), haba, false).mai; kasanari(mai); assert.equal(mai.length, 2);
  const j = (k) => mai[k].filter((o) => o.ji !== undefined).map((o) => o.ji); assert.equal(j(0).filter((s) => s === '1').length, 25); assert.ok(!j(0).includes('2') && !j(0).includes('3')); assert.equal(j(1).filter((s) => s === '2').length, 4); assert.equal(j(1).filter((s) => s === '3').length, 10); assert.equal(j(0).at(-1), '1 / 2 ページ'); assert.equal(j(1).at(-1), '2 / 2 ページ');
});
console.log(`売上報告書の紙 ${n}/${all}`);
