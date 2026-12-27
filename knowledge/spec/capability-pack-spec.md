# 能力包规范 v1（Capability Pack Spec）

> 这是两个插件之间的**接口合同**：
> - **拆片插件**（新插件）按本规范**产出**能力包；
> - **代码动画插件**（现有插件）按本规范**导入和使用**能力包。
>
> 两份交接提示词都会引用这份文件。本规范由拆片插件维护，修改时升级版本号（v1 → v2），并保持向下兼容。
> 用法：把本文件放到两个插件都能读到的位置，例如 `【共享目录】/capability-pack-spec.md`。

```markdown
# 能力包规范 v1

## 1. 能力包是什么

能力包不只是"资料库"，它是一次"备课"的全部成果，包含 7 类内容。
每一类对应执行模型（DeepSeek Flash）的一种能力提升方式：

| 类别 | 目录 | 作用 | 执行模型怎么用 |
|---|---|---|---|
| 词表 | vocab.json | 统一术语 | 所有分析和设计只能使用这些词 |
| 拆片档案 | films/ | 每支原片的逐镜头结构化分析 | 写创意脚本时引用结构、节奏、色彩 |
| 手法卡片 | patterns/ | 可复用的镜头手法：什么时候用、参数、代码配方、验收标准 | 设计镜头时查表选用，制作时以配方为起点 |
| 标定数据 | calibration.json | 从优秀原片统计出的数值标准 | 替换插件里拍脑袋定的阈值 |
| 示范样例 | examples/ | "镜头描述 → 可运行代码"的成对样例 | 作为提示词中的正例（few-shot） |
| 考题 | exams/ | 带参考答案和评分标准的复刻题 | 用来自测插件能力，比较改进前后 |
| 经验补丁 | lessons/ | 从复刻练习中总结的规律，以及对插件提示词的修改提案 | **人工批准后**才合并进插件 |

## 2. 目录结构

capability-pack/
├── manifest.json
├── vocab.json
├── index.json
├── calibration.json
├── films/<film_id>/
│   ├── meta.json
│   ├── shots.jsonl
│   ├── metrics.json
│   ├── code_map.json          # 仅当原片附带源代码时存在（见 6.2）
│   ├── contact.png
│   └── shots/<shot_no>/       # 低分辨率关键帧和胶片条
├── patterns/<pattern_id>.md
├── examples/<example_id>/
│   ├── spec.json              # 镜头描述（字段同 shots.jsonl）
│   ├── code.js                # 可运行的参考实现
│   ├── render.png             # 实现渲染出的关键帧
│   └── notes.md               # 关键写法说明
├── exams/<exam_id>/
│   ├── question.json          # 题面：镜头描述 + 时长 + 约束
│   ├── reference/             # 原片的关键帧和客观指标
│   └── rubric.json            # 评分标准（见 6.4）
└── lessons/
    ├── lessons.md             # 经验条目
    └── patches/<patch_id>.md  # 对代码动画插件的修改提案

## 3. manifest.json

{
  "spec_version": "1",
  "pack_version": "0.3.0",
  "created_at": "2026-11-21T18:00:00+08:00",
  "films": ["apple_vision_pro_2023", "linear_launch_2024"],
  "counts": {"shots": 86, "patterns": 14, "examples": 9, "exams": 6, "patches_pending": 3},
  "executor_model": "deepseek-flash",
  "vision_model": "【视觉模型名】",
  "changelog": ["0.3.0：新增 linear_launch_2024；P-light-sweep-guide 升级为 verified"]
}

pack_version 采用语义化版本：新增内容升次版本号，修改已有字段含义升主版本号。

## 4. 词表 vocab.json
所有分析和设计只能使用词表里的词。至少包含：
- shot_size：extreme_wide / wide / full / medium / close / extreme_close / macro
- camera_move：static / push_in / pull_out / pan_left / pan_right / tilt_up / tilt_down / orbit_cw / orbit_ccw /
  crane_up / crane_down / dolly_track / follow / fly_through / handheld / whip / zoom / oner（一镜到底）
- composition：center / rule_of_thirds_left / rule_of_thirds_right / diagonal / symmetric / negative_space / frame_in_frame
- transition：hard_cut / cut_on_action / match_cut / whip_pan / fly_through / mask_wipe / morph / light_flash /
  dip_to_black / cross_dissolve / follow_out_in
- shot_category：hero / a_roll / b_roll / title_card / transition_bridge（与任务 5 的分组一一对应）
- layer_role：hero / secondary / supporting / decoration / foreground_pass / background
- motion_easing：linear / ease_out / ease_in_out / expo_out / spring_overshoot / anticipation
- text_treatment：full_screen_card / in_space_3d / occluded / kinetic_per_char / kinetic_per_word / caption_small / none
- emotion：calm / curious / tension / build_up / release / awe / confident / playful
- light：key_rim_fill / top_strip / volumetric / glow_only / backlit / sweep / practical
每个词附一句中文定义和一个判别标准，例如：
"push_in：相机沿视线方向移向主体，背景同步产生视差（区别于 zoom：zoom 没有视差）"。

## 5. 拆片档案与手法卡片

### 5.1 films/<film_id>/shots.jsonl 单条格式（字段名固定，枚举值必须来自 vocab）
{
  "film_id": "apple_vision_pro_2023", "shot_no": 12,
  "t_in": 23.40, "t_out": 25.10, "duration": 1.70,
  "shot_category": "hero",
  "shot_size": "close",
  "camera_move": ["push_in", "orbit_cw"],
  "camera_detail": "从主体右前方 30° 开始，1.7s 内顺时针绕约 20°，同时推近约 15%，末尾约 3% 过冲",
  "composition": "rule_of_thirds_right",
  "layers": {"foreground": "虚化玻璃边缘从左向右掠过（约 0.4s）", "midground": "主体：金属边框，有扫光", "background": "深灰渐变，有极弱的光斑"},
  "elements": [
    {"id": "frame", "role": "hero", "enter": "已在画面中", "exit": "持续到下一镜", "motion": "静止，只被光扫过"},
    {"id": "light_sweep", "role": "secondary", "enter": 23.6, "exit": 24.5, "motion": "左上 → 右下，expo_out"}
  ],
  "interaction_chain": "相机环绕 → 光源相对角度改变 → 边框出现扫光 → 扫光终点落在下一镜按钮的位置",
  "text_treatment": "none", "text_content": "",
  "light": ["key_rim_fill", "sweep"],
  "palette": ["#0B0C0E", "#3A3F47", "#E8ECF2"],
  "emotion": "awe", "energy": 6,
  "transition_out": "match_cut",
  "transition_detail": "扫光终点 = 下一镜按钮位置，用视线引导完成匹配剪辑",
  "purpose": "展示材质的精密感，并把视线引向下一镜",
  "code_recipe": {
    "approach": "threejs",
    "steps": [
      "PerspectiveCamera fov 35，初始位置 (1.2, 0.2, 3.0)，目标点 (0, 0, 0)",
      "1.7s 内贝塞尔插值到 (0.4, 0.15, 2.5)，曲线 [0.16, 1, 0.3, 1]，末尾 3% 过冲",
      "MeshPhysicalMaterial metalness 1、roughness 0.25，加环境贴图",
      "扫光：RectAreaLight 沿路径移动，或者用 shader 高光带，uv 偏移随 t 变化",
      "前景玻璃：z = 0.8 的平面，透明度 0.3，处于焦外，以 2.5 单位/秒横移"
    ],
    "key_params": {"duration": 1.7, "overshoot": 0.03, "fov": 35, "dof_focus": "frame"}
  },
  "reusable_patterns": ["P-light-sweep-guide", "P-fg-glass-pass"],
  "confidence": "high"
}

meta.json：整体结构（每幕起止和作用）、能量曲线、镜头时长统计、转场分布、景别分布、色彩脚本、文字策略、"最值得学的 5 个点"（每点引用镜头编号）。
metrics.json：脚本测得的逐镜头与全片客观数据（见拆片插件的测量步骤）。

### 5.2 手法卡片 patterns/<pattern_id>.md
frontmatter：id / name / tags / shot_category / emotion / energy_range / sources（影片#镜头）/ status（verified 或 candidate）
正文固定 7 节：一句话 / 什么时候用 / 什么时候不用 / 参数范围（来自案例统计的推荐值和范围）/
代码配方（可以直接改写的最小代码片段）/ 验收标准（尽量写成脚本可检查的）/ 反例
额外要求：卡片里的参数范围必须来自案例统计；有 2 个以上来源的才能标记为 verified。

## 6. 新增内容的格式

### 6.1 calibration.json（标定数据）
从所有已拆原片中统计得出，样本数不足 3 支片时标记 "provisional": true。
{
  "sample_films": 4,
  "provisional": false,
  "shot_duration_s": {"all": {"p25": 1.2, "median": 1.9, "p75": 2.8},
                      "hero": {"median": 3.1}, "a_roll": {"median": 2.0}, "b_roll": {"median": 1.4}, "title_card": {"median": 1.6}},
  "cuts_on_beat_ratio": {"median": 0.78},
  "same_shot_size_consecutive_ratio": {"max": 0.15},
  "transition_mix": {"hard_cut": 0.52, "cut_on_action": 0.18, "match_cut": 0.12, "mask_wipe": 0.08, "other": 0.10},
  "camera_static_ratio": {"max": 0.12},
  "easing_mix": {"expo_out": 0.41, "spring_overshoot": 0.22, "ease_in_out": 0.30, "linear": 0.07},
  "luma": {"mean_p50": 0.17, "near_black_ratio_p75": 0.31},
  "text_on_screen_ratio": {"median": 0.34},
  "max_glow_sources": {"p90": 2}
}

### 6.2 code_map.json（仅当原片附带源代码时）
把镜头和源代码对应起来，直接取得精确参数，不靠肉眼估计：
[
  {"shot_no": 12, "files": ["src/scenes/s3.js"], "functions": ["updateOrbit"],
   "camera_keyframes": [{"t": 0.0, "pos": [1.2, 0.2, 3.0]}, {"t": 1.7, "pos": [0.4, 0.15, 2.5]}],
   "easings": [{"target": "camera.pos", "fn": "cubic-bezier(0.16,1,0.3,1)"}],
   "timings": [{"event": "light_sweep_start", "t": 0.2}, {"event": "light_sweep_end", "t": 1.1}],
   "snippet_ref": "examples/ex-012/code.js"}
]

### 6.3 examples/（示范样例）
- 来源优先级：原片源代码中截取（最好）> 复刻练习中最终得分 ≥ 80 的实现 > 视觉模型编写并验证过的实现
- 每个样例必须可以独立运行并渲染，render.png 与原片对应帧并排放在 notes.md 中
- 每个样例关联 1 个 pattern_id

### 6.4 exams/（考题）
question.json：
{"exam_id": "EX-03", "pattern_id": "P-light-sweep-guide", "shot_spec": {...同 shots.jsonl 的字段，但去掉 code_recipe...},
 "constraints": ["Three.js", "时长 1.7s", "1920×1080 / 30fps"]}
rubric.json（满分 100，全部用脚本自动计算）：
{"palette_distance": {"weight": 15, "full_marks_below": 12},       // 主色板与参考的平均 ΔE
 "luma_curve_corr": {"weight": 15, "full_marks_above": 0.85},       // 每帧平均亮度曲线的相关系数
 "motion_curve_corr": {"weight": 20, "full_marks_above": 0.8},      // 光流强度曲线的相关系数
 "camera_move_match": {"weight": 20},                              // camera_move_guess 是否与参考一致
 "event_timing_error_s": {"weight": 15, "full_marks_below": 0.1},  // 关键事件时间误差
 "composition_centroid_dist": {"weight": 15, "full_marks_below": 0.06}} // 亮度质心距离（占画面宽度的比例）

### 6.5 lessons/（经验与补丁）
lessons.md 每条经验的格式：
- id：L-007
- 现象：执行模型在复刻"环绕 + 推近"时，连续 4 次使用线性插值，motion_curve_corr 只有 0.41
- 根因：插件提示词里只写了"相机环绕主体"，没有给出缓动要求
- 规律：凡是相机运动，必须显式指定缓动曲线和过冲量
- 证据：drills/apple_vision_pro_2023/shot12/attempt_1..4
- 影响范围：所有 camera_move 不是 static 的镜头

patches/<patch_id>.md 的格式：
---
id: PATCH-004
target_plugin: code-animation
target_file: 【插件内的相对路径】
type: rule | threshold | template | example | forbidden
status: pending        # pending / approved / rejected / applied
based_on: [L-007]
---
正文 4 节：修改原因（引用经验和证据）/ 修改前 / 修改后 / 预期效果（对应哪道考题的哪一项分数会提升）

## 7. 校验
拆片插件导出前、代码动画插件导入前，都必须运行同一份校验：
manifest 字段齐全；所有枚举值都在 vocab 中；shots.jsonl、question.json、rubric.json 符合 JSON Schema；
所有 pattern_id、example_id 的引用都存在；patches 的 status 只能是规定的 4 种。
```
