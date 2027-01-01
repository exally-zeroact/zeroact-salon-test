// お客さまを探す欄（虫めがね・欄・消す）は1つの部品で、一覧・予約の窓・レジの窓の3か所がそこから出す
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
const J = new URL('../js/', import.meta.url), src = readdirSync(J).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, J), 'utf8')).join('\n');
const kazu = (s) => src.split(s).length - 1;
assert.equal(kazu('class="sb"'), 1, '欄の写しがある'); assert.equal(kazu('M16 16l4.5 4.5'), 1, '虫めがねの写しがある');
assert.equal(kazu("'qclr')"), 1, '一覧'); assert.equal(kazu("'qkesu')"), 1, '窓'); assert.equal(kazu("sagasuInp('お客さま"), 2, '予約の窓とレジの窓');
assert.equal(kazu("inp('q'"), 0, '部品を通らない探す欄がある');
assert.equal(kazu('空のままなら「名前はあとで」'), 0, '説明の字が戻っている'); assert.equal(kazu('data-v="ato">名前はあとで</button>'), 1, '名前はあとでの釦');
console.log('探す欄 ✓8');
