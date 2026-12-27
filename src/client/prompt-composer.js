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
