# DUNGEON BOXER

**[▶ ブラウザで遊ぶ  /  Play now](https://garashia.github.io/dungeon-boxer/)**

一人称の3Dボクシングと方眼迷宮を組み合わせた、1人用のブラウザRPGです。全3階、7機種。固定10戦に加え、B3F では追加の対戦を選べます。日英切り替えはメニューの「言語」から。

**Play** — Open `index.html` in a modern browser. Three.js runs via WebGL 2, with automatic CPU rendering if unavailable. Click the menu in the lower right and choose **Language → EN**. Audio starts on the first interaction. All 3D models, fonts and audio synthesis are bundled. No server, external CDN or user account is required to play.

## 探索と最初の試合

W または ↑ で正面へ進みます。A / D または ← / → で90度ずつ旋回します。来た道に戻るには同じ方向に2回旋回してから前進してください。

F で交戦。最初の相手の初手は、画面左から来る顔へのパンチです。同じ攻撃に三通りの返し方を試せます。

| 狙い | 最初の一手 | 次の一手 |
| --- | --- | --- |
| 出がかりを止める | 手を休めて待ち、敵の胴に青い輪が出たら U か I を一度押します。 | 迎撃で敵が崩れたら、左右を交互に打ち込みます。 |
| 拳の下をくぐる | 顔に来る拳を引き付けて、S / ↓ または「潜る」を一度押します。 | 拳が頭上を通ったら、最初の反撃を J か K にするとライジングアッパーが出ます。胴打ちには潜れません。 |
| 横にかわす | 左肩が上がったら D / → で右へ。直前ならジャスト回避になります。 | 反撃の隙は顔と胴のどちらにも打ち込めます。次の拳が速い相手には追撃に注意します。 |

迎撃は一部の攻撃だけが対象です。敵が顔を狙うときは胴を、胴を狙うときは顔を打ちます。敵が構えた後、青い輪を待たずに打つと、その攻撃への迎撃機会を失います。予約したパンチでも迎撃できません。敵の癖は交戦後に R で読めます。図鑑で発見済みの相手を選び「機体を鑑賞」を押すと、ドラッグや左右キーで機体を回せます。「拡大」で上半身も確認できます。勝利した相手には図鑑から模擬戦を申し込めます。

**フェイントの見分け方**　矢印は現在の構えに応じて変わります。肩が一度沈んだら反対の拳にも注目してください。G で「見切り」か「軽量化」の隣にある「看破」を2 LPで取得すると、出始めに黄色の文字と専用音でフェイントを予告します。「見切り」だけでは予告は出ません。

## 階段の使い方と、取り逃したチップの探し方

階段のマスに立ってから、**移動先が書かれたボタン、F、Enter のどれか**で階を移ります。踏み込んだだけでは移動しません。向きを変えてそのまま通り過ぎることもできます。

- 水色の下り階段は、その階の固定敵をすべて倒すと使えます。B3F では金色の階段から脱出します。
- 緑の上り階段はいつでも使えます。階段を往復しても倒した敵や回収したチップは復活しません。各周回で初めて次の階に入ったときだけ HP が全回復します。
- M かミニマップで地図を開くと、行ったことのある階を切り替え、チップの回収数を確認できます。その階の固定敵を全滅させると残りのチップも表示されます。
- クリア後に「探索に戻る」を選べば、引き続き取りに戻れます。「次の周回へ」を選ぶと地図と各マスの状態がリセットされます。

**例**　B2F に着いてから B1F のチップに気付いたら、到着した階段の上で「B1F へ上る」を選びます。B1F の右上の階段に着いたら地図を開き、黄色のチップを探してください。

### B3F　炉心闘技場

21 × 21 マスの迷宮です。固定敵は新機体の**ベルベット・ヴァイパー**を含む5機。先に4機を倒すとクラウン・ゼロに挑戦できます。

紫の「？」は12か所。正面に見ると遭遇率が表示されます。前進キーの長押しでは手前で止まるので、踏み込むにはもう一度前進します。未撃破の床に入るたび60%の確率で、ボスを除く6機種のいずれかが現れます。立ち止まっても旋回しても再抽選はありません。

その床で勝てば **1 LP と 40 EXP** を得て、その周回中は床の印が消えます。遭遇戦で倒した機体と固定敵は別扱いです。すべての「？」を避けて全チップを回収し、クリアすることもできます。

旧版で B3F にいた場合は、新しい B3F の入口から再開します。地形が変わった B3F は地図を作り直します。撃破や回収の記録は新しい位置に引き継ぎます。

**Stairs and patrols** — Step onto the stairs, then press F, Enter or the on-screen travel button. Walk past to stay on this floor. You can always go back up. Press M to check chip counts across visited floors. The 21 × 21 Core Arena has five fixed foes, including Velvet Viper. Each purple ? has a 60% chance of a fight on entry. Win once for 1 LP and 40 EXP to clear that tile for this run. Patrols are optional.

## ランクを上げて威力を伸ばす

**スタミナを廃止しました。** 敵に顔打ちを防がれたら、拳が止まっている間に U / I で次の胴打ちを予約できます。最後に押した一つが残り、腕が戻れば次の拳が出ます。防がれると HIT は途切れますが、その一打によるランクの減点はありません。

| ランク | D | C | B | A | S | SS | SSS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 必要な得点 | 0 | 10 | 24 | 40 | 60 | 80 | 100 |
| 威力倍率 | ×1.00 | ×1.08 | ×1.16 | ×1.24 | ×1.36 | ×1.48 | ×1.60 |

各試合は D から始まり、**昇格を決めた一発から**威力が上がります。通常の有効打は6点。前の有効打と違う手、違う高さ、反撃にはそれぞれ4点を加算。迎撃、ライジングアッパー、バーストは各22点です。ただし、同じ技を続けると0点、二つ前の技に戻ると2点です。通常打は左右と高さの組み合わせで区別します。

最初の敵が顔を守る間に **I → J → U → K** を試してください。右胴、左顔、左胴、右顔の順で4種類の拳を使えます。最初に青い輪を待てば、右胴が迎撃に変わります。

有効打を約0.81秒以内につなぐと、ストレートからフック、アッパー、踏み込む強打へと動きが変わります。さらに続けばフックに戻ります。画面が止まっている時間は数えません。同じ手でも軌道は変わりますが、HIT数と連打倍率は左右交互に当てると伸びます。相手に防がれるか、自分が被弾すると途切れます。

得点から1.8秒後に毎秒10点ずつ下がります。相手が拳を引いてから打ち終わるまでと、ヒットストップ中は時計が止まるので、相手の動きを読んでから反撃できます。直撃は25点減。ガードで防げばこの減点はありません。直撃を受けたときと、自然減少で0点に戻ったときは技の履歴が消えます。

**以前のセーブを使う場合**　取得済みの能力は同じマスに残ります。「呼吸」は維持時間を3秒に延長。「軽量化」は左右と上下を同時に変える通常打に3点加算します（直近2打の繰り返しを除く）。「堅守」は重い拳を完全にガードできます。自動支援の2番目は、得点を持った状態で直撃を受けたときに一度だけ減点を防ぎます。

<details>
<summary>初戦で SSS を狙う手順（攻略情報）</summary>

1. 初期状態のまま F で交戦。最初の青い輪を待って U で迎撃します。
2. 体勢を崩した相手に J → K → U と続けます。命中時に次の拳を一つずつ予約すると間に合いやすくなります。ここで S、バーストは51%です。
3. 次の顔打ちを引き付け、S キーか ↓ で潜ります。頭上を通った直後に K でアッパーを返すと SS、バーストは100%になります。
4. L でバーストを当てると SSS で KO です。レベルや取得スキルが変わると、途中で倒し切る場合があります。

</details>

**Rank and damage** — Punch, block and evade freely. Even a blocked punch lets you queue the next one. Switch hands and targets, intercept, duck into a rising uppercut and finish with Burst. Rank goes from D to SSS, boosting clean hits up to ×1.60. Repeating the last move earns no points. Returning to the move from two hits ago earns only two. Incoming wind-ups and strikes pause rank decay.

**Try the first fight** — Press F and wait for the first high punch. Hit the blue ring on the body with U or I to intercept, or duck late with S / ↓ and fire a rising uppercut with J or K. You can also slip right with D. The arrow follows the current stance and may reverse. Unlock Scout for 2 LP next to Read or Lightweight to identify feints early. Use Reduce motion to keep the first-person view throughout the fight.

## 戦闘操作

戦闘では矢印の方向に合わせて、A / D、← / → または画面上の回避ボタンを押します。Space でガードすると、通常の攻撃は防げます。胴打ちとフロスト・ウォールの全打撃はガードしても被害の25%を受けます（端数切り上げ）。「堅守」を取るとこれも防げます。

押し続けると同じ方向への回避が最長5秒続きます。5秒を過ぎたら一度離して押し直します。長押し中でもパンチを出せば回避を解いて反撃できます。

短押しでも0.44秒間は回避できます。「残像」を取ると短押しは0.56秒に延びます。回避開始から0.17秒以内に正しい方向で敵の拳をかわすとジャスト回避になります。

| 操作 | キー | Action |
| --- | --- | --- |
| 前進 | W / ↑ | Move forward |
| 左右へ90度旋回 | A / D または ← / → | Turn left or right. Turn twice to go back. |
| 戦う・回収・足元の階段で移動 | F / Enter | Interact or use the stairs underfoot |
| 左右の顔打ち | J / K | Left / right to head |
| 左右の胴打ち | U / I | Left / right to body |
| 左右へ回避 | A / D または ← / → | Tap to slip or hold for up to 5 seconds. Release and press again to repeat. |
| 顔への拳をくぐる | S / ↓ | Tap to duck a high punch. Follow with J or K for a rising uppercut. |
| ガード | Space 長押し | Hold to block. Heavy attacks deal 25% damage through guard until you learn Brace. |
| バースト | L | Burst at 100% |
| マップ・スキル盤・図鑑 | M / G / R | Map, skills, field notes |
| メニュー・操作説明・消音 | Esc / slash / V | Pause, help, mute |

タッチ操作にも対応しています。迎撃、潜ってからのアッパー、バースト、KOでは、横から両機の動きが見えます。メニューの「画面揺れを抑える」をオンにすると、一人称のまま戦えます。進行はブラウザ内に保存されます。ファイル版と公開版の間でセーブは共有されません。保存を制限しているブラウザでは終了時に進行を失う場合があります。

## 設計と検証

- [設計書と調査編](DungeonBoxer-Design.pdf) にマップ、対戦相手、時間判定、LP と育成、検証結果、出典とプレイテスト案を収録しています。S09〜S10 は打撃演出、S11〜S12 は攻略資料の調査と迎撃・潜り、S13〜S14 はランクの得点と初戦の実例、S15〜S16 は B3F の全体図と遭遇戦、新機体の攻略です。攻略情報を含みます。
- [調査メモ](game/RESEARCH.md) に参考作と研究の根拠、仮説を記載しました。
- Node.js 22 以降で `npm ci`、`npm test`、`npm run balance -- --rank`、`npm run build` の順で実行します。戦闘の比較には機体ごとに5つの入力方針を用います。ビルド結果はルートの `index.html` です。
- `game/main.js` が画面と入力、`explore.js` が階段・戦闘の抽選・旧セーブの移行、`fight.js` が戦闘、`data.js` が階層と機体・スキル情報です。`strike.js` が打撃の軌道と停止時間、`impact.js` が命中演出、`view.js`、`station.js`、`boxer.js`、`viper.js`、`gloves.js`、`arena.js`、`ringside.js` が3D描画、`sound.js` がWeb Audioの音響です。
- 自動操作の比較は試合を楽しめるかどうかの測定を含みません。WebGL 2 が無効な場合は同一モデルを CPU で描画します。光沢や粒子表現を簡略化しており、低速端末では動作が遅くなる場合があります。GPU による描画が不安定な場合は、URL の末尾に `?renderer=cpu` を付けて切り替えられます。

## GitHub Pages

ビルド済みです。リポジトリの Settings → Pages → Deploy from a branch で main の /(root) を選ぶと、トップページから起動できます。[GitHub 公式手順](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

新規公開用の `publish.sh` も収録しています。Git と [GitHub CLI](https://cli.github.com/) を用意し、`gh auth login` で対象の個人アカウントへログインしてから `bash publish.sh --public` を実行すると、同アカウントに **公開** リポジトリ dungeon-boxer を新設して、ゲーム・ソース・設計書を登録し、Pages を有効にします。同名のリポジトリは更新しません。既に公開済みならこの操作は不要です。

## Dependencies

Three.js r180 (MIT), Barlow Condensed, Black Ops One and Rajdhani (SIL Open Font License 1.1). Their notices are in [THIRD_PARTY.txt](THIRD_PARTY.txt) and in the embedded licenses element of the game.
