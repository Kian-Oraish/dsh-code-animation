---
id: P-light-sweep-guide
name: 环绕推近加动态扫光视线引导
tags: [threejs, orbit, push_in, sweep, match_cut]
shot_category: hero
emotion: [awe, release]
energy_range: [5, 9]
sources:
  - sample_pulse_2026#shot2
  - apple_vision_pro_2023#shot12
status: verified
---

## 一句话
相机顺时针环绕并微幅推近主体，同时让条形光源沿主体边缘单调扫过，将高光落点精准停在下一镜切换焦点上。

## 什么时候用
- 需要在 1.5–2.6s 内展示核心模块或产品界面的三维质感与高潮亮度峰值。
- 需要用光斑运动做 match_cut 视线引导进入下一片段。

## 什么时候不用
- 需要快速节奏切换（时长 < 1.0s）或纯静态字卡落版时不要用。

## 参数范围
- duration：推荐 1.8s（范围 1.4–2.6s）
- fov：推荐 35（范围 28–42）
- orbit_deg：推荐 18°（范围 12°–28°）
- push_in_ratio：推荐 0.16（范围 0.10–0.22）
- overshoot：推荐 0.03（范围 0.02–0.05）
- cubic_bezier：`[0.16, 1, 0.3, 1]`（expo_out 变体）

## 代码配方
```js
// 从 P-light-sweep-guide 推荐值起步，t ∈ [0, 1]
function easeExpoOvershoot(t, overshoot = 0.03) {
  const base = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  return base + Math.sin(t * Math.PI) * overshoot * t;
}
// camera orbit_cw + push_in:
const p = easeExpoOvershoot(localT / duration, 0.03);
camera.fov = 35;
camera.position.set(
  lerp(1.25, 0.35, p),
  lerp(0.22, 0.14, p),
  lerp(3.2, 2.55, p)
);
lightSweepPos.x = lerp(-1.2, 0.72, p); // 扫光落点对齐下镜焦点
```

## 验收标准
- camera_move 包含 push_in 与 orbit_cw，且相邻帧位置单调变化非线性（motion_curve_corr ≥ 0.80）。
- 全帧平均亮度 ≥ baseline 的 85% 且近黑像素比例 ≤ 0.35（tools/guard.mjs 通过）。
- 扫光高潮与镜头停顿落在 beats 指定时间 ±0.10s 内；发光体总数 ≤ 2。

## 反例
- 只改 `camera.fov` 缩放（zoom）而不移动相机坐标，导致前中背景没有视差，观感退化为平面放大。
- 扫光停在画面边缘外或与下一镜核心元素错开 > 0.12 画幅宽度，导致 match_cut 失效。
