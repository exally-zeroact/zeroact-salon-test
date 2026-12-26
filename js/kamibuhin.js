// 月次の紙（PDF）の下ごしらえ：借りた部品の読み込み・紙に出せる字への直し・字の幅。描くのは gekkeipdf.js。定め＝docs/gekkei-b3b1.md
// 部品の長さは決まっている（違えば読めなかった事にする＝Wi-Fi の入口の頁が 200 で返す物を部品と取り違えない）
const BUHIN = [['pdf-lib.min.js', 525099, 'PDFLib'], ['fontkit.umd.min.js', 758440, 'fontkit'], ['font-slim.js', 14000, 'FontSlim'], ['RkKami-Regular.ttf', 3686980], ['RkKami-Bold.ttf', 3680724]];
const ZENBU = BUHIN.reduce((n, b) => n + b[1], 0), MACHI = 30000; // 1バイトも来ないまま待つ長さ（合計の時間では切らない＝遅い回線でも最後まで落とす）
const aru = new Map(); // 落とし終えた物（途中で切れても、次は続きから）
let ima = null;
const yomenai = (e) => Object.assign(new Error('紙の部品が読めません：' + (e?.message ?? e)), { yomenai: true });

async function toru(na, nagasa, susunda) {
  const ctl = new AbortController(); let t; const matsu = () => { clearTimeout(t); t = setTimeout(() => ctl.abort(), MACHI); };
  try {
    matsu();
    const r = await fetch(new URL('../lib/' + na, import.meta.url).href, { signal: ctl.signal });
    if (!r.ok) throw new Error(na + ' ' + r.status);
    const out = new Uint8Array(nagasa), yomi = r.body.getReader(); let n = 0;
    for (;;) {
      const { done, value } = await yomi.read(); if (done) break;
      if (value.length) matsu();
      if (n + value.length > nagasa) throw new Error(na + ' の長さが違う');
      out.set(value, n); n += value.length; susunda(n);
    }
    if (n !== nagasa) throw new Error(na + ' の長さが違う');
    return out;
  } finally { clearTimeout(t); ctl.abort(); }
}
const hashiru = (na, bytes, g) => new Promise((ok, ng) => {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' })), s = document.createElement('script');
  const owari = () => { URL.revokeObjectURL(url); s.remove(); if (window[g]) ok(); else ng(new Error(na + ' が動かない')); };
  s.onload = s.onerror = owari; s.src = url; document.head.append(s);
});

// 押した時だけ読む。読んでいる間の2度目は同じ物を待つ。susumu(落ちたバイト, 全部)＝進みの知らせ
export function buhinYomu(susumu = () => {}) {
  ima ??= (async () => {
    let sumi = 0;
    for (const [na, nagasa] of BUHIN) { if (!aru.has(na)) aru.set(na, await toru(na, nagasa, (n) => susumu(sumi + n, ZENBU))); sumi += nagasa; susumu(sumi, ZENBU); }
    for (const [na, , g] of BUHIN) if (g && !window[g]) try { await hashiru(na, aru.get(na), g); } catch (e) { aru.delete(na); throw e; }
    const { PDFLib, fontkit, FontSlim } = window, r = aru.get('RkKami-Regular.ttf'), b = aru.get('RkKami-Bold.ttf');
    try { return { PDFLib, fontkit, FontSlim, r, b, fk: { r: fontkit.create(r.slice()), b: fontkit.create(b.slice()) } }; } catch (e) { aru.delete('RkKami-Regular.ttf'); aru.delete('RkKami-Bold.ttf'); throw e; }
  })().catch((e) => { ima = null; throw yomenai(e); });
  return ima;
}

const jitai = (a, futo) => (futo ? a.fk.b : a.fk.r), KASANE = /^[\u0300-\u036F\u3099\u309A]$/, KATACHI = /^[\uFE00-\uFE0D\u{E0100}-\u{E01EF}]$/u, KIERU = /^[\p{Cc}\p{Default_Ignorable_Code_Point}]$/u;
// 紙に描ける字へ直す。nai＝元のままでは出せなかった字（客に知らせる。黙って変えない）
export function naosu(s, a, futo) {
  if (typeof s !== 'string') throw new Error('字でない物が渡っている');
  const kumi = [], f = jitai(a, futo); // 1組＝字と、それに重なる印。moto＝元の字
  for (let c of s.replace(/[\uFE0E\uFE0F]/g, '')) {
    const mae = kumi.at(-1);
    if (KATACHI.test(c)) { if (mae && mae.ji !== ' ') { mae.moto += c; mae.kae = true; } continue; }
    if (/[\t\n\r\u2028\u2029]/.test(c)) c = ' ';
    if (KIERU.test(c)) continue; // 見えない字。U+00AD は「-」と形を分け合うので、残すと後の「-」が全部消える
    if (mae && KASANE.test(c)) { mae.ji += c; mae.moto += c; mae.kasane = true; } else kumi.push({ ji: c, moto: c });
  }
  const nai = new Set(); let ji = '';
  for (const k of kumi) {
    if (k.kae) nai.add(k.moto);
    for (const c of k.kasane ? k.ji.normalize('NFC') : k.ji) if (f.hasGlyphForCodePoint(c.codePointAt(0))) ji += c; else { ji += '〓'; nai.add(k.moto); } // 重なる印が付いた組だけ1字にまとめる（全部に当てると旧字体が別の字になる）
  }
  return s !== '' && ji === '' ? { ji: '〓', nai: ['見えない字'] } : { ji, nai: [...nai] };
}

// gekkeiKami に渡す haba(字, 大きさ, 太字か)。描く時と同じ直しをしてから測る
export function habaTsukuru(a) {
  const oboe = [new Map(), new Map()];
  return (s, size, futo) => {
    const m = oboe[+!!futo], f = jitai(a, futo); let w = 0;
    for (const c of naosu(s, a, futo).ji) { if (!m.has(c)) m.set(c, f.glyphForCodePoint(c.codePointAt(0)).advanceWidth); w += m.get(c); }
    return (w / 1000) * size;
  };
}
