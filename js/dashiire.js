// 日締めの画面から、使った・足した・抜いたを入れる窓（定め＝docs/regi-4c2b.md）
// ★額も日もここで決めない★ 断るのは口（js/shime.js の tsukaiIre・tsukaiNaosu・tsukaiYame）。日締めの下書きは作らず、変えない
import { kaiOf, ritsuYoi, shuruiOf } from './shime.js';
const KINDS = [['tsukau', '使った'], ['ireru', '足した'], ['dasu', '抜いた']], SHURUI = [['kai', '買い出し'], ['kotsu', '交通費'], ['hoka', 'ほか']], RITSU = [['10', '10%'], ['8', '8%'], ['0', '税なし']], MACHI = 800;

export function makeDashiire(x) {
  const aku = (moto, d, smn) => x.open({ k: 'tsukai', moto, smn, id: x.uid(), kai: kaiOf(x.S().shime), d });
  const ritsu = (d) => x.sg([...RITSU, ...(ritsuYoi(1, d.date) ? [['1', '1%']] : [])], d.ritsu, 'ritsu');
  const yameJi = (p) => (p.ask2 ? '本当に取り消す' : 'この行を取り消す');
  // 窓の字 → 口に渡す物。空や読めない字は null のまま（数にすると、空の税率が 0＝税なしになる）
  const nakami = ({ kind, date, na, mise, shurui, ritsu, yen }) => ({ kind, date, na: na.trim(), mise: kind === 'tsukau' ? mise.trim() : '',
    shurui: kind === 'tsukau' ? shurui : undefined, ritsu: kind === 'tsukau' && /^(10|8|1|0)$/.test(ritsu) ? +ritsu : null, yen: /^\d+$/.test(yen) ? +yen : null });
  const PN = {
    tsukai: () => {
      const p = x.P(), d = p.d, tsukau = d.kind === 'tsukau';
      return [p.moto ? 'レジのお金を直す' : 'レジのお金を足す',
        x.seg(KINDS, d.kind, 'dskind') + (tsukau ? '' : '<p class="note">日締めの「銀行に入れる額」「レジに足す額」は、もう数えてあります。ここには打ちません。</p>')
        + x.inp('date', '日付', 'type="date"') + x.inp('na', '何のお金か', 'maxlength="30"')
        + (tsukau ? x.inp('mise', '店', 'maxlength="30"') + x.fl('種類', `<div id="ds-shurui">${x.sg(SHURUI, d.shurui, 'shurui')}</div>`) + x.fl('税率', `<div id="ds-ritsu">${ritsu(d)}</div>`) : '') + x.fl('額', x.kane('yen', '額'), 'f-yen'),
        (p.moto ? x.btn(yameJi(p), 'dsyame', {}, 'red') : '') + x.btn('保存する', 'dsosu', {}, 'k big')];
    },
  };
  // 字を打った時、窓は作り直さない（日付の欄を作り直すと、打つ所が年へ戻る）
  function utta(f) {
    const p = x.P(), y = document.querySelector('[data-a=dsyame]');
    if (y) y.textContent = yameJi(p);
    if (f === 'date' && p.d.kind === 'tsukau') document.getElementById('ds-ritsu').innerHTML = ritsu(p.d);
  }
  async function okuru(op, a, dekita) {
    const p = x.P(); x.tomeru(MACHI);
    const r = await x.run(op, { ...a, kai: p.kai, ...(p.moto && { smn: p.smn }) }); if (r.busy) return;
    if (r.ok) { if (x.P() === p) x.shut(); else x.draw(true); return x.toast(dekita); }
    if (x.P() !== p) { x.toast(r.msg); if (x.yominaosu()) x.draw(true); return; } // 保存の間に窓を閉じた
    p.err = r.msg; p.ask2 = false; if (!x.yominaosu()) return;
    x.draw(true); x.tomeru(MACHI);
    (['shurui', 'ritsu'].includes(r.f) ? document.querySelector(`#ds-${r.f} button`) : r.f && document.getElementById('f-' + r.f))?.focus();
  }
  const A = {
    dstasu: () => aku(null, { kind: 'tsukau', date: x.hiraku(), na: '', mise: '', shurui: '', ritsu: '', yen: '' }),
    dsnao: ({ id }) => {
      x.hiraku(); const r = x.S().tsukai.find((v) => v.id === id);
      aku(id, { kind: r.kind, date: r.date, na: r.na, mise: r.mise, shurui: shuruiOf(r) ?? '', ritsu: String(r.ritsu ?? ''), yen: String(r.yen) }, r.smn);
    },
    dskind: ({ v }) => { const p = x.P(); p.d.kind = v; p.err = ''; p.ask2 = false; x.draw(true); },
    dsyame: () => {
      const p = x.P(); if (p.ask2) return okuru('tsukaiYame', { id: p.moto }, '取り消しました');
      p.err = ''; p.ask2 = true; x.draw(true); x.tomeru(MACHI);
    },
    dsosu: () => {
      const p = x.P(); if (p.moto && JSON.stringify(p.d) === p.snap) return x.shut();
      return p.moto ? okuru('tsukaiNaosu', { ...nakami(p.d), id: p.id, moto: p.moto }, '直しました') : okuru('tsukaiIre', { ...nakami(p.d), id: p.id }, '入れました');
    },
  };
  return { PN, A, utta };
}
