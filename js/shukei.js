// 月次集計のお金の画面（定め＝docs/gekkei-a.md・絵7）。読むだけ＝ここからは何も保存しない。数は js/regi.js の tsukiMatome が出した物だけを使う
import { tsukiMatome } from './regi.js';
import { addDays, isDate, md } from './ops.js';
import { hibou, hibouFuda } from './hibou.js';
import { hitoKazu, nochiNa } from './hitokazu.js';
import { ate } from './hikami.js';

const KATA = [['genkin', '現金'], ['card', 'カード'], ['qr', 'QR決済'], ['point', 'ポイント']];
// 見る期間の字：4字＝1年・7字＝1ヶ月・10字＝1日（定め＝docs/gekkei-c1.md・c2.md）。無い・読めない・今より先は、今月に置き換える
const ichiNichi = (m) => m.length === 10, ichiNen = (m) => m.length === 4;
export const tsukiYomu = (s, today) => ((/^20\d\d(-(0[1-9]|1[0-2]))?$/.test(s ?? '') || (/^20/.test(s ?? '') && isDate(s))) && s <= today.slice(0, s.length) ? s : today.slice(0, 7));
export const tsukiZure = (m, k) => (ichiNen(m) ? String(+m + k) : ichiNichi(m) ? addDays(m, k) : addDays(m + '-15', k * 30).slice(0, 7));
// 月初（1月1日）〜「月末（12月31日）と今日の早い方」。1日はその日だけ
const tsukiHani = (m) => (ichiNen(m) ? [m + '-01-01', m + '-12-31'] : [m + '-01', addDays(tsukiZure(m, 1) + '-01', -1)]); // 月の1日と月末
export const hani = (m, today) => { if (ichiNichi(m)) return [m, m]; const [a, z] = tsukiHani(m); return [a, z < today ? z : today]; };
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

// 上の札の数。順は絵7。hi1＝1日の画面（営業した日は出さない）。次の予約は、予約に入れた日が残っていないので今月だけ（過去の月は後から動く）
export function atamaKazu(r, h, kon, hi1 = false) {
  const nin = (n) => [n, '人'], na = h.nin - h.nanashi;
  return [['お客さま', ...nin(h.nin)], ['1人あたり', ate(r.total, h.nin), ''], ...(hi1 ? [] : [['営業した日', r.hiSu, '日']]), ['はじめて', ...nin(h.hajime)], ['2回目から', ...nin(h.nikai)], ...(h.nanashi ? [['名前なし', ...nin(h.nanashi)]] : []), ...(kon ? [na ? ['次の予約あり', Math.round((100 * h.tsugi) / na), '%'] : ['次の予約あり', '—', '']] : [])];
}

export function makeShukei(x) {
  const { esc, yen, btn, top, seg } = x;
  const gyo = (r) => `<div class="skg"><span class="skn">${esc(r.na)}</span><span class="mut">${r.count === null ? '' : r.count + '件'}</span><b>${yen(r.yen)}</b><i class="skb" aria-hidden="true">${r.bou ? `<i style="width:${r.bou}%"></i>` : ''}</i></div>`;
  return { view: (R) => {
    const today = x.today(), m = tsukiYomu(R.m, today), hi1 = ichiNichi(m), nen = ichiNen(m), tsuki = !hi1 && !nen, kon = today.slice(0, m.length), r = gekkei(x.S(), m, today), saki = m === kon;
    const mae = tsukiZure(m, -1), z = hani(m, today)[1], osenai = (j) => `<button type="button" class="b" disabled>${j}</button>`;
    const h = top(`${m.slice(0, 4)}年${nen ? '' : hi1 ? md(m) : +m.slice(5) + '月'}<span class="yj${hi1 ? ' skhi' : ''}">${mae < '2000' ? osenai('‹') : btn('‹', 'sktsuki', { m: mae })}${btn(hi1 ? '今日' : nen ? '今年' : '今月', 'sktsuki', { m: kon })}${saki ? osenai('›') : btn('›', 'sktsuki', { m: tsukiZure(m, 1) })}</span>`,
      (saki && !hi1 ? `<span class="mut">${nen ? +today.slice(5, 7) + '月' : ''}${+today.slice(8)}日まで</span>` : '') + `<div class="skse">${seg([[z, '1日'], [z.slice(0, 7), '1ヶ月'], [z.slice(0, 4), '1年']], m, 'skmode')}</div>` + (r.ok && tsuki ? x.iri(m) + x.kami.botan() : ''), 'sktop' + (x.iri(m) ? ' skny' : '') + (hi1 ? ' skh1' : r.ok && tsuki ? ' skpa' : '')) + (r.ok && tsuki ? x.kami.ran() : '');
    if (!r.ok) { x.kami.nashi(); return h + `<p class="err">${esc(r.msg)}</p>`; }
    const kazu = atamaKazu(r, hitoKazu(x.S(), r.a, r.z, today, x.tsugi), saki, hi1);
    return h + `<div class="stack"><section class="card sku k${kazu.length + 1}"><div><p class="mut">売上（税込）</p><b>${yen(r.total)}</b></div>${kazu.map(([k, v, t]) => `<div><p class="mut">${k}</p><b>${v}${t && `<small>${t}</small>`}</b></div>`).join('')}${hi1 && nochiNa(x.S(), m) ? '<p class="mut skno">後で名前を付けた会計があるので、日締めの紙の人数と違う事があります</p>' : ''}</section>
${hi1 ? '' : hibouFuda(hibou(r.hi, r.a, r.z, x.yasumi, nen), yen, nen)}
<div class="skf">${r.fuda.map((f) => `<section class="card"><h3>${f.na}</h3>${f.gyo ? f.gyo.map(gyo).join('') + f.chu.map((c) => `<p class="mut">${c}</p>`).join('') : '<p class="err">内訳を出せませんでした</p>'}</section>`).join('')}</div></div>`;
  } };
}
