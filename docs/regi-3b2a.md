# レジ3b2a：直す窓が使う決まりと、保存の口 v3.1（画面なし）
前提＝regi-3a.md（naosu）・regi-3b1k.md（kawari）。触る：regi.js・ops.js・試験
芯：保存に渡す値を作るのは madoMiru の1本。見せる字も保存もその a だけ

## 決まり（書くのは naosu だけ）
- naoshita(st, s, ato, a)→{ok, ato8}：naosu の「行を作る〜calc〜新しい8つ」を切り出す。断りの字と順は変えない
- madoHajime(st, id)→{ok, m, d}：会計・跡・控えが読めなければ naosu と同じ字で断る。
  m＝開いた時の写し：会計 moto・跡の数 kazu・領収書の枚数 mai・選べる人 hito [[id, 名前]]（naosu の dare と同じ1本）・betsu（行が2つ以上か、担当が主と違う行が在る）
  d＝打つ値、全部 字：main、行ごとに p0…（額。割引は正の数）・t0…（担当。''＝会計の担当と同じ。開いた時に主と同じ行は ''、違う行はその id）、on、g_card…（2つ目からの支払い。無い物は ''）、azu、naoHito、wake
- 行の担当は、見せるのも保存も madoTan(d, i)＝t が '' なら main、ほかは t。押したら main か t に id を入れるだけ
- madoPay(d, k)→d：支払いの釦。oshita と同じ＋現金を外したら azu は ''
- madoMiru(st, m, d)→{a, total, s, kotowari, onaji, kawari, kami}
  a＝naosu に渡す物（lines は ban・個数・額（割引は負へ）・担当、pays・azukari は shiharai の答え、shown＝total）。s＝shiharai の答え
  kotowari＝初めの1つ：会計が無い・読めない→跡→控え→kazu 違い→mai 違い「ほかの画面で領収書を出しています。開き直して確かめてください。」（naosu の字）→行と合計（goukei）→支払い（shiharai の字）→naoshita の字→null
  kawari は kotowari が null の時だけ。前は m.moto
  kami＝行の額・合計・支払い・お預かりのどれかが m.moto と違う（中身で比べる）
- madoOsu(r, d)：kotowari→同じなら「変わった所がありません。」→kawari が null「変わる所を出せません。」→人→訳（naosu と同じ字）→null
- naosu は a.mai が来たら kazu の次に比べる（窓は必ず渡す）。ops.js に op naosu を足す

## 期待値（佐伯・青木・水野の店）
- カット青木5,500 現金（預かり10,000）：on [genkin]・azu '10000'・おつり4,500・onaji
- カット青木5,500＋カラー佐伯7,700（主 青木）：主を佐伯→青木で onaji。水野にすると青木0・佐伯7,700・水野5,500
- カット青木＋カラー青木（主 青木）：カットを水野→主を佐伯で、カット水野・カラー佐伯。カットを手で青木→主を佐伯なら、カットは青木のまま
- 現金5,000＋ポイント500で額を500に→「現金は0円です。使わないなら外してください。」、4,400に→現金3,900・ポイント500・おつり6,100
- 0円の会計（カット5,500と割引5,500）で割引を1,100に→「支払い方を選んでください。」、カードを選ぶ→4,400で通る
- 額が空→total null・「金額を確かめてください。」
- カット5,500→5,000、カラー7,700→8,200：合計は同じで kami は true。担当だけ替えたら false
- 開いた後に別の所で直された→「ほかの画面で会計が直されています。…」、会計が消えた→naosu の字。領収書を出された→mai の字で madoOsu も naosu も断り、保存は変わらない。どれも kawari は null で例外なし

## 試験
期待値。naosu の今の試験は変えずに緑。乱数で d を動かし、madoOsu が null の時は naosu が必ず通り、保存した跡の kawari と kami の判じが madoMiru と同じ

## 網
a kazu・mai b 読めない物は断る・空は null c 保存1回 d 跡の欄なし＝[] e・h 画面なし f 0円・割引・2個・2種類・外した担当 g 書くのは naosu だけ i 手書き＋突き合わせ
