# 美容室アプリ（zeroact-salon-test ＝ テスト線 ／ zeroact-salon ＝ 本番・まだ無い）

予約（1日・1週間・1ヶ月）・お客さま・メニューと値段・スタッフと休み。作る順番と定め＝`docs/junban.md`。
公開 repo＝実在の名前・電話・店・鍵を書かない。見本は作り物だけ。

## 置き場
- `js/ops.js`＝決まり（重なり・休み・値段）だけ。画面も保存も知らない。
- `js/regi.js`＝会計の決まり（計算・終える・読む）。定めは `docs/regi-1.md`・`regi-1b.md`。
- `js/store.js`＝中身の置き場。倉庫につなぐ時に替えるのはここだけ。
- `js/sample.js`＝作り物の見本／`js/app.js`＝画面／色は `css/app.css` の `:root` だけ。
- `js/supa-config.js`＝名札。線ごとに1本・本番へ運ばない。`tests/namefuda.test.mjs` が縛る。

## 試験（2層検証・global-rules §11）
① 決まりに期待値を当てる＝`tests/ops.test.mjs`・`tests/regi.test.mjs`・`tests/raiten.test.mjs`
② 実 UI（Playwright）で全部の画面・窓・釦を触り、保存された値・JS エラー 0・9つの幅の見切れ 0 を確かめる＝`scripts/e2e.mjs`（CI の chromium と webkit）
- 手元の押す前は `node tests/run.mjs` と `node scripts/tests-registered.mjs`。WebKit は CI で数える。
- 数が緑でも絵を開くまで OK を出さない（`node scripts/e2e.mjs chromium <絵の置き場>`）。

## 押す
- 門は `.githooks`（`git config --local core.hooksPath .githooks`）＝メール・実在の字・commit の文。書き手は noreply。
- 1押し1件。押した後は kensan。
