// ============================================================================
// knowledge/loader.mjs · 运行时能力包加载器、手法检索、阈值合并与客户端快照导出
// ----------------------------------------------------------------------------
// 严格遵循：
//   · 未导入能力包时返回 NO_PACK_HINT，调用方回退内置默认规则；
//   · calibration.provisional === true 时仅作参考，不替换硬性门槛；
//   · patterns 查询按 shot_category / emotion / energy 查 index.json 返回 Top K；
//   · examples 查询按 pattern_id 返回最多 2 个正例；
//   · patches 仅读取 status === 'approved' 的补丁。
// ============================================================================
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  extractMarkdownSections,
  extractVocabTermSets,
  findSectionContent,
  listDirFiles,
  parseFrontmatterMarkdown,
  pluginRootFrom,
  readJsonSafe,
} from './lib/pack-utils.mjs'

export const NO_PACK_HINT = '请先用拆片工坊产出能力包，再运行：导入能力包'

export const DEFAULT_THRESHOLDS = Object.freeze({
  shotDurationRange: [1.5, 2.5],
  cameraStaticMaxRatio: 0.12,
  cameraStaticMaxCount: 3,
  sameShotSizeConsecutiveMaxRatio: 0.15,
  cutsOnBeatMinRatio: 0.80,
  lumaBaselineMinRatio: 0.85,
  lumaMeanFloor: 0.15,
  nearBlackMaxRatio: 0.35,
  titleContrastMin: 7.0,
  subtitleContrastMin: 4.5,
  maxGlowSources: 2,
  overlapMax: 0,
  determinismDiffMax: 0,
})

function resolveCurrentDir(knowledgeDir) {
  const currentLink = join(knowledgeDir, 'current')
  if (existsSync(currentLink)) {
    try {
      const real = realpathSync(currentLink)
      if (statSync(real).isDirectory()) return real
    } catch { /* fall through */ }
  }
  const metaPath = join(knowledgeDir, 'current.json')
  if (existsSync(metaPath)) {
    const metaRes = readJsonSafe(metaPath)
    if (metaRes.ok && metaRes.value && typeof metaRes.value.pack_version === 'string') {
      const dir = join(knowledgeDir, 'packs', metaRes.value.pack_version)
      if (existsSync(dir) && statSync(dir).isDirectory()) return dir
    }
  }
  return ''
}

function parsePatternCard(filePath) {
  const raw = readFileSync(filePath, 'utf8')
  const parsed = parseFrontmatterMarkdown(raw)
  const { sections } = extractMarkdownSections(parsed.body)
  return {
    ...parsed.meta,
    filePath,
    oneLine: findSectionContent(sections, '一句话') || '',
    whenToUse: findSectionContent(sections, '什么时候用') || '',
    whenNotToUse: findSectionContent(sections, '什么时候不用') || '',
    paramRanges: findSectionContent(sections, '参数范围') || '',
    codeRecipe: findSectionContent(sections, '代码配方') || '',
    acceptance: findSectionContent(sections, '验收标准') || '',
    antiExample: findSectionContent(sections, '反例') || '',
  }
}

export function loadCurrentPack(opts = {}) {
  const pluginRoot = opts.pluginRoot ? resolve(opts.pluginRoot) : pluginRootFrom(import.meta.url)
  const knowledgeDir = opts.knowledgeDir ? resolve(opts.knowledgeDir) : join(pluginRoot, 'knowledge')
  const packDir = opts.packDir ? resolve(opts.packDir) : resolveCurrentDir(knowledgeDir)

  if (!packDir || !existsSync(join(packDir, 'manifest.json'))) {
    return {
      loaded: false,
      hint: NO_PACK_HINT,
      packDir: '',
      knowledgeDir,
      manifest: null,
      vocab: {},
      vocabSets: {},
      index: [],
      patterns: {},
      calibration: null,
      films: {},
      examples: [],
      exams: [],
      patches: [],
    }
  }

  const manifest = readJsonSafe(join(packDir, 'manifest.json')).value || {}
  const vocab = readJsonSafe(join(packDir, 'vocab.json')).value || {}
  const vocabSets = extractVocabTermSets(vocab)
  const rawIndex = readJsonSafe(join(packDir, 'index.json')).value
  const index = Array.isArray(rawIndex) ? rawIndex : (Array.isArray(rawIndex?.patterns) ? rawIndex.patterns : [])
  const calibration = readJsonSafe(join(packDir, 'calibration.json')).value || null

  const patterns = {}
  const patternsDir = join(packDir, 'patterns')
  for (const pf of listDirFiles(patternsDir, '.md')) {
    const card = parsePatternCard(join(patternsDir, pf))
    if (card.id) patterns[card.id] = card
  }

  const films = {}
  for (const filmId of Array.isArray(manifest.films) ? manifest.films : []) {
    const filmDir = join(packDir, 'films', filmId)
    if (!existsSync(filmDir)) continue
    const meta = readJsonSafe(join(filmDir, 'meta.json')).value || {}
    const metrics = readJsonSafe(join(filmDir, 'metrics.json')).value || {}
    const shotsPath = join(filmDir, 'shots.jsonl')
    const shots = existsSync(shotsPath)
      ? readFileSync(shotsPath, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.trim() !== '')
        .map((l) => { try { return JSON.parse(l) } catch { return null } })
        .filter(Boolean)
      : []
    films[filmId] = { filmId, meta, metrics, shots }
  }

  const examples = []
  const examplesDir = join(packDir, 'examples')
  for (const exId of listDirFiles(examplesDir)) {
    const exDir = join(examplesDir, exId)
    if (!statSync(exDir).isDirectory()) continue
    const spec = readJsonSafe(join(exDir, 'spec.json')).value || {}
    const code = existsSync(join(exDir, 'code.js')) ? readFileSync(join(exDir, 'code.js'), 'utf8') : ''
    const notes = existsSync(join(exDir, 'notes.md')) ? readFileSync(join(exDir, 'notes.md'), 'utf8') : ''
    examples.push({
      id: exId,
      patternId: spec.pattern_id || (Array.isArray(spec.reusable_patterns) ? spec.reusable_patterns[0] : ''),
      spec,
      code,
      notes,
      renderPngPath: join(exDir, 'render.png'),
    })
  }

  const exams = []
  const examsDir = join(packDir, 'exams')
  for (const examId of listDirFiles(examsDir)) {
    const examDir = join(examsDir, examId)
    if (!statSync(examDir).isDirectory()) continue
    const question = readJsonSafe(join(examDir, 'question.json')).value || {}
    const rubric = readJsonSafe(join(examDir, 'rubric.json')).value || {}
    const refMetrics = readJsonSafe(join(examDir, 'reference', 'metrics.json')).value || {}
    exams.push({ id: examId, dir: examDir, question, rubric, refMetrics })
  }

  const patches = []
  const patchesDir = join(packDir, 'lessons', 'patches')
  for (const pf of listDirFiles(patchesDir, '.md')) {
    const filePath = join(patchesDir, pf)
    const rawMd = readFileSync(filePath, 'utf8')
    const parsed = parseFrontmatterMarkdown(rawMd)
    const { sections } = extractMarkdownSections(parsed.body)
    patches.push({
      ...parsed.meta,
      fileName: pf,
      filePath,
      reason: findSectionContent(sections, '修改原因') || '',
      before: findSectionContent(sections, '修改前') || '',
      after: findSectionContent(sections, '修改后') || '',
      expectedEffect: findSectionContent(sections, '预期效果') || '',
    })
  }

  return {
    loaded: true,
    hint: '',
    packDir,
    knowledgeDir,
    packVersion: manifest.pack_version || '',
    manifest,
    vocab,
    vocabSets,
    index,
    patterns,
    calibration,
    films,
    examples,
    exams,
    patches,
  }
}

/** 按 shot_category / emotion / energy 查 index.json 并返回排序 Top K 卡片（默认 3 张）。 */
export function queryPatterns(pack, query = {}) {
  if (!pack || !pack.loaded || !Array.isArray(pack.index)) return []
  const topK = typeof query.topK === 'number' && query.topK > 0 ? query.topK : 3
  const targetCat = query.shot_category || ''
  const targetEmo = query.emotion || ''
  const targetEnergy = typeof query.energy === 'number' ? query.energy : null

  const scored = pack.index.map((entry) => {
    let score = 0
    if (targetCat && entry.shot_category === targetCat) score += 4
    const emotions = Array.isArray(entry.emotion) ? entry.emotion : [entry.emotion]
    if (targetEmo && emotions.includes(targetEmo)) score += 3
    if (targetEnergy !== null && Array.isArray(entry.energy_range) && entry.energy_range.length === 2) {
      if (targetEnergy >= entry.energy_range[0] && targetEnergy <= entry.energy_range[1]) score += 2
    }
    if (entry.status === 'verified') score += 1
    const card = pack.patterns[entry.id] || {}
    return {
      ...entry,
      ...card,
      matchScore: score,
    }
  })

  scored.sort((a, b) => b.matchScore - a.matchScore || String(a.id).localeCompare(String(b.id)))
  return scored.slice(0, topK)
}

/** 按 pattern_id 挑选正例，每次最多 2 个。 */
export function selectExamples(pack, patternId, maxCount = 2) {
  if (!pack || !pack.loaded || !Array.isArray(pack.examples)) return []
  const limit = Math.min(typeof maxCount === 'number' && maxCount > 0 ? maxCount : 2, 2)
  const matches = patternId
    ? pack.examples.filter((ex) => ex.patternId === patternId)
    : pack.examples
  return matches.slice(0, limit)
}

/** 合并标定数据：provisional=true 时只作参考，不替换硬门槛。 */
export function resolveThresholds(pack, defaults = DEFAULT_THRESHOLDS) {
  const base = { ...defaults }
  if (!pack || !pack.loaded || !pack.calibration) {
    return {
      source: 'builtin',
      provisional: false,
      active: base,
      referenceOnly: null,
    }
  }
  const cal = pack.calibration
  const isProvisional = cal.provisional === true
  const calDerived = {
    shotDurationRange: cal.shot_duration_s?.all
      ? [cal.shot_duration_s.all.p25 ?? base.shotDurationRange[0], cal.shot_duration_s.all.p75 ?? base.shotDurationRange[1]]
      : base.shotDurationRange,
    cameraStaticMaxRatio: cal.camera_static_ratio?.max ?? base.cameraStaticMaxRatio,
    sameShotSizeConsecutiveMaxRatio: cal.same_shot_size_consecutive_ratio?.max ?? base.sameShotSizeConsecutiveMaxRatio,
    cutsOnBeatMinRatio: cal.cuts_on_beat_ratio?.median ?? base.cutsOnBeatMinRatio,
    lumaMeanFloor: cal.luma?.mean_p50 ?? base.lumaMeanFloor,
    nearBlackMaxRatio: cal.luma?.near_black_ratio_p75 ?? base.nearBlackMaxRatio,
    maxGlowSources: cal.max_glow_sources?.p90 ?? base.maxGlowSources,
  }

  if (isProvisional) {
    return {
      source: 'builtin_with_provisional_ref',
      provisional: true,
      sampleFilms: cal.sample_films ?? 0,
      active: base,
      referenceOnly: calDerived,
    }
  }

  return {
    source: 'calibrated',
    provisional: false,
    sampleFilms: cal.sample_films ?? 0,
    active: { ...base, ...calDerived },
    referenceOnly: null,
  }
}

export function listPatchesByStatus(pack, status = 'approved') {
  if (!pack || !pack.loaded || !Array.isArray(pack.patches)) return []
  return pack.patches.filter((p) => p.status === status)
}

/** 严格只读取 status === 'approved' 的补丁（pending/rejected/applied 均忽略）。 */
export function getApprovedPatches(pack) {
  return listPatchesByStatus(pack, 'approved')
}

/** 生成可嵌入客户端（localStorage / prompt）的精简能力包快照 JSON。 */
export function exportClientSnapshot(pack) {
  if (!pack || !pack.loaded) return null
  const thr = resolveThresholds(pack)
  return {
    packVersion: pack.packVersion,
    provisional: thr.provisional,
    sampleFilms: pack.calibration?.sample_films ?? 0,
    thresholds: thr.active,
    referenceThresholds: thr.referenceOnly,
    vocab: Object.fromEntries(
      Object.entries(pack.vocabSets).map(([k, set]) => [k, [...set]]),
    ),
    films: Object.values(pack.films).map((f) => ({
      filmId: f.filmId,
      learnings: f.meta.top_learnings || f.meta.learnings || [],
      shotCount: f.shots.length,
    })),
    patterns: Object.values(pack.patterns).map((p) => ({
      id: p.id,
      name: p.name,
      shot_category: p.shot_category,
      emotion: p.emotion,
      energy_range: p.energy_range,
      status: p.status,
      whenToUse: p.whenToUse,
      acceptance: p.acceptance,
      codeRecipe: p.codeRecipe,
      antiExample: p.antiExample,
    })),
    examples: pack.examples.slice(0, 8).map((ex) => ({
      id: ex.id,
      patternId: ex.patternId,
      notes: ex.notes,
      code: ex.code.slice(0, 1200),
    })),
    patches: {
      pending: listPatchesByStatus(pack, 'pending').length,
      approved: listPatchesByStatus(pack, 'approved').length,
      rejected: listPatchesByStatus(pack, 'rejected').length,
      applied: listPatchesByStatus(pack, 'applied').length,
    },
  }
}
