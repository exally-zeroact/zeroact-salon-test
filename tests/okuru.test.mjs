// 月次の紙の渡し方のうち、画面の要らない所（定め＝docs/gekkei-b3c.md）。押す・渡すは scripts/e2e.mjs
import assert from 'node:assert/strict';
import { dasuNa, susumeru, namae as namaeShu, bun as bunShu, naiBun, kikai, kawatta, KAMI } from '../js/okuru.js';
import { mise } from './uriage-mise.mjs';
const namae = (...a) => namaeShu(...a, 'gekkei'), bun = (...a) => bunShu(...a, 'gekkei');
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
t('名前', () => {
  assert.equal(namae('サンプルサロン', '2027-03', '2027-03-17', false), '20270317_サンプルサロン_月次集計.pdf');
  assert.equal(namae('サンプルサロン', '2027-02', '2027-03-17', true), '練習_20270228_サンプルサロン_月次集計.pdf');
  assert.equal(namae(' a/b:c\n*?"<>|d. ', '2027-03', '2027-03-31', false), '20270331_a_b_c_d_月次集計.pdf');
  for (const x of ['', '  ', '..', undefined, null]) assert.equal(namae(x, '2027-03', '2027-03-31', false), '20270331_月次集計.pdf');
});
t('直した名', () => {
  const S = '20270317_サンプルサロン_月次集計', d = (x) => dasuNa(x, S);
  assert.equal(susumeru('サンプルサロン', '2027-03', '2027-03-17', false, 'gekkei'), S); assert.equal(d(S), S + '.pdf'); assert.equal(d('3月の控え'), '3月の控え.pdf');
  for (const x of ['', '   ', '..', '. .', undefined, null, '.pdf', ' .PDF ']) assert.equal(d(x), S + '.pdf', String(x));
  assert.equal(d('a/b:c'), 'a_b_c.pdf'); assert.equal(d('x.PDF'), 'x.pdf'); assert.equal(d('x.pdf '), 'x.pdf'); assert.equal(d('x.pdf.pdf'), 'x.pdf.pdf'); assert.equal(d('x.xlsx'), 'x.xlsx.pdf'); assert.equal(d('見本pdf'), '見本pdf.pdf');
  const mise = susumeru('店/', '2027-03', '2027-03-17', false, 'gekkei'); assert.equal(mise, '20270317_店_月次集計'); assert.equal(dasuNa(mise, mise), '20270317_店_月次集計.pdf');
  assert.equal(d('あ'.repeat(200)), 'あ'.repeat(78) + '.pdf'); assert.equal(d('a'.repeat(236)), 'a'.repeat(236) + '.pdf'); assert.equal(d('a'.repeat(237)), 'a'.repeat(236) + '.pdf');
  assert.equal(d('a'.repeat(233) + '😀'), 'a'.repeat(233) + '.pdf'); assert.equal(d('a'.repeat(232) + '😀'), 'a'.repeat(232) + '😀.pdf'); assert.equal(d('a'.repeat(234) + '. b'), 'a'.repeat(234) + '.pdf');
});
t('共有の字', () => { assert.equal(bun('サンプルサロン', '2027-03', false), '月次集計 2027年3月 サンプルサロン'); assert.equal(bun('', '2027-12', true), '【練習】月次集計 2027年12月'); });
t('売上報告書の名と字', () => {
  assert.equal(namaeShu('サンプルサロン', '2027-03', '2027-03-17', false, 'uriage'), '20270317_サンプルサロン_売上報告書.pdf'); assert.equal(namaeShu('サンプルサロン', '2027-02', '2027-03-17', true, 'uriage'), '練習_20270228_サンプルサロン_売上報告書.pdf'); assert.equal(namaeShu('', '2027-03', '2027-03-31', false, 'uriage'), '20270331_売上報告書.pdf');
  assert.equal(bunShu('サンプルサロン', '2027-03', false, 'uriage'), '売上報告書 2027年3月 サンプルサロン'); assert.equal(bunShu('', '2027-12', true, 'uriage'), '【練習】売上報告書 2027年12月');
  assert.equal(namaeShu('サンプルサロン', '2027-03', '2027-03-17', false, 'hyou'), '20270317_サンプルサロン_売上表.pdf'); assert.equal(bunShu('サンプルサロン', '2027-03', false, 'hyou'), '売上表 2027年3月 サンプルサロン');
  assert.equal(namaeShu('サンプルサロン', '2027-03', '2027-03-17', false, 'meisai'), '20270317_サンプルサロン_売上明細.pdf'); assert.equal(bunShu('サンプルサロン', '2027-03', false, 'meisai'), '売上明細 2027年3月 サンプルサロン');
  for (const shu of [undefined, 'x']) assert.throws(() => namaeShu('a', '2027-03', '2027-03-31', false, shu)); // 渡し忘れを黙って通さない
});
t('変わった時の字', () => {
  assert.equal(kawatta('gekkei', false), '月次集計が変わったので、この紙は出していません。もう一度「PDFで出す」を押してください。'); assert.equal(kawatta('gekkei', true), '月次集計が変わりました。保存したPDFは古い物です。もう一度「PDFで出す」を押してください。');
  assert.equal(kawatta('uriage', false), '売上報告書が変わったので、この紙は出していません。もう一度「PDFで出す」を押してください。'); assert.equal(kawatta('uriage', true), '売上報告書が変わりました。保存したPDFは古い物です。もう一度「PDFで出す」を押してください。');
});
t('種類と紙の中身が合う', () => {
  const q = mise(); q.uru('2027-03-02', 5500, 'genkin'); const ji = (shu) => { const r = KAMI[shu].kami(q.st, '2027-03', '2027-03-31', (s, size) => [...s].length * size, false); assert.ok(r.ok, r.msg); return r.mai.flat().map((o) => o.ji); };
  assert.deepEqual(Object.entries(KAMI).map(([k, v]) => [k, v.na]), [['gekkei', '月次集計'], ['uriage', '売上報告書'], ['hyou', '売上表'], ['meisai', '売上明細']]);
  assert.ok(ji('meisai').includes('売上明細') && ji('meisai').includes('お客さま') && !ji('meisai').includes('売上表') && !ji('hyou').includes('お客さま'));
  assert.ok(ji('hyou').includes('売上表') && ji('hyou').includes('3/2') && !ji('hyou').includes('月次集計') && !ji('hyou').includes('受け取りの内訳'));
  assert.ok(ji('uriage').includes('受け取りの内訳') && ji('uriage').includes('売上報告書')); assert.ok(!ji('gekkei').includes('受け取りの内訳') && !ji('gekkei').includes('売上報告書') && ji('gekkei').includes('月次集計'));
});
t('出せない字', () => { assert.equal(naiBun([]), ''); assert.equal(naiBun(['𠮷', '𠮷']), '紙に出せないか、形が変わる字があります：𠮷'); assert.equal(naiBun([...'あいうえおか']), '紙に出せないか、形が変わる字があります：あ い う え お ほか'); });
t('端末', () => { const k = (userAgent, maxTouchPoints = 0) => kikai({ userAgent, maxTouchPoints });
  assert.equal(k('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'ios'); assert.equal(k('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios'); assert.equal(k('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'pc');
  assert.equal(k('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10), 'pc'); assert.equal(k('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile'), 'hoka'); assert.equal(k('Mozilla/5.0 (Linux; Android 15; Tablet)'), 'hoka'); });
console.log(`okuru ${n}/${all}`); if (!all || n !== all) process.exitCode = 1;
