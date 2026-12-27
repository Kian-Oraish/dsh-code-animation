---
name: code-animation-flash
description: >-
  灵感片场 v2.0 代码动画创作技能：围绕「兑现预算 BUDGET.md -> 确定性舞台 window.__STAGE__ v2
  (按需选用 ./stage-sdk.js 与 StageSDK.createScore 音画同源配乐) -> stage-verify.mjs --stream-frames --beats
  节拍错峰抽帧、cognitiveAudit 认知带宽与 audioAudit 声学核验 -> FIDELITY.md 诚实兑现闭环」，
  兼容高速轻量模型与旗舰强模型，零外部依赖离线可复现。
---

# 灵感片场 · 代码动画执行技能（v2.0）

> 详细参考：`references/stage-contract.md`、`references/spring-motion.md`。

## 1. 核心理念：创作自由 + 可验证交付底线

- 技术栈与创作手段完全由当前画风 `STYLE_GUIDE` 决定（WebGL2 / GLSL 300 es / Canvas 2D / SVG / 动力学排印等均可自由发挥；机械风、刻度风、Riso 抽帧等可按需采用匀速或阶梯节奏）。
- 所有动画舞台 `stage/index.html` 暴露唯一确定性接口：
  ```js
  window.__STAGE__ = {
    version: 2,
    title, duration, fps, width, height, acts,
    seek(t), play(), pause()
  }
  ```
- **确定性铁律**：严禁使用 `Math.random()` 或依赖帧累加的漂移状态；任意时刻 `t` 的画面完全由纯时间函数 `f(t)` 与固定随机种子驱动（确需物理模拟时须固定种子预计算或从 `0` 按固定步长确定性重放到 `t`）。离线本地 `127.0.0.1` 零外部 CDN 依赖。

## 2. 零依赖可选脚手架与音画同源配乐 `./stage-sdk.js`

需要物理弹性、快速搭起确定性舞台或生成同源立体声配乐时，可引入 `<script src="./stage-sdk.js"></script>` 选用：
- `StageSDK.mount({ title, duration, fps, width, height, acts, score, soundscape, autoplay: true, render(t, ctx) { ... } })`：一键挂载 `window.__STAGE__`、父窗口拖拽桥接与可选音轨渲染接口 `renderAudioWav(sampleRate)`；
- `StageSDK.createScore(spec)` + `StageSDK.music`：基于同一时间表同时驱动画面节拍与 48kHz 双声道合成（`pad / pluck / glass / kick / riser / whoosh / tick / vacuum / impact`），内置立体声四梳阻尼混响、乒乓延迟与软拐点母带限幅，浏览器端通过 `AudioBuffer` 与 `seek(t)` 精准同步，导出端可离线烘焙 `out/audio.wav`；
- `StageSDK.spring(localT, { stiffness, damping, from, to })`：解析解阻尼谐振子弹簧（零帧累加漂移，适合希望柔和弹性落位的风格）；
- `StageSDK.anticipate(u)` / `StageSDK.squashStretch(v)` / `StageSDK.arcPoint(p0, p1, u)` / `StageSDK.stagger(t, i, step)`：可选的蓄力、挤压缩放、弧线轨迹与错峰原语；
- `StageSDK.createCamera({ width, height, fov })` + `StageSDK.evalKeyframes(keyframes, t)`：2.5D 透视运镜；
- `StageSDK.createRng(seed)` / `StageSDK.noise2D(x, y, seed)`：确定性伪随机与有机噪声；
- `StageSDK.createSoundscape({ baseFreq, volume, muted })`：兼容旧版舞台的轻量 Web Audio 氛围音景。

## 3. 兑现闭环与认知带宽核验

1. **写前预算（`out/BUDGET.md`）**：按幕拆解主动作 / 运镜 / 字卡 / 转场四项，诚实标为 `能做到`、`降级做` 或 `做不到`，同时核对视觉物种数量、焦点主次、字卡错峰与定型驻留窗口。
2. **节拍错峰抽帧与自动化体检**：初版 `stage/index.html` 落盘后运行：
   ```bash
   node tools/stage-verify.mjs --stream-frames --beats
   ```
   实时输出 `out/frames/frame_01..08.png` + `out/contact-sheet.png` 与节拍关键帧 `out/frames/b_*.png` + `out/beats-contact-sheet.png`；按 `captionTiming`（`after_settle` / `lead_in` / `hold_end`）错峰截取 `PEAK / TXT` 帧，并为较长留白幕补充 `HOLD` 帧。同时在 `out/verify-report.json` 输出：
   - 基础与画面确定性：0 报错、`seek(t)` 确定性、`domTextIssues`（字卡裁切/重叠）与非刻意黑/白/空镜；
   - `cognitiveAudit`（认知带宽核验）：检查字卡读字驻留预算（`holdSeconds` vs `0.5s + 每字 0.2s`）、同屏分裂多字牌（`multiTextAnchorFrames`）与未停稳驻留节拍（`unsettledHoldBeats`）；
   - `audioAudit`（声学健康体检）：校验 `out/audio.wav` 时长、峰值/RMS 响度、削波与首尾静音渐变。
3. **真实看图与兑现表（`out/FIDELITY.md`）**：先看 `out/beats-contact-sheet.png` 做五问无字盲认记录（无读图能力时首行注明「本轮未做视觉验收」），再只依据真实帧逐项填写 `已兑现` / `部分兑现` / `未兑现`。
4. **快照与同帧对比**：修改前跑 `node tools/stage-verify.mjs --snapshot "精修前快照"`，修改后跑 `node tools/stage-verify.mjs --stream-frames --beats --compare-with latest` 查看 `out/compare/` 并排对比图（每轮最多修 3 项，自动精修最多 2 轮）。
5. **自动输出 MP4**：验证收口后运行 `node tools/stage-export.mjs --out out/final.mp4`（未提前生成 `out/audio.wav` 时自动调用舞台 `renderAudioWav` 合成并混流 AAC 音轨），按「高光时刻 + 未兑现项/已知缺陷」两段式诚实汇报。
