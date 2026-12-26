// 日締めの紙の中身（定め＝docs/regi-4d1.md・絵＝11_紙_日締め）。hikami＝紙に出す字の組・hikamiHtml＝その字を並べた紙
// ★数は全部 shimeMiru の今の数★ ここでする計算は、1人あたりと、現金の iri−kaeshi だけ。読めない時は断りだけを返し、字は1つも返さない
import { hm, md } from './ops.js';
import { shimeMiru, tsukihi, ugokiGyo } from './shime.js';
import { genkinGyo, ginNa, nenHi } from './shimeshita.js';
const KATA = [['genkin', '現金'], ['card', 'カード'], ['qr', 'QR決済'], ['point', 'ポイント']], NASHI = '—';
// 表の中は ¥ なし・負は「−」。整数でない数は「—」
const kazu = (v) => (Number.isInteger(v) ? (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ja-JP') : NASHI);
const zou = (v) => (v > 0 ? '＋' : '') + kazu(v), ken = (v) => (Number.isInteger(v) ? v + '件' : NASHI);
const yen = (v) => (Number.isInteger(v) ? (v < 0 ? '−' : '') + '¥' + kazu(Math.abs(v)) : NASHI);
// 同じお客さまは1人。名前の無い会計は、見分けられないので1件を1人と数える
const ninzu = (l) => new Set(l.flatMap((s) => (s.custId ? [s.custId] : []))).size + l.filter((s) => !s.custId).length;
// 0人で割った数は整数でないので「—」になる
export const ate = (total, nin) => { const v = Math.round(Math.abs(total) / nin); return yen(total < 0 ? -v : v); };

// 日付で数える売上と、締めの回で数える額が違う時・端末と合わない時・ほかの日の分が入っている時だけの表
function chigai(st, ban, k) {
  const g = ugokiGyo(st, ban, k.kara);
  if (!g.ok) return g;
  // k.hoka は、ポイントだけの会計の日も入るので使わない
  const hoka = [...new Set(g.gyo.filter((r) => r.nani !== 'tsu' && r.date !== k.date).map((r) => r.date))].sort();
  const l = KATA.slice(0, 3).map(([f, na]) => ({ na, uri: k.uri.kata[f], ...(f === 'genkin' ? { hairu: k.genkin.iri - k.genkin.kaeshi } : { hairu: k.app[f], tan: k.tan[f], sa: k.tanSa[f] }) }));
  if (!hoka.length && l.every((r) => r.uri === r.hairu && (r.tan === undefined || (r.tan === null ? r.hairu === 0 : r.sa === 0)))) return { ok: true, hyou: null };
  return { ok: true, hyou: {
    atama: ['', tsukihi(k.date) + 'の売上', '日締めに入る額', '端末の合計', '端末との差'],
    gyo: l.map((r) => [r.na, kazu(r.uri), kazu(r.hairu), ...(r.tan === undefined ? ['', ''] : r.tan === null ? ['打っていません', NASHI] : [kazu(r.tan), zou(r.sa)])]),
    bun: `日締めに入る額は、${k.kara === null ? '前の日締めの後' : '数え始めて'}からこの日締めまでの分です。この間に返した額は引き、返金の取り消しで戻った額は足してあります。日締めを移した分は、移した先に入ります。${hoka.length ? hoka.map((d) => nenHi(d, k.date)).join('・') + 'の分も入っています。' : ''}`,
  } };
}

export function hikami(st, ban) {
  const M = shimeMiru(st, ban);
  if (!M.ok) return M;
  const k = M.kazu, c = chigai(st, ban, k);
  if (!c.ok) return c;
  const t = st.shime[ban], u = k.uri, m = k.tsuki, hi = k.date, nin = ninzu(st.sales.filter((s) => s.date === hi));
  const tsuki = st.sales.filter((s) => s.date >= hi.slice(0, 8) + '01' && s.date <= hi).map((s) => KATA.filter(([f]) => s.pays[f] > 0).length); // 会計ごとの、払い方の数
  const na = (g) => g.na + (g.date === hi ? '' : `（${nenHi(g.date, hi)}）`), dore = (...v) => k.gyo.filter((g) => v.includes(g.kind));
  return {
    ok: true, mise: st.shop.name ?? '', hi: hi.slice(0, 4) + '年' + md(hi), kawari: M.kawari,
    uri: yen(u.total), nin: nin + '人', ate: ate(u.total, nin),
    kata: KATA.map(([f, n]) => [n, ken(u.ken[f]), kazu(u.kata[f]), ken(m.ken[f]), kazu(m.kata[f])]), kei: ['合計', ken(u.count), kazu(u.total), ken(m.count), kazu(m.total)],
    kenBun: (tsuki.some((v) => v > 1) ? '2つ以上の払い方で払った会計は、件数がそれぞれに入ります。' : '') + (tsuki.includes(0) ? '0円の会計は、合計の件数だけに入ります。' : ''),
    chigai: c.hyou,
    genkin: [...(k.kara === null || k.kara === hi ? [] : [['数え始めた日', nenHi(k.kara, hi)]]), ...genkinGyo(k).map((g) => [g.na, kazu(g.yen)]), ['あるはずの額', kazu(k.aru)], ['数えた額', kazu(k.kazoe)]],
    sa: ['差額', zou(k.sa)], ato: [[ginNa(k), kazu(k.gin < 0 ? -k.gin : k.gin)], ['明日のお釣り', kazu(k.asu)]],
    tsukau: dore('tsukau').map((g) => [na(g), kazu(g.yen)]), tsukauKei: ['合計', kazu(k.genkin.tsu)],
    tasu: dore('ireru', 'dasu').map((g) => [na(g), zou(g.kind === 'ireru' ? g.yen : -g.yen)]),
    hitoko: t.hitoko ?? '', shimeta: `${t.iretaDate === hi ? '' : nenHi(t.iretaDate, hi) + ' '}${hm(t.iretaTime)} に締めました　${t.hitoName}`,
  };
}

// d＝hikami の答え。★字は全部 esc を通す★
export function hikamiHtml(d, esc) {
  if (!d.ok) return '';
  const gyo = (l, c = '') => l.map((r) => `<tr${c && ` class="${c}"`}>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('');
  const hyou = (c, l, kei, atama) => `<table class="${c}">${atama ? `<thead><tr>${atama.map((v) => `<th>${esc(v)}</th>`).join('')}</tr></thead>` : ''}<tbody>${gyo(l)}${kei ? gyo([kei], 'hk-kei') : ''}</tbody></table>`;
  const bun = (v) => (v ? `<p class="hk-bun">${esc(v)}</p>` : ''), c = d.chigai;
  return `<div class="hik"><div class="hk-atama"><h1>日締め</h1><span>${esc(d.mise)}<wbr><time>　${esc(d.hi)}</time></span></div>${bun(d.kawari)}
<div class="hk-uri"><div><p>今日の売上（税込）</p><b>${esc(d.uri)}</b></div><div class="hk-nin"><div><p>お客さま</p><b>${esc(d.nin)}</b></div><div><p>1人あたり</p><b>${esc(d.ate)}</b></div></div></div>
<h2>売上</h2>${hyou('hk-kata', d.kata, d.kei, ['', '', '今日', '', '今月ここまで'])}${bun(d.kenBun)}
${c ? `<h2>売上と日締めの違い</h2>${hyou('hk-chigai', c.gyo, null, c.atama)}${bun(c.bun)}` : ''}
<div class="hk-2"><div><h2>レジの現金</h2>${hyou('hk-gaku', d.genkin, d.sa)}${hyou('hk-gaku', d.ato)}</div>
<div><h2>使ったお金</h2>${d.tsukau.length ? hyou('hk-gaku', d.tsukau, d.tsukauKei) : '<p class="hk-nashi">ありません</p>'}${d.tasu.length ? `<h2>足した・抜いたお金</h2>${hyou('hk-gaku', d.tasu)}` : ''}</div></div>
${d.hitoko ? `<h2>ひとこと</h2><p class="hk-hitoko">${esc(d.hitoko)}</p>` : ''}
<div class="hk-shita"><span>${esc(d.shimeta)}</span><i>確認印</i></div></div>`;
}
