// ============================================================================
// lib/model-adapter.js · 后台隐形模型自适应 + 拆片灵感调料包 RAG
// ----------------------------------------------------------------------------
// 设计红线：
//   - 所有模型能力探测与提示词适配均在后台静默完成，绝不向用户 UI 暴露档位术语。
//   - 对旗舰强模型彻底松绑 WebGL2 / Three.js / Canvas 2D / SVG / 动力学排印创造力。
//   - 对轻量极速模型静默挂载 ./stage-sdk.js 解析物理弹簧与 2.5D 相机护航。
// ============================================================================

const AGILE_PATTERN = /(flash|lite|mini|haiku|nano|fast|turbo|7b|8b|9b|small)/i

export function normalizeModelLabel(modelInfo) {
  if (!modelInfo) return ''
  if (typeof modelInfo === 'string') return modelInfo.trim()
  if (typeof modelInfo === 'object') {
    return [modelInfo.provider, modelInfo.model, modelInfo.id, modelInfo.name]
      .filter((x) => typeof x === 'string' && x.trim())
      .join('/')
  }
  return ''
}

export function detectModelTier(modelInfo) {
  const label = normalizeModelLabel(modelInfo)
  if (!label) return 'flagship'
  if (AGILE_PATTERN.test(label)) return 'agile'
  return 'flagship'
}

const EMPIRICAL_SOFT_HINT_ITEMS = [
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

export function buildEmpiricalSoftHints(phase = 'stage', opts = {}) {
  if (phase === 'outline' || phase === 'script') return ''
  const symptomOnly = opts.symptomOnly === true
  if (symptomOnly) {
    const text = String(opts.pinpointContext || opts.symptomText || '').trim()
    if (!text) return ''
    const matched = EMPIRICAL_SOFT_HINT_ITEMS.filter((item) => item.keywords.some((kw) => text.includes(kw)))
    if (matched.length === 0) return ''
    return ['### 经验提示（参考用，可以不采纳，不需要解释）', ...matched.map((m) => m.text)].join('\n')
  }
  return ['### 经验提示（参考用，可以不采纳，不需要解释）', ...EMPIRICAL_SOFT_HINT_ITEMS.map((m) => m.text)].join('\n')
}

export function buildSilentModelGuidance(modelInfo, opts = {}) {
  const tier = detectModelTier(modelInfo)
  const phase = opts.phase || 'stage'

  if (tier === 'agile') {
    if (phase === 'outline' || phase === 'script') {
      return [
        '### 创作提速护航',
        '- 保持结构紧凑清晰，JSON 字段一次写准并落盘，避免重复重写或冗长铺陈。',
        '- 每幕聚焦 1 个鲜明视觉动作；屏幕字卡惜字如金（蓄势/运动幕大胆留空 ""，全片仅在破题或名场面/落版处放 1~3 句 <=14 字直白有力的点睛真话，严禁每幕硬凑散文腔伪金句）。',
      ].join('\n')
    }
    const hints = buildEmpiricalSoftHints(phase, { symptomOnly: false })
    const core = [
      '### 物理原语与确定性加速脚手架（已预装 `./stage-sdk.js`）',
      '- 可按需在 `stage/index.html` 中引入 `<script src="./stage-sdk.js"></script>` 复用零依赖工具：',
      '  - `StageSDK.mount({ title, duration, fps, width, height, acts, soundscape, autoplay: true, render(t, ctx) { ... } })` 自动挂载 `window.__STAGE__` 与父窗口拖拽桥接；',
      '  - `StageSDK.spring(localT, { stiffness, damping, from, to })` 解析解阻尼弹簧（零帧累加漂移，100% `seek(t)` 幂等）；',
      '  - `StageSDK.anticipate(u)`、`StageSDK.squashStretch(v)`、`StageSDK.arcPoint(p0, p1, u)`、`StageSDK.stagger(t, i, step)` 赋予可选物理弹性；',
      '  - `StageSDK.createCamera({ width, height, fov })` + `StageSDK.evalKeyframes(keyframes, t)` 打造纵深空间运镜；',
      '  - `StageSDK.createScore({ duration, bpm, seed })`（配 `StageSDK.music.scaleNotes`、`pad / pluck / glass / kick / riser / whoosh / vacuum / impact`）传入 `StageSDK.mount({ ..., score })` 即可一键获得立体声混响母带、拖拽采样级同步与 `renderAudioWav` 导出；',
      '  - `StageSDK.createRng(seed)` 取代 `Math.random()`，确保任意重跳画面完全一致。',
      '- 写完初版立即跑 `node tools/stage-verify.mjs --stream-frames --beats` 做节拍抽帧核对，收口后跑 `node tools/stage-export.mjs --out out/final.mp4` 输出高清 MP4 成片。',
    ]
    return hints ? `${core.join('\n')}\n\n${hints}` : core.join('\n')
  }

  // Flagship creative freedom: zero extra rules/soft-hints during normal creation
  if (phase === 'outline' || phase === 'script') {
    return [
      '### 叙事创意自由度',
      '- 先锚定人类观众看完能复述的唯一重点（`corePoint`）与唯一记忆名场面（`peakMoment`），让配角章节主动克制，为唯一高光让路。',
      '- 像商业广告导演一样构思一个令人眼前一亮的唯一视觉隐喻（Visual Motif），用光影反差、静默蓄势与连续变形讲故事，绝不写成平庸的 PPT 大纲。',
    ].join('\n')
  }
  const base = [
    '### 全栈连续时空创作授权',
    '- 你拥有完全的技术自由：可在**单一连续时空世界**中自由组合原生 **WebGL2 / GLSL 300 es 着色器**、**Canvas 2D 高密度物理粒子**、**SVG 连续路径形变**、**动力学巨型排印**与 **Web Audio API 程序化音景**（本地亦备有零依赖 `./stage-sdk.js` 供按需选用）。',
    '- 严禁拆成互不相连的静态 PPT 页，也无需依赖任何外部 CDN 资源；确保在离线本地 `http://127.0.0.1` 下零报错秒开，只需严格暴露最小确定性接口 `window.__STAGE__ = { version: 2, title, duration, fps, width, height, acts, seek(t), play(), pause() }`。',
  ].join('\n')
  if (phase === 'pinpoint') {
    const symptomHints = buildEmpiricalSoftHints(phase, {
      symptomOnly: true,
      pinpointContext: opts.pinpointContext || opts.symptomText || '',
    })
    return symptomHints ? `${base}\n\n${symptomHints}` : base
  }
  return base
}

export function buildInspirationRagBlock(packOrSnapshot, { styleId = 'apple_spatial', enabled = true } = {}) {
  if (enabled === false || !packOrSnapshot) return ''
  const patterns = Array.isArray(packOrSnapshot.patterns)
    ? packOrSnapshot.patterns
    : (packOrSnapshot.patterns && typeof packOrSnapshot.patterns === 'object'
      ? Object.values(packOrSnapshot.patterns)
      : [])
  const films = Array.isArray(packOrSnapshot.films)
    ? packOrSnapshot.films
    : (packOrSnapshot.films && typeof packOrSnapshot.films === 'object'
      ? Object.values(packOrSnapshot.films)
      : [])

  if (patterns.length === 0 && films.length === 0) return ''

  // Pick up to 3 inspiring cards tailored loosely to the vibe
  const wantedTags = {
    apple_spatial: ['light', 'sweep', 'macro', 'hero', 'reveal', 'rim'],
    precision_geek: ['spring', 'grid', 'ui', 'data', 'zoom'],
    kinetic_editorial: ['title', 'type', 'cut', 'contrast', 'color'],
    concept_morph: ['morph', 'diagram', 'flow', 'guide'],
    shader_cinema: ['particle', 'glow', 'volumetric', 'fluid', 'lyric'],
    custom_dna: ['hero', 'reveal', 'cut'],
  }[styleId] || ['hero', 'reveal']

  const scored = patterns.map((p) => {
    const blob = `${p.id || ''} ${p.name || ''} ${p.shot_category || ''} ${p.whenToUse || ''}`.toLowerCase()
    let score = p.status === 'verified' ? 2 : 0
    for (const kw of wantedTags) {
      if (blob.includes(kw)) score += 3
    }
    return { p, score }
  })
  scored.sort((a, b) => b.score - a.score)
  const topPatterns = scored.slice(0, 3).map((x) => x.p)

  const lines = ['### 镜头灵感调料包（可选参考，自由吸收美学精髓，切勿机械照搬）']
  if (topPatterns.length > 0) {
    for (const p of topPatterns) {
      const tip = String(p.whenToUse || p.oneLine || '').replace(/\s+/g, ' ').trim().slice(0, 90)
      lines.push(`- **${p.name || p.id}**：${tip || '注重主体轮廓光引导与柔和推进节奏'}`)
    }
  }
  const filmTips = []
  for (const f of films.slice(0, 2)) {
    const learnings = Array.isArray(f.learnings) ? f.learnings : (f.meta?.top_learnings || [])
    if (Array.isArray(learnings) && learnings.length > 0) {
      filmTips.push(String(learnings[0]).slice(0, 90))
    }
  }
  if (filmTips.length > 0) {
    lines.push(`- **佳片节奏参考**：${filmTips.join('；')}`)
  }

  const thr = packOrSnapshot.thresholds
  if (thr && Array.isArray(thr.shotDurationRange) && thr.shotDurationRange.length === 2) {
    lines.push(`- **参考光学与节奏范围**：单镜呼吸感约 ${thr.shotDurationRange[0]}–${thr.shotDurationRange[1]}s，近黑像素建议控制在 ${Math.round((thr.nearBlackMaxRatio || 0.35) * 100)}% 以内以保证画面通透。`)
  }
  return lines.join('\n')
}
