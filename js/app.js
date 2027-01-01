import { apply, motoOf, chigau, konaiMae, addDays, dow, hm, md, isDate, norm, telKey, rowOf, workOf, nobasu, kariOf, hanbun, habaOf, nameOf, LIVE, STEP, raku, kaneji, num, resiOf, tsuriOf } from './ops.js';
import { store, clock, RENSHU, hanare, hanareru as saru } from './store.js';
import { LINE as SEN } from './supa-config.js';
import { paid, daySales, mikomi, ryogakuOf } from './regi.js';
import { makeReji } from './reji.js';
import { makeShime } from './hijime.js';
import { makeDashiire } from './dashiire.js';
import { makeUgoki } from './ugoki.js';
import { makeShukei, tsukiYomu } from './shukei.js';
import { makeNyugamen, nyukinTsuki } from './nyugamen.js';
import { KIME, nyukinSettei } from './nyukin.js';
import { makePointset } from './pointset.js';
import { makeOkuru } from './okuru.js';
import { raiten, kiroku, nankaime, hiJi, sugiJi, konaiKazu } from './raiten.js';

const $ = (q) => document.querySelector(q), app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const yen = (n) => (n < 0 ? '−' : '') + '¥' + Math.abs(n).toLocaleString('ja-JP'), W = '日月火水木金土', uid = () => crypto.randomUUID();
let { today, now } = clock(), S, P = null, busyNow = false, R = { v: 'home' };
const ui = { q: '', row: '', sort: 'yomi', st: null, mg: {} }; // mg＝一覧で LINE を入切したメニュー {id: [押す前に居た組, 押した後の入切]}。設定のメニューを離れるまで行を動かさない
let ireta = null; // 今入れた予約。表で囲む（定め＝docs/kariwaku.md）
const iretaMise = () => { if (ireta) document.querySelector('.ev.ireta')?.scrollIntoView({ block: 'nearest' }); };
const SRC = { LINE: 'LINE', HPB: 'ホットペッパー', TEL: '電話', TEN: '店頭', BLK: '予定' }, MK = { LINE: 'L', HPB: 'H', TEL: '電', TEN: '店' };
const WB = [['wakeru', '担当した人で分ける'], ['tantou', '主の担当から引く'], ['mise', 'だれからも引かない']];
// 返金の設定（定め＝docs/regi-3d1s.md）。欄が無い時だけ初めの値。読めない値を初めの値に見せない
const HDB = [['tantou', '元の担当から引く'], ['mise', 'だれからも引かない']], HHB = [['kaeshita', '返した日'], ['moto', '会計した日']], henset = ({ henkinDare = 'tantou', henkinHi = 'kaeshita' }) => ({ henkinDare, henkinHi });
const staff = () => S.staff.filter((x) => !x.del), menus = () => S.menus.filter((x) => !x.del), custs = () => S.customers.filter((x) => !x.del);
const stName = (id) => S.staff.find((x) => x.id === id)?.name ?? '';
const by = (a, b) => a.start - b.start || a.staffId.localeCompare(b.staffId);
const day = (d) => S.bookings.filter((b) => b.date === d && LIVE.includes(b.status)).sort(by), guests = (d) => day(d).filter((b) => b.kind !== 'block');
const who = (b) => esc(nameOf(S, b)) + (b.kind === 'block' || !b.custId ? '' : ' 様');
const sugi = (b) => b.date < today || (b.date === today && b.start + b.len <= now);
// 灰色＝会計済み。時間が過ぎただけの予約は色を残す（会計を忘れた予約が灰色に紛れないように）。施術中＝ホームの「今いるお客さま」と同じ人
const sumi = (b) => b.kind !== 'block' && paid(S, b.id), chu = (b) => b.kind !== 'block' && b.date === today && b.status === 'kita' && !sumi(b);
const yasuJi = (d) => (S.shop.closedDow.includes(dow(d)) ? '定休日' : '休み');
// 予約の表の見出しに付ける字（定め＝docs/heiten-yasumi.md）。出勤の日は何も足さない
const yasuHd = (d, sid) => (workOf(S, d, sid) ? '' : ` <small>${yasuJi(d)}</small>`);
const closed = (d) => staff().every((s) => !workOf(S, d, s.id));
const I = { shukei: '<path d="M6 11v8M12 5v14M18 14v5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', kar: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', reji: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 8h8M8 12h2M12 12h4M8 16h2M12 16h4"/>', set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };

/* 部品 */
const at = (o) => Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (t, a, o = {}, c = '') => `<button type="button" class="b ${c}" data-a="${a}"${at(o)}>${t}</button>`;
const seg = (l, on, a) => `<div class="seg" role="group">${l.map(([k, t]) => `<button type="button" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}" data-a="${a}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
const sg = (l, on, f, c = '') => `<div class="sg ${c}" role="group">${l.map(([k, t]) => { const o = Array.isArray(on) ? on.includes(k) : on === k; return `<button type="button" class="b ${o ? 'sel' : ''}" aria-pressed="${o}" data-a="${Array.isArray(on) ? 'tog' : 'set'}" data-f="${f}" data-v="${esc(k)}">${esc(t).replaceAll('＋', '＋<wbr>')}</button>`; }).join('')}</div>`;
const fl = (l, x, id) => `<div class="fl">${id ? `<label for="${id}">${l}</label>` : `<span class="l">${l}</span>`}${x}</div>`;
// お客さまを探す欄（虫めがね・欄・消す）。一覧・予約の窓・レジの窓の3か所とも、ここから出す
const sagasuRan = (zoku, kesu) => `<div class="sb"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input class="ip" type="search" ${zoku} autocomplete="off"><button type="button" data-a="${kesu}">消す</button></div>`;
const sagasuInp = (l, hint) => fl(l, sagasuRan(`id="f-q" data-f="q" value="${esc(P.d.q)}" placeholder="${hint}"`, 'qkesu'), 'f-q');
const inp = (f, l, o = '') => fl(l, `<input class="ip" id="f-${f}" data-f="${f}" value="${esc(P.d[f])}" autocomplete="off" ${o}>`, 'f-' + f);
const area = (f, l) => fl(l, `<textarea class="ip" id="f-${f}" data-f="${f}">${esc(P.d[f])}</textarea>`, 'f-' + f);
const erabu = (f, l, opts) => { const v = P.d[f]; return fl(l, `<select class="ip" id="f-${f}" data-f="${f}">${v ? '' : '<option value="" disabled selected>選んでください</option>'}${opts.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`, 'f-' + f); }; // 値は字のまま。空の時だけ「選んでください」
const opts_ = (v, opts) => (opts.includes(v) ? opts : [...opts, v].sort((x, y) => x - y)).map((m) => `<option value="${m}" ${m === v ? 'selected' : ''}>${hm(m)}</option>`).join('');
const sel = (f, l, opts) => fl(l, `<select class="ip" id="f-${f}" data-f="${f}" data-n="1">${opts_(P.d[f], opts)}</select>`, 'f-' + f);
const sw = (f, on, l, o = { a: 'flip', f }) => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(l)}"${at(o)}></button>`;
const swRow = (f, t, p) => `<div class="row f"><div class="g"><b>${t}</b>${p ? `<p>${p}</p>` : ''}</div>${sw(f, P.d[f], t)}</div>`;
const times = (a, b) => { const l = []; for (let m = a; m <= b; m += STEP) l.push(m); return l; };
const tag = (b) => `<span class="tag ${b.src}">${SRC[b.src] ?? ''}</span>`;
const top_ = (t, r, c = '') => `<div class="top ${c}"><h2>${t}</h2>${r}</div>`;
const addB = (c = 'k') => btn('予約を入れる', 'new', { d: R.v === 'cal' ? R.d : today }, c);

/* ホームの売上と見込み（定め＝docs/regi-2d.md）。押した方だけ出し、どこを触っても隠す */
const GAKU = { uri: ['ここまでの売上', daySales], miko: ['今日の見込み', mikomi] };
let deteru = '', osareta = '', osaT; // osareta＝今 効いたばかりの釦。800msの間、同じ釦の2打目は何もしない
const shirushi = (v) => { clearTimeout(osaT); osareta = v; if (v) osaT = setTimeout(() => { osareta = ''; }, 800); };
const gakuji = (v, r) => (deteru === v && r.ok ? yen(r.total) : 'タップで表示');
const gakuran = (v) => { const [l, f] = GAKU[v], r = f(S, today); return `<div><p class="mut">${l}</p>${r.ok ? `<button type="button" class="gkm" data-a="miru" data-v="${v}" aria-label="${l} ${gakuji(v, r)}">${gakuji(v, r)}</button>` : `<p><b>出せません</b></p><p class="mut">${esc(r.msg)}</p>`}</div>`; };
// 釦は作り直さず字だけ替える（触り始めに画面を作り直すと、触った釦の押しが消える）
const kaeru = () => app.querySelectorAll('.gkm').forEach((e) => { const [l, f] = GAKU[e.dataset.v], t = gakuji(e.dataset.v, f(S, today)); if (e.textContent !== t) { e.textContent = t; e.setAttribute('aria-label', l + ' ' + t); } });
const kakusu = () => { shirushi(''); if (deteru) { deteru = ''; kaeru(); } };

/* 画面 */
const V = {};
// 今日の予約が0件の日（定め＝docs/kaiten-a.md）
const KARA = () => `<section class="card kara"><h3>今日の予約はまだありません</h3><p class="mut">電話で受けた予約は、ここから入れます。</p>${btn('予約を入れる', 'new', { d: today })}</section>`;
const kaiNashi = () => { const r = daySales(S, today); return r.ok && !r.count && !r.total; };
const TEJUN = {
  yoyaku: ['予約の入れ方', ['「予約を入れる」を押します。', 'お客さまを選びます。初めての人は「新しいお客さま」を押して、お名前を入れます。', '日にち・始まり・担当・メニューを選びます。', '下の「予約を入れる」を押すと入ります。']],
  kaikei: ['会計のしかた', ['お客さまが来たら、ホームの「来店」を押します。', '終わったら「会計へ」を押します。予約の無い人は「会計する」から始めます。', '金額を確かめて、支払い方を選びます。', '「会計を終える」を押すと終わりです。']],
  shime: ['日締めのしかた', ['「レジ」を開いて「日締め」を押します。', 'レジの現金を数えて、数えた額を打ちます。', 'カードやQRの端末の合計を打って、合っているか見ます。', '明日のお釣りを確かめて、締めます。']],
};
const KOMATTA = () => `<section class="card koma"><h3>困った時</h3>${Object.entries(TEJUN).map(([k, [t]]) => `<button type="button" class="row kmr" data-a="tejun" data-v="${k}"><span class="g">${t}</span><i aria-hidden="true">›</i></button>`).join('')}</section>`;
// 開店の準備の札（定め＝docs/kaiten-b.md）。公式LINEは、つなぐ口を作るまで釦なし・済みにしない
const JUNBI = () => {
  const o = S.shop, m = menus(), p = staff().length, t = tsuriOf(o), g = o.closedDow.map((x) => W[x] + '曜').join('・'), y = m.filter((x) => x.line).length;
  const l = [['メニューと値段', m.length > 0, m.length ? `LINEの予約に出す ${y}つ・お店だけで使う ${m.length - y}つ` : 'まだありません', 'nav', { v: 'set/menu' }], ['スタッフと休み', p > 0, p ? `${p}人・${g ? '定休日は' + g : '定休日なし'}` : 'まだいません', 'nav', { v: 'set/staff' }],
    ['最初のお釣り', t !== null, t === null ? 'まだ決めていません' : yen(t), 'tsuri', {}], ['公式LINEをつなぐ', false, 'まだつなげません', '', {}], ['練習の会計を消す', true, '練習で入れた物は、終わると自動で消えます', 'rhajime', {}]], n = l.filter((x) => x[1]).length;
  return `<section class="card" id="junbi"><h3>開店の準備<small>5つのうち ${n}つ済み</small></h3><div class="jnb" aria-hidden="true"><i style="width:${n * 20}%"></i></div>${l.map(([na, on, j, a, d], i) => `<div class="row jn"><i class="${on ? 'on' : ''}" aria-hidden="true">${on ? '✓' : i + 1}</i><div class="g"><b>${na}</b><p class="mut">${j}</p></div>${a ? btn(a === 'rhajime' ? '練習する' : on ? '見直す' : '決める', a, d, on ? 's' : 's k') : ''}</div>`).join('')}${l.slice(0, 3).every((x) => x[1]) ? `<p class="jno">${btn('開店の準備を終わる', 'jowari', {}, 'big')}</p>` : ''}</section>`;
};
V.home = () => {
  const l = guests(today), here = l.filter((b) => b.status === 'kita' && !paid(S, b.id)), late = l.filter((b) => b.status === 'yoyaku' && b.start <= now), next = l.filter((b) => b.status === 'yoyaku' && b.start > now);
  const r = (b, x, till) => `<div class="row rw"><b>${hm(b.start)}</b><button type="button" class="g" data-a="open" data-id="${b.id}"><b>${who(b)}</b><p>${esc(b.menuName)}・担当 ${esc(stName(b.staffId))}${till ? `・<span class="nb">${hm(b.start + b.len)} まで</span>` : ''}</p></button><span class="ac">${tag(b)}${b.custId ? btn('カルテ', 'cust', { id: b.custId }, 's') : ''}${x}</span></div>`;
  const max = Math.max(1, ...Array.from({ length: 7 }, (_, i) => guests(addDays(today, i)).length));
  return top_(md(today), addB('') + btn('会計する', 'khajime', {}, 'k') + btn('QRを出す', 'qr', {}, 'ph0')) + `<div class="two"><div class="stack">
${S.shop.junbi === true && !RENSHU ? JUNBI() : ''}${l.length ? `${late.length ? `<section class="card"><h3>時間になったお客さま<small>${late.length}人</small></h3>${late.map((b) => r(b, btn('来店', 'stat', { id: b.id, v: 'kita' }, 's k') + btn('来なかった', 'stat', { id: b.id, v: 'konai' }, 's'))).join('')}</section>` : ''}
<section class="card now1"><h3>今いるお客さま<small>${here.length}人</small></h3>${here.map((b) => r(b, btn('会計へ', 'kaikei', { id: b.id }, 's k'), true)).join('') || '<p class="mut">今はいません。</p>'}</section>
<section class="card"><h3>このあとのお客さま<small>${hm(now)} 現在</small></h3>${next.map((b) => r(b, btn('来店', 'stat', { id: b.id, v: 'kita' }, 's'))).join('') || '<p class="mut">今日はこのあとの予約がありません。</p>'}</section>` : KARA()}
<section class="card c3"><div><p class="mut">今日の予約</p><p><b>${l.length}件</b><span class="nb">（会計済み ${l.filter((b) => paid(S, b.id)).length}件）</span></p></div>${gakuran('uri')}${gakuran('miko')}${kaiNashi() ? '<p class="mut kn0">会計をすると、ここに出ます。</p>' : ''}</section></div>
<div class="stack"><section class="card qc pc"><h3>お客さまに友だち追加してもらう</h3><p class="mut">押した時だけ、QRが出ます。</p>${btn('QRを出す', 'qr', {}, 'big')}</section><section class="card"><h3>1週間の予約数</h3><div class="bars">${Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i), n = guests(d).length, c = closed(d); return `<button type="button" class="${i ? '' : 't'}" data-a="goday" data-d="${d}" aria-label="${md(d)} ${c ? '休み' : n + '件'}">${c ? '休' : n}<i style="height:${c ? 0 : Math.round(n / max * 70) + 2}px"></i>${+d.slice(8)}<br>${W[dow(d)]}</button>`; }).join('')}</div></section>${l.length ? '' : KOMATTA()}</div></div>`;
};
// 短い予約も名前が読める高さで描く（定め＝docs/mijikai.md）。15分より短い物は15分の高さ
const takasa = (b) => Math.max(b.len, 15), tsume = (b) => b.len < 30 ? 'mj' : b.len < 40 ? 'tm' : '';
// 1列ぶん。b の重なり（待ちに入れた予約）は横に並べる
function column(d, sid, a, z, me) {
  const w = workOf(S, d, sid), y = (m) => `calc(var(--px)*${(m - a) / STEP})`, k = P?.k === 'bk' && P.isNew ? kariOf(S, P.d) : null, l = day(d).filter((b) => b.staffId === sid), ends = [];
  if (k && k.date === d && k.staffId === sid && k.start >= a && k.start < z) { const len = Math.min(k.len, z - k.start); l.push({ ...k, len, waitLen: k.waitAt < len ? k.waitLen : 0 }); l.sort((p, q) => p.start - q.start); } // 新しい予約の仮の枠（定め＝docs/kariwaku.md）
  let grp = [], gEnd = -1; const lane = new Map();
  const flush = () => { grp.forEach((b) => { lane.get(b).n = ends.length; }); grp = []; ends.length = 0; };
  for (const b of l) { if (b.start >= gEnd) flush(); let i = ends.findIndex((e) => e <= b.start); if (i < 0) i = ends.length; ends[i] = b.start + takasa(b); lane.set(b, { i, n: 1 }); grp.push(b); gEnd = Math.max(gEnd, b.start + takasa(b)); }
  flush();
  let h = '';
  if (!w) h += '<div class="off"></div>';
  else h += times(a, z - STEP).map((m) => `<button type="button" class="cell" data-a="new" data-d="${d}" data-s="${sid}" data-t="${m}" aria-label="${md(d)} ${hm(m)} ${esc(stName(sid))} に予約を入れる"></button>`).join('') + (w.s > a ? `<div class="out" style="top:0;height:${y(w.s)}"></div>` : '') + (w.e < z ? `<div class="out" style="top:${y(w.e)};bottom:0"></div>` : '');
  // 今の線は予約より先に置く＝予約の下を通す（名前の上に重なると取り消し線に見える）
  if (d === today && now > a && now < z) h += `<div class="now" style="top:${y(now)}"></div>`;
  h += l.map((b) => { const { i, n } = lane.get(b), wt = b.kind !== 'block' && b.waitLen ? `<i class="wt" style="top:calc(var(--px)*${b.waitAt / STEP});height:calc(var(--px)*${Math.min(b.waitLen, b.len - b.waitAt) / STEP})">待ち</i>` : '';
    if (b.kari) return `<div class="ev kari ${tsume(b)} ${b.src}" style="top:${y(b.start)};height:calc(var(--px)*${takasa(b) / STEP} - 1px);left:calc(${100 * i / n}% + 3px);width:calc(${100 / n}% - 6px)">${wt}<b>${b.kind === 'block' ? '' : `<i class="mk">${MK[b.src] ?? ''}</i>${b.shimei ? '<i class="mk pc">指</i>' : ''}`}${b.na}</b><span>${esc(b.ji)}</span></div>`;
    return `<button type="button" class="ev ${b.id === ireta ? 'ireta' : ''} ${tsume(b)} ${sumi(b) ? 'done' : b.src} ${P?.d?.id === b.id ? 'pick' : ''}" data-a="open" data-id="${b.id}" style="top:${y(Math.min(b.start, z - takasa(b)))};height:calc(var(--px)*${takasa(b) / STEP} - 1px);left:calc(${100 * i / n}% + 3px);width:calc(${100 / n}% - 6px)">${wt}<b>${b.kind === 'block' ? '' : `<i class="mk">${MK[b.src] ?? ''}</i>${b.shimei ? '<i class="mk pc">指</i>' : ''}`}${who(b)}${sumi(b) ? '<small>済</small>' : chu(b) ? '<small class="chu">施術中</small>' : ''}</b><span>${b.kind === 'block' ? `${hm(b.start)}〜${hm(b.start + b.len)}` : esc(b.menuName)}</span>${b.len > 60 && !(wt && b.waitAt < 60) ? `<span>${hm(b.start)}〜${hm(b.start + b.len)}</span>` : ''}</button>`; }).join('');
  // 休みの列は中に高さを作る物が無い＝残った予約が見えなくなるので、幅の分の高さをここで決める
  return `<div class="col ${me ? 'me' : ''}"${w ? '' : ` style="min-height:${y(z)}"`}>${h}</div>`;
}
const legend = '<div class="leg"><span><i class="mk">L</i>LINE</span><span><i class="mk">H</i>ホットペッパー</span><span><i class="mk">電</i>電話</span><span><i class="mk">店</i>店頭</span><span class="pc">指＝指名</span><span>薄い所＝薬を置いて待つ時間</span><span>灰色＝会計済み</span></div>';
// me＝スマホの幅で見せる1人（列は全員ぶん描き、css で絞る＝端末を回しても崩れない）
const grid = (cols, heads, cls = '', me = null) => { const [a, z] = habaOf(S, [...new Set(cols.map((c) => c[0]))], [...new Set(cols.map((c) => c[1]))]), g = `grid-template-columns:var(--tw) repeat(${cols.length},minmax(0,1fr))`; return `<div class="cal ${cls} ${me ? 'hitori' : ''}${me && cols.some(([d, s]) => s === me && !workOf(S, d, s)) ? ' yasu' : ''}" style="--tw:${cls ? '58px' : 'clamp(38px,5vw,58px)'}"><div class="hd" style="${g}"><span></span>${heads.join('')}</div><div class="tg" style="${g}"><div class="tms">${times(a, z).map((m) => `<i style="top:calc(var(--px)*${(m - a) / STEP})">${hm(m)}</i>`).join('')}${now > a && now < z && cols.some(([d]) => d === today) ? `<span class="nw" style="top:calc(var(--px)*${(now - a) / STEP})"></span>` : ''}</div>${cols.map(([d, s]) => column(d, s, a, z, s === me)).join('')}</div></div>`; };
V.cal = () => {
  const d = R.d, m = R.m, n = { day: 1, week: 7 }[m];
  const mv = (k) => (m === 'month' ? addDays(addDays(d.slice(0, 7) + '-15', k * 30).slice(0, 7) + '-01', 0) : addDays(d, k * n));
  const mon = addDays(d, -((dow(d) + 6) % 7)), t = m === 'day' ? md(d) : m === 'week' ? `${+mon.slice(5, 7)}月${+mon.slice(8)}日〜${+addDays(mon, 6).slice(8)}日` : `${d.slice(0, 4)}年${+d.slice(5, 7)}月`;
  const yj = `<span class="yj">${btn('‹', 'cal', { d: mv(-1) })}${btn('今日', 'cal', { d: today })}${btn('›', 'cal', { d: mv(1) })}</span>`;
  const sid = staff().some((s) => s.id === ui.st) ? ui.st : staff()[0].id, stSeg = seg(staff().map((s) => [s.id, s.name]), sid, 'who');
  const h = top_(t + yj, (m === 'week' ? stSeg : '') + seg([['day', '1日'], ['week', '1週間'], ['month', '1ヶ月']], m, 'mode') + addB());
  if (m === 'day') return h + (staff().length > 1 ? `<div class="erabu">${stSeg}</div>` : '') + legend + grid(staff().map((s) => [d, s.id]), staff().map((s) => `<span${s.id === sid ? ' class="me"' : ''}>${esc(s.name)} <small>${guests(d).filter((b) => b.staffId === s.id).length}件</small>${yasuHd(d, s.id)}</span>`), '', sid);
  if (m === 'week') { const ds = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
    return h + legend + grid(ds.map((x) => [x, sid]), ds.map((x) => `<button type="button" class="${x === today ? 'today' : ''}" data-a="goday" data-d="${x}">${+x.slice(8)} <small>${W[dow(x)]}</small>${yasuHd(x, sid)}</button>`), 'pc') + `<div class="stack ph0">${ds.map((x) => { const l = day(x).filter((b) => b.staffId === sid); return `<section class="card"><h3>${md(x)}<small>${workOf(S, x, sid) ? l.length + '件' : '休み'}</small></h3>${l.map((b) => `<button type="button" class="row" data-a="open" data-id="${b.id}"><b>${hm(b.start)}</b><div class="g"><b>${who(b)}</b><p>${esc(b.menuName ?? '')}</p></div>${tag(b)}</button>`).join('')}</section>`; }).join('')}</div>`; }
  return h + '<div class="leg pc"><span>灰色＝会計済み</span></div>' + month(d, (x) => { const l = guests(x); return { a: 'goday', h: l.slice(0, 4).map((b) => `<span class="e ${sumi(b) ? 'done' : b.src}"><i class="mk">${MK[b.src] ?? ''}</i>${hm(b.start)} ${esc(nameOf(S, b))}</span>`).join('') + (l.length > 4 ? `<span class="e">ほか${l.length - 4}件</span>` : ''), n: closed(x) ? yasuJi(x) : l.length + '件', m: closed(x) ? '休' : '' }; });
};
function month(d, f) {
  const a = d.slice(0, 7) + '-01', pad = (dow(a) + 6) % 7; let h = [...'月火水木金土日'].map((x) => `<span class="w">${x}</span>`).join('') + '<span class="day" aria-hidden="true"></span>'.repeat(pad), n = pad, x = a;
  for (; x.slice(0, 7) === a.slice(0, 7); x = addDays(x, 1), n++) { const c = f(x); h += `<button type="button" class="day ${x === today ? 'now0' : ''} ${closed(x) ? 'cl' : ''} ${c.c ?? ''}" data-a="${c.a}" data-d="${x}" aria-label="${md(x)} ${c.n ?? ''}"><span class="n"><b>${+x.slice(8)}</b><span>${c.m ? `<span class="pc">${c.n}</span><span class="ph0">${c.m}</span>` : c.n ?? ''}</span></span>${c.h}</button>`; }
  return `<div class="mon">${h}${'<span class="day" aria-hidden="true"></span>'.repeat((7 - n % 7) % 7)}</div>`;
}
const visits = (c) => S.bookings.filter((b) => b.custId === c.id);
const nextOf = (c) => visits(c).filter((b) => b.status === 'yoyaku' && (b.date > today || (b.date === today && b.start + b.len > now))).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)[0];
const find = (q) => { const k = norm(q), t = telKey(q); return custs().filter((c) => !k || norm(c.name).includes(k) || norm(c.yomi).includes(k) || (t.length > 1 && telKey(c.tel).includes(t))); };
// 探した字の所に色を付ける。f は探す時と同じ揃え方（かな・全角・ハイフン）
const hit = (t, k, f) => { const c = [...String(t ?? '')], m = []; let s = ''; c.forEach((x, i) => { const n = f(x); for (let j = 0; j < n.length; j++) m.push(i); s += n; }); const a = k ? s.indexOf(k) : -1; if (a < 0) return esc(t); const x = m[a], y = m[a + k.length - 1] + 1; return esc(c.slice(0, x).join('')) + '<mark>' + esc(c.slice(x, y).join('')) + '</mark>' + esc(c.slice(y).join('')); };
const kanaBar = () => `<div class="ks">${['', ...'あかさたなはまやらわ'].map((r) => `<button type="button" class="b ${r ? '' : 'pc'} ${ui.row === r ? 'sel' : ''}" aria-pressed="${ui.row === r}" data-a="krow" data-v="${r}">${r || '全員'}</button>`).join('')}</div>`;
function custList() {
  const q = norm(ui.q), tq = telKey(ui.q), hn = (t) => hit(t, q, norm), ht = (t) => hit(t, tq.length > 1 ? tq : '', telKey);
  const rt = raiten(S, today), lastOf = (c) => rt(c.id).mae;
  let l = find(ui.q).filter((c) => q || !ui.row || rowOf(c.yomi) === ui.row); const yo = (a, b) => (a.yomi || 'ん').localeCompare(b.yomi || 'ん', 'ja');
  if (ui.sort === 'old') l = l.filter((c) => lastOf(c) && !nextOf(c)).sort((a, b) => lastOf(a).date.localeCompare(lastOf(b).date) || yo(a, b));
  else l.sort(ui.sort === 'yomi' ? yo : (a, b) => (lastOf(b)?.date ?? '').localeCompare(lastOf(a)?.date ?? '') || yo(a, b));
  const hd = q ? `<p class="mut qn">${l.length}人</p>` : kanaBar();
  if (!l.length) return hd + `<div class="card"><p>見つかりません。</p><p class="mut" style="margin-bottom:12px">名前・よみ・電話番号のどれかで探せます。</p>${btn('新しいお客さまを足す', 'cnew')}</div>`;
  let g = ''; const j = (d) => (d === today ? '今日' : md(d));
  return hd + `<div class="lst"><div class="lh"><span>名前</span><span>電話</span><span>前に来た日</span><span>来店</span><span>担当</span><span>次の予約</span><span></span></div>${l.map((c) => { const r = rowOf(c.yomi), a = lastOf(c), n = nextOf(c); let x = ''; if (ui.sort === 'yomi' && r !== g) { g = r; x = `<div class="lg pc">${r}${r === 'ほか' ? '' : '行'}</div>`; } return x + `<button type="button" class="lr" data-a="cust" data-id="${c.id}"><span><b>${hn(c.name)} 様</b><span class="mut">${hn(c.yomi)}</span>${q ? `<span class="mut sp">${ht(c.tel)}</span>` : ''}</span><span class="pc">${ht(c.tel)}</span><span class="pc">${a ? j(a.date) : 'まだ'}</span><span class="pc">${rt(c.id).kai}回</span><span class="pc">${a ? esc(a.staffName ?? stName(a.staffId)) : ''}</span><span class="pc">${n ? `${j(n.date)} ${hm(n.start)}` : '<span class="mut">なし</span>'}</span><span class="mut sp">${n ? `次 ${j(n.date)} ${hm(n.start)}` : a ? `前 ${j(a.date)}` : ''}</span><span class="mut">›</span></button>`; }).join('')}</div>`;
}
V.kar = () => {
  if (R.id) return karte();
  return top_(`お客さま<small>${custs().length}人</small>`, seg([['yomi', '五十音順'], ['new', '来店が新しい順'], ['old', 'しばらく来ていない']], ui.sort, 'sort') + btn('お客さまを足す', 'cnew', {}, 'k'), 'tk') + sagasuRan(`id="q" value="${esc(ui.q)}" placeholder="名前・よみ・電話番号で探す" aria-label="お客さまを探す"`, 'qclr') + `<div id="cl">${custList()}</div>`;
};
// 来なかった事にした後、カルテの一番上に出すカード（定め＝docs/konai-2.md）。人か画面が変わった時と、予約が決めた時のままでなくなった時に消す
let kona = null;
const konaCard = (c) => {
  const b = kona && S.bookings.find((x) => x.id === kona.id); if (kona && (kona.cust !== c.id || !b || chigau(b, kona.moto))) kona = null;
  return kona ? `<section class="card kona"><b>✓ 来なかった事にしました</b>${kona.o ? btn('元に戻す', 'konamodo', {}, 's') : ''}</section>` : '';
};
function karte() {
  const c = S.customers.find((x) => x.id === R.id && !x.del); if (!c) return top_('お客さまが見つかりません', btn('一覧へ戻る', 'nav', { v: 'kar' }));
  const kn = konaiKazu(S, c.id, today), zen = raiten(S, addDays(today, -1))(c.id).mae; // 前回＝今日より前の一番新しい来店
  const rt = raiten(S, today)(c.id), nk0 = nankaime(S, today)(c.id, today), vs = visits(c).filter((b) => b.kind !== 'block' && b.status !== 'torikeshi' && isDate(b.date)).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start), saki = vs.find((b) => b.status === 'yoyaku' && b.date >= today);
  const kr = kiroku(S, c.id), gk = (n) => (n === null ? '—' : yen(n)), k = (a, b) => `<div class="row"><span class="mut" style="width:84px">${a}</span><span class="g">${b}</span></div>`, NM = { yoyaku: '予約中', kita: '会計まだ', konai: '来なかった', torikeshi: '取り消し' };
  return top_(esc(c.name) + ' 様', btn('‹ 一覧', 'nav', { v: 'kar' }) + btn('直す', 'cedit', { id: c.id }) + btn('予約を入れる', 'new', { d: today, c: c.id }, 'k')) + `<div class="two" style="grid-template-columns:${innerWidth < 900 ? '' : 'minmax(0,1fr) minmax(0,1.6fr)'}"><div class="stack">${konaCard(c)}<section class="card"><h3>お客さま</h3>${k('よみ', esc(c.yomi) || '—')}${k('電話', c.tel ? `<a href="tel:${telKey(c.tel)}">${esc(c.tel)}</a>` : '—')}${k('来店', nk0.aru ? `${nk0.kai}回目（今日）` : rt.kai + '回')}${k('前回', zen ? hiJi(zen.date, today) : '—')}${k('来なかった', kn.kai ? `<b>${kn.ji.split(/(?<=・)/).map((x) => `<span class="hitok">${x.replace('年', '年<wbr>')}</span>`).join('')}</b>` : kn.ji)}${k('担当', esc(rt.mae ? rt.mae.staffName ?? stName(rt.mae.staffId) : saki ? stName(saki.staffId) : '') || '—')}${k('予約の入口', SRC[vs.at(-1)?.src] ?? '—')}</section>${kn.kai ? '<section class="card"><p class="mut">この記録は、お店の人だけに見えます。</p></section>' : ''}
${c.note ? `<section class="note"><b>注意すること</b><p style="white-space:pre-wrap">${esc(c.note)}</p></section>` : ''}<section class="card"><h3>好み・メモ</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.memo) || '<span class="mut">まだありません。「直す」から書けます。</span>'}</p></section></div>
<section class="card"><h3>来店の記録${kr.goukei === undefined ? '' : `<small>合計 ${gk(kr.goukei)}</small>`}</h3>${kr.gyo.map((r) => { const b = r.b, sub = b ? ['担当 ' + stName(b.staffId), b.memo] : ['予約なし', '担当 ' + r.staffName]; return `<button type="button" class="row kre" ${b ? `data-a="open" data-id="${b.id}"` : `data-a="kiroku" data-id="${esc(r.saleId)}"`}><span class="kdt"><b>${r.date ? md(r.date) : '日にちが読めません'}</b>${r.time < 0 ? '' : `<span class="mut">${hm(r.time)}</span>`}</span><span class="kna"><b>${esc(r.name)}</b><span class="mut">${esc(sub.filter(Boolean).join('・'))}</span></span><b>${r.gaku !== undefined ? gk(r.gaku) : b.status === 'yoyaku' && sugi(b) ? '来店を確かめる' : NM[b.status] ?? ''}</b></button>`; }).join('') || '<p class="mut">まだありません。</p>'}</section></div>`;
}
V.set = () => {
  const s = seg([['menu', 'メニュー'], ['staff', 'スタッフ'], ['shop', 'お店']], R.t, 'stab');
  if (R.t === 'menu') { const r = (m) => `<div class="mw"><button type="button" class="mr ${P?.k === 'menu' && P.d.id === m.id ? 'pick' : ''}" data-a="menu" data-id="${m.id}"><span><b>${esc(m.name).replaceAll('＋', '＋<wbr>')}</b><span class="mut ph0"><br>${m.min ? m.min + '分' : ''}</span></span><span class="pc">${m.min ? m.min + '分' : ''}</span><span class="mut pc">${m.waitLen ? `${m.waitAt}分後に ${m.waitLen}分` : ''}</span><b class="y">${yen(m.price)}</b><span></span><span class="mut pc">›</span></button>${sw('line', m.line, m.name + ' LINEの予約に出す', { a: 'mline', id: m.id })}</div>`, kumi = (m) => { const o = ui.mg[m.id]; return o && o[1] === !!m.line ? o[0] : !!m.line; }, g = (t, on) => `<div class="lg">${t}　${menus().filter((m) => !!m.line === on).length}つ</div>${menus().filter((m) => kumi(m) === on).map(r).join('')}`;
    return top_('メニューと値段', s + btn('＋ メニューを足す', 'mnew', {}, 'k')) + `<div class="lst"><div class="mh mut"><span>メニュー</span><span>時間</span><span>待ち時間</span><span class="y">値段（税込）</span><span>LINE</span><span></span></div>${g('LINEの予約に出す', true)}${g('お店だけで使う', false)}</div>`; }
  if (R.t === 'staff') { const d = R.d, sid = staff().some((x) => x.id === ui.st) ? ui.st : staff()[0].id, mv = (k) => addDays(d.slice(0, 7) + '-15', k * 30).slice(0, 7) + '-01', hh = (m) => (m % 60 ? hm(m) : m / 60);
    return top_(`スタッフ<span class="yj">${btn('‹', 'sm', { d: mv(-1) })}<span class="b" style="cursor:default">${d.slice(0, 4)}年${+d.slice(5, 7)}月</span>${btn('›', 'sm', { d: mv(1) })}</span>`, s + btn('＋ スタッフを足す', 'snew', {}, 'k')) + `<div class="stack"><section class="card"><h3>いつもの勤務<small>押すと直せます</small></h3>${staff().map((p) => `<button type="button" class="row" data-a="staff" data-id="${p.id}"><b class="g">${esc(p.name)}</b><span>${hm(p.start)}〜${hm(p.end)}</span><span class="mut">${p.offDow.length ? '休み ' + p.offDow.map((x) => W[x]).join('・') : '定休日だけ休み'}</span></button>`).join('')}</section><div class="ph0">${seg(staff().map((x) => [x.id, x.name]), sid, 'who')}</div>
${month(d, (x) => ({ a: 'shift', c: P?.k === 'shift' && P.d.date === x ? 'pick' : '', h: staff().map((p) => { const w = workOf(S, x, p.id); return `<span class="sh ${w ? '' : 'hol'} ${p.id === sid ? 'me' : ''}"><span class="nm">${esc(p.name)}</span><span class="ls">${w ? hh(w.s) + '〜<wbr>' + hh(w.e) : '休'}</span><span class="ss">${w ? '出' : '休'}</span></span>`; }).join('') }))}<p class="mut">日にちを押すと、その日だけの休みや時間を決められます。</p></div>`; }
  const o = S.shop, rs = resiOf(o), nai = 'まだ入っていません';
  return top_('お店', s) + `<div class="two"><section class="card"><h3>お店のこと</h3>${[['名前', esc(o.name)], ['開いている時間', `${hm(o.open)}〜${hm(o.close)}`], ['定休日', o.closedDow.map((x) => W[x] + '曜').join('・') || 'なし'], ['待ち時間に別の予約を', o.waitDouble ? '入れる' : '入れない'], ['割引した分は', WB.find(([k]) => k === (o.waribiki ?? 'wakeru'))?.[1] ?? '選び直してください'], ['返金した分は', HDB.find(([k]) => k === henset(o).henkinDare)?.[1] ?? '選び直してください'], ['返金を引く日は', HHB.find(([k]) => k === henset(o).henkinHi)?.[1] ?? '選び直してください']].map((r) => `<div class="row"><span class="g mut">${r[0]}</span><span>${r[1]}</span></div>`).join('')}<p style="margin-top:12px">${btn('直す', 'shop')}</p></section>
<section class="card" id="resi"><h3>レシートと領収書</h3>${rs ? [['住所', esc(rs.addr) || nai], ['電話', esc(rs.tel) || nai], ['インボイスの登録', rs.inv === null ? nai : rs.inv ? rs.toroku : 'なし']].map((r) => `<div class="row rs"><span class="mut">${r[0]}</span><span>${r[1]}</span></div>`).join('') : '<p class="err">読めません。直してください</p>'}<div class="row rs"><span class="mut">ポイントを使った時の領収書</span><span>${{ uketori: '受け取った額', goukei: '合計の額' }[ryogakuOf(o)] ?? '読めません。直してください'}</span></div><p style="margin-top:12px">${btn('直す', 'resi')}</p></section>${nyusetFuda(o)}${ps.fuda(S, today)}
${RENSHU ? `<section class="card"><h3>会計の練習</h3><p class="mut" style="margin-bottom:12px">今は練習中です。終わると、練習で入れた物は消えます。</p>${btn('練習を終わる', 'rowari')}</section>` : `<section class="card"><h3>会計の練習</h3><p class="mut" style="margin-bottom:12px">本物の売上や予約に入らない練習ができます。終わると消えます。</p>${btn('練習を始める', 'rhajime')}</section><section class="card"><h3>見本の中身</h3><p class="mut" style="margin-bottom:12px">入れた物は、この端末の中だけに残ります。最初の見本に戻せます。</p><p class="mib">${btn('最初の見本に戻す', 'reset', {}, 'red')}${btn('開店の日の見本にする', 'reset', { kaiten: 1 }, 'red')}</p></section>`}</div>`;
};

/* 横から出る窓 */
const PN = {};
const newBk = (o) => ({ k: 'bk', isNew: true, d: { id: uid(), cid: uid(), kind: 'cust', src: 'TEL', date: today, start: null, len: null, staffId: null, menuId: null, custId: null, shimei: false, memo: '', title: '', mode: 'find', q: '', nname: '', nyomi: '', ntel: '', status: 'yoyaku', ...o } });
// 直す窓の状態の所（定め＝docs/konai.md）。過ぎた「まだ」は選びでなく、状態だけを変える大きい釦。どれを出すかは窓を開いた時に決めた物（P.moto・P.sugita）
const erabi = (old) => {
  const s = P.moto.status, mada = s === 'yoyaku' && P.sugita, nai = btn('来なかった', 'bstat', { v: 'konai' }, 'big red');
  if (mada) return `<div class="kitaka">${btn('来店した', 'bstat', { v: 'kita' }, 'big')}${nai}</div>`;
  return fl('お客さまは', sg([['yoyaku', 'まだ'], ['kita', '来店'], ...(LIVE.includes(s) ? [] : [['konai', '来なかった']])], P.d.status, 'status')) + (s === 'kita' && P.sugita && !paid(S, old.id) ? nai : '');
};
// 過ぎた予約の知らせの字。1分ごとにここだけを書き替える。窓は描き直さない（定め＝docs/konai-3.md）
const sugiHtml = () => { const c = clock(), [a, b] = sugiJi(P.moto, c.today, c.now); return `<b>${a}</b><br>${b}`; };
const sugiKae = () => { const e = P?.k === 'bk' && $('#sugi'); if (e && e.innerHTML !== sugiHtml()) e.innerHTML = sugiHtml(); };
// 前に来なかったお客さまの新しい予約に出す知らせ。止めない
const maeHtml = () => '予約はそのまま入れられます。' + (isDate(P.d.date) && P.d.date > clock().today ? '前の日に確かめの電話をすると安心です。' : '');
const maeFuda = (c) => { const n = konaiKazu(S, c.id, clock().today); return n.kai ? `<div class="maef"><p class="note"><b>来なかった事が${n.kai}回あります</b>${n.saigo ? '<br>' + esc(n.saigo) : ''}</p><p class="mut" id="maeji">${maeHtml()}</p></div>` : ''; };
// 予約の窓の始まりの選び＝窓の日付の、表と同じ幅。保存してある予約をその日のまま開いている時は、その予約の時刻も入る
const hajimari = () => { const d = P.d, o = !P.isNew && S.bookings.find((b) => b.id === d.id && b.date === d.date), [a, z] = habaOf(S, [d.date], staff().map((s) => s.id), o || null); return times(a, z - STEP); };
PN.bk = () => {
  const d = P.d, ms = menus().filter((m) => m.min || m.id === d.menuId), old = !P.isNew && S.bookings.find((b) => b.id === d.id), gone = old && S.menus.find((m) => m.id === old.menuId)?.del, blk = d.kind === 'block';
  const c = d.custId && S.customers.find((x) => x.id === d.custId);
  const cust = P.isNew && d.mode === 'new' ? `${inp('nname', 'お名前', 'maxlength="40"')}${inp('nyomi', 'よみ（ひらがな）', 'maxlength="40"')}${inp('ntel', '電話', 'type="tel" inputmode="tel" maxlength="20"')}${btn('いるお客さまから探す', 'cmode', { v: 'find' }, 's')}`
    : c ? fl('お客さま', `<div class="row f" style="padding:0"><div class="g"><b>${esc(c.name)} 様</b><p>${esc(c.tel)}</p></div>${btn('カルテ', 'cust', { id: c.id }, 's')}${btn('変える', 'cpick', { v: '' }, 's')}</div>${c.note ? `<p class="note" style="margin-top:8px">${esc(c.note)}</p>` : ''}`)
      : sagasuInp('お客さま', '名前・よみ・電話番号で探す') + `<div class="res" id="res">${resHtml()}</div>${P.isNew ? `<div class="sg">${btn('新しいお客さま', 'cmode', { v: 'new' })}<button type="button" class="b ${d.mode === 'ato' ? 'sel' : ''}" aria-pressed="${d.mode === 'ato'}" data-a="cmode" data-v="ato">名前はあとで</button></div>` : ''}`;
  const oc = old && !blk && S.customers.find((x) => x.id === old.custId), kai = oc && LIVE.includes(old.status) ? nankaime(S, today)(oc.id, old.date) : null, tel = telKey(oc?.tel);
  const sita = [kai && (kai.kai === 1 ? 'はじめて' : `${kai.kai}回目`), oc?.tel && esc(oc.tel)].filter(Boolean).join('・');
  const gaku = blk || (old && paid(S, old.id)) ? null : old && old.menuId === d.menuId ? old.price : S.menus.find((m) => m.id === d.menuId)?.price; // 保存した時に入る額
  const end = d.start !== null && d.len ? d.start + d.len : null;
  const body = `${!P.isNew && P.sugita && P.moto.status === 'yoyaku' ? `<p class="note" id="sugi">${sugiHtml()}</p>` : ''}${P.isNew ? sg([['cust', 'お客さまの予約'], ['block', '休憩・予定']], d.kind, 'kind', 'w') : `<div class="row f" style="padding:0"><b class="g" style="font-size:18px">${blk ? esc(d.title) : who(old)}</b>${tag(old)}</div>${sita ? `<div class="row f nks0"><span class="g mut">${sita}</span>${tel ? `<a class="b s" href="tel:${tel}">電話する</a>` : ''}</div>` : ''}${blk ? '' : erabi(old)}`}
${blk ? inp('title', '名前', 'maxlength="30" placeholder="休憩"') : P.isNew ? fl('受けた所', sg([['TEL', '電話'], ['TEN', '店頭']], d.src, 'src')) : ''}
<div class="g2">${inp('date', '日にち', 'type="date" required')}${sel('start', '始まり', hajimari())}</div>
${fl('担当', sg(staff().map((s) => [s.id, s.name]), d.staffId, 'staffId'))}
${blk ? '' : fl('メニュー', sg([...(gone ? [[old.menuId, old.menuName]] : []), ...ms.map((m) => [m.id, m.name])], d.menuId, 'menuId', 'w') + (Number.isInteger(gaku) ? `<p id="ryokin">料金 <b>${yen(gaku)}</b></p>` : ''))}
${fl(`かかる時間<span id="yasumi">${yasumi()}</span>`, `<div class="un">${btn('−30分', 'len', { v: -30 })}<b class="g" style="flex:1;text-align:center" id="when">${end ? `${hm(d.start)}〜${hm(end)}` : '—'}</b>${btn('＋30分', 'len', { v: 30 })}</div>${old && !paid(S, old.id) && LIVE.includes(d.status) ? `<p id="nobi" class="mut">${nobiHtml()}</p>` : ''}`)}
${blk ? '' : cust + (P.isNew && c ? maeFuda(c) : '') + fl('指名', sg([['1', 'あり'], ['', 'なし']], d.shimei ? '1' : '', 'shimei'))}${area('memo', 'メモ')}${P.isNew || blk || !LIVE.includes(old.status) ? '' : paid(S, old.id) ? btn('会計を見る', 'kmita', { id: old.id }, 'big') : old.date <= today ? btn('会計へ', 'kaikei', { id: old.id }, 'big') : ''}`;
  return [P.isNew ? '予約を入れる' : blk ? '予定を直す' : '予約を直す', (old?.status === 'torikeshi' ? '<p class="note">取り消した予約です。戻す時は「まだ」を選んで保存します。</p>' : old?.status === 'konai' ? '<p class="note">来なかった事にした予約です。戻す時は「まだ」か「来店」を選んで保存します。</p>' : '') + body, (P.isNew || old.status === 'torikeshi' ? '' : btn(P.ask2 ? (blk ? 'この予定を消す' : '本当に取り消す') : blk ? '予定を消す' : '予約を取り消す', 'bcancel', {}, 'red')) + btn(P.isNew ? (blk ? '予定を入れる' : '予約を入れる') : 'この内容に変える', 'save', {}, 'k big')];
};
// 来なかった の確かめ（定め＝docs/konai-2.md・絵31②）。字は開いた時に決めて、開いている間は変えない
PN.konai = () => ['来なかった', `<section class="card kkaku"><h3>${P.dare}を<wbr>来なかった事にしますか</h3>${P.gyo.map((x) => `<p>${x}</p>`).join('')}</section>${btn('やめる', 'konayame', {}, 'big')}`, btn('来なかった事にする', 'konakime', {}, 'k big')];
const KMODO = { dame: '決めると、元に戻せません。', sugu: '戻せるのは、すぐ後に出る「元に戻す」だけです。', ato: 'あとで戻せます。別の予約を入れた後や、担当が休み・外れた後は戻せません。' };
const konaiHiraku = (id, moto, kara) => {
  const b = S.bookings.find((x) => x.id === id); if (!b) return toast('この予約は見つかりません。');
  const t = clock(), m = konaiMae(S, id, t);
  open({ k: 'konai', d: { id }, moto, kara, modo: m.modosu, dare: b.custId ? who(b) : 'お名前がまだの予約', gyo: [b.date === t.today ? '今日の売上には入りません。' : '売上には入りません。', ...(m.aku ? [hm(t.now) + ' からの時間が空きます。'] : []), KMODO[m.modosu]] });
  tomeru(800); // 前の釦の2打目で決めない・やめない
};
const yasumi = () => { const { staffId, date } = P.d; return staffId && isDate(date) && !workOf(S, date, staffId) ? '　この日は休みです。' : ''; };
// 日付を打った時、窓は作り直さない（作り直すと、打つ所が年へ戻る）。同じ中身なら触らない＝押している最中の釦を消さない（定め＝docs/yoyaku-hizuke.md）
const kae = (f, h) => { const e = document.createElement('div'); e.innerHTML = h; if (e.innerHTML !== f.innerHTML) f.innerHTML = e.innerHTML; };
const ashiKae = () => kae($('.pf'), ashi(PN[P.k]()[2]));
// 何時まで延ばせるか（定め＝docs/nobasu.md）。長い名は、名の所だけ省く
const nobiHtml = () => {
  const q = nobasu(S, P.d); if (!q) return '';
  const { owari, kagiri, made, naze, x } = q, onaji = x?.start === kagiri, toki = x && (onaji ? `次は ${hm(x.start)} ` : `${hm(x.start)} から`);
  const a = made > owari ? `${hm(made)} まで延ばせます。` : x ? 'これ以上は延ばせません。' : '';
  const b = !x ? { kinmu: `勤務は ${hm(kagiri)} までです。`, mise: `お店は ${hm(kagiri)} までです。`, hata: '' }[naze] : x.kind !== 'block' && !x.custId ? toki + (onaji ? 'からの' : '') + '予約です。' : `<span>${toki}${onaji ? '' : ' '}</span><span class="nbn">${esc(nameOf(S, x))}</span><span>${x.kind === 'block' ? '' : ' 様'}です。</span>`;
  return `<span>${a}</span><span>${b}</span>`;
};
const bkHi = () => { $('#yasumi').textContent = yasumi(); if ($('#maeji')) $('#maeji').textContent = maeHtml(); if ($('#nobi')) kae($('#nobi'), nobiHtml()); ashiKae(); if (P.isNew && R.v === 'cal') kae($('main'), V.cal()); };
const resHtml = () => { const kai = P.k === 'kkyaku'; if (!norm(P.d.q) && !telKey(P.d.q)) return ''; const l = find(P.d.q); return l.slice(0, 6).map((c, i) => `<button type="button" class="row ${i ? '' : 'f'}" data-a="${kai ? 'kerabu' : 'cpick'}" data-v="${c.id}"><div class="g"><b>${esc(c.name)} 様</b><p>${esc(c.yomi)}　${esc(c.tel)}</p></div></button>`).join('') + (l.length > 6 ? `<p class="mut" style="padding:8px 0">ほか${l.length - 6}人。もう少し打つと絞れます。</p>` : '') || `<p class="mut" style="padding:10px 0">見つかりません。${kai ? '名前なしのまま会計できます。' : '「新しいお客さま」から足せます。'}</p>`; };
PN.cust = () => [P.isNew ? 'お客さまを足す' : 'お客さまを直す', inp('name', 'お名前', 'maxlength="40"') + inp('yomi', 'よみ（ひらがな）', 'maxlength="40"') + inp('tel', '電話', 'type="tel" inputmode="tel" maxlength="20"') + area('note', '注意すること') + area('memo', '好み・メモ'), (P.isNew ? '' : btn(P.ask2 ? '本当に消す' : 'このお客さまを消す', 'cdel', {}, 'red')) + btn('保存する', 'save', {}, 'k big')];
const kane = (f, l, n = 10, ph = '¥', o = '') => `<input class="ip kane" data-f="${f}" data-kane id="f-${f}" value="${esc(kaneji(P.d[f]))}" inputmode="numeric" maxlength="${n}" aria-label="${l}" autocomplete="off" placeholder="${ph}" ${o}>`;
const nm = (f, u, l) => `<div class="un"><input class="ip" data-f="${f}" id="f-${f}" value="${esc(P.d[f])}" inputmode="numeric" maxlength="7" aria-label="${l}" autocomplete="off"><span>${u}</span></div>`;
PN.menu = () => [P.isNew ? 'メニューを足す' : 'メニューを直す', inp('name', '名前', 'maxlength="40"') + `<div class="g2">${fl('値段（税込）', kane('price', '値段'))}${fl('かかる時間', nm('min', '分', 'かかる時間'))}</div>${fl('待ち時間（カラーなど・なければ空）', `<div class="g2">${nm('waitAt', '分後に', '待ちが始まるまで')}${nm('waitLen', '分間', '待ちの長さ')}</div>`)}${fl('種類', sg([['sejutsu', '施術'], ['shohin', '商品']], P.d.kbn, 'kbn'))}${swRow('line', 'LINEの予約に出す', '切ると、お店だけで使えます。')}${area('desc', 'LINEの「くわしく」に出す説明')}${P.isNew ? '' : '<p class="mut">値段を変えても、もう入っている予約は受けた時の値段のままです。</p>'}`, (P.isNew ? '' : btn(P.ask2 ? '本当に消す' : 'このメニューを消す', 'mdel', {}, 'red')) + btn('保存する', 'save', {}, 'k big')];
const hrs = () => times(360, 1410), dows = [1, 2, 3, 4, 5, 6, 0].map((x) => [String(x), W[x]]);
PN.staff = () => [P.isNew ? 'スタッフを足す' : 'スタッフを直す', inp('name', '名前', 'maxlength="10"') + `<div class="g2">${sel('start', '出勤', hrs())}${sel('end', '帰り', hrs())}</div>${fl('毎週の休み', sg(dows, P.d.offDow, 'offDow', 'd'))}`, (P.isNew ? '' : btn(P.ask2 ? '本当に外す' : 'このスタッフを外す', 'sdel', {}, 'red')) + btn('保存する', 'save', {}, 'k big')];
// その場で担当を変える。開いた行と文の置き場は P.tan の1つだけ（定め＝docs/shift-tantou.md）
const tanRan = (b) => {
  const t = P.tan; if (t?.id !== b.id) return '';
  const l = staff().filter((s) => s.id !== b.staffId).map((s) => [s, apply(S, 'setTantou', { id: b.id, staffId: s.id, moto: t.moto, ...clock() })]), ose = (r) => r.ok || r.canForce;
  return `<div class="tan"><div class="kbs">${l.map(([s, r]) => `<button type="button" class="b s" data-a="tankae" data-s="${esc(s.id)}"${ose(r) ? '' : ' disabled'}>${esc(s.name)}</button>`).join('')}</div>${l.filter(([, r]) => !ose(r)).map(([s, r]) => `<p class="mut">${esc(s.name)}：${esc(r.msg)}</p>`).join('')}${t.msg ? tanMsg(t) : ''}</div>`;
};
const tanMsg = (t) => `<div class="tanm"><p class="err" role="alert">${esc(t.msg)}</p>${t.kiku ? btn('それでも変える', 'tankae', { s: t.kiku, o: 1 }, 's') : ''}</div>`;
const hanRan = (d) => { const l = hanbun(S.staff.find((s) => s.id === d.staffId)); return l.length ? fl('半日', `<div class="sg" role="group">${l.map(([s, e], i) => { const o = d.t === 'on' && d.s === s && d.e === e; return `<button type="button" class="b ${o ? 'sel' : ''}" aria-pressed="${o}" data-a="han" data-s="${s}" data-e="${e}">${i ? '後半' : '前半'} <span class="nb">${hm(s)}〜${hm(e)}</span></button>`; }).join('')}</div>`) : ''; };
PN.shift = () => { const d = P.d, w = d.staffId, l = day(d.date).filter((b) => b.staffId === w), kae = (b) => b.status === 'yoyaku' && b.date >= today && staff().length > 1;
  const tb = P.tan?.id && l.find((b) => b.id === P.tan.id && kae(b)); if (tb && chigau(tb, P.tan.moto)) P.tan = { msg: 'この予約は別の所で変わりました。開き直してください。' }; // 開いた後に別の窓で変わった
  return [md(d.date), fl('スタッフ', sg(staff().map((s) => [s.id, s.name]), w, 'staffId')) + fl('この日は', sg([['', 'いつも通り'], ['off', '休み'], ['on', '時間を変える']], d.t, 't')) + hanRan(d) + (d.t === 'on' ? `<div class="g2">${sel('s', '出勤', hrs())}${sel('e', '帰り', hrs())}</div>` : '') + `<div><p style="font-weight:600">この日の予約　${l.length}件</p>${d.t === 'off' && l.some((b) => b.status === 'yoyaku') ? '<p class="mut">休みにする前に、担当か日を変えます。</p>' : ''}${P.tan?.msg && !(tb && P.tan.id) ? tanMsg({ msg: P.tan.msg }) : ''}${l.map((b) => `<div class="row tr"><div class="g"><b>${hm(b.start)} ${who(b)}</b><p>${esc(b.menuName ?? '')}</p></div><div class="kbs">${btn('開く', 'open', { id: b.id }, 's')}${kae(b) ? btn('担当を変える', 'tan', { id: b.id }, 's') : ''}</div>${kae(b) ? tanRan(b) : ''}</div>`).join('')}</div>`, btn('保存する', 'save', {}, 'k big')]; };
PN.shop = () => ['お店を直す', inp('name', 'お店の名前', 'maxlength="30"') + `<div class="g2">${sel('open', '開店', hrs())}${sel('close', '閉店', hrs())}</div>${fl('定休日', sg(dows, P.d.closedDow, 'closedDow', 'd'))}${swRow('waitDouble', '待ち時間に別の予約を入れる', 'カラーを置いている間などに、別のお客さまを入れられます。')}${fl('割引した分は、だれの売上から引く？', sg(WB, P.d.waribiki, 'waribiki', 't'))}<p class="mut">分ける時、施術の割引は施術の担当から、商品の割引は商品の担当から引きます。変えても、終わった会計はそのままです。</p>${fl('返金した分は、だれの売上から引く？', sg(HDB, P.d.henkinDare, 'henkinDare', 't'))}${fl('返金は、どの日の売上から引く？', sg(HHB, P.d.henkinHi, 'henkinHi', 't'))}<p class="mut">変えても、終わった返金はそのままです。</p>`, btn('保存する', 'save', {}, 'k big')];
// カード・QRの入金の締め日（定め＝docs/gekkei-d2e.md）
const SHIME = { 1: '月末', 2: '15日・月末', 3: '10日・20日・月末', a3: 'Airペイ 月3回', a6: 'Airペイ 月6回' }, SHIMEBI = KIME.map((k) => [k, SHIME[k] ?? `毎週 ${'日月火水木金土'[k[1]]}曜`]), shimeRan = (matome) => (matome ? [['card', 'カード・QR決済の締め日']] : [['card', 'カードの締め日'], ['qr', 'QR決済の締め日']]);
const nyusetFuda = (o) => { const s = nyukinSettei(o); return `<section class="card" id="nyuset"><h3>カード・QRの入金</h3>${s ? shimeRan(s.matome).map(([k, t]) => `<div class="row rs"><span class="mut">${t}</span><span>${SHIMEBI.find(([v]) => v === s[k])[1]}</span></div>`).join('') : '<p class="err">読めません。直してください</p>'}<p style="margin-top:12px">${btn('直す', 'nyuset')}</p></section>`; };
PN.nyuset = () => ['カード・QRの入金', fl('振り込まれ方', sg([['betsu', '別々'], ['matome', 'まとめて']], P.d.kata, 'kata')) + shimeRan(P.d.kata === 'matome').map(([k, t]) => erabu(k, t, SHIMEBI)).join(''), btn('保存する', 'save', {}, 'k big')];
const ps = makePointset({ fl, sg, erabu, inp, btn, shimebi: SHIMEBI }); PN.pointset = () => ps.mado(P);
PN.resi = () => ['レシートと領収書', inp('addr', '住所') + inp('tel', '電話', 'type="tel" inputmode="tel"') + fl('インボイスの登録', sg([['nashi', 'なし'], ['ari', 'あり']], P.d.inv, 'inv')) + (P.d.inv === 'ari' ? inp('toroku', '登録番号', 'maxlength="40" placeholder="T0000000000000"') : '') + `<p class="mut">${P.d.inv === 'ari' ? '登録の日になってから入れてください。その日より前の会計には、登録番号を載せられません。' : '「なし」の店では、番号は出ません。'}</p>` + fl('ポイントを使った時の領収書', sg([['uketori', '受け取った額'], ['goukei', '合計の額']], P.d.ryogaku, 'ryogaku')) + '<p class="mut">受け取った額は、ポイントの分を引いた額です。</p>', btn('保存する', 'save', {}, 'k big')];
// 見本のQR＝形だけで読み取れない。公式LINEをつなぐ時（作る順番の4）に、お店の友だち追加のURLのQRに替える
const qrSample = () => { let p = '', r = 7; const N = 21, eye = (x, y) => [[0, 0], [N - 7, 0], [0, N - 7]].map(([a, b]) => { const i = x - a, j = y - b; if (i < -1 || j < -1 || i > 7 || j > 7) return null; const m = Math.max(Math.abs(i - 3), Math.abs(j - 3)); return m === 3 || m < 2; }).find((v) => v !== null);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { r = (r * 73 + 41) % 1009; if (eye(x, y) ?? r % 2) p += `M${x} ${y}h1v1h-1z`; }
  return `<svg class="qr" viewBox="0 0 ${N} ${N}" role="img" aria-label="見本のQR" shape-rendering="crispEdges"><path d="${p}"/></svg>`; };
PN.qr = () => ['お客さまに友だち追加してもらう', `${qrSample()}<div class="qt"><p>スマホのカメラで読み取ってもらいます。</p><p class="mut">見本のQRです。読み取れません。</p></div>`, btn('閉じる', 'close', {}, 'k big')];
PN.rowari = () => ['練習を終わる', `<p>練習で入れた会計 ${S.sales.length}件・予約 ${S.bookings.filter((b) => b.kind === 'cust').length}件は消えます。本物は変わりません。</p>`, btn('終わる', 'rowaru', {}, 'k big')];
PN.tejun = () => { const [t, l] = TEJUN[P.v]; return [t, `<ol class="tej">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`, btn('閉じる', 'close', {}, 'k big')]; };
PN.reset = () => { const k = P.kaiten; return [k ? '開店の日の見本にする' : '最初の見本に戻す', `<p>この端末に入れた${k ? '物は全部消えます。</p><p>メニューとスタッフが入っていて、予約と会計がまだ無いお店になります。</p>' : '予約・お客さま・メニュー・会計は、全部消えて最初の見本に戻ります。</p>'}`, btn('やめる', 'close', {}, 'big') + btn(k ? '全部消して開店の日にする' : '全部消して見本に戻す', 'doreset', {}, 'big red')]; };
PN.tsuri = () => ['最初のお釣り', fl('開店の日の朝、レジに入れておくお金', kane('tsuri', '最初のお釣り'), 'f-tsuri') + '<p class="mut">初めての日締めで、「開けた時のお釣り」に入ります。その時に直せます。</p>', btn('保存する', 'save', {}, 'k big')];
PN.jowari = () => ['開店の準備を終わる', '<p>この札はもう出ません。</p>', btn('終わる', 'jowaru', {}, 'k big')];

const kasu = { S: () => S, P: () => P, today: () => today, now: () => now, yoko: () => yoko(), esc, btn, seg, sg, fl, inp, sagasuInp, kane, tag, top_, uid, yen, who, stName, menus, custs, resHtml, toast: (t, ms) => toast(t, undefined, ms), dirty: () => dirty(), go: (h, rep) => go(h, rep), open: (p) => open(p), shut: () => shut(), draw: (k) => draw(k), run: (o, a) => run(o, a), tomeru: (ms) => tomeru(ms), kamiA4: (h) => kami(h, true), yominaosu: () => { try { S = store.load(today, now); return true; } catch { broken(); return false; } }, tokei: () => { ({ today, now } = clock()); return today; }, kaeji: (t, v) => kaeji(t, v) };
const reji = makeReji(kasu), hj = makeShime(kasu), ds = makeDashiire({ ...kasu, hiraku: () => hj.hiraku() }), ug = makeUgoki({ ...kasu, hiraku: () => hj.hiraku() });
const kamiDasu = makeOkuru({ S: () => S, today: () => clock().today, renshu: RENSHU, ikiru: () => !kowareta && !hanare(), draw: () => { const y = scrollY; draw(true); scrollTo(0, y); }, hanashite: () => new Promise((r) => { hanashitara(r); }), henkan: () => new Promise((r) => { henkanGo(r); }), esc, btn }); // 月次集計と売上報告書の紙を作って渡す（定め＝docs/gekkei-b3c.md）
const sk = makeShukei({ kami: kamiDasu, iri: (m) => (RENSHU ? '' : btn('カード・QRの入金', 'skiri', { m }, 'skiri')), S: () => S, today: () => today, esc, yen, btn, seg, top: top_, yasumi: closed, tsugi: (id) => !!nextOf({ id }) }); V.shukei = () => sk.view(R);
const nk = makeNyugamen({ ...kasu, top: top_, R: () => R, kaneji, ashi: (h) => ashi(h) }); V.nyukin = () => nk.view(R);
V.reji = () => (R.s ? hj.view(R.s) : reji.view(R)); Object.assign(PN, reji.PN, ds.PN, hj.PN, ug.PN);

/* 描く */
// 印刷の紙（定め＝docs/regi-2c2p.md）。@page は印刷する中身と一緒に出し入れする＝ほかの画面の印刷を変えない
const kami = (h, a4 = false) => { $('#kami').innerHTML = h && `<style>@page{${a4 ? 'size:A4;' : ''}margin:0}</style>` + (RENSHU ? `<div class="renk" aria-hidden="true">${'<b>練習</b>'.repeat(40)}</div>` : '') + h; document.body.classList.toggle('insatsu', !!h); document.body.classList.toggle('a4', !!h && a4); }; // a4＝日締めの紙（定め＝docs/regi-4d2.md）
// 会計を直す窓を、広い画面では一覧の右に並べる（定め＝docs/regi-3b2n.md）。幅を見るのはここだけ
const kaiId = () => ['knao', 'khen', 'khyame', 'khera'].includes(P?.k) && P.m.moto.id; // 1つの会計を開いている窓（直す・返金・返金の取り消し・選び直し）
const hiro = matchMedia('(min-width:1100px)'), yoko = () => !!kaiId() && hiro.matches, naka = () => yoko() || P?.k === 'nyuuchi'; // naka＝窓を頁の中に出す
// 並べると左の列が細くなり行が折れるので、scrollY でなく会計の行の上端を画面の同じ所に残す。id の行が画面の外なら、見えている一番上の行
const ugokasazu = (id, f) => {
  const l = () => [...document.querySelectorAll('#kn-hi [data-kid]')], ue = (e) => e.getBoundingClientRect().top, mie = l().filter((e) => ue(e) < innerHeight && e.getBoundingClientRect().bottom > 0);
  const k = mie.find((e) => e.dataset.kid === id) ?? mie[0], t = k && ue(k); f();
  const a = k && l().find((e) => e.dataset.kid === k.dataset.kid); if (a) scrollBy(0, ue(a) - t);
};
// 返金する窓を並べて出している間は左に一覧が無い（定め＝docs/regi-3d2h.md）。離れた後は、その会計の行が見える所まで送る。hiroi＝1度でも並べた
const utsuru = (id, hiroi) => { if (!hiroi) return ugokasazu(id, draw); draw(); document.querySelector(`#kn-hi [data-kid="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' }); };
// #reji/n の履歴はずっと manual。閉じた後に auto へ戻すと、WebKit は popstate の後に位置を戻すので頁が飛ぶ
const rireki = () => { history.scrollRestoration = (R.v === 'reji' && R.n) || R.v === 'nyukin' ? 'manual' : 'auto'; };
const ashi = (x) => P.leave ? `<p class="note" role="alert">まだ保存していません。</p>${btn('保存しないで閉じる', 'drop', {}, 'red')}${btn('続きを打つ', 'stay', {}, 'k big')}` : `${P.err ? `<p class="err" role="alert">${esc(P.err)}</p>` : ''}${P.force ? btn(['staff', 'shop', 'shift'].includes(P.k) ? 'それでも保存する' : 'それでも入れる', 'force', {}, 'big') : ''}${x}`; // 窓の下の釦
let kowareta = false; // 読めない画面を出した。下ろさない＝出る道は頁の読み直しだけ（定め＝docs/yomenai-gamen.md）
function draw(keep) {
  if (kowareta) return; // 時計・戻る・［元に戻す］が、古い数の画面に戻さない
  const skna = !P && document.activeElement?.id === 'skna' && [document.activeElement.selectionStart, document.activeElement.selectionEnd]; // 紙の名前の欄に居たら、終わりに戻す
  kami(''); kamiDasu.mawari(R.v, R.m);
  ({ today, now } = clock()); if (R.v !== 'home') kakusu(); if (R.v !== 'cal') ireta = null; if (R.t !== 'menu') ui.mg = {}; if (kona && !(R.v === 'kar' && R.id === kona.cust)) kona = null;
  const sc = keep && $('.pb')?.scrollTop, f = keep && document.activeElement?.id;
  const iru = R.v === 'nyukin' ? 'shukei' : R.v, nav = [['home', 'ホーム'], ['cal', '予約'], ['kar', 'お客さま'], ['reji', 'レジ'], ['shukei', '集計'], ['set', '設定']].map(([k, n]) => `<a href="#${k}" class="${iru === k ? 'on' : ''}" ${iru === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>${n}</a>`).join('');
  let pn = '';
  const yo = yoko(), na = naka(), sy = scrollY; if (yo && P.k === 'khen') P.hiroi = true;
  if (na && !yo) pn = nk.kado(); else if (P) { const [t, b, x] = PN[P.k](); pn = `${yo ? '' : '<div class="veil" data-a="close"></div>'}<section class="pn ${P.k === 'qr' ? 'mid' : ''}" role="${yo ? 'region' : 'dialog'}" ${yo ? '' : 'aria-modal="true"'} aria-label="${esc(t)}"><div class="ph">${P.k === 'konai' ? '<button type="button" class="x" data-a="konayame" aria-label="戻る">‹</button>' : ''}${yo ? reji.naoAtama() : `<h2>${RENSHU ? '<span class="renm">練習中</span>' : ''}${esc(t)}</h2>`}<button type="button" class="x" data-a="close" aria-label="閉じる">×</button></div><div class="pb">${b}</div><div class="pf">${ashi(x)}</div></section>`; }
  app.innerHTML = `${RENSHU ? `<div class="renb" ${P && !na ? 'inert' : ''}><p><b>練習中</b>　<span>本物には入りません</span></p>${btn('練習を終わる', 'rowari')}</div>` : ''}${SEN === 'prod' ? '' : '<div class="band">テスト版　名前は作り物・入れた物はこの端末の中だけ</div>'}<div id="shell"><nav aria-label="画面"><h1>${esc(S.shop.name)}</h1>${nav}</nav><main ${yo ? 'class="yoko"' : P && !na ? 'inert' : ''}>${V[R.v]()}${na ? pn : ''}</main></div>${na ? '' : pn}`;
  kami(reji.insatsu(R)); if (R.s) hj.egaita(); document.body.style.overflow = P && !na ? 'hidden' : '';
  if (na && !yo) { if (keep) { scrollTo(0, sy); if (f) document.getElementById(f)?.focus({ preventScroll: true }); } else nk.hirakeru(); } else if (P) { if (keep) { $('.pb').scrollTop = sc; if (f) document.getElementById(f)?.focus({ preventScroll: yo }); } else $('.pn .x').focus({ preventScroll: true }); }
  henkanToku(); const e = skna && !P && document.getElementById('skna'); if (e) { e.focus({ preventScroll: true }); e.setSelectionRange(...skna); }
}
// 紙の名前の欄で、かなを変換している間は、後から来る描き直しを待たせる（定め＝docs/namae-ran.md 8）。描き直すと変換が切れる
let henkan = false; const henkanMachi = [], henkanGo = (f) => { if (henkan && document.activeElement?.id === 'skna') henkanMachi.push(f); else f(); };
const henkanToku = () => { henkan = false; if (henkanMachi.length) setTimeout(() => { for (const f of henkanMachi.splice(0)) f(); }, 0); }; // 描き直した後も解く。欄が消えると、変換の終わりの知らせが来ない事がある
app.addEventListener('compositionstart', (e) => { if (e.target.id === 'skna') henkan = true; });
app.addEventListener('compositionend', (e) => { if (e.target.id !== 'skna') return; kamiDasu.utsu(e.target.value); henkanToku(); });
const toast = (t, undo, ms = undo ? 8000 : 2600) => { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.innerHTML = `<span>${esc(t)}</span>${undo ? '<button type="button">元に戻す</button>' : ''}`; if (undo) e.querySelector('button').onclick = () => { e.remove(); undo(); }; document.body.append(e); setTimeout(() => e.remove(), ms); };

/* 行き来（ブラウザの戻るで窓が閉じる・打ちかけは黙って捨てない） */
function parse() {
  const [v, a, b, c] = location.hash.slice(1).split('/');
  if (v === 'cal') return { v, m: ['day', 'week', 'month'].includes(a) ? a : 'day', d: isDate(b) ? b : today };
  if (v === 'kar') return { v, id: a ? decodeURIComponent(a) : '' };
  if (v === 'reji') return { v, k: a === 'k', a: a === 'a', z: a === 'z' ? b || '' : '', h: a === 'h' ? { id: b || '', ban: /^\d{1,6}$/.test(c) ? +c : -1 } : null, // 返金の控え
    n: a === 'n' ? (isDate(b) ? b : today) : '', s: a === 'shime' ? { ban: b || '' } : null }; // 日締め
  if (v === 'shukei') return { v, m: tsukiYomu(a, today) };
  if (v === 'nyukin') return { v: RENSHU ? 'shukei' : v, m: nyukinTsuki(a, today) }; // 練習の頁に入金は無い＝同じ月の集計
  if (v === 'set') return { v, t: ['menu', 'staff', 'shop'].includes(a) ? a : 'menu', d: isDate(b) ? b : today };
  return { v: 'home' };
}
const go = (h, rep) => { const wasP = history.state?.p; P = null; history[wasP || rep ? 'replaceState' : 'pushState'](null, '', '#' + h); R = parse(); rireki(); draw(); scrollTo(0, 0); };
const open = (p) => { const re = history.state?.p, nao = [p.k, P?.k].some((k) => ['knao', 'khyame', 'khera'].includes(k)), hiroi = P?.hiroi; P = p; ireta = null; P.snap = JSON.stringify(p.d); history[re ? 'replaceState' : 'pushState']({ p: 1 }, ''); rireki(); if (p.k === 'khen' && yoko()) { draw(); scrollTo(0, 0); } else if (nao) utsuru(p.m?.moto?.id, hiroi); else draw(); };
const dirty = () => P && P.snap && P.k !== 'kkyaku' && JSON.stringify(P.d) !== P.snap;
const shut = () => { if (['kkyaku', 'kshin', 'ktan'].includes(P?.k)) tomeru(800); soko(); const id = kaiId(), hiroi = P?.hiroi; P = null; if (id) utsuru(id, hiroi); else draw(); if (history.state?.p) history.back(); };
// 続けて押した2打目を、画面のどこでも捨てる（定め＝docs/regi-2a3b.md）。戻る釦は止めない
let sute = false, suteT; const tomeru = (ms) => { clearTimeout(suteT); sute = ms > 0; if (sute) suteT = setTimeout(() => { sute = false; }, ms); };
// 窓を閉じた押しと同じ所（24px 以内）の2打目は、窓の下にあった物（カレンダーの空きなど）を押させない。別の所はすぐ押せる
let oshi = null, ato = null, atoT; const soko = () => { ato = oshi; clearTimeout(atoT); atoT = setTimeout(() => { ato = null; }, 800); };
// 集計の見出しの釦を押した後、同じ所の2打目が別の物に当たったら捨てる。字が同じ釦（‹ を続けて押す）は通す（定め＝docs/gekkei-c1m.md）
let mida = null; const midaJi = (e) => e.target.closest?.('.sktop button,.nkan button')?.textContent ?? '';
const midaChigau = (e) => !!mida && e.detail > 0 && e.timeStamp - mida.t < 800 && Math.hypot(e.clientX - mida.x, e.clientY - mida.y) <= 24 && midaJi(e) !== mida.ji;
addEventListener('click', (e) => {
  if (midaChigau(e) || sute || (ato && e.detail && Math.hypot(e.clientX - ato.x, e.clientY - ato.y) <= 24)) { e.preventDefault(); e.stopPropagation(); return; }
  const ji = midaJi(e); mida = ji && e.detail ? { x: e.clientX, y: e.clientY, t: e.timeStamp, ji } : null;
  ato = null; // 別の所を押したら、もう2打目ではない
  oshi = e.detail ? { x: e.clientX, y: e.clientY } : null; // 0＝キーボードや読み上げの押し（場所が無い）
}, true);
// 押している間は、後から来る描き直し（PDF が出来た・1分ごと）を待たせる。描き直すと押した釦が入れ替わり、click が消える（定め＝docs/gekkei-oshikie.md）
let osae = 0, machi = []; // osae＝押している間の時計。離した後の click が済んでから解く。離した知らせが来ない時は5秒で解く
const toku = () => { osae = 0; for (const f of machi.splice(0)) f(); }, osaeru = (ms) => { clearTimeout(osae); osae = setTimeout(toku, ms); };
const hanashitara = (f) => { if (osae) machi.push(f); else f(); };
addEventListener('pointerdown', (e) => { if (e.isPrimary) osaeru(5000); }, true);
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, (e) => { if (osae && (k === 'blur' ? e.target === window : e.isPrimary)) osaeru(100); }, true);
// 額の釦の上は click だけで決める（A.miru）。それ以外の所は触り始めで隠す
const gakuNo = (e) => !!e.target.closest?.('.gkm');
addEventListener('pointerdown', (e) => { if (e.isPrimary && !gakuNo(e)) kakusu(); }, true);
addEventListener('pointercancel', (e) => { if (gakuNo(e)) kakusu(); }, true); // 釦の上から始めたスクロール
addEventListener('click', (e) => { if (!gakuNo(e)) kakusu(); }, true); // 読み上げの押しは触り始めが無い
addEventListener('keydown', (e) => {
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
  if (!gakuNo(e) || !['Enter', ' '].includes(e.key)) return kakusu();
  if (e.key === 'Enter' && e.repeat) e.preventDefault(); // 押しっぱなしで点滅させない
}, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) kakusu(); });
// 「まだ保存していません。」を出す。締めを取り消す窓は1打目に戻す（［続きを打つ］の2打目で取り消さない）
const leave = () => { P.leave = true; if (['hjyame', 'nyuuchi'].includes(P.k)) P.ask2 = false; draw(true); if (P.k === 'nyuuchi') { tomeru(800); nk.miseru(); } };
addEventListener('popstate', () => { const id = kaiId(), hiroi = P?.hiroi; if (P && !history.state?.p) { if (dirty()) { history.pushState({ p: 1 }, ''); rireki(); return leave(); } P = null; } else if (!P && history.state?.p) history.replaceState(null, ''); const { v, n, s } = R; R = parse(); if (s && R.s?.ban === s.ban) R.s.furui = s.furui; rireki(); if (id && n === R.n) utsuru(id, hiroi); else draw(); if (v !== R.v || (R.n && n !== R.n)) scrollTo(0, 0); requestAnimationFrame(iretaMise); }); // 窓を閉じた後の「1つ戻る」で、ブラウザが前の位置へ戻した後に送る
addEventListener('beforeunload', (e) => { if (!hanare() && dirty()) e.preventDefault(); });

async function run(op, args) {
  if (busyNow) return { ok: false, busy: true };
  busyNow = true;
  try { const r = await store.run(op, args, today, now); if (r.ok) S = r.state; else if (r.kawatta) try { S = store.load(today, now); } catch { /* 次の操作で「読めません」を出す */ } return r; } finally { busyNow = false; }
}
async function save(osita) { // osita＝「それでも入れる」を押した。通すのは押した時に出ていた断りの文だけ（定め＝docs/soredemo-2.md）
  if (osita) P.mitome = [...(P.mitome || []), P.err];
  const d = P.d, isNew = P.isNew, force = P.mitome?.length ? P.mitome : false; let r, msg = '保存しました', to;
  if (P.k === 'bk') {
    if (d.start === null || !d.len) { P.err = d.kind === 'block' || d.menuId ? '始まりの時間を選んでください。' : 'メニューを選んでください。'; return draw(true); }
    const nc = isNew && d.kind === 'cust' && d.mode === 'new' ? { id: d.cid, name: d.nname, yomi: d.nyomi, tel: d.ntel, force } : null;
    r = await run('saveBooking', { ...d, src: d.kind === 'block' ? 'BLK' : d.src, isNew, newCust: nc, force });
    msg = isNew ? (d.kind === 'block' ? '予定を入れました' : '予約を入れました') : '変えました'; if (R.v === 'cal' && R.m === 'day') { to = `cal/day/${d.date}`; ui.st = d.staffId; } // スマホは1人ずつ＝入れた予約の担当へ切り替える
    if (r.ok && isNew) ireta = d.id;
  } else if (P.k === 'cust') { r = await run('saveCustomer', { ...d, isNew, force }); to = isNew ? 'kar/' + d.id : null; }
  else if (P.k === 'menu') r = await run('saveMenu', { ...d, isNew });
  else if (P.k === 'staff') r = await run('saveStaff', { ...d, isNew, force, offDow: d.offDow.map(Number) });
  else if (P.k === 'shop') r = await run('saveShop', { ...d, force, closedDow: d.closedDow.map(Number) });
  else if (P.k === 'resi') r = await run('saveResi', { ...d, inv: { ari: true, nashi: false }[d.inv] ?? null });
  else if (P.k === 'nyuset') r = d.kata ? await run('saveNyukin', { matome: d.kata === 'matome', card: d.card, qr: d.qr || (d.kata === 'matome' ? d.card : '') }) : { ok: false, msg: '振り込まれ方を選んでください。' };
  else if (P.k === 'pointset') {
    const p = P, kata = d.kata; r = await run('savePointNyukin', ps.okuru(p)); if (r.busy) return;
    p.mitome = r.kiku ?? []; if (r.kiku && P === p) { p.err = ''; draw(true); return tomeru(800); } // 確かめの文を、同じ所の2打目で認めさせない
    msg = ps.shirase(kata, r.hajime, today);
  } else if (P.k === 'tsuri') r = await run('saveTsuri', { tsuri: num(d.tsuri) });
  else if (P.k === 'shift') { P.tan = null; r = await run('setShift', { date: d.date, staffId: d.staffId, force, val: d.t === 'off' ? { off: true } : d.t === 'on' ? { s: d.s, e: d.e } : null }); }
  after(r, msg, to);
  iretaMise();
  if (osita && !r.ok && !r.busy) tomeru(800); // 次の断りの釦を、同じ所の2打目で押させない
}
function after(r, msg, to, undo) {
  if (r.busy) return;
  if (r.yomenai && !kasu.yominaosu()) return; // 読めない画面を出した。古い数の窓を残さない（定め＝docs/yomenai-hozon.md）
  if (!r.ok) { if (!P) { draw(); return toast(r.msg); } P.err = r.msg; P.force = r.canForce; P.sameId = r.sameId; P.ask2 = false; return draw(true); }
  if (to && '#' + to !== location.hash) { soko(); go(to); } else if (P) shut(); else draw();
  if (msg) toast(msg, undo);
}
// 勤務の窓の行を開いた時と、断り・確かめの文は、全部ここを通る。描き直しは窓の送りを元へ戻すので、その後に見える所まで送る（定め＝docs/shift-tantou.md）
const iu = () => { $('.toast')?.remove(); draw(true); ($('.pn .tanm') ?? $('.pn .tan'))?.scrollIntoView({ block: 'nearest' }); tomeru(800); };
const tantou = async (s, osita) => {
  const p = P, t = p?.tan; if (busyNow || !t?.id) return;
  const mitome = osita ? [...(t.mita ?? []), t.msg] : [], b = S.bookings.find((x) => x.id === t.id), na = b && nameOf(S, b) + (b.kind === 'block' || !b.custId ? '' : ' 様');
  clr(); Object.assign(t, { msg: '', kiku: null, mita: mitome });
  const r = await run('setTantou', { id: t.id, staffId: s, moto: t.moto, force: mitome.length ? mitome : false });
  if (r.busy || (r.yomenai && !kasu.yominaosu())) return;
  if (P !== p) { if (!P) draw(); return toast(r.ok ? `${na} の担当を変えました` : r.msg); }
  if (r.ok) { p.tan = null; draw(true); toast(`${na} の担当を ${S.staff.find((x) => x.id === s).name} に変えました`); return tomeru(800); }
  if (r.kawatta) p.tan = { msg: r.msg }; else Object.assign(t, { msg: r.msg, kiku: r.canForce ? s : null });
  iu();
};
// 予約の状態だけを変える。moto＝見ていた予約（違っていたら変えない）。戻しを断られる物には「元に戻す」を付けない（定め＝docs/konai.md）
const stat = async (id, v, msg, moto) => {
  const o = S.bookings.find((b) => b.id === id)?.status, r = await run('setStatus', { id, status: v, moto }), b = r.ok && S.bookings.find((x) => x.id === id);
  after(r, msg, null, b && apply(S, 'setStatus', { id, status: o, ...clock() }).ok ? () => modosu(id, o, moto && motoOf(b)) : undefined);
};
// 来なかった に決める。お客さまが居ればカルテへ移ってカードを出し、居なければ今の画面のまま知らせに出す（定め＝docs/konai-2.md）
const konaKime = async () => {
  const { d: { id }, moto, modo } = P, r = await run('setStatus', { id, status: 'konai', moto }), b = r.ok && S.bookings.find((x) => x.id === id);
  const o = b && modo !== 'dame' && apply(S, 'setStatus', { id, status: moto.status, ...clock() }).ok ? moto.status : null, c = b && b.custId && S.customers.find((x) => x.id === b.custId && !x.del);
  if (c) kona = { id, cust: c.id, o, moto: motoOf(b) };
  after(r, c ? '' : '来なかった事にしました', c ? 'kar/' + c.id : null, o ? () => modosu(id, o, motoOf(b)) : undefined);
  if (r.ok) tomeru(800); // 決めた釦の2打目で、移った先の物を押さない
};
// メニューの一覧の LINE の入切。保存は窓と同じ saveMenu。渡した中身が全部書かれるので、書く直前に読み直し、見ていたメニューと違えば書かずに今の中身を見せる
const lineKae = async (id) => {
  if (P) { if (dirty()) leave(); return; }
  if (busyNow) return;
  const m = S.menus.find((x) => x.id === id), y = scrollY, q = `.mw .sw[data-id="${CSS.escape(id)}"]`, f = document.activeElement?.matches(q);
  let ima = null, r; try { ima = store.load(today, now); } catch { /* 下の保存が「読めません」で断る */ }
  if (ima && JSON.stringify(ima.menus.find((x) => x.id === id)) !== JSON.stringify(m)) { S = ima; r = { ok: false, msg: 'ほかの画面でメニューが変わったので、今の中身に直しました。' }; }
  else { r = await run('saveMenu', { ...m, line: !m.line }); if (r.ok) ui.mg[id] = [ui.mg[id]?.[1] === !!m.line ? ui.mg[id][0] : !!m.line, !m.line]; }
  after(r); if (r.busy || kowareta) return;
  scrollTo(0, y); if (f) $(q)?.focus({ preventScroll: true }); // 描き直しても、キーボードの居場所を残す
};
// 元に戻す。開いている別の窓には触らない。同じ予約の窓は、古い状態のまま保存されないように開き直す（打ちかけが在れば戻さない）
const modosu = async (id, status, moto) => {
  const onaji = P?.k === 'bk' && P.d.id === id;
  if (onaji && dirty()) return toast('この予約の窓を閉じてから、元に戻してください。', () => modosu(id, status, moto));
  const r = await run('setStatus', { id, status, moto }), OK = '元に戻しました';
  if (!P || r.busy || r.yomenai) return after(r, OK);
  if (r.ok && onaji) A.open({ id });
  toast(r.ok ? OK : r.msg);
};

const A = {
  nav: (x) => go(x.v), miru: (x) => { if (osareta === x.v) return; shirushi(x.v); deteru = deteru === x.v ? '' : x.v; kaeru(); },
  goday: (x) => go('cal/day/' + x.d), cal: (x) => go(`cal/${R.m}/${x.d}`, true), mode: (x) => go(`cal/${x.v}/${R.d}`, true), who: (x) => { ui.st = x.v; draw(); }, sm: (x) => go('set/staff/' + x.d, true), stab: (x) => go('set/' + x.v, true),
  nktsuki: (x) => go('nyukin/' + x.m, true), nkyomu: () => location.reload(), sktsuki: (x) => go('shukei/' + x.m), skiri: (x) => go('nyukin/' + x.m), skmode: (x) => go('shukei/' + x.v), skpdf: () => kamiDasu.erabu(R.m), sktsukuru: (x) => kamiDasu.tsukuru(x.v), skokuru: () => kamiDasu.okuru(), skhozon: () => kamiDasu.hozon(), skkesu: () => kamiDasu.tojiru(), sort: (x) => { ui.sort = x.v; draw(); }, krow: (x) => { ui.row = ui.row === x.v ? '' : x.v; draw(); }, qclr: () => { ui.q = ''; draw(); $('#q').focus(); },
  // 窓の探す欄を消す。手で消したのと同じ道（input）を通し、窓は描き直さない＝ほかの打ちかけに触らない。先に欄を離れて、変換の途中の字を決めさせてから消す
  qkesu: () => { const t = $('#f-q'); t.blur(); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); },
  cust: (x) => { if (dirty()) { P.leave = true; draw(true); } else go('kar/' + x.id); },
  new: (x) => { const d = isDate(x.d) ? x.d : today; let s = x.t ? +x.t : null; if (s === null) { const [a, z] = habaOf(S, [d]), n = Math.ceil(now / STEP) * STEP; s = d === today && n >= a && n < z ? n : a; } open(newBk({ date: d, start: s, staffId: x.s ?? ($('.erabu')?.offsetParent ? $('.erabu .on').dataset.v : null), custId: x.c ?? null })); },
  open: (x) => { const b = S.bookings.find((y) => y.id === x.id); if (!b) return toast('この予約は見つかりません。'); if (dirty()) { P.leave = true; return draw(true); } const c = clock(), sugita = b.kind !== 'block' && isDate(b.date) && (b.date < c.today || (b.date === c.today && b.start < c.now)); open({ k: 'bk', moto: motoOf(b), sugita, d: { ...b, kind: b.kind, title: b.title ?? '', q: '', mode: 'find' } }); if ($('.pn [data-a=bstat]')) tomeru(800); }, // 予約の行の2打目で決めない
  tan: (x) => { const b = S.bookings.find((y) => y.id === x.id), on = P.tan?.id === x.id; clr(); P.tan = on ? null : b ? { id: b.id, moto: motoOf(b) } : { msg: 'この予約は見つかりません。' }; iu(); }, tankae: (x) => tantou(x.s, !!x.o),
  bstat: (x) => { if (dirty()) { P.err = '直した所がまだ保存されていません。先に「この内容に変える」を押してください。'; P.force = false; return draw(true); } if (x.v === 'konai') return konaiHiraku(P.d.id, P.moto, 'bk'); A.stat({ id: P.d.id, v: x.v, moto: P.moto }); },
  konayame: () => { const { kara, d: { id } } = P; if (kara === 'bk' && S.bookings.some((b) => b.id === id)) A.open({ id }); else shut(); tomeru(800); }, konakime: () => konaKime(), konamodo: async () => { if (!kona?.o) return; await modosu(kona.id, kona.o, kona.moto); tomeru(800); },
  stat: (x) => { const b = S.bookings.find((y) => y.id === x.id), m = x.moto ?? (b && motoOf(b)); return x.v === 'konai' ? konaiHiraku(x.id, m, '') : stat(x.id, x.v, '来店にしました', m); },
  close: () => { if (dirty() && P.k !== 'reset') leave(); else shut(); }, drop: () => shut(), stay: () => { P.leave = false; if (['hjyame', 'nyuuchi', 'pointset'].includes(P.k)) tomeru(800); draw(true); },
  set: (x) => { const d = P.d; let v = x.v; if (x.f === 'shimei') v = !!v; if (P.k === 'pointset') d.kara = ps.hiKae(P, v, today); d[x.f] = v; if (x.f === 'menuId') d.len = S.menus.find((m) => m.id === v)?.min || d.len; if (x.f === 'kind') d.len = v === 'block' ? 60 : S.menus.find((m) => m.id === d.menuId)?.min ?? null; if (P.k === 'shift' && x.f === 'staffId') Object.assign(d, shiftOf(d.date, v)); if (P.k === 'shift') P.tan = null; clr(); if (P.k === 'nyuuchi') nk.utta(x.f); else draw(true); },
  tog: (x) => { const a = P.d[x.f]; P.d[x.f] = a.includes(x.v) ? a.filter((y) => y !== x.v) : [...a, x.v]; clr(); draw(true); },
  flip: (x) => { P.d[x.f] = !P.d[x.f]; clr(); draw(true); }, len: (x) => { const n = (P.d.len ?? 0) + +x.v; if (n >= STEP && n <= 720) P.d.len = n; clr(); draw(true); },
  cmode: (x) => { const ato = x.v === 'ato'; if (ato) { $('#f-q')?.blur(); P.d.q = ''; } P.d.mode = x.v; P.d.custId = null; if (x.v === 'new' && P.d.q && !P.d.nname) P.d[telKey(P.d.q).length > 5 ? 'ntel' : 'nname'] = P.d.q; clr(); draw(true); if (!ato) $(x.v === 'new' ? '#f-nname' : '#f-q')?.focus(); }, // ato＝名前はあとで。印だけで、保存は空のままと同じ
  kiroku: (x) => go('reji/z/' + x.id), cpick: (x) => { P.d.custId = x.v || null; P.d.q = ''; if (P.d.mode === 'ato') P.d.mode = 'find'; clr(); draw(true); }, save: () => (P.k === 'nyuuchi' ? nk.hozon() : save(false)), force: () => { if (P.force) save(true); },
  bcancel: () => { if (!P.ask2) { P.ask2 = true; return draw(true); } stat(P.d.id, 'torikeshi', P.d.kind === 'block' ? '予定を消しました' : '予約を取り消しました'); },
  cnew: () => open({ k: 'cust', isNew: true, d: { id: uid(), name: telKey(ui.q) ? '' : ui.q, yomi: '', tel: telKey(ui.q) ? ui.q : '', note: '', memo: '' } }), cedit: (x) => open({ k: 'cust', d: { ...S.customers.find((c) => c.id === x.id) } }),
  mline: (x) => lineKae(x.id), mnew: () => open({ k: 'menu', isNew: true, d: { id: uid(), name: '', price: '', min: '', waitAt: '', waitLen: '', line: true, desc: '', kbn: 'sejutsu' } }), menu: (x) => { const m = S.menus.find((y) => y.id === x.id); open({ k: 'menu', d: { ...m, kbn: m.kbn ?? 'sejutsu', min: m.min || '', waitAt: m.waitLen ? m.waitAt : '', waitLen: m.waitLen || '' } }); },
  snew: () => open({ k: 'staff', isNew: true, d: { id: uid(), name: '', start: S.shop.open, end: S.shop.close, offDow: [] } }), staff: (x) => { const s = S.staff.find((y) => y.id === x.id); open({ k: 'staff', d: { ...s, offDow: s.offDow.map(String) } }); },
  han: (x) => { Object.assign(P.d, { t: 'on', s: +x.s, e: +x.e }); P.tan = null; clr(); draw(true); },
  nyuset: () => { const s = nyukinSettei(S.shop); open({ k: 'nyuset', d: { kata: s ? (s.matome ? 'matome' : 'betsu') : '', card: s?.card ?? '', qr: s?.qr ?? '' } }); },
  pointset: () => { const p = ps.hajime(S, today); if (p) open(p); else draw(); },
  resi: () => { const o = S.shop, t = (v) => (typeof v === 'string' ? v : ''); open({ k: 'resi', d: { addr: t(o.addr), tel: t(o.tel), inv: o.inv === true ? 'ari' : o.inv === false ? 'nashi' : '', toroku: t(o.toroku), ryogaku: ryogakuOf(o) ?? '' } }); },
  shop: () => open({ k: 'shop', d: { ...S.shop, waribiki: S.shop.waribiki ?? 'wakeru', ...henset(S.shop), closedDow: S.shop.closedDow.map(String) } }), shift: (x) => { const s = staff().some((y) => y.id === ui.st) ? ui.st : staff()[0].id; open({ k: 'shift', d: { date: x.d, staffId: s, ...shiftOf(x.d, s) } }); },
  cdel: () => twice(async () => after(await run('delCustomer', { id: P.d.id }), 'お客さまを消しました', 'kar')), mdel: () => twice(async () => after(await run('delMenu', { id: P.d.id }), 'メニューを消しました')), sdel: () => twice(async () => after(await run('delStaff', { id: P.d.id }), 'スタッフを外しました')),
  qr: () => open({ k: 'qr', d: {} }), tejun: (x) => open({ k: 'tejun', v: x.v, d: {} }), reset: (x) => open({ k: 'reset', kaiten: !!x.kaiten, d: {} }), tsuri: () => open({ k: 'tsuri', d: { tsuri: String(tsuriOf(S.shop) ?? '') } }), jowari: () => open({ k: 'jowari', d: {} }), jowaru: async () => after(await run('owaruJunbi', {}), '開店の準備を終わりました'), rowari: () => open({ k: 'rowari', d: {} }),
  // 押したその場で全面の画面に替えてから移る＝遅い電波でも、練習のつもりで本物に入れさせない
  rhajime: () => { let r; try { r = store.hajimeru(today, now); } catch { return broken(); } if (!r) return toast('始められませんでした。この端末の空きを確かめてください。'); zenmen('tochuu'); location.assign('/renshu.html#home'); },
  rowaru: () => { store.suteru(); zenmen('akanai'); location.replace('/#home'); }, doreset: () => { const k = P.kaiten; try { S = store.reset(today, now, k); reji.kesu(); hj.kesu(); } catch { P.err = '戻せませんでした。'; return draw(true); } shut(); toast(k ? '開店の日の見本にしました' : '最初の見本に戻しました'); },
};
Object.assign(A, reji.A, hj.A, ds.A, ug.A, nk.A);
const twice = (f) => { if (P.ask2) return f(); P.ask2 = true; draw(true); };
const shiftOf = (d, s) => { const o = S.shifts[d + '|' + s], p = S.staff.find((x) => x.id === s); return { t: o ? (o.off ? 'off' : 'on') : '', s: o?.s ?? p.start, e: o?.e ?? p.end }; };
const clr = () => { P.err = ''; P.force = false; P.mitome = []; P.sameId = null; P.ask2 = false; P.leave = false; };

// 並べている間に窓の外を押した時。打ちかけなら動かずに知らせる。「もっと見る」と返す物の四角は窓が残るので除く。飾りキー付きのナビは別のタブで開くだけなので素通し
const hanareru = (e) => {
  if (!naka() || e.target.closest('.pn, #nyu')) return false;
  const a = e.target.closest('nav a'), b = e.target.closest('[data-a]');
  if (a ? e.ctrlKey || e.metaKey || e.shiftKey : !b || ['knmotto', 'hngyo'].includes(b.dataset.a)) return false;
  if (dirty()) { e.preventDefault(); leave(); return true; }
  if (a) { e.preventDefault(); go(a.hash.slice(1)); return true; } // 窓の履歴を置き換える＝戻る1回が空振りしない
  return false;
};
app.addEventListener('click', (e) => { if (hanareru(e)) return; const b = e.target.closest('[data-a]'); if (b && !reji.locked(b)) A[b.dataset.a]({ ...b.dataset }); });
// お金の欄は、打つたびに ¥20,000 の形にする。かなの変換中は触らず、決まった時に直す。字の位置は、左に在る数字の数で戻す
const katachi = (t) => kaeji(t, kaneji(t.value));
const kaeji = (t, v) => {
  if (v === t.value) return;
  const hidari = t.value.slice(0, t.selectionStart).normalize('NFKC').replace(/\D/g, '').length, saki = document.activeElement === t;
  t.value = v; if (!saki) return;
  let i = 0, n = 0; while (i < v.length && (n < hidari || v[i] === '¥')) if (/\d/.test(v[i++])) n++;
  t.setSelectionRange(i, i);
};
app.addEventListener('compositionend', (e) => { if (e.target.dataset.kane !== undefined) katachi(e.target); if (e.target.dataset.hj) hj.input(e.target); });
app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.kane !== undefined && !e.isComposing) katachi(t);
  if (t.id === 'q') { ui.q = t.value; $('#cl').innerHTML = custList(); return; }
  if (t.dataset.kg) return reji.input(t);
  if (t.dataset.hj) return e.isComposing ? hj.matsu(t) : hj.input(t); // 日締めの欄
  if (t.id === 'skna') return kamiDasu.utsu(t.value);
  if (!P || !t.dataset.f) return;
  if (P.k === 'kshin') return reji.utta(t.dataset.f, t.value);
  const v = t.dataset.n ? +t.value : t.dataset.kane !== undefined ? raku(t.value) : t.value; if (P.d[t.dataset.f] === v) return;
  P.d[t.dataset.f] = v; clr(); document.querySelectorAll('.pf .err, .pf [data-a=force]').forEach((e) => e.remove()); // 古い断りの釦で、知らせずに入れない（定め＝docs/soredemo.md）
  if (P.k === 'knao') reji.nao(); else if (P.k === 'khen') reji.hen(); else if (P.k === 'tsukai') ds.utta(t.dataset.f); else if (P.k === 'bk' && t.dataset.f === 'date') { bkHi(); $('#f-start').innerHTML = opts_(P.d.start, hajimari()); } else if (P.k === 'pointset') ashiKae(); else if (P.k === 'nyuuchi') nk.utta(t.dataset.f);
  if (t.dataset.f === 'q' && P.d.mode === 'ato') { P.d.mode = 'find'; const b = $('.pn [data-v=ato]'); b?.classList.remove('sel'); b?.setAttribute('aria-pressed', 'false'); } // 打ち始めたら「名前はあとで」の印を外す
  if (t.dataset.f === 'q') $('#res').innerHTML = resHtml(); // 打っている途中の字を消さないよう、結果だけ描き直す
});
app.addEventListener('change', (e) => { const t = e.target; if (P && t.tagName === 'SELECT') draw(true); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && P && !e.isComposing) A.close(); });
store.onOther(() => { if (hanare()) return; try { S = store.load(today, now); } catch { return broken(); } if (kowareta) { app.replaceChildren(); return location.reload(); } if (P?.k === 'knao') reji.nao(); if (P?.k === 'nyuuchi') return nk.koushin(); if (!P && !reji.hoka() && !hj.kaeru()) henkanGo(() => { if (!P && !reji.hoka() && !hj.kaeru()) draw(); }); else if (yoko() && P.k !== 'khen') ugokasazu(P.m.moto.id, () => reji.hidari(R.n)); });
hiro.addEventListener('change', () => { if (!kaiId()) return; draw(true); document.querySelector('#kn-hi .ake')?.scrollIntoView({ block: 'nearest' }); });
setInterval(() => hanashitara(() => { sugiKae(); if (!P && !['q', 'skna'].includes(document.activeElement?.id) && !reji.chu(R) && !hj.kaeru()) { const y = scrollY; draw(); scrollTo(0, y); } }), 60000);

// 練習と本物は、同じタブで同時に使わせない。閉じられない全面の画面（定め＝docs/kaiten-c.md）。下書きは消さない・読まない
function zenmen(k) {
  const t = k === 'tochuu'; saru(); kowareta = true; kamiDasu.kesu(); P = null; kami(''); $('.toast')?.remove(); document.body.style.overflow = '';
  app.innerHTML = `<main><div class="card" id="zen" style="margin-top:40px"><h3>${t ? '練習の途中です' : 'この画面では練習を開けません'}</h3><p style="margin-bottom:14px">${t ? 'このタブには練習が残っています。本物の画面は、練習を終わると開きます。練習で入れた物は消えます。本物は変わりません。' : '練習は終わっているか、日にちが変わったか、ほかのタブで開いています。'}</p>${t ? '<button type="button" class="b k" id="rmodoru">練習に戻る</button> <button type="button" class="b" id="rsuteru">練習を終わる</button>' : '<button type="button" class="b k" id="rhon">本物の画面へ</button>'}</div></main>`;
  const suteru = () => { try { store.suteru(); } catch { /* 読めない所には残っていない */ } }; tomeru(800); scrollTo(0, 0);
  if (t) { $('#rmodoru').onclick = () => location.assign('/renshu.html#home'); $('#rsuteru').onclick = () => { suteru(); location.reload(); }; } else $('#rhon').onclick = () => { suteru(); location.replace('/#home'); };
}
addEventListener('pagehide', saru); // 離れた後は、保存も下書きも書かない
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // そのまま蘇った頁の古い中身を使わない
function broken() {
  kowareta = true; kamiDasu.kesu(); P = null; kami(''); reji.kesu(); app.innerHTML = '<main><div class="card" style="margin-top:40px"><h3>中身を読めませんでした</h3><p style="margin-bottom:14px">この端末に入っている中身が壊れているか、読むのを止められています。勝手には消していません。</p><button type="button" class="b" id="rl">もう一度読む</button> <button type="button" class="b red" id="rs">消して見本に戻す</button></div></main>';
  $('#rl').onclick = () => location.reload(); $('#rs').onclick = () => { try { store.reset(today, now); } catch { return toast('戻せませんでした。'); } hj.kesu(); location.reload(); };
}
document.documentElement.classList.toggle('ren', RENSHU);
const hirake = store.hiraku();
if (hirake) zenmen(hirake); else try { S = store.load(today, now); if (history.state) history.replaceState(null, ''); const k = reji.yomu(); hj.yomu(); R = parse(); rireki(); draw(); if (k) toast(k); } catch (e) { if (e.message !== 'broken' && !(e instanceof DOMException)) throw e; broken(); }
