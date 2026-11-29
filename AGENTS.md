# ascii-zoo エージェント作業ガイド

このリポジトリは、`ascii-engine`（TypeScriptとRustで共通利用する3D SDF ASCII描画エンジン）に読み込ませる動物データと背景データを宣言的JSONとして管理します。エージェントや開発者は、エンジンのソースコードを一切変更せずに、このリポジトリ内のJSONファイルを追加・編集するだけで新しい動物や背景を公開できます。

## ディレクトリ構成

| パス | 役割 |
| --- | --- |
| `schemas/` | `animal.schema.json`と`background.schema.json`を格納し、`ascii-engine/schemas/`と同一内容を維持 |
| `animals/<id>/animal.json` | 動物1種類ごとの形状・骨格リグ・配色・行動定義 |
| `backgrounds/<id>/background.json` | 背景1種類ごとの空間定義・テーマ配色・レイヤ構成 |
| `templates/` | 4つの移動方式（四足歩行・二足歩行・遊泳・飛行）と背景の最小ひな形 |
| `tools/` | 検証・ひな形生成・ヘッドレスプレビュー・パック生成用Node CLI群 |
| `skills/` | エージェント向け制作手順書（`create-animal`と`create-background`） |
| `dist/` | `tools/build-pack.mjs`が出力する統合パック一式 |

## 基本ルール

データ追加と検証の整合性を保つため、編集時は次の原則を守ってください。

まず、`id`とディレクトリ名はどちらも正規表現`^[a-z0-9][a-z0-9_-]{0,31}$`に一致させ、必ず同一文字列に揃えます。また、`__proto__`、`constructor`、`prototype`などの禁止キーや、NaN・Infinityのような非有限数はJSON内に含めないでください。

次に、ファイルを作成または編集したら`node tools/validate.mjs`を実行し、スキーマ違反や範囲外の数値がないか確認します。あわせて`node tools/preview.mjs`（TypeScript版）と`ascii-engine --zoo=. --still --plain`（Rust版）の両方で描画崩れがないか見比べてください。最後に`node tools/build-pack.mjs`を実行し、`dist/`内の`zoo-pack.json`、`index.js`、`index.d.ts`、`ascii-zoo.iife.js`を最新化します。

## 制作ワークフロー

動物を新しく追加する場合は`skills/create-animal/SKILL.md`の手順に従ってください。背景を新しく追加する場合は`skills/create-background/SKILL.md`を確認しながら作業を進めると迷いません。ゼロから手書きするよりも、`node tools/scaffold.mjs`でひな形を生成し、座標調整と`node tools/preview.mjs`による視覚確認を小さく繰り返す進め方が確実です。

## 品質チェックとよくある落とし穴

動物の動きや見た目を安定させるため、公開前に次の項目も確認してください。

### 水中・水陸両棲のドロップシャドウ

`swim`の動物は`bounds.shadow.enabled`を`false`に設定します。ペンギンのような水陸両棲（`rig.aquatic`）では陸上用に`enabled: true`を残し、エンジン側が潜水中に影を自動消去します。`aquarium`と`shore`の双方で、水中描画に影が混ざらないか確認してください。

### 四足のギャロップ発動と行動ウェイト

`gallopThreshold`は`zoomiesSpeed`より十分低く設定します。俊敏な動物で高速巡航バースト時にも駆け足へつなげたい場合は、`cruiseSpeed`上限付近から少し上に`gallopThreshold`を置いてください。さらに`dayWeights`の`morning`・`day`・`sunset`へ適度に`zoomies`を配分し、「おまかせ」再生や複数時間帯でもギャロップが現れるようにします。`minTurnRadius`と合わせて、`--behavior=zoomies --frames=12`で途中歩行へ落ちないか確認してください。

### 尻尾の姿勢連動と追従模様

`s_curve`（猫系）や`plume`（狐系・鳥類）では、静止歩行時だけでなく`zoomies`・`sit`・`nap`・`stretch`の5姿勢を確認します。四足動物の`plume`は`napFloorCurl`で座り・居眠り時に地面へ自然に沿い、`runBlend`で疾走時に後ろへ流れます。尾先や途中の斑点を塗り分けるときは、動的な尾芯に沿って判定する`tail_segment`（巻き尾なら`tail_outer`）を使い、座標固定のルールが居眠り時に外れないようにしてください。速度変化や状態遷移を含む連続フレームで、尻尾が胴体へ刺さったり急に跳ねたりしないかも要確認です。

### スキーマと公開アセットの同期

`schemas/`を変更したときは`../ascii-engine/schemas/`と完全に同一内容を維持します。パックを再生成したあとは、`docs/assets/ascii-zoo.iife.js`とエンジンの`ascii-engine.iife.js`も同じビルドに揃えてください。
