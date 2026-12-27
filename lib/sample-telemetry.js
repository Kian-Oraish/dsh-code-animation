// ============================================================================
// lib/sample-telemetry.js · 样品与成片证据闭环统计模块（零依赖，原子持久化）
// ----------------------------------------------------------------------------
// 职责：
//   1. 记录摇脑洞/摇画风的 LLM vs procedural 来源分布与 P50/P95 延迟
//   2. 按 projectId 幂等记录 sampleRef 采纳与 edited 改写计数
//   3. 自动解析成片 out/FIDELITY.md 并按 projectId 幂等回写兑现率统计
//   4. 基于证据提供温和降权系数（累计 >= 3 个成片且平均兑现率 < 0.5 -> 0.5x）
//      绝不删除种子，绝不对高采纳或高兑现题材做加权强化（防回音室）
// ============================================================================
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const MAX_LATENCY_SAMPLES = 200
const MIN_FILMS_FOR_WEIGHT_FEEDBACK = 3
const LOW_FIDELITY_THRESHOLD = 0.5
const LOW_FIDELITY_MODIFIER = 0.5

function createEmptyTelemetryState() {
  return {
    version: 1,
    updatedAt: '',
    rolls: {
      sparks: { total: 0, llm: 0, procedural: 0, latenciesMs: [] },
      vibeStyles: { total: 0, llm: 0, procedural: 0, latenciesMs: [] },
    },
    adoptions: {}, // projectId -> { sparkId, motifId, heroType, mechanismId, paletteId, vibeId, source, vibeSource, modelLabel, edited, updatedAt }
    fidelity: {}, // projectId -> { motifId, heroType, mechanismId, vibeId, fulfilled, partial, unfulfilled, total, ratio, updatedAt }
  }
}

function cleanKey(v, maxLen = 64) {
  if (typeof v !== 'string') return ''
  return v.trim().slice(0, maxLen)
}

function normalizeRollBucket(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const latencies = Array.isArray(src.latenciesMs)
    ? src.latenciesMs.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0).slice(-MAX_LATENCY_SAMPLES)
    : []
  return {
    total: Math.max(0, Math.floor(Number(src.total) || 0)),
    llm: Math.max(0, Math.floor(Number(src.llm) || 0)),
    procedural: Math.max(0, Math.floor(Number(src.procedural) || 0)),
    latenciesMs: latencies,
  }
}

function normalizeTelemetryState(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const rolls = src.rolls && typeof src.rolls === 'object' ? src.rolls : {}
  return {
    version: 1,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : '',
    rolls: {
      sparks: normalizeRollBucket(rolls.sparks),
      vibeStyles: normalizeRollBucket(rolls.vibeStyles),
    },
    adoptions: (src.adoptions && typeof src.adoptions === 'object' && !Array.isArray(src.adoptions)) ? { ...src.adoptions } : {},
    fidelity: (src.fidelity && typeof src.fidelity === 'object' && !Array.isArray(src.fidelity)) ? { ...src.fidelity } : {},
  }
}

function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Math.round(sorted[idx])
}

export function parseFidelityMarkdown(markdownText) {
  if (typeof markdownText !== 'string' || !markdownText.trim()) return null
  const lines = markdownText.split(/\r?\n/)
  let fulfilled = 0
  let partial = 0
  let unfulfilled = 0

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) continue
    const cells = trimmed.slice(1, -1).split('|').map((c) => c.trim())
    if (cells.length < 3) continue
    // Skip separator rows (e.g. |---|---|)
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue
    // Skip header rows
    if (/^(幕|scene|act)$/i.test(cells[0]) && cells.some((c) => /^(结果|status|result)$/i.test(c))) continue

    // Scan cells from right to left (result column is typically the 6th column before notes)
    let matched = ''
    for (let i = cells.length - 1; i >= 1; i -= 1) {
      const normalized = cells[i].replace(/[*`_\s]/g, '')
      if (normalized === '已兑现') { matched = 'fulfilled'; break }
      if (normalized === '部分兑现' || normalized === '部分') { matched = 'partial'; break }
      if (normalized === '未兑现') { matched = 'unfulfilled'; break }
    }
    if (matched === 'fulfilled') fulfilled += 1
    else if (matched === 'partial') partial += 1
    else if (matched === 'unfulfilled') unfulfilled += 1
  }

  const total = fulfilled + partial + unfulfilled
  if (total === 0) return null
  const ratio = Number((fulfilled / total).toFixed(4))
  return { fulfilled, partial, unfulfilled, total, ratio }
}

function aggregateByField(entries, field) {
  const groups = {}
  for (const rec of entries) {
    const key = cleanKey(rec && rec[field], 64)
    if (!key) continue
    if (!groups[key]) {
      groups[key] = { films: 0, fulfilled: 0, partial: 0, unfulfilled: 0, totalRows: 0, ratioSum: 0 }
    }
    const g = groups[key]
    g.films += 1
    g.fulfilled += Number(rec.fulfilled) || 0
    g.partial += Number(rec.partial) || 0
    g.unfulfilled += Number(rec.unfulfilled) || 0
    g.totalRows += Number(rec.total) || 0
    g.ratioSum += Number(rec.ratio) || 0
  }
  const out = {}
  for (const [key, g] of Object.entries(groups)) {
    out[key] = {
      films: g.films,
      fulfilled: g.fulfilled,
      partial: g.partial,
      unfulfilled: g.unfulfilled,
      totalRows: g.totalRows,
      avgFulfilledRatio: g.films > 0 ? Number((g.ratioSum / g.films).toFixed(4)) : 0,
    }
  }
  return out
}

function summarizeRollBucket(bucket) {
  const b = normalizeRollBucket(bucket)
  const fallbackRate = b.total > 0 ? Number((b.procedural / b.total).toFixed(4)) : 0
  return {
    total: b.total,
    llm: b.llm,
    procedural: b.procedural,
    fallbackRate,
    p50Ms: percentile(b.latenciesMs, 50),
    p95Ms: percentile(b.latenciesMs, 95),
  }
}

export function createSampleTelemetry(filePath) {
  const resolvedPath = filePath ? String(filePath) : ''

  function load() {
    if (!resolvedPath || !existsSync(resolvedPath)) return createEmptyTelemetryState()
    try {
      const parsed = JSON.parse(readFileSync(resolvedPath, 'utf8'))
      return normalizeTelemetryState(parsed)
    } catch {
      return createEmptyTelemetryState()
    }
  }

  function save(state) {
    if (!resolvedPath) return state
    const next = normalizeTelemetryState(state)
    next.updatedAt = new Date().toISOString()
    try {
      mkdirSync(dirname(resolvedPath), { recursive: true })
      const tmp = `${resolvedPath}.tmp-${process.pid}-${Date.now()}-${Math.floor(Math.random() * 10000)}`
      writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8')
      renameSync(tmp, resolvedPath)
    } catch {
      // Telemetry failure must never break main workflow
    }
    return next
  }

  function recordRoll(kind, { source = 'procedural', latencyMs = 0 } = {}) {
    const bucketKey = kind === 'vibeStyles' ? 'vibeStyles' : 'sparks'
    const state = load()
    const bucket = normalizeRollBucket(state.rolls[bucketKey])
    bucket.total += 1
    if (source === 'llm') bucket.llm += 1
    else bucket.procedural += 1
    const lat = Number(latencyMs)
    if (Number.isFinite(lat) && lat >= 0) {
      bucket.latenciesMs.push(Math.round(lat))
      if (bucket.latenciesMs.length > MAX_LATENCY_SAMPLES) {
        bucket.latenciesMs = bucket.latenciesMs.slice(-MAX_LATENCY_SAMPLES)
      }
    }
    state.rolls[bucketKey] = bucket
    save(state)
    return bucket
  }

  function recordAdoption(projectId, sampleRef) {
    const pid = cleanKey(projectId, 80)
    if (!pid || !sampleRef || typeof sampleRef !== 'object') return null
    const state = load()
    const entry = {
      sparkId: cleanKey(sampleRef.sparkId, 64),
      motifId: cleanKey(sampleRef.motifId, 64),
      heroType: cleanKey(sampleRef.heroType, 32),
      mechanismId: cleanKey(sampleRef.mechanismId, 64),
      paletteId: cleanKey(sampleRef.paletteId, 64),
      vibeId: cleanKey(sampleRef.vibeId, 64),
      source: cleanKey(sampleRef.source, 24),
      vibeSource: cleanKey(sampleRef.vibeSource, 24),
      modelLabel: cleanKey(sampleRef.modelLabel, 64),
      edited: sampleRef.edited === true,
      updatedAt: new Date().toISOString(),
    }
    if (!entry.sparkId && !entry.motifId && !entry.vibeId) return null
    state.adoptions[pid] = entry
    save(state)
    return entry
  }

  function recordFidelityFromMarkdown(projectId, sampleRef, markdownText) {
    const pid = cleanKey(projectId, 80)
    if (!pid || !sampleRef || typeof sampleRef !== 'object') return null
    const parsed = parseFidelityMarkdown(markdownText)
    if (!parsed) return null
    const state = load()
    const existing = state.fidelity[pid]
    const motifId = cleanKey(sampleRef.motifId, 64)
    const heroType = cleanKey(sampleRef.heroType, 32)
    const mechanismId = cleanKey(sampleRef.mechanismId, 64)
    const vibeId = cleanKey(sampleRef.vibeId, 64)

    if (
      existing
      && existing.fulfilled === parsed.fulfilled
      && existing.partial === parsed.partial
      && existing.unfulfilled === parsed.unfulfilled
      && existing.total === parsed.total
      && existing.motifId === motifId
      && existing.heroType === heroType
      && existing.mechanismId === mechanismId
      && existing.vibeId === vibeId
    ) {
      return existing
    }

    const record = {
      motifId,
      heroType,
      mechanismId,
      vibeId,
      fulfilled: parsed.fulfilled,
      partial: parsed.partial,
      unfulfilled: parsed.unfulfilled,
      total: parsed.total,
      ratio: parsed.ratio,
      updatedAt: new Date().toISOString(),
    }
    state.fidelity[pid] = record
    save(state)
    return record
  }

  function computeWeightModifiersFromState(state) {
    const entries = Object.values(state.fidelity || {})
    const byMotif = aggregateByField(entries, 'motifId')
    const byMechanism = aggregateByField(entries, 'mechanismId')
    const motif = {}
    const mechanism = {}
    for (const [id, info] of Object.entries(byMotif)) {
      if (info.films >= MIN_FILMS_FOR_WEIGHT_FEEDBACK && info.avgFulfilledRatio < LOW_FIDELITY_THRESHOLD) {
        motif[id] = LOW_FIDELITY_MODIFIER
      }
    }
    for (const [id, info] of Object.entries(byMechanism)) {
      if (info.films >= MIN_FILMS_FOR_WEIGHT_FEEDBACK && info.avgFulfilledRatio < LOW_FIDELITY_THRESHOLD) {
        mechanism[id] = LOW_FIDELITY_MODIFIER
      }
    }
    return { motif, mechanism }
  }

  function getWeightModifiers() {
    return computeWeightModifiersFromState(load())
  }

  function getStatsSummary() {
    const state = load()
    const sparksSummary = summarizeRollBucket(state.rolls.sparks)
    const vibeSummary = summarizeRollBucket(state.rolls.vibeStyles)

    const adoptionList = Object.values(state.adoptions || {})
    const totalProjects = adoptionList.length
    const sparkAdoptedCount = adoptionList.filter((a) => Boolean(a.sparkId || a.motifId)).length
    const editedCount = adoptionList.filter((a) => a.edited === true).length
    const editRate = sparkAdoptedCount > 0 ? Number((editedCount / sparkAdoptedCount).toFixed(4)) : 0
    const adoptionRate = sparksSummary.total > 0
      ? Number((sparkAdoptedCount / sparksSummary.total).toFixed(4))
      : 0

    const fidelityList = Object.values(state.fidelity || {})
    const totalFilms = fidelityList.length
    const ratioSum = fidelityList.reduce((acc, f) => acc + (Number(f.ratio) || 0), 0)
    const overallFulfilledRatio = totalFilms > 0 ? Number((ratioSum / totalFilms).toFixed(4)) : 0

    return {
      updatedAt: state.updatedAt || '',
      rolls: {
        sparks: sparksSummary,
        vibeStyles: vibeSummary,
      },
      adoptions: {
        totalProjects,
        sparkAdoptedCount,
        editedCount,
        editRate,
        adoptionRate,
      },
      fidelity: {
        totalFilms,
        overallFulfilledRatio,
        byMotif: aggregateByField(fidelityList, 'motifId'),
        byHeroType: aggregateByField(fidelityList, 'heroType'),
        byMechanism: aggregateByField(fidelityList, 'mechanismId'),
        byVibe: aggregateByField(fidelityList, 'vibeId'),
      },
      weightModifiers: computeWeightModifiersFromState(state),
    }
  }

  return {
    filePath: resolvedPath,
    recordRoll,
    recordAdoption,
    recordFidelityFromMarkdown,
    getWeightModifiers,
    getStatsSummary,
  }
}
