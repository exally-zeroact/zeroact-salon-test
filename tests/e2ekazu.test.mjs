// 分けた画面の通しの数の足し方（scripts/e2e-kazu.mjs）。脚が欠けた・別のブラウザの数・0本・床の下を緑にしない
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { awaseru, KIND, WAKE, YUKA } from '../scripts/e2e-kazu.mjs';
const base = { 'shots-chromium-1': 'chromium 1/2 4000 0\n', 'shots-chromium-2': `chromium 2/2 ${YUKA - 3963} 0\n`, 'shots-webkit-1': 'webkit 1/2 4000 0\n', 'shots-webkit-2': `webkit 2/2 ${YUKA - 4000} 0\n` };
const M = (o) => { const z = { ...base, ...o }; return awaseru((n) => { if (z[n] === undefined) throw new Error('無い'); return z[n]; }).map((r) => [r.ok, r.bad, r.midori]); };
assert.deepEqual(M({}), [[YUKA + 37, 0, true], [YUKA, 0, true]]);
for (const s of [undefined, '', 'chromium 2/2 9000 0\n', 'webkit 1/2 9000 0\n', 'webkit 2/3 9000 0\n', 'webkit 2/2 0 0\n', 'webkit 2/2 9000\n']) assert.equal(M({ 'shots-webkit-2': s })[1][2], false, String(s));
assert.deepEqual(M({ 'shots-webkit-2': `webkit 2/2 ${YUKA - 4001} 0\n` })[1], [YUKA - 1, 0, false]); assert.deepEqual(M({ 'shots-chromium-1': 'chromium 1/2 9000 1\n' })[0], [YUKA + 5037, 1, false]);
// CI の脚の並びが、足す側と同じか
const y = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
assert.ok(y.includes(`kind: [${KIND.join(', ')}]`) && y.includes(`wake: [${Array.from({ length: WAKE }, (_, i) => i + 1).join(', ')}]`) && y.includes(`WAKE: ${'$'}{{ matrix.wake }}/${WAKE}`), 'ci.yml の脚と合わない');
console.log('e2ekazu 緑');
