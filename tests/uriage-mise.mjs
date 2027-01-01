// 試験の店（uriagehoukoku・uriagechigai の両方で使う）。店の口（ops）をそのまま通す
import assert from 'node:assert/strict';
import { apply } from '../js/ops.js';
import { henkinKazu } from '../js/regi.js';
import { shimeKazu } from '../js/shime.js';
import { nyukinNokori } from '../js/nyukin.js';
export const base = (henkinHi = 'kaeshita') => ({ v: 1, shop: { name: 'x', open: 600, close: 1200, closedDow: [2], waitDouble: true, waribiki: 'wakeru', henkinHi }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }], menus: [], customers: [], bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] });
export const mise = (henkinHi) => {
  let st = base(henkinHi), no = 0;
  const op = (na, a) => { const r = apply(st, na, { hitoId: 'a', now: 700, ...a }); assert.ok(r.ok, na + '：' + r.msg); st = r.state; return a.id; };
  const q = { get st() { return st; }, set st(v) { st = v; }, op,
    uru: (today, yen, kata = 'genkin') => op('finishSale', { id: 'u' + ++no, bookingId: null, custId: null, staffId: 'a', lines: [{ src: 'fee', name: 's', price: yen, qty: 1, kbn: 'sejutsu', staffId: 'a' }], pays: { genkin: 0, card: 0, qr: 0, point: 0, [kata]: yen }, azukari: kata === 'genkin' ? yen : null, shown: yen, today }),
    ire: (today, kind, yen, date = today) => op('tsukaiIre', { id: 't' + ++no, kind, date, na: 'x', mise: '', shurui: 'kai', ritsu: 10, yen, today }),
    kaesu: (today, id, yen, kata = 'genkin') => { const s = st.sales.find((x) => x.id === id); op('henkinSuru', { id, kazu: henkinKazu(s), nao: 0, wake: 'gaku', gyo: [{ ban: 0, yen }], kata, tanmatsu: kata !== 'genkin', shown: yen, today }); },
    modoru: (today, id) => { const s = st.sales.find((x) => x.id === id); op('henkinYame', { id, ban: 0, kazu: henkinKazu(s), nao: 0, tanmatsu: true, itsu: 'ima', today }); },
    // kazoe＝数えた額、asu＝明日のお釣り
    shime: (date, kazoe, asu, o = {}) => { const { today = date, ...k } = o, a = { date, kara: null, moto: null, sumi: null, kazoe, asu, tan: { card: null, qr: null }, ...k }; return op('shimeru', { id: 'z' + ++no, hitoko: '', ...a, mita: shimeKazu(st, st.shime.length, a), today, now: 1200 }); },
    yame: (today, id) => op('shimeYame', { id, today }) };
  return q;
};
export const settei = (q, matome, card, qr = card) => { q.st = structuredClone(q.st); q.st.shop.nyukin = { matome, card, qr }; };
let no = 0;
// 入金を打つ。uri＝何円分か・yen＝入った額（null＝全入金＝通帳の額が未記入）
export const utsu = (q, today, kata, kara, made, uri, yen) => {
  const mita = nyukinNokori(q.st, { kata, kara, made }); assert.ok(mita.ok, mita.msg);
  const a = { id: 'n' + ++no, kata, kara, made, uri, yen: yen ?? uri, date: made, mita: mita.nokori, ...(yen === null && { zen: true }), today, now: 900 }, r = apply(q.st, 'nyukinIre', a);
  if (r.kiku) { q.op('nyukinIre', { ...a, mitometa: r.kiku }); return a.id; } assert.ok(r.ok, r.msg); q.st = r.state; return a.id;
};
