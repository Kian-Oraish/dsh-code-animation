---
id: P-fg-glass-pass
name: 前景虚化玻璃横移掠过纵深强化
tags: [depth, foreground, bokeh, wipe]
shot_category: b_roll
emotion: [curious, build_up, tension]
energy_range: [3, 8]
sources:
  - sample_pulse_2026#shot1
status: candidate
---

## 一句话
在距离相机最近的 z 前景层放一块窄幅低透明度虚化几何条快速横掠画幅，强制拉出 3 层景深并与切点对齐。

## 什么时候用
- 镜头需要强化三维纵深（前/中/背三层）或借前景扫过触发 mask_wipe / follow_out_in 转场。

## 什么时候不用
- 当前景条覆盖面积超过画幅 30%（违反画面底线）或会长时间遮住可读文字时不要用。

## 参数范围
- duration：推荐 1.5s（范围 1.1–2.0s），其中前景入画到出画窗口 0.35–0.55s
- fg_opacity：推荐 0.24（硬上限 ≤ 0.28）
- fg_coverage_ratio：推荐 0.14（硬上限 < 0.30）
- fg_z_ratio：推荐 0.25 倍相机焦距，高斯模糊半径 10–16px

## 代码配方
```js
const passT = clamp((localT - 0.15) / 0.45, 0, 1);
const eased = 1 - Math.pow(1 - passT, 3);
fgGlass.x = lerp(-0.35, 1.35, eased); // 从左快速掠向右外
fgGlass.opacity = 0.24;               // 面积占画幅 14%，严禁 > 30%
```

## 验收标准
- tools/guard.mjs 通过：前景半透明遮盖面积 < 30%、可清晰分辨前/中/背 3 个深度层。
- 前景启动与主元素错开 ≥ 0.15s，且元素重叠检测 overlap === 0。

## 反例
- 前景层占满整屏 60% 面积，变成大面积半透明雾层拉低主标题对比度（违反 < 30% 与对比度 ≥ 7:1 底线）。
