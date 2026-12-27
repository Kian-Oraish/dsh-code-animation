<p align="center">
  <img src="assets/logo.svg" alt="dsh-code-animation" width="88" height="88">
</p>

<h1 align="center">dsh-code-animation · 灵感片场 (v2.0)</h1>

<p align="center">
  面向 <strong>DeepSeek Harness (DSH) 0.3.0+ / 0.4.x</strong> 的原生代码动画全流程创作工坊。<br>
  从一句话脑洞或现成文稿出发，在独立项目沙盒中完成「1 理大纲 -> 2 磨脚本 -> 3 看大片」与高清 MP4 成片合成。
</p>

<p align="center">
  <a href="./README.md"><strong>简体中文</strong></a> · <a href="./README.en.md">English</a> · <a href="./CHANGELOG.md">更新日志</a>
</p>

---

## 视觉演示

> 以下截图与动图均在隔离沙盒中使用**全量脱敏模拟数据**（`折光棱镜`、`demo-studio` 等示例项目）与插件真实界面/舞台内核实时渲染采集，不包含任何真实个人工作区或对话信息。

<p align="center">
  <img src="assets/screenshots/demo-studio-flow.gif" alt="灵感片场全流程演示动图" width="780">
  <br>
  <sub>全流程演示：暗色启动台（摇个脑洞 3 卡画廊） -> 故事画报大纲卡 -> 认知带宽分幕脚本 -> 放映厅实时热播与高对比分幕进度条</sub>
</p>

| 确定性舞台输出示例（`StageSDK` 实时渲染） | 放映厅 · 实时热播与 8 帧胶片带 |
| :---: | :---: |
| <img src="assets/screenshots/demo-stage-output.gif" alt="折光棱镜动态输出示例" width="420"> | <img src="assets/screenshots/v2-stage-theater.png" alt="放映厅与分幕进度条" width="420"> |
| 12 秒纯时间函数 `f(t)` 确定性驱动的三棱镜色散动画（`window.__STAGE__ v2`） | 定格 `00:07.2` 高光名场面，底部高对比分幕进度条高亮 `全息色散` 与 8 帧胶片缩略图 |

| 启动台 · 浅色主题（模型直选 + 画风收藏夹） | 启动台 · 深色主题（摇个脑洞参考画廊） |
| :---: | :---: |
| <img src="assets/screenshots/v2-launchpad-light.png" alt="启动台浅色主题与画风收藏夹" width="420"> | <img src="assets/screenshots/v2-launchpad-dark.png" alt="启动台深色主题与摇个脑洞" width="420"> |
| 原生 DSH 浅色令牌，内置模型/思考强度选择、跨工作区画风收藏夹与 6 款动态微缩画风卡 | 零会话污染实时推演 3 张职责正交的创意种子参考卡，配参数化矢量构图示意 |

| 1 理大纲 · 人类靶心与切口重构 | 2 磨脚本 · 因果句与认知带宽提醒 |
| :---: | :---: |
| <img src="assets/screenshots/v2-outline-deck.png" alt="大纲画报卡与备选切口" width="420"> | <img src="assets/screenshots/v2-script-board.png" alt="分幕脚本与认知带宽提示" width="420"> |
| 突出 `全片核心重点`、`唯一高光名场面`、`贯穿视觉主角` 与可一键切换的双备选切口 | 呈现 `定型后出字`、`驻留时长`、`本幕唯一变化` 与字数/读字时长实时提醒 |

<p align="center">
  <img src="assets/screenshots/v2-portrait-split.png" alt="竖版等待态与任务树分栏布局" width="680">
  <br>
  <sub>竖版（9:16）等待态自适应：双主题潜空间弥散画布与 DSH 任务树自动切换为左右分栏解耦布局，告别窄画框截断</sub>
</p>

---

## 核心特性

### 1. 多入口编剧心流与人类靶心叙事
- **三入口自由切入**：「丢个想法」（一句话脑洞）、「导个大纲」（粘贴或导入 `.md / .txt / .json` 大纲/文章/PRD）与「导个脚本」（直接载入现成分镜脚本）。
- **双推进模式**：「边看边拍」（默认：每一步以画报阅览卡呈现，按需切换编辑态、调序、增删幕次并双向原子落盘）与「一键直出」（连跑大纲、脚本、动画与节拍自检）。
- **人类靶心叙事约束**：内置全片唯一重点 `corePoint`（观众看完可复述给朋友的一句话）、唯一名场面不变量 `isClimax: true`、高光反差托举 `contrastSetup`、同题双备选叙事切口 `altAngles` 一键重构，以及反伪金句留白控制（支持无字幕纯画面幕 `onScreenText: ""`）。

### 2. 零会话污染灵感引擎与画风收藏夹
- **摇个脑洞（无会话污染）**：通过宿主 `ctx.get('llm').prepareCall` 直接推演（零 `sessions.create` 调用），结合四维真随机碰撞种子、职责正交的纯题材描述与批次多样性强校验去重。
- **摇一摇 Vibe Motion 画风**：内置 25 款 Vibe Motion 动态基因母本与 10 套微缩实时矢量动效预览，覆盖色彩、材质、运动物理、镜头转场与声音建议五维 DNA，并联动等待期的潜空间弥散画布着色。
- **我的画风收藏夹（双层永久记忆）**：支持收藏经典款、摇出款或自定义画风，同时持久化于客户端 `localStorage` 与宿主 `~/.dsh/code-animation/favorite-styles.json`，跨工作区一键调用。
- **启动台直选模型与决策溯源**：直接拉取 DSH 全局模型目录，创建会话时锁定目标模型与推理强度；严格区分用户硬决策与样品软默认（`fieldSources`）。

### 3. 最小确定性舞台契约与后台模型自适应
- 所有生成的动画舞台 `stage/index.html` 暴露统一最小接口：
  ```js
  window.__STAGE__ = {
    version: 2,
    title, duration, fps, width, height, acts,
    seek(t), play(), pause()
  }
  ```
- **纯时间函数 `f(t)` 确定性渲染**：任意时刻画面仅由时间 `t` 与固定随机种子驱动，支持零漂移拖拽跳帧、并发快拍与逐帧高清压制。
- **后台静默模型自适应（`lib/model-adapter.js`）**：对旗舰强模型彻底放开 WebGL2 / GLSL 300 es / Canvas 2D / SVG / 动力学排印全栈自由度；对高速轻量模型后台静默挂载零依赖 `./stage-sdk.js`（解析阻尼弹簧、2.5D 透视相机与确定性噪声）。

### 4. 音画同源程序化合成器（`StageSDK.createScore`）
- 零外部音频依赖，内建调式音阶工具 `StageSDK.music` 与确定性 DSP 原语：`pad`、`pluck`、`glass`、`kick`、`impact`、`riser`、`whoosh`、`tick`、`vacuum`（高潮前屏息抽真空包络）。
- 内建商业级空间母带链：立体声四梳状阻尼混响（Schroeder Damped Comb Reverb）、乒乓延迟、软拐点磁带饱和限幅（`Math.tanh`）、首帧静音与片尾平滑淡出，以及 1-LSB TPDF 抖动输出标准 48kHz 16-bit 立体声 WAV。
- 同一时间表同时驱动浏览器端 `AudioBuffer` 拖拽同步预览与无头导出端 `out/audio.wav` 自动烘焙混流，并由 `stage-verify.mjs` 执行声学健康体检（`audioAudit`）。

### 5. H1–H9 诚实兑现闭环与动态认知带宽核验（`cognitiveAudit`）
- **写前兑现预算（`out/BUDGET.md`）**：动笔前按幕拆分主动作、运镜、字卡、转场四项诚实标定 `能做到` / `降级做` / `做不到`，同步核对视觉物种数量、焦点主次与驻留窗口。
- **节拍错峰抽帧（`stage-verify.mjs --stream-frames --beats`）**：按每幕 `captionTiming`（`after_settle` / `lead_in` / `hold_end` / `none`）错峰截取 `PEAK`、`TXT`、`HOLD` 节拍关键帧，实时生成总览胶片与节拍联系表。
- **五问无字盲认与兑现表（`out/FIDELITY.md`）**：独立审看真实帧画面并逐项标注 `已兑现` / `部分兑现` / `未兑现`，严禁依据代码逻辑脑补。
- **时光机快照与同时间码对比**：支持 `--snapshot` 留档与 `--compare-with latest` 并排对比，自动检测字卡裁切重叠（`domTextIssues`）、同屏分裂多字牌（`multiTextAnchorFrames`）、未停稳驻留节拍（`unsettledHoldBeats`）与读字驻留预算（`0.5s + 每字 0.2s`）。
- **自动成片合成**：校验收口后自动通过 `stage-export.mjs` 压制并混流生成高清 `out/final.mp4`。

### 6. 原生 DSH 视觉融合与多项目硬隔离
- **物理沙盒隔离**：每个新建项目独占 `<workspaceRoot>/projects/<projectId>/`（独立 `stage/`、`out/`、`references/`、`tools/`、`.dca-versions/`），严防多项目串台污染；配合 `/project/list` 与 `/project/meta` 实现历史项目唯一归属与会话自愈恢复。
- **双主题与多容器自适应**：实时同步 DSH 亮/暗主题令牌，支持 `16:9` / `9:16` / `1:1` 画幅（竖版与方版等待态自动切换画框 + 任务树分栏布局）、四档容器宽度自适应（`wide / medium / compact / narrow`）、高对比影院分幕进度条与定帧便利贴手术式精修。
- **克制沉浸布局**：右侧 DSH 对话抽屉默认收起（`rightCollapsed: true`），顶栏按需开关；全面采用内联几何 SVG 图标与 DSH 原生实色令牌，零 UI 渐变、零布局抖动。

---

## 系统环境要求

- **必需**：
  - Node.js `>= 20`
  - DeepSeek Harness 桌面版（适配 `>=0.2.2-rc.3 <0.5.0`，已在 `0.3.0-rc.4` / `0.4.x` 架构契约下核验）
- **可选本地依赖**（用于无头节拍快拍与 MP4 压制）：
  - 本机已安装 Google Chrome / Chromium / Edge / Brave（供 `stage-verify.mjs` 零依赖 CDP 直连抽帧）
  - `ffmpeg`（供 `stage-export.mjs` 合成并混流高清 `out/final.mp4`）

---

## 快速安装

### 方式 A：源码克隆 + 一键安装脚本（推荐）

```bash
git clone https://github.com/Kian-Oraish/dsh-code-animation.git
cd dsh-code-animation

# 可选：先预览拟执行步骤（不改动磁盘）
./install.sh --dry-run

# 建立软链至 ~/.dsh/profiles/desktop 并可选链接内置技能
./install.sh

# 只读体检：核验软链、profile 注册项与客户端 Bundle 完整性
./install.sh --check
```

自定义 `DSH_HOME` 或 `PROFILE` 时可传入位置参数：

```bash
./install.sh /path/to/dsh-home desktop
```

### 方式 B：从 GitHub Release 安装预构建 Tarball

1. 前往 [Releases](https://github.com/Kian-Oraish/dsh-code-animation/releases) 下载 `dsh-code-animation-2.0.0.tgz`；
2. 解压至目标目录并运行 `./install.sh`（或直接在 DSH profile 中通过 tarball 依赖安装）；
3. 手动重启一次 `DeepSeek Harness.app`，使新版宿主路由与客户端面板生效。

---

## 目录结构

```text
dsh-code-animation/
├── assets/logo.svg               # 项目 Logo
├── icon.svg                      # DSH 侧栏图标
├── cordis.patch.yml              # Cordis 组合行补丁声明
├── install.sh                    # 一键软链安装、dry-run 与只读体检脚本
├── lib/
│   ├── index.js                  # Cordis Host 插件入口（webServer + connection）
│   ├── host-core.js              # 双道 Fail-Closed 鉴权与全部 HTTP API 路由
│   ├── host-watcher.js           # 工作区 fs.watch + NDJSON 实时显影推送流
│   ├── story-engine.js           # 多入口导入解析、靶心/认知带宽归一化与双向保存
│   ├── model-adapter.js          # 后台静默模型自适应、症状软提示与 RAG 注入
│   ├── idea-sparks.js            # 四维真随机脑洞种子与批次多样性校验引擎
│   ├── vibe-styles.js            # 25 款 Vibe Motion 动态基因母本与风格推演引擎
│   ├── sample-telemetry.js       # 样品与成片证据统计闭环（脱敏聚合）
│   └── client.js                 # 由 tools/build/bundle_client.mjs 构建的 Web Bundle
├── src/client/                   # 16 个模块化客户端源码
│   ├── constants.js              # 预设画风卡、画幅与基础常量
│   ├── controller.js             # 状态机控制器与宿主/会话双通道同步
│   ├── i18n.js                   # 中英双语文案词典
│   ├── icons.js                  # 统一纯内联线性/实心 SVG 图标库
│   ├── live-timeline.js          # 会话事件流实时投影器与流式资产提取
│   ├── panel.js                  # 槽位挂载入口（sidebar.panellist + main）
│   ├── prompt-composer.js        # 5 阶段提示词装配与 Style DNA 注入
│   ├── store.js                  # 草稿/项目隔离状态、主题同步与三端归一化
│   ├── styles.js                 # 双主题语义令牌与四档响应式样式
│   └── views/
│       ├── latent-canvas.js      # 潜空间弥散等待画布
│       ├── launchpad.js          # 多入口启动台、模型选择器、脑洞/画风与收藏夹
│       ├── live-timeline-bar.js  # 零抖动实时脉搏条与代码速写抽屉
│       ├── outline-deck.js       # 故事画报级大纲卡与切口重构
│       ├── script-board.js       # 分幕故事板、因果/错峰/驻留可视化
│       ├── stage-theater.js      # 放映厅、分幕进度条、竖版分栏与定帧批注
│       └── task-tree-card.js     # DSH 任务树嵌入式/弹层卡片
├── templates/stage-kit/          # 自动预装至项目沙盒的零依赖舞台工具包
│   ├── stage/index.html          # 示例确定性舞台（含 StageSDK.createScore 示范）
│   ├── stage/stage-sdk.js        # 弹簧/运镜/噪声/音画同源合成与母带引擎
│   └── tools/                    # stage-verify.mjs / stage-export.mjs / lib/png.mjs
├── prompts/                      # 5 套母本提示词（01..05）
├── skills/code-animation-flash/  # 随附执行技能与契约参考文档
├── knowledge/                    # 拆片工坊 Spec v1 能力包加载器、校验器与自测守卫
├── tools/                        # 客户端构建器与通用验证/导出脚本
├── locale/                       # zh.json / en.json 插件清单本地化
├── docs/                         # PACK_LOG.md 与 awesome-listing.yml
└── tests/                        # 14 套自动化测试套件（node --test）
```

---

## HTTP API 路由与安全边界

所有接口默认启用 **双道 Fail-Closed 鉴权**：
1. 宿主网关连接准入校验（依次兼容 DSH `0.3.0+` live `peer`、`connection.admit(req)` 与 `0.2.x` `connection.requestRejection(req)`）；
2. 进程级随机内存令牌 `X-Code-Animation-Token`（`/token` 仅用于同源下发；`/stage-preview` 使用短期预览 `ticket` 授权 iframe 静态资源访问）。

| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/code-animation/api/token` | 下发进程级内存鉴权令牌 |
| `GET` | `/code-animation/api/pack/state` | 查询当前能力包状态与自测历史 |
| `POST` | `/code-animation/api/pack/import` | 导入 Spec v1 拆片能力包 |
| `POST` | `/code-animation/api/pack/rollback` | 回退至指定历史能力包版本 |
| `POST` | `/code-animation/api/pack/self-test` | 执行能力包自测与补丁守卫 |
| `POST` | `/code-animation/api/project/bootstrap` | 初始化独立项目沙盒与 `stage-kit` 工具包 |
| `POST` | `/code-animation/api/project/meta` | 更新 `stage/project.json` 元数据（标题、`sessionId`、风格等） |
| `GET` | `/code-animation/api/project/list` | 扫描工作区 `projects/*` 及可选遗留根项目摘要 |
| `GET` | `/code-animation/api/project/state` | 读取单项目大纲、脚本、舞台、帧列表与报告状态 |
| `GET` | `/code-animation/api/project/watch` | 工作区 `fs.watch` + NDJSON 实时显影事件流 |
| `POST` | `/code-animation/api/story/sparks` | 无会话污染实时推演 3 张「摇个脑洞」种子卡 |
| `POST` | `/code-animation/api/story/vibe-styles` | 无会话污染实时推演 Vibe Motion 画风卡 |
| `GET` | `/code-animation/api/story/sample-stats` | 读取本地脱敏样品与成片证据统计 |
| `GET / POST` | `/code-animation/api/style-favorites` | 读取或原子维护跨工作区画风收藏夹（`upsert / remove / rename / touch / sync`） |
| `POST` | `/code-animation/api/story/parse-import` | 解析 `.md / .txt / .json` 大纲或脚本导入内容 |
| `POST` | `/code-animation/api/story/save` | 原子保存归一化后的 `OUTLINE.json` / `SCRIPT.json` |
| `POST` | `/code-animation/api/project/snapshot` | 创建当前项目时光机快照 |
| `POST` | `/code-animation/api/project/restore` | 恢复至指定时光机快照版本 |
| `POST` | `/code-animation/api/project/verify` | 调用 `stage-verify.mjs` 执行校验与抽帧 |
| `POST` | `/code-animation/api/project/export` | 启动后台 `stage-export.mjs` 音画合成压制任务 |
| `GET` | `/code-animation/api/project/export-status` | 查询 MP4 压制任务进度与结果 |
| `GET / HEAD` | `/code-animation/api/stage-preview` | 受短期 `ticket` 保护的项目静态舞台预览伺服 |
| `GET` | `/code-animation/api/artifact` | 安全读取项目内帧图、联系表、报告或成片视频 |

---

## 与 `dsh-code-film-study` 能力包协同

本插件完整保留 `knowledge/` Spec v1 加载器、校验器与 `/code-animation/api/pack/*` 接口：
- **开箱自带基准包**：`knowledge/packs/0.1.0/` 已预置来自 `knowledge/sample-pack-v0.1.0/` 的合成示例能力包（无任何外部软链依赖，独立克隆即可运行）。
- **有包静默增效，无包零打扰**：可随时通过 `node knowledge/import-pack.mjs <路径>` 或插件 API 导入由拆片工坊产出的能力包。

---

## 开发、构建与测试

```bash
# 由 src/client/* 与 prompts/*.md 确定性打包生成 lib/client.js
npm run build:client

# 校验 lib/client.js 与源码零漂移
npm run check:client

# 运行全部 14 套自动化测试套件（含零 Emoji 门禁、CDP 抽帧与认知带宽核验）
npm test
```

> 提示：`lib/client.js` 为确定性构建产物，请勿手工直接编辑；修改 `src/client/*` 或 `prompts/*.md` 后执行 `npm run build:client`。

---

## 开源许可

本项目基于 [MIT License](./LICENSE) 开源，Copyright (c) 2026 Kian-Oraish。
