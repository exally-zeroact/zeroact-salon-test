// 月次の紙の渡し方のうち、画面の要らない所（定め＝docs/gekkei-b3c.md）。押す・渡すは scripts/e2e.mjs
import assert from 'node:assert/strict';
import { namae, bun, naiBun, kikai } from '../js/okuru.js';
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
t('名前', () => {
  assert.equal(namae('サンプルサロン', '2027-03', '2027-03-17', false), '20270317_サンプルサロン_月次集計.pdf');
  assert.equal(namae('サンプルサロン', '2027-02', '2027-03-17', true), '練習_20270228_サンプルサロン_月次集計.pdf');
  assert.equal(namae(' a/b:c\n*?"<>|d. ', '2027-03', '2027-03-31', false), '20270331_a_b_c_d_月次集計.pdf');
  for (const x of ['', '  ', '..', undefined, null]) assert.equal(namae(x, '2027-03', '2027-03-31', false), '20270331_月次集計.pdf');
});
t('共有の字', () => { assert.equal(bun('サンプルサロン', '2027-03', false), '月次集計 2027年3月 サンプルサロン'); assert.equal(bun('', '2027-12', true), '【練習】月次集計 2027年12月'); });
t('出せない字', () => { assert.equal(naiBun([]), ''); assert.equal(naiBun(['𠮷', '𠮷']), '紙に出せないか、形が変わる字があります：𠮷'); assert.equal(naiBun([...'あいうえおか']), '紙に出せないか、形が変わる字があります：あ い う え お ほか'); });
t('端末', () => { const k = (userAgent, maxTouchPoints = 0) => kikai({ userAgent, maxTouchPoints });
  assert.equal(k('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'ios'); assert.equal(k('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios'); assert.equal(k('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'pc');
  assert.equal(k('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10), 'pc'); assert.equal(k('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile'), 'hoka'); assert.equal(k('Mozilla/5.0 (Linux; Android 15; Tablet)'), 'hoka'); });
console.log(`okuru ${n}/${all}`); if (!all || n !== all) process.exitCode = 1;
