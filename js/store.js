// 中身の置き場。今はこの端末のブラウザの中だけ（触れるテスト版）。倉庫につなぐ時はここだけを替える。
import { apply } from './ops.js';
import { sample } from './sample.js';
const KEY = 'salon-touch-1';
// 会計の練習（定め＝docs/kaiten-c.md）。道が / か /index.html の頁だけが本物。練習の中身はそのタブの sessionStorage にだけ置く
const RKEY = 'salon-renshu-1', SHITA = ['salon-kaikei', 'salon-shime'];
export const RENSHU = typeof location !== 'undefined' && !/(^|\/)(index\.html)?$/.test(location.pathname);
export const kagi = (k) => (RENSHU ? k + '-renshu' : k); // 途中の会計・日締めの下書きの鍵
let hanareta = false, hi = '', ji = ''; // 頁を離れた印／始めた日／練習の中身
export const hanareru = () => { hanareta = true; };
export const hanare = () => hanareta;
const SETTEI = ['saveMenu', 'delMenu', 'saveStaff', 'delStaff', 'setShift', 'saveShop', 'saveResi', 'saveTsuri', 'saveNyukin', 'savePointNyukin', 'owaruJunbi'];
const okyaku = () => [['一子', 'いちこ'], ['二子', 'にこ'], ['三子', 'さんこ']].map(([n, y], i) => ({ id: 'ren' + i, name: '練習 ' + n, yomi: 'れんしゅう ' + y, tel: '', note: '', memo: '' }));
// 今の時計（端末の日にちと、0時からの分）
export const clock = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return { today: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, now: d.getHours() * 60 + d.getMinutes() }; };
const okShape = (s) => s && s.v === 1 && s.shop && ['staff', 'menus', 'customers', 'bookings', 'sales', 'shime', 'tsukai'].every((k) => Array.isArray(s[k])) && s.shifts;
export const store = {
  load(today, now) {
    if (RENSHU) return JSON.parse(ji);
    const raw = localStorage.getItem(KEY);
    if (raw === null) return store.reset(today, now);
    let s = null;
    try { s = JSON.parse(raw); } catch { /* 下で読めないとして止める */ }
    if (s && s.sales === undefined) s.sales = []; // 会計が出来る前に入れた中身
    if (s && s.shime === undefined) s.shime = [];
    if (s && s.tsukai === undefined) s.tsukai = []; // 日締めが出来る前に入れた中身
    if (!okShape(s)) throw new Error('broken'); // 読めない時に見本で上書きしない
    return s;
  },
  reset(today, now, kaiten) { if (RENSHU) throw new Error('renshu'); const s = sample(today, now, kaiten); localStorage.setItem(KEY, JSON.stringify(s)); return s; },
  // 毎回その時の中身を読み直してから当てる（別の窓で入れた予約を消さない）。書けなければ「できた」と言わない
  async run(op, args, today, now) {
    if (hanareta) return { ok: false, msg: '画面を開き直してください。' };
    if (RENSHU && clock().today !== hi) return { ok: false, msg: '日にちが変わったので、この練習には入れられません。今の操作は保存していません。上の「練習を終わる」を押してください。' };
    if (RENSHU && SETTEI.includes(op)) return { ok: false, msg: '練習中は変えられません。練習を終わってから変えてください。' };
    let s;
    try { s = store.load(today, now); } catch { return { ok: false, yomenai: true, msg: '中身を読めませんでした。何も変えていません。' }; }
    let r;
    try { r = apply(s, op, { ...args, ...clock() }); } catch { return { ok: false, msg: '保存できませんでした。何も変えていません。' }; } // 日にちと時刻は保存の時の物
    if (!r.ok) return r;
    try { if (RENSHU) { const j = JSON.stringify(r.state); sessionStorage.setItem(RKEY, JSON.stringify({ hi, s: r.state })); ji = j; } else localStorage.setItem(KEY, JSON.stringify(r.state)); } catch { return { ok: false, msg: '保存できませんでした。この端末の空きを確かめてください。' }; }
    return r;
  },
  // 頁を開いた時の判じ。''＝そのまま使える／tochuu＝本物の頁だが練習が残っている／akanai＝練習の頁だが練習が無い
  hiraku() {
    let raw = null; try { raw = sessionStorage.getItem(RKEY); } catch { /* 読めない所では練習も始められない */ }
    if (!RENSHU) return raw === null ? '' : 'tochuu';
    let o = null; try { o = JSON.parse(raw); } catch { /* 下で開かない */ }
    if (!o || o.hi !== clock().today || !okShape(o.s)) return 'akanai';
    hi = o.hi; ji = JSON.stringify(o.s); return '';
  },
  // 本物を読み直して写す（本物には書かない）。読めなければ投げる。お客さまは写さない
  hajimeru(today, now) {
    const { shop: { junbi, ...shop }, staff, menus, shifts, pointNyukin } = store.load(today, now), s = { v: 1, shop, staff, menus, shifts, customers: okyaku(), bookings: [], sales: [], shime: [], tsukai: [], ...(pointNyukin !== undefined && { pointNyukin }) };
    try { store.suteru(); sessionStorage.setItem(RKEY, JSON.stringify({ hi: clock().today, s })); return true; } catch { return false; }
  },
  suteru() { [RKEY, ...SHITA.map((k) => k + '-renshu')].forEach((k) => sessionStorage.removeItem(k)); },
  onOther(f) { if (RENSHU) return; addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) f(); }); },
};
