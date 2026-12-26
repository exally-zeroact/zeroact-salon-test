// 月次集計の日ごとの棒（定め＝docs/gekkei-a3.md・絵7）。額は tsukiMatome の hi だけを使う。形は画面の幅を測らず、CSS の container query で切り替える
import { addDays, dow } from './ops.js';

const W = '日月火水木金土', HABA = { '−': 12, 休: 12 }; // 12px の字の幅の見積もり。数字は7
const fu = (n, j) => (n < 0 && j !== '0' ? '−' : '') + j;
// hi＝日ごとの {yen,count}・a〜z＝出す日・yasumi(日)＝全員休みか。tsuki＝月ごとの棒（定め＝docs/gekkei-c2.md）。a〜z は同じ年・d は「2027-03」の7字・休は無い
export function hibou(hi, a, z, yasumi, tsuki = false) {
  const l = [], ireru = (d, g) => { const on = !!g && (g.yen !== 0 || g.count > 0); l.push({ d, on, yen: on ? g.yen : 0 }); };
  if (tsuki) { yasumi = () => false; for (let i = +a.slice(5, 7); i <= +z.slice(5, 7); i++) { const m = a.slice(0, 5) + String(i).padStart(2, '0'), g = { yen: 0, count: 0 }; for (const [d, v] of Object.entries(hi)) if (d.startsWith(m)) { g.yen += v.yen; g.count += v.count; } ireru(m, g); } }
  else for (let d = a; d <= z; d = addDays(d, 1)) ireru(d, hi[d]);
  if (!l.some((x) => x.on)) return { kara: true };
  const ue = Math.max(...l.map((x) => x.yen)), en = Math.max(...l.map((x) => Math.abs(x.yen))) < 1000, ichi = ue > 0 ? l.findIndex((x) => x.yen === ue) : -1;
  const hi_ = l.map((x, i) => ({ d: x.d, ji: x.on ? fu(x.yen, String(en ? Math.abs(x.yen) : Math.round(Math.abs(x.yen) / 1000))) : yasumi(x.d) ? '休' : '0', yasumi: !x.on && yasumi(x.d), bou: x.yen > 0 ? (x.yen / ue) * 100 : 0, koi: i === ichi }));
  const iru = Math.max(14, ...hi_.map((x) => [...x.ji].reduce((n, c) => n + (HABA[c] ?? 7), 0))) + 2, sakai = Math.max(600, Math.ceil((iru * l.length) / 50) * 50);
  return { kara: false, tani: en ? '円' : '千円', hi: hi_, sakai: sakai > 1100 ? 0 : sakai, ue: ichi < 0 ? null : { d: l[ichi].d, yen: ue }, mai: l.filter((x) => x.yen < 0).map((x) => ({ d: x.d, yen: x.yen })) };
}
export function hibouFuda(r, yen, tsuki = false) {
  const hi = tsuki ? '月' : '日', ban = (d) => +d.slice(tsuki ? 5 : 8);
  if (r.kara) return `<section class="card hb"><h3>${hi}ごとの売上</h3><p class="mut">この${tsuki ? '年' : '月'}の会計はまだありません</p></section>`;
  const kumi = (x) => `<span class="nb">${ban(x.d)}${hi} ${yen(x.yen)}</span>`;
  return `<section class="card hb hb${r.sakai}"><h3>${hi}ごとの売上<small class="hbh">単位 ${r.tani}</small></h3><div class="hbl" aria-hidden="true">${r.hi.map((x) => { const n = ban(x.d); return `<div class="hbd"><div class="hbt"><span class="hbj hbh${x.yasumi ? ' mut' : ''}">${x.ji}</span>${x.bou ? `<i class="${x.koi ? 'k' : ''}" style="height:${x.bou}%"></i>` : ''}</div><span class="hbn${tsuki || n === 1 || n % 5 === 0 ? '' : ' hbh'}">${n}</span><span class="hbw hbh mut">${tsuki ? '月' : W[dow(x.d)]}</span></div>`; }).join('')}</div>
${r.ue ? `<p class="mut">一番高い${hi} ${kumi(r.ue)}</p>` : ''}${r.mai.length ? `<p class="mut">売上より返金が多い${hi} ${r.mai.map(kumi).join('・<wbr>')}</p>` : ''}</section>`;
}
