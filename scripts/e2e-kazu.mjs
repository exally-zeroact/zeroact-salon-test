// 分けて走らせた画面の通し（e2e.mjs の WAKE）の数を足して、床と比べる。1脚でも欠けたら赤
// 使い方: node scripts/e2e-kazu.mjs <集めた物の置き場>（中に shots-<ブラウザ>-<何番目>/kazu.txt）
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const YUKA = 10683, KIND = ['chromium', 'webkit'], WAKE = 2;
export function awaseru(yomu) { // yomu(名前)＝kazu.txt の中身。無ければ投げる
  return KIND.map((kind) => {
    let ok = 0, bad = 0; const naze = [];
    for (let i = 1; i <= WAKE; i++) {
      let s = ''; try { s = yomu(`shots-${kind}-${i}`); } catch { /* 下で赤にする */ }
      const m = /^(\w+) (\d+)\/(\d+) (\d+) (\d+)\n$/.exec(s);
      if (!m || m[1] !== kind || +m[2] !== i || +m[3] !== WAKE || !+m[4]) { naze.push(`${i}/${WAKE} の数が無い`); continue; }
      ok += +m[4]; bad += +m[5];
    }
    if (ok < YUKA) naze.push('床 ' + YUKA + ' に足りない');
    return { kind, ok, bad, naze, midori: !bad && !naze.length };
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const l = awaseru((n) => readFileSync(path.join(process.argv[2], n, 'kazu.txt'), 'utf8'));
  for (const r of l) console.log(`${r.kind} ✓${r.ok} ✗${r.bad}` + (r.naze.length ? ' ★' + r.naze.join('・') : '')); process.exit(l.every((r) => r.midori) ? 0 : 1);
}
