// 中身の置き場。今はこの端末のブラウザの中だけ（触れるテスト版）。倉庫につなぐ時はここだけを替える。
import { apply } from './ops.js';
import { sample } from './sample.js';
const KEY = 'salon-touch-1';
// 今の時計（端末の日にちと、0時からの分）
export const clock = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return { today: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, now: d.getHours() * 60 + d.getMinutes() }; };
const okShape = (s) => s && s.v === 1 && s.shop && ['staff', 'menus', 'customers', 'bookings', 'sales', 'shime', 'tsukai'].every((k) => Array.isArray(s[k])) && s.shifts;
export const store = {
  load(today, now) {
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
  reset(today, now) { const s = sample(today, now); localStorage.setItem(KEY, JSON.stringify(s)); return s; },
  // 毎回その時の中身を読み直してから当てる（別の窓で入れた予約を消さない）。書けなければ「できた」と言わない
  async run(op, args, today, now) {
    let s;
    try { s = store.load(today, now); } catch { return { ok: false, yomenai: true, msg: '中身を読めませんでした。何も変えていません。' }; }
    let r;
    try { r = apply(s, op, { ...args, ...clock() }); } catch { return { ok: false, msg: '保存できませんでした。何も変えていません。' }; } // 日にちと時刻は保存の時の物
    if (!r.ok) return r;
    try { localStorage.setItem(KEY, JSON.stringify(r.state)); } catch { return { ok: false, msg: '保存できませんでした。この端末の空きを確かめてください。' }; }
    return r;
  },
  onOther(f) { addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) f(); }); },
};
