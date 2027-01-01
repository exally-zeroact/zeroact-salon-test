// カード・QRの入金の画面（定め＝docs/gekkei-d2a.md・合わない行の案内＝d2b1.md・絵27）。見るだけ＝何も保存しない。数は js/nyukin.js の nyukinHyou が出した物だけで、ここでは足し引きしない
import { NAZE, nyukinHyou, nyukinNokori, nyukinSettei, nyukinTesu, pointYomu, pointZenbu } from './nyukin.js';
import { KAWATTA, hanji, hiraku, hirakuTochuu, hozonMono, kaeta, naosu, onaji, utenai, zairyou } from './nyuuchi.js';
import { tsukiYomu, tsukiZure } from './shukei.js';

// 見る月。1日・1年の字、無い・読めない・今より先は、今月
export const nyukinTsuki = (s, today) => { const m = tsukiYomu(s, today); return m.length === 7 ? m : today.slice(0, 7); };
const md = (d) => +d.slice(5, 7) + '月' + +d.slice(8) + '日';
const NA = { card: 'カード', qr: 'QR決済', cardqr: 'カード・QR決済', point: 'ポイント' };
const MI = '―'; // 通帳の額が未記入の行（定め＝docs/zennyukin.md）。¥0 とは見せない
const KASANARI = { mo: '済みの期間の分も', nozoku: '済みの期間を除く' };
const kikan = ({ kara, made }) => md(kara) + (kara === made ? '' : '〜' + (kara.slice(0, 7) === made.slice(0, 7) ? +made.slice(8) + '日' : md(made)));
// 案内の中の期間。初めか終わりの年が、見ている月と違う時だけ年を付ける
const nenKikan = (r, m) => { const [a, b] = [r.kara, r.made].map((d) => d.slice(0, 4)), y = m.slice(0, 4); return a !== b ? `${a}年${md(r.kara)}〜${b}年${md(r.made)}` : (a === y ? '' : a + '年') + kikan(r); };
// 題。集計の売上と同じ額で、どの行も月の中から始まる時だけ「売上の分」と言い切る
export const nyukinDai = (r, m) => +m.slice(5) + '月' + (!r.chigau && r.gyo.length && r.gyo.every((g) => g.kara >= m + '-01') ? 'の売上の分' : 'に終わる期間の分');

export function makeNyugamen(x) {
  const { esc, yen, btn, top } = x;
  const hiku = (n) => (n < 0 ? '+' : '') + yen(n === 0 ? 0 : -n); // 手数料は引く額。入った額の方が多い時は＋
  // ［全入金］の出る行と、この頁で押した行（読み直すと消える。定め＝docs/zennyukin-b.md）。oshita＝{ id：入れた記録, k・f・t：まだの行 }
  const zenOk = (g) => g.uteru && !g.naze.length; let oshita = null;
  const gyo = (g, m, today) => {
    const mada = g.id === null, nani = (v) => (mada ? '<span class="mut">まだ</span>' : v);
    const shirushi = !mada ? `<b class="nksu">✓ ${g.zen ? '全入金' : '済み'}</b><span class="nkb">${oshita?.id === g.id ? btn('元に戻す', 'nkmodo', { id: g.id }) : ''}${btn('直す', 'nknao', { id: g.id })}</span>` : (g.made >= today ? `<span class="mut">${md(g.made)}まで</span>` : '') + (g.uteru || g.tochuu ? `<span class="nkb">${zenOk(g) ? btn('全入金', 'nkzen', { k: g.kata, f: g.kara, t: g.made, y: g.uri }) : ''}${btn('入金を打つ', 'nkutsu', { k: g.kata, f: g.kara, t: g.made })}</span>` : '');
    return `<tr role="row"><th role="rowheader" scope="row">${NA[g.kata]}${g.ichibu ? '<small>残り</small>' : ''}${g.mise?.kasanari ? `<small>${KASANARI[g.mise.kasanari]}</small>` : ''}</th><td role="cell" class="nkk">${kikan(g.mise ?? g)}</td><td role="cell" data-n="売上">${yen(g.uri)}</td><td role="cell" data-n="手数料">${nani(g.zen ? MI : hiku(g.tesu))}</td><td role="cell" data-n="入金された額">${nani(g.zen ? `<span class="nkmi"><b>${yen(g.yen)}</b><small>通帳は未記入</small></span>` : `<b>${yen(g.yen)}</b>`)}</td><td role="cell" data-n="入金日">${nani(g.zen ? MI : (g.date?.slice(0, 4) === m.slice(0, 4) ? '' : g.date?.slice(0, 4) + '年') + (g.date ? md(g.date) : ''))}</td><td role="cell" class="nks">${shirushi}</td></tr>`;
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
  // 上の手数料。済みが無い＝まだ、済みが全部未記入＝―、混ざる＝分かる分の和と、除いた件数
  const tesuUe = (r) => { const sumi = r.gyo.filter((g) => g.id !== null).length, n = r.mikinyu[0]; return r.gyo.length && !sumi ? ['まだ'] : n && n === sumi ? [MI] : [hiku(r.tesu), n ? `未記入 ${n}件を除く` : '']; };
  const hyou = (R) => {
    const today = x.today(), m = nyukinTsuki(R.m, today), kon = today.slice(0, 7), mae = tsukiZure(m, -1), r = nyukinHyou(x.S(), m, today);
    const osenai = (j) => `<button type="button" class="b" disabled>${j}</button>`, na = `${m.slice(0, 4)}年${+m.slice(5)}月`;
    const h = top('カード・QRの入金', `<span class="yj">${mae < '2000' ? osenai('‹') : btn('‹', 'nktsuki', { m: mae })}${m === kon ? osenai(na) : btn(na, 'nktsuki', { m: kon })}${m === kon ? osenai('›') : btn('›', 'nktsuki', { m: tsukiZure(m, 1) })}</span>`, 'sktop nkt');
    if (!r.ok) { // 設定を初めの形に替えると断りが変わる＝訳は設定（定め＝docs/gekkei-d2ey.md）
      const st = x.S(), settei = nyukinSettei(st.shop) === null && nyukinHyou({ ...st, shop: { ...st.shop, nyukin: undefined } }, m, today).msg !== r.msg;
      return h + `<p class="err">${esc(r.msg)}</p><p class="nkyo">${settei ? btn('設定を開く', 'nav', { v: 'set/shop' }) : btn('もう一度読む', 'nkyomu', { m })}</p>`; }
    return h + `<div class="stack"><section class="card sku nku">${[['売上', yen(r.uri)], ['手数料', ...tesuUe(r)], ['入金された額', yen(r.haitta), r.mikinyu[0] ? `うち通帳未記入 ${yen(r.mikinyu[1])}` : ''], ['まだの額', yen(r.mada)]].map(([k, v, s]) => `<div><p class="mut">${k}</p><b>${v}</b>${s ? `<small>${s.split(' ').map((v) => `<span>${v}</span>`).join(' ')}</small>` : ''}</div>`).join('')}${r.chigau ? '<p class="mut skno"><span>集計の売上とは、</span><span>期間と返金の日の</span><span>数え方が違います。</span></p>' : ''}</section>
<section class="card nkh"><h3>${nyukinDai(r, m)}</h3>${r.gyo.length ? `<table role="table"><thead role="rowgroup"><tr role="row">${['支払い', '期間', '売上', '手数料', '入金された額', '入金日'].map((n) => `<th role="columnheader" scope="col">${n}</th>`).join('')}<td role="cell"></td></tr></thead><tbody role="rowgroup">${r.gyo.map((g) => gyo(g, m, today) + annai(g, m, kon) + dokoDan(g, m, kon)).join('')}</tbody></table>` : `<p class="mut"><span>この月に終わる期間に、</span>${pointZenbu(x.S(), m) ? '<span>カードとQRと</span><span>ポイントの</span>' : '<span>カードとQRの</span>'}<span>売上はありません。</span></p>`}${r.ato.length ? `<div class="nkat">${r.ato.map(([s, n]) => `<div><span class="mut">${s.slice(0, 4) === m.slice(0, 4) ? '' : s.slice(0, 4) + '年'}${+s.slice(5)}月の表に出る分</span><span class="nkay">${yen(n)}</span></div>`).join('')}</div>` : ''}</section></div>`;
  };
  // 入金を打つカード（絵27・定め＝docs/gekkei-d2c1a.md・d2c1h.md・d2c1b.md、支払いと期間を変える口＝d2c2g.md、済みの行を直す・取り消す＝d2dg.md）。今の窓 P のまま、表の下に出す
  const $ = (s) => document.querySelector('#nyu ' + s), MACHI = 800;
  const ima = () => nyukinHyou(x.S(), nyukinTsuki(x.R().m, x.today()), x.today());
  // 支払いの釦。ポイントは、後で入金がある設定が1度でも在る店か、開いた記録か今の支払いがポイントの時だけ（定め＝docs/uriage-h3b1.md の2）
  const erabe = ({ d, m }) => Object.entries(NA).filter(([k]) => k !== 'point' || d.kata === k || m.kata === k || pointYomu(x.S())?.ato.length);
  const atama = ({ d }) => NA[d.kata] + (d.kara && d.made ? `　${nenKikan(d, nyukinTsuki(x.R().m, x.today()))}の分` : ''); // 日付を打つ途中は支払いだけ
  const nokori = (P) => { const r = nyukinNokori(x.S(), { ...P.d, moto: P.m.moto }); return r.ok ? r.nokori : null; };
  const tesu = (P) => { const z = zairyou(P), t = nyukinTesu(z.uri, z.yen); return t === null ? '自動' : hiku(t); };
  const ninme = (P) => P.mitome?.length > 0;
  const ashi = (P) => x.ashi(`${ninme(P) ? P.mitome.map((v) => `<p class="err" role="alert">${esc(v)}</p>`).join('') : ''}<div class="nyas">${P.m.moto ? btn(P.ask2 ? '本当に取り消す' : 'この入金を取り消す', 'nkyame', {}, 'red') : '<p class="mut">売上は、手数料を引く前の額で残ります。</p>'}${btn(ninme(P) ? 'それでも保存する' : '保存する', 'save', {}, 'k big')}</div>`);
  const kado = () => { const P = x.P(), { fl, inp, kane } = x;
    return `<section id="nyu" class="card" aria-labelledby="nyu-h"><div class="nyh"><h3 id="nyu-h">${P.m.moto ? '入金を直す' : '入金を打つ'}</h3>${P.owari ? '' : `<div class="nya"><p class="mut" id="nyu-a">${atama(P)}</p>${P.hiraki ? '' : btn('変える', 'nkkae')}</div>`}</div>${P.owari ? `<p class="note" role="alert">${P.owari}</p>` : `${P.hiraki ? `<div class="nyr nyk">${fl('支払い', x.sg(erabe(P), P.d.kata, 'kata'))}${inp('kara', '期間の初め', 'type="date"')}${inp('made', '期間の終わり', 'type="date"')}</div>` : ''}<div class="nyr">${fl('売上', utenai(P) ? kane('uri', '売上', 11, '自動', 'disabled') : kane('uri', '売上', 11, 'ここに打つ'), 'f-uri')}${fl('通帳に入った額', kane('yen', '通帳に入った額', 11, 'ここに打つ'), 'f-yen')}${fl('手数料（引き算で出ます）', `<div class="ip nyt" id="nyu-t">${tesu(P)}</div>`)}${inp('date', '入金日', 'type="date"')}</div><div class="pf">${ashi(P)}</div>`}</section>`; };
  const miseru = () => ($('.pf') || document.getElementById('nyu')).scrollIntoView({ block: 'nearest' }); // 足（断りと釦）を見える所まで
  // 記録か支払い・期間が替わった後に、欄の値だけを合わせる（作り直さない）。日付の欄は字の位置を持たないので直に入れる
  const awaseru = (P, mae) => { if (P.d.uri !== mae) x.kaeji($('#f-uri'), x.kaneji(P.d.uri)); $('#nyu-a').textContent = atama(P);
    for (const f of ['kara', 'made']) { const e = $('#f-' + f); if (e && e.value !== P.d[f] && P.d[f]) e.value = P.d[f]; }
    document.querySelectorAll('#nyu [data-f=kata]').forEach((e) => { const o = e.dataset.v === P.d.kata; e.classList.toggle('sel', o); e.setAttribute('aria-pressed', o); }); };
  // 売上の欄を打てるか（途中の行から開いて、終わりを選ぶ前は打てない）
  const uriRan = (P) => { const e = $('#f-uri'); e.disabled = utenai(P); e.placeholder = e.disabled ? '自動' : 'ここに打つ'; };
  // 打つたびに：手数料と足だけを書き直す。f＝打った欄。支払いと期間は、売上も替える
  const utta = (f) => { const P = x.P(); if (P.owari || !$('.pf')) return; if (['kata', 'kara', 'made'].includes(f)) { const mae = P.d.uri; kaeta(P, nokori(P)); awaseru(P, mae); } uriRan(P); $('#nyu-t').textContent = tesu(P); $('.pf').innerHTML = ashi(P); };
  const kiroku = () => (Array.isArray(x.S().nyukin) ? x.S().nyukin : []);
  // 表と合計だけを今の記録で描き直す。カードは同じ高さに残し、欄は作り直さない。true＝開いている間に変わった（保存しない）
  const koushin = () => { const P = x.P(), c = document.getElementById('nyu'), y = c.getBoundingClientRect().top;
    document.getElementById('nkhyou').innerHTML = hyou(x.R());
    let atari = true;
    if (!P.owari) {
      const mae = P.d.uri; atari = hanji(P, ima(), kiroku(), nokori(P)); if (atari) P.ask2 = false; // 足を書く前に、取り消すの1度目へ戻す
      if (P.owari) c.outerHTML = kado();
      else { awaseru(P, mae); utta(); }
      if (atari) x.tomeru(MACHI);
    }
    scrollBy(0, document.getElementById('nyu').getBoundingClientRect().top - y); return atari; };
  // 見ている月の表に出ない時は、出る月を言う
  const dekita = (made) => { const m = nyukinTsuki(x.R().m, x.today()), s = made.slice(0, 7); return s === m ? '保存しました' : `保存しました。${s.slice(0, 4) === m.slice(0, 4) ? '' : s.slice(0, 4) + '年'}${+s.slice(5)}月の表に出ています。`; };
  const hiraki = (P) => { P.hiraki = true; document.getElementById('nyu').outerHTML = kado(); };
  // 書く。読み直して変わっていないと分かった後だけ呼ぶ。ii＝書けた時の知らせ
  const kaku = async (p, op, a, ii) => {
    let r; try { r = await x.run(op, a); } catch { r = { ok: false, msg: `${op === 'nyukinYame' ? '取り消せませんでした' : '保存できませんでした'}。もう一度押してください。` }; }
    if (r.busy) return;
    if (x.P() !== p) { if (!r.ok && !x.yominaosu()) return; x.draw(!!x.P()); return x.toast(r.ok ? ii : r.msg); } // 書いている間に別の物が開いた
    if (r.ok) { x.shut(); return x.toast(ii); }
    if (!x.yominaosu()) return;
    p.ask2 = false;
    if (!koushin()) { p.mitome = r.kiku || []; p.err = r.kiku ? '' : r.msg; if (['kata', 'kara', 'made'].includes(r.f) && !p.hiraki) hiraki(p); else utta(); if (r.f) $('#f-' + (r.f === 'uri' && utenai(p) ? 'made' : r.f))?.focus({ preventScroll: true }); }
    x.tomeru(MACHI); miseru(); };
  const hozon = async () => { const p = x.P(); if (p.owari || p.leave) return;
    x.tomeru(MACHI); x.tokei(); if (!x.yominaosu()) return; if (koushin()) return miseru();
    if (p.m.moto && onaji(p, kiroku().find((r) => r.id === p.m.moto))) { x.shut(); return x.toast('変えた所はありません'); } // 同じ中身の記録を増やさない
    return kaku(p, p.m.moto ? 'nyukinNaosu' : 'nyukinIre', hozonMono(p), dekita(p.d.made)); };
  // 1度目は字を替えるだけ。2度目で取り消す
  const yame = async () => { const p = x.P(); if (p.owari || p.leave || !p.m.moto) return;
    x.tomeru(MACHI); if (!p.ask2) { p.ask2 = true; utta(); return $('[data-a=nkyame]').focus({ preventScroll: true }); }
    x.tokei(); if (!x.yominaosu()) return; if (koushin()) return miseru();
    return kaku(p, 'nyukinYame', { id: p.m.moto }, '入金を取り消しました'); };
  // ［全入金］と［元に戻す］。開いているカードを閉じ、その戻る（popstate）の描き直しが済んでから、読み直して書く。来ない時は300ミリ秒で次へ
  const tojiru = () => new Promise((ok) => { if (!x.P()) return ok(); if (!history.state?.p) { x.shut(); return ok(); }
    let t; const f = () => { clearTimeout(t); removeEventListener('popstate', f); ok(); }; addEventListener('popstate', f); t = setTimeout(f, 300); x.shut(); });
  const hyouB = (s) => document.querySelector('#nkhyou ' + s), zenB = ({ k, f, t }) => hyouB(`[data-a=nkzen][data-k="${k}"][data-f="${f}"][data-t="${t}"]`), naoB = (id) => hyouB(`[data-a=nknao][data-id="${id}"]`);
  const ue = (b) => b?.closest('tr').getBoundingClientRect().top;
  // b＝押した行の釦。yaru＝書く所（知らせの字を返す。null＝もう書いている間）。ato＝終わりに焦点を当てる釦
  const ichioshi = async (b, yaru, ato) => {
    x.tomeru(MACHI); const mae = ue(b), m = nyukinTsuki(x.R().m, x.today()); await tojiru();
    x.tokei(); if (!x.yominaosu()) return; const R = x.R(); if (x.P() || R.v !== 'nyukin' || nyukinTsuki(R.m, x.today()) !== m) return;
    const bun = await yaru(); if (bun === null) return;
    if (x.P() || x.R() !== R) return x.toast(bun); // 書いている間に別の所へ移った
    if (!x.yominaosu()) return; x.draw(); x.tomeru(MACHI);
    const a = ato(); if (a && mae !== undefined) scrollBy(0, ue(a) - mae);
    if (a) a.focus({ preventScroll: true }); else { const h = document.querySelector('.sktop h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    x.toast(bun); };
  const kaku1 = async (op, a, ii, dame, ok) => { let r; try { r = await x.run(op, a); } catch { return dame + 'もう一度押してください。'; } if (r.busy) return null; if (r.ok) ok(); return r.ok ? ii : r.msg; };
  const zennyukin = (d) => ichioshi(zenB(d), async () => {
    const r = ima(), g = r.ok && r.gyo.find((v) => v.id === null && v.kata === d.k && v.kara === d.f && v.made === d.t);
    if (!g || !zenOk(g)) return KAWATTA.nai; if (String(g.uri) !== d.y) return '売上が変わりました。もう一度確かめてください。';
    const id = x.uid(); return kaku1('nyukinIre', { id, kata: g.kata, ...g.utsu, uri: g.uri, yen: g.uri, mita: g.uri, date: x.today(), zen: true }, '全入金にしました', '保存できませんでした。', () => { oshita = { id, k: d.k, f: d.f, t: d.t }; });
  }, () => (oshita && naoB(oshita.id)) || zenB(d));
  const modosu = ({ id }) => { const d = oshita; return ichioshi(naoB(id), () => kaku1('nyukinYame', { id }, 'まだに戻しました', '取り消せませんでした。', () => { oshita = null; }), () => naoB(id) || (d && zenB(d))); };
  return { view: (R) => `<div id="nkhyou">${hyou(R)}</div>`, kado, utta, koushin, hozon, miseru,
    hirakeru: () => { document.getElementById('nyu').scrollIntoView({ block: 'nearest' }); $(x.P().m.tochuu ? '#f-made' : '#f-yen').focus({ preventScroll: true }); },
    A: { nkkae: () => { hiraki(x.P()); x.tomeru(MACHI); $('[data-f=kata].sel').focus({ preventScroll: true }); }, // 頭が縮んで、同じ所へ支払いの釦が上がる＝2打目を捨てる
      nkyame: yame, nkzen: zennyukin, nkmodo: modosu,
      nknao: ({ id }) => { const r = ima(), g = r.ok && r.gyo.find((v) => v.id === id), n = g && nyukinNokori(x.S(), { kata: g.kata, kara: g.kara, made: g.made, moto: id }); if (!n || !n.ok) return x.draw(); x.open(naosu(g, x.uid(), n.nokori)); x.tomeru(MACHI); },
      nkutsu: ({ k, f, t }) => { const r = ima(), g = r.ok && r.gyo.find((v) => (v.uteru || v.tochuu) && v.kata === k && v.kara === f && v.made === t); if (!g) return x.draw(); x.open((g.tochuu ? hirakuTochuu : hiraku)(g, x.uid())); x.tomeru(MACHI); } } }; // 送って動いた表の、隣の行の釦を2打目が押さない
}
