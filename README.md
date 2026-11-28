# ascii-zoo

`ascii-zoo`は、TypeScript版とRust版の`ascii-engine`で共通利用できる宣言的JSON形式の動物・背景データ集です。動物や背景の定義をJSONとして管理しているため、エンジン側のソースコードを変更せずに新しいキャラクターやシーンを追加できます。

## 収録データ

現在収録している動物データ（`animals/`）は次の7種類です。

| ID | 名称 | 移動方式 | 主な特徴とバリエーション |
| --- | --- | --- | --- |
| `shiba` | 柴犬 | `quadruped` | 巻き尾と裏白模様・ギャロップ駆け足を持つ柴犬（`aka`、`kuro`、`shiro`、`goma`） |
| `cat` | 猫 | `quadruped` | S字尾と猫パンチ反応・家具への跳び乗りを持つ猫（`cha`、`kuro`、`shiro`、`mike`） |
| `penguin` | ペンギン | `biped` / `aquatic` | 陸上のよちよち歩きと水中のフリッパー遊泳を切り替えるペンギン（`emperor`、`adelie`、`chick`） |
| `goldfish` | 金魚 | `swim` | うねる背骨と出目・長尾などのバリエーション造形を持つ金魚（`wakin`、`demekin`、`calico`） |
| `fox` | 狐 | `quadruped` | 細身の体・尖った鼻先・白い尾先のふさふさ尾を持つ狐（`aka`、`yuki`、`gin`） |
| `owl` | フクロウ | `hover` | 斜め離着陸と滑空・羽角の有無（ミミズク／シロフクロウ）を持つ鳥（`mori`、`shiro`、`mimizuku`） |
| `rabbit` | ウサギ | `quadruped` | 長い立ち耳・背中を伸縮させる高速バウンド跳躍を持つウサギ（`shiro`、`chairo`、`kuro`） |

背景データ（`backgrounds/`）は次の5種類を収録しています。

| ID | 名称 | 空間種別 | 主な構成要素 |
| --- | --- | --- | --- |
| `outdoor` | 東京の空と丘 | `perspective_ground` | 太陽・月・雲・丘陵・切り株や杭の止まり木・前景の草・天気連動 |
| `shore` | 海辺の入江 | `perspective_ground` | 奥の砂浜と波打ち際・手前の水中断面・水陸両棲と魚が共存する海岸 |
| `room` | 日当たりのいい和室 | `perspective_ground` | 1点透視の畳と天井・雪見障子・座布団・ちゃぶ台（飛び乗り可）・前景盆栽 |
| `aquarium` | 水槽 | `open_volume` | 1点透視のLEDフード水槽・水面メニスカス・光の筋・前後景の海藻・夕景テーマ |
| `blank` | シンプル無地 | `perspective_ground` | キャラクターの造形を引き立てる無地スタジオ |

## 見本ページ

`docs/`配下をGitHub Pagesとして公開しており、[ascii-zoo.shibadogcap.com](https://ascii-zoo.shibadogcap.com)で各動物をブラウザ上から観察できます。動物や毛色の切り替えをはじめ、背景・時間帯・天気・全員集合モードや埋め込みコードの取得にも対応しました。右上の「検査」ボタンを開くと、サイズ変更・セル高さ・一時停止やコマ送り・角度回転・スタジオ拡大・カラーSVG保存を利用できます。

## エージェント向け制作基盤

新しい動物や背景を追加する際は、`templates/`のひな形、`skills/`の手順書、および`tools/`のCLIを利用できます。全体ルールは`AGENTS.md`、動物制作ガイドは`skills/create-animal/SKILL.md`、背景制作ガイドは`skills/create-background/SKILL.md`をご確認ください。

## よく使うコマンド

検証、ひな形生成、TS・Rust双方でのプレビュー、統合パック生成を一連のコマンドで行えます。

```bash
# 全データのスキーマと構造を検証
node tools/validate.mjs

# 新しい動物や背景のひな形を作成
node tools/scaffold.mjs animal fox --locomotion=quadruped --ja=狐
node tools/scaffold.mjs background beach --ja=砂浜

# TypeScriptヘッドレスエンジンでサイズ拡大プレビュー
node tools/preview.mjs --animal=penguin --variant=emperor --background=room --size=1.8 --cols=96 --rows=30

# 全バリエーション×ポーズ・角度のカラーSVGコンタクトシートを出力
node tools/preview.mjs --animal=rabbit --sheet=/tmp/rabbit-sheet.svg

# 単一シーンをカラーSVGとして書き出し
node tools/preview.mjs --animal=owl --background=room --theme=night --svg=/tmp/owl-night.svg

# Rustエンジンで複数匹のキャストプレビュー
ascii-engine --zoo=. --cast=shiba:aka,cat:mike,penguin:emperor --background=outdoor --size=90x28 --still

# WebおよびESM向け統合パックdist/の再生成
node tools/build-pack.mjs
```

## ライセンス

MIT Licenseのもとで公開しています。詳細は`LICENSE`ファイルをご確認ください。
