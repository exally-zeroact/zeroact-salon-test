// ★名札（js/supa-config.js）の見張り★（zeroact-kanri-test の namefuda を、倉庫がまだ無い形に直した）
//  ① 名札は test か prod だけ
//  ② 倉庫の名前（ref）はどこにも無い＝作る順番の3で倉庫をつなぐ時に、名札と倉庫の突き合わせを足す（足さずに書けば赤）
//  ③ 名札の線と git の origin の名前が合っているか。origin が無い時は未測定（exit 3）＝緑と呼ばない
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LINE } from '../js/supa-config.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.ok(LINE === 'test' || LINE === 'prod', '名札は test か prod：' + LINE);
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
assert.ok(files.length >= 10, 'ファイルが少なすぎる：' + files.length);
const naka = files.filter((f) => /\.(m?js|html|css|json|md|yml)$/.test(f) && /\b[a-z0-9]{20}\.supabase\.co\b/.test(readFileSync(path.join(root, f), 'utf8')));
assert.deepEqual(naka, [], '倉庫の名前が書いてある（突き合わせの試験を先に足す）：' + naka.join(', '));
let origin = '';
try { origin = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* 下で未測定にする */ }
if (!origin) { console.log('namefuda ①② 緑／③ ★未測定★（origin がまだ無い）'); process.exit(3); }
const repo = origin.replace(/\.git$/, '').split('/').pop();
assert.equal(LINE, /-test$/.test(repo) ? 'test' : 'prod', 'origin ' + repo + ' なのに名札が ' + LINE);
console.log('namefuda 緑（' + repo + ' ＝ ' + LINE + '）');
