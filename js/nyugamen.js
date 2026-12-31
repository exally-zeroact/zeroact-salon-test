// カード・QRの入金の画面（定め＝docs/gekkei-d2a.md・合わない行の案内＝d2b1.md・絵27）。見るだけ＝何も保存しない。数は js/nyukin.js の nyukinHyou が出した物だけで、ここでは足し引きしない
import { NAZE, nyukinHyou } from './nyukin.js';
import { tsukiYomu, tsukiZure } from './shukei.js';

// 見る月。1日・1年の字、無い・読めない・今より先は、今月
export const nyukinTsuki = (s, today) => { const m = tsukiYomu(s, today); return m.length === 7 ? m : today.slice(0, 7); };
const md = (d) => +d.slice(5, 7) + '月' + +d.slice(8) + '日';
const NA = { card: 'カード', qr: 'QR決済', cardqr: 'カード・QR決済' };
const KASANARI = { mo: '済みの期間の分も', nozoku: '済みの期間を除く' };
const kikan = ({ kara, made }) => md(kara) + (kara === made ? '' : '〜' + (kara.slice(0, 7) === made.slice(0, 7) ? +made.slice(8) + '日' : md(made)));
// 案内の中の期間。初めか終わりの年が、見ている月と違う時だけ年を付ける
const nenKikan = (r, m) => { const [a, b] = [r.kara, r.made].map((d) => d.slice(0, 4)), y = m.slice(0, 4); return a !== b ? `${a}年${md(r.kara)}〜${b}年${md(r.made)}` : (a === y ? '' : a + '年') + kikan(r); };
// 題。集計の売上と同じ額で、どの行も月の中から始まる時だけ「売上の分」と言い切る
export const nyukinDai = (r, m) => +m.slice(5) + '月' + (!r.chigau && r.gyo.length && r.gyo.every((g) => g.kara >= m + '-01') ? 'の売上の分' : 'に終わる期間の分');

export function makeNyugamen(x) {
  const { esc, yen, btn, top } = x;
  const hiku = (n) => (n < 0 ? '+' : '') + yen(n === 0 ? 0 : -n); // 手数料は引く額。入った額の方が多い時は＋
  const gyo = (g, m, today) => {
    const mada = g.id === null, nani = (v) => (mada ? '<span class="mut">まだ</span>' : v);
    const shirushi = !mada ? '<b class="nksu">✓ 済み</b>' : g.made >= today ? `<span class="mut">${md(g.made)}まで</span>` : '';
    return `<tr role="row"><th role="rowheader" scope="row">${NA[g.kata]}${g.ichibu ? '<small>残り</small>' : ''}${g.mise?.kasanari ? `<small>${KASANARI[g.mise.kasanari]}</small>` : ''}</th><td role="cell" class="nkk">${kikan(g.mise ?? g)}</td><td role="cell" data-n="売上">${yen(g.uri)}</td><td role="cell" data-n="手数料">${nani(hiku(g.tesu))}</td><td role="cell" data-n="入金された額">${nani(`<b>${yen(g.yen)}</b>`)}</td><td role="cell" data-n="入金日">${nani((g.date?.slice(0, 4) === m.slice(0, 4) ? '' : g.date?.slice(0, 4) + '年') + (g.date ? md(g.date) : ''))}</td><td role="cell" class="nks">${shirushi}</td></tr>`;
  };
  // 合わない行の下の案内。相手の記録が別の月に在る時は、その月の表へ行く釦（今月より先は開けないので出さない）
  const annai = (g, m, kon) => { if (!g.naze.length) return '';
    const aite = g.aite.map((a) => { const s = a.made.slice(0, 7); return `<div class="nkai"><p><span>済みの入金：</span><span>${NA[a.kata]}</span> <span>${nenKikan(a, m).replace('〜', '</span><span>〜')}</span></p>${s === m || s > kon ? '' : btn((s.slice(0, 4) === m.slice(0, 4) ? '' : s.slice(0, 4) + '年') + +s.slice(5) + '月の表を見る', 'nktsuki', { m: s })}</div>`; }).join('');
    return `<tr role="row" class="nkan"><td role="cell" colspan="7"><div class="note">${g.naze.map((n) => `<p>${NAZE[n]}</p>`).join('')}${aite}</div></td></tr>`; };
  // 済みの行の下：入れた売上の合わない分が、どの月の表に出ているか（docs/gekkei-d2b2.md）。どの記録が間違いかは言い切らない
  const dokoDan = (g, m, kon) => { if (!g.doko.length) return '';
    const na = (s) => (s.slice(0, 4) === m.slice(0, 4) ? '' : s.slice(0, 4) + '年') + +s.slice(5) + '月', ku = (l) => l.map((v) => `<span>${v}</span>`).join('');
    const dan = (s) => `<div class="nkai"><p>${ku(['この入金に', '入れた売上に、', '合わない分が', '在ります。', ...(s === m ? ['この表の', 'まだの行に', '出ています。'] : s > kon ? [na(s) + 'になると、', na(s) + 'の表に', '出ます。'] : [na(s) + 'の表に', '出ています。'])])}</p>${s === m || s > kon ? '' : btn(na(s) + 'の表を見る', 'nktsuki', { m: s })}</div>`;
    return `<tr role="row" class="nkan"><td role="cell" colspan="7"><div class="note">${g.doko.map(dan).join('')}</div></td></tr>`; };
  return { view: (R) => {
    const today = x.today(), m = nyukinTsuki(R.m, today), kon = today.slice(0, 7), mae = tsukiZure(m, -1), r = nyukinHyou(x.S(), m, today);
    const osenai = (j) => `<button type="button" class="b" disabled>${j}</button>`, na = `${m.slice(0, 4)}年${+m.slice(5)}月`;
    const h = top('カード・QRの入金', `<span class="yj">${mae < '2000' ? osenai('‹') : btn('‹', 'nktsuki', { m: mae })}${m === kon ? osenai(na) : btn(na, 'nktsuki', { m: kon })}${m === kon ? osenai('›') : btn('›', 'nktsuki', { m: tsukiZure(m, 1) })}</span>`, 'sktop nkt');
    if (!r.ok) return h + `<p class="err">${esc(r.msg)}</p><p class="nkyo">${btn('もう一度読む', 'nkyomu', { m })}</p>`;
    return h + `<div class="stack"><section class="card sku nku">${[['売上', yen(r.uri)], ['手数料', r.gyo.length && r.gyo.every((g) => g.id === null) ? 'まだ' : hiku(r.tesu)], ['入金された額', yen(r.haitta)], ['まだの額', yen(r.mada)]].map(([k, v]) => `<div><p class="mut">${k}</p><b>${v}</b></div>`).join('')}${r.chigau ? '<p class="mut skno"><span>集計の売上とは、</span><span>期間と返金の日の</span><span>数え方が違います。</span></p>' : ''}</section>
<section class="card nkh"><h3>${nyukinDai(r, m)}</h3>${r.gyo.length ? `<table role="table"><thead role="rowgroup"><tr role="row">${['支払い', '期間', '売上', '手数料', '入金された額', '入金日'].map((n) => `<th role="columnheader" scope="col">${n}</th>`).join('')}<td role="cell"></td></tr></thead><tbody role="rowgroup">${r.gyo.map((g) => gyo(g, m, today) + annai(g, m, kon) + dokoDan(g, m, kon)).join('')}</tbody></table>` : '<p class="mut"><span>この月に終わる期間に、</span><span>カードとQRの</span><span>売上はありません。</span></p>'}</section></div>`;
  } };
}
