---
id: PATCH-001
target_plugin: code-animation
target_file: skills/code-animation-flash/SKILL.md
type: rule
status: pending
based_on: [L-001]
---

## 修改原因
基于经验 `L-001`（`sample_pulse_2026#shot2` / `EX-01`）：未显式规定相机缓动数值区间时，Flash 倾向回退线性插值。

## 修改前
```markdown
- 非 static 镜头请使用物理缓动曲线与过冲效果。
```

## 修改后
```markdown
- 所有非 static 镜头默认使用 `cubic-bezier(0.16, 1, 0.3, 1)` + `overshoot = 0.03`（范围 `0.02–0.05`），禁止线性插值。
```

## 预期效果
提升考题 `EX-01` 的 `motion_curve_corr`（目标 ≥ 0.90）与 `event_timing_error_s` 得分。
