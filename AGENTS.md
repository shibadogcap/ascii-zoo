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
