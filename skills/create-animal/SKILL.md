---
name: create-animal
description: ascii-zoo用の新しい3D SDF動物スペック（animals/<id>/animal.json）を設計・検証・プレビューする手順
---

# 新しい動物の追加手順

このスキルは、`ascii-zoo`に新しい動物キャラクターを宣言的JSONとして追加するときの標準手順を定めます。TypeScriptとRustのエンジン本体には手を加えず、`animal.json`の編集のみで完結させてください。

## 1. ひな形の生成

はじめに生き物の動き方に合わせて`locomotion`を4種類から1つ選択します。

| locomotion | 対象となる生き物 | 動きの特徴 |
| --- | --- | --- |
| `quadruped` | 犬、猫、狐、鹿など | 4本脚の逆運動学と速歩・駆け足 |
| `biped` | ペンギン、鳥類、二足動物 | 左右交互のステップ、よちよち揺れ、フリッパー翼 |
| `swim` | 金魚、熱帯魚、クジラなど | 背骨のうねり運動、胸びれ・背びれ、上下の浮遊 |
| `hover` | 小鳥、蝶、妖精など | 羽ばたき、空中浮遊、着地用の止まり脚 |

選択が決まったら、次のコマンドでディレクトリと`animals/<id>/animal.json`を生成します。

```bash
node tools/scaffold.mjs animal <id> --locomotion=<quadruped|biped|swim|hover> --ja=日本語名
```

## 2. 座標系とプロポーションの設計

3D空間の基準長は体格スケール1単位（体長およそ0.6から0.9、高さ0.4から0.85程度）です。`+X`が正面（顔の向き）、`+Y`が上方向（地面は`Y = 0`、`pawY`はおよそ`0.03`）、`+Z`が右側にあたり、`mirrorZ: true`を指定すると左右（`±Z`）に対称配置されます。

パーツ配列（`geometry.parts`）では用途に応じた3種類の座標空間を切り替えます。胴体や首は関節位置（`hip`、`waist`、`chest`、`neckMid`、`head`、`tailBase`）に`offset`を足す`space: "body"`で組み上げてください。頭部・鼻・くちばし・顎などは`head`関節を原点として首振り（`headPitch`と`headYaw`）に追従する`space: "head"`へ配置し、耳は付け根`pivot`を原点とする`space: "ear"`へ置きます。耳の内側を凹ませたい場合は`carve`を追加します。

滑らかに結合したい部分は`op: "smin"`とブレンド半径`k`（`0.02`から`0.11`程度）を使い、鼻や独立パーツのように境界を残したい部分は`op: "union"`を指定してください。

## 3. 配色・顔パーツ・模様の設定

色定義である`materials.slots`には、必ず`"primary"`（`isPrimary: true`）と`"ink"`（`isInk: true`）を含め、全体で2個以上16個以内で定義します。

表情アニメーション（まばたき、笑顔の目アーチ、睡眠時の閉じ線）は`materials.face`に目（`eyes`）、鼻（`nose`）、口（`mouth`）、眉斑（`brow`）、耳の内側（`earInner`）を設定するだけで自動的に機能します。模様を付けたい場合は`materials.markings`に`belly`、`chest_front`、`paws`、`head_plane`、`head_region`、`stripe_sin`、`sphere_patch`、`ellipsoid_region`、`tail_outer`などのルールを優先順に記載してください。

`variants`には最低1種類のバリエーションと必須の`palettes.day`を用意します。`morning`、`sunset`、`night`、`light`は省略しても`day`から自動計算されますが、夕焼けや夜間の色味を作り込む場合は個別に`[r, g, b]`配列を明記できます。

## 4. 行動設定とポーズ調整

休息や遊びを自然に見せるため、`rig.poses`に`sit`、`nap`、`sniff`、`stretch`、`stalk`の目標関節座標を設定してください。ボール投げへの反応は`behavior.ballReaction`で指定でき、`fetch`（くわえて持ち帰る）、`bat`（叩き返す）、`curious`（近寄って眺める）、`flee`（逃げる）、`ignore`の中から選べます。昼夜で休む頻度や散歩の頻度を調整したいときは`behavior.dayWeights`に各行動の重みを持たせてください。

## 5. 検証とクロスエンジン確認

編集が完了したら、スキーマ検証とTypeScript版・Rust版の両プレビューで仕上がりを確認します。

```bash
node tools/validate.mjs
node tools/preview.mjs --animal=<id> --background=outdoor --cols=72 --rows=22
/data/ascii-engine/crates/ascii-engine-tui/target/release/ascii-engine --zoo=. --animal=<id> --background=outdoor --size=72x22 --still --plain
```

キャラクターが小さすぎる場合は`defaultSize`や各パーツ半径を見直し、目や鼻が埋もれる場合は頭表面より少し外側へ座標を出して再度確認します。最後に統合パックを再生成して作業完了です。

```bash
node tools/build-pack.mjs
```
