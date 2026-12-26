// 見本の中身（名前・電話は作り物）。今日を真ん中に前後5週間ぶん作る＝いつ開いても予約が入っている
import { addDays, workOf } from './ops.js';
import { finishSale, goukei } from './regi.js';
const SEI = [['佐々木', 'ささき'], ['井上', 'いのうえ'], ['木村', 'きむら'], ['清水', 'しみず'], ['山崎', 'やまざき'], ['池田', 'いけだ'], ['橋本', 'はしもと'], ['阿部', 'あべ'], ['中島', 'なかじま'], ['前田', 'まえだ'], ['小川', 'おがわ'], ['長谷川', 'はせがわ'], ['近藤', 'こんどう'], ['坂本', 'さかもと'], ['遠藤', 'えんどう'], ['福田', 'ふくだ'], ['三浦', 'みうら'], ['松田', 'まつだ'], ['中野', 'なかの'], ['和田', 'わだ'], ['上田', 'うえだ'], ['千葉', 'ちば'], ['野口', 'のぐち'], ['新井', 'あらい'], ['渡部', 'わたべ'], ['石川', 'いしかわ'], ['森下', 'もりした'], ['村上', 'むらかみ']];
const MEI = [['遥', 'はるか'], ['真理', 'まり'], ['沙織', 'さおり'], ['美穂', 'みほ'], ['千夏', 'ちなつ'], ['直子', 'なおこ'], ['優', 'ゆう'], ['詩織', 'しおり'], ['舞', 'まい'], ['玲奈', 'れな'], ['陽子', 'ようこ'], ['理恵', 'りえ'], ['涼', 'りょう'], ['誠', 'まこと'], ['麻衣', 'まい']];
export function sample(today, now, kaiten = false) { // kaiten＝開店の日の見本（定め＝docs/kaiten-b.md）
  let sd = 71; const R = () => { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; }, pk = (a) => a[Math.floor(R() * a.length)];
  const M = (id, name, min, price, waitAt, waitLen, line, desc) => ({ id, name, min, price, waitAt, waitLen, line, desc: desc || '', kbn: ['sh', 'cd', 'ho'].includes(id) ? 'shohin' : 'sejutsu' });
  const menus = [M('c', 'カット', 60, 5500, 0, 0, true, 'シャンプーと仕上げも入っています。'), M('cc', 'カット＋カラー', 120, 13200, 60, 30, true, 'カットと全体のカラーです。シャンプーと仕上げも入っています。'), M('co', 'カラー', 90, 7700, 45, 30, true), M('ct', 'カット＋トリートメント', 90, 8800, 0, 0, true), M('cp', 'カット＋パーマ', 150, 14300, 60, 60, true), M('st', '縮毛矯正', 180, 16500, 60, 60, true), M('sp', 'ヘッドスパ', 60, 4400, 0, 0, true), M('mg', '前髪カット', 30, 1100, 0, 0, true),
    M('pm', 'パーマ', 0, 8800, 0, 0, false), M('tr', 'トリートメント', 0, 3300, 0, 0, false), M('my', '眉カット', 0, 1100, 0, 0, false), M('hs', 'ヘアセット', 0, 4400, 0, 0, false), M('sh', 'シャンプー', 0, 2750, 0, 0, false), M('cd', 'コンディショナー', 0, 2750, 0, 0, false), M('ho', 'ヘアオイル', 0, 3300, 0, 0, false)];
  const customers = Array.from({ length: 56 }, (_, i) => { const s = SEI[i % 28], m = MEI[(i * 7 + (i >= 28 ? 3 : 0)) % 15]; return { id: 'c' + i, name: s[0] + ' ' + m[0], yomi: s[1] + ' ' + m[1], tel: '090-0000-' + String(1203 + i * 37), note: i === 25 ? '首まわりの肌が弱いので、タオルを二重に巻く。' : '', memo: i === 25 ? '静かに過ごすのがお好き。' : '' }; });
  const st = { v: 1, shop: { name: 'サンプルサロン', open: 600, close: 1200, closedDow: [2], waitDouble: true, addr: '見本市中央町1-2-3', tel: '000-000-0000', inv: true, toroku: 'T0000000000000' }, staff: [{ id: 'a', name: '青木', start: 600, end: 1200, offDow: [] }, { id: 'b', name: '佐伯', start: 600, end: 1200, offDow: [1] }, { id: 'c', name: '水野', start: 600, end: 1200, offDow: [4] }], menus, customers, bookings: [], shifts: {}, sales: [], shime: [], tsukai: [] };
  if (kaiten) { Object.assign(st.shop, { tsuri: 50000, junbi: true }); return st; }
  let n = 0;
  for (let d = -35; d <= 35; d++) for (const p of st.staff) {
    const date = addDays(today, d); if (!workOf(st, date, p.id)) continue;
    let t = 600 + pk([0, 0, 30, 60]);
    while (t < 1110) {
      const id = pk(['c', 'c', 'cc', 'cc', 'co', 'ct', 'sp', 'cp', 'st']), m = menus.find((x) => x.id === id);
      if (t + m.min > 1200) break;
      if (R() >= (d > 7 ? 0.55 : d > 0 ? 0.3 : 0.05)) {
        const past = d < 0 || (d === 0 && t + m.min <= now), here = d === 0 && t <= now && t + m.min > now;
        st.bookings.push({ id: 's' + n++, kind: 'cust', date, start: t, len: m.min, staffId: p.id, menuId: m.id, menuName: m.name, price: m.price, waitAt: m.waitAt, waitLen: m.waitLen, custId: pk(customers).id, src: pk(['LINE', 'LINE', 'HPB', 'HPB', 'HPB', 'TEL']), shimei: R() < 0.35, memo: '', status: past ? (R() < 0.03 ? 'konai' : 'kita') : here ? 'kita' : 'yoyaku' });
      }
      t += m.min + pk([0, 30, 30, 60]);
    }
  }
  // 終わった来店に会計を付ける（本物と同じ道を通す）。時々 商品・割引・ポイントも混ぜる
  st.bookings.filter((b) => b.status === 'kita' && (b.date < today || b.start + b.len <= now)).forEach((b, i) => {
    const lines = [{ src: 'bk', menuId: b.menuId, qty: 1, staffId: b.staffId }], kin = [{ src: 'bk', kbn: 'sejutsu', price: b.price, qty: 1 }];
    if (i % 5 === 0) { lines.push({ src: 'menu', menuId: 'ho', qty: 1, staffId: b.staffId }); kin.push({ src: 'menu', kbn: 'shohin', price: 3300, qty: 1 }); }
    if (i % 11 === 0) { lines.push({ src: 'disc', name: '', price: -500, qty: 1, kbn: 'sejutsu' }); kin.push({ src: 'disc', kbn: 'sejutsu', price: -500, qty: 1 }); }
    const shown = goukei(kin).total, point = i % 7 === 0 ? 500 : 0, how = ['genkin', 'card', 'qr'][i % 3], nokori = shown - point;
    const r = finishSale(st, { id: 'u' + i, bookingId: b.id, custId: b.custId, staffId: b.staffId, lines, pays: { [how]: nokori, point }, azukari: how === 'genkin' ? Math.ceil(nokori / 1000) * 1000 : null, shown, today: b.date, now: b.start + b.len });
    if (!r.ok) throw new Error('見本の会計: ' + r.msg);
  });
  return st;
}
