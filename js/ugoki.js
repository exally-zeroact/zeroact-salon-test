// 「お金の動き」の窓。行を前の日締めへ移す・締めから外す（定め＝docs/regi-4c4c2.md）
// ★開いた時に全部写す★ 窓の中身と送る値は、窓が在る間ずっと写し（p.m）だけを使う。移してよいかを決めるのは口（js/shime.js の kaiUtsusu）
import { hm, kaneji } from './ops.js';
import { henkinModori, henkinWari } from './regi.js';
import { kaiOf, ugokiGyo } from './shime.js';
import { nenHi } from './shimeshita.js';
const KATA = [['genkin', '現金'], ['card', 'カード'], ['qr', 'QR']], NANI = { uri: '会計', hen: '返金', mod: '返金の戻り', tsukau: '使った', ireru: '足した', dasu: '抜いた' }, MACHI = 800, NANATSU = 7;
const en = (v) => (v < 0 ? '−' : '') + kaneji(String(Math.abs(v)));

// 一緒に動いたかもしれない、別の行の注意。どの締めの分かは問わない。取り消した打ち間違いとポイントは、一覧に出ないので除く
function chuiOf(st, g) {
  if (g.nani !== 'uri' && g.nani !== 'hen') return '';
  const s = st.sales.find((v) => v.id === g.id), modo = henkinModori(s), deru = (v) => v.yen && KATA.some(([k]) => k === v.h.kata);
  const na = g.nani === 'uri' ? ([...henkinWari(s), ...modo].some(deru) ? '返金' : '') : modo.some((v) => deru(v) && v.h === s.henkin[g.ban]) ? '返金の戻り' : '';
  return na && `${na}は別の行です。一緒に動いたお金なら、その行も移してください。`;
}
// 窓の写し。ban＝どの回の行か・kara＝画面に出ている数の答えの kara（null は範囲なし）・hi＝開いている日
export function madoHajime(st, ban, kara, hi) {
  const g = ugokiGyo(st, ban, kara);
  if (!g.ok) return g;
  const na = (v) => (typeof v === 'string' ? v.trim() : ''), d = (v) => nenHi(v, hi);
  const l = g.gyo.map((r) => {
    const tsu = r.nani === 'tsu', naka = tsu ? [NANI[r.kind], na(r.na), na(r.mise)] : [NANI[r.nani], na(r.na) && r.na + ' 様'];
    const toki = d(r.date) + (tsu ? (r.ireta === r.date ? '' : `（${d(r.ireta)}に入れた）`) : Number.isInteger(r.time) ? ' ' + hm(r.time) : '');
    return { nani: r.nani, id: r.id, ban: r.ban, smn: r.smn, atama: [toki, ...naka].filter(Boolean).join('　'), kane: KATA.filter(([k]) => r.pays[k]).map(([k, n]) => `${n} ${en(r.pays[k])}`).join('・'), chui: chuiOf(st, r) };
  });
  const ima = st.shime.length, saki = st.shime.flatMap((v, kai) => (v.torikeshi === undefined ? [{ kai, d: d(v.date) }] : [])).reverse();
  return { ok: true, l, saki, shimeKai: kaiOf(st.shime), ima, shime: ban < ima ? d(st.shime[ban].date) : null };
}

export function makeUgoki(x) {
  const { esc, btn } = x;
  const gyoJi = (g) => `<p>${esc(g.atama)}<br><b>${esc(g.kane)}</b></p>`;
  const PN = {
    ugoki: () => {
      const p = x.P(), m = p.m, g = m.l[p.era], soto = m.shime !== null;
      if (!g) return [m.na, `<div>${m.l.map((v, i) => `<div class="ugr">${gyoJi(v)}${soto || m.saki.length ? btn(soto ? '締めから外す' : '移す', 'ugera', { i }, 's') : ''}</div>`).join('')}</div>`, btn('閉じる', 'close', {}, 'big')];
      const chui = g.chui ? `<p class="note">${esc(g.chui)}</p>` : '', modoru = btn('一覧へ', 'ugichi', {}, 'big');
      if (soto) return [m.na, gyoJi(g) + `<p>${m.shime}の日締めから外して、まだ締めていない分へ戻します。${m.shime}の数が変わります。</p>` + chui, btn('外す', 'ugosu', { kai: m.ima }, 'k big') + modoru];
      return [m.na, gyoJi(g) + chui + `<div class="fl"><span class="l">どの日締めで数えたお金ですか。</span><div class="sg ugd" role="group" aria-label="どの日締めで数えたお金ですか。">${m.saki.slice(0, p.mise).map((v) => btn(v.d, 'ugosu', { kai: v.kai })).join('')}</div></div>${m.saki.length > p.mise ? btn('もっと前', 'ugmae', {}, 's') : ''}`, modoru];
    },
  };
  async function okuru(p, kai) {
    const { l, saki, shimeKai } = p.m, { nani, id, ban, smn } = l[p.era]; x.tomeru(MACHI);
    if (!Number.isInteger(smn) || !Array.isArray(shimeKai)) { p.err = '閉じて、開き直してください。'; return x.draw(true); }
    const r = await x.run('kaiUtsusu', { nani, id, ban, kai, smn, shimeKai }); if (r.busy) return;
    if (r.ok) { if (x.P() === p) x.shut(); else x.draw(true); const s = saki.find((v) => v.kai === kai); return x.toast(s ? `${s.d}の日締めへ移しました` : 'まだ締めていない分へ戻しました'); }
    if (x.P() !== p) { x.toast(r.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = r.msg; if (!x.yominaosu()) return;
    x.draw(true); x.tomeru(MACHI);
  }
  const hako = () => document.querySelector('.pb');
  const A = {
    ugaku: ({ ban, kara, na }) => {
      const hi = x.hiraku(), m = madoHajime(x.S(), +ban, kara || null, hi); if (!m.ok) return x.toast(m.msg);
      x.open({ k: 'ugoki', d: {}, m: { ...m, na }, era: null, mise: NANATSU, sc: 0 }); x.tomeru(MACHI);
    },
    ugera: ({ i }) => { const p = x.P(); p.era = +i; p.mise = NANATSU; p.err = ''; p.sc = hako().scrollTop; x.draw(); x.tomeru(MACHI); },
    ugichi: () => {
      const p = x.P(), i = p.era; p.era = null; p.err = ''; x.draw(); x.tomeru(MACHI);
      hako().scrollTop = p.sc; document.querySelector(`[data-a=ugera][data-i="${i}"]`)?.focus({ preventScroll: true });
    },
    ugmae: () => { x.P().mise += NANATSU; x.draw(true); x.tomeru(MACHI); },
    ugosu: ({ kai }) => okuru(x.P(), +kai),
  };
  return { PN, A };
}
