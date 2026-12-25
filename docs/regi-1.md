# レジ1a：会計の計算と、終える（守りと読みは regi-1b.md・画面は次）
テスト版だけ・端末のブラウザの中（倉庫は順番3）。司さんの答え（12-25）＝ポイントは支払いの1つで売上から引かない・税は切り捨て・割引をだれから引くかは会社設定（regi-1c.md）

## 残す物 st.sales（足すだけ）
{id, type:'uri', date, time, bookingId|null, custId|null, custName, staffId, staffName, lines, total, tax, pays, azukari|null, otsuri|null, waribiki}
- waribiki＝会計した時の会社設定の写し（無ければ wakeru・wakeru/tantou/mise のほかは止める）。担当ごとの数は 1c
- staffId＝主の担当。予約の会計は予約の担当（外した人でも可）、予約なしは今いる人。必須
- type は uri だけ（返金はレジ3）
- line={src:bk|menu|fee|disc, menuId|null, kbn:sejutsu|shohin, name, price, qty, staffId, staffName, rate:10}
- 名前・値段・人の名前は会計した時の写し。メニューの kbn と custName の決まりは 1b

## 入力（画面→finishSale）
{id, bookingId, custId, staffId, lines, pays:{genkin,card,qr,point}, azukari, shown}。pays は1つの支払い方に1つの数
- bk 行：予約の物。1つまで・qty 1・bookingId が無いのに在れば止める。名前と値段は予約から、kbn は menuId のメニュー（消した物も）から写す。無ければ sejutsu。外して別のメニューにしてよい（当日の変更）
- menu 行：今あるメニューだけ。名前・値段・kbn はメニューから写す。消したメニューは「選び直してください」
- 初めに 1b の「整える」に通し、後は全部その値を使う
- fee 行：名前（空は「追加料金」）・1円以上・kbn・担当。disc 行：名前（空は「割引」）・−1円以下・どちらの値引きか kbn。担当は持たない（null）。kbn ごとに、割引の和はその kbn の行の和まで。fee と disc は qty 1 だけ
- 画面の値段は受け取らない。写した値段で合計を出し、shown と違えば「金額が変わりました」で止める
- disc 以外の行の担当は必須。今いる人か、その予約の担当（外した人でも可）。bk 行が無く fee だけの会計も可。disc だけは不可

## 計算 calc（画面と保存で同じ1本）
- 円は整数だけ。値段は bk/menu 0〜9,999,999（メニューの上限と同じ）・fee 1〜9,999,999・disc −9,999,999〜−1・qty 1〜99・行 1〜50・合計 0〜9,999,999
- 合計＝Σprice×qty（税込）。割引は円で残す（%は画面が円に直す・レジ2）
- うち消費税＝floor(合計×10/110)・1会計に1回。税率は10%だけ（8%の品は後の件。rate の欄は持つ）
- 支払いは0以上・和＝合計
- 現金あり：お預かり必須・現金以上・9,999,999以下。おつり＝お預かり−現金。現金なし：お預かりが来たら断る

## 終える（この順）
1. 同じ id が在る：入力（bookingId・custId・staffId・行・支払い・お預かり）が同じなら ok のまま1件、違えば止める。行は src・menuId・qty・担当（fee/disc は名前・値段・kbn も）で比べる
2. 予約から：無い・休憩・取り消し・来なかった・明日以降は止める。入力の staffId か bk 行の menuId が今の予約と違えば「予約が変わりました」。会計が在れば「会計済みです」。まだ なら 来店 にする
   お客さま：予約に在れば入力も同じ人でなければ止める。予約が空で入力に在れば、同じ保存で予約にも結ぶ。居ない人は止める（消した人は、その予約の人の時だけ可）
3. 計算して足す。date/time は store.run が保存の時に取り直す時計（予約日でない・昨日の予約を今日会計＝今日の売上）
- 止めた時は {msg, f:欄} を返す（f＝lines/pays/azukari/staff）。保存1回で全部。書けなければ会計は無い
