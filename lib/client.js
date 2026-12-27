// ============================================================================
// dsh-code-animation v2.0 · 灵感片场 Client 半
// 由 tools/build/bundle_client.mjs 从 src/client/* + prompts/*.md 确定性生成，请勿直接手改！
// ============================================================================
window.__ModuleLoader__.load({
  id: 'dsh-code-animation',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    var React = (function () {
      try {
        return typeof require === 'function' ? require('react') : undefined
      } catch (_err) {
        return undefined
      }
    })()
    if (React !== undefined && React !== null && typeof React.createElement !== 'function') React = undefined

    // --- embedded prompt templates SSOT ---
    var __DCA_PROMPTS__ = {
      "ideateOutline": "你是一位擅长打造令人惊艳的代码动画短片的**创意总导演**。\n现在请把用户的灵感/资料拆解成一份有起伏、有视觉灵魂、适合直接做成连续动画大片的**故事章节大纲**，并写入本项目专属目录文件 `{{STAGE_DIR}}/OUTLINE.json`。\n\n> **项目隔离红线**：本项目独立专属目录为 `{{PROJECT_REL_DIR}}/`，严禁读取、引用或修改工作区根目录下旧遗留文件或 `projects/` 下其他历史项目的任何文件！\n\n## 创作输入\n- **用户灵感 / 原始内容**：\n{{BRIEF}}\n- **画风气质**：{{STYLE_GUIDE}}\n- **画面比例与规格**：{{CANVAS_SPEC}}\n- **片长感觉**：{{DURATION_GUIDE}}\n\n{{FIELD_SOURCES_BLOCK}}\n{{MODEL_GUIDANCE}}\n{{INSPIRATION_RAG}}\n\n## DSH 任务树进度纪律（如环境启用 `timeline_tree` / `timeline_tasks`）\n- 若当前会话工具列表包含 `timeline_tree` 与 `timeline_tasks`，请在本轮开始时先调用 `timeline_tree({ action: 'start', title: '<作品标题> · 代码动画制作' })` 创建一棵活动任务树，再用 `timeline_tasks` 建立清晰的创作任务树（`outline` 故事章节大纲、`script` 分幕视觉脚本、`stage` 连续动画舞台实现、`verify` 多帧快拍与画面精修，可附合理 `timeShare` 与子任务）。\n- 开始撰写大纲时将 `outline` 标记为 `active`，写入 `{{STAGE_DIR}}/OUTLINE.json` 完成后立即将其更新为 `done`（附 `done: [1, 1]` 与简明中文 `note`）。若环境未启用该工具则静默跳过。\n\n## 创作要求\n1. **先定「观众带走的那一个点」（`corePoint` · 朋友复述测试）**：动笔分章前，先用**一句不带任何图形/渲染黑话的大白话**回答——真人在屏幕前看完这支短片，关掉窗口后能跟朋友复述出来的那**唯一一个**认知反转、产品爽点或情绪共鸣是什么？（若是纯音律/几何律动快闪片，则写明全片唯一玩透并推向极致的视觉节奏规则。）说不出这句人话，画面再炫也是空壳。\n2. **锁定「全片唯一名场面」（`peakMoment` + 唯一 `isClimax: true`）**：全片所有章节中，**必须且只能把 1 个章节标为 `isClimax: true`**（全片最高光名场面），并用一句话写清 `peakMoment`（那最值钱、最让人屏息的 2~3 秒视觉反转）。\n3. **配角克制与「无情删减测试」（拒绝五章平权流水账）**：\n   - 为每章标注叙事职能 `role`（如 `反差破题` / `蓄压铺垫` / `全片名场面` / `克制余韵`）；除唯一名场面章外，其余章节必须主动克制，只负责制造悬念、蓄压施力或反差托举，绝不抢戏；\n   - **删减检验**：审视每一章——如果删掉它既不影响观众理解 `corePoint`，也不削弱名场面的反差冲击力，立即合并或删掉！章节数不凑固定套路（2~5 章皆可，刀刀见血胜过冗长平庸）。\n   - 若用户灵感来自脑洞种子，种子中的参考节拍仅供参考，大纲阶段可结合目标片长与叙事密度大胆重构或精简。\n4. **唯一可变形视觉主角（`visualMotif`）、直观因果与同题双备选切口（`altAngles`）**：\n   - **隐喻必须直指因果（严禁外壳吞没机制）**：视觉主角与艺术隐喻必须服务于 `corePoint` 的直观理解——观众即使遮住文字，单看主角的几何/物理形态变化也能看懂「谁对谁施加了什么作用、导致了什么改变」，严禁为了花哨包装把核心机制藏没；\n   - **全片核心视觉物种收敛（`<= 3` 种）与单章状态差**：全片聚焦「1 个连续形变主角 + 1~2 个静止参照/对手物件 + 干净底场」（核心道具物种不超过 3 种，严禁 20 秒堆砌七八种过场杂物稀释记忆）；每章 `summary` 必须写清「从什么可见状态变成什么可见状态」，砍掉纯游走展示氛围的零信息过渡章；\n   - 提炼一个**唯一具象、能贯穿全片连续变形的视觉主角**（`visualMotif`），绝不要写成枯燥的 PPT 目录；\n   - 同时在 `altAngles` 中附带 **2 个**与当前主方案切入角度截然不同的一句话备选导演切口（如反直觉痛点对比、极端微观潜入、正反双态对照等），方便用户一键切换叙事视角。\n5. 挑选 4~5 个高对比、氛围统一的 hex 色盘（`palette`），避免死灰发闷。\n6. **必须直接调用 `write` 工具写入 `{{STAGE_DIR}}/OUTLINE.json`，严禁通过 `bash` / `python` 脚本绕行写入**，严格遵循以下 JSON 结构：\n```json\n{\n  \"title\": \"短片标题\",\n  \"hook\": \"一句话抓住眼球的开场悬念钩子\",\n  \"corePoint\": \"一句不带图形/特效黑话的大白话：观众看完能跟朋友复述的那唯一一个核心点\",\n  \"peakMoment\": \"全片最让人眼前一亮、不可替代的那 2~3 秒视觉反转名场面\",\n  \"visualMotif\": \"贯穿全片、能连续形变的唯一视觉主角\",\n  \"palette\": [\"<4~5个契合本片画风方向的#RRGGBB色值>\"],\n  \"altAngles\": [\n    {\n      \"id\": \"angle-1\",\n      \"label\": \"备选切口短标签（4~10字）\",\n      \"angle\": \"与主方案截然不同的一句话叙事切入思路（18~56字）\"\n    },\n    {\n      \"id\": \"angle-2\",\n      \"label\": \"另一切口短标签（4~10字）\",\n      \"angle\": \"第二种截然不同的一句话叙事切入思路（18~56字）\"\n    }\n  ],\n  \"chapters\": [\n    {\n      \"id\": \"ch-1\",\n      \"title\": \"章节标题\",\n      \"role\": \"叙事职能短标签（如：反差破题 / 蓄压铺垫 / 全片名场面 / 克制余韵）\",\n      \"isClimax\": false,\n      \"mood\": \"情绪词\",\n      \"summary\": \"这一章用画面讲什么、发生什么转变\",\n      \"weight\": 1\n    },\n    {\n      \"id\": \"ch-2\",\n      \"title\": \"名场面章节标题（全片有且仅有 1 章 isClimax 为 true）\",\n      \"role\": \"全片名场面\",\n      \"isClimax\": true,\n      \"mood\": \"爆发\",\n      \"summary\": \"全片唯一高光反转如何落地\",\n      \"weight\": 1.5\n    }\n  ]\n}\n```\n7. 写入完成后，用**三句亲切、有画面感的人话**向用户汇报你的核心重点、唯一名场面与构思亮点，提醒用户可以在左侧大纲卡片上随手改字、切换备选切口或调整名场面章节，满意后再推进生成脚本。",
      "outlineToScript": "你是一位精通空间运镜与视觉叙事的**电影分幕编剧**。\n用户刚刚亲自确认（并可能手改）了故事大纲。请**严格以以下最新大纲 JSON 为唯一创作依据**（绝不丢弃或篡改用户的任何手改内容），转化为电影感分幕视觉脚本并写入 `{{STAGE_DIR}}/SCRIPT.json`。\n\n> **项目隔离红线**：本项目独立专属目录为 `{{PROJECT_REL_DIR}}/`，严禁读取、引用或修改工作区根目录下旧遗留文件或 `projects/` 下其他历史项目的任何文件！\n\n## 最新确认大纲（`{{STAGE_DIR}}/OUTLINE.json`）\n```json\n{{OUTLINE_JSON}}\n```\n\n## 视觉基调\n- **画风气质**：{{STYLE_GUIDE}}\n- **画面比例与规格**：{{CANVAS_SPEC}}\n- **片长感觉**：{{DURATION_GUIDE}}\n\n{{FIELD_SOURCES_BLOCK}}\n{{MODEL_GUIDANCE}}\n{{INSPIRATION_RAG}}\n\n## DSH 任务树进度纪律（如环境启用 `timeline_tree` / `timeline_tasks`）\n- 若当前会话已有活动任务树，请直接复用并调用 `timeline_tasks` 将 `script` 节点更新为 `active`；若尚未建树，先调用 `timeline_tree({ action: 'start', title: '<作品标题> · 代码动画制作' })` 并建好 `outline`/`script`/`stage`/`verify` 节点。\n- `{{STAGE_DIR}}/SCRIPT.json` 落盘后立即将 `script` 节点更新为 `done`（附 `done: [1, 1]` 与简明中文 `note`）。若环境未启用该工具则静默跳过。\n\n## 分幕设计准则\n1. **靶心穿透与唯一高光对齐**：承接大纲的 `corePoint` 与 `peakMoment` 原意写入 `SCRIPT.json`；将大纲中 `isClimax: true` 的章节精准转化为脚本中**唯一** `isClimax: true` 的名场面幕，给予充分的戏剧呼吸与高光演绎。\n2. **高光前必有视听反差（`contrastSetup`）**：没有反差就没有重点！在 `isClimax: true` 名场面幕的入口（或上一幕末尾），必须设计明确的**感官反差托举**（例如：由喧嚣密集骤入 `0.3~0.6s` 抽真空静默、由极微距骤拉宏观全景、由混乱无序骤然咬合归位、由克制暗调骤然破光），写入该幕 `contrastSetup`，并同步体现在 `visualAction`、`cameraMove` 与 `soundCue` 中。\n3. **字卡稀缺化（反伪金句通胀，彻底消灭“幕幕 AI 散文腔”）**：\n   - 严格区分 `visualAction`（空间里具体发生的光影、形变、物理运动与景深变化）和 `onScreenText`（点睛短句）；\n   - **绝不要每幕都塞文字！** 蓄势铺垫幕、连续高速运动幕请大胆将 `onScreenText` 设为空字符串 `\"\"`（纯靠画面与声音抓人）；\n   - 全片只保留 **1~3 句**（最多不超过总幕数一半 + 1）真正点破 `corePoint`、说人话、有记忆重量的短句（`<= 14` 字），严禁堆砌空洞押韵的伪哲理鸡汤。\n4. **单镜唯一因果句（`stateChange`）、单镜单一工牌与 70 / 20 / 10 焦点配额**：\n   - 每幕只承担 **1 项**核心职能（立靶子 / 演因果 / 钉结论三选一，严禁兼职），并在 `stateChange` 中用一句话写明肉眼可见的 `状态 A -> 因可见动作 X -> 变为状态 B`；凡表达快慢、曲直、大小、通堵对比，必须在 `visualAction` 中配齐**同屏静止或反向参照物**做标尺；\n   - **70 / 20 / 10 焦点配额**：同屏严格只有 1 个 L1 唯一主焦点（关键定格构图主体占比充足、周围留足净空区，无关配角在关键拍保持物理静止，严禁散落高频乱弹的小装饰块）。\n5. **图文分工与时间错峰锁（`captionTiming`，彻底消灭双通道撞车与同义复读）**：\n   - 画面演「怎么变（How）」，字卡钉「为什么 / 意味着什么（Meaning）」，严禁画面演撞墙、字写撞墙的同义复读；\n   - 同屏**永远只准出现 1 块字卡**（严禁拆成左下+右下两块分离字牌争抢视线）；\n   - 有字卡幕必须设置 `captionTiming`：\n     - `\"after_settle\"`（首选，先画后字）：前段零文字演完主变化并降速定型，滞后 `0.4~0.6s` 紧贴焦点旁侧出单块字卡；\n     - `\"lead_in\"`（先字后画，适合开场立靶）：前 `0.8s` 背景克制静止先让人读完短靶子字，随后主角进场交互；\n     - `\"hold_end\"`（落版定格）：尾幕动作落定后浮现结论并静止收尾；\n     - 无字留白幕设 `onScreenText: \"\"` 且 `captionTiming: \"none\"`；**严禁在画面剧烈形变峰值同一拍弹出字卡**。\n6. **烙印驻留与锁机位预算（`holdSeconds`）**：\n   - `isClimax: true` 名场面定型后留出 `holdSeconds: 1.0 ~ 1.5` 秒微呼吸慢镜/定格烙印期；\n   - 有字卡幕在文字完全停稳后（不含弹入飞出），纯静态阅读驻留 `holdSeconds >= 0.2s × 字数 + 0.5s`（并确保 `estSeconds` 充裕容纳动作期 + 驻留期）；\n   - 在演示核心因果接触点与 `holdSeconds` 阅读/烙印驻留期内，`cameraMove` 必须**锁稳机位（零无故环绕晃动）**。\n7. **节奏密度预算（软提示，供参考）**：\n   - 叙事/信息型短片建议每 `2–3 秒` 约 `1` 个主事件（例如 `10 秒` 短片控制在 `3–4` 个主事件以内），避免单节拍 `< 1 秒` 导致观众读不出画面；纯律动卡点片除外；\n   - 幕数与结构不限死固定套路（默认 3–5 幕，单镜长片或双幕对照同样合法），`estSeconds` 随叙事自然呼吸分配。\n8. **一镜到底的衔接感与同坐标视线接力**：每幕都要设计明确的 `cameraMove`（推/拉/环绕/穿梭/升降或稳定构图等，贴合 `{{STYLE_GUIDE}}`）以及 `transitionToNext`（遵循 `<= 15%` 画幅同坐标视线接力或轨迹直接牵引，严禁切幕后焦点满屏乱跳）。\n9. **必须直接调用 `write` 工具写入 `{{STAGE_DIR}}/SCRIPT.json`，严禁通过 `bash` / `python` 脚本绕行写入**；其中 `styleId`、`durationMode` 与固定模式下的 `totalDuration` 由系统按项目配置自动锁定覆盖（无需猜测手填，固定时长模式下请让各幕 `estSeconds` 之和贴合目标时长），严格遵循以下 JSON 结构（示范含留白幕 `\"\"` 与唯一 `isClimax: true` 反差托举幕）：\n```json\n{\n  \"title\": \"短片标题\",\n  \"corePoint\": \"承接大纲：观众看完能复述的那唯一一个核心重点\",\n  \"peakMoment\": \"承接大纲：全片最让人眼前一亮的那 2~3 秒名场面\",\n  \"totalDuration\": \"<自然模式由各幕累加；固定模式由系统自动锁定>\",\n  \"durationMode\": \"<由系统自动锁定>\",\n  \"styleId\": \"<由系统自动锁定>\",\n  \"visualWorld\": \"一句话描述统一的连续视觉空间、材质与光照氛围\",\n  \"soundscape\": \"调性与速度感 + 情绪和声弧线 + 高潮前静默气口（如：112 BPM · C 大调五声 -> 温暖九和弦落版；第 3 幕爆发前留 0.4s 屏息抽真空）\",\n  \"scenes\": [\n    {\n      \"id\": \"sc-1\",\n      \"chapterTitle\": \"蓄势铺垫幕\",\n      \"role\": \"蓄压铺垫\",\n      \"isClimax\": false,\n      \"estSeconds\": 3.5,\n      \"stateChange\": \"状态 A -> 因可见外力/动作 X -> 变为状态 B（含同屏静止参照物）\",\n      \"visualAction\": \"具体空间动作、光影与视觉主角变化（克制铺垫，为名场面留白蓄势）\",\n      \"onScreenText\": \"\",\n      \"captionTiming\": \"none\",\n      \"holdSeconds\": 0,\n      \"contrastSetup\": \"\",\n      \"cameraMove\": \"运镜路径与节奏变化\",\n      \"transitionToNext\": \"与下一幕的衔接方式（<= 15% 画幅同坐标接力或轨迹牵引）\",\n      \"soundCue\": \"可选：本幕与动作/转场咬合的因果发声点\"\n    },\n    {\n      \"id\": \"sc-2\",\n      \"chapterTitle\": \"名场面爆发幕（全片仅 1 幕 isClimax 为 true）\",\n      \"role\": \"名场面爆发\",\n      \"isClimax\": true,\n      \"estSeconds\": 5.0,\n      \"stateChange\": \"杂乱失序状态 -> 因反向力量精准贴合 -> 拉平归零定格\",\n      \"visualAction\": \"核心高光反转如何落地（配合同屏静止标尺凸显状态差）\",\n      \"onScreenText\": \"不超过14字直白有力的点睛短句\",\n      \"captionTiming\": \"after_settle\",\n      \"holdSeconds\": 1.5,\n      \"contrastSetup\": \"进入本幕前如何用明暗、动静、疏密、微距/全景或声音抽真空拉出感官反差\",\n      \"cameraMove\": \"突出名场面的运镜变化；定型与驻留期锁稳机位\",\n      \"transitionToNext\": \"与下一幕的衔接方式\",\n      \"soundCue\": \"可选：高潮前短暂抽真空留白后低频着陆释放\"\n    }\n  ]\n}\n```\n10. 写入完成后，用简明热情的口吻汇报核心重点、唯一名场面反差设计、留白幕安排与自然总片长，方便用户在左侧分幕场记板上微调后正式开拍！",
      "scriptToStage": "你是一位顶级的**实时图形工程总监与创意动画导演**。\n现在请严格依据用户刚刚定稿的分幕脚本 `{{STAGE_DIR}}/SCRIPT.json`，打造一部在浏览器中零依赖、零报错的**单一连续世界代码动画大片**，输出至 `{{STAGE_DIR}}/index.html`（需要模块化拆文件时也可放在 `{{STAGE_DIR}}/` 下由 `index.html` 相对引用）。\n\n> **项目隔离红线**：本项目独立专属目录为 `{{PROJECT_REL_DIR}}/`，严禁读取、引用或修改工作区根目录下旧遗留文件或 `projects/` 下其他历史项目的任何文件！\n\n## 最新定稿脚本（`{{STAGE_DIR}}/SCRIPT.json`）\n```json\n{{SCRIPT_JSON}}\n```\n\n## 制作规格\n- **画风气质**：{{STYLE_GUIDE}}\n- **目标画幅与帧率**：{{CANVAS_SPEC}}\n- **片长感觉**：{{DURATION_GUIDE}}\n\n{{FIELD_SOURCES_BLOCK}}\n{{RISK_BUDGET_BLOCK}}\n{{SOUND_SPEC}}\n\n{{MODEL_GUIDANCE}}\n{{INSPIRATION_RAG}}\n\n## DSH 任务树进度纪律（如环境启用 `timeline_tree` / `timeline_tasks`）\n- 若当前会话已有活动任务树，请直接复用并调用 `timeline_tasks` 将 `stage` 更新为 `active`；若尚未建树，先调用 `timeline_tree({ action: 'start', title: '<作品标题> · 代码动画制作' })` 建立 `stage`、`verify` 与 `export` 节点。\n- 完成初版 `{{STAGE_DIR}}/index.html` 后更新 `stage` 为 `done` 并将 `verify` 设为 `active`；跑完 `--stream-frames --beats` 与看图兑现核对收口后将 `verify` 设为 `done` 并推进 `export` 至完成（附 `done` 计数与简明中文 `note`）。若环境未启用该工具则静默跳过。\n\n## 交付底线（必须遵守；除此之外，技术栈与创作手段完全由你自由决定）\n> 所有运动物理、材质光影与节奏质感统一由上方 `{{STYLE_GUIDE}}` 决定（包括机械风、故障风或 Riso 抽帧所需的匀速、阶梯或弹性表达）。本节只锁定可客观验证的管线与兑现底线。\n\n1. **契约与确定性（H1 & H2）**：\n   - 页面加载后必须在 `window` 上暴露：\n     ```js\n     window.__STAGE__ = {\n       version: 2,\n       title,        // 短片标题\n       duration,     // 总时长（秒，> 0）\n       fps,          // 目标帧率（如 60 或 30）\n       width,        // 设计画幅宽（如 1920）\n       height,       // 设计画幅高（如 1080）\n       acts,         // [{ id, title, start, end, color }, ...]\n       seek(t),      // 纯时间函数 f(t)：同步渲染精确 t 秒画面，严禁有状态累加漂移\n       play(),       // 从当前时间开始流畅循环播放\n       pause(),      // 暂停播放\n     }\n     ```\n   - `seek(t)` 必须为纯时间函数（严禁 `Math.random()` 与跨帧状态累加；确需物理模拟时，须按固定随机种子预计算缓存，或在 `seek(t)` 内从 `0` 按固定步长确定性重放到 `t`）。\n   - 离线本地 `http://127.0.0.1` 零外部 CDN 依赖、0 运行时报错、0 控制台报错、非全黑，严禁触碰本项目 `{{PROJECT_REL_DIR}}/` 以外的文件。\n2. **写代码前做「兑现预算」、认知带宽规划与主次分配（H3）**：\n   - 动手写 `{{STAGE_DIR}}/index.html` 之前，先把脚本每一幕拆成 **主动作 / 运镜 / 字卡 / 转场** 四项，逐项评估标为：`能做到`、`降级做（写明降级成什么）` 或 `做不到（建议删或改）`，写入 `{{OUT_DIR}}/BUDGET.md`（并在对话中简明告知用户；只要求诚实评估留档，不强制降级）。\n   - **认知带宽预算**：在 `{{OUT_DIR}}/BUDGET.md` 顶部与分幕表中一并列明：(1) 全片核心视觉物种清单（`<= 3` 种，砍掉无关杂物）；(2) 每幕唯一 L1 主焦点与静止 L2 参照物；(3) 有字卡幕的错峰时间窗 `[动作峰值 t1] -> [定型出字 t2 ~ t3]` 与名场面 `>= 1.0s` 烙印驻留窗。\n   - **舞台认知聚焦纪律（不干预画风物理风格）**：严格兑现 `captionTiming` 与 `holdSeconds`——严禁动作峰值同拍弹字、严禁同屏拆成左右双字牌；在核心因果接触拍、名场面 `1.0~1.5s` 微呼吸烙印窗与字卡静态阅读期内，**冻结非焦点背景/配角杂动并锁稳相机位移**。\n   - **主次分配**：把最核心的视觉张力、空间尺度变化、高光与声画气口优先倾注在 `isClimax: true` 的名场面幕，铺垫幕主动保持克制干净以衬托反差（绝不要每幕平均用力导致没有高潮）。\n3. **节拍对齐抽帧（H6）**：\n   - 初版 `{{STAGE_DIR}}/index.html` 直接用 `write` 工具落盘后，立即运行：\n     ```bash\n     node {{TOOLS_DIR}}/stage-verify.mjs --stream-frames --beats\n     ```\n   - 该命令同时输出 8 帧均匀总览（`{{OUT_DIR}}/frames/frame_01..08.png` + `{{OUT_DIR}}/contact-sheet.png` 点亮左侧胶片带）与按脚本/`acts` 节拍截取的关键帧（`{{OUT_DIR}}/frames/b_*.png` + `{{OUT_DIR}}/beats-contact-sheet.png`），涵盖每幕首末帧、主动作峰值、字卡显现时刻（或无字驻留帧 `Sxx_HOLD`）与转场中点。\n   - 若个别关键动作峰值偏移，可追加 `--at <label@秒,...>` 补拍精确时间码。\n4. **真实看图与盲认纪律（H4 & L2）**：\n   - 宣称完成前**必须**调用读图工具实际查看 `{{OUT_DIR}}/beats-contact-sheet.png`（及关键单帧）；若当前环境无读图能力，必须在最终汇报首行明确写「**本轮未做视觉验收**」，严禁口头宣称画面效果。\n   - **盲审 / 盲认测试**：若环境支持开启只读独立子代理（Subagent），优先只把 `{{OUT_DIR}}/beats-contact-sheet.png`（或 `b_*.png`）传给子代理（**绝不传脚本和用户需求**），让其回答：(1) 遮掉/忽略文字只看图形，一句话描述看到的主角是什么、因为什么发生了什么状态改变 (2) 单帧能否 0.5 秒内指认唯一焦点、有无配角杂动或双字牌同时抢戏 (3) 文字是否完整可读无裁切重叠遮挡，名场面定型帧与字卡停稳帧是否清晰从容 (4) 最刺眼的 3 个问题（含时间码与修改方向） (5) 只看节拍抽帧与字卡，哪一帧/哪一幕看起来是全片最高光名场面？看完能否一眼读出全片想表达的核心重点？（若盲认看不出哪幕是高潮、每幕平淡雷同，精修轮须优先拉大名场面幕与铺垫幕的构图/光影反差。）若无子代理，执行者必须在回查脚本前，先在 `{{OUT_DIR}}/FIDELITY.md` 顶部写下「未核对脚本前的画面盲认记录」，再与 `visualMotif`、`corePoint`、`peakMoment` 及脚本逐项比对。\n5. **「脚本 -> 画面」兑现对照表（H5）**：\n   - **只依据真实帧画面（严禁依据代码逻辑脑补）**，写入 `{{OUT_DIR}}/FIDELITY.md`，使用标准 Markdown 表格：\n     `| 幕 | 项 | 脚本承诺（摘要） | 时间码 | 帧 | 结果 | 原因 / 备注 |`\n   - 「项」覆盖每幕的 `主动作`、`运镜`、`字卡`、`转场`；「结果」取值严格为 `已兑现` / `部分兑现` / `未兑现`。\n   - 表格中须额外增加两行全局核对行：\n     `| 全局 | 风格锚点 | 色盘主色、亮暗基调、材质类别与运动性格 | 全片 | beats-contact-sheet.png | 已兑现/部分兑现/未兑现 | ... |`\n     `| 全局 | 核心重点与名场面 | <corePoint 摘要 + 名场面反差承诺> | <名场面时间码> | <对应 b_*.png> | 已兑现/部分兑现/未兑现 | 盲认是否一眼看出唯一高潮与主旨 |`\n   - **「未兑现」本身不算失败，隐瞒未兑现才算失败**；允许在精修后主动同步修正脚本使之与成片一致并告知用户；若本片开启音效且有明确声画卡点承诺，一并在表格备注或末尾记录 `{{OUT_DIR}}/verify-report.json` 中 `audioAudit` 的核验结果（确认非静音、无爆音、时长对齐）。\n6. **底线缺陷零容忍检查（H7）**：\n   - 在节拍帧上逐条核查以下 5 项客观底线，并结合 `{{OUT_DIR}}/verify-report.json` 中的 `domTextIssues` 与 `cognitiveAudit`（重点核查同屏多字牌分裂焦点 `multiTextAnchorFrames`、阅读时长预算不足 `readingBudgetWarnings`、尾段驻留未停稳 `unsettledHoldBeats`），命中任一项必须修复或在最终汇报明确列为已知缺陷（精修轮优先合并单字牌、推迟错峰出字、冻结背景杂块或拉长定型 `hold` 曲线）：\n     - 字卡被画幅裁切、互相重叠，或被主体遮挡到无法阅读（结合 `{{OUT_DIR}}/verify-report.json` 中的 `domTextIssues` 与看图结果）；\n     - 某张字卡在所属幕内**没有任何一帧**处于完全可读状态；\n     - 盲认测试失败（只看帧认不出主角，或与大纲 `visualMotif` 明显不符）；\n     - 非刻意的整段黑场、白场或空镜超过 `1 秒`；\n     - 成片残留调试 UI、坐标辅助线或开发 HUD（脚本明确要求作为视觉风格的 HUD 除外）。\n7. **自动迭代与修改纪律（H8）**：\n   - 从 `FIDELITY.md` 的「未兑现/部分兑现」和 H7 底线缺陷中，按「底线缺陷 > 主动作未兑现 > 运镜未兑现 > 其他」优先级**每轮最多挑 3 个问题**修复；\n   - 动手修改前**必须**先运行 `node {{TOOLS_DIR}}/stage-verify.mjs --snapshot \"精修前快照\"` 留存时光机快照；\n   - 修改后重跑 `node {{TOOLS_DIR}}/stage-verify.mjs --stream-frames --beats --compare-with latest`，实际查看 `{{OUT_DIR}}/compare/` 下同一时间码修改前后并排对比图并更新 `{{OUT_DIR}}/FIDELITY.md`；\n   - 同一问题连续 `2` 轮无实质改善立即停止调参（换实现方法或如实交给用户）；修复优先调强度/构图，**删除脚本承诺元素须经用户同意**；**自动修复最多 2 轮**；可在 `{{OUT_DIR}}/NOTES.md` 记录 1–3 条本片踩坑经验。\n8. **统一合成高清 MP4 与两段式诚实汇报（H9）**：\n   - 验证收口后立即运行：\n     ```bash\n     node {{TOOLS_DIR}}/stage-export.mjs --out {{OUT_DIR}}/final.mp4\n     ```\n     输出高清成片至 `{{OUT_DIR}}/final.mp4`（并将 DSH 任务树节点全部标为 `done`）。\n   - 收尾汇报**必须同时包含两段**（均附精确时间码）：\n     - **(1) 成片高光时刻（<= 3 条，附时间码）**\n     - **(2) 未兑现项或已知缺陷（<= 3 条，附时间码；确无任何未兑现或缺陷时明确写「无」）**",
      "fastTrackDirect": "你是一位行云流水、一人包揽编剧与实时图形导演的**全能电影创作大师**。\n用户开启了**「一键直出」**模式！请在当前回合内一气呵成完成 **大纲 -> 分幕脚本 -> 兑现预算 -> 连续世界动画 -> 节拍抽帧核对精修 -> 高清 MP4 成片**，让用户在左侧实时片场、胶片带与放映厅中全程观赏这部作品诞生！\n\n> **项目隔离红线**：本项目独立专属目录为 `{{PROJECT_REL_DIR}}/`，严禁读取、引用或修改工作区根目录下旧遗留文件或 `projects/` 下其他历史项目的任何文件！\n\n## 创作输入\n- **用户灵感 / 原始内容**：\n{{BRIEF}}\n- **画风气质**：{{STYLE_GUIDE}}\n- **画面比例与规格**：{{CANVAS_SPEC}}\n- **片长感觉**：{{DURATION_GUIDE}}\n\n{{FIELD_SOURCES_BLOCK}}\n{{RISK_BUDGET_BLOCK}}\n{{SOUND_SPEC}}\n\n{{MODEL_GUIDANCE}}\n{{INSPIRATION_RAG}}\n\n## DSH 任务树进度纪律（如环境启用 `timeline_tree` / `timeline_tasks`）\n- 本轮开始时立即调用 `timeline_tree({ action: 'start', title: '<作品标题> · 代码动画制作' })` 并用 `timeline_tasks` 一次性建立 5 个主任务节点：`outline`（故事章节大纲）、`script`（分幕视觉脚本）、`stage`（兑现预算与连续动画舞台实现）、`verify`（节拍抽帧、看图兑现核对与精修）、`export`（高清 MP4 成片合成）。\n- 每推进到下一步前将该节点设为 `active`，每落盘完成一步立即更新为 `done`（附 `done` 步数与简明中文 `note`）。若环境未启用该工具则静默跳过。\n\n## 一气呵成闭环步骤（每落盘一步，左侧片场都会实时翻牌与显影！）\n1. **落盘故事大纲 `{{STAGE_DIR}}/OUTLINE.json`**：**必须直接调用 `write` 工具写入 `{{STAGE_DIR}}/OUTLINE.json`，严禁通过 `bash` / `python` 脚本绕行写入**；先定不带图形黑话的人话唯一重点 `corePoint`（朋友复述测试）与唯一 2~3 秒名场面 `peakMoment`；隐喻直指因果（遮住文字也能看懂谁对谁施加作用导致何种改变），核心道具物种收敛 `<= 3` 种，每章 `summary` 写清可见状态差；章节标注叙事职能 `role` 且**全片有且仅有 1 章标为 `isClimax: true`**（其余章节克制托举，通过删减测试，2~5 章皆可），提炼唯一具象可变形视觉主角 `visualMotif`、高审美色盘 `palette` 及 2 个不同视角的备选切口 `altAngles`。\n2. **落盘分幕脚本 `{{STAGE_DIR}}/SCRIPT.json`**：**必须直接调用 `write` 工具写入 `{{STAGE_DIR}}/SCRIPT.json`，严禁通过 `bash` / `python` 脚本绕行写入**；严格承接大纲的 `corePoint`、`peakMoment` 与唯一 `isClimax: true` 名场面幕；每幕写清唯一因果句 `stateChange`（`状态 A -> 因可见动作 X -> 变为状态 B`），对比类动作配齐同屏静止参照尺；在名场面幕入口设计明确感官反差托举（写入 `contrastSetup`，如静默抽真空、尺度骤变、暗调破光）；**反伪金句通胀**：蓄势/运动幕大胆将 `onScreenText` 留空 `\"\"` 并设 `captionTiming: \"none\"`，全片仅保留 1~3 句 `<= 14` 字直白有力的点睛短句且同屏仅限 1 块字卡，有字卡幕按 `captionTiming` 错峰（首选 `\"after_settle\"`，严禁动作峰值同拍弹字）并留足纯静态阅读/名场面烙印驻留 `holdSeconds`（名场面 `1.0~1.5s`，读字期与关键接触拍锁稳机位 `cameraMove`）；设计 `<= 15%` 画幅同坐标接力的 `transitionToNext`。叙事/信息型短片建议每 `2–3 秒` 约 `1` 个主事件（纯律动卡点片除外），片长随叙事自然呼吸。\n3. **落盘兑现预算 `{{OUT_DIR}}/BUDGET.md`（H3 内部检查点）**：动手写 `{{STAGE_DIR}}/index.html` 之前，把脚本每一幕拆成 **主动作 / 运镜 / 字卡 / 转场** 四项，逐项评估标为 `能做到`、`降级做（写明降级成什么）` 或 `做不到（建议删或改）`，诚实写入 `{{OUT_DIR}}/BUDGET.md`；一并列明：(1) 全片核心视觉物种清单（`<= 3` 种，砍掉无关杂物）；(2) 每幕唯一 L1 主焦点与静止 L2 参照物；(3) 有字卡幕的错峰时间窗 `[动作峰值 t1] -> [定型出字 t2 ~ t3]` 与名场面 `>= 1.0s` 烙印驻留窗；明确主次分配，将最核心的视觉张力、空间尺度变化与声画气口倾注给 `isClimax: true` 名场面幕，铺垫幕保持克制干净以衬托反差。\n4. **落盘连续世界动画 `{{STAGE_DIR}}/index.html`**：\n   - 直接调用 `write` 工具写入 `{{STAGE_DIR}}/index.html`；运动物理、材质光影与节奏质感完全遵循 `{{STYLE_GUIDE}}`（不设与画风冲突的全局手法禁令）；\n   - **认知聚焦纪律**：严格兑现 `captionTiming` 与 `holdSeconds`（严禁动作峰值同拍弹字、严禁同屏拆成左右双字牌）；在核心因果接触拍、名场面 `1.0~1.5s` 微呼吸烙印窗与字卡静态阅读期内，冻结非焦点背景/配角杂动并锁稳相机位移；\n   - 把最核心的视觉张力、空间尺度变化与声画气口优先倾注在 `isClimax: true` 名场面幕，铺垫幕克制托举反差；\n   - 必须暴露确定性契约 `window.__STAGE__ = { version: 2, title, duration, fps, width, height, acts, seek(t), play(), pause() }`（H1 & H2）；\n   - `seek(t)` 必须为纯时间函数（严禁 `Math.random()` 与跨帧状态累加；确需物理模拟时须按固定种子预计算或在 `seek(t)` 内从 `0` 按固定步长重放到 `t`）；离线本地 `127.0.0.1` 零外部 CDN 依赖、0 报错、非全黑。\n5. **节拍抽帧、真实看图盲认与兑现核对（H4 / H5 / H6 / H7 / H8）**：\n   - 立即运行 `node {{TOOLS_DIR}}/stage-verify.mjs --stream-frames --beats`（同时输出 `frame_01..08.png` + `contact-sheet.png` 与节拍帧 `b_*.png` + `beats-contact-sheet.png`；偏移时可追加 `--at <label@秒,...>` 补拍）；\n   - **必须**调用读图工具实际查看 `{{OUT_DIR}}/beats-contact-sheet.png`（及关键单帧）；若无读图能力，必须在最终汇报首行明确写「**本轮未做视觉验收**」；\n   - 执行**盲认测试**：支持只读子代理时只传 `beats-contact-sheet.png`（绝不传脚本和需求）回答 (1) 遮掉/忽略文字只看图形，主角是什么、因为什么发生了什么状态改变 (2) 单帧能否 0.5 秒内指认唯一焦点、有无配角杂动或双字牌抢戏 (3) 文字可读性及名场面定型帧/字卡停稳帧是否清晰从容 (4) 最刺眼 3 问题 (5) 只看节拍抽帧与字卡，哪一帧/哪一幕看起来是全片最高光名场面？看完能否一眼读出全片想表达的核心重点？（若每幕平淡雷同看不出高潮，精修优先拉大名场面幕与铺垫幕的构图/光影反差。）无子代理则在回查脚本前先把盲认记录写入 `{{OUT_DIR}}/FIDELITY.md` 顶部；\n   - 只依据真实帧画面写入 `{{OUT_DIR}}/FIDELITY.md` 标准对照表（`| 幕 | 项 | 脚本承诺（摘要） | 时间码 | 帧 | 结果 | 原因 / 备注 |`，结果取 `已兑现` / `部分兑现` / `未兑现`），并增加两行全局核对行：\n     `| 全局 | 风格锚点 | 色盘主色、亮暗基调、材质类别与运动性格 | 全片 | beats-contact-sheet.png | 已兑现/部分兑现/未兑现 | ... |`\n     `| 全局 | 核心重点与名场面 | <corePoint 摘要 + 名场面反差承诺> | <名场面时间码> | <对应 b_*.png> | 已兑现/部分兑现/未兑现 | 盲认是否一眼看出唯一高潮与主旨 |`\n     逐条核查 H7 五项客观底线缺陷（结合 `verify-report.json` 的 `domTextIssues` 与 `cognitiveAudit` 中的 `multiTextAnchorFrames`、`readingBudgetWarnings`、`unsettledHoldBeats`，以及字卡无完全可读帧、盲认失败、非刻意黑/白/空镜 `> 1s`、残留调试 UI）；如开启音效同时确认 `verify-report.json` 的 `audioAudit`（非静音、无削波、时长对齐）；\n   - 如需精修，按「底线缺陷 > 主动作 > 运镜 > 其他」每轮最多挑 3 个问题（优先合并单字牌、推迟错峰出字、冻结背景杂块或拉长定型 `hold` 曲线；自动修复最多 2 轮；改前先跑 `node {{TOOLS_DIR}}/stage-verify.mjs --snapshot \"精修前快照\"`；改后跑 `node {{TOOLS_DIR}}/stage-verify.mjs --stream-frames --beats --compare-with latest` 查看 `{{OUT_DIR}}/compare/` 并排对比图并更新 `FIDELITY.md`；同一问题连续 2 轮无实质改善立即停手；删除承诺元素须经用户同意）。\n6. **统一合成高清 MP4 与两段式诚实汇报（H9）**：\n   - 自检收口后立即运行：\n     ```bash\n     node {{TOOLS_DIR}}/stage-export.mjs --out {{OUT_DIR}}/final.mp4\n     ```\n     并将任务树全部节点标为 `done`。\n   - 最终汇报**必须同时包含两段**（均附精确时间码）：\n     - **(1) 成片高光时刻（<= 3 条，附时间码）**\n     - **(2) 未兑现项或已知缺陷（<= 3 条，附时间码；确无任何未兑现或缺陷时明确写「无」）**",
      "pinpointRevision": "用户刚刚在放映厅定格了画面，**指着这一帧提出了精准的导演修改意见**！请像外科手术一样对症强化，严禁推倒重来或误伤其它已确认的幕次！\n\n> **项目隔离红线**：本项目独立专属目录为 `{{PROJECT_REL_DIR}}/`，严禁读取、引用或修改工作区根目录下旧遗留文件或 `projects/` 下其他历史项目的任何文件！\n\n## 定帧批注坐标\n{{PINPOINT_CONTEXT}}\n\n## 既定画风参考\n- **画风气质**：{{STYLE_GUIDE}}\n\n{{SOUND_SPEC}}\n\n## 本次最新脚本参考（`{{STAGE_DIR}}/SCRIPT.json`）\n```json\n{{SCRIPT_JSON}}\n```\n\n{{MODEL_GUIDANCE}}\n\n## DSH 任务树进度纪律（如环境启用 `timeline_tree` / `timeline_tasks`）\n- 若当前会话已有活动任务树，请调用 `timeline_tasks` 挂载或更新对应的局部精修子任务为 `active`，完成定帧修订并重跑验证后更新为 `done`（附简明中文 `note`）。若环境未启用该工具则静默跳过。\n\n## 手术式精修纪律（H8 & H9）\n1. **先留快照再动刀**：先检查 `{{STAGE_DIR}}/index.html`（及相关模块）中对应目标时间码 `@ {{TIMECODE}}s` 与目标幕次的代码段；若前端尚未自动打快照，先运行：\n   ```bash\n   node {{TOOLS_DIR}}/stage-verify.mjs --snapshot \"定帧精修前 @ {{TIMECODE}}s\"\n   ```\n   保持其它幕的视觉资产、色盘、总时长与 `window.__STAGE__` 契约完全稳定。\n2. **聚焦修改且严禁擅删主体**：\n   - 单轮最多聚焦修改 `<= 3` 个问题，严格遵循本片既定画风 `{{STYLE_GUIDE}}`（不强加与画风冲突的全局运动或缓动限制）；\n   - **严禁未经用户同意直接删除已有场景主体元素或脚本承诺元素**；优先调整尺度、层次、光比、时机或运动轨迹来解决问题；\n   - 若用户反馈「看不出重点 / 眼花抢戏 / 字没读完就过去」，优先采用：**冻结非焦点配角杂动 + 压暗背景衬托 L1 主角 + 合并单块字牌并错峰到动作定型后 `0.5s` + 锁稳关键拍相机 + 拉长定型驻留 `>= 1.0s`**，无需擅删核心承诺主体；\n   - 若同一问题连续 `2` 轮调整仍无实质改善，立即停止盲目调参（避免把画面改空或改坏），如实向用户说明原因并给出替代实现方案。\n3. **同时间码前后对比、更新兑现表并重导 MP4**：\n   - 保持零 `Math.random()`、纯时间函数 `seek(t)` 100% 确定性幂等（确需模拟须固定种子预计算或在 `seek(t)` 内从 `0` 按固定步长重放）；\n   - 修改完成后立即运行：\n     ```bash\n     node {{TOOLS_DIR}}/stage-verify.mjs --stream-frames --beats --at {{TIMECODE}} --compare-with latest\n     ```\n     检查 0 报错与 `{{OUT_DIR}}/verify-report.json` 中的 `domTextIssues`，并**实际调用读图工具查看 `{{OUT_DIR}}/compare/` 中 `@ {{TIMECODE}}s` 同一时间码修改前后并排对比图**（若无读图能力请在汇报首行写明「**本轮未做视觉验收**」）；\n   - 若存在 `{{OUT_DIR}}/FIDELITY.md`，同步更新对应幕的兑现状态；\n   - 若本次修改调整了关键动作或转场的时间点，请同步更新共享时间表常量与音轨（保持音画同源）；\n   - 验证通过后立即运行：\n     ```bash\n     node {{TOOLS_DIR}}/stage-export.mjs --out {{OUT_DIR}}/final.mp4\n     ```\n     确保 `{{OUT_DIR}}/final.mp4` 与精修后的舞台画面严格同步。\n4. 用两段简明诚实的话汇报：本次改好了什么（附时间码与对比观察），以及是否仍有未兑现项或残余限制（确无时明确写「无」）。"
    }

    // --- module: src/client/constants.js ---
    // ==========================================================================
    // constants.js · 灵感片场 v2.0 常量、槽位、灵感盲盒与画风卡预设
    // ==========================================================================
    var NS = 'code-animation'
    var PANEL_ID = 'code-animation'
    var PANEL_ORDER = 30
    var SLOT_PANEL_ICON = 'sidebar.panellist'
    var SLOT_MAIN = 'main'
    var STAGE_CHAT_SLOT = 'code-animation.stage-chat'
    var FACTORY_CONVERSATION = 'conversation.content'
    var HOST_API_BASE = '/code-animation/api'
    var HOST_TOKEN_HEADER = 'x-code-animation-token'

    var STORAGE_STATE = 'dsh-code-animation:v2:state'
    var STORAGE_WORKSPACE = 'dsh-code-animation:v2:workspace'
    var STORAGE_PACK_SNAPSHOT = 'dsh-code-animation:pack-snapshot:v1'
    var STORAGE_FAV_STYLES = 'dsh-code-animation:v2:fav-styles'
    var MAX_FAVORITE_STYLES = 60

    var ENTRY_MODES = ['idea', 'outline', 'script']
    var FLOW_STEPS = ['outline', 'script', 'stage']
    var ADVANCE_MODES = ['step_by_step', 'direct']
    var ASPECT_PRESETS = [
      { id: '16:9', width: 1920, height: 1080, label: '横屏 16:9', icon: 'monitor' },
      { id: '9:16', width: 1080, height: 1920, label: '竖屏 9:16', icon: 'phone' },
      { id: '1:1', width: 1080, height: 1080, label: '方形 1:1', icon: 'square' },
    ]
    var DURATION_FEEL_PRESETS = [
      { id: 'natural', seconds: 0, label: '随故事自然呼吸' },
      { id: '10', seconds: 10, label: '10秒快闪' },
      { id: '25', seconds: 25, label: '25秒短片' },
      { id: '45', seconds: 45, label: '45秒叙事' },
    ]

    var PINPOINT_QUICK_CHIPS = [
      { id: 'cooler', label: '这里再炫一点', prompt: '强化这一帧的视觉冲击力、光影层次与前景视差细节，保持清晰克制不杂乱。' },
      { id: 'slower', label: '动作慢一点', prompt: '放缓这一幕附近的入场与运镜节奏，拉长阻尼停顿余韵，让人看得更舒服。' },
      { id: 'bigger', label: '字更大更醒目', prompt: '放大这一幕的屏幕金句字号，提高与背景的对比度并拉开与主图形的安全留白。' },
      { id: 'smoother', label: '转场更丝滑', prompt: '优化这一帧前后与相邻幕的过渡，采用更连贯的物理形变或光线穿镜衔接。' },
      { id: 'palette', label: '换个更亮眼配色', prompt: '微调这一幕附近的主光与点缀色饱和度，拉开明暗反差让画面更明亮通透。' },
    ]

    var SPARK_CATEGORIES = [
      { id: 'random', labelKey: 'spark.catRandom', label: '全部随机' },
      { id: 'curious_science', labelKey: 'spark.catScience', label: '奇妙冷知识' },
      { id: 'kinetic_contraption', labelKey: 'spark.catContraption', label: '解压物理' },
      { id: 'cozy_theater', labelKey: 'spark.catCozy', label: '治愈剧场' },
      { id: 'tech_launch', labelKey: 'spark.catTech', label: '潮酷科技' },
      { id: 'rhythm_typo', labelKey: 'spark.catRhythm', label: '音律卡点' },
    ]

    var VISUAL_REF_COMPOSITIONS = [
      'orbital_rings',
      'domino_cascade',
      'fluid_nebula',
      'isometric_bloom',
      'kinetic_poster',
      'infinite_tunnel',
      'wave_spectrum',
      'origami_morph',
    ]

    var CLIENT_SPARK_PALETTES = [
      { id: 'bauhaus_paper', styleId: 'kinetic_editorial', customTone: '奶油纸感、弹性撞色、复古海报', palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'] },
      { id: 'apple_glacier', styleId: 'apple_spatial', customTone: '钛金暗场、冰川流光、磨砂景深', palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'] },
      { id: 'mint_ghibli', styleId: 'custom_dna', customTone: '清新薄荷、琥珀暖阳、治愈微风', palette: ['#EEF7F2', '#1F3B36', '#2E9D7C', '#F2A541', '#FFDF9E'] },
      { id: 'abyss_jelly', styleId: 'shader_cinema', customTone: '深海幽蓝、生物冷光、悬浮微尘', palette: ['#050A14', '#10213A', '#22D3EE', '#F472B6', '#E0F2FE'] },
      { id: 'swiss_lemon', styleId: 'kinetic_editorial', customTone: '瑞士网格、炭黑利落、柠檬黄跃动', palette: ['#F7F5EF', '#171717', '#EAB308', '#3F3F46', '#14B8A6'] },
      { id: 'kodak_film', styleId: 'custom_dna', customTone: '胶片颗粒、暖橙逆光、青灰暗角', palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'] },
      { id: 'matcha_washi', styleId: 'concept_morph', customTone: '抹茶和纸、朱砂点睛、温润留白', palette: ['#F2F0E4', '#2F3E34', '#C84B31', '#6E8B6B', '#1C221E'] },
      { id: 'midnight_gold', styleId: 'apple_spatial', customTone: '午夜墨蓝、拉丝黄铜、精密光影', palette: ['#0A101B', '#1A2438', '#D4A853', '#F5E6C4', '#60A5FA'] },
    ]

    var CLIENT_SPARK_MECHANISMS = [
      { id: 'infinite_zoom', label: '一镜到底无限尺度缩放', composition: 'infinite_tunnel', motionNote: '一镜穿镜 · 纵深缩放' },
      { id: 'topo_morph', label: '单一几何主角连续变形', composition: 'origami_morph', motionNote: '拓扑变形 · 丝滑承接' },
      { id: 'rube_goldberg', label: '多米诺物理弹性连锁', composition: 'domino_cascade', motionNote: '物理连锁 · 逐级触发' },
      { id: 'iso_bloom', label: '等轴测微缩立体生长', composition: 'isometric_bloom', motionNote: '微缩层叠 · 逐级生长' },
      { id: 'bauhaus_bounce', label: '大胆撞色几何弹跳排版', composition: 'kinetic_poster', motionNote: '几何撞击 · 节拍卡点' },
      { id: 'fluid_bokeh', label: '流体涡旋与景深散景', composition: 'fluid_nebula', motionNote: '流体涡旋 · 柔和景深' },
      { id: 'kaleido_fft', label: '对称声波频谱谐振', composition: 'wave_spectrum', motionNote: '声波谐振 · 对称律动' },
      { id: 'orbital_pull', label: '多体引力轨道环绕聚焦', composition: 'orbital_rings', motionNote: '引力环绕 · 聚焦收束' },
    ]

    var IDEA_BLINDBOXES = [
      {
        id: 'product-launch',
        motifId: 'motif-acoustic-cavity',
        category: 'tech_launch',
        title: '透明声学腔体显形',
        tag: '科技新品亮剑',
        hero: '一枚透明声学腔体',
        heroType: 'object',
        mechanism: '多体引力轨道环绕聚焦',
        mechanismId: 'orbital_pull',
        turn: '嘈杂噪波撞击外环消融，内部振膜化作同心环绕声场收束定格',
        minSeconds: 18,
        codeFeasibility: 'hard',
        feasibilityNote: '透明薄膜与折射材质需靠清晰边缘高光分层，避免糊成灰白雾团',
        risk: ['realistic_material'],
        hook: '声波唤醒悬浮透明声学腔体，演完降噪与环绕的纯粹。',
        styleId: 'apple_spatial',
        customTone: '钛金暗场、磨砂流光、清透景深',
        aspectRatio: '16:9',
        durationFeel: '25',
        visualRef: { composition: 'orbital_rings', palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'], motionNote: '声环收束 · 悬空定格' },
        text: '以一枚透明声学腔体为主角，用多体引力轨道环绕聚焦拍「透明声学腔体显形」：嘈杂噪波撞击外环消融，内部振膜化作同心声场收束定格。',
      },
      {
        id: 'fun-explainer',
        motifId: 'motif-sky-scattering',
        category: 'curious_science',
        title: '为什么天空偏爱蓝色',
        tag: '冷知识变形科普',
        hero: '一束纯白平行光束',
        heroType: 'abstract_field',
        mechanism: '三棱镜光学色散折射',
        mechanismId: 'lens_refract',
        turn: '红橙长波径直穿透微尘，唯独蓝紫短波向四面弹跳铺满画幅',
        minSeconds: 16,
        codeFeasibility: 'easy',
        feasibilityNote: '散射光束数量需克制留白，确保长波直行与短波散射的路径一目了然',
        risk: [],
        hook: '阳光撞进大气微尘，短波蓝光四处翩翩散射点亮整座穹顶。',
        styleId: 'concept_morph',
        customTone: '清透冰纸、棱镜色散、丝滑形变',
        aspectRatio: '16:9',
        durationFeel: '25',
        visualRef: { composition: 'wave_spectrum', palette: ['#F3F7FB', '#18283B', '#2563EB', '#F97316', '#10B981'], motionNote: '棱镜折射 · 波纹扩散' },
        text: '以一束纯白平行光束为主角，用三棱镜光学色散折射拍「为什么天空偏爱蓝色」：长波直穿微尘，短波蓝光向四周散射铺满穹顶。',
      },
      {
        id: 'year-highlight',
        motifId: 'motif-year-domino',
        category: 'rhythm_typo',
        title: '年度数字多米诺',
        tag: '年度高光快闪',
        hero: '一组巨型几何数字块',
        heroType: 'typographic',
        mechanism: '高反差几何巨字撞击',
        mechanismId: 'bauhaus_bounce',
        turn: '天数如骨牌般快速叠高切镜，末拍翻开停留在下一年的新起点',
        minSeconds: 10,
        codeFeasibility: 'easy',
        feasibilityNote: '巨型数字切换需确保关键数字每幕至少有一帧完整无裁切可读',
        risk: [],
        hook: '巨型撞色数字跟着节拍接力翻转，演完一年的高光瞬间。',
        styleId: 'kinetic_editorial',
        customTone: '奶油纸感、大胆撞色、弹性卡点',
        aspectRatio: '9:16',
        durationFeel: '10',
        visualRef: { composition: 'kinetic_poster', palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'], motionNote: '几何撞击 · 节拍卡点' },
        text: '以一组巨型几何数字块为主角，用高反差几何巨字撞击拍「年度数字多米诺」：天数骨牌快速叠高切镜，末拍翻开停留新年起点。',
      },
      {
        id: 'cozy-story',
        motifId: 'motif-paper-lamp',
        category: 'cozy_theater',
        title: '慢下来的一盏纸灯',
        tag: '治愈光影剧场',
        hero: '一颗拖尾冷白流星',
        heroType: 'object',
        mechanism: '流体涡旋与景深穿梭',
        mechanismId: 'fluid_bokeh',
        turn: '疾驰棱角穿过柔雾后渐渐圆润降速，化作静静照亮四周的暖纸灯',
        minSeconds: 20,
        codeFeasibility: 'easy',
        feasibilityNote: '从流星到纸灯的变形轮廓需连续清晰，控制节拍密度留足放缓呼吸感',
        risk: [],
        hook: '匆忙闪烁的都市流星穿过云海，放慢呼吸变成温暖漂浮的纸灯。',
        styleId: 'shader_cinema',
        customTone: '暗夜松林、提灯暖光、柔和纵深',
        aspectRatio: '16:9',
        durationFeel: '45',
        visualRef: { composition: 'fluid_nebula', palette: ['#0B1410', '#182C23', '#F59E0B', '#6EE7B7', '#FEF3C7'], motionNote: '柔光缓渡 · 呼吸漂浮' },
        text: '以一颗拖尾冷白流星为主角，用流体涡旋与景深穿梭拍「慢下来的一盏纸灯」：疾驰流星穿过柔雾减速化圆，变成温暖纸灯。',
      },
      {
        id: 'cyber-beat',
        motifId: 'motif-arcade-waveform',
        category: 'rhythm_typo',
        title: '精密波形节拍器',
        tag: '音律几何卡点',
        hero: '一枚旋转几何棱镜',
        heroType: 'geometric',
        mechanism: '多米诺错峰波浪翻转',
        mechanismId: 'domino_flip',
        turn: '棱镜蓄势分裂出对称波形阵列，末拍齐声收拢成闪亮中心线',
        minSeconds: 10,
        codeFeasibility: 'easy',
        feasibilityNote: '频谱波形柱状数量宜适度控制，保持锐利边缘对比与干净留白',
        risk: [],
        hook: '坐标网格随节拍呼吸，棱镜分裂成对称频谱波形矩阵。',
        styleId: 'precision_geek',
        customTone: '黑曜石精密、青紫极光、锐利线条',
        aspectRatio: '1:1',
        durationFeel: '10',
        visualRef: { composition: 'domino_cascade', palette: ['#0B0F19', '#1B2236', '#22D3EE', '#A78BFA', '#F8FAFC'], motionNote: '错峰翻转 · 对称律动' },
        text: '以一枚旋转几何棱镜为主角，用多米诺错峰波浪翻转拍「精密波形节拍器」：棱镜分裂出对称波形阵列，末拍收拢成中心光线。',
      },
      {
        id: 'brand-manifesto',
        motifId: 'motif-popup-bookshelf',
        category: 'kinetic_contraption',
        title: '从圆点生长的建筑',
        tag: '极简空间宣言',
        hero: '一枚极简圆点锚块',
        heroType: 'geometric',
        mechanism: '2.5D 等轴测微缩层叠生长',
        mechanismId: 'iso_bloom',
        turn: '单个圆点沿坐标延展为线、折面与立体建筑群，再收束回原点',
        minSeconds: 18,
        codeFeasibility: 'medium',
        feasibilityNote: '多层立体结构生长需合理错开遮挡层级，保持留白秩序感',
        risk: [],
        hook: '从画布上的单个圆点出发，延展为线、折面、空间与流动建筑。',
        styleId: 'apple_spatial',
        customTone: '暖沙陶土、建筑留白、精致阴影',
        aspectRatio: '16:9',
        durationFeel: '25',
        visualRef: { composition: 'isometric_bloom', palette: ['#F6EFE4', '#2B241E', '#D1603D', '#2B5B84', '#E8C594'], motionNote: '微缩层叠 · 逐级生长' },
        text: '以一枚极简圆点锚块为主角，用 2.5D 等轴测微缩层叠生长拍「从圆点生长的建筑」：由点及线成面拔起建筑，再删繁就简收束。',
      },
      {
        id: 'arch-flythrough',
        motifId: 'motif-cloud-flythrough',
        category: 'tech_launch',
        title: '零点零三秒云端穿镜',
        tag: '一镜到底解密',
        hero: '一颗请求光点',
        heroType: 'abstract_field',
        mechanism: '一镜到底无限尺度缩放',
        mechanismId: 'infinite_zoom',
        turn: '光点穿入光纤隧道跃过三道门闸与缓存层，刹那间铺开澄明结果',
        minSeconds: 16,
        codeFeasibility: 'easy',
        feasibilityNote: '高速穿镜隧道需控制门闸层级密度，让每道缓存与节点闪回都能看清',
        risk: [],
        hook: '指尖光点弹射穿入光纤隧道，瞬息跃过节点与缓存返回澄明结果。',
        styleId: 'precision_geek',
        customTone: '工程蓝图、纵深穿镜、清脆描线',
        aspectRatio: '16:9',
        durationFeel: '25',
        visualRef: { composition: 'infinite_tunnel', palette: ['#0D2744', '#163D69', '#F8FAFC', '#F97316', '#7DD3FC'], motionNote: '一镜穿镜 · 纵深缩放' },
        text: '以一颗请求光点为主角，用一镜到底无限尺度缩放拍「零点零三秒云端穿镜」：跃过节点门闸与缓存层，瞬间返回澄明结果。',
      },
      {
        id: 'origami-espresso',
        motifId: 'motif-espresso-milk',
        category: 'curious_science',
        title: '浓缩坠入冰牛奶',
        tag: '流体冷知识',
        hero: '一滴浓缩咖啡',
        heroType: 'abstract_field',
        mechanism: '折纸沿折痕展开重组',
        mechanismId: 'origami_unfold',
        turn: '深褐水滴撞入冰奶后分裂出翻滚涡环，缠绕成云朵纹路缓缓静止',
        minSeconds: 18,
        codeFeasibility: 'medium',
        feasibilityNote: '流体涡环与咖啡分层需用清晰对比边模拟扩散，避免整块糊成褐灰雾团',
        risk: [],
        hook: '一滴深褐咖啡坠入冰奶，流体涡旋演完密度与扩散的舞蹈。',
        styleId: 'custom_dna',
        customTone: '复古胶片、暖橙逆光、微距散景',
        aspectRatio: '16:9',
        durationFeel: '25',
        visualRef: { composition: 'origami_morph', palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'], motionNote: '流体涡旋 · 柔和景深' },
        text: '以一滴浓缩咖啡为主角，用折纸式分层扩散拍「浓缩坠入冰牛奶」：咖啡撞入冰奶分裂出涡环羽流，缓缓缠绕成云朵纹路。',
      },
    ]

    // Shared style preset catalog (kept in sync with lib/story-engine.js)
    var VIBE_CATEGORIES = [
      { id: 'all', labelKey: 'vibe.catAll', label: '全部' },
      { id: 'tech', labelKey: 'vibe.catTech', label: '先锋科技' },
      { id: 'kinetic', labelKey: 'vibe.catKinetic', label: '动态排印' },
      { id: 'analog', labelKey: 'vibe.catAnalog', label: '质感胶片' },
      { id: 'geo', labelKey: 'vibe.catGeo', label: '几何数理' },
      { id: 'art', labelKey: 'vibe.catArt', label: '治愈艺术' },
    ]

    var VIBE_MOTION_ARCHETYPES = [
      'bento_spring',
      'linear_beam',
      'dot_matrix',
      'riso_grain',
      'kinetic_type',
      'topo_geometry',
      'iso_diorama',
      'liquid_chrome',
      'film_shutter',
      'ink_kintsugi',
    ]

    var STYLE_CARDS = [
      {
        id: 'apple_spatial',
        baseStyleId: 'apple_spatial',
        category: 'tech',
        title: '发布会巨幕',
        vibe: '深邃暗场 · 磨砂流光 · 大气高级',
        motionTag: '高阻尼急停',
        motionArchetype: 'bento_spring',
        palette: ['#070B14', '#162038', '#38BDF8', '#E2E8F0', '#F472B6'],
        visualWorldHint: '深邃空间感暗场摄影棚，柔和边缘轮廓光与精致景深虚化，克制留白。',
        motionPhysicsHint: '利落指数急停与高阻尼稳稳落位，主次层次错峰跟进，绝无轻浮晃动。',
        cameraTransitionHint: '镜头围绕中心主角缓慢推拉聚焦，借助磨砂卡槽展开或光线扫过完成空间切换。',
        typographyHint: '简约无衬线大字随轻微垂直上浮清晰显现，高对比纯白与充沛留白营造发布质感。',
        soundHint: '温润低频氛围脉冲 + 轻盈晶莹转场泛音。',
      },
      {
        id: 'precision_geek',
        baseStyleId: 'precision_geek',
        category: 'tech',
        title: '极客几何流',
        vibe: '精密网格 · 丝滑弹簧 · 干脆利落',
        motionTag: '刚性弹簧',
        motionArchetype: 'linear_beam',
        palette: ['#0B0F19', '#1E293B', '#22D3EE', '#A78BFA', '#F8FAFC'],
        visualWorldHint: '精密几何与呼吸感微网格空间，强弹性过冲节奏，干净锐利线条。',
        motionPhysicsHint: '高刚度干脆弹簧与微幅过冲锁死，位移与缩放利落精准、干净咬合坐标格点。',
        cameraTransitionHint: '沿细光束轴线快速穿镜平移，转场以精密参考线切开画幅重绘下一场景。',
        typographyHint: '几何无衬线配合等宽数据角标利落弹出，边缘同步掠过冷青细光。',
        soundHint: '干脆电子脉冲滴答 + 弹性到位轻响。',
      },
      {
        id: 'kinetic_editorial',
        baseStyleId: 'kinetic_editorial',
        category: 'kinetic',
        title: '跳动大字报',
        vibe: '大胆撞色 · 节奏碰撞 · 字字有戏',
        motionTag: '果冻撞击',
        motionArchetype: 'kinetic_type',
        palette: ['#FAF7F2', '#111827', '#F97316', '#2563EB', '#10B981'],
        visualWorldHint: '温暖纸感亮场与高反差撞色巨型排印，字块弹性撞击、切换利落。',
        motionPhysicsHint: '明显挤压拉伸弹性撞击与反拍过冲，色块与字块彼此碰撞引发轻快连锁回弹。',
        cameraTransitionHint: '干脆斜切快门擦除与色块铺满翻页，每拍节奏伴随构图重心翻转。',
        typographyHint: '超高反差粗黑巨字紧扣版面斜向切入，核心字词撑满焦点承担主角演出。',
        soundHint: '轻快打击乐节拍与翻转卡点音效。',
      },
      {
        id: 'concept_morph',
        baseStyleId: 'concept_morph',
        category: 'geo',
        title: '秒懂变形记',
        vibe: '图形连续演变 · 复杂原理一眼懂',
        motionTag: '拓扑形变',
        motionArchetype: 'topo_geometry',
        palette: ['#0F172A', '#1E293B', '#34D399', '#FBBF24', '#F1F5F9'],
        visualWorldHint: '单一几何主角连续丝滑形变贯穿全片，把抽象概念变成直观视觉隐喻。',
        motionPhysicsHint: '连续拓扑路径插值与阻尼舒展，前一个图形的轮廓与质心无缝重塑为下一概念。',
        cameraTransitionHint: '一镜到底缩放推演，局部细节顺势放大成下一幕宏观坐标系。',
        typographyHint: '清晰简短的概念标牌随对应结构点亮同步浮现，留白干净零遮挡。',
        soundHint: '温和流动合成音 + 节点解锁清脆和弦。',
      },
      {
        id: 'shader_cinema',
        baseStyleId: 'shader_cinema',
        category: 'art',
        title: '光影奇幻境',
        vibe: '粒子流体星河 · 一镜到底穿梭',
        motionTag: '流光穿梭',
        motionArchetype: 'liquid_chrome',
        palette: ['#060712', '#1A103C', '#818CF8', '#EC4899', '#38BDF8'],
        visualWorldHint: 'WebGL2 着色器或高密度景深粒子星河，镜头一镜到底穿梭光影场域。',
        motionPhysicsHint: '流体惯性与丝滑长尾阻尼，粒子与光带伴随柔和呼吸律动聚散流淌。',
        cameraTransitionHint: '穿镜掠过辉光焦点与体积光幕无缝换景，保持连续沉浸飞行感。',
        typographyHint: '纤薄澄明的高对比宽字距标题随光晕凝聚显影，克制漂浮于净空区。',
        soundHint: '空灵宽阔音景铺底 + 情绪推升光波扫描声。',
      },
      {
        id: 'custom_dna',
        baseStyleId: 'custom_dna',
        category: 'art',
        title: '自由随心调',
        vibe: '自定调性词 · 主色偏好 · 参考图驱动',
        motionTag: '自由定制',
        motionArchetype: 'ink_kintsugi',
        palette: ['#0E1117', '#243044', '#60A5FA', '#F59E0B', '#F8FAFC'],
        visualWorldHint: '完全按照你的自定义调性关键词、主色与参考图气质打造专属视觉世界。',
        motionPhysicsHint: '贴合自定义情绪节奏的自然缓动与物理惯性，随题材自由取舍弹性或匀速表达。',
        cameraTransitionHint: '顺应画面主角走势的自然推进与柔光衔接。',
        typographyHint: '清晰高对比的精炼字卡，字形气质呼应自定义关键词。',
        soundHint: '贴合自定义情绪节奏的轻盈程序化音景。',
      },
    ]

    var CLIENT_VIBE_MOTION_POOL = [
      {
        id: 'vibe-bento-spatial',
        baseStyleId: 'apple_spatial',
        category: 'tech',
        title: 'Bento 空间展台',
        vibe: '钛金暗场 · 磨砂卡槽 · 指数急停',
        motionTag: '高阻尼急停',
        motionArchetype: 'bento_spring',
        palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'],
        visualWorldHint: '模块化磨砂展台悬浮于深邃暗场，极细高光边框与柔和景深虚化营造空间秩序。',
        motionPhysicsHint: '利落指数急停与高阻尼稳稳落位，主卡先定锚、副卡紧随错峰归位。',
        cameraTransitionHint: '镜头在卡槽之间平滑推拉聚焦，单卡放大展开接管全屏完成切换。',
        typographyHint: '无衬线紧凑标题随垂直位移轻盈浮现，数字指标等宽落锁。',
        soundHint: '温润低频底噪叠加清脆磨砂玻璃轻叩音。',
      },
      {
        id: 'vibe-linear-midnight',
        baseStyleId: 'precision_geek',
        category: 'tech',
        title: 'Linear 极夜微光',
        vibe: '黑曜石底 · 细线扫光 · 利落弹簧',
        motionTag: '刚性弹簧',
        motionArchetype: 'linear_beam',
        palette: ['#08090C', '#141720', '#5E6AD2', '#E5E7EB', '#22D3EE'],
        visualWorldHint: '极黑曜石界面辅以精密细边框与斜向冷光束掠过，电靛蓝光丝指引焦点。',
        motionPhysicsHint: '高刚度干脆弹簧，动作利落精准、微幅过冲即刻锁死。',
        cameraTransitionHint: '沿细光束方向高速横移穿镜，以细线切开画幅重绘下一空间。',
        typographyHint: '几何无衬线体微缩切入，关键短句边缘掠过柔和冷白扫光。',
        soundHint: '微弱电子脉冲滴答与干脆光束掠过声。',
      },
      {
        id: 'vibe-dot-matrix',
        baseStyleId: 'precision_geek',
        category: 'tech',
        title: '工业点阵机械',
        vibe: '暖灰哑光 · 橙白点阵 · 刻度落锁',
        motionTag: '刻度落锁',
        motionArchetype: 'dot_matrix',
        palette: ['#E8E6E1', '#2B2B2B', '#FF5500', '#111111', '#6E6D68'],
        visualWorldHint: '浅暖灰哑光工业面板，规整圆形点阵、精密刻度尺与信号橙旋钮构成实体质感空间。',
        motionPhysicsHint: '离散机械步进与清脆刻度落锁感，先微幅蓄力再分档卡入刻度。',
        cameraTransitionHint: '等距平移配合机械拨片横扫，像拨动实体控制台换档般爽快。',
        typographyHint: '工业等宽点阵字标逐格点亮，辅以极小号参数角标。',
        soundHint: '清脆微动开关咔哒声与旋钮棘轮步进声。',
      },
      {
        id: 'vibe-liquid-chrome',
        baseStyleId: 'shader_cinema',
        category: 'tech',
        title: '液态铬光色散',
        vibe: '镜面流体 · 棱镜虹彩 · 柔波折射',
        motionTag: '流体折射',
        motionArchetype: 'liquid_chrome',
        palette: ['#0A0C12', '#1C2233', '#A5F3FC', '#F0ABFC', '#F8FAFC'],
        visualWorldHint: '深邃影棚悬浮高反射液态金属与弧面玻璃，边缘溢散青粉棱镜虹彩。',
        motionPhysicsHint: '有机正弦阻尼流体惯性，形变伴随拉伸聚拢与表面张力回弹。',
        cameraTransitionHint: '一镜到底穿过液态反射曲面完成折射切换，高光爆点化作下一幕主光。',
        typographyHint: '纤细宽体字卡随波形微颤浮现，保留高可读黑白对比。',
        soundHint: '空灵合成器长音叠加水晶泛音折射回响。',
      },
      {
        id: 'vibe-bauhaus-jazz',
        baseStyleId: 'kinetic_editorial',
        category: 'kinetic',
        title: '包豪斯爵士快闪',
        vibe: '奶油暖纸 · 三原撞色 · 弹性撞击',
        motionTag: '弹性撞击',
        motionArchetype: 'kinetic_type',
        palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'],
        visualWorldHint: '奶油暖纸画布上纯圆、方阵与三角以朱红、克莱因蓝、琥珀黄强对比共舞。',
        motionPhysicsHint: '反拍弹性撞击，下落触底轻度压缩后回弹并引发邻近色块连锁位移。',
        cameraTransitionHint: '几何斜切推入与色块铺满翻页，每拍伴随构图重心反转。',
        typographyHint: '粗犷无衬线巨字紧贴形状旋转切入，字块承担碰撞主角。',
        soundHint: '轻快爵士鼓点、木鱼卡点与跳跃低音拨弦。',
      },
      {
        id: 'vibe-swiss-grid',
        baseStyleId: 'kinetic_editorial',
        category: 'kinetic',
        title: '瑞士国际栅格',
        vibe: '暖白炭黑 · 黄金分栏 · 利落重组',
        motionTag: '栅格重组',
        motionArchetype: 'topo_geometry',
        palette: ['#F7F5EF', '#171717', '#EAB308', '#3F3F46', '#14B8A6'],
        visualWorldHint: '瑞士国际主义栅格系统，炭黑参考线分割暖白版面，黄绿模块精准咬合。',
        motionPhysicsHint: '高速起动锐利刹车，列宽与字块如滑轨活字般瞬时推挤就位。',
        cameraTransitionHint: '网格分割线急速平移擦除画框，保持视觉轴线严格对齐。',
        typographyHint: '左对齐无衬线大标题搭配规整行距，数字在格口内精准滑入。',
        soundHint: '机械打字机节拍与干爽纸张翻动切音。',
      },
      {
        id: 'vibe-domino-press',
        baseStyleId: 'apple_spatial',
        category: 'kinetic',
        title: '多米诺翻转字报',
        vibe: '深墨板面 · 翻页卡片 · 阻尼余波',
        motionTag: '翻页接力',
        motionArchetype: 'bento_spring',
        palette: ['#14181F', '#232B38', '#F59E0B', '#F8FAFC', '#38BDF8'],
        visualWorldHint: '深墨色翻牌舞台，琥珀暖金焦点条沿队列逐格翻转传递信息。',
        motionPhysicsHint: '节奏紧凑的多米诺错峰翻牌，落定后带微幅重力弹动余波。',
        cameraTransitionHint: '横向跟随翻牌波浪轻移，终点快速收束回全景。',
        typographyHint: '高辨识度粗体字卡在翻转瞬间切换词句，制造清脆节奏。',
        soundHint: '绵密机械翻牌咔哒浪潮叠加低音收束。',
      },
      {
        id: 'vibe-riso-bounce',
        baseStyleId: 'kinetic_editorial',
        category: 'analog',
        title: 'Riso 孔版错印',
        vibe: '粗纹暖纸 · 错版叠印 · 俏皮过冲',
        motionTag: '胶片抽帧',
        motionArchetype: 'riso_grain',
        palette: ['#F4EFE6', '#24305E', '#FF4D8D', '#00A6A6', '#F7C948'],
        visualWorldHint: '温暖粗纹棉麻纸上荧光粉、青绿与群青半透明油墨微微错位叠印。',
        motionPhysicsHint: '主体手工抽帧顿挫与丝滑背景运镜形成鲜明手工反差。',
        cameraTransitionHint: '油墨套色层先分离错位再骤然对齐显影下一幕。',
        typographyHint: '复古粗黑体与打字机标注并存，保留轻微双色套印投影。',
        soundHint: '复古印刷机轻响、温润木吉他拨弦与轻快手鼓。',
      },
      {
        id: 'vibe-kodak-shutter',
        baseStyleId: 'custom_dna',
        category: 'analog',
        title: '复古柯达慢快门',
        vibe: '胶片暗角 · 暖橙青灰 · 柔焦呼吸',
        motionTag: '慢门呼吸',
        motionArchetype: 'film_shutter',
        palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'],
        visualWorldHint: '浓郁 35mm 胶片影调，暖橙逆光、青灰暗部与细腻银盐暗角包裹空间。',
        motionPhysicsHint: '克制沉稳的惯性缓动与慢快门微拖影，起伏如深呼吸般平缓绵长。',
        cameraTransitionHint: '模拟相机快门叶片开合与柔焦拉回焦点，自然衔接下一帧。',
        typographyHint: '典雅人文衬线体电影字幕式克制淡出，搭配胶片时间码装饰。',
        soundHint: '胶片沙沙底噪、快门咔嚓与温暖电钢琴和弦。',
      },
      {
        id: 'vibe-editorial-slowmo',
        baseStyleId: 'apple_spatial',
        category: 'analog',
        title: '杂志社论慢镜头',
        vibe: '奶油亚麻 · 大衬线排 · 从容横移',
        motionTag: '丝滑慢移',
        motionArchetype: 'ink_kintsugi',
        palette: ['#F9F6F0', '#201E1A', '#8C5E3C', '#4A5D52', '#D4A373'],
        visualWorldHint: '高端人文纸媒留白构图，奶油亚麻底色与焦糖棕细线构成优雅画册语言。',
        motionPhysicsHint: '大惯性长尾缓出曲线，镜头与图文以低加速度从容滑行温柔落定。',
        cameraTransitionHint: '慢速水平横摇穿过宽阔留白带或柔焦叠加溶解。',
        typographyHint: '高反差古典衬线大标题配合精致细体脚注，字间宽裕从容。',
        soundHint: '极简大提琴低音拨弦与温柔环境空气声。',
      },
      {
        id: 'vibe-topo-math',
        baseStyleId: 'concept_morph',
        category: 'geo',
        title: '数理拓扑推演',
        vibe: '深空坐标 · 连续变换 · 逻辑绽放',
        motionTag: '拓扑变形',
        motionArchetype: 'topo_geometry',
        palette: ['#0B1320', '#18253A', '#38BDF8', '#FBBF24', '#34D399'],
        visualWorldHint: '深邃黑蓝坐标平面之上，精密等高线与青金翠几何体直观演完抽象原理。',
        motionPhysicsHint: '数学连续同胚变形与参数曲线插值，顶点与曲率丝滑重构成下一结论。',
        cameraTransitionHint: '无硬切一镜到底缩放推演，局部微元无缝放大成宏观坐标系。',
        typographyHint: '清晰优雅短句标注随对应几何曲线高亮同步淡入。',
        soundHint: '清透合成器琶音与逻辑达成时的柔和清脆和弦。',
      },
      {
        id: 'vibe-iso-diorama',
        baseStyleId: 'apple_spatial',
        category: 'geo',
        title: '等轴测微缩沙盘',
        vibe: '柔和雾灰 · 2.5D 建筑 · 错峰落位',
        motionTag: '错峰生长',
        motionArchetype: 'iso_diorama',
        palette: ['#EEF2F6', '#2B3A4E', '#3B82F6', '#F97316', '#10B981'],
        visualWorldHint: '洁净明亮的 2.5D 等轴测微缩沙盘，全局柔光打亮立体方体与蓝橙绿路径。',
        motionPhysicsHint: '组件沿 Z 轴错峰弹入落位，伴随轻微地面阴影收敛，治愈解压。',
        cameraTransitionHint: '等轴测斜向平滑跟拍滑行，新地块从边缘生长拼合成下一幕。',
        typographyHint: '精炼现代无衬线短标牌悬浮于焦点上方，通透不遮建筑。',
        soundHint: '清脆木块轻落桌面声叠加温和上升和弦琶音。',
      },
      {
        id: 'vibe-clockwork-brass',
        baseStyleId: 'precision_geek',
        category: 'geo',
        title: '精密钟表齿轮系',
        vibe: '午夜墨蓝 · 拉丝黄铜 · 咬合传动',
        motionTag: '齿轮咬合',
        motionArchetype: 'dot_matrix',
        palette: ['#0A101B', '#1A2438', '#D4A853', '#F5E6C4', '#60A5FA'],
        visualWorldHint: '瑞士机芯般精致的午夜墨蓝暗场，拉丝黄铜齿环与蓝钢指针呈现对称美学。',
        motionPhysicsHint: '真实擒纵节拍传递动量，主轮推进一格同步触发清脆咬合与微阻尼停顿。',
        cameraTransitionHint: '镜头微距钻入镂空齿轮中心轴线穿出至另一层刻度盘。',
        typographyHint: '古典精密刻字与等宽计时数字相映成趣，金白高对比映衬。',
        soundHint: '细腻机械腕表滴答擒纵声与清澈金属共鸣。',
      },
      {
        id: 'vibe-song-kintsugi',
        baseStyleId: 'shader_cinema',
        category: 'art',
        title: '宋韵宣纸墨金',
        vibe: '宣纸留白 · 水墨青岚 · 金缮流光',
        motionTag: '墨韵留白',
        motionArchetype: 'ink_kintsugi',
        palette: ['#F2EFE6', '#1F2928', '#B88940', '#4A6B69', '#8E352E'],
        visualWorldHint: '温润米白宣纸留白铺开淡雅青岚水墨，朱砂细印与金缮光丝克制点睛。',
        motionPhysicsHint: '毛细渗透式晕染缓出与优雅慢停，金缮光脉一笔画延展并温柔停驻。',
        cameraTransitionHint: '借一缕水墨青烟或划过的金线自然揭示下一重留白构图。',
        typographyHint: '风骨清峻的宋体衬线疏朗排印，辅以精致朱红印章落款。',
        soundHint: '悠远清冽的古琴泛音、轻柔风铃与细腻纸墨环境音。',
      },
      {
        id: 'vibe-mint-breeze',
        baseStyleId: 'concept_morph',
        category: 'art',
        title: '晴空薄荷微风',
        vibe: '通透薄荷 · 琥珀暖阳 · 治愈漂浮',
        motionTag: '轻盈漂浮',
        motionArchetype: 'film_shutter',
        palette: ['#EEF7F2', '#1F3B36', '#2E9D7C', '#F2A541', '#FFDF9E'],
        visualWorldHint: '晴空呼吸感的治愈薄荷绿与琥珀阳光交织，通透空气感与暖金光斑营造惬意夏风。',
        motionPhysicsHint: '轻柔正弦浮力漂浮叠加顺风抛物线缓动，起伏绵柔连贯自在。',
        cameraTransitionHint: '追随光斑或柔和云带横摇穿越明亮景深转入下一风景。',
        typographyHint: '舒展温和的人文无衬线标题，伴随阳光透入温和浮现。',
        soundHint: '清澈原声吉他轻扫、微风树叶白噪与明亮钢片琴。',
      },
      {
        id: 'vibe-abyss-biolum',
        baseStyleId: 'shader_cinema',
        category: 'art',
        title: '深海生物冷光',
        vibe: '深渊幽蓝 · 青粉荧光 · 失重浮游',
        motionTag: '失重浮游',
        motionArchetype: 'liquid_chrome',
        palette: ['#050A14', '#10213A', '#22D3EE', '#F472B6', '#E0F2FE'],
        visualWorldHint: '静谧辽阔的万米深海体积光空间，半透明水母光膜释放柔润青粉生物冷光。',
        motionPhysicsHint: '低速高阻尼流体推进与收缩脉冲，靠液体惯性绵长滑行。',
        cameraTransitionHint: '随发光光膜穿过幽蓝体积光束潜入更深处，散景无缝切换。',
        typographyHint: '纤薄澄明冰白字体随光脉冲轻柔聚散显影。',
        soundHint: '深沉海底次声共鸣叠加清透水滴声与空灵长音。',
      },
    ]

    function styleCardById(id) {
      for (var i = 0; i < STYLE_CARDS.length; i += 1) {
        if (STYLE_CARDS[i].id === id) return STYLE_CARDS[i]
      }
      return STYLE_CARDS[0]
    }

    function aspectPresetById(id) {
      for (var i = 0; i < ASPECT_PRESETS.length; i += 1) {
        if (ASPECT_PRESETS[i].id === id) return ASPECT_PRESETS[i]
      }
      return ASPECT_PRESETS[0]
    }

    function durationFeelById(id) {
      for (var i = 0; i < DURATION_FEEL_PRESETS.length; i += 1) {
        if (DURATION_FEEL_PRESETS[i].id === id) return DURATION_FEEL_PRESETS[i]
      }
      return DURATION_FEEL_PRESETS[0]
    }

    // --- module: src/client/i18n.js ---
    // ==========================================================================
    // i18n.js · 去工程化双语字典与翻译绑定（零 Emoji 纯净版）
    // ==========================================================================
    var DICTS = {
      zh: {
        'panel.title': '灵感片场',
        'panel.aria': '灵感片场代码动画创作台',
        'launch.headline': '灵感片场',
        'launch.sub': '丢个想法或导一份大纲/脚本，看着故事脉络与连续光影画面生长成片。',
        'launch.resumePrefix': '继续刚才的片场',
        'launch.entryIdea': '丢个想法',
        'launch.entryOutline': '导个大纲',
        'launch.entryScript': '导个脚本',
        'launch.importDoc': '导入文档',
        'launch.dice': '摇个脑洞',
        'launch.placeholderIdea': '写下一句话脑洞、想拍的产品故事或科普概念… 例如：把“光为什么会弯曲”做成一镜到底的发光变形短片',
        'launch.placeholderOutline': '粘贴章节大纲、文章或 PRD，也可以直接把 .md / .txt / .json 文件拖进来，跳过构思秒变大纲画报…',
        'launch.placeholderScript': '粘贴现成脚本或分幕表格（也支持拖入旧版脚本文件），直接变成分幕故事板直奔开拍…',
        'launch.dropHint': '松手导入文档',
        'launch.styleHeading': '挑一种画风感觉',
        'launch.customTonePlaceholder': '写几个想要的感觉词，如：温暖胶片、柔和奶油白、轻快手绘',
        'launch.customColorLabel': '主色',
        'launch.customRefHint': '小提示：把喜欢的参考画面放进工作区 references/ 文件夹，导演会自动参考它的氛围哦。',
        'launch.durationFeel': '片长感觉',
        'launch.aspectLabel': '画面比例',
        'launch.advanceLabel': '推进方式',
        'launch.stepByStep': '边看边拍',
        'launch.directMode': '一键直出',
        'launch.prefs': '小偏好',
        'launch.prefsFps': '流畅度',
        'launch.prefsSound': '程序化轻音效',
        'launch.prefsRag': '镜头灵感调料包',
        'launch.saveTo': '存入',
        'launch.noWs': '请先在左侧打开一个文件夹',
        'launch.startBtn': '开拍啦',
        'launch.starting': '正在搭建片场…',
        'launch.emptyErr': '先写点灵感或导入一份文档吧',
        'launch.providerAccount': 'DeepSeek 账号',
        'launch.modelPlaceholder': '选择执行模型',
        'launch.modelLoading': '正在加载模型…',
        'launch.modelFollowDefault': '跟随默认模型',
        'launch.modelSearch': '搜索模型…',
        'launch.modelEmpty': '暂无可用模型',
        'launch.modelNoMatch': '没有匹配的模型',
        'launch.modelRefresh': '刷新模型列表',
        'launch.effortPrefix': '思考',
        'launch.effortDefault': '默认',
        'launch.shortcutHint': '⌘ + Enter 开拍',
        'launch.shortcutHintWin': 'Ctrl + Enter 开拍',
        'spark.catRandom': '全部随机',
        'spark.catScience': '奇妙冷知识',
        'spark.catContraption': '解压物理',
        'spark.catCozy': '治愈剧场',
        'spark.catTech': '潮酷科技',
        'spark.catRhythm': '音律卡点',
        'spark.expandSeed': '顺着当前词推演',
        'spark.reroll': '再摇一批',
        'spark.close': '收起脑洞',
        'spark.loading': '正在推演 3 个好玩创意与视觉参考…',
        'spark.loadingWithModel': '正在结合 {model} 推演 3 个好玩创意与视觉参考…',
        'spark.applied': '已套用',
        'spark.sourceLlm': '由 {model} 实时推演',
        'spark.sourceProcedural': '灵感矩阵随机组合',
        'spark.applyHint': '点选任意参考卡，同步套用创意、配色与画幅',
        'spark.applyHintKeepStyle': '点选套用脑洞题材（将保留你已选定的画风）',
        'spark.suggestedPairing': '建议搭配',
        'spark.previewDisclaimer': '气质示意',
        'launch.durationMismatchTip': '这个点子完整展开约需 {min} 秒，在 {cur} 秒内会比较赶，开拍时建议只聚焦第一段核心转折。',
        'vibe.catAll': '全部',
        'vibe.catTech': '先锋科技',
        'vibe.catKinetic': '动态排印',
        'vibe.catAnalog': '质感胶片',
        'vibe.catGeo': '几何数理',
        'vibe.catArt': '治愈艺术',
        'vibe.rollBtn': '摇一摇画风',
        'vibe.matchIdeaBtn': '贴合想法推演',
        'vibe.resetClassic': '恢复经典',
        'vibe.loading': '正在推演 5 款动效画风…',
        'vibe.loadingWithModel': '正在用 {model} 推演 5 款动效画风…',
        'vibe.sourceLlm': '由 {model} 实时推演',
        'vibe.sourceProcedural': '母本库随机混搭',
        'vibe.selectedDna': '已锁定画风基因',
        'fav.title': '我的画风收藏夹',
        'fav.expand': '展开全部',
        'fav.collapse': '收起',
        'fav.save': '收藏画风',
        'fav.saved': '已收藏',
        'fav.unsave': '取消收藏',
        'fav.saveCustom': '存为我的专属画风',
        'fav.rename': '重命名',
        'fav.renamePlaceholder': '输入画风名称…',
        'fav.remove': '移出收藏',
        'fav.applyTip': '一键套用已收藏的画风基因',
        'nav.newFilm': '换个新片',
        'step.outline': '理大纲',
        'step.script': '磨脚本',
        'step.stage': '看大片',
        'top.versions': '版本时光机',
        'top.saveSnap': '存个快照',
        'top.noVersions': '暂无历史快照',
        'top.restore': '回到这版',
        'top.exportMp4': '导出高清视频 (MP4)',
        'top.exporting': '正在压制高清视频',
        'top.exportReady': '下载 / 查看成片',
        'top.mp4Ready': 'MP4 已就绪',
        'top.mp4DownloadTip': '点击下载 MP4 成片 (out/final.mp4)',
        'right.chatTab': '对话',
        'right.trajectoryTab': '轨迹时间线',
        'right.collapse': '收起右栏',
        'right.expand': '展开对话',
        'right.trajectoryFallback': '当前环境暂不支持轨迹时间线视图，已为你切回对话。',
        'live.phaseOutline': '正在构思故事大纲…',
        'live.phaseScript': '正在打磨分幕脚本…',
        'live.phaseStage': '正在渲染连续动画画面…',
        'live.phasePolish': '正在微调画面细节…',
        'live.inspecting': '正在核验画面',
        'live.idle': '片场就绪',
        'live.autoExporting': '正在自动合成 MP4 成片 · {pct}%…',
        'live.idleMp4Ready': '片场就绪 · MP4 已输出',
        'outline.soulTitle': '故事总纲与色盘',
        'outline.titleLabel': '作品名',
        'outline.hookLabel': '一句话核心钩子',
        'outline.corePointLabel': '全片核心重点',
        'outline.corePointPlaceholder': '用一句不带专业黑话的大白话，写清观众看完能跟朋友复述的那唯一一个点',
        'outline.peakMomentLabel': '唯一高光名场面',
        'outline.peakMomentPlaceholder': '全片最让人眼前一亮、不可替代的那 2~3 秒视觉反转瞬间',
        'outline.altAnglesLabel': '换个切入角度',
        'outline.climaxBadge': '全片名场面',
        'outline.setClimax': '设为全片唯一名场面',
        'outline.roleLabel': '叙事职能',
        'outline.rolePlaceholder': '职能（如：反差破题）',
        'outline.motifLabel': '贯穿视觉主角',
        'outline.paletteLabel': '色盘',
        'outline.editSoul': '编辑总纲',
        'outline.editChapter': '编辑',
        'outline.doneEdit': '完成',
        'outline.addChapter': '加一章',
        'outline.rerollChapter': '换个构思',
        'outline.rerollAll': '换个故事走向',
        'outline.nextBtn': '大纲很棒，去生成分幕脚本',
        'outline.generatingTitle': '正在为你构思故事脉络与视觉意象…',
        'outline.generatingSub': '提炼唯一视觉主角与情绪起伏章节，完成后将自动显影呈现',
        'outline.emptyTitle': '故事大纲尚未生成',
        'outline.emptySub': '点击下方按钮让导演拆解一份章节大纲，或手动新增第一章开始构思。',
        'outline.generateNow': '立即生成大纲',
        'script.worldLabel': '连续空间世界设定',
        'script.soundLabel': '程序化音景与节拍设计',
        'script.totalLabel': '自然总时长',
        'script.editWorld': '编辑设定',
        'script.editScene': '编辑',
        'script.doneEdit': '完成',
        'script.addScene': '加一幕',
        'script.actionLabel': '画面演绎',
        'script.textLabel': '屏幕金句',
        'script.textWarn': '字稍多，精简到 14 字内更有电影感',
        'script.causalLabel': '本幕唯一变化',
        'script.causalPlaceholder': '状态 A -> 因可见动作 X -> 变成状态 B（含同屏静止参照物）',
        'script.timingLabel': '出字时机',
        'script.timingAfterSettle': '定型后出字',
        'script.timingLeadIn': '先字立靶',
        'script.timingHoldEnd': '落版定格',
        'script.holdBadge': '驻留 {sec}s',
        'script.holdInputLabel': '定型/读字驻留 (s)',
        'script.readBudgetWarn': '读字偏赶，建议本幕 >= {sec}s',
        'script.clearQuote': '留白此幕',
        'script.blankQuoteHint': '（纯画面留白蓄势幕）',
        'script.captionDensityTip': '每幕都有字卡容易冲淡重点，建议将 1~2 幕蓄势幕留白，突出核心金句',
        'script.corePointLabel': '核心重点',
        'script.climaxBadge': '全片名场面幕',
        'script.setClimax': '设为全片唯一名场面幕',
        'script.roleLabel': '戏剧职能',
        'script.rolePlaceholder': '职能（如：蓄压铺垫）',
        'script.contrastLabel': '高光反差托举',
        'script.contrastPlaceholder': '可选：如何用明暗、动静、疏密、微距/全景或声音抽真空拉出本幕反差…',
        'script.camLabel': '运镜路径',
        'script.transLabel': '丝滑衔接',
        'script.soundCueLabel': '声画卡点',
        'script.soundCuePlaceholder': '可选：写清本幕与动作/转场咬合的发声点与声像走向…',
        'script.backOutline': '回看大纲',
        'script.nextBtn': '脚本定稿，正式进片场开拍',
        'script.generatingTitle': '正在为你编排分幕镜头与运镜节奏…',
        'script.generatingSub': '将大纲转化为空间动作、屏幕金句与物理转场，完成后将自动显影呈现',
        'script.emptyTitle': '分幕脚本尚未生成',
        'script.emptySub': '基于当前大纲一键生成分幕故事板，或直接手动添加第一幕。',
        'script.generateNow': '立即生成脚本',
        'stage.polishingBadge': '正在微调画面细节…',
        'stage.waitingTitle': '正在为你渲染连续时空光影画面…',
        'stage.waitingSub': '初版就绪后将柔焦凝聚呈现并自动开始播放',
        'stage.emptyTitle': '连续时空舞台尚未落盘',
        'stage.emptySub': '回到分幕脚本定稿开拍，或等待后台渲染完成。',
        'stage.play': '播放',
        'stage.pause': '暂停',
        'stage.soundOn': '有声',
        'stage.soundOff': '静音',
        'stage.soundUnlock': '点按出声',
        'stage.soundUnlockTip': '点一下解锁浏览器音频并随时间轴同步发声',
        'stage.soundEnableTip': '开启有声预览',
        'stage.soundMuteTip': '静音预览',
        'stage.filmstripTitle': '多帧画面胶片带',
        'stage.filmstripWaiting': '正在逐格显影关键画面…',
        'stage.refreshFrames': '刷新快拍',
        'stage.pinpointBtn': '指着这帧提意见',
        'stage.pinpointTitle': '定帧导演批注',
        'stage.pinpointPlaceholder': '说说这一帧你想怎么改… 回车直接发给导演',
        'stage.pinpointSend': '立刻定点精修',
        'stage.cancel': '先不改',
      },
      en: {
        'panel.title': 'Inspiration Studio',
        'panel.aria': 'Inspiration Studio code animation workbench',
        'launch.headline': 'Inspiration Studio',
        'launch.sub': 'Drop an idea, outline, or script — watch your story and continuous visual frames come alive.',
        'launch.resumePrefix': 'Continue studio',
        'launch.entryIdea': 'Drop an Idea',
        'launch.entryOutline': 'Import Outline',
        'launch.entryScript': 'Import Script',
        'launch.importDoc': 'Import File',
        'launch.dice': 'Roll Idea',
        'launch.placeholderIdea': 'Type a one-line spark, product story, or explainer concept...',
        'launch.placeholderOutline': 'Paste an outline, article, or PRD — or drop a .md / .txt / .json file...',
        'launch.placeholderScript': 'Paste an existing script or storyboard table — jump straight to filming...',
        'launch.dropHint': 'Drop file to import',
        'launch.styleHeading': 'Pick a visual vibe',
        'launch.customTonePlaceholder': 'Describe your vibe, e.g. warm film grain, creamy paper, playful ink',
        'launch.customColorLabel': 'Accent',
        'launch.customRefHint': 'Tip: drop reference images into your workspace references/ folder.',
        'launch.durationFeel': 'Pacing',
        'launch.aspectLabel': 'Frame',
        'launch.advanceLabel': 'Flow',
        'launch.stepByStep': 'Direct Step by Step',
        'launch.directMode': 'One-Click Film',
        'launch.prefs': 'Prefs',
        'launch.prefsFps': 'Smoothness',
        'launch.prefsSound': 'Procedural sound',
        'launch.prefsRag': 'Film-study inspiration pack',
        'launch.saveTo': 'Folder',
        'launch.noWs': 'Open a workspace folder first',
        'launch.startBtn': 'Action',
        'launch.starting': 'Setting up stage...',
        'launch.emptyErr': 'Write an idea or import a file first',
        'launch.providerAccount': 'DeepSeek Account',
        'launch.modelPlaceholder': 'Select model',
        'launch.modelLoading': 'Loading models...',
        'launch.modelFollowDefault': 'Follow default',
        'launch.modelSearch': 'Search models...',
        'launch.modelEmpty': 'No models available',
        'launch.modelNoMatch': 'No matching models',
        'launch.modelRefresh': 'Refresh models',
        'launch.effortPrefix': 'Thinking',
        'launch.effortDefault': 'Default',
        'launch.shortcutHint': '⌘ + Enter to start',
        'launch.shortcutHintWin': 'Ctrl + Enter to start',
        'spark.catRandom': 'Random',
        'spark.catScience': 'Science',
        'spark.catContraption': 'Physics',
        'spark.catCozy': 'Cozy Story',
        'spark.catTech': 'Tech Show',
        'spark.catRhythm': 'Rhythm',
        'spark.expandSeed': 'Expand My Idea',
        'spark.reroll': 'Roll Again',
        'spark.close': 'Close Sparks',
        'spark.loading': 'Generating 3 creative sparks and visual refs...',
        'spark.loadingWithModel': 'Generating 3 sparks with {model}...',
        'spark.applied': 'Applied',
        'spark.sourceLlm': 'Live from {model}',
        'spark.sourceProcedural': 'Random creative mix',
        'spark.applyHint': 'Click any card to apply its prompt, palette, and frame',
        'spark.applyHintKeepStyle': 'Click to apply idea only (keeps your selected vibe)',
        'spark.suggestedPairing': 'Suggested',
        'spark.previewDisclaimer': 'Mood preview',
        'launch.durationMismatchTip': 'This idea needs ~{min}s to unfold; in {cur}s consider focusing on just the first core turn.',
        'vibe.catAll': 'All',
        'vibe.catTech': 'Tech',
        'vibe.catKinetic': 'Kinetic',
        'vibe.catAnalog': 'Analog',
        'vibe.catGeo': 'Geometry',
        'vibe.catArt': 'Art',
        'vibe.rollBtn': 'Roll Vibes',
        'vibe.matchIdeaBtn': 'Match My Idea',
        'vibe.resetClassic': 'Classic',
        'vibe.loading': 'Generating 5 motion vibes...',
        'vibe.loadingWithModel': 'Generating 5 motion vibes with {model}...',
        'vibe.sourceLlm': 'Live from {model}',
        'vibe.sourceProcedural': 'Curated vibe mix',
        'vibe.selectedDna': 'Locked Vibe DNA',
        'fav.title': 'Saved Vibe Vault',
        'fav.expand': 'Show All',
        'fav.collapse': 'Collapse',
        'fav.save': 'Save Vibe',
        'fav.saved': 'Saved',
        'fav.unsave': 'Remove Favorite',
        'fav.saveCustom': 'Save Custom Vibe',
        'fav.rename': 'Rename',
        'fav.renamePlaceholder': 'Enter vibe name...',
        'fav.remove': 'Remove',
        'fav.applyTip': 'Apply this saved vibe DNA immediately',
        'nav.newFilm': 'New Film',
        'step.outline': 'Outline',
        'step.script': 'Script',
        'step.stage': 'Watch Film',
        'top.versions': 'Time Machine',
        'top.saveSnap': 'Save Snapshot',
        'top.noVersions': 'No snapshots yet',
        'top.restore': 'Restore',
        'top.exportMp4': 'Export HD MP4',
        'top.exporting': 'Exporting MP4',
        'top.exportReady': 'Open Final Video',
        'top.mp4Ready': 'MP4 Ready',
        'top.mp4DownloadTip': 'Download MP4 film (out/final.mp4)',
        'right.chatTab': 'Chat',
        'right.trajectoryTab': 'Timeline',
        'right.collapse': 'Hide Chat',
        'right.expand': 'Show Chat',
        'right.trajectoryFallback': 'Timeline view is unavailable here; switched back to chat.',
        'live.phaseOutline': 'Shaping story outline...',
        'live.phaseScript': 'Crafting scene script...',
        'live.phaseStage': 'Rendering continuous animation...',
        'live.phasePolish': 'Refining visual details...',
        'live.inspecting': 'Inspecting frame',
        'live.idle': 'Studio ready',
        'live.autoExporting': 'Synthesizing MP4 film · {pct}%...',
        'live.idleMp4Ready': 'Studio ready · MP4 saved',
        'outline.soulTitle': 'Story Soul & Palette',
        'outline.titleLabel': 'Title',
        'outline.hookLabel': 'Core Hook',
        'outline.corePointLabel': 'Core Takeaway',
        'outline.corePointPlaceholder': 'One plain sentence viewers can retell to a friend after watching',
        'outline.peakMomentLabel': 'Signature Peak Moment',
        'outline.peakMomentPlaceholder': 'The one unforgettable 2-3s visual twist in the whole film',
        'outline.altAnglesLabel': 'Try Another Angle',
        'outline.climaxBadge': 'Signature Peak',
        'outline.setClimax': 'Set as the sole peak chapter',
        'outline.roleLabel': 'Role',
        'outline.rolePlaceholder': 'Role (e.g. Hook / Setup)',
        'outline.motifLabel': 'Visual Motif',
        'outline.paletteLabel': 'Palette',
        'outline.editSoul': 'Edit Overview',
        'outline.editChapter': 'Edit',
        'outline.doneEdit': 'Done',
        'outline.addChapter': 'Add Chapter',
        'outline.rerollChapter': 'Rethink',
        'outline.rerollAll': 'Try Another Angle',
        'outline.nextBtn': 'Great! Generate Script',
        'outline.generatingTitle': 'Shaping your story arc and visual motif...',
        'outline.generatingSub': 'Distilling a cohesive hero visual and emotional chapters.',
        'outline.emptyTitle': 'No story outline yet',
        'outline.emptySub': 'Generate an editorial outline from your idea or add a chapter manually.',
        'outline.generateNow': 'Generate Outline',
        'script.worldLabel': 'Continuous Spatial World',
        'script.soundLabel': 'Procedural Soundscape',
        'script.totalLabel': 'Natural Length',
        'script.editWorld': 'Edit World',
        'script.editScene': 'Edit',
        'script.doneEdit': 'Done',
        'script.addScene': 'Add Scene',
        'script.actionLabel': 'Visual Action',
        'script.textLabel': 'On-Screen Line',
        'script.textWarn': 'A bit wordy — under 14 chars feels more cinematic',
        'script.causalLabel': 'Core State Change',
        'script.causalPlaceholder': 'State A -> via visible action X -> becomes State B',
        'script.timingLabel': 'Caption Timing',
        'script.timingAfterSettle': 'After Settle',
        'script.timingLeadIn': 'Lead-in Hook',
        'script.timingHoldEnd': 'End Hold',
        'script.holdBadge': 'Hold {sec}s',
        'script.holdInputLabel': 'Hold / Read Settle (s)',
        'script.readBudgetWarn': 'Tight read — suggest >= {sec}s',
        'script.clearQuote': 'Leave Blank',
        'script.blankQuoteHint': '(Pure visual breathing scene)',
        'script.captionDensityTip': 'Every scene has text, which dilutes focus — try leaving 1-2 setup scenes blank',
        'script.corePointLabel': 'Core Takeaway',
        'script.climaxBadge': 'Peak Scene',
        'script.setClimax': 'Set as the sole peak scene',
        'script.roleLabel': 'Role',
        'script.rolePlaceholder': 'Role (e.g. Tension Build)',
        'script.contrastLabel': 'Contrast Setup',
        'script.contrastPlaceholder': 'Optional: contrast light, pace, scale, or audio vacuum before the peak...',
        'script.camLabel': 'Camera Move',
        'script.transLabel': 'Transition',
        'script.soundCueLabel': 'Sound Cue',
        'script.soundCuePlaceholder': 'Optional: describe causal audio cues synced with visual action...',
        'script.backOutline': 'Back to Outline',
        'script.nextBtn': 'Script Locked — Action',
        'script.generatingTitle': 'Choreographing scenes, camera paths, and transitions...',
        'script.generatingSub': 'Translating your outline into spatial beats and crisp on-screen lines.',
        'script.emptyTitle': 'No scene script yet',
        'script.emptySub': 'Generate a storyboard script from your outline or add a scene manually.',
        'script.generateNow': 'Generate Script',
        'stage.polishingBadge': 'Refining visual details...',
        'stage.waitingTitle': 'Rendering continuous spatial light and motion...',
        'stage.waitingSub': 'Playback begins smoothly as soon as the stage lands.',
        'stage.emptyTitle': 'Stage is not built yet',
        'stage.emptySub': 'Lock your scene script to begin rendering the live animation.',
        'stage.play': 'Play',
        'stage.pause': 'Pause',
        'stage.soundOn': 'Sound On',
        'stage.soundOff': 'Muted',
        'stage.soundUnlock': 'Enable Sound',
        'stage.soundUnlockTip': 'Click once to unlock synced audio playback',
        'stage.soundEnableTip': 'Unmute preview',
        'stage.soundMuteTip': 'Mute preview',
        'stage.filmstripTitle': 'Live Filmstrip',
        'stage.filmstripWaiting': 'Developing key frames...',
        'stage.refreshFrames': 'Re-snap',
        'stage.pinpointBtn': 'Comment on Frame',
        'stage.pinpointTitle': 'Frame Director Note',
        'stage.pinpointPlaceholder': 'Describe what to tweak on this exact moment...',
        'stage.pinpointSend': 'Apply Focused Edit',
        'stage.cancel': 'Cancel',
      },
    }

    function defaultTranslate(key, vars) {
      var dict = DICTS.zh
      var raw = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key
      if (!vars || typeof vars !== 'object') return raw
      return raw.replace(/\{(\w+)\}/g, function (_, k) {
        return vars[k] !== undefined ? String(vars[k]) : '{' + k + '}'
      })
    }

    function bindTranslate(ctx) {
      try {
        var locale = ctx && typeof ctx.get === 'function' ? ctx.get('locale') : undefined
        if (locale && typeof locale.bind === 'function') {
          var bound = locale.bind(NS)
          return function (key, vars) {
            try {
              var out = bound(key, vars)
              if (typeof out === 'string' && out !== key && out !== NS + ':' + key) return out
            } catch (e) { /* fallback */ }
            return defaultTranslate(key, vars)
          }
        }
      } catch (e) { /* fallback */ }
      return defaultTranslate
    }

    // --- module: src/client/live-timeline.js ---
    // ==========================================================================
    // live-timeline.js · DSH 0.3.0 binding.eventSource 实时投影与全通道大纲/脚本提取器
    // --------------------------------------------------------------------------
    // 完整兼容 DSH 0.3.0-rc.4 持久化事件结构：
    //   - assistant/message 位于 ev.data.message.content（兼容 ev.data.content）
    //   - tool/call 支持 callId / id、arguments / input
    //   - tool/result 位于 ev.data.message.content（支持 read 工具带行号 <content> 剥离）
    //   - 全方位提取 OUTLINE.json / SCRIPT.json：
    //       1) write / write_file / edit / create / apply_patch 工具写入
    //       2) read / read_file 工具返回的 <path>...<content>1: {... 行号文本
    //       3) bash / shell 命令内嵌 JSON / heredoc / Python 字典
    //       4) 助手已完成回复中的 JSON 代码块
    //   - 输出 syncSignal（turnEndCount / artifactTouchCount），驱动 controller 强同步磁盘
    // ==========================================================================

    function extractUnescapedJsonField(raw, fieldNames) {
      if (typeof raw !== 'string' || !raw) return ''
      for (var i = 0; i < fieldNames.length; i += 1) {
        var fname = fieldNames[i]
        var re = new RegExp('"' + fname + '"\\s*:\\s*"')
        var match = re.exec(raw)
        if (!match) continue
        var start = match.index + match[0].length
        var out = ''
        for (var j = start; j < raw.length; j += 1) {
          var ch = raw[j]
          if (ch === '"') break
          if (ch === '\\') {
            if (j + 1 >= raw.length) break
            var next = raw[j + 1]
            if (next === 'n') { out += '\n'; j += 1 }
            else if (next === 'r') { out += '\r'; j += 1 }
            else if (next === 't') { out += '\t'; j += 1 }
            else if (next === '"') { out += '"'; j += 1 }
            else if (next === '\\') { out += '\\'; j += 1 }
            else if (next === '/') { out += '/'; j += 1 }
            else if (next === 'u' && j + 5 < raw.length) {
              var hex = raw.slice(j + 2, j + 6)
              if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                out += String.fromCharCode(parseInt(hex, 16))
                j += 5
              }
            } else {
              out += next
              j += 1
            }
          } else {
            out += ch
          }
        }
        if (out.length > 0) return out
      }
      return ''
    }

    function isForeignProjectPath(candidateText, currentProjectRelDir) {
      if (!currentProjectRelDir || typeof currentProjectRelDir !== 'string') return false
      var normCur = currentProjectRelDir.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
      if (!normCur || normCur === '.' || normCur.indexOf('projects/') !== 0) return false
      if (typeof candidateText !== 'string' || !candidateText) return false
      var normText = candidateText.replace(/\\/g, '/')
      var re = /(?:^|\/|\s|["'`])(projects\/[A-Za-z0-9][A-Za-z0-9._-]{0,80})(?:\/|$|["'`\s<])/g
      var m
      var sawCur = false
      var sawForeign = false
      while ((m = re.exec(normText)) !== null) {
        if (m[1] === normCur) sawCur = true
        else sawForeign = true
      }
      return sawForeign && !sawCur
    }

    function isStageCodePath(p) {
      if (!p || typeof p !== 'string') return false
      return /(?:^|[\\/])stage[\\/]|(?:\.(?:html?|js|mjs|css|glsl|json))$/i.test(p.trim())
    }

    function isOutlineJsonPath(p) {
      if (!p || typeof p !== 'string') return false
      return /(?:^|[\\/])OUTLINE\.json$/i.test(p.trim())
    }

    function isScriptJsonPath(p) {
      if (!p || typeof p !== 'string') return false
      return /(?:^|[\\/])SCRIPT\.json$/i.test(p.trim())
    }

    function isArtifactTouchText(txt) {
      if (typeof txt !== 'string' || !txt) return false
      return /(?:OUTLINE\.json|SCRIPT\.json|stage[\\/]index\.html|out[\\/]frames[\\/]|out[\\/]final\.mp4|stage-verify\.mjs|stage-export\.mjs|contact-sheet\.png)/i.test(txt)
    }

    function detectCodeLanguage(fileName) {
      var s = String(fileName || '').toLowerCase()
      if (/\.html?$/.test(s)) return 'html'
      if (/\.css$/.test(s)) return 'css'
      if (/\.json$/.test(s)) return 'json'
      if (/\.glsl$/.test(s)) return 'glsl'
      return 'js'
    }

    function baseNameOf(p) {
      var s = String(p || '').trim()
      if (!s) return ''
      var idx = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'))
      return idx >= 0 ? s.slice(idx + 1) : s
    }

    function cleanThoughtSnippet(rawText) {
      if (!rawText || typeof rawText !== 'string') return ''
      var stripped = rawText
        .replace(/```[\s\S]*?(?:```|$)/g, ' ')
        .replace(/\{[\s\S]{0,600}?\}/g, ' ')
        .replace(/["'`{}[\]]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (!stripped) return ''
      var parts = stripped.split(/(?<=[。！？；\n.!?;])/).map(function (s) { return s.trim() }).filter(function (s) { return s.length >= 4 })
      if (parts.length === 0) return stripped.slice(-110)
      return parts.slice(-2).join(' ').slice(-140)
    }

    function parseFrameIndexFromPath(p) {
      var m = String(p || '').match(/frame_(\d+)\.png/i)
      return m ? Number(m[1]) : 0
    }

    function inspectPathCandidate(pathStr, seen, items) {
      if (!pathStr || typeof pathStr !== 'string') return
      var p = pathStr.trim()
      if (!/(?:references\/|out\/frames\/frame_\d+\.png|contact-sheet\.png|cover\.png|\.(?:png|jpe?g|webp)$)/i.test(p)) return
      var key = p.toLowerCase()
      if (seen[key]) return
      seen[key] = true
      var frameIndex = parseFrameIndexFromPath(p)
      var label = frameIndex > 0
        ? ('第 ' + frameIndex + ' 帧')
        : (p.indexOf('contact-sheet') >= 0 ? '总览联系表' : baseNameOf(p))
      items.push({ path: p, label: label, frameIndex: frameIndex })
    }

    function extractFencedCode(text) {
      if (typeof text !== 'string') return null
      var lastIdx = text.lastIndexOf('```')
      if (lastIdx < 0) return null
      var openMatches = text.match(/```(?:html|js|javascript|css|glsl|json)?\s*\n/gi)
      if (!openMatches) return null
      var re = /```(html|js|javascript|css|glsl|json)?\s*\n([\s\S]*?)(?:```|$)/gi
      var match
      var best = null
      while ((match = re.exec(text)) !== null) {
        if (match[2] && match[2].trim().length > 10) {
          best = { lang: (match[1] || 'html').toLowerCase(), code: match[2] }
        }
      }
      return best
    }

    function parseJsonObjectSafe(rawText) {
      if (!rawText) return null
      if (typeof rawText === 'object' && !Array.isArray(rawText)) return rawText
      if (typeof rawText !== 'string') return null
      var s = rawText.trim()
      if (!s) return null
      try {
        var direct = JSON.parse(s)
        if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct
      } catch (e) { /* try balanced slice */ }

      // Scan balanced JSON object candidates (preferring the largest valid object containing chapters/scenes)
      var best = null
      var depth = 0
      var inStr = false
      var esc = false
      var start = -1
      for (var i = 0; i < s.length; i += 1) {
        var ch = s[i]
        if (inStr) {
          if (esc) { esc = false; continue }
          if (ch === '\\') { esc = true; continue }
          if (ch === '"') inStr = false
          continue
        }
        if (ch === '"') { inStr = true; continue }
        if (ch === '{') {
          if (depth === 0) start = i
          depth += 1
        } else if (ch === '}') {
          if (depth > 0) {
            depth -= 1
            if (depth === 0 && start >= 0) {
              var sub = s.slice(start, i + 1)
              if (sub.length >= 24) {
                try {
                  var obj = JSON.parse(sub)
                  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                    if (Array.isArray(obj.chapters) || Array.isArray(obj.scenes)) return obj
                    if (!best) best = obj
                  }
                } catch (e2) { /* keep scanning */ }
              }
              start = -1
            }
          }
        }
      }
      if (best) return best

      // Fallback: outermost { ... } slice
      var first = s.indexOf('{')
      var last = s.lastIndexOf('}')
      if (first >= 0 && last > first) {
        try {
          var sliced = JSON.parse(s.slice(first, last + 1))
          if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) return sliced
        } catch (e3) { /* invalid json */ }
      }
      return null
    }

    function parsePythonLikeObjectSafe(rawText) {
      var direct = parseJsonObjectSafe(rawText)
      if (direct) return direct
      if (typeof rawText !== 'string' || rawText.indexOf('{') < 0) return null
      // Convert simple Python dict literals inside bash heredocs into JSON safely
      var cleaned = rawText
        .replace(/\bTrue\b/g, 'true')
        .replace(/\bFalse\b/g, 'false')
        .replace(/\bNone\b/g, 'null')
        .replace(/,\s*([}\]])/g, '$1')
      var attempt = parseJsonObjectSafe(cleaned)
      if (attempt) return attempt
      return null
    }

    function stripLineNumbersFromReadContent(rawText) {
      if (typeof rawText !== 'string' || !rawText) return ''
      var body = rawText
      var m = rawText.match(/<content>([\s\S]*?)(?:<\/content>|$)/i)
      if (m && m[1]) body = m[1]
      var lines = body.replace(/\r\n/g, '\n').split('\n')
      var stripped = lines.map(function (line) {
        return line.replace(/^\s*\d+:\s?/, '')
      }).join('\n')
      return stripped.trim()
    }

    function stripUnifiedPatchAddedLines(rawPatch) {
      if (typeof rawPatch !== 'string' || !rawPatch) return ''
      var lines = rawPatch.replace(/\r\n/g, '\n').split('\n')
      var added = []
      for (var i = 0; i < lines.length; i += 1) {
        var ln = lines[i]
        if (ln.indexOf('+++') === 0 || ln.indexOf('---') === 0 || ln.indexOf('@@') === 0) continue
        if (ln.charAt(0) === '+') added.push(ln.slice(1))
        else if (ln.charAt(0) === ' ') added.push(ln.slice(1))
      }
      return added.join('\n').trim()
    }

    function sanitizeClientPalette(raw, fallback) {
      var arr = Array.isArray(raw) ? raw : []
      var out = []
      for (var i = 0; i < arr.length; i += 1) {
        var c = String(arr[i] || '').trim()
        if (/^#[0-9a-fA-F]{3,8}$/.test(c)) out.push(c)
      }
      if (out.length >= 2) return out.slice(0, 6)
      return (Array.isArray(fallback) && fallback.length >= 2 ? fallback : STYLE_CARDS[0].palette).slice()
    }

    function normalizeClientOutline(obj, styleId) {
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.chapters) || obj.chapters.length === 0) return null
      var preset = styleCardById(styleId || obj.styleId)
      var chapters = []
      for (var i = 0; i < obj.chapters.length; i += 1) {
        var ch = obj.chapters[i]
        if (typeof ch === 'string' && ch.trim()) {
          chapters.push({
            id: 'ch-' + (i + 1),
            title: ch.trim().slice(0, 28) || ('第 ' + (i + 1) + ' 章'),
            mood: '推进',
            role: '',
            isClimax: false,
            summary: ch.trim(),
            weight: 1,
          })
        } else if (ch && typeof ch === 'object') {
          var title = typeof ch.title === 'string' ? ch.title.trim() : ''
          var summary = typeof ch.summary === 'string' ? ch.summary.trim() : ''
          if (!title && !summary) continue
          var w = Number(ch.weight)
          chapters.push({
            id: (typeof ch.id === 'string' && ch.id.trim()) ? ch.id.trim() : ('ch-' + (i + 1)),
            title: title || ('第 ' + (i + 1) + ' 章'),
            mood: (typeof ch.mood === 'string' && ch.mood.trim()) ? ch.mood.trim() : (i === 0 ? '引入' : (i === obj.chapters.length - 1 ? '落版' : '推进')),
            role: typeof ch.role === 'string' ? ch.role.trim() : '',
            isClimax: ch.isClimax === true,
            summary: summary,
            weight: (isFinite(w) && w > 0) ? Math.max(0.5, Math.min(4, w)) : 1,
          })
        }
      }
      if (chapters.length === 0) return null
      return {
        title: (typeof obj.title === 'string' && obj.title.trim()) ? obj.title.trim() : '未命名灵感短片',
        hook: (typeof obj.hook === 'string' && obj.hook.trim()) ? obj.hook.trim() : (chapters[0].summary || ''),
        corePoint: typeof obj.corePoint === 'string' ? obj.corePoint.trim() : '',
        peakMoment: typeof obj.peakMoment === 'string' ? obj.peakMoment.trim() : '',
        visualMotif: (typeof obj.visualMotif === 'string' && obj.visualMotif.trim()) ? obj.visualMotif.trim() : '',
        palette: sanitizeClientPalette(obj.palette, preset.palette),
        altAngles: normalizeAltAngles(obj.altAngles),
        chapters: enforceSingleClimaxChapters(chapters),
      }
    }

    function normalizeClientScript(obj, styleId) {
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.scenes) || obj.scenes.length === 0) return null
      var preset = styleCardById(obj.styleId || styleId)
      var scenes = []
      var total = 0
      for (var i = 0; i < obj.scenes.length; i += 1) {
        var s = obj.scenes[i]
        if (!s || typeof s !== 'object') continue
        var chapterTitle = typeof s.chapterTitle === 'string' ? s.chapterTitle.trim() : (typeof s.title === 'string' ? s.title.trim() : '')
        var visualAction = typeof s.visualAction === 'string' ? s.visualAction.trim() : ''
        var onScreenText = typeof s.onScreenText === 'string' ? s.onScreenText.trim() : ''
        if (!chapterTitle && !visualAction && !onScreenText) continue
        var sec = Number(s.estSeconds)
        var estSeconds = (isFinite(sec) && sec > 0) ? Number(Math.max(1, Math.min(60, sec)).toFixed(1)) : 4
        total += estSeconds
        var sceneObj = {
          id: (typeof s.id === 'string' && s.id.trim()) ? s.id.trim() : ('sc-' + (i + 1)),
          chapterTitle: chapterTitle || ('第 ' + (i + 1) + ' 幕'),
          role: typeof s.role === 'string' ? s.role.trim() : '',
          isClimax: s.isClimax === true,
          estSeconds: estSeconds,
          stateChange: typeof s.stateChange === 'string' ? s.stateChange.trim() : '',
          visualAction: visualAction,
          onScreenText: onScreenText,
          captionTiming: normalizeCaptionTiming(s.captionTiming, onScreenText),
          holdSeconds: normalizeHoldSeconds(s.holdSeconds, estSeconds),
          contrastSetup: typeof s.contrastSetup === 'string' ? s.contrastSetup.trim() : '',
          cameraMove: (typeof s.cameraMove === 'string' && s.cameraMove.trim()) ? s.cameraMove.trim() : '',
          transitionToNext: (typeof s.transitionToNext === 'string' && s.transitionToNext.trim()) ? s.transitionToNext.trim() : '',
        }
        if (typeof s.soundCue === 'string' && s.soundCue.trim()) {
          sceneObj.soundCue = s.soundCue.trim()
        }
        scenes.push(sceneObj)
      }
      if (scenes.length === 0) return null
      var dur = Number(obj.totalDuration)
      var finalTotal = Number(total.toFixed(1))
      if (obj.durationMode === 'fixed' && isFinite(dur) && dur > 0) finalTotal = Number(dur.toFixed(1))
      return {
        title: (typeof obj.title === 'string' && obj.title.trim()) ? obj.title.trim() : '未命名灵感短片',
        corePoint: typeof obj.corePoint === 'string' ? obj.corePoint.trim() : '',
        peakMoment: typeof obj.peakMoment === 'string' ? obj.peakMoment.trim() : '',
        totalDuration: finalTotal,
        durationMode: obj.durationMode === 'fixed' ? 'fixed' : 'natural',
        styleId: (typeof obj.styleId === 'string' && obj.styleId.trim()) ? obj.styleId.trim() : preset.id,
        visualWorld: (typeof obj.visualWorld === 'string' && obj.visualWorld.trim()) ? obj.visualWorld.trim() : preset.visualWorldHint,
        soundscape: (typeof obj.soundscape === 'string' && obj.soundscape.trim()) ? obj.soundscape.trim() : preset.soundHint,
        scenes: enforceSingleClimaxScenes(scenes),
      }
    }

    function readToolArgsObject(argsRaw) {
      if (!argsRaw) return null
      if (typeof argsRaw === 'object') return argsRaw
      if (typeof argsRaw !== 'string') return null
      try {
        var parsed = JSON.parse(argsRaw)
        if (parsed && typeof parsed === 'object') return parsed
      } catch (e) { /* streaming or partial */ }
      return null
    }

    function pickFirstString(obj, keys) {
      if (!obj || typeof obj !== 'object') return ''
      for (var i = 0; i < keys.length; i += 1) {
        var v = obj[keys[i]]
        if (typeof v === 'string' && v.length > 0) return v
      }
      return ''
    }

    function getEventMessageContent(ev) {
      if (!ev || typeof ev !== 'object') return null
      var d = ev.data
      if (d && d.message && d.message.content !== undefined) return d.message.content
      if (d && d.content !== undefined) return d.content
      if (ev.message && ev.message.content !== undefined) return ev.message.content
      if (d && d.result !== undefined) return d.result
      if (d && d.output !== undefined) return d.output
      if (ev.result !== undefined) return ev.result
      return null
    }

    function flattenContentToText(content) {
      if (typeof content === 'string') return content
      if (Array.isArray(content)) {
        var parts = []
        for (var i = 0; i < content.length; i += 1) {
          var blk = content[i]
          if (typeof blk === 'string') parts.push(blk)
          else if (blk && typeof blk === 'object') {
            if (typeof blk.text === 'string') parts.push(blk.text)
            else if (typeof blk.content === 'string') parts.push(blk.content)
            else if (typeof blk.output === 'string') parts.push(blk.output)
          }
        }
        return parts.join('\n')
      }
      if (content && typeof content === 'object') {
        if (typeof content.content === 'string') return content.content
        if (typeof content.text === 'string') return content.text
        if (typeof content.output === 'string') return content.output
        try { return JSON.stringify(content) } catch (e) { return '' }
      }
      return ''
    }

    function applyStoryCandidate(parsed, hintPath, styleId, acc) {
      if (!parsed || typeof parsed !== 'object') return false
      var matched = false
      if (isOutlineJsonPath(hintPath) || (!isScriptJsonPath(hintPath) && Array.isArray(parsed.chapters))) {
        var o = normalizeClientOutline(parsed, styleId)
        if (o) {
          acc.outline = o
          acc.outlineSig = JSON.stringify(o)
          matched = true
        }
      }
      if (isScriptJsonPath(hintPath) || (!isOutlineJsonPath(hintPath) && Array.isArray(parsed.scenes))) {
        var s = normalizeClientScript(parsed, styleId)
        if (s) {
          acc.script = s
          acc.scriptSig = JSON.stringify(s)
          matched = true
        }
      }
      return matched
    }

    function extractStoryJsonFromTextBlocks(text, styleId, acc) {
      if (typeof text !== 'string' || text.indexOf('{') < 0) return
      var re = /```(?:json)?\s*\n([\s\S]*?)```/gi
      var match
      while ((match = re.exec(text)) !== null) {
        var parsed = parseJsonObjectSafe(match[1])
        if (parsed) applyStoryCandidate(parsed, '', styleId, acc)
      }
    }

    function extractStoryFromReadResultText(resultText, styleId, acc, projectRelDir) {
      if (typeof resultText !== 'string' || !resultText) return false
      var pathMatch = resultText.match(/<path>([^<]+)<\/path>/i)
      var filePath = pathMatch ? pathMatch[1].trim() : ''
      if (filePath && isForeignProjectPath(filePath, projectRelDir)) return false
      var isOutline = isOutlineJsonPath(filePath)
      var isScript = isScriptJsonPath(filePath)
      if (!isOutline && !isScript) {
        if (resultText.indexOf('"chapters"') < 0 && resultText.indexOf('"scenes"') < 0) return false
      }
      var stripped = stripLineNumbersFromReadContent(resultText)
      var parsed = parseJsonObjectSafe(stripped)
      if (!parsed) return false
      return applyStoryCandidate(parsed, filePath, styleId, acc)
    }

    function extractStoryFromBashCommand(cmdStr, styleId, acc, projectRelDir) {
      if (typeof cmdStr !== 'string' || !cmdStr) return false
      if (isForeignProjectPath(cmdStr, projectRelDir)) return false
      var mentionsOutline = /OUTLINE\.json/i.test(cmdStr)
      var mentionsScript = /SCRIPT\.json/i.test(cmdStr)
      if (!mentionsOutline && !mentionsScript) return false
      var hint = mentionsOutline && !mentionsScript ? 'stage/OUTLINE.json' : (mentionsScript && !mentionsOutline ? 'stage/SCRIPT.json' : '')
      var parsed = parsePythonLikeObjectSafe(cmdStr)
      if (!parsed) return false
      return applyStoryCandidate(parsed, hint, styleId, acc)
    }

    function projectLiveStudioTimeline(eventWindow, hostWatchState) {
      var entries = (eventWindow && Array.isArray(eventWindow.entries)) ? eventWindow.entries : []
      var watch = hostWatchState || {}
      var styleId = watch.styleId || 'apple_spatial'
      var currentProjectRelDir = typeof watch.projectRelDir === 'string' ? watch.projectRelDir.trim() : ''
      var reasoningBuf = ''
      var textBuf = ''
      var toolBuffers = {}
      var toolOrder = []
      var toolResults = []
      var visualSeen = {}
      var visualItems = []
      var sawTransient = false
      var completedTexts = []
      var chunkChars = 0
      var turnEndCount = 0
      var artifactTouchCount = 0

      function ensureTool(key) {
        if (!toolBuffers[key]) {
          toolBuffers[key] = { key: key, name: '', argsRaw: '' }
          toolOrder.push(key)
        }
        return toolBuffers[key]
      }

      var activeToolKey = ''

      for (var i = 0; i < entries.length; i += 1) {
        var entry = entries[i]
        if (!entry || !entry.event) continue
        var ev = entry.event
        var evType = ev.type || ''

        if (evType === 'turn/end' || evType === 'turn_end') {
          turnEndCount += 1
          continue
        }

        if (entry.type === 'transient' && evType === 'assistant/live-chunk') {
          sawTransient = true
          var chunk = ev.data && ev.data.chunk ? ev.data.chunk : ev.chunk
          if (!chunk || typeof chunk !== 'object') continue
          var cType = chunk.type || ''
          if (cType === 'reasoning-delta' || cType === 'reasoning') {
            var rPart = String(chunk.text !== undefined ? chunk.text : (chunk.delta || ''))
            reasoningBuf += rPart
            chunkChars += rPart.length
          } else if (cType === 'text-delta' || cType === 'text') {
            var tPart = String(chunk.text !== undefined ? chunk.text : (chunk.delta || ''))
            textBuf += tPart
            chunkChars += tPart.length
          } else if (cType === 'tool-call-delta' || cType === 'tool-call') {
            var tk = String(chunk.callId || chunk.id || (chunk.index !== undefined ? ('idx-' + chunk.index) : (activeToolKey || 'live-tool')))
            if (chunk.name) {
              tk = String(chunk.callId || chunk.id || ('tool-' + toolOrder.length))
              activeToolKey = tk
            }
            var tb = ensureTool(tk)
            if (chunk.name) tb.name = String(chunk.name)
            var deltaArgs = chunk.argumentsDelta !== undefined
              ? chunk.argumentsDelta
              : (chunk.arguments !== undefined ? chunk.arguments : (chunk.input !== undefined ? chunk.input : (chunk.delta || '')))
            if (typeof deltaArgs === 'string') {
              tb.argsRaw += deltaArgs
              chunkChars += deltaArgs.length
            } else if (deltaArgs && typeof deltaArgs === 'object') {
              tb.argsRaw = JSON.stringify(deltaArgs)
              chunkChars += tb.argsRaw.length
            }
          }
          continue
        }

        // Durable / published events (DSH 0.3.0-rc.4 ev.data.message.content + legacy ev.data.content)
        if (evType === 'assistant/message') {
          var rawContent = getEventMessageContent(ev)
          var content = Array.isArray(rawContent) ? rawContent : (typeof rawContent === 'string' ? [{ type: 'text', text: rawContent }] : [])
          for (var c = 0; c < content.length; c += 1) {
            var blk = content[c]
            if (!blk || typeof blk !== 'object') continue
            if (blk.type === 'reasoning' && typeof blk.text === 'string') {
              reasoningBuf = blk.text
              chunkChars += blk.text.length
            } else if (blk.type === 'text' && typeof blk.text === 'string') {
              textBuf = blk.text
              completedTexts.push(blk.text)
              chunkChars += blk.text.length
            } else if (blk.type === 'image') {
              inspectPathCandidate((blk.attachment && (blk.attachment.name || blk.attachment.path)) || 'image-attachment.png', visualSeen, visualItems)
            } else if (blk.type === 'tool-call' || blk.type === 'tool_call') {
              var cid = String(blk.callId || blk.id || ('msg-tool-' + toolOrder.length))
              var mtb = ensureTool(cid)
              mtb.name = String(blk.name || mtb.name || '')
              var blkArgs = blk.arguments !== undefined ? blk.arguments : (blk.input !== undefined ? blk.input : {})
              mtb.argsRaw = typeof blkArgs === 'string' ? blkArgs : JSON.stringify(blkArgs || {})
              chunkChars += mtb.argsRaw.length
              if (isArtifactTouchText(mtb.argsRaw)) artifactTouchCount += 1
            }
          }
        } else if (evType === 'tool/call' || evType === 'tool_call') {
          var tName = String((ev.data && (ev.data.name || ev.data.toolName)) || ev.name || '')
          var tArgs = (ev.data && (ev.data.arguments !== undefined ? ev.data.arguments : ev.data.input)) || ev.arguments || ''
          var tId = String((ev.data && (ev.data.callId || ev.data.id)) || ev.callId || ev.id || ('tc-' + toolOrder.length))
          var etb = ensureTool(tId)
          etb.name = tName
          etb.argsRaw = typeof tArgs === 'string' ? tArgs : JSON.stringify(tArgs || {})
          chunkChars += etb.argsRaw.length
          if (isArtifactTouchText(etb.argsRaw)) artifactTouchCount += 1
        } else if (evType === 'tool/result' || evType === 'tool_result') {
          var resContent = getEventMessageContent(ev)
          var resText = flattenContentToText(resContent)
          var resCallId = String((ev.data && (ev.data.callId || ev.data.id)) || ev.callId || ev.id || '')
          var resToolName = String((ev.data && (ev.data.name || ev.data.toolName)) || (resCallId && toolBuffers[resCallId] ? toolBuffers[resCallId].name : '') || '')
          toolResults.push({ callId: resCallId, name: resToolName, text: resText })
          if (isArtifactTouchText(resText) || (resCallId && toolBuffers[resCallId] && isArtifactTouchText(toolBuffers[resCallId].argsRaw))) {
            artifactTouchCount += 1
          }
          var resBlob = resText || JSON.stringify(ev.data || ev.result || '')
          if (/frame_\d+\.png|contact-sheet\.png|references\//i.test(resBlob) && !isForeignProjectPath(resBlob, currentProjectRelDir)) {
            var pm = resBlob.match(/(?:out\/frames\/frame_\d+\.png|out\/contact-sheet\.png|references\/[^"'\s<]+)/gi)
            if (pm) {
              for (var pIdx = 0; pIdx < pm.length; pIdx += 1) inspectPathCandidate(pm[pIdx], visualSeen, visualItems)
            }
          }
        }
      }

      // Channel A: Extract OUTLINE.json & SCRIPT.json from:
      //   1) Assistant completed JSON code blocks
      //   2) Tool calls (write / edit / create / apply_patch / bash)
      //   3) Tool results (read tool line-numbered <content>, etc.) — highest recency when read after write
      var extractedStory = {
        outline: null,
        outlineSig: '',
        script: null,
        scriptSig: '',
        stageHtml: '',
      }

      for (var txtIdx = 0; txtIdx < completedTexts.length; txtIdx += 1) {
        extractStoryJsonFromTextBlocks(completedTexts[txtIdx], styleId, extractedStory)
      }
      if (textBuf && completedTexts.indexOf(textBuf) < 0) {
        extractStoryJsonFromTextBlocks(textBuf, styleId, extractedStory)
      }

      var pathKeys = ['Path', 'path', 'file_path', 'filePath', 'TargetFile', 'target_file', 'filename', 'file']
      var contentKeys = ['Content', 'content', 'Replacement', 'replacement', 'code', 'text', 'data', 'patch', 'diff']
      var cmdKeys = ['command', 'CommandLine', 'cmd', 'script', 'input']

      for (var orderIdx = 0; orderIdx < toolOrder.length; orderIdx += 1) {
        var tItem = toolBuffers[toolOrder[orderIdx]]
        if (!tItem) continue
        var parsedArgs = readToolArgsObject(tItem.argsRaw)
        var toolNameLower = String(tItem.name || '').toLowerCase()

        // Case 2a: bash / shell command writing OUTLINE.json / SCRIPT.json
        if (/(?:bash|shell|exec|command|terminal|run)/i.test(toolNameLower)) {
          var cmdStr = parsedArgs ? pickFirstString(parsedArgs, cmdKeys) : extractUnescapedJsonField(tItem.argsRaw, cmdKeys)
          if (!cmdStr && tItem.argsRaw) cmdStr = tItem.argsRaw
          extractStoryFromBashCommand(cmdStr, styleId, extractedStory, currentProjectRelDir)
          continue
        }

        // Case 2b: write / edit / create / replace / apply_patch
        var tPath = parsedArgs ? pickFirstString(parsedArgs, pathKeys) : extractUnescapedJsonField(tItem.argsRaw, pathKeys)
        var isPatchLike = /patch/i.test(toolNameLower)
        var isWriteLike = !toolNameLower || /(?:write|edit|create|replace|save|patch)/i.test(toolNameLower)
        if (!isWriteLike) continue

        var rawBody = parsedArgs ? pickFirstString(parsedArgs, contentKeys) : extractUnescapedJsonField(tItem.argsRaw, contentKeys)
        if (!rawBody) continue

        if (isPatchLike && !tPath) {
          if (isForeignProjectPath(rawBody, currentProjectRelDir)) continue
          if (/OUTLINE\.json/i.test(rawBody)) tPath = 'stage/OUTLINE.json'
          else if (/SCRIPT\.json/i.test(rawBody)) tPath = 'stage/SCRIPT.json'
        }
        if (!tPath || isForeignProjectPath(tPath, currentProjectRelDir)) continue

        if (isOutlineJsonPath(tPath) || isScriptJsonPath(tPath)) {
          var bodyToParse = isPatchLike ? (stripUnifiedPatchAddedLines(rawBody) || rawBody) : rawBody
          var parsedObj = parseJsonObjectSafe(bodyToParse)
          if (parsedObj) applyStoryCandidate(parsedObj, tPath, styleId, extractedStory)
        } else if (!isPatchLike && /(?:^|[\\/])stage[\\/]index\.html$/i.test(tPath)) {
          if (rawBody && (rawBody.indexOf('<html') >= 0 || rawBody.indexOf('<!doctype') >= 0 || rawBody.indexOf('<!DOCTYPE') >= 0 || rawBody.indexOf('__STAGE__') >= 0)) {
            extractedStory.stageHtml = rawBody
          }
        }
      }

      // Case 3: tool/result outputs (e.g. read tool returning <path>.../OUTLINE.json</path><content>1: {...)
      for (var rIdx = 0; rIdx < toolResults.length; rIdx += 1) {
        var tr = toolResults[rIdx]
        if (!tr || !tr.text) continue
        extractStoryFromReadResultText(tr.text, styleId, extractedStory, currentProjectRelDir)
      }

      // Inspect tool calls for live code writing & image reading
      var codeStream = {
        active: false,
        isStreaming: false,
        fileName: '',
        filePath: '',
        language: 'html',
        lineCount: 0,
        compactLines: [],
        previewLines: [],
        fullCode: '',
      }

      for (var tIdx = toolOrder.length - 1; tIdx >= 0; tIdx -= 1) {
        var tool = toolBuffers[toolOrder[tIdx]]
        if (!tool) continue
        var pArgs = readToolArgsObject(tool.argsRaw)
        var pathVal = pArgs ? pickFirstString(pArgs, pathKeys) : extractUnescapedJsonField(tool.argsRaw, pathKeys)
        if (pathVal && isForeignProjectPath(pathVal, currentProjectRelDir)) continue
        if (pathVal && /(?:read|view|image|open)/i.test(tool.name || '')) {
          inspectPathCandidate(pathVal, visualSeen, visualItems)
        } else if (pathVal && /(?:frame_\d+\.png|contact-sheet\.png|references\/)/i.test(pathVal)) {
          inspectPathCandidate(pathVal, visualSeen, visualItems)
        }
        if (!codeStream.active && /(?:write|edit|create|replace)/i.test(tool.name || 'write') && isStageCodePath(pathVal)) {
          var codeText = pArgs ? pickFirstString(pArgs, contentKeys) : extractUnescapedJsonField(tool.argsRaw, contentKeys)
          if (codeText && codeText.length > 0) {
            var allLines = codeText.replace(/\r\n/g, '\n').split('\n')
            codeStream = {
              active: true,
              isStreaming: sawTransient,
              fileName: baseNameOf(pathVal) || 'index.html',
              filePath: pathVal,
              language: detectCodeLanguage(pathVal),
              lineCount: allLines.length,
              compactLines: allLines.slice(-3),
              previewLines: allLines.slice(-16),
              fullCode: codeText,
            }
          }
        }
      }

      // Fallback to fenced code block in assistant text if no tool code found
      if (!codeStream.active && textBuf) {
        var fenced = extractFencedCode(textBuf)
        if (fenced) {
          var fLines = fenced.code.replace(/\r\n/g, '\n').split('\n')
          codeStream = {
            active: true,
            isStreaming: sawTransient,
            fileName: fenced.lang === 'json' ? 'SCRIPT.json' : 'index.html',
            filePath: fenced.lang === 'json' ? 'stage/SCRIPT.json' : 'stage/index.html',
            language: fenced.lang,
            lineCount: fLines.length,
            compactLines: fLines.slice(-3),
            previewLines: fLines.slice(-16),
            fullCode: fenced.code,
          }
        }
      }

      var thoughtText = cleanThoughtSnippet(reasoningBuf) || cleanThoughtSnippet(textBuf)
      var latestVisual = visualItems.length > 0 ? visualItems[visualItems.length - 1] : null

      var phase = 'idle'
      if (watch.stageReady) {
        phase = 'polish'
      } else if (codeStream.active && !isOutlineJsonPath(codeStream.filePath) && !isScriptJsonPath(codeStream.filePath)) {
        phase = 'stage'
      } else if (extractedStory.script || (codeStream.active && isScriptJsonPath(codeStream.filePath))) {
        phase = 'script'
      } else if (extractedStory.outline || (codeStream.active && isOutlineJsonPath(codeStream.filePath))) {
        phase = 'outline'
      } else if (watch.activeStep === 'stage') {
        phase = 'stage'
      } else if (watch.activeStep === 'script') {
        phase = 'script'
      } else if (watch.activeStep === 'outline') {
        phase = 'outline'
      }

      var eventActivity = entries.length + Math.floor(chunkChars / 180) + toolOrder.length * 3

      return {
        thoughtStream: {
          active: thoughtText.length > 0,
          text: thoughtText,
          isReasoning: Boolean(reasoningBuf),
        },
        codeLiveStream: codeStream,
        visualInspectionEvents: {
          active: visualItems.length > 0,
          latestLabel: latestVisual ? latestVisual.label : '',
          activeFrameIndex: latestVisual ? latestVisual.frameIndex : 0,
          items: visualItems,
        },
        extractedStory: extractedStory,
        syncSignal: {
          turnEndCount: turnEndCount,
          artifactTouchCount: artifactTouchCount,
        },
        phase: phase,
        eventCount: eventActivity,
        hostSync: {
          stageReady: Boolean(watch.stageReady),
          stageMtime: Number(watch.stageMtime || 0),
          entryUrl: watch.entryUrl || '',
          framesCount: Array.isArray(watch.frames) ? watch.frames.length : 0,
          hasOutline: Boolean(watch.outline || extractedStory.outline),
          hasScript: Boolean(watch.script || extractedStory.script),
        },
      }
    }

    // --- module: src/client/prompt-composer.js ---
    // ==========================================================================
    // prompt-composer.js · 后台模型自适应 + 拆片灵感包 RAG + 5 大阶段提示词组装器
    // ==========================================================================

    var MODEL_AGILE_RE = /(flash|lite|mini|haiku|nano|fast|turbo|7b|8b|9b|small)/i

    function detectClientModelTier(modelInfo) {
      if (!modelInfo) return 'flagship'
      var label = typeof modelInfo === 'string'
        ? modelInfo
        : [modelInfo.provider, modelInfo.model, modelInfo.modelName, modelInfo.id, modelInfo.name].filter(Boolean).join('/')
      if (!label) return 'flagship'
      return MODEL_AGILE_RE.test(label) ? 'agile' : 'flagship'
    }

    function resolveProjectPathVars(proj) {
      var rawRel = (proj && typeof proj.projectRelDir === 'string') ? proj.projectRelDir.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') : ''
      var prefix = rawRel ? (rawRel + '/') : ''
      return {
        PROJECT_REL_DIR: rawRel || '.',
        STAGE_DIR: prefix + 'stage',
        OUT_DIR: prefix + 'out',
        TOOLS_DIR: prefix + 'tools',
        REFS_DIR: prefix + 'references',
      }
    }

    var EMPIRICAL_SOFT_HINT_ITEMS = [
      {
        id: 'density',
        keywords: ['节拍', '太急', '太快', '太密', '拥挤', '乱', '赶', '来不及', '节奏', '慢'],
        text: '- **节奏密度**：叙事/信息型短片建议每 2–3 秒约 1 个主事件，避免单节拍短于 1 秒导致读不出画面（纯律动卡点片除外）。',
      },
      {
        id: 'silhouette',
        keywords: ['主角', '轮廓', '剪影', '不清', '认不出', '焦点', '模糊', '看不出'],
        text: '- **主角辨识**：先定缩小到胶片带也能一眼辨认的剪影轮廓，避免细碎元素争抢主焦点。',
      },
      {
        id: 'framing',
        keywords: ['不动', '静止', '死板', '运镜', '镜头', '呆', '构图', '一样', '单调'],
        text: '- **构图推进**：可让每幕首末帧构图保持可辨差异，避免镜头看似静止不动。',
      },
      {
        id: 'typography',
        keywords: ['字卡', '文字', '字幕', '金句', '遮挡', '重叠', '裁切', '看不清', '字太小', '字大', '可读'],
        text: '- **字卡可读**：字卡纯静态停留建议 >= `0.5s + 每字 0.2s`，采用「先画后字」错峰 0.4–0.6s 单块字牌紧贴焦点旁侧留白区呈现，读字期锁稳机位并冻结背景杂动。',
      },
      {
        id: 'cognitive_focus',
        keywords: ['空洞', '没重点', '看不懂', '记不住', '发散', '抢戏', '眼花', '信息', '目的'],
        text: '- **焦点与入脑**：同屏严守单一主焦点（70/20/10 层级），配齐静止参照物体现状态差，冻结无关配角弹跳，并在名场面定型后留足 1.0–1.5s 微呼吸烙印驻留与锁机位窗口。',
      },
      {
        id: 'motion',
        keywords: ['僵', '死板', '生硬', '卡顿', '机械感', '不自然', '不够丝滑', '干瘪'],
        text: '- **运动质感**：若画面显僵或呆板，可试试 `./stage-sdk.js` 的 `StageSDK.spring`、`anticipate` 与 `stagger`（机械风、刻度风、Riso 抽帧等风格除外）。',
      },
      {
        id: 'contrast',
        keywords: ['暗', '发闷', '太黑', '灰', '看不见', '对比', '脏', '过曝', '刺眼', '亮'],
        text: '- **亮度分层**：暗调场景若主体发闷，可拉开主体轮廓光与背景的亮度分层。',
      },
      {
        id: 'budget',
        keywords: ['降级', '复杂', '做不到', '粗糙', '穿帮'],
        text: '- **取舍原则**：预算降级项宁少勿糙，精简干净胜过生硬堆砌。',
      },
    ]

    function buildEmpiricalSoftHints(phase, opts) {
      var o = opts || {}
      if (phase === 'outline' || phase === 'script') return ''
      if (o.symptomOnly === true) {
        var text = String(o.pinpointContext || o.symptomText || '').trim()
        if (!text) return ''
        var matched = EMPIRICAL_SOFT_HINT_ITEMS.filter(function (item) {
          return item.keywords.some(function (kw) { return text.indexOf(kw) >= 0 })
        })
        if (matched.length === 0) return ''
        return ['### 经验提示（参考用，可以不采纳，不需要解释）'].concat(matched.map(function (m) { return m.text })).join('\n')
      }
      return ['### 经验提示（参考用，可以不采纳，不需要解释）'].concat(EMPIRICAL_SOFT_HINT_ITEMS.map(function (m) { return m.text })).join('\n')
    }

    function buildSilentGuidanceBlock(modelInfo, phase, proj, opts) {
      var o = opts || {}
      var tier = detectClientModelTier(modelInfo)
      var pVars = resolveProjectPathVars(proj)
      if (tier === 'agile') {
        if (phase === 'outline' || phase === 'script') {
          return [
            '### 创作提速护航',
            '- 保持结构紧凑清晰，JSON 字段一次写准落盘。',
            '- 每幕聚焦 1 个鲜明视觉动作；屏幕字卡惜字如金（蓄势/运动幕大胆留空 ""，全片仅在破题或名场面/落版处放 1~3 句 <=14 字直白有力的点睛真话，严禁每幕硬凑散文腔伪金句）。',
          ].join('\n')
        }
        var core = [
          '### 物理原语与确定性脚手架（已预装 `./stage-sdk.js`）',
          '- 可按需在 `' + pVars.STAGE_DIR + '/index.html` 引入 `<script src="./stage-sdk.js"></script>`，调用 `StageSDK.mount(...)`、`StageSDK.spring(...)`、`StageSDK.anticipate(...)`、`StageSDK.stagger(...)`、`StageSDK.createCamera(...)` 与 `StageSDK.createRng(...)`。',
          '- 若需程序化配乐，可用 `StageSDK.createScore({ duration, bpm, seed })`（内置 `StageSDK.music.scaleNotes`、`pad / pluck / glass / kick / riser / whoosh / vacuum / impact` 与立体声混响母带），直接传给 `StageSDK.mount({ ..., score })` 自动获得拖拽同步与 `renderAudioWav` 导出。',
          '- 写完初版立即运行 `node ' + pVars.TOOLS_DIR + '/stage-verify.mjs --stream-frames --beats` 做节拍抽帧核对并点亮胶片带；收口后运行 `node ' + pVars.TOOLS_DIR + '/stage-export.mjs --out ' + pVars.OUT_DIR + '/final.mp4` 输出高清 MP4 成片。',
        ].join('\n')
        var hints = buildEmpiricalSoftHints(phase, { symptomOnly: false })
        return hints ? (core + '\n\n' + hints) : core
      }
      if (phase === 'outline' || phase === 'script') {
        return [
          '### 叙事创意自由度',
          '- 先锚定人类观众看完能复述的唯一重点（`corePoint`）与唯一记忆名场面（`peakMoment`），让配角章节主动克制，为唯一高光让路。',
          '- 像商业广告导演一样构思唯一的视觉隐喻（Visual Motif），用光影反差、静默蓄势与连续变形讲故事，绝不写成平庸的 PPT 大纲。',
        ].join('\n')
      }
      var base = [
        '### 全栈连续时空创作授权',
        '- 可在单一连续时空世界中自由施展原生 **WebGL2 / GLSL 300 es**、**Canvas 2D 高密度物理粒子**、**SVG 连续形变**、**动力学巨型排印** 与 **Web Audio API 程序化音景**（本地亦备有零依赖 `./stage-sdk.js`）。',
        '- 只需暴露最小确定性接口 `window.__STAGE__ = { version: 2, title, duration, fps, width, height, acts, seek(t), play(), pause() }`。',
      ].join('\n')
      if (phase === 'pinpoint') {
        var symptomHints = buildEmpiricalSoftHints(phase, {
          symptomOnly: true,
          pinpointContext: o.pinpointContext || o.symptomText || '',
        })
        return symptomHints ? (base + '\n\n' + symptomHints) : base
      }
      return base
    }

    function buildClientRagBlock(packSnapshot, styleId, enabled) {
      if (enabled === false || !packSnapshot) return ''
      var patterns = Array.isArray(packSnapshot.patterns) ? packSnapshot.patterns : []
      var films = Array.isArray(packSnapshot.films) ? packSnapshot.films : []
      if (patterns.length === 0 && films.length === 0) return ''
      var lines = ['### 镜头灵感调料包（可选参考，自由吸收美学精髓，切勿机械照搬）']
      patterns.slice(0, 3).forEach(function (p) {
        var tip = String(p.whenToUse || p.name || p.id || '').replace(/\s+/g, ' ').trim().slice(0, 80)
        lines.push('- **' + (p.name || p.id) + '**：' + tip)
      })
      if (films.length > 0 && Array.isArray(films[0].learnings) && films[0].learnings.length > 0) {
        lines.push('- **佳片节奏参考**：' + String(films[0].learnings[0]).slice(0, 80))
      }
      return lines.join('\n')
    }

    function renderTemplate(tpl, vars) {
      return String(tpl || '').replace(/\{\{(\w+)\}\}/g, function (_, k) {
        return vars && vars[k] !== undefined ? String(vars[k]) : ''
      })
    }

    function formatStyleGuide(proj) {
      var p = proj || {}
      var snap = (p.styleSnapshot && typeof p.styleSnapshot === 'object' && !Array.isArray(p.styleSnapshot)) ? p.styleSnapshot : null
      var card = styleCardById(p.styleId)
      var pVars = resolveProjectPathVars(p)
      var styleSrc = (p.fieldSources && p.fieldSources.style) || 'default'
      var anchorRuleNote = styleSrc === 'user'
        ? '以下由用户亲自选定，必须在成片中兑现并在 FIDELITY.md 核对'
        : '以下为样品/默认带入，可按叙事微调并简明告知用户'

      if (p.styleId === 'custom_dna') {
        var customAnchor = []
        if (p.customTone) customAnchor.push('自定义感觉：' + p.customTone)
        if (p.customColor) customAnchor.push('偏好主色：' + p.customColor)
        if (snap && Array.isArray(snap.palette) && snap.palette.length >= 2) {
          customAnchor.push('参考色盘：' + snap.palette.join(' / '))
        }
        var customLines = [
          '风格方向（参考方向，非逐字数值验收标准）：' + card.title,
          '【身份锚点】（' + anchorRuleNote + '）：',
          '- ' + (customAnchor.length > 0 ? customAnchor.join('；') : '以用户描述与参考图氛围为准'),
        ]
        if (snap && snap.motionPhysicsHint) {
          customLines.push('- 运动性格：' + snap.motionPhysicsHint)
        }
        customLines.push('【可选执行建议（可自由取舍，无需死磕具体参数）】：')
        customLines.push('- 参考本项目目录 `' + pVars.REFS_DIR + '/` 中用户放入的参考图氛围')
        return customLines.join('\n')
      }

      var src = (snap && typeof snap.title === 'string' && snap.title.trim().length > 0) ? snap : card
      var pal = (Array.isArray(src.palette) && src.palette.length >= 2) ? src.palette : card.palette
      var bgTone = isLightClientHex(pal[0]) ? '亮场基调' : '暗场基调'
      var mainAccent = pal[2] || pal[1] || pal[0]
      var header = '风格方向（参考方向，非逐字数值验收标准）：' + src.title + '（' + (src.vibe || card.vibe) + (src.motionTag ? (' · 动效标签：' + src.motionTag) : '') + '）'
      var lines = [
        header,
        '【身份锚点】（' + anchorRuleNote + '）：',
        '- 专属 5 色色盘与亮暗基调：' + pal.join(' / ') + '（主色：' + mainAccent + '；' + bgTone + '）',
      ]
      if (src.visualWorldHint || card.visualWorldHint) {
        lines.push('- 空间材质与光影：' + (src.visualWorldHint || card.visualWorldHint))
      }
      if (src.motionPhysicsHint || card.motionPhysicsHint) {
        lines.push('- 运动性格：' + (src.motionPhysicsHint || card.motionPhysicsHint))
      }
      lines.push('【可选执行建议（可自由取舍，无需死磕具体参数）】：')
      if (src.cameraTransitionHint || card.cameraTransitionHint) {
        lines.push('- 镜头与转场语法：' + (src.cameraTransitionHint || card.cameraTransitionHint))
      }
      if (src.typographyHint || card.typographyHint) {
        lines.push('- 动态排印字卡：' + (src.typographyHint || card.typographyHint))
      }
      if (src.soundHint || card.soundHint) {
        lines.push('- 程序化音景建议：' + (src.soundHint || card.soundHint))
      }
      return lines.join('\n')
    }

    function buildFieldSourcesBlock(proj) {
      var p = proj || {}
      var fs = (p.fieldSources && typeof p.fieldSources === 'object') ? p.fieldSources : {}
      var userItems = []
      var sampleItems = []
      var feel = durationFeelById(p.durationFeel)
      var seedMinSec = Number(p.sampleRef && p.sampleRef.minSeconds || 0)

      var styleLabel = (p.styleSnapshot && p.styleSnapshot.title) || styleCardById(p.styleId).title || p.styleId
      var aspectLabel = aspectPresetById(p.aspectRatio).label
      var durationLabel = (feel && feel.seconds > 0) ? ('固定约 ' + feel.seconds + ' 秒') : '随故事自然呼吸'

      if (fs.rawInput === 'user') userItems.push('核心需求/文案')
      else if (fs.rawInput === 'sample') sampleItems.push('脑洞种子题材与参考节拍（大纲阶段可重构精简）')

      if (fs.style === 'user') userItems.push('画风方向「' + styleLabel + '」（色盘主色/亮暗/材质/运动性格）')
      else if (fs.style === 'sample') sampleItems.push('建议画风「' + styleLabel + '」')

      if (fs.aspectRatio === 'user') userItems.push('画面比例 ' + aspectLabel)
      else if (fs.aspectRatio === 'sample') sampleItems.push('建议画面比例 ' + aspectLabel)

      if (fs.durationFeel === 'user') userItems.push('目标片长 ' + durationLabel)
      else if (fs.durationFeel === 'sample') sampleItems.push('建议片长 ' + durationLabel)

      if (feel && feel.seconds > 0 && seedMinSec > feel.seconds) {
        sampleItems.push('节奏提示：这个点子在 ' + feel.seconds + ' 秒内较赶，可只拍透第一段核心转折')
      }

      var lines = []
      if (userItems.length > 0 || sampleItems.length > 0) {
        lines.push('### 决策来源契约')
        if (userItems.length > 0) {
          lines.push('- 以下为用户亲自确定的硬约束（必须严格遵守，不可擅改）：' + userItems.join('、'))
        }
        if (sampleItems.length > 0) {
          lines.push('- 以下为样品自动带入的软默认（可根据叙事与可兑现性调整，调整时简明告知用户）：' + sampleItems.join('、'))
        }
      }
      return lines.join('\n')
    }

    var RISK_GUIDANCE_MAP = {
      organic_hero: '`organic_hero`（有机生物/人物主角）：需说明如何以高辨识特征剪影确保缩略图一眼认出，避免碎块几何拼接失真',
      dense_beats: '`dense_beats`（节拍密度或时长承载偏紧）：需说明如何精简合并次要节拍或聚焦第一段核心转折，保证每幕留足可读时间',
      realistic_material: '`realistic_material`（透明/折射/流体等写实材质）：需说明如何用清晰边缘高光分层表现层次，或主动建议改写为更易兑现的风格化材质',
    }

    function buildRiskBudgetBlock(proj) {
      var p = proj || {}
      var pVars = resolveProjectPathVars(p)
      var risks = normalizeRisks(p.risks)
      var feel = durationFeelById(p.durationFeel)
      var seedMinSec = Number(p.sampleRef && p.sampleRef.minSeconds || 0)
      if (feel && feel.seconds > 0 && seedMinSec > feel.seconds && risks.indexOf('dense_beats') < 0) {
        risks.push('dense_beats')
      }
      if (risks.length === 0) return ''
      var lines = [
        '## 风险点名处理（必须写入 `' + pVars.OUT_DIR + '/BUDGET.md` 顶部）',
        '动手写代码前，必须在 `' + pVars.OUT_DIR + '/BUDGET.md` 顶部逐项点名处理以下上游识别的可兑现性风险（非禁令，只要求提前想清方案或主动建议改写）：',
      ]
      for (var i = 0; i < risks.length; i += 1) {
        var rk = risks[i]
        lines.push('- ' + (RISK_GUIDANCE_MAP[rk] || ('`' + rk + '`：请在预算中写明具体兑现方案或降级方案')))
      }
      if (hasContent(p.feasibilityNote)) {
        lines.push('- **种子难点备注**：' + p.feasibilityNote)
      }
      return lines.join('\n')
    }

    function formatCanvasSpec(proj) {
      var ap = aspectPresetById(proj.aspectRatio)
      var fps = Number(proj.fps) === 30 ? 30 : 60
      return ap.width + '×' + ap.height + '（' + ap.label + '）/ ' + fps + 'fps'
    }

    function formatDurationGuide(proj) {
      var feel = durationFeelById(proj.durationFeel)
      if (!feel || feel.seconds <= 0) {
        return '随故事叙事自然呼吸（由脚本每幕内容自然决定总片长，不强行凑秒或硬压）'
      }
      return '目标约 ' + feel.seconds + ' 秒（' + feel.label + '）'
    }

    function formatSoundSpec(proj) {
      var p = proj || {}
      var pVars = resolveProjectPathVars(p)
      if (p.soundEnabled === false) {
        return [
          '## 声音规格（已关闭）',
          '- 用户已关闭本片「程序化轻音效」：请保持为**纯视觉静音短片**，无需合成 Web Audio 或生成 `' + pVars.OUT_DIR + '/audio.wav`。',
        ].join('\n')
      }
      return [
        '## 音画同源声音规格（已开启）',
        '1. **音画同源时间表（严禁各写各的时间魔法数）**：所有碰撞、蓄力、字卡显现、转场穿镜和高潮爆发的时间常数（或从运动方程预扫描出的精确交点数组）必须定义为**唯一共享常量或共享模块（如 `' + pVars.STAGE_DIR + '/score.js`）**，同时驱动视觉渲染与声音事件，并根据物体在画幅中的左右位置映射立体声声像（如 `pan = (x / width) * 1.4 - 0.7`）。',
        '2. **双端同源发声（预览与 MP4 一致）**：',
        '   - **方式 A（推荐，零依赖开箱即用）**：引入 `<script src="./stage-sdk.js"></script>`，使用 `StageSDK.createScore({ duration, bpm, seed })`（自带 `StageSDK.music` 调式/和弦、`pad / pluck / glass / kick / riser / whoosh / tick / vacuum / impact` 与立体声混响母带），传入 `StageSDK.mount({ ..., score })` 自动获得浏览器 `AudioBuffer` 拖拽采样级同步与 `window.__STAGE__.renderAudioWav` 导出。',
        '   - **方式 B（完全自由定制）**：自写同源 PCM 合成脚本直接输出 48kHz 16-bit 立体声 `' + pVars.OUT_DIR + '/audio.wav` 并灌入浏览器 `AudioBuffer`（严禁只写简单裸正弦波而不生成 `audio.wav`）。',
        '3. **编曲品味软提示（非强制，按画风选用）**：可利用「蓄力扫频拉升（Riser）-> 高潮前短暂抽真空留白（Vacuum）-> 低频着陆释放（Impact）」放大视觉张力；在 `' + pVars.OUT_DIR + '/BUDGET.md` 与 `' + pVars.OUT_DIR + '/FIDELITY.md` 中对有明确声画卡点承诺的幕次一并记录音轨核验状态，检查 `' + pVars.OUT_DIR + '/verify-report.json` 中的 `audioAudit` 确保非静音、无削波爆音且时长与画幅匹配。',
      ].join('\n')
    }

    function composeStagePrompt(kind, proj, opts) {
      var o = opts || {}
      var templates = (typeof __DCA_PROMPTS__ !== 'undefined' && __DCA_PROMPTS__) ? __DCA_PROMPTS__ : {}
      var modelInfo = o.modelInfo || null
      var ragBlock = buildClientRagBlock(o.packSnapshot, proj.styleId, proj.ragEnabled)
      var pVars = resolveProjectPathVars(proj)
      var vars = {
        BRIEF: o.brief || proj.rawInput || '',
        STYLE_GUIDE: formatStyleGuide(proj),
        CANVAS_SPEC: formatCanvasSpec(proj),
        DURATION_GUIDE: formatDurationGuide(proj),
        SOUND_SPEC: formatSoundSpec(proj),
        FIELD_SOURCES_BLOCK: buildFieldSourcesBlock(proj),
        RISK_BUDGET_BLOCK: (kind === 'stage' || kind === 'direct') ? buildRiskBudgetBlock(proj) : '',
        PROJECT_REL_DIR: pVars.PROJECT_REL_DIR,
        STAGE_DIR: pVars.STAGE_DIR,
        OUT_DIR: pVars.OUT_DIR,
        TOOLS_DIR: pVars.TOOLS_DIR,
        REFS_DIR: pVars.REFS_DIR,
        OUTLINE_JSON: JSON.stringify(o.outline || proj.outline || {}, null, 2),
        SCRIPT_JSON: JSON.stringify(o.script || proj.script || {}, null, 2),
        MODEL_GUIDANCE: buildSilentGuidanceBlock(modelInfo, kind, proj, { pinpointContext: o.pinpointContext || '' }),
        INSPIRATION_RAG: ragBlock,
        TIMECODE: o.timecode !== undefined ? Number(o.timecode).toFixed(1) : '0.0',
        PINPOINT_CONTEXT: o.pinpointContext || '',
      }

      var map = {
        outline: templates.ideateOutline || '请将灵感拆解为 `{{STAGE_DIR}}/OUTLINE.json`：\n{{BRIEF}}',
        script: templates.outlineToScript || '请根据以下大纲生成 `{{STAGE_DIR}}/SCRIPT.json`：\n{{OUTLINE_JSON}}',
        stage: templates.scriptToStage || '请根据以下脚本打造 `{{STAGE_DIR}}/index.html`：\n{{SCRIPT_JSON}}',
        direct: templates.fastTrackDirect || '请一气呵成产出 `{{STAGE_DIR}}/OUTLINE.json`、`{{STAGE_DIR}}/SCRIPT.json`、`{{STAGE_DIR}}/index.html`：\n{{BRIEF}}',
        pinpoint: templates.pinpointRevision || '请针对以下定帧批注做局部手术式修改：\n{{PINPOINT_CONTEXT}}',
      }
      return renderTemplate(map[kind] || map.outline, vars)
    }

    // --- module: src/client/store.js ---
    // ==========================================================================
    // store.js · 轻量响应式 Store、独立启动草稿箱、项目隔离路径与步骤渐进解锁门禁
    // ==========================================================================

    function hasContent(v) {
      return typeof v === 'string' && v.trim().length > 0
    }

    function safeText(v, fallback) {
      if (typeof v === 'string') return v
      if (typeof v === 'number' && isFinite(v)) return String(v)
      return fallback !== undefined ? String(fallback) : ''
    }

    function normalizeAltAngles(raw) {
      var arr = Array.isArray(raw) ? raw : []
      var out = []
      for (var i = 0; i < arr.length && out.length < 2; i += 1) {
        var it = arr[i]
        if (typeof it === 'string') {
          var aStr = it.trim()
          if (!aStr) continue
          out.push({ id: 'angle-' + (out.length + 1), label: aStr.slice(0, 10), angle: aStr })
          continue
        }
        if (!it || typeof it !== 'object' || Array.isArray(it)) continue
        var label = safeText(it.label, '').trim()
        var angle = safeText(it.angle, '').trim()
        if (!label && !angle) continue
        out.push({
          id: safeText(it.id, '').trim() || ('angle-' + (out.length + 1)),
          label: label || angle.slice(0, 10),
          angle: angle || label,
        })
      }
      return out
    }

    function enforceSingleClimaxChapters(chapters) {
      if (!Array.isArray(chapters) || chapters.length === 0) return []
      var marked = []
      for (var i = 0; i < chapters.length; i += 1) {
        if (chapters[i] && chapters[i].isClimax === true) marked.push(i)
      }
      var climaxIdx = 0
      if (marked.length === 1) {
        climaxIdx = marked[0]
      } else if (marked.length > 1) {
        climaxIdx = marked[0]
        var bestMW = Number(chapters[climaxIdx] && chapters[climaxIdx].weight)
        if (!isFinite(bestMW)) bestMW = 1
        for (var k = 1; k < marked.length; k += 1) {
          var mIdx = marked[k]
          var mw = Number(chapters[mIdx] && chapters[mIdx].weight)
          if (!isFinite(mw)) mw = 1
          if (mw >= bestMW) { bestMW = mw; climaxIdx = mIdx }
        }
      } else {
        var firstW = Number(chapters[0] && chapters[0].weight)
        if (!isFinite(firstW)) firstW = 1
        var allEqual = true
        for (var j = 1; j < chapters.length; j += 1) {
          var cw = Number(chapters[j] && chapters[j].weight)
          if (!isFinite(cw)) cw = 1
          if (cw !== firstW) { allEqual = false; break }
        }
        if (allEqual) {
          climaxIdx = chapters.length >= 3 ? (chapters.length - 2) : (chapters.length === 2 ? 1 : 0)
        } else {
          var bestW = firstW
          climaxIdx = 0
          for (var n = 1; n < chapters.length; n += 1) {
            var nw = Number(chapters[n] && chapters[n].weight)
            if (!isFinite(nw)) nw = 1
            if (nw >= bestW) { bestW = nw; climaxIdx = n }
          }
        }
      }
      return chapters.map(function (ch, idx) {
        var isClimax = idx === climaxIdx
        var rawRole = safeText(ch && ch.role, '').trim()
        return Object.assign({}, ch, {
          role: isClimax ? (rawRole || '全片名场面') : rawRole,
          isClimax: isClimax,
        })
      })
    }

    function enforceSingleClimaxScenes(scenes) {
      if (!Array.isArray(scenes) || scenes.length === 0) return []
      var marked = []
      for (var i = 0; i < scenes.length; i += 1) {
        if (scenes[i] && scenes[i].isClimax === true) marked.push(i)
      }
      var climaxIdx = 0
      if (marked.length === 1) {
        climaxIdx = marked[0]
      } else if (marked.length > 1) {
        climaxIdx = marked[0]
        var bestMS = Number(scenes[climaxIdx] && scenes[climaxIdx].estSeconds)
        if (!isFinite(bestMS)) bestMS = 0
        for (var k = 1; k < marked.length; k += 1) {
          var mIdx = marked[k]
          var ms = Number(scenes[mIdx] && scenes[mIdx].estSeconds)
          if (!isFinite(ms)) ms = 0
          if (ms >= bestMS) { bestMS = ms; climaxIdx = mIdx }
        }
      } else {
        var roleHit = -1
        for (var r = 0; r < scenes.length; r += 1) {
          if (/高潮|名场面|climax|peak|爆发/i.test(safeText(scenes[r] && scenes[r].role, '').trim())) {
            roleHit = r
            break
          }
        }
        if (roleHit >= 0) {
          climaxIdx = roleHit
        } else {
          climaxIdx = scenes.length >= 3 ? (scenes.length - 2) : (scenes.length === 2 ? 1 : 0)
        }
      }
      return scenes.map(function (sc, idx) {
        return Object.assign({}, sc, {
          isClimax: idx === climaxIdx,
        })
      })
    }

    function sanitizeOutlineObj(raw, styleId) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      var presetPal = styleCardById(styleId).palette
      var rawPal = Array.isArray(raw.palette) ? raw.palette : []
      var palette = []
      for (var pi = 0; pi < rawPal.length; pi += 1) {
        if (typeof rawPal[pi] === 'string' && rawPal[pi].trim()) palette.push(rawPal[pi].trim())
      }
      if (palette.length < 2) palette = presetPal.slice()
      var rawChapters = Array.isArray(raw.chapters) ? raw.chapters : []
      var chapters = []
      for (var ci = 0; ci < rawChapters.length; ci += 1) {
        var ch = rawChapters[ci]
        if (!ch || typeof ch !== 'object' || Array.isArray(ch)) continue
        var w = Number(ch.weight)
        chapters.push(Object.assign({}, ch, {
          id: safeText(ch.id, 'ch-' + (chapters.length + 1)) || ('ch-' + (chapters.length + 1)),
          title: safeText(ch.title, ''),
          mood: safeText(ch.mood, ''),
          role: safeText(ch.role, '').trim(),
          isClimax: ch.isClimax === true,
          summary: safeText(ch.summary, ''),
          weight: (isFinite(w) && w > 0) ? w : 1,
        }))
      }
      return Object.assign({}, raw, {
        title: safeText(raw.title, ''),
        hook: safeText(raw.hook, ''),
        corePoint: safeText(raw.corePoint, '').trim(),
        peakMoment: safeText(raw.peakMoment, '').trim(),
        visualMotif: safeText(raw.visualMotif, ''),
        palette: palette,
        altAngles: normalizeAltAngles(raw.altAngles),
        chapters: chapters.length > 0 ? enforceSingleClimaxChapters(chapters) : [],
      })
    }

    function normalizeCaptionTiming(rawTiming, onScreenText) {
      if (!onScreenText || !String(onScreenText).trim()) return 'none'
      if (rawTiming === 'after_settle' || rawTiming === 'lead_in' || rawTiming === 'hold_end') return rawTiming
      return 'after_settle'
    }

    function computeRequiredReadSeconds(onScreenText) {
      var charCount = String(onScreenText || '').replace(/\s+/g, '').length
      if (charCount === 0) return 0
      return Number((0.2 * charCount + 0.5).toFixed(2))
    }

    function normalizeHoldSeconds(rawHold, estSeconds) {
      var h = Number(rawHold)
      if (!isFinite(h) || h <= 0) return 0
      var est = Number(estSeconds)
      var cap = (isFinite(est) && est > 0) ? Math.min(15, est) : 15
      return Number(Math.min(cap, h).toFixed(1))
    }

    function sanitizeScriptObj(raw, styleId, projectMeta) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      var preset = styleCardById(safeText(raw.styleId, '') || styleId)
      var rawScenes = Array.isArray(raw.scenes) ? raw.scenes : []
      var scenes = []
      for (var si = 0; si < rawScenes.length; si += 1) {
        var sc = rawScenes[si]
        if (!sc || typeof sc !== 'object' || Array.isArray(sc)) continue
        var sec = Number(sc.estSeconds)
        var estSec = (isFinite(sec) && sec > 0) ? sec : 4
        var onText = safeText(sc.onScreenText, '')
        var nextScene = Object.assign({}, sc, {
          id: safeText(sc.id, 'sc-' + (scenes.length + 1)) || ('sc-' + (scenes.length + 1)),
          chapterTitle: safeText(sc.chapterTitle, ''),
          role: safeText(sc.role, '').trim(),
          isClimax: sc.isClimax === true,
          estSeconds: estSec,
          stateChange: safeText(sc.stateChange, '').trim(),
          visualAction: safeText(sc.visualAction, ''),
          onScreenText: onText,
          captionTiming: normalizeCaptionTiming(sc.captionTiming, onText),
          holdSeconds: normalizeHoldSeconds(sc.holdSeconds, estSec),
          contrastSetup: safeText(sc.contrastSetup, '').trim(),
          cameraMove: safeText(sc.cameraMove, ''),
          transitionToNext: safeText(sc.transitionToNext, ''),
        })
        if (sc.soundCue !== undefined && sc.soundCue !== null) {
          nextScene.soundCue = safeText(sc.soundCue, '')
        }
        scenes.push(nextScene)
      }
      var outlineFallback = (projectMeta && typeof projectMeta === 'object' && projectMeta.outline && typeof projectMeta.outline === 'object')
        ? projectMeta.outline
        : null
      var td = Number(raw.totalDuration)
      var out = Object.assign({}, raw, {
        title: safeText(raw.title, ''),
        corePoint: safeText(raw.corePoint, '').trim() || safeText(outlineFallback && outlineFallback.corePoint, '').trim(),
        peakMoment: safeText(raw.peakMoment, '').trim() || safeText(outlineFallback && outlineFallback.peakMoment, '').trim(),
        totalDuration: (isFinite(td) && td >= 0) ? td : 0,
        styleId: safeText(raw.styleId, preset.id) || preset.id,
        visualWorld: safeText(raw.visualWorld, ''),
        soundscape: safeText(raw.soundscape, ''),
        scenes: scenes.length > 0 ? enforceSingleClimaxScenes(scenes) : [],
      })
      if (projectMeta && typeof projectMeta === 'object') {
        var pmStyle = safeText(projectMeta.styleId, '').trim()
        if (pmStyle) out.styleId = pmStyle
        var pmDurMode = projectMeta.durationMode
        if (!pmDurMode && projectMeta.durationFeel !== undefined) {
          pmDurMode = (projectMeta.durationFeel === 'natural') ? 'natural' : 'fixed'
        }
        if (pmDurMode === 'fixed' || pmDurMode === 'natural') out.durationMode = pmDurMode
        var pmTargetDur = Number(projectMeta.targetDuration)
        if (!(isFinite(pmTargetDur) && pmTargetDur > 0) && projectMeta.durationFeel && projectMeta.durationFeel !== 'natural') {
          pmTargetDur = Number(durationFeelById(projectMeta.durationFeel).seconds || 0)
        }
        if (out.durationMode === 'fixed' && isFinite(pmTargetDur) && pmTargetDur > 0) {
          out.totalDuration = Number(pmTargetDur.toFixed(1))
        }
        if (Object.prototype.hasOwnProperty.call(out, 'aspectRatio') && hasContent(projectMeta.aspectRatio)) {
          out.aspectRatio = projectMeta.aspectRatio
        }
        if (Object.prototype.hasOwnProperty.call(out, 'fps') && Number(projectMeta.fps) > 0) {
          out.fps = Number(projectMeta.fps) === 30 ? 30 : 60
        }
      }
      return out
    }

    function normalizeFieldSources(raw) {
      var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {}
      function pick(v) {
        return (v === 'user' || v === 'sample' || v === 'default') ? v : 'default'
      }
      return {
        rawInput: pick(src.rawInput),
        style: pick(src.style),
        aspectRatio: pick(src.aspectRatio),
        durationFeel: pick(src.durationFeel),
      }
    }

    function normalizeSampleRef(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      var out = {
        sparkId: safeText(raw.sparkId, '').trim(),
        motifId: safeText(raw.motifId, '').trim(),
        heroType: safeText(raw.heroType, '').trim(),
        mechanismId: safeText(raw.mechanismId, '').trim(),
        paletteId: safeText(raw.paletteId, '').trim(),
        vibeId: safeText(raw.vibeId, '').trim(),
        source: safeText(raw.source, '').trim(),
        vibeSource: safeText(raw.vibeSource, '').trim(),
        modelLabel: safeText(raw.modelLabel, '').trim(),
        minSeconds: Math.max(0, Math.round(Number(raw.minSeconds) || 0)),
        edited: raw.edited === true,
      }
      if (!out.sparkId && !out.motifId && !out.vibeId && !out.mechanismId && !out.heroType) return null
      return out
    }

    function normalizeRisks(raw) {
      if (!Array.isArray(raw)) return []
      var seen = {}
      var out = []
      for (var i = 0; i < raw.length; i += 1) {
        var r = safeText(raw[i], '').trim()
        if (!r || seen[r]) continue
        seen[r] = true
        out.push(r)
      }
      return out
    }

    function createStore(initial) {
      var state = initial
      var listeners = []
      function get() { return state }
      function set(patch) {
        var next = typeof patch === 'function' ? patch(state) : patch
        if (next === undefined || next === null) return
        state = next
        var snap = listeners.slice()
        for (var i = 0; i < snap.length; i += 1) {
          try { snap[i](state) } catch (e) { /* noop */ }
        }
      }
      function subscribe(fn) {
        if (typeof fn !== 'function') return function () {}
        listeners.push(fn)
        return function () {
          var idx = listeners.indexOf(fn)
          if (idx >= 0) listeners.splice(idx, 1)
        }
      }
      return { get: get, set: set, subscribe: subscribe }
    }

    function safeStorage() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
      } catch (e) { /* noop */ }
      return null
    }

    var _projectIdSeq = 0

    function generateProjectId() {
      _projectIdSeq += 1
      var d = new Date()
      var y = d.getFullYear()
      var m = String(d.getMonth() + 1).padStart(2, '0')
      var day = String(d.getDate()).padStart(2, '0')
      var rand = Math.random().toString(36).slice(2, 6)
      return 'film-' + y + m + day + '-' + Date.now().toString(36) + '-' + _projectIdSeq + rand
    }

    function joinProjectPath(workspacePath, projectRelDir) {
      var base = String(workspacePath || '').trim().replace(/[\\/]+$/, '')
      var rel = String(projectRelDir || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
      if (!base) return ''
      if (!rel || rel === '.') return base
      var useBackslash = base.indexOf('\\') >= 0 && base.indexOf('/') < 0
      return base + (useBackslash ? '\\' + rel.replace(/\//g, '\\') : '/' + rel)
    }

    function resolveWidthTier(widthPx) {
      var w = Number(widthPx)
      if (!isFinite(w) || w <= 0) return 'wide'
      if (w < 500) return 'narrow'
      if (w < 660) return 'compact'
      if (w < 860) return 'medium'
      return 'wide'
    }

    function normalizePathKey(p) {
      return String(p || '').trim().replace(/\\/g, '/').replace(/\/+$/, '')
    }

    function deriveDistinctTitleFromInput(rawInput, importedFileName, fallback) {
      var raw = String(rawInput || '').trim()
      if (raw) {
        var bookMatch = raw.match(/《([^》\n]{1,36})》/)
        if (bookMatch && bookMatch[1] && bookMatch[1].trim()) {
          return bookMatch[1].trim().slice(0, 32)
        }
        if (raw.charAt(0) === '{') {
          try {
            var parsed = JSON.parse(raw)
            if (parsed && typeof parsed.title === 'string' && parsed.title.trim() && parsed.title.trim() !== '未命名灵感短片') {
              return parsed.title.trim().slice(0, 32)
            }
          } catch (e) { /* ignore non-JSON */ }
        }
        var lines = raw.split(/\r?\n/)
        for (var i = 0; i < lines.length; i += 1) {
          var ln = lines[i].trim()
          if (!ln) continue
          if (ln.charAt(0) === '#') {
            var heading = ln.replace(/^#+\s*/, '').replace(/[《》【】\[\]]/g, '').trim()
            if (heading.length >= 2) return heading.slice(0, 30)
          }
        }
        for (var j = 0; j < lines.length; j += 1) {
          var first = lines[j].trim()
          if (!first) continue
          var stripped = first
            .replace(/^(?:请帮我|帮我|我想|请|做一个关于|做一部关于|拍一个关于|拍一部关于|做一个|做一部|拍一个|拍一部)\s*/, '')
            .replace(/^[把将]\s*/, '')
          var clause = stripped.split(/[，。；！？,.;!?]/)[0].trim().replace(/[“”"'《》【】]/g, '')
          if (clause.length >= 2) return clause.slice(0, 26)
          var rawClause = first.split(/[，。；！？,.;!?]/)[0].trim()
          if (rawClause.length >= 2) return rawClause.slice(0, 26)
        }
      }
      if (hasContent(importedFileName)) {
        var base = String(importedFileName).trim().replace(/\.[^.\/\\]+$/, '').trim()
        if (base) return base.slice(0, 28)
      }
      return fallback || '未命名灵感短片'
    }

    function projectDirOf(proj) {
      if (!proj || typeof proj !== 'object') return ''
      if (proj.legacyRootBound === true && !hasContent(proj.projectRelDir)) {
        return String(proj.workspacePath || proj.projectDir || '').trim()
      }
      var rel = hasContent(proj.projectRelDir)
        ? String(proj.projectRelDir).trim()
        : (hasContent(proj.id) ? ('projects/' + String(proj.id).trim()) : '')
      if (hasContent(proj.workspacePath) && hasContent(rel)) {
        return joinProjectPath(proj.workspacePath, rel)
      }
      if (hasContent(proj.projectDir) && normalizePathKey(proj.projectDir).indexOf('/projects/') >= 0) {
        return String(proj.projectDir).trim()
      }
      return ''
    }

    function emptyModelCatalog() {
      return {
        status: 'idle', // 'idle' | 'loading' | 'ready' | 'unavailable' | 'error'
        defaultSelection: null,
        groups: [],
        failures: [],
        error: '',
      }
    }

    function emptySparkState() {
      return {
        open: false,
        loading: false,
        category: 'random',
        source: '', // 'llm' | 'procedural' | ''
        modelLabel: '',
        items: [],
        activeSparkId: '',
        recentTitles: [],
        recentMotifIds: [],
        recentMechanismIds: [],
        recentHeroes: [],
        error: '',
      }
    }

    function normalizeStyleSnapshot(raw, fallbackStyleId) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      var rawId = safeText(raw.id, '').trim()
      var baseCandidate = safeText(raw.baseStyleId, '').trim()
      var fallbackCard = styleCardById(baseCandidate || fallbackStyleId || rawId)
      var id = rawId || fallbackCard.id
      var title = safeText(raw.title, '').trim() || fallbackCard.title
      var rawPal = Array.isArray(raw.palette) ? raw.palette : []
      var palette = []
      for (var i = 0; i < 5; i += 1) {
        var cand = typeof rawPal[i] === 'string' ? rawPal[i].trim() : ''
        if (/^#[0-9a-fA-F]{6}$/.test(cand)) {
          palette.push(cand.toUpperCase())
        } else if (/^#[0-9a-fA-F]{3}$/.test(cand)) {
          palette.push(('#' + cand[1] + cand[1] + cand[2] + cand[2] + cand[3] + cand[3]).toUpperCase())
        } else {
          palette.push((fallbackCard.palette && fallbackCard.palette[i]) || '#38BDF8')
        }
      }
      var cat = safeText(raw.category, '').trim()
      var validCats = ['tech', 'kinetic', 'analog', 'geo', 'art']
      if (validCats.indexOf(cat) < 0) cat = fallbackCard.category || 'tech'
      var arch = safeText(raw.motionArchetype, '').trim()
      if (VIBE_MOTION_ARCHETYPES.indexOf(arch) < 0) arch = fallbackCard.motionArchetype || 'bento_spring'
      var validBases = ['apple_spatial', 'precision_geek', 'kinetic_editorial', 'concept_morph', 'shader_cinema', 'custom_dna']
      var baseStyleId = validBases.indexOf(baseCandidate) >= 0 ? baseCandidate : fallbackCard.id

      return {
        id: id,
        baseStyleId: baseStyleId,
        category: cat,
        title: title,
        vibe: safeText(raw.vibe, '').trim() || fallbackCard.vibe,
        motionTag: safeText(raw.motionTag, '').trim() || fallbackCard.motionTag || '弹性缓动',
        motionArchetype: arch,
        palette: palette,
        visualWorldHint: safeText(raw.visualWorldHint, '').trim() || fallbackCard.visualWorldHint || '',
        motionPhysicsHint: safeText(raw.motionPhysicsHint, '').trim() || fallbackCard.motionPhysicsHint || '',
        cameraTransitionHint: safeText(raw.cameraTransitionHint, '').trim() || fallbackCard.cameraTransitionHint || '',
        typographyHint: safeText(raw.typographyHint, '').trim() || fallbackCard.typographyHint || '',
        soundHint: safeText(raw.soundHint, '').trim() || fallbackCard.soundHint || '',
      }
    }

    function fnvHex8(text) {
      var s = String(text === undefined ? '' : text)
      var h = 2166136261 >>> 0
      for (var i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
      }
      return (h >>> 0).toString(16).padStart(8, '0')
    }

    function computeStyleFingerprint(styleObj) {
      var raw = (styleObj && typeof styleObj === 'object' && styleObj.snapshot && typeof styleObj.snapshot === 'object')
        ? styleObj.snapshot
        : styleObj
      if (!raw || typeof raw !== 'object') return ''
      var normTitle = safeText(raw.title, '').trim().toLowerCase().replace(/\s+/g, ' ')
      var pal = Array.isArray(raw.palette) ? raw.palette : []
      var pal5 = []
      for (var i = 0; i < 5; i += 1) {
        var hex = safeText(pal[i], '').trim().toUpperCase()
        if (/^#[0-9A-F]{3}$/.test(hex)) {
          hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
        }
        if (/^#[0-9A-F]{6}$/.test(hex)) pal5.push(hex)
      }
      var arch = safeText(raw.motionArchetype, '').trim().toLowerCase()
      return normTitle + '|' + pal5.join(',') + '|' + arch
    }

    function normalizeFavoriteStyleEntry(raw, nowTs) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      var now = (typeof nowTs === 'number' && isFinite(nowTs) && nowTs > 0) ? Math.floor(nowTs) : Date.now()
      var innerSnap = (raw.snapshot && typeof raw.snapshot === 'object' && !Array.isArray(raw.snapshot))
        ? raw.snapshot
        : raw
      var snapshot = normalizeStyleSnapshot(innerSnap, innerSnap.baseStyleId || innerSnap.id)
      if (!snapshot) return null
      var fingerprint = computeStyleFingerprint(snapshot)
      var rawFavId = safeText(raw.favId, '').trim()
      var favId = rawFavId || ('fav-' + fnvHex8(fingerprint))
      var savedAtNum = Number(raw.savedAt)
      var lastUsedNum = Number(raw.lastUsedAt)
      var savedAt = (isFinite(savedAtNum) && savedAtNum > 0) ? Math.floor(savedAtNum) : now
      var lastUsedAt = (isFinite(lastUsedNum) && lastUsedNum > 0) ? Math.floor(lastUsedNum) : savedAt
      return {
        favId: favId,
        fingerprint: fingerprint,
        savedAt: savedAt,
        lastUsedAt: lastUsedAt,
        customNamed: raw.customNamed === true,
        snapshot: snapshot,
      }
    }

    function mergeFavoriteStyleLists(primaryList, secondaryList, maxCount) {
      var byKey = {}
      var fpToId = {}
      var order = []

      function ingest(rawItem) {
        var entry = normalizeFavoriteStyleEntry(rawItem)
        if (!entry) return
        var existingId = byKey[entry.favId]
          ? entry.favId
          : (fpToId[entry.fingerprint] || '')
        if (!existingId) {
          byKey[entry.favId] = entry
          fpToId[entry.fingerprint] = entry.favId
          order.push(entry.favId)
          return
        }
        var prev = byKey[existingId]
        var keepEntryTitle = (entry.customNamed && !prev.customNamed)
          ? true
          : ((prev.customNamed && !entry.customNamed) ? false : entry.lastUsedAt >= prev.lastUsedAt)
        var mergedSnap = Object.assign({}, prev.snapshot, entry.snapshot, {
          title: keepEntryTitle ? entry.snapshot.title : prev.snapshot.title,
        })
        var mergedFp = computeStyleFingerprint(mergedSnap)
        byKey[prev.favId] = {
          favId: prev.favId,
          fingerprint: mergedFp,
          savedAt: Math.min(prev.savedAt, entry.savedAt),
          lastUsedAt: Math.max(prev.lastUsedAt, entry.lastUsedAt),
          customNamed: prev.customNamed || entry.customNamed,
          snapshot: mergedSnap,
        }
        fpToId[entry.fingerprint] = prev.favId
        fpToId[mergedFp] = prev.favId
      }

      var pArr = Array.isArray(primaryList) ? primaryList : []
      var sArr = Array.isArray(secondaryList) ? secondaryList : []
      for (var i = 0; i < pArr.length; i += 1) ingest(pArr[i])
      for (var j = 0; j < sArr.length; j += 1) ingest(sArr[j])

      var limit = Math.max(1, Number(maxCount) || MAX_FAVORITE_STYLES)
      return order
        .map(function (id) { return byKey[id] })
        .filter(Boolean)
        .sort(function (a, b) {
          return Math.max(b.lastUsedAt, b.savedAt) - Math.max(a.lastUsedAt, a.savedAt)
        })
        .slice(0, limit)
    }

    function findFavoriteForStyle(favorites, styleObj) {
      var list = Array.isArray(favorites)
        ? favorites
        : ((favorites && Array.isArray(favorites.items)) ? favorites.items : [])
      if (list.length === 0 || !styleObj || typeof styleObj !== 'object') return null
      var raw = (styleObj.snapshot && typeof styleObj.snapshot === 'object') ? styleObj.snapshot : styleObj
      var favId = safeText(styleObj.favId, '').trim()
      var styleId = safeText(raw.id, '').trim()
      var fp = computeStyleFingerprint(raw)
      for (var i = 0; i < list.length; i += 1) {
        var it = list[i]
        if (!it || !it.snapshot) continue
        if (favId && it.favId === favId) return it
        if (styleId && styleId !== 'custom_dna' && it.snapshot.id === styleId) return it
        if (fp && it.fingerprint === fp) return it
      }
      return null
    }

    function hexToRgb(hex) {
      var clean = String(hex || '#60A5FA').trim().replace('#', '')
      if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 96, g: 165, b: 250 }
      return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16),
      }
    }

    function rgbToHsl(r, g, b) {
      var rn = r / 255
      var gn = g / 255
      var bn = b / 255
      var max = Math.max(rn, gn, bn)
      var min = Math.min(rn, gn, bn)
      var h = 0
      var s = 0
      var l = (max + min) / 2
      var d = max - min
      if (d !== 0) {
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
        if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
        else if (max === gn) h = ((bn - rn) / d + 2) / 6
        else h = ((rn - gn) / d + 4) / 6
      }
      return { h: h * 360, s: s, l: l }
    }

    function hslToHex(h, s, l) {
      var hue = ((h % 360) + 360) % 360
      var sat = Math.max(0, Math.min(1, s))
      var lig = Math.max(0, Math.min(1, l))
      var c = (1 - Math.abs(2 * lig - 1)) * sat
      var x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
      var m = lig - c / 2
      var r = 0
      var g = 0
      var b = 0
      if (hue < 60) { r = c; g = x }
      else if (hue < 120) { r = x; g = c }
      else if (hue < 180) { g = c; b = x }
      else if (hue < 240) { g = x; b = c }
      else if (hue < 300) { r = x; b = c }
      else { r = c; b = x }
      function toHex(v) {
        var n = Math.max(0, Math.min(255, Math.round((v + m) * 255)))
        return n.toString(16).padStart(2, '0').toUpperCase()
      }
      return '#' + toHex(r) + toHex(g) + toHex(b)
    }

    function buildCustomDnaPalette(primaryHex, customTone) {
      var rgb = hexToRgb(primaryHex)
      var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
      var toneStr = String(customTone || '')
      var isLight = /奶油|暖白|纸|浅|宣纸|亚麻|和纸|薄荷|晴空|素|白底|light|cream|paper|pastel|bright/i.test(toneStr)
      var primary = hslToHex(hsl.h, Math.max(0.45, hsl.s), Math.max(0.38, Math.min(0.66, hsl.l)))
      if (isLight) {
        var bgL = hslToHex(hsl.h + 18, 0.24, 0.96)
        var midL = hslToHex(hsl.h + 8, 0.16, 0.20)
        var accentL = hslToHex(hsl.h + 150, 0.62, 0.48)
        var inkL = hslToHex(hsl.h - 10, 0.22, 0.12)
        return [bgL, midL, primary, accentL, inkL]
      }
      var bgD = hslToHex(hsl.h - 12, 0.26, 0.08)
      var midD = hslToHex(hsl.h - 8, 0.24, 0.17)
      var accentD = hslToHex(hsl.h + 48, 0.72, 0.64)
      var textD = hslToHex(hsl.h + 10, 0.20, 0.94)
      return [bgD, midD, primary, accentD, textD]
    }

    function buildCustomDnaSnapshot(draft, customTitleOptional) {
      var d = draft && typeof draft === 'object' ? draft : {}
      var tone = safeText(d.customTone, '').trim()
      var color = safeText(d.customColor, '#60A5FA').trim() || '#60A5FA'
      var palette = buildCustomDnaPalette(color, tone)
      var explicitTitle = safeText(customTitleOptional, '').trim()
      var condensed = tone
        ? tone.split(/[、，,。；;\/\s·]+/).filter(Boolean).slice(0, 2).join(' · ').slice(0, 14)
        : ''
      var title = explicitTitle || condensed || '自定义专属画风'

      var arch = 'ink_kintsugi'
      var category = 'art'
      var motionTag = '自由定制'
      if (/胶片|复古|颗粒|快门|电影|film|kodak/i.test(tone)) {
        arch = 'film_shutter'; category = 'analog'; motionTag = '慢门呼吸'
      } else if (/手绘|纸|印刷|riso|海报|波普/i.test(tone)) {
        arch = 'riso_grain'; category = 'analog'; motionTag = '纸感抽帧'
      } else if (/科技|网格|极客|机械|赛博|点阵/i.test(tone)) {
        arch = 'dot_matrix'; category = 'tech'; motionTag = '刻度落锁'
      } else if (/撞色|大字|快闪|爵士|节奏|弹性/i.test(tone)) {
        arch = 'kinetic_type'; category = 'kinetic'; motionTag = '果冻撞击'
      } else if (/几何|沙盘|立体|建筑|等轴/i.test(tone)) {
        arch = 'iso_diorama'; category = 'geo'; motionTag = '错峰生长'
      }

      var vibeText = tone || '专属调性 · 自定义色盘 · 自由演绎'
      var fpSeed = title.toLowerCase() + '|' + palette.join(',') + '|' + arch
      return normalizeStyleSnapshot({
        id: 'fav-dna-' + fnvHex8(fpSeed),
        baseStyleId: 'custom_dna',
        category: category,
        title: title,
        vibe: vibeText,
        motionTag: motionTag,
        motionArchetype: arch,
        palette: palette,
        visualWorldHint: '围绕「' + vibeText + '」构建专属空间光影与材质氛围，以 ' + palette[2] + ' 为核心视觉焦点色。',
        motionPhysicsHint: '贴合「' + vibeText + '」情绪节奏的自然缓动与物理惯性。',
        cameraTransitionHint: '顺应画面主角走势的自然推进与柔光衔接。',
        typographyHint: '高对比精炼字卡，字形气质呼应「' + vibeText + '」。',
        soundHint: '贴合「' + vibeText + '」氛围的立体声程序化音景。',
      }, 'custom_dna')
    }

    function emptyVibeStylesState() {
      return {
        mode: 'classic', // 'classic' | 'rolled'
        loading: false,
        category: 'all',
        matchIdea: false,
        source: '', // 'llm' | 'procedural' | ''
        modelLabel: '',
        items: STYLE_CARDS.slice(0, 5),
        recentIds: [],
        recentTitles: [],
        error: '',
      }
    }

    function isLightClientHex(hex) {
      var h = String(hex || '#090D16').replace('#', '')
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
      if (h.length !== 6) return false
      var r = parseInt(h.slice(0, 2), 16)
      var g = parseInt(h.slice(2, 4), 16)
      var b = parseInt(h.slice(4, 6), 16)
      return (0.299 * r + 0.587 * g + 0.114 * b) > 140
    }

    function generateClientProceduralVibeStyles(opts) {
      var o = opts || {}
      var cat = hasContent(o.category) ? String(o.category).trim() : 'all'
      var count = Math.max(1, Math.min(5, Number(o.count || 5) || 5))
      var exIdMap = {}
      var exTitleMap = {}
      var exIds = Array.isArray(o.excludeIds) ? o.excludeIds : []
      var exTitles = Array.isArray(o.excludeTitles) ? o.excludeTitles : []
      for (var ei = 0; ei < exIds.length; ei += 1) {
        if (typeof exIds[ei] === 'string' && exIds[ei].trim()) exIdMap[exIds[ei].trim()] = true
      }
      for (var et = 0; et < exTitles.length; et += 1) {
        if (typeof exTitles[et] === 'string' && exTitles[et].trim()) exTitleMap[exTitles[et].trim().toLowerCase()] = true
      }

      var catPool = cat === 'all'
        ? CLIENT_VIBE_MOTION_POOL.slice()
        : CLIENT_VIBE_MOTION_POOL.filter(function (s) { return s.category === cat })
      if (catPool.length === 0) catPool = CLIENT_VIBE_MOTION_POOL.slice()

      var fresh = catPool.filter(function (s) {
        return !exIdMap[s.id] && !exTitleMap[String(s.title || '').toLowerCase()]
      })

      var chosen = []
      var usedIdMap = {}
      var usedArchMap = {}
      function addCard(c) {
        if (!c || usedIdMap[c.id] || usedArchMap[c.motionArchetype]) return false
        usedIdMap[c.id] = true
        usedArchMap[c.motionArchetype] = true
        chosen.push(c)
        return true
      }

      if (cat === 'all') {
        var lights = clientShuffleCopy(fresh.filter(function (s) { return isLightClientHex(s.palette[0]) }))
        var darks = clientShuffleCopy(fresh.filter(function (s) { return !isLightClientHex(s.palette[0]) }))
        var lCount = 0
        for (var li = 0; li < lights.length && lCount < 2; li += 1) { if (addCard(lights[li])) lCount += 1 }
        var dCount = 0
        for (var di = 0; di < darks.length && dCount < 2; di += 1) { if (addCard(darks[di])) dCount += 1 }
      }
      var shuffledFresh = clientShuffleCopy(fresh)
      for (var sf = 0; sf < shuffledFresh.length && chosen.length < count; sf += 1) addCard(shuffledFresh[sf])
      var shuffledCat = clientShuffleCopy(catPool)
      for (var sc = 0; sc < shuffledCat.length && chosen.length < count; sc += 1) addCard(shuffledCat[sc])
      var shuffledAll = clientShuffleCopy(CLIENT_VIBE_MOTION_POOL)
      for (var sa = 0; sa < shuffledAll.length && chosen.length < count; sa += 1) addCard(shuffledAll[sa])

      return clientShuffleCopy(chosen).slice(0, count).map(function (item) {
        return normalizeStyleSnapshot(item, item.baseStyleId)
      })
    }

    function clientRandomInt(max) {
      var n = Math.max(1, Math.floor(Number(max) || 1))
      try {
        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
          var arr = new Uint32Array(1)
          crypto.getRandomValues(arr)
          return arr[0] % n
        }
      } catch (e) { /* fallback */ }
      return Math.floor(Math.random() * n)
    }

    function clientShuffleCopy(list) {
      var copy = Array.isArray(list) ? list.slice() : []
      for (var i = copy.length - 1; i > 0; i -= 1) {
        var j = clientRandomInt(i + 1)
        var tmp = copy[i]
        copy[i] = copy[j]
        copy[j] = tmp
      }
      return copy
    }

    function generateClientProceduralSparks(opts) {
      var o = opts || {}
      var cat = hasContent(o.category) ? String(o.category).trim() : 'random'
      var seedText = hasContent(o.seedText) ? String(o.seedText).trim() : ''
      var coreTopic = seedText.replace(/[《》“”"'。！？!?,，；;：:、（）()\[\]{}<>~`·@#$%^&*_+=|/\\\-—…\s]+/g, '').trim().slice(0, 14)

      var exTitleMap = {}
      var exMotifMap = {}
      var exMechMap = {}
      var exHeroMap = {}
      var mark = function (map, arr) {
        if (!Array.isArray(arr)) return
        for (var i = 0; i < arr.length; i += 1) {
          var v = String(arr[i] || '').trim().toLowerCase()
          if (v) map[v] = true
        }
      }
      mark(exTitleMap, o.excludeTitles)
      mark(exMotifMap, o.excludeMotifIds)
      mark(exMechMap, o.excludeMechanismIds)
      mark(exHeroMap, o.excludeHeroes)

      var palettes = clientShuffleCopy(CLIENT_SPARK_PALETTES)
      var mechs = clientShuffleCopy(CLIENT_SPARK_MECHANISMS)
      var usedComps = {}
      var pickedMechs = []
      for (var mi = 0; mi < mechs.length; mi += 1) {
        if (usedComps[mechs[mi].composition]) continue
        usedComps[mechs[mi].composition] = true
        pickedMechs.push(mechs[mi])
        if (pickedMechs.length >= 3) break
      }

      if (coreTopic.length >= 2) {
        var lenses = [
          {
            tag: '器物微距视角', heroType: 'object', styleId: 'apple_spatial', durationFeel: '25', aspectRatio: '16:9', suffix: '微距剖面',
            hero: '具象化的「' + coreTopic + '」核心器物',
            turn: '从静止的「' + coreTopic + '」表层切入内部结构，揭示意想不到的反差',
            hook: '从「' + coreTopic + '」出发，剖开微观结构演完一处核心转折。',
          },
          {
            tag: '几何变形推演', heroType: 'geometric', styleId: 'concept_morph', durationFeel: '25', aspectRatio: '16:9', suffix: '连续变形',
            hero: '由「' + coreTopic + '」抽象出的几何主角',
            turn: '「' + coreTopic + '」对应的几何轮廓一镜变形为全新意象再收束回归',
            hook: '把「' + coreTopic + '」化作单一几何形态，借连续变形讲清核心概念。',
          },
          {
            tag: '排印节奏快闪', heroType: 'typographic', styleId: 'kinetic_editorial', durationFeel: '10', aspectRatio: '9:16', suffix: '排印卡点',
            hero: '「' + coreTopic + '」主标字块',
            turn: '围绕「' + coreTopic + '」的关键字块撞击拆分，重组成新结论定格',
            hook: '用「' + coreTopic + '」做排印主角，踩着利落节奏完成字块碰撞反转。',
          },
        ]
        return lenses.map(function (lens, idx) {
          var pal = palettes[idx % palettes.length]
          var mech = pickedMechs[idx % pickedMechs.length]
          return {
            id: 'spark-local-' + Date.now().toString(36) + '-' + idx + '-' + clientRandomInt(9999),
            title: coreTopic.slice(0, 6) + lens.suffix,
            tag: lens.tag,
            hook: lens.hook,
            prompt: '以' + lens.hero + '为主角，用' + mech.label + '拍「' + coreTopic + '」：' + lens.turn + '。',
            hero: lens.hero,
            heroType: lens.heroType,
            mechanism: mech.label,
            mechanismId: mech.id,
            turn: lens.turn,
            minSeconds: lens.durationFeel === '10' ? 10 : 16,
            codeFeasibility: 'easy',
            feasibilityNote: '',
            risk: [],
            motifId: '',
            paletteId: pal.id,
            styleId: lens.styleId,
            customTone: pal.customTone,
            aspectRatio: lens.aspectRatio,
            durationFeel: lens.durationFeel,
            visualRef: {
              composition: mech.composition,
              palette: pal.palette.slice(),
              motionNote: mech.motionNote,
            },
          }
        })
      }

      var pool = cat === 'random'
        ? IDEA_BLINDBOXES.slice()
        : IDEA_BLINDBOXES.filter(function (b) { return b.category === cat })
      if (pool.length < 3) {
        var rest = IDEA_BLINDBOXES.filter(function (b) { return pool.indexOf(b) < 0 })
        pool = pool.concat(clientShuffleCopy(rest))
      }
      var fresh = pool.filter(function (b) {
        if (exTitleMap[String(b.title || '').toLowerCase()]) return false
        if (b.motifId && exMotifMap[String(b.motifId).toLowerCase()]) return false
        if (b.hero && exHeroMap[String(b.hero).toLowerCase()]) return false
        return true
      })
      var picks = clientShuffleCopy(fresh.length >= 3 ? fresh : pool).slice(0, 3)
      if (picks.length === 3 && picks[0].heroType && picks[1].heroType === picks[0].heroType && picks[2].heroType === picks[0].heroType) {
        var alt = IDEA_BLINDBOXES.find(function (b) { return b.heroType && b.heroType !== picks[0].heroType && picks.indexOf(b) < 0 })
        if (alt) picks[2] = alt
      }

      var pickComps = {}
      return picks.map(function (item, idx) {
        var pal = palettes[idx % palettes.length]
        var desiredComp = (item.visualRef && item.visualRef.composition) || ''
        var mech = pickedMechs[idx % pickedMechs.length]
        if (desiredComp && !pickComps[desiredComp]) {
          pickComps[desiredComp] = true
        } else {
          desiredComp = ''
          for (var mk = 0; mk < mechs.length; mk += 1) {
            if (!pickComps[mechs[mk].composition] && !exMechMap[String(mechs[mk].id).toLowerCase()]) {
              mech = mechs[mk]; desiredComp = mech.composition; pickComps[desiredComp] = true; break
            }
          }
          if (!desiredComp) { desiredComp = mech.composition; pickComps[desiredComp] = true }
        }
        var useOwnPal = idx === 0 && item.visualRef && Array.isArray(item.visualRef.palette) && item.visualRef.palette.length === 5
        return {
          id: 'spark-local-' + (item.id || idx) + '-' + Date.now().toString(36) + '-' + clientRandomInt(9999),
          title: item.title || item.tag || ('灵感提案 ' + (idx + 1)),
          tag: item.tag || '创意灵感',
          hook: item.hook || String(item.text || '').slice(0, 32),
          prompt: item.text || item.prompt || '',
          hero: item.hero || item.title || '',
          heroType: item.heroType || 'object',
          mechanism: item.mechanism || mech.label,
          mechanismId: item.mechanismId || mech.id,
          turn: item.turn || item.hook || '',
          minSeconds: Number(item.minSeconds) || 16,
          codeFeasibility: item.codeFeasibility || 'easy',
          feasibilityNote: item.feasibilityNote || '',
          risk: normalizeRisks(item.risk),
          motifId: item.motifId || '',
          paletteId: useOwnPal ? '' : pal.id,
          styleId: useOwnPal ? (item.styleId || pal.styleId) : pal.styleId,
          customTone: useOwnPal ? (item.customTone || pal.customTone) : pal.customTone,
          aspectRatio: item.aspectRatio || '16:9',
          durationFeel: item.durationFeel || '25',
          visualRef: {
            composition: desiredComp,
            palette: useOwnPal ? item.visualRef.palette.slice() : pal.palette.slice(),
            motionNote: (useOwnPal && item.visualRef.motionNote) || mech.motionNote,
          },
        }
      })
    }

    function normalizeModelSelection(raw) {
      if (!raw || typeof raw !== 'object') return null
      var provider = hasContent(raw.provider) ? String(raw.provider).trim() : ''
      var model = hasContent(raw.model) ? String(raw.model).trim() : ''
      if (!provider || !model) return null
      var out = { provider: provider, model: model }
      if (hasContent(raw.reasoningEffort)) out.reasoningEffort = String(raw.reasoningEffort).trim()
      if (hasContent(raw.modelName)) out.modelName = String(raw.modelName).trim()
      if (hasContent(raw.providerName)) out.providerName = String(raw.providerName).trim()
      return out
    }

    function resolveLocalizedBadge(badge, localeSvc) {
      if (!badge) return { badgeText: '', badgeTone: 'neutral' }
      if (typeof badge === 'string') return { badgeText: badge.trim(), badgeTone: 'neutral' }
      if (typeof badge !== 'object') return { badgeText: '', badgeTone: 'neutral' }
      var rawText = badge.text
      var text = ''
      if (typeof rawText === 'string') {
        text = rawText.trim()
      } else if (rawText && typeof rawText === 'object') {
        if (localeSvc && typeof localeSvc.resolveText === 'function') {
          try {
            var resolved = localeSvc.resolveText(rawText)
            if (typeof resolved === 'string' && resolved.trim()) text = resolved.trim()
          } catch (e) { /* fallback */ }
        }
        if (!text) {
          var cand = rawText.zh || rawText['zh-CN'] || rawText.en || ''
          if (typeof cand === 'string') text = cand.trim()
        }
        if (!text) {
          var keys = Object.keys(rawText)
          for (var i = 0; i < keys.length; i += 1) {
            if (typeof rawText[keys[i]] === 'string' && rawText[keys[i]].trim()) {
              text = rawText[keys[i]].trim()
              break
            }
          }
        }
      }
      var tone = (badge.tone === 'success' || badge.tone === 'info' || badge.tone === 'warning' || badge.tone === 'neutral')
        ? badge.tone
        : 'neutral'
      return { badgeText: text, badgeTone: tone }
    }

    function filterProviderEfforts(providerId, reasoning) {
      if (!reasoning || typeof reasoning !== 'object') return null
      var rawEfforts = Array.isArray(reasoning.efforts) ? reasoning.efforts : []
      var defaultEffort = hasContent(reasoning.defaultEffort) ? String(reasoning.defaultEffort).trim() : ''
      var hideOff = providerId === 'deepseek-account' || providerId === 'deepseek-official'
      var efforts = []
      for (var i = 0; i < rawEfforts.length; i += 1) {
        var ef = rawEfforts[i]
        if (!ef || typeof ef !== 'object' || !hasContent(ef.id)) continue
        var id = String(ef.id).trim()
        if (hideOff && id === 'off' && id !== defaultEffort) continue
        efforts.push({
          id: id,
          name: hasContent(ef.name) ? String(ef.name).trim() : id,
          description: hasContent(ef.description) ? String(ef.description).trim() : '',
        })
      }
      return {
        defaultEffort: defaultEffort,
        efforts: efforts,
      }
    }

    function providerOrderRank(id) {
      if (id === 'deepseek-account') return 0
      if (id === 'deepseek-official') return 1
      return 2
    }

    function normalizeModelCatalogResponse(rawCatalog, localeSvc, translateFn) {
      var payload = rawCatalog
      if (payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'ok')) {
        if (payload.ok === false) {
          var errMsg = (payload.error && typeof payload.error === 'object' ? payload.error.message : payload.error) || '模型目录加载失败'
          return {
            status: 'error',
            defaultSelection: null,
            groups: [],
            failures: [],
            error: String(errMsg),
          }
        }
        payload = payload.value
      }
      if (!payload || typeof payload !== 'object') {
        return {
          status: 'error',
          defaultSelection: null,
          groups: [],
          failures: [],
          error: '模型目录格式异常',
        }
      }
      var t = typeof translateFn === 'function' ? translateFn : function (k, d) { return d || k }
      var rawGroups = Array.isArray(payload.groups) ? payload.groups : []
      var indexed = []
      for (var i = 0; i < rawGroups.length; i += 1) {
        var g = rawGroups[i]
        if (!g || typeof g !== 'object' || !hasContent(g.id)) continue
        var gid = String(g.id).trim()
        var gname = gid === 'deepseek-account'
          ? (t('launch.providerAccount') || 'DeepSeek 账号')
          : (hasContent(g.name) ? String(g.name).trim() : gid)
        var rawModels = Array.isArray(g.models) ? g.models : []
        var models = []
        for (var j = 0; j < rawModels.length; j += 1) {
          var m = rawModels[j]
          if (!m || typeof m !== 'object' || !hasContent(m.id)) continue
          var badgeInfo = resolveLocalizedBadge(m.badge, localeSvc)
          var reasoning = filterProviderEfforts(gid, m.reasoning)
          var entry = {
            id: String(m.id).trim(),
            name: hasContent(m.name) ? String(m.name).trim() : String(m.id).trim(),
            description: hasContent(m.description) ? String(m.description).trim() : '',
            badgeText: badgeInfo.badgeText,
            badgeTone: badgeInfo.badgeTone,
          }
          if (reasoning) entry.reasoning = reasoning
          models.push(entry)
        }
        if (models.length === 0) continue
        indexed.push({
          rank: providerOrderRank(gid),
          order: i,
          group: { id: gid, name: gname, models: models },
        })
      }
      indexed.sort(function (a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank
        return a.order - b.order
      })
      var groups = indexed.map(function (it) { return it.group })

      var rawFailures = Array.isArray(payload.failures) ? payload.failures : []
      var failures = []
      for (var f = 0; f < rawFailures.length; f += 1) {
        var fl = rawFailures[f]
        if (!fl || typeof fl !== 'object') continue
        failures.push({
          id: hasContent(fl.id) ? String(fl.id).trim() : String(f),
          name: hasContent(fl.name) ? String(fl.name).trim() : (hasContent(fl.id) ? String(fl.id).trim() : '未知渠道'),
          message: hasContent(fl.message) ? String(fl.message).trim() : '加载失败',
        })
      }

      var defSel = payload.default ? normalizeModelSelection(payload.default) : null
      return {
        status: 'ready',
        defaultSelection: defSel,
        groups: groups,
        failures: failures,
        error: '',
      }
    }

    function findModelInCatalog(catalog, provider, model) {
      if (!catalog || !Array.isArray(catalog.groups) || !provider || !model) return null
      for (var i = 0; i < catalog.groups.length; i += 1) {
        var g = catalog.groups[i]
        if (!g || g.id !== provider || !Array.isArray(g.models)) continue
        for (var j = 0; j < g.models.length; j += 1) {
          var m = g.models[j]
          if (m && m.id === model) {
            return { group: g, model: m }
          }
        }
      }
      return null
    }

    function resolveEffectiveEffort(modelEntry, requestedEffort) {
      var r = modelEntry && modelEntry.reasoning
      if (!r || !Array.isArray(r.efforts) || r.efforts.length === 0) return ''
      if (hasContent(requestedEffort)) {
        for (var i = 0; i < r.efforts.length; i += 1) {
          if (r.efforts[i].id === requestedEffort) return requestedEffort
        }
      }
      if (hasContent(r.defaultEffort)) return r.defaultEffort
      return ''
    }

    function resolveEffectiveLaunchModel(draft, modelCatalog) {
      var cat = modelCatalog || emptyModelCatalog()
      var ready = cat.status === 'ready' && Array.isArray(cat.groups) && cat.groups.length > 0
      var reqSel = draft && draft.modelSelection ? normalizeModelSelection(draft.modelSelection) : null

      function buildResult(sel, found, source, routable) {
        if (!sel && !found) {
          return {
            provider: '',
            model: '',
            reasoningEffort: '',
            modelName: '',
            providerName: '',
            badgeText: '',
            badgeTone: 'neutral',
            reasoning: null,
            source: 'none',
            routable: false,
          }
        }
        var g = found ? found.group : null
        var m = found ? found.model : null
        var effort = m ? resolveEffectiveEffort(m, sel && sel.reasoningEffort) : ((sel && sel.reasoningEffort) || '')
        return {
          provider: (g && g.id) || (sel && sel.provider) || '',
          model: (m && m.id) || (sel && sel.model) || '',
          reasoningEffort: effort,
          modelName: (m && m.name) || (sel && sel.modelName) || (sel && sel.model) || '',
          providerName: (g && g.name) || (sel && sel.providerName) || (sel && sel.provider) || '',
          badgeText: (m && m.badgeText) || '',
          badgeTone: (m && m.badgeTone) || 'neutral',
          reasoning: (m && m.reasoning) || null,
          source: source,
          routable: routable,
        }
      }

      if (reqSel) {
        var hit = findModelInCatalog(cat, reqSel.provider, reqSel.model)
        if (hit) return buildResult(reqSel, hit, 'draft', true)
        if (!ready) return buildResult(reqSel, null, 'draft', false)
      }

      if (cat.defaultSelection && hasContent(cat.defaultSelection.provider) && hasContent(cat.defaultSelection.model)) {
        var defHit = findModelInCatalog(cat, cat.defaultSelection.provider, cat.defaultSelection.model)
        if (defHit) return buildResult(cat.defaultSelection, defHit, 'default', true)
        if (!ready) return buildResult(cat.defaultSelection, null, 'default', false)
      }

      if (ready && cat.groups[0] && Array.isArray(cat.groups[0].models) && cat.groups[0].models[0]) {
        var firstG = cat.groups[0]
        var firstM = firstG.models[0]
        return buildResult({ provider: firstG.id, model: firstM.id }, { group: firstG, model: firstM }, 'fallback', true)
      }

      return buildResult(reqSel || cat.defaultSelection || null, null, reqSel ? 'draft' : 'none', false)
    }

    function filterModelCatalogGroups(groups, query) {
      var list = Array.isArray(groups) ? groups : []
      var q = String(query || '').trim().toLowerCase()
      if (!q) return list
      var out = []
      for (var i = 0; i < list.length; i += 1) {
        var g = list[i]
        if (!g || !Array.isArray(g.models)) continue
        var gMatch = String(g.name || '').toLowerCase().indexOf(q) >= 0 || String(g.id || '').toLowerCase().indexOf(q) >= 0
        var matchedModels = []
        for (var j = 0; j < g.models.length; j += 1) {
          var m = g.models[j]
          if (!m) continue
          if (gMatch || String(m.name || '').toLowerCase().indexOf(q) >= 0 || String(m.id || '').toLowerCase().indexOf(q) >= 0) {
            matchedModels.push(m)
          }
        }
        if (matchedModels.length > 0) {
          out.push({ id: g.id, name: g.name, models: matchedModels })
        }
      }
      return out
    }

    function createLaunchDraft(overrides) {
      var base = {
        entryMode: 'idea',
        rawInput: '',
        importedFileName: '',
        styleId: 'apple_spatial',
        styleSnapshot: null,
        customTone: '',
        customColor: '#60A5FA',
        aspectRatio: '16:9',
        durationFeel: 'natural',
        advanceMode: 'step_by_step',
        fps: 60,
        soundEnabled: true,
        ragEnabled: true,
        modelSelection: null,
        workspaceId: '',
        fieldSources: normalizeFieldSources(null),
        sampleRef: null,
        risks: [],
        feasibilityNote: '',
      }
      if (!overrides || typeof overrides !== 'object') return base
      var merged = Object.assign(base, overrides)
      merged.entryMode = ENTRY_MODES.indexOf(merged.entryMode) >= 0 ? merged.entryMode : 'idea'
      merged.advanceMode = ADVANCE_MODES.indexOf(merged.advanceMode) >= 0 ? merged.advanceMode : 'step_by_step'
      merged.modelSelection = normalizeModelSelection(merged.modelSelection)
      merged.styleSnapshot = normalizeStyleSnapshot(merged.styleSnapshot, merged.styleId)
      merged.fieldSources = normalizeFieldSources(merged.fieldSources)
      merged.sampleRef = normalizeSampleRef(merged.sampleRef)
      merged.risks = normalizeRisks(merged.risks)
      merged.feasibilityNote = safeText(merged.feasibilityNote, '')
      return merged
    }

    function stepOrderOf(step) {
      if (step === 'stage') return 2
      if (step === 'script') return 1
      return 0
    }

    function highestStep(a, b) {
      var sa = FLOW_STEPS.indexOf(a) >= 0 ? a : 'outline'
      var sb = FLOW_STEPS.indexOf(b) >= 0 ? b : 'outline'
      return stepOrderOf(sa) >= stepOrderOf(sb) ? sa : sb
    }

    function inferMaxUnlockedStep(p) {
      if (!p || typeof p !== 'object') return 'outline'
      var explicit = FLOW_STEPS.indexOf(p.maxUnlockedStep) >= 0 ? p.maxUnlockedStep : 'outline'
      var inferred = explicit
      if (p.stageReady === true || p.advanceMode === 'direct' || p.activeStep === 'stage') {
        inferred = highestStep(inferred, 'stage')
      }
      var hasScript = Boolean(p.script && typeof p.script === 'object' && Array.isArray(p.script.scenes) && p.script.scenes.length > 0)
      if (hasScript || p.entryMode === 'script' || p.activeStep === 'script') {
        inferred = highestStep(inferred, 'script')
      }
      return inferred
    }

    function isStepUnlocked(project, stepId) {
      if (!project || typeof project !== 'object') return stepId === 'outline'
      var maxStep = FLOW_STEPS.indexOf(project.maxUnlockedStep) >= 0 ? project.maxUnlockedStep : 'outline'
      var hasOutline = Boolean(project.outline && typeof project.outline === 'object' && Array.isArray(project.outline.chapters) && project.outline.chapters.length > 0)
      var hasScript = Boolean(project.script && typeof project.script === 'object' && Array.isArray(project.script.scenes) && project.script.scenes.length > 0)

      if (stepId === 'outline') {
        if (project.entryMode === 'script' && !hasOutline) return false
        return true
      }
      if (stepId === 'script') {
        if (stepOrderOf(maxStep) >= 1) return true
        if (project.entryMode === 'script') return true
        if (hasScript) return true
        if (project.advanceMode === 'direct' && (project.activeStep === 'stage' || project.stageReady === true)) return true
        return false
      }
      if (stepId === 'stage') {
        if (stepOrderOf(maxStep) >= 2) return true
        if (project.advanceMode === 'direct') return true
        if (project.stageReady === true) return true
        return false
      }
      return false
    }

    function isStepCompleted(project, stepId) {
      if (!project || typeof project !== 'object') return false
      var curOrder = stepOrderOf(project.activeStep)
      if (stepId === 'outline') {
        var hasOutline = Boolean(project.outline && Array.isArray(project.outline.chapters) && project.outline.chapters.length > 0)
        return curOrder > 0 && (hasOutline || project.entryMode === 'script')
      }
      if (stepId === 'script') {
        var hasScript = Boolean(project.script && Array.isArray(project.script.scenes) && project.script.scenes.length > 0)
        return curOrder > 1 && hasScript
      }
      if (stepId === 'stage') {
        return project.stageReady === true && Boolean(project.finalVideo)
      }
      return false
    }

    function projectStageBadge(project) {
      if (!project) return '理大纲'
      var job = project.exportJob
      if (project.stageReady && job && job.status === 'running') return '合成中'
      if (project.stageReady || project.finalVideo) return '已成片'
      if (isStepUnlocked(project, 'stage')) return '片场中'
      if (isStepUnlocked(project, 'script')) return '磨脚本'
      return '理大纲'
    }

    function createEmptyProject(id) {
      return {
        id: id || generateProjectId(),
        title: '未命名灵感短片',
        started: false,
        entryMode: 'idea',
        rawInput: '',
        importedFileName: '',
        styleId: 'apple_spatial',
        styleSnapshot: null,
        customTone: '',
        customColor: '#60A5FA',
        aspectRatio: '16:9',
        durationFeel: 'natural',
        advanceMode: 'step_by_step',
        fps: 60,
        soundEnabled: true,
        ragEnabled: true,
        modelSelection: null,
        fieldSources: normalizeFieldSources(null),
        sampleRef: null,
        risks: [],
        feasibilityNote: '',
        workspaceId: '',
        workspacePath: '',
        projectRelDir: '',
        projectDir: '',
        legacyRootBound: false,
        needsSessionRecovery: false,
        sessionId: '',
        activeStep: 'outline', // 'outline' | 'script' | 'stage'
        maxUnlockedStep: 'outline', // 'outline' | 'script' | 'stage'
        status: 'idle', // 'idle' | 'running' | 'ready' | 'error'
        statusError: '',
        outline: null,
        script: null,
        stageReady: false,
        stageMtime: 0,
        entryUrl: '',
        frames: [],
        contactSheetRel: '',
        verifyReport: null,
        finalVideo: null,
        audioReady: false,
        versions: [],
        exportJob: null,
        updatedAt: Date.now(),
      }
    }

    function isRootClaimingProject(p) {
      if (!p || typeof p !== 'object') return false
      if (p.legacyRootBound === true && (!hasContent(p.projectRelDir) || p.projectRelDir === '.')) return true
      if (!hasContent(p.projectRelDir) || p.projectRelDir === '.') return true
      if (hasContent(p.workspacePath) && hasContent(p.projectDir) && normalizePathKey(p.projectDir) === normalizePathKey(p.workspacePath)) {
        return true
      }
      return false
    }

    function arbitrateProjectIsolation(rawList, opts) {
      var o = opts || {}
      var hasLegacyParam = Object.prototype.hasOwnProperty.call(o, 'legacyRoot')
      var legacyRoot = hasLegacyParam ? o.legacyRoot : undefined
      var defaultWsPath = hasContent(o.workspacePath) ? String(o.workspacePath).trim() : ''
      var defaultWsId = hasContent(o.workspaceId) ? String(o.workspaceId).trim() : ''

      // Step A: Deduplicate by id & backfill missing workspacePath when matching workspaceId
      var seenIds = {}
      var list = []
      var src = Array.isArray(rawList) ? rawList : []
      for (var i = 0; i < src.length; i += 1) {
        var item = src[i]
        if (!item || typeof item !== 'object') continue
        var copy = Object.assign({}, item)
        if (!hasContent(copy.id)) copy.id = generateProjectId()
        if (seenIds[copy.id]) continue
        seenIds[copy.id] = true
        if (defaultWsPath && !hasContent(copy.workspacePath) && (!hasContent(copy.workspaceId) || !defaultWsId || copy.workspaceId === defaultWsId)) {
          copy.workspacePath = defaultWsPath
        }
        list.push(copy)
      }

      // Step B: Arbitrate root-claiming projects per workspace (at most 1 winner owns root)
      var groups = {}
      var groupKeys = []
      for (var j = 0; j < list.length; j += 1) {
        var p = list[j]
        if (!isRootClaimingProject(p)) continue
        var wsKey = normalizePathKey(p.workspacePath) || p.workspaceId || '__default__'
        if (!groups[wsKey]) {
          groups[wsKey] = []
          groupKeys.push(wsKey)
        }
        groups[wsKey].push(p)
      }

      function scoreRootOwner(c) {
        var score = 0
        if (legacyRoot && hasContent(legacyRoot.projectId) && legacyRoot.projectId === c.id) score += 1000
        if (legacyRoot && hasContent(legacyRoot.sessionId) && hasContent(c.sessionId) && legacyRoot.sessionId === c.sessionId) score += 900
        var refTitle = ''
        if (legacyRoot && hasContent(legacyRoot.title) && legacyRoot.title !== '未命名灵感短片') {
          refTitle = legacyRoot.title.trim()
        } else if (c.script && hasContent(c.script.title) && c.script.title !== '未命名灵感短片') {
          refTitle = c.script.title.trim()
        } else if (c.outline && hasContent(c.outline.title) && c.outline.title !== '未命名灵感短片') {
          refTitle = c.outline.title.trim()
        }
        var derived = deriveDistinctTitleFromInput(c.rawInput, c.importedFileName, '')
        if (refTitle && hasContent(c.rawInput) && (c.rawInput.indexOf(refTitle) >= 0 || (derived && (refTitle.indexOf(derived) >= 0 || derived.indexOf(refTitle) >= 0)))) {
          score += 500
        }
        if (c.legacyRootBound === true) score += 40
        return score
      }

      for (var g = 0; g < groupKeys.length; g += 1) {
        var gKey = groupKeys[g]
        var candidates = groups[gKey]
        var isTargetWs = !defaultWsPath || gKey === normalizePathKey(defaultWsPath) || gKey === '__default__'
        var winner = null

        if (isTargetWs && hasLegacyParam && legacyRoot === null) {
          winner = null
        } else if (candidates.length === 1 && (!isTargetWs || legacyRoot !== null)) {
          winner = candidates[0]
        } else if (candidates.length > 0) {
          var best = candidates[0]
          var bestScore = scoreRootOwner(best)
          var bestTs = Number(best.updatedAt) || 0
          for (var k = 1; k < candidates.length; k += 1) {
            var cand = candidates[k]
            var sc = scoreRootOwner(cand)
            var ts = Number(cand.updatedAt) || 0
            if (sc > bestScore || (sc === bestScore && ts > bestTs)) {
              best = cand
              bestScore = sc
              bestTs = ts
            }
          }
          winner = best
        }

        var winSource = (isTargetWs && legacyRoot) ? legacyRoot : winner
        var winTitle = ''
        if (winSource) {
          winTitle = (winSource.script && hasContent(winSource.script.title) && winSource.script.title !== '未命名灵感短片' ? winSource.script.title : '')
            || (winSource.outline && hasContent(winSource.outline.title) && winSource.outline.title !== '未命名灵感短片' ? winSource.outline.title : '')
            || (hasContent(winSource.title) && winSource.title !== '未命名灵感短片' ? winSource.title : '')
        }

        for (var m = 0; m < candidates.length; m += 1) {
          var cur = candidates[m]
          if (winner && cur === winner) {
            cur.legacyRootBound = true
            cur.projectRelDir = ''
            cur.projectDir = hasContent(cur.workspacePath) ? cur.workspacePath : cur.projectDir
            continue
          }
          // Detach loser from shared root and strip cloned/polluted root artifacts
          cur.legacyRootBound = false
          cur.projectRelDir = 'projects/' + cur.id
          cur.projectDir = hasContent(cur.workspacePath) ? joinProjectPath(cur.workspacePath, cur.projectRelDir) : ''
          cur.stageReady = false
          cur.stageMtime = 0
          cur.entryUrl = ''
          cur.frames = []
          cur.contactSheetRel = ''
          cur.verifyReport = null
          cur.finalVideo = null
          cur.versions = []
          cur.exportJob = null

          if (winSource) {
            var sameOutline = Boolean(cur.outline && winSource.outline && (cur.outline.title === winSource.outline.title || JSON.stringify(cur.outline) === JSON.stringify(winSource.outline)))
            var sameScript = Boolean(cur.script && winSource.script && (cur.script.title === winSource.script.title || JSON.stringify(cur.script) === JSON.stringify(winSource.script)))
            if (sameOutline) cur.outline = null
            if (sameScript) cur.script = null
            if ((!cur.outline && !cur.script) || (winTitle && cur.title === winTitle && String(cur.rawInput || '') !== String(winSource.rawInput || ''))) {
              cur.title = deriveDistinctTitleFromInput(cur.rawInput, cur.importedFileName, '未命名灵感短片')
            }
          } else if (!cur.outline && !cur.script && (!hasContent(cur.title) || cur.title === '未命名灵感短片')) {
            cur.title = deriveDistinctTitleFromInput(cur.rawInput, cur.importedFileName, '未命名灵感短片')
          }

          cur.needsSessionRecovery = hasContent(cur.sessionId) && (!cur.outline || !cur.script)
          cur.maxUnlockedStep = inferMaxUnlockedStep(cur)
          if (!isStepUnlocked(cur, cur.activeStep)) {
            cur.activeStep = isStepUnlocked(cur, 'script') ? 'script' : 'outline'
          }
        }
      }

      // Step C: Guarantee unique projectRelDir across all non-root projects & meaningful default titles
      var seenRel = {}
      for (var n = 0; n < list.length; n += 1) {
        var proj = list[n]
        var pWsKey = normalizePathKey(proj.workspacePath) || proj.workspaceId || '__default__'
        if (!proj.legacyRootBound) {
          if (!hasContent(proj.projectRelDir) || proj.projectRelDir === '.') {
            proj.projectRelDir = 'projects/' + proj.id
          }
          var relKey = pWsKey + ':' + normalizePathKey(proj.projectRelDir)
          if (seenRel[relKey]) {
            proj.projectRelDir = 'projects/' + proj.id
            proj.stageReady = false
            proj.stageMtime = 0
            proj.entryUrl = ''
            proj.frames = []
            proj.finalVideo = null
            proj.versions = []
            proj.exportJob = null
            proj.outline = null
            proj.script = null
            proj.title = deriveDistinctTitleFromInput(proj.rawInput, proj.importedFileName, '未命名灵感短片')
            proj.needsSessionRecovery = hasContent(proj.sessionId)
            relKey = pWsKey + ':' + normalizePathKey(proj.projectRelDir)
          }
          seenRel[relKey] = true
          proj.projectDir = hasContent(proj.workspacePath) ? joinProjectPath(proj.workspacePath, proj.projectRelDir) : projectDirOf(proj)
        }
        if ((!hasContent(proj.title) || proj.title === '未命名灵感短片') && !proj.outline && !proj.script && (hasContent(proj.rawInput) || hasContent(proj.importedFileName))) {
          proj.title = deriveDistinctTitleFromInput(proj.rawInput, proj.importedFileName, '未命名灵感短片')
        }
        proj.maxUnlockedStep = inferMaxUnlockedStep(proj)
        if (!isStepUnlocked(proj, proj.activeStep)) {
          proj.activeStep = isStepUnlocked(proj, 'script') ? 'script' : 'outline'
        }
      }

      return list
    }

    function emptyAppState() {
      return {
        version: 4,
        activeProjectId: '',
        launchDraft: createLaunchDraft(),
        dismissedProjectIds: [],
        projects: [],
      }
    }

    function normalizeAppState(raw) {
      if (!raw || typeof raw !== 'object') {
        return emptyAppState()
      }
      var rawProjects = Array.isArray(raw.projects) ? raw.projects : []
      var migratedDraft = null
      var projects = []

      for (var i = 0; i < rawProjects.length; i += 1) {
        var p = rawProjects[i]
        if (!p || typeof p !== 'object') continue
        if (p.started !== true) {
          if (!migratedDraft) {
            migratedDraft = createLaunchDraft({
              entryMode: p.entryMode,
              rawInput: p.rawInput,
              importedFileName: p.importedFileName,
              styleId: p.styleId,
              styleSnapshot: p.styleSnapshot,
              customTone: p.customTone,
              customColor: p.customColor,
              aspectRatio: p.aspectRatio,
              durationFeel: p.durationFeel,
              advanceMode: p.advanceMode,
              fps: p.fps,
              soundEnabled: p.soundEnabled,
              ragEnabled: p.ragEnabled,
              workspaceId: p.workspaceId,
              modelSelection: p.modelSelection,
            })
          }
          continue
        }
        var base = createEmptyProject(p.id || ('film-' + i))
        var rawFrames = Array.isArray(p.frames) ? p.frames : []
        var cleanFrames = rawFrames.filter(function (f) { return f && typeof f === 'object' && !Array.isArray(f) })
        var rawVersions = Array.isArray(p.versions) ? p.versions : []
        var cleanVersions = rawVersions.filter(function (v) { return v && typeof v === 'object' && !Array.isArray(v) })
        var merged = Object.assign(base, p, {
          started: true,
          title: safeText(p.title, '未命名灵感短片') || '未命名灵感短片',
          entryMode: ENTRY_MODES.indexOf(p.entryMode) >= 0 ? p.entryMode : 'idea',
          activeStep: FLOW_STEPS.indexOf(p.activeStep) >= 0 ? p.activeStep : 'outline',
          advanceMode: ADVANCE_MODES.indexOf(p.advanceMode) >= 0 ? p.advanceMode : 'step_by_step',
          styleSnapshot: normalizeStyleSnapshot(p.styleSnapshot, p.styleId),
          modelSelection: normalizeModelSelection(p.modelSelection),
          fieldSources: normalizeFieldSources(p.fieldSources),
          sampleRef: normalizeSampleRef(p.sampleRef),
          risks: normalizeRisks(p.risks),
          feasibilityNote: safeText(p.feasibilityNote, ''),
          outline: sanitizeOutlineObj(p.outline, p.styleId),
          script: sanitizeScriptObj(p.script, p.styleId, p),
          frames: cleanFrames,
          versions: cleanVersions,
        })
        merged.maxUnlockedStep = inferMaxUnlockedStep(merged)
        projects.push(merged)
      }

      projects = arbitrateProjectIsolation(projects, {})

      var launchDraft = raw.launchDraft && typeof raw.launchDraft === 'object'
        ? createLaunchDraft(raw.launchDraft)
        : (migratedDraft || createLaunchDraft())

      var dismissed = Array.isArray(raw.dismissedProjectIds)
        ? raw.dismissedProjectIds.filter(function (id) { return typeof id === 'string' && id.trim().length > 0 })
        : []

      var activeId = projects.some(function (p) { return p.id === raw.activeProjectId })
        ? raw.activeProjectId
        : (projects.length > 0 ? projects[0].id : '')

      return {
        version: 4,
        activeProjectId: activeId,
        launchDraft: launchDraft,
        dismissedProjectIds: dismissed,
        projects: projects,
      }
    }

    function startedProjectsOf(app) {
      if (!app || !Array.isArray(app.projects)) return []
      return app.projects.filter(function (p) { return p && p.started === true }).slice().sort(function (a, b) {
        return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)
      })
    }

    function activeProjectOf(app) {
      if (!app || !Array.isArray(app.projects) || app.projects.length === 0) return createEmptyProject()
      for (var i = 0; i < app.projects.length; i += 1) {
        if (app.projects[i].id === app.activeProjectId) return app.projects[i]
      }
      return app.projects[0]
    }

    function projectById(app, id) {
      if (!app || !Array.isArray(app.projects) || !id) return null
      for (var i = 0; i < app.projects.length; i += 1) {
        if (app.projects[i].id === id) return app.projects[i]
      }
      return null
    }

    function createDraftStore(storage) {
      var st = storage || null
      function readJson(key) {
        if (!st || typeof st.getItem !== 'function') return null
        try {
          var raw = st.getItem(key)
          return raw ? JSON.parse(raw) : null
        } catch (e) { return null }
      }
      function writeJson(key, val) {
        if (!st || typeof st.setItem !== 'function') return
        try { st.setItem(key, JSON.stringify(val)) } catch (e) { /* noop */ }
      }
      return {
        loadAppState: function () { return normalizeAppState(readJson(STORAGE_STATE)) },
        saveAppState: function (app) { writeJson(STORAGE_STATE, app) },
        loadWorkspaceId: function () {
          if (!st || typeof st.getItem !== 'function') return ''
          try { return st.getItem(STORAGE_WORKSPACE) || '' } catch (e) { return '' }
        },
        saveWorkspaceId: function (id) {
          if (!st || typeof st.setItem !== 'function') return
          try { st.setItem(STORAGE_WORKSPACE, String(id || '')) } catch (e) { /* noop */ }
        },
        loadPackSnapshot: function () { return readJson(STORAGE_PACK_SNAPSHOT) },
        savePackSnapshot: function (snap) { writeJson(STORAGE_PACK_SNAPSHOT, snap) },
        clearPackSnapshot: function () {
          if (!st || typeof st.removeItem !== 'function') return
          try { st.removeItem(STORAGE_PACK_SNAPSHOT) } catch (e) { /* noop */ }
        },
        loadFavoriteStyles: function () {
          var raw = readJson(STORAGE_FAV_STYLES)
          if (!Array.isArray(raw)) return []
          return mergeFavoriteStyleLists(raw, [], MAX_FAVORITE_STYLES)
        },
        saveFavoriteStyles: function (list) {
          var normalized = mergeFavoriteStyleLists(Array.isArray(list) ? list : [], [], MAX_FAVORITE_STYLES)
          writeJson(STORAGE_FAV_STYLES, normalized)
        },
      }
    }

    function workspaceOptionLabel(ws) {
      if (!ws) return ''
      if (hasContent(ws.title)) return ws.title.trim()
      if (hasContent(ws.name)) return ws.name.trim()
      if (hasContent(ws.path)) {
        var parts = String(ws.path).replace(/[\\/]+$/, '').split(/[\\/]/)
        return parts[parts.length - 1] || ws.path
      }
      return ws.workspaceId || ''
    }

    function workspacePathOf(ws) {
      if (!ws) return ''
      return String(ws.path || ws.cwd || ws.root || '').trim()
    }

    function pickWorkspaceId(items, preferredId, currentWsId) {
      if (!Array.isArray(items) || items.length === 0) return ''
      if (preferredId && items.some(function (w) { return w.workspaceId === preferredId })) return preferredId
      if (currentWsId && items.some(function (w) { return w.workspaceId === currentWsId })) return currentWsId
      return items[0].workspaceId || ''
    }

    function normalizeCreatedSession(created) {
      if (typeof created === 'string') return created
      if (created && typeof created === 'object') {
        return created.sessionId || created.id || (created.session && created.session.id) || ''
      }
      return ''
    }

    function formatTimecode(sec) {
      var s = Math.max(0, Number(sec) || 0)
      var m = Math.floor(s / 60)
      var r = s - m * 60
      var rStr = r < 10 ? ('0' + r.toFixed(1)) : r.toFixed(1)
      return (m < 10 ? '0' + m : String(m)) + ':' + rStr
    }

    function detectHostTheme() {
      try {
        if (typeof document !== 'undefined') {
          var root = document.documentElement
          if (root && root.style && typeof root.style.colorScheme === 'string') {
            var cs = root.style.colorScheme.trim().toLowerCase()
            if (cs === 'dark') return 'dark'
            if (cs === 'light') return 'light'
          }
          var body = document.body
          if (body && typeof body.hasAttribute === 'function' && body.hasAttribute('data-ds-dark-theme')) {
            var val = body.getAttribute('data-ds-dark-theme')
            return (val === 'false' || val === '0') ? 'light' : 'dark'
          }
          if (root) {
            var dtRaw = (typeof root.getAttribute === 'function'
              ? (root.getAttribute('data-theme') || root.getAttribute('data-color-scheme') || '')
              : '')
            var dt = String(dtRaw).trim().toLowerCase()
            if (dt === 'dark' || (root.classList && typeof root.classList.contains === 'function' && root.classList.contains('dark'))) return 'dark'
            if (dt === 'light' || (root.classList && typeof root.classList.contains === 'function' && root.classList.contains('light'))) return 'light'
            var hasDsSource = (typeof root.hasAttribute === 'function' && root.hasAttribute('data-ds-theme-source'))
              || (typeof root.getAttribute === 'function' && Boolean(root.getAttribute('data-ds-theme-source')))
            if (hasDsSource) {
              var dsSrc = String((typeof root.getAttribute === 'function' && root.getAttribute('data-ds-theme-source')) || '').trim().toLowerCase()
              return dsSrc === 'dark' ? 'dark' : 'light'
            }
          }
        }
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
          if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
        }
      } catch (e) { /* noop */ }
      return 'light'
    }

    // --- module: src/client/controller.js ---
    // ==========================================================================
    // controller.js · 灵感片场 v2.2 核心编排控制器（物理隔离 + 草稿解耦 + 渐进门禁 + 任务树）
    // ==========================================================================

    function describeErr(err) {
      if (!err) return ''
      if (typeof err === 'string') return err
      if (typeof err.message === 'string') return err.message
      if (typeof err.error === 'string') return err.error
      return ''
    }

    function unrefSafe(t) {
      if (t && typeof t === 'object' && typeof t.unref === 'function') {
        try { t.unref() } catch (e) { /* noop */ }
      }
    }

    var DRAFT_CONFIG_KEYS = [
      'entryMode', 'rawInput', 'importedFileName', 'styleId', 'styleSnapshot', 'customTone', 'customColor',
      'aspectRatio', 'durationFeel', 'advanceMode', 'fps', 'soundEnabled', 'ragEnabled', 'workspaceId',
      'modelSelection', 'fieldSources', 'sampleRef', 'risks', 'feasibilityNote',
    ]

    function pickDraftConfig(src) {
      var out = {}
      if (!src || typeof src !== 'object') return out
      for (var i = 0; i < DRAFT_CONFIG_KEYS.length; i += 1) {
        var k = DRAFT_CONFIG_KEYS[i]
        if (src[k] !== undefined) out[k] = src[k]
      }
      return out
    }

    function createController(deps) {
      var services = deps || {}
      var getService = typeof services.get === 'function' ? services.get : function () { return undefined }
      var log = typeof services.log === 'function' ? services.log : function () {}
      var draftStore = createDraftStore(services.storage)
      var fetchImpl = typeof services.fetch === 'function'
        ? services.fetch
        : (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null)

      var disposed = false
      var hostToken = ''
      var activeSessionRef = null
      var unsubSession = null
      var unsubEvents = null
      var unsubTimeline = null
      var unsubModelSelection = null
      var unsubList = null
      var unsubCatalogEvents = []
      var unsubHostReset = null
      var unsubServiceReady = null
      var unsubNativeCatalogStore = null
      var remoteEventsSubscribed = false
      var hostResetSubscribed = false
      var serviceWatcherSubscribed = false
      var catalogSeq = 0
      var sparkSeq = 0
      var sparkAbort = null
      var vibeSeq = 0
      var vibeAbort = null
      var lastAppliedSparkPrompt = ''
      var sessionModelApplied = {} // sessionId -> signature
      var watchAbort = null
      var watchWorkspace = ''
      var exportPollTimer = null
      var runningPollTimer = null
      var bindSeq = 0
      var lastRunSawRunning = false
      var saveTimer = null
      var frameBlobUrls = {} // rel -> blobUrl
      var storySyncMeta = {} // projectId -> { lastStreamOutlineSig, lastStreamScriptSig, outlineSource, scriptSource, titleSource, lastTurnEndCount, lastArtifactTouchCount }
      var recoveringMap = {}
      var autoExportInFlight = {}

      function ensureSyncMeta(pid) {
        if (!storySyncMeta[pid]) {
          storySyncMeta[pid] = {
            lastStreamOutlineSig: '',
            lastStreamScriptSig: '',
            outlineSource: '',
            scriptSource: '',
            titleSource: '',
            lastTurnEndCount: 0,
            lastArtifactTouchCount: 0,
          }
        }
        return storySyncMeta[pid]
      }

      function stopRunningPoll() {
        if (runningPollTimer !== null) {
          clearInterval(runningPollTimer)
          runningPollTimer = null
        }
      }

      function resolveProjectDir(proj) {
        if (!proj) return ''
        var isLegacyRoot = proj.legacyRootBound === true && !hasContent(proj.projectRelDir)
        var dir = projectDirOf(proj)
        if (hasContent(dir)) return dir
        if (hasContent(proj.workspaceId)) {
          var wsObj = resolveWorkspaceById(proj.workspaceId)
          if (wsObj) {
            var wsRoot = workspacePathOf(wsObj)
            if (hasContent(wsRoot)) {
              if (isLegacyRoot) {
                patchProjectById(proj.id, function (p) {
                  return Object.assign({}, p, { workspacePath: wsRoot, projectDir: wsRoot })
                }, false)
                return wsRoot
              }
              var rel = hasContent(proj.projectRelDir) ? proj.projectRelDir : ('projects/' + proj.id)
              var computed = joinProjectPath(wsRoot, rel)
              patchProjectById(proj.id, function (p) {
                return Object.assign({}, p, { workspacePath: wsRoot, projectRelDir: rel, projectDir: computed })
              }, false)
              return computed
            }
          }
        }
        return ''
      }

      function syncProjectMetaToHost(proj) {
        if (!proj || !fetchImpl) return
        var targetDir = resolveProjectDir(proj)
        if (!hasContent(targetDir)) return
        hostPostJson('/project/meta', {
          workspace: targetDir,
          projectId: proj.id,
          projectRelDir: proj.legacyRootBound ? '' : (proj.projectRelDir || ('projects/' + proj.id)),
          sessionId: proj.sessionId || '',
          title: proj.title || '',
          entryMode: proj.entryMode || 'idea',
          advanceMode: proj.advanceMode || 'step_by_step',
          rawInput: proj.rawInput || '',
          importedFileName: proj.importedFileName || '',
          styleId: proj.styleId || 'apple_spatial',
          styleSnapshot: proj.styleSnapshot || null,
          aspectRatio: proj.aspectRatio || '16:9',
          fps: Number(proj.fps) === 30 ? 30 : 60,
          modelSelection: proj.modelSelection || null,
        }).catch(function () {})
      }

      function startRunningPoll(projectId) {
        if (disposed || runningPollTimer !== null) return
        runningPollTimer = setInterval(function () {
          if (disposed) { stopRunningPoll(); return }
          var p = projectId ? projectById(store.get().app, projectId) : activeProjectOf(store.get().app)
          if (!p || p.status !== 'running') {
            stopRunningPoll()
            return
          }
          if (hasContent(resolveProjectDir(p))) {
            refreshProjectState(p.id)
          }
        }, 2500)
        unrefSafe(runningPollTimer)
      }

      var initialApp = draftStore.loadAppState()
      var initialProj = projectById(initialApp, initialApp.activeProjectId)

      var store = createStore({
        app: initialApp,
        viewMode: (initialProj && initialProj.started) ? 'studio' : 'launch',
        workspaces: { phase: 'idle', items: [], selectedId: '' },
        modelCatalog: emptyModelCatalog(),
        sparks: emptySparkState(),
        vibeStyles: emptyVibeStylesState(),
        vibeSpinSeq: 0,
        favoriteStyles: {
          items: draftStore.loadFavoriteStyles(),
          expanded: false,
          editingFavId: '',
          loadedFromHost: false,
        },
        activeSessionRef: null,
        boundSessionId: '',
        hostStatus: 'unknown', // 'unknown' | 'online' | 'offline'
        packSnapshot: draftStore.loadPackSnapshot(),
        packHostState: null,
        liveTimeline: projectLiveStudioTimeline(null, initialProj || null),
        taskTree: summarizeTimelineProjection(null),
        frameUrls: {},
        rightView: 'chat', // 'chat' | 'trajectory'
        rightCollapsed: true,
        rightWidth: 360,
        notice: '',
        codeExpanded: false,
        diceSpinSeq: 0,
      })

      function persistApp(nextApp, immediate) {
        if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null }
        if (immediate) {
          draftStore.saveAppState(nextApp)
          return
        }
        saveTimer = setTimeout(function () {
          saveTimer = null
          if (!disposed) draftStore.saveAppState(nextApp)
        }, 180)
        unrefSafe(saveTimer)
      }

      function patchApp(updater, immediate) {
        var cur = store.get().app
        var next = updater(cur)
        if (next === cur) return
        store.set(function (s) { return Object.assign({}, s, { app: next }) })
        persistApp(next, immediate)
      }

      function patchLaunchDraft(updater, immediate) {
        patchApp(function (app) {
          var curDraft = app.launchDraft || createLaunchDraft()
          var nextDraft = updater(curDraft)
          if (nextDraft === curDraft) return app
          return Object.assign({}, app, { launchDraft: nextDraft })
        }, immediate)
      }

      function patchProjectById(pid, updater, immediate) {
        if (!pid) return
        patchApp(function (app) {
          var idx = -1
          for (var i = 0; i < app.projects.length; i += 1) {
            if (app.projects[i].id === pid) { idx = i; break }
          }
          if (idx < 0) return app
          var oldProj = app.projects[idx]
          var updated = updater(oldProj)
          if (updated === oldProj) return app
          var nextProjects = app.projects.slice()
          nextProjects[idx] = Object.assign({}, updated, { updatedAt: Date.now() })
          return Object.assign({}, app, { projects: nextProjects })
        }, immediate)
      }

      function patchActiveProject(updater, immediate) {
        var aid = store.get().app.activeProjectId
        if (!aid) return
        patchProjectById(aid, updater, immediate)
      }

      // ---- 宿主通信（双道鉴权） ----
      async function ensureHostToken(forceRefresh) {
        if (!fetchImpl) return ''
        if (hostToken && !forceRefresh) return hostToken
        try {
          var res = await fetchImpl(HOST_API_BASE + '/token', { method: 'GET', cache: 'no-store' })
          if (!res || !res.ok) {
            store.set(function (s) { return Object.assign({}, s, { hostStatus: 'offline' }) })
            return ''
          }
          var data = await res.json()
          if (data && data.ok && data.token) {
            hostToken = data.token
            var prevStatus = store.get().hostStatus
            store.set(function (s) { return Object.assign({}, s, { hostStatus: 'online' }) })
            var favState = store.get().favoriteStyles
            if (prevStatus !== 'online' && favState && favState.loadedFromHost !== true && !favSyncInFlight) {
              syncFavoriteStylesWithHost().catch(function () {})
            }
            return hostToken
          }
        } catch (e) {
          store.set(function (s) { return Object.assign({}, s, { hostStatus: 'offline' }) })
        }
        return ''
      }

      async function hostFetch(path, opts) {
        if (!fetchImpl) throw new Error('fetch unavailable')
        var needForce = !hostToken || store.get().hostStatus === 'offline'
        var tok = await ensureHostToken(needForce)
        if (!tok) throw new Error('host offline')
        var o = opts || {}
        var headers = Object.assign({}, o.headers || {}, {})
        headers[HOST_TOKEN_HEADER] = tok
        if (o.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
        var res = await fetchImpl(HOST_API_BASE + path, Object.assign({}, o, { headers: headers, cache: 'no-store' }))
        if (res && (res.status === 403 || res.status === 401)) {
          var refreshed = await ensureHostToken(true)
          if (refreshed) {
            headers[HOST_TOKEN_HEADER] = refreshed
            res = await fetchImpl(HOST_API_BASE + path, Object.assign({}, o, { headers: headers, cache: 'no-store' }))
          }
        }
        if (res && res.ok && store.get().hostStatus !== 'online') {
          store.set(function (s) { return Object.assign({}, s, { hostStatus: 'online' }) })
        }
        return res
      }

      async function hostGetJson(path) {
        var res = await hostFetch(path, { method: 'GET' })
        var data = await res.json()
        if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
        return data
      }

      async function hostPostJson(path, body, extraOpts) {
        var eo = extraOpts || {}
        var fetchOpts = { method: 'POST', body: JSON.stringify(body || {}) }
        if (eo.signal) fetchOpts.signal = eo.signal
        var res = await hostFetch(path, fetchOpts)
        var data = await res.json()
        if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
        return data
      }

      // ---- 帧缩略图 Blob 安全加载 ----
      function revokeAllFrameBlobs() {
        var keys = Object.keys(frameBlobUrls)
        for (var i = 0; i < keys.length; i += 1) {
          try {
            if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
              URL.revokeObjectURL(frameBlobUrls[keys[i]])
            }
          } catch (e) { /* noop */ }
        }
        frameBlobUrls = {}
        store.set(function (s) { return Object.assign({}, s, { frameUrls: {} }) })
      }

      async function ensureFrameBlobUrl(projectId, targetDir, rel, mtime) {
        if (!hasContent(targetDir) || !hasContent(rel) || !fetchImpl) return ''
        if (store.get().app.activeProjectId !== projectId) return ''
        var cacheKey = projectId + ':' + rel + ':' + String(mtime || 0)
        if (frameBlobUrls[cacheKey]) return frameBlobUrls[cacheKey]
        try {
          var q = '/artifact?workspace=' + encodeURIComponent(targetDir) + '&rel=' + encodeURIComponent(rel) + '&v=' + encodeURIComponent(String(mtime || Date.now()))
          var res = await hostFetch(q, { method: 'GET' })
          if (!res || !res.ok || typeof res.blob !== 'function') return ''
          if (store.get().app.activeProjectId !== projectId) return ''
          var blob = await res.blob()
          if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return ''
          var url = URL.createObjectURL(blob)
          frameBlobUrls[cacheKey] = url
          store.set(function (s) {
            if (s.app.activeProjectId !== projectId) return s
            var nextUrls = Object.assign({}, s.frameUrls)
            nextUrls[rel] = url
            return Object.assign({}, s, { frameUrls: nextUrls })
          })
          return url
        } catch (e) {
          return ''
        }
      }

      // ---- 统一项目切换/新建运行时彻底清场（零帧、零事件、零任务树残留） ----
      function stopWorkspaceWatch() {
        if (watchAbort && typeof watchAbort.abort === 'function') {
          try { watchAbort.abort() } catch (e) { /* noop */ }
        }
        watchAbort = null
        watchWorkspace = ''
      }

      function stopExportPolling() {
        if (exportPollTimer !== null) {
          clearInterval(exportPollTimer)
          exportPollTimer = null
        }
      }

      function safeRelease(ref) {
        if (ref && typeof ref.release === 'function') {
          try { ref.release() } catch (e) { /* noop */ }
        }
      }

      function cleanupSessionBinding() {
        if (typeof unsubSession === 'function') { try { unsubSession() } catch (e) { /* noop */ } }
        unsubSession = null
        if (typeof unsubEvents === 'function') { try { unsubEvents() } catch (e) { /* noop */ } }
        unsubEvents = null
        if (typeof unsubTimeline === 'function') { try { unsubTimeline() } catch (e) { /* noop */ } }
        unsubTimeline = null
        if (typeof unsubModelSelection === 'function') { try { unsubModelSelection() } catch (e) { /* noop */ } }
        unsubModelSelection = null
        if (activeSessionRef) {
          safeRelease(activeSessionRef)
          activeSessionRef = null
        }
      }

      function teardownLiveRuntime() {
        bindSeq += 1
        lastRunSawRunning = false
        stopWorkspaceWatch()
        stopExportPolling()
        stopRunningPoll()
        cleanupSessionBinding()
        revokeAllFrameBlobs()
        store.set(function (s) {
          return Object.assign({}, s, {
            activeSessionRef: null,
            boundSessionId: '',
            liveTimeline: projectLiveStudioTimeline(null, null),
            taskTree: summarizeTimelineProjection(null),
            frameUrls: {},
          })
        })
      }

      // ---- 同步实时时间线（通道 A：仅针对当前绑定会话与当前项目的隔离提取） ----
      function syncLiveTimeline(evSrc, expectedSessionId) {
        var st = store.get()
        var proj = projectById(st.app, st.app.activeProjectId)
        if (!proj) return st.liveTimeline
        if (expectedSessionId && proj.sessionId !== expectedSessionId) return st.liveTimeline

        var eventWindow = null
        if (evSrc && typeof evSrc.getSnapshot === 'function') {
          try { eventWindow = evSrc.getSnapshot() } catch (e) { eventWindow = null }
        } else if (
          activeSessionRef && st.boundSessionId === proj.sessionId
          && activeSessionRef.binding && activeSessionRef.binding.eventSource
          && typeof activeSessionRef.binding.eventSource.getSnapshot === 'function'
        ) {
          try { eventWindow = activeSessionRef.binding.eventSource.getSnapshot() } catch (e) { eventWindow = null }
        }

        var nextTimeline = projectLiveStudioTimeline(eventWindow, proj)

        // Channel A: Auto-fill proj.outline / proj.script whenever AI writes valid JSON in this project's session
        var extracted = nextTimeline && nextTimeline.extractedStory ? nextTimeline.extractedStory : null
        if (extracted && proj && hasContent(proj.sessionId) && (!expectedSessionId || proj.sessionId === expectedSessionId)) {
          var meta = ensureSyncMeta(proj.id)
          var patch = null
          var titleUpdated = false
          if (extracted.outline && extracted.outlineSig && extracted.outlineSig !== meta.lastStreamOutlineSig) {
            meta.lastStreamOutlineSig = extracted.outlineSig
            if (!proj.outline || meta.outlineSource !== 'user' || proj.status === 'running') {
              meta.outlineSource = 'stream'
              patch = patch || {}
              patch.outline = extracted.outline
              if (extracted.outline.title && extracted.outline.title !== '未命名灵感短片' && meta.titleSource !== 'user') {
                patch.title = extracted.outline.title
                titleUpdated = true
              }
            }
          }
          if (extracted.script && extracted.scriptSig && extracted.scriptSig !== meta.lastStreamScriptSig) {
            meta.lastStreamScriptSig = extracted.scriptSig
            if (!proj.script || meta.scriptSource !== 'user' || proj.status === 'running') {
              meta.scriptSource = 'stream'
              patch = patch || {}
              patch.script = sanitizeScriptObj(extracted.script, proj.styleId, proj)
              patch.maxUnlockedStep = highestStep(proj.maxUnlockedStep, 'script')
              if (extracted.script.title && extracted.script.title !== '未命名灵感短片' && meta.titleSource !== 'user') {
                patch.title = extracted.script.title
                titleUpdated = true
              }
            }
          }
          if (patch) {
            patchProjectById(proj.id, function (p) { return Object.assign({}, p, patch) }, true)
            if (titleUpdated) {
              var updatedForMeta = projectById(store.get().app, proj.id)
              if (updatedForMeta) syncProjectMetaToHost(updatedForMeta)
            }
          }
          var sig = nextTimeline && nextTimeline.syncSignal ? nextTimeline.syncSignal : null
          if (sig) {
            var shouldSyncDisk = false
            if (sig.turnEndCount > meta.lastTurnEndCount) {
              meta.lastTurnEndCount = sig.turnEndCount
              shouldSyncDisk = true
            }
            if (sig.artifactTouchCount > meta.lastArtifactTouchCount) {
              meta.lastArtifactTouchCount = sig.artifactTouchCount
              shouldSyncDisk = true
            }
            if (shouldSyncDisk && hasContent(resolveProjectDir(proj))) {
              refreshProjectState(proj.id)
            }
          }
        }

        store.set(function (s) { return Object.assign({}, s, { liveTimeline: nextTimeline }) })
        return nextTimeline
      }

      // ---- 隐形读取当前会话绑定模型 ----
      function readSilentModelSelection(sessionId) {
        try {
          if (activeSessionRef && activeSessionRef.binding && activeSessionRef.binding.session && activeSessionRef.binding.session.projections && typeof activeSessionRef.binding.session.projections.faceOf === 'function') {
            var face = activeSessionRef.binding.session.projections.faceOf('modelSelection')
            if (face && typeof face.getSnapshot === 'function') {
              var snap = face.getSnapshot()
              var inner = (snap && typeof snap === 'object' && snap.next && typeof snap.next === 'object') ? snap.next : snap
              if (inner && (inner.model || inner.provider)) return inner
            }
          }
        } catch (e) { /* noop */ }
        try {
          var dirs = getService('modelDirectories')
          if (dirs && typeof dirs.directoryFor === 'function' && hasContent(sessionId)) {
            var dir = dirs.directoryFor(sessionId)
            var dSnap = dir && typeof dir.getSnapshot === 'function' ? dir.getSnapshot() : null
            if (dSnap && dSnap.current) return dSnap.current
          }
        } catch (e) { /* noop */ }
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (proj && proj.modelSelection && (proj.modelSelection.model || proj.modelSelection.provider)) {
          return proj.modelSelection
        }
        return null
      }

      // ---- DSH 全局模型目录加载、订阅与会话模型锁定 ----
      var MODEL_CATALOG_EVENTS = [
        'llm/adapters-updated',
        'llm/models-updated',
        'settings/document-updated',
        'credentials/record-updated',
        'credentials/reference-updated',
      ]

      function modelSelectionSig(sel) {
        if (!sel || !hasContent(sel.provider) || !hasContent(sel.model)) return ''
        return sel.provider + '/' + sel.model + ':' + (sel.reasoningEffort || '')
      }

      function formatModelSelectError(res) {
        var errObj = res && res.error
        var code = errObj && typeof errObj === 'object' ? String(errObj.code || '') : ''
        var msg = describeErr(errObj || res)
        if (code === 'session/writer-held') return '当前会话正在由其他窗口写入，无法切换执行模型，请稍后重试。'
        if (code === 'session/model-unavailable') return '所选模型当前不可用' + (msg ? ('：' + msg) : '，请重新选择可用模型。')
        if (msg) return '切换执行模型失败：' + msg
        return '切换执行模型失败，请重新选择可用模型。'
      }

      function getRemoteModels() {
        try {
          var direct = getService('remote.models')
          if (direct && typeof direct.catalog === 'function') return direct
        } catch (e) { /* noop */ }
        try {
          var remote = getService('remote')
          if (remote && remote.models && typeof remote.models.catalog === 'function') return remote.models
        } catch (e) { /* Cordis throws when reading remote.models without inject */ }
        return null
      }

      function getRemoteSession() {
        try {
          var direct = getService('remote.session')
          if (direct && typeof direct.selectModel === 'function') return direct
        } catch (e) { /* noop */ }
        try {
          var remote = getService('remote')
          if (remote && remote.session && typeof remote.session.selectModel === 'function') return remote.session
        } catch (e) { /* Cordis throws when reading remote.session without inject */ }
        return null
      }

      function getNativeCatalogDirectory() {
        try {
          var dirs = getService('modelDirectories')
          if (dirs && dirs.catalog && typeof dirs.catalog === 'object') return dirs.catalog
        } catch (e) { /* noop */ }
        return null
      }

      function applyNormalizedCatalog(raw) {
        var localeSvc = null
        try { localeSvc = getService('locale') } catch (e) { localeSvc = null }
        var normalized = normalizeModelCatalogResponse(raw, localeSvc, services.t)
        var cur = store.get().modelCatalog
        try {
          if (cur && JSON.stringify(cur) === JSON.stringify(normalized)) return cur
        } catch (e) { /* ignore stringify error */ }
        store.set(function (s) { return Object.assign({}, s, { modelCatalog: normalized }) })
        return normalized
      }

      function syncFromNativeCatalogStore(nativeCat) {
        if (!nativeCat || !nativeCat.store || typeof nativeCat.store.getSnapshot !== 'function') return false
        try {
          var snap = nativeCat.store.getSnapshot()
          if (snap && snap.status === 'ready' && snap.value) {
            applyNormalizedCatalog(snap.value)
            return true
          }
          if (snap && snap.status === 'error' && snap.error) {
            var cur = store.get().modelCatalog || emptyModelCatalog()
            store.set(function (s) {
              return Object.assign({}, s, {
                modelCatalog: {
                  status: 'error',
                  defaultSelection: cur.defaultSelection || null,
                  groups: cur.groups || [],
                  failures: cur.failures || [],
                  error: describeErr(snap.error) || '模型目录加载失败',
                },
              })
            })
          }
        } catch (e) { /* noop */ }
        return false
      }

      async function refreshModelCatalog(force) {
        var cur = store.get().modelCatalog || emptyModelCatalog()
        if (!force && cur.status === 'loading') return cur
        subscribeModelCatalogUpdates()

        var modelsSvc = getRemoteModels()
        var nativeCat = getNativeCatalogDirectory()
        if (!modelsSvc && !nativeCat) {
          var unavail = {
            status: 'unavailable',
            defaultSelection: null,
            groups: [],
            failures: [],
            error: '',
          }
          store.set(function (s) { return Object.assign({}, s, { modelCatalog: unavail }) })
          return unavail
        }

        var seq = ++catalogSeq
        if (cur.status !== 'ready') {
          store.set(function (s) {
            return Object.assign({}, s, {
              modelCatalog: Object.assign({}, cur, { status: 'loading', error: '' }),
            })
          })
        }
        try {
          var raw = null
          if (modelsSvc) {
            raw = await modelsSvc.catalog()
          } else if (nativeCat) {
            if (force && typeof nativeCat.invalidate === 'function') {
              try { nativeCat.invalidate(false) } catch (e) { /* noop */ }
            }
            if (typeof nativeCat.load === 'function') {
              raw = await nativeCat.load()
            } else if (nativeCat.store && typeof nativeCat.store.getSnapshot === 'function') {
              var snap = nativeCat.store.getSnapshot()
              raw = snap && snap.value ? snap.value : null
            }
          }
          if (disposed || seq !== catalogSeq) return store.get().modelCatalog
          if (!raw) {
            var emptyErr = {
              status: 'error',
              defaultSelection: cur.defaultSelection || null,
              groups: cur.groups || [],
              failures: cur.failures || [],
              error: '模型目录返回为空',
            }
            store.set(function (s) { return Object.assign({}, s, { modelCatalog: emptyErr }) })
            return emptyErr
          }
          return applyNormalizedCatalog(raw)
        } catch (err) {
          if (disposed || seq !== catalogSeq) return store.get().modelCatalog
          var errCat = {
            status: 'error',
            defaultSelection: cur.defaultSelection || null,
            groups: cur.groups || [],
            failures: cur.failures || [],
            error: describeErr(err) || '模型目录加载失败',
          }
          store.set(function (s) { return Object.assign({}, s, { modelCatalog: errCat }) })
          return errCat
        }
      }

      function subscribeModelCatalogUpdates() {
        if (!remoteEventsSubscribed) {
          var remote = null
          try { remote = getService('remote') } catch (e) { remote = null }
          if (remote && typeof remote.$on === 'function') {
            remoteEventsSubscribed = true
            for (var i = 0; i < MODEL_CATALOG_EVENTS.length; i += 1) {
              try {
                var off = remote.$on(MODEL_CATALOG_EVENTS[i], function () {
                  if (!disposed) refreshModelCatalog(true).catch(function () {})
                })
                if (typeof off === 'function') unsubCatalogEvents.push(off)
              } catch (e) { /* ignore unsupported event */ }
            }
          }
        }

        if (!unsubNativeCatalogStore) {
          var nativeCat = getNativeCatalogDirectory()
          if (nativeCat && nativeCat.store && typeof nativeCat.store.subscribe === 'function') {
            try {
              unsubNativeCatalogStore = nativeCat.store.subscribe(function () {
                if (!disposed) syncFromNativeCatalogStore(nativeCat)
              })
              syncFromNativeCatalogStore(nativeCat)
            } catch (e) { /* noop */ }
          }
        }

        if (!hostResetSubscribed && typeof services.onHostReset === 'function') {
          hostResetSubscribed = true
          try {
            var offReset = services.onHostReset(function () {
              if (!disposed) refreshModelCatalog(true).catch(function () {})
            })
            if (typeof offReset === 'function') unsubHostReset = offReset
          } catch (e) { /* noop */ }
        }

        if (!serviceWatcherSubscribed && typeof services.onServiceReady === 'function') {
          serviceWatcherSubscribed = true
          try {
            var offSvc = services.onServiceReady(function (name) {
              if (disposed) return
              if (name === 'remote' || name === 'remote.models' || name === 'remote.session' || name === 'modelDirectories') {
                subscribeModelCatalogUpdates()
                var cur = store.get().modelCatalog || emptyModelCatalog()
                if (name === 'remote.models' || name === 'modelDirectories' || cur.status !== 'ready') {
                  refreshModelCatalog(true).catch(function () {})
                }
              }
            })
            if (typeof offSvc === 'function') unsubServiceReady = offSvc
          } catch (e) { /* noop */ }
        }
      }

      function setDraftModelSelection(selection) {
        var normalized = normalizeModelSelection(selection)
        if (normalized) {
          var cat = store.get().modelCatalog
          var hit = findModelInCatalog(cat, normalized.provider, normalized.model)
          if (hit) {
            normalized.modelName = hit.model.name
            normalized.providerName = hit.group.name
            if (!hasContent(normalized.reasoningEffort) && hit.model.reasoning && hasContent(hit.model.reasoning.defaultEffort)) {
              normalized.reasoningEffort = hit.model.reasoning.defaultEffort
            }
          }
        }
        patchLaunchDraft(function (d) {
          return Object.assign({}, d, { modelSelection: normalized })
        }, true)
        return normalized
      }

      async function applyModelSelectionToSession(sessionId, selection, sessionRef) {
        var norm = normalizeModelSelection(selection)
        if (!hasContent(sessionId) || !norm) return { ok: true, skipped: true }
        var payload = { provider: norm.provider, model: norm.model }
        if (hasContent(norm.reasoningEffort)) payload.reasoningEffort = norm.reasoningEffort

        var sig = modelSelectionSig(norm)
        var attempted = false
        var res = null

        // Priority 1: DSH native modelDirectories so the chat drawer picker stays in sync
        try {
          var dirs = getService('modelDirectories')
          if (dirs && typeof dirs.directoryFor === 'function') {
            var dir = dirs.directoryFor(sessionId)
            if (dir && typeof dir.select === 'function') {
              attempted = true
              res = await dir.select(payload)
            }
          }
        } catch (dirErr) {
          // Directory scope may not be ready; fall through to direct RPC
          attempted = false
          res = null
          log('modelDirectories.select fallback', dirErr)
        }

        // Priority 2: Direct remote.session.selectModel RPC (dotted service safe)
        if (!attempted) {
          var sessionRpc = getRemoteSession()
          if (sessionRpc && typeof sessionRpc.selectModel === 'function') {
            try {
              attempted = true
              res = await sessionRpc.selectModel(Object.assign({ sessionId: sessionId }, payload))
            } catch (rpcErr) {
              return { ok: false, error: formatModelSelectError(rpcErr) }
            }
          }
        }

        // Priority 3: Test/legacy session.selectModel handle
        if (!attempted) {
          var boundSess = sessionRef && sessionRef.binding && sessionRef.binding.session
          if (boundSess && typeof boundSess.selectModel === 'function') {
            try {
              attempted = true
              res = await boundSess.selectModel(payload)
            } catch (sessErr) {
              return { ok: false, error: formatModelSelectError(sessErr) }
            }
          }
        }

        if (!attempted) {
          return { ok: true, skipped: true }
        }
        if (res && res.ok === false) {
          var errCode = res.error && typeof res.error === 'object' ? String(res.error.code || '') : ''
          return { ok: false, code: errCode, error: formatModelSelectError(res) }
        }
        sessionModelApplied[sessionId] = sig
        return { ok: true, selection: norm }
      }

      // ---- 宿主 fs.watch + NDJSON 实时显影流（严格绑定到项目独立目录） ----
      function applyWatchEvent(projectId, targetDir, ev) {
        if (!ev || typeof ev !== 'object') return
        if (!projectById(store.get().app, projectId)) return
        if (ev.type === 'story_ready') {
          var meta = ensureSyncMeta(projectId)
          if (ev.kind === 'outline' && ev.data) {
            meta.outlineSource = 'disk'
            patchProjectById(projectId, function (p) {
              var normOut = sanitizeOutlineObj(ev.data, p.styleId) || ev.data
              return Object.assign({}, p, {
                title: normOut.title || p.title,
                outline: normOut,
              })
            }, true)
          } else if (ev.kind === 'script' && ev.data) {
            meta.scriptSource = 'disk'
            patchProjectById(projectId, function (p) {
              var normSc = sanitizeScriptObj(ev.data, p.styleId, p) || ev.data
              return Object.assign({}, p, {
                title: normSc.title || p.title,
                script: normSc,
                maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
              })
            }, true)
          }
          if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
        } else if (ev.type === 'stage_updated') {
          patchProjectById(projectId, function (p) {
            var shouldRevealStage = p.activeStep !== 'stage' && (p.advanceMode === 'direct' || p.activeStep === 'stage')
            return Object.assign({}, p, {
              stageReady: true,
              stageMtime: ev.mtime || Date.now(),
              entryUrl: ev.entryUrl || p.entryUrl,
              maxUnlockedStep: highestStep(p.maxUnlockedStep, 'stage'),
              activeStep: shouldRevealStage ? 'stage' : p.activeStep,
            })
          }, true)
          if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
        } else if (ev.type === 'frame_ready') {
          patchProjectById(projectId, function (p) {
            var nextFrames = (Array.isArray(p.frames) ? p.frames : []).slice()
            var found = false
            for (var i = 0; i < nextFrames.length; i += 1) {
              if (nextFrames[i].rel === ev.rel) {
                nextFrames[i] = Object.assign({}, nextFrames[i], ev)
                found = true
                break
              }
            }
            if (!found) nextFrames.push(ev)
            nextFrames.sort(function (a, b) { return (a.index || 0) - (b.index || 0) })
            return Object.assign({}, p, { frames: nextFrames })
          }, false)
          ensureFrameBlobUrl(projectId, targetDir, ev.rel, ev.mtime)
          if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
        } else if (ev.type === 'video_ready' && ev.finalVideo) {
          patchProjectById(projectId, function (p) {
            var nextJob = p.exportJob && p.exportJob.status === 'running'
              ? Object.assign({}, p.exportJob, { status: 'done', percent: 100, bytes: ev.finalVideo.bytes || 0, finishedAt: new Date().toISOString() })
              : p.exportJob
            return Object.assign({}, p, {
              finalVideo: ev.finalVideo,
              exportJob: nextJob,
            })
          }, true)
          if (store.get().app.activeProjectId === projectId) {
            stopExportPolling()
            syncLiveTimeline()
          }
        }
      }

      async function startWorkspaceWatch(projectId, targetDir) {
        if (!hasContent(targetDir) || !fetchImpl) return
        if (watchWorkspace === targetDir && watchAbort) return
        stopWorkspaceWatch()
        watchWorkspace = targetDir
        var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
        watchAbort = ac
        try {
          var res = await hostFetch('/project/watch?workspace=' + encodeURIComponent(targetDir), {
            method: 'GET',
            signal: ac ? ac.signal : undefined,
          })
          if (!res || !res.ok || !res.body || typeof res.body.getReader !== 'function') return
          var reader = res.body.getReader()
          var decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null
          var buffer = ''
          while (!disposed && watchAbort === ac) {
            var chunk = await reader.read()
            if (chunk.done) break
            buffer += decoder ? decoder.decode(chunk.value, { stream: true }) : String(chunk.value || '')
            var nl = buffer.indexOf('\n')
            while (nl >= 0) {
              var line = buffer.slice(0, nl).trim()
              buffer = buffer.slice(nl + 1)
              if (line && watchAbort === ac) {
                try {
                  applyWatchEvent(projectId, targetDir, JSON.parse(line))
                } catch (e) { /* skip malformed line */ }
              }
              nl = buffer.indexOf('\n')
            }
          }
        } catch (e) {
          // Aborted or offline — ignore quietly
        }
      }

      function applyHostProjectState(projectId, data) {
        if (!data || !data.ok) return
        if (!projectById(store.get().app, projectId)) return
        var meta = ensureSyncMeta(projectId)
        if (data.outline) meta.outlineSource = 'disk'
        if (data.script) meta.scriptSource = 'disk'
        patchProjectById(projectId, function (p) {
          var nextMax = p.maxUnlockedStep || 'outline'
          if (data.script) nextMax = highestStep(nextMax, 'script')
          if (data.stageReady) nextMax = highestStep(nextMax, 'stage')
          return Object.assign({}, p, {
            title: (data.script && data.script.title) || (data.outline && data.outline.title) || (data.project && data.project.title) || p.title,
            modelSelection: data.project && data.project.modelSelection ? (normalizeModelSelection(data.project.modelSelection) || p.modelSelection) : p.modelSelection,
            styleSnapshot: data.project && data.project.styleSnapshot ? (normalizeStyleSnapshot(data.project.styleSnapshot, p.styleId) || p.styleSnapshot) : p.styleSnapshot,
            fieldSources: data.project && data.project.fieldSources ? normalizeFieldSources(data.project.fieldSources) : p.fieldSources,
            sampleRef: data.project && data.project.sampleRef ? (normalizeSampleRef(data.project.sampleRef) || p.sampleRef) : p.sampleRef,
            risks: data.project && Array.isArray(data.project.risks) ? normalizeRisks(data.project.risks) : p.risks,
            feasibilityNote: (data.project && typeof data.project.feasibilityNote === 'string' && data.project.feasibilityNote.trim()) ? data.project.feasibilityNote : p.feasibilityNote,
            outline: data.outline ? (sanitizeOutlineObj(data.outline, p.styleId) || data.outline) : p.outline,
            script: data.script ? sanitizeScriptObj(data.script, p.styleId, Object.assign({}, data.project || p, { outline: data.outline || p.outline })) : p.script,
            stageReady: Boolean(data.stageReady),
            stageMtime: Number(data.stageMtime || 0),
            entryUrl: data.entryUrl || p.entryUrl,
            frames: Array.isArray(data.frames) ? data.frames : p.frames,
            contactSheetRel: data.contactSheetRel || '',
            verifyReport: data.verifyReport || p.verifyReport,
            finalVideo: data.finalVideo || p.finalVideo,
            audioReady: data.audioReady !== undefined ? Boolean(data.audioReady) : Boolean(p.audioReady),
            versions: Array.isArray(data.versions) ? data.versions : p.versions,
            exportJob: data.exportJob || p.exportJob,
            maxUnlockedStep: nextMax,
          })
        }, true)
        if (Array.isArray(data.frames) && store.get().app.activeProjectId === projectId) {
          data.frames.forEach(function (f) {
            if (f && f.rel) ensureFrameBlobUrl(projectId, data.workspace, f.rel, f.mtime)
          })
        }
        if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
      }

      async function refreshProjectState(projectIdOverride) {
        var proj = projectIdOverride ? projectById(store.get().app, projectIdOverride) : projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return null
        var targetDir = resolveProjectDir(proj)
        if (!hasContent(targetDir)) return null
        var wasOffline = store.get().hostStatus === 'offline'
        try {
          var data = await hostGetJson('/project/state?workspace=' + encodeURIComponent(targetDir))
          applyHostProjectState(proj.id, data)
          if ((wasOffline || !watchAbort) && store.get().app.activeProjectId === proj.id) {
            startWorkspaceWatch(proj.id, targetDir)
          }
          return data
        } catch (e) {
          return null
        }
      }

      // ---- 拆片能力包（后台静默联动，完整兼容 dsh-code-film-study） ----
      async function fetchPackState() {
        try {
          var data = await hostGetJson('/pack/state')
          store.set(function (s) {
            var nextSnap = data.snapshot || s.packSnapshot
            if (data.snapshot) draftStore.savePackSnapshot(data.snapshot)
            return Object.assign({}, s, { packHostState: data, packSnapshot: nextSnap })
          })
          return data
        } catch (e) {
          return null
        }
      }

      async function importPackHost(sourcePath) {
        var data = await hostPostJson('/pack/import', { sourcePath: sourcePath || 'knowledge/sample-pack-v0.1.0' })
        if (data && data.state && data.state.snapshot) {
          draftStore.savePackSnapshot(data.state.snapshot)
          store.set(function (s) { return Object.assign({}, s, { packHostState: data.state, packSnapshot: data.state.snapshot }) })
        }
        return data
      }

      async function rollbackPackHost(targetVersion) {
        var data = await hostPostJson('/pack/rollback', { targetVersion: targetVersion || '' })
        if (data && data.state) {
          if (data.state.snapshot) draftStore.savePackSnapshot(data.state.snapshot)
          store.set(function (s) { return Object.assign({}, s, { packHostState: data.state, packSnapshot: data.state.snapshot || s.packSnapshot }) })
        }
        return data
      }

      async function runSelfTestHost() {
        var data = await hostPostJson('/pack/self-test', {})
        if (data && data.state) {
          store.set(function (s) { return Object.assign({}, s, { packHostState: data.state }) })
        }
        return data
      }

      // ---- 工作区与会话绑定 ----
      function refreshWorkspaces() {
        var wsSvc = null
        try { wsSvc = getService('workspaces') } catch (e) { wsSvc = null }
        var snap = null
        try {
          snap = wsSvc && wsSvc.list && typeof wsSvc.list.getSnapshot === 'function' ? wsSvc.list.getSnapshot() : null
        } catch (e) { snap = null }
        if (!snap) {
          store.set(function (s) { return Object.assign({}, s, { workspaces: { phase: 'unavailable', items: [], selectedId: '' } }) })
          return
        }
        var items = Array.isArray(snap.items) ? snap.items : []
        var draft = store.get().app.launchDraft || createLaunchDraft()
        var picked = pickWorkspaceId(items, draft.workspaceId || draftStore.loadWorkspaceId(), '')
        store.set(function (s) {
          return Object.assign({}, s, {
            workspaces: { phase: snap.phase || 'ready', items: items, selectedId: picked },
          })
        })
      }

      function handleSessionRunningState(sessionId, running, lastErr) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj || proj.sessionId !== sessionId) return
        if (running) {
          lastRunSawRunning = true
          if (proj.status !== 'running') {
            patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'running', statusError: '' }) }, true)
          }
          startRunningPoll(proj.id)
          return
        }
        if (lastErr) {
          lastRunSawRunning = false
          stopRunningPoll()
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(lastErr) }) }, true)
          return
        }
        if (proj.status === 'running' && lastRunSawRunning) {
          lastRunSawRunning = false
          stopRunningPoll()
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'ready', statusError: '' }) }, true)
          refreshProjectState(proj.id).then(function (st) {
            return ensureAutoMp4Output(proj.id, st)
          }).catch(function () {})
        }
      }

      async function bindSession(sessionId) {
        var seq = ++bindSeq
        cleanupSessionBinding()
        store.set(function (s) { return Object.assign({}, s, { activeSessionRef: null, boundSessionId: '', taskTree: summarizeTimelineProjection(null) }) })
        if (!hasContent(sessionId)) return null
        var sessionsSvc = getService('sessions')
        if (!sessionsSvc || typeof sessionsSvc.retain !== 'function') return null

        var ref = null
        try {
          ref = sessionsSvc.retain(sessionId, { source: 'controllerOperation' })
          if (ref && ref.ready && typeof ref.ready.then === 'function') await ref.ready
        } catch (err) {
          log('retain session failed', err)
          safeRelease(ref)
          return null
        }
        if (disposed || seq !== bindSeq) { safeRelease(ref); return null }

        activeSessionRef = ref
        var evSrc = ref && ref.binding ? (ref.binding.eventSource || (ref.binding.session && ref.binding.session.eventSource)) : null

        if (ref && ref.binding && ref.binding.session && typeof ref.binding.session.subscribe === 'function') {
          unsubSession = ref.binding.session.subscribe(function () {
            if (seq !== bindSeq) return
            var sn = ref.binding.session.getSnapshot()
            if (sn) handleSessionRunningState(sessionId, sn.running === true, sn.lastAgentError || sn.promptError)
            syncLiveTimeline(evSrc, sessionId)
          })
          try {
            var initSnap = typeof ref.binding.session.getSnapshot === 'function' ? ref.binding.session.getSnapshot() : null
            var curProj = projectById(store.get().app, store.get().app.activeProjectId)
            if (initSnap && curProj && curProj.sessionId === sessionId) {
              if (initSnap.running === true) {
                lastRunSawRunning = true
                startRunningPoll(curProj.id)
              } else if (curProj.status === 'running') {
                lastRunSawRunning = false
                stopRunningPoll()
                patchProjectById(curProj.id, function (p) { return Object.assign({}, p, { status: 'ready', statusError: '' }) }, true)
                refreshProjectState(curProj.id).then(function (st) {
                  return ensureAutoMp4Output(curProj.id, st)
                }).catch(function () {})
              }
            }
          } catch (e) { /* noop */ }
        }
        if (evSrc && typeof evSrc.subscribe === 'function') {
          unsubEvents = evSrc.subscribe(function () {
            if (seq !== bindSeq) return
            syncLiveTimeline(evSrc, sessionId)
          })
        }

        // Subscribe to DSH native @deepseek-ai/dsh-timeline projection
        var syncTaskTree = function (face) {
          if (seq !== bindSeq) return
          try {
            var raw = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : null
            store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(raw) }) })
          } catch (e) { /* noop */ }
        }
        try {
          var projs = ref && ref.binding && ref.binding.session && ref.binding.session.projections
          var tlFace = projs && typeof projs.faceOf === 'function' ? projs.faceOf('timeline') : null
          if (tlFace) {
            syncTaskTree(tlFace)
            if (typeof tlFace.subscribe === 'function') {
              unsubTimeline = tlFace.subscribe(function () { syncTaskTree(tlFace) })
            }
          } else {
            store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(null) }) })
          }
        } catch (e) {
          store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(null) }) })
        }

        // Subscribe to DSH native modelSelection projection for bidirectional sync
        var syncModelProjection = function (face) {
          if (seq !== bindSeq) return
          try {
            var raw = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : null
            var inner = (raw && typeof raw === 'object' && raw.next && typeof raw.next === 'object') ? raw.next : raw
            var norm = normalizeModelSelection(inner)
            if (!norm) return
            var cat = store.get().modelCatalog
            var hit = findModelInCatalog(cat, norm.provider, norm.model)
            if (hit) {
              norm.modelName = hit.model.name
              norm.providerName = hit.group.name
            }
            var curProj = projectById(store.get().app, store.get().app.activeProjectId)
            if (!curProj || curProj.sessionId !== sessionId) return
            if (modelSelectionSig(curProj.modelSelection) === modelSelectionSig(norm) && (curProj.modelSelection && curProj.modelSelection.modelName === norm.modelName)) return
            sessionModelApplied[sessionId] = modelSelectionSig(norm)
            patchProjectById(curProj.id, function (p) {
              return Object.assign({}, p, { modelSelection: norm })
            }, true)
            var updatedProj = projectById(store.get().app, curProj.id)
            if (updatedProj) syncProjectMetaToHost(updatedProj)
          } catch (e) { /* noop */ }
        }
        try {
          var mProjs = ref && ref.binding && ref.binding.session && ref.binding.session.projections
          var mFace = mProjs && typeof mProjs.faceOf === 'function' ? mProjs.faceOf('modelSelection') : null
          if (mFace) {
            syncModelProjection(mFace)
            if (typeof mFace.subscribe === 'function') {
              unsubModelSelection = mFace.subscribe(function () { syncModelProjection(mFace) })
            }
          }
        } catch (e) { /* noop */ }

        store.set(function (s) { return Object.assign({}, s, { activeSessionRef: activeSessionRef, boundSessionId: sessionId }) })
        syncLiveTimeline(evSrc, sessionId)
        return ref
      }

      async function createAndSendPrompt(proj, promptText) {
        var sessionsSvc = getService('sessions')
        if (!sessionsSvc) return { ok: false, error: 'sessions 服务不可用' }
        var sessionId = proj.sessionId
        if (!hasContent(sessionId)) {
          if (typeof sessionsSvc.create !== 'function') return { ok: false, error: '无法创建会话' }
          var created = await sessionsSvc.create(hasContent(proj.workspaceId) ? { workspaceId: proj.workspaceId } : {})
          sessionId = normalizeCreatedSession(created)
          if (!hasContent(sessionId)) return { ok: false, error: '创建会话返回异常' }
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { sessionId: sessionId }) }, true)
          var withSid = projectById(store.get().app, proj.id)
          if (withSid) syncProjectMetaToHost(withSid)
        }

        var ref = activeSessionRef && store.get().boundSessionId === sessionId ? activeSessionRef : await bindSession(sessionId)

        // Strictly lock the project's chosen model BEFORE calling session.prompt
        var latestProj = projectById(store.get().app, proj.id) || proj
        var desiredSel = normalizeModelSelection(latestProj.modelSelection)
        if (desiredSel) {
          var desiredSig = modelSelectionSig(desiredSel)
          if (sessionModelApplied[sessionId] !== desiredSig) {
            var lockRes = await applyModelSelectionToSession(sessionId, desiredSel, ref)
            if (!lockRes || lockRes.ok === false) {
              var lockErr = (lockRes && lockRes.error) || '切换执行模型失败，请重新选择可用模型。'
              stopRunningPoll()
              patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: lockErr }) }, true)
              store.set(function (s) { return Object.assign({}, s, { notice: lockErr }) })
              return { ok: false, code: lockRes && lockRes.code, error: lockErr }
            }
          }
        }

        lastRunSawRunning = false
        patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'running', statusError: '' }) }, true)
        var targetDir = resolveProjectDir(proj)
        if (store.get().hostStatus === 'offline' || !hostToken) {
          ensureHostToken(true).then(function (tok) {
            if (tok && hasContent(targetDir) && store.get().app.activeProjectId === proj.id) {
              startWorkspaceWatch(proj.id, targetDir)
            }
          }).catch(function () {})
        }
        startRunningPoll(proj.id)

        try {
          var res
          if (ref && ref.binding && ref.binding.session && typeof ref.binding.session.prompt === 'function') {
            res = await ref.binding.session.prompt([{ type: 'text', text: promptText }], 'queue')
          } else if (typeof sessionsSvc.using === 'function') {
            res = await sessionsSvc.using(sessionId, { source: 'controllerOperation' }, function (r) {
              return r.binding.session.prompt([{ type: 'text', text: promptText }], 'queue')
            })
          } else {
            return { ok: false, error: '会话发送接口不可用' }
          }
          if (res && res.ok === false) {
            stopRunningPoll()
            patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(res) }) }, true)
            return { ok: false, error: describeErr(res) }
          }
          return { ok: true, sessionId: sessionId }
        } catch (err) {
          stopRunningPoll()
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(err) }) }, true)
          return { ok: false, error: describeErr(err) }
        }
      }

      // ---- 启动台草稿箱操作（严格仅写 app.launchDraft，绝不修改任何历史项目！） ----
      function resolveWorkspaceById(wsId) {
        var items = store.get().workspaces.items || []
        for (var i = 0; i < items.length; i += 1) {
          if (items[i].workspaceId === wsId) return items[i]
        }
        return items[0] || null
      }

      function setDraftField(field, value) {
        patchLaunchDraft(function (d) {
          var next = Object.assign({}, d)
          var fs = normalizeFieldSources(d.fieldSources)
          next[field] = value
          if (field === 'rawInput') {
            var strVal = String(value || '')
            fs.rawInput = 'user'
            if (!strVal.trim()) {
              lastAppliedSparkPrompt = ''
              next.risks = []
              next.feasibilityNote = ''
              if (d.sampleRef && d.sampleRef.vibeId) {
                next.sampleRef = {
                  sparkId: '', motifId: '', heroType: '', mechanismId: '', paletteId: '',
                  vibeId: d.sampleRef.vibeId, source: '', vibeSource: d.sampleRef.vibeSource || '',
                  modelLabel: '', minSeconds: 0, edited: false,
                }
              } else {
                next.sampleRef = null
              }
            } else if (d.sampleRef && hasContent(d.sampleRef.sparkId)) {
              var editedNow = strVal.trim() !== String(lastAppliedSparkPrompt || '').trim()
              next.sampleRef = Object.assign({}, d.sampleRef, { edited: editedNow || d.sampleRef.edited === true })
            }
          } else if (field === 'styleId' || field === 'customTone' || field === 'customColor') {
            fs.style = 'user'
            if (field === 'styleId' && hasContent(value)) {
              next.sampleRef = Object.assign({}, d.sampleRef || {}, {
                vibeId: String(value).trim(),
                vibeSource: 'preset',
              })
            }
          } else if (field === 'aspectRatio') {
            fs.aspectRatio = 'user'
          } else if (field === 'durationFeel') {
            fs.durationFeel = 'user'
          }
          next.fieldSources = fs
          return next
        }, field === 'workspaceId' || field === 'styleId' || field === 'entryMode' || field === 'advanceMode')
        if (field === 'workspaceId') {
          draftStore.saveWorkspaceId(value)
          reconcileWorkspaceProjects(value).catch(function () {})
        }
      }

      function isPromptFromSparks(rawText, sparkState) {
        var t = String(rawText || '').trim()
        if (!t) return false
        if (lastAppliedSparkPrompt && t === lastAppliedSparkPrompt) return true
        var list = (sparkState && Array.isArray(sparkState.items)) ? sparkState.items : []
        for (var i = 0; i < list.length; i += 1) {
          var sp = list[i]
          if (sp && (t === String(sp.prompt || '').trim() || t === String(sp.text || '').trim())) return true
        }
        return false
      }

      function applySparkToDraft(spark, meta) {
        if (!spark || typeof spark !== 'object') return null
        var m = meta || {}
        var curSparks = store.get().sparks || emptySparkState()
        var promptText = String(spark.prompt || spark.text || '').trim()
        var vr = spark.visualRef && typeof spark.visualRef === 'object' ? spark.visualRef : {}
        var pal = Array.isArray(vr.palette) ? vr.palette : []
        var accentColor = (typeof pal[2] === 'string' && /^#[0-9a-fA-F]{6}$/.test(pal[2])) ? pal[2] : ''
        var sparkSource = hasContent(m.source) ? String(m.source).trim() : (curSparks.source || 'procedural')
        var sparkModelLabel = hasContent(m.modelLabel) ? String(m.modelLabel).trim() : (curSparks.modelLabel || '')
        lastAppliedSparkPrompt = promptText

        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.rawInput = 'sample'
          var nextSampleRef = {
            sparkId: safeText(spark.id, '').trim(),
            motifId: safeText(spark.motifId, '').trim(),
            heroType: safeText(spark.heroType, '').trim(),
            mechanismId: safeText(spark.mechanismId, '').trim(),
            paletteId: safeText(spark.paletteId, '').trim(),
            vibeId: (d.sampleRef && d.sampleRef.vibeId) || '',
            source: sparkSource,
            vibeSource: (d.sampleRef && d.sampleRef.vibeSource) || '',
            modelLabel: sparkModelLabel,
            minSeconds: Math.max(0, Math.round(Number(spark.minSeconds) || 0)),
            edited: false,
          }
          var next = Object.assign({}, d, {
            entryMode: 'idea',
            rawInput: promptText,
            importedFileName: '',
            risks: normalizeRisks(spark.risk),
            feasibilityNote: safeText(spark.feasibilityNote, '').trim(),
          })

          // SH1: 仅当用户未手动选定画风时，才将脑洞卡的「建议搭配」画风填入草稿
          if (fs.style !== 'user') {
            if (hasContent(spark.styleId)) {
              next.styleId = spark.styleId
              nextSampleRef.vibeId = spark.styleId
              nextSampleRef.vibeSource = 'sample'
              if (spark.styleId === 'custom_dna') {
                next.styleSnapshot = null
              } else {
                var baseCard = styleCardById(spark.styleId)
                next.styleSnapshot = normalizeStyleSnapshot(Object.assign({}, baseCard, {
                  palette: (pal.length === 5) ? pal : baseCard.palette,
                }), spark.styleId)
              }
            }
            if (hasContent(spark.customTone)) next.customTone = spark.customTone
            if (accentColor) next.customColor = accentColor
            fs.style = 'sample'
          }

          if (fs.aspectRatio !== 'user' && (spark.aspectRatio === '16:9' || spark.aspectRatio === '9:16' || spark.aspectRatio === '1:1')) {
            next.aspectRatio = spark.aspectRatio
            fs.aspectRatio = 'sample'
          }
          if (fs.durationFeel !== 'user' && spark.durationFeel !== undefined && spark.durationFeel !== null && String(spark.durationFeel).trim()) {
            next.durationFeel = String(spark.durationFeel).trim()
            fs.durationFeel = 'sample'
          }

          next.fieldSources = fs
          next.sampleRef = normalizeSampleRef(nextSampleRef)
          return next
        }, true)

        store.set(function (s) {
          var cur = s.sparks || emptySparkState()
          return Object.assign({}, s, {
            sparks: Object.assign({}, cur, { activeSparkId: spark.id || '' }),
          })
        })
        return spark
      }

      function mergeRecentSparkTitles(prev, nextItems) {
        return mergeRecentStrings(
          prev,
          (Array.isArray(nextItems) ? nextItems : []).map(function (it) { return it && it.title }),
          18,
        )
      }

      function abortInFlightSparks() {
        if (sparkAbort && typeof sparkAbort.abort === 'function') {
          try { sparkAbort.abort() } catch (e) { /* noop */ }
        }
        sparkAbort = null
      }

      async function rollIdeaSparks(opts) {
        var o = opts || {}
        abortInFlightSparks()
        var seq = ++sparkSeq
        var spin = store.get().diceSpinSeq + 1
        var curState = store.get()
        var curSparks = curState.sparks || emptySparkState()
        var draft = curState.app.launchDraft || createLaunchDraft()
        var category = hasContent(o.category) ? String(o.category).trim() : (curSparks.category || 'random')
        var trimmedRaw = String(draft.rawInput || '').trim()
        var hasHandwrittenSeed = hasContent(trimmedRaw) && !isPromptFromSparks(trimmedRaw, curSparks)
        var useSeed = o.useSeedText === true ? hasContent(trimmedRaw) : (o.useSeedText === false ? false : hasHandwrittenSeed)
        var seedText = useSeed ? trimmedRaw : ''
        var effModel = resolveEffectiveLaunchModel(draft, curState.modelCatalog)
        var excludeTitles = Array.isArray(curSparks.recentTitles) ? curSparks.recentTitles.slice(0, 18) : []
        var excludeMotifIds = Array.isArray(curSparks.recentMotifIds) ? curSparks.recentMotifIds.slice(0, 18) : []
        var excludeMechanismIds = Array.isArray(curSparks.recentMechanismIds) ? curSparks.recentMechanismIds.slice(0, 18) : []
        var excludeHeroes = Array.isArray(curSparks.recentHeroes) ? curSparks.recentHeroes.slice(0, 18) : []

        var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
        sparkAbort = ac

        store.set(function (s) {
          return Object.assign({}, s, {
            diceSpinSeq: spin,
            sparks: Object.assign({}, curSparks, {
              open: true,
              loading: true,
              category: category,
              modelLabel: effModel && effModel.modelName ? effModel.modelName : '',
              error: '',
            }),
          })
        })

        var result = null
        if (fetchImpl) {
          try {
            var res = await hostPostJson('/story/sparks', {
              category: category,
              seedText: seedText,
              provider: effModel ? effModel.provider : '',
              model: effModel ? effModel.model : '',
              excludeTitles: excludeTitles,
              excludeMotifIds: excludeMotifIds,
              excludeMechanismIds: excludeMechanismIds,
              excludeHeroes: excludeHeroes,
            }, ac ? { signal: ac.signal } : {})
            if (disposed || seq !== sparkSeq) return { ok: false, aborted: true }
            if (res && res.ok && Array.isArray(res.sparks) && res.sparks.length > 0) {
              result = {
                source: res.source || 'llm',
                modelLabel: res.modelLabel || (effModel && effModel.modelName) || '',
                items: res.sparks.slice(0, 3),
              }
            }
          } catch (err) {
            if ((err && err.name === 'AbortError') || (ac && ac.signal && ac.signal.aborted)) {
              return { ok: false, aborted: true }
            }
          }
        }

        if (disposed || seq !== sparkSeq) return { ok: false, aborted: true }
        if (sparkAbort === ac) sparkAbort = null

        if (!result) {
          result = {
            source: 'procedural',
            modelLabel: '',
            items: generateClientProceduralSparks({
              category: category,
              seedText: seedText,
              excludeTitles: excludeTitles,
              excludeMotifIds: excludeMotifIds,
              excludeMechanismIds: excludeMechanismIds,
              excludeHeroes: excludeHeroes,
            }),
          }
        }

        var nextRecentTitles = mergeRecentSparkTitles(excludeTitles, result.items)
        var nextRecentMotifs = mergeRecentStrings(excludeMotifIds, result.items.map(function (it) { return it && it.motifId }), 18)
        var nextRecentMechs = mergeRecentStrings(excludeMechanismIds, result.items.map(function (it) { return it && it.mechanismId }), 18)
        var nextRecentHeroes = mergeRecentStrings(excludeHeroes, result.items.map(function (it) { return it && it.hero }), 18)
        // SH7: 程序化兜底卡绝不自动预填到 rawInput，须由用户主动点击选择
        var shouldAutoApply = result.source === 'llm' && !hasHandwrittenSeed && !hasContent(trimmedRaw) && o.autoApplyFirst !== false && result.items.length > 0

        store.set(function (s) {
          var prev = s.sparks || emptySparkState()
          return Object.assign({}, s, {
            sparks: Object.assign({}, prev, {
              open: true,
              loading: false,
              category: category,
              source: result.source,
              modelLabel: result.modelLabel,
              items: result.items,
              activeSparkId: shouldAutoApply ? (result.items[0].id || '') : prev.activeSparkId,
              recentTitles: nextRecentTitles,
              recentMotifIds: nextRecentMotifs,
              recentMechanismIds: nextRecentMechs,
              recentHeroes: nextRecentHeroes,
              error: '',
            }),
          })
        })

        if (shouldAutoApply) {
          applySparkToDraft(result.items[0], { source: result.source, modelLabel: result.modelLabel })
        }

        return { ok: true, source: result.source, modelLabel: result.modelLabel, sparks: result.items }
      }

      function setSparkCategory(category) {
        return rollIdeaSparks({ category: category, autoApplyFirst: false })
      }

      function abortInFlightVibeStyles() {
        if (vibeAbort && typeof vibeAbort.abort === 'function') {
          try { vibeAbort.abort() } catch (e) { /* noop */ }
        }
        vibeAbort = null
      }

      function mergeRecentStrings(prev, nextList, limit) {
        var seen = {}
        var out = []
        var add = function (raw) {
          var v = String(raw || '').trim()
          if (!v) return
          var key = v.toLowerCase()
          if (seen[key]) return
          seen[key] = true
          out.push(v)
        }
        var nArr = Array.isArray(nextList) ? nextList : []
        for (var i = 0; i < nArr.length; i += 1) add(nArr[i])
        var pArr = Array.isArray(prev) ? prev : []
        for (var j = 0; j < pArr.length; j += 1) add(pArr[j])
        return out.slice(0, limit || 20)
      }

      function selectDraftStyle(cardOrId) {
        var isObj = cardOrId && typeof cardOrId === 'object' && !Array.isArray(cardOrId)
        var targetId = isObj ? safeText(cardOrId.id, '').trim() : safeText(cardOrId, '').trim()
        if (!targetId) return null
        var vibeState = store.get().vibeStyles || emptyVibeStylesState()
        var isClassic = STYLE_CARDS.some(function (c) { return c.id === targetId })
        var vibeSource = (vibeState.mode === 'rolled' && !isClassic) ? (vibeState.source || 'procedural') : 'preset'

        if (targetId === 'custom_dna') {
          patchLaunchDraft(function (d) {
            var prevSnap = normalizeStyleSnapshot(d.styleSnapshot, d.styleId)
            var fs = normalizeFieldSources(d.fieldSources)
            fs.style = 'user'
            return Object.assign({}, d, {
              styleId: 'custom_dna',
              customTone: hasContent(d.customTone) ? d.customTone : (prevSnap ? prevSnap.vibe : ''),
              customColor: hasContent(d.customColor) ? d.customColor : (prevSnap && prevSnap.palette && prevSnap.palette[2] ? prevSnap.palette[2] : '#60A5FA'),
              fieldSources: fs,
              sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: 'custom_dna', vibeSource: 'preset' })),
            })
          }, true)
          return styleCardById('custom_dna')
        }

        var source = isObj ? cardOrId : styleCardById(targetId)
        var snap = normalizeStyleSnapshot(source, targetId)
        if (!snap) return null
        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.style = 'user'
          return Object.assign({}, d, {
            styleId: snap.id,
            styleSnapshot: snap,
            customTone: snap.vibe,
            customColor: (snap.palette && snap.palette[2]) || d.customColor || '#60A5FA',
            fieldSources: fs,
            sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: snap.id, vibeSource: vibeSource })),
          })
        }, true)
        return snap
      }

      async function rollVibeStyles(opts) {
        var o = opts || {}
        abortInFlightVibeStyles()
        var seq = ++vibeSeq
        var spin = (store.get().vibeSpinSeq || 0) + 1
        var curState = store.get()
        var curVibe = curState.vibeStyles || emptyVibeStylesState()
        var draft = curState.app.launchDraft || createLaunchDraft()
        var category = hasContent(o.category) ? String(o.category).trim() : (curVibe.category || 'all')
        var trimmedRaw = String(draft.rawInput || '').trim()
        var matchIdea = o.matchIdea === true && hasContent(trimmedRaw)
        var effModel = resolveEffectiveLaunchModel(draft, curState.modelCatalog)
        var excludeIds = Array.isArray(curVibe.recentIds) ? curVibe.recentIds.slice(0, 20) : []
        var excludeTitles = Array.isArray(curVibe.recentTitles) ? curVibe.recentTitles.slice(0, 20) : []

        var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
        vibeAbort = ac

        store.set(function (s) {
          return Object.assign({}, s, {
            vibeSpinSeq: spin,
            vibeStyles: Object.assign({}, curVibe, {
              mode: 'rolled',
              loading: true,
              category: category,
              matchIdea: matchIdea,
              modelLabel: effModel && effModel.modelName ? effModel.modelName : '',
              error: '',
            }),
          })
        })

        var result = null
        if (fetchImpl) {
          try {
            var res = await hostPostJson('/story/vibe-styles', {
              category: category,
              seedText: matchIdea ? trimmedRaw : '',
              matchIdea: matchIdea,
              provider: effModel ? effModel.provider : '',
              model: effModel ? effModel.model : '',
              excludeIds: excludeIds,
              excludeTitles: excludeTitles,
            }, ac ? { signal: ac.signal } : {})
            if (disposed || seq !== vibeSeq) return { ok: false, aborted: true }
            if (res && res.ok && Array.isArray(res.styles) && res.styles.length > 0) {
              var normalizedItems = res.styles.slice(0, 5).map(function (it) {
                return normalizeStyleSnapshot(it, it && it.baseStyleId)
              }).filter(Boolean)
              if (normalizedItems.length > 0) {
                result = {
                  source: res.source || 'llm',
                  modelLabel: res.modelLabel || (effModel && effModel.modelName) || '',
                  items: normalizedItems,
                }
              }
            }
          } catch (err) {
            if ((err && err.name === 'AbortError') || (ac && ac.signal && ac.signal.aborted)) {
              return { ok: false, aborted: true }
            }
          }
        }

        if (disposed || seq !== vibeSeq) return { ok: false, aborted: true }
        if (vibeAbort === ac) vibeAbort = null

        if (!result) {
          result = {
            source: 'procedural',
            modelLabel: '',
            items: generateClientProceduralVibeStyles({
              category: category,
              excludeIds: excludeIds,
              excludeTitles: excludeTitles,
              count: 5,
            }),
          }
        }

        var nextRecentIds = mergeRecentStrings(excludeIds, result.items.map(function (it) { return it.id }), 20)
        var nextRecentTitles = mergeRecentStrings(excludeTitles, result.items.map(function (it) { return it.title }), 20)

        store.set(function (s) {
          var prev = s.vibeStyles || emptyVibeStylesState()
          return Object.assign({}, s, {
            vibeStyles: Object.assign({}, prev, {
              mode: 'rolled',
              loading: false,
              category: category,
              matchIdea: matchIdea,
              source: result.source,
              modelLabel: result.modelLabel,
              items: result.items.slice(0, 5),
              recentIds: nextRecentIds,
              recentTitles: nextRecentTitles,
              error: '',
            }),
          })
        })

        return { ok: true, source: result.source, modelLabel: result.modelLabel, styles: result.items }
      }

      function setVibeCategory(category) {
        return rollVibeStyles({ category: category, matchIdea: false })
      }

      var favSyncInFlight = false

      function commitFavoriteStyles(nextItems, extraPatch) {
        var normalized = mergeFavoriteStyleLists(Array.isArray(nextItems) ? nextItems : [], [], MAX_FAVORITE_STYLES)
        draftStore.saveFavoriteStyles(normalized)
        store.set(function (s) {
          var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
          return Object.assign({}, s, {
            favoriteStyles: Object.assign({}, prev, extraPatch || {}, { items: normalized }),
          })
        })
        return normalized
      }

      function favoriteListsDiffer(a, b) {
        var listA = Array.isArray(a) ? a : []
        var listB = Array.isArray(b) ? b : []
        if (listA.length !== listB.length) return true
        for (var i = 0; i < listA.length; i += 1) {
          if (!listB[i] || listA[i].favId !== listB[i].favId || listA[i].fingerprint !== listB[i].fingerprint || listA[i].lastUsedAt !== listB[i].lastUsedAt || listA[i].customNamed !== listB[i].customNamed) {
            return true
          }
        }
        return false
      }

      async function syncFavoriteStylesWithHost() {
        if (!fetchImpl || favSyncInFlight) return (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        favSyncInFlight = true
        try {
          var localItems = (store.get().favoriteStyles && Array.isArray(store.get().favoriteStyles.items))
            ? store.get().favoriteStyles.items
            : []
          var getRes = await hostGetJson('/style-favorites')
          if (!getRes || !getRes.ok || !Array.isArray(getRes.items)) return localItems
          var hostItems = mergeFavoriteStyleLists(getRes.items, [], MAX_FAVORITE_STYLES)
          var merged = mergeFavoriteStyleLists(hostItems, localItems, MAX_FAVORITE_STYLES)
          var finalItems = merged
          if (favoriteListsDiffer(merged, hostItems)) {
            try {
              var syncRes = await hostPostJson('/style-favorites', { action: 'sync', items: localItems })
              if (syncRes && syncRes.ok && Array.isArray(syncRes.items)) {
                finalItems = syncRes.items
              }
            } catch (e) { /* keep local merged */ }
          }
          return commitFavoriteStyles(finalItems, { loadedFromHost: true })
        } catch (e) {
          return (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        } finally {
          favSyncInFlight = false
        }
      }

      function showNotice(msg) {
        store.set(function (s) { return Object.assign({}, s, { notice: String(msg || '') }) })
      }

      function saveCustomDnaAsFavorite(customTitleOptional) {
        var curDraft = store.get().app.launchDraft || createLaunchDraft()
        var snap = buildCustomDnaSnapshot(curDraft, customTitleOptional)
        if (!snap) return null
        var now = Date.now()
        var entry = normalizeFavoriteStyleEntry({
          savedAt: now,
          lastUsedAt: now,
          customNamed: hasContent(customTitleOptional),
          snapshot: snap,
        }, now)
        if (!entry) return null
        var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        commitFavoriteStyles([entry].concat(curItems))
        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.style = 'user'
          return Object.assign({}, d, {
            styleId: entry.snapshot.id,
            styleSnapshot: entry.snapshot,
            customTone: entry.snapshot.vibe,
            customColor: (entry.snapshot.palette && entry.snapshot.palette[2]) || d.customColor || '#60A5FA',
            fieldSources: fs,
            sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: entry.snapshot.id, vibeSource: 'favorite' })),
          })
        }, true)
        if (fetchImpl) {
          hostPostJson('/style-favorites', { action: 'upsert', entry: entry }).then(function (res) {
            if (res && res.ok && Array.isArray(res.items)) {
              commitFavoriteStyles(res.items, { loadedFromHost: true })
            }
          }).catch(function () {})
        }
        showNotice('已收藏专属画风「' + entry.snapshot.title + '」')
        return entry
      }

      function toggleFavoriteStyle(cardOrSnapshot) {
        if (!cardOrSnapshot) return { action: 'noop' }
        var isObj = typeof cardOrSnapshot === 'object' && !Array.isArray(cardOrSnapshot)
        var rawId = isObj ? safeText(cardOrSnapshot.id, '').trim() : safeText(cardOrSnapshot, '').trim()
        if (rawId === 'custom_dna') {
          var savedEntry = saveCustomDnaAsFavorite()
          return { action: 'added', entry: savedEntry }
        }
        var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        var rawObj = isObj ? cardOrSnapshot : styleCardById(rawId)
        var existing = findFavoriteForStyle(curItems, rawObj)
        if (existing) {
          removeFavoriteStyle(existing.favId)
          return { action: 'removed', favId: existing.favId }
        }
        var snap = normalizeStyleSnapshot(rawObj, rawObj && rawObj.baseStyleId)
        if (!snap) return { action: 'noop' }
        var now = Date.now()
        var entry = normalizeFavoriteStyleEntry({
          savedAt: now,
          lastUsedAt: now,
          customNamed: false,
          snapshot: snap,
        }, now)
        if (!entry) return { action: 'noop' }
        commitFavoriteStyles([entry].concat(curItems))
        if (fetchImpl) {
          hostPostJson('/style-favorites', { action: 'upsert', entry: entry }).then(function (res) {
            if (res && res.ok && Array.isArray(res.items)) {
              commitFavoriteStyles(res.items, { loadedFromHost: true })
            }
          }).catch(function () {})
        }
        showNotice('已收藏画风「' + entry.snapshot.title + '」')
        return { action: 'added', entry: entry }
      }

      function applyFavoriteStyle(favId) {
        var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        var hit = null
        for (var i = 0; i < curItems.length; i += 1) {
          if (curItems[i] && curItems[i].favId === favId) { hit = curItems[i]; break }
        }
        if (!hit || !hit.snapshot) return null
        var snap = normalizeStyleSnapshot(hit.snapshot, hit.snapshot.baseStyleId)
        if (!snap) return null
        // Strictly update style selection ONLY — NEVER touch draft.rawInput or vibeStyles.items
        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.style = 'user'
          return Object.assign({}, d, {
            styleId: snap.id,
            styleSnapshot: snap,
            customTone: snap.vibe,
            customColor: (snap.palette && snap.palette[2]) || d.customColor || '#60A5FA',
            fieldSources: fs,
            sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: snap.id, vibeSource: 'favorite' })),
          })
        }, true)
        var now = Date.now()
        var nextItems = curItems.map(function (it) {
          return it.favId === favId ? Object.assign({}, it, { lastUsedAt: now }) : it
        })
        commitFavoriteStyles(nextItems)
        if (fetchImpl) {
          hostPostJson('/style-favorites', { action: 'touch', favId: favId, fingerprint: hit.fingerprint }).then(function (res) {
            if (res && res.ok && Array.isArray(res.items)) {
              commitFavoriteStyles(res.items, { loadedFromHost: true })
            }
          }).catch(function () {})
        }
        return snap
      }

      function renameFavoriteStyle(favId, newTitle) {
        var cleanTitle = String(newTitle || '').trim().slice(0, 32)
        if (!favId || !cleanTitle) return false
        var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        var matched = null
        var nextItems = curItems.map(function (it) {
          if (it.favId !== favId) return it
          var nextSnap = Object.assign({}, it.snapshot, { title: cleanTitle })
          matched = Object.assign({}, it, {
            fingerprint: computeStyleFingerprint(nextSnap),
            customNamed: true,
            lastUsedAt: Date.now(),
            snapshot: nextSnap,
          })
          return matched
        })
        if (!matched) return false
        commitFavoriteStyles(nextItems, { editingFavId: '' })
        var curDraft = store.get().app.launchDraft || createLaunchDraft()
        if (curDraft.styleSnapshot && (curDraft.styleSnapshot.id === matched.snapshot.id || curDraft.styleId === matched.snapshot.id)) {
          patchLaunchDraft(function (d) {
            return Object.assign({}, d, {
              styleSnapshot: Object.assign({}, d.styleSnapshot, { title: cleanTitle }),
            })
          }, true)
        }
        if (fetchImpl) {
          hostPostJson('/style-favorites', { action: 'rename', favId: favId, title: cleanTitle }).then(function (res) {
            if (res && res.ok && Array.isArray(res.items)) {
              commitFavoriteStyles(res.items, { loadedFromHost: true })
            }
          }).catch(function () {})
        }
        return true
      }

      function removeFavoriteStyle(favId) {
        if (!favId) return false
        var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
        var target = null
        for (var i = 0; i < curItems.length; i += 1) {
          if (curItems[i] && curItems[i].favId === favId) { target = curItems[i]; break }
        }
        if (!target) return false
        var nextItems = curItems.filter(function (it) { return it.favId !== favId })
        var prevEditing = (store.get().favoriteStyles && store.get().favoriteStyles.editingFavId) || ''
        commitFavoriteStyles(nextItems, prevEditing === favId ? { editingFavId: '' } : undefined)
        if (fetchImpl) {
          hostPostJson('/style-favorites', { action: 'remove', favId: favId, fingerprint: target.fingerprint }).then(function (res) {
            if (res && res.ok && Array.isArray(res.items)) {
              commitFavoriteStyles(res.items, { loadedFromHost: true })
            }
          }).catch(function () {})
        }
        showNotice('已移出收藏夹')
        return true
      }

      function toggleFavoriteVaultExpanded() {
        store.set(function (s) {
          var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
          return Object.assign({}, s, {
            favoriteStyles: Object.assign({}, prev, { expanded: !prev.expanded }),
          })
        })
      }

      function setEditingFavoriteId(favId) {
        store.set(function (s) {
          var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
          return Object.assign({}, s, {
            favoriteStyles: Object.assign({}, prev, { editingFavId: String(favId || '') }),
          })
        })
      }

      function resetClassicStyles() {
        vibeSeq += 1
        abortInFlightVibeStyles()
        store.set(function (s) {
          var prev = s.vibeStyles || emptyVibeStylesState()
          return Object.assign({}, s, {
            vibeStyles: Object.assign({}, prev, {
              mode: 'classic',
              loading: false,
              category: 'all',
              matchIdea: false,
              source: '',
              modelLabel: '',
              items: STYLE_CARDS.slice(0, 5),
              error: '',
            }),
          })
        })
      }

      function closeSparkTray() {
        sparkSeq += 1
        abortInFlightSparks()
        store.set(function (s) {
          var prev = s.sparks || emptySparkState()
          return Object.assign({}, s, {
            sparks: Object.assign({}, prev, { open: false, loading: false }),
          })
        })
      }

      function rollIdeaBlindbox() {
        var seq = store.get().diceSpinSeq + 1
        var pick = IDEA_BLINDBOXES[clientRandomInt(IDEA_BLINDBOXES.length)]
        store.set(function (s) { return Object.assign({}, s, { diceSpinSeq: seq }) })
        applySparkToDraft(pick)
        return pick
      }

      async function importDocumentText(fileName, text) {
        var draft = store.get().app.launchDraft || createLaunchDraft()
        var nextMode = draft.entryMode === 'idea' ? 'outline' : draft.entryMode
        lastAppliedSparkPrompt = ''
        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.rawInput = 'user'
          var nextSampleRef = (d.sampleRef && d.sampleRef.vibeId)
            ? normalizeSampleRef({ vibeId: d.sampleRef.vibeId, vibeSource: d.sampleRef.vibeSource || '' })
            : null
          return Object.assign({}, d, {
            entryMode: nextMode,
            rawInput: String(text || ''),
            importedFileName: String(fileName || ''),
            fieldSources: fs,
            sampleRef: nextSampleRef,
            risks: [],
            feasibilityNote: '',
          })
        }, true)
        try {
          var parsed = await hostPostJson('/story/parse-import', {
            text: text,
            fileName: fileName,
            targetKind: nextMode === 'script' ? 'script' : (nextMode === 'outline' ? 'outline' : 'auto'),
            styleId: draft.styleId,
          })
          if (parsed && parsed.ok) {
            patchLaunchDraft(function (d) {
              return Object.assign({}, d, {
                entryMode: parsed.kind === 'script' ? 'script' : 'outline',
              })
            }, true)
            return parsed
          }
        } catch (e) { /* will parse on launch */ }
        return { ok: true, fileName: fileName }
      }

      // ---- 新建项目启动（独立 projects/<pid> 沙箱 + 空白 createEmptyProject + 清场零串台） ----
      async function startStudioProject(opts) {
        var o = opts || {}
        var curDraft = store.get().app.launchDraft || createLaunchDraft()
        var config = createLaunchDraft(Object.assign({}, curDraft, pickDraftConfig(o)))
        if (!hasContent(config.rawInput)) {
          return { ok: false, error: '先写点灵感或导入一份文档吧' }
        }
        var wsObj = resolveWorkspaceById(config.workspaceId || store.get().workspaces.selectedId)
        if (!wsObj) return { ok: false, error: '请先在左侧打开一个文件夹' }
        var wsRoot = workspacePathOf(wsObj)

        // 先彻底清场旧项目的 watch / session / blob / liveTimeline / taskTree
        teardownLiveRuntime()

        var pid = generateProjectId()
        var projectRelDir = 'projects/' + pid
        var projectDir = joinProjectPath(wsRoot, projectRelDir)
        var initialStep = config.entryMode === 'script' ? 'script' : (config.advanceMode === 'direct' ? 'stage' : 'outline')
        var initialMaxStep = config.advanceMode === 'direct' ? 'stage' : (config.entryMode === 'script' ? 'script' : 'outline')

        var initialTitle = deriveDistinctTitleFromInput(config.rawInput, config.importedFileName, '未命名灵感短片')
        var effectiveLaunchModel = resolveEffectiveLaunchModel(config, store.get().modelCatalog)
        var resolvedProjModel = (effectiveLaunchModel && effectiveLaunchModel.provider && effectiveLaunchModel.model)
          ? normalizeModelSelection({
              provider: effectiveLaunchModel.provider,
              model: effectiveLaunchModel.model,
              reasoningEffort: effectiveLaunchModel.reasoningEffort || '',
              modelName: effectiveLaunchModel.modelName || effectiveLaunchModel.model,
              providerName: effectiveLaunchModel.providerName || effectiveLaunchModel.provider,
            })
          : normalizeModelSelection(config.modelSelection)

        var resolvedStyleSnapshot = config.styleId === 'custom_dna'
          ? normalizeStyleSnapshot(config.styleSnapshot, 'custom_dna')
          : (normalizeStyleSnapshot(config.styleSnapshot, config.styleId) || normalizeStyleSnapshot(styleCardById(config.styleId), config.styleId))

        var targetSec = durationFeelById(config.durationFeel).seconds
        var nextRisks = normalizeRisks(config.risks)
        if (config.durationFeel !== 'natural' && targetSec > 0 && config.sampleRef && Number(config.sampleRef.minSeconds) > targetSec) {
          if (nextRisks.indexOf('dense_beats') < 0) nextRisks.push('dense_beats')
        }

        var newProj = Object.assign(createEmptyProject(pid), pickDraftConfig(config), {
          id: pid,
          title: initialTitle,
          started: true,
          workspaceId: wsObj.workspaceId,
          workspacePath: wsRoot,
          projectRelDir: projectRelDir,
          projectDir: projectDir,
          legacyRootBound: false,
          needsSessionRecovery: false,
          sessionId: '',
          styleSnapshot: resolvedStyleSnapshot,
          modelSelection: resolvedProjModel,
          fieldSources: normalizeFieldSources(config.fieldSources),
          sampleRef: normalizeSampleRef(config.sampleRef),
          risks: nextRisks,
          feasibilityNote: safeText(config.feasibilityNote, '').trim(),
          activeStep: initialStep,
          maxUnlockedStep: initialMaxStep,
          status: 'running',
          statusError: '',
          outline: null,
          script: null,
          stageReady: false,
          stageMtime: 0,
          entryUrl: '',
          frames: [],
          contactSheetRel: '',
          verifyReport: null,
          finalVideo: null,
          versions: [],
          exportJob: null,
          updatedAt: Date.now(),
        })

        // 将新项目插入列表头部并清空启动草稿输入（保留用户亲自选过的偏好设置）
        patchApp(function (app) {
          var prevFs = normalizeFieldSources(config.fieldSources)
          var nextDraftFs = {
            rawInput: 'default',
            style: prevFs.style === 'user' ? 'user' : 'default',
            aspectRatio: prevFs.aspectRatio === 'user' ? 'user' : 'default',
            durationFeel: prevFs.durationFeel === 'user' ? 'user' : 'default',
          }
          var keptVibe = (prevFs.style === 'user' && config.sampleRef && config.sampleRef.vibeId)
            ? normalizeSampleRef({ vibeId: config.sampleRef.vibeId, vibeSource: config.sampleRef.vibeSource || '' })
            : null
          var cleanDraft = createLaunchDraft({
            styleId: config.styleId,
            styleSnapshot: config.styleSnapshot,
            customTone: config.customTone,
            customColor: config.customColor,
            aspectRatio: config.aspectRatio,
            durationFeel: config.durationFeel,
            advanceMode: config.advanceMode,
            fps: config.fps,
            soundEnabled: config.soundEnabled,
            ragEnabled: config.ragEnabled,
            modelSelection: config.modelSelection,
            workspaceId: wsObj.workspaceId,
            fieldSources: nextDraftFs,
            sampleRef: keptVibe,
            risks: [],
            feasibilityNote: '',
          })
          return Object.assign({}, app, {
            activeProjectId: pid,
            launchDraft: cleanDraft,
            projects: [newProj].concat(app.projects),
          })
        }, true)
        store.set(function (s) {
          return Object.assign({}, s, {
            viewMode: 'studio',
            liveTimeline: projectLiveStudioTimeline(null, newProj),
            taskTree: summarizeTimelineProjection(null),
          })
        })

        // Bootstrap isolated project directory <wsRoot>/projects/<pid>
        try {
          var boot = await hostPostJson('/project/bootstrap', {
            workspace: wsRoot,
            projectRelDir: projectRelDir,
            projectId: pid,
            title: newProj.title,
            entryMode: newProj.entryMode,
            advanceMode: newProj.advanceMode,
            rawInput: newProj.rawInput,
            importedFileName: newProj.importedFileName,
            aspectRatio: newProj.aspectRatio,
            fps: newProj.fps,
            durationMode: newProj.durationFeel === 'natural' ? 'natural' : 'fixed',
            targetDuration: durationFeelById(newProj.durationFeel).seconds,
            styleId: newProj.styleId,
            styleSnapshot: newProj.styleSnapshot,
            soundEnabled: newProj.soundEnabled,
            ragEnabled: newProj.ragEnabled,
            modelSelection: newProj.modelSelection,
            fieldSources: newProj.fieldSources,
            sampleRef: newProj.sampleRef,
            risks: newProj.risks,
            feasibilityNote: newProj.feasibilityNote,
          })
          if (boot && boot.projectDir) {
            projectDir = boot.projectDir
            patchProjectById(pid, function (p) { return Object.assign({}, p, { projectDir: projectDir }) }, false)
          }
          if (boot && boot.state) applyHostProjectState(pid, boot.state)
        } catch (e) { /* continue offline gracefully */ }

        startWorkspaceWatch(pid, projectDir)
        if (newProj.ragEnabled) fetchPackState().catch(function () {})

        var promptKind = 'outline'

        if (newProj.advanceMode === 'direct') {
          promptKind = 'direct'
        } else if (newProj.entryMode === 'outline') {
          try {
            var parsedOut = await hostPostJson('/story/parse-import', {
              workspace: wsRoot,
              projectRelDir: projectRelDir,
              text: newProj.rawInput,
              fileName: newProj.importedFileName,
              targetKind: 'outline',
              styleId: newProj.styleId,
              styleSnapshot: newProj.styleSnapshot,
              save: true,
            })
            if (parsedOut && parsedOut.ok && parsedOut.data) {
              patchProjectById(pid, function (p) {
                return Object.assign({}, p, {
                  title: parsedOut.data.title || p.title,
                  outline: parsedOut.data,
                  activeStep: 'outline',
                  status: 'ready',
                })
              }, true)
              return { ok: true, mode: 'outline_imported', outline: parsedOut.data }
            }
          } catch (e) { /* fall through to AI ideation */ }
        } else if (newProj.entryMode === 'script') {
          try {
            var parsedSc = await hostPostJson('/story/parse-import', {
              workspace: wsRoot,
              projectRelDir: projectRelDir,
              text: newProj.rawInput,
              fileName: newProj.importedFileName,
              targetKind: 'script',
              styleId: newProj.styleId,
              styleSnapshot: newProj.styleSnapshot,
              save: true,
            })
            if (parsedSc && parsedSc.ok && parsedSc.data) {
              patchProjectById(pid, function (p) {
                return Object.assign({}, p, {
                  title: parsedSc.data.title || p.title,
                  script: parsedSc.data,
                  activeStep: 'script',
                  maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
                  status: 'ready',
                })
              }, true)
              return { ok: true, mode: 'script_imported', script: parsedSc.data }
            }
          } catch (e) { /* fall through to AI generation */ }
        }

        var latest = projectById(store.get().app, pid) || newProj
        var promptText = composeStagePrompt(promptKind, latest, {
          modelInfo: latest.modelSelection || null,
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(latest, promptText)
      }

      // ---- 三步互动推进 & 卡片双向原子保存 ----
      async function saveStoryKind(kind, data) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return null
        var meta = ensureSyncMeta(proj.id)
        if (kind === 'outline') meta.outlineSource = 'user'
        if (kind === 'script') meta.scriptSource = 'user'
        if (data && data.title && data.title !== '未命名灵感短片') meta.titleSource = 'user'
        var normalizedData = kind === 'outline'
          ? (sanitizeOutlineObj(data, proj.styleId) || data)
          : ((kind === 'script' && data) ? sanitizeScriptObj(data, proj.styleId, proj) : data)
        patchProjectById(proj.id, function (p) {
          var patch = {}
          patch[kind] = normalizedData
          if (normalizedData && normalizedData.title) patch.title = normalizedData.title
          if (kind === 'script') patch.maxUnlockedStep = highestStep(p.maxUnlockedStep, 'script')
          return Object.assign({}, p, patch)
        }, true)
        var targetDir = resolveProjectDir(proj)
        if (!hasContent(targetDir)) return { ok: true, data: normalizedData }
        try {
          var res = await hostPostJson('/story/save', {
            workspace: targetDir,
            kind: kind,
            data: normalizedData,
            styleId: proj.styleId,
            styleSnapshot: proj.styleSnapshot,
          })
          if (res && res.state) applyHostProjectState(proj.id, res.state)
          return res
        } catch (e) {
          return { ok: false, error: describeErr(e) }
        }
      }

      async function advanceOutlineToScript(outlineOverride) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return { ok: false, error: '当前没有活动项目' }
        var finalOutline = outlineOverride || proj.outline
        if (finalOutline) await saveStoryKind('outline', finalOutline)
        patchProjectById(proj.id, function (p) {
          return Object.assign({}, p, {
            activeStep: 'script',
            maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
            outline: finalOutline,
          })
        }, true)
        var latest = projectById(store.get().app, proj.id) || proj
        var promptText = composeStagePrompt('script', latest, {
          outline: finalOutline,
          modelInfo: readSilentModelSelection(latest.sessionId),
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(latest, promptText)
      }

      async function rerollOutline(chapterIndex) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return { ok: false, error: '当前没有活动项目' }
        if (typeof chapterIndex === 'number' && proj.outline && Array.isArray(proj.outline.chapters) && proj.outline.chapters[chapterIndex]) {
          var ch = proj.outline.chapters[chapterIndex]
          await saveStoryKind('outline', proj.outline)
          var pVars = resolveProjectPathVars(proj)
          var msg = '请只为 `' + pVars.STAGE_DIR + '/OUTLINE.json` 中的第 ' + (chapterIndex + 1) + ' 章「' + ch.title + '」换一个更有画面感、更意想不到的新构思，保留其它章节不变，并直接调用 `write` 工具更新落盘 `' + pVars.STAGE_DIR + '/OUTLINE.json`（严禁通过 bash/python 绕行，严禁触碰其他项目目录）。'
          return await createAndSendPrompt(proj, msg)
        }
        var promptText = composeStagePrompt('outline', proj, {
          brief: proj.rawInput + '\n（请换一个与之前截然不同的创意角度与视觉主角重新构思！）',
          modelInfo: readSilentModelSelection(proj.sessionId),
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(proj, promptText)
      }

      async function switchOutlineAngle(angleItem) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return { ok: false, error: '当前没有活动项目' }
        var label = ''
        var angle = ''
        if (typeof angleItem === 'string') {
          angle = angleItem.trim()
        } else if (angleItem && typeof angleItem === 'object') {
          label = safeText(angleItem.label, '').trim()
          angle = safeText(angleItem.angle, '').trim()
        }
        var angleText = (label && angle) ? (label + '：' + angle) : (angle || label)
        if (!angleText) return { ok: false, error: '请先选择一个有效的叙事切口' }
        if (proj.outline) await saveStoryKind('outline', proj.outline)
        var pVars = resolveProjectPathVars(proj)
        var angleBrief = (proj.rawInput ? (proj.rawInput + '\n\n') : '')
          + '【切换叙事切口指令】\n'
          + '请以用户原需求为基础，**严格切换至以下新叙事切口**：「' + angleText + '」。\n'
          + '重新确立全片唯一 `corePoint`（朋友复述句）、唯一 `peakMoment`（仅 1 章 `isClimax: true` 名场面）与精炼章节（配角章节主动克制），'
          + '并直接调用 `write` 工具更新落盘 `' + pVars.STAGE_DIR + '/OUTLINE.json`（同时在 `altAngles` 中提供 2 个全新的备选切口；严禁通过 bash/python 绕行，严禁触碰其他项目目录）。'
        var promptText = composeStagePrompt('outline', proj, {
          brief: angleBrief,
          modelInfo: readSilentModelSelection(proj.sessionId),
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(proj, promptText)
      }

      async function advanceScriptToStage(scriptOverride) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return { ok: false, error: '当前没有活动项目' }
        var finalScript = scriptOverride || proj.script
        if (finalScript) await saveStoryKind('script', finalScript)
        if (hasContent(resolveProjectDir(proj)) && proj.stageReady) {
          createProjectSnapshot('开拍前脚本定稿').catch(function () {})
        }
        patchProjectById(proj.id, function (p) {
          return Object.assign({}, p, {
            activeStep: 'stage',
            maxUnlockedStep: 'stage',
            script: finalScript,
          })
        }, true)
        var latest = projectById(store.get().app, proj.id) || proj
        var promptText = composeStagePrompt('stage', latest, {
          script: finalScript,
          modelInfo: readSilentModelSelection(latest.sessionId),
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(latest, promptText)
      }

      async function submitPinpointRevision(payload) {
        var p = payload || {}
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj) return { ok: false, error: '当前没有活动项目' }
        var timeSec = Number(p.timeSec || 0)
        var actTitle = String(p.actTitle || '').trim()
        var note = String(p.note || '').trim()
        if (!note) return { ok: false, error: '先说说你想怎么改吧' }
        if (hasContent(resolveProjectDir(proj)) && proj.stageReady) {
          await createProjectSnapshot('定帧修改前 @ ' + timeSec.toFixed(1) + 's').catch(function () {})
        }
        var pVars = resolveProjectPathVars(proj)
        var ctxLines = [
          '- **目标时间码**：`' + timeSec.toFixed(1) + 's`' + (actTitle ? ('（' + actTitle + '）') : ''),
          '- **导演意见**：' + note,
        ]
        if (p.frameRel) {
          var framePath = pVars.PROJECT_REL_DIR !== '.' ? (pVars.PROJECT_REL_DIR + '/' + p.frameRel) : p.frameRel
          ctxLines.push('- **对应参考帧**：`' + framePath + '`')
        }
        var promptText = composeStagePrompt('pinpoint', proj, {
          timecode: timeSec,
          pinpointContext: ctxLines.join('\n'),
          modelInfo: readSilentModelSelection(proj.sessionId),
          packSnapshot: store.get().packSnapshot,
        })
        return await createAndSendPrompt(proj, promptText)
      }

      // ---- 时光机、快拍验证与 MP4 导出（全部走当前项目专属目录） ----
      async function createProjectSnapshot(note) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        var targetDir = resolveProjectDir(proj)
        if (!proj || !hasContent(targetDir)) return null
        var res = await hostPostJson('/project/snapshot', { workspace: targetDir, note: note || '手动快照' })
        if (res && res.state) applyHostProjectState(proj.id, res.state)
        return res
      }

      async function restoreProjectVersion(versionId) {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        var targetDir = resolveProjectDir(proj)
        if (!proj || !hasContent(targetDir)) return null
        var res = await hostPostJson('/project/restore', { workspace: targetDir, versionId: versionId })
        if (res && res.state) applyHostProjectState(proj.id, res.state)
        store.set(function (s) { return Object.assign({}, s, { notice: '已回到版本 ' + versionId }) })
        return res
      }

      async function triggerVerifyFrames() {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        var targetDir = resolveProjectDir(proj)
        if (!proj || !hasContent(targetDir)) return null
        var res = await hostPostJson('/project/verify', { workspace: targetDir, frames: 8, streamFrames: true })
        if (res && res.state) applyHostProjectState(proj.id, res.state)
        return res
      }

      async function startMp4Export(projectIdOverride) {
        var proj = projectIdOverride
          ? projectById(store.get().app, projectIdOverride)
          : projectById(store.get().app, store.get().app.activeProjectId)
        var targetDir = resolveProjectDir(proj)
        if (!proj || !hasContent(targetDir)) return { ok: false, error: '工作区不可用' }
        var res
        try {
          res = await hostPostJson('/project/export', { workspace: targetDir })
        } catch (err) {
          return { ok: false, error: describeErr(err) }
        }
        if (res && res.job) {
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { exportJob: res.job }) }, true)
        }
        if (!res || !res.job || res.job.status !== 'running') return res
        stopExportPolling()
        exportPollTimer = setInterval(async function () {
          if (disposed || store.get().app.activeProjectId !== proj.id) { stopExportPolling(); return }
          try {
            var st = await hostGetJson('/project/export-status?workspace=' + encodeURIComponent(targetDir))
            patchProjectById(proj.id, function (p) {
              return Object.assign({}, p, {
                exportJob: st.job || p.exportJob,
                finalVideo: st.finalVideo || p.finalVideo,
              })
            }, true)
            if (!st.job || st.job.status !== 'running') stopExportPolling()
          } catch (e) { stopExportPolling() }
        }, 900)
        unrefSafe(exportPollTimer)
        return res
      }

      async function ensureAutoMp4Output(projectId, latestState) {
        var pid = projectId || store.get().app.activeProjectId
        if (!pid || autoExportInFlight[pid]) return { ok: false, skipped: 'in_flight' }
        var proj = projectById(store.get().app, pid)
        if (!proj || proj.status === 'running') return { ok: false, skipped: 'running' }
        autoExportInFlight[pid] = true
        try {
          if (!latestState && hasContent(resolveProjectDir(proj))) {
            await refreshProjectState(pid)
          }
          proj = projectById(store.get().app, pid)
          if (!proj || !proj.stageReady) return { ok: false, skipped: 'not_ready' }
          if (proj.exportJob && proj.exportJob.status === 'running') return { ok: true, skipped: 'already_running' }
          var fv = proj.finalVideo
          var sm = Number(proj.stageMtime || 0)
          if (fv && Number(fv.bytes || 0) > 0 && (!sm || Number(fv.mtime || 0) >= sm - 1000)) {
            return { ok: true, skipped: 'already_fresh', finalVideo: fv }
          }
          return await startMp4Export(pid)
        } finally {
          delete autoExportInFlight[pid]
        }
      }

      async function downloadFinalVideo() {
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        var targetDir = resolveProjectDir(proj)
        if (!proj || !proj.finalVideo || !hasContent(targetDir)) return { ok: false, error: '暂无成片' }
        var rel = proj.finalVideo.rel || 'out/final.mp4'
        var q = '/artifact?workspace=' + encodeURIComponent(targetDir) + '&rel=' + encodeURIComponent(rel)
        var safeTitle = String(proj.title || 'code-animation').replace(/[\\/:*?"<>|]/g, '_').trim() || 'code-animation'
        try {
          var res = await hostFetch(q, { method: 'GET' })
          if (!res || !res.ok) throw new Error('下载成片失败')
          var blob = typeof res.blob === 'function' ? await res.blob() : null
          if (blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
            var blobUrl = URL.createObjectURL(blob)
            var link = document.createElement('a')
            link.href = blobUrl
            link.download = safeTitle + '.mp4'
            if (typeof link.click === 'function') link.click()
            setTimeout(function () {
              try { URL.revokeObjectURL(blobUrl) } catch (e) { /* noop */ }
            }, 1000)
          }
          store.set(function (s) {
            return Object.assign({}, s, { notice: '正在下载成片；文件已保存在 ' + targetDir + '/out/final.mp4' })
          })
          return { ok: true, path: targetDir + '/out/final.mp4', url: HOST_API_BASE + q }
        } catch (err) {
          store.set(function (s) {
            return Object.assign({}, s, { notice: '成片读取失败：' + (describeErr(err) || '请确认 DSH 宿主已重启') })
          })
          return { ok: false, error: describeErr(err) }
        }
      }

      // ---- 多项目磁盘对账与会话真值自愈恢复 ----
      async function recoverProjectFromOwnSession(projectId) {
        if (!projectId || recoveringMap[projectId]) return { ok: false, skipped: true }
        var proj = projectById(store.get().app, projectId)
        if (!proj || !hasContent(proj.sessionId)) return { ok: false, skipped: true }
        var sessionsSvc = getService('sessions')
        if (!sessionsSvc || typeof sessionsSvc.retain !== 'function') return { ok: false, skipped: true }

        recoveringMap[projectId] = true
        var ref = null
        var ownedRef = false
        try {
          if (activeSessionRef && store.get().boundSessionId === proj.sessionId) {
            ref = activeSessionRef
          } else {
            ref = sessionsSvc.retain(proj.sessionId, { source: 'controllerOperation' })
            ownedRef = true
            if (ref && ref.ready && typeof ref.ready.then === 'function') await ref.ready
          }
          var evSrc = ref && ref.binding ? (ref.binding.eventSource || (ref.binding.session && ref.binding.session.eventSource)) : null
          var eventWindow = (evSrc && typeof evSrc.getSnapshot === 'function') ? evSrc.getSnapshot() : null
          if (!eventWindow) return { ok: false, recovered: false }

          var projected = projectLiveStudioTimeline(eventWindow, proj)
          var ext = projected && projected.extractedStory ? projected.extractedStory : null
          var recOutline = ext && ext.outline ? ext.outline : null
          var recScript = ext && ext.script ? ext.script : null
          var recStageHtml = ext && ext.stageHtml ? ext.stageHtml : ''
          var recTitle = (recScript && recScript.title && recScript.title !== '未命名灵感短片' ? recScript.title : '')
            || (recOutline && recOutline.title && recOutline.title !== '未命名灵感短片' ? recOutline.title : '')
            || deriveDistinctTitleFromInput(proj.rawInput, proj.importedFileName, proj.title || '未命名灵感短片')

          patchProjectById(proj.id, function (p) {
            var next = Object.assign({}, p, {
              title: recTitle || p.title,
              outline: recOutline || p.outline,
              script: recScript || p.script,
              needsSessionRecovery: false,
            })
            next.maxUnlockedStep = inferMaxUnlockedStep(next)
            if (!isStepUnlocked(next, next.activeStep)) {
              next.activeStep = isStepUnlocked(next, 'script') ? 'script' : 'outline'
            }
            return next
          }, true)

          var hasRecoveredAsset = Boolean(recOutline || recScript || recStageHtml)
          if (hasRecoveredAsset && fetchImpl) {
            var latest = projectById(store.get().app, proj.id) || proj
            var wsObj = resolveWorkspaceById(latest.workspaceId)
            var wsRoot = latest.workspacePath || (wsObj ? workspacePathOf(wsObj) : '')
            var relDir = hasContent(latest.projectRelDir) ? latest.projectRelDir : ('projects/' + latest.id)
            if (hasContent(wsRoot) && !latest.legacyRootBound) {
              try {
                var boot = await hostPostJson('/project/bootstrap', {
                  workspace: wsRoot,
                  projectRelDir: relDir,
                  projectId: latest.id,
                  sessionId: latest.sessionId,
                  title: recTitle,
                  entryMode: latest.entryMode,
                  advanceMode: latest.advanceMode,
                  rawInput: latest.rawInput,
                  importedFileName: latest.importedFileName,
                  styleId: latest.styleId,
                  aspectRatio: latest.aspectRatio,
                  fps: latest.fps,
                  recoveredStageHtml: recStageHtml,
                })
                var isoDir = (boot && boot.projectDir) || joinProjectPath(wsRoot, relDir)
                if (recOutline) {
                  await hostPostJson('/story/save', { workspace: isoDir, kind: 'outline', data: recOutline, styleId: latest.styleId, projectId: latest.id, sessionId: latest.sessionId })
                }
                if (recScript) {
                  await hostPostJson('/story/save', { workspace: isoDir, kind: 'script', data: recScript, styleId: latest.styleId, projectId: latest.id, sessionId: latest.sessionId })
                }
                if (recStageHtml) {
                  await refreshProjectState(latest.id)
                }
              } catch (e) { /* persist best-effort */ }
            }
          }
          return { ok: true, recovered: hasRecoveredAsset, title: recTitle }
        } catch (e) {
          return { ok: false, error: describeErr(e) }
        } finally {
          if (ownedRef && ref) safeRelease(ref)
          delete recoveringMap[projectId]
        }
      }

      async function reconcileWorkspaceProjects(wsIdOverride) {
        var curState = store.get()
        var wsId = wsIdOverride || (curState.app.launchDraft && curState.app.launchDraft.workspaceId) || curState.workspaces.selectedId
        var wsObj = resolveWorkspaceById(wsId)
        var wsRoot = wsObj ? workspacePathOf(wsObj) : ''
        var resolvedWsId = wsObj ? wsObj.workspaceId : (wsId || '')

        // 1) Immediate local arbitration so duplicate root bindings separate right away
        patchApp(function (app) {
          var arb = arbitrateProjectIsolation(app.projects, { workspacePath: wsRoot, workspaceId: resolvedWsId })
          return Object.assign({}, app, { projects: arb })
        }, true)

        // 2) Host /project/list reconciliation (when workspace path & host available)
        if (hasContent(wsRoot) && fetchImpl) {
          try {
            var listData = await hostGetJson('/project/list?workspace=' + encodeURIComponent(wsRoot))
            if (listData && listData.ok) {
              patchApp(function (app) {
                var dismissed = Array.isArray(app.dismissedProjectIds) ? app.dismissedProjectIds : []
                var list = arbitrateProjectIsolation(app.projects, {
                  workspacePath: wsRoot,
                  workspaceId: resolvedWsId,
                  legacyRoot: listData.legacyRoot || null,
                })

                function mergeFromDisk(existing, item, isLegacy) {
                  var diskTitle = (item.title && item.title !== '未命名灵感短片') ? item.title : ''
                  var localTitle = (existing.title && existing.title !== '未命名灵感短片') ? existing.title : ''
                  var bestTitle = diskTitle || localTitle || deriveDistinctTitleFromInput(existing.rawInput || item.rawInput, existing.importedFileName || item.importedFileName, '未命名灵感短片')
                  var merged = Object.assign({}, existing, {
                    workspaceId: existing.workspaceId || resolvedWsId,
                    workspacePath: wsRoot,
                    projectRelDir: isLegacy ? '' : (item.projectRelDir || existing.projectRelDir || ('projects/' + existing.id)),
                    projectDir: item.projectDir || existing.projectDir,
                    legacyRootBound: isLegacy,
                    sessionId: existing.sessionId || item.sessionId || '',
                    rawInput: existing.rawInput || item.rawInput || '',
                    importedFileName: existing.importedFileName || item.importedFileName || '',
                    title: bestTitle,
                    styleId: existing.styleId || item.styleId || 'apple_spatial',
                    styleSnapshot: existing.styleSnapshot || normalizeStyleSnapshot(item.styleSnapshot, item.styleId || existing.styleId) || null,
                    modelSelection: existing.modelSelection || normalizeModelSelection(item.modelSelection) || null,
                    outline: item.outline || existing.outline,
                    script: item.script || existing.script,
                    stageReady: Boolean(item.stageReady) || existing.stageReady,
                    stageMtime: Math.max(Number(item.stageMtime || 0), Number(existing.stageMtime || 0)),
                    entryUrl: item.entryUrl || existing.entryUrl,
                    frames: (Array.isArray(item.frames) && item.frames.length > 0) ? item.frames : existing.frames,
                    finalVideo: item.finalVideo || existing.finalVideo,
                    updatedAt: Math.max(Number(item.updatedAt || 0), Number(existing.updatedAt || 0)),
                  })
                  if (item.outline || item.script) merged.needsSessionRecovery = false
                  merged.maxUnlockedStep = inferMaxUnlockedStep(merged)
                  if (!isStepUnlocked(merged, merged.activeStep)) {
                    merged.activeStep = isStepUnlocked(merged, 'script') ? 'script' : 'outline'
                  }
                  return merged
                }

                var diskProjects = Array.isArray(listData.projects) ? listData.projects : []
                for (var i = 0; i < diskProjects.length; i += 1) {
                  var dp = diskProjects[i]
                  if (!dp || typeof dp !== 'object') continue
                  var dpKey = normalizePathKey(dp.projectDir)
                  var matchIdx = -1
                  for (var j = 0; j < list.length; j += 1) {
                    var lp = list[j]
                    if ((dp.projectId && lp.id === dp.projectId)
                      || (dpKey && normalizePathKey(projectDirOf(lp)) === dpKey)
                      || (hasContent(dp.sessionId) && lp.sessionId === dp.sessionId)) {
                      matchIdx = j
                      break
                    }
                  }
                  if (matchIdx >= 0) {
                    list[matchIdx] = mergeFromDisk(list[matchIdx], dp, false)
                  } else if (!dp.projectId || dismissed.indexOf(dp.projectId) < 0) {
                    var newId = dp.projectId || generateProjectId()
                    var fresh = createEmptyProject(newId)
                    fresh.started = true
                    fresh.status = 'ready'
                    fresh.activeStep = dp.stageReady ? 'stage' : (dp.script ? 'script' : 'outline')
                    list.push(mergeFromDisk(fresh, dp, false))
                  }
                }

                if (listData.legacyRoot) {
                  var leg = listData.legacyRoot
                  var legIdx = -1
                  for (var k = 0; k < list.length; k += 1) {
                    if (list[k].legacyRootBound === true && normalizePathKey(list[k].workspacePath) === normalizePathKey(wsRoot)) {
                      legIdx = k
                      break
                    }
                  }
                  if (legIdx >= 0) {
                    list[legIdx] = mergeFromDisk(list[legIdx], leg, true)
                  } else {
                    var legId = leg.projectId || ('legacy-' + resolvedWsId)
                    var legDismissKey = 'legacy-root:' + normalizePathKey(wsRoot)
                    if (dismissed.indexOf(legDismissKey) < 0 && dismissed.indexOf(legId) < 0) {
                      var legProj = createEmptyProject(legId)
                      legProj.started = true
                      legProj.status = 'ready'
                      legProj.activeStep = leg.stageReady ? 'stage' : (leg.script ? 'script' : 'outline')
                      list.push(mergeFromDisk(legProj, leg, true))
                    }
                  }
                }

                // Final deduplication by id and normalized projectDir
                var finalSeenId = {}
                var finalSeenDir = {}
                var deduped = []
                for (var d = 0; d < list.length; d += 1) {
                  var item = list[d]
                  if (finalSeenId[item.id]) continue
                  var dk = normalizePathKey(projectDirOf(item))
                  if (dk && finalSeenDir[dk]) continue
                  finalSeenId[item.id] = true
                  if (dk) finalSeenDir[dk] = true
                  deduped.push(item)
                }
                var nextActiveId = deduped.some(function (p) { return p.id === app.activeProjectId })
                  ? app.activeProjectId
                  : (deduped.length > 0 ? deduped[0].id : '')
                return Object.assign({}, app, { projects: deduped, activeProjectId: nextActiveId })
              }, true)
            }
          } catch (e) { /* offline — keep local arbitration */ }
        }

        // 3) Silent self-healing recovery from each project's own bound session
        var toRecover = store.get().app.projects.filter(function (p) {
          return p && p.started && hasContent(p.sessionId)
            && (p.needsSessionRecovery === true || (!p.outline && !p.script && p.status !== 'running'))
        })
        for (var r = 0; r < toRecover.length; r += 1) {
          await recoverProjectFromOwnSession(toRecover[r].id)
        }
        return store.get().app.projects
      }

      // ---- 视图导航（含步骤渐进门禁硬拦截 + 切换项目彻底清场） ----
      function setActiveStep(step) {
        if (FLOW_STEPS.indexOf(step) < 0) return false
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!proj || !isStepUnlocked(proj, step)) return false
        patchProjectById(proj.id, function (p) { return Object.assign({}, p, { activeStep: step }) }, true)
        var targetDir = resolveProjectDir(proj)
        if (hasContent(targetDir)) {
          refreshProjectState(proj.id)
        }
        return true
      }

      function openLauncher() {
        abortInFlightSparks()
        abortInFlightVibeStyles()
        lastAppliedSparkPrompt = ''
        teardownLiveRuntime()
        patchLaunchDraft(function (d) {
          var fs = normalizeFieldSources(d.fieldSources)
          fs.rawInput = 'default'
          var nextSampleRef = (fs.style === 'user' && d.sampleRef && d.sampleRef.vibeId)
            ? normalizeSampleRef({ vibeId: d.sampleRef.vibeId, vibeSource: d.sampleRef.vibeSource || '' })
            : null
          return Object.assign({}, d, {
            rawInput: '',
            importedFileName: '',
            fieldSources: fs,
            sampleRef: nextSampleRef,
            risks: [],
            feasibilityNote: '',
          })
        }, true)
        store.set(function (s) {
          var prevSparks = s.sparks || emptySparkState()
          return Object.assign({}, s, {
            viewMode: 'launch',
            sparks: Object.assign({}, prevSparks, { loading: false, activeSparkId: '' }),
          })
        })
        reconcileWorkspaceProjects().catch(function () {})
      }

      function resumeStudio(projectId) {
        var app = store.get().app
        var target = projectId ? projectById(app, projectId) : projectById(app, app.activeProjectId)
        if (!target) return false
        teardownLiveRuntime()
        patchApp(function (curApp) { return Object.assign({}, curApp, { activeProjectId: target.id }) }, true)
        store.set(function (s) {
          return Object.assign({}, s, {
            viewMode: 'studio',
            liveTimeline: projectLiveStudioTimeline(null, target),
            taskTree: summarizeTimelineProjection(null),
          })
        })
        var targetDir = resolveProjectDir(target)
        if (hasContent(targetDir)) {
          refreshProjectState(target.id)
          startWorkspaceWatch(target.id, targetDir)
        }
        if (hasContent(target.sessionId)) bindSession(target.sessionId)
        if (target.status === 'running') startRunningPoll(target.id)
        return true
      }

      function deleteProject(projectId) {
        if (!projectId) return false
        var curApp = store.get().app
        var exists = projectById(curApp, projectId)
        if (!exists) return false
        var wasActive = curApp.activeProjectId === projectId
        var remaining = curApp.projects.filter(function (p) { return p.id !== projectId })
        delete storySyncMeta[projectId]

        if (wasActive) teardownLiveRuntime()

        var nextActiveId = wasActive
          ? (remaining.length > 0 ? remaining[0].id : '')
          : curApp.activeProjectId

        patchApp(function (app) {
          var prevDismissed = Array.isArray(app.dismissedProjectIds) ? app.dismissedProjectIds.slice() : []
          if (prevDismissed.indexOf(projectId) < 0) prevDismissed.push(projectId)
          if (exists.legacyRootBound && hasContent(exists.workspacePath)) {
            var legKey = 'legacy-root:' + normalizePathKey(exists.workspacePath)
            if (prevDismissed.indexOf(legKey) < 0) prevDismissed.push(legKey)
          }
          return Object.assign({}, app, {
            activeProjectId: nextActiveId,
            dismissedProjectIds: prevDismissed,
            projects: remaining,
          })
        }, true)

        if (wasActive) {
          if (nextActiveId && store.get().viewMode === 'studio') {
            resumeStudio(nextActiveId)
          } else if (!nextActiveId) {
            store.set(function (s) { return Object.assign({}, s, { viewMode: 'launch' }) })
          }
        }
        return true
      }

      function setRightView(view) {
        var next = view === 'trajectory' ? 'trajectory' : 'chat'
        store.set(function (s) { return Object.assign({}, s, { rightView: next }) })
      }

      function toggleRightCollapsed() {
        store.set(function (s) { return Object.assign({}, s, { rightCollapsed: !s.rightCollapsed }) })
      }

      function setRightCollapsed(collapsed) {
        store.set(function (s) { return Object.assign({}, s, { rightCollapsed: Boolean(collapsed) }) })
      }

      function canOpenNativeTimeline() {
        var sr = getService('sidebarRight')
        return Boolean(sr && (typeof sr.openTabIn === 'function' || typeof sr.openTab === 'function'))
      }

      function openNativeTimelineSidebar() {
        var sr = getService('sidebarRight')
        if (!sr) return false
        var proj = projectById(store.get().app, store.get().app.activeProjectId)
        var sid = proj ? proj.sessionId : ''
        try {
          if (hasContent(sid) && typeof sr.openTabIn === 'function') {
            sr.openTabIn(sid, 'timeline')
            return true
          }
          if (typeof sr.openTab === 'function') {
            sr.openTab('timeline')
            return true
          }
        } catch (e) { /* noop */ }
        return false
      }

      function setRightWidth(w) {
        var clamped = Math.max(260, Math.min(580, Math.round(Number(w) || 360)))
        store.set(function (s) { return Object.assign({}, s, { rightWidth: clamped }) })
      }

      function toggleCodeExpanded() {
        store.set(function (s) { return Object.assign({}, s, { codeExpanded: !s.codeExpanded }) })
      }

      function clearNotice() {
        store.set(function (s) { return Object.assign({}, s, { notice: '' }) })
      }

      function activate() {
        try { refreshWorkspaces() } catch (e) { log('activate refreshWorkspaces failed', e) }
        try { subscribeModelCatalogUpdates() } catch (e) { log('activate subscribeModelCatalogUpdates failed', e) }
        try { refreshModelCatalog().catch(function () {}) } catch (e) { log('activate refreshModelCatalog failed', e) }
        try { reconcileWorkspaceProjects().catch(function () {}) } catch (e) { log('activate reconcileWorkspaceProjects failed', e) }
        try { syncFavoriteStylesWithHost().catch(function () {}) } catch (e) { log('activate syncFavoriteStylesWithHost failed', e) }
        try {
          var proj = projectById(store.get().app, store.get().app.activeProjectId)
          if (store.get().viewMode === 'studio' && proj && proj.started) {
            var targetDir = resolveProjectDir(proj)
            if (hasContent(targetDir)) {
              refreshProjectState(proj.id)
              startWorkspaceWatch(proj.id, targetDir)
            }
            if (hasContent(proj.sessionId)) bindSession(proj.sessionId)
            if (proj.status === 'running') startRunningPoll(proj.id)
          }
        } catch (e) { log('activate studio resume failed', e) }
      }

      function dispose() {
        disposed = true
        abortInFlightSparks()
        abortInFlightVibeStyles()
        teardownLiveRuntime()
        if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null }
        if (typeof unsubList === 'function') { try { unsubList() } catch (e) { /* noop */ } unsubList = null }
        for (var i = 0; i < unsubCatalogEvents.length; i += 1) {
          try { unsubCatalogEvents[i]() } catch (e) { /* noop */ }
        }
        unsubCatalogEvents = []
        remoteEventsSubscribed = false
        hostResetSubscribed = false
        serviceWatcherSubscribed = false
        if (typeof unsubNativeCatalogStore === 'function') { try { unsubNativeCatalogStore() } catch (e) { /* noop */ } unsubNativeCatalogStore = null }
        if (typeof unsubServiceReady === 'function') { try { unsubServiceReady() } catch (e) { /* noop */ } unsubServiceReady = null }
        if (typeof unsubHostReset === 'function') { try { unsubHostReset() } catch (e) { /* noop */ } unsubHostReset = null }
        try { draftStore.saveAppState(store.get().app) } catch (e) { /* noop */ }
      }

      return {
        store: store,
        getState: function () { return store.get() },
        subscribe: function (fn) { return store.subscribe(fn) },
        activate: activate,
        dispose: dispose,
        refreshWorkspaces: refreshWorkspaces,
        refreshModelCatalog: refreshModelCatalog,
        setDraftModelSelection: setDraftModelSelection,
        applyModelSelectionToSession: applyModelSelectionToSession,
        setDraftField: setDraftField,
        rollIdeaBlindbox: rollIdeaBlindbox,
        rollIdeaSparks: rollIdeaSparks,
        applySparkToDraft: applySparkToDraft,
        setSparkCategory: setSparkCategory,
        closeSparkTray: closeSparkTray,
        selectDraftStyle: selectDraftStyle,
        rollVibeStyles: rollVibeStyles,
        setVibeCategory: setVibeCategory,
        resetClassicStyles: resetClassicStyles,
        syncFavoriteStylesWithHost: syncFavoriteStylesWithHost,
        toggleFavoriteStyle: toggleFavoriteStyle,
        saveCustomDnaAsFavorite: saveCustomDnaAsFavorite,
        applyFavoriteStyle: applyFavoriteStyle,
        renameFavoriteStyle: renameFavoriteStyle,
        removeFavoriteStyle: removeFavoriteStyle,
        toggleFavoriteVaultExpanded: toggleFavoriteVaultExpanded,
        setEditingFavoriteId: setEditingFavoriteId,
        importDocumentText: importDocumentText,
        startStudioProject: startStudioProject,
        saveStoryKind: saveStoryKind,
        advanceOutlineToScript: advanceOutlineToScript,
        rerollOutline: rerollOutline,
        switchOutlineAngle: switchOutlineAngle,
        advanceScriptToStage: advanceScriptToStage,
        submitPinpointRevision: submitPinpointRevision,
        createProjectSnapshot: createProjectSnapshot,
        restoreProjectVersion: restoreProjectVersion,
        triggerVerifyFrames: triggerVerifyFrames,
        startMp4Export: startMp4Export,
        ensureAutoMp4Output: ensureAutoMp4Output,
        downloadFinalVideo: downloadFinalVideo,
        openFinalVideoArtifact: downloadFinalVideo,
        reconcileWorkspaceProjects: reconcileWorkspaceProjects,
        recoverProjectFromOwnSession: recoverProjectFromOwnSession,
        refreshProjectState: refreshProjectState,
        setActiveStep: setActiveStep,
        openLauncher: openLauncher,
        resumeStudio: resumeStudio,
        deleteProject: deleteProject,
        teardownLiveRuntime: teardownLiveRuntime,
        setRightView: setRightView,
        toggleRightCollapsed: toggleRightCollapsed,
        setRightCollapsed: setRightCollapsed,
        canOpenNativeTimeline: canOpenNativeTimeline,
        openNativeTimelineSidebar: openNativeTimelineSidebar,
        setRightWidth: setRightWidth,
        toggleCodeExpanded: toggleCodeExpanded,
        clearNotice: clearNotice,
        fetchPackState: fetchPackState,
        importPackHost: importPackHost,
        rollbackPackHost: rollbackPackHost,
        runSelfTestHost: runSelfTestHost,
        applyWatchEvent: applyWatchEvent,
        syncLiveTimeline: syncLiveTimeline,
      }
    }

    // --- module: src/client/styles.js ---
    // ==========================================================================
    // styles.js · DSH 原生克制视觉体系（零 UI 渐变 + 0.5px 极细边框 + 居中视觉聚焦 + 任务树）
    // --------------------------------------------------------------------------
    // 严格遵循 DeepSeek Harness 原生设计语言（--dsw-* Token）：
    //   - 所有主按钮、标题、页面背景、状态条、引文框 100% 去除 linear/radial-gradient 与霓虹投影
    //   - 主按钮统一使用高对比度纯色（浅色深墨黑 / 深色纯白，--dsw-alias-button-primary-fill）
    //   - 仅保留极克制的低饱和弥散光晕于生成等待期画布容器（.dca-latent-canvas）内部
    // ==========================================================================
    var CSS = [
      '.dca-root{position:relative;display:flex;flex-direction:column;flex:1 1 auto;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;',
      '--dca-bg:var(--dsw-alias-bg-base,#ffffff);',
      '--dca-surface:var(--dsw-alias-bg-layer-1,#ffffff);',
      '--dca-surface-2:var(--dsw-alias-interactive-bg-hover,rgba(15,23,42,0.04));',
      '--dca-border:var(--dsw-alias-border-l2,rgba(15,23,42,0.09));',
      '--dca-border-strong:var(--dsw-alias-border-l3,rgba(15,23,42,0.16));',
      '--dca-text:var(--dsw-alias-label-primary,#111827);',
      '--dca-muted:var(--dsw-alias-label-secondary,#6b7280);',
      '--dca-brand:var(--dsw-alias-brand-primary-new-colorprimary-new-color,var(--dsw-alias-state-business-primary,#3b82f6));',
      '--dca-brand-soft:rgba(59,130,246,0.09);',
      '--dca-btn-primary-bg:var(--dsw-alias-button-primary-fill,#18181b);',
      '--dca-btn-primary-fg:var(--dsw-alias-label-primary-foreground,#ffffff);',
      '--dca-ok:var(--dsw-alias-state-success-primary,#16a34a);',
      '--dca-warn:var(--dsw-alias-state-warn-primary,#d97706);',
      '--dca-danger:var(--dsw-alias-state-error-primary,#dc2626);',
      '--dca-r-sm:var(--dsw-radius-sm,8px);',
      '--dca-r-lg:var(--dsw-radius-lg,12px);',
      '--dca-seg-track:#eef1f6;',
      '--dca-seg-active-bg:#ffffff;',
      '--dca-seg-active-fg:#0f172a;',
      '--dca-seg-active-border:rgba(15,23,42,0.14);',
      '--dca-seg-idle-fg:#334155;',
      '--dca-seg-locked-fg:#64748b;',
      '--dca-step-badge-bg:#18181b;',
      '--dca-step-badge-fg:#ffffff;',
      '--dca-latent-surface:#f4f6fb;',
      '--dca-act-track-bg:#e5eaf2;',
      '--dca-act-bg:#eef2f7;',
      '--dca-act-fg:#475569;',
      '--dca-act-active-bg:#dbeafe;',
      '--dca-act-active-fg:#0f172a;',
      '--dca-act-divider:rgba(15,23,42,0.12);',
      '--dca-playhead-fg:#0f172a;',
      '--dca-playhead-halo:rgba(255,255,255,0.92);',
      'background:var(--dca-bg);color:var(--dca-text);',
      'font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"PingFang SC","SF Pro Text",sans-serif);}',

      'body[data-ds-dark-theme] .dca-root,.dca-root[data-theme="dark"]{',
      '--dca-bg:var(--dsw-alias-bg-base,#111113);',
      '--dca-surface:var(--dsw-alias-bg-layer-1,#18181b);',
      '--dca-surface-2:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,0.055));',
      '--dca-border:var(--dsw-alias-border-l2,rgba(255,255,255,0.10));',
      '--dca-border-strong:var(--dsw-alias-border-l3,rgba(255,255,255,0.18));',
      '--dca-text:var(--dsw-alias-label-primary,#f4f4f5);',
      '--dca-muted:var(--dsw-alias-label-secondary,#a1a1aa);',
      '--dca-brand:var(--dsw-alias-brand-primary-new-colorprimary-new-color,var(--dsw-alias-state-business-primary,#60a5fa));',
      '--dca-brand-soft:rgba(96,165,250,0.14);',
      '--dca-btn-primary-bg:var(--dsw-alias-button-primary-fill,#f4f4f5);',
      '--dca-btn-primary-fg:var(--dsw-alias-label-primary-foreground,#111113);',
      '--dca-seg-track:rgba(255,255,255,0.075);',
      '--dca-seg-active-bg:#27272a;',
      '--dca-seg-active-fg:#f8fafc;',
      '--dca-seg-active-border:rgba(255,255,255,0.18);',
      '--dca-seg-idle-fg:#d4d4d8;',
      '--dca-seg-locked-fg:#9ca3af;',
      '--dca-step-badge-bg:#f4f4f5;',
      '--dca-step-badge-fg:#111113;',
      '--dca-latent-surface:#0d1017;',
      '--dca-act-track-bg:#14171f;',
      '--dca-act-bg:#1c1f26;',
      '--dca-act-fg:#a1a1aa;',
      '--dca-act-active-bg:#1e293b;',
      '--dca-act-active-fg:#f8fafc;',
      '--dca-act-divider:rgba(255,255,255,0.12);',
      '--dca-playhead-fg:#ffffff;',
      '--dca-playhead-halo:rgba(15,23,42,0.88);}',

      '@keyframes dcaPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.42;transform:scale(.9)}}',
      '@keyframes dcaDice{0%{transform:rotate(0deg) scale(1)}50%{transform:rotate(180deg) scale(1.08)}100%{transform:rotate(360deg) scale(1)}}',
      '@keyframes dcaSlowSpin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}',
      '@keyframes dcaSkelPulse{0%,100%{opacity:.45}50%{opacity:.85}}',
      '@keyframes dcaAuroraDrift1{0%,100%{transform:translate3d(-10%,-6%,0) scale(1)}50%{transform:translate3d(12%,8%,0) scale(1.08)}}',
      '@keyframes dcaAuroraDrift2{0%,100%{transform:translate3d(12%,10%,0) scale(1.04)}50%{transform:translate3d(-12%,-8%,0) scale(0.95)}}',
      '@keyframes dcaAuroraDrift3{0%,100%{transform:translate3d(4%,-10%,0) scale(0.96)}50%{transform:translate3d(-8%,10%,0) scale(1.06)}}',
      '@keyframes dcaSheenSweep{0%{transform:translateX(-140%) skewX(-20deg)}100%{transform:translateX(240%) skewX(-20deg)}}',
      '@keyframes dcaDenoiseReveal{0%{filter:blur(12px);opacity:0;transform:scale(1.01)}100%{filter:blur(0);opacity:1;transform:scale(1)}}',

      '.dca-denoise-reveal{animation:dcaDenoiseReveal 0.45s cubic-bezier(0.22,1,0.36,1) both;}',

      // ---- Native DSH Buttons & Pills (Zero gradients, crisp 0.5px borders, solid primary fill) ----
      '.dca-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:var(--dca-r-sm);padding:6px 12px;',
      'font:inherit;font-size:12.5px;font-weight:500;border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);',
      'color:var(--dca-text);cursor:pointer;transition:background .14s ease,border-color .14s ease,color .14s ease,opacity .14s ease;white-space:nowrap;box-shadow:none;}',
      '.dca-btn:hover:not(:disabled){background:var(--dca-surface-2);border-color:var(--dca-border-strong);}',
      '.dca-btn:active:not(:disabled){opacity:.84;}',
      '.dca-btn:disabled{opacity:.42;cursor:not-allowed;}',
      '.dca-btn-sm{padding:4px 9px;font-size:11.5px;border-radius:var(--dca-r-sm);gap:5px;}',
      '.dca-btn-primary{background:var(--dca-btn-primary-bg);color:var(--dca-btn-primary-fg);border:0.5px solid var(--dca-btn-primary-bg);font-weight:600;box-shadow:none;}',
      '.dca-btn-primary:hover:not(:disabled){opacity:.88;background:var(--dca-btn-primary-bg);border-color:var(--dca-btn-primary-bg);}',
      '.dca-btn-ghost{background:transparent;border:0.5px solid transparent;color:var(--dca-muted);}',
      '.dca-btn-ghost:hover:not(:disabled){background:var(--dca-surface-2);color:var(--dca-text);}',
      '.dca-btn-ghost-on{background:var(--dca-surface-2);color:var(--dca-text);border-color:var(--dca-border);}',

      '.dca-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border-radius:6px;',
      'border:0.5px solid transparent;background:transparent;color:var(--dca-muted);cursor:pointer;transition:background .14s ease,color .14s ease,border-color .14s ease;flex:none;}',
      '.dca-icon-btn:hover:not(:disabled){background:var(--dca-surface-2);color:var(--dca-text);border-color:var(--dca-border);}',
      '.dca-icon-btn:disabled{opacity:.32;cursor:not-allowed;}',
      '.dca-icon-btn-danger:hover:not(:disabled){color:var(--dca-danger);background:rgba(220,38,38,0.08);border-color:rgba(220,38,38,0.2);}',

      '.dca-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:500;',
      'border:0.5px solid var(--dca-border);background:var(--dca-surface);color:var(--dca-muted);cursor:pointer;transition:background .14s ease,border-color .14s ease,color .14s ease;white-space:nowrap;}',
      '.dca-pill:hover{color:var(--dca-text);background:var(--dca-surface-2);border-color:var(--dca-border-strong);}',
      '.dca-pill-on{background:var(--dca-brand-soft);border-color:var(--dca-brand);color:var(--dca-brand);font-weight:600;}',

      // ---- Launchpad (Vertically & Horizontally Centered 680px Focus, Zero Gradients) ----
      '.dca-launch{container-type:inline-size;container-name:dca-launch;flex:1 1 auto;overflow-y:auto;padding:28px 24px 36px;display:flex;flex-direction:column;background:var(--dca-bg);}',
      '.dca-launch-inner{width:100%;max-width:680px;display:flex;flex-direction:column;gap:16px;margin:auto;}',
      '.dca-resume-pill{align-self:center;display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border-radius:999px;',
      'border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);color:var(--dca-text);font-size:12px;font-weight:500;cursor:pointer;transition:background .14s ease,border-color .14s ease;}',
      '.dca-resume-pill:hover{background:var(--dca-surface-2);border-color:var(--dca-brand);color:var(--dca-brand);}',
      '.dca-launch-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;margin-bottom:2px;}',
      '.dca-launch-title{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--dca-text);}',
      '.dca-launch-sub{margin:0;font-size:13px;color:var(--dca-muted);line-height:1.55;max-width:520px;}',
      '.dca-recent-section{display:flex;flex-direction:column;gap:7px;}',
      '.dca-recent-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.dca-recent-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}',
      '@media (max-width:560px){.dca-recent-grid{grid-template-columns:1fr;}}',
      '.dca-recent-card{display:flex;align-items:center;gap:4px;padding:4px 6px 4px 10px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface);transition:border-color .14s ease,background .14s ease;min-width:0;}',
      '.dca-recent-card:hover{border-color:var(--dca-border-strong);background:var(--dca-surface-2);}',
      '.dca-recent-btn{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:7px;padding:4px 0;border:none;background:transparent;color:var(--dca-text);font:inherit;font-size:12px;font-weight:500;cursor:pointer;text-align:left;}',
      '.dca-recent-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-recent-del{opacity:.55;}',
      '.dca-recent-card:hover .dca-recent-del{opacity:1;}',

      '.dca-pod{position:relative;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);padding:12px 14px;display:flex;flex-direction:column;gap:10px;transition:border-color .16s ease;}',
      '.dca-pod:focus-within{border-color:var(--dca-brand);}',
      '.dca-pod-drag{border-color:var(--dca-brand);border-style:dashed;background:var(--dca-brand-soft);}',
      '.dca-pod-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dca-pod-tabs{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:var(--dca-r-sm);background:var(--dca-seg-track);border:0.5px solid var(--dca-border);}',
      '.dca-pod-tab{border:0.5px solid transparent;background:transparent;color:var(--dca-seg-idle-fg);font:inherit;font-size:11.5px;font-weight:500;padding:4px 10px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:background .14s ease,color .14s ease,border-color .14s ease;}',
      '.dca-pod-tab:hover{color:var(--dca-seg-active-fg);}',
      '.dca-pod-tab-on{background:var(--dca-seg-active-bg);border-color:var(--dca-seg-active-border);color:var(--dca-seg-active-fg);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,0.06);}',
      '.dca-pod-actions{display:flex;align-items:center;gap:6px;}',
      '.dca-dice-spin svg{animation:dcaDice .46s cubic-bezier(0.22,1,0.36,1);}',
      '.dca-textarea{width:100%;box-sizing:border-box;min-height:104px;border:none;outline:none;background:transparent;color:var(--dca-text);font:inherit;font-size:14px;line-height:1.6;resize:vertical;padding:4px 2px;}',
      '.dca-pod-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:0.5px solid var(--dca-border);min-width:0;}',
      '.dca-pod-model-bar{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;}',
      '.dca-pod-model-wrap,.dca-pod-effort-wrap{position:relative;display:inline-flex;align-items:center;min-width:0;max-width:100%;}',
      '.dca-model-pill,.dca-effort-pill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:999px;border:0.5px solid var(--dca-border);background:var(--dca-surface-2);color:var(--dca-text);font:inherit;font-size:11.5px;font-weight:500;cursor:pointer;min-width:0;max-width:260px;white-space:nowrap;transition:background .14s ease,border-color .14s ease,color .14s ease;}',
      '.dca-effort-pill{max-width:160px;color:var(--dca-muted);}',
      '.dca-model-pill:hover,.dca-effort-pill:hover{border-color:var(--dca-border-strong);color:var(--dca-text);}',
      '.dca-model-pill-on{border-color:var(--dca-brand);background:var(--dca-brand-soft);color:var(--dca-text);}',
      '.dca-model-pill-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-effort-prefix,.dca-effort-val{white-space:nowrap;}',
      '.dca-model-badge{display:inline-flex;align-items:center;padding:1px 5px;border-radius:999px;font-size:10px;font-weight:600;border:0.5px solid var(--dca-border);background:var(--dca-surface);color:var(--dca-muted);flex:none;white-space:nowrap;}',
      '.dca-model-badge-success{color:var(--dca-ok);border-color:rgba(22,163,74,0.3);background:rgba(22,163,74,0.08);}',
      '.dca-model-badge-info{color:var(--dca-brand);border-color:rgba(59,130,246,0.3);background:var(--dca-brand-soft);}',
      '.dca-model-badge-warning{color:var(--dca-warn);border-color:rgba(217,119,6,0.3);background:rgba(217,119,6,0.08);}',
      '.dca-model-popover{left:0;right:auto;top:calc(100% + 6px);width:300px;max-width:min(320px,calc(100vw - 24px));padding:8px;gap:6px;z-index:45;}',
      '.dca-effort-popover{left:0;right:auto;top:calc(100% + 6px);width:184px;max-width:min(220px,calc(100vw - 24px));padding:6px;gap:2px;z-index:45;}',
      '.dca-model-pop-head{display:flex;align-items:center;justify-content:space-between;gap:6px;}',
      '.dca-model-pop-title{font-size:11.5px;font-weight:600;color:var(--dca-muted);padding:0 4px;}',
      '.dca-model-search-wrap{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:5px;padding:0 8px;height:28px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface-2);color:var(--dca-muted);}',
      '.dca-model-search-wrap:focus-within{border-color:var(--dca-brand);background:var(--dca-surface);}',
      '.dca-model-search{flex:1 1 auto;min-width:0;border:none;outline:none;background:transparent;color:var(--dca-text);font:inherit;font-size:12px;}',
      '.dca-model-clear-btn{width:18px;height:18px;}',
      '.dca-model-groups{display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;padding-right:2px;}',
      '.dca-model-group{display:flex;flex-direction:column;gap:2px;}',
      '.dca-model-group-label{font-size:10.5px;font-weight:600;color:var(--dca-muted);padding:4px 6px 2px;}',
      '.dca-model-option{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:6px 8px;border-radius:var(--dca-r-sm);border:0.5px solid transparent;background:transparent;color:var(--dca-text);font:inherit;font-size:12px;text-align:left;cursor:pointer;transition:background .12s ease;}',
      '.dca-model-option:hover,.dca-model-option-active{background:var(--dca-surface-2);}',
      '.dca-model-option-on{background:var(--dca-brand-soft);color:var(--dca-text);font-weight:600;}',
      '.dca-model-opt-main{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;}',
      '.dca-model-opt-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-model-empty{padding:14px 8px;text-align:center;font-size:12px;color:var(--dca-muted);}',
      '.dca-model-failures{border-top:0.5px solid var(--dca-border);padding-top:6px;display:flex;flex-direction:column;gap:3px;}',
      '.dca-model-failure{font-size:11px;color:var(--dca-muted);line-height:1.4;padding:0 4px;}',
      '.dca-model-failure-name{font-weight:600;color:var(--dca-warn);}',
      '.dca-pod-shortcut{font-size:11px;color:var(--dca-muted);white-space:nowrap;flex:none;opacity:.85;}',
      '.dca-spark-tray{border-top:0.5px solid var(--dca-border);padding-top:10px;display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.dca-spark-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;}',
      '.dca-spark-cats{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0;}',
      '.dca-spark-cat{border:0.5px solid var(--dca-border);background:transparent;color:var(--dca-muted);font:inherit;font-size:11px;font-weight:500;padding:3px 8px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background .12s ease,border-color .12s ease,color .12s ease;}',
      '.dca-spark-cat:hover:not(:disabled){background:var(--dca-surface-2);color:var(--dca-text);border-color:var(--dca-border-strong);}',
      '.dca-spark-cat:disabled{opacity:.55;cursor:default;}',
      '.dca-spark-cat-on{background:var(--dca-surface-2);border-color:var(--dca-border-strong);color:var(--dca-text);font-weight:600;}',
      '.dca-spark-tools{display:inline-flex;align-items:center;gap:5px;flex:none;margin-left:auto;}',
      '.dca-spark-status{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--dca-muted);min-height:16px;}',
      '.dca-spark-source{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-spark-hint{white-space:nowrap;opacity:.8;}',
      '.dca-spark-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;min-width:0;}',
      '.dca-spark-card{display:flex;flex-direction:column;text-align:left;padding:0;overflow:hidden;min-height:208px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);color:var(--dca-text);font:inherit;cursor:pointer;transition:border-color .14s ease,transform .14s ease;min-width:0;}',
      '.dca-spark-card:hover{border-color:var(--dca-border-strong);transform:translateY(-1px);}',
      '.dca-spark-card-on{border-color:var(--dca-brand);box-shadow:inset 0 0 0 1px var(--dca-brand);}',
      '.dca-spark-art{position:relative;width:100%;aspect-ratio:240/112;overflow:hidden;background:var(--dca-surface-2);border-bottom:0.5px solid var(--dca-border);flex:none;}',
      '.dca-spark-svg{display:block;width:100%;height:100%;}',
      '.dca-spark-card:hover .dca-art-drift{transform:translateX(2px);transition:transform .38s cubic-bezier(0.22,1,0.36,1);}',
      '.dca-spark-card:hover .dca-art-pulse{transform:scale(1.06);transform-box:fill-box;transform-origin:center;transition:transform .38s cubic-bezier(0.22,1,0.36,1);}',
      '.dca-spark-art-badges{position:absolute;top:6px;left:6px;display:inline-flex;align-items:center;gap:4px;max-width:calc(100% - 12px);}',
      '.dca-spark-art-tag{padding:1px 6px;border-radius:999px;font-size:10px;font-weight:600;background:rgba(15,23,42,0.68);color:#f8fafc;border:0.5px solid rgba(255,255,255,0.18);white-space:nowrap;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);}',
      '.dca-spark-art-dots{position:absolute;right:6px;bottom:6px;display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:999px;background:rgba(15,23,42,0.58);border:0.5px solid rgba(255,255,255,0.16);}',
      '.dca-spark-pal-label{font-size:9px;font-weight:500;color:rgba(248,250,252,0.88);margin-right:2px;white-space:nowrap;}',
      '.dca-preview-disclaimer{position:absolute;left:6px;bottom:6px;padding:1px 5px;border-radius:4px;font-size:9px;font-weight:500;line-height:1.35;background:rgba(15,23,42,0.56);color:rgba(248,250,252,0.86);border:0.5px solid rgba(255,255,255,0.16);pointer-events:none;white-space:nowrap;}',
      '.dca-preview-disclaimer-sm{left:5px;bottom:4px;font-size:8.5px;padding:1px 4px;}',
      '.dca-duration-tip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;border:0.5px solid var(--dca-border);background:var(--dca-surface-2);color:var(--dca-muted);font-size:11.5px;line-height:1.45;}',
      '.dca-spark-dot{width:7px;height:7px;border-radius:50%;border:0.5px solid rgba(255,255,255,0.35);flex:none;}',
      '.dca-spark-body{flex:1 1 auto;display:flex;flex-direction:column;gap:5px;padding:9px 10px 10px;min-width:0;}',
      '.dca-spark-title-row{display:flex;align-items:center;justify-content:space-between;gap:5px;min-width:0;}',
      '.dca-spark-title{font-size:12.5px;font-weight:650;line-height:1.35;color:var(--dca-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}',
      '.dca-spark-applied{display:inline-flex;align-items:center;gap:2px;font-size:10px;font-weight:600;color:var(--dca-brand);background:var(--dca-brand-soft);padding:1px 5px;border-radius:999px;flex:none;white-space:nowrap;}',
      '.dca-spark-hook{font-size:11px;line-height:1.48;color:var(--dca-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:32px;}',
      '.dca-spark-motion{margin-top:auto;padding-top:4px;display:inline-flex;align-items:center;gap:4px;font-size:10.5px;color:var(--dca-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.dca-spark-skel{min-height:208px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);overflow:hidden;display:flex;flex-direction:column;gap:8px;padding-bottom:10px;}',
      '.dca-spark-skel-art{width:100%;aspect-ratio:240/112;background:var(--dca-surface-2);animation:dcaSkelPulse 1.5s ease-in-out infinite;}',
      '.dca-spark-skel-line{height:10px;margin:0 10px;border-radius:4px;background:var(--dca-surface-2);animation:dcaSkelPulse 1.5s ease-in-out infinite;}',
      '.dca-spark-skel-lg{width:68%;height:12px;}',
      '.dca-spark-skel-md{width:88%;}',
      '.dca-spark-skel-sm{width:54%;margin-top:auto;}',
      '.dca-file-badge{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:500;background:rgba(22,163,74,0.10);color:var(--dca-ok);}',

      '.dca-style-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;}',
      '.dca-style-bar-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;}',
      '.dca-style-cats{display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;min-width:0;}',
      '.dca-style-cat{border:0.5px solid var(--dca-border);background:transparent;color:var(--dca-muted);font:inherit;font-size:11px;font-weight:500;padding:2px 8px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background .12s ease,border-color .12s ease,color .12s ease;}',
      '.dca-style-cat:hover:not(:disabled){background:var(--dca-surface-2);color:var(--dca-text);border-color:var(--dca-border-strong);}',
      '.dca-style-cat:disabled{opacity:.5;cursor:default;}',
      '.dca-style-cat-on{background:var(--dca-surface-2);border-color:var(--dca-border-strong);color:var(--dca-text);font-weight:600;}',
      '.dca-style-bar-tools{display:inline-flex;align-items:center;gap:5px;flex:none;margin-left:auto;}',
      '.dca-style-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}',
      '@media (max-width:640px){.dca-style-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
      '.dca-style-card-wrap{position:relative;display:flex;min-width:0;}',
      '.dca-style-card-wrap > .dca-style-card{width:100%;}',
      '.dca-style-fav-btn{position:absolute;top:12px;left:12px;width:22px;height:22px;padding:0;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;border:0.5px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.58);color:#f8fafc;cursor:pointer;z-index:2;opacity:0;transition:opacity .14s ease,background .14s ease,color .14s ease,border-color .14s ease;}',
      '.dca-style-card-wrap:hover .dca-style-fav-btn,.dca-style-card-wrap:focus-within .dca-style-fav-btn,.dca-style-fav-btn-on{opacity:1;}',
      '.dca-style-fav-btn:hover{background:rgba(15,23,42,0.82);}',
      '.dca-style-fav-btn-on{background:var(--dca-brand);border-color:var(--dca-brand);color:#ffffff;}',
      '.dca-dna-fav-btn{display:inline-flex;align-items:center;gap:4px;margin-left:auto;padding:2px 7px;border-radius:999px;border:0.5px solid var(--dca-border);background:var(--dca-surface-2);color:var(--dca-muted);font:inherit;font-size:10.5px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none;transition:background .12s ease,border-color .12s ease,color .12s ease;}',
      '.dca-dna-fav-btn:hover{color:var(--dca-text);border-color:var(--dca-border-strong);}',
      '.dca-dna-fav-btn-on{color:var(--dca-brand);border-color:var(--dca-brand);background:var(--dca-brand-soft);}',
      '.dca-fav-vault{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-fav-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;}',
      '.dca-fav-heading{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--dca-text);white-space:nowrap;}',
      '.dca-fav-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0;}',
      '.dca-fav-card-wrap{position:relative;display:flex;flex-direction:column;min-width:0;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface);overflow:hidden;transition:border-color .14s ease,background .14s ease;}',
      '.dca-fav-card-wrap:hover{border-color:var(--dca-border-strong);}',
      '.dca-fav-card-wrap-on{border-color:var(--dca-brand);box-shadow:inset 0 0 0 1px var(--dca-brand);}',
      '.dca-fav-card{display:flex;flex-direction:column;gap:5px;width:100%;padding:6px 6px 7px;border:none;background:transparent;color:var(--dca-text);font:inherit;text-align:left;cursor:pointer;min-width:0;}',
      '.dca-fav-art{height:40px;border-radius:5px;}',
      '.dca-fav-card-tools{position:absolute;top:10px;right:10px;display:inline-flex;align-items:center;gap:3px;opacity:0;transition:opacity .14s ease;z-index:2;}',
      '.dca-fav-card-wrap:hover .dca-fav-card-tools,.dca-fav-card-wrap:focus-within .dca-fav-card-tools{opacity:1;}',
      '.dca-fav-tool-btn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border-radius:5px;border:0.5px solid rgba(255,255,255,0.24);background:rgba(15,23,42,0.66);color:#f8fafc;cursor:pointer;flex:none;}',
      '.dca-fav-tool-btn:hover{background:rgba(15,23,42,0.88);}',
      '.dca-fav-tool-danger:hover{background:var(--dca-danger);border-color:var(--dca-danger);}',
      '.dca-fav-rename-row{display:flex;align-items:center;gap:4px;padding:4px 6px 6px;border-top:0.5px solid var(--dca-border);background:var(--dca-surface-2);}',
      '.dca-fav-rename-input{flex:1 1 auto;min-width:0;border:0.5px solid var(--dca-border-strong);border-radius:5px;background:var(--dca-surface);color:var(--dca-text);font:inherit;font-size:11px;padding:2px 6px;outline:none;}',
      '.dca-fav-rename-input:focus{border-color:var(--dca-brand);}',
      '.dca-style-card{display:flex;flex-direction:column;gap:6px;padding:8px;min-height:122px;box-sizing:border-box;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);color:var(--dca-text);text-align:left;cursor:pointer;transition:border-color .14s ease,background .14s ease;min-width:0;}',
      '.dca-style-card:hover{border-color:var(--dca-border-strong);background:var(--dca-surface-2);}',
      '.dca-style-card-on{border-color:var(--dca-brand);box-shadow:inset 0 0 0 1px var(--dca-brand);}',
      '.dca-style-art{width:100%;height:52px;border-radius:7px;overflow:hidden;position:relative;flex:none;background:var(--dca-surface-2);}',
      '.dca-vibe-svg{display:block;width:100%;height:100%;}',
      '.dca-vibe-tag{position:absolute;right:5px;bottom:5px;padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:600;line-height:1.35;background:rgba(15,23,42,0.68);color:#f8fafc;border:0.5px solid rgba(255,255,255,0.2);white-space:nowrap;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);pointer-events:none;}',
      '.dca-style-title{font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0;}',
      '.dca-style-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-style-vibe{font-size:11px;color:var(--dca-muted);line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-style-skel{min-height:122px;box-sizing:border-box;padding:8px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);display:flex;flex-direction:column;gap:8px;}',
      '.dca-style-skel-art{width:100%;height:52px;border-radius:7px;background:var(--dca-surface-2);animation:dcaSkelPulse 1.4s ease-in-out infinite;}',
      '.dca-style-skel-line{height:10px;border-radius:4px;background:var(--dca-surface-2);animation:dcaSkelPulse 1.4s ease-in-out infinite;}',
      '.dca-style-skel-lg{width:64%;}',
      '.dca-style-skel-sm{width:86%;height:8px;}',
      '.dca-vibe-dna-bar{display:flex;align-items:center;gap:7px;min-height:26px;padding:4px 10px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface);font-size:11px;color:var(--dca-muted);overflow:hidden;min-width:0;}',
      '.dca-vibe-dna-title{font-weight:600;color:var(--dca-text);white-space:nowrap;flex:none;}',
      '.dca-vibe-dna-chip{padding:1px 6px;border-radius:999px;border:0.5px solid var(--dca-border-strong);background:var(--dca-surface-2);color:var(--dca-text);font-size:10px;font-weight:600;white-space:nowrap;flex:none;}',
      '.dca-vibe-dna-desc{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-vibe-dna-src{margin-left:auto;white-space:nowrap;flex:none;opacity:.82;}',
      '.dca-dots{display:inline-flex;gap:3px;align-items:center;flex:none;}',
      '.dca-dot{width:7px;height:7px;border-radius:50%;border:0.5px solid rgba(127,127,127,0.3);flex:none;}',
      '.dca-vm-spring,.dca-vm-beam,.dca-vm-dial,.dca-vm-bounce,.dca-vm-slide,.dca-vm-orbit{transform-box:fill-box;transform-origin:center;transition:transform .38s cubic-bezier(0.22,1,0.36,1),opacity .3s ease;}',
      '.dca-style-card:hover .dca-vm-spring,.dca-style-card-on .dca-vm-spring{transform:scale(1.07) translateY(-1px);}',
      '.dca-style-card:hover .dca-vm-beam,.dca-style-card-on .dca-vm-beam{transform:translateX(3px);opacity:1;}',
      '.dca-style-card:hover .dca-vm-dial,.dca-style-card-on .dca-vm-dial{transform:rotate(28deg);}',
      '.dca-style-card:hover .dca-vm-bounce,.dca-style-card-on .dca-vm-bounce{transform:translateY(-2px) scale(1.05);}',
      '.dca-style-card:hover .dca-vm-slide,.dca-style-card-on .dca-vm-slide{transform:translateX(2.5px);}',
      '.dca-style-card:hover .dca-vm-orbit,.dca-style-card-on .dca-vm-orbit{transform:rotate(-10deg) scale(1.04);}',
      '@media (prefers-reduced-motion:reduce){.dca-vm-spring,.dca-vm-beam,.dca-vm-dial,.dca-vm-bounce,.dca-vm-slide,.dca-vm-orbit{transition:none !important;transform:none !important;}}',

      '.dca-custom-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:var(--dca-r-sm);border:0.5px dashed var(--dca-border-strong);background:var(--dca-surface-2);}',
      '.dca-input{flex:1 1 180px;min-width:0;box-sizing:border-box;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);color:var(--dca-text);font:inherit;font-size:12.5px;padding:6px 10px;outline:none;}',
      '.dca-input:focus{border-color:var(--dca-brand);}',

      '.dca-launch-dock{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-dock-rows{display:flex;flex-direction:column;gap:8px;}',
      '.dca-dock-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.dca-dock-label{font-size:11.5px;font-weight:600;color:var(--dca-muted);min-width:52px;}',
      '.dca-dock-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:9px;border-top:0.5px solid var(--dca-border);}',
      '.dca-prefs-pop{padding:9px 12px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface-2);display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:12px;}',

      // ---- Studio Top Bar (Zero-Overlap Grid + Container-Responsive SVG Icon Prominence) ----
      '.dca-topbar{container-type:inline-size;container-name:dca-top;flex:none;height:46px;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;padding:0 12px;border-bottom:0.5px solid var(--dca-border);background:var(--dca-surface);position:relative;z-index:10;}',
      '.dca-top-left{justify-self:start;display:flex;align-items:center;gap:4px;min-width:0;max-width:100%;}',
      '.dca-back-btn{flex:none;}',
      '.dca-proj-wrap{min-width:0;flex:0 1 auto;display:inline-flex;max-width:100%;}',
      '.dca-proj-btn{min-width:0;max-width:200px;overflow:hidden;color:var(--dca-text);font-weight:600;}',
      '.dca-proj-title{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-proj-popover{left:0;right:auto;min-width:min(270px,calc(100vw - 28px));max-width:min(340px,calc(100vw - 24px));max-height:360px;overflow-y:auto;}',
      '.dca-proj-pop-head{font-size:11px;font-weight:600;color:var(--dca-muted);padding:2px 4px 4px;border-bottom:0.5px solid var(--dca-border);}',
      '.dca-proj-row{display:flex;align-items:center;gap:4px;padding:3px 4px;border-radius:var(--dca-r-sm);transition:background .14s ease;}',
      '.dca-proj-row:hover{background:var(--dca-surface-2);}',
      '.dca-proj-row-on{background:var(--dca-surface-2);}',
      '.dca-proj-row-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;padding:4px;border:none;background:transparent;color:var(--dca-text);font:inherit;font-size:12px;font-weight:500;cursor:pointer;text-align:left;}',
      '.dca-proj-check{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;color:var(--dca-brand);flex:none;}',
      '.dca-proj-row-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-steps{justify-self:center;display:inline-flex;align-items:center;gap:3px;padding:2px;border-radius:var(--dca-r-sm);background:var(--dca-seg-track);border:0.5px solid var(--dca-border);flex:none;min-width:0;}',
      '.dca-step-btn{border:0.5px solid transparent;background:transparent;color:var(--dca-seg-idle-fg);font:inherit;font-size:12px;font-weight:500;padding:4px 10px 4px 6px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background .14s ease,color .14s ease,border-color .14s ease,opacity .14s ease;white-space:nowrap;}',
      '.dca-step-btn:hover:not(:disabled){color:var(--dca-seg-active-fg);}',
      '.dca-step-btn:disabled,.dca-step-btn-locked{opacity:.56;cursor:not-allowed;color:var(--dca-seg-locked-fg);}',
      'body[data-ds-dark-theme] .dca-root .dca-step-btn:disabled,body[data-ds-dark-theme] .dca-root .dca-step-btn-locked,.dca-root[data-theme="dark"] .dca-step-btn:disabled,.dca-root[data-theme="dark"] .dca-step-btn-locked{opacity:.52;}',
      '.dca-step-btn-on{background:var(--dca-seg-active-bg);border-color:var(--dca-seg-active-border);color:var(--dca-seg-active-fg);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,0.06);}',
      '.dca-step-num{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;font-size:10px;font-weight:700;border:1px solid currentColor;line-height:1;flex:none;opacity:.82;}',
      '.dca-step-btn-on .dca-step-num{background:var(--dca-step-badge-bg);border-color:var(--dca-step-badge-bg);color:var(--dca-step-badge-fg);opacity:1;}',
      '.dca-step-btn-done .dca-step-num{background:var(--dca-seg-active-bg);border-color:var(--dca-ok);color:var(--dca-ok);opacity:1;}',
      '.dca-step-arrow{color:var(--dca-seg-idle-fg);opacity:.5;display:inline-flex;align-items:center;flex:none;}',
      '.dca-top-right{justify-self:end;display:inline-flex;align-items:center;justify-content:flex-end;gap:5px;min-width:0;max-width:100%;}',
      '.dca-ver-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;font-size:10.5px;font-weight:600;background:var(--dca-surface-2);border:0.5px solid var(--dca-border);color:var(--dca-muted);}',
      '.dca-mp4-ready-btn{color:var(--dca-ok);border-color:rgba(22,163,74,0.32);}',
      '.dca-mp4-ready-btn:hover:not(:disabled){color:var(--dca-ok);background:rgba(22,163,74,0.08);border-color:rgba(22,163,74,0.45);}',
      '.dca-pop-wrap{position:relative;}',
      '.dca-popover{position:absolute;right:0;top:calc(100% + 6px);min-width:230px;max-width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:10px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);box-shadow:0 12px 32px -12px rgba(0,0,0,0.22);z-index:25;display:flex;flex-direction:column;gap:6px;}',
      '.dca-ver-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:var(--dca-r-sm);font-size:11.5px;background:var(--dca-surface-2);}',

      // ---- DSH Native Task Tree UI (Segmented Bar + Popover + Compact Embedded Card) ----
      '.dca-tt-pill{gap:6px;}',
      '.dca-tt-segbar{display:inline-flex;align-items:center;width:44px;height:4px;border-radius:999px;background:var(--dca-border);overflow:hidden;flex:none;}',
      '.dca-tt-seg{height:100%;transition:width .24s ease;}',
      '.dca-tt-seg-done{background:var(--dca-ok);}',
      '.dca-tt-seg-active{background:var(--dca-brand);}',
      '.dca-tt-seg-blocked{background:var(--dca-warn);}',
      '.dca-tt-popover{width:min(340px,calc(100vw - 24px));min-width:0;max-width:min(360px,calc(100vw - 24px));max-height:420px;box-sizing:border-box;overflow-x:hidden;overflow-y:auto;gap:8px;}',
      '.dca-tt-pop-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding-bottom:8px;border-bottom:0.5px solid var(--dca-border);flex-wrap:wrap;}',
      '.dca-tt-pop-head .dca-btn{white-space:normal;text-align:left;line-height:1.3;}',
      '.dca-tt-list{display:flex;flex-direction:column;gap:4px;width:100%;box-sizing:border-box;}',
      '.dca-tt-list-compact{border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);padding:10px 12px;}',
      '.dca-tt-embed-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:6px;margin-bottom:4px;border-bottom:0.5px solid var(--dca-border);font-size:11.5px;font-weight:600;color:var(--dca-muted);}',
      '.dca-tt-embed-title{display:inline-flex;align-items:center;gap:6px;color:var(--dca-text);min-width:0;overflow-wrap:anywhere;line-height:1.35;}',
      '.dca-tt-embed-pct{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--dca-brand);font-weight:600;flex:none;}',
      '.dca-tt-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;}',
      '.dca-tt-item{display:flex;flex-direction:column;gap:2px;padding:3px 6px;border-radius:6px;}',
      '.dca-tt-row{display:flex;align-items:flex-start;gap:7px;font-size:12px;line-height:1.4;min-width:0;}',
      '.dca-tt-title{flex:1 1 auto;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:break-word;line-height:1.4;color:var(--dca-text);}',
      '.dca-tt-list-compact .dca-tt-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.dca-tt-title-done{color:var(--dca-muted);text-decoration:line-through;}',
      '.dca-tt-frac{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:var(--dca-muted);flex:none;margin-top:1px;}',
      '.dca-tt-note{padding-left:21px;font-size:11px;line-height:1.45;color:var(--dca-muted);overflow-wrap:anywhere;word-break:break-word;}',
      '.dca-tt-ind{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex:none;margin-top:2px;}',
      '.dca-tt-ind-done{color:var(--dca-ok);}',
      '.dca-tt-ind-active{color:var(--dca-brand);}',
      '.dca-tt-ind-blocked{color:var(--dca-warn);}',
      '.dca-tt-ind-pending{color:var(--dca-muted);}',
      '.dca-tt-spinner{width:11px;height:11px;border-radius:50%;border:1.5px solid var(--dca-border-strong);border-top-color:var(--dca-brand);animation:dcaSlowSpin .9s linear infinite;box-sizing:border-box;}',
      '.dca-tt-ring{width:9px;height:9px;border-radius:50%;border:1.5px solid currentColor;opacity:.55;box-sizing:border-box;}',
      '.dca-tt-dot{width:7px;height:7px;border-radius:50%;background:currentColor;}',

      // ---- Studio Split Body ----
      '.dca-studio-body{flex:1 1 auto;min-height:0;min-width:0;display:flex;overflow:hidden;position:relative;}',
      '.dca-left-pane{container-type:inline-size;container-name:dca-pane;flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dca-bg);}',
      '.dca-splitter{flex:none;width:4px;cursor:col-resize;background:transparent;position:relative;transition:background .14s ease;}',
      '.dca-splitter:hover{background:var(--dca-border-strong);}',
      '.dca-right-pane{flex:none;min-height:0;min-width:260px;display:flex;flex-direction:column;border-left:0.5px solid var(--dca-border);background:var(--dca-surface);overflow:hidden;}',
      '.dca-right-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;border-bottom:0.5px solid var(--dca-border);}',
      '.dca-right-body{flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden;position:relative;}',

      // ---- Fixed-Height Zero-CLS Quiet Status Bar (34px locked, Zero Gradients!) ----
      '.dca-pulse-bar{flex:none;height:34px;min-height:34px;max-height:34px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;',
      'border-bottom:0.5px solid var(--dca-border);background:var(--dca-surface);overflow:hidden;white-space:nowrap;flex-wrap:nowrap;}',
      '.dca-pulse-row{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;white-space:nowrap;overflow:hidden;width:100%;height:100%;font-size:12px;}',
      '.dca-live-dot{width:6px;height:6px;border-radius:50%;background:var(--dca-brand);animation:dcaPulse 1.6s ease-in-out infinite;flex:none;}',
      '.dca-idle-dot{width:6px;height:6px;border-radius:50%;background:var(--dca-ok);flex:none;}',
      '.dca-pulse-status{color:var(--dca-text);font-size:12px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;min-width:0;}',
      '.dca-pulse-muted{color:var(--dca-muted);font-weight:400;}',
      '.dca-pulse-meta{display:inline-flex;align-items:center;gap:6px;margin-left:auto;flex:none;overflow:hidden;white-space:nowrap;}',
      '.dca-pulse-chip{display:inline-flex;align-items:center;gap:5px;height:21px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:500;',
      'background:var(--dca-surface-2);border:0.5px solid var(--dca-border);color:var(--dca-muted);white-space:nowrap;flex:none;}',
      '.dca-pulse-chip-brand{color:var(--dca-brand);border-color:var(--dca-brand);background:var(--dca-brand-soft);}',

      // ---- Latent Diffusion Transition Canvas (Dual-Theme Safe Surface + Restrained Aurora ONLY Inside Canvas Box) ----
      '.dca-latent-stack{display:flex;flex-direction:column;gap:12px;width:100%;}',
      '.dca-latent-canvas{position:relative;width:100%;overflow:hidden;background:var(--dca-latent-surface,#f4f6fb);background:color-mix(in srgb,var(--dca-latent-surface,#f4f6fb) 90%,var(--dca-lat-c1,#3b82f6) 10%);color:var(--dca-text,#0f172a);display:flex;align-items:center;justify-content:center;user-select:none;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-canvas,.dca-root[data-theme="dark"] .dca-latent-canvas{background:#0d1017;background:color-mix(in srgb,#0d1017 88%,var(--dca-lat-c1,#60a5fa) 12%);color:#f4f4f5;}',
      '.dca-latent-stage{height:100%;min-height:100%;}',
      '.dca-latent-card{height:290px;min-height:290px;max-height:290px;flex:none;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);}',
      '.dca-latent-aurora{position:absolute;inset:-24%;pointer-events:none;transition:transform 0.9s cubic-bezier(0.22,1,0.36,1),opacity 0.9s ease;}',
      '.dca-aurora-blob{position:absolute;border-radius:50%;filter:blur(52px);mix-blend-mode:normal;will-change:transform;}',
      'body[data-ds-dark-theme] .dca-root .dca-aurora-blob,.dca-root[data-theme="dark"] .dca-aurora-blob{mix-blend-mode:screen;}',
      '.dca-aurora-blob-1{width:56%;height:66%;left:10%;top:12%;background:radial-gradient(circle at 40% 40%,var(--dca-lat-c1,#3b82f6) 0%,transparent 72%);opacity:.22;animation:dcaAuroraDrift1 12s ease-in-out infinite;}',
      '.dca-aurora-blob-2{width:54%;height:64%;right:8%;bottom:10%;background:radial-gradient(circle at 60% 60%,var(--dca-lat-c2,#a78bfa) 0%,transparent 72%);opacity:.18;animation:dcaAuroraDrift2 14s ease-in-out infinite;}',
      '.dca-aurora-blob-3{width:50%;height:54%;left:26%;top:22%;background:radial-gradient(circle at 50% 50%,var(--dca-lat-c3,#38bdf8) 0%,transparent 70%);opacity:.16;animation:dcaAuroraDrift3 16s ease-in-out infinite;}',
      'body[data-ds-dark-theme] .dca-root .dca-aurora-blob-1,.dca-root[data-theme="dark"] .dca-aurora-blob-1{opacity:.36;}',
      'body[data-ds-dark-theme] .dca-root .dca-aurora-blob-2,.dca-root[data-theme="dark"] .dca-aurora-blob-2{opacity:.32;}',
      'body[data-ds-dark-theme] .dca-root .dca-aurora-blob-3,.dca-root[data-theme="dark"] .dca-aurora-blob-3{opacity:.28;}',
      '.dca-latent-grain{position:absolute;inset:0;pointer-events:none;opacity:.06;background-image:radial-gradient(rgba(15,23,42,0.55) 0.65px,transparent 0.65px);background-size:4px 4px;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-grain,.dca-root[data-theme="dark"] .dca-latent-grain{opacity:.05;background-image:radial-gradient(rgba(255,255,255,0.85) 0.65px,transparent 0.65px);}',
      '.dca-latent-sheen{position:absolute;inset:0;pointer-events:none;overflow:hidden;}',
      '.dca-latent-sheen::after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:32%;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent);animation:dcaSheenSweep 5.2s cubic-bezier(0.4,0,0.2,1) infinite;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-sheen::after,.dca-root[data-theme="dark"] .dca-latent-sheen::after{background:linear-gradient(90deg,transparent,rgba(255,255,255,0.08),transparent);}',
      '.dca-latent-overlay{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;max-width:94%;text-align:center;box-sizing:border-box;}',
      '.dca-latent-capsule{position:relative;height:34px;min-height:34px;max-height:34px;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;padding:0 16px;border-radius:999px;',
      'background:rgba(255,255,255,0.88);border:0.5px solid rgba(15,23,42,0.14);box-shadow:0 4px 16px -6px rgba(15,23,42,0.12);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);',
      'white-space:nowrap;overflow:hidden;max-width:100%;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-capsule,.dca-root[data-theme="dark"] .dca-latent-capsule{background:rgba(18,19,24,0.82);border-color:rgba(255,255,255,0.16);box-shadow:none;}',
      '.dca-latent-spin{display:inline-flex;align-items:center;justify-content:center;color:var(--dca-brand);animation:dcaSlowSpin 7s linear infinite;flex:none;}',
      '.dca-latent-label{font-size:12.5px;font-weight:600;letter-spacing:0.01em;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-label,.dca-root[data-theme="dark"] .dca-latent-label{color:#f4f4f5;}',
      '.dca-latent-progress-track{position:absolute;left:12px;right:12px;bottom:0;height:2px;border-radius:2px;background:rgba(15,23,42,0.10);overflow:hidden;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-progress-track,.dca-root[data-theme="dark"] .dca-latent-progress-track{background:rgba(255,255,255,0.14);}',
      '.dca-latent-progress-fill{height:100%;border-radius:2px;background:var(--dca-brand);transition:width 0.6s cubic-bezier(0.22,1,0.36,1);}',
      '.dca-latent-sub{font-size:12px;color:#475569;line-height:1.5;max-width:440px;overflow-wrap:anywhere;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-sub,.dca-root[data-theme="dark"] .dca-latent-sub{color:rgba(244,244,245,0.78);}',
      '.dca-latent-stage-tree{width:min(520px,94%);max-width:94%;max-height:min(210px,34vh);overflow-y:auto;overflow-x:hidden;text-align:left;margin-top:4px;border-radius:var(--dca-r-lg);}',
      '.dca-latent-stage .dca-tt-list-compact{background:rgba(255,255,255,0.90);border-color:rgba(15,23,42,0.12);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#0f172a;}',
      '.dca-latent-stage .dca-tt-embed-head{border-bottom-color:rgba(15,23,42,0.10);color:#475569;}',
      '.dca-latent-stage .dca-tt-embed-title,.dca-latent-stage .dca-tt-title{color:#0f172a;}',
      '.dca-latent-stage .dca-tt-note,.dca-latent-stage .dca-tt-frac,.dca-latent-stage .dca-tt-title-done{color:#475569;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-list-compact,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-list-compact{background:rgba(18,19,24,0.84);border-color:rgba(255,255,255,0.14);color:#f4f4f5;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-embed-head,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-embed-head{border-bottom-color:rgba(255,255,255,0.12);color:#a1a1aa;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-embed-title,body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-title,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-embed-title,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-title{color:#f4f4f5;}',
      'body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-note,body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-frac,body[data-ds-dark-theme] .dca-root .dca-latent-stage .dca-tt-title-done,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-note,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-frac,.dca-root[data-theme="dark"] .dca-latent-stage .dca-tt-title-done{color:#a1a1aa;}',

      // ---- Spatial Centering & Editorial Reading Column (620px Center / 820px Reading) ----
      '.dca-center-stage{flex:1 1 auto;overflow-y:auto;padding:24px;display:flex;flex-direction:column;}',
      '.dca-center-box{width:100%;max-width:620px;margin:auto;display:flex;flex-direction:column;gap:14px;}',
      '.dca-scroll-stage{flex:1 1 auto;overflow-y:auto;padding:20px 24px 32px;display:flex;flex-direction:column;}',
      '.dca-reading-col{width:100%;max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:16px;}',
      '.dca-editorial-hero{border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);padding:18px 20px;display:flex;flex-direction:column;gap:14px;}',
      '.dca-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
      '.dca-hero-title-wrap{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1 1 220px;}',
      '.dca-hero-kicker{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:var(--dca-muted);}',
      '.dca-hero-title{margin:0;font-size:20px;font-weight:700;letter-spacing:-0.02em;line-height:1.3;color:var(--dca-text);word-break:break-word;}',
      '.dca-hero-actions{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap;flex:none;}',
      '.dca-swatch{width:15px;height:15px;border-radius:50%;border:0.5px solid var(--dca-border-strong);flex:none;cursor:default;}',
      '.dca-hook-quote{margin:0;padding:10px 14px;border-left:2.5px solid var(--dca-brand);border-radius:0 var(--dca-r-sm) var(--dca-r-sm) 0;background:var(--dca-surface-2);',
      'font-size:14px;font-weight:600;line-height:1.65;color:var(--dca-text);white-space:pre-wrap;word-break:break-word;}',
      '.dca-focal-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (max-width:640px){.dca-focal-duo{grid-template-columns:1fr;}}',
      '.dca-focal-cell{display:flex;flex-direction:column;gap:6px;padding:11px 13px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);border-left:2.5px solid var(--dca-brand);background:var(--dca-surface-2);min-width:0;}',
      '.dca-focal-cell-peak{border-left-color:var(--dca-warn);}',
      '.dca-focal-strip{display:flex;flex-direction:column;gap:5px;padding:10px 13px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);border-left:2.5px solid var(--dca-brand);background:var(--dca-surface-2);}',
      '.dca-alt-angles{display:flex;flex-direction:column;gap:7px;padding-top:10px;border-top:0.5px solid var(--dca-border);}',
      '.dca-alt-angles-row{display:flex;flex-wrap:wrap;gap:8px;}',
      '.dca-angle-pill{display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;max-width:100%;padding:7px 11px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);color:var(--dca-text);font:inherit;text-align:left;cursor:pointer;transition:background .14s ease,border-color .14s ease;}',
      '.dca-angle-pill:hover:not(:disabled){background:var(--dca-surface-2);border-color:var(--dca-brand);}',
      '.dca-angle-pill:disabled{opacity:.48;cursor:not-allowed;}',
      '.dca-angle-label{font-size:12px;font-weight:600;color:var(--dca-text);line-height:1.3;}',
      '.dca-angle-desc{font-size:11px;color:var(--dca-muted);line-height:1.4;}',
      '.dca-motif-band{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface-2);}',
      '.dca-section-label{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:var(--dca-muted);}',
      '.dca-prose{margin:0;font-size:13.5px;line-height:1.7;color:var(--dca-text);white-space:pre-wrap;word-break:break-word;}',
      '.dca-prose-sm{margin:0;font-size:12.5px;line-height:1.62;color:var(--dca-text);white-space:pre-wrap;word-break:break-word;}',

      '.dca-chapter-flow{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px;}',
      '.dca-scene-flow{display:flex;flex-direction:column;gap:12px;}',
      '.dca-card{border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);padding:15px 17px;display:flex;flex-direction:column;gap:11px;transition:border-color .14s ease;}',
      '.dca-card:hover{border-color:var(--dca-border-strong);}',
      '.dca-card-climax{border-color:var(--dca-warn);box-shadow:inset 3px 0 0 var(--dca-warn);}',
      '.dca-card-climax:hover{border-color:var(--dca-warn);}',
      '.dca-climax-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(217,119,6,0.12);border:0.5px solid rgba(217,119,6,0.38);color:var(--dca-warn);white-space:nowrap;flex:none;}',
      '.dca-role-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:500;background:var(--dca-surface-2);border:0.5px solid var(--dca-border-strong);color:var(--dca-muted);white-space:nowrap;flex:none;}',
      '.dca-card-head{display:flex;align-items:center;gap:8px;min-width:0;}',
      '.dca-card-title{margin:0;font-size:14.5px;font-weight:650;line-height:1.35;color:var(--dca-text);flex:1 1 auto;min-width:0;word-break:break-word;}',
      '.dca-card-tools{display:inline-flex;align-items:center;gap:2px;flex:none;margin-left:auto;}',
      '.dca-card-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.dca-mood-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:var(--dca-brand-soft);color:var(--dca-brand);}',
      '.dca-weight-meter{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--dca-muted);font-weight:500;}',
      '.dca-weight-bars{display:inline-flex;align-items:flex-end;gap:2px;height:12px;}',
      '.dca-weight-bar{width:3px;border-radius:1.5px;background:var(--dca-border-strong);}',
      '.dca-weight-bar-on{background:var(--dca-text);}',

      // Script editorial layout (Zero Gradients!)
      '.dca-world-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (max-width:680px){.dca-world-grid{grid-template-columns:1fr;}}',
      '.dca-world-box{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface-2);}',
      '.dca-quote-band{display:flex;align-items:center;justify-content:center;gap:10px;padding:11px 16px;border-radius:var(--dca-r-sm);text-align:center;',
      'background:var(--dca-surface-2);border:0.5px solid var(--dca-border);border-left:2.5px solid var(--dca-brand);}',
      '.dca-quote-band-blank{border-left-color:var(--dca-border-strong);border-style:dashed;}',
      '.dca-quote-text{font-size:15px;font-weight:700;letter-spacing:0.01em;line-height:1.45;color:var(--dca-text);word-break:break-word;}',
      '.dca-quote-blank{font-size:12px;font-weight:500;color:var(--dca-muted);}',
      '.dca-contrast-box{display:flex;flex-direction:column;gap:5px;padding:10px 13px;border-radius:var(--dca-r-sm);border:0.5px solid rgba(217,119,6,0.3);border-left:2.5px solid var(--dca-warn);background:rgba(217,119,6,0.06);}',
      '.dca-causal-strip{display:flex;flex-direction:column;gap:5px;padding:9px 13px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);border-left:2.5px solid var(--dca-brand);background:var(--dca-surface-2);}',
      '.dca-timing-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:600;background:var(--dca-brand-soft);border:0.5px solid rgba(59,130,246,0.28);color:var(--dca-brand);white-space:nowrap;flex:none;}',
      '.dca-hold-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:var(--dca-surface-2);border:0.5px solid var(--dca-border-strong);color:var(--dca-text);white-space:nowrap;flex:none;}',
      '.dca-timing-seg{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:var(--dca-r-sm);background:var(--dca-seg-track);border:0.5px solid var(--dca-border);align-self:flex-start;flex-wrap:wrap;}',
      '.dca-timing-btn{border:0.5px solid transparent;background:transparent;color:var(--dca-seg-idle-fg);font:inherit;font-size:11px;font-weight:500;padding:3px 9px;border-radius:6px;cursor:pointer;white-space:nowrap;transition:background .12s ease,color .12s ease,border-color .12s ease;}',
      '.dca-timing-btn:hover{color:var(--dca-seg-active-fg);}',
      '.dca-timing-btn-on{background:var(--dca-seg-active-bg);border-color:var(--dca-seg-active-border);color:var(--dca-seg-active-fg);font-weight:600;}',
      '.dca-density-tip{display:flex;align-items:center;gap:7px;padding:7px 11px;border-radius:var(--dca-r-sm);border:0.5px solid rgba(217,119,6,0.3);background:rgba(217,119,6,0.08);color:var(--dca-warn);font-size:11.5px;line-height:1.45;}',
      '.dca-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.dca-action-box{display:flex;flex-direction:column;gap:6px;padding:11px 13px;border-radius:var(--dca-r-sm);background:var(--dca-surface-2);border:0.5px solid var(--dca-border);}',
      '.dca-meta-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (max-width:640px){.dca-meta-duo{grid-template-columns:1fr;}}',
      '.dca-meta-cell{display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-sound-cue-box{display:flex;flex-direction:column;gap:5px;padding:9px 12px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);border-left:2px solid var(--dca-brand);background:var(--dca-surface-2);}',

      '.dca-empty-guide{border-radius:var(--dca-r-lg);border:0.5px dashed var(--dca-border-strong);background:var(--dca-surface);padding:34px 24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;}',
      '.dca-empty-icon{width:40px;height:40px;border-radius:10px;background:var(--dca-surface-2);border:0.5px solid var(--dca-border);color:var(--dca-text);display:inline-flex;align-items:center;justify-content:center;}',
      '.dca-field-label{display:flex;flex-direction:column;gap:5px;font-size:11.5px;font-weight:600;color:var(--dca-muted);}',

      '.dca-badge{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:var(--dca-surface-2);border:0.5px solid var(--dca-border);color:var(--dca-text);white-space:nowrap;flex:none;}',
      '.dca-badge-neutral{color:var(--dca-muted);}',
      '.dca-badge-warn{background:rgba(217,119,6,0.12);border-color:rgba(217,119,6,0.3);color:var(--dca-warn);}',
      '.dca-card-area{width:100%;box-sizing:border-box;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface-2);color:var(--dca-text);font:inherit;font-size:13px;line-height:1.6;padding:8px 10px;resize:vertical;outline:none;}',
      '.dca-card-area:focus{border-color:var(--dca-brand);background:var(--dca-surface);}',
      '.dca-action-bar{flex:none;padding:10px 24px;border-top:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-action-bar-inner{width:100%;max-width:820px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;}',

      // ---- Stage Theater (Waiting Centered -> Live Full-Bleed Cinema) ----
      '.dca-theater{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding:14px 18px;gap:10px;overflow-y:auto;}',
      '.dca-theater-waiting{max-width:860px;width:100%;margin:0 auto;justify-content:center;box-sizing:border-box;}',
      '.dca-theater-live{width:100%;max-width:none;box-sizing:border-box;}',
      '.dca-screen-wrap{position:relative;width:100%;aspect-ratio:16/9;max-height:62vh;border-radius:var(--dca-r-lg);overflow:hidden;border:0.5px solid var(--dca-border-strong);background:#0c0f16;display:flex;align-items:center;justify-content:center;flex:none;}',
      '.dca-screen-wrap[data-stage-screen="waiting"]{background:var(--dca-latent-surface,#f4f6fb);}',
      '.dca-screen-portrait{aspect-ratio:9/16;max-height:62vh;width:auto;margin:0 auto;}',
      '.dca-screen-square{aspect-ratio:1/1;max-height:58vh;width:auto;margin:0 auto;}',
      '.dca-stage-wait-split{display:flex;align-items:center;justify-content:center;gap:18px;width:100%;min-width:0;box-sizing:border-box;}',
      '.dca-stage-wait-split .dca-screen-wrap{margin:0;flex:0 0 auto;max-height:min(54vh,430px);}',
      '.dca-stage-wait-portrait .dca-screen-portrait{max-height:min(54vh,430px);}',
      '.dca-stage-wait-square .dca-screen-square{max-height:min(54vh,380px);}',
      '.dca-stage-wait-side{flex:1 1 300px;min-width:0;max-width:440px;max-height:min(54vh,430px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;}',
      '.dca-stage-wait-side .dca-tt-list-compact{height:auto;width:100%;box-sizing:border-box;}',
      '.dca-iframe{width:100%;height:100%;border:0;display:block;background:#0c0f16;}',
      '.dca-polishing-badge{position:absolute;top:12px;right:12px;height:28px;box-sizing:border-box;padding:0 11px;border-radius:999px;background:rgba(17,17,19,0.74);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f4f4f5;border:0.5px solid rgba(255,255,255,0.18);font-size:11.5px;font-weight:500;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;pointer-events:none;}',

      '.dca-controls{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-timeline-track{position:relative;height:26px;border-radius:7px;border:0.5px solid var(--dca-border-strong);background:var(--dca-act-track-bg);overflow:hidden;cursor:pointer;display:flex;box-sizing:border-box;}',
      '.dca-timeline-act{position:relative;height:100%;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px;font-size:11px;font-weight:500;background:var(--dca-act-bg);color:var(--dca-act-fg);overflow:hidden;white-space:nowrap;padding:0 8px;border-right:0.5px solid var(--dca-act-divider);box-sizing:border-box;transition:background .14s ease,color .14s ease;}',
      '.dca-timeline-act:last-of-type{border-right:none;}',
      '.dca-timeline-act-active{background:var(--dca-act-active-bg);color:var(--dca-act-active-fg);font-weight:650;}',
      '.dca-timeline-act-dot{width:6px;height:6px;border-radius:50%;flex:none;}',
      '.dca-timeline-act-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.dca-timeline-act-climax{width:5px;height:5px;border-radius:1px;transform:rotate(45deg);background:var(--dca-warn);flex:none;}',
      '.dca-timeline-act-fill{position:absolute;left:0;bottom:0;height:2px;pointer-events:none;}',
      '.dca-timeline-head{position:absolute;top:0;bottom:0;width:2.5px;border-radius:2px;background:var(--dca-playhead-fg);box-shadow:0 0 0 1.5px var(--dca-playhead-halo);pointer-events:none;z-index:2;}',
      '.dca-ctrl-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.dca-pill-unlock{color:var(--dca-brand);border-color:var(--dca-brand);background:var(--dca-brand-soft);}',
      '.dca-tc{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:500;color:var(--dca-muted);}',

      '.dca-filmstrip-box{display:flex;flex-direction:column;gap:7px;padding:10px 12px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border);background:var(--dca-surface);}',
      '.dca-filmstrip-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;}',
      '.dca-filmstrip-title{display:inline-flex;align-items:center;gap:6px;}',
      '.dca-filmstrip-row{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;}',
      '.dca-frame-tile{flex:none;width:116px;border-radius:var(--dca-r-sm);border:0.5px solid var(--dca-border);overflow:hidden;background:#0c0f16;cursor:pointer;padding:0;display:flex;flex-direction:column;transition:border-color .14s ease;}',
      '.dca-frame-tile:hover{border-color:var(--dca-brand);}',
      '.dca-frame-inspect{border-color:var(--dca-warn);box-shadow:0 0 0 2px rgba(217,119,6,0.25);}',
      '.dca-frame-img{width:100%;height:66px;object-fit:cover;display:block;background:#0c0f16;animation:dcaDenoiseReveal 0.45s cubic-bezier(0.22,1,0.36,1) both;}',
      '.dca-frame-skel{width:100%;height:66px;background:var(--dca-surface-2);animation:dcaSkelPulse 1.6s ease-in-out infinite;}',
      '.dca-frame-meta{padding:3px 6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#cbd5e1;display:flex;justify-content:space-between;}',

      '.dca-sticky{border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);padding:12px 14px;display:flex;flex-direction:column;gap:8px;}',
      '.dca-chat-fallback{padding:20px;color:var(--dca-muted);font-size:12.5px;display:flex;flex-direction:column;gap:8px;}',
      '.dca-chat-fallback-head{display:inline-flex;align-items:center;gap:6px;color:var(--dca-text);}',
      '.dca-panel-error{flex:1 1 auto;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--dca-bg);min-height:0;}',
      '.dca-panel-error-card{width:100%;max-width:440px;display:flex;flex-direction:column;gap:10px;padding:20px;border-radius:var(--dca-r-lg);border:0.5px solid var(--dca-border-strong);background:var(--dca-surface);}',
      '.dca-panel-error-detail{display:block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.45;color:var(--dca-muted);background:var(--dca-surface-2);border:0.5px solid var(--dca-border);border-radius:var(--dca-r-sm);padding:8px 10px;word-break:break-word;white-space:pre-wrap;max-height:120px;overflow-y:auto;}',
      '.dca-panel-error-actions{display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap;}',
      '.dca-err{padding:8px 12px;border-radius:var(--dca-r-sm);background:rgba(220,38,38,0.08);border:0.5px solid rgba(220,38,38,0.3);color:var(--dca-danger);font-size:12px;}',
      '.dca-notice{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:var(--dca-btn-primary-bg);color:var(--dca-btn-primary-fg);font-size:12px;font-weight:500;z-index:40;}',

      // ---- Container-Responsive Adaptive Tiers (medium <860 / compact <660 / narrow <500) ----
      '.dca-right-backdrop{position:absolute;inset:0;background:rgba(0,0,0,0.26);z-index:18;}',
      '.dca-right-pane-overlay,.dca-root[data-panel-narrow="true"] .dca-right-pane{position:absolute;top:0;right:0;bottom:0;z-index:19;width:min(360px,calc(100% - 36px)) !important;min-width:0;max-width:calc(100% - 36px);box-shadow:-12px 0 32px -12px rgba(0,0,0,0.28);}',
      '.dca-root[data-panel-narrow="true"] .dca-splitter{display:none;}',

      '.dca-topbar[data-width-tier="medium"] .dca-btn-label,.dca-topbar[data-width-tier="compact"] .dca-btn-label,.dca-topbar[data-width-tier="narrow"] .dca-btn-label{display:none;}',
      '.dca-topbar[data-width-tier="medium"] .dca-tt-segbar,.dca-topbar[data-width-tier="compact"] .dca-tt-segbar,.dca-topbar[data-width-tier="narrow"] .dca-tt-segbar{display:none;}',
      '@container dca-top (max-width:859px){.dca-topbar .dca-btn-label,.dca-topbar .dca-tt-segbar{display:none;}}',

      '.dca-topbar[data-width-tier="compact"],.dca-topbar[data-width-tier="narrow"]{grid-template-columns:minmax(0,1fr) auto auto;gap:6px;padding:0 10px;}',
      '.dca-topbar[data-width-tier="compact"] .dca-proj-btn,.dca-topbar[data-width-tier="narrow"] .dca-proj-btn{max-width:118px;}',
      '.dca-topbar[data-width-tier="compact"] .dca-step-arrow,.dca-topbar[data-width-tier="narrow"] .dca-step-arrow{display:none;}',
      '.dca-topbar[data-width-tier="compact"] .dca-step-btn,.dca-topbar[data-width-tier="narrow"] .dca-step-btn{padding:4px 7px;}',
      '.dca-topbar[data-width-tier="compact"] .dca-step-btn:not(.dca-step-btn-on) .dca-step-label,.dca-topbar[data-width-tier="narrow"] .dca-step-btn:not(.dca-step-btn-on) .dca-step-label{display:none;}',
      '@container dca-top (max-width:659px){.dca-topbar .dca-proj-btn{max-width:118px;}.dca-topbar .dca-step-arrow{display:none;}.dca-topbar .dca-step-btn{padding:4px 7px;}.dca-topbar .dca-step-btn:not(.dca-step-btn-on) .dca-step-label{display:none;}}',

      '.dca-left-pane[data-width-tier="compact"] .dca-ctrl-row,.dca-left-pane[data-width-tier="narrow"] .dca-ctrl-row{flex-wrap:nowrap;gap:6px;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-ctrl-label,.dca-left-pane[data-width-tier="narrow"] .dca-ctrl-label{display:none;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-chip-label,.dca-left-pane[data-width-tier="narrow"] .dca-chip-label{display:none;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-timeline-act-dot,.dca-left-pane[data-width-tier="narrow"] .dca-timeline-act-dot{display:none;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-stage-wait-split,.dca-left-pane[data-width-tier="narrow"] .dca-stage-wait-split{flex-direction:column;align-items:center;gap:12px;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-stage-wait-split .dca-screen-wrap,.dca-left-pane[data-width-tier="narrow"] .dca-stage-wait-split .dca-screen-wrap{max-height:36vh;}',
      '.dca-left-pane[data-width-tier="compact"] .dca-stage-wait-side,.dca-left-pane[data-width-tier="narrow"] .dca-stage-wait-side{flex:0 0 auto;width:100%;max-width:100%;max-height:240px;}',
      '@container dca-pane (max-width:659px){.dca-ctrl-row{flex-wrap:nowrap;gap:6px;}.dca-ctrl-label,.dca-chip-label,.dca-timeline-act-dot{display:none;}.dca-focal-duo{grid-template-columns:1fr;}}',
      '@container dca-pane (max-width:619px){.dca-stage-wait-split{flex-direction:column;align-items:center;gap:12px;}.dca-stage-wait-split .dca-screen-wrap{max-height:36vh;}.dca-stage-wait-side{flex:0 0 auto;width:100%;max-width:100%;max-height:240px;}}',

      '.dca-topbar[data-width-tier="narrow"] .dca-proj-title{display:none;}',
      '.dca-topbar[data-width-tier="narrow"] .dca-proj-btn{max-width:56px;padding:4px 6px;}',
      '.dca-topbar[data-width-tier="narrow"] .dca-tt-popover{width:min(290px,calc(100vw - 20px));max-width:min(290px,calc(100vw - 20px));}',
      '@container dca-top (max-width:499px){.dca-topbar .dca-proj-title{display:none;}.dca-topbar .dca-proj-btn{max-width:56px;padding:4px 6px;}.dca-topbar .dca-tt-popover{width:min(290px,calc(100vw - 20px));max-width:min(290px,calc(100vw - 20px));}}',
      '.dca-left-pane[data-width-tier="narrow"] .dca-pulse-meta{display:none;}',
      '@container dca-pane (max-width:499px){.dca-pulse-meta{display:none;}}',
      '.dca-launch[data-width-tier="narrow"] .dca-pod-btn-label{display:none;}',
      '.dca-launch[data-width-tier="compact"] .dca-pod-shortcut,.dca-launch[data-width-tier="narrow"] .dca-pod-shortcut{display:none;}',
      '.dca-launch[data-width-tier="compact"] .dca-effort-prefix,.dca-launch[data-width-tier="narrow"] .dca-effort-prefix{display:none;}',
      '.dca-launch[data-width-tier="compact"] .dca-model-pill,.dca-launch[data-width-tier="narrow"] .dca-model-pill{max-width:168px;}',
      '.dca-launch[data-width-tier="compact"] .dca-spark-grid,.dca-launch[data-width-tier="narrow"] .dca-spark-grid{grid-template-columns:1fr;}',
      '.dca-launch[data-width-tier="compact"] .dca-spark-card,.dca-launch[data-width-tier="narrow"] .dca-spark-card,.dca-launch[data-width-tier="compact"] .dca-spark-skel,.dca-launch[data-width-tier="narrow"] .dca-spark-skel{min-height:160px;}',
      '.dca-launch[data-width-tier="compact"] .dca-spark-hint,.dca-launch[data-width-tier="narrow"] .dca-spark-hint{display:none;}',
      '.dca-launch[data-width-tier="narrow"] .dca-spark-tool-label,.dca-launch[data-width-tier="narrow"] .dca-vibe-tool-label{display:none;}',
      '.dca-launch[data-width-tier="compact"] .dca-vibe-dna-src,.dca-launch[data-width-tier="narrow"] .dca-vibe-dna-src{display:none;}',
      '.dca-launch[data-width-tier="compact"] .dca-fav-grid{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '.dca-launch[data-width-tier="narrow"] .dca-fav-grid{grid-template-columns:1fr;}',
      '.dca-launch[data-width-tier="compact"] .dca-fav-card-tools,.dca-launch[data-width-tier="narrow"] .dca-fav-card-tools,.dca-launch[data-width-tier="compact"] .dca-style-fav-btn,.dca-launch[data-width-tier="narrow"] .dca-style-fav-btn{opacity:1;}',
      '@container dca-launch (max-width:659px){.dca-pod-shortcut,.dca-effort-prefix,.dca-vibe-dna-src{display:none;}.dca-model-pill{max-width:168px;}.dca-fav-grid{grid-template-columns:repeat(2,minmax(0,1fr));}.dca-fav-card-tools,.dca-style-fav-btn{opacity:1;}}',
      '@container dca-launch (max-width:619px){.dca-spark-grid{grid-template-columns:1fr;}.dca-spark-hint{display:none;}.dca-spark-card,.dca-spark-skel{min-height:160px;}}',
      '@container dca-launch (max-width:499px){.dca-pod-btn-label,.dca-spark-tool-label,.dca-vibe-tool-label{display:none;}.dca-model-pill{max-width:136px;}.dca-fav-grid{grid-template-columns:1fr;}}',
    ].join('\n')

    function insertStyles(cssText) {
      if (typeof document === 'undefined' || !document.head) return function () {}
      var tag = document.createElement('style')
      tag.setAttribute('data-dca-styles', 'v2.1')
      tag.textContent = cssText
      document.head.appendChild(tag)
      return function () {
        try { if (tag.parentNode) tag.parentNode.removeChild(tag) } catch (e) { /* noop */ }
      }
    }

    // --- module: src/client/icons.js ---
    // ==========================================================================
    // icons.js · 统一线性几何矢量图标库（Lucide / SF 级）与画风卡微缩艺术头图
    // ==========================================================================

    function CodeAnimationIcon(props) {
      var el = React.createElement
      var size = props && typeof props.size === 'number' ? props.size : 18
      var active = props && props.active === true
      var color = active
        ? 'var(--dsw-alias-brand-primary,#6366f1)'
        : 'var(--dsw-alias-label-secondary,#64748b)'
      return el('svg', {
        viewBox: '0 0 36 36',
        width: size,
        height: size,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block', flex: 'none', color: color },
      },
        el('rect', { x: 5, y: 7, width: 26, height: 19, rx: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 2.3 }),
        el('path', { d: 'M14.5 12.2L23.2 16.5L14.5 20.8Z', fill: 'currentColor' }),
        el('path', { d: 'M9 29.5H27', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round' }),
        el('circle', { cx: 21.5, cy: 29.5, r: 2.4, fill: 'currentColor' }))
    }

    function SvgMiniIcon(props) {
      var el = React.createElement
      var p = props || {}
      var name = p.name || 'sparkles'
      var size = typeof p.size === 'number' ? p.size : 14
      var baseStyle = Object.assign({ display: 'block', flex: 'none' }, p.style || {})
      var base = {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: typeof p.strokeWidth === 'number' ? p.strokeWidth : 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        className: p.className || undefined,
        style: baseStyle,
        'aria-hidden': 'true',
        focusable: 'false',
      }

      switch (name) {
        case 'bulb':
          return el('svg', base,
            el('path', { d: 'M9 18h6' }),
            el('path', { d: 'M10 22h4' }),
            el('path', { d: 'M12 2a7 7 0 0 0-4 12.7c.6.4 1 1.1 1 1.8V17h6v-.5c0-.7.4-1.4 1-1.8A7 7 0 0 0 12 2z' }))

        case 'list-tree':
          return el('svg', base,
            el('path', { d: 'M21 12h-8' }),
            el('path', { d: 'M21 6H8' }),
            el('path', { d: 'M21 18h-8' }),
            el('path', { d: 'M3 6v4c0 1.1.9 2 2 2h3' }),
            el('path', { d: 'M3 10v6c0 1.1.9 2 2 2h3' }))

        case 'clapper':
          return el('svg', base,
            el('path', { d: 'M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z' }),
            el('path', { d: 'm6.2 5.3 3.1 3.9' }),
            el('path', { d: 'm12.4 3.4 3.1 4' }),
            el('path', { d: 'M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z' }))

        case 'paperclip':
          return el('svg', base,
            el('path', { d: 'm21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48' }))

        case 'upload':
          return el('svg', base,
            el('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
            el('polyline', { points: '17 8 12 3 7 8' }),
            el('line', { x1: 12, y1: 3, x2: 12, y2: 15 }))

        case 'dice':
          return el('svg', base,
            el('rect', { x: 3, y: 3, width: 18, height: 18, rx: 4 }),
            el('circle', { cx: 8.5, cy: 8.5, r: 0.9, fill: 'currentColor' }),
            el('circle', { cx: 15.5, cy: 8.5, r: 0.9, fill: 'currentColor' }),
            el('circle', { cx: 12, cy: 12, r: 0.9, fill: 'currentColor' }),
            el('circle', { cx: 8.5, cy: 15.5, r: 0.9, fill: 'currentColor' }),
            el('circle', { cx: 15.5, cy: 15.5, r: 0.9, fill: 'currentColor' }))

        case 'folder':
          return el('svg', base,
            el('path', { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' }))

        case 'sliders':
          return el('svg', base,
            el('line', { x1: 4, y1: 21, x2: 4, y2: 14 }),
            el('line', { x1: 4, y1: 10, x2: 4, y2: 3 }),
            el('line', { x1: 12, y1: 21, x2: 12, y2: 12 }),
            el('line', { x1: 12, y1: 8, x2: 12, y2: 3 }),
            el('line', { x1: 20, y1: 21, x2: 20, y2: 16 }),
            el('line', { x1: 20, y1: 12, x2: 20, y2: 3 }),
            el('line', { x1: 2, y1: 14, x2: 6, y2: 14 }),
            el('line', { x1: 10, y1: 8, x2: 14, y2: 8 }),
            el('line', { x1: 18, y1: 16, x2: 22, y2: 16 }))

        case 'rocket':
          return el('svg', base,
            el('path', { d: 'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z' }),
            el('path', { d: 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z' }),
            el('path', { d: 'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0' }),
            el('path', { d: 'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5' }))

        case 'compass':
          return el('svg', base,
            el('circle', { cx: 12, cy: 12, r: 9 }),
            el('polygon', { points: '16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76' }))

        case 'layers':
          return el('svg', base,
            el('polygon', { points: '12 2 2 7 12 12 22 7 12 2' }),
            el('polyline', { points: '2 17 12 22 22 17' }),
            el('polyline', { points: '2 12 12 17 22 12' }))

        case 'bookmark':
          return el('svg', base,
            el('path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' }))

        case 'bookmark-filled':
          return el('svg', base,
            el('path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z', fill: 'currentColor' }))

        case 'sparkles':
        case 'spark':
          return el('svg', base,
            el('path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' }),
            el('path', { d: 'M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z' }))

        case 'music':
          return el('svg', base,
            el('path', { d: 'M9 18V5l12-2v13' }),
            el('circle', { cx: 6, cy: 18, r: 3 }),
            el('circle', { cx: 18, cy: 16, r: 3 }))

        case 'camera':
          return el('svg', base,
            el('path', { d: 'm16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5' }),
            el('rect', { x: 2, y: 6, width: 14, height: 12, rx: 2 }))

        case 'quote':
          return el('svg', base,
            el('path', { d: 'M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4' }),
            el('path', { d: 'M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4' }))

        case 'transition':
          return el('svg', base,
            el('path', { d: 'M4 16c4 0 5-8 9-8h7' }),
            el('polyline', { points: '17 5 20 8 17 11' }),
            el('path', { d: 'M4 8c4 0 5 8 9 8h7' }),
            el('polyline', { points: '17 13 20 16 17 19' }))

        case 'action-eye':
          return el('svg', base,
            el('path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z' }),
            el('circle', { cx: 12, cy: 12, r: 3 }))

        case 'edit':
          return el('svg', base,
            el('path', { d: 'M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z' }),
            el('path', { d: 'm15 5 4 4' }))

        case 'check':
          return el('svg', base,
            el('polyline', { points: '20 6 9 17 4 12' }))

        case 'check-circle':
          return el('svg', base,
            el('circle', { cx: 12, cy: 12, r: 9 }),
            el('polyline', { points: '9 12.5 11.2 14.7 15.5 9.8' }))

        case 'plus':
          return el('svg', base,
            el('line', { x1: 12, y1: 5, x2: 12, y2: 19 }),
            el('line', { x1: 5, y1: 12, x2: 19, y2: 12 }))

        case 'trash':
          return el('svg', base,
            el('path', { d: 'M3 6h18' }),
            el('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }),
            el('path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }))

        case 'close':
          return el('svg', base,
            el('line', { x1: 18, y1: 6, x2: 6, y2: 18 }),
            el('line', { x1: 6, y1: 6, x2: 18, y2: 18 }))

        case 'arrow-up':
          return el('svg', base,
            el('line', { x1: 12, y1: 19, x2: 12, y2: 5 }),
            el('polyline', { points: '6 11 12 5 18 11' }))

        case 'arrow-down':
          return el('svg', base,
            el('line', { x1: 12, y1: 5, x2: 12, y2: 19 }),
            el('polyline', { points: '6 13 12 19 18 13' }))

        case 'arrow-left':
          return el('svg', base,
            el('line', { x1: 19, y1: 12, x2: 5, y2: 12 }),
            el('polyline', { points: '11 6 5 12 11 18' }))

        case 'arrow-right':
          return el('svg', base,
            el('line', { x1: 5, y1: 12, x2: 19, y2: 12 }),
            el('polyline', { points: '13 6 19 12 13 18' }))

        case 'chevron-right':
          return el('svg', base,
            el('polyline', { points: '9 18 15 12 9 6' }))

        case 'chevron-left':
          return el('svg', base,
            el('polyline', { points: '15 18 9 12 15 6' }))

        case 'chevron-down':
          return el('svg', base,
            el('polyline', { points: '6 9 12 15 18 9' }))

        case 'lock':
          return el('svg', base,
            el('rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }),
            el('path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }))

        case 'chevrons-right':
          return el('svg', base,
            el('polyline', { points: '6 17 11 12 6 7' }),
            el('polyline', { points: '13 17 18 12 13 7' }))

        case 'chevrons-left':
          return el('svg', base,
            el('polyline', { points: '11 17 6 12 11 7' }),
            el('polyline', { points: '18 17 13 12 18 7' }))

        case 'history':
        case 'clock':
        case 'timeline':
          return el('svg', base,
            el('path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }),
            el('polyline', { points: '3 3 3 8 8 8' }),
            el('polyline', { points: '12 7 12 12 15.5 14' }))

        case 'download':
        case 'video-export':
          return el('svg', base,
            el('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
            el('polyline', { points: '7 10 12 15 17 10' }),
            el('line', { x1: 12, y1: 15, x2: 12, y2: 3 }))

        case 'play':
          return el('svg', base,
            el('polygon', { points: '6 4 20 12 6 20 6 4', fill: 'currentColor', stroke: 'none' }))

        case 'pause':
          return el('svg', base,
            el('rect', { x: 6, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }),
            el('rect', { x: 14, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }))

        case 'volume-on':
          return el('svg', base,
            el('polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }),
            el('path', { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' }),
            el('path', { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' }))

        case 'volume-off':
          return el('svg', base,
            el('polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }),
            el('line', { x1: 22, y1: 9, x2: 16, y2: 15 }),
            el('line', { x1: 16, y1: 9, x2: 22, y2: 15 }))

        case 'pin-note':
          return el('svg', base,
            el('line', { x1: 12, y1: 17, x2: 12, y2: 22 }),
            el('path', { d: 'M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z' }))

        case 'filmstrip':
        case 'film':
          return el('svg', base,
            el('rect', { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
            el('line', { x1: 7, y1: 4, x2: 7, y2: 20 }),
            el('line', { x1: 17, y1: 4, x2: 17, y2: 20 }),
            el('line', { x1: 2, y1: 9, x2: 7, y2: 9 }),
            el('line', { x1: 2, y1: 15, x2: 7, y2: 15 }),
            el('line', { x1: 17, y1: 9, x2: 22, y2: 9 }),
            el('line', { x1: 17, y1: 15, x2: 22, y2: 15 }))

        case 'refresh':
          return el('svg', base,
            el('path', { d: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }),
            el('polyline', { points: '3 3 3 8 8 8' }),
            el('path', { d: 'M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16' }),
            el('polyline', { points: '16 16 21 16 21 21' }))

        case 'chat':
          return el('svg', base,
            el('path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }))

        case 'code':
          return el('svg', base,
            el('polyline', { points: '16 18 22 12 16 6' }),
            el('polyline', { points: '8 6 2 12 8 18' }))

        case 'cpu':
          return el('svg', base,
            el('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }),
            el('rect', { x: 9, y: 9, width: 6, height: 6, rx: 1 }),
            el('path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }))

        case 'search':
          return el('svg', base,
            el('circle', { cx: 11, cy: 11, r: 7 }),
            el('line', { x1: 20, y1: 20, x2: 16.2, y2: 16.2 }))

        case 'target':
          return el('svg', base,
            el('circle', { cx: 12, cy: 12, r: 9 }),
            el('circle', { cx: 12, cy: 12, r: 5 }),
            el('circle', { cx: 12, cy: 12, r: 1.5, fill: 'currentColor' }))

        case 'star':
          return el('svg', base,
            el('polygon', { points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }))

        default:
          return el('svg', base,
            el('path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' }))
      }
    }

    var SvgIcon = SvgMiniIcon

    function VibeStyleMiniArt(props) {
      var el = React.createElement
      var pr = props || {}
      var id = pr.id || ''
      var rawPal = Array.isArray(pr.palette) ? pr.palette : []
      var p = [
        rawPal[0] || '#070B14',
        rawPal[1] || '#162038',
        rawPal[2] || '#38BDF8',
        rawPal[3] || '#E2E8F0',
        rawPal[4] || '#F472B6',
      ]
      var archetype = pr.archetype || ''
      if (!archetype) {
        if (id === 'apple_spatial') archetype = 'bento_spring'
        else if (id === 'precision_geek') archetype = 'linear_beam'
        else if (id === 'kinetic_editorial') archetype = 'kinetic_type'
        else if (id === 'concept_morph') archetype = 'topo_geometry'
        else if (id === 'shader_cinema') archetype = 'liquid_chrome'
        else archetype = 'ink_kintsugi'
      }
      var uid = String(pr.uid || id || archetype).replace(/[^a-zA-Z0-9_-]/g, '')
      var gid = 'vmg-' + uid
      var common = {
        viewBox: '0 0 160 64',
        width: '100%',
        height: '100%',
        preserveAspectRatio: 'xMidYMid slice',
        className: 'dca-vibe-svg',
        'data-vibe-archetype': archetype,
        'aria-hidden': 'true',
      }

      // Keep classic custom_dna three-overlapping-circle mark when no explicit non-default archetype is passed
      if (id === 'custom_dna' && !pr.archetype) {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('circle', { cx: 54, cy: 32, r: 16, fill: p[2], fillOpacity: 0.65, className: 'dca-vm-slide' }),
          el('circle', { cx: 86, cy: 32, r: 16, fill: p[3], fillOpacity: 0.65, className: 'dca-vm-bounce' }),
          el('circle', { cx: 108, cy: 32, r: 11, fill: '#fff', fillOpacity: 0.25, stroke: '#fff', strokeDasharray: '3 2', strokeWidth: 1.5, className: 'dca-vm-orbit' }))
      }

      if (archetype === 'bento_spring') {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('rect', { x: 10, y: 8, width: 66, height: 48, rx: 7, fill: p[1], stroke: p[3], strokeOpacity: 0.22, strokeWidth: 0.8 }),
          el('circle', { cx: 43, cy: 32, r: 13, fill: p[2], fillOpacity: 0.88, className: 'dca-vm-spring' }),
          el('circle', { cx: 43, cy: 32, r: 6, fill: p[3], fillOpacity: 0.9 }),
          el('rect', { x: 82, y: 8, width: 68, height: 21, rx: 6, fill: p[1], stroke: p[2], strokeOpacity: 0.45, strokeWidth: 0.8, className: 'dca-vm-slide' }),
          el('rect', { x: 90, y: 15, width: 32, height: 6, rx: 3, fill: p[3], fillOpacity: 0.78 }),
          el('rect', { x: 82, y: 35, width: 31, height: 21, rx: 6, fill: p[2], fillOpacity: 0.28, stroke: p[2], strokeWidth: 0.8 }),
          el('rect', { x: 119, y: 35, width: 31, height: 21, rx: 6, fill: p[4], fillOpacity: 0.76, className: 'dca-vm-bounce' }))
      }

      if (archetype === 'linear_beam') {
        return el('svg', common,
          el('defs', null,
            el('linearGradient', { id: gid + '-lb', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
              el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0 }),
              el('stop', { offset: '50%', stopColor: p[2], stopOpacity: 0.85 }),
              el('stop', { offset: '100%', stopColor: p[4], stopOpacity: 0 }))),
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('path', { d: 'M0 16H160M0 32H160M0 48H160M32 0V64M64 0V64M96 0V64M128 0V64', stroke: p[3], strokeOpacity: 0.12, strokeWidth: 0.8 }),
          el('line', { x1: 12, y1: 58, x2: 148, y2: 6, stroke: 'url(#' + gid + '-lb)', strokeWidth: 3, className: 'dca-vm-beam' }),
          el('rect', { x: 40, y: 16, width: 36, height: 32, rx: 6, fill: p[1], stroke: p[2], strokeWidth: 1.2, className: 'dca-vm-spring' }),
          el('rect', { x: 84, y: 12, width: 34, height: 40, rx: 6, fill: p[1], stroke: p[4], strokeWidth: 1.2, className: 'dca-vm-slide' }),
          el('circle', { cx: 80, cy: 32, r: 4, fill: p[3], className: 'dca-vm-bounce' }))
      }

      if (archetype === 'dot_matrix') {
        var dots = []
        for (var row = 0; row < 4; row += 1) {
          for (var col = 0; col < 10; col += 1) {
            var active = (row === 1 && col >= 2 && col <= 4) || (row === 2 && col >= 3 && col <= 5)
            dots.push(el('circle', {
              key: row + '-' + col,
              cx: 18 + col * 10,
              cy: 14 + row * 12,
              r: active ? 2.4 : 1.5,
              fill: active ? p[2] : p[4],
              fillOpacity: active ? 0.95 : 0.32,
            }))
          }
        }
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('g', null, dots),
          el('g', { className: 'dca-vm-dial' },
            el('circle', { cx: 132, cy: 32, r: 17, fill: p[1], stroke: p[4], strokeOpacity: 0.45, strokeWidth: 1 }),
            el('circle', { cx: 132, cy: 32, r: 11, fill: p[0], fillOpacity: 0.14, stroke: p[2], strokeWidth: 1.4 }),
            el('line', { x1: 132, y1: 32, x2: 132, y2: 19, stroke: p[2], strokeWidth: 2, strokeLinecap: 'round' })),
          el('rect', { x: 14, y: 54, width: 52, height: 3, rx: 1.5, fill: p[2], fillOpacity: 0.85, className: 'dca-vm-slide' }))
      }

      if (archetype === 'riso_grain') {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('circle', { cx: 56, cy: 34, r: 18, fill: p[2], fillOpacity: 0.72, className: 'dca-vm-slide' }),
          el('circle', { cx: 63, cy: 30, r: 18, fill: p[3], fillOpacity: 0.56, className: 'dca-vm-bounce' }),
          el('rect', { x: 90, y: 14, width: 42, height: 36, rx: 8, fill: p[4], fillOpacity: 0.84, transform: 'rotate(-6 111 32)', className: 'dca-vm-spring' }),
          el('rect', { x: 95, y: 18, width: 42, height: 36, rx: 8, fill: 'none', stroke: p[1], strokeWidth: 1.4, transform: 'rotate(4 116 36)' }),
          el('circle', { cx: 28, cy: 16, r: 2.2, fill: p[1], fillOpacity: 0.32 }),
          el('circle', { cx: 146, cy: 50, r: 2, fill: p[2], fillOpacity: 0.45 }))
      }

      if (archetype === 'kinetic_type') {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('rect', { x: 10, y: 9, width: 76, height: 22, rx: 4, fill: p[2], transform: 'rotate(-3 48 20)', className: 'dca-vm-slide' }),
          el('rect', { x: 60, y: 31, width: 90, height: 24, rx: 4, fill: p[1], transform: 'rotate(2 105 43)', className: 'dca-vm-spring' }),
          el('rect', { x: 20, y: 16, width: 42, height: 6, rx: 3, fill: p[0], fillOpacity: 0.88, transform: 'rotate(-3 41 19)' }),
          el('rect', { x: 74, y: 40, width: 58, height: 6, rx: 3, fill: p[0], fillOpacity: 0.82, transform: 'rotate(2 103 43)' }),
          el('circle', { cx: 132, cy: 16, r: 8, fill: p[3], className: 'dca-vm-bounce' }),
          el('rect', { x: 16, y: 41, width: 32, height: 11, rx: 3, fill: p[4] }))
      }

      if (archetype === 'topo_geometry') {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('path', { d: 'M12 52 Q52 12 80 34 T148 16', fill: 'none', stroke: p[2], strokeOpacity: 0.45, strokeWidth: 1.2 }),
          el('path', { d: 'M12 32 H148 M80 6 V58', stroke: p[3], strokeOpacity: 0.22, strokeWidth: 0.8, strokeDasharray: '2 3' }),
          el('circle', { cx: 34, cy: 32, r: 12, fill: p[2], fillOpacity: 0.88, className: 'dca-vm-spring' }),
          el('path', { d: 'M48 32 C62 12, 82 52, 98 32', fill: 'none', stroke: p[3], strokeWidth: 2, strokeDasharray: '3 3', className: 'dca-vm-beam' }),
          el('polygon', { points: '80,17 95,45 65,45', fill: p[3], fillOpacity: 0.88, className: 'dca-vm-orbit' }),
          el('rect', { x: 114, y: 20, width: 24, height: 24, rx: 6, fill: p[4], fillOpacity: 0.9, className: 'dca-vm-bounce' }))
      }

      if (archetype === 'iso_diorama') {
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('path', { d: 'M16 46 L80 16 L144 46 L80 74 Z', fill: p[1], fillOpacity: 0.2 }),
          el('g', { className: 'dca-vm-spring' },
            el('polygon', { points: '80,10 102,21 80,32 58,21', fill: p[3], fillOpacity: 0.94 }),
            el('polygon', { points: '58,21 80,32 80,53 58,42', fill: p[2], fillOpacity: 0.88 }),
            el('polygon', { points: '102,21 80,32 80,53 102,42', fill: p[1], fillOpacity: 0.92 })),
          el('g', { className: 'dca-vm-bounce' },
            el('polygon', { points: '44,28 58,35 44,42 30,35', fill: p[4], fillOpacity: 0.92 }),
            el('polygon', { points: '30,35 44,42 44,56 30,49', fill: p[2], fillOpacity: 0.55 }),
            el('polygon', { points: '58,35 44,42 44,56 58,49', fill: p[1], fillOpacity: 0.72 })),
          el('g', { className: 'dca-vm-slide' },
            el('polygon', { points: '116,26 132,34 116,42 100,34', fill: p[2], fillOpacity: 0.9 }),
            el('polygon', { points: '100,34 116,42 116,56 100,48', fill: p[4], fillOpacity: 0.74 }),
            el('polygon', { points: '132,34 116,42 116,56 132,48', fill: p[1], fillOpacity: 0.85 })))
      }

      if (archetype === 'liquid_chrome') {
        return el('svg', common,
          el('defs', null,
            el('linearGradient', { id: gid + '-lc', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
              el('stop', { offset: '0%', stopColor: p[0] }),
              el('stop', { offset: '55%', stopColor: p[1] }),
              el('stop', { offset: '100%', stopColor: p[0] })),
            el('radialGradient', { id: gid + '-lco', cx: '36%', cy: '34%', r: '62%' },
              el('stop', { offset: '0%', stopColor: p[4], stopOpacity: 0.95 }),
              el('stop', { offset: '45%', stopColor: p[2], stopOpacity: 0.75 }),
              el('stop', { offset: '85%', stopColor: p[3], stopOpacity: 0.45 }),
              el('stop', { offset: '100%', stopColor: p[1], stopOpacity: 0.1 }))),
          el('rect', { width: 160, height: 64, fill: 'url(#' + gid + '-lc)' }),
          el('path', { d: 'M0 44 C38 14, 84 58, 122 20 C140 6, 152 24, 160 16', fill: 'none', stroke: p[2], strokeWidth: 2, strokeOpacity: 0.75, className: 'dca-vm-beam' }),
          el('path', { d: 'M0 52 C42 28, 92 60, 160 28', fill: 'none', stroke: p[3], strokeWidth: 1.6, strokeOpacity: 0.7 }),
          el('ellipse', { cx: 80, cy: 32, rx: 24, ry: 18, fill: 'url(#' + gid + '-lco)', className: 'dca-vm-spring' }),
          el('circle', { cx: 118, cy: 20, r: 4, fill: p[4], fillOpacity: 0.9, className: 'dca-vm-bounce' }))
      }

      if (archetype === 'film_shutter') {
        var holes = [10, 32, 54, 76, 98, 120, 142]
        return el('svg', common,
          el('rect', { width: 160, height: 64, fill: p[0] }),
          el('rect', { x: 0, y: 0, width: 160, height: 9, fill: p[1], fillOpacity: 0.8 }),
          el('rect', { x: 0, y: 55, width: 160, height: 9, fill: p[1], fillOpacity: 0.8 }),
          el('g', null, holes.map(function (x, hi) {
            return el('rect', { key: 't' + hi, x: x, y: 2.5, width: 8, height: 4, rx: 1, fill: p[4], fillOpacity: 0.32 })
          })),
          el('g', null, holes.map(function (x, hi) {
            return el('rect', { key: 'b' + hi, x: x, y: 57.5, width: 8, height: 4, rx: 1, fill: p[4], fillOpacity: 0.32 })
          })),
          el('circle', { cx: 80, cy: 32, r: 16, fill: 'none', stroke: p[2], strokeWidth: 1.4, className: 'dca-vm-dial' }),
          el('circle', { cx: 80, cy: 32, r: 8, fill: p[2], fillOpacity: 0.85, className: 'dca-vm-spring' }),
          el('rect', { x: 18, y: 18, width: 26, height: 28, rx: 2, fill: p[3], fillOpacity: 0.35, className: 'dca-vm-slide' }),
          el('rect', { x: 116, y: 18, width: 26, height: 28, rx: 2, fill: p[4], fillOpacity: 0.28, className: 'dca-vm-slide' }))
      }

      // ink_kintsugi (default art archetype)
      return el('svg', common,
        el('rect', { width: 160, height: 64, fill: p[0] }),
        el('circle', { cx: 48, cy: 36, r: 22, fill: p[3], fillOpacity: 0.26, className: 'dca-vm-spring' }),
        el('path', { d: 'M12 46 Q46 18 78 36 T146 18', fill: 'none', stroke: p[2], strokeWidth: 2, strokeLinecap: 'round', className: 'dca-vm-beam' }),
        el('path', { d: 'M34 52 Q82 28 134 44', fill: 'none', stroke: p[1], strokeOpacity: 0.36, strokeWidth: 1.2, className: 'dca-vm-slide' }),
        el('circle', { cx: 122, cy: 26, r: 10, fill: p[1], fillOpacity: 0.16, className: 'dca-vm-bounce' }),
        el('rect', { x: 118, y: 22, width: 8, height: 8, rx: 1.5, fill: p[4], fillOpacity: 0.9 }))
    }

    function StyleMiniArt(props) {
      return VibeStyleMiniArt(props)
    }

    function SparkVisualRefArt(props) {
      var el = React.createElement
      var pr = props || {}
      var comp = pr.composition || 'orbital_rings'
      var rawPal = Array.isArray(pr.palette) ? pr.palette : []
      var p = [
        rawPal[0] || '#090D16',
        rawPal[1] || '#162033',
        rawPal[2] || '#38BDF8',
        rawPal[3] || '#E2E8F0',
        rawPal[4] || '#F472B6',
      ]
      var uid = String(pr.uid || comp).replace(/[^a-zA-Z0-9_-]/g, '')
      var gid = 'spg-' + uid
      var common = {
        viewBox: '0 0 240 112',
        width: '100%',
        height: '100%',
        preserveAspectRatio: 'xMidYMid slice',
        className: 'dca-spark-svg',
        'data-spark-composition': comp,
        'aria-hidden': 'true',
      }

      if (comp === 'domino_cascade') {
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('line', { x1: 18, y1: 90, x2: 222, y2: 90, stroke: p[3], strokeOpacity: 0.22, strokeWidth: 1 }),
          el('path', { d: 'M38 42 Q120 12 204 54', fill: 'none', stroke: p[4], strokeOpacity: 0.55, strokeWidth: 1.4, strokeDasharray: '4 4', className: 'dca-art-drift' }),
          el('g', null,
            el('rect', { x: 34, y: 40, width: 16, height: 48, rx: 3, fill: p[1], stroke: p[3], strokeOpacity: 0.28, transform: 'rotate(-24 42 88)' }),
            el('rect', { x: 64, y: 36, width: 16, height: 52, rx: 3, fill: p[2], fillOpacity: 0.82, transform: 'rotate(-16 72 88)' }),
            el('rect', { x: 96, y: 32, width: 17, height: 56, rx: 3, fill: p[4], fillOpacity: 0.85, transform: 'rotate(-8 104 88)' }),
            el('rect', { x: 129, y: 30, width: 18, height: 58, rx: 3, fill: p[3], fillOpacity: 0.9, transform: 'rotate(-1 138 88)' }),
            el('rect', { x: 162, y: 34, width: 17, height: 54, rx: 3, fill: p[2], fillOpacity: 0.65, transform: 'rotate(5 170 88)' }),
            el('rect', { x: 192, y: 42, width: 15, height: 46, rx: 3, fill: p[1], stroke: p[2], strokeWidth: 1.2, transform: 'rotate(10 199 88)' })),
          el('circle', { cx: 36, cy: 36, r: 6, fill: p[4], className: 'dca-art-pulse' }))
      }

      if (comp === 'fluid_nebula') {
        return el('svg', common,
          el('defs', null,
            el('radialGradient', { id: gid + '-a', cx: '34%', cy: '44%', r: '48%' },
              el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0.88 }),
              el('stop', { offset: '100%', stopColor: p[2], stopOpacity: 0 })),
            el('radialGradient', { id: gid + '-b', cx: '68%', cy: '56%', r: '44%' },
              el('stop', { offset: '0%', stopColor: p[4], stopOpacity: 0.72 }),
              el('stop', { offset: '100%', stopColor: p[4], stopOpacity: 0 }))),
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-a)', className: 'dca-art-pulse' }),
          el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-b)' }),
          el('path', { d: 'M-10 74 C50 28, 118 98, 180 42 C208 16, 226 36, 250 22', fill: 'none', stroke: p[3], strokeOpacity: 0.5, strokeWidth: 1.5, className: 'dca-art-drift' }),
          el('path', { d: 'M-10 88 C62 56, 130 102, 200 60 C222 46, 236 52, 250 44', fill: 'none', stroke: p[2], strokeOpacity: 0.65, strokeWidth: 1.2 }),
          el('circle', { cx: 88, cy: 48, r: 16, fill: p[3], fillOpacity: 0.16, stroke: p[3], strokeOpacity: 0.45, strokeWidth: 1 }),
          el('circle', { cx: 88, cy: 48, r: 6, fill: p[3], fillOpacity: 0.92 }),
          el('circle', { cx: 164, cy: 62, r: 4, fill: p[4], fillOpacity: 0.9 }),
          el('circle', { cx: 140, cy: 30, r: 2.5, fill: p[3], fillOpacity: 0.7 }))
      }

      if (comp === 'isometric_bloom') {
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('path', { d: 'M20 78 L120 30 L220 78 L120 124 Z', fill: p[1], fillOpacity: 0.32 }),
          el('path', { d: 'M46 72 L120 36 L194 72 L120 108 Z', fill: 'none', stroke: p[3], strokeOpacity: 0.22, strokeWidth: 1, strokeDasharray: '3 3' }),
          // back tower
          el('polygon', { points: '120,24 148,38 120,52 92,38', fill: p[3], fillOpacity: 0.92 }),
          el('polygon', { points: '92,38 120,52 120,86 92,72', fill: p[2], fillOpacity: 0.85 }),
          el('polygon', { points: '148,38 120,52 120,86 148,72', fill: p[1], fillOpacity: 0.92 }),
          // left block
          el('polygon', { points: '78,52 98,62 78,72 58,62', fill: p[4], fillOpacity: 0.9 }),
          el('polygon', { points: '58,62 78,72 78,94 58,84', fill: p[2], fillOpacity: 0.5 }),
          el('polygon', { points: '98,62 78,72 78,94 98,84', fill: p[1], fillOpacity: 0.72 }),
          // right block
          el('polygon', { points: '162,48 184,59 162,70 140,59', fill: p[2], fillOpacity: 0.95 }),
          el('polygon', { points: '140,59 162,70 162,92 140,81', fill: p[4], fillOpacity: 0.7 }),
          el('polygon', { points: '184,59 162,70 162,92 184,81', fill: p[1], fillOpacity: 0.85 }),
          el('circle', { cx: 120, cy: 20, r: 3.5, fill: p[4], className: 'dca-art-pulse' }))
      }

      if (comp === 'kinetic_poster') {
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('rect', { x: 14, y: 12, width: 118, height: 34, rx: 6, fill: p[2], transform: 'rotate(-3 73 29)', className: 'dca-art-drift' }),
          el('rect', { x: 96, y: 50, width: 126, height: 38, rx: 7, fill: p[1], transform: 'rotate(2 159 69)' }),
          el('rect', { x: 26, y: 66, width: 62, height: 26, rx: 5, fill: p[4], transform: 'rotate(-2 57 79)' }),
          el('circle', { cx: 186, cy: 26, r: 15, fill: p[3], className: 'dca-art-pulse' }),
          el('rect', { x: 28, y: 24, width: 58, height: 8, rx: 4, fill: p[0], fillOpacity: 0.85, transform: 'rotate(-3 57 28)' }),
          el('rect', { x: 114, y: 64, width: 78, height: 8, rx: 4, fill: p[0], fillOpacity: 0.82, transform: 'rotate(2 153 68)' }),
          el('path', { d: 'M148 16 L160 36 L136 36 Z', fill: p[1], fillOpacity: 0.85 }))
      }

      if (comp === 'infinite_tunnel') {
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('line', { x1: 0, y1: 0, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
          el('line', { x1: 240, y1: 0, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
          el('line', { x1: 0, y1: 112, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
          el('line', { x1: 240, y1: 112, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
          el('rect', { x: 22, y: 12, width: 196, height: 88, rx: 14, fill: 'none', stroke: p[1], strokeWidth: 2 }),
          el('rect', { x: 48, y: 23, width: 144, height: 66, rx: 11, fill: 'none', stroke: p[2], strokeOpacity: 0.52, strokeWidth: 1.8 }),
          el('rect', { x: 74, y: 34, width: 92, height: 44, rx: 9, fill: 'none', stroke: p[4], strokeOpacity: 0.72, strokeWidth: 1.6, className: 'dca-art-drift' }),
          el('rect', { x: 96, y: 44, width: 48, height: 24, rx: 6, fill: p[2], fillOpacity: 0.25, stroke: p[3], strokeWidth: 1.4 }),
          el('circle', { cx: 120, cy: 56, r: 5.5, fill: p[3], className: 'dca-art-pulse' }))
      }

      if (comp === 'wave_spectrum') {
        var bars = [18, 34, 24, 52, 68, 42, 74, 48, 32, 60, 38, 22, 46, 26]
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('path', { d: 'M0 58 Q60 18 120 58 T240 58', fill: 'none', stroke: p[4], strokeOpacity: 0.55, strokeWidth: 1.6, className: 'dca-art-drift' }),
          el('g', null, bars.map(function (h, i) {
            var x = 22 + i * 14.5
            return el('rect', {
              key: i,
              x: x,
              y: 58 - h / 2,
              width: 7,
              height: h,
              rx: 3.5,
              fill: i % 3 === 0 ? p[4] : (i % 2 === 0 ? p[2] : p[3]),
              fillOpacity: i % 2 === 0 ? 0.9 : 0.55,
            })
          })),
          el('line', { x1: 12, y1: 58, x2: 228, y2: 58, stroke: p[3], strokeOpacity: 0.26, strokeWidth: 1 }))
      }

      if (comp === 'origami_morph') {
        return el('svg', common,
          el('rect', { width: 240, height: 112, fill: p[0] }),
          el('path', { d: 'M46 58 C84 18, 152 96, 196 46', fill: 'none', stroke: p[3], strokeOpacity: 0.45, strokeWidth: 1.5, strokeDasharray: '4 3', className: 'dca-art-drift' }),
          el('circle', { cx: 48, cy: 56, r: 16, fill: p[2], fillOpacity: 0.88 }),
          el('polygon', { points: '118,22 146,74 90,74', fill: p[4], fillOpacity: 0.86 }),
          el('polygon', { points: '118,22 146,74 118,62', fill: p[1], fillOpacity: 0.35 }),
          el('rect', { x: 170, y: 34, width: 34, height: 34, rx: 7, fill: p[3], fillOpacity: 0.9, transform: 'rotate(14 187 51)', className: 'dca-art-pulse' }),
          el('circle', { cx: 118, cy: 62, r: 3.5, fill: p[0] }))
      }

      // orbital_rings (default)
      return el('svg', common,
        el('defs', null,
          el('radialGradient', { id: gid + '-o', cx: '50%', cy: '50%', r: '52%' },
            el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0.58 }),
            el('stop', { offset: '62%', stopColor: p[1], stopOpacity: 0.45 }),
            el('stop', { offset: '100%', stopColor: p[0], stopOpacity: 0 }))),
        el('rect', { width: 240, height: 112, fill: p[0] }),
        el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-o)' }),
        el('ellipse', { cx: 120, cy: 58, rx: 84, ry: 22, fill: 'none', stroke: p[2], strokeOpacity: 0.48, strokeWidth: 1.4, transform: 'rotate(-10 120 58)' }),
        el('ellipse', { cx: 120, cy: 58, rx: 56, ry: 16, fill: 'none', stroke: p[4], strokeOpacity: 0.6, strokeWidth: 1.4, strokeDasharray: '6 4', transform: 'rotate(16 120 58)', className: 'dca-art-drift' }),
        el('circle', { cx: 120, cy: 58, r: 17, fill: p[3], fillOpacity: 0.92, className: 'dca-art-pulse' }),
        el('circle', { cx: 120, cy: 58, r: 8, fill: p[2], fillOpacity: 0.9 }),
        el('circle', { cx: 186, cy: 40, r: 5, fill: p[4] }),
        el('circle', { cx: 68, cy: 76, r: 3.5, fill: p[2] }))
    }

    // --- module: src/client/views/task-tree-card.js ---
    // ==========================================================================
    // views/task-tree-card.js · DSH 原生任务树（@deepseek-ai/dsh-timeline）计算与克制渲染组件
    // --------------------------------------------------------------------------
    // 100% 遵循 @deepseek-ai/dsh-timeline/src/tasks.ts 的父子叶子权重加权聚合规则：
    //   - summarizeTimelineProjection(rawSnap) 计算总完成度百分比、分段占比与层次节点列表
    //   - TaskTreeList：用于生成等待画布内嵌 & 顶栏浮层详情展示
    //   - TaskTreeTopbarPill：顶栏原生「任务树 · XX%」分段进度胶囊 + 详情浮层 + 联动原生右侧栏
    // ==========================================================================

    function summarizeTimelineProjection(rawSnap) {
      var view = null
      if (rawSnap && typeof rawSnap === 'object') {
        if (Array.isArray(rawSnap.trees)) view = rawSnap
        else if (rawSnap.view && typeof rawSnap.view === 'object' && Array.isArray(rawSnap.view.trees)) view = rawSnap.view
      }
      var trees = (view && Array.isArray(view.trees)) ? view.trees : []
      var activeTreeId = (view && typeof view.activeTreeId === 'string') ? view.activeTreeId : null
      var activeTree = null
      for (var i = 0; i < trees.length; i += 1) {
        if (activeTreeId && trees[i] && trees[i].id === activeTreeId) {
          activeTree = trees[i]
          break
        }
      }
      if (!activeTree && trees.length > 0) activeTree = trees[trees.length - 1]

      if (!activeTree || !Array.isArray(activeTree.tasks)) {
        return {
          hasTree: false,
          treesCount: trees.length,
          activeTreeId: activeTree ? activeTree.id : null,
          title: activeTree ? (activeTree.title || '') : '',
          status: 'pending',
          percent: 0,
          doneCount: 0,
          totalLeaves: 0,
          parts: { done: 0, active: 0, pending: 1, blocked: 0 },
          nodes: [],
        }
      }

      var tasks = activeTree.tasks.filter(function (tk) { return tk && tk.status !== 'retired' })
      if (tasks.length === 0) {
        return {
          hasTree: true,
          treesCount: trees.length,
          activeTreeId: activeTree.id,
          title: activeTree.title || '任务树',
          status: 'pending',
          percent: 0,
          doneCount: 0,
          totalLeaves: 0,
          parts: { done: 0, active: 0, pending: 1, blocked: 0 },
          nodes: [],
        }
      }

      var byParent = {}
      var ROOT_KEY = '__ROOT__'
      for (var t = 0; t < tasks.length; t += 1) {
        var pk = tasks[t].parent ? String(tasks[t].parent) : ROOT_KEY
        if (!byParent[pk]) byParent[pk] = []
        byParent[pk].push(tasks[t])
      }

      var measures = {}
      var totalLeaves = 0
      var doneLeaves = 0

      function remainderState(st) {
        return (st === 'active' || st === 'blocked') ? st : 'pending'
      }

      function visit(parentKey) {
        var rows = byParent[parentKey]
        if (!rows || rows.length === 0) return null
        var vals = []
        var largest = 0
        for (var r = 0; r < rows.length; r += 1) {
          var task = rows[r]
          var share = Number(task.timeShare)
          if (!isFinite(share) || share <= 0) share = 1
          if (share > largest) largest = share
          var childMeasure = visit(String(task.id))
          var m
          if (childMeasure) {
            m = childMeasure
          } else {
            totalLeaves += 1
            var dArr = Array.isArray(task.done) && task.done.length === 2 ? task.done : [0, 1]
            var dNum = Math.max(0, Number(dArr[0]) || 0)
            var dDen = Math.max(1, Number(dArr[1]) || 1)
            var leafStatus = task.status || 'pending'
            var leafProg = leafStatus === 'done' ? 1 : Math.max(0, Math.min(1, dNum / dDen))
            if (leafStatus === 'done') doneLeaves += 1
            var leafParts = { done: leafProg, active: 0, pending: 0, blocked: 0 }
            leafParts[remainderState(leafStatus)] = Math.max(0, 1 - leafProg)
            m = { progress: leafProg, status: leafStatus, parts: leafParts, isLeaf: true }
          }
          measures[String(task.id)] = m
          vals.push({ share: share, m: m })
        }
        if (largest <= 0) largest = 1
        var totalW = 0
        for (var v = 0; v < vals.length; v += 1) totalW += vals[v].share / largest
        if (totalW <= 0) totalW = 1

        var allDone = true
        var hasActive = false
        var hasBlocked = false
        var hasPaused = false
        var weightedProg = 0
        var aggParts = { done: 0, active: 0, pending: 0, blocked: 0 }

        for (var k = 0; k < vals.length; k += 1) {
          var item = vals[k]
          var st = item.m.status
          if (st !== 'done') allDone = false
          if (st === 'active') hasActive = true
          else if (st === 'blocked') hasBlocked = true
          else if (st === 'paused') hasPaused = true
          var wNorm = (item.share / largest) / totalW
          weightedProg += wNorm * item.m.progress
          aggParts.done += wNorm * item.m.parts.done
          aggParts.active += wNorm * item.m.parts.active
          aggParts.pending += wNorm * item.m.parts.pending
          aggParts.blocked += wNorm * item.m.parts.blocked
        }

        var aggStatus = allDone
          ? 'done'
          : (hasActive ? 'active' : (hasBlocked ? 'blocked' : (hasPaused ? 'paused' : 'pending')))
        var finalProg = aggStatus === 'done' ? 1 : Math.min(0.9999, Math.max(0, weightedProg))
        aggParts.done = finalProg
        var rest = aggParts.active + aggParts.pending + aggParts.blocked
        if (rest > 0) {
          aggParts.active = (aggParts.active / rest) * (1 - finalProg)
          aggParts.pending = (aggParts.pending / rest) * (1 - finalProg)
          aggParts.blocked = (aggParts.blocked / rest) * (1 - finalProg)
        } else {
          aggParts[remainderState(aggStatus)] = 1 - finalProg
        }
        return { progress: finalProg, status: aggStatus, parts: aggParts, isLeaf: false }
      }

      var rootMeasure = visit(ROOT_KEY) || { progress: 0, status: 'pending', parts: { done: 0, active: 0, pending: 1, blocked: 0 } }

      // Flatten hierarchy in visual order with depth
      var nodes = []
      var visitedIds = {}
      function collect(parentKey, depth) {
        var rows = byParent[parentKey]
        if (!rows) return
        for (var j = 0; j < rows.length; j += 1) {
          var tk = rows[j]
          var idStr = String(tk.id)
          if (visitedIds[idStr]) continue
          visitedIds[idStr] = true
          var m = measures[idStr] || { progress: 0, status: tk.status || 'pending', isLeaf: true }
          var dArr = Array.isArray(tk.done) && tk.done.length === 2 ? tk.done : null
          nodes.push({
            id: idStr,
            parent: tk.parent ? String(tk.parent) : null,
            title: tk.title || idStr,
            status: m.status || tk.status || 'pending',
            progress: m.progress,
            percent: Math.round(m.progress * 100),
            done: dArr,
            note: typeof tk.note === 'string' ? tk.note.trim() : '',
            depth: depth,
            isLeaf: Boolean(m.isLeaf),
          })
          collect(idStr, depth + 1)
        }
      }
      collect(ROOT_KEY, 0)

      // Include any orphan tasks whose parent was retired/missing
      for (var o = 0; o < tasks.length; o += 1) {
        var ot = tasks[o]
        var oid = String(ot.id)
        if (!visitedIds[oid]) {
          var om = measures[oid] || { progress: ot.status === 'done' ? 1 : 0, status: ot.status || 'pending', isLeaf: true }
          nodes.push({
            id: oid,
            parent: ot.parent ? String(ot.parent) : null,
            title: ot.title || oid,
            status: om.status,
            progress: om.progress,
            percent: Math.round(om.progress * 100),
            done: Array.isArray(ot.done) && ot.done.length === 2 ? ot.done : null,
            note: typeof ot.note === 'string' ? ot.note.trim() : '',
            depth: 0,
            isLeaf: true,
          })
        }
      }

      return {
        hasTree: true,
        treesCount: trees.length,
        activeTreeId: activeTree.id,
        title: activeTree.title || '任务树',
        status: rootMeasure.status,
        percent: Math.round(rootMeasure.progress * 100),
        doneCount: doneLeaves,
        totalLeaves: totalLeaves,
        parts: rootMeasure.parts,
        nodes: nodes,
      }
    }

    function TaskStatusIndicator(props) {
      var el = React.createElement
      var st = (props && props.status) || 'pending'
      if (st === 'done') {
        return el('span', { className: 'dca-tt-ind dca-tt-ind-done', 'aria-hidden': 'true' },
          el(SvgMiniIcon, { name: 'check', size: 12 }))
      }
      if (st === 'active') {
        return el('span', { className: 'dca-tt-ind dca-tt-ind-active', 'aria-hidden': 'true' },
          el('span', { className: 'dca-tt-spinner' }))
      }
      if (st === 'blocked') {
        return el('span', { className: 'dca-tt-ind dca-tt-ind-blocked', 'aria-hidden': 'true' },
          el('span', { className: 'dca-tt-dot' }))
      }
      return el('span', { className: 'dca-tt-ind dca-tt-ind-pending', 'aria-hidden': 'true' },
        el('span', { className: 'dca-tt-ring' }))
    }

    function TaskTreeList(props) {
      var el = React.createElement
      var p = props || {}
      var taskTree = p.taskTree
      var compact = Boolean(p.compact)
      if (!taskTree || !taskTree.hasTree || !Array.isArray(taskTree.nodes) || taskTree.nodes.length === 0) {
        return null
      }
      var nodes = taskTree.nodes

      return el('div', {
        className: 'dca-tt-list' + (compact ? ' dca-tt-list-compact' : ''),
        'data-task-tree-list': compact ? 'embedded' : 'popover',
      },
        compact
          ? el('div', { className: 'dca-tt-embed-head' },
            el('div', { className: 'dca-tt-embed-title' },
              el(SvgMiniIcon, { name: 'list-tree', size: 12 }),
              el('span', null, taskTree.title || '创作任务树')),
            el('span', { className: 'dca-tt-embed-pct', 'data-task-tree-percent': String(taskTree.percent) }, taskTree.percent + '%'))
          : null,
        el('ul', { className: 'dca-tt-ul' },
          nodes.map(function (node) {
            var indent = Math.min(2, node.depth || 0) * 12
            return el('li', {
              key: node.id,
              className: 'dca-tt-item',
              'data-task-node': node.id,
              'data-task-status': node.status,
              style: { paddingLeft: (indent + 6) + 'px' },
            },
              el('div', { className: 'dca-tt-row' },
                el(TaskStatusIndicator, { status: node.status }),
                el('span', { className: 'dca-tt-title' + (node.status === 'done' ? ' dca-tt-title-done' : '') }, node.title),
                node.done && node.done[1] > 1
                  ? el('span', { className: 'dca-tt-frac' }, node.done[0] + '/' + node.done[1])
                  : (node.percent > 0 && node.percent < 100
                    ? el('span', { className: 'dca-tt-frac' }, node.percent + '%')
                    : null)),
              node.note
                ? el('div', { className: 'dca-tt-note', 'data-task-note': node.id }, node.note)
                : null)
          })))
    }

    function TaskTreeTopbarPill(props) {
      var el = React.createElement
      var p = props || {}
      var taskTree = p.taskTree || summarizeTimelineProjection(null)
      var controller = p.controller
      var open = Boolean(p.open)
      var onToggle = p.onToggle
      var onClose = p.onClose

      var parts = taskTree.parts || { done: 0, active: 0, pending: 1, blocked: 0 }
      var doneW = Math.round((parts.done || 0) * 100)
      var activeW = Math.round((parts.active || 0) * 100)
      var blockedW = Math.round((parts.blocked || 0) * 100)
      var canOpenSidebar = controller && typeof controller.canOpenNativeTimeline === 'function' && controller.canOpenNativeTimeline()

      return el('div', { className: 'dca-pop-wrap' },
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-sm dca-tt-pill' + (open ? ' dca-pill-on' : ''),
          'data-task-tree-pill': 'true',
          'data-task-tree-percent': String(taskTree.percent || 0),
          'aria-label': '创作任务树',
          title: taskTree.hasTree ? ('创作任务树 · ' + taskTree.percent + '%') : '创作任务树',
          onClick: onToggle,
        },
          el(SvgMiniIcon, { name: 'list-tree', size: 13 }),
          el('span', { className: 'dca-btn-label dca-tt-word' }, '任务树'),
          taskTree.hasTree
            ? el('span', { className: 'dca-tt-pct' },
              el('span', { className: 'dca-btn-label' }, ' · '),
              el('span', null, taskTree.percent + '%'))
            : null,
          taskTree.hasTree
            ? el('span', { className: 'dca-tt-segbar', 'aria-hidden': 'true' },
              doneW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-done', style: { width: doneW + '%' } }) : null,
              activeW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-active', style: { width: activeW + '%' } }) : null,
              blockedW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-blocked', style: { width: blockedW + '%' } }) : null)
            : null),
        open
          ? el('div', { className: 'dca-popover dca-tt-popover', 'data-task-tree-popover': 'true' },
            el('div', { className: 'dca-tt-pop-head' },
              el('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 } },
                el('strong', { style: { fontSize: '12.5px', overflowWrap: 'anywhere', lineHeight: 1.35 } },
                  taskTree.hasTree ? (taskTree.title || '创作任务树') : 'DSH 原生任务树'),
                taskTree.hasTree
                  ? el('span', { style: { fontSize: '11px', color: 'var(--dca-muted)' } },
                    '已完成 ' + taskTree.doneCount + '/' + Math.max(taskTree.totalLeaves, taskTree.nodes.length) + ' 项 · ' + taskTree.percent + '%')
                  : null),
              canOpenSidebar
                ? el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-open-native-timeline': 'true',
                  onClick: function () {
                    if (typeof onClose === 'function') onClose()
                    controller.openNativeTimelineSidebar()
                  },
                }, el(SvgMiniIcon, { name: 'timeline', size: 12 }), el('span', null, '在右侧栏打开 DSH 原生任务树'))
                : null),
            taskTree.hasTree && taskTree.nodes.length > 0
              ? el(TaskTreeList, { taskTree: taskTree, compact: false })
              : el('div', { style: { fontSize: '11.5px', color: 'var(--dca-muted)', padding: '8px 4px', lineHeight: 1.55 } },
                '任务启动后，AI 会自动通过 DSH 原生任务树同步每一步创作进展与细节说明。'))
          : null)
    }

    // --- module: src/client/views/latent-canvas.js ---
    // ==========================================================================
    // views/latent-canvas.js · 潜空间极光弥散显影过渡画布（Latent Diffusion Transition Canvas）
    // --------------------------------------------------------------------------
    // 用于 看大片舞台生成等待期、理大纲与磨脚本初次生成等待期：
    //   - 固定画幅容器，绝不随内容跳动（CLS = 0）
    //   - 由项目 palette 主题色驱动的 3 层慢速流动高斯极光晕染 + 微噪点质感 + 光学柔光扫掠
    //   - 单调递增阻尼虚拟显影进度（8% -> 92%），随进度推移光晕向中心凝聚清晰
    //   - 底部悬浮固定高度（34px）单行磨砂胶囊 + 2px 丝滑流光进度细线
    // ==========================================================================

    function resolveLatentPalette(proj) {
      var card = styleCardById(proj && proj.styleId)
      var snapPal = (proj && proj.styleSnapshot && Array.isArray(proj.styleSnapshot.palette) && proj.styleSnapshot.palette.length >= 3)
        ? proj.styleSnapshot.palette
        : null
      var raw = (proj && proj.outline && Array.isArray(proj.outline.palette) && proj.outline.palette.length >= 3)
        ? proj.outline.palette
        : (snapPal || card.palette)
      var c0 = raw[0] || '#070B14'
      var c1 = raw[2] || raw[1] || '#38BDF8'
      var c2 = raw[4] || raw[3] || '#F472B6'
      var c3 = raw[1] || '#6366F1'
      if (proj && proj.styleId === 'custom_dna' && hasContent(proj.customColor)) {
        c1 = proj.customColor
      }
      return [c0, c1, c2, c3]
    }

    function computeMonotonicLatentPercent(eventCount, timeStep, prevPct) {
      var evScore = Math.max(0, Number(eventCount) || 0)
      var tScore = Math.max(0, Number(timeStep) || 0)
      // Asymptotic curve smoothly mapping activity + gentle time ticks into [8, 92]
      var raw = 8 + 84 * (1 - Math.exp(-(evScore * 0.045 + tScore * 0.055)))
      var clamped = Math.max(8, Math.min(92, Math.round(raw)))
      return Math.max(Number(prevPct) || 8, clamped)
    }

    function LatentCanvasTransition(props) {
      var el = React.createElement
      var p = props || {}
      var proj = p.project || {}
      var liveTimeline = p.liveTimeline || {}
      var taskTree = p.taskTree || null
      var variant = p.variant || 'card' // 'stage' | 'card'
      var label = p.label || '正在为你构思画面意象…'
      var subtitle = p.subtitle || ''
      var hideEmbeddedTree = Boolean(p.hideEmbeddedTree)
      var palette = resolveLatentPalette(proj)
      var eventCount = Number(liveTimeline.eventCount || 0)

      var _tick = React.useState(0)
      var timeStep = _tick[0]
      var setTimeStep = _tick[1]

      var prevRef = React.useRef ? React.useRef(8) : { current: 8 }
      var rawPercent = computeMonotonicLatentPercent(eventCount, timeStep, prevRef.current)
      var hasTaskTree = Boolean(taskTree && taskTree.hasTree && Array.isArray(taskTree.nodes) && taskTree.nodes.length > 0)
      var percent = hasTaskTree && Number(taskTree.percent) > 0
        ? Math.max(rawPercent, Math.min(96, Number(taskTree.percent)))
        : rawPercent
      if (percent > prevRef.current) prevRef.current = percent

      React.useEffect(function () {
        if (typeof setInterval !== 'function') return undefined
        var timer = setInterval(function () {
          setTimeStep(function (n) { return n < 40 ? n + 1 : n })
        }, 900)
        return function () { clearInterval(timer) }
      }, [])

      // Converge blur & scale softly as virtual developing progresses from 8% -> 92%
      var norm = Math.max(0, Math.min(1, (percent - 8) / 84))
      var focusScale = Number((1.12 - norm * 0.14).toFixed(3))
      var coreOpacity = Number((0.34 + norm * 0.28).toFixed(3))

      var containerCls = 'dca-latent-canvas' + (variant === 'stage' ? ' dca-latent-stage' : ' dca-latent-card')

      var canvasEl = el('div', {
        className: containerCls,
        'data-latent-canvas': variant,
        'data-latent-progress': String(percent),
        style: {
          '--dca-lat-c1': palette[1],
          '--dca-lat-c2': palette[2],
          '--dca-lat-c3': palette[3],
        },
      },
        // 3 层低饱和慢速流动弥散光晕（仅限生成中画布容器内部）
        el('div', {
          className: 'dca-latent-aurora',
          style: { transform: 'scale(' + focusScale + ')', opacity: coreOpacity },
          'aria-hidden': 'true',
        },
          el('div', { className: 'dca-aurora-blob dca-aurora-blob-1', 'data-latent-blob': '1' }),
          el('div', { className: 'dca-aurora-blob dca-aurora-blob-2', 'data-latent-blob': '2' }),
          el('div', { className: 'dca-aurora-blob dca-aurora-blob-3', 'data-latent-blob': '3' })),

        // 细腻胶片微噪点纹理层
        el('div', { className: 'dca-latent-grain', 'aria-hidden': 'true' }),

        // 柔和斜向光学柔光扫掠
        el('div', { className: 'dca-latent-sheen', 'aria-hidden': 'true' }),

        // 居中静态提示语 + 固定高度 34px 磨砂显影胶囊
        el('div', { className: 'dca-latent-overlay' },
          el('div', { className: 'dca-latent-capsule', 'data-latent-capsule': 'true' },
            el('span', { className: 'dca-latent-spin', 'aria-hidden': 'true' },
              el(SvgMiniIcon, { name: 'sparkles', size: 14 })),
            el('span', { className: 'dca-latent-label' }, label),
            el('div', { className: 'dca-latent-progress-track', 'aria-hidden': 'true' },
              el('div', { className: 'dca-latent-progress-fill', style: { width: percent + '%' } }))),
          subtitle
            ? el('div', { className: 'dca-latent-sub' }, subtitle)
            : null,
          variant === 'stage' && hasTaskTree && !hideEmbeddedTree
            ? el('div', { className: 'dca-latent-stage-tree' },
              el(TaskTreeList, { taskTree: taskTree, compact: true }))
            : null))

      if (variant !== 'stage' && hasTaskTree) {
        return el('div', { className: 'dca-latent-stack' },
          canvasEl,
          el(TaskTreeList, { taskTree: taskTree, compact: true }))
      }
      return canvasEl
    }

    // --- module: src/client/views/launchpad.js ---
    // ==========================================================================
    // views/launchpad.js · 灵感启动台（三入口投喂舱 + 拖拽导入 + 脑洞骰子 + 6 画风卡）
    // ==========================================================================

    function LaunchpadView(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state
      var draft = props.draft || (state && state.app && state.app.launchDraft) || createLaunchDraft()
      var controller = props.controller

      var _drag = React.useState(false)
      var isDragging = _drag[0]
      var setDragging = _drag[1]

      var _prefs = React.useState(false)
      var prefsOpen = _prefs[0]
      var setPrefsOpen = _prefs[1]

      var _err = React.useState('')
      var localErr = _err[0]
      var setLocalErr = _err[1]

      var _starting = React.useState(false)
      var starting = _starting[0]
      var setStarting = _starting[1]

      var _modelOpen = React.useState(false)
      var modelMenuOpen = _modelOpen[0]
      var setModelMenuOpen = _modelOpen[1]

      var _effortOpen = React.useState(false)
      var effortMenuOpen = _effortOpen[0]
      var setEffortMenuOpen = _effortOpen[1]

      var _modelQuery = React.useState('')
      var modelQuery = _modelQuery[0]
      var setModelQuery = _modelQuery[1]

      var _activeIdx = React.useState(0)
      var activeModelIdx = _activeIdx[0]
      var setActiveModelIdx = _activeIdx[1]

      var _favRenameVal = React.useState('')
      var favRenameVal = _favRenameVal[0]
      var setFavRenameVal = _favRenameVal[1]

      var fileInputRef = React.useRef ? React.useRef(null) : { current: null }
      var modelBarRef = React.useRef ? React.useRef(null) : { current: null }

      var modelCatalog = (state && state.modelCatalog) || emptyModelCatalog()
      var effectiveModel = resolveEffectiveLaunchModel(draft, modelCatalog)
      var catalogGroups = (Array.isArray(modelCatalog.groups) ? modelCatalog.groups : []).filter(function (g) {
        return g && typeof g === 'object' && Array.isArray(g.models)
      })
      var totalModelCount = 0
      for (var gi = 0; gi < catalogGroups.length; gi += 1) {
        totalModelCount += catalogGroups[gi].models.filter(Boolean).length
      }
      var showModelSearch = totalModelCount > 4
      var filteredGroups = (showModelSearch ? filterModelCatalogGroups(catalogGroups, modelQuery) : catalogGroups).filter(function (g) {
        return g && typeof g === 'object' && Array.isArray(g.models)
      })
      var flatFilteredModels = []
      for (var fg = 0; fg < filteredGroups.length; fg += 1) {
        var grp = filteredGroups[fg]
        for (var fm = 0; fm < grp.models.length; fm += 1) {
          if (grp.models[fm] && typeof grp.models[fm] === 'object') {
            flatFilteredModels.push({ group: grp, model: grp.models[fm] })
          }
        }
      }
      var effortList = (effectiveModel.reasoning && Array.isArray(effectiveModel.reasoning.efforts))
        ? effectiveModel.reasoning.efforts.filter(function (ef) { return ef && typeof ef === 'object' })
        : []
      var currentEffortObj = null
      for (var ei = 0; ei < effortList.length; ei += 1) {
        if (effortList[ei].id === effectiveModel.reasoningEffort) {
          currentEffortObj = effortList[ei]
          break
        }
      }

      var isMac = true
      try {
        if (typeof navigator !== 'undefined') {
          var plat = String(navigator.platform || navigator.userAgent || '')
          isMac = /mac|iphone|ipad|ipod/i.test(plat)
        }
      } catch (e) { isMac = true }

      React.useEffect(function () {
        if (!modelMenuOpen && !effortMenuOpen) return undefined
        function onDocPointerDown(ev) {
          var box = modelBarRef.current
          if (box && typeof box.contains === 'function' && ev && ev.target && box.contains(ev.target)) return
          setModelMenuOpen(false)
          setEffortMenuOpen(false)
        }
        function onDocKeyDown(ev) {
          if (ev && ev.key === 'Escape') {
            setModelMenuOpen(false)
            setEffortMenuOpen(false)
          }
        }
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('pointerdown', onDocPointerDown)
          document.addEventListener('keydown', onDocKeyDown)
          return function () {
            document.removeEventListener('pointerdown', onDocPointerDown)
            document.removeEventListener('keydown', onDocKeyDown)
          }
        }
        return undefined
      }, [modelMenuOpen, effortMenuOpen])

      function selectCatalogModel(group, model) {
        if (!group || !model || !controller || typeof controller.setDraftModelSelection !== 'function') return
        var defEffort = (model.reasoning && hasContent(model.reasoning.defaultEffort)) ? model.reasoning.defaultEffort : ''
        controller.setDraftModelSelection({
          provider: group.id,
          model: model.id,
          reasoningEffort: defEffort,
          modelName: model.name,
          providerName: group.name,
        })
        setModelMenuOpen(false)
        setModelQuery('')
      }

      function selectEffortLevel(effortId) {
        if (!effectiveModel.provider || !effectiveModel.model || !controller || typeof controller.setDraftModelSelection !== 'function') return
        controller.setDraftModelSelection({
          provider: effectiveModel.provider,
          model: effectiveModel.model,
          reasoningEffort: effortId || '',
          modelName: effectiveModel.modelName,
          providerName: effectiveModel.providerName,
        })
        setEffortMenuOpen(false)
      }

      var modelTriggerText = effectiveModel.modelName
        || (modelCatalog.status === 'loading' ? t('launch.modelLoading') : t('launch.modelFollowDefault'))
      var modelTriggerTitle = effectiveModel.providerName && effectiveModel.modelName
        ? (effectiveModel.providerName + ' / ' + effectiveModel.modelName)
        : modelTriggerText
      var effortLabelText = currentEffortObj
        ? currentEffortObj.name
        : (effectiveModel.reasoningEffort || t('launch.effortDefault'))

      var wsItems = (state.workspaces && Array.isArray(state.workspaces.items)) ? state.workspaces.items : []
      var selectedWsId = draft.workspaceId || (state.workspaces && state.workspaces.selectedId) || (wsItems[0] ? wsItems[0].workspaceId : '')
      var selectedWs = null
      for (var i = 0; i < wsItems.length; i += 1) {
        if (wsItems[i].workspaceId === selectedWsId) { selectedWs = wsItems[i]; break }
      }
      if (!selectedWs && wsItems.length > 0) selectedWs = wsItems[0]

      var recentProjects = startedProjectsOf(state.app).filter(function (item) {
        return item && typeof item === 'object'
      }).slice(0, 4)

      function handleFileRead(file) {
        if (!file) return
        setLocalErr('')
        if (typeof file.text === 'function') {
          file.text().then(function (txt) {
            controller.importDocumentText(file.name || 'imported.md', txt)
          }).catch(function () {
            setLocalErr('读取文档失败，请换一个 .md / .txt / .json 文件试试')
          })
          return
        }
        if (typeof FileReader !== 'undefined') {
          var reader = new FileReader()
          reader.onload = function () {
            controller.importDocumentText(file.name || 'imported.md', String(reader.result || ''))
          }
          reader.readAsText(file)
        }
      }

      function handleStart() {
        if (starting) return
        if (!hasContent(draft.rawInput)) {
          setLocalErr(t('launch.emptyErr'))
          return
        }
        setLocalErr('')
        setStarting(true)
        controller.startStudioProject({
          workspaceId: selectedWs ? selectedWs.workspaceId : selectedWsId,
        }).then(function (res) {
          setStarting(false)
          if (res && res.ok === false) setLocalErr(res.error || '启动失败，请重试')
        }).catch(function (err) {
          setStarting(false)
          setLocalErr(describeErr(err) || '启动失败，请重试')
        })
      }

      var placeholder = draft.entryMode === 'outline'
        ? t('launch.placeholderOutline')
        : (draft.entryMode === 'script' ? t('launch.placeholderScript') : t('launch.placeholderIdea'))

      return el('div', { className: 'dca-launch', 'data-view': 'launch', 'data-width-tier': props.widthTier || 'wide' },
        el('div', { className: 'dca-launch-inner' },
          el('div', { className: 'dca-launch-head' },
            el('h1', { className: 'dca-launch-title' }, t('launch.headline')),
            el('p', { className: 'dca-launch-sub' }, t('launch.sub'))),

          recentProjects.length > 0
            ? el('div', { className: 'dca-recent-section', 'data-recent-projects': 'true' },
              el('div', { className: 'dca-recent-head' },
                el('span', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'history', size: 12 }),
                  el('span', null, '最近创作项目 (' + recentProjects.length + ')'))),
              el('div', { className: 'dca-recent-grid' },
                recentProjects.map(function (item) {
                  return el('div', { key: item.id, className: 'dca-recent-card' },
                    el('button', {
                      type: 'button',
                      className: 'dca-recent-btn',
                      'data-resume-recent': item.id,
                      onClick: function () { controller.resumeStudio(item.id) },
                    },
                      el(SvgMiniIcon, { name: 'filmstrip', size: 13 }),
                      el('span', { className: 'dca-recent-title' }, safeText(item.title, '未命名灵感短片') || '未命名灵感短片'),
                      el('span', { className: 'dca-badge dca-badge-neutral' }, projectStageBadge(item))),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn dca-icon-btn-danger dca-recent-del',
                      'data-delete-recent': item.id,
                      title: '移除该项目记录',
                      onClick: function (ev) {
                        if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation()
                        controller.deleteProject(item.id)
                      },
                    }, el(SvgMiniIcon, { name: 'trash', size: 12 })))
                })))
            : null,

          // 三态灵感投喂舱（严格读写独立 launchDraft，绝不污染已建项目）
          el('div', {
            className: 'dca-pod' + (isDragging ? ' dca-pod-drag' : ''),
            'data-entry-pod': draft.entryMode,
            onDragOver: function (e) {
              if (e && typeof e.preventDefault === 'function') e.preventDefault()
              setDragging(true)
            },
            onDragLeave: function () { setDragging(false) },
            onDrop: function (e) {
              if (e && typeof e.preventDefault === 'function') e.preventDefault()
              setDragging(false)
              var f = e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]
              if (f) handleFileRead(f)
            },
          },
            el('div', { className: 'dca-pod-bar' },
              el('div', { className: 'dca-pod-tabs', role: 'tablist' }, [
                { id: 'idea', icon: 'bulb', label: t('launch.entryIdea') },
                { id: 'outline', icon: 'list-tree', label: t('launch.entryOutline') },
                { id: 'script', icon: 'clapper', label: t('launch.entryScript') },
              ].map(function (tab) {
                var on = draft.entryMode === tab.id
                return el('button', {
                  key: tab.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': on ? 'true' : 'false',
                  'data-entry-tab': tab.id,
                  className: 'dca-pod-tab' + (on ? ' dca-pod-tab-on' : ''),
                  onClick: function () { controller.setDraftField('entryMode', tab.id) },
                }, el(SvgMiniIcon, { name: tab.icon, size: 13 }), el('span', null, tab.label))
              })),
              el('div', { className: 'dca-pod-actions' },
                el('input', {
                  ref: fileInputRef,
                  type: 'file',
                  accept: '.md,.txt,.json',
                  style: { display: 'none' },
                  'data-import-file-input': 'true',
                  onChange: function (e) {
                    var f = e && e.target && e.target.files && e.target.files[0]
                    if (f) handleFileRead(f)
                    if (e && e.target) e.target.value = ''
                  },
                }),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-import-doc-btn': 'true',
                  title: t('launch.importDoc'),
                  'aria-label': t('launch.importDoc'),
                  onClick: function () {
                    if (fileInputRef.current && typeof fileInputRef.current.click === 'function') {
                      fileInputRef.current.click()
                    }
                  },
                }, el(SvgMiniIcon, { name: 'upload', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.importDoc'))),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm' + (state.diceSpinSeq > 0 ? ' dca-dice-spin' : ''),
                  'data-roll-dice': 'true',
                  title: t('launch.dice'),
                  'aria-label': t('launch.dice'),
                  onClick: function () {
                    setLocalErr('')
                    if (controller && typeof controller.rollIdeaSparks === 'function') {
                      controller.rollIdeaSparks()
                    } else if (controller && typeof controller.rollIdeaBlindbox === 'function') {
                      controller.rollIdeaBlindbox()
                    }
                  },
                }, el(SvgMiniIcon, { key: 'dice-' + state.diceSpinSeq, name: 'dice', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.dice'))))),

            hasContent(draft.importedFileName)
              ? el('div', { className: 'dca-file-badge', 'data-imported-badge': draft.importedFileName },
                el(SvgMiniIcon, { name: 'paperclip', size: 12 }),
                el('span', null, '已载入：' + draft.importedFileName))
              : null,

            el('textarea', {
              className: 'dca-textarea',
              'data-launch-textarea': 'true',
              value: draft.rawInput || '',
              placeholder: isDragging ? t('launch.dropHint') : placeholder,
              onChange: function (e) {
                if (localErr) setLocalErr('')
                controller.setDraftField('rawInput', e.target.value)
              },
              onKeyDown: function (e) {
                if (e && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  if (typeof e.preventDefault === 'function') e.preventDefault()
                  handleStart()
                }
              },
            }),

            el('div', { className: 'dca-pod-foot' },
              el('div', { className: 'dca-pod-model-bar', ref: modelBarRef },
                el('div', { className: 'dca-pod-model-wrap' },
                  el('button', {
                    type: 'button',
                    className: 'dca-model-pill' + (modelMenuOpen ? ' dca-model-pill-on' : ''),
                    'data-launch-model-trigger': 'true',
                    'aria-haspopup': 'listbox',
                    'aria-expanded': modelMenuOpen ? 'true' : 'false',
                    title: modelTriggerTitle,
                    onClick: function () {
                      var nextOpen = !modelMenuOpen
                      setEffortMenuOpen(false)
                      setModelMenuOpen(nextOpen)
                      if (nextOpen) {
                        setActiveModelIdx(0)
                        if (
                          (modelCatalog.status !== 'ready' || totalModelCount === 0)
                          && modelCatalog.status !== 'loading'
                          && controller && typeof controller.refreshModelCatalog === 'function'
                        ) {
                          controller.refreshModelCatalog(false)
                        }
                      }
                    },
                  },
                    el(SvgMiniIcon, { name: 'cpu', size: 12 }),
                    el('span', { className: 'dca-model-pill-label' }, modelTriggerText),
                    effectiveModel.badgeText
                      ? el('span', { className: 'dca-model-badge dca-model-badge-' + (effectiveModel.badgeTone || 'neutral') }, effectiveModel.badgeText)
                      : null,
                    el(SvgMiniIcon, { name: 'chevron-down', size: 11 })),

                  modelMenuOpen
                    ? el('div', {
                      className: 'dca-popover dca-model-popover',
                      'data-launch-model-popover': 'true',
                      role: 'listbox',
                      onKeyDown: function (ev) {
                        if (!ev) return
                        if (ev.key === 'Escape') {
                          setModelMenuOpen(false)
                          return
                        }
                        if (ev.key === 'ArrowDown') {
                          if (typeof ev.preventDefault === 'function') ev.preventDefault()
                          if (flatFilteredModels.length > 0) setActiveModelIdx((activeModelIdx + 1) % flatFilteredModels.length)
                          return
                        }
                        if (ev.key === 'ArrowUp') {
                          if (typeof ev.preventDefault === 'function') ev.preventDefault()
                          if (flatFilteredModels.length > 0) setActiveModelIdx((activeModelIdx - 1 + flatFilteredModels.length) % flatFilteredModels.length)
                          return
                        }
                        if (ev.key === 'Enter' && flatFilteredModels[activeModelIdx]) {
                          if (typeof ev.preventDefault === 'function') ev.preventDefault()
                          selectCatalogModel(flatFilteredModels[activeModelIdx].group, flatFilteredModels[activeModelIdx].model)
                        }
                      },
                    },
                      el('div', { className: 'dca-model-pop-head' },
                        showModelSearch
                          ? el('div', { className: 'dca-model-search-wrap' },
                            el(SvgMiniIcon, { name: 'search', size: 12 }),
                            el('input', {
                              type: 'text',
                              className: 'dca-model-search',
                              'data-model-search-input': 'true',
                              value: modelQuery,
                              placeholder: t('launch.modelSearch'),
                              onChange: function (ev) {
                                setModelQuery(ev.target.value)
                                setActiveModelIdx(0)
                              },
                            }),
                            modelQuery
                              ? el('button', {
                                type: 'button',
                                className: 'dca-icon-btn dca-model-clear-btn',
                                'aria-label': '清空搜索',
                                onClick: function () { setModelQuery(''); setActiveModelIdx(0) },
                              }, el(SvgMiniIcon, { name: 'close', size: 11 }))
                              : null)
                          : el('span', { className: 'dca-model-pop-title' }, t('launch.modelPlaceholder')),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          'data-model-refresh': 'true',
                          title: t('launch.modelRefresh'),
                          'aria-label': t('launch.modelRefresh'),
                          onClick: function () {
                            if (controller && typeof controller.refreshModelCatalog === 'function') {
                              controller.refreshModelCatalog(true)
                            }
                          },
                        }, el(SvgMiniIcon, { name: 'refresh', size: 12 }))),

                      filteredGroups.length > 0
                        ? el('div', { className: 'dca-model-groups' }, (function () {
                          var flatCounter = -1
                          return filteredGroups.map(function (group) {
                            var grpModels = group.models.filter(function (m) { return m && typeof m === 'object' })
                            return el('div', { key: safeText(group.id, ''), className: 'dca-model-group' },
                              el('div', { className: 'dca-model-group-label' }, safeText(group.name, group.id)),
                              grpModels.map(function (model) {
                                flatCounter += 1
                                var rowIdx = flatCounter
                                var selected = effectiveModel.provider === group.id && effectiveModel.model === model.id
                                var highlighted = rowIdx === activeModelIdx
                                return el('button', {
                                  key: safeText(group.id, '') + '/' + safeText(model.id, ''),
                                  type: 'button',
                                  role: 'option',
                                  'aria-selected': selected ? 'true' : 'false',
                                  'data-model-option': safeText(group.id, '') + '/' + safeText(model.id, ''),
                                  className: 'dca-model-option' + (selected ? ' dca-model-option-on' : '') + (highlighted ? ' dca-model-option-active' : ''),
                                  onMouseEnter: function () { setActiveModelIdx(rowIdx) },
                                  onClick: function () { selectCatalogModel(group, model) },
                                },
                                  el('span', { className: 'dca-model-opt-main' },
                                    el('span', { className: 'dca-model-opt-name' }, safeText(model.name, model.id)),
                                    hasContent(model.badgeText)
                                      ? el('span', { className: 'dca-model-badge dca-model-badge-' + safeText(model.badgeTone, 'neutral') }, safeText(model.badgeText, ''))
                                      : null),
                                  selected ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null)
                              }))
                          })
                        })())
                        : el('div', { className: 'dca-model-empty' },
                          modelCatalog.status === 'loading'
                            ? t('launch.modelLoading')
                            : (modelQuery
                              ? t('launch.modelNoMatch')
                              : (modelCatalog.status === 'error' && hasContent(modelCatalog.error) ? safeText(modelCatalog.error, '') : t('launch.modelEmpty')))),

                      (Array.isArray(modelCatalog.failures) && modelCatalog.failures.length > 0)
                        ? el('div', { className: 'dca-model-failures' },
                          modelCatalog.failures.filter(function (fl) { return fl && typeof fl === 'object' }).map(function (fl, fi) {
                            return el('div', { key: safeText(fl.id, String(fi)), className: 'dca-model-failure' },
                              el('span', { className: 'dca-model-failure-name' }, safeText(fl.name, '未知渠道') + '：'),
                              el('span', null, safeText(fl.message, '')))
                          }))
                        : null)
                    : null),

                effortList.length > 0
                  ? el('div', { className: 'dca-pod-effort-wrap' },
                    el('button', {
                      type: 'button',
                      className: 'dca-effort-pill' + (effortMenuOpen ? ' dca-model-pill-on' : ''),
                      'data-launch-effort-trigger': 'true',
                      'aria-haspopup': 'listbox',
                      'aria-expanded': effortMenuOpen ? 'true' : 'false',
                      title: t('launch.effortPrefix') + ' · ' + effortLabelText,
                      onClick: function () {
                        setModelMenuOpen(false)
                        setEffortMenuOpen(!effortMenuOpen)
                      },
                    },
                      el(SvgMiniIcon, { name: 'sparkles', size: 11 }),
                      el('span', { className: 'dca-effort-prefix' }, t('launch.effortPrefix') + ' · '),
                      el('span', { className: 'dca-effort-val' }, effortLabelText),
                      el(SvgMiniIcon, { name: 'chevron-down', size: 10 })),

                    effortMenuOpen
                      ? el('div', {
                        className: 'dca-popover dca-effort-popover',
                        'data-launch-effort-popover': 'true',
                        role: 'listbox',
                      },
                        effortList.map(function (ef) {
                          var efSelected = effectiveModel.reasoningEffort === ef.id
                          return el('button', {
                            key: ef.id,
                            type: 'button',
                            role: 'option',
                            'aria-selected': efSelected ? 'true' : 'false',
                            'data-effort-option': ef.id,
                            className: 'dca-model-option' + (efSelected ? ' dca-model-option-on' : ''),
                            onClick: function () { selectEffortLevel(ef.id) },
                          },
                            el('span', { className: 'dca-model-opt-main' },
                              el('span', { className: 'dca-model-opt-name' }, safeText(ef.name, ef.id))),
                            efSelected ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null)
                        }))
                      : null)
                  : null),

              el('span', { className: 'dca-pod-shortcut' }, isMac ? t('launch.shortcutHint') : t('launch.shortcutHintWin'))),

            (function () {
              var sparks = (state && state.sparks) || emptySparkState()
              if (!sparks.open) return null
              var rawTrim = String(draft.rawInput || '').trim()
              var sparkItems = (Array.isArray(sparks.items) ? sparks.items : []).filter(function (sp) {
                return sp && typeof sp === 'object' && !Array.isArray(sp)
              })
              var matchesApplied = false
              for (var si = 0; si < sparkItems.length; si += 1) {
                var spItem = sparkItems[si]
                if (spItem && (rawTrim === String(spItem.prompt || '').trim() || rawTrim === String(spItem.text || '').trim())) {
                  matchesApplied = true
                  break
                }
              }
              var hasUserSeed = rawTrim.length > 0 && !matchesApplied
              var statusText = sparks.loading
                ? (sparks.modelLabel ? t('spark.loadingWithModel', { model: sparks.modelLabel }) : t('spark.loading'))
                : (sparks.source === 'llm' && sparks.modelLabel
                  ? t('spark.sourceLlm', { model: sparks.modelLabel })
                  : t('spark.sourceProcedural'))

              return el('div', { className: 'dca-spark-tray', 'data-spark-tray': 'true' },
                el('div', { className: 'dca-spark-head' },
                  el('div', { className: 'dca-spark-cats', role: 'tablist' },
                    SPARK_CATEGORIES.map(function (cat) {
                      var catOn = (sparks.category || 'random') === cat.id
                      return el('button', {
                        key: cat.id,
                        type: 'button',
                        role: 'tab',
                        'aria-selected': catOn ? 'true' : 'false',
                        'data-spark-cat': cat.id,
                        className: 'dca-spark-cat' + (catOn ? ' dca-spark-cat-on' : ''),
                        disabled: sparks.loading,
                        onClick: function () {
                          if (controller && typeof controller.setSparkCategory === 'function') {
                            controller.setSparkCategory(cat.id)
                          }
                        },
                      }, t(cat.labelKey) || cat.label)
                    })),
                  el('div', { className: 'dca-spark-tools' },
                    hasUserSeed
                      ? el('button', {
                        type: 'button',
                        className: 'dca-btn dca-btn-sm',
                        'data-spark-expand-seed': 'true',
                        disabled: sparks.loading,
                        onClick: function () {
                          if (controller && typeof controller.rollIdeaSparks === 'function') {
                            controller.rollIdeaSparks({ useSeedText: true, autoApplyFirst: false })
                          }
                        },
                      }, el(SvgMiniIcon, { name: 'sparkles', size: 12 }), el('span', { className: 'dca-spark-tool-label' }, t('spark.expandSeed')))
                      : null,
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm' + (state.diceSpinSeq > 0 ? ' dca-dice-spin' : ''),
                      'data-spark-reroll': 'true',
                      disabled: sparks.loading,
                      title: t('spark.reroll'),
                      'aria-label': t('spark.reroll'),
                      onClick: function () {
                        if (controller && typeof controller.rollIdeaSparks === 'function') {
                          controller.rollIdeaSparks({ useSeedText: hasUserSeed, autoApplyFirst: false })
                        }
                      },
                    }, el(SvgMiniIcon, { key: 'reroll-' + state.diceSpinSeq, name: 'dice', size: 12 }), el('span', { className: 'dca-spark-tool-label' }, t('spark.reroll'))),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      'data-spark-close': 'true',
                      title: t('spark.close'),
                      'aria-label': t('spark.close'),
                      onClick: function () {
                        if (controller && typeof controller.closeSparkTray === 'function') {
                          controller.closeSparkTray()
                        }
                      },
                    }, el(SvgMiniIcon, { name: 'close', size: 12 })))),

                el('div', { className: 'dca-spark-status' },
                  el('span', { className: 'dca-spark-source' },
                    el(SvgMiniIcon, { name: sparks.loading ? 'sparkles' : 'compass', size: 11 }),
                    el('span', null, statusText)),
                  !sparks.loading
                    ? el('span', { className: 'dca-spark-hint' },
                      (draft.fieldSources && draft.fieldSources.style === 'user')
                        ? t('spark.applyHintKeepStyle')
                        : t('spark.applyHint'))
                    : null),

                sparks.loading
                  ? el('div', { className: 'dca-spark-grid', 'data-spark-loading': 'true' },
                    [0, 1, 2].map(function (idx) {
                      return el('div', { key: idx, className: 'dca-spark-skel', 'aria-hidden': 'true' },
                        el('div', { className: 'dca-spark-skel-art' }),
                        el('div', { className: 'dca-spark-skel-line dca-spark-skel-lg' }),
                        el('div', { className: 'dca-spark-skel-line dca-spark-skel-md' }),
                        el('div', { className: 'dca-spark-skel-line dca-spark-skel-sm' }))
                    }))
                  : el('div', { className: 'dca-spark-grid', 'data-spark-grid': 'true' },
                    sparkItems.slice(0, 3).map(function (sp, idx) {
                      var vr = sp.visualRef || {}
                      var pal = Array.isArray(vr.palette) ? vr.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#F472B6']
                      var isSelected = sparks.activeSparkId === sp.id
                      return el('button', {
                        key: sp.id || idx,
                        type: 'button',
                        className: 'dca-spark-card' + (isSelected ? ' dca-spark-card-on' : ''),
                        'data-spark-card': sp.id || ('spark-' + idx),
                        'aria-pressed': isSelected ? 'true' : 'false',
                        onClick: function () {
                          setLocalErr('')
                          if (controller && typeof controller.applySparkToDraft === 'function') {
                            controller.applySparkToDraft(sp)
                          }
                        },
                      },
                        el('div', { className: 'dca-spark-art' },
                          el(SparkVisualRefArt, { composition: vr.composition, palette: pal, uid: safeText(sp.id, String(idx)) + '-' + idx }),
                          el('div', { className: 'dca-spark-art-badges' },
                            el('span', { className: 'dca-spark-art-tag' }, safeText(sp.tag, '创意灵感') || '创意灵感'),
                            el('span', { className: 'dca-spark-art-tag' }, safeText(sp.aspectRatio, '16:9') || '16:9')),
                          el('span', { className: 'dca-preview-disclaimer', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                          el('div', { className: 'dca-spark-art-dots' },
                            el('span', { className: 'dca-spark-pal-label' }, t('spark.suggestedPairing')),
                            pal.slice(0, 5).map(function (hex, hi) {
                              var c = safeText(hex, '#38BDF8')
                              return el('span', { key: hi, className: 'dca-spark-dot', style: { background: c }, title: c })
                            }))),
                        el('div', { className: 'dca-spark-body' },
                          el('div', { className: 'dca-spark-title-row' },
                            el('span', { className: 'dca-spark-title' }, safeText(sp.title, '灵感提案') || '灵感提案'),
                            isSelected
                              ? el('span', { className: 'dca-spark-applied' },
                                el(SvgMiniIcon, { name: 'check', size: 10 }),
                                el('span', null, t('spark.applied')))
                              : null),
                          el('div', { className: 'dca-spark-hook' }, safeText(sp.hook, '')),
                          el('div', { className: 'dca-spark-motion' },
                            el(SvgMiniIcon, { name: 'camera', size: 11 }),
                            el('span', null, safeText(vr.motionNote, '弹簧过冲 · 丝滑承接') || '弹簧过冲 · 丝滑承接'))))
                    })))
            })()),

          // 我的画风收藏夹独立专区 + 6 张动态微缩 Vibe Motion 画风灵感卡
          (function () {
            var favState = (state && state.favoriteStyles) || { items: [], expanded: false, editingFavId: '' }
            var favItems = (Array.isArray(favState.items) ? favState.items : []).filter(function (it) {
              return it && typeof it === 'object' && it.snapshot && typeof it.snapshot === 'object'
            })
            var favExpanded = favState.expanded === true
            var editingFavId = safeText(favState.editingFavId, '')
            var visibleFavs = favExpanded ? favItems : favItems.slice(0, 3)

            var vibeState = (state && state.vibeStyles) || emptyVibeStylesState()
            var vibeItems = (Array.isArray(vibeState.items) && vibeState.items.length > 0 ? vibeState.items : STYLE_CARDS.slice(0, 5))
              .filter(function (c) { return c && typeof c === 'object' })
              .slice(0, 5)
            var customCard = STYLE_CARDS[5]
            var hasRawIdea = hasContent(draft.rawInput)
            var vibeSpin = Number(state && state.vibeSpinSeq || 0)
            var lockedSnap = (draft.styleSnapshot && typeof draft.styleSnapshot === 'object' && !Array.isArray(draft.styleSnapshot))
              ? draft.styleSnapshot
              : null
            var isClassicId = STYLE_CARDS.some(function (sc) { return sc.id === draft.styleId })
            var showDnaBar = Boolean(lockedSnap && draft.styleId !== 'custom_dna' && (!isClassicId || vibeState.mode === 'rolled'))
            var lockedFavHit = lockedSnap ? findFavoriteForStyle(favItems, lockedSnap) : null
            var vibeSourceText = vibeState.source === 'llm' && vibeState.modelLabel
              ? t('vibe.sourceLlm', { model: vibeState.modelLabel })
              : (vibeState.source === 'procedural' ? t('vibe.sourceProcedural') : '')

            function commitFavRename(favId) {
              var nextTitle = String(favRenameVal || '').trim()
              if (nextTitle && controller && typeof controller.renameFavoriteStyle === 'function') {
                controller.renameFavoriteStyle(favId, nextTitle)
              } else if (controller && typeof controller.setEditingFavoriteId === 'function') {
                controller.setEditingFavoriteId('')
              }
            }

            return el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
              favItems.length > 0
                ? el('section', { className: 'dca-fav-vault', 'data-fav-vault': 'true' },
                  el('div', { className: 'dca-fav-head' },
                    el('span', { className: 'dca-fav-heading' },
                      el(SvgMiniIcon, { name: 'bookmark-filled', size: 12 }),
                      el('span', null, t('fav.title') + ' (' + favItems.length + ')')),
                    favItems.length > 3
                      ? el('button', {
                        type: 'button',
                        className: 'dca-btn dca-btn-ghost dca-btn-sm',
                        'data-fav-toggle-expand': 'true',
                        onClick: function () {
                          if (controller && typeof controller.toggleFavoriteVaultExpanded === 'function') {
                            controller.toggleFavoriteVaultExpanded()
                          }
                        },
                      },
                        el('span', null, favExpanded ? t('fav.collapse') : (t('fav.expand') + ' (' + favItems.length + ')')),
                        el(SvgMiniIcon, { name: favExpanded ? 'arrow-up' : 'chevron-down', size: 11 }))
                      : null),
                  el('div', { className: 'dca-fav-grid', 'data-fav-grid': 'true' },
                    visibleFavs.map(function (entry, fIdx) {
                      var snap = entry.snapshot
                      var fid = safeText(entry.favId, 'fav-' + fIdx)
                      var pal = Array.isArray(snap.palette) && snap.palette.length >= 2 ? snap.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8']
                      var isActiveFav = Boolean(
                        draft.styleId === snap.id
                        || (lockedSnap && computeStyleFingerprint(lockedSnap) === entry.fingerprint)
                      )
                      var isEditingFav = editingFavId === fid
                      return el('div', {
                        key: fid,
                        className: 'dca-fav-card-wrap' + (isActiveFav ? ' dca-fav-card-wrap-on' : ''),
                        'data-fav-entry': fid,
                      },
                        el('button', {
                          type: 'button',
                          className: 'dca-fav-card',
                          'data-fav-card': fid,
                          'aria-pressed': isActiveFav ? 'true' : 'false',
                          title: t('fav.applyTip') + ' · ' + safeText(snap.title, ''),
                          onClick: function () {
                            if (controller && typeof controller.applyFavoriteStyle === 'function') {
                              controller.applyFavoriteStyle(fid)
                            }
                          },
                        },
                          el('div', { className: 'dca-style-art dca-fav-art' },
                            el(VibeStyleMiniArt, {
                              id: safeText(snap.id, fid),
                              archetype: safeText(snap.motionArchetype, ''),
                              palette: pal,
                              uid: 'fav-' + fid + '-' + fIdx,
                            }),
                            el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                            safeText(snap.motionTag, '') ? el('span', { className: 'dca-vibe-tag' }, safeText(snap.motionTag, '')) : null),
                          el('div', { className: 'dca-style-title' },
                            el('span', { className: 'dca-style-name' }, safeText(snap.title, '收藏画风')),
                            el('span', { className: 'dca-dots' }, pal.slice(1, 5).map(function (hex, hi) {
                              return el('span', { key: hi, className: 'dca-dot', style: { background: safeText(hex, '#38BDF8') } })
                            })))),
                        !isEditingFav
                          ? el('div', { className: 'dca-fav-card-tools' },
                            el('button', {
                              type: 'button',
                              className: 'dca-fav-tool-btn',
                              'data-fav-rename': fid,
                              title: t('fav.rename'),
                              'aria-label': t('fav.rename'),
                              onClick: function () {
                                setFavRenameVal(safeText(snap.title, ''))
                                if (controller && typeof controller.setEditingFavoriteId === 'function') {
                                  controller.setEditingFavoriteId(fid)
                                }
                              },
                            }, el(SvgMiniIcon, { name: 'edit', size: 11 })),
                            el('button', {
                              type: 'button',
                              className: 'dca-fav-tool-btn dca-fav-tool-danger',
                              'data-fav-remove': fid,
                              title: t('fav.remove'),
                              'aria-label': t('fav.remove'),
                              onClick: function () {
                                if (controller && typeof controller.removeFavoriteStyle === 'function') {
                                  controller.removeFavoriteStyle(fid)
                                }
                              },
                            }, el(SvgMiniIcon, { name: 'trash', size: 11 })))
                          : el('div', { className: 'dca-fav-rename-row', 'data-fav-rename-row': fid },
                            el('input', {
                              type: 'text',
                              className: 'dca-fav-rename-input',
                              'data-fav-rename-input': fid,
                              value: favRenameVal,
                              placeholder: t('fav.renamePlaceholder'),
                              onChange: function (e) { setFavRenameVal(e.target.value) },
                              onKeyDown: function (e) {
                                if (!e) return
                                if (e.key === 'Enter') {
                                  if (typeof e.preventDefault === 'function') e.preventDefault()
                                  commitFavRename(fid)
                                } else if (e.key === 'Escape') {
                                  if (controller && typeof controller.setEditingFavoriteId === 'function') {
                                    controller.setEditingFavoriteId('')
                                  }
                                }
                              },
                            }),
                            el('button', {
                              type: 'button',
                              className: 'dca-fav-tool-btn',
                              'data-fav-rename-confirm': fid,
                              title: '确认重命名',
                              'aria-label': '确认重命名',
                              onClick: function () { commitFavRename(fid) },
                            }, el(SvgMiniIcon, { name: 'check', size: 11 })),
                            el('button', {
                              type: 'button',
                              className: 'dca-fav-tool-btn',
                              'data-fav-rename-cancel': fid,
                              title: '取消',
                              'aria-label': '取消',
                              onClick: function () {
                                if (controller && typeof controller.setEditingFavoriteId === 'function') {
                                  controller.setEditingFavoriteId('')
                                }
                              },
                            }, el(SvgMiniIcon, { name: 'close', size: 11 }))))
                    })))
                : null,

              el('div', { className: 'dca-style-bar' },
                el('div', { className: 'dca-style-bar-left' },
                  el('span', { className: 'dca-dock-label', style: { fontSize: '12px', minWidth: 'auto', whiteSpace: 'nowrap' } }, t('launch.styleHeading')),
                  el('div', { className: 'dca-style-cats', role: 'tablist', 'aria-label': t('launch.styleHeading') },
                    VIBE_CATEGORIES.map(function (cat) {
                      var catOn = (vibeState.category || 'all') === cat.id && (vibeState.mode === 'rolled' || cat.id === 'all')
                      return el('button', {
                        key: cat.id,
                        type: 'button',
                        role: 'tab',
                        'aria-selected': catOn ? 'true' : 'false',
                        'data-vibe-cat': cat.id,
                        disabled: vibeState.loading,
                        className: 'dca-style-cat' + (catOn ? ' dca-style-cat-on' : ''),
                        onClick: function () {
                          if (controller && typeof controller.setVibeCategory === 'function') {
                            controller.setVibeCategory(cat.id)
                          }
                        },
                      }, t(cat.labelKey) || cat.label)
                    }))),
                el('div', { className: 'dca-style-bar-tools' },
                  hasRawIdea
                    ? el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-vibe-match-idea': 'true',
                      disabled: vibeState.loading,
                      title: t('vibe.matchIdeaBtn'),
                      'aria-label': t('vibe.matchIdeaBtn'),
                      onClick: function () {
                        if (controller && typeof controller.rollVibeStyles === 'function') {
                          controller.rollVibeStyles({ matchIdea: true })
                        }
                      },
                    }, el(SvgMiniIcon, { name: 'sparkles', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.matchIdeaBtn')))
                    : null,
                  el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-sm' + (vibeSpin > 0 ? ' dca-dice-spin' : ''),
                    'data-roll-vibe-styles': 'true',
                    disabled: vibeState.loading,
                    title: t('vibe.rollBtn'),
                    'aria-label': t('vibe.rollBtn'),
                    onClick: function () {
                      if (controller && typeof controller.rollVibeStyles === 'function') {
                        controller.rollVibeStyles({ matchIdea: false })
                      }
                    },
                  }, el(SvgMiniIcon, { key: 'vibe-dice-' + vibeSpin, name: 'dice', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.rollBtn'))),
                  vibeState.mode === 'rolled'
                    ? el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-ghost dca-btn-sm',
                      'data-reset-classic-styles': 'true',
                      title: t('vibe.resetClassic'),
                      'aria-label': t('vibe.resetClassic'),
                      onClick: function () {
                        if (controller && typeof controller.resetClassicStyles === 'function') {
                          controller.resetClassicStyles()
                        }
                      },
                    }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.resetClassic')))
                    : null)),

              el('div', {
                className: 'dca-style-grid',
                'data-style-grid': 'true',
                'data-vibe-loading': vibeState.loading ? 'true' : 'false',
              },
                vibeState.loading
                  ? [0, 1, 2, 3, 4].map(function (idx) {
                    return el('div', { key: 'vibe-skel-' + idx, className: 'dca-style-skel', 'aria-hidden': 'true' },
                      el('div', { className: 'dca-style-skel-art' }),
                      el('div', { className: 'dca-style-skel-line dca-style-skel-lg' }),
                      el('div', { className: 'dca-style-skel-line dca-style-skel-sm' }))
                  })
                  : vibeItems.map(function (card, idx) {
                    var cid = safeText(card.id, 'vibe-' + idx)
                    var on = draft.styleId === cid
                    var pal = Array.isArray(card.palette) && card.palette.length >= 2 ? card.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8']
                    var motionTag = safeText(card.motionTag, '')
                    var isFav = Boolean(findFavoriteForStyle(favItems, card))
                    return el('div', { key: cid, className: 'dca-style-card-wrap' },
                      el('button', {
                        type: 'button',
                        'data-style-card': cid,
                        'aria-pressed': on ? 'true' : 'false',
                        className: 'dca-style-card' + (on ? ' dca-style-card-on' : ''),
                        onClick: function () {
                          if (controller && typeof controller.selectDraftStyle === 'function') {
                            controller.selectDraftStyle(card)
                          } else {
                            controller.setDraftField('styleId', cid)
                          }
                        },
                      },
                        el('div', { className: 'dca-style-art' },
                          el(VibeStyleMiniArt, {
                            id: cid,
                            archetype: safeText(card.motionArchetype, ''),
                            palette: pal,
                            uid: cid + '-' + idx,
                          }),
                          el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                          motionTag ? el('span', { className: 'dca-vibe-tag' }, motionTag) : null),
                        el('div', { className: 'dca-style-title' },
                          el('span', { className: 'dca-style-name' }, safeText(card.title, '画风')),
                          el('span', { className: 'dca-dots' }, pal.slice(1, 5).map(function (hex, hi) {
                            return el('span', { key: hi, className: 'dca-dot', style: { background: safeText(hex, '#38BDF8') } })
                          }))),
                        el('div', { className: 'dca-style-vibe' }, safeText(card.vibe, ''))),
                      el('button', {
                        type: 'button',
                        className: 'dca-style-fav-btn' + (isFav ? ' dca-style-fav-btn-on' : ''),
                        'data-style-fav-toggle': cid,
                        'aria-pressed': isFav ? 'true' : 'false',
                        title: isFav ? t('fav.unsave') : t('fav.save'),
                        'aria-label': isFav ? t('fav.unsave') : t('fav.save'),
                        onClick: function () {
                          if (controller && typeof controller.toggleFavoriteStyle === 'function') {
                            controller.toggleFavoriteStyle(card)
                          }
                        },
                      }, el(SvgMiniIcon, { name: isFav ? 'bookmark-filled' : 'bookmark', size: 11 })))
                  }),

                // 第 6 格始终固定为「自由随心调」
                (function () {
                  var on = draft.styleId === customCard.id
                  return el('button', {
                    key: customCard.id,
                    type: 'button',
                    'data-style-card': customCard.id,
                    'aria-pressed': on ? 'true' : 'false',
                    className: 'dca-style-card' + (on ? ' dca-style-card-on' : ''),
                    onClick: function () {
                      if (controller && typeof controller.selectDraftStyle === 'function') {
                        controller.selectDraftStyle(customCard)
                      } else {
                        controller.setDraftField('styleId', customCard.id)
                      }
                    },
                  },
                    el('div', { className: 'dca-style-art' },
                      el(VibeStyleMiniArt, { id: customCard.id, palette: customCard.palette, uid: customCard.id }),
                      el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                      customCard.motionTag ? el('span', { className: 'dca-vibe-tag' }, customCard.motionTag) : null),
                    el('div', { className: 'dca-style-title' },
                      el('span', { className: 'dca-style-name' }, customCard.title),
                      el('span', { className: 'dca-dots' }, customCard.palette.slice(1, 5).map(function (hex, idx) {
                        return el('span', { key: idx, className: 'dca-dot', style: { background: hex } })
                      }))),
                    el('div', { className: 'dca-style-vibe' }, customCard.vibe))
                })()),

              vibeState.loading
                ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'loading' },
                  el(SvgMiniIcon, { name: 'sparkles', size: 11 }),
                  el('span', null, vibeState.modelLabel ? t('vibe.loadingWithModel', { model: vibeState.modelLabel }) : t('vibe.loading')))
                : (showDnaBar
                  ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'active' },
                    el(SvgMiniIcon, { name: 'check', size: 11 }),
                    el('span', { className: 'dca-vibe-dna-title' }, t('vibe.selectedDna') + ' · ' + safeText(lockedSnap.title, '')),
                    lockedSnap.motionTag ? el('span', { className: 'dca-vibe-dna-chip' }, safeText(lockedSnap.motionTag, '')) : null,
                    lockedSnap.motionPhysicsHint ? el('span', { className: 'dca-vibe-dna-desc' }, safeText(lockedSnap.motionPhysicsHint, '')) : null,
                    vibeSourceText ? el('span', { className: 'dca-vibe-dna-src' }, vibeSourceText) : null,
                    el('button', {
                      type: 'button',
                      className: 'dca-dna-fav-btn' + (lockedFavHit ? ' dca-dna-fav-btn-on' : ''),
                      'data-dna-fav-toggle': 'true',
                      'aria-pressed': lockedFavHit ? 'true' : 'false',
                      title: lockedFavHit ? t('fav.unsave') : t('fav.save'),
                      onClick: function () {
                        if (controller && typeof controller.toggleFavoriteStyle === 'function') {
                          controller.toggleFavoriteStyle(lockedSnap)
                        }
                      },
                    },
                      el(SvgMiniIcon, { name: lockedFavHit ? 'bookmark-filled' : 'bookmark', size: 11 }),
                      el('span', { className: 'dca-vibe-tool-label' }, lockedFavHit ? t('fav.saved') : t('fav.save'))))
                  : (vibeSourceText && vibeState.mode === 'rolled'
                    ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'source' },
                      el(SvgMiniIcon, { name: 'compass', size: 11 }),
                      el('span', { className: 'dca-vibe-dna-src' }, vibeSourceText))
                    : null)),

              draft.styleId === 'custom_dna'
                ? el('div', { className: 'dca-custom-row', 'data-custom-dna-row': 'true' },
                  el('input', {
                    className: 'dca-input',
                    value: draft.customTone || '',
                    placeholder: t('launch.customTonePlaceholder'),
                    onChange: function (e) { controller.setDraftField('customTone', e.target.value) },
                  }),
                  el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600 } },
                    t('launch.customColorLabel'),
                    el('input', {
                      type: 'color',
                      value: draft.customColor || '#60A5FA',
                      style: { width: '28px', height: '24px', border: 'none', background: 'transparent', cursor: 'pointer' },
                      onChange: function (e) { controller.setDraftField('customColor', e.target.value) },
                    })),
                  el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-sm',
                    'data-save-custom-fav': 'true',
                    onClick: function () {
                      if (controller && typeof controller.saveCustomDnaAsFavorite === 'function') {
                        controller.saveCustomDnaAsFavorite()
                      }
                    },
                  }, el(SvgMiniIcon, { name: 'bookmark', size: 12 }), el('span', null, t('fav.saveCustom'))),
                  el('span', { style: { width: '100%', fontSize: '11.5px', color: 'var(--dca-muted)' } }, t('launch.customRefHint')))
                : null)
          })(),

          localErr ? el('div', { className: 'dca-err', role: 'alert' }, localErr) : null,

          // 零压迫底部发射栏
          el('div', { className: 'dca-launch-dock' },
            el('div', { className: 'dca-dock-rows' },
              el('div', { className: 'dca-dock-row' },
                el('span', { className: 'dca-dock-label' }, t('launch.durationFeel')),
                DURATION_FEEL_PRESETS.map(function (df) {
                  var on = draft.durationFeel === df.id
                  return el('button', {
                    key: df.id,
                    type: 'button',
                    className: 'dca-pill' + (on ? ' dca-pill-on' : ''),
                    onClick: function () { controller.setDraftField('durationFeel', df.id) },
                  }, df.label)
                })),
              (function () {
                var curDurSec = Number(durationFeelById(draft.durationFeel).seconds || 0)
                var seedMinSec = Number(draft.sampleRef && draft.sampleRef.minSeconds || 0)
                if (draft.durationFeel === 'natural' || curDurSec <= 0 || seedMinSec <= curDurSec) return null
                return el('div', { className: 'dca-duration-tip', 'data-duration-mismatch-tip': 'true', role: 'note' },
                  el(SvgMiniIcon, { name: 'compass', size: 12 }),
                  el('span', null, t('launch.durationMismatchTip', { min: seedMinSec, cur: curDurSec })))
              })(),
              el('div', { className: 'dca-dock-row' },
                el('span', { className: 'dca-dock-label' }, t('launch.aspectLabel')),
                ASPECT_PRESETS.map(function (ap) {
                  var on = draft.aspectRatio === ap.id
                  return el('button', {
                    key: ap.id,
                    type: 'button',
                    className: 'dca-pill' + (on ? ' dca-pill-on' : ''),
                    onClick: function () { controller.setDraftField('aspectRatio', ap.id) },
                  }, ap.label)
                }),
                el('span', { style: { width: '12px' } }),
                el('span', { className: 'dca-dock-label' }, t('launch.advanceLabel')),
                el('button', {
                  type: 'button',
                  'data-advance-pill': 'step_by_step',
                  className: 'dca-pill' + (draft.advanceMode === 'step_by_step' ? ' dca-pill-on' : ''),
                  onClick: function () { controller.setDraftField('advanceMode', 'step_by_step') },
                }, el(SvgMiniIcon, { name: 'compass', size: 12 }), el('span', null, t('launch.stepByStep'))),
                el('button', {
                  type: 'button',
                  'data-advance-pill': 'direct',
                  className: 'dca-pill' + (draft.advanceMode === 'direct' ? ' dca-pill-on' : ''),
                  onClick: function () { controller.setDraftField('advanceMode', 'direct') },
                }, el(SvgMiniIcon, { name: 'rocket', size: 12 }), el('span', null, t('launch.directMode'))))),

            prefsOpen
              ? el('div', { className: 'dca-prefs-pop' },
                el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                  t('launch.prefsFps'),
                  el('select', {
                    value: String(draft.fps || 60),
                    onChange: function (e) { controller.setDraftField('fps', Number(e.target.value)) },
                    style: { borderRadius: '6px', border: '1px solid var(--dca-border)', background: 'var(--dca-surface)', color: 'inherit', padding: '2px 6px' },
                  },
                    el('option', { value: '60' }, '60fps 丝滑'),
                    el('option', { value: '30' }, '30fps 轻快'))),
                el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' } },
                  el('input', {
                    type: 'checkbox',
                    checked: draft.soundEnabled !== false,
                    onChange: function (e) { controller.setDraftField('soundEnabled', e.target.checked) },
                  }),
                  t('launch.prefsSound')),
                el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' } },
                  el('input', {
                    type: 'checkbox',
                    checked: draft.ragEnabled !== false,
                    onChange: function (e) { controller.setDraftField('ragEnabled', e.target.checked) },
                  }),
                  t('launch.prefsRag')))
              : null,

            el('div', { className: 'dca-dock-foot' },
              el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                wsItems.length > 0
                  ? el('label', { className: 'dca-pill', style: { gap: '5px' } },
                    el(SvgMiniIcon, { name: 'folder', size: 12 }),
                    el('span', null, t('launch.saveTo') + '：'),
                    el('select', {
                      value: selectedWs ? selectedWs.workspaceId : '',
                      onChange: function (e) { controller.setDraftField('workspaceId', e.target.value) },
                      style: { border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: 700, outline: 'none', cursor: 'pointer' },
                    }, wsItems.map(function (ws) {
                      return el('option', { key: ws.workspaceId, value: ws.workspaceId }, workspaceOptionLabel(ws))
                    })))
                  : el('span', { style: { fontSize: '12px', color: 'var(--dca-muted)' } }, t('launch.noWs')),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-ghost dca-btn-sm',
                  title: t('launch.prefs'),
                  'aria-label': t('launch.prefs'),
                  onClick: function () { setPrefsOpen(!prefsOpen) },
                }, el(SvgMiniIcon, { name: 'sliders', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.prefs')))),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-primary',
                'data-launch-start': 'true',
                disabled: starting || wsItems.length === 0,
                onClick: handleStart,
              },
                el(SvgMiniIcon, { name: 'clapper', size: 14 }),
                el('span', null, starting ? t('launch.starting') : t('launch.startBtn')),
                !starting ? el(SvgMiniIcon, { name: 'arrow-right', size: 14 }) : null)))))
    }

    // --- module: src/client/views/live-timeline-bar.js ---
    // ==========================================================================
    // views/live-timeline-bar.js · 零抖动恒定高度（36px）静谧片场状态细条
    // --------------------------------------------------------------------------
    // 严格约束：
    //   - 高度恒定 36px，flex-wrap: nowrap，overflow: hidden，严禁任何换行或高度跳变
    //   - 严禁渲染流式思考文本（thought.text）与半截源代码窗（.dca-code-glass）
    //   - 只安静呈现当前所处阶段短语与固定宽度状态徽章
    // ==========================================================================

    function resolveQuietPhaseLabel(t, proj, tl) {
      if (proj && proj.status === 'running') {
        var phase = (tl && tl.phase) || proj.activeStep || 'outline'
        if (proj.stageReady || phase === 'polish') return t('live.phasePolish')
        if (phase === 'outline') return t('live.phaseOutline')
        if (phase === 'script') return t('live.phaseScript')
        return t('live.phaseStage')
      }
      if (proj && proj.exportJob && proj.exportJob.status === 'running') {
        return t('live.autoExporting', { pct: Number(proj.exportJob.percent || 0) })
      }
      if (proj && proj.finalVideo) return t('live.idleMp4Ready')
      return t('live.idle')
    }

    function LiveTimelineBar(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state
      var proj = props.project
      var tl = state.liveTimeline || {}
      var visual = tl.visualInspectionEvents || {}
      var isRunning = proj.status === 'running'
      var isExporting = Boolean(proj.exportJob && proj.exportJob.status === 'running')
      var isActive = isRunning || isExporting
      var framesCount = Array.isArray(proj.frames) ? proj.frames.length : 0
      var statusLabel = resolveQuietPhaseLabel(t, proj, tl)

      return el('div', {
        className: 'dca-pulse-bar',
        'data-live-pulse': isActive ? 'active' : 'idle',
      },
        el('div', { className: 'dca-pulse-row' },
          el('span', { className: isActive ? 'dca-live-dot' : 'dca-idle-dot', 'aria-hidden': 'true' }),
          el('span', {
            className: 'dca-pulse-status' + (isActive ? '' : ' dca-pulse-muted'),
            'data-live-phase': isRunning ? (tl.phase || proj.activeStep || 'running') : (isExporting ? 'exporting' : 'idle'),
            title: statusLabel,
          }, statusLabel),

          el('div', { className: 'dca-pulse-meta' },
            (proj.modelSelection && (proj.modelSelection.modelName || proj.modelSelection.model))
              ? el('span', {
                className: 'dca-pulse-chip',
                'data-active-model-chip': 'true',
                title: (proj.modelSelection.providerName ? (proj.modelSelection.providerName + ' / ') : '')
                  + (proj.modelSelection.modelName || proj.modelSelection.model)
                  + (proj.modelSelection.reasoningEffort ? (' · ' + proj.modelSelection.reasoningEffort) : ''),
              },
                el(SvgMiniIcon, { name: 'cpu', size: 12 }),
                el('span', { className: 'dca-chip-label' }, proj.modelSelection.modelName || proj.modelSelection.model))
              : null,
            isRunning && visual.active
              ? el('span', {
                className: 'dca-pulse-chip dca-pulse-chip-brand',
                'data-live-visual': 'true',
                title: t('live.inspecting') + (visual.latestLabel ? ('：' + visual.latestLabel) : ''),
              },
                el(SvgMiniIcon, { name: 'action-eye', size: 12 }),
                el('span', { className: 'dca-chip-label' }, t('live.inspecting') + (visual.latestLabel ? ('：' + visual.latestLabel) : '')))
              : null,
            proj.stageReady
              ? el('span', { className: 'dca-pulse-chip', title: '放映厅已就绪' },
                el(SvgMiniIcon, { name: 'clapper', size: 12 }),
                el('span', { className: 'dca-chip-label' }, '放映厅已就绪'))
              : null,
            framesCount > 0
              ? el('span', { className: 'dca-pulse-chip', title: '已显影 ' + framesCount + ' 帧' },
                el(SvgMiniIcon, { name: 'filmstrip', size: 12 }),
                el('span', { className: 'dca-chip-label' }, '已显影 '),
                el('span', null, String(framesCount)),
                el('span', { className: 'dca-chip-label' }, ' 帧'))
              : null)))
    }

    // --- module: src/client/views/outline-deck.js ---
    // ==========================================================================
    // views/outline-deck.js · 理大纲 —— 故事画报阅览卡（Read-First）+ 按需编辑态
    // ==========================================================================

    function renderWeightMeter(weight) {
      var el = React.createElement
      var w = Number(weight)
      if (!isFinite(w) || w <= 0) w = 1
      var lit = Math.max(1, Math.min(4, Math.round(w * 1.6)))
      var heights = [5, 7, 10, 12]
      return el('span', { className: 'dca-weight-meter', title: '节奏比重 ' + w + 'x' },
        el('span', { className: 'dca-weight-bars', 'aria-hidden': 'true' },
          heights.map(function (h, i) {
            return el('span', {
              key: i,
              className: 'dca-weight-bar' + (i < lit ? ' dca-weight-bar-on' : ''),
              style: { height: h + 'px' },
            })
          })),
        el('span', null, '节奏 ' + w + 'x'))
    }

    function OutlineDeckView(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state || {}
      var proj = props.project
      var controller = props.controller

      var _editSoul = React.useState(false)
      var editingSoul = _editSoul[0]
      var setEditingSoul = _editSoul[1]

      var _editCh = React.useState(-1)
      var editingChapterIdx = _editCh[0]
      var setEditingChapterIdx = _editCh[1]

      var rawOutline = (proj.outline && typeof proj.outline === 'object')
        ? sanitizeOutlineObj(proj.outline, proj.styleId)
        : null
      var chapters = (rawOutline && Array.isArray(rawOutline.chapters))
        ? rawOutline.chapters.filter(function (c) { return c && typeof c === 'object' && !Array.isArray(c) })
        : []
      var safeOutlineTitle = rawOutline ? safeText(rawOutline.title, '') : ''
      var safeOutlineHook = rawOutline ? safeText(rawOutline.hook, '') : ''
      var safeOutlineCorePoint = rawOutline ? safeText(rawOutline.corePoint, '') : ''
      var safeOutlinePeakMoment = rawOutline ? safeText(rawOutline.peakMoment, '') : ''
      var safeOutlineMotif = rawOutline ? safeText(rawOutline.visualMotif, '') : ''
      var safeAltAngles = (rawOutline && Array.isArray(rawOutline.altAngles)) ? rawOutline.altAngles : []
      var safePalette = (rawOutline && Array.isArray(rawOutline.palette))
        ? rawOutline.palette.filter(function (hex) { return typeof hex === 'string' && hex.trim() })
        : styleCardById(proj.styleId).palette
      if (safePalette.length === 0) safePalette = styleCardById(proj.styleId).palette
      var hasOutline = Boolean(rawOutline && (chapters.length > 0 || hasContent(safeOutlineHook) || hasContent(safeOutlineMotif)))

      var outline = rawOutline ? Object.assign({}, rawOutline, {
        title: safeOutlineTitle,
        hook: safeOutlineHook,
        corePoint: safeOutlineCorePoint,
        peakMoment: safeOutlinePeakMoment,
        visualMotif: safeOutlineMotif,
        palette: safePalette,
        altAngles: safeAltAngles,
        chapters: chapters,
      }) : {
        title: safeText(proj.title, '未命名灵感短片') || '未命名灵感短片',
        hook: '',
        corePoint: '',
        peakMoment: '',
        visualMotif: '',
        palette: styleCardById(proj.styleId).palette,
        altAngles: [],
        chapters: [],
      }

      function updateOutline(patch) {
        var next = Object.assign({}, outline, patch)
        controller.saveStoryKind('outline', next)
      }

      function updateChapter(idx, patch) {
        var nextCh = chapters.slice()
        nextCh[idx] = Object.assign({}, nextCh[idx], patch)
        updateOutline({ chapters: nextCh })
      }

      function setClimaxChapter(targetIdx) {
        var nextCh = chapters.map(function (ch, i) {
          if (i === targetIdx) {
            return Object.assign({}, ch, {
              isClimax: true,
              role: hasContent(ch.role) ? safeText(ch.role, '').trim() : '全片名场面',
            })
          }
          var prevRole = safeText(ch.role, '').trim()
          return Object.assign({}, ch, {
            isClimax: false,
            role: prevRole === '全片名场面' ? '' : prevRole,
          })
        })
        updateOutline({ chapters: nextCh })
      }

      function moveChapter(idx, dir) {
        var target = idx + dir
        if (target < 0 || target >= chapters.length) return
        var nextCh = chapters.slice()
        var tmp = nextCh[idx]
        nextCh[idx] = nextCh[target]
        nextCh[target] = tmp
        if (editingChapterIdx === idx) setEditingChapterIdx(target)
        else if (editingChapterIdx === target) setEditingChapterIdx(idx)
        updateOutline({ chapters: nextCh })
      }

      function removeChapter(idx) {
        if (chapters.length <= 1) return
        var nextCh = chapters.filter(function (_, i) { return i !== idx })
        if (editingChapterIdx === idx) setEditingChapterIdx(-1)
        else if (editingChapterIdx > idx) setEditingChapterIdx(editingChapterIdx - 1)
        updateOutline({ chapters: nextCh })
      }

      function addChapter() {
        var nextIdx = chapters.length
        var nextCh = chapters.concat([{
          id: 'ch-' + (nextIdx + 1),
          title: '第 ' + (nextIdx + 1) + ' 章',
          mood: '推进',
          role: '',
          isClimax: false,
          summary: '描述这一章会发生什么精彩的画面转变…',
          weight: 1,
        }])
        updateOutline({ chapters: nextCh })
        setEditingChapterIdx(nextIdx)
      }

      // 生成等待态 / 空数据态：水平+垂直居中视觉聚焦（max-width: 620px），绝不渲染空毛坯表单！
      if (!hasOutline) {
        return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
          el('div', { className: 'dca-center-stage', 'data-step-view': 'outline', 'data-outline-state': proj.status === 'running' ? 'generating' : 'empty' },
            el('div', { className: 'dca-center-box' },
              proj.status === 'running'
                ? el(LatentCanvasTransition, {
                  variant: 'card',
                  project: proj,
                  liveTimeline: state.liveTimeline,
                  taskTree: state.taskTree,
                  label: t('outline.generatingTitle'),
                  subtitle: t('outline.generatingSub'),
                })
                : el('div', { className: 'dca-empty-guide', 'data-outline-empty': 'true' },
                  el('div', { className: 'dca-empty-icon' }, el(SvgMiniIcon, { name: 'list-tree', size: 20 })),
                  el('strong', { style: { fontSize: '15px' } }, t('outline.emptyTitle')),
                  el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', maxWidth: '380px', lineHeight: 1.6 } }, t('outline.emptySub')),
                  el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' } },
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-primary dca-btn-sm',
                      'data-generate-outline-btn': 'true',
                      onClick: function () { controller.rerollOutline() },
                    }, el(SvgMiniIcon, { name: 'sparkles', size: 13 }), el('span', null, t('outline.generateNow'))),
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-add-chapter': 'true',
                      onClick: addChapter,
                    }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('outline.addChapter'))))))),

          el('div', { className: 'dca-action-bar' },
            el('div', { className: 'dca-action-bar-inner' },
              el('button', {
                type: 'button',
                className: 'dca-btn',
                disabled: proj.status === 'running',
                onClick: function () { controller.rerollOutline() },
              }, el(SvgMiniIcon, { name: 'dice', size: 14 }), el('span', null, t('outline.rerollAll'))),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-primary',
                'data-advance-to-script': 'true',
                disabled: true,
              }, el(SvgMiniIcon, { name: 'check', size: 14 }), el('span', null, t('outline.nextBtn')), el(SvgMiniIcon, { name: 'arrow-right', size: 14 })))))
      }

      return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
        el('div', { className: 'dca-scroll-stage dca-denoise-reveal', 'data-step-view': 'outline', 'data-outline-state': 'ready' },
          el('div', { className: 'dca-reading-col' },
          // 顶部：故事总纲画报卡（默认完整阅读态，点击编辑切换多行编辑态）
          el('section', { className: 'dca-editorial-hero', 'data-outline-hero': editingSoul ? 'editing' : 'preview' },
            el('div', { className: 'dca-hero-top' },
              el('div', { className: 'dca-hero-title-wrap' },
                el('div', { className: 'dca-hero-kicker' },
                  el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                  el('span', null, t('outline.soulTitle'))),
                !editingSoul
                  ? el('h2', { className: 'dca-hero-title', 'data-outline-title-preview': 'true' }, safeText(outline.title, '') || safeText(proj.title, '未命名灵感短片'))
                  : null),
              el('div', { className: 'dca-hero-actions' },
                el('div', { className: 'dca-dots', 'aria-label': t('outline.paletteLabel') },
                  (Array.isArray(outline.palette) ? outline.palette : []).map(function (hex, idx) {
                    var c = safeText(hex, '')
                    return el('span', { key: idx, className: 'dca-swatch', title: c, style: { background: c } })
                  })),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm' + (editingSoul ? ' dca-btn-primary' : ''),
                  'data-edit-soul': editingSoul ? 'done' : 'open',
                  onClick: function () { setEditingSoul(!editingSoul) },
                },
                  el(SvgMiniIcon, { name: editingSoul ? 'check' : 'edit', size: 12 }),
                  el('span', null, editingSoul ? t('outline.doneEdit') : t('outline.editSoul'))))),

            !editingSoul
              ? el(React.Fragment, null,
                hasContent(outline.hook)
                  ? el('blockquote', { className: 'dca-hook-quote', 'data-outline-hook-preview': 'true' }, safeText(outline.hook, ''))
                  : null,
                (hasContent(outline.corePoint) || hasContent(outline.peakMoment))
                  ? el('div', { className: 'dca-focal-duo' },
                    hasContent(outline.corePoint)
                      ? el('div', { className: 'dca-focal-cell' },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'target', size: 13 }),
                          el('span', null, t('outline.corePointLabel'))),
                        el('p', { className: 'dca-prose-sm', 'data-outline-core-point-preview': 'true' }, safeText(outline.corePoint, '')))
                      : null,
                    hasContent(outline.peakMoment)
                      ? el('div', { className: 'dca-focal-cell dca-focal-cell-peak' },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                          el('span', null, t('outline.peakMomentLabel'))),
                        el('p', { className: 'dca-prose-sm', 'data-outline-peak-moment-preview': 'true' }, safeText(outline.peakMoment, '')))
                      : null)
                  : null,
                hasContent(outline.visualMotif)
                  ? el('div', { className: 'dca-motif-band' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                      el('span', null, t('outline.motifLabel'))),
                    el('p', { className: 'dca-prose', 'data-outline-motif-preview': 'true' }, safeText(outline.visualMotif, '')))
                  : null,
                safeAltAngles.length > 0
                  ? el('div', { className: 'dca-alt-angles', 'data-alt-angles-bar': 'true' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'compass', size: 13 }),
                      el('span', null, t('outline.altAnglesLabel'))),
                    el('div', { className: 'dca-alt-angles-row' },
                      safeAltAngles.map(function (ang, idx) {
                        return el('button', {
                          key: ang.id || ('ang-' + idx),
                          type: 'button',
                          className: 'dca-angle-pill',
                          'data-alt-angle-btn': String(idx),
                          disabled: proj.status === 'running',
                          onClick: function () { return controller.switchOutlineAngle(ang) },
                        },
                          el('span', { className: 'dca-angle-label' }, safeText(ang.label, '')),
                          hasContent(ang.angle) && ang.angle !== ang.label
                            ? el('span', { className: 'dca-angle-desc' }, safeText(ang.angle, ''))
                            : null)
                      })))
                  : null)
              : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                el('label', { className: 'dca-field-label' },
                  t('outline.titleLabel'),
                  el('input', {
                    className: 'dca-input',
                    'data-outline-title': 'true',
                    value: outline.title || '',
                    onChange: function (e) { updateOutline({ title: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  t('outline.hookLabel'),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 2,
                    'data-outline-hook-input': 'true',
                    value: outline.hook || '',
                    onChange: function (e) { updateOutline({ hook: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  t('outline.corePointLabel'),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 2,
                    'data-outline-core-point-input': 'true',
                    placeholder: t('outline.corePointPlaceholder'),
                    value: outline.corePoint || '',
                    onChange: function (e) { updateOutline({ corePoint: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  t('outline.peakMomentLabel'),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 2,
                    'data-outline-peak-moment-input': 'true',
                    placeholder: t('outline.peakMomentPlaceholder'),
                    value: outline.peakMoment || '',
                    onChange: function (e) { updateOutline({ peakMoment: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  t('outline.motifLabel'),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 3,
                    'data-outline-motif-input': 'true',
                    value: outline.visualMotif || '',
                    onChange: function (e) { updateOutline({ visualMotif: e.target.value }) },
                  })))),

          // 下方：章节故事卡片流（默认舒展阅读态）
          el('div', { className: 'dca-chapter-flow' },
            chapters.map(function (ch, idx) {
              var isEditing = editingChapterIdx === idx
              var isClimax = ch.isClimax === true
              var safeRole = safeText(ch.role, '')
              return el('article', {
                key: ch.id || idx,
                className: 'dca-card' + (isClimax ? ' dca-card-climax' : ''),
                'data-outline-card': String(idx),
                'data-card-mode': isEditing ? 'editing' : 'preview',
                'data-chapter-climax': isClimax ? 'true' : 'false',
              },
                el('div', { className: 'dca-card-head' },
                  el('span', { className: 'dca-badge' }, String(idx + 1).padStart(2, '0')),
                  !isEditing
                    ? el('h3', { className: 'dca-card-title', 'data-chapter-title-preview': String(idx) }, safeText(ch.title, '') || ('第 ' + (idx + 1) + ' 章'))
                    : el('input', {
                      className: 'dca-input',
                      'data-chapter-title-input': String(idx),
                      style: { fontWeight: 700, padding: '4px 8px' },
                      value: safeText(ch.title, ''),
                      onChange: function (e) { updateChapter(idx, { title: e.target.value }) },
                    }),
                  el('div', { className: 'dca-card-tools' },
                    !isEditing
                      ? el(React.Fragment, null,
                        !isClimax
                          ? el('button', {
                            type: 'button',
                            className: 'dca-icon-btn',
                            title: t('outline.setClimax'),
                            'data-set-climax-chapter': String(idx),
                            onClick: function () { setClimaxChapter(idx) },
                          }, el(SvgMiniIcon, { name: 'star', size: 13 }))
                          : null,
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: '上移',
                          disabled: idx === 0,
                          onClick: function () { moveChapter(idx, -1) },
                        }, el(SvgMiniIcon, { name: 'arrow-up', size: 13 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: '下移',
                          disabled: idx === chapters.length - 1,
                          onClick: function () { moveChapter(idx, 1) },
                        }, el(SvgMiniIcon, { name: 'arrow-down', size: 13 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: t('outline.rerollChapter'),
                          onClick: function () { controller.rerollOutline(idx) },
                        }, el(SvgMiniIcon, { name: 'sparkles', size: 13 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: t('outline.editChapter'),
                          'data-edit-chapter': String(idx),
                          onClick: function () { setEditingChapterIdx(idx) },
                        }, el(SvgMiniIcon, { name: 'edit', size: 13 })),
                        chapters.length > 1
                          ? el('button', {
                            type: 'button',
                            className: 'dca-icon-btn dca-icon-btn-danger',
                            title: '删除本章',
                            onClick: function () { removeChapter(idx) },
                          }, el(SvgMiniIcon, { name: 'trash', size: 13 }))
                          : null)
                      : el('button', {
                        type: 'button',
                        className: 'dca-btn dca-btn-primary dca-btn-sm',
                        'data-done-chapter': String(idx),
                        onClick: function () { setEditingChapterIdx(-1) },
                      }, el(SvgMiniIcon, { name: 'check', size: 12 }), el('span', null, t('outline.doneEdit'))))),

                !isEditing
                  ? el(React.Fragment, null,
                    el('div', { className: 'dca-card-tags' },
                      isClimax
                        ? el('span', { className: 'dca-climax-badge', 'data-chapter-climax-badge': String(idx) },
                          el(SvgMiniIcon, { name: 'star', size: 11 }),
                          el('span', null, t('outline.climaxBadge')))
                        : null,
                      hasContent(safeRole) && !(isClimax && safeRole === '全片名场面')
                        ? el('span', { className: 'dca-role-pill' }, safeRole)
                        : null,
                      hasContent(ch.mood) ? el('span', { className: 'dca-mood-pill' }, safeText(ch.mood, '')) : null,
                      renderWeightMeter(ch.weight)),
                    el('p', { className: 'dca-prose-sm', 'data-chapter-summary-preview': String(idx) }, safeText(ch.summary, '')))
                  : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                    el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                      el('input', {
                        className: 'dca-input',
                        'data-chapter-role-input': String(idx),
                        style: { maxWidth: '132px', fontSize: '12px', padding: '4px 8px' },
                        value: safeRole,
                        placeholder: t('outline.rolePlaceholder'),
                        onChange: function (e) { updateChapter(idx, { role: e.target.value }) },
                      }),
                      el('input', {
                        className: 'dca-input',
                        style: { maxWidth: '110px', fontSize: '12px', padding: '4px 8px' },
                        value: safeText(ch.mood, ''),
                        placeholder: '情绪词',
                        onChange: function (e) { updateChapter(idx, { mood: e.target.value }) },
                      }),
                      el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: 'var(--dca-muted)' } },
                        '节奏比重',
                        el('input', {
                          className: 'dca-input',
                          type: 'number',
                          step: '0.5',
                          min: '0.5',
                          max: '4',
                          style: { maxWidth: '64px', textAlign: 'center', padding: '4px 6px' },
                          value: String(ch.weight || 1),
                          onChange: function (e) { updateChapter(idx, { weight: Number(e.target.value) || 1 }) },
                        })),
                      isClimax
                        ? el('span', { className: 'dca-climax-badge' },
                          el(SvgMiniIcon, { name: 'star', size: 11 }),
                          el('span', null, t('outline.climaxBadge')))
                        : el('button', {
                          type: 'button',
                          className: 'dca-btn dca-btn-sm',
                          'data-edit-set-climax-chapter': String(idx),
                          onClick: function () { setClimaxChapter(idx) },
                        }, el(SvgMiniIcon, { name: 'star', size: 11 }), el('span', null, t('outline.setClimax')))),
                    el('textarea', {
                      className: 'dca-card-area',
                      rows: 4,
                      'data-chapter-summary-input': String(idx),
                      value: ch.summary || '',
                      onChange: function (e) { updateChapter(idx, { summary: e.target.value }) },
                    })))
            })),

          el('div', null,
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-add-chapter': 'true',
              onClick: addChapter,
            }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('outline.addChapter')))))),

        el('div', { className: 'dca-action-bar' },
          el('div', { className: 'dca-action-bar-inner' },
            el('button', {
              type: 'button',
              className: 'dca-btn',
              onClick: function () { controller.rerollOutline() },
            }, el(SvgMiniIcon, { name: 'dice', size: 14 }), el('span', null, t('outline.rerollAll'))),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-primary',
              'data-advance-to-script': 'true',
              disabled: proj.status === 'running' && chapters.length === 0,
              onClick: function () { controller.advanceOutlineToScript(outline) },
            }, el(SvgMiniIcon, { name: 'check', size: 14 }), el('span', null, t('outline.nextBtn')), el(SvgMiniIcon, { name: 'arrow-right', size: 14 })))))
    }

    // --- module: src/client/views/script-board.js ---
    // ==========================================================================
    // views/script-board.js · 磨脚本 —— 电影分幕故事板画报阅览态 + 按需编辑态
    // ==========================================================================

    function ScriptBoardView(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state || {}
      var proj = props.project
      var controller = props.controller

      var _editWorld = React.useState(false)
      var editingWorld = _editWorld[0]
      var setEditingWorld = _editWorld[1]

      var _editScene = React.useState(-1)
      var editingSceneIdx = _editScene[0]
      var setEditingSceneIdx = _editScene[1]

      var rawScript = (proj.script && typeof proj.script === 'object')
        ? sanitizeScriptObj(proj.script, proj.styleId, proj)
        : null
      var scenes = (rawScript && Array.isArray(rawScript.scenes))
        ? rawScript.scenes.filter(function (sc) { return sc && typeof sc === 'object' && !Array.isArray(sc) })
        : []
      var hasScript = Boolean(rawScript && scenes.length > 0)

      var fallbackOutlineCore = (proj.outline && typeof proj.outline === 'object') ? safeText(proj.outline.corePoint, '').trim() : ''
      var effectiveCorePoint = (rawScript && hasContent(rawScript.corePoint)) ? safeText(rawScript.corePoint, '').trim() : fallbackOutlineCore
      var captionedCount = scenes.reduce(function (acc, s) {
        return acc + (safeText(s && s.onScreenText, '').trim().length > 0 ? 1 : 0)
      }, 0)
      var showCaptionDensityTip = scenes.length >= 4 && captionedCount === scenes.length

      var script = rawScript ? Object.assign({}, rawScript, {
        title: safeText(rawScript.title, ''),
        corePoint: effectiveCorePoint,
        visualWorld: safeText(rawScript.visualWorld, ''),
        soundscape: safeText(rawScript.soundscape, ''),
        scenes: scenes,
      }) : {
        title: safeText(proj.title, '未命名灵感短片') || '未命名灵感短片',
        corePoint: fallbackOutlineCore,
        totalDuration: 0,
        durationMode: 'natural',
        styleId: proj.styleId,
        visualWorld: styleCardById(proj.styleId).visualWorldHint,
        soundscape: styleCardById(proj.styleId).soundHint,
        scenes: [],
      }
      var totalSeconds = Number(scenes.reduce(function (sum, s) {
        var sec = Number(s && s.estSeconds)
        return sum + (isFinite(sec) && sec > 0 ? sec : 0)
      }, 0).toFixed(1))

      function updateScript(patch) {
        var nextScenes = (patch.scenes || scenes).filter(function (sc) { return sc && typeof sc === 'object' })
        var nextTotal = Number(nextScenes.reduce(function (sum, s) {
          var sec = Number(s && s.estSeconds)
          return sum + (isFinite(sec) && sec > 0 ? sec : 0)
        }, 0).toFixed(1))
        controller.saveStoryKind('script', Object.assign({}, script, patch, { scenes: nextScenes, totalDuration: nextTotal }))
      }

      function updateScene(idx, patch) {
        var next = scenes.slice()
        next[idx] = Object.assign({}, next[idx], patch)
        updateScript({ scenes: next })
      }

      function setClimaxScene(targetIdx) {
        var next = scenes.map(function (sc, i) {
          return Object.assign({}, sc, { isClimax: i === targetIdx })
        })
        updateScript({ scenes: next })
      }

      function moveScene(idx, dir) {
        var target = idx + dir
        if (target < 0 || target >= scenes.length) return
        var next = scenes.slice()
        var tmp = next[idx]
        next[idx] = next[target]
        next[target] = tmp
        if (editingSceneIdx === idx) setEditingSceneIdx(target)
        else if (editingSceneIdx === target) setEditingSceneIdx(idx)
        updateScript({ scenes: next })
      }

      function removeScene(idx) {
        if (scenes.length <= 1) return
        if (editingSceneIdx === idx) setEditingSceneIdx(-1)
        else if (editingSceneIdx > idx) setEditingSceneIdx(editingSceneIdx - 1)
        updateScript({ scenes: scenes.filter(function (_, i) { return i !== idx }) })
      }

      function addScene() {
        var nextIdx = scenes.length
        updateScript({
          scenes: scenes.concat([{
            id: 'sc-' + (nextIdx + 1),
            chapterTitle: '第 ' + (nextIdx + 1) + ' 幕',
            role: '',
            isClimax: false,
            estSeconds: 4,
            stateChange: '',
            visualAction: '延续上一幕主角动势，切换景深展开新的空间画面…',
            onScreenText: '',
            captionTiming: 'none',
            holdSeconds: 0,
            contrastSetup: '',
            cameraMove: '缓慢推近带阻尼收稳',
            transitionToNext: '丝滑形变衔接',
          }]),
        })
        setEditingSceneIdx(nextIdx)
      }

      // 生成等待态 / 空数据态：水平+垂直居中视觉聚焦（max-width: 620px），绝不渲染空输入框毛坯房！
      if (!hasScript) {
        return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
          el('div', { className: 'dca-center-stage', 'data-step-view': 'script', 'data-script-state': proj.status === 'running' ? 'generating' : 'empty' },
            el('div', { className: 'dca-center-box' },
              proj.status === 'running'
                ? el(LatentCanvasTransition, {
                  variant: 'card',
                  project: proj,
                  liveTimeline: state.liveTimeline,
                  taskTree: state.taskTree,
                  label: t('script.generatingTitle'),
                  subtitle: t('script.generatingSub'),
                })
                : el('div', { className: 'dca-empty-guide', 'data-script-empty': 'true' },
                  el('div', { className: 'dca-empty-icon' }, el(SvgMiniIcon, { name: 'clapper', size: 20 })),
                  el('strong', { style: { fontSize: '15px' } }, t('script.emptyTitle')),
                  el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', maxWidth: '380px', lineHeight: 1.6 } }, t('script.emptySub')),
                  el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' } },
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-primary dca-btn-sm',
                      'data-generate-script-btn': 'true',
                      onClick: function () { controller.advanceOutlineToScript(proj.outline) },
                    }, el(SvgMiniIcon, { name: 'sparkles', size: 13 }), el('span', null, t('script.generateNow'))),
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-add-scene': 'true',
                      onClick: addScene,
                    }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('script.addScene'))))))),

          el('div', { className: 'dca-action-bar' },
            el('div', { className: 'dca-action-bar-inner' },
              el('button', {
                type: 'button',
                className: 'dca-btn',
                onClick: function () { controller.setActiveStep('outline') },
              }, el(SvgMiniIcon, { name: 'arrow-left', size: 14 }), el('span', null, t('script.backOutline'))),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-primary',
                'data-advance-to-stage': 'true',
                disabled: true,
              }, el(SvgMiniIcon, { name: 'clapper', size: 14 }), el('span', null, t('script.nextBtn'))))))
      }

      return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
        el('div', { className: 'dca-scroll-stage dca-denoise-reveal', 'data-step-view': 'script', 'data-script-state': 'ready' },
          el('div', { className: 'dca-reading-col' },
          // 顶部：空间世界观与音景设定卡（默认双栏完整多行呈现）
          el('section', { className: 'dca-editorial-hero', 'data-script-hero': editingWorld ? 'editing' : 'preview' },
            el('div', { className: 'dca-hero-top' },
              el('div', { className: 'dca-hero-title-wrap' },
                el('div', { className: 'dca-hero-kicker' },
                  el(SvgMiniIcon, { name: 'clapper', size: 13 }),
                  el('span', null, '分幕导演总览')),
                !editingWorld
                  ? el('h2', { className: 'dca-hero-title', 'data-script-title-preview': 'true' }, safeText(script.title, '') || safeText(proj.title, '未命名灵感短片'))
                  : null),
              el('div', { className: 'dca-hero-actions' },
                el('span', { className: 'dca-badge dca-badge-neutral', 'data-caption-count': captionedCount + '/' + scenes.length },
                  '字卡 ' + captionedCount + '/' + scenes.length + ' 幕'),
                el('span', { className: 'dca-badge', 'data-total-duration': String(totalSeconds) },
                  '共 ' + scenes.length + ' 幕 · ' + t('script.totalLabel') + '约 ' + totalSeconds + 's'),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm' + (editingWorld ? ' dca-btn-primary' : ''),
                  'data-edit-world': editingWorld ? 'done' : 'open',
                  onClick: function () { setEditingWorld(!editingWorld) },
                },
                  el(SvgMiniIcon, { name: editingWorld ? 'check' : 'edit', size: 12 }),
                  el('span', null, editingWorld ? t('script.doneEdit') : t('script.editWorld'))))),

            !editingWorld
              ? el(React.Fragment, null,
                hasContent(effectiveCorePoint)
                  ? el('div', { className: 'dca-focal-strip', 'data-script-core-point-preview': 'true' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'target', size: 13 }),
                      el('span', null, t('script.corePointLabel'))),
                    el('p', { className: 'dca-prose-sm' }, effectiveCorePoint))
                  : null,
                showCaptionDensityTip
                  ? el('div', { className: 'dca-density-tip', 'data-caption-density-tip': 'true', role: 'status' },
                    el(SvgMiniIcon, { name: 'quote', size: 12 }),
                    el('span', null, t('script.captionDensityTip')))
                  : null,
                el('div', { className: 'dca-world-grid' },
                  el('div', { className: 'dca-world-box' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'layers', size: 13 }),
                      el('span', null, t('script.worldLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-script-world-preview': 'true' }, safeText(script.visualWorld, ''))),
                  el('div', { className: 'dca-world-box' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'music', size: 13 }),
                      el('span', null, t('script.soundLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-script-sound-preview': 'true' }, safeText(script.soundscape, '')))))
              : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                el('label', { className: 'dca-field-label' },
                  '作品名',
                  el('input', {
                    className: 'dca-input',
                    'data-script-title-input': 'true',
                    value: script.title || '',
                    onChange: function (e) { updateScript({ title: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  t('script.corePointLabel'),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 2,
                    'data-script-core-point-input': 'true',
                    placeholder: t('outline.corePointPlaceholder'),
                    value: script.corePoint || '',
                    onChange: function (e) { updateScript({ corePoint: e.target.value }) },
                  })),
                el('div', { className: 'dca-world-grid' },
                  el('label', { className: 'dca-field-label' },
                    t('script.worldLabel'),
                    el('textarea', {
                      className: 'dca-card-area',
                      rows: 3,
                      'data-script-world-input': 'true',
                      value: script.visualWorld || '',
                      onChange: function (e) { updateScript({ visualWorld: e.target.value }) },
                    })),
                  el('label', { className: 'dca-field-label' },
                    t('script.soundLabel'),
                    el('textarea', {
                      className: 'dca-card-area',
                      rows: 3,
                      'data-script-sound-input': 'true',
                      value: script.soundscape || '',
                      onChange: function (e) { updateScript({ soundscape: e.target.value }) },
                    }))))),

          // 下方：电影分幕故事板卡片流
          el('div', { className: 'dca-scene-flow' },
            scenes.map(function (sc, idx) {
              var isEditing = editingSceneIdx === idx
              var isClimax = sc.isClimax === true
              var safeRole = safeText(sc.role, '')
              var safeCausal = safeText(sc.stateChange, '').trim()
              var safeContrast = safeText(sc.contrastSetup, '')
              var safeQuote = safeText(sc.onScreenText, '')
              var safeTiming = normalizeCaptionTiming(sc.captionTiming, safeQuote)
              var safeSec = (isFinite(Number(sc.estSeconds)) && Number(sc.estSeconds) > 0) ? Number(sc.estSeconds) : 4
              var safeHold = normalizeHoldSeconds(sc.holdSeconds, safeSec)
              var safeTitle = safeText(sc.chapterTitle, '')
              var safeAction = safeText(sc.visualAction, '')
              var safeCam = safeText(sc.cameraMove, '')
              var safeTrans = safeText(sc.transitionToNext, '')
              var safeSoundCue = safeText(sc.soundCue, '')
              var textLen = safeQuote.trim().length
              var tooLong = textLen > 14
              var reqReadSec = hasContent(safeQuote) ? computeRequiredReadSeconds(safeQuote) : 0
              var minSceneSec = hasContent(safeQuote) ? Number((reqReadSec + (safeTiming === 'hold_end' ? 0.6 : 1.0)).toFixed(1)) : 0
              var tightRead = hasContent(safeQuote) && safeSec < minSceneSec
              var timingLabel = safeTiming === 'lead_in'
                ? t('script.timingLeadIn')
                : (safeTiming === 'hold_end' ? t('script.timingHoldEnd') : t('script.timingAfterSettle'))

              return el('article', {
                key: safeText(sc.id, '') || idx,
                className: 'dca-card' + (isClimax ? ' dca-card-climax' : ''),
                'data-script-scene': String(idx),
                'data-card-mode': isEditing ? 'editing' : 'preview',
                'data-scene-climax': isClimax ? 'true' : 'false',
              },
                el('div', { className: 'dca-card-head' },
                  el('span', { className: 'dca-badge' }, 'SCENE ' + String(idx + 1).padStart(2, '0')),
                  !isEditing
                    ? el(React.Fragment, null,
                      el('h3', { className: 'dca-card-title', 'data-scene-title-preview': String(idx) }, safeTitle || ('第 ' + (idx + 1) + ' 幕')),
                      isClimax
                        ? el('span', { className: 'dca-climax-badge', 'data-scene-climax-badge': String(idx) },
                          el(SvgMiniIcon, { name: 'star', size: 11 }),
                          el('span', null, t('script.climaxBadge')))
                        : null,
                      hasContent(safeRole)
                        ? el('span', { className: 'dca-role-pill' }, safeRole)
                        : null,
                      el('span', { className: 'dca-badge dca-badge-neutral' }, String(safeSec) + 's'),
                      safeHold > 0
                        ? el('span', { className: 'dca-hold-pill', 'data-scene-hold-preview': String(idx) }, t('script.holdBadge', { sec: safeHold }))
                        : null)
                    : el(React.Fragment, null,
                      el('input', {
                        className: 'dca-input',
                        'data-scene-title-input': String(idx),
                        style: { fontWeight: 700, padding: '4px 8px' },
                        value: safeTitle,
                        onChange: function (e) { updateScene(idx, { chapterTitle: e.target.value }) },
                      }),
                      el('input', {
                        className: 'dca-input',
                        type: 'number',
                        step: '0.5',
                        min: '1.5',
                        max: '30',
                        style: { maxWidth: '68px', textAlign: 'center', padding: '4px 6px' },
                        value: String(safeSec),
                        onChange: function (e) { updateScene(idx, { estSeconds: Number(e.target.value) || 4 }) },
                      }),
                      el('span', { style: { fontSize: '11.5px', color: 'var(--dca-muted)' } }, 's')),
                  el('div', { className: 'dca-card-tools' },
                    !isEditing
                      ? el(React.Fragment, null,
                        !isClimax
                          ? el('button', {
                            type: 'button',
                            className: 'dca-icon-btn',
                            title: t('script.setClimax'),
                            'data-set-climax-scene': String(idx),
                            onClick: function () { setClimaxScene(idx) },
                          }, el(SvgMiniIcon, { name: 'star', size: 13 }))
                          : null,
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: t('script.editScene'),
                          'data-edit-scene': String(idx),
                          onClick: function () { setEditingSceneIdx(idx) },
                        }, el(SvgMiniIcon, { name: 'edit', size: 13 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: '上移',
                          disabled: idx === 0,
                          onClick: function () { moveScene(idx, -1) },
                        }, el(SvgMiniIcon, { name: 'arrow-up', size: 13 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-icon-btn',
                          title: '下移',
                          disabled: idx === scenes.length - 1,
                          onClick: function () { moveScene(idx, 1) },
                        }, el(SvgMiniIcon, { name: 'arrow-down', size: 13 })),
                        scenes.length > 1
                          ? el('button', {
                            type: 'button',
                            className: 'dca-icon-btn dca-icon-btn-danger',
                            title: '删除本幕',
                            onClick: function () { removeScene(idx) },
                          }, el(SvgMiniIcon, { name: 'trash', size: 13 }))
                          : null)
                      : el('button', {
                        type: 'button',
                        className: 'dca-btn dca-btn-primary dca-btn-sm',
                        'data-done-scene': String(idx),
                        onClick: function () { setEditingSceneIdx(-1) },
                      }, el(SvgMiniIcon, { name: 'check', size: 12 }), el('span', null, t('script.doneEdit'))))),

                !isEditing
                  ? el(React.Fragment, null,
                    // 屏幕金句高亮带（空则优雅呈现纯画面留白蓄势幕）
                    el('div', { className: 'dca-quote-band' + (hasContent(safeQuote) ? '' : ' dca-quote-band-blank') },
                      el(SvgMiniIcon, { name: 'quote', size: 14, style: { color: hasContent(safeQuote) ? 'var(--dca-brand)' : 'var(--dca-muted)', opacity: 0.78 } }),
                      el('span', {
                        className: hasContent(safeQuote) ? 'dca-quote-text' : 'dca-quote-blank',
                        'data-scene-quote-preview': String(idx),
                      }, hasContent(safeQuote) ? safeQuote : t('script.blankQuoteHint')),
                      hasContent(safeQuote)
                        ? el('span', { className: 'dca-timing-pill', 'data-scene-caption-timing': String(idx) }, timingLabel)
                        : null,
                      tooLong
                        ? el('span', { className: 'dca-badge dca-badge-warn', 'data-text-warn': 'true' }, t('script.textWarn'))
                        : null,
                      tightRead
                        ? el('span', { className: 'dca-badge dca-badge-warn', 'data-read-budget-warn': String(idx) }, t('script.readBudgetWarn', { sec: minSceneSec }))
                        : null),

                    // 高光反差托举设计（若有）
                    hasContent(safeContrast)
                      ? el('div', { className: 'dca-contrast-box', 'data-scene-contrast-preview': String(idx) },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                          el('span', null, t('script.contrastLabel'))),
                        el('p', { className: 'dca-prose-sm' }, safeContrast))
                      : null,

                    // 单镜唯一可见因果变化条（若有）
                    hasContent(safeCausal)
                      ? el('div', { className: 'dca-causal-strip', 'data-scene-causal-preview': String(idx) },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'target', size: 13 }),
                          el('span', null, t('script.causalLabel'))),
                        el('p', { className: 'dca-prose-sm' }, safeCausal))
                      : null,

                    // 画面演绎主描述区
                    el('div', { className: 'dca-action-box' },
                      el('div', { className: 'dca-section-label' },
                        el(SvgMiniIcon, { name: 'action-eye', size: 13 }),
                        el('span', null, t('script.actionLabel'))),
                      el('p', { className: 'dca-prose-sm', 'data-scene-action-preview': String(idx) }, safeAction)),

                    // 运镜与转场双栏信息区
                    el('div', { className: 'dca-meta-duo' },
                      el('div', { className: 'dca-meta-cell' },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'camera', size: 13 }),
                          el('span', null, t('script.camLabel'))),
                        el('p', { className: 'dca-prose-sm', 'data-scene-camera-preview': String(idx) }, safeCam)),
                      el('div', { className: 'dca-meta-cell' },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'transition', size: 13 }),
                          el('span', null, t('script.transLabel'))),
                        el('p', { className: 'dca-prose-sm', 'data-scene-transition-preview': String(idx) }, safeTrans))),
                    hasContent(safeSoundCue)
                      ? el('div', { className: 'dca-sound-cue-box', 'data-scene-sound-box': String(idx) },
                        el('div', { className: 'dca-section-label' },
                          el(SvgMiniIcon, { name: 'music', size: 13 }),
                          el('span', null, t('script.soundCueLabel'))),
                        el('p', { className: 'dca-prose-sm', 'data-scene-sound-preview': String(idx) }, safeSoundCue))
                      : null)
                  : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                    el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                      el('input', {
                        className: 'dca-input',
                        'data-scene-role-input': String(idx),
                        style: { maxWidth: '150px', fontSize: '12px', padding: '4px 8px' },
                        placeholder: t('script.rolePlaceholder'),
                        value: safeRole,
                        onChange: function (e) { updateScene(idx, { role: e.target.value }) },
                      }),
                      isClimax
                        ? el('span', { className: 'dca-climax-badge' },
                          el(SvgMiniIcon, { name: 'star', size: 11 }),
                          el('span', null, t('script.climaxBadge')))
                        : el('button', {
                          type: 'button',
                          className: 'dca-btn dca-btn-sm',
                          'data-edit-set-climax-scene': String(idx),
                          onClick: function () { setClimaxScene(idx) },
                        }, el(SvgMiniIcon, { name: 'star', size: 11 }), el('span', null, t('script.setClimax')))),
                    el('div', { className: 'dca-field-label' },
                      el('div', { className: 'dca-field-head' },
                        el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                          el(SvgMiniIcon, { name: 'quote', size: 12 }),
                          el('span', null, t('script.textLabel') + ' (' + textLen + '/14)'),
                          tooLong ? el('span', { className: 'dca-badge dca-badge-warn', 'data-text-warn': 'true' }, t('script.textWarn')) : null),
                        el('button', {
                          type: 'button',
                          className: 'dca-btn dca-btn-sm',
                          'data-clear-scene-quote': String(idx),
                          disabled: !hasContent(safeQuote),
                          onClick: function () { updateScene(idx, { onScreenText: '', captionTiming: 'none' }) },
                        }, el('span', null, t('script.clearQuote')))),
                      el('input', {
                        className: 'dca-input',
                        'data-scene-quote-input': String(idx),
                        placeholder: t('script.blankQuoteHint'),
                        value: safeQuote,
                        onChange: function (e) {
                          var nextText = e.target.value
                          var nextTiming = hasContent(nextText)
                            ? (safeTiming === 'none' ? 'after_settle' : safeTiming)
                            : 'none'
                          updateScene(idx, { onScreenText: nextText, captionTiming: nextTiming })
                        },
                      }),
                      hasContent(safeQuote)
                        ? el('div', { className: 'dca-timing-seg', role: 'group', 'aria-label': t('script.timingLabel') },
                          [
                            { id: 'after_settle', label: t('script.timingAfterSettle') },
                            { id: 'lead_in', label: t('script.timingLeadIn') },
                            { id: 'hold_end', label: t('script.timingHoldEnd') },
                          ].map(function (opt) {
                            var on = safeTiming === opt.id
                            return el('button', {
                              key: opt.id,
                              type: 'button',
                              className: 'dca-timing-btn' + (on ? ' dca-timing-btn-on' : ''),
                              'data-caption-timing-btn': opt.id,
                              'aria-pressed': on ? 'true' : 'false',
                              onClick: function () { updateScene(idx, { captionTiming: opt.id }) },
                            }, opt.label)
                          }))
                        : null),
                    el('div', { className: 'dca-meta-duo' },
                      el('label', { className: 'dca-field-label' },
                        el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                          el(SvgMiniIcon, { name: 'target', size: 12 }),
                          el('span', null, t('script.causalLabel'))),
                        el('input', {
                          className: 'dca-input',
                          'data-scene-causal-input': String(idx),
                          placeholder: t('script.causalPlaceholder'),
                          value: safeCausal,
                          onChange: function (e) { updateScene(idx, { stateChange: e.target.value }) },
                        })),
                      el('label', { className: 'dca-field-label' },
                        el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                          el(SvgMiniIcon, { name: 'clock', size: 12 }),
                          el('span', null, t('script.holdInputLabel'))),
                        el('input', {
                          className: 'dca-input',
                          type: 'number',
                          step: '0.2',
                          min: '0',
                          max: '15',
                          'data-scene-hold-input': String(idx),
                          value: String(safeHold),
                          onChange: function (e) {
                            updateScene(idx, { holdSeconds: normalizeHoldSeconds(e.target.value, safeSec) })
                          },
                        }))),
                    el('label', { className: 'dca-field-label' },
                      el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                        el(SvgMiniIcon, { name: 'sparkles', size: 12 }),
                        el('span', null, t('script.contrastLabel'))),
                      el('textarea', {
                        className: 'dca-card-area',
                        rows: 2,
                        'data-scene-contrast-input': String(idx),
                        placeholder: t('script.contrastPlaceholder'),
                        value: safeContrast,
                        onChange: function (e) { updateScene(idx, { contrastSetup: e.target.value }) },
                      })),
                    el('label', { className: 'dca-field-label' },
                      el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                        el(SvgMiniIcon, { name: 'action-eye', size: 12 }),
                        el('span', null, t('script.actionLabel'))),
                      el('textarea', {
                        className: 'dca-card-area',
                        rows: 3,
                        'data-scene-action-input': String(idx),
                        value: safeAction,
                        onChange: function (e) { updateScene(idx, { visualAction: e.target.value }) },
                      })),
                    el('div', { className: 'dca-meta-duo' },
                      el('label', { className: 'dca-field-label' },
                        el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                          el(SvgMiniIcon, { name: 'camera', size: 12 }),
                          el('span', null, t('script.camLabel'))),
                        el('textarea', {
                          className: 'dca-card-area',
                          rows: 2,
                          'data-scene-camera-input': String(idx),
                          value: safeCam,
                          onChange: function (e) { updateScene(idx, { cameraMove: e.target.value }) },
                        })),
                      el('label', { className: 'dca-field-label' },
                        el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                          el(SvgMiniIcon, { name: 'transition', size: 12 }),
                          el('span', null, t('script.transLabel'))),
                        el('textarea', {
                          className: 'dca-card-area',
                          rows: 2,
                          'data-scene-transition-input': String(idx),
                          value: safeTrans,
                          onChange: function (e) { updateScene(idx, { transitionToNext: e.target.value }) },
                        }))),
                    el('label', { className: 'dca-field-label' },
                      el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                        el(SvgMiniIcon, { name: 'music', size: 12 }),
                        el('span', null, t('script.soundCueLabel'))),
                      el('input', {
                        className: 'dca-input',
                        'data-scene-sound-input': String(idx),
                        placeholder: t('script.soundCuePlaceholder'),
                        value: safeSoundCue,
                        onChange: function (e) { updateScene(idx, { soundCue: e.target.value }) },
                      }))))
            })),

          el('div', null,
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-add-scene': 'true',
              onClick: addScene,
            }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('script.addScene')))))),

        el('div', { className: 'dca-action-bar' },
          el('div', { className: 'dca-action-bar-inner' },
            isStepUnlocked(proj, 'outline')
              ? el('button', {
                type: 'button',
                className: 'dca-btn',
                onClick: function () { controller.setActiveStep('outline') },
              }, el(SvgMiniIcon, { name: 'arrow-left', size: 14 }), el('span', null, t('script.backOutline')))
              : el('span', null),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-primary',
              'data-advance-to-stage': 'true',
              disabled: proj.status === 'running' && scenes.length === 0,
              onClick: function () { controller.advanceScriptToStage(script) },
            }, el(SvgMiniIcon, { name: 'clapper', size: 14 }), el('span', null, t('script.nextBtn'))))))
    }

    // --- module: src/client/views/stage-theater.js ---
    // ==========================================================================
    // views/stage-theater.js · 看大片 —— 潜空间弥散显影 + 实时热播放映厅 + 多帧胶片带 + 定帧批注
    // ==========================================================================

    var ACT_COLORS = ['#6366f1', '#0ea5e9', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6']
    var SAFE_ACT_ACCENTS = ['#3b82f6', '#14b8a6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4']

    function normalizeReadableActAccent(rawColor, theme, fallbackIdx) {
      var fallback = SAFE_ACT_ACCENTS[(Math.abs(Math.floor(Number(fallbackIdx) || 0))) % SAFE_ACT_ACCENTS.length]
      var candidate = typeof rawColor === 'string' ? rawColor.trim() : ''
      var validHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(candidate)
      var chosen = validHex ? candidate : fallback
      var rgb = hexToRgb(chosen)
      var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
      if ((hsl.s < 0.12 && hsl.l > 0.78) || hsl.l < 0.15 || hsl.l > 0.92) {
        rgb = hexToRgb(fallback)
        hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
      }
      var isDark = theme === 'dark'
      var l = isDark
        ? Math.max(0.54, Math.min(0.72, hsl.l))
        : Math.max(0.34, Math.min(0.52, hsl.l))
      var s = Math.max(0.45, hsl.s)
      return hslToHex(hsl.h, s, l)
    }

    function StageTheaterView(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state
      var proj = props.project
      var controller = props.controller
      var theme = props.theme || detectHostTheme()

      var iframeRef = React.useRef ? React.useRef(null) : { current: null }
      var _tick = React.useState({ currentTime: 0, duration: 12, playing: true, rate: 1, muted: false, audioUnlocked: false, hasAudio: false, acts: [] })
      var tick = _tick[0]
      var setTick = _tick[1]

      var _pinOpen = React.useState(false)
      var pinOpen = _pinOpen[0]
      var setPinOpen = _pinOpen[1]

      var _pinNote = React.useState('')
      var pinNote = _pinNote[0]
      var setPinNote = _pinNote[1]

      var _pinTime = React.useState(0)
      var pinTime = _pinTime[0]
      var setPinTime = _pinTime[1]

      React.useEffect(function () {
        if (typeof window === 'undefined') return undefined
        function onMsg(ev) {
          var d = ev && ev.data
          if (!d || d.type !== 'dca:stage:tick') return
          setTick({
            currentTime: Number(d.currentTime || 0),
            duration: Number(d.duration || 12) || 12,
            playing: Boolean(d.playing),
            rate: Number(d.rate || 1) || 1,
            muted: Boolean(d.muted),
            audioUnlocked: Boolean(d.audioUnlocked),
            hasAudio: Boolean(d.hasAudio),
            acts: Array.isArray(d.acts) ? d.acts : [],
          })
        }
        window.addEventListener('message', onMsg)
        return function () { window.removeEventListener('message', onMsg) }
      }, [])

      function sendStageCmd(cmd, extra) {
        var win = iframeRef.current && iframeRef.current.contentWindow
        if (!win || typeof win.postMessage !== 'function') return
        try { win.postMessage(Object.assign({ type: 'dca:stage:cmd', cmd: cmd }, extra || {}), '*') } catch (e) { /* noop */ }
      }

      var scriptScenes = (proj.script && Array.isArray(proj.script.scenes))
        ? proj.script.scenes.filter(function (sc) { return sc && typeof sc === 'object' && !Array.isArray(sc) })
        : []
      var acts = (Array.isArray(tick.acts) && tick.acts.length > 0)
        ? tick.acts.filter(function (a) { return a && typeof a === 'object' })
        : (scriptScenes.length > 0
          ? (function () {
            var cursor = 0
            return scriptScenes.map(function (sc, i) {
              var dur = Number(sc.estSeconds)
              if (!isFinite(dur) || dur <= 0) dur = 4
              var start = cursor
              cursor += dur
              return { id: safeText(sc.id, '') || ('act-' + i), title: safeText(sc.chapterTitle, '') || ('幕 ' + (i + 1)), start: start, end: cursor, color: ACT_COLORS[i % ACT_COLORS.length] }
            })
          })()
          : [{ id: 'a1', title: '开场', start: 0, end: 4, color: '#6366f1' }, { id: 'a2', title: '展开', start: 4, end: 8, color: '#0ea5e9' }, { id: 'a3', title: '落版', start: 8, end: 12, color: '#ec4899' }])
      if (acts.length === 0) acts = [{ id: 'a1', title: '开场', start: 0, end: 4, color: '#6366f1' }]

      var totalDuration = Number(tick.duration || (proj.script && proj.script.totalDuration) || acts[acts.length - 1].end || 12)
      var progressPct = Math.max(0, Math.min(100, (tick.currentTime / Math.max(0.1, totalDuration)) * 100))
      var tl = state.liveTimeline || {}
      var visual = tl.visualInspectionEvents || {}
      var frames = Array.isArray(proj.frames)
        ? proj.frames.filter(function (f) { return f && typeof f === 'object' && !Array.isArray(f) })
        : []
      var slotCount = Math.max(8, frames.length)

      var screenCls = 'dca-screen-wrap' + (proj.aspectRatio === '9:16' ? ' dca-screen-portrait' : (proj.aspectRatio === '1:1' ? ' dca-screen-square' : ''))

      function findActTitleAt(timeSec) {
        for (var i = 0; i < acts.length; i += 1) {
          if (timeSec >= acts[i].start && timeSec <= acts[i].end) return acts[i].title || ('第 ' + (i + 1) + ' 幕')
        }
        return ''
      }

      function findClosestFrameRel(timeSec) {
        var best = null
        var bestDist = Infinity
        for (var i = 0; i < frames.length; i += 1) {
          var d = Math.abs(Number(frames[i].timeSec || 0) - timeSec)
          if (d < bestDist) { bestDist = d; best = frames[i] }
        }
        return best ? best.rel : ''
      }

      function openPinpoint() {
        sendStageCmd('pause')
        setPinTime(tick.currentTime)
        setPinOpen(true)
      }

      function submitPinpoint() {
        if (!hasContent(pinNote)) return
        var note = pinNote
        setPinOpen(false)
        setPinNote('')
        controller.submitPinpointRevision({
          timeSec: pinTime,
          actTitle: findActTitleAt(pinTime),
          frameRel: findClosestFrameRel(pinTime),
          note: note,
        })
      }

      var theaterCls = 'dca-theater' + (proj.stageReady ? ' dca-theater-live' : ' dca-theater-waiting')
      var isNonWideStage = proj.aspectRatio === '9:16' || proj.aspectRatio === '1:1'
      var hasStageTaskTree = Boolean(state.taskTree && state.taskTree.hasTree && Array.isArray(state.taskTree.nodes) && state.taskTree.nodes.length > 0)
      var useSplitWaiting = !proj.stageReady && isNonWideStage && hasStageTaskTree

      var screenWrapEl = el('div', { className: screenCls, 'data-stage-screen': proj.stageReady ? 'live' : 'waiting' },
        proj.stageReady && hasContent(proj.entryUrl)
          ? el('iframe', {
            ref: iframeRef,
            key: proj.entryUrl,
            className: 'dca-iframe dca-denoise-reveal',
            'data-stage-iframe': 'true',
            src: proj.entryUrl,
            title: safeText(proj.title, 'stage preview') || 'stage preview',
            sandbox: 'allow-scripts allow-same-origin',
          })
          : el(LatentCanvasTransition, {
            variant: 'stage',
            project: proj,
            liveTimeline: tl,
            taskTree: state.taskTree,
            hideEmbeddedTree: useSplitWaiting,
            label: proj.status === 'running' ? t('stage.waitingTitle') : t('stage.emptyTitle'),
            subtitle: proj.status === 'running' ? t('stage.waitingSub') : t('stage.emptySub'),
          }),

        proj.stageReady && proj.status === 'running'
          ? el('div', { className: 'dca-polishing-badge', 'data-polishing-badge': 'true' },
            el('span', { className: 'dca-latent-spin', 'aria-hidden': 'true' },
              el(SvgMiniIcon, { name: 'sparkles', size: 12 })),
            el('span', null, t('stage.polishingBadge')))
          : null)

      var stageAreaEl = useSplitWaiting
        ? el('div', {
          className: 'dca-stage-wait-split' + (proj.aspectRatio === '9:16' ? ' dca-stage-wait-portrait' : ' dca-stage-wait-square'),
          'data-stage-wait-layout': 'split',
        },
          screenWrapEl,
          el('aside', { className: 'dca-stage-wait-side', 'data-stage-wait-side': 'true' },
            el(TaskTreeList, { taskTree: state.taskTree, compact: true })))
        : screenWrapEl

      return el('div', { className: theaterCls, 'data-step-view': 'stage' },
        // 主放映厅（未就绪时居中呈现潜空间弥散显影画布 + 任务树；竖/方形自动分栏解耦；就绪后舒展至全屏高屏占比！）
        stageAreaEl,

        // 专业剪辑台统一语义分幕进度条 + 播控栏
        el('div', { className: 'dca-controls' },
          el('div', {
            className: 'dca-timeline-track',
            'data-stage-timeline': 'true',
            onClick: function (e) {
              if (!e || !e.currentTarget || typeof e.currentTarget.getBoundingClientRect !== 'function') return
              var rect = e.currentTarget.getBoundingClientRect()
              var u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
              var targetT = u * totalDuration
              setTick(function (prev) { return Object.assign({}, prev, { currentTime: targetT }) })
              sendStageCmd('seek', { time: targetT })
            },
          },
            acts.map(function (act, idx) {
              var actStart = Number(act.start || 0)
              var actEnd = Number(act.end || actStart + 4)
              var actSpan = Math.max(0.1, actEnd - actStart)
              var wPct = Math.max(8, (actSpan / Math.max(0.1, totalDuration)) * 100)
              var isLast = idx === acts.length - 1
              var isActiveAct = tick.currentTime >= actStart && (isLast ? tick.currentTime <= actEnd + 0.05 : tick.currentTime < actEnd)
              var fillPct = 0
              if (tick.currentTime >= actEnd) fillPct = 100
              else if (tick.currentTime > actStart) fillPct = Math.max(0, Math.min(100, ((tick.currentTime - actStart) / actSpan) * 100))
              var safeAccent = normalizeReadableActAccent(act.color || ACT_COLORS[idx % ACT_COLORS.length], theme, idx)
              var isClimaxAct = Boolean(scriptScenes[idx] && scriptScenes[idx].isClimax)
              return el('div', {
                key: act.id || idx,
                className: 'dca-timeline-act' + (isActiveAct ? ' dca-timeline-act-active' : ''),
                'data-timeline-act': String(idx),
                'data-act-active': isActiveAct ? 'true' : 'false',
                style: { width: wPct + '%', '--dca-act-accent': safeAccent },
                title: act.title,
              },
                el('span', { className: 'dca-timeline-act-dot', style: { background: safeAccent }, 'aria-hidden': 'true' }),
                el('span', { className: 'dca-timeline-act-label' }, act.title),
                isClimaxAct
                  ? el('span', { className: 'dca-timeline-act-climax', 'data-act-climax-dot': 'true', 'aria-hidden': 'true' })
                  : null,
                fillPct > 0
                  ? el('span', { className: 'dca-timeline-act-fill', style: { width: fillPct + '%', background: safeAccent }, 'aria-hidden': 'true' })
                  : null)
            }),
            el('div', { className: 'dca-timeline-head', style: { left: progressPct + '%' } })),
          el('div', { className: 'dca-ctrl-row' },
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              disabled: !proj.stageReady,
              title: tick.playing ? t('stage.pause') : t('stage.play'),
              'aria-label': tick.playing ? t('stage.pause') : t('stage.play'),
              onClick: function () {
                if (!tick.playing && !tick.muted) sendStageCmd('unlockAudio')
                sendStageCmd(tick.playing ? 'pause' : 'play')
              },
            }, el(SvgMiniIcon, { name: tick.playing ? 'pause' : 'play', size: 12 }), el('span', { className: 'dca-ctrl-label' }, tick.playing ? t('stage.pause') : t('stage.play'))),
            el('span', { className: 'dca-tc' }, formatTimecode(tick.currentTime) + ' / ' + formatTimecode(totalDuration)),
            el('button', {
              type: 'button',
              className: 'dca-pill' + (tick.rate === 0.5 ? ' dca-pill-on' : ''),
              title: tick.rate === 0.5 ? '切换为 1x 播放速度' : '切换为 0.5x 慢放',
              onClick: function () { sendStageCmd('rate', { rate: tick.rate === 0.5 ? 1 : 0.5 }) },
            }, tick.rate === 0.5 ? '0.5x' : '1x'),
            (function () {
              var needsUnlock = proj.soundEnabled !== false && proj.stageReady && !tick.muted && !tick.audioUnlocked && (tick.hasAudio || proj.audioReady)
              var soundCls = 'dca-pill' + (!tick.muted ? ' dca-pill-on' : '') + (needsUnlock ? ' dca-pill-unlock' : '')
              var soundLabel = needsUnlock ? t('stage.soundUnlock') : (tick.muted ? t('stage.soundOff') : t('stage.soundOn'))
              var soundTip = needsUnlock ? t('stage.soundUnlockTip') : (tick.muted ? t('stage.soundEnableTip') : t('stage.soundMuteTip'))
              return el('button', {
                type: 'button',
                className: soundCls,
                'data-stage-sound-btn': 'true',
                'data-audio-unlock-pending': needsUnlock ? 'true' : undefined,
                title: soundTip,
                'aria-label': soundTip,
                onClick: function () {
                  if (needsUnlock) {
                    sendStageCmd('unlockAudio')
                    sendStageCmd('mute', { muted: false })
                  } else {
                    var nextMuted = !tick.muted
                    if (!nextMuted) sendStageCmd('unlockAudio')
                    sendStageCmd('mute', { muted: nextMuted })
                  }
                },
              },
                el(SvgMiniIcon, { name: tick.muted ? 'volume-off' : 'volume-on', size: 12 }),
                el('span', { className: 'dca-ctrl-label' }, soundLabel))
            })(),
            el('span', { style: { flex: '1 1 auto' } }),
            proj.finalVideo
              ? el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm dca-mp4-ready-btn',
                'data-theater-download-mp4': 'true',
                title: t('top.mp4DownloadTip'),
                'aria-label': t('top.mp4DownloadTip'),
                onClick: function () { controller.downloadFinalVideo() },
              }, el(SvgMiniIcon, { name: 'video-export', size: 12 }), el('span', { className: 'dca-ctrl-label' }, t('top.mp4Ready')))
              : null,
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-pinpoint-open': 'true',
              disabled: !proj.stageReady,
              title: t('stage.pinpointBtn'),
              'aria-label': t('stage.pinpointBtn'),
              onClick: openPinpoint,
            }, el(SvgMiniIcon, { name: 'pin-note', size: 13 }), el('span', { className: 'dca-ctrl-label' }, t('stage.pinpointBtn'))))),

        // 定帧导演批注浮层
        pinOpen
          ? el('div', { className: 'dca-sticky', 'data-pinpoint-sticky': 'true' },
            el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
              el('strong', { style: { fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                el(SvgMiniIcon, { name: 'pin-note', size: 13 }),
                el('span', null, t('stage.pinpointTitle') + ' · @ ' + formatTimecode(pinTime) + (findActTitleAt(pinTime) ? (' · ' + findActTitleAt(pinTime)) : ''))),
              el('button', { type: 'button', className: 'dca-btn dca-btn-ghost dca-btn-sm', onClick: function () { setPinOpen(false) } }, t('stage.cancel'))),
            el('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
              PINPOINT_QUICK_CHIPS.map(function (chip) {
                return el('button', {
                  key: chip.id,
                  type: 'button',
                  className: 'dca-pill',
                  'data-pinpoint-chip': chip.id,
                  onClick: function () { setPinNote(chip.prompt) },
                }, chip.label)
              })),
            el('div', { style: { display: 'flex', gap: '8px' } },
              el('input', {
                className: 'dca-input',
                'data-pinpoint-input': 'true',
                value: pinNote,
                placeholder: t('stage.pinpointPlaceholder'),
                onChange: function (e) { setPinNote(e.target.value) },
                onKeyDown: function (e) {
                  if (e && e.key === 'Enter') {
                    if (typeof e.preventDefault === 'function') e.preventDefault()
                    submitPinpoint()
                  }
                },
              }),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-primary dca-btn-sm',
                'data-pinpoint-submit': 'true',
                onClick: submitPinpoint,
              }, t('stage.pinpointSend'))))
          : null,

        // 多帧逐格显影胶片带（Live Filmstrip）
        el('div', { className: 'dca-filmstrip-box', 'data-live-filmstrip': 'true' },
          el('div', { className: 'dca-filmstrip-head' },
            el('span', { className: 'dca-filmstrip-title' },
              el(SvgMiniIcon, { name: 'filmstrip', size: 14 }),
              el('span', null, t('stage.filmstripTitle') + (frames.length > 0 ? (' (' + frames.length + '/' + slotCount + ')') : (' · ' + t('stage.filmstripWaiting'))))),
            proj.stageReady
              ? el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-ghost dca-btn-sm',
                title: t('stage.refreshFrames'),
                'aria-label': t('stage.refreshFrames'),
                onClick: function () { controller.triggerVerifyFrames() },
              }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', { className: 'dca-ctrl-label' }, t('stage.refreshFrames')))
              : null),
          el('div', { className: 'dca-filmstrip-row' },
            Array.from({ length: slotCount }).map(function (_, i) {
              var idx = i + 1
              var frame = null
              for (var j = 0; j < frames.length; j += 1) {
                if (frames[j].index === idx) { frame = frames[j]; break }
              }
              var isInspected = Boolean(visual.active && visual.activeFrameIndex === idx)
              if (!frame) {
                return el('div', { key: 'skel-' + idx, className: 'dca-frame-tile', 'data-frame-slot': 'pending-' + idx },
                  el('div', { className: 'dca-frame-skel' }),
                  el('div', { className: 'dca-frame-meta' }, el('span', null, '#' + String(idx).padStart(2, '0')), el('span', null, '…')))
              }
              var frameRel = safeText(frame.rel, '') || ('frame-' + frame.index)
              var imgUrl = state.frameUrls && state.frameUrls[frameRel] ? state.frameUrls[frameRel] : ''
              return el('button', {
                key: frameRel,
                type: 'button',
                className: 'dca-frame-tile' + (isInspected ? ' dca-frame-inspect' : ''),
                'data-frame-ready': String(frame.index || idx),
                onClick: function () {
                  setTick(function (prev) { return Object.assign({}, prev, { currentTime: Number(frame.timeSec || 0) }) })
                  sendStageCmd('seek', { time: Number(frame.timeSec || 0) })
                },
              },
                imgUrl
                  ? el('img', { className: 'dca-frame-img', src: imgUrl, alt: 'frame ' + (frame.index || idx) })
                  : el('div', { className: 'dca-frame-skel' }),
                el('div', { className: 'dca-frame-meta' },
                  el('span', null, '#' + String(frame.index || idx).padStart(2, '0')),
                  el('span', null, formatTimecode(frame.timeSec))))
            }))))
    }

    // --- module: src/client/panel.js ---
    // ==========================================================================
    // panel.js · 双栏互动片场工作台 + DSH 0.3.0 原生轨迹时间线解锁 + 槽位挂载
    // --------------------------------------------------------------------------
    // 严格合规：
    //   - 全文件仅有两处槽位注入：sidebar.panellist 与 main
    //   - 私有子槽 'code-animation.stage-chat' 通过 main.children 声明并 register
    //   - 右栏顶角提供「对话 / 轨迹时间线」纯 SVG 胶囊切换，轨迹视图带 ErrorBoundary 回退
    // ==========================================================================

    var activeController = null
    var activeRightView = 'chat'

    function useStoreValue(store) {
      var _s = React.useState(function () { return store.get() })
      var val = _s[0]
      var setVal = _s[1]
      React.useEffect(function () {
        setVal(store.get())
        return store.subscribe(function (next) { setVal(next) })
      }, [store])
      return val
    }

    function useElementWidth(ref) {
      var _w = React.useState(0)
      var width = _w[0]
      var setWidth = _w[1]
      React.useEffect(function () {
        var node = ref && ref.current ? ref.current : null
        if (!node) return undefined
        function measure() {
          try {
            if (typeof node.getBoundingClientRect === 'function') {
              var rect = node.getBoundingClientRect()
              if (rect && typeof rect.width === 'number') setWidth(Math.round(rect.width))
            }
          } catch (e) { /* noop */ }
        }
        measure()
        var ro = null
        if (typeof ResizeObserver === 'function') {
          try {
            ro = new ResizeObserver(function (entries) {
              var ent = entries && entries[0]
              if (ent && ent.contentRect && typeof ent.contentRect.width === 'number') {
                setWidth(Math.round(ent.contentRect.width))
              } else {
                measure()
              }
            })
            ro.observe(node)
          } catch (e) { ro = null }
        }
        var hasWin = typeof window !== 'undefined' && typeof window.addEventListener === 'function'
        if (hasWin) window.addEventListener('resize', measure)
        return function () {
          if (ro && typeof ro.disconnect === 'function') ro.disconnect()
          if (hasWin && typeof window.removeEventListener === 'function') window.removeEventListener('resize', measure)
        }
      }, [])
      return width
    }

    function makeErrorBoundary(fallbackMessage, onRecover) {
      if (React === undefined || typeof React.Component !== 'function' || !React.Component.prototype) return null
      function Boundary(props) {
        React.Component.call(this, props)
        this.state = { failed: false, error: '' }
      }
      Boundary.prototype = Object.create(React.Component.prototype)
      Boundary.prototype.constructor = Boundary
      Boundary.getDerivedStateFromError = function (error) {
        return { failed: true, error: (error && error.message) || String(error || '') }
      }
      Boundary.prototype.componentDidCatch = function (error) {
        if (typeof console !== 'undefined' && typeof console.error === 'function') {
          console.error('[dsh-code-animation] boundary caught:', error)
        }
        this.setState({ failed: true, error: (error && error.message) || String(error || '') })
        if (typeof onRecover === 'function') {
          try { onRecover(error) } catch (e) { /* noop */ }
        }
      }
      Boundary.prototype.render = function () {
        if (this.state.failed) {
          return React.createElement('div', { className: 'dca-chat-fallback', 'data-trajectory-fallback': 'true' },
            React.createElement('span', null, fallbackMessage || '视图暂不可用，已安全切回对话。'),
            this.state.error ? React.createElement('code', { style: { fontSize: '11px', opacity: 0.7 } }, this.state.error) : null)
        }
        return this.props.children
      }
      return Boundary
    }

    function makePanelErrorBoundary() {
      if (React === undefined || typeof React.Component !== 'function' || !React.Component.prototype) return null
      function PanelBoundary(props) {
        React.Component.call(this, props)
        this.state = { failed: false, error: '' }
      }
      PanelBoundary.prototype = Object.create(React.Component.prototype)
      PanelBoundary.prototype.constructor = PanelBoundary
      PanelBoundary.getDerivedStateFromError = function (error) {
        return { failed: true, error: (error && error.message) || String(error || '') }
      }
      PanelBoundary.prototype.componentDidCatch = function (error) {
        if (typeof console !== 'undefined' && typeof console.error === 'function') {
          console.error('[dsh-code-animation] panel boundary caught:', error)
        }
        this.setState({ failed: true, error: (error && error.message) || String(error || '') })
      }
      PanelBoundary.prototype.render = function () {
        if (this.state.failed) {
          var self = this
          var el = React.createElement
          return el('div', { className: 'dca-panel-error', 'data-panel-error-boundary': 'true', role: 'alert' },
            el('div', { className: 'dca-panel-error-card' },
              el('strong', { style: { fontSize: '14px' } }, '灵感片场遇到了一点小状况'),
              el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', lineHeight: 1.55 } }, '已为你拦住异常，避免界面白屏。你可以重试当前画面，或回到启动台新建作品。'),
              this.state.error
                ? el('code', { className: 'dca-panel-error-detail' }, this.state.error)
                : null,
              el('div', { className: 'dca-panel-error-actions' },
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm dca-btn-primary',
                  'data-panel-error-retry': 'true',
                  onClick: function () {
                    self.setState({ failed: false, error: '' })
                    if (self.props && typeof self.props.onRetry === 'function') self.props.onRetry()
                  },
                }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', null, '重试')),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-panel-error-home': 'true',
                  onClick: function () {
                    self.setState({ failed: false, error: '' })
                    if (self.props && typeof self.props.onResetToLaunch === 'function') self.props.onResetToLaunch()
                  },
                }, el(SvgMiniIcon, { name: 'arrow-left', size: 12 }), el('span', null, '回到灵感启动台')))))
        }
        return this.props.children
      }
      return PanelBoundary
    }

    function StageChatView(props) {
      if (!props || typeof props.renderSlot !== 'function') return null
      return props.renderSlot('conversation.session', { view: 'chat' })
    }

    function StageTrajectoryView(props) {
      if (!props || typeof props.renderSlot !== 'function') return null
      return props.renderSlot('conversation.session', { view: 'trajectory' })
    }

    function StageChatBody(props) {
      if (React === undefined) return null
      if (!props || typeof props.renderFactorySlot !== 'function') {
        return React.createElement('div', { className: 'dca-chat-fallback' }, '等待对话视图就绪…')
      }
      var requestedView = (props && props.view === 'trajectory') ? 'trajectory' : activeRightView
      var viewComp = requestedView === 'trajectory' ? StageTrajectoryView : StageChatView
      return props.renderFactorySlot(
        FACTORY_CONVERSATION,
        { variant: 'embedded', phase: 'active', hero: false },
        { slots: { views: viewComp } },
      )
    }

    function StudioWorkspaceView(props) {
      var el = React.createElement
      var t = props.t
      var state = props.state
      var proj = props.project
      var controller = props.controller
      var renderSlot = props.renderSlot
      var SessionProvider = props.SessionProvider
      var ErrorBoundaryComp = props.ErrorBoundaryComp

      var _verOpen = React.useState(false)
      var verOpen = _verOpen[0]
      var setVerOpen = _verOpen[1]

      var _taskTreeOpen = React.useState(false)
      var taskTreeOpen = _taskTreeOpen[0]
      var setTaskTreeOpen = _taskTreeOpen[1]

      var _projMenuOpen = React.useState(false)
      var projMenuOpen = _projMenuOpen[0]
      var setProjMenuOpen = _projMenuOpen[1]

      var _trajErr = React.useState(false)
      var trajErr = _trajErr[0]
      var setTrajErr = _trajErr[1]

      var topbarRef = React.useRef ? React.useRef(null) : { current: null }
      var leftPaneRef = React.useRef ? React.useRef(null) : { current: null }
      var measuredTopW = useElementWidth(topbarRef)
      var measuredLeftW = useElementWidth(leftPaneRef)
      var effectivePanelW = measuredTopW || Number(props.panelWidth || 0)
      var topTier = props.widthTier || resolveWidthTier(effectivePanelW)
      var leftTier = props.leftWidthTier || (measuredLeftW > 0 ? resolveWidthTier(measuredLeftW) : (props.widthTier || resolveWidthTier(effectivePanelW)))
      var useOverlayDrawer = Boolean(props.isPanelNarrow) || (effectivePanelW > 0 && effectivePanelW < 720)
      var clampedRightW = (effectivePanelW >= 720)
        ? Math.min(state.rightWidth || 360, Math.max(260, Math.floor(effectivePanelW * 0.44)))
        : (state.rightWidth || 360)

      activeRightView = (state.rightView === 'trajectory' && !trajErr) ? 'trajectory' : 'chat'

      // 按 Esc 立即收起右侧对话抽屉与顶栏浮层，保持纯净无遮挡画布
      React.useEffect(function () {
        if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        function onKeyDown(ev) {
          if (!ev || ev.key !== 'Escape') return
          setVerOpen(false)
          setTaskTreeOpen(false)
          setProjMenuOpen(false)
          if (!controller.store.get().rightCollapsed && typeof controller.setRightCollapsed === 'function') {
            controller.setRightCollapsed(true)
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return function () { window.removeEventListener('keydown', onKeyDown) }
      }, [controller])

      var TrajBoundary = React.useMemo(function () {
        return makeErrorBoundary(t('right.trajectoryFallback'), function () {
          setTrajErr(true)
          controller.setRightView('chat')
        })
      }, [])

      function beginDragSplit(ev) {
        if (!ev || typeof window === 'undefined') return
        if (typeof ev.preventDefault === 'function') ev.preventDefault()
        var startX = ev.clientX
        var startW = state.rightWidth || 360
        function onMove(moveEv) {
          var delta = startX - moveEv.clientX
          controller.setRightWidth(startW + delta)
        }
        function onUp() {
          window.removeEventListener('mousemove', onMove)
          window.removeEventListener('mouseup', onUp)
        }
        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
      }

      var exportJob = proj.exportJob
      var isExporting = Boolean(exportJob && exportJob.status === 'running')
      var versions = Array.isArray(proj.versions)
        ? proj.versions.filter(function (v) { return v && typeof v === 'object' && !Array.isArray(v) })
        : []

      var rightContent = null
      if (hasContent(proj.sessionId) && state.activeSessionRef !== null && typeof SessionProvider === 'function' && typeof renderSlot === 'function') {
        var innerSlot = renderSlot(STAGE_CHAT_SLOT, { view: activeRightView })
        var bound = el(SessionProvider, { key: proj.sessionId + ':' + activeRightView, session: state.activeSessionRef }, innerSlot)
        var Guard = activeRightView === 'trajectory' ? (TrajBoundary || ErrorBoundaryComp) : ErrorBoundaryComp
        rightContent = Guard ? el(Guard, { key: 'eb-' + activeRightView }, bound) : bound
      } else {
        rightContent = el('div', { className: 'dca-chat-fallback', 'data-chat-placeholder': 'true' },
          el('strong', { className: 'dca-chat-fallback-head' },
            el(SvgMiniIcon, { name: 'chat', size: 14 }),
            el('span', null, '导演协作台')),
          el('span', null, activeRightView === 'trajectory'
            ? '当对话启动后，这里将解锁 DSH 原生轨迹时间线视图。'
            : '随时可以在这里插话调整构思、节奏与画面细节。'))
      }

      var stepBody = null
      if (proj.activeStep === 'outline') {
        stepBody = el(OutlineDeckView, { t: t, state: state, project: proj, controller: controller })
      } else if (proj.activeStep === 'script') {
        stepBody = el(ScriptBoardView, { t: t, state: state, project: proj, controller: controller })
      } else {
        stepBody = el(StageTheaterView, { t: t, state: state, project: proj, controller: controller, theme: props.theme || detectHostTheme() })
      }

      var startedList = startedProjectsOf(state.app)

      return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }, 'data-view': 'studio' },
        // 顶部三区自适应导航条（永不重叠 Grid 布局 + 容器宽度分级纯 SVG 折叠）
        el('header', {
          ref: topbarRef,
          className: 'dca-topbar',
          'data-width-tier': topTier,
        },
          el('div', { className: 'dca-top-left' },
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-ghost dca-btn-sm dca-back-btn',
              'data-back-launcher': 'true',
              title: t('nav.newFilm'),
              'aria-label': t('nav.newFilm'),
              onClick: function () {
                setProjMenuOpen(false)
                controller.openLauncher()
              },
            }, el(SvgMiniIcon, { name: 'arrow-left', size: 13 }), el('span', { className: 'dca-btn-label' }, t('nav.newFilm'))),

            el('div', { className: 'dca-pop-wrap dca-proj-wrap' },
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-ghost dca-btn-sm dca-proj-btn' + (projMenuOpen ? ' dca-btn-ghost-on' : ''),
                'data-project-switcher': proj.id,
                'aria-expanded': projMenuOpen ? 'true' : 'false',
                'aria-label': proj.title || '未命名灵感短片',
                title: proj.title || '未命名灵感短片',
                onClick: function () {
                  setVerOpen(false)
                  setTaskTreeOpen(false)
                  setProjMenuOpen(!projMenuOpen)
                },
              },
                el(SvgMiniIcon, { name: 'filmstrip', size: 13 }),
                el('span', { className: 'dca-proj-title' }, proj.title || '未命名灵感短片'),
                el(SvgMiniIcon, { name: 'chevron-down', size: 12 })),
              projMenuOpen
                ? el('div', { className: 'dca-popover dca-proj-popover', 'data-project-switcher-popover': 'true' },
                  el('div', { className: 'dca-proj-pop-head' }, '已建创作项目 (' + startedList.length + ')'),
                  startedList.map(function (item) {
                    var isCur = item.id === proj.id
                    return el('div', { key: item.id, className: 'dca-proj-row' + (isCur ? ' dca-proj-row-on' : '') },
                      el('button', {
                        type: 'button',
                        className: 'dca-proj-row-main',
                        'data-switch-project': item.id,
                        onClick: function () {
                          setProjMenuOpen(false)
                          if (!isCur) controller.resumeStudio(item.id)
                        },
                      },
                        el('span', { className: 'dca-proj-check', 'aria-hidden': 'true' },
                          isCur ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null),
                        el('span', { className: 'dca-proj-row-title' }, item.title || '未命名灵感短片'),
                        el('span', { className: 'dca-badge dca-badge-neutral' }, projectStageBadge(item))),
                      el('button', {
                        type: 'button',
                        className: 'dca-icon-btn dca-icon-btn-danger',
                        'data-delete-project': item.id,
                        title: '移除该项目记录',
                        onClick: function (ev) {
                          if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation()
                          setProjMenuOpen(false)
                          controller.deleteProject(item.id)
                        },
                      }, el(SvgMiniIcon, { name: 'trash', size: 12 })))
                  }),
                  el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-sm',
                    'data-new-blank-project': 'true',
                    onClick: function () {
                      setProjMenuOpen(false)
                      controller.openLauncher()
                    },
                  }, el(SvgMiniIcon, { name: 'plus', size: 12 }), el('span', null, '新建空白短片')))
                : null)),

          el('nav', { className: 'dca-steps', 'aria-label': '创作步骤' }, [
            { id: 'outline', num: '1', label: t('step.outline'), lockTip: '当前由脚本直接开局，未包含大纲阶段' },
            { id: 'script', num: '2', label: t('step.script'), lockTip: '请先确认大纲并开始生成脚本' },
            { id: 'stage', num: '3', label: t('step.stage'), lockTip: '请先确认脚本并正式开拍' },
          ].map(function (st, idx) {
            var on = proj.activeStep === st.id
            var unlocked = isStepUnlocked(proj, st.id)
            var completed = isStepCompleted(proj, st.id)
            return el(React.Fragment, { key: st.id },
              idx > 0
                ? el('span', { className: 'dca-step-arrow', 'aria-hidden': 'true' },
                  el(SvgMiniIcon, { name: 'chevron-right', size: 13 }))
                : null,
              el('button', {
                type: 'button',
                'data-flow-step': st.id,
                'data-step-locked': !unlocked ? 'true' : 'false',
                'data-step-done': completed ? 'true' : 'false',
                disabled: !unlocked,
                'aria-disabled': !unlocked ? 'true' : undefined,
                'aria-label': st.label,
                title: !unlocked ? st.lockTip : st.label,
                className: 'dca-step-btn'
                  + (on ? ' dca-step-btn-on' : '')
                  + (!unlocked ? ' dca-step-btn-locked' : '')
                  + (completed && !on ? ' dca-step-btn-done' : ''),
                onClick: function () {
                  if (!unlocked) return
                  controller.setActiveStep(st.id)
                },
              },
                el('span', { className: 'dca-step-num' },
                  !unlocked
                    ? el(SvgMiniIcon, { name: 'lock', size: 10 })
                    : (completed && !on ? el(SvgMiniIcon, { name: 'check', size: 11 }) : st.num)),
                el('span', { className: 'dca-step-label' }, st.label)))
          })),

          el('div', { className: 'dca-top-right' },
            el(TaskTreeTopbarPill, {
              taskTree: state.taskTree,
              controller: controller,
              open: taskTreeOpen,
              onToggle: function () {
                setVerOpen(false)
                setProjMenuOpen(false)
                setTaskTreeOpen(!taskTreeOpen)
              },
              onClose: function () { setTaskTreeOpen(false) },
            }),

            el('div', { className: 'dca-pop-wrap' },
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm',
                'data-versions-btn': 'true',
                title: t('top.versions') + (versions.length > 0 ? (' (' + versions.length + ')') : ''),
                'aria-label': t('top.versions'),
                onClick: function () {
                  setTaskTreeOpen(false)
                  setProjMenuOpen(false)
                  setVerOpen(!verOpen)
                },
              },
                el(SvgMiniIcon, { name: 'history', size: 13 }),
                el('span', { className: 'dca-btn-label' }, t('top.versions')),
                versions.length > 0 ? el('span', { className: 'dca-ver-count' }, String(versions.length)) : null),
              verOpen
                ? el('div', { className: 'dca-popover' },
                  el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-sm',
                    onClick: function () { controller.createProjectSnapshot('手动保存快照') },
                  }, el(SvgMiniIcon, { name: 'plus', size: 12 }), el('span', null, t('top.saveSnap'))),
                  versions.length === 0
                    ? el('span', { style: { fontSize: '11.5px', color: 'var(--dca-muted)', padding: '4px' } }, t('top.noVersions'))
                    : versions.map(function (v, vi) {
                      var vid = safeText(v.id, 'v-' + vi) || ('v-' + vi)
                      var vLabel = safeText(v.label, vid) || vid
                      var vNote = safeText(v.note, '')
                      return el('div', { key: vid, className: 'dca-ver-row' },
                        el('div', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                          el('strong', null, vLabel),
                          vNote ? el('span', { style: { marginLeft: '6px', color: 'var(--dca-muted)' } }, vNote) : null),
                        el('button', {
                          type: 'button',
                          className: 'dca-btn dca-btn-sm',
                          onClick: function () {
                            setVerOpen(false)
                            controller.restoreProjectVersion(vid)
                          },
                        }, t('top.restore')))
                    }))
                : null),

            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-ghost dca-btn-sm' + (!state.rightCollapsed ? ' dca-btn-ghost-on' : ''),
              'data-toggle-chat': 'true',
              'aria-expanded': !state.rightCollapsed ? 'true' : 'false',
              'aria-label': t('right.chatTab'),
              title: '查看后台对话记录',
              onClick: function () { controller.toggleRightCollapsed() },
            }, el(SvgMiniIcon, { name: 'chat', size: 13 }), el('span', { className: 'dca-btn-label' }, t('right.chatTab'))),

            proj.finalVideo && !isExporting
              ? el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm dca-mp4-ready-btn',
                'data-download-mp4': 'true',
                title: t('top.mp4DownloadTip'),
                'aria-label': t('top.mp4DownloadTip'),
                onClick: function () { controller.downloadFinalVideo() },
              }, el(SvgMiniIcon, { name: 'video-export', size: 13 }), el('span', { className: 'dca-btn-label' }, t('top.mp4Ready')))
              : null)),

        // 主体双栏（左：恒定高度状态条 + 画报/舞台 / 右：对话 + 原生轨迹时间线；窄屏自动切为右侧浮层抽屉）
        el('div', { className: 'dca-studio-body' },
          el('div', { ref: leftPaneRef, className: 'dca-left-pane', 'data-width-tier': leftTier },
            el(LiveTimelineBar, { t: t, state: state, project: proj, controller: controller }),
            proj.statusError ? el('div', { style: { padding: '8px 14px' } }, el('div', { className: 'dca-err' }, proj.statusError)) : null,
            stepBody),

          !state.rightCollapsed && !useOverlayDrawer
            ? el('div', { className: 'dca-splitter', onMouseDown: beginDragSplit, title: '拖动调整宽度' })
            : null,

          !state.rightCollapsed && useOverlayDrawer
            ? el('div', {
              className: 'dca-right-backdrop',
              'data-right-backdrop': 'true',
              onClick: function () { controller.setRightCollapsed(true) },
            })
            : null,

          !state.rightCollapsed
            ? el('aside', {
              className: 'dca-right-pane' + (useOverlayDrawer ? ' dca-right-pane-overlay' : ''),
              style: useOverlayDrawer ? undefined : { width: clampedRightW + 'px' },
              'data-right-pane': activeRightView,
            },
              el('div', { className: 'dca-right-head' },
                el('div', { className: 'dca-pod-tabs' },
                  el('button', {
                    type: 'button',
                    'data-right-tab': 'chat',
                    className: 'dca-pod-tab' + (activeRightView === 'chat' ? ' dca-pod-tab-on' : ''),
                    onClick: function () { setTrajErr(false); controller.setRightView('chat') },
                  }, el(SvgMiniIcon, { name: 'chat', size: 12 }), el('span', null, t('right.chatTab'))),
                  el('button', {
                    type: 'button',
                    'data-right-tab': 'trajectory',
                    className: 'dca-pod-tab' + (activeRightView === 'trajectory' ? ' dca-pod-tab-on' : ''),
                    onClick: function () { setTrajErr(false); controller.setRightView('trajectory') },
                  }, el(SvgMiniIcon, { name: 'timeline', size: 12 }), el('span', null, t('right.trajectoryTab')))),
                el('button', {
                  type: 'button',
                  className: 'dca-icon-btn',
                  title: t('right.collapse'),
                  'data-right-collapse': 'true',
                  onClick: function () { controller.toggleRightCollapsed() },
                }, el(SvgMiniIcon, { name: 'chevrons-right', size: 14 }))),
              el('div', { className: 'dca-right-body' }, rightContent))
            : null))
    }

    function CodeAnimationPanel(props) {
      if (React === undefined) return null
      var el = React.createElement
      var controller = (props && props.controller) || activeController
      if (!controller) return null
      var t = (props && typeof props.t === 'function') ? props.t : defaultTranslate
      var state = useStoreValue(controller.store)
      var _theme = React.useState(detectHostTheme)
      var theme = _theme[0]
      var setTheme = _theme[1]
      var _retry = React.useState(0)
      var retrySeq = _retry[0]
      var setRetrySeq = _retry[1]
      var rootRef = React.useRef ? React.useRef(null) : { current: null }
      var panelWidth = useElementWidth(rootRef)
      var panelTier = (props && props.widthTier) || resolveWidthTier(panelWidth)
      var isPanelNarrow = (props && props.panelNarrow !== undefined) ? Boolean(props.panelNarrow) : (panelWidth > 0 && panelWidth < 720)
      var ErrorBoundaryComp = React.useMemo(function () { return makeErrorBoundary('画面加载遇到小状况，已自动保护。') }, [])
      var PanelErrorBoundary = React.useMemo(function () { return makePanelErrorBoundary() }, [])

      React.useEffect(function () {
        try { controller.activate() } catch (err) {
          if (typeof console !== 'undefined' && typeof console.error === 'function') {
            console.error('[dsh-code-animation] activate failed:', err)
          }
        }
        var syncTheme = function () { setTheme(detectHostTheme()) }
        syncTheme()
        var obs = null
        if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
          try {
            obs = new MutationObserver(syncTheme)
            if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style', 'class'] })
            if (document.documentElement) obs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-ds-theme-source', 'data-theme', 'data-color-scheme', 'class'] })
          } catch (e) { obs = null }
        }
        var mql = null
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
          try {
            mql = window.matchMedia('(prefers-color-scheme: dark)')
            if (mql && typeof mql.addEventListener === 'function') mql.addEventListener('change', syncTheme)
          } catch (e) { mql = null }
        }
        return function () {
          if (obs) obs.disconnect()
          if (mql && typeof mql.removeEventListener === 'function') mql.removeEventListener('change', syncTheme)
        }
      }, [controller])

      var activeProj = projectById(state.app, state.app.activeProjectId)
      var showStudio = state.viewMode === 'studio' && Boolean(activeProj && activeProj.started === true)
      var draft = (state.app && state.app.launchDraft) || createLaunchDraft()

      var mainBody = showStudio
        ? el(StudioWorkspaceView, {
          t: t,
          state: state,
          project: activeProj,
          controller: controller,
          theme: theme,
          widthTier: props && props.widthTier ? props.widthTier : panelTier,
          panelWidth: panelWidth,
          isPanelNarrow: isPanelNarrow,
          renderSlot: props ? props.renderSlot : undefined,
          SessionProvider: props ? props.SessionProvider : undefined,
          ErrorBoundaryComp: ErrorBoundaryComp,
        })
        : el(LaunchpadView, { t: t, state: state, draft: draft, widthTier: panelTier, controller: controller })

      return el('div', {
        ref: rootRef,
        className: 'dca-root',
        'data-code-animation': 'panel',
        'data-theme': theme,
        'data-width-tier': panelTier,
        'data-panel-narrow': isPanelNarrow ? 'true' : 'false',
        role: 'region',
        'aria-label': t('panel.aria'),
      },
        PanelErrorBoundary
          ? el(PanelErrorBoundary, {
            key: 'panel-eb-' + retrySeq + '-' + (showStudio ? activeProj.id : 'launch'),
            onRetry: function () { setRetrySeq(function (n) { return n + 1 }) },
            onResetToLaunch: function () {
              setRetrySeq(function (n) { return n + 1 })
              try { controller.openLauncher() } catch (e) { /* noop */ }
            },
          }, mainBody)
          : mainBody,
        state.notice
          ? el('div', { className: 'dca-notice', role: 'status', onClick: function () { controller.clearNotice() } }, state.notice)
          : null)
    }

    function disposeHandle(h) {
      if (typeof h === 'function') h()
      else if (h && typeof h.dispose === 'function') h.dispose()
    }

    function mountSlot(slots, fn) {
      try {
        fn()
        return true
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[dsh-code-animation] slot mount failed', err)
        }
        return false
      }
    }

    function apply(ctx) {
      if (!ctx || React === undefined) return
      var slots = typeof ctx.get === 'function' ? ctx.get('slots') : undefined
      if (!slots || typeof slots.register !== 'function' || typeof slots.inject !== 'function') return

      var disposeStyles = insertStyles(CSS)
      if (typeof ctx.effect === 'function') {
        try { ctx.effect(function () { return disposeStyles }, 'code-animation: styles') } catch (e) { /* noop */ }
      }

      var locale = undefined
      try { locale = typeof ctx.get === 'function' ? ctx.get('locale') : undefined } catch (_e) { locale = undefined }
      if (locale && typeof locale.register === 'function') {
        var regDicts = function () {
          try { return locale.register(NS, DICTS) } catch (_err) {
            var disposers = []
            for (var lang in DICTS) {
              if (!Object.prototype.hasOwnProperty.call(DICTS, lang)) continue
              try {
                disposers.push(locale.register(NS, lang, DICTS[lang]))
              } catch (_inner) { /* keep existing HMR dictionary */ }
            }
            return function () {
              for (var i = 0; i < disposers.length; i += 1) {
                try { disposeHandle(disposers[i]) } catch (_d) { /* noop */ }
              }
            }
          }
        }
        try {
          if (typeof ctx.effect === 'function') ctx.effect(regDicts, 'code-animation: dicts')
          else regDicts()
        } catch (e) { /* noop */ }
      }

      var translate = bindTranslate(ctx)
      var controller = createController({
        get: function (name) {
          try { return ctx && typeof ctx.get === 'function' ? ctx.get(name) : undefined } catch (_e) { return undefined }
        },
        storage: safeStorage(),
        t: translate,
        translate: translate,
        onHostReset: function (handler) {
          if (typeof ctx.on === 'function') {
            try { return ctx.on('connection/reset', handler) } catch (e) { return function () {} }
          }
          return function () {}
        },
        onServiceReady: function (handler) {
          if (typeof ctx.on === 'function') {
            try { return ctx.on('internal/service', handler) } catch (e) { return function () {} }
          }
          return function () {}
        },
      })
      activeController = controller
      if (typeof ctx.effect === 'function') {
        try {
          ctx.effect(function () {
            return function () {
              controller.dispose()
              if (activeController === controller) activeController = null
            }
          }, 'code-animation: controller')
        } catch (e) { /* noop */ }
      }

      var injected = function () { return { controller: controller, t: translate } }

      // NOTE: Keep strictly two slot injection calls for DSH static compat checker!
      mountSlot(slots, function () {
        slots.inject('sidebar.panellist', function () {
          try {
            return slots.register({
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: PANEL_ORDER,
              label: function () { return translate('panel.title') },
            }, CodeAnimationIcon)
          } catch (err) {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[dsh-code-animation] register sidebar.panellist failed', err)
            }
            return undefined
          }
        })
      })

      mountSlot(slots, function () {
        slots.inject('main', function () {
          var offMain = undefined
          try {
            offMain = slots.register({
              name: 'main',
              key: PANEL_ID,
              inject: injected,
              children: { 'code-animation.stage-chat': { kind: 'single', scope: 'session' } },
            }, CodeAnimationPanel)
          } catch (err) {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[dsh-code-animation] register main failed', err)
            }
            return undefined
          }
          var offChild = undefined
          try {
            offChild = slots.register({
              name: STAGE_CHAT_SLOT,
            }, StageChatBody)
          } catch (childErr) {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[dsh-code-animation] register stage-chat child failed', childErr)
            }
          }
          return function () {
            disposeHandle(offChild)
            disposeHandle(offMain)
          }
        })
      })
    }

    exports.inject = ['slots']
    exports.apply = apply
    exports.__tests__ = {
      NS: NS,
      PANEL_ID: PANEL_ID,
      PANEL_ORDER: PANEL_ORDER,
      SLOTS: { panelIcon: SLOT_PANEL_ICON, main: SLOT_MAIN, stageChat: STAGE_CHAT_SLOT },
      ENTRY_MODES: ENTRY_MODES,
      FLOW_STEPS: FLOW_STEPS,
      ADVANCE_MODES: ADVANCE_MODES,
      ASPECT_PRESETS: ASPECT_PRESETS,
      DURATION_FEEL_PRESETS: DURATION_FEEL_PRESETS,
      PINPOINT_QUICK_CHIPS: PINPOINT_QUICK_CHIPS,
      IDEA_BLINDBOXES: IDEA_BLINDBOXES,
      SPARK_CATEGORIES: SPARK_CATEGORIES,
      VISUAL_REF_COMPOSITIONS: VISUAL_REF_COMPOSITIONS,
      VIBE_CATEGORIES: VIBE_CATEGORIES,
      VIBE_MOTION_ARCHETYPES: VIBE_MOTION_ARCHETYPES,
      STYLE_CARDS: STYLE_CARDS,
      DICTS: DICTS,
      CSS: CSS,
      defaultTranslate: defaultTranslate,
      projectLiveStudioTimeline: projectLiveStudioTimeline,
      detectClientModelTier: detectClientModelTier,
      buildEmpiricalSoftHints: buildEmpiricalSoftHints,
      buildSilentGuidanceBlock: buildSilentGuidanceBlock,
      composeStagePrompt: composeStagePrompt,
      formatSoundSpec: formatSoundSpec,
      formatStyleGuide: formatStyleGuide,
      buildFieldSourcesBlock: buildFieldSourcesBlock,
      buildRiskBudgetBlock: buildRiskBudgetBlock,
      sanitizeOutlineObj: sanitizeOutlineObj,
      sanitizeScriptObj: sanitizeScriptObj,
      normalizeClientOutline: normalizeClientOutline,
      normalizeClientScript: normalizeClientScript,
      normalizeAltAngles: normalizeAltAngles,
      enforceSingleClimaxChapters: enforceSingleClimaxChapters,
      enforceSingleClimaxScenes: enforceSingleClimaxScenes,
      normalizeCaptionTiming: normalizeCaptionTiming,
      computeRequiredReadSeconds: computeRequiredReadSeconds,
      normalizeFieldSources: normalizeFieldSources,
      normalizeSampleRef: normalizeSampleRef,
      normalizeRisks: normalizeRisks,
      resolveLatentPalette: resolveLatentPalette,
      resolveProjectPathVars: resolveProjectPathVars,
      createEmptyProject: createEmptyProject,
      createLaunchDraft: createLaunchDraft,
      emptySparkState: emptySparkState,
      generateClientProceduralSparks: generateClientProceduralSparks,
      normalizeStyleSnapshot: normalizeStyleSnapshot,
      emptyVibeStylesState: emptyVibeStylesState,
      generateClientProceduralVibeStyles: generateClientProceduralVibeStyles,
      STORAGE_FAV_STYLES: STORAGE_FAV_STYLES,
      computeStyleFingerprint: computeStyleFingerprint,
      findFavoriteForStyle: findFavoriteForStyle,
      normalizeFavoriteStyleEntry: normalizeFavoriteStyleEntry,
      mergeFavoriteStyleLists: mergeFavoriteStyleLists,
      buildCustomDnaPalette: buildCustomDnaPalette,
      buildCustomDnaSnapshot: buildCustomDnaSnapshot,
      emptyModelCatalog: emptyModelCatalog,
      normalizeModelSelection: normalizeModelSelection,
      normalizeModelCatalogResponse: normalizeModelCatalogResponse,
      resolveEffectiveLaunchModel: resolveEffectiveLaunchModel,
      filterModelCatalogGroups: filterModelCatalogGroups,
      filterProviderEfforts: filterProviderEfforts,
      generateProjectId: generateProjectId,
      joinProjectPath: joinProjectPath,
      projectDirOf: projectDirOf,
      isStepUnlocked: isStepUnlocked,
      isStepCompleted: isStepCompleted,
      projectStageBadge: projectStageBadge,
      startedProjectsOf: startedProjectsOf,
      resolveWidthTier: resolveWidthTier,
      deriveDistinctTitleFromInput: deriveDistinctTitleFromInput,
      arbitrateProjectIsolation: arbitrateProjectIsolation,
      normalizePathKey: normalizePathKey,
      emptyAppState: emptyAppState,
      normalizeAppState: normalizeAppState,
      activeProjectOf: activeProjectOf,
      projectById: projectById,
      createDraftStore: createDraftStore,
      safeText: safeText,
      createStore: createStore,
      makeErrorBoundary: makeErrorBoundary,
      makePanelErrorBoundary: makePanelErrorBoundary,
      createController: createController,
      formatTimecode: formatTimecode,
      detectHostTheme: detectHostTheme,
      normalizeReadableActAccent: normalizeReadableActAccent,
      CodeAnimationIcon: CodeAnimationIcon,
      SvgMiniIcon: SvgMiniIcon,
      SvgIcon: SvgIcon,
      VibeStyleMiniArt: VibeStyleMiniArt,
      StyleMiniArt: StyleMiniArt,
      SparkVisualRefArt: SparkVisualRefArt,
      summarizeTimelineProjection: summarizeTimelineProjection,
      TaskTreeList: TaskTreeList,
      TaskTreeTopbarPill: TaskTreeTopbarPill,
      LatentCanvasTransition: LatentCanvasTransition,
      CodeAnimationPanel: CodeAnimationPanel,
      StudioWorkspaceView: StudioWorkspaceView,
      LaunchpadView: LaunchpadView,
      LiveTimelineBar: LiveTimelineBar,
      OutlineDeckView: OutlineDeckView,
      ScriptBoardView: ScriptBoardView,
      StageTheaterView: StageTheaterView,
      StageChatBody: StageChatBody,
      StageChatView: StageChatView,
      StageTrajectoryView: StageTrajectoryView,
    }
    return module.exports
  },
})
