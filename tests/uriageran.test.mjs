// 売上報告書の数を、乱数の300の店で確かめる（手計算は uriagehoukoku.test.mjs）
import assert from 'node:assert/strict';
import { uriageKami, genkinKami } from '../js/uriagehoukoku.js';
import { ransu } from './uriage-ransu.mjs';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
t('乱数の300組で、門（差額＝締めの差額の和）と翌月の月初めが必ず合う', () => {
  const mita = { hyou: 0, sa: 0, tsugi: 0 };
  for (let i = 0; i < 300; i++) {
    const { st, today } = ransu(1000 + i * 7919); let mae = null;
    for (const m of ['2027-02', '2027-03', '2027-04', '2027-05'].filter((v) => v <= today.slice(0, 7))) {
      const u = uriageKami(st, m, today); assert.ok(u.ok, `${i} ${m} ${u.naze}`);
      const r = genkinKami(st, m, today); assert.ok(r.ok, `${i} ${m} ${r.naze}`);
      const g = r.genkin; if (!g) continue;
      mita.hyou++; if (g.sa !== null) mita.sa++;
      const sn = st.shime.filter((x) => !x.torikeshi && x.date.startsWith(m)).at(-1);
      if (mae !== null) { mita.tsugi++; assert.equal(g.moto, mae); assert.equal(g.kazoeHajime, null); }
      mae = sn.asu; if (g.nokotta !== null) assert.equal(g.nokotta, sn.asu);
    }
  }
  assert.ok(mita.hyou > 300 && mita.sa > 100 && mita.tsugi > 100, JSON.stringify(mita));
});
console.log(`売上報告書の乱数 ${n}/${all}`);
if (!all) process.exitCode = 1;
