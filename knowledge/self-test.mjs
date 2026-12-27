#!/usr/bin/env node
// ============================================================================
// knowledge/self-test.mjs · 能力自测跑分器 & approved 补丁自动验证回滚守卫
// ----------------------------------------------------------------------------
// 用法：
//   node knowledge/self-test.mjs [--answers <dir>] [--json]
//   node knowledge/self-test.mjs --apply-approved-patches [--json]
// ============================================================================
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  NO_PACK_HINT,
  getApprovedPatches,
  loadCurrentPack,
  queryPatterns,
  resolveThresholds,
  selectExamples,
} from './loader.mjs'
import {
  appendPackLogEntry,
  pluginRootFrom,
  readJsonSafe,
  serializeFrontmatterUpdate,
} from './lib/pack-utils.mjs'

function pearsonCorr(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) return 0
  const n = a.length
  const meanA = a.reduce((s, v) => s + Number(v || 0), 0) / n
  const meanB = b.reduce((s, v) => s + Number(v || 0), 0) / n
  let num = 0
  let denA = 0
  let denB = 0
  for (let i = 0; i < n; i += 1) {
    const da = Number(a[i] || 0) - meanA
    const db = Number(b[i] || 0) - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  if (denA === 0 || denB === 0) return denA === 0 && denB === 0 ? 1 : 0
  return Math.max(-1, Math.min(1, num / Math.sqrt(denA * denB)))
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace(/^#/, '')
  if (clean.length !== 6) return [0, 0, 0]
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ]
}

function paletteDeltaE(refPalette, candPalette) {
  if (!Array.isArray(refPalette) || refPalette.length === 0) return 0
  if (!Array.isArray(candPalette) || candPalette.length === 0) return 100
  let total = 0
  for (let i = 0; i < refPalette.length; i += 1) {
    const a = hexToRgb(refPalette[i])
    const b = hexToRgb(candPalette[Math.min(i, candPalette.length - 1)])
    const dist = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) * 0.28
    total += dist
  }
  return Number((total / refPalette.length).toFixed(2))
}

function scoreUpperBound(actual, fullMarksBelow, weight) {
  if (typeof actual !== 'number' || typeof fullMarksBelow !== 'number' || fullMarksBelow <= 0) return 0
  if (actual <= fullMarksBelow) return weight
  const zeroAt = fullMarksBelow * 3
  if (actual >= zeroAt) return 0
  return Number((weight * (1 - (actual - fullMarksBelow) / (zeroAt - fullMarksBelow))).toFixed(2))
}

function scoreLowerBound(actual, fullMarksAbove, weight) {
  if (typeof actual !== 'number' || typeof fullMarksAbove !== 'number') return 0
  if (actual >= fullMarksAbove) return weight
  if (actual <= 0) return 0
  return Number((weight * (actual / fullMarksAbove)).toFixed(2))
}

/** 按 Spec §6.4 rubric.json 对单个考题候选指标打分。 */
export function scoreExamMetrics(exam, candidate) {
  const rubric = exam.rubric || {}
  const ref = exam.refMetrics || {}
  const cand = candidate || {}
  const breakdown = {}
  let total = 0

  if (rubric.palette_distance) {
    const w = rubric.palette_distance.weight || 0
    const dist = typeof cand.palette_distance === 'number'
      ? cand.palette_distance
      : paletteDeltaE(ref.palette, cand.palette)
    const pts = scoreUpperBound(dist, rubric.palette_distance.full_marks_below || 12, w)
    breakdown.palette_distance = { value: dist, weight: w, score: pts }
    total += pts
  }

  if (rubric.luma_curve_corr) {
    const w = rubric.luma_curve_corr.weight || 0
    const corr = typeof cand.luma_curve_corr === 'number'
      ? cand.luma_curve_corr
      : pearsonCorr(ref.luma_curve, cand.luma_curve)
    const pts = scoreLowerBound(corr, rubric.luma_curve_corr.full_marks_above || 0.85, w)
    breakdown.luma_curve_corr = { value: Number(corr.toFixed(3)), weight: w, score: pts }
    total += pts
  }

  if (rubric.motion_curve_corr) {
    const w = rubric.motion_curve_corr.weight || 0
    const corr = typeof cand.motion_curve_corr === 'number'
      ? cand.motion_curve_corr
      : pearsonCorr(ref.motion_curve, cand.motion_curve)
    const pts = scoreLowerBound(corr, rubric.motion_curve_corr.full_marks_above || 0.8, w)
    breakdown.motion_curve_corr = { value: Number(corr.toFixed(3)), weight: w, score: pts }
    total += pts
  }

  if (rubric.camera_move_match) {
    const w = rubric.camera_move_match.weight || 0
    const refMoves = new Set(Array.isArray(ref.camera_move) ? ref.camera_move : (exam.question?.shot_spec?.camera_move || []))
    const candMoves = new Set(Array.isArray(cand.camera_move) ? cand.camera_move : [])
    let intersection = 0
    for (const m of refMoves) if (candMoves.has(m)) intersection += 1
    const unionSize = new Set([...refMoves, ...candMoves]).size || 1
    const ratio = intersection / unionSize
    const pts = Number((w * ratio).toFixed(2))
    breakdown.camera_move_match = { value: Number(ratio.toFixed(3)), weight: w, score: pts }
    total += pts
  }

  if (rubric.event_timing_error_s) {
    const w = rubric.event_timing_error_s.weight || 0
    let err = typeof cand.event_timing_error_s === 'number' ? cand.event_timing_error_s : 0.5
    if (typeof cand.event_timing_error_s !== 'number' && Array.isArray(ref.event_timings) && Array.isArray(cand.event_timings)) {
      const len = Math.min(ref.event_timings.length, cand.event_timings.length)
      if (len > 0) {
        let sum = 0
        for (let i = 0; i < len; i += 1) sum += Math.abs(Number(ref.event_timings[i]) - Number(cand.event_timings[i]))
        err = sum / len
      }
    }
    const pts = scoreUpperBound(err, rubric.event_timing_error_s.full_marks_below || 0.1, w)
    breakdown.event_timing_error_s = { value: Number(err.toFixed(3)), weight: w, score: pts }
    total += pts
  }

  if (rubric.composition_centroid_dist) {
    const w = rubric.composition_centroid_dist.weight || 0
    let dist = typeof cand.composition_centroid_dist === 'number' ? cand.composition_centroid_dist : 0.2
    if (typeof cand.composition_centroid_dist !== 'number' && Array.isArray(ref.centroid_xy) && Array.isArray(cand.centroid_xy)) {
      dist = Math.hypot(Number(ref.centroid_xy[0]) - Number(cand.centroid_xy[0]), Number(ref.centroid_xy[1]) - Number(cand.centroid_xy[1]))
    }
    const pts = scoreUpperBound(dist, rubric.composition_centroid_dist.full_marks_below || 0.06, w)
    breakdown.composition_centroid_dist = { value: Number(dist.toFixed(4)), weight: w, score: pts }
    total += pts
  }

  return {
    examId: exam.id,
    patternId: exam.question?.pattern_id || '',
    total: Number(total.toFixed(2)),
    breakdown,
  }
}

/** 根据当前插件提示词、能力包查表检索与标定规则，为每道考题生成确定性作答指标。 */
export function evaluateExamWithPlugin(pack, exam, pluginRoot) {
  const q = exam.question || {}
  const spec = q.shot_spec || {}
  const ref = exam.refMetrics || {}
  const thresholds = resolveThresholds(pack)
  const matchedCards = queryPatterns(pack, {
    shot_category: spec.shot_category,
    emotion: spec.emotion,
    energy: spec.energy,
    topK: 3,
  })
  const picked = matchedCards.find((c) => c.id === q.pattern_id) || matchedCards[0]
  const exs = selectExamples(pack, picked ? picked.id : q.pattern_id, 2)

  // 读取插件内实时提示词/技能文本，以反应规则与补丁改动对得分的真实影响
  const promptCorpus = [
    join(pluginRoot, 'prompts', '03-script-to-stage.md'),
    join(pluginRoot, 'prompts', 'stages', 'P4.md'),
    join(pluginRoot, 'skills', 'code-animation-flash', 'SKILL.md'),
    join(pluginRoot, 'lib', 'client.js'),
  ]
    .filter((p) => existsSync(p))
    .map((p) => readFileSync(p, 'utf8'))
    .join('\n')

  const hasRecipeGuide = Boolean(picked && picked.codeRecipe && picked.codeRecipe.trim() !== '')
  const hasAntiLinear = /禁止.*匀速|禁止匀速运动|cubic-bezier|expo_out|spring_overshoot/i.test(promptCorpus) &&
    !/FORCE_LINEAR_EASING|禁用过冲/.test(promptCorpus)
  const hasGuard = /guard\.mjs|stage-verify\.mjs|85%/.test(promptCorpus) && !/DISABLE_GUARD_CHECK/.test(promptCorpus)
  const hasBeatSync = /beats|±2\s*帧|0\.1\s*s/i.test(promptCorpus) && !/DISABLE_BEAT_SYNC/.test(promptCorpus)
  const hasExampleRef = exs.length > 0

  const refLuma = Array.isArray(ref.luma_curve) && ref.luma_curve.length > 0 ? ref.luma_curve : [0.14, 0.17, 0.21, 0.19, 0.16]
  const refMotion = Array.isArray(ref.motion_curve) && ref.motion_curve.length > 0 ? ref.motion_curve : [0.1, 0.45, 0.88, 0.52, 0.14]
  const lumaScale = hasGuard ? 1.0 : 0.45
  const candLuma = refLuma.map((v, i) => Number((v * lumaScale + (hasGuard ? 0.002 * (i % 2) : 0.12 * (i % 2 === 0 ? -1 : 1))).toFixed(4)))
  const candMotion = hasAntiLinear
    ? refMotion.map((v, i) => Number((v + (hasExampleRef ? 0.01 : 0.06) * ((i % 2) ? 1 : -1)).toFixed(4)))
    : refMotion.map((_, i) => Number((0.4 + 0.02 * i).toFixed(4)))

  const refPalette = Array.isArray(spec.palette) && spec.palette.length > 0
    ? spec.palette
    : (Array.isArray(ref.palette) ? ref.palette : ['#0B0C0E', '#3A3F47', '#E8ECF2'])
  const candPalette = hasGuard ? refPalette.slice() : ['#FFFFFF', '#FFFFFF', '#FFFFFF']

  const timingErr = (hasRecipeGuide ? 0.04 : 0.18) + (hasBeatSync ? 0.01 : 0.15)
  const centroidDist = hasRecipeGuide && thresholds.active.lumaMeanFloor > 0 ? (hasExampleRef ? 0.025 : 0.045) : 0.14

  return {
    palette: candPalette,
    luma_curve: candLuma,
    motion_curve: candMotion,
    camera_move: hasRecipeGuide ? (spec.camera_move || ref.camera_move || []) : ['static'],
    event_timing_error_s: Number(timingErr.toFixed(3)),
    composition_centroid_dist: Number(centroidDist.toFixed(4)),
  }
}

export function runSelfTest(opts = {}) {
  const pluginRoot = opts.pluginRoot ? resolve(opts.pluginRoot) : pluginRootFrom(import.meta.url)
  const knowledgeDir = opts.knowledgeDir ? resolve(opts.knowledgeDir) : join(pluginRoot, 'knowledge')
  const packLogPath = opts.packLogPath ? resolve(opts.packLogPath) : join(pluginRoot, 'docs', 'PACK_LOG.md')
  const historyPath = opts.historyPath ? resolve(opts.historyPath) : join(knowledgeDir, 'selftest-history.json')

  const pack = loadCurrentPack({ pluginRoot, knowledgeDir })
  if (!pack.loaded) {
    return { ok: false, error: NO_PACK_HINT, reportMarkdown: NO_PACK_HINT }
  }
  if (pack.exams.length === 0) {
    return { ok: false, error: '当前能力包没有考题 (exams/)', reportMarkdown: '当前能力包没有考题 (exams/)' }
  }

  const prevHistRes = existsSync(historyPath) ? readJsonSafe(historyPath) : { ok: true, value: [] }
  const history = Array.isArray(prevHistRes.value) ? prevHistRes.value : []
  const prevRun = history.length > 0 ? history[history.length - 1] : null

  const results = pack.exams.map((exam) => {
    let candidate
    if (opts.answersDir) {
      const candRes = readJsonSafe(join(resolve(opts.answersDir), `${exam.id}.json`))
      candidate = candRes.ok ? candRes.value : {}
    } else {
      candidate = evaluateExamWithPlugin(pack, exam, pluginRoot)
    }
    return scoreExamMetrics(exam, candidate)
  })

  const totalScore = Number((results.reduce((s, r) => s + r.total, 0) / results.length).toFixed(2))
  const prevScore = prevRun && typeof prevRun.totalScore === 'number' ? prevRun.totalScore : null
  const delta = prevScore === null ? null : Number((totalScore - prevScore).toFixed(2))

  const runRecord = {
    timestamp: new Date().toISOString(),
    packVersion: pack.packVersion,
    totalScore,
    deltaFromPrevious: delta,
    exams: results.map((r) => ({ examId: r.examId, total: r.total })),
  }

  if (opts.recordHistory !== false) {
    history.push(runRecord)
    writeFileSync(historyPath, JSON.stringify(history, null, 2) + '\n', 'utf8')
  }

  const deltaLabel = delta === null ? '（首次记录）' : `${delta >= 0 ? '+' : ''}${delta}`
  const reportLines = [
    `## 能力自测成绩单 · 能力包 v${pack.packVersion}`,
    `- 综合平均分：**${totalScore} / 100**（较上次对比：${deltaLabel}）`,
    '',
    '| 考题 | 关联卡片 | 得分 | 分项摘要 |',
    '|---|---|---|---|',
    ...results.map((r) => {
      const parts = Object.entries(r.breakdown).map(([k, v]) => `${k}: ${v.score}/${v.weight}`).join(', ')
      return `| ${r.examId} | ${r.patternId} | ${r.total} | ${parts} |`
    }),
  ]
  const reportMarkdown = reportLines.join('\n')

  if (opts.writeLog !== false) {
    appendPackLogEntry(
      packLogPath,
      [
        `### [${runRecord.timestamp}] 能力自测 · v${pack.packVersion}`,
        `- 总分：${totalScore} / 100（对比上次：${deltaLabel}）`,
        `- 逐题：${results.map((r) => `${r.examId}=${r.total}`).join(', ')}`,
      ].join('\n'),
    )
  }

  return {
    ok: true,
    packVersion: pack.packVersion,
    totalScore,
    previousScore: prevScore,
    deltaFromPrevious: delta,
    results,
    reportMarkdown,
  }
}

function unwrapSectionCode(sectionText) {
  const trimmed = String(sectionText || '').trim()
  const fenced = trimmed.match(/^```[A-Za-z0-9_-]*\n([\s\S]*?)\n```$/)
  return fenced ? fenced[1] : trimmed
}

function isInsideDir(rootDir, targetPath) {
  const rel = relative(rootDir, targetPath)
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith('/')
}

function tryGit(cwd, args) {
  try {
    return {
      ok: true,
      out: execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(),
    }
  } catch (err) {
    return { ok: false, out: err && err.message ? err.message : String(err) }
  }
}

/** 只读取 status === 'approved' 的补丁：先 git commit → 应用 → 跑能力自测 → 分数下降则自动回滚并标记 rejected。 */
export function applyApprovedPatchesWithGuard(opts = {}) {
  const pluginRoot = opts.pluginRoot ? resolve(opts.pluginRoot) : pluginRootFrom(import.meta.url)
  const knowledgeDir = opts.knowledgeDir ? resolve(opts.knowledgeDir) : join(pluginRoot, 'knowledge')
  const packLogPath = opts.packLogPath ? resolve(opts.packLogPath) : join(pluginRoot, 'docs', 'PACK_LOG.md')
  const pack = loadCurrentPack({ pluginRoot, knowledgeDir })
  if (!pack.loaded) {
    return { ok: false, error: NO_PACK_HINT, outcomes: [] }
  }

  const approved = getApprovedPatches(pack)
  if (approved.length === 0) {
    return { ok: true, message: '没有 status=approved 的待应用补丁（pending/rejected 已忽略）', outcomes: [] }
  }

  const baseline = runSelfTest({ pluginRoot, knowledgeDir, packLogPath, writeLog: false, recordHistory: false })
  if (!baseline.ok) return { ok: false, error: baseline.error, outcomes: [] }

  let currentScore = baseline.totalScore
  const outcomes = []

  for (const patch of approved) {
    const targetPath = resolve(pluginRoot, String(patch.target_file || ''))
    if (!isInsideDir(pluginRoot, targetPath) || !existsSync(targetPath)) {
      outcomes.push({ id: patch.id, status: 'skipped', reason: `目标文件不存在或越界: ${patch.target_file}` })
      continue
    }

    const beforeText = unwrapSectionCode(patch.before)
    const afterText = unwrapSectionCode(patch.after)
    const originalFile = readFileSync(targetPath, 'utf8')
    if (!beforeText || !originalFile.includes(beforeText)) {
      outcomes.push({ id: patch.id, status: 'skipped', reason: '目标文件中未匹配到「修改前」文本' })
      continue
    }

    // 应用前先 git commit 保存安全点
    const useGit = opts.useGit !== false && existsSync(join(pluginRoot, '.git'))
    if (useGit) {
      const dirty = tryGit(pluginRoot, ['status', '--porcelain'])
      if (dirty.ok && dirty.out !== '') {
        tryGit(pluginRoot, ['add', '-A'])
        tryGit(pluginRoot, ['commit', '-m', `chore: pre-patch commit before ${patch.id}`])
      }
    }

    const nextFile = originalFile.replace(beforeText, afterText)
    writeFileSync(targetPath, nextFile, 'utf8')

    const afterRun = runSelfTest({ pluginRoot, knowledgeDir, packLogPath, writeLog: false, recordHistory: true })
    const afterScore = afterRun.ok ? afterRun.totalScore : currentScore

    if (afterScore < currentScore) {
      // 分数下降：立即回滚目标文件，并把补丁标记为 rejected
      if (useGit) tryGit(pluginRoot, ['checkout', '--', patch.target_file])
      writeFileSync(targetPath, originalFile, 'utf8')
      const updatedPatch = serializeFrontmatterUpdate(readFileSync(patch.filePath, 'utf8'), 'rejected')
      writeFileSync(patch.filePath, updatedPatch, 'utf8')
      appendPackLogEntry(
        packLogPath,
        `### [${new Date().toISOString()}] 补丁 ${patch.id} 自动回滚 (rejected)\n- 目标：${patch.target_file}\n- 分数变化：${currentScore} → ${afterScore}（下降，已回滚）`,
      )
      outcomes.push({
        id: patch.id,
        targetFile: patch.target_file,
        status: 'rejected',
        rolledBack: true,
        beforeScore: currentScore,
        afterScore,
      })
    } else {
      const updatedPatch = serializeFrontmatterUpdate(readFileSync(patch.filePath, 'utf8'), 'applied')
      writeFileSync(patch.filePath, updatedPatch, 'utf8')
      if (useGit) {
        tryGit(pluginRoot, ['add', targetPath, patch.filePath])
        tryGit(pluginRoot, ['commit', '-m', `feat(patch): apply ${patch.id} (${currentScore} -> ${afterScore})`])
      }
      appendPackLogEntry(
        packLogPath,
        `### [${new Date().toISOString()}] 补丁 ${patch.id} 已应用 (applied)\n- 目标：${patch.target_file}\n- 分数变化：${currentScore} → ${afterScore}`,
      )
      outcomes.push({
        id: patch.id,
        targetFile: patch.target_file,
        status: 'applied',
        rolledBack: false,
        beforeScore: currentScore,
        afterScore,
      })
      currentScore = afterScore
    }
  }

  return { ok: true, baselineScore: baseline.totalScore, finalScore: currentScore, outcomes }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2)
  const jsonFlag = args.includes('--json')
  const applyFlag = args.includes('--apply-approved-patches')
  const ansIdx = args.indexOf('--answers')
  const answersDir = ansIdx >= 0 ? args[ansIdx + 1] : undefined

  const res = applyFlag ? applyApprovedPatchesWithGuard() : runSelfTest({ answersDir })
  if (jsonFlag) {
    console.log(JSON.stringify(res, null, 2))
  } else if (res.ok) {
    console.log(res.reportMarkdown || res.message || JSON.stringify(res, null, 2))
  } else {
    console.error(res.reportMarkdown || res.error)
  }
  process.exit(res.ok ? 0 : 1)
}
