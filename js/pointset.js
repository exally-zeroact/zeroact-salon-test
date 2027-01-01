// ポイントの入金の設定の札と窓（定め＝docs/uriage-h3b2.md）。保存の断りと確かめは nyukin.js の savePoint
import { pointYomu } from './nyukin.js';
const MISE = 'お店が付けたポイント', NA = [['mise', MISE], ['ato', '後で入金がある（ホットペッパー等）']];
const hi = (d, today) => (d.slice(0, 4) === today.slice(0, 4) ? '' : d.slice(0, 4) + '/') + +d.slice(5, 7) + '/' + +d.slice(8); // 今日と違う年だけ年を付ける
const ima = (p) => (p.ato.at(-1)?.[1] ? 'ato' : 'mise');

export function makePointset(x) { // x＝窓の部品（fl・sg・erabu・inp・btn）と shimebi（締め日の12通り）
  return {
    fuda(st, today) {
      const p = pointYomu(st), k = p && ima(p), saigo = p?.ato.at(-1)?.[0];
      const gyo = p && [['ポイントで払った分', NA.find(([v]) => v === k)[1]], ...(saigo ? [['始まり', hi(saigo, today) + ' の売上から']] : []), ...(k === 'ato' ? [['締め日', x.shimebi.find(([v]) => v === p.kime)[1]]] : [])];
      return `<section class="card" id="pointset"><h3>ポイントの入金</h3>${p ? `${gyo.map(([na, v]) => `<div class="row rs"><span class="mut">${na}</span><span>${v}</span></div>`).join('')}<p style="margin-top:12px">${x.btn('直す', 'pointset')}</p>` : '<p class="err">ポイントの設定を読めません。</p>'}</section>`;
    },
    // 窓を開く時の P。moto＝今の設定（選び直した時に日を戻す）・mita＝開いた時の設定の写し。どちらも打つ物（d）の外に置く
    hajime(st, today) {
      const p = pointYomu(st); if (!p) return null;
      const moto = { kata: ima(p), kara: p.ato.at(-1)?.[0] ?? today };
      return { k: 'pointset', moto, mita: st.pointNyukin === undefined ? null : structuredClone(st.pointNyukin), mitome: [], d: { ...moto, kime: p.kime ?? '' } };
    },
    // 選び替えた時の日。同じ方をもう一度押した時は変えない
    hiKae: (P, v, today) => (v === P.d.kata ? P.d.kara : v === P.moto.kata ? P.moto.kara : today),
    mado: (P) => ['ポイントの入金', x.fl('ポイントで払った分', x.sg(NA, P.d.kata, 'kata', 't')) + (P.d.kata === 'ato' ? x.erabu('kime', '締め日', x.shimebi) : '') + x.inp('kara', 'いつの売上から', 'type="date" required'),
      (P.mitome?.length ? P.mitome.map((v) => `<p class="err" role="alert">${v}</p>`).join('') : '') + x.btn(P.mitome?.length ? 'それでも保存する' : '保存する', 'save', {}, 'k big')],
    okuru: (P) => ({ ato: P.d.kata === 'ato', kime: P.d.kime, kara: P.d.kara, mita: P.mita, mitometa: P.mitome ?? [] }),
    shirase: (kata, hajime, today) => (hajime ? hi(hajime, today) + ' の売上から、' : '') + (kata === 'ato' ? '後で入金があるポイントです' : MISE + 'です'),
  };
}
