# 能力包经验条目（lessons.md）

- id：L-001
- 现象：当 P4 未强制从 `P-light-sweep-guide` 的 `codeRecipe` 拷贝缓动公式时，Flash 容易退回使用线性 `lerp`，导致 `motion_curve_corr` < 0.50。
- 根因：提示词只写“有物理感过冲”，没有把具体 `cubic_bezier` 与 `overshoot = 0.03` 前置到步骤里。
- 规律：所有非 static 镜头必须在提示词与工单中直接给出具体缓动曲线与过冲幅度数值，并配合 `examples/` 正例。
- 证据：sample_pulse_2026#shot2 / EX-01
- 影响范围：所有 camera_move !== ["static"] 的镜头
