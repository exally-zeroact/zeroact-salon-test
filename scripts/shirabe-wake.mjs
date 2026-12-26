// 「/」への移りを 止める/切る/204 にした時、頁へ問いが返るか。アプリと、ただの頁で比べる
import http from 'node:http'; import path from 'node:path'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const root = process.cwd(), pw = createRequire(root + '/package.json')('playwright'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer(async (q, r) => { const p = q.url.split('?')[0]; try { if (p === '/tada.html') { r.setHeader('content-type', 'text/html'); return r.end('<button onclick="location.replace(\'/#home\')">x</button>'); } const f = path.join(root, p === '/' ? 'index.html' : p); r.setHeader('content-type', T[path.extname(f)] || 'text/plain'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise((r) => srv.on('listening', r)); const url = `http://localhost:${srv.address().port}/`;
const machi = (x, ms = 5000) => Promise.race([x.then((v) => 'ok ' + JSON.stringify(v), (e) => 'NG ' + e.message.split('\n')[0]), new Promise((r) => setTimeout(() => r('返らない'), ms))]);
const l = ['chromium', 'webkit'].flatMap((k) => ['tada', 'app'].flatMap((m) => ['hold', 'abort', '204'].map((h) => [k, m, h])));
const hito = async ([kind, men, how]) => {
  const b = await pw[kind].launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } }); c.setDefaultTimeout(6000); const p = await c.newPage(); p.on('crash', () => console.log('   crash'));
  if (men === 'app') { await p.goto(url + '#set/shop'); await p.locator('[data-a=rhajime]').click(); await p.locator('.renb').waitFor(); await p.waitForTimeout(900); } else await p.goto(url + 'tada.html');
  let hanasu; const tome = new Promise((r) => { hanasu = r; });
  await p.route(url, async (r) => { if (how === 'hold') { await tome; return r.continue().catch(() => {}); } return how === 'abort' ? r.abort('aborted') : r.fulfill({ status: 204 }); });
  if (men === 'app') { await p.locator('.renb [data-a=rowari]').click(); await p.waitForTimeout(900); await machi(p.locator('.pn').getByRole('button', { name: '終わる', exact: true }).click({ noWaitAfter: true })); } else await machi(p.locator('button').click({ noWaitAfter: true }));
  await p.waitForTimeout(200); console.log(kind, men, how, await machi(p.evaluate(() => document.querySelector('#zen h3')?.textContent ?? location.pathname)));
  hanasu(); await machi(b.close(), 3000);
};
await Promise.all([0, 1, 2, 3].map(async () => { while (l.length) { const v = l.shift(); console.log('=', ...v, await machi(hito(v), 20000)); } })); // 4つずつ同時
srv.close(); process.exit(0);
