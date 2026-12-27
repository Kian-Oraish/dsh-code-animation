// ============================================================================
// lib/story-engine.js · 多入口 AIGC 故事拆解、风格预设与双向原子同步引擎
// ============================================================================
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const STYLE_PRESETS = [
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

export function stylePresetById(id) {
  return STYLE_PRESETS.find((s) => s.id === id) || STYLE_PRESETS[0]
}

function cleanText(v, fallback = '') {
  return typeof v === 'string' ? v.trim() : fallback
}

function clampNum(v, min, max, fallback) {
  const n = Number(v)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function sanitizePalette(raw, fallback) {
  const arr = Array.isArray(raw) ? raw : []
  const hexes = arr
    .map((c) => cleanText(String(c || '')))
    .filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(c))
  if (hexes.length >= 2) return hexes.slice(0, 6)
  return (Array.isArray(fallback) && fallback.length >= 2 ? fallback : STYLE_PRESETS[0].palette).slice()
}

export function normalizeAltAngles(raw) {
  const arr = Array.isArray(raw) ? raw : []
  const out = []
  for (let i = 0; i < arr.length && out.length < 2; i += 1) {
    const it = arr[i]
    if (typeof it === 'string') {
      const angle = cleanText(it)
      if (!angle) continue
      out.push({ id: `angle-${out.length + 1}`, label: angle.slice(0, 10), angle })
      continue
    }
    if (!it || typeof it !== 'object' || Array.isArray(it)) continue
    const label = cleanText(it.label)
    const angle = cleanText(it.angle)
    if (!label && !angle) continue
    out.push({
      id: cleanText(it.id) || `angle-${out.length + 1}`,
      label: label || angle.slice(0, 10),
      angle: angle || label,
    })
  }
  return out
}

export function enforceSingleClimaxChapters(chapters) {
  if (!Array.isArray(chapters) || chapters.length === 0) return []
  const marked = []
  for (let i = 0; i < chapters.length; i += 1) {
    if (chapters[i] && chapters[i].isClimax === true) marked.push(i)
  }
  let climaxIdx = 0
  if (marked.length === 1) {
    climaxIdx = marked[0]
  } else if (marked.length > 1) {
    climaxIdx = marked[0]
    let bestW = Number(chapters[climaxIdx]?.weight ?? 1)
    for (let k = 1; k < marked.length; k += 1) {
      const idx = marked[k]
      const w = Number(chapters[idx]?.weight ?? 1)
      if (w >= bestW) { bestW = w; climaxIdx = idx }
    }
  } else {
    const firstW = Number(chapters[0]?.weight ?? 1)
    const allEqual = chapters.every((ch) => Number(ch?.weight ?? 1) === firstW)
    if (allEqual) {
      climaxIdx = chapters.length >= 3 ? chapters.length - 2 : (chapters.length === 2 ? 1 : 0)
    } else {
      let bestW = firstW
      climaxIdx = 0
      for (let i = 1; i < chapters.length; i += 1) {
        const w = Number(chapters[i]?.weight ?? 1)
        if (w >= bestW) { bestW = w; climaxIdx = i }
      }
    }
  }
  return chapters.map((ch, idx) => {
    const isClimax = idx === climaxIdx
    const rawRole = cleanText(ch?.role)
    return {
      ...ch,
      role: isClimax ? (rawRole || '全片名场面') : rawRole,
      isClimax,
    }
  })
}

export function enforceSingleClimaxScenes(scenes) {
  if (!Array.isArray(scenes) || scenes.length === 0) return []
  const marked = []
  for (let i = 0; i < scenes.length; i += 1) {
    if (scenes[i] && scenes[i].isClimax === true) marked.push(i)
  }
  let climaxIdx = 0
  if (marked.length === 1) {
    climaxIdx = marked[0]
  } else if (marked.length > 1) {
    climaxIdx = marked[0]
    let bestSec = Number(scenes[climaxIdx]?.estSeconds ?? 0)
    for (let k = 1; k < marked.length; k += 1) {
      const idx = marked[k]
      const sec = Number(scenes[idx]?.estSeconds ?? 0)
      if (sec >= bestSec) { bestSec = sec; climaxIdx = idx }
    }
  } else {
    const roleHit = scenes.findIndex((sc) => /高潮|名场面|climax|peak|爆发/i.test(cleanText(sc?.role)))
    if (roleHit >= 0) {
      climaxIdx = roleHit
    } else {
      climaxIdx = scenes.length >= 3 ? scenes.length - 2 : (scenes.length === 2 ? 1 : 0)
    }
  }
  return scenes.map((sc, idx) => ({
    ...sc,
    isClimax: idx === climaxIdx,
  }))
}

export function normalizeOutline(raw, defaults = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const preset = stylePresetById(defaults.styleId || src.styleId)
  const snapPal = defaults.styleSnapshot && Array.isArray(defaults.styleSnapshot.palette) && defaults.styleSnapshot.palette.length >= 2
    ? defaults.styleSnapshot.palette
    : preset.palette
  const rawChapters = Array.isArray(src.chapters) ? src.chapters : []
  const chapters = rawChapters
    .map((ch, idx) => {
      if (typeof ch === 'string') {
        return {
          id: `ch-${idx + 1}`,
          title: ch.slice(0, 28) || `第 ${idx + 1} 章`,
          mood: '起势',
          role: '',
          isClimax: false,
          summary: ch,
          weight: 1,
        }
      }
      const c = ch && typeof ch === 'object' ? ch : {}
      return {
        id: cleanText(c.id) || `ch-${idx + 1}`,
        title: cleanText(c.title) || `第 ${idx + 1} 章`,
        mood: cleanText(c.mood) || (idx === 0 ? '引入' : idx === rawChapters.length - 1 ? '落版' : '推进'),
        role: cleanText(c.role),
        isClimax: c.isClimax === true,
        summary: cleanText(c.summary),
        weight: clampNum(c.weight, 0.5, 4, 1),
      }
    })
    .filter((c) => c.title || c.summary)

  if (chapters.length === 0) {
    chapters.push(
      { id: 'ch-1', title: '开场悬念', mood: '唤醒', role: '反差破题', isClimax: false, summary: '用一个反差画面瞬间抓住注意力。', weight: 1 },
      { id: 'ch-2', title: '核心演绎', mood: '高能', role: '全片名场面', isClimax: true, summary: '让主角连续形变，直观演出关键亮点。', weight: 1.5 },
      { id: 'ch-3', title: '余韵落版', mood: '沉淀', role: '克制余韵', isClimax: false, summary: '镜头拉远留白，金句定格收尾。', weight: 1 },
    )
  }

  return {
    title: cleanText(src.title) || cleanText(defaults.title) || '未命名灵感短片',
    hook: cleanText(src.hook) || chapters[0].summary || '一句话点亮全片视觉悬念',
    corePoint: cleanText(src.corePoint),
    peakMoment: cleanText(src.peakMoment),
    visualMotif: cleanText(src.visualMotif) || '一枚随情绪不断形变的柔和光核',
    palette: sanitizePalette(src.palette, snapPal),
    altAngles: normalizeAltAngles(src.altAngles),
    chapters: enforceSingleClimaxChapters(chapters),
  }
}

export function normalizeCaptionTiming(rawTiming, onScreenText) {
  if (!onScreenText || !String(onScreenText).trim()) return 'none'
  if (rawTiming === 'after_settle' || rawTiming === 'lead_in' || rawTiming === 'hold_end') return rawTiming
  return 'after_settle'
}

export function computeRequiredReadSeconds(onScreenText) {
  const charCount = String(onScreenText || '').replace(/\s+/g, '').length
  if (charCount === 0) return 0
  return Number((0.2 * charCount + 0.5).toFixed(2))
}

function normalizeHoldSeconds(rawHold, estSeconds) {
  const h = Number(rawHold)
  if (!Number.isFinite(h) || h <= 0) return 0
  const est = Number(estSeconds)
  const cap = (Number.isFinite(est) && est > 0) ? Math.min(15, est) : 15
  return Number(Math.min(cap, h).toFixed(1))
}

export function normalizeScript(raw, defaults = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const preset = stylePresetById(src.styleId || defaults.styleId)
  const snap = defaults.styleSnapshot && typeof defaults.styleSnapshot === 'object' ? defaults.styleSnapshot : null
  const defaultWorld = cleanText(snap?.visualWorldHint) || preset.visualWorldHint
  const defaultSound = cleanText(snap?.soundHint) || preset.soundHint
  const rawScenes = Array.isArray(src.scenes) ? src.scenes : []
  const scenes = rawScenes
    .map((sc, idx) => {
      const s = sc && typeof sc === 'object' ? sc : {}
      const estSeconds = Number(clampNum(s.estSeconds, 1.5, 30, 4).toFixed(1))
      const onScreenText = cleanText(s.onScreenText)
      const out = {
        id: cleanText(s.id) || `sc-${idx + 1}`,
        chapterTitle: cleanText(s.chapterTitle) || `第 ${idx + 1} 幕`,
        role: cleanText(s.role),
        isClimax: s.isClimax === true,
        estSeconds,
        stateChange: cleanText(s.stateChange),
        visualAction: cleanText(s.visualAction),
        onScreenText,
        captionTiming: normalizeCaptionTiming(s.captionTiming, onScreenText),
        holdSeconds: normalizeHoldSeconds(s.holdSeconds, estSeconds),
        contrastSetup: cleanText(s.contrastSetup),
        cameraMove: cleanText(s.cameraMove) || '缓慢推近，带轻微阻尼回稳',
        transitionToNext: cleanText(s.transitionToNext) || (idx === rawScenes.length - 1 ? '柔和定格留白' : '主角形变衔接下一幕'),
      }
      const soundCue = cleanText(s.soundCue)
      if (soundCue) out.soundCue = soundCue
      return out
    })
    .filter((s) => s.chapterTitle || s.visualAction || s.onScreenText)

  if (scenes.length === 0) {
    scenes.push(
      {
        id: 'sc-1',
        chapterTitle: '开场唤醒',
        role: '蓄压铺垫',
        isClimax: false,
        estSeconds: 4,
        stateChange: '',
        visualAction: '暗调纵深空间里，柔和光核蓄力切入并点亮周围粒子。',
        onScreenText: '',
        captionTiming: normalizeCaptionTiming('none', ''),
        holdSeconds: 0,
        contrastSetup: '',
        cameraMove: '远景缓推至中景',
        transitionToNext: '光核向右加速牵引进入核心空间',
      },
      {
        id: 'sc-2',
        chapterTitle: '核心演绎',
        role: '名场面爆发',
        isClimax: true,
        estSeconds: 5,
        stateChange: '',
        visualAction: '散乱元素围绕光核错峰归位，层层展开关键结构。',
        onScreenText: '化繁为简 · 丝滑成片',
        captionTiming: normalizeCaptionTiming('after_settle', '化繁为简 · 丝滑成片'),
        holdSeconds: 1.2,
        contrastSetup: '爆发前短暂静默收暗，随即破光展开全貌',
        cameraMove: '环绕微升跟随主角',
        transitionToNext: '画面微暗蓄势后拉远揭示全貌',
      },
      {
        id: 'sc-3',
        chapterTitle: '定格落版',
        role: '余韵落版',
        isClimax: false,
        estSeconds: 4,
        stateChange: '',
        visualAction: '光核柔和收束为极简标识，大片干净呼吸留白。',
        onScreenText: '所想即所映',
        captionTiming: normalizeCaptionTiming('hold_end', '所想即所映'),
        holdSeconds: 1.5,
        contrastSetup: '',
        cameraMove: '平稳拉远稳稳停住',
        transitionToNext: '柔和定格留白',
      },
    )
  }

  const normalizedScenes = enforceSingleClimaxScenes(scenes)
  const summed = Number(normalizedScenes.reduce((acc, s) => acc + s.estSeconds, 0).toFixed(1))
  const durationMode = src.durationMode === 'fixed' ? 'fixed' : 'natural'
  const totalDuration = durationMode === 'fixed'
    ? Number(clampNum(src.totalDuration, 3, 180, summed).toFixed(1))
    : summed

  const outlineFallback = defaults.outline && typeof defaults.outline === 'object' ? defaults.outline : null
  const normalized = {
    title: cleanText(src.title) || cleanText(defaults.title) || '未命名灵感短片',
    corePoint: cleanText(src.corePoint) || cleanText(outlineFallback?.corePoint),
    peakMoment: cleanText(src.peakMoment) || cleanText(outlineFallback?.peakMoment),
    totalDuration,
    durationMode,
    styleId: cleanText(src.styleId) || preset.id,
    visualWorld: cleanText(src.visualWorld) || defaultWorld,
    soundscape: cleanText(src.soundscape) || defaultSound,
    scenes: normalizedScenes,
  }
  if (cleanText(src.aspectRatio)) normalized.aspectRatio = cleanText(src.aspectRatio)
  if (Number(src.width) > 0) normalized.width = Number(src.width)
  if (Number(src.height) > 0) normalized.height = Number(src.height)
  if (Number(src.fps) > 0) normalized.fps = Number(src.fps)
  return defaults.projectMeta ? enforceProjectSystemFields(normalized, defaults.projectMeta) : normalized
}

export function enforceProjectSystemFields(scriptObj, projectMeta) {
  if (!scriptObj || typeof scriptObj !== 'object' || Array.isArray(scriptObj)) return scriptObj
  if (!projectMeta || typeof projectMeta !== 'object' || Array.isArray(projectMeta)) return scriptObj
  const next = { ...scriptObj }
  const metaStyleId = cleanText(projectMeta.styleId)
  if (metaStyleId) next.styleId = metaStyleId
  if (projectMeta.durationMode === 'fixed' || projectMeta.durationMode === 'natural') {
    next.durationMode = projectMeta.durationMode
  }
  const targetDur = Number(projectMeta.targetDuration)
  if (next.durationMode === 'fixed' && Number.isFinite(targetDur) && targetDur > 0) {
    next.totalDuration = Number(targetDur.toFixed(1))
  }
  if (Object.prototype.hasOwnProperty.call(next, 'aspectRatio') && cleanText(projectMeta.aspectRatio)) {
    next.aspectRatio = cleanText(projectMeta.aspectRatio)
  }
  if (Object.prototype.hasOwnProperty.call(next, 'width') && Number(projectMeta.width) > 0) {
    next.width = Number(projectMeta.width)
  }
  if (Object.prototype.hasOwnProperty.call(next, 'height') && Number(projectMeta.height) > 0) {
    next.height = Number(projectMeta.height)
  }
  if (Object.prototype.hasOwnProperty.call(next, 'fps') && Number(projectMeta.fps) > 0) {
    next.fps = Number(projectMeta.fps) === 30 ? 30 : 60
  }
  return next
}

function parseTimeRangeSeconds(cell) {
  const txt = String(cell || '')
  const m = txt.match(/(\d+(?:\.\d+)?)\s*[–—\-~到至]\s*(\d+(?:\.\d+)?)\s*s?/i)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[2])
    if (Number.isFinite(a) && Number.isFinite(b) && b > a) {
      return Number(clampNum(b - a, 1.5, 30, 4).toFixed(1))
    }
  }
  const single = txt.match(/(\d+(?:\.\d+)?)\s*s|(\d+(?:\.\d+)?)\s*秒/i)
  if (single) {
    return Number(clampNum(single[1] || single[2], 1.5, 30, 4).toFixed(1))
  }
  return null
}

function extractPaletteFromText(text, fallback) {
  const matches = String(text || '').match(/#[0-9a-fA-F]{6}\b/g)
  if (!matches) return fallback
  const uniq = [...new Set(matches.map((h) => h.toUpperCase()))]
  return uniq.length >= 2 ? uniq.slice(0, 6) : fallback
}

function extractShortTitle(text, fallback = '灵感短片') {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  for (const line of lines) {
    if (line.startsWith('#')) return line.replace(/^#+\s*/, '').replace(/[《》【】]/g, '').trim().slice(0, 40)
  }
  const first = lines[0] || ''
  return first.replace(/^[【\[].*?[】\]]\s*/, '').slice(0, 32) || fallback
}

function condenseLine(text, maxLen = 14) {
  const cleaned = String(text || '')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned.length <= maxLen) return cleaned
  const clause = cleaned.split(/[，。；！？、,.;!?]/)[0].trim()
  if (clause.length >= 2 && clause.length <= maxLen) return clause
  return cleaned.slice(0, maxLen)
}

function estimateSecondsFromText(text, idx) {
  const len = String(text || '').replace(/\s+/g, '').length
  const base = idx === 0 ? 3.5 : 4
  const extra = Math.min(4.5, Math.floor(len / 28) * 0.5)
  return Number((base + extra).toFixed(1))
}

function parseTreatmentTable(text, styleId) {
  const lines = String(text || '').split(/\r?\n/)
  const scenes = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim())
    if (cells.length < 3) continue
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue
    const headerRow = /^(片段|镜号|镜头|幕次|scene|shot|id|seg)/i.test(cells[0])
    if (headerRow) continue

    // Detect segment / shot rows (e.g. | S01 | 开场微距光核 | 0–3.5s | ... |)
    const idCell = cells[0]
    let dur = null
    for (const c of cells) {
      if (/\d+(?:\.\d+)?\s*[–—\-~到至]\s*\d+(?:\.\d+)?\s*s/i.test(c) || /\d+(?:\.\d+)?\s*(?:s|秒)/i.test(c)) {
        const parsed = parseTimeRangeSeconds(c)
        if (parsed !== null) { dur = parsed; break }
      }
    }
    const contentCell = cells[1] || cells[2] || ''
    const camCell = cells.find((c) => /推|拉|摇|移|环绕|跟|俯|仰|微距|全景|特写|push|pull|pan|orbit|zoom/i.test(c)) || ''
    const transCell = cells.find((c) => /切|溶解|转场|擦除|形变|闪|定格|cut|dissolve|wipe|morph/i.test(c)) || ''
    if (!contentCell) continue
    scenes.push({
      id: `sc-${scenes.length + 1}`,
      chapterTitle: `${idCell.replace(/[#|]/g, '').trim()} · ${condenseLine(contentCell, 10)}`,
      estSeconds: dur ?? estimateSecondsFromText(contentCell, scenes.length),
      visualAction: contentCell,
      onScreenText: condenseLine(contentCell, 14),
      cameraMove: camCell && camCell !== contentCell ? camCell : '缓慢推近，带轻微阻尼回稳',
      transitionToNext: transCell && transCell !== contentCell ? transCell : '丝滑形变衔接下一幕',
    })
  }
  if (scenes.length === 0) return null

  const title = extractShortTitle(text, '导入脚本短片')
  const preset = stylePresetById(styleId)
  const palette = extractPaletteFromText(text, preset.palette)
  const motifMatch = String(text).match(/(?:视觉主角|主角|母题)[：:\s]+([^\n]{3,60})/)
  const worldParts = [motifMatch ? `主角：${motifMatch[1].trim()}` : '', preset.visualWorldHint].filter(Boolean)

  return normalizeScript({
    title,
    durationMode: 'natural',
    styleId,
    visualWorld: `${worldParts.join('；')}（色盘 ${palette.slice(0, 4).join(' / ')}）`,
    soundscape: preset.soundHint,
    scenes,
  })
}

function splitMarkdownSections(text) {
  const lines = String(text || '').split(/\r?\n/)
  const sections = []
  let current = null
  for (const line of lines) {
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/)
    if (hMatch) {
      const level = hMatch[1].length
      const heading = hMatch[2].trim()
      if (level === 1 && !current && sections.length === 0) {
        continue
      }
      if (current && (current.title || current.body.length > 0)) sections.push(current)
      current = { title: heading, body: [] }
    } else if (/^\s*(?:\d+[\.\、\)]\s+|[-*•]\s+)/.test(line) && !current) {
      const cleanItem = line.replace(/^\s*(?:\d+[\.\、\)]\s+|[-*•]\s+)/, '').trim()
      if (cleanItem) sections.push({ title: condenseLine(cleanItem, 16), body: [cleanItem] })
    } else if (line.trim()) {
      if (!current) current = { title: '', body: [] }
      current.body.push(line.trim())
    }
  }
  if (current && (current.title || current.body.length > 0)) sections.push(current)
  return sections
}

export function parseStoryImport({
  text = '',
  fileName = '',
  targetKind = 'auto',
  styleId = 'apple_spatial',
} = {}) {
  const raw = String(text || '').trim()
  if (!raw) {
    return { ok: false, error: '导入内容为空，请先粘贴文字或选择文档' }
  }
  const preset = stylePresetById(styleId)
  const palette = extractPaletteFromText(raw, preset.palette)

  // 1) Try JSON direct parsing
  if (raw.startsWith('{') || raw.startsWith('[') || /\.json$/i.test(fileName)) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (Array.isArray(parsed.scenes) || targetKind === 'script') {
          const script = normalizeScript(parsed, { styleId })
          return { ok: true, kind: 'script', source: 'json', data: script }
        }
        const outline = normalizeOutline(parsed, { styleId })
        return { ok: true, kind: 'outline', source: 'json', data: outline }
      }
      if (Array.isArray(parsed)) {
        if (targetKind === 'script') {
          return { ok: true, kind: 'script', source: 'json', data: normalizeScript({ scenes: parsed }, { styleId }) }
        }
        return { ok: true, kind: 'outline', source: 'json', data: normalizeOutline({ chapters: parsed }, { styleId }) }
      }
    } catch {
      if (/\.json$/i.test(fileName)) {
        return { ok: false, error: 'JSON 文档格式有误，请检查括号与引号后重试' }
      }
    }
  }

  // 2) Detect legacy TREATMENT.md or explicit script markdown
  const looksLikeTreatmentTable = /\|\s*(?:S0\d|片段|镜号|镜头|\d+)\s*\|/i.test(raw)
  const looksLikeScript = targetKind === 'script' ||
    /TREATMENT/i.test(fileName) ||
    looksLikeTreatmentTable ||
    /(?:^|\n)\s*(?:#+\s*)?(?:第\s*\d+\s*幕|Scene\s*\d+|镜头\s*\d+)/i.test(raw)

  if (looksLikeScript && targetKind !== 'outline') {
    const tableParsed = parseTreatmentTable(raw, styleId)
    if (tableParsed) {
      return { ok: true, kind: 'script', source: 'treatment_table', data: tableParsed }
    }
    const secs = splitMarkdownSections(raw)
    const scenes = (secs.length > 0 ? secs : raw.split(/\n{2,}/).filter(Boolean).map((p) => ({ title: '', body: [p.trim()] })))
      .slice(0, 10)
      .map((sec, idx) => {
        const bodyText = sec.body.join(' ').trim() || sec.title
        const dur = parseTimeRangeSeconds(`${sec.title} ${bodyText}`) ?? estimateSecondsFromText(bodyText, idx)
        const textMatch = bodyText.match(/(?:字卡|字幕|屏幕文字|金句|文案)[：:\s]+["“「]?([^"”」\n]{1,28})/)
        const camMatch = bodyText.match(/(?:运镜|镜头运动|机位)[：:\s]+([^\n。；;]{2,36})/)
        const transMatch = bodyText.match(/(?:转场|衔接)[：:\s]+([^\n。；;]{2,36})/)
        const soundMatch = bodyText.match(/(?:声效|音效|发声点|声画卡点)[：:\s]+([^\n。；;]{2,60})/)
        const sceneObj = {
          id: `sc-${idx + 1}`,
          chapterTitle: sec.title || `第 ${idx + 1} 幕`,
          estSeconds: dur,
          visualAction: bodyText,
          onScreenText: textMatch ? textMatch[1].trim() : condenseLine(sec.title || bodyText, 14),
          cameraMove: camMatch ? camMatch[1].trim() : (idx === 0 ? '缓慢推近建立空间感' : '跟随主角平滑推进'),
          transitionToNext: transMatch ? transMatch[1].trim() : (idx === secs.length - 1 ? '柔和定格留白' : '主角形变衔接下一幕'),
        }
        if (soundMatch) sceneObj.soundCue = soundMatch[1].trim()
        return sceneObj
      })
    return {
      ok: true,
      kind: 'script',
      source: 'markdown_script',
      data: normalizeScript({
        title: extractShortTitle(raw, fileName ? fileName.replace(/\.[^.]+$/, '') : '导入脚本'),
        durationMode: 'natural',
        styleId,
        visualWorld: preset.visualWorldHint,
        soundscape: preset.soundHint,
        scenes,
      }),
    }
  }

  // 3) Parse as Outline chapters
  const secs = splitMarkdownSections(raw)
  let chapters = []
  if (secs.length >= 2) {
    chapters = secs.slice(0, 8).map((sec, idx) => {
      const summary = sec.body.join(' ').trim() || sec.title
      return {
        id: `ch-${idx + 1}`,
        title: sec.title || condenseLine(summary, 16) || `第 ${idx + 1} 章`,
        mood: idx === 0 ? '引入' : (idx === secs.length - 1 ? '落版' : '推进'),
        summary,
        weight: 1,
      }
    })
  } else {
    const blocks = raw
      .split(/\n{2,}|\n(?=\s*(?:\d+[\.\、\)]|[-*•]))/)
      .map((b) => b.replace(/^\s*(?:\d+[\.\、\)]\s+|[-*•]\s+)/, '').trim())
      .filter(Boolean)
    const usable = blocks.length > 1 ? blocks : raw.split(/[。！？]/).map((s) => s.trim()).filter((s) => s.length >= 4)
    chapters = usable.slice(0, 6).map((b, idx) => ({
      id: `ch-${idx + 1}`,
      title: condenseLine(b, 14) || `第 ${idx + 1} 章`,
      mood: idx === 0 ? '引入' : (idx === usable.length - 1 ? '落版' : '推进'),
      summary: b,
      weight: 1,
    }))
  }

  const title = extractShortTitle(raw, fileName ? fileName.replace(/\.[^.]+$/, '') : '导入大纲')
  const outline = normalizeOutline({
    title,
    hook: chapters[0]?.summary || title,
    visualMotif: '一枚随故事节奏连续演变的核心几何光体',
    palette,
    chapters,
  }, { styleId })

  return { ok: true, kind: 'outline', source: 'markdown_outline', data: outline }
}

function writeJsonAtomic(filePath, value) {
  mkdirSync(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8')
  renameSync(tmp, filePath)
}

function readJsonSafe(filePath) {
  if (!existsSync(filePath)) return null
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

export function readStoryAssets(workspaceDir) {
  const stageDir = join(workspaceDir, 'stage')
  const projectMeta = readJsonSafe(join(stageDir, 'project.json'))
  const outline = readJsonSafe(join(stageDir, 'OUTLINE.json'))
  const rawScript = readJsonSafe(join(stageDir, 'SCRIPT.json'))
  let script = rawScript
  if (script && typeof script === 'object' && outline && typeof outline === 'object') {
    const patch = {}
    if (!cleanText(script.corePoint) && cleanText(outline.corePoint)) patch.corePoint = cleanText(outline.corePoint)
    if (!cleanText(script.peakMoment) && cleanText(outline.peakMoment)) patch.peakMoment = cleanText(outline.peakMoment)
    if (Object.keys(patch).length > 0) script = { ...script, ...patch }
  }
  if (script && projectMeta) {
    script = enforceProjectSystemFields(script, projectMeta)
  }
  return { outline, script }
}

const VALID_FIELD_SOURCES = ['user', 'sample', 'default']

export function normalizeMetaFieldSources(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const pick = (v) => (VALID_FIELD_SOURCES.includes(v) ? v : 'default')
  return {
    rawInput: pick(src.rawInput),
    style: pick(src.style),
    aspectRatio: pick(src.aspectRatio),
    durationFeel: pick(src.durationFeel),
  }
}

export function normalizeMetaSampleRef(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out = {
    sparkId: cleanText(raw.sparkId),
    motifId: cleanText(raw.motifId),
    heroType: cleanText(raw.heroType),
    mechanismId: cleanText(raw.mechanismId),
    paletteId: cleanText(raw.paletteId),
    vibeId: cleanText(raw.vibeId),
    source: cleanText(raw.source),
    vibeSource: cleanText(raw.vibeSource),
    modelLabel: cleanText(raw.modelLabel),
    minSeconds: Math.max(0, Math.round(Number(raw.minSeconds) || 0)),
    edited: raw.edited === true,
  }
  if (!out.sparkId && !out.motifId && !out.vibeId && !out.mechanismId && !out.heroType) return null
  return out
}

export function normalizeMetaRisks(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const item of raw) {
    const r = cleanText(String(item || ''))
    if (!r || seen.has(r)) continue
    seen.add(r)
    out.push(r)
  }
  return out
}

function normalizeMetaModelSelection(raw) {
  if (!raw || typeof raw !== 'object') return null
  const provider = cleanText(raw.provider)
  const model = cleanText(raw.model)
  if (!provider || !model) return null
  const out = { provider, model }
  const effort = cleanText(raw.reasoningEffort)
  if (effort) out.reasoningEffort = effort
  const modelName = cleanText(raw.modelName)
  if (modelName) out.modelName = modelName
  const providerName = cleanText(raw.providerName)
  if (providerName) out.providerName = providerName
  return out
}

export function normalizeMetaStyleSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = cleanText(raw.id)
  const title = cleanText(raw.title)
  if (!id && !title) return null
  const baseStyleId = cleanText(raw.baseStyleId) || (STYLE_PRESETS.some((s) => s.id === id) ? id : 'apple_spatial')
  const preset = stylePresetById(baseStyleId)
  return {
    id: id || preset.id,
    baseStyleId: preset.id,
    category: cleanText(raw.category) || preset.category || 'tech',
    title: title || preset.title,
    vibe: cleanText(raw.vibe) || preset.vibe,
    motionTag: cleanText(raw.motionTag) || preset.motionTag || '弹性缓动',
    motionArchetype: cleanText(raw.motionArchetype) || preset.motionArchetype || 'bento_spring',
    palette: sanitizePalette(raw.palette, preset.palette),
    visualWorldHint: cleanText(raw.visualWorldHint) || preset.visualWorldHint,
    motionPhysicsHint: cleanText(raw.motionPhysicsHint) || preset.motionPhysicsHint || '',
    cameraTransitionHint: cleanText(raw.cameraTransitionHint) || preset.cameraTransitionHint || '',
    typographyHint: cleanText(raw.typographyHint) || preset.typographyHint || '',
    soundHint: cleanText(raw.soundHint) || preset.soundHint,
  }
}

export function upsertProjectMeta(workspaceDir, patch = {}) {
  const stageDir = join(workspaceDir, 'stage')
  mkdirSync(stageDir, { recursive: true })
  const metaPath = join(stageDir, 'project.json')
  const existing = readJsonSafe(metaPath) || {}
  const nowIso = new Date().toISOString()

  const patchTitle = cleanText(patch.title)
  const existingTitle = cleanText(existing.title)
  const nextTitle = (patchTitle && (patchTitle !== '未命名灵感短片' || !existingTitle))
    ? patchTitle
    : (existingTitle || '未命名灵感短片')
  const nextModelSelection = patch.modelSelection !== undefined
    ? (normalizeMetaModelSelection(patch.modelSelection) || normalizeMetaModelSelection(existing.modelSelection))
    : normalizeMetaModelSelection(existing.modelSelection)
  const nextStyleSnapshot = patch.styleSnapshot !== undefined
    ? (patch.styleSnapshot === null ? null : (normalizeMetaStyleSnapshot(patch.styleSnapshot) || normalizeMetaStyleSnapshot(existing.styleSnapshot)))
    : normalizeMetaStyleSnapshot(existing.styleSnapshot)

  const nextDurationMode = (patch.durationMode || existing.durationMode) === 'fixed' ? 'fixed' : 'natural'
  const nextTargetDuration = Number(patch.targetDuration ?? existing.targetDuration ?? 0) || 0
  const nextFieldSources = patch.fieldSources !== undefined
    ? normalizeMetaFieldSources(patch.fieldSources)
    : normalizeMetaFieldSources(existing.fieldSources)
  const nextSampleRef = patch.sampleRef !== undefined
    ? (patch.sampleRef === null ? null : (normalizeMetaSampleRef(patch.sampleRef) || normalizeMetaSampleRef(existing.sampleRef)))
    : normalizeMetaSampleRef(existing.sampleRef)
  const baseRisks = patch.risks !== undefined
    ? normalizeMetaRisks(patch.risks)
    : normalizeMetaRisks(existing.risks)
  if (nextDurationMode === 'fixed' && nextTargetDuration > 0 && nextSampleRef && nextSampleRef.minSeconds > nextTargetDuration) {
    if (!baseRisks.includes('dense_beats')) baseRisks.push('dense_beats')
  }
  const nextFeasibilityNote = patch.feasibilityNote !== undefined
    ? cleanText(patch.feasibilityNote)
    : cleanText(existing.feasibilityNote)

  const nextMeta = {
    version: 2,
    projectId: cleanText(patch.projectId) || cleanText(existing.projectId) || '',
    projectRelDir: cleanText(patch.projectRelDir) || cleanText(existing.projectRelDir) || '',
    sessionId: cleanText(patch.sessionId) || cleanText(existing.sessionId) || '',
    title: nextTitle,
    entryMode: cleanText(patch.entryMode) || cleanText(existing.entryMode) || 'idea',
    advanceMode: cleanText(patch.advanceMode) || cleanText(existing.advanceMode) || 'step_by_step',
    rawInput: (typeof patch.rawInput === 'string' && patch.rawInput.trim())
      ? patch.rawInput
      : (typeof existing.rawInput === 'string' ? existing.rawInput : ''),
    importedFileName: (typeof patch.importedFileName === 'string' && patch.importedFileName.trim())
      ? patch.importedFileName
      : (typeof existing.importedFileName === 'string' ? existing.importedFileName : ''),
    styleId: cleanText(patch.styleId) || cleanText(existing.styleId) || 'apple_spatial',
    styleSnapshot: nextStyleSnapshot,
    aspectRatio: cleanText(patch.aspectRatio) || cleanText(existing.aspectRatio) || '16:9',
    width: Number(patch.width || existing.width || 1920),
    height: Number(patch.height || existing.height || 1080),
    fps: Number(patch.fps || existing.fps) === 30 ? 30 : 60,
    durationMode: nextDurationMode,
    targetDuration: nextTargetDuration,
    soundEnabled: patch.soundEnabled !== undefined ? patch.soundEnabled !== false : existing.soundEnabled !== false,
    ragEnabled: patch.ragEnabled !== undefined ? patch.ragEnabled !== false : existing.ragEnabled !== false,
    modelSelection: nextModelSelection,
    fieldSources: nextFieldSources,
    sampleRef: nextSampleRef,
    risks: baseRisks,
    feasibilityNote: nextFeasibilityNote,
    createdAt: cleanText(existing.createdAt) || cleanText(patch.createdAt) || nowIso,
    updatedAt: nowIso,
  }
  writeJsonAtomic(metaPath, nextMeta)
  return nextMeta
}

export function saveStoryAsset(workspaceDir, kind, data, defaults = {}) {
  const stageDir = join(workspaceDir, 'stage')
  mkdirSync(stageDir, { recursive: true })
  const metaPath = join(stageDir, 'project.json')
  if (kind === 'outline') {
    const normalized = normalizeOutline(data, defaults)
    const filePath = join(stageDir, 'OUTLINE.json')
    writeJsonAtomic(filePath, normalized)
    if ((existsSync(metaPath) || defaults.syncProjectMeta === true) && normalized.title && normalized.title !== '未命名灵感短片') {
      upsertProjectMeta(workspaceDir, { title: normalized.title })
    }
    return { kind: 'outline', filePath, data: normalized }
  }
  if (kind === 'script') {
    const projectMeta = defaults.projectMeta || readJsonSafe(metaPath)
    const outline = defaults.outline || readJsonSafe(join(stageDir, 'OUTLINE.json'))
    const normalized = normalizeScript(data, { ...defaults, projectMeta, outline })
    const filePath = join(stageDir, 'SCRIPT.json')
    writeJsonAtomic(filePath, normalized)
    if ((existsSync(metaPath) || defaults.syncProjectMeta === true) && normalized.title && normalized.title !== '未命名灵感短片') {
      upsertProjectMeta(workspaceDir, { title: normalized.title })
    }
    return { kind: 'script', filePath, data: normalized }
  }
  throw new Error(`未知的故事资产类型: ${kind}`)
}

// ============================================================================
// v2.10 · 画风收藏夹确定性指纹、归一化与双向合并纯函数（与客户端同构）
// ============================================================================
export const MAX_FAVORITE_STYLES = 60

export function hashFavoriteKey(text) {
  const s = String(text === undefined ? '' : text)
  let h = 2166136261 >>> 0
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function computeStyleFingerprint(styleObj) {
  const raw = (styleObj && typeof styleObj === 'object' && styleObj.snapshot && typeof styleObj.snapshot === 'object')
    ? styleObj.snapshot
    : styleObj
  if (!raw || typeof raw !== 'object') return ''
  const normTitle = cleanText(raw.title).toLowerCase().replace(/\s+/g, ' ')
  const pal = Array.isArray(raw.palette) ? raw.palette : []
  const pal5 = []
  for (let i = 0; i < 5; i += 1) {
    let hex = cleanText(String(pal[i] || '')).toUpperCase()
    if (/^#[0-9A-F]{3}$/.test(hex)) {
      hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
    }
    if (/^#[0-9A-F]{6}$/.test(hex)) pal5.push(hex)
  }
  const arch = cleanText(raw.motionArchetype).toLowerCase()
  return `${normTitle}|${pal5.join(',')}|${arch}`
}

export function normalizeFavoriteStyleEntry(raw, nowTs = Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const innerSnap = raw.snapshot && typeof raw.snapshot === 'object' && !Array.isArray(raw.snapshot)
    ? raw.snapshot
    : raw
  const snapshot = normalizeMetaStyleSnapshot(innerSnap)
  if (!snapshot) return null
  snapshot.palette = snapshot.palette.map((c) => {
    const u = cleanText(String(c || '')).toUpperCase()
    if (/^#[0-9A-F]{3}$/.test(u)) return `#${u[1]}${u[1]}${u[2]}${u[2]}${u[3]}${u[3]}`
    return u
  })
  while (snapshot.palette.length < 5) {
    snapshot.palette.push(snapshot.palette[snapshot.palette.length - 1] || '#38BDF8')
  }
  snapshot.palette = snapshot.palette.slice(0, 5)

  const fingerprint = computeStyleFingerprint(snapshot)
  const rawFavId = cleanText(raw.favId)
  const favId = rawFavId || `fav-${hashFavoriteKey(fingerprint)}`
  const savedAtNum = Number(raw.savedAt)
  const lastUsedNum = Number(raw.lastUsedAt)
  const savedAt = Number.isFinite(savedAtNum) && savedAtNum > 0 ? Math.floor(savedAtNum) : nowTs
  const lastUsedAt = Number.isFinite(lastUsedNum) && lastUsedNum > 0 ? Math.floor(lastUsedNum) : savedAt
  return {
    favId,
    fingerprint,
    savedAt,
    lastUsedAt,
    customNamed: raw.customNamed === true,
    snapshot,
  }
}

export function mergeFavoriteStyleLists(primaryList, secondaryList, maxCount = MAX_FAVORITE_STYLES) {
  const byKey = new Map()
  const fpToId = new Map()

  const ingest = (rawItem) => {
    const entry = normalizeFavoriteStyleEntry(rawItem)
    if (!entry) return
    const existingId = byKey.has(entry.favId)
      ? entry.favId
      : (fpToId.has(entry.fingerprint) ? fpToId.get(entry.fingerprint) : '')
    if (!existingId) {
      byKey.set(entry.favId, entry)
      fpToId.set(entry.fingerprint, entry.favId)
      return
    }
    const prev = byKey.get(existingId)
    const keepEntryTitle = entry.customNamed && !prev.customNamed
      ? true
      : (prev.customNamed && !entry.customNamed ? false : entry.lastUsedAt >= prev.lastUsedAt)
    const mergedSnap = Object.assign({}, prev.snapshot, entry.snapshot, {
      title: keepEntryTitle ? entry.snapshot.title : prev.snapshot.title,
    })
    const mergedFp = computeStyleFingerprint(mergedSnap)
    const merged = {
      favId: prev.favId,
      fingerprint: mergedFp,
      savedAt: Math.min(prev.savedAt, entry.savedAt),
      lastUsedAt: Math.max(prev.lastUsedAt, entry.lastUsedAt),
      customNamed: prev.customNamed || entry.customNamed,
      snapshot: mergedSnap,
    }
    byKey.set(prev.favId, merged)
    fpToId.set(entry.fingerprint, prev.favId)
    fpToId.set(mergedFp, prev.favId)
  }

  const pArr = Array.isArray(primaryList) ? primaryList : []
  const sArr = Array.isArray(secondaryList) ? secondaryList : []
  for (const item of pArr) ingest(item)
  for (const item of sArr) ingest(item)

  const limit = Math.max(1, Number(maxCount) || MAX_FAVORITE_STYLES)
  return [...byKey.values()]
    .sort((a, b) => Math.max(b.lastUsedAt, b.savedAt) - Math.max(a.lastUsedAt, a.savedAt))
    .slice(0, limit)
}
