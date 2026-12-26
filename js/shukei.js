// 月次集計のお金の画面（定め＝docs/gekkei-a.md・絵7）。読むだけ＝ここからは何も保存しない。数は js/regi.js の tsukiMatome が出した物だけを使う
import { tsukiMatome } from './regi.js';
import { addDays } from './ops.js';
import { hibou, hibouFuda } from './hibou.js';
import { hitoKazu } from './hitokazu.js';
import { ate } from './hikami.js';

const KATA = [['genkin', '現金'], ['card', 'カード'], ['qr', 'QR決済'], ['point', 'ポイント']];
// 月の字を読む。無い・読めない・今月より先は、今月に置き換える
export const tsukiYomu = (s, today) => (/^20\d\d-(0[1-9]|1[0-2])$/.test(s ?? '') && s <= today.slice(0, 7) ? s : today.slice(0, 7));
export const tsukiZure = (m, k) => addDays(m + '-15', k * 30).slice(0, 7);
// 月初〜「月末と今日の早い方」
const tsukiHani = (m) => [m + '-01', addDays(tsukiZure(m, 1) + '-01', -1)]; // 月の1日と月末
export const hani = (m, today) => { const [a, z] = tsukiHani(m); return [a, z < today ? z : today]; };
// 前の月から何%変わったか（定め＝docs/gekkei-b2.md）。{ ok, ji }。「—」＝月の途中・前の月が使い始めの月・前の月の売上が0以下。読めない会計が在れば、いつも断りが先
export function maeKara(st, m, today) {
  const [a, z] = hani(m, today), t = tsukiMatome(st, a, z), dame = { ok: true, ji: '—' };
  if (!t.ok) return t;
  if (z !== tsukiHani(m)[1]) return dame;
  const [ma, mz] = tsukiHani(tsukiZure(m, -1));
  if (!st.sales.some((s) => s.date < ma)) return dame;
  const mt = tsukiMatome(st, ma, mz);
  if (!mt.ok) return mt;
  const mae = mt.total, sa = Math.abs(t.total - mae);
  if (mae <= 0) return dame;
  const p = Math.floor((2000 * sa + mae) / (2 * mae)); // 0.1%がいくつ分か（四捨五入）
  return { ok: true, ji: (!p ? '' : t.total > mae ? '+' : '−') + Math.floor(p / 10).toLocaleString('ja-JP') + '.' + (p % 10) + '%' };
}
// 1枚の札。行を出す決め（額か件数が在る・itsumo は0でも出す）と棒の長さは、ここ1か所
const fuda = (l) => {
  const g = l.filter((r) => r.itsumo || r.yen || r.count > 0), wa = g.reduce((n, r) => n + Math.max(r.yen, 0), 0);
  return g.map((r) => ({ na: r.na, count: r.count, yen: r.yen, bou: r.yen > 0 ? (r.yen / wa) * 100 : 0 }));
};
export function gekkei(st, m, today) {
  const [a, z] = hani(m, today), t = tsukiMatome(st, a, z);
  if (!t.ok) return t;
  const kara = { yen: 0, count: 0 }, wa = (o) => Object.values(o).reduce((n, g) => n + g.count, 0), WAKE = '1つの会計を分けた時は、それぞれに1件と数えます';
  const tan = t.tantou && [...st.staff.map((s) => ({ na: s.name, itsumo: !s.del, ...(t.tantou[s.id] ?? kara) })), ...Object.entries(t.tantou).filter(([id]) => !st.staff.some((s) => s.id === id)).map(([, g]) => ({ na: '名前の分からない担当', ...g })), { na: 'お店の分', yen: t.mise, count: null }];
  const i = t.iri, iri = i && [{ na: 'LINE', itsumo: true, ...i.LINE }, { na: 'ホットペッパー', itsumo: true, ...i.HPB }, { na: '電話・店頭', itsumo: true, yen: i.TEL.yen + i.TEN.yen, count: i.TEL.count + i.TEN.count }, { na: '予約なし', ...i.nashi }];
  const kata = t.kata && KATA.map(([k, na]) => ({ na, itsumo: k !== 'point', ...t.kata[k] })), kn = kata ? wa(t.kata) : t.count;
  const chu = kn === t.count ? [] : [...(kn > t.count - t.zero ? [WAKE] : []), ...(t.zero ? [`0円の会計 ${t.zero}件は入っていません`] : [])];
  return { ok: true, a, z, hi: t.hi, total: t.total, hiSu: Object.values(t.hi).filter((g) => g.count > 0).length,
    menu: t.menu,
    fuda: [['担当ごと', tan, tan && wa(t.tantou) > t.count ? [WAKE] : []], ['予約の入口ごと', iri, []], ['支払いごと', kata, chu]].map(([na, l, c]) => ({ na, gyo: l && fuda(l), chu: c })) };
}

// 上の札の数。順は絵7。次の予約は、予約に入れた日が残っていないので今月だけ（過去の月は後から動く）
export function atamaKazu(r, h, kon) {
  const nin = (n) => [n, '人'], na = h.nin - h.nanashi;
  return [['お客さま', ...nin(h.nin)], ['1人あたり', ate(r.total, h.nin), ''], ['営業した日', r.hiSu, '日'], ['はじめて', ...nin(h.hajime)], ['2回目から', ...nin(h.nikai)], ...(h.nanashi ? [['名前なし', ...nin(h.nanashi)]] : []), ...(kon ? [na ? ['次の予約あり', Math.round((100 * h.tsugi) / na), '%'] : ['次の予約あり', '—', '']] : [])];
}

export function makeShukei(x) {
  const { esc, yen, btn, top } = x;
  const gyo = (r) => `<div class="skg"><span class="skn">${esc(r.na)}</span><span class="mut">${r.count === null ? '' : r.count + '件'}</span><b>${yen(r.yen)}</b><i class="skb" aria-hidden="true">${r.bou ? `<i style="width:${r.bou}%"></i>` : ''}</i></div>`;
  return { view: (R) => {
    const today = x.today(), kon = today.slice(0, 7), m = tsukiYomu(R.m, today), r = gekkei(x.S(), m, today), saki = m === kon;
    const h = top(`${m.slice(0, 4)}年${+m.slice(5)}月<span class="yj">${btn('‹', 'sktsuki', { m: tsukiZure(m, -1) })}${btn('今月', 'sktsuki', { m: kon })}${saki ? '<button type="button" class="b" disabled>›</button>' : btn('›', 'sktsuki', { m: tsukiZure(m, 1) })}</span>`, (saki ? `<span class="mut">${+today.slice(8)}日まで</span>` : '') + (r.ok ? x.kami.botan() : '')) + (r.ok ? x.kami.ran() : '');
    if (!r.ok) return h + `<p class="err">${esc(r.msg)}</p>`;
    return h + `<div class="stack"><section class="card sku"><div><p class="mut">売上（税込）</p><b>${yen(r.total)}</b></div>${atamaKazu(r, hitoKazu(x.S(), r.a, r.z, today, x.tsugi), saki).map(([k, v, t]) => `<div><p class="mut">${k}</p><b>${v}${t && `<small>${t}</small>`}</b></div>`).join('')}</section>
${hibouFuda(hibou(r.hi, r.a, r.z, x.yasumi), yen)}
<div class="skf">${r.fuda.map((f) => `<section class="card"><h3>${f.na}</h3>${f.gyo ? f.gyo.map(gyo).join('') + f.chu.map((c) => `<p class="mut">${c}</p>`).join('') : '<p class="err">内訳を出せませんでした</p>'}</section>`).join('')}</div></div>`;
  } };
}
