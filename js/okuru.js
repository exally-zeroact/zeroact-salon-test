// 月次集計の紙（PDF）を作って渡す（定め＝docs/gekkei-b3c.md）。読むだけ＝何も保存しない。渡し方の元＝Rakunally の js/file-out.js
// 結果は、集計の画面の中の1つの欄に出す。状態 K は画面の外に1つだけ持ち、画面か月が変わったら捨てる
import { hani } from './shukei.js';
import { gekkeiKami } from './gekkeikami.js';
import { buhinYomu, habaTsukuru } from './kamibuhin.js';
import { egaku } from './gekkeipdf.js';

// 元＝Rakunally の seikyu/lib/seikyu-name.js の sanitize
export const fairuJi = (s) => String(s ?? '').replace(/[\\/:*?"<>|]/g, '_').replace(/[\u0000-\u001F\u007F]/g, '_').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '').replace(/_{2,}/g, '_');
export const namae = (mise, m, today, renshu) => [renshu && '練習', hani(m, today)[1].replace(/-/g, ''), fairuJi(mise), '月次集計'].filter(Boolean).join('_') + '.pdf';
export const bun = (mise, m, renshu) => (renshu ? '【練習】' : '') + ['月次集計', `${+m.slice(0, 4)}年${+m.slice(5)}月`, fairuJi(mise)].filter(Boolean).join(' ');
export const naiBun = (nai) => { const l = [...new Set(nai)]; return l.length ? `紙に出せないか、形が変わる字があります：${l.slice(0, 5).join(' ')}${l.length > 5 ? ' ほか' : ''}` : ''; };
// ios＝iPhone・iPad（iPad は Mac と名乗るので、指で触れるかも見る）／pc／hoka＝Android ほか
export const kikai = (n) => { const u = String(n.userAgent ?? ''); return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && n.maxTouchPoints > 1) ? 'ios' : /Android|Mobile/i.test(u) ? 'hoka' : 'pc'; };

const KAWATTA = '月次集計が変わったので、この紙は出していません。もう一度「PDFで出す」を押してください。';
const KAWATTA_PC = '月次集計が変わりました。保存したPDFは古い物です。もう一度「PDFで出す」を押してください。';

// x＝{ S, today, renshu, ikiru, draw, hanashite, esc, btn }。hanashite＝押している指が離れるまで待つ（定め＝docs/gekkei-oshikie.md）
export function makeOkuru(x) {
  let K = null, okuri = null;
  const { esc, btn } = x;
  const tsuzuku = (k) => K === k && x.ikiru();
  const owaru = (k, o) => { if (!tsuzuku(k)) return; K = { m: k.m, ...o }; x.draw(); };
  const susumu = (n, z) => { const e = K?.j === 'tsukuru' && document.getElementById('skpdf'); if (e) e.textContent = `作っています ${Math.floor((n / z) * 100)}%`; };
  const urlDe = (f, g) => { const u = URL.createObjectURL(f); try { return g(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); } };
  const hozonSuru = (k) => urlDe(k.f, (u) => { const a = document.createElement('a'); a.href = u; a.download = k.na; document.body.append(a); a.click(); a.remove(); });
  const kyouyuu = (f) => { try { return kikai(navigator) === 'ios' && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
  const kami = (a, m) => gekkeiKami(x.S(), m, x.today(), habaTsukuru(a), x.renshu);
  // 渡す直前に、紙をもう一度計算して同じかを見る。違えば古い紙は渡さない
  const onaji = (k) => { let ok = false; try { const r = kami(k.a, k.m); ok = r.ok && JSON.stringify(r.mai) === k.moto; } catch { /* 下で断る */ } if (!ok) owaru(k, { j: 'dame', ji: k.hozon && k.pc ? KAWATTA_PC : KAWATTA }); return ok; };
  const hiraku = (k) => (K?.j === 'dekita' && x.ikiru() && onaji(k));
  return {
    // 描くたびに呼ぶ。ほかの画面・ほかの月へ移ったら、作りかけも結果も捨てる
    mawari: (v, m) => { if (K && (v !== 'shukei' || K.m !== m)) K = null; },
    kesu: () => { K = null; },
    botan: () => { const t = K?.j === 'tsukuru'; return `<button type="button" class="b skpdf" id="skpdf" data-a="skpdf"${t ? ' disabled' : ''}>${t ? '作っています' : 'PDFで出す'}</button>`; },
    ran: () => {
      if (!K || K.j === 'tsukuru') return '';
      const d = K.j === 'dekita', ji = !d ? K.ji : K.hozon ? `PDFを保存しました：${K.na}` : 'PDFができました';
      return `<section class="card skk" id="skk" role="status"><p${d ? '' : ' class="err"'}>${esc(ji)}</p>${d && K.nai ? `<p class="skw">${esc(K.nai)}</p>` : ''}${d && K.ng ? `<p class="err">${esc(K.ng)}</p>` : ''}<div class="skkb">${d && (K.pc || K.share) ? btn(K.share ? '送る・印刷する' : '開いて印刷する', 'skokuru', {}, 'k') : ''}${d && K.share && K.ng ? btn('保存する', 'skhozon') : ''}${btn('閉じる', 'skkesu')}</div></section>`;
    },
    async tsukuru(m) {
      if (K?.j === 'tsukuru') return;
      const k = K = { m, j: 'tsukuru' }; x.draw();
      try {
        const a = await buhinYomu(susumu); if (!tsuzuku(k)) return;
        const today = x.today(), mise = x.S().shop?.name, r = kami(a, m); if (!r.ok) { await x.hanashite(); return owaru(k, { j: 'dame', ji: r.msg }); }
        const { bytes, nai } = await egaku(a, r.mai); await x.hanashite(); if (!tsuzuku(k)) return;
        const na = namae(mise, m, today, x.renshu), f = typeof File === 'function' ? new File([bytes], na, { type: 'application/pdf' }) : new Blob([bytes], { type: 'application/pdf' });
        const share = kyouyuu(f); owaru(k, { j: 'dekita', a, f, na, share, hozon: !share, pc: kikai(navigator) === 'pc', nai: naiBun(nai), moto: JSON.stringify(r.mai), bun: bun(mise, m, x.renshu) });
        const d = K; if (!share) try { hozonSuru(d); } catch { owaru(d, { j: 'dame', ji: 'PDFを保存できませんでした。もう一度押してください。' }); }
      } catch (e) { await x.hanashite(); owaru(k, { j: 'dame', ji: e?.yomenai ? '紙の部品を読み込めませんでした。電波の良い所で、もう一度押してください。' : 'PDFを作れませんでした。もう一度押してください。' }); }
    },
    okuru() {
      const k = K; if ((okuri && okuri === k) || !hiraku(k)) return;
      if (!k.share) { // noopener を付けると、開けても null が返って見分けられない。開いた後で切る
        const w = urlDe(k.f, (u) => window.open(u, '_blank')); if (w) try { w.opener = null; } catch { /* 切れなくても、自分の作った PDF */ }
        k.ng = w ? '' : '窓を開けませんでした。保存したPDFを開いてください。'; return x.draw();
      }
      okuri = k; const t = setTimeout(() => { if (okuri === k) okuri = null; }, 5000); // 返事をしない端末でも、また押せる
      (async () => navigator.share({ files: [k.f], text: k.bun }))().then(() => '', (e) => (e?.name === 'AbortError' ? '' : '送れませんでした。もう一度押すか、「保存する」を押してください。'))
        .then(async (ng) => { clearTimeout(t); if (okuri === k) okuri = null; await x.hanashite(); if (tsuzuku(k) && (k.ng ?? '') !== ng) { k.ng = ng; x.draw(); } });
    },
    hozon() { const k = K; if (!hiraku(k)) return; hozonSuru(k); k.hozon = true; k.ng = ''; x.draw(); },
    tojiru() { K = null; x.draw(); },
  };
}
