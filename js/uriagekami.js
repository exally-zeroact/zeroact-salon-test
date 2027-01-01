// 売上報告書の紙（絵12 v4）。数は uriagehoukoku.js の物を字にするだけで、足し引きしない（違いの表のカード＋QRと、出す前の足し合わせの門だけ足す）・書かない。台紙＝kamiban.js。定め＝docs/uriage-h2a1.md・違いの表は uriage-h2a2.md・日ごとの売上は uriage-h4.md・税率ごとの額は uriage-h5.md
import { uriageKami, genkinKami, tsukattaKami, shimeteNai, genkinChigai, nyukinKami } from './uriagehoukoku.js';
import { dow } from './ops.js';
import { makeKami, SUB, LINE, L, R, SHITA, CHU, kazu, yen } from './kamiban.js';
const HIROI = 311, MIGI = R - HIROI, KEN = 0.64, RETSU = [0.43, 0.62, 0.81, 1].map((v) => L + (R - L) * v), MI = '―', NICHI = '9A3B2C', HI_TAKA = 27; // 日ごとの行は27＝31日と2行の店名で1枚に入る高さ
const UKE = { genkin: '現金', card: 'カード', qr: 'QR決済', pointato: 'ポイント', point: 'ポイント（お店）', pointfumei: 'ポイント', cardqr: 'カード・QR' }, NYU = { ...UKE, point: 'ポイント' }, SHU = { kai: '買い出し', kotsu: '交通費', hoka: 'ほか' }, RITSU = { 10: '10%', 8: '8%', 1: '1%', 0: '税なし' };
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`, hiJi = (d) => `${+d.slice(8)}日`, sen = (n) => (n === null ? MI : kazu(n)), hiku = (n) => (n === null ? MI : kazu(-n || 0)); // || 0 は −0 を 0 に
const tesuJi = (n) => (n !== null && n < 0 ? '+' : '') + hiku(n); // 戻った額の方が多い手数料は＋（入金の画面と同じ）
const ng = (msg) => ({ ok: false, msg }), ng2 = (naze) => ({ ok: false, naze });

function genkinSetsu(g, hi) {
  const s = { na: 'レジの現金の動き', chu: hi.length ? [hi.map(hiJi), 'は締めていません'] : null, gyo: [] };
  if (!g) return hi.length ? s : null;
  const o = (na, v) => s.gyo.push({ na, v });
  o(g.kazoeHajime ? `${md(g.kazoeHajime)} に数え始めた額` : '月初めの現金', sen(g.moto)); o('現金の売上', sen(g.uri)); o('現金で使ったお金', hiku(g.tsukau));
  if (g.ire) o('足したお金', sen(g.ire));
  if (g.dasu) o('抜いたお金', hiku(g.dasu));
  o('銀行に入れた額', hiku(g.ginIre));
  if (g.ginTasu) o('レジに足した額', sen(g.ginTasu));
  o('あるはずの額', sen(g.aru));
  o(`レジに残った額（${md(g.hi)}）`, sen(g.nokotta)); s.kei = { na: `差額（${md(g.hi)} まで）`, v: (g.sa > 0 ? '＋' : '') + sen(g.sa) }; // 多い時の＋は日締めの紙と同じ
  return s;
}
const nyuNa = (n) => 'カード・QR' + (n.gyo.some((g) => g.kata === 'point') ? '・ポイント' : ''); // 入金の表と違いの表の題
function nyukinSetsu(n, tsuki) {
  const retsu = (g) => [sen(g.uri), tesuJi(g.tesu), sen(g.haitta), sen(g.mada)], mi = n.gyo.filter((g) => g.mikinyu[0]).map((g) => `${NYU[g.kata]} ${kazu(g.mikinyu[0])}件 ${kazu(g.mikinyu[1])}`);
  return { na: `${nyuNa(n)}の入金（${+tsuki.slice(5)}月に終わる期間の分）`, atama: ['売上', '手数料', '入金された額', 'まだの額'], gyo: n.gyo.map((g) => ({ na: NYU[g.kata], retsu: retsu(g) })), kei: { na: '合計', retsu: retsu(n.kei) },
    ato: ['まだの額は、手数料を引く前の額です。', ...(mi.length ? [`入金された額のうち、通帳の額が未記入：${mi.join('・')}（手数料に入っていません）`] : [])] };
}

// 違いの表。月の名＝隣は「次の月」「前の月」、離れたら「5月」、年も違えば「2026年11月」
const tsukiNa = (t, tsuki) => { const [y, m] = t.split('-').map(Number), [y0, m0] = tsuki.split('-').map(Number), sa = (y - y0) * 12 + m - m0; return sa === 1 ? '次の月' : sa === -1 ? '前の月' : (y === y0 ? '' : y + '年') + m + '月'; };
// [向き, 名]。向き＝上（受け取り）から足すと下（太字）になる符号。u＝売上か、使ったお金か
const CHIGAI = { ato: [-1, (t) => t + 'の日締めに入る分'], mada: [-1, () => 'まだ締めていない分'], maeshime: [-1, (t) => t + 'の日締めに入った分'], kazoemae: [-1, () => '数え始める前の分'], mae: [1, (t, u) => t + (u ? 'の売上の分' : 'に使った分')], saki: [1, (t, u) => t + (u ? 'の売上の分' : 'に使った分')], modori: [1, () => '取り消した返金の分'] };
const ZURE = [['mae', 1, '前の月までの売上の分'], ['saki', 1, '次の月からの売上の分'], ['ato', -1, '次の月からの入金に入る分'], ['sumi', -1, '前の月までの入金に入った分'], ['henkin', -1, '月をまたいだ返金の分']];
// ue・shita・gyo の1つ＝[名, 数]。24行ずつに切った組の並びを返す。上から足して太字と違えば null（呼ぶ側が断りの字にする）
export function chigaiHyou(na, ue, gyo, shita) {
  if (gyo.reduce((n, [, v]) => n + v, ue[1]) !== shita[1]) return null;
  const ji = ([na, v]) => ({ na, v: kazu(v) }), l = [];
  for (let i = 0; i < gyo.length; i += 24) l.push({ na: na + (i ? '（続き）' : ''), gyo: [...(i ? [] : [ue]), ...gyo.slice(i, i + 24)].map(ji) });
  if (l.length) l.at(-1).kei = ji(shita);
  return l;
}
const chigaiGyo = (l, tsuki, uri) => l.map((v) => { const [muki, na] = CHIGAI[v.shu]; return [na(v.tsuki && tsukiNa(v.tsuki, tsuki), uri), muki * v.yen]; });
// H1 の答えから、違いの表3つと断り（gNg＝現金の節・nNg＝入金の節。断る節の表は出さない）
export function chigaiDan({ u, t, g, c, n, gDame }, tsuki) {
  const uke = (k) => u.uke.find((v) => v.kata === k)?.yen ?? 0, ch = !gDame && c.chigai; // ch が無い＝日締めの無い月（比べる表が無い）
  const hyou = ch ? [chigaiHyou('現金の売上の違い', ['受け取りの現金', uke('genkin')], chigaiGyo(ch.uri, tsuki, true), ['レジの現金の売上', g.genkin.uri]), chigaiHyou('使ったお金の違い', ['使ったお金', t.kei], chigaiGyo(ch.tsukau, tsuki, false), ['レジで使ったお金', g.genkin.tsukau])] : [[], []];
  const zure = n.ok ? chigaiHyou(nyuNa(n) + 'の売上の違い', ['受け取りの' + nyuNa(n), uke('card') + uke('qr') + uke('pointato')], ZURE.filter(([k]) => n.zure[k]).map(([k, muki, na]) => [na, muki * n.zure[k]]), ['入金の表の売上', n.kei.uri]) : [];
  const gNg = gDame ?? (hyou.includes(null) ? ng2('売上の現金と、レジの現金の動きが合いません。') : null), nNg = !n.ok ? n : zure ? null : ng2('受け取りのカード・QRと、入金の売上が合いません。');
  return { gNg, nNg, zure: zure ?? [], chigai: gNg ? [] : Array.from({ length: Math.max(hyou[0].length, hyou[1].length) }, (_, i) => hyou.map((l) => l[i] ?? null)) };
}

// 日ごとの売上（会計も返金も無い月は null＝紙を足さない）。足して1枚目の売上と違えば断りの字
export function hibiSetsu(u) {
  const wa = (k) => u.hibi.reduce((n, v) => n + v[k], 0), na = '日ごとの売上';
  if (u.kara) return null;
  if (wa('ken') !== u.ken || wa('yen') !== u.uri) return { na, gyo: [], dame: '日ごとの売上が、合計と合いません。' };
  return { na, gyo: [], hi: u.hibi.map((v) => ({ na: md(v.hi), w: dow(v.hi), ken: kazu(v.ken), v: kazu(v.yen) })), kei: { ken: kazu(u.ken), v: kazu(u.uri) } };
}

// haba(字, 大きさ, 太字か)＝字の幅・renshu＝練習中か
export function uriageHoukoku(st, tsuki, today, haba, renshu) {
  const u = uriageKami(st, tsuki, today);
  if (!u.ok) return ng(u.naze);
  return uriageKumu(st, tsuki, { u, g: genkinKami(st, tsuki, today), t: tsukattaKami(st, tsuki, today), s: shimeteNai(st, tsuki, today), c: genkinChigai(st, tsuki, today), n: nyukinKami(st, tsuki, today) }, haba, renshu);
}
// H1 の答え6つを紙にする（u は読めた物だけ）
export function uriageKumu(st, tsuki, { u, g, t, s, c, n }, haba, renshu) {
  const gDame = [g, s, c].find((v) => !v.ok), dame = (na, v) => ({ na, gyo: [], dame: v.naze });
  const { chigai, zure, gNg, nNg } = chigaiDan({ u, t, g, c, n, gDame }, tsuki);
  const kara = !nNg && !zure.length && u.kara && !gDame && !g.genkin && !s.hi.length && t.ok && !t.gyo.length && n.ok && ['uri', 'haitta', 'mada'].every((k) => !n.kei[k]) && !n.kei.tesu && n.gyo.every((v) => !v.uri && !v.haitta && !v.mada && !v.tesu);
  const kei = (v) => ({ na: '合計', v: kazu(v) }), gyo = (na, ken, v) => ({ na, ken: kazu(ken) + '件', v: kazu(v) });
  const tsukatta = t.ok ? [{ na: '現金で使ったお金', gyo: t.gyo.map((v) => gyo(SHU[v.shu], v.ken, v.yen)), kei: kei(t.kei) }, ...(t.ritsu.length ? [{ na: '使ったお金の税率ごとの額（税込）', gyo: t.ritsu.map((v) => gyo(RITSU[v.ritsu], v.ken, v.yen)), kei: kei(t.kei) }] : [])] : dame('現金で使ったお金', t);
  const dan = [[{ na: '売上の内訳', gyo: u.uchi.map((v) => gyo(v.na, v.ken, v.yen)), kei: kei(u.uri) }, { na: '受け取りの内訳', gyo: u.uke.map((v) => gyo(UKE[v.kata], v.ken, v.yen)), kei: kei(u.uri) }],
    [gNg ? dame('レジの現金の動き', gNg) : genkinSetsu(g.genkin, s.hi), tsukatta], ...chigai];
  const [y, m] = tsuki.split('-').map(Number), hajime = `${y}年${m}月1日`;
  return narabeU({ mise: st.shop?.name || '—', tsuki: hajime + (u.owari === u.a ? '' : `〜${hiJi(u.owari)}`), total: u.uri, migi: [['税抜き', yen(u.nuki)], ['売上に含まれる消費税（10%）', yen(u.zei)]], kara, dan,
    nyukin: nNg ? dame('カード・QRの入金', nNg) : nyukinSetsu(n, tsuki), zure, hibi: hibiSetsu(u) }, haba, renshu);
}

// 並べる。dan＝左右の組（並びなら縦に積む）・1つの組＝{na, chu（締めていない日）, gyo:[{na, ken, v}], kei, dame（断りの字）}
export function narabeU(d, habaMoto, renshu) {
  const k = makeKami('売上報告書', d.mise, d.tsuki, habaMoto, renshu), { haba, ji, hako, oru } = k;
  k.ooji(d.total, d.migi);
  if (d.kara) { ji(L, 208.3, 12.5, 'この月の会計はまだありません'); return k.owari(); }
  k.B = 185.8;
  // 額は右端 x に寄せ、hiroi に入るまで縮める（真ん中は動かない）。まだ入らなければ止める＝切れた額を紙に出さない
  const gaku = (x, y, t, futo, hiroi) => {
    const v = [1, 0.95, 0.9, 0.85].find((w) => haba(t, 12.5 * w, futo) <= hiroi);
    if (!v) throw new Error('額が欄に入らない：' + t);
    ji(x, k.naka(y, 12.5, v), 12.5 * v, t, { futo, yose: 'r' });
  };
  // 締めていない日：「・」の後だけで折る
  const chuGyo = ([hi, ato]) => hi.map((t, i) => t + (i < hi.length - 1 ? '・' : ato)).reduce((l, t) => { if (l.length && haba(l.at(-1) + t, 12, false) <= HIROI) l[l.length - 1] += t; else l.push(t); return l; }, []);
  // 1つの組を、描く物（高さ h と手）の並びにする
  const mono = (s, x, haba0) => {
    const l = [{ h: 53, kaku: (y) => ji(x, y + 28, 14, s.na, { futo: true }) }], r = x + haba0, atama = s.atama ? 0.24 * haba0 : (s.gyo.some((g) => g.ken) ? 0.46 : KEN) * haba0;
    if (s.dame) return [...l, ...oru(s.dame, 12, haba0).map((t) => ({ h: CHU, kaku: (y) => ji(x, y, 12, t, { iro: SUB }) }))];
    const gyo = (g, futo) => (y) => {
      if (haba(g.na, 12.5, futo) > atama) throw new Error('名が欄に入らない：' + g.na);
      ji(x, y, 12.5, g.na, { futo });
      if (g.retsu) g.retsu.forEach((t, i) => gaku(RETSU[i], y, t, futo, 0.19 * haba0 - 8));
      else { if (g.ken) ji(x + KEN * haba0, y, 12.5, g.ken, { futo, yose: 'r' }); gaku(r, y, g.v, futo, (1 - KEN) * haba0 - 8); }
    };
    if (s.hi) {
      const sen = (ken, v, futo) => (y) => { gaku(RETSU[1], y, ken, futo, 0.19 * haba0 - 8); gaku(r, y, v, futo, 0.36 * haba0 - 8); };
      l.push({ h: 30, kaku: (y) => { ji(x, y + 6, 11.5, '日にち', { iro: SUB }); ji(RETSU[1], y + 6, 11.5, '会計', { iro: SUB, yose: 'r' }); ji(r, y + 6, 11.5, '売上', { iro: SUB, yose: 'r' }); hako(x, y + 29, haba0, 1, LINE); } });
      for (const g of s.hi) l.push({ h: HI_TAKA, kaku: (y) => { ji(x, y + 3, 12.5, g.na); ji(x + haba(g.na, 12.5, false), y + 3, 12.5, `（${'日月火水木金土'[g.w]}）`, g.w ? {} : { iro: NICHI }); sen(g.ken, g.v, false)(y + 3); hako(x, y + HI_TAKA - 1, haba0, 1, LINE); } });
      l.push({ h: 34, kaku: (y) => { ji(x, y + 7, 12.5, '合計', { futo: true }); sen(s.kei.ken, s.kei.v, true)(y + 7); } });
      return l;
    }
    if (s.chu) for (const t of chuGyo(s.chu)) l.push({ h: CHU, kaku: (y) => ji(x, y, 12, t, { iro: SUB }) });
    if (s.atama) l.push({ h: 30, kaku: (y) => { s.atama.forEach((t, i) => ji(RETSU[i], y + 6, 11.5, t, { iro: SUB, yose: 'r' })); hako(x, y + 29, haba0, 1, LINE); } });
    for (const g of s.gyo) l.push({ h: 30, kaku: (y) => { gyo(g, false)(y + 4.5); hako(x, y + 29, haba0, 1, LINE); } });
    if (s.kei) l.push({ h: 34, kaku: (y) => gyo(s.kei, true)(y + 7) });
    (s.ato ?? []).flatMap((t) => oru(t, 11, haba0)).forEach((t, i) => l.push({ h: i ? 16.5 : 24.5, kaku: (y) => ji(x, y + (i ? 0 : 8), 11, t, { iro: SUB }) }));
    return l;
  };
  // 左右は一緒に動かす。入らなければ次の紙へ
  const oku = (kumi) => {
    const l = kumi.filter((v) => v[0]).map(([s, x, w]) => [s].flat().flatMap((v) => mono(v, x, w))), takasa = Math.max(0, ...l.map((m) => m.reduce((n, o) => n + o.h, 0)));
    if (k.B + k.sage + takasa > SHITA + 1e-6) { k.atarashii(); if (k.B + k.sage + takasa > SHITA + 1e-6) throw new Error('1つの表が紙に入らない'); }
    for (const m of l) { let y = k.B; for (const o of m) { o.kaku(y); y += o.h; } }
    k.B += takasa;
  };
  for (const [hidari, migi] of d.dan) oku([[hidari, L, HIROI], [migi, MIGI, HIROI]]);
  oku([[d.nyukin, L, R - L]]);
  for (const s of d.zure ?? []) oku([[s, L, HIROI]]);
  if (d.hibi) { k.atarashii(); oku([[d.hibi, L, R - L]]); }
  return k.owari();
}
