# DUNGEON BOXER

**[▶ ブラウザで遊ぶ  /  Play now](https://garashia.github.io/dungeon-boxer/)**

一人称の3Dボクシングと方眼迷宮を組み合わせた、1人用のブラウザRPGです。全3階、6機種、9戦。日英切り替えはメニューの「言語」から。

**Play** — Open `index.html` in a modern browser. Three.js runs via WebGL 2, with automatic CPU rendering if unavailable. Click the menu in the lower right and choose **Language → EN**. Audio starts on the first interaction. All 3D models, fonts and audio synthesis are bundled. No server, external CDN or user account is required to play.

## 探索と最初の試合

W または ↑ で正面へ進みます。A / D または ← / → で90度ずつ旋回します。来た道に戻るには同じ方向に2回旋回してから前進してください。

F で交戦。最初の相手の初手は、画面左から来る顔へのパンチです。同じ攻撃に三通りの返し方を試せます。

| 狙い | 最初の一手 | 次の一手 |
| --- | --- | --- |
| 出がかりを止める | 手を休めて待ち、敵の胴に青い輪が出たら U か I を一度押します。 | 迎撃で敵が崩れたら、左右を交互に打ち込みます。 |
| 拳の下をくぐる | 顔に来る拳を引き付けて、S / ↓ または「潜る」を一度押します。 | 拳が頭上を通ったら、最初の反撃を J か K にするとライジングアッパーが出ます。胴打ちには潜れません。 |
| 横にかわす | 左肩が上がったら D / → で右へ。直前ならジャスト回避になります。 | 反撃の隙は顔と胴のどちらにも打ち込めます。次の拳が速い相手には追撃に注意します。 |

迎撃は一部の攻撃だけが対象です。敵が顔を狙うときは胴を、胴を狙うときは顔を打ちます。敵が構えた後、青い輪を待たずに打つと、その攻撃への迎撃機会を失います。予約したパンチでも迎撃できません。敵の癖は交戦後に R で読めます。勝利した相手には図鑑から模擬戦を申し込めます。

**フェイントの見分け方**　矢印は現在の構えに応じて変わります。肩が一度沈んだら反対の拳にも注目してください。G で「見切り」か「軽量化」の隣にある「看破」を2 LPで取得すると、出始めに黄色の文字と専用音でフェイントを予告します。「見切り」だけでは予告は出ません。

通常の打ち分けは **I → J → I → J** から。右で胴を打ち、守りが下がったら左で顔を狙います。拳が当たって動きが止まった間に、次の一発を予約できます。最後に押した一つが残ります。

有効打を約0.81秒以内につなぐと、ストレートからフック、アッパー、踏み込む強打へと動きが変わります。さらに続けばフックに戻ります。画面が止まっている時間は数えません。同じ手でも軌道は変わりますが、HIT数と連打倍率は左右交互に当てると伸びます。相手に防がれるか、自分が被弾すると途切れます。

**Try the first fight** — Press F and wait for the first high punch. Hit the blue ring on the body with U or I to intercept, or duck late with S / ↓ and fire a rising uppercut with J or K. You can also slip right with D. The arrow follows the current stance and may reverse. Unlock Scout for 2 LP next to Read or Lightweight to identify feints early. Use Reduce motion to keep the first-person view throughout the fight.

## 戦闘操作

戦闘では矢印の方向に合わせて、A / D、← / → または画面上の回避ボタンを押します。**回避はスタミナ（ST）が0でも使えます。** 短押しでも長押しでもSTを消費せず、自然回復も遅れません。

押し続けると同じ方向への回避が最長5秒続きます。5秒を過ぎたら一度離して押し直します。長押し中でもパンチを出せば回避を解いて反撃できます。

短押しでも0.44秒間は回避できます。「残像」を取ると短押しは0.56秒に延びます。回避開始から0.17秒以内に正しい方向で敵の拳をかわすとジャスト回避になります。

| 操作 | キー | Action |
| --- | --- | --- |
| 前進 | W / ↑ | Move forward |
| 左右へ90度旋回 | A / D または ← / → | Turn left or right. Turn twice to go back. |
| 戦う・回収・リフト | F / Enter | Interact |
| 左右の顔打ち | J / K | Left / right to head |
| 左右の胴打ち | U / I | Left / right to body |
| 左右へ回避 | A / D または ← / → | Tap to slip or hold for up to 5 seconds. Works at zero stamina and never delays recovery. Release and press again to repeat. |
| 顔への拳をくぐる | S / ↓ | Tap to duck a high punch. Follow with J or K for a rising uppercut. |
| ガード | Space 長押し | Hold to block |
| バースト | L | Burst at 100% |
| マップ・スキル盤・図鑑 | M / G / R | Map, skills, field notes |
| メニュー・操作説明・消音 | Esc / slash / V | Pause, help, mute |

タッチ操作にも対応しています。迎撃、潜ってからのアッパー、バースト、KOでは、横から両機の動きが見えます。メニューの「画面揺れを抑える」をオンにすると、一人称のまま戦えます。進行はブラウザ内に保存されます。ファイル版と公開版の間でセーブは共有されません。保存を制限しているブラウザでは終了時に進行を失う場合があります。

## 設計と検証

- [設計書と調査編](DungeonBoxer-Design.pdf) にマップ、対戦相手、時間判定、LP と育成、検証結果、出典とプレイテスト案を収録しています。S09〜S10 で拳の加速、ヒットストップ、連打の演出、S11〜S12 で攻略資料の調査、フェイントの読み方、迎撃と潜るタイミングを解説します。攻略情報を含みます。
- [調査メモ](game/RESEARCH.md) に参考作と研究の根拠、仮説を記載しました。
- Node.js 22 以降で `npm ci`、`npm test`、`npm run balance`、`npm run build` の順で実行します。ビルド結果はルートの `index.html` です。
- `game/main.js` が探索とUI、`fight.js` が戦闘、`data.js` が階層と機体・スキル情報です。`strike.js` が打撃の軌道と停止時間、`impact.js` が命中演出、`view.js`、`station.js`、`boxer.js`、`gloves.js`、`arena.js`、`ringside.js` が3D描画、`sound.js` がWeb Audioの音響です。
- 自動操作の比較は試合を楽しめるかどうかの測定を含みません。WebGL 2 が無効な場合は同一モデルを CPU で描画します。光沢や粒子表現を簡略化しており、低速端末では動作が遅くなる場合があります。GPU による描画が不安定な場合は、URL の末尾に `?renderer=cpu` を付けて切り替えられます。

## GitHub Pages

ビルド済みです。リポジトリの Settings → Pages → Deploy from a branch で main の /(root) を選ぶと、トップページから起動できます。[GitHub 公式手順](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

新規公開用の `publish.sh` も収録しています。Git と [GitHub CLI](https://cli.github.com/) を用意し、`gh auth login` で対象の個人アカウントへログインしてから `bash publish.sh --public` を実行すると、同アカウントに **公開** リポジトリ dungeon-boxer を新設して、ゲーム・ソース・設計書を登録し、Pages を有効にします。同名のリポジトリは更新しません。既に公開済みならこの操作は不要です。

## Dependencies

Three.js r180 (MIT), Barlow Condensed, Black Ops One and Rajdhani (SIL Open Font License 1.1). Their notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt) and in the embedded licenses element of the game.
