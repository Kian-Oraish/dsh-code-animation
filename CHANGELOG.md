# Changelog

本文件记录 `dsh-code-animation`（灵感片场）的重要版本变更。
格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [2.0.0] — 2026-12-27

首次开源正式发行（Inspiration Studio · 灵感片场 v2.0.0）。由早期多阶段串行架构彻底重构为「自由创作 + 确定性舞台契约 + 音画同源合成 + H1–H9 诚实兑现与认知带宽闭环」的现代化代码动画创作台，全面适配 DeepSeek Harness `0.3.0+` / `0.4.x`。

### 架构与工程底座
- **模块化客户端架构**：拆分 `src/client/`（16 个独立模块）与 `prompts/01..05.md`，通过零外部依赖的 `tools/build/bundle_client.mjs` 确定性构建 `lib/client.js`，配套 `--check` 零漂移校验。
- **物理沙盒隔离与历史自愈**：每个新项目独占 `<workspaceRoot>/projects/<projectId>/`（独立 `stage/`、`out/`、`references/`、`tools/`、`.dca-versions/`）；新增 `/project/list` 与 `/project/meta` 扫描对齐磁盘真值并支持唯一路径归属与会话自愈恢复。
- **双道 Fail-Closed 鉴权**：全量 23 条 `/code-animation/api/*` 路由显式声明 `auth: 'required'`，兼容 DSH `0.3.0+` live `peer`、`connection.admit(req)` 与 `0.2.x` `connection.requestRejection(req)`，叠加进程令牌 `X-Code-Animation-Token` 与 `/stage-preview` 短期预览 `ticket`。
- **兼容生态保留**：完整保留 `knowledge/` Spec v1 能力包加载器、校验器、自测守卫与 `/code-animation/api/pack/*` 路由，出厂预置独立无软链的 `sample-pack-v0.1.0` 基准包；随附 `install.sh` 一键软链安装与 `--check` 只读体检脚本。

### 编剧心流与灵感引擎
- **多入口与人类靶心叙事**：支持「丢个想法 / 导个大纲 / 导个脚本」三入口与「边看边拍 / 一键直出」双模式；三端同构支持 `corePoint`（观众复述句）、唯一名场面不变量 `isClimax: true`、`contrastSetup` 高光反差托举、`altAngles` 双备选叙事切口一键重构与反伪金句留白幕。
- **零会话污染「摇个脑洞」与「摇一摇 Vibe Motion 画风」**：宿主直连 `ctx.get('llm').prepareCall`（零 `sessions.create`），提供四维真随机碰撞种子、职责正交纯题材卡片、批次多样性强校验去重、25 款 Vibe Motion 动态基因母本与 10 套实时微缩矢量动画预览。
- **跨工作区「我的画风收藏夹」**：支持一键收藏经典/摇出/自定义画风，客户端 `localStorage` 与宿主 `~/.dsh/code-animation/favorite-styles.json` 双层原子同步。
- **启动台直选模型与决策溯源**：接入 DSH 全局模型目录，创建会话时锁定模型与推理强度，严格区分用户硬决策与样品软默认（`fieldSources`），配套本地脱敏证据统计 `/story/sample-stats`。

### 确定性舞台、音画同源与核验闭环
- **最小舞台契约与后台模型自适应**：统一 `window.__STAGE__ = { version: 2, title, duration, fps, width, height, acts, seek(t), play(), pause() }`；`lib/model-adapter.js` 静默适配旗舰全栈创作自由与轻量 `./stage-sdk.js` 脚手架。
- **音画同源程序化合成引擎（`StageSDK.createScore`）**：内置调式音阶、9 类确定性 DSP 发声原语、立体声四梳阻尼混响、乒乓延迟、软拐点母带限幅与 1-LSB TPDF 抖动输出，浏览器 `AudioBuffer` 拖拽同步预览与 `out/audio.wav` 48kHz 16-bit 立体声自动烘焙混流同源锁死。
- **H1–H9 诚实兑现闭环与认知带宽核验（`cognitiveAudit`）**：打通 `BUDGET.md` 写前预算、`stage-verify.mjs --stream-frames --beats` 按 `captionTiming` 错峰抽样（`PEAK / TXT / HOLD`）、五问无字盲认、`FIDELITY.md` 真实帧兑现表、`--snapshot` 与 `--compare-with latest` 并排对比、`domTextIssues`、`cognitiveAudit`（`multiTextAnchorFrames`、`unsettledHoldBeats`、读字驻留预算）、`audioAudit` 声学健康体检与自动合成 `out/final.mp4`。

### 界面体验与 DSH 原生融合
- **纯内联 SVG 图标体系**：全仓清零 Emoji 与粗糙字符符号，自动化 `[zero-emoji-gate]` 单测硬门禁守卫。
- **亮暗双主题与全容器自适应**：精准同步 DSH 宿主主题，彻底消除浅色画风白底白字；支持 `16:9 / 9:16 / 1:1`（竖版/方版等待态切换画框与任务树分栏布局）、四档容器宽度自适应（`wide / medium / compact / narrow`）、高对比影院分幕进度条与 `CLS = 0` 实时脉搏条。
- **沉浸低打扰工作台**：右侧 DSH 对话抽屉默认收起（`rightCollapsed: true`），融入原生任务树联动；大纲与脚本提供「故事画报阅览态 + 按需编辑态」双视图与定帧便利贴手术式精修。
