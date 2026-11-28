---
name: create-background
description: ascii-zoo用の新しい背景シーン定義（backgrounds/<id>/background.json）を設計・検証・プレビューする手順
---

# 新しい背景の追加手順

このスキルは、`ascii-zoo`に新しい背景シーン（屋外・室内・海中・スタジオなど）を宣言的JSONとして追加するための手順を定めます。エンジンのコードを変更せず、`background.json`の編集のみでTypeScript版とRust版の両方で描画できます。

## 1. ひな形の生成

次のコマンドで`backgrounds/<id>/background.json`のひな形ファイルを作成してください。

```bash
node tools/scaffold.mjs background <id> --ja=背景の日本語名
```

## 2. 空間（space）の定義

`space`オブジェクトでは背景とキャラクターの遠近関係を定義します。接地型フィールドなら`kind`に`"perspective_ground"`を、水中や空中のような立体空間なら`"open_volume"`を指定してください。

地平線・水面・壁下端の位置を表す`horizonY`（`0.05`から`0.85`）と床下端を表す`floorBottomY`（`0.4`から`0.99`）は、必ず`floorBottomY > horizonY + 0.04`となる関係にしてください。`perspPow`（`0.4`から`3.0`）には奥行きの遠近カーブ指数を、`scaleRange`には奥と手前でのキャラクター倍率（たとえば`[0.42, 1.2]`）を設定します。

水中領域や高台の止まり木を持たせる場合は、`space`内に次の2項目を利用してください。

- **`space.water`**: 水域の種類を指定します。全域水中なら`mode: "all"`、`shore`のように手前側だけを水中断面にする場合は`mode: "front"`と汀線奥行き`shoreZ`（例：`0.44`）、波振幅`shoreWaveAmp`、水面`surfaceY`、遊泳範囲`depthRange`を指定します。エンジンは水陸の境界を自動判定し、魚類・陸生動物・両棲動物の行動領域と潜水切替を制御します。
- **`space.perches`**: 鳥や跳躍動物が乗れる足場配列です。各要素に`id`、`x`、`z`、`y`、`width`、対象`kinds`（`"bird"`・`"jump"`・`"any"`の配列）を指定します。同じ`x`・`z`に`ascii_props`（`z`指定付き）を置くと、動物の奥行きに応じて前後関係が自動で揃います。

## 3. 時間帯テーマと環境機能

`astronomy.enabled`を`true`にすると、`defaultLat`、`defaultLon`、`defaultTzOffsetMin`の現地時刻から太陽と月の位置を計算し、`morning`、`day`、`sunset`、`night`の各テーマへ自動で切り替わります。また`weather.enabled`を`true`にすれば、Open-Meteoのライブ天気や手動天気（`clear`、`cloudy`、`rain`、`snow`）に応じて雲量や雨雪エフェクトを連動させることも可能です。

`themes`には必須キーである`day`の中に`isDark`（真偽値）、`background`（`#rrggbb`）、`monoInk`（`[r, g, b]`）を含めます。`skyTop`、`ground`、`celestial`などの補助スロットや他時間帯のパレットは省略しても自動補完されます。

## 4. レイヤスタック（layers）の組み立て

`layers`配列（最大32要素）に背景パーツを順番に組み込んでください。

| layer.type | 主な役割と指定できるオプション |
| --- | --- |
| `sky_gradient` | 地平線までの空グラデーション（`useTimeCurves`、`densityTop`、`densityBottom`） |
| `stars` | 星空と流れ星（`count`、`shootingStar`、表示時間帯`themes`） |
| `celestial` | 太陽と月（実天体位置のほか`fixedSun`・`fixedMoon`） |
| `clouds` | 流れるASCII雲（`stretch`、`thresholdOffset`） |
| `hills` | 遠景・近景の丘陵（`far`・`near`カーブ、`crestGlyphs`、`fillFar`、`fillNear`） |
| `water_surface` | 波立つ水面と光の筋（`surfaceY`、`causticRays`、`rayCount`） |
| `tank_frame` | 1点透視のガラス水槽フレーム、LEDフード、水面メニスカス、砂底の光模様 |
| `shoreline` | 奥の砂浜と波打ち際、手前の水中断面・波紋・水底（`space.water.mode: "front"`用） |
| `seaweed` | 揺れる海藻（`strands`に`z`または`foreground: true`を指定可能） |
| `room_frame` | 幅木、床模様（`tatami`/`wood`/`tile`/`plain`）、外景付きの窓枠`window` |
| `ground_scatter` | 遠近密度付きの草花・砂粒・小石 |
| `horizon_line` | 破線の地平線 |
| `motes` | 蛍（`firefly`）、気泡（`bubble`）、埃・花びら（`dust`/`petal`）の浮遊粒子 |
| `precipitation` | 雨脚、水面の波紋、雪片、積雪パッチ |
| `ascii_props` | 岩、サンゴ、切り株、ちゃぶ台、盆栽などの小物（`z`で遠近ソート、`foreground: true`で最前景配置。24行・48文字以内） |

## 5. 検証とプレビュー確認

時間帯テーマごとの文字コントラストや小物の配置ズレがないかを確認するため、複数の組み合わせで検証と描画確認を実施します。

```bash
node tools/validate.mjs
node tools/preview.mjs --animal=shiba --background=<id> --theme=day --cols=80 --rows=24
node tools/preview.mjs --animal=cat --background=<id> --theme=night --cols=80 --rows=24
/data/ascii-engine/crates/ascii-engine-tui/target/release/ascii-engine --zoo=. --animal=shiba --background=<id> --theme=day --size=80x24 --still --plain
```

`ascii_props`が畳やタイルの区切り線に干渉する場合は`x`・`y`座標を調整してください。確認が終わったら最後に`node tools/build-pack.mjs`で統合パックを更新します。
