// レジの画面（定め＝docs/regi-2a.md・regi-2a2.md・予約なしは regi-2a3g.md）。計算と断りは regi.js だけ＝ここでは足し引きしない。
// x＝app.js から借りる物（中身 S・窓 P は替わるので、毎回 x.S() で取る）
import { atoIchiran, goukei, shiharai, oshita, calc, yoyakuDou, ataru, nashi, okSale, paid, kbnOf, PNAME, kouho, reshito, inshi, misesha, tsukau, dashinaoseru, modoseru, hazuseru, ryoshuOf, ryoshuDaseru, ryoshuNai, ryoshuKami, ryoshuGaku, ryogakuOf, ryoshuMae, naoshiOf, toki, hiNoKaikei, madoHajime, madoTan, madoPay, madoMiru, madoOsu, shimeZumi, madoTasu, madoAkeru, madoYame, madoIre, madoWakeru, madoKosu, madoHiku, madoModosu, madoBetsu, henkinMise, henkinKami, betsuNoHenkin, henkinYomenai, gname, henHajime, ireNaoseru, henErabu, henKata, henYen, henMiru, henOsu, henkinKazu, henRireki, yameHajime, yameMiru, yameOsu, itsuKiku, erabiHajime, erabiOsu } from './regi.js';
import { num, raku, kaneji, md, hm, nameOf, isDate, telKey, resiOf, addDays, dow } from './ops.js';
import { namae, zenkaiKara } from './raiten.js';
import { hanare, kagi } from './store.js';
const KEY = kagi('salon-kaikei'), KS = Object.entries(PNAME), MACHI = 800;
const okYen = (n) => Number.isInteger(n) && n >= 0 && n <= 9999999;

export function makeReji(x) {
  const { esc, btn, seg, sg, fl, inp, kane, tag, top_, uid } = x;
  const yen = (n) => (!Number.isInteger(n) ? '—' : n < 0 ? '−' + x.yen(-n) : x.yen(n)); // 読めない額は 0 と書かない
  let K = null, kbn = 'all', mise = false, mae = false, ask = '', err = '', errAt = null, lock = false; // errAt＝断られた時の知らせの字。変わったら err は古い

  /* 会計中 K：この窓の中だけ（sessionStorage）。書けなければ画面の中だけで続ける */
  const nokosu = () => { if (hanare()) return; try { if (K) sessionStorage.setItem(KEY, JSON.stringify(K)); else sessionStorage.removeItem(KEY); } catch { /* 画面の中だけで続ける */ } };
  const okK = (k) => k && typeof k.id === 'string' && k.id && (typeof k.bookingId === 'string' || (k.bookingId === null && Array.isArray(k.lines) && !k.lines.some((l) => l?.src === 'bk'))) && k.moto && typeof k.moto === 'object' && Array.isArray(k.lines) && k.lines.every((l) => l && ['bk', 'menu', 'fee', 'disc'].includes(l.src) && Number.isInteger(l.qty) && typeof l.name === 'string') && Array.isArray(k.on) && k.on.every((v) => v in PNAME) && k.gaku && typeof k.gaku === 'object' && typeof k.azu === 'string';
  const suteru = () => { K = null; ask = err = ''; mise = false; nokosu(); };
  const kochi = () => ['#reji/k', '#reji/a'].includes(location.hash); // 会計の画面か、お預かりを打つ画面
  function yomu() { // 開いた時・読み直した時
    let raw = null; try { raw = sessionStorage.getItem(KEY); } catch { return ''; }
    if (raw === null) return '';
    let k = null; try { k = JSON.parse(raw); } catch { /* 下で捨てる */ }
    if (!okK(k)) { suteru(); return '途中の会計を読めませんでした。'; }
    const s = x.S().sales.find((v) => v.id === k.id);
    if (s) { suteru(); if (kochi()) history.replaceState(null, '', '#reji/z/' + s.id); return ''; }
    K = k; if (!Array.isArray(K.betsu)) K.betsu = []; return '';
  }

  /* 今の中身と照らす */
  const nasi = () => K.bookingId === null; // 予約なしの会計
  const kara = () => nasi() && !K.lines.length && !K.moto.custId; // まだ何も入れていない
  const kyakuId = () => K.moto.custId || (!nasi() && x.custs().some((c) => c.id === K.custId) ? K.custId : null); // K.custId＝予約なしの会計で選んでから、名前なしの予約の会計へ移った人
  const kname = (id) => { const c = id && x.S().customers.find((v) => v.id === id); return c ? esc(c.name) + ' 様' : id ? '—' : '名前なし'; };
  const meimei = () => { const b = yoyaku(); return nasi() ? kname(K.moto.custId) : !b ? '' : b.custId ? x.who(b) : kname(kyakuId()); };
  const atari = () => (nasi() ? ataru(x.S(), { custId: K.moto.custId, betsu: K.betsu, today: x.today() }) : []);
  const yoyaku = () => x.S().bookings.find((b) => b.id === K.bookingId);
  const ima = (l) => {
    if (l.src === 'bk') { const b = yoyaku(); return b ? { name: b.menuName, price: okYen(b.price) ? b.price : null, kbn: kbnOf(x.S().menus.find((m) => m.id === b.menuId)) } : null; }
    const m = x.S().menus.find((v) => v.id === l.menuId && !v.del); return m ? { name: m.name, price: okYen(m.price) ? m.price : null, kbn: kbnOf(m) } : null;
  };
  const isS = (l) => l.src === 'bk' || l.src === 'menu', chigau = (l) => { const i = isS(l) && ima(l); return i && ['name', 'price', 'kbn'].some((f) => i[f] !== l[f]) ? i : null; };
  const kie = (l) => l.src === 'menu' && !ima(l);
  const hito = () => x.S().staff.filter((s) => !s.del || (!nasi() && s.id === K.moto.staffId));
  const inai = (l) => l.src !== 'disc' && !hito().some((s) => s.id === l.staffId);
  function miru() { // 今の会計の全部。画面の字も、終えてよいかも、ここから
    const g = goukei(K.lines), s = shiharai(g.ok ? g.total : null, K.on, K.gaku, K.azu), dou = nasi() ? null : yoyakuDou(x.S(), K, x.today()), kawari = K.lines.filter(chigau);
    const c = g.ok && s.ok ? calc(K.lines, s.pays, s.azukari) : null;
    return { g, s, dou, kawari, ok: !!c?.ok && !dou && !kawari.length && !wake() && !atari().length, msg: g.ok ? s.msg ?? (c && !c.ok ? c.msg : '') : K.lines.length ? g.msg : '行がありません。', aka: !g.ok || s.aka };
  }

  /* 画面 */
  const machi = () => x.S().bookings.filter((b) => b.kind === 'cust' && b.status === 'kita' && b.date <= x.today() && !paid(x.S(), b.id)).sort((a, b) => (a.date === b.date ? a.start - b.start : a.date < b.date ? 1 : -1));
  const mrow = (b, hi) => `<div class="row rw"><button type="button" class="g" data-a="open" data-id="${b.id}"><b>${x.who(b)}</b><p>${hi ? md(b.date) + ' ' : ''}${hm(b.start)}・${esc(b.menuName)}・担当 ${esc(x.stName(b.staffId))}</p></button><span class="ac"><b class="yn">${okYen(b.price) ? yen(b.price) : '値段が読めません'}</b>${btn('会計へ', 'kaikei', { id: b.id }, 's')}</span></div>`;
  function machiCard() {
    const l = machi(), t = l.filter((b) => b.date === x.today() && b.id !== K?.bookingId), o = l.filter((b) => b.date < x.today() && b.id !== K?.bookingId);
    return `<section class="card"><h3>会計待ち<small>${t.length}人</small></h3>${t.map((b) => mrow(b)).join('') || '<p class="mut">今日の会計待ちはいません。</p>'}${o.length ? `<div class="mae">${btn(mae ? '前の日の分を閉じる' : `前の日の会計待ち ${o.length}件`, 'kmae', {}, 's')}</div>${mae ? o.map((b) => mrow(b, true)).join('') : ''}` : ''}</section>`;
  }
  const kseg = () => seg([['all', 'すべて'], ['sejutsu', '施術'], ['shohin', '商品']], kbn, 'kkbn');
  const tiles = () => `<div class="mn">${x.menus().filter((m) => kbn === 'all' || kbnOf(m) === kbn).map((m) => { const on = K.lines.some((l) => isS(l) && l.menuId === m.id); return `<button type="button" class="mb ${on ? 'on' : ''}" aria-pressed="${on}" data-a="kmenu" data-v="${esc(m.id)}"><b>${esc(m.name).replaceAll('＋', '＋<wbr>')}</b>${on ? '<i aria-hidden="true">✓</i>' : ''}<span>${okYen(m.price) ? yen(m.price) : '値段が読めません'}</span></button>`; }).join('')}</div>`;
  const gyo = (l, i) => {
    const s = hito().find((v) => v.id === l.staffId), own = !isS(l);
    return `<div class="row kg"><div class="g">${own ? `<button type="button" class="kn" data-a="kgyo" data-i="${i}">${esc(l.name)}</button>` : `<b>${esc(l.name).replaceAll('＋', '＋<wbr>')}</b>`}${l.src === 'bk' ? '<p>予約の分</p>' : ''}${kie(l) ? '<p class="err">メニューが無くなりました</p>' : ''}</div>
<div class="kc">${l.src === 'disc' ? '' : btn(s ? esc(s.name) : '担当を選ぶ', 'ktan', { i }, 's' + (s ? '' : ' red'))}${ask === 'g' + i ? btn('外す', 'khiku', { i }, 's red') : `<button type="button" class="b s pm" data-a="khiku" data-i="${i}" aria-label="${esc(l.name)}を減らす">−</button>`}<span class="q">${own ? '' : l.qty}</span>${l.src === 'menu' ? `<button type="button" class="b s pm" data-a="ktasu" data-i="${i}" aria-label="${esc(l.name)}を増やす">＋</button>` : '<span class="pm"></span>'}<b class="yn">${Number.isInteger(l.price) ? yen(l.price * l.qty) : '—'}</b></div></div>`;
  };
  const shirase = (m) => {
    if (m.dou) return `<div class="note kw" role="alert"><p>${esc(m.dou.msg)}${m.dou.kind === 'kawari' ? '<br>開き直すと、ここまでの行と支払いは消えます。' : ''}</p>${m.dou.kind === 'sumi' ? btn('会計を見る', 'kmita', { id: K.bookingId }) : m.dou.kind === 'kawari' ? btn('開き直す', 'kaki') : btn('会計待ちへ', 'kyameru')}</div>`;
    if (m.kawari.length) return `<div class="note kw" role="alert">${m.kawari.map((l) => { const i = chigau(l); return `<p>${i.price === l.price ? `メニューが変わりました　${esc(l.name)}→${esc(i.name)}` : `金額が変わりました　${esc(i.name)} ${yen(l.price)}→${yen(i.price)}`}</p>`; }).join('')}${btn('新しい金額にする', 'katarashi')}</div>`;
    return '';
  };
  // 予約なしの会計の知らせ（定め＝docs/regi-2a3n.md）。本人の会計が先・全部出す・止めない
  const nashiji = () => {
    const b = yoyaku(), hi = (s) => (isDate(s.date) ? s.date : ''), ji = (s) => (Number.isInteger(s.time) && s.time >= 0 && s.time <= 1439 ? s.time : -1);
    const l = nashi(x.S(), b, x.today()).map((s, i) => ({ s, i, me: !!b.custId && s.custId === b.custId })).sort((p, q) => q.me - p.me || (hi(p.s) === hi(q.s) ? ji(q.s) - ji(p.s) || q.i - p.i : hi(p.s) < hi(q.s) ? 1 : -1));
    return l.length ? `<div class="note"><p>予約なしの会計があります</p>${l.map(({ s }) => `<p>${hi(s) ? md(s.date) : '日にちが読めません'} ${yen(okSale(s) ? s.total : null)}${henkinMise(s)?.gyo.length ? '（返金あり）' : ''} ${s.custName ? esc(s.custName) + ' 様' : '名前なし'}</p>`).join('')}</div>` : '';
  };
  let nashiAt = ''; // 今出ている知らせ。同じなら作り直さない
  // 終える釦のすぐ上の字（定め＝docs/regi-2a3h.md）。ue＝行の訳を1つだけ、msg＝断り・知らせ・支払いの字のどれか1つ
  const wake = () => {
    if (nasi() && K.moto.custId && !x.custs().some((c) => c.id === K.moto.custId)) return 'お客さまが見つかりません。選び直してください';
    if (nasi() && !hito().some((s) => s.id === K.moto.staffId)) return '担当を選んでください';
    const n = (l) => l.name || 'この行', k = K.lines.find(kie), t = K.lines.find(inai); return k ? n(k) + 'のメニューが無くなりました。行を外してください' : t ? n(t) + 'の担当を選び直してください' : '';
  };
  // 予約なしの会計の時に当たる、今日の予約。押した時に見えていた予約だけを「別の会計」にする
  const atariji = () => {
    const l = atari(); if (!l.length) return '';
    return `<p>今日の予約があります</p>${l.map((b) => `<p>${hm(b.start)} ${esc(b.menuName)} ${b.custId ? x.who(b) : '名前なし'}</p>${ask === 'y' + b.id ? btn('ここまでの行と<wbr>支払いは消えます', 'kyoyaku', { id: b.id }, 'red') : btn('この予約の会計へ', 'kyoyaku', { id: b.id })}`).join('')}${btn('予約とは別の会計にする', 'kbetsu', { ids: l.map((b) => b.id).join(' ') })}`;
  };
  let ueAt = '', atamaAt = ''; // 今出ている字。同じなら作り直さない
  const uecl = (j) => (j.ue ? (j.aki ? 'note kw' : 'err') : '');
  const atama = () => {
    const b = yoyaku(), t = `担当 ${esc(x.stName(K.moto.staffId))}`;
    if (!nasi()) return `<div class="g"><b class="kt">${b ? meimei() : '—'}</b><p>${t}</p></div>${b ? tag(b) : ''}`;
    return `<div class="g ka"><div class="kg2"><b class="kt">${meimei()}</b>${btn(K.moto.custId ? 'お客さまを変える' : 'お客さまを選ぶ', 'kkyaku', {}, 's')}</div><div class="kg2"><p>${t}</p>${btn(K.moto.staffId ? '担当を変える' : '担当を選ぶ', 'kshu', {}, 's')}</div></div>`;
  };
  function ji(m) {
    const w = wake(), aki = w ? '' : atariji(), ue = esc(w) || aki, at = shirase(m) + ue;
    if (err && errAt === null) errAt = at; else if (err && errAt !== at) err = '';
    const no = err || (m.dou ? 'この予約の会計は、今のままでは終えられません。' : m.kawari.length ? (m.kawari.some((l) => chigau(l).price !== l.price) ? '金額が変わりました。' : 'メニューが変わりました。') : '') + (m.dou || m.kawari.length ? '一番上の知らせを確かめてください。' : '');
    return { ue, aki, msg: ue ? '' : no || (m.msg ?? ''), aka: !ue && !!(no || m.aka), role: err ? 'alert' : 'status' };
  }
  const kaikei = () => {
    const m = miru(), j = ji(m), t = m.g.ok ? m.g.total : null, pay = m.g.ok && t > 0;
    return `<div class="rj"><div class="rl">${top_('会計', kseg())}<div class="wd">${tiles()}</div>${machiCard()}</div>
<section class="rr" aria-label="今の会計"><div class="row f" id="kj-atama">${atamaAt = atama()}</div>
<div id="kj-shirase">${shirase(m)}</div>
${K.lines.map(gyo).join('') || '<p class="mut row">メニューを足してください。</p>'}
<div class="nr">${btn(mise ? '閉じる' : 'メニューを足す', 'kmise', {}, 'big')}${mise ? `<div class="mnh">${kseg()}</div>${tiles()}` : ''}</div>
<div class="g2 kb">${btn('割引を足す', 'kgyo', { v: 'disc' })}${btn('料金を足す', 'kgyo', { v: 'fee' })}</div>
<div class="kz"><div class="kg2"><span>合計（税込）</span><b class="kei">${yen(t)}</b></div><p class="mut zei">うち消費税 ${yen(m.g.ok ? m.g.tax : null)}</p>
${pay ? `<p class="mut">支払い（2つ以上に分けられます）</p><div class="kp">${KS.map(([k, n]) => `<button type="button" class="b ${K.on.includes(k) ? 'sel' : ''}" aria-pressed="${K.on.includes(k)}" data-a="kpay" data-v="${k}">${K.on.includes(k) ? '✓' : ''}${n}</button>`).join('')}</div>
${KS.filter(([k]) => K.on.includes(k)).sort(([p], [q]) => (p === m.s.y) - (q === m.s.y)).map(([k, n]) => `<div class="kg2 kr"><${k === m.s.y ? 'span' : `label for="kj-${k}"`}>${n}</${k === m.s.y ? 'span' : 'label'}>${k === m.s.y ? `<b id="kj-y">${yen(m.s.pays[k])}</b>` : `<input class="ip" id="kj-${k}" data-kg="${k}" data-kane value="${esc(kaneji(K.gaku[k]))}" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="¥">`}</div>`).join('')}
<div class="kg2 kr"><span>残り</span><b id="kj-nokori">${yen(m.s.nokori)}</b></div>
${K.on.includes('genkin') ? `<div id="kj-azur" ${m.s.pays.genkin ? '' : 'hidden'}><div class="kg2 kr"><label for="kj-azu">お預かり</label><input class="ip az" id="kj-azu" data-kg="azu" data-kane value="${esc(kaneji(K.azu))}" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="¥"></div><div class="kg2 kr"><span>おつり</span><b id="kj-otsuri">${yen(m.s.otsuri)}</b></div>${btn('お預かりを打つ', 'kbhairu', {}, 'big')}</div>` : ''}` : ''}
<div id="kj-nashi" role="status">${nashiAt = nashiji()}</div>
<div id="kj-ue" class="${uecl(j)}" role="status">${ueAt = j.ue}</div>
<p id="kj-msg" class="${j.aka ? 'err' : 'mut'}" role="${j.role}">${esc(j.msg)}</p>
<button type="button" class="b k big" data-a="kowaru" id="kj-fin" ${m.ok ? '' : 'disabled'}>会計を終える</button>
${btn(ask === 'yame' ? (nasi() ? '本当にやめる' : '本当にやめる（予約はそのまま）') : 'この会計をやめる', 'kyame', {}, 'red big')}</div></section></div>`;
  };
  // 打っている欄を作り直さずに、額と字だけを変える
  const el = (id) => document.getElementById(id), set = (id, v) => { const e = el(id); if (e && e.textContent !== v) e.textContent = v; };
  function kaeru() {
    if (el('kj-ban')) return kaeruBan();
    const m = miru(), j = ji(m);
    set('kj-y', yen(m.s.y ? m.s.pays[m.s.y] : null)); set('kj-nokori', yen(m.s.nokori)); set('kj-otsuri', yen(m.s.otsuri)); { const h = atama(); if (h !== atamaAt) el('kj-atama').innerHTML = atamaAt = h; }
    shita(m, j); const z = el('kj-azur'); if (z) z.hidden = !m.s.pays.genkin;
  }
  function shita(m, j) { // 知らせ・断り・終える釦。会計の画面と、お預かりを打つ画面で同じ
    if (j.ue !== ueAt) el('kj-ue').innerHTML = ueAt = j.ue; { const h = nashiji(); if (h !== nashiAt) el('kj-nashi').innerHTML = nashiAt = h; } set('kj-msg', j.msg);
    el('kj-ue').className = uecl(j); el('kj-msg').className = j.aka ? 'err' : 'mut'; el('kj-msg').setAttribute('role', j.role); document.getElementById('kj-fin').disabled = !m.ok; document.getElementById('kj-shirase').innerHTML = shirase(m);
  }

  /* お預かりを打つ画面（定め＝docs/regi-2b.md・絵39） */
  let shin = false, koe = false, kouhoAt = ''; // shin＝次の数字は前の額を消して始める。koe＝7桁を超えた
  const utsuji = (m) => { const j = ji(m); return koe ? { ...j, msg: '9,999,999円までです', aka: true } : j; };
  const kouhoji = (m) => { const g = m.s.pays.genkin, a = num(K.azu); return [[g, 'ちょうど'], ...kouho(g).map((n) => [n, yen(n)])].map(([n, t]) => `<button type="button" class="b ${a === n ? 'sel' : ''} ${n >= 1e6 ? 'n7' : ''}" aria-pressed="${a === n}" data-a="kbkouho" data-v="${n}">${a === n ? '✓ ' : ''}${t}</button>`).join(''); };
  function ban() {
    if (!el('kj-ban')) { shin = true; koe = false; ask = err = ''; } // この画面に入った時だけ。居る間の描き直しでは変えない
    const m = miru(), j = utsuji(m), p = m.s.pays;
    return `<div class="rj ba">${top_('お預かりを打つ', btn('‹ 会計へ戻る', 'kbmodoru'))}<div id="kj-shirase">${shirase(m)}</div>
<section class="ba1" aria-label="お金"><b class="kt" id="kj-na">${meimei() || '—'}</b><div class="kg2"><span>合計（税込）</span><b>${yen(m.g.total)}</b></div>${KS.filter(([k]) => k !== 'genkin' && p[k]).map(([k, n]) => `<div class="kg2 bh"><span>${n}</span><b>${yen(-p[k])}</b></div>`).join('')}
<div class="bd bs"><span>現金でもらう額</span><b id="kj-gen">${yen(p.genkin)}</b></div>
<div class="bd bz"><label for="kj-azu">お預かり</label><input class="ip" id="kj-azu" data-kg="azu" data-kane value="${esc(kaneji(K.azu))}" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="¥"></div>
<div class="bd bo"><span>おつり</span><b id="kj-otsuri">${yen(m.s.otsuri)}</b></div></section>
<section class="ba2" id="kj-ban" aria-label="数字の釦"><div class="bk" id="kj-kouho">${kouhoAt = kouhoji(m)}</div><div class="bn">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '00'].map((v) => btn(v, 'kbutsu', { v })).join('')}${btn('消す', 'kbutsu', { v: '' }, 'bx')}</div></section>
<section class="ba3"><div id="kj-nashi" role="status">${nashiAt = nashiji()}</div><div id="kj-ue" class="${uecl(j)}" role="status">${ueAt = j.ue}</div><p id="kj-msg" class="${j.aka ? 'err' : 'mut'}" role="${j.role}">${esc(j.msg)}</p>
<button type="button" class="b k big" data-a="kowaru" id="kj-fin" ${m.ok ? '' : 'disabled'}>会計を終える</button></section></div>`;
  }
  function kaeruBan() { // 数字の釦は作り直さない＝続けて押した数字を落とさない
    const m = miru(), h = kouhoji(m), na = meimei() || '—';
    if (h !== kouhoAt) el('kj-kouho').innerHTML = kouhoAt = h; if (el('kj-na').innerHTML !== na) el('kj-na').innerHTML = na;
    set('kj-gen', yen(m.s.pays.genkin)); set('kj-otsuri', yen(m.s.otsuri)); shita(m, utsuji(m));
  }
  function utsu(azu, s) { // 釦で額を変える
    K.azu = azu; shin = s; ask = err = ''; nokosu();
    const t = el('kj-azu'); t.blur(); t.value = kaneji(azu); kaeruBan(); // 欄に居ると、スマホの鍵盤が数字の釦にかぶる
  }
  const nen = (d) => `${d.slice(0, 4)}年${+d.slice(5, 7)}月${+d.slice(8, 10)}日`;
  const kamiji = (s, e) => { // レシートの中身。画面と印刷で同じ1本
    const g = (t, v) => `<div class="kg2"><span>${t}</span><b>${yen(v)}</b></div>`, hen = henkinMise(s); // 紙の1行
    return `<h3>${esc(e.name)}</h3>${[e.addr, e.tel && '電話 ' + e.tel, e.toroku && '登録番号 ' + e.toroku].filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('')}<h4>レシート</h4><p class="hi">${s.date.slice(0, 4)}年${md(s.date)}${hm(s.time)}${e.dashi ? '<br>出し直し ' + nen(e.dashi) : ''}</p>
<div class="kgy">${e.gyo.map((v) => g(esc(v.name) + (v.qty > 1 ? ' ×' + v.qty : ''), v.gaku)).join('')}</div><div class="kg2 go"><span>合計（税込）</span><b>${yen(e.total)}</b></div>${g('10%対象', e.total) + g('うち消費税', e.tax) + e.pays.map(([n, v]) => g(n, v)).join('')}${e.azukari === null ? '' : g('お預かり', e.azukari) + g('おつり', e.otsuri)}${hen?.gyo.length ? hen.gyo.map((h) => g(`返金 ${nen(h.date)}（${h.kata}）`, -h.yen)).join('') + g('差し引き', hen.nokori) : ''}`;
  };
  let ryo = null; // 今見せている領収書 { id, n }。画面の中だけ。ほかの画面へ行くと insatsu が消す
  const misete = (s) => { const r = ryo?.id === s.id ? ryoshuKami(s, ryo.n) : null; return r?.ok ? r : null; }; // 見せる領収書。無ければレシート
  const ryoji = (r) => { // 領収書の中身。画面と印刷で同じ1本（定め＝docs/regi-2c3b.md）
    const g = (t, v) => `<div class="kg2"><span>${t}</span><b>${yen(v)}</b></div>`, uke = r.kata === 'uketori'; // 受け取った額の紙＝税は会計の合計に掛かるので、税込の字は合計に付ける
    return `<h3>領収書</h3>${r.hakko ? `<p>${r.sai ? '再発行' : '発行'} ${nen(r.hakko)}</p>` : ''}<p class="hi">${nen(r.date)}</p><div class="rya"><span>${esc(r.atena)}</span><b>${r.kei}</b></div><div class="ryg"><b>${yen(r.gaku)}</b>${uke ? '' : '（税込）'}</div><p class="ryt">但し ${esc(r.tadashi)}として</p><p class="ryt">上記の金額を領収しました。</p>${r.point ? `<p class="ryt">${uke ? `ポイントで払った ${yen(r.point)} は、上記の金額に入っていません。` : `上記の金額のうち ${yen(r.point)} は、ポイントで払った分です。`}</p>` : ''}
<div class="ryu">${(uke ? g('会計の合計（税込）', r.total) : '') + g('10%対象', r.total) + g('うち消費税', r.tax) + r.pays.map(([n, v]) => g(n, v)).join('')}</div><h4>${esc(r.name)}</h4>${[r.addr, r.tel && '電話 ' + r.tel, r.toroku && '登録番号 ' + r.toroku].filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('')}`;
  };
  // 返金の行（定め＝docs/regi-3d1.md）。1件ずつ・和にまとめない。h＝henkinMise の行、s＝その会計
  const YOMENAI = '<p class="err">返金の控えを読めません。</p>';
  const hgyou = (s, h) => `<div class="hen"><div class="kg2"><span>返金 ${tsukihi(h.date)}・<span class="gk1">${h.kata}・</span>返した人 ${esc(h.hitoName)}</span><b>${yen(-h.yen)}</b></div>${h.date === s.date ? '' : `<p>売上は${tsukihi(h.hi)}から引いています</p>`}</div>`;
  const hgyouS = (s) => { const r = henkinMise(s); return r ? r.gyo.map((h) => hgyou(s, h)).join('') : YOMENAI; };
  // 返金の控えの紙と、その画面（定め＝docs/regi-3d3a.md）
  const MODOSHI = { genkin: '現金でお返ししました', card: 'カードに戻しました', qr: 'QRに戻しました', point: 'ポイントで戻しました' };
  const hikaeji = (e) => { // 控えの中身。画面と印刷で同じ1本
    const g = (t, v) => `<div class="kg2"><span>${t}</span><b>${yen(v)}</b></div>`;
    return `<h3>${esc(e.name)}</h3>${[e.addr, e.tel && '電話 ' + e.tel, e.toroku && '登録番号 ' + e.toroku].filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('')}<h4>返金の控え</h4>${e.inv ? '<p>適格返還請求書</p>' : ''}<p class="hi">返金した日 ${nen(e.date)}${e.atena ? `<br>${esc(e.atena)} 様` : ''}<br>元の会計 ${nen(e.motoDate)}</p>
<div class="kgy">${e.gyo.map((v) => g(esc(v.na), v.yen)).join('')}</div><div class="kg2 go"><span>返金の合計（税込）</span><b>${yen(e.yen)}</b></div>${g('10%対象', e.yen) + g('うち消費税', e.tax)}<p class="hi">${MODOSHI[e.kata]}</p>`;
  };
  const HKAESU = '<p class="note" id="hn-kaesu">前に渡した返金の控えがある時は、返してもらってください。</p>'; // 取り消しと入れ直しの窓。刷った記録は無いので、いつも出す
  const hshirase = (s, e) => { // 控えの画面の知らせ（定め＝docs/regi-3d3n.md）。止めない。紙には刷らない
    const n = (t, b = '') => `<div class="note"><p>${t}</p>${b}</div>`, resi = btn('レシートの画面を開く', 'hkreshi', { id: s.id });
    return (e.tarinai === 'toroku' ? n('会計した時は、インボイスの登録が未設定でした。この控えに登録番号は出ません。', resi) : e.tarinai ? n((e.dashi ? '出し直した時は' : '会計した時は') + '、お店の住所も電話も空でした。登録番号の控えには、お店が分かる物が要ります。', resi) : '')
      + (!e.watasu ? '' : !e.hoka.length ? n('税込1万円以上の返金です。事業をしているお客さまには、この控えを渡します。') : n('この会計の返金は、合わせて税込1万円以上です。事業をしているお客さまには、ほかの控えも渡します。', e.hoka.map((h) => btn(`${tsukihi(h.date)} ${yen(h.yen)} の控え`, 'hkhiraku', { id: s.id, ban: h.ban })).join('')));
  };
  const hikae = ({ id, ban }) => {
    const s = x.S().sales.find((v) => v?.id === id), e = henkinKami(s, ban), atama = top_('返金の控え', btn('‹ 会計を直すへ戻る', 'hkmodoru', { d: s?.date }));
    if (!e.ok) return `<div class="rz">${atama}<section class="card rzk"><p class="err">${e.msg}</p></section></div>`;
    return `<div class="rz">${atama}<section class="card rzk"><div class="rzn"><b>${yobu(s)}</b><span class="mut">${md(s.date)} ${hm(s.time)} の会計</span></div><p>${tsukihi(e.date)}に <b class="gk1">${yen(e.yen)}</b> を返金（${PNAME[e.kata]}）</p></section><section class="card rzp">${btn('返金の控えを印刷する', 'kinsatsu', {}, 'k')}</section><section class="rzr">${hshirase(s, e)}<div class="kami kmi">${hikaeji(e)}</div></section></div>`;
  };
  const owari = (id) => {
    const s = x.S().sales.find((v) => v.id === id); if (!s) return null;
    if (!okSale(s)) return top_('レジ', '') + `<section class="card"><p class="err">この会計は読めません。</p>${btn('会計待ちへ', 'kmachi')}</section>`;
    const l = (t, v) => `<div class="kg2 kr"><span>${t}</span><b>${yen(v)}</b></div>`;
    const e = reshito(s), o = x.S().shop, now = resiOf(o), nao = e.tarinai && (!now || (e.tarinai === 'toroku' ? now.inv === null : !now.addr.trim() && !now.tel.trim())); // 今の設定もまだ足りない
    const oto = s.azukari === null ? '' : `<div class="ot"><span>おつり</span><b>${yen(s.otsuri)}</b></div>`;
    const uchi = e.ok ? '' : KS.filter(([k]) => s.pays[k]).map(([k, n]) => l(n, s.pays[k])).join('') + (s.azukari === null ? '' : l('お預かり', s.azukari));
    const ry = misete(s), dase = ryoshuDaseru(s, ryogakuOf(o)), hikae = ryoshuOf(s) ?? [], INSHI = inshi(ry ? toki(s, ryo.n - 1) : s) ? '<p class="note">5万円以上です。現金・QR・デビットの分は、収入印紙がいることがあります。クレジットの分は、紙に「クレジット」と書けばいりません。</p>' : '';
    const shirase = ry ? (ry.tarinai === 'toroku' ? 'この領収書に登録番号は出ません。' : ry.tarinai ? 'この領収書にお店の住所も電話も出ません。' : '') : !e.ok ? e.msg : e.tarinai === 'toroku' ? '会計した時は、インボイスの登録が未設定でした。このレシートに登録番号は出ません。' : e.tarinai ? (e.dashi ? '出し直した時は' : '会計した時は') + '、お店の住所も電話も空でした。登録番号のレシートには、お店が分かる物が要ります。' : '';
    const kami = ry ? `<div class="kami kmi">${ryoji(ry)}</div>` : e.ok ? `<div class="kami kmi">${kamiji(s, e)}</div>` : '';
    const rbtn = !dase.ok ? `<p class="mut">${dase.msg}</p>` : (hikae.length ? `<p>${nen(hikae.at(-1).date)}に領収書を出しました。</p>` : '') + btn(hikae.length ? '領収書をもう一度出す' : '領収書を出す', 'kryoshu', { id: s.id });
    const hen = henkinMise(s), henji = hen && !hen.gyo.length ? '' : hgyouS(s) + (hen ? l('差し引き', hen.nokori) : ''); // 返金が無ければ何も出さない
    const naose = dashinaoseru(s, misesha(o)), dbtn = !hen ? '' : (naose ? btn('今のお店の情報で出し直す', 'kdashi', { id: s.id }) : '') + (modoseru(s) ? (e.ok ? `<p>${nen(e.dashi)}に出し直しました。</p>` : '') + btn('会計した時の物に戻す', 'kmodosu', { id: s.id }) : '') + (hazuseru(s) ? btn('登録番号を外す', 'khazusu', { id: s.id }) : '');
    const suru = ry ? `<section class="card rzp"><h3>レシート・領収書</h3>${btn('領収書を印刷する', 'kinsatsu') + btn('レシートに戻す', 'kreshi')}${INSHI}</section>` : !e.ok ? dbtn && `<section class="card rzp"><h3>レシート・領収書</h3>${dbtn}</section>` : `<section class="card rzp"><h3>レシート・領収書</h3>${btn('レシートを印刷する', 'kinsatsu')}<p class="mut">${s.bookingId || s.custId ? 'あとからでも、予約やカルテから出せます。' : 'あとからでも、「会計を直す」から出せます。'}</p>${INSHI}${rbtn}${dbtn}</section>`;
    const zk = zenkaiKara(x.S(), s);
    return `<div class="rz">${top_('会計が終わりました', btn('会計を直す', 'knsugu', { id: s.id }) + btn('次の会計へ', 'kmachi', {}, 'k'))}<section class="card rzk"><div class="rzn"><b>${s.custName ? esc(s.custName) + ' 様' : '名前なし'}</b><span class="mut">担当 ${esc(s.staffName)}・${md(s.date)} ${hm(s.time)}</span></div><div class="g2"><div><span>合計（税込）</span><b class="kei">${yen(s.total)}</b></div>${oto}</div>${uchi}${henji}</section>
${suru}<section class="rzr">${shirase ? `<div class="note"><p>${shirase}${nao && !ry ? '設定を直すと、次の会計から載ります。' : ''}</p>${nao && !ry ? btn('設定を開く', 'nav', { v: 'set/shop' }) : ''}</div>` : ''}${kami}</section>
<section class="card rzt${suru ? '' : ' un'}"><h3>次の予約</h3>${zk ? `<p>前回から${zk}で来店されています。</p>` : ''}${btn('次の予約を入れる', 'new', s.custId && x.custs().some((c) => c.id === s.custId) ? { c: s.custId } : {})}</section></div>`;
  };
  // 日ごとの会計（定め＝docs/regi-3b1.md）。読むだけ
  const yobu = (s) => typeof s.custName === 'string' && s.custName.trim() ? esc(s.custName) + ' 様' : '名前なし';
  // 返金を取り消す釦（定め＝docs/regi-3d2d.md）。kazu と nao は、横に描いた返金の行と同じ写し s から取る＝古い行の釦で違う返金を取り消さない
  const hymita = (s) => ({ kazu: henkinKazu(s), nao: naoshiOf(s)?.length });
  const hyBtn = (s, t, c) => btn(t, 'hyhiraku', { id: s.id, ...hymita(s) }, c);
  const hyKaku = (s) => (henkinMise(s) === null && yameHajime(x.S(), s.id, hymita(s)).ok ? hyBtn(s, '返金を取り消す', 's') : btn('開く', 'knaku', { id: s.id }, 's')); // 返金の控えを読めない会計は、開く代わりに取り消しへ
  const kgyou = ({ s, yomeru }, ake = ['knao', 'khyame', 'khera'].includes(x.P()?.k) && x.P().m.moto.id === s.id) => `<div class="row rw ${ake ? 'ake' : ''}" data-kid="${esc(s.id)}"><div class="g"><b>${yobu(s)}</b><p>${yomeru ? [hm(s.time), namae(s), '担当 ' + s.staffName].filter(Boolean).map(esc).join('・') : 'この会計は読めません。'}</p></div><span class="ac"><b class="yn">${yomeru ? yen(s.total) : '—'}</b>${ake ? '<span class="akm">✓ 開いている</span>' : yomeru ? hyKaku(s) : ''}</span>${yomeru ? hgyouS(s) : ''}</div>`;
  // 直した跡の札（定め＝docs/regi-3b1t.md）。読むだけ。消す口は作らない
  const WNAME = { oshi: '押し間違い', gaku: '金額違い', wasure: '入れ忘れ' }, tsukihi = (v) => md(v).split('（')[0];
  let atoMiru = { d: '', n: 20 }; // 開いた数。日を替えたら20件に戻す
  const kaji = ({ na, mae: m, ato: a }) => [na, m !== null && a !== null ? m + ' → ' + a : m ?? a].filter((v) => v !== null).join(' ');
  const kajiH = (k) => esc(kaji(k)).replace(/−?¥[\d,]+/g, '<span class="gk1">$&</span>');
  const agyou = ({ s, n, kawari }) => `<div class="row rw ato"><div class="g">${kawari.map((k) => `<b>${kajiH(k)}</b>`).join('')}<p>${tsukihi(n.date)} ${hm(n.time)}　${esc(n.hitoName)}</p><p>${tsukihi(s.date)}の会計・${yobu(s)}</p></div><span class="ac">${WNAME[n.wake]}</span></div>`;
  const atoFuda = (d) => {
    if (atoMiru.d !== d) atoMiru = { d, n: 20 };
    const { ken, koware } = atoIchiran(x.S());
    return `<section class="card" id="kn-ato"><h3>直した跡<small>消せません</small></h3>${koware ? `<p class="err">直した跡を読めない会計が ${koware}件 あります。</p>` : ''}${ken.slice(0, atoMiru.n).map(agyou).join('') || (koware ? '' : '<p class="mut">まだありません。</p>')}${ken.length > atoMiru.n ? btn('もっと見る', 'knmotto', {}, 'big') : ''}</section>`;
  };
  const hiHidari = (d) => {
    const { gyo: l, fumei } = hiNoKaikei(x.S(), d), bh = betsuNoHenkin(x.S(), d), ky = henkinYomenai(x.S());
    const kowa = ky.length ? `<div class="err" id="kn-hy"><p>返金の控えを読めない会計があります。</p>${ky.map((s) => `<p>${isDate(s.date) ? tsukihi(s.date) : '日にちが読めません'} ${yobu(s)}${isDate(s.date) && s.date !== d ? btn('この日を開く', 'knhi', { d: s.date }, 's') : ''}</p>`).join('')}</div>` : '';
    const betsu = bh.length ? `<section class="card" id="kn-hen"><h3>前の日の会計の返金<small>${bh.length}件</small></h3>${bh.map(({ s, h }) => `<div class="row rw"><div class="g"><b>${yobu(s)}</b><p>${tsukihi(s.date)}の会計</p></div>${hgyou(s, h)}</div>`).join('')}</section>` : '';
    return `<div class="stack">${kowa}<section class="card" id="kn-hi"><h3>この日の会計<small>${l.length}件</small></h3>${fumei ? `<p class="err">日にちを読めない会計が ${fumei}件 あります。</p>` : ''}${l.map((v) => kgyou(v)).join('') || '<p class="mut">この日の会計はありません。</p>'}</section>${betsu}${atoFuda(d)}</div>`;
  };
  const hinichi = (d) => top_(`会計を直す<span class="yj">${btn('‹', 'knhi', { d: addDays(d, -1) })}${btn(md(d), 'knmado', { d })}${btn('›', 'knhi', { d: addDays(d, 1) })}</span>`, btn('‹ レジへ戻る', 'knmodoru') + (x.yoko() && !['khyame', 'khera'].includes(x.P().k) ? hiri(x.P().m.moto) : '')) + hiHidari(d);
  const hidari = (d) => { document.querySelector('main.yoko>.stack').outerHTML = hiHidari(d); }; // 並べている間に別のタブで保存された時、窓に触らず左だけ新しくする
  const naoAtama = () => { if (x.P().k === 'khen') return `<h2>${hatama()}</h2><span class="mut hhd">${hhi()}</span>`; const { moto } = x.P().m; if (['khyame', 'khera'].includes(x.P().k)) return `<h2>${x.P().k === 'khera' ? '返金の選び直し' : '返金の取り消し'}</h2><span class="mut">${yobu(moto)}</span>`; return `<h2>${yobu(moto)}</h2><span class="mut">${esc(namae(moto))}</span>`; }; // 並べた窓の頭
  // 日を選ぶ窓。見ている月は P.m（P.d に入れると「まだ保存していません」が出る）
  const hiMado = () => {
    const { m, d: { d } } = x.P(), a = m + '-01', yo = [...'月火水木金土日'];
    let h = yo.map((w) => `<span class="w">${w}</span>`).join('') + '<span></span>'.repeat((dow(a) + 6) % 7);
    for (let v = a; v.slice(0, 7) === m; v = addDays(v, 1)) h += `<button type="button" class="b ${v === d ? 'sel' : ''} ${v === x.today() ? 'ima' : ''}" data-a="knhi" data-d="${v}" aria-label="${md(v)}"${v === d ? ' aria-current="date"' : ''}>${+v.slice(8)}</button>`;
    return ['日にちを選ぶ', `<div class="kht">${btn('‹', 'kntsuki', { v: -1 })}<b>${+m.slice(0, 4)}年${+m.slice(5)}月</b>${btn('›', 'kntsuki', { v: 1 })}</div><div class="khi">${h}</div>`, ''];
  };
  // 終えた会計を直す窓（定め＝docs/regi-3b2b.md）。値・断り・変わる所は regi.js の madoMiru だけ。名前・行は開いた時の写し m から描く
  const era = (l, on, f) => sg(l.map(([k, t]) => [k, (k === on ? '✓ ' : '') + t]), on, f);
  const kbtn = (t, a, i, yomi, c = 's', o = '') => `<button type="button" class="b ${c}" data-a="${a}" data-i="${i}" aria-label="${yomi}"${o}>${t}</button>`;
  const ngyo = (g, na, hitori) => { // 窓の1行。［−］［＋］より上は、押しても字も高さも変わらない
    const n = esc(na), menu = g.src === 'menu', t = hitori ? '金額' : n + (g.src === 'disc' ? ' 引く金額' : '');
    if (g.hazu) return `<div class="fl gyh"><span class="l">外した行 ${n}</span>${kbtn('戻す', 'knmodosu', g.i, n + 'を戻す')}</div>`;
    return `<div class="fl gy"><div class="gyh"><label for="f-p${g.i}">${t}</label>${menu ? `<div class="gyk">${kbtn('−', 'knkosu', g.i, n + 'を減らす', 's pm', ` data-v="-1"${g.qty <= 1 ? ' disabled' : ''}`)}<span class="q" aria-live="polite">${g.qty}</span>${kbtn('＋', 'knkosu', g.i, n + 'を増やす', 's pm', ` data-v="1"${g.qty >= 99 ? ' disabled' : ''}`)}</div>` : ''}</div>${menu && g.qty > 1 ? '<p class="mut">1個の金額</p>' : ''}${kane('p' + g.i, t)}<div class="gya">${kbtn('外す', 'knhiku', g.i, n + 'を外す')}${menu && g.qty > 1 ? btn('1個だけ別の担当にする', 'knwakeru', { i: g.i }, 's') : ''}</div></div>`;
  };
  const ntasu = (P) => { // 合計の上。押した物がその場に出て、出ている間は3つの釦を出さない
    const d = P.d, w = d.ire === 'disc', yame = btn('やめる', 'knyame');
    if (d.ire) return `<div class="gyt">${inp('nm', '名前', `maxlength="30" placeholder="${w ? '割引' : '追加料金'}"`)}${fl(w ? '引く金額' : '金額（税込）', kane('yn', w ? '引く金額' : '足す金額'), 'f-yn')}${fl(w ? 'どちらから引く？' : '種類', era([['sejutsu', '施術'], ['shohin', '商品']], d.kb, 'kb'))}<div class="g2">${yame}${btn('足す', 'knire', {}, 'k')}</div></div>`;
    if (!P.tasu) return `<div class="gya">${btn('メニューを足す', 'kntana')}${btn('割引を足す', 'knakeru', { v: 'disc' })}${btn('料金を足す', 'knakeru', { v: 'fee' })}</div>`;
    const l = x.menus(), h = [['sejutsu', '施術'], ['shohin', '商品']].map(([k, t]) => { const v = l.filter((m) => kbnOf(m) === k); return v.length ? `<p class="mut">${t}</p><div class="mn">${v.map((m) => `<button type="button" class="mb" data-a="kntasu" data-v="${esc(m.id)}"><b>${esc(m.name).replaceAll('＋', '＋<wbr>')}</b><span>${okYen(m.price) ? yen(m.price) : '値段が読めません'}</span></button>`).join('')}</div>` : ''; }).join('');
    return `<div class="gyt">${h || '<p>メニューがありません。</p>'}${yame}</div>`;
  };
  const nkawaru = (r) => r.kotowari ? `<p>${esc(r.kotowari)}</p>` : r.onaji ? '<p>まだ変わっていません。</p>' : r.kawari ? r.kawari.map((k) => `<b>${kajiH(k)}</b>`).join('') : '<p>変わる所を出せません。</p>';
  const nashiAzu = (r) => r.total !== null && r.s.pays.genkin === 0; // 現金を使わない時だけ、お預かりをしまう
  const zumi = (m, r) => { const h = shimeZumi(x.S(), m, r); return h === null ? '' : `この会計は、${h ? tsukihi(h) + 'の' : ''}日締めが済んでいます。打ち間違いを直す時だけ、このまま進んでください。今お金を受け取った時は新しい会計で、返した時は返金で入れてください。`; };
  function nao() { // 打っている欄を作り直さずに、額と字だけを変える
    const { m, d } = x.P(), r = madoMiru(x.S(), m, d);
    set('kn-kei', yen(r.total)); set('kn-y', yen(r.s.y ? r.s.pays[r.s.y] : null)); set('kn-nokori', yen(r.s.nokori)); set('kn-otsuri', yen(r.s.otsuri));
    el('kn-pay').hidden = r.total === 0; if (el('kn-azu')) el('kn-azu').hidden = nashiAzu(r);
    el('kn-kawaru').innerHTML = nkawaru(r); el('kn-kami').hidden = !r.kami;
    const z = el('kn-shime'); if (z) { z.textContent = zumi(m, r); z.hidden = !z.textContent; } // 「まだ保存していません」の間は欄が無い
  }
  const naoMado = () => {
    const P = x.P(), { m, d } = P, { moto } = m, r = madoMiru(x.S(), m, d), na = gname(m, d), iru = d.gyo.filter((g) => !g.hazu), hitori = d.gyo.length === 1 && iru.length === 1 && iru[0].src !== 'disc';
    const gaku = d.gyo.map((g) => ngyo(g, na.get(g.i), hitori)).join('') + ntasu(P);
    const tan = P.betsu ? iru.filter((g) => g.src !== 'disc').map((g) => fl(esc(na.get(g.i)), era(m.hito, madoTan(d, g.i), 't' + g.i))).join('') : '';
    const kr = (l, v) => `<div class="kg2 kr">${l}${v}</div>`, on = KS.filter(([k]) => d.on.includes(k)), y = KS.find(([k]) => d.on.includes(k))?.[0];
    return ['会計を直す', `<div class="knh"><b>${yobu(moto)}</b><span class="mut">${esc(namae(moto))}</span></div>${henkinMise(moto)?.gyo.length ? '<p class="note">返金した会計です。担当と支払い方だけ直せます。</p>' : ''}${gaku}${kr('<span>合計（税込）</span>', `<b id="kn-kei">${yen(r.total)}</b>`)}`
      + fl(P.betsu ? '会計の担当' : '担当', era(m.hito, d.main, 'main')) + tan
      + `<div id="kn-pay" class="kz" ${r.total === 0 ? 'hidden' : ''}><p class="mut">支払い（2つ以上に分けられます）</p><div class="kp">${KS.map(([k, n]) => `<button type="button" class="b ${d.on.includes(k) ? 'sel' : ''}" aria-pressed="${d.on.includes(k)}" data-a="knpay" data-v="${k}">${d.on.includes(k) ? '✓' : ''}${n}</button>`).join('')}</div>`
      + on.filter(([k]) => k !== y).map(([k, n]) => kr(`<label for="f-g_${k}">${n}</label>`, kane('g_' + k, n))).join('') + on.filter(([k]) => k === y).map(([k, n]) => kr(`<span>${n}</span>`, `<b id="kn-y">${yen(r.s.y ? r.s.pays[k] : null)}</b>`)).join('')
      + kr('<span>残り</span>', `<b id="kn-nokori">${yen(r.s.nokori)}</b>`)
      + (d.on.includes('genkin') ? `<div id="kn-azu" class="kz" ${nashiAzu(r) ? 'hidden' : ''}>${kr('<label for="f-azu">お預かり</label>', kane('azu', 'お預かり'))}${kr('<span>おつり</span>', `<b id="kn-otsuri">${yen(r.s.otsuri)}</b>`)}</div>` : '') + '</div>'
      + `<div class="knk"><p class="mut">変わる所</p><div id="kn-kawaru" aria-live="polite">${nkawaru(r)}</div></div>`
      + fl('直す訳', era(Object.entries(WNAME), d.wake, 'wake')) + fl('直した人', era(x.S().staff.filter((s) => !s.del).map((s) => [s.id, s.name]), d.naoHito, 'naoHito'))
      + `<div id="kn-kami" ${r.kami ? '' : 'hidden'}>${KAESU(moto)}</div>${hrire(moto)}${x.yoko() ? '' : hiri(moto)}`, `<p class="mut">前の内容と、直した人・時刻が残ります。</p><p id="kn-shime" class="note" role="status" ${zumi(m, r) ? '' : 'hidden'}>${zumi(m, r)}</p>${btn('この内容に直す', 'knaosu', {}, 'k big')}`];
  };
  /* 返金する窓（定め＝docs/regi-3d2b.md）。数と断りは regi.js の henMiru だけ。出した日と設定 mita を p.mieta に置き、押した時に渡す */
  const HKATA = [['card', 'カードに戻す'], ['qr', 'QRに戻す'], ['point', 'ポイントで戻す'], ['genkin', '現金で返す']], HWAKE = [['henpin', '商品の返品'], ['gaku', '金額違い'], ['hoka', 'ほか']];
  const HTAN = { card: ['カードの端末でも<wbr>取り消しました', 'カードに'], qr: ['QRの方でも<wbr>取り消しました', 'QRに'], point: ['ポイントを戻しました', 'ポイントは'] };
  const hmiru = () => { const p = x.P(), r = henMiru(x.S(), p.m, p.d, x.today(), x.now()); p.mieta = r.mita; return r; };
  const hiri = (s) => { const r = henHajime(x.S(), s.id); return `<div class="hni">${btn('レシートを見る', 'knreshi', { id: s.id })}${r.ok ? btn('返金する', 'hnhiraku') : `<p class="mut">${esc(r.msg)}</p>`}</div>`; }; // 直す窓の末。並べた時は上の帯。レシートを見る＝名前の無い会計の、ただ1つの戻り道（定め＝docs/regi-3e0.md）
  const hatama = () => { const { m, d } = x.P(), l = henMiru(x.S(), m, d, x.today(), x.now()).gyo.filter((g) => d.bans.includes(g.ban)); return l.length ? esc(l[0].na) + (l.length > 1 ? ` ほか${l.length - 1}つ` : '') : '返す物を選んでください'; };
  // 直す窓の「返金」の所。取り消した物も全部、足した順に。取り消せるのは最後の生きている1件だけ
  const hshina = (h) => h.shina.map((g) => `<span>${esc(g.na)} ${yen(g.yen)}</span>`).join('・');
  // お金が動いたかの選び（定め＝docs/regi-4b5.md）。取り消しの窓と選び直す窓で同じ字。k＝itsuKiku の答え
  const ITSUNA = { mae: '記録だけの直し', ima: '後で、お金が戻った' };
  const hitsu = (k, on) => {
    const sumi = k.shime !== null, l = [['mae', '記録だけの直し', sumi ? '日締めの後に、<wbr>お金は<wbr>動いていない' : 'その日より後に、<wbr>お金は<wbr>動いていない'], ['ima', sumi ? '日締めの後で、<wbr>お金が戻った' : '後の日に、<wbr>お金が戻った', '客から受け取った・<wbr>端末で取り消した']];
    return `<div class="fl hits" role="group" aria-labelledby="hy-kiku"><p id="hy-kiku">${sumi ? (k.shime ? tsukihi(k.shime) + 'の' : '') + '日締めが済んでいます。' : tsukihi(k.date) + 'の返金です。'}</p>${l.map(([v, t, s]) => `<button type="button" class="note htn" id="hy-${v}" data-a="set" data-f="itsu" data-v="${v}" aria-pressed="${on === v}">${hsk(on === v)}<span><b>${t}</b><span>${s}</span></span></button>`).join('')}${on === 'ima' ? '<p class="mut">返し直す時は、<wbr>取り消した後で、<wbr>新しい返金を<wbr>入れてください。</p>' : ''}</div>`;
  };
  const hrire = (s) => {
    const ire = henHajime(x.S(), s.id).ok ? ireNaoseru(s, x.today()) : [], l = henRireki(s) ?? [], saigo = l.findLastIndex((h) => !h.tori);
    return l.length ? `<div class="hn hre" id="kn-hen-ato"><h3>返金</h3>${l.map((h) => `<div class="hen"><div class="kg2"><span>${tsukihi(h.date)}・<span class="gk1">${h.kata}・</span><span class="hhi">返した人 ${esc(h.hitoName)}</span></span><b>${h.tori ? `<span>取り消し済み</span> <span>${yen(h.yen)}</span>` : `<span>${yen(-h.yen)}</span>`}</b></div><p>${hshina(h)}</p>${h.tori ? `<p>${tsukihi(h.tori.date)} ${hm(h.tori.time)} ${esc(h.tori.hitoName)}が取り消しました</p>` : ''}${h.tori?.itsu ? `<p>${ITSUNA[h.tori.itsu]}</p>` : ''}${!h.tori ? `<span class="ac">${btn('控えを出す', 'hkhiraku', { id: s.id, ban: h.ban }, 's')}${h.ban === saigo ? hyBtn(s, '取り消す', 's') : ''}</span>` : `${s.henkin.some((v) => v.moto === h.ban) ? '<p>入れ直しました</p>' : ''}${ire.includes(h.ban) || h.tori.itsu ? `<span class="ac">${ire.includes(h.ban) ? btn('入れ直す', 'hnire', { ban: h.ban, ...hymita(s) }, 's') : ''}${h.tori.itsu ? btn('選び直す', 'hehiraku', { id: s.id, ban: h.ban, ...hymita(s) }, 's') : ''}</span>` : ''}`}</div>`).join('')}</div>` : '';
  };
  const hsk = (on) => `<i class="sk" aria-hidden="true">${on ? '✓' : ''}</i>`;
  const hwari = (r) => r.wake.length > 1 ? r.wake.map((g) => `<span>${esc(g.na)} ${yen(g.yen)}</span>`).join('・') : '';
  const hire = () => x.P().m.ire; // 入れ直しの時だけ在る（定め＝docs/regi-3d2e.md）
  const hosu = (d) => { const [a, b] = hire() ? [' で入れ直す', '入れ直す'] : [' を返金する', '返金する']; return Number.isInteger(d.yen) && d.yen > 0 ? yen(d.yen) + a : b; };
  const hhi = () => md(hire()?.date ?? x.today());
  const hmaeno = (h, id, gaku) => `<div class="hen" id="${id}"><div class="kg2"><span>返金 ${tsukihi(h.date)} ${hm(h.time)}・<span class="gk1">${h.kata}・</span><span class="hhi">返した人 ${esc(h.hitoName)}</span></span><b>${gaku}</b></div><p>${hshina(h)}</p><p>訳　${Object.fromEntries(HWAKE)[h.wake]}</p></div>`;
  const hawase = (kata, on, id) => `<button type="button" class="note htn" id="${id}" data-a="flip" data-f="tan" aria-pressed="${on}">${hsk(on)}<span><b>${{ card: 'カードの端末', qr: 'QR', point: 'ポイント' }[kata]}の記録と合わせました</b><span>このアプリだけでは、<wbr>お金は動きません。</span></span></button>`;
  const hl = (t, v, so = '') => `<div class="kg2 kr"><span>${t}</span><span class="hv"><b>${v}</b>${so && ` <span>${so}</span>`}</span></div>`, zou = (n) => (n > 0 ? '＋' : '') + yen(n);
  const hdare = (a, mise, naiji) => !a ? '<b>—</b>' : mise ? `<span>${naiji}</span>` : [...a.tan.map((t) => [t.na, t.yen]), ...(a.mise ? [['お店', a.mise]] : [])].map(([n, y]) => `<span>${esc(n)} <b>${zou(y)}</b></span>`).join('');
  const hato = (r, moto) => {
    const a = r.ato, l = hl, dare = hdare(a, r.mita?.dare === 'mise', 'だれの売上からも引きません');
    return l('元の会計', yen(r.total), '消えません') + r.mae.map((h) => hgyou(moto, h)).join('') + l('返金の1件', a ? yen(-a.yen) : '—', a ? tsukihi(a.hiku) + 'の分に入ります' : '')
      + `<div class="kg2 kr"><span>だれの売上から</span><span class="hv hdare">${dare}</span></div>` + l('差し引き', yen(a?.sashi));
  };
  const hwatasu = (r) => (r.hikae.watasu ? '<p class="note">この会計の返金は、合わせて税込1万円以上になります。事業をしているお客さまには、控えを渡します。</p>' : '');
  const herabu = (r) => { // 控えを選ぶ欄（定め＝docs/regi-3d3b.md）。選びは d に入れない＝打ちかけにも保存する物にもならない
    const on = x.P().hikae ?? 'suru';
    return fl('返金の控え', (r.hikae.msg ? `<p class="mut">この会計は、返金の控えを出せません。${r.hikae.msg}</p>` : `<div class="sg w" role="group" id="hn-hk">${[['suru', '印刷する'], ['shinai', '出さない']].map(([k, t]) => `<button type="button" class="b ${on === k ? 'sel' : ''}" aria-pressed="${on === k}" data-a="hnhikae" data-v="${k}">${on === k ? '✓ ' : ''}${t}</button>`).join('')}</div>`) + `<div id="hn-hkn" aria-live="polite">${hwatasu(r)}</div>`);
  };
  const hbun = () => { // 返す物・打つ所・返金のあと。狭い時は1つの窓に縦に、広い時は左に2枚と右（定め＝docs/regi-3d2h.md）
    const { m, d } = x.P(), { moto } = m, r = hmiru(), harai = KS.filter(([k]) => moto.pays[k] > 0), hoka = r.kata.filter((k) => k.kata !== 'genkin'), tan = HTAN[d.kata];
    const gyo = r.gyo.map((g) => { const on = d.bans.includes(g.ban); return `<button type="button" class="hgy ${on ? 'on' : ''}" data-a="hngyo" data-i="${g.ban}" aria-pressed="${on}"${g.nokori ? '' : ' disabled'}>${hsk(on)}<span class="hna">${esc(g.na)}${g.nokori === g.yen ? '' : `<small>${g.nokori ? '返せる額 ' + yen(g.nokori) : '返せる額はありません'}</small>`}</span><span class="hq">${g.qty}</span><b>${yen(g.yen)}</b></button>`; }).join('');
    const kata = HKATA.filter(([k]) => r.kata.some((v) => v.kata === k)).map(([k, t]) => `<button type="button" class="b ${d.kata === k ? 'sel' : ''}" aria-pressed="${d.kata === k}" data-a="hnkata" data-v="${k}">${d.kata === k ? '✓ ' : ''}${t}</button>`).join('');
    return [`<div class="hn"><div class="knh"><b>${yobu(moto)}</b><span class="mut">${md(moto.date)}${hm(moto.time)} の会計・${harai.map(([, n]) => n).join('・')}</span></div><p class="mut">返す物を選びます。</p><div class="hgl">${gyo}</div><div class="kg2 kr hmo"><span>元の会計</span><b>${yen(r.total)}</b></div></div>`,
      `<div class="hn">${m.ire ? `<div class="hre">${hmaeno(m.ire.h, 'hn-mae', `<span>取り消し済み</span> <span>${yen(m.ire.h.yen)}</span>`)}</div><p>${tsukihi(m.ire.date)}の返金として<wbr>入れ直します。</p>` : ''}<div class="knh hnu"><b>${hatama()}</b><span class="mut">${hhi()}</span></div>${fl('返す額', kane('yen', '返す額') + `<p class="mut" id="hn-wari" aria-live="polite">${hwari(r)}</p>`, 'f-yen')}`
      + fl('返し方', `<div class="sg w" role="group">${kata}</div>${harai.length > 1 ? `<p class="mut">${hoka.map((k) => `${PNAME[k.kata]}で返せるのは ${yen(k.ue)} までです。`).join('')}</p><p class="mut">分けて返す時は、1つずつ返金します。</p>` : ''}`)
      + fl('返す訳', era(HWAKE, d.wake, 'wake')) + fl(m.ire ? '返した人' : '返金した人', era(m.hito, d.hito, 'hito'))
      + (tan && m.ire ? hawase(d.kata, d.tan, 'hn-tan') : tan ? `<button type="button" class="note htn" id="hn-tan" data-a="flip" data-f="tan" aria-pressed="${d.tan}">${hsk(d.tan)}<span><b>${tan[0]}</b><span>このアプリだけでは、<wbr>${tan[1]}<wbr>戻りません。</span></span></button>` : '') + herabu(r) + '</div>',
      `<div class="hn"><h3>返金のあと</h3><div id="hn-ato" aria-live="polite">${hato(r, moto)}</div>${m.ire ? HKAESU : ''}</div>`];
  };
  const hnokoru = () => `<p class="mut hnk">${hire() ? '前の返金と、<wbr>取り消した人・時刻も<wbr>残ります。' : 'だれが、いつ、<wbr>いくら返したかが<wbr>残ります。'}</p>`, hdai = () => (hire() ? '返金の入れ直し' : '返金');
  const henMado = () => { const [erabu, utsu, ato] = hbun(), yo = x.yoko(); return [hdai(), yo ? utsu : erabu + utsu + ato, (yo ? '' : hnokoru()) + btn(`<span id="hn-osu">${hosu(x.P().d)}</span>`, 'hnosu', {}, 'k big')]; };
  const henHidari = () => { const [erabu, , ato] = hbun(); return top_(hdai(), btn('‹ 会計を直すへ戻る', 'hnmodoru')) + `<div class="stack"><section class="card">${erabu}</section><section class="card">${ato}${hnokoru()}</section></div>`; };
  function hen() { // 額を打っている間。欄は作り直さない。打った額は字で来るので数に直す
    const p = x.P(); p.d = henYen(p.d, num(p.d.yen) ?? p.d.yen);
    const r = hmiru(), t = el('hn-tan'); el('hn-wari').innerHTML = hwari(r); el('hn-ato').innerHTML = hato(r, p.m.moto); el('hn-hkn').innerHTML = hwatasu(r); set('hn-osu', hosu(p.d));
    if (t) { t.setAttribute('aria-pressed', 'false'); t.querySelector('.sk').textContent = ''; }
  }
  const henKae = (d) => { const p = x.P(); p.d = d; p.err = ''; p.leave = false; x.draw(true); };
  async function henHozon() {
    const p = x.P(), miru = henMiru(x.S(), p.m, p.d, x.today(), x.now()), r = henOsu(miru, p.m, p.d, p.mieta); if (!r.ok) { p.err = r.msg; return x.draw(true); }
    x.tomeru(MACHI);
    const v = await x.run('henkinSuru', r.a); if (v.busy) return;
    if (v.ok) { if (x.P() !== p) x.draw(true); else if (p.hikae === 'shinai' || miru.hikae.msg) x.shut(); else { x.go(`reji/h/${p.m.moto.id}/${v.ban}`); x.tomeru(MACHI); } return x.toast(p.m.ire ? '返金を入れ直しました' : '返金しました'); }
    if (x.P() !== p) { x.toast(v.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = v.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }
  // 返金を取り消す窓（定め＝docs/regi-3d2d.md）。広い時は右、左は日の一覧のまま
  const hyMado = () => {
    const { m, d } = x.P(), { moto, h } = m, v = yameMiru(m), a = v.ato, kiku = itsuKiku(x.S(), moto.id, h.ban, x.today()), harai = KS.filter(([k]) => moto.pays[k] > 0);
    return ['返金の取り消し', `<div class="hn"><div class="knh"><b>${yobu(moto)}</b><span class="mut">${md(moto.date)}${hm(moto.time)} の会計・${harai.map(([, n]) => n).join('・')}</span></div>`
      + hmaeno(h, 'hy-h', `<span>${yen(-h.yen)}</span>`) + `${v.mae ? '<p class="mut">前の返金は、これを取り消した後に取り消せます。</p>' : ''}`
      + fl('取り消した人', era(m.hito, d.hito, 'hito')) + (kiku ? hitsu(kiku, d.itsu) : '')
      + (m.kata !== 'genkin' ? hawase(m.kata, d.tan, 'hy-tan') : '<p class="mut">このアプリだけでは、お金は動きません。</p>') + '</div>'
      + `<div class="hn"><h3>取り消しのあと</h3><div id="hy-ato">${hl('元の会計', yen(v.total))}${(v.nokoru?.gyo ?? []).map((g) => hgyou(moto, g)).join('')}${hl('取り消す1件', a ? zou(a.yen) : '—', a ? tsukihi(a.hiku) + 'の分に<wbr>戻ります' : '')}<div class="kg2 kr"><span>だれの売上に</span><span class="hv hdare">${hdare(a, a?.dare === 'mise', 'だれの売上も変わりません')}</span></div>${hl('差し引き', yen(v.nokoru?.nokori))}</div>${v.mada ? '<p class="err">まだ読めない返金が残ります。続けて取り消してください。</p>' : ''}${HKAESU}</div>`,
      '<p class="mut hnk">返金は消えません。<wbr>だれが、いつ取り消したかが<wbr>残ります。</p>' + btn('返金を取り消す', 'hyosu', {}, 'k big')];
  };
  // お金が戻ったかを選び直す窓（定め＝docs/regi-4b5.md）
  const heMado = () => {
    const { m, d } = x.P(), { moto, h } = m, kiku = itsuKiku(x.S(), moto.id, m.ban, x.today()) ?? { date: h.date, shime: null };
    return ['返金の選び直し', `<div class="hn"><div class="knh"><b>${yobu(moto)}</b><span class="mut">${md(moto.date)}${hm(moto.time)} の会計</span></div>${hmaeno(h, 'hy-h', `<span>取り消し済み</span> <span>${yen(h.yen)}</span>`)}${hitsu(kiku, d.itsu)}${fl('替えた人', era(m.hito, d.hito, 'hito'))}</div>`,
      `<p class="mut hnk">だれが、いつ変えたかが<wbr>残ります。</p><button type="button" class="b k big" data-a="heosu"${d.itsu === m.itsu ? ' disabled' : ''}>変える</button>`];
  };
  async function heHozon() {
    const p = x.P(), id = p.m.moto.id; x.tomeru(MACHI);
    const v = await x.run('henkinErabi', erabiOsu(p.m, p.d)); if (v.busy) return;
    if (v.ok) { if (x.P() === p) { const r = madoHajime(x.S(), id); if (r.ok) { naoAkeru(r); x.tomeru(MACHI); } else x.shut(); } else x.draw(true); return x.toast('直しました'); } // 直す窓へ戻る
    if (x.P() !== p) { x.toast(v.msg); if (x.yominaosu()) x.draw(true); return; }
    p.err = v.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }
  const naoAkeru = (r) => x.open({ k: 'knao', m: r.m, d: r.d, betsu: madoBetsu(r.m, r.d) });
  async function hyHozon() {
    const p = x.P(), { mada } = yameMiru(p.m); x.tomeru(MACHI);
    const v = await x.run('henkinYame', yameOsu(p.m, p.d)); if (v.busy) return;
    if (v.ok) { if (x.P() === p) x.shut(); else x.draw(true); return x.toast('返金を取り消しました' + (mada ? '。まだ読めない返金が残ります。' : '')); }
    if (x.P() !== p) { x.toast(v.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = v.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }
  function gyoKae(r, tome = true) { // 行の釦の後始末。断られたら打った物も開いた所もそのまま。［−］［＋］だけは続けて押せる
    const p = x.P(), kotowari = r.ok === false;
    p.err = kotowari ? r.msg : ''; p.leave = false;
    if (!kotowari) { const d = r.ok ? r.d : r; if (d.gyo.length > p.d.gyo.length) p.tasu = false; p.d = d; if (tome) p.betsu = madoBetsu(p.m, d); }
    x.draw(true); if (tome) x.tomeru(MACHI);
  }
  async function naoHozon() {
    const p = x.P(), r = madoMiru(x.S(), p.m, p.d), t = madoOsu(r, p.d); if (t) { p.err = t; return x.draw(true); }
    x.tomeru(MACHI);
    const v = await x.run('naosu', r.a); if (v.busy) return;
    if (v.ok) { if (x.P() === p) x.shut(); else x.draw(true); return x.toast('直しました'); }
    if (x.P() !== p) { x.toast(v.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = v.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }
  const view = (R) => {
    if (R.n) return x.yoko() && x.P().k === 'khen' ? henHidari() : hinichi(R.n);
    if (R.h) return hikae(R.h);
    if (R.z) { const h = owari(R.z); if (h) return h; }
    if (R.a && K && miru().s.pays.genkin > 0) return ban();
    if (R.a) { history.replaceState(null, '', '#reji/k'); R.a = false; R.k = true; } // 現金の無い会計では打てない
    if (R.k && K) return kaikei();
    return top_('レジ', btn('日締め', 'hjhairu') + btn('会計を直す', 'knhairu') + btn('会計する', 'khajime', {}, 'k')) + `<div class="stack">${K ? `<section class="card now1"><h3>途中の会計</h3><div class="row f"><div class="g"><b>${meimei() || '—'}</b></div>${btn('続ける', 'ktsuzuku', {}, 'k')}</div></section>` : ''}${machiCard()}</div>`;
  };

  const KAESU = (s, mise) => { // mise＝店の情報が替わる窓（出し直す・戻す）。返金の控えの番号も替わる。直す窓では控えの中身は替わらない
    const l = s ? ryoshuOf(s) : [], hen = !!(s && henkinMise(s)?.gyo.length), h = hen && mise, r = l?.length !== 0; // 返金した会計は、領収書を出し直せない
    return `<p class="note">前に渡したレシート${h ? (r ? 'や領収書、返金の控え' : 'や返金の控え') : r ? 'や領収書' : ''}がある時は、返してもらってください。${h ? '返金の控えは、もう一度出してください。' : l?.length && !hen ? '領収書は、もう一度出してください。' : ''}</p>`; }, hiBun = (d) => `<p class="note">登録の日より前の会計には、登録番号を載せられません。この会計は ${nen(d)}です。</p>`;
  const narabe = (m, a, migi) => { // 今のレシート m（読めなければ null）と、変えた後 a を並べる
    const nai = (v) => esc(v.trim()) || 'なし', tor = (v) => (v === null ? '未設定' : v || 'なし');
    const l = (t, k, f) => `<div class="kd"><p>${t}</p><span>${m ? f(m[k]) : '—'}</span><i>→</i><b>${f(a[k])}</b></div>`;
    return `<div class="kd kdh"><span>今のレシート</span><i></i><span>${migi}</span></div>${l('お店の名前', 'name', nai) + l('住所', 'addr', nai) + l('電話', 'tel', nai) + l('登録番号', 'toroku', tor)}`;
  };
  const sagasu = (id) => x.S().sales.find((v) => v.id === id);
  const madoDe = (k, s, shop) => { const u = tsukau(s); x.open({ k, d: { id: s.id, date: s.date, shop: { ...shop }, mae: u.ok ? { ...u.shop } : null, kazu: (s.saihakko ?? []).length } }); };
  async function shaHozon(op, dekita) { // 出し直し・戻す・番号を外すの保存
    const p = x.P(), { id, shop, kazu } = p.d; x.tomeru(MACHI);
    const r = await x.run(op, { id, shop, kazu }); if (r.busy) return;
    if (r.ok) { if (x.P() === p) x.shut(); else x.draw(true); return x.toast(dekita); }
    if (x.P() !== p) { x.toast(r.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = r.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }

  async function ryoHozon() { // 領収書の控えを足して、右の紙を領収書に替える
    const p = x.P(), { id, kazu, nao, atena, kei, tadashi, mae, shop, kata } = p.d; x.tomeru(MACHI);
    const r = await x.run('ryoshuDasu', { id, kazu, nao, atena, kei, tadashi, mae: { watashita: true, mada: false }[mae] ?? null, shop, kata }); if (r.busy) return;
    if (r.ok) { if (x.P() === p) { ryo = { id, n: kazu + 1 }; x.shut(); } else x.draw(true); return x.toast('領収書を出しました'); }
    if (x.P() !== p) { x.toast(r.msg); if (x.yominaosu()) x.draw(true); return; }
    p.err = r.msg; if (x.yominaosu()) { x.draw(true); x.tomeru(MACHI); }
  }

  /* 窓 */
  const PN = {
    knao: naoMado,
    khen: henMado,
    khyame: hyMado,
    khera: heMado,
    knhi: hiMado,
    ktochu: () => ['途中の会計があります', `<p>${K && meimei() ? `${meimei()}の会計が、まだ終わっていません。` : 'まだ終わっていない会計があります。'}</p>${K && nasi() ? '' : '<p class="mut">やめると、足した行と支払いは消えます。予約はそのままです。</p>'}`, btn('やめて新しく開く', 'katarashiku', {}, 'red big') + btn('途中の会計を続ける', 'ktsuzuku', {}, 'k big')],
    kkyaku: () => ['お客さま', inp('q', 'お客さまを探す', 'type="search" placeholder="名前・よみ・電話番号"') + `<div class="res" id="res">${x.resHtml()}</div>`, btn('新しいお客さま', 'kshin', {}, 'big') + btn('名前なしにする', 'kerabu', { v: '' }, 'big')],
    kshin: () => ['新しいお客さま', btn('いるお客さまから探す', 'ksagasu') + inp('name', 'お名前', 'maxlength="40"') + inp('yomi', 'よみ（ひらがな）', 'maxlength="40"') + inp('tel', '電話', 'type="tel" inputmode="tel" maxlength="20"') + `<div class="res" id="onaji">${onaji()}</div>`, btn('足して選ぶ', 'ktasuk', {}, 'k big')],
    ktan: () => ['担当', sg(hito().map((s) => [s.id, s.name]), x.P().d.staffId, 'staffId'), wakeru() ? btn('1個だけこの担当にする', 'kbunke', {}, 'big') + btn(`${wakeru().qty}個ともこの担当にする`, 'ktanset', {}, 'k big') : btn('この担当にする', 'ktanset', {}, 'k big')],
    // 出し直しと戻す（定め＝docs/regi-2c2b.md・regi-2c2b2.md）。開いた時に写した物だけを出す。押した時に違っていれば op が断る
    kryoshu: () => { const { kazu, nai, noru, kei, mae, kata, point, gaku, maeGaku } = x.P().d, kawatta = maeGaku !== null && maeGaku !== gaku; return ['領収書を出す', (point || kawatta ? `<div class="ryw"><div class="kg2"><span>領収書の額</span><b>${yen(gaku)}</b></div>${!point ? '' : `<p class="mut">${kata === 'uketori' ? `ポイントの ${yen(point)} は入っていません。` : `ポイントの ${yen(point)} も入っています。`}額の決め方は、設定の「お店」で変えられます。</p>`}${kawatta ? `<p>前の領収書は ${yen(maeGaku)} でした。</p>` : ''}</div>` : '') + inp('atena', '宛名', 'maxlength="60"') + '<p class="mut">空のままなら、手で書けます。</p>' + fl('敬称', sg([['様', '様'], ['御中', '御中']], kei, 'kei')) + inp('tadashi', '但し書き', 'maxlength="60"') + (kazu ? fl('前の領収書は？', sg([['watashita', '渡した'], ['mada', '渡していない']], mae, 'mae')) : '') + (nai ? `<p class="note">${nai === 'toroku' ? 'このまま出すと、領収書に登録番号は出ません。' : 'このまま出すと、領収書にお店の住所も電話も出ません。'}${noru ? '載せる時は、この窓を閉じて、先に「今のお店の情報で出し直す」を押してください。' : ''}</p>` : '') + '<p class="note">渡したレシートや領収書がある時は、返してもらってください。</p>', btn('この内容で出す', 'kryodasu', {}, 'k big')]; },
    kdashi: () => { const { shop: a, mae: m, date } = x.P().d; return ['レシートを出し直す', narabe(m, a, '出し直し') + (a.toroku && a.toroku !== m?.toroku ? hiBun(date) : '') + KAESU(sagasu(x.P().d.id), true), btn('この内容で出し直す', 'kdashiru', {}, 'k big')]; },
    kmodosu: () => { const { shop: a, mae: m, date } = x.P().d; return ['会計した時の物に戻す', narabe(m, a, '戻した後') + (a.toroku ? (a.toroku !== m?.toroku ? hiBun(date) : '') : m && !m.toroku ? '' : '<p class="note">戻すと、レシートに登録番号は出ません。</p>') + KAESU(sagasu(x.P().d.id), true), btn('会計した時の物に戻す', 'kmodosuru', {}, 'k big')]; },
    khazusu: () => { const { shop: a, mae: m, date } = x.P().d; return ['登録番号を外す', narabe(m, a, '外した後') + `<p class="note">登録の日より前の会計に、番号を載せていた時に使います。この会計は ${nen(date)}です。外すと、レシートに登録番号は出ません。</p>` + KAESU(sagasu(x.P().d.id), true), btn('登録番号を外す', 'khazusuru', {}, 'k big')]; }, // 定め＝docs/regi-3e.md
    kgyo: () => { const d = x.P().d, w = d.src === 'disc'; return [w ? '割引' : '料金', inp('name', '名前', `maxlength="30" placeholder="${w ? '割引' : '追加料金'}"`) + fl(w ? '引く金額' : '金額（税込）', kane('yen', '金額')) + fl(w ? 'どちらから引く？' : '種類', sg([['sejutsu', '施術'], ['shohin', '商品']], d.kbn, 'kbn')) + (w ? '' : fl('担当', sg(hito().map((s) => [s.id, s.name]), d.staffId, 'staffId'))), btn(d.i === null ? (w ? '割引を足す' : '料金を足す') : 'この内容に変える', 'kgyoset', {}, 'k big')]; },
  };

  // 会計の窓で足す新しいお客さま（定め＝docs/regi-2a3b.md）。同じ電話の人は全部出す
  const onaji = () => { const P = x.P(); if (!P.sameId) return ''; const k = telKey(P.d.tel); return x.custs().filter((c) => c.id !== P.d.id && telKey(c.tel) === k).map((c, i) => `<div class="row ${i ? '' : 'f'}"><div class="g"><b>${esc(c.name)} 様</b><p>${esc(c.yomi)}　${esc(c.tel)}</p></div>${btn('この人にする', 'kerabu', { v: c.id }, 's')}</div>`).join('') + `<div class="ob">${btn('別の人として足す', 'kshinb', {}, 'big')}</div>`; };
  async function tasu(force) {
    const p = x.P(), d = p.d, kid = K.id; x.tomeru(MACHI);
    const r = await x.run('saveCustomer', { id: d.id, name: d.name, yomi: d.yomi, tel: d.tel, note: '', memo: '', isNew: true, force });
    if (r.busy) return;
    if (r.ok) {
      const c = x.custs().find((v) => v.id === d.id); p.sameId = null;
      if (K?.id === kid && (c || x.P())) A.kerabu({ v: d.id }); // 消されていたら、ここで断る
      return c ? x.toast(`${c.name} 様を足しました`) : undefined;
    }
    if (r.yomenai && !x.yominaosu()) return; // 読めない画面を出した（定め＝docs/yomenai-hozon.md）
    if (!x.P()) return x.toast(r.msg); // 保存の間に戻る釦で閉じた
    p.err = r.msg; p.sameId = r.sameId || null; p.leave = false;
    if (!p.sameId) { x.tomeru(0); return x.draw(true); }
    if (!x.yominaosu()) return;
    x.draw(true); x.tomeru(MACHI);
    const b = document.querySelector('.pb'), o = document.querySelector('#onaji'); b.scrollTop += o.getBoundingClientRect().top - b.getBoundingClientRect().top - 8;
  }

  /* 動き */
  const kaku = () => { nokosu(); x.draw(); };
  const kaeta = (f) => { ask = err = ''; f(); kaku(); };
  const atarashiku = (o) => { suteru(); K = { id: uid(), lines: [], on: [], gaku: {}, azu: '', custId: null, betsu: [], ...o }; };
  function hajime() { atarashiku({ bookingId: null, moto: { staffId: null, menuId: null, custId: null } }); nokosu(); x.go('reji/k'); }
  function hiraku(id, custId = null) { // custId＝選んであったお客さま。名前なしの予約の時だけ残す
    const dou = yoyakuDou(x.S(), { bookingId: id }, x.today());
    if (dou?.kind === 'sumi') return mitemiru(id);
    if (dou) { x.go('reji'); return x.toast(dou.msg); }
    const b = x.S().bookings.find((v) => v.id === id);
    atarashiku({ bookingId: id, custId: b.custId ? null : custId, moto: { staffId: b.staffId ?? null, menuId: b.menuId ?? null, custId: b.custId || null }, lines: [{ src: 'bk', menuId: b.menuId, qty: 1, staffId: b.staffId }] });
    Object.assign(K.lines[0], ima(K.lines[0])); K.lines[0].name = String(K.lines[0].name ?? ''); nokosu(); x.go('reji/k');
  }
  function mitemiru(id) { if (!id) return; const s = x.S().sales.find((v) => v.bookingId === id); if (K?.bookingId === id) suteru(); if (s) x.go('reji/z/' + s.id, kochi()); else x.go('reji'); }
  const uchikake = () => { if (!x.dirty()) return false; x.P().leave = true; x.draw(true); return true; }; // 予約の窓が打ちかけなら動かない
  const modoru = () => { ask = err = ''; x.go('reji/k'); }; // 離れる前の「もう一度押すと」を残さない
  const A = {
    knhi: (d) => { const w = x.P(); x.go('reji/n/' + d.d, true); if (w) x.tomeru(MACHI); }, // 窓を閉じた後の2打目を捨てる。矢印は続けて押せる
    knmado: (d) => x.open({ k: 'knhi', m: d.d.slice(0, 7), d: { d: d.d } }),
    kntsuki: (d) => { const P = x.P(), a = P.m + '-01'; P.m = addDays(a, +d.v < 0 ? -1 : 31).slice(0, 7); x.draw(true); },
    knmotto: () => { atoMiru.n += 20; x.draw(!!x.P()); },
    knhairu: () => { x.go('reji/n'); x.tomeru(MACHI); }, // 同じ所に出る「レジへ戻る」を2打目で押さない
    knaku: (d) => { const r = madoHajime(x.S(), d.id); if (!r.ok) return x.toast(r.msg); naoAkeru(r); x.tomeru(MACHI); },
    knsugu: (d) => { const r = madoHajime(x.S(), d.id); if (!r.ok) return x.toast(r.msg); x.go('reji/n/' + r.m.moto.date); document.querySelector(`#kn-hi [data-kid="${CSS.escape(d.id)}"]`)?.scrollIntoView({ block: 'center' }); naoAkeru(r); x.tomeru(MACHI); }, // 終わった画面から直に（定め＝docs/owari-naosu.md）
    knkosu: (d) => gyoKae(madoKosu(x.P().d, +d.i, +d.v), false),
    kntana: () => { x.P().tasu = true; gyoKae(x.P().d); },
    kntasu: (d) => gyoKae(madoTasu(x.S(), x.P().d, d.v)),
    knakeru: (d) => gyoKae(madoAkeru(x.P().d, d.v)),
    knyame: () => { x.P().tasu = false; gyoKae(madoYame(x.P().d)); },
    knire: () => gyoKae(madoIre(x.P().d)),
    knwakeru: (d) => gyoKae(madoWakeru(x.P().d, +d.i)),
    knhiku: (d) => gyoKae(madoHiku(x.P().m, x.P().d, +d.i)),
    knmodosu: (d) => gyoKae(madoModosu(x.P().m, x.P().d, +d.i)),
    knpay: (d) => { const p = x.P(); p.d = madoPay(p.d, d.v); p.err = ''; p.leave = false; x.draw(true); },
    knaosu: () => naoHozon(),
    hnire: (d) => A.hnhiraku(d, { ban: +d.ban, kazu: +d.kazu, nao: +d.nao }),
    hnhiraku: (_, ire) => { const p = x.P(); if (x.dirty()) { p.leave = true; return x.draw(true); } const r = henHajime(x.S(), p.m.moto.id, ire, x.today()); if (!r.ok) { if (x.yoko()) return x.toast(r.msg); p.err = r.msg; return x.draw(true); } x.open({ k: 'khen', m: r.m, d: r.d }); x.tomeru(MACHI); },
    hnmodoru: () => A.knaku({ id: x.P().m.moto.id }),
    hngyo: (d) => henKae(henErabu(x.P().m, x.P().d, +d.i)),
    hnkata: (d) => henKae(henKata(x.P().d, d.v)),
    hnhikae: (d) => { const p = x.P(); p.hikae = d.v; p.leave = false; x.draw(true); },
    hnosu: () => henHozon(),
    hyhiraku: (d) => { const p = x.P(); if (x.dirty()) { p.leave = true; return x.draw(true); } const r = yameHajime(x.S(), d.id, { kazu: +d.kazu, nao: +d.nao }); if (!r.ok) { if (!p || x.yoko()) return x.toast(r.msg); p.err = r.msg; return x.draw(true); } x.open({ k: 'khyame', m: r.m, d: r.d }); x.tomeru(MACHI); },
    hyosu: () => hyHozon(),
    hehiraku: (d) => { const p = x.P(); if (x.dirty()) { p.leave = true; return x.draw(true); } const r = erabiHajime(x.S(), d.id, +d.ban, { kazu: +d.kazu, nao: +d.nao }); if (!r.ok) { if (x.yoko()) return x.toast(r.msg); p.err = r.msg; return x.draw(true); } x.open({ k: 'khera', m: r.m, d: r.d }); x.tomeru(MACHI); },
    heosu: () => heHozon(),
    hkhiraku: (d) => { const p = x.P(); if (x.dirty()) { p.leave = true; return x.draw(true); } x.go(`reji/h/${d.id}/${d.ban}`); x.tomeru(MACHI); },
    knreshi: (d) => { const p = x.P(); if (x.dirty()) { p.leave = true; return x.draw(true); } x.go('reji/z/' + d.id); x.tomeru(MACHI); },
    hkreshi: (d) => { x.go('reji/z/' + d.id); x.tomeru(MACHI); },
    hkmodoru: (d) => { x.go('reji/n/' + (d.d ?? '')); x.tomeru(MACHI); }, // 日が読めなければ今日
    knmodoru: () => { x.go('reji'); x.tomeru(MACHI); },
    kaikei: (d) => { if (uchikake()) return; if (K?.bookingId === d.id) return modoru(); if (K && !kara()) return x.open({ k: 'ktochu', d: { id: d.id } }); hiraku(d.id); },
    khajime: () => { if (uchikake()) return; if (K && !kara()) return x.open({ k: 'ktochu', d: { id: null } }); hajime(); },
    kmita: (d) => { if (!uchikake()) mitemiru(d.id); },
    ktsuzuku: () => modoru(), katarashiku: () => { const { id } = x.P().d; if (id === null) hajime(); else hiraku(id); }, kaki: () => hiraku(K.bookingId, K.custId),
    kkyaku: () => x.open({ k: 'kkyaku', d: { q: '' } }),
    kerabu: (d) => { const id = d.v || null; if (id && !x.custs().some((c) => c.id === id)) return kotowaru('お客さまが見つかりません。選び直してください。'); if (id !== K.moto.custId) { K.moto.custId = id; K.betsu = []; } ask = err = ''; nokosu(); x.shut(); },
    kshin: () => { const q = x.P().d.q.trim(), t = telKey(q) && /^[\d\s\-‐−–—ー()]+$/.test(q.normalize('NFKC')); x.open({ k: 'kshin', d: { id: uid(), name: t ? '' : q.slice(0, 40), yomi: '', tel: t ? q.slice(0, 20) : '' } }); },
    ksagasu: () => { if (!uchikake()) A.kkyaku(); }, ktasuk: () => tasu(false), kshinb: () => { if (x.P().sameId) tasu(true); },
    kshu: () => x.open({ k: 'ktan', d: { i: null, staffId: K.moto.staffId } }),
    kyoyaku: (d) => { if (K.lines.length && ask !== 'y' + d.id) { ask = 'y' + d.id; return x.draw(); } hiraku(d.id, K.moto.custId); },
    kbetsu: (d) => kaeta(() => K.betsu.push(...d.ids.split(' '))),
    kdashi: (d) => { const s = sagasu(d.id), shop = misesha(x.S().shop); if (!okSale(s) || !dashinaoseru(s, shop)) return x.draw(); madoDe('kdashi', s, shop); },
    kmodosu: (d) => { const s = sagasu(d.id); if (!okSale(s) || !modoseru(s)) return x.draw(); madoDe('kmodosu', s, s.shop); },
    khazusu: (d) => { const s = sagasu(d.id); if (!okSale(s) || !hazuseru(s)) return x.draw(); madoDe('khazusu', s, { ...tsukau(s).shop, toroku: '' }); },
    kryoshu: (d) => { const s = sagasu(d.id), kata = ryogakuOf(x.S().shop); if (!s || !ryoshuDaseru(s, kata).ok) return x.draw(); const l = ryoshuOf(s), m = l.at(-1); x.open({ k: 'kryoshu', d: { id: s.id, kazu: l.length, nao: naoshiOf(s).length, atena: m ? m.atena : s.custName ?? '', kei: m?.kei ?? '様', mae: '', shop: { ...tsukau(s).shop }, kata, point: s.pays.point, gaku: ryoshuGaku(s, kata), ...ryoshuMae(s), ...ryoshuNai(s, misesha(x.S().shop)) } }); },
    kryodasu: () => ryoHozon(),
    kreshi: () => { ryo = null; x.draw(); },
    kdashiru: () => shaHozon('dashinaosu', 'レシートを出し直しました'),
    kmodosuru: () => shaHozon('modosu', '会計した時の物に戻しました'),
    khazusuru: () => shaHozon('hazusu', '登録番号を外しました'),
    kinsatsu: () => { x.tomeru(800); window.print(); x.tomeru(800); }, // iPhone は印刷の前に、ほかは窓を閉じた後に戻る＝どちらの2打目も捨てる
    kmachi: () => x.go('reji'), kyameru: () => { suteru(); x.go('reji', true); }, kyame: () => { if (ask !== 'yame') { ask = 'yame'; return x.draw(); } suteru(); x.go('reji', true); },
    kmae: () => { mae = !mae; x.draw(); }, kkbn: (d) => { kbn = d.v; x.draw(); }, kmise: () => { mise = !mise; x.draw(); },
    kmenu: (d) => {
      const m = x.menus().find((v) => v.id === d.v), nakama = K.lines.filter((v) => v.src === 'menu' && v.menuId === d.v), l = nakama.findLast((v) => v.staffId === K.moto.staffId) || nakama.at(-1); // 担当で分けた後は、主の担当の行を増やす
      if (!m) return x.draw(); if (l) return fuyasu(l); if (K.lines.length >= 50) return x.toast('行は50までです');
      kaeta(() => K.lines.push({ src: 'menu', menuId: m.id, qty: 1, staffId: K.moto.staffId, name: m.name, price: okYen(m.price) ? m.price : null, kbn: kbnOf(m) }));
    },
    ktasu: (d) => fuyasu(K.lines[d.i]),
    khiku: (d) => { const l = K.lines[d.i]; if (l.qty > 1) return kaeta(() => l.qty--); if (ask !== 'g' + d.i) { ask = 'g' + d.i; x.draw(); return x.toast('もう一度押すと、この行を外します'); } kaeta(() => K.lines.splice(+d.i, 1)); },
    ktan: (d) => x.open({ k: 'ktan', d: { i: +d.i, staffId: K.lines[d.i].staffId } }),
    kbunke: () => { // 2個以上の行のうち、1個だけ別の担当にする（定め＝docs/regi-2a5.md）
      const { i, staffId } = x.P().d, l = wakeru(); if (!l) return x.shut();
      if (!hito().some((s) => s.id === staffId)) return kotowaru('担当を選んでください。');
      if (staffId === l.staffId) return kotowaru('別の担当を選んでください。');
      const saki = K.lines.find((v) => v.src === 'menu' && v.staffId === staffId && ['menuId', 'price', 'name', 'kbn'].every((k) => v[k] === l[k])); // 値段が違う行には混ぜない
      if (saki ? saki.qty >= 99 : K.lines.length >= 50) return kotowaru(saki ? '99個までです' : '行は50までです');
      l.qty--; if (saki) saki.qty++; else K.lines.splice(i + 1, 0, { ...l, qty: 1, staffId });
      ask = err = ''; nokosu(); x.shut();
    },
    ktanset: () => { const { i, staffId } = x.P().d; if (!hito().some((s) => s.id === staffId)) return kotowaru('担当を選んでください。'); if (i === null) return shu(staffId); K.lines[i].staffId = staffId; ask = err = ''; nokosu(); x.shut(); },
    kgyo: (d) => { if (d.i !== undefined) { const l = K.lines[d.i]; return x.open({ k: 'kgyo', d: { i: +d.i, src: l.src, name: l.name, yen: String(Math.abs(l.price)), kbn: l.kbn, staffId: l.staffId } }); } if (K.lines.length >= 50) return x.toast('行は50までです'); x.open({ k: 'kgyo', d: { i: null, src: d.v, name: '', yen: '', kbn: 'sejutsu', staffId: d.v === 'disc' ? null : K.moto.staffId } }); },
    kgyoset: () => {
      const d = x.P().d, w = d.src === 'disc', y = num(d.yen);
      if (!y) return kotowaru('金額を1円以上で入れてください。'); if (!w && !hito().some((s) => s.id === d.staffId)) return kotowaru('担当を選んでください。');
      const l = { src: d.src, menuId: null, qty: 1, staffId: w ? null : d.staffId, name: d.name.trim() || (w ? '割引' : '追加料金'), price: w ? -y : y, kbn: d.kbn };
      if (d.i === null) K.lines.push(l); else K.lines[d.i] = l; ask = err = ''; nokosu(); x.shut();
    },
    kpay: (d) => kaeta(() => { Object.assign(K, oshita(K.on, K.gaku, d.v)); if (!K.on.includes('genkin')) K.azu = ''; }),
    kbhairu: () => { x.tomeru(MACHI); x.go('reji/a'); }, kbmodoru: () => { x.tomeru(MACHI); ask = err = ''; x.go('reji/k', true); },
    kbkouho: (d) => { koe = false; utsu(d.v, true); },
    kbutsu: (d) => {
      const mae = shin || !/^\d*$/.test(K.azu) ? '' : K.azu, n = d.v ? (mae + d.v).replace(/^0+(?=\d)/, '') : mae.slice(0, -1);
      koe = n.length > 7; utsu(koe ? K.azu : n, false);
    },
    katarashi: () => kaeta(() => K.lines.forEach((l) => { const i = chigau(l); if (i) Object.assign(l, i); })),
    kowaru: async () => {
      const m = miru(); if (!m.ok) return x.draw();
      lock = true; setTimeout(() => { lock = false; }, MACHI); // 2打目で、断られた後の新しい金額や、終わった画面の釦を押さない
      const id = K.id, r = await x.run('finishSale', { id, bookingId: K.bookingId, moto: K.moto, custId: kyakuId(), betsu: K.betsu, staffId: K.moto.staffId, lines: K.lines, pays: m.s.pays, azukari: m.s.azukari, shown: m.g.total });
      if (r.busy) return; if (r.ok) { suteru(); return x.go('reji/z/' + id, true); }
      err = r.kind === 'yoyaku' ? '' : r.msg; errAt = null; if (x.yominaosu()) x.draw();
    },
  };
  const fuyasu = (l) => (l.qty >= 99 ? x.toast('99個までです') : kaeta(() => l.qty++));
  function shu(staffId) { // 主の担当を変える。前の主の担当の行と、担当が空の行も新しい人にする
    const mae = K.moto.staffId, l = K.lines.filter((v) => v.src !== 'disc' && v.staffId !== staffId && (!v.staffId || v.staffId === mae));
    K.moto.staffId = staffId; l.forEach((v) => { v.staffId = staffId; }); ask = err = ''; nokosu(); x.shut();
    if (l.length) x.toast(`担当を${x.stName(staffId)}に変えました：${l.map((v) => v.name).join('・')}`);
  }
  const wakeru = () => { const { i } = x.P().d, l = i === null ? null : K.lines[i]; return l?.src === 'menu' && l.qty >= 2 ? l : null; };
  const kotowaru = (t) => { x.P().err = t; x.draw(true); };
  return {
    view, PN, A, nao, hen, naoAtama, hidari, yomu, suteru, machi, chu: (R) => R.v === 'reji' && (R.k || R.a) && !!K,
    locked: (e) => lock && !!e.closest('.rj,.rz'),
    input: (t) => { if (!K) return; const k = t.dataset.kg; shin = koe = false; if (k === 'azu') K.azu = raku(t.value); else K.gaku[k] = raku(t.value); err = ''; nokosu(); kaeru(); },
    utta: (f, v) => { const P = x.P(); if (P.d[f] === v) return; P.d[f] = v; P.err = ''; P.sameId = null; document.querySelector('.pf .err')?.remove(); document.querySelector('#onaji').innerHTML = ''; }, // 窓は描き直さない＝変換中の字と欄を残す
    hoka: () => { if (el('kj-ban') || document.activeElement?.dataset?.kg) { kaeru(); return true; } return false; }, // 別の窓の保存が来た時、打っている間は欄を作り直さない
    kesu: () => { suteru(); },
    insatsu: (R) => { if (R.h) { ryo = null; const e = henkinKami(x.S().sales.find((v) => v?.id === R.h.id), R.h.ban); return e.ok ? `<div class="kmi">${hikaeji(e)}</div>` : ''; } const s = R.v === 'reji' && R.z ? x.S().sales.find((v) => v.id === R.z) : null, e = okSale(s) ? reshito(s) : null, r = s && misete(s); if (!r) ryo = null; else return `<div class="kmi">${ryoji(r)}</div>`; return e?.ok ? `<div class="kmi">${kamiji(s, e)}</div>` : ''; }, // 今の画面で印刷する紙。無ければ ''
  };
}
