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

表情アニメーション（まばたき、笑顔の目アーチ、睡眠時の閉じ線）は`materials.face`に目（`eyes`）、鼻（`nose`）、口（`mouth`）、眉斑（`brow`）、耳の内側（`earInner`）を設定するだけで自動的に機能します。模様を付けたい場合は`materials.markings`に`belly`、`chest_front`、`paws`、`head_plane`、`head_region`、`stripe_sin`、`sphere_patch`、`ellipsoid_region`、`tail_outer`、`tail_segment`などのルールを優先順に記載してください。

動く尻尾に色分けを付けるときは注意が必要です。狐の白い尾先や三毛猫の尻尾模様のように姿勢や揺れに合わせて形が変わる部位へ`ellipsoid_region`や`sphere_patch`を使うと、居眠り時や揺動時に模様が外れます。連動させたい場合は、尾芯のパラメータ範囲`minT`〜`maxT`（`0.0`〜`1.0`）で塗り分ける`tail_segment`（巻き尾なら`tail_outer`）を指定してください。

`variants`には最低1種類のバリエーションと必須の`palettes.day`を用意します。`morning`、`sunset`、`night`、`light`は省略しても`day`から自動計算されますが、夕焼けや夜間の色味を作り込む場合は個別に`[r, g, b]`配列を明記できます。

## 4. バリエーション造形差分・歩容・水陸両棲調整

エンジンのソースコードを変えなくても、`variants`配下や`rig`／`behavior`配下のJSON設定だけで、バリエーションごとの体型差分や立体的な動きを制御可能です。

- **バリエーションごとの造形差分（`variants.<id>`）**: 配色に加えて、`sizeScale`（体格倍率）、`partOverrides`（既存パーツの`hidden: true`非表示や座標・半径の上書き）、`extraParts`（出目金のような追加パーツ配列）、`faceOverrides`（目・鼻の位置上書き）、`tailOverride`（尾の長さや広がり上書き）を指定できます。
- **四足のギャロップ／バウンド歩容（`rig.quadruped.gait`）**: `mode`に`"walk"`（既定）、`"gallop"`、または`"bound"`を指定します。`boundStride`で前後脚の伸縮ストライド倍率、`boundSpineFlex`で背骨のアーチしなり量、`boundLeadLag`で左右脚の位相差（`0.0`〜`0.14`）を調整してください。`gallopThreshold`は`zoomiesSpeed`より十分低く設定し、俊敏な動物では`cruiseSpeed`の上限〜バースト速度付近に置くと自然な駆け足へ移ります。あわせて`dayWeights`の`morning`・`day`・`sunset`へ適度に`zoomies`を入れ、「おまかせ」表示でもギャロップが出るようにします。
- **尻尾の姿勢連動（`geometry.tail`）**: `s_curve`や四足動物の`plume`は、`zoomies`で後方へ流れ、`sit`・`nap`では`napFloorCurl`（四足は既定有効、鳥類など非接地尾は`hover`側で無効）により地面に沿って丸まります。鳥類の尾羽を`plume`で作る場合は短い`length`を指定し、姿勢で不自然に垂れない構成にしてください。
- **3D遊泳・水陸両棲と接地影（`rig.swim` / `rig.aquatic` / `bounds.shadow`）**: `swim`の魚類は`bounds.shadow.enabled`を`false`に設定してください。ペンギンのように陸上では`biped`、水中背景では自動潜水する`rig.aquatic`は、陸上用に`enabled: true`を保ったまま`swimSpeed`・`swimPose`・`preferWater`を設定します。潜水中の接地影はエンジン側で自動的に非表示になります。
- **3D飛行・滑空と止まり木（`rig.hover` / `behavior.canPerch`）**: `hover`の動物は`flightAltitudeRange`、`glideBoost`（滑空中の加速倍率）、`foldedWingTip`を設定すると斜め離着陸と滑空を行います。また背景の`space.perches`を利用する場合、`hover.canPerch: true`にすると鳥類が高い足場に止まり、四足動物でも`behavior.canPerch: true`（`perchChance`、`maxPerchLift`）を設定すると切り株や家具へ放物線ジャンプで飛び乗ります。
- **自然な速度揺らぎ**: `behavior.paceVariation`で巡航速度の緩急を、`behavior.burstChance`で時折走るダッシュ頻度を設定できます。

休息や遊びを自然に見せるため、`rig.poses`には`sit`、`nap`、`sniff`、`stretch`、`stalk`の目標関節座標を設定してください。ボール投げへの反応は`behavior.ballReaction`で指定し、`fetch`、`bat`、`curious`、`flee`、`ignore`から選べます。時間帯別の行動比率は`behavior.dayWeights`に重みを持たせてください。

## 5. 検証とクロスエンジン確認

編集が完了したら、スキーマ検証とTypeScript版・Rust版の両プレビューで仕上がりを確認します。小さな細部まで確認するときは、`--size`で拡大表示したり、`--sheet`で全毛色・多角度のカラーSVGコンタクトシートを書き出して見比べたりしてください。

```bash
node tools/validate.mjs
node tools/preview.mjs --animal=<id> --background=outdoor --size=1.8 --cols=96 --rows=30
node tools/preview.mjs --animal=<id> --behavior=zoomies --frames=12 --background=outdoor
node tools/preview.mjs --animal=<id> --behavior=nap --size=1.8 --cols=80 --rows=24
node tools/preview.mjs --animal=<id> --sheet=/tmp/check-<id>.svg
/data/ascii-engine/crates/ascii-engine-tui/target/release/ascii-engine --zoo=. --animal=<id> --background=outdoor --size=72x22 --still --plain
```

`aquatic`特性を持つ動物の場合は、`--background=aquarium`と`--background=shore`の両方で水中時にドロップシャドウが出ていないかも確認してください。キャラクターが小さすぎる場合は`defaultSize`や各パーツ半径を見直し、目や鼻が埋もれる場合は頭表面より少し外側へ座標を出して再度確認します。最後に統合パックを再生成し、`docs/assets/ascii-zoo.iife.js`も同期して作業完了です。

```bash
node tools/build-pack.mjs
```
