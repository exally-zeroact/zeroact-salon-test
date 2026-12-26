// 借り物（lib/ に置いた他人の作った物）が、決めた物のままか・免状が揃っているか（docs/gekkei-b3b0.md）
// id は中身の byte から計算する（git の blob の id）。値は手で書いた物＝元の repo の git と npm の配り物から取った
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const lib = new URL('../lib/', import.meta.url), R = (f) => readFileSync(new URL(f, lib));
let n = 0, all = 0; const t = (name, f) => { all++; try { f(); n++; } catch (e) { console.log('✗ ' + name + '\n' + e.stack); process.exitCode = 1; } };
const ID = {
  'RkKami-Regular.ttf': ['9cff399a00770fe6', 3686980],
  'RkKami-Bold.ttf': ['ac96414ba8ec1a3d', 3680724],
  'pdf-lib.min.js': ['edb12c72cdaa11b6', 525099],
  'fontkit.umd.min.js': ['6edced8276717448', 758440],
  'font-slim.js': ['96851aa3fbcb62d3', 14000],
};
for (const [f, [id, len]] of Object.entries(ID)) t(f + ' は決めた中身のまま', () => {
  const b = R(f);
  assert.equal(b.length, len);
  assert.equal(createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex').slice(0, 16), id);
});
t('lib/ に在るのは この5つと免状だけ（足したら免状も見直す）', () => assert.deepEqual(readdirSync(lib).sort(), [...Object.keys(ID), 'LICENSES-karimono.txt'].sort()));
const men = R('LICENSES-karimono.txt').toString('utf8');
// 本文と名前（手で並べる）
const JI = ['SIL OPEN FONT LICENSE Version 1.1', 'Copyright 2014-2021 Adobe', 'BIZ UDGothic Project Authors', 'morisawa-biz-ud-mincho', 'morisawa-biz-ud-gothic', 'Devon Govett', 'Andrew Dillon', 'Google Inc.', 'Feross Aboukhadijeh',
  'Copyright 2012 Mozilla Foundation', 'Copyright 1996-2003 Glyph & Cog, LLC', 'Copyright 2015-2018 Christopher Brown', 'https://github.com/foliojs/pdfkit', 'Copyright (c) 2014 Devon Govett', 'HarfBuzz is licensed under the so-called "Old MIT" license', 'Behdad Esfahbod', 'Mathias Bynens', 'RollupJS Plugin Contributors',
  'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION'];
for (const j of JI) t('免状に ' + j, () => assert.ok(men.includes(j)));
const NA = `
pdf-lib@1.17.1 @pdf-lib/fontkit@1.1.1 @pdf-lib/standard-fonts@1.0.0 @pdf-lib/upng@1.0.1 tslib@1.11.1 pako@1.0.10 pako@1.0.11 pako@0.2.9
@pdf-lib/brotli@0.0.0 @pdf-lib/restructure@0.0.1 @pdf-lib/unicode-properties@0.0.1 base64-arraybuffer@0.1.5 base64-js@1.3.0 base64-js@1.3.1
unicode-trie@0.3.1 tiny-inflate@1.0.2 tiny-inflate@1.0.3 clone@1.0.4 codepoints@1.3.0 deep-equal@1.1.1 is-arguments@1.0.4 is-date-object@1.0.2
is-regex@1.0.5 has@1.0.3 function-bind@1.1.1 object-is@1.1.2 define-properties@1.1.3 object-keys@1.1.1 es-abstract@1.17.5 es-to-primitive@1.2.1
is-callable@1.1.5 is-symbol@1.0.3 has-symbols@1.0.1 object-inspect@1.7.0 object.assign@4.1.0 regexp.prototype.flags@1.3.0 dfa@1.2.0 iconv-lite@0.4.24
safer-buffer@2.1.2 buffer@5.6.0 ieee754@1.1.13 buffer-es6@4.9.3 process-es6@0.11.6 rollup-plugin-node-builtins@2.1.2 readable-stream@2.3.6
string_decoder@1.1.1 inherits@2.0.4 regenerator-runtime@0.13.5 @babel/helpers@7.9.6`.trim().split(/\s+/);
t('部品の名は 49', () => assert.equal(new Set(NA).size, 49));
for (const p of NA) t('免状に ' + p, () => assert.ok(men.includes('- ' + p + ' (')));
t('別の repo の置き場の名（vendor/）が残っていない', () => assert.ok(!men.includes('vendor/')));
console.log(`${n}/${all}`);
