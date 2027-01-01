// 月次集計・売上報告書・売上表の紙（PDF）を選んで、作って渡す（定め＝docs/gekkei-b3c.md・選ぶ所は docs/uriage-h2b.md）。読むだけ＝何も保存しない。渡し方の元＝Rakunally の js/file-out.js
// 結果は、集計の画面の中の1つの欄に出す。状態 K は画面の外に1つだけ持ち、画面か月が変わったら捨てる
import { hani } from './shukei.js';
import { gekkeiKami } from './gekkeikami.js';
import { uriageHoukoku } from './uriagekami.js';
import { uriageHyou } from './uriagehyou.js';
import { uriageMeisai } from './uriagemeisai.js';
import { buhinYomu, habaTsukuru } from './kamibuhin.js';
import { egaku } from './gekkeipdf.js';

// 紙の種類。名と計算はここだけに置く
export const KAMI = { gekkei: { na: '月次集計', kami: gekkeiKami }, uriage: { na: '売上報告書', kami: uriageHoukoku }, hyou: { na: '売上表', kami: uriageHyou }, meisai: { na: '売上明細', kami: uriageMeisai } };
// 元＝Rakunally の seikyu/lib/seikyu-name.js の sanitize
export const fairuJi = (s) => String(s ?? '').replace(/[\\/:*?"<>|]/g, '_').replace(/[\u0000-\u001F\u007F]/g, '_').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '').replace(/_{2,}/g, '_');
export const namae = (mise, m, today, renshu, shu) => [renshu && '練習', hani(m, today)[1].replace(/-/g, ''), fairuJi(mise), KAMI[shu].na].filter(Boolean).join('_') + '.pdf';
// 名前の欄（定め＝docs/namae-ran.md）。susumeru＝欄に初めから入れておく名／dasuNa＝欄の字から、本当に渡す名を作る。どちらも .pdf の前まで同じ整え方をする
export const susumeru = (...a) => fairuJi(namae(...a).replace(/\.pdf$/, ''));
const NAGASA = 240 - 4; // 端末のファイル名の上限は255バイト。「.pdf」の4つを先に引く
export const dasuNa = (utta, susume) => {
  let n = 0, na = ''; for (const c of fairuJi(String(utta ?? '').replace(/\.pdf\s*$/i, '')) || susume) { n += new TextEncoder().encode(c).length; if (n > NAGASA) break; na += c; }
  return fairuJi(na) + '.pdf';
};
export const bun = (mise, m, renshu, shu) => (renshu ? '【練習】' : '') + [KAMI[shu].na, `${+m.slice(0, 4)}年${+m.slice(5)}月`, fairuJi(mise)].filter(Boolean).join(' ');
export const naiBun = (nai) => { const l = [...new Set(nai)]; return l.length ? `紙に出せないか、形が変わる字があります：${l.slice(0, 5).join(' ')}${l.length > 5 ? ' ほか' : ''}` : ''; };
// ios＝iPhone・iPad（iPad は Mac と名乗るので、指で触れるかも見る）／pc／hoka＝Android ほか
export const kikai = (n) => { const u = String(n.userAgent ?? ''); return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && n.maxTouchPoints > 1) ? 'ios' : /Android|Mobile/i.test(u) ? 'hoka' : 'pc'; };

const MATA = 'もう一度「PDFで出す」を押してください。';
// hozon＝もう保存した紙が在るか
export const kawatta = (shu, hozon) => KAMI[shu].na + (hozon ? 'が変わりました。保存したPDFは古い物です。' : 'が変わったので、この紙は出していません。') + MATA;

// x＝{ S, today, renshu, ikiru, draw, hanashite, henkan, esc, btn }。hanashite＝押している指が離れるまで待つ（定め＝docs/gekkei-oshikie.md）。henkan＝名前の欄の、かなの変換が終わるまで待つ
export function makeOkuru(x) {
  let K = null, okuri = null;
  const { esc, btn } = x;
  const tsuzuku = (k) => K === k && x.ikiru();
  const owaru = (k, o) => { if (!tsuzuku(k)) return; K = { m: k.m, shu: k.shu, ...o }; x.draw(); };
  const susumu = (n, z) => { const e = K?.j === 'tsukuru' && document.getElementById('skpdf'); if (e) e.textContent = `作っています ${Math.floor((n / z) * 100)}%`; };
  const urlDe = (f, g) => { const u = URL.createObjectURL(f); try { return g(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); } };
  const hozonSuru = (f, na) => urlDe(f, (u) => { const a = document.createElement('a'); a.href = u; a.download = na; document.body.append(a); try { a.click(); } finally { a.remove(); } });
  const kyouyuu = (f) => { try { return kikai(navigator) === 'ios' && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
  const kami = (a, { shu, m }) => KAMI[shu].kami(x.S(), m, x.today(), habaTsukuru(a), x.renshu);
  // 渡す直前に、紙をもう一度計算して同じかを見る。違えば古い紙は渡さない
  const onaji = (k) => { let ok = false; try { const r = kami(k.a, k); ok = r.ok && JSON.stringify(r.mai) === k.moto; } catch { /* 下で断る */ } if (!ok) owaru(k, { j: 'dame', ji: kawatta(k.shu, !!k.hozonNa) }); return ok; };
  const hiraku = (k) => (K?.j === 'dekita' && x.ikiru() && onaji(k));
  return {
    // 描くたびに呼ぶ。ほかの画面・ほかの月へ移ったら、作りかけも結果も捨てる
    mawari: (v, m) => { if (K && (v !== 'shukei' || K.m !== m)) K = null; },
    kesu: () => { K = null; },
    nashi: () => { if (K?.j === 'erabu') K = null; }, // 集計が数を出せない間は選べない。直っても、押していない欄を戻さない
    botan: () => { const t = K?.j === 'tsukuru'; return `<button type="button" class="b skpdf" id="skpdf" data-a="skpdf"${t ? ' disabled' : ''}>${t ? '作っています' : 'PDFで出す'}</button>`; },
    ran: () => {
      if (!K || K.j === 'tsukuru') return '';
      if (K.j === 'erabu') return `<section class="card skk" id="skk"><div class="skkb">${Object.entries(KAMI).map(([v, { na }]) => btn(na, 'sktsukuru', { v })).join('')}${btn('閉じる', 'skkesu')}</div></section>`;
      const d = K.j === 'dekita', ji = !d ? K.ji : K.hozon ? `PDFを保存しました：${K.hozonNa}` : 'PDFができました';
      return `<section class="card skk" id="skk" role="status"><p${d ? '' : ' class="err"'}>${esc(ji)}</p>${d && K.nai ? `<p class="skw">${esc(K.nai)}</p>` : ''}${d ? `<div class="skna"><label for="skna">ファイルの名前</label><span><input class="ip" id="skna" value="${esc(K.utta)}" autocomplete="off" autocapitalize="off" spellcheck="false">.pdf</span></div>` : ''}${d && K.ng ? `<p class="err">${esc(K.ng)}</p>` : ''}<div class="skkb">${d ? (K.share ? btn('送る・印刷する', 'skokuru', {}, 'k') + (K.shippai ? btn('保存する', 'skhozon') : '') : btn('保存する', 'skhozon', {}, 'k') + (K.pc && K.hozonNa ? btn('開いて印刷する', 'skokuru') : '')) : ''}${btn('閉じる', 'skkesu')}</div></section>`;
    },
    erabu(m) { if (K?.j === 'tsukuru') return; K = { m, j: 'erabu' }; x.draw(); },
    async tsukuru(shu) {
      if (K?.j !== 'erabu' || !Object.hasOwn(KAMI, shu)) return;
      const { m } = K, k = K = { m, shu, j: 'tsukuru' }; x.draw();
      try {
        const a = await buhinYomu(susumu); if (!tsuzuku(k)) return;
        const today = x.today(), mise = x.S().shop?.name, r = kami(a, k); if (!r.ok) { await x.hanashite(); return owaru(k, { j: 'dame', ji: r.msg }); }
        const { bytes, nai } = await egaku(a, r.mai, KAMI[shu].na); await x.hanashite(); if (!tsuzuku(k)) return;
        const susume = susumeru(mise, m, today, x.renshu, shu), f = typeof File === 'function' ? new File([bytes], dasuNa(susume, susume), { type: 'application/pdf' }) : new Blob([bytes], { type: 'application/pdf' });
        owaru(k, { j: 'dekita', a, f, susume, utta: susume, share: kyouyuu(f), shippai: false, hozon: false, hozonNa: '', pc: kikai(navigator) === 'pc', nai: naiBun(nai), moto: JSON.stringify(r.mai), bun: bun(mise, m, x.renshu, shu) });
      } catch (e) { await x.hanashite(); owaru(k, { j: 'dame', ji: (e?.yomenai ? '紙の部品を読み込めませんでした。電波の良い所で、' : 'PDFを作れませんでした。') + MATA }); }
    },
    utsu(v) { if (K?.j === 'dekita') K.utta = v; },
    okuru() {
      const k = K; if ((okuri && okuri === k) || !hiraku(k)) return;
      if (!k.share) { if (!k.hozonNa) return; // 名の付いた物が手元に在ってから開く
        // noopener を付けると、開けても null が返って見分けられない。開いた後で切る
        const w = urlDe(k.f, (u) => window.open(u, '_blank')); if (w) try { w.opener = null; } catch { /* 切れなくても、自分の作った PDF */ }
        k.ng = w ? '' : '窓を開けませんでした。保存したPDFを開いてください。'; return x.draw();
      }
      okuri = k; const t = setTimeout(() => { if (okuri === k) okuri = null; }, 5000); // 返事をしない端末でも、また押せる
      (async () => navigator.share({ files: [new File([k.f], dasuNa(k.utta, k.susume), { type: k.f.type })], text: k.bun }))().then(() => '', (e) => (e?.name === 'AbortError' ? '' : '送れませんでした。もう一度押すか、「保存する」を押してください。'))
        .then(async (ng) => { clearTimeout(t); if (okuri === k) okuri = null; await x.hanashite(); await x.henkan(); if (tsuzuku(k) && (k.ng ?? '') !== ng) { k.ng = ng; if (ng) k.shippai = true; x.draw(); } });
    },
    hozon() {
      const k = K; if (K?.j !== 'dekita') return; const na = dasuNa(k.utta, k.susume);
      if (k.hozon && na === k.hozonNa && performance.now() - k.itsu < 800) return; // 2度押しで同じ物を2つ作らない
      if (!hiraku(k)) return;
      try { hozonSuru(k.f, na); Object.assign(k, { hozon: true, hozonNa: na, itsu: performance.now(), ng: '' }); } catch { k.hozon = false; k.ng = 'PDFを保存できませんでした。もう一度「保存する」を押してください。'; }
      x.draw();
    },
    tojiru() { K = null; x.draw(); },
  };
}
