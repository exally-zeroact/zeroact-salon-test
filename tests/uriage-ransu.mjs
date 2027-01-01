// 売上報告書の試験の乱数の店（tane が同じなら同じ店）。店の口だけを通して、会計・返金・お金が戻った・出し入れ・締め・締め直し・移す・入金を混ぜる
import { apply, addDays } from '../js/ops.js';
import { shimeKazu, kaiUtsusu, kaiOf } from '../js/shime.js';
import { henkinKazu } from '../js/regi.js';
import { nyukinNokori, nyukinKikan, nyukinSettei } from '../js/nyukin.js';
let sd = 1; const rnd = (n) => { sd = (sd * 48271) % 2147483647; return sd % n; };
const Z = { genkin: 0, card: 0, qr: 0, point: 0 }, mon = (d) => d.slice(0, 7);
const base=()=>({v:1,shop:{name:'x',open:600,close:1200,closedDow:[2],waitDouble:true,waribiki:'wakeru',henkinHi:['kaeshita','moto'][rnd(2)],nyukin:{matome:!!rnd(2),card:['1','2','3','a3','a6','w5'][rnd(6)],qr:['1','2','w1'][rnd(3)]}},staff:[{id:'a',name:'A',start:600,end:1200,offDow:[]}],menus:[],customers:[],bookings:[],shifts:{},sales:[],shime:[],tsukai:[]});
export const cnt = {}; const C = (k) => { cnt[k] = (cnt[k] ?? 0) + 1; };
let id=0;
export function ransu(tane){sd=tane;id=0;let st=base();const go=(op,a,tag)=>{let r;try{r=apply(st,op,a)}catch(e){C('throw '+tag);return false}if(r.ok){st=r.state;C(tag);return r}return r};
 let d='2027-02-15';const stop=addDays(d,40+rnd(60));
 for(;d<stop;d=addDays(d,1+rnd(2))){
  for(let i=rnd(3);i>0;i--){const y=1000*(1+rnd(20)),k=['genkin','card','qr'][rnd(3)];go('finishSale',{id:'u'+ ++id,bookingId:null,custId:null,staffId:'a',lines:[{src:'fee',name:'s',price:y,qty:1,kbn:'sejutsu',staffId:'a'}],pays:{...Z,[k]:y},azukari:k==='genkin'?y:null,shown:y,today:d,now:600},'sale')}
  if(rnd(3)===0){const g=1000*(1+rnd(5)),c=1000*(1+rnd(9)),p=100*rnd(8),q=1000*rnd(3),y=g+c+p+q;go('finishSale',{id:'u'+ ++id,bookingId:null,custId:null,staffId:'a',lines:[{src:'fee',name:'s',price:y,qty:1,kbn:'sejutsu',staffId:'a'}],pays:{genkin:g,card:c,qr:q,point:p},azukari:g,shown:y,today:d,now:610},'wakete')}
  if(st.sales.length&&rnd(4)===0){const s=st.sales[rnd(st.sales.length)],y=s.total,k=['genkin','card','qr'][rnd(3)];go('naosu',{id:s.id,kazu:s.naoshi?.length??0,mai:0,hitoId:'a',wake:'oshi',staffId:'a',lines:[{ban:0,qty:1,price:y,staffId:'a'}],pays:{...Z,[k]:y},azukari:k==='genkin'?y:null,shown:y,today:d,now:620},'naosu')}
  if(rnd(3)===0){const k=['tsukau','tsukau','ireru','dasu'][rnd(4)];const hi=k==='tsukau'?addDays(d,rnd(3)?0:-rnd(50)):d;go('tsukaiIre',{id:'t'+ ++id,kind:k,date:hi,na:'x',mise:'',shurui:'kai',ritsu:[10,8,0,hi>='2027-04-01'?1:10][id%4],yen:100+rnd(3000),today:d,now:700},'tsu')}
  if(st.sales.length&&rnd(3)===0){const s=st.sales[rnd(st.sales.length)];const y=100*(1+rnd(9)),kata=['genkin','card','qr'][rnd(3)];go('henkinSuru',{id:s.id,kazu:henkinKazu(s),nao:s.naoshi?.length??0,hitoId:'a',wake:'gaku',gyo:[{ban:0,yen:y}],kata,tanmatsu:kata!=='genkin',shown:y,today:d,now:800},'henkin')}
  if(rnd(4)===0){const c=st.sales.flatMap(s=>(s.henkin??[]).map((h,ban)=>({s,h,ban})).filter(x=>!x.h.torikeshi));if(c.length){const{s,ban}=c[rnd(c.length)];const its=rnd(2)?'ima':'mae';const r=go('henkinYame',{id:s.id,ban,kazu:henkinKazu(s),nao:s.naoshi?.length??0,hitoId:'a',tanmatsu:true,itsu:its,today:d,now:850},'yame-'+its)}}
  // shime
  const shime=(date)=>{const l=st.shime,mae=l.findLast(r=>!r.torikeshi);if(mae&&mae.date>=date)return;const u={date,kara:mae?null:addDays(date,-(rnd(3)?rnd(20):0)),moto:mae?null:10000+rnd(5)*10000,sumi:null,asu:null,kazoe:0,tan:{card:null,qr:null}};let k=shimeKazu(st,l.length,u);if(!k.ok){C('kz '+k.msg);return}if(k.tori.length){u.sumi=rnd(2)?0:rnd(30000)-5000;k=shimeKazu(st,l.length,u)}u.kazoe=Math.max(0,(k.aru??0)+(rnd(3)?0:rnd(600)-300));u.asu=rnd(2)?Math.max(0,u.kazoe-rnd(30000)):rnd(60000);const mita=shimeKazu(st,l.length,u);const r=go('shimeru',{id:'s'+ ++id,...u,hitoId:'a',hitoko:'',mita,today:d,now:1200},'shime');if(r&&!r.ok)C('shime ng '+r.msg)};
  if(rnd(3)===0)shime(addDays(d,rnd(3)?0:-rnd(4)));
  if(rnd(9)===0){const r=st.shime.findLast(r=>!r.torikeshi);if(r){go('shimeYame',{id:r.id,hitoId:'a',today:d,now:1300},'shimeYame');if(rnd(2))shime(rnd(2)?r.date:d)}}
  if(rnd(6)===0&&st.sales.length){const live=st.shime.map((r,i)=>i).filter(i=>!st.shime[i].torikeshi);const to=rnd(2)&&live.length?live.at(-1):st.shime.length;const n=['uri','tsu'][rnd(2)];const pool=n==='uri'?st.sales:st.tsukai.filter(r=>!r.torikeshi);if(pool.length){const x=pool.at(-1-rnd(Math.min(4,pool.length)));const c=structuredClone(st);const r=kaiUtsusu(c,{nani:n,id:x.id,kai:to,smn:x.smn??0,shimeKai:kaiOf(c.shime)});if(r.ok){st=c;C('utsusu')}else C('utsu ng '+r.msg)}}
  // nyukin
  if(rnd(4)===0&&st.sales.length){const s=nyukinSettei(st.shop);const kata=s.matome?(rnd(5)?'cardqr':'card'):['card','qr'][rnd(2)];const per=nyukinKikan(kata==='qr'?s.qr:s.card,mon(addDays(d,-rnd(30))));const[kara,made]=per[rnd(per.length)];if(made<d){const q=nyukinNokori(st,{kata,kara,made});if(q.ok&&q.nokori>0){const uri=rnd(4)?q.nokori:1+rnd(q.nokori);const zen=!rnd(4);const a={id:'n'+ ++id,kata,kara,made,uri,yen:zen?uri:Math.max(1,uri-rnd(300)),date:made,mita:q.nokori,today:d,now:900,...(zen&&{zen:true})};if(zen&&uri!==q.nokori){delete a.zen}const r=go('nyukinIre',a,'nyu');if(r&&r.kiku)go('nyukinIre',{...a,mitometa:r.kiku},'nyu')}}}
  if(rnd(15)===0){st.shop.nyukin={matome:!!rnd(2),card:['1','2','3','a3','w5'][rnd(5)],qr:['1','2','w1'][rnd(3)]};C('settei')}
  if(rnd(20)===0){st.shop.henkinHi=['kaeshita','moto'][rnd(2)]}
 }
 return{st,today:d}}
// ── 紙の字を調べる（uriagekami・uriageran の両方で使う）──
import assert from 'node:assert/strict';
export const haba = (s, size) => [...s].reduce((w, c) => w + (c.charCodeAt(0) < 256 || c === '−' || c === '―' ? 0.56 : 1), 0) * size; // 字体の代わり（半角0.56・全角1）
const SHIRI = 1072, hashi = (o) => { const w = haba(o.ji, o.size, o.futo); return o.yose === 'r' ? [o.x - w, o.x] : o.yose === 'c' ? [o.x - w / 2, o.x + w / 2] : [o.x, o.x + w]; };
// 字が重ならない・欄（64〜730）と紙の下から出ない
export function kasanari(mai) {
  for (const l of mai) {
    const js = l.filter((o) => o.ji !== undefined && !o.suke).map((o) => [...hashi(o), o.y, o.y + o.taka, o.ji]).sort((a, b) => a[2] - b[2]);
    js.forEach(([a, b, y, z, s], i) => {
      assert.ok(a >= 64 - 0.01 && b <= 730.01, '欄の外：' + s); if (!/ページ$/.test(s)) assert.ok(z <= SHIRI + 1, '下の外：' + s);
      for (let k = i + 1; k < js.length && js[k][2] < z - 1; k++) assert.ok(js[k][0] >= b - 0.01 || js[k][1] <= a + 0.01, `重なり：${s}｜${js[k][4]}`);
    });
  }
}
// 違いの表を、紙に置かれた字の所だけで読み直す（作る側の数は見ない）。続きは1つに繋ぐ。1つ＝{na, x, y, mai, kire（組ごとの行の数）, gyo:[[名, 数]], kei:[名, 数]}
export function yomiChigai(mai) {
  const out = [], su = (s) => { assert.match(s, /^−?[\d,]+$/); return Number(s.replace(/,/g, '').replace('−', '-')); };
  mai.forEach((l, m) => {
    for (const a of l.filter((o) => /の違い(（続き）)?$/.test(o.ji ?? '')).sort((p, q) => p.y - q.y || p.x - q.x)) {
      assert.ok(a.futo); const na = a.ji.replace('（続き）', ''); let t = out.find((v) => v.na === na);
      if (a.ji === na) { assert.ok(!t, '見出しが2つ：' + na); out.push(t = { na, x: a.x, y: a.y, mai: m, kire: [], gyo: [], kei: null }); } else assert.ok(t && !t.kei && t.x === a.x, '続きの前が無い：' + na);
      t.kire.push(0);
      for (const o of l.filter((v) => v.yose === 'l' && v.x === a.x && v.y > a.y && v.ji).sort((p, q) => p.y - q.y)) {
        if (o.ji === na + '（続き）') break; // 続きが同じ紙のすぐ下に入った（続きは自分の番で読む）
        const g = l.filter((v) => v.yose === 'r' && v.ji && v.x === a.x + 311 && Math.abs(v.y + v.taka / 2 - o.y - o.taka / 2) < 0.5); assert.equal(g.length, 1, na + '：' + o.ji); assert.equal(g[0].futo, o.futo);
        if (o.futo) { t.kei = [o.ji, su(g[0].ji)]; break; } t.gyo.push([o.ji, su(g[0].ji)]); t.kire[t.kire.length - 1]++;
      }
    }
  });
  for (const t of out) { assert.ok(t.kei, '太字の行が無い：' + t.na); assert.equal(t.gyo.reduce((n, [, v]) => n + v, 0), t.kei[1], t.na + '：上から足すと太字と違う'); }
  return out;
}
// 日ごとの売上を、最後の紙の字の所だけで読み直す。{ hi:[[日, 会計, 売上]], kei:[会計, 売上], nichi:[赤い日], mai（何枚目か） }。一覧が無ければ null
export function yomiHibi(mai) {
  const ari = mai.flatMap((l, i) => (l.some((o) => o.ji === '日ごとの売上') ? [i] : [])); if (!ari.length) return null;
  assert.deepEqual(ari, [mai.length - 1], '一覧が最後の紙に無い'); const l = mai.at(-1).filter((o) => o.ji !== undefined && !o.suke && !/ページ$/.test(o.ji)), su = (s) => { assert.match(s, /^−?[\d,]+$/); return Number(s.replace(/,/g, '').replace('−', '-')); };
  const dan = new Map(); for (const o of l) { const y = Math.round(o.y + o.taka / 2); dan.set(y, [...(dan.get(y) ?? []), o]); }
  const gyo = [...dan].sort((p, q) => p[0] - q[0]).map(([, v]) => v.sort((p, q) => p.x - q.x)), i = gyo.findIndex((v) => v[0].ji === '日にち'); assert.ok(i > 0); assert.equal(gyo[i - 1].map((o) => o.ji).join(), '日ごとの売上'); assert.deepEqual(gyo[i].map((o) => o.ji), ['日にち', '会計', '売上']);
  const migi = gyo[i].slice(1).map((o) => o.x), kazu = (v) => { assert.deepEqual(v.map((o) => [o.yose, o.x]), migi.map((x) => ['r', x])); return v.map((o) => su(o.ji)); }, hi = [], nichi = [];
  for (const v of gyo.slice(i + 1, -1)) { assert.equal(v.length, 4); assert.ok(v.every((o) => !o.futo)); hi.push([v[0].ji + v[1].ji, ...kazu(v.slice(2))]); if (v[1].iro === '9A3B2C') nichi.push(v[0].ji); }
  const k = gyo.at(-1); assert.equal(k[0].ji, '合計'); assert.ok(k.length === 3 && k.every((o) => o.futo)); return { hi, kei: kazu(k.slice(1)), nichi, mai: mai.length };
}
const X = [230.7, 330.7, 436.7, 536.7, 616.7, 730];
// 売上表：紙の字だけから表を読み直す。1行＝[日付, 人数, 現金, カード, QR, ポイント, 売上]
export function yomiHyou(mai) {
  assert.equal(mai.length, 1); const l = mai[0].filter((o) => o.ji !== undefined && !o.suke), atama = l.find((o) => o.ji === '日付'), dan = new Map();
  const maru = l.find((o) => o.size > 25).ji, tsuki = l.find((o) => o.yose === 'r' && /年/.test(o.ji))?.ji; if (!atama) return { maru, tsuki, kara: l.some((o) => o.ji === 'この月の会計はまだありません') };
  for (const o of l.filter((o) => o.y >= atama.y - 0.1)) { const c = o.y + o.taka / 2, k = [...dan.keys()].find((v) => Math.abs(v - c) < 2) ?? c; dan.set(k, [...(dan.get(k) ?? []), o]); }
  const gyo = [...dan].sort((a, b) => a[0] - b[0]).map(([, os]) => { const r = ['', '', '', '', '', '', '']; for (const o of os) if (o.yose === 'r') { const i = X.indexOf(o.x); assert.ok(i >= 0, '列の外：' + o.ji); r[i + 1] = o.ji; } else r[0] += o.ji; r.os = os; return r; });
  return { maru, tsuki, atama: [...gyo[0]], hi: gyo.slice(1, -1), kei: [...gyo.at(-1)] };
}
