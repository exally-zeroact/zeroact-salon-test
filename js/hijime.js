// 日締めを打つ画面 #reji/shime（定め＝docs/regi-4c2s.md 描く・4c2r.md 欄の出し入れ・4c2t.md 締める・4c3a.md 締めた日）
// ★数も行き先もここで決めない★ 行き先＝michi・欄の字＝ran・数＝utsuKazu・渡す物＝wataseru（js/shimeshita.js）
import { addDays, hm, isDate, kaneji, md, raku } from './ops.js';
import { hikami, hikamiHtml } from './hikami.js';
import { hanare, kagi } from './store.js';
import { KIND, hokaHi, shimeMiru, tsukihi, ugokiGyo } from './shime.js';
import { fudaKazu, fureru, genkinGyo, ginNa, hodoku, kataOsu, michi, nenHi, tanJi, tonari, utsuKazu, wataseru } from './shimeshita.js';
const KEY = kagi('salon-shime'), OKANE = ['moto', 'sumi', 'kazoe', 'asu', 'card', 'qr'], RAN = ['kara', ...OKANE, 'hitoko'];
const KATA = [['dashita', 'レジから出した'], ['tashita', 'レジに足した'], ['mada', 'まだ']];

export function makeShime(x) {
  const { esc, btn, top_ } = x, el = (id) => document.getElementById('hj-' + id);
  // H＝下書き・r＝今の番地・kata＝作ってある画面の形・ima＝今 画面に出ている答え・bun と msg＝次に打つまで出す文・henkan＝変換中の欄
  let H = null, r = null, kata = '', ima = null, bun = '', msg = '', nokoseru = true, henkan = null, ueHe = false;
  // 気づかせる札（定め＝docs/regi-4c4b.md）。fuda＝今 画面に出ている札・oboe＝［いいえ］［このまま］の鍵・ichi＝1打目の札（次の描き直しで忘れる）・dasu＝1打目を出している札
  const oboe = new Set(); let fuda = [], ichi = '', dasu = '';
  const yen = (v) => (Number.isInteger(v) ? x.yen(v) : '—'), zou = (v) => (v > 0 ? '＋' : '') + yen(v);
  const nokosu = () => { if (hanare()) return; try { if (H) sessionStorage.setItem(KEY, JSON.stringify(H)); else sessionStorage.removeItem(KEY); nokoseru = true; } catch { nokoseru = false; } };
  const kesu = () => { oboe.clear(); ichi = ''; H = null; bun = msg = ''; nokosu(); };
  const go = (d) => x.go('reji/shime' + (d ? '/' + d : ''), true);

  // 今の行き先を見て、捨てた下書きと番地をそろえる
  function miru() {
    const m = michi(x.S(), r.ban || null, H, x.tokei());
    if (m.H !== H) { H = m.H; nokosu(); }
    if (m.nani === 'utsu' && m.bun) bun = m.bun;
    r.furui ??= m.nani === 'utsu' && m.furui; // 開いた時だけ
    // 窓の印が在る間に番地を替えると、印が消えて「戻る」が2回要る。窓の履歴が戻った時の描き直しで替わる
    if (m.hi !== null && m.hi !== r.ban && !history.state?.p) { r.ban = m.hi; history.replaceState(null, '', '#reji/shime/' + m.hi); }
    return m;
  }
  // ［締めを取り消す］は、最後の生きた締めの日だけ
  const ikita = () => x.S().shime.findLast((v) => v.torikeshi === undefined);
  const yameB = (m) => (m.shimeBan !== undefined && x.S().shime[m.shimeBan] === ikita() ? btn('締めを取り消す', 'hjyame', {}, 'red') : '');
  const ya = (id, ji, na) => `<button type="button" class="b" id="hj-${id}" data-a="hjhi" aria-label="${na}" disabled>${ji}</button>`;
  const atama = (hi, yaji) => top_(`日締め${isDate(hi) ? `<span class="yj">${yaji ? ya('mae', '‹', yaji === 1 ? '前へ' : '前の日') : ''}<span>${md(hi)}</span>${yaji ? ya('ato', '›', yaji === 1 ? '次へ' : '次の日') : ''}</span>` : ''}`, btn('会計を直す', 'knmodoru'));
  const modoruB = (m) => (m.nani === 'dame' || !m.H ? '' : btn(tsukihi(m.H.hi) + 'に戻る', 'hjmodoru', {}, 'k'));
  const ichigyo = (m) => { // 打つ画面でない時の1行
    const modoru = modoruB(m);
    const oku = modoru + yameB(m) + (m.nani === 'betsu' ? btn(`消して${tsukihi(m.hi)}を打つ`, 'hjkesu', { d: m.hi }, 'red') : '');
    return atama(m.hi, m.nani === 'shimeta' ? 1 : m.nani === 'betsu') + `<div id="hj" class="hj1"><section class="card"><p>${esc(m.msg)}</p>${m.dame ? `<p>${esc(m.dame)}</p>` : ''}${oku ? `<div class="hjb">${oku}</div>` : ''}</section></div>`;
  };

  // 打つ画面。★欄は初めに全部作り、あとは隠すか出すかと字だけ★
  const kane = (k, na, c = '') => `<input class="ip kane ${c}" id="hj-${k}" data-hj="${k}" data-kane inputmode="numeric" maxlength="12" autocomplete="off" placeholder="¥" aria-label="${na}">`;
  const tan = (k, na) => `<div class="hjm"><b>${na}</b><span class="a">アプリ　<i id="hj-${k}App"></i></span><span class="f"><span>端末</span><button type="button" class="b pm" id="hj-${k}Fu" data-a="hjfu" data-v="${k}" aria-label="${na}の端末の合計をマイナスにする">−</button>${kane(k, na + 'の端末の合計')}</span><span class="s">差　<b id="hj-${k}Sa"></b></span></div>`;
  const gyo = (id, na) => `<div class="kg2 kr"><span id="hj-${id}Na">${na}</span><b id="hj-${id}"></b></div>`;
  const utsuGa = (hi) => atama(hi, true) + `<div id="hj" class="hj"><div id="hj-ue"></div><div class="stack" id="hj-hidari">
<section class="card" id="hj-uri"></section>
<section class="card"><h3>端末の合計と合わせる<small>カードとQRの端末に出た合計を打ちます</small></h3><p class="note" id="hj-tanbun"></p>${tan('card', 'カード')}${tan('qr', 'QR決済')}</section>
<section class="card"><h3>レジから使ったお金${btn('＋ 足す', 'dstasu', {}, 's')}</h3><div id="hj-tsu"></div><div id="hj-ugo" class="ugb"></div><div class="fl hjh"><label for="hj-hitoko">ひとこと</label><textarea class="ip" id="hj-hitoko" data-hj="hitoko" maxlength="200"></textarea></div></section></div>
<section class="card" id="hj-migi"><h3>レジの現金</h3><p class="err" id="hj-dame" role="alert"></p>
<div class="kg2 kr" id="hj-karaW"><label for="hj-kara">数え始めた日</label><input type="date" class="ip" id="hj-kara" data-hj="kara"></div><div id="hj-nokori">
<div class="kg2 kr" id="hj-motoW"><label for="hj-moto">開けた時のお釣り</label>${kane('moto', '開けた時のお釣り')}</div>
<div class="hjs" id="hj-sumiW"><b>もう動かしたお金</b><p class="mut">開けた時のお釣りを数えた後で、日締めの分としてレジから出した合計（銀行へまだでも入れます）。「使った・足した・抜いた」に打った分は入れません。</p><div id="hj-tori" class="mut"></div><div class="sg" id="hj-kata" role="group" aria-label="もう動かしたお金"></div><div id="hj-sumiG">${kane('sumi', 'もう動かしたお金の額')}</div></div>
<div id="hj-gyo"></div><p class="note" id="hj-genbun"></p>${gyo('aru', 'あるはずの額')}
<div class="fl hjk"><label for="hj-kazoe">数えた額（ここに打つ）</label>${kane('kazoe', '数えた額', 'dai')}<p class="mut">今レジに在るお金を、そのまま数えて打ってください。</p></div>
${gyo('sa', '差額')}<div class="kg2 kr"><label for="hj-asu">明日のお釣り</label>${kane('asu', '明日のお釣り')}</div>${gyo('gin', '銀行に入れる額')}
<div class="fl hjh"><span class="l">締める人</span><div class="sg" id="hj-hito" role="group" aria-label="締める人"></div></div>
<p class="mut hjh">締めると、日締めの紙ができます。</p><p class="err" id="hj-msg" role="alert"></p>${btn('', 'hjshime', {}, 'k big')}</div></section></div>`;

  // 中身が替わった時だけ書く。押した釦の焦点は残す
  function haru(id, html) {
    const e = el(id); if (e.kaita === html) return;
    const v = e.contains(document.activeElement) ? document.activeElement.dataset.v : undefined;
    e.innerHTML = e.kaita = html;
    if (v !== undefined) [...e.querySelectorAll('[data-v]')].find((b) => b.dataset.v === v)?.focus({ preventScroll: true });
  }
  const ji = (id, v) => { const e = el(id); if (e.textContent !== v) e.textContent = v; }, deru = (id, on) => { el(id).hidden = !on; };
  const hokaBun = (l) => (l.length ? `${l.map(tsukihi).join('・')}の分も入っています。` : ''), hokaP = (id, l) => (l.length ? `<p class="note" id="hj-${id}">${hokaBun(l)}</p>` : '');
  const bunG = (id, v) => { ji(id, v); deru(id, !!v); };
  const erabu = (l, on, a) => l.map(([v, na]) => `<button type="button" class="b ${v === on ? 'sel' : ''}" aria-pressed="${v === on}" data-a="${a}" data-v="${esc(v)}">${v === on ? '✓ ' : ''}${esc(na)}</button>`).join('');

  // 差額と銀行の字。打つ画面と締めた画面で同じ物
  const saJi = (k) => (Number.isInteger(k.sa) ? `${zou(k.sa)}　${k.sa ? (k.sa > 0 ? '多い' : '足りない') : 'ぴったり'}` : '—');
  const ginJi = (k) => yen(k.gin < 0 ? -k.gin : k.gin);
  const krJi = (na, v, id) => `<div class="kg2 kr"><span>${na}</span><b${id ? ` id="hj-${id}"` : ''}>${v}</b></div>`;
  function uriJi(u, na) {
    const g = (t, v, c = '') => `<div><span>${t}</span><b class="${c}">${yen(v)}</b></div>`, k = u?.kata ?? {};
    return `<h3>${na}の売上<small>${Number.isInteger(u?.count) ? u.count + '件' : '—'}</small></h3><div class="hju">${g('合計（税込）', u?.total, 'kei')}${g('現金', k.genkin)}${g('カード', k.card)}${g('QR決済', k.qr)}${k.point ? g('ポイント', k.point) : ''}</div>`;
  }
  function tsuJi(k, hi, osu = true) { // osu＝行を押して直せる
    if (!k.gyo.length) return `<p class="mut">${osu ? 'まだ' : ''}ありません。</p>`;
    const l = KIND.flatMap((v) => k.gyo.filter((g) => g.kind === v)), g4 = (c, a, b, d, e, id) => { const t = id ? 'button' : 'div'; return `<${t} class="hjt ${c}"${id ? ` type="button" data-a="dsnao" data-id="${esc(id)}" data-v="${esc(id)}"` : ''}><b>${a}</b><span class="m">${b}</span><span class="r">${d}</span><i>${e}</i></${t}>`; };
    const hiJi = (d) => (d === hi ? '' : `<span>（${nenHi(d, hi)}）</span>`);
    return g4('h', '買った物', '店', '税率', '金額') + l.map((g) => g4('', esc(g.na) + hiJi(g.date), g.kind === 'tsukau' ? esc(g.mise ?? '') : g.kind === 'ireru' ? 'レジに足した' : 'レジから抜いた', g.kind === 'tsukau' ? (g.ritsu ? g.ritsu + '%' : '税なし') : '', yen(g.yen), osu ? g.id : '')).join('') + g4('go', '合計', '', '', yen(k.genkin.tsu));
  }

  // 「お金の動き」の窓を開く釦（定め＝docs/regi-4c4c2.md）。0件・数が出せない時は出さない
  const ugoB = (ban, kara, na) => { const g = ugokiGyo(x.S(), ban, kara), n = g.ok ? g.gyo.length : 0; return n ? btn(`${na}（${n}件）`, 'ugaku', { ban, kara: kara ?? '', na, v: 'ug' + ban }, 's') : ''; };
  function fudaJi(k, hi) {
    const f = fudaKazu(x.S(), k, hi, oboe), b = (t, a, v, c = '') => btn(t, a, { v: a + v }, 's ' + c); fuda = f.fuda; dasu = ichi; ichi = '';
    return fuda.map((v) => `<div class="note hjf"><p><b>${esc(v.atama)}</b><br>${esc(v.bun)}</p><div>${v.kata === 'niju' ? b(dasu === v.kagi ? '本当に取り消す' : '取り消す', 'hjfyame', v.kagi, 'red') + b('このまま', 'hjfiie', v.kagi) : b('はい', 'hjfhai', v.kagi) + b('いいえ', 'hjfiie', v.kagi)}</div></div>`).join('') + (f.hoka ? `<div class="note"><p>ほかに ${f.hoka} 件あります。</p></div>` : '');
  }
  // 良しも断りも下の知らせだけ。断られた後の画面は、取り消せた時と同じ形になる＝頭の字と長さで分ける
  async function fudaOsu(op, a, yoi, dame) {
    x.tomeru(800); const s = await x.run(op, a); if (s.busy) return;
    if (!s.ok && !x.yominaosu()) return;
    if (s.ok) x.toast(yoi); else x.toast(dame + (s.msg.includes('閉じて') ? 'ほかの画面で変わったので、今の数に直しました。' : s.msg), 8000);
    if (el0()) naosu();
  }
  // 今の中身と下書きを、作ってある欄へ写す。zenbu＝画面を作った直後（触った欄の字も入れる）
  function kaku(hi, zenbu) {
    const today = x.today(), K = ima = utsuKazu(x.S(), H, hi, today), k = K.ok ? K.k : null, ok = !!k?.ok, v = K.ok ? K.r.ran : {}, hiNa = hi === today ? '今日' : tsukihi(hi);
    yajirushi(hi);
    const n = (t, b = '') => `<div class="note"><p>${esc(t)}</p>${b}</div>`;
    haru('ue', (bun ? n(bun) : '') + (r.furui && H ? n(tsukihi(H.tsukutta) + 'に打ちかけた物です。', btn('初めから打つ', 'hjkesu', {}, 's')) : '') + (H && !nokoseru ? n('打ちかけを残せません。このまま締めてください。') : '') + (ok && K.r.bun ? n(K.r.bun) : '') + (ok ? fudaJi(k, hi) : ''));
    deru('hidari', ok); deru('nokori', ok); bunG('dame', ok ? '' : K.ok ? k.msg : K.msg);
    deru('karaW', K.ok && v.kara !== null); deru('motoW', K.ok && v.moto !== null);
    for (const f of RAN) { // 触っていない欄は毎回 ran の字。触った欄と、変換中の欄は触らない
      const e = el(f), s = OKANE.includes(f) ? kaneji(v[f] ?? '') : v[f] ?? '';
      if ((zenbu || H?.ji[f] === undefined) && e !== henkan && e.value !== s) e.value = s;
    }
    for (const f of ['card', 'qr']) { const e = el(f + 'Fu'), on = !!v[f + 'Fu']; e.classList.toggle('sel', on); e.setAttribute('aria-pressed', on); }
    if (!ok) return;
    haru('uri', uriJi(k.uri, hiNa));
    const hh = hokaHi(x.S(), x.S().shime.length, k); bunG('tanbun', hh.tan.length ? hokaBun(hh.tan) + '端末も合わせた合計を打ってください。' : ''); bunG('genbun', hokaBun(hh.gen));
    for (const f of ['card', 'qr']) { ji(f + 'App', yen(k.app[f])); ji(f + 'Sa', zou(k.tanSa[f])); }
    haru('tsu', tsuJi(k, hi)); haru('ugo', ugoB(x.S().shime.length, k.kara, 'お金の動き'));
    deru('sumiW', k.tori.length > 0); deru('sumiG', ['dashita', 'tashita'].includes(v.kata));
    haru('tori', k.tori.map((t) => `<p>${tsukihi(t.date)}に締めた時の${t.gin < 0 ? '、レジに足す額' : '額'} ${yen(Math.abs(t.gin))}</p>`).join(''));
    haru('kata', erabu(KATA, v.kata, 'hjkata'));
    haru('gyo', genkinGyo(k).slice(v.moto === null ? 0 : 1).map((g) => krJi(g.na, yen(g.yen))).join('')); // 開けた時のお釣りは、欄が在る時は欄が行
    ji('aru', yen(k.aru)); ji('sa', saJi(k));
    ji('ginNa', ginNa(k)); ji('gin', ginJi(k));
    haru('hito', erabu(x.S().staff.filter((s) => !s.del).map((s) => [s.id, s.name]), v.hito, 'hjhito'));
    bunG('msg', msg); el('nokori').querySelector('[data-a=hjshime]').textContent = hiNa + 'を締める';
  }
  // 締めた日。字だけ。★数は全部 shimeMiru の今の数。断られたら、数は1つも出さない★
  function shimetaGa(m) {
    const M = shimeMiru(x.S(), m.shimeBan), t = x.S().shime[m.shimeBan];
    if (!M.ok) return ichigyo({ ...m, dame: M.msg });
    const k = M.kazu, hh = hokaHi(x.S(), m.shimeBan, k), osu = modoruB(m) + (hikami(x.S(), m.shimeBan).ok ? btn('日締めの紙を印刷する', 'hjinsatsu') : '') + yameB(m), tan1 = (f, na) => `<div class="hjm"><b>${na}</b><span class="a">アプリ　<i>${yen(k.app[f])}</i></span><span class="f"><span>端末</span><b>${k.tan[f] === null ? '打っていません' : yen(k.tan[f])}</b></span><span class="s">差　<b>${zou(k.tanSa[f])}</b></span></div>`;
    const karaJi = k.kara === null ? '' : krJi('数え始めた日', (k.kara.slice(0, 4) === k.date.slice(0, 4) ? '' : +k.kara.slice(0, 4) + '年') + tsukihi(k.kara), 'kara');
    return atama(m.hi, 1) + `<div id="hj" class="hj"><div id="hj-ue">${M.kawariHi ? `<p class="note">${esc(M.kawariHi)}</p>` : ''}<section class="card hj1" id="hj-sumi"><p>${esc(m.msg)}</p><p class="mut">${tsukihi(t.iretaDate)} ${hm(t.iretaTime)}　${esc(t.hitoName)}</p>${osu ? `<div class="hjb">${osu}</div>` : ''}</section></div><div class="stack" id="hj-hidari">
<section class="card" id="hj-uri">${uriJi(k.uri, tsukihi(m.hi))}</section>
<section class="card" id="hj-tan"><h3>端末の合計</h3>${hokaP('tanbun', hh.tan)}${tan1('card', 'カード')}${tan1('qr', 'QR決済')}</section>
<section class="card"><h3>レジから使ったお金</h3><div id="hj-tsu">${tsuJi(k, m.hi, false)}</div><div id="hj-ugo" class="ugb">${ugoB(m.shimeBan, k.kara, 'お金の動き') + (t === ikita() ? ugoB(x.S().shime.length, null, '締めた後のお金の動き') : '')}</div>${t.hitoko ? `<div class="fl hjh"><span class="l">ひとこと</span><p class="hjn" id="hj-hitoko">${esc(t.hitoko)}</p></div>` : ''}</section></div>
<section class="card" id="hj-migi"><h3>レジの現金</h3>${karaJi}${genkinGyo(k).map((g) => krJi(g.na, yen(g.yen))).join('')}${hokaP('genbun', hh.gen)}${krJi('あるはずの額', yen(k.aru), 'aru')}${krJi('数えた額', yen(k.kazoe), 'kazoe')}${krJi('差額', saJi(k), 'sa')}${krJi('明日のお釣り', yen(k.asu), 'asu')}${krJi(ginNa(k), ginJi(k), 'gin')}</section></div>`;
  }
  const katachi = (m) => (m.nani === 'utsu' ? 'utsu ' + m.hi : m.shimeBan === undefined ? ichigyo(m) : shimetaGa(m));
  // 作ってある画面の字だけ替える。形が違う時は false（呼んだ所が丸ごと描く）
  function kaeru() {
    if (!el0()) return false;
    const m = miru(); if (katachi(m) !== kata) return false;
    if (m.nani === 'utsu') kaku(m.hi, false); else { yajirushi(m.hi); kamiIre(m); }
    return true;
  }
  // 日締めの紙。★画面の字が同じでも作り直す★（店の名と月の合計は、画面に出ないため）。紙が在れば真
  const kamiIre = (m) => { const h = m.shimeBan === undefined ? '' : hikamiHtml(hikami(x.S(), m.shimeBan), esc); x.kamiA4(h); return !!h; };
  const el0 = () => document.getElementById('hj');
  const yajirushi = (hi) => { if (el('mae')) tonari(x.S(), hi, H, x.today()).forEach((d, i) => { const b = el(i ? 'ato' : 'mae'); b.disabled = !d; b.dataset.d = d; }); };
  const naosu = () => { if (!kaeru()) x.draw(); };
  function utta(j) { // 人が触った物だけを下書きに足す
    const h = fureru(x.S(), H, { id: x.uid(), hi: r.ban, today: x.tokei() }, j);
    if (h) { H = h; nokosu(); } bun = msg = ''; naosu();
  }
  function input(t) {
    henkan = null; const f = t.dataset.hj, s = t.value;
    if (f === 'card' || f === 'qr') { const j = tanJi(f, s); x.kaeji(t, kaneji(j[f])); return utta(j); }
    utta({ [f]: OKANE.includes(f) ? raku(s) : s });
  }
  // 断られた欄。tan は読めない方・sumi は額、釦を選んでいなければ釦
  const me = (f) => (f === 'tan' ? el(ima.u.tan.card === 'x' ? 'card' : 'qr') : f === 'hito' ? el('hito').querySelector('button') : f === 'sumi' && el('sumiG').hidden ? el('kata').querySelector('button') : f && el(f));
  // 締めを取り消す窓（定め＝docs/regi-4c3b2.md）。★日と id は開いた時に写す★（開いている間に別のタブが取り消しても、描ける）
  const PN = {
    hjyame: () => {
      const p = x.P();
      return [tsukihi(p.hi) + 'の締めを取り消す', '<p class="note">お金を動かすのは、締め直してからにしてください。</p>' + (H ? `<p class="note">${tsukihi(H.hi)}の打ちかけは消えます。</p>` : '')
        + x.fl('取り消す人', x.sg(x.S().staff.filter((s) => !s.del).map((s) => [s.id, s.name]), p.d.hito, 'hito')), btn(p.ask2 ? '本当に取り消す' : '締めを取り消す', 'hjyameosu', {}, 'red')];
    },
  };
  async function yameru(p) {
    x.tomeru(800);
    const s = await x.run('shimeYame', { id: p.id, hitoId: p.d.hito }); if (s.busy) return;
    if (s.ok) {
      kesu(); if (x.P() === p) x.shut(); else x.draw(true);
      const { hi } = michi(x.S(), p.hi, null, x.tokei()); return x.toast('取り消しました' + (hi === p.hi ? '' : `。次に締めるのは${tsukihi(hi)}です。`));
    }
    if (x.P() !== p) { x.toast(s.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = s.msg; p.ask2 = false; if (!x.yominaosu()) return;
    x.draw(true); x.tomeru(800); if (s.f === 'hito') document.querySelector('.pn [data-f=hito]')?.focus();
  }
  const A = {
    hjyame: () => { const t = ikita(); if (!t) return x.draw(); x.open({ k: 'hjyame', id: t.id, hi: t.date, d: { hito: '' } }); x.tomeru(800); },
    hjyameosu: () => { const p = x.P(); if (p.ask2) return yameru(p); p.err = ''; p.ask2 = true; x.draw(true); x.tomeru(800); },
    hjhairu: () => { x.go('reji/shime'); x.tomeru(800); }, // レジの頭の入口。同じ所に出る「会計を直す」を2打目で押さない
    hjhi: ({ d }) => go(d), hjmodoru: () => go(H.hi), hjkesu: ({ d }) => { kesu(); go(d); },
    hjinsatsu: () => { // 印刷の前に保存を読み直す。待ちを挟まない＝iPhone は押したその場でないと印刷が開かない
      const hi = r.ban; x.tomeru(800); if (!x.yominaosu()) return;
      naosu(); const m = miru();
      if (!el0() || m.hi !== hi || !kamiIre(m)) return x.toast('日締めが変わったので、印刷していません。');
      window.print(); x.tomeru(800);
    },
    hjfu: ({ v }) => utta({ [v + 'Fu']: !ima.r.ran[v + 'Fu'] }),
    hjkata: ({ v }) => { const j = kataOsu(v); if (j.sumi === '') el('sumi').value = ''; utta(j); },
    hjhito: ({ v }) => utta({ hito: v }),
    hjfiie: ({ v }) => { x.tomeru(800); oboe.add(v.slice(6)); naosu(); },
    hjfhai: ({ v }) => { const f = fuda.find((t) => t.kagi === v.slice(6)); if (f) return fudaOsu('kaiUtsusu', { nani: f.nani, id: f.id, kai: f.saki, smn: f.smn, shimeKai: f.shimeKai }, `${f.d}の日締めへ移しました`, '移していません。'); },
    hjfyame: ({ v }) => {
      const f = fuda.find((t) => t.kagi === v.slice(7)); if (!f) return;
      if (dasu === f.kagi) return fudaOsu('tsukaiYame', { id: f.id, smn: f.smn, kai: f.shimeKai }, '取り消しました', '取り消していません。');
      x.tomeru(800); ichi = f.kagi; naosu();
    },
    hjshime: async () => {
      x.tomeru(800); // 2打目で、断られた後の新しい数を締めない
      if (henkan) input(henkan); // 変換が決まる前に押した：見えている字を渡す
      const today = x.tokei();
      if (!H) { H = fureru(x.S(), null, { id: x.uid(), hi: r.ban, today }); if (!H) return naosu(); nokosu(); }
      const id = H.id, s = await x.run('shimeru', wataseru(H, ima, today, x.now()));
      if (s.busy) return;
      if (s.ok) { kesu(); if (el0()) go(r.ban); return; }
      if (!x.yominaosu() || !el0()) return;
      msg = s.msg; const m = miru(); if (m.nani !== 'utsu' || H?.id !== id) msg = '';
      naosu(); if (msg) me(s.f)?.focus();
    },
  };
  return {
    PN, A, input, kaeru, kesu, hiraku: () => { if (henkan) input(henkan); return r.ban; }, // 窓を開く前に、変換中の字を下書きへ
    matsu: (t) => { henkan = t; },
    yomu: () => { try { H = hodoku(sessionStorage.getItem(KEY)); } catch { H = null; } },
    view: (s) => { r = s; henkan = null; const m = miru(), utteta = !!el0() && kata.startsWith('utsu '); kata = katachi(m); ueHe = utteta && m.shimeBan !== undefined; return m.nani === 'utsu' ? utsuGa(m.hi) : kata; },
    egaita: () => { if (!el0()) return; if (ueHe) { ueHe = false; scrollTo(0, 0); } // 打つ画面が締めた画面に替わった。途中を見せない
      if (kata.startsWith('utsu ')) kaku(r.ban, true); else kaeru(); },
  };
}
