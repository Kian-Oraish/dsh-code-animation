#!/usr/bin/env node
// ============================================================================
// knowledge/import-pack.mjs · 能力包导入与版本回退工具（对应「导入能力包：<路径>」）
// ----------------------------------------------------------------------------
// 用法：
//   node knowledge/import-pack.mjs <能力包目录> [--json]
//   node knowledge/import-pack.mjs --rollback [<pack_version>] [--json]
// ============================================================================
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { validatePack } from './validate-pack.mjs'
import { exportClientSnapshot, loadCurrentPack } from './loader.mjs'
import { appendPackLogEntry, pluginRootFrom, readJsonSafe } from './lib/pack-utils.mjs'

function updateCurrentPointer(knowledgeDir, version, previousVersion) {
  const currentLink = join(knowledgeDir, 'current')
  try {
    const st = lstatSync(currentLink)
    if (st) rmSync(currentLink, { recursive: true, force: true })
  } catch { /* not present */ }

  symlinkSync(join('packs', version), currentLink, 'dir')

  const meta = {
    pack_version: version,
    imported_at: new Date().toISOString(),
    previous_version: previousVersion || '',
    path: `packs/${version}`,
  }
  writeFileSync(join(knowledgeDir, 'current.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8')
}

function diffPacks(prevPack, nextPack) {
  const prevPatterns = prevPack && prevPack.loaded ? prevPack.patterns : {}
  const nextPatterns = nextPack.patterns || {}
  const addedPatterns = []
  const changedPatterns = []

  for (const id of Object.keys(nextPatterns)) {
    if (!prevPatterns[id]) {
      addedPatterns.push(id)
    } else if (readFileSync(prevPatterns[id].filePath, 'utf8') !== readFileSync(nextPatterns[id].filePath, 'utf8')) {
      changedPatterns.push(id)
    }
  }

  const prevExIds = new Set((prevPack?.examples || []).map((e) => e.id))
  const nextExIds = (nextPack.examples || []).map((e) => e.id)
  const addedExamples = nextExIds.filter((id) => !prevExIds.has(id))

  const prevExamIds = new Set((prevPack?.exams || []).map((e) => e.id))
  const nextExamIds = (nextPack.exams || []).map((e) => e.id)
  const addedExams = nextExamIds.filter((id) => !prevExamIds.has(id))

  const calChanges = []
  const prevCal = prevPack?.calibration || {}
  const nextCal = nextPack.calibration || {}
  for (const key of Object.keys(nextCal)) {
    if (JSON.stringify(prevCal[key]) !== JSON.stringify(nextCal[key])) {
      calChanges.push(key)
    }
  }

  const pendingPatches = (nextPack.patches || []).filter((p) => p.status === 'pending').map((p) => ({ id: p.id, target: p.target_file }))
  const approvedPatches = (nextPack.patches || []).filter((p) => p.status === 'approved').map((p) => ({ id: p.id, target: p.target_file }))

  return {
    addedPatterns,
    changedPatterns,
    addedExamples,
    addedExams,
    calChanges,
    pendingPatches,
    approvedPatches,
  }
}

function formatImportReport({ packVersion, previousVersion, summary, diff }) {
  return [
    `## 能力包导入报告 · v${packVersion}`,
    `- 上一版本：${previousVersion ? 'v' + previousVersion : '（首次导入）'}`,
    `- 收录规模：${summary.films.length} 支原片 / ${summary.shotsCount} 镜头 / ${summary.patternsCount} 张卡片 / ${summary.examplesCount} 个样例 / ${summary.examsCount} 道考题`,
    `- 标定状态：${summary.provisional ? 'provisional（仅作参考，未满 3 支原片）' : '已生效标定数据'}`,
    `- 新增手法卡片：${diff.addedPatterns.length > 0 ? diff.addedPatterns.join(', ') : '无'}`,
    `- 变更手法卡片：${diff.changedPatterns.length > 0 ? diff.changedPatterns.join(', ') : '无'}`,
    `- 标定变化字段：${diff.calChanges.length > 0 ? diff.calChanges.join(', ') : '无'}`,
    `- 新增示范样例：${diff.addedExamples.length > 0 ? diff.addedExamples.join(', ') : '无'}`,
    `- 新增自测考题：${diff.addedExams.length > 0 ? diff.addedExams.join(', ') : '无'}`,
    `- 待审批补丁（pending）：${diff.pendingPatches.length > 0 ? diff.pendingPatches.map((p) => `${p.id} -> ${p.target}`).join('；') : '无'}`,
    `- 已批准待应用补丁（approved）：${diff.approvedPatches.length > 0 ? diff.approvedPatches.map((p) => `${p.id} -> ${p.target}`).join('；') : '无'}`,
  ].join('\n')
}

export function importPack(rawSourceDir, opts = {}) {
  const pluginRoot = opts.pluginRoot ? resolve(opts.pluginRoot) : pluginRootFrom(import.meta.url)
  const knowledgeDir = opts.knowledgeDir ? resolve(opts.knowledgeDir) : join(pluginRoot, 'knowledge')
  const packLogPath = opts.packLogPath ? resolve(opts.packLogPath) : join(pluginRoot, 'docs', 'PACK_LOG.md')

  const validation = validatePack(rawSourceDir)
  if (!validation.ok) {
    return {
      ok: false,
      errors: validation.errors,
      warnings: validation.warnings,
      reportMarkdown: `导入已拒绝，校验共发现 ${validation.errors.length} 个错误：\n- ${validation.errors.join('\n- ')}`,
    }
  }

  const prevPack = loadCurrentPack({ knowledgeDir })
  const previousVersion = prevPack.loaded ? prevPack.packVersion : ''
  const packVersion = validation.summary.packVersion

  const packsRoot = join(knowledgeDir, 'packs')
  const destDir = join(packsRoot, packVersion)
  mkdirSync(packsRoot, { recursive: true })
  if (existsSync(destDir)) {
    rmSync(destDir, { recursive: true, force: true })
  }
  cpSync(resolve(rawSourceDir), destDir, { recursive: true })

  updateCurrentPointer(knowledgeDir, packVersion, previousVersion)
  const nextPack = loadCurrentPack({ knowledgeDir })
  const snapshot = exportClientSnapshot(nextPack)
  writeFileSync(join(knowledgeDir, 'current-snapshot.json'), JSON.stringify(snapshot, null, 2) + '\n', 'utf8')

  const diff = diffPacks(prevPack, nextPack)
  const reportMarkdown = formatImportReport({
    packVersion,
    previousVersion,
    summary: validation.summary,
    diff,
  })

  if (opts.writeLog !== false) {
    appendPackLogEntry(
      packLogPath,
      [
        `### [${new Date().toISOString()}] 导入能力包 v${packVersion}`,
        `- 回退基线：${previousVersion || '无'}`,
        `- 新增/变更卡片：${diff.addedPatterns.length} 新增 / ${diff.changedPatterns.length} 变更`,
        `- 考题数：${validation.summary.examsCount}；待审批补丁：${diff.pendingPatches.length}`,
      ].join('\n'),
    )
  }

  return {
    ok: true,
    packVersion,
    previousVersion,
    destDir,
    summary: validation.summary,
    diff,
    snapshot,
    reportMarkdown,
  }
}

export function rollbackPack(targetVersion, opts = {}) {
  const pluginRoot = opts.pluginRoot ? resolve(opts.pluginRoot) : pluginRootFrom(import.meta.url)
  const knowledgeDir = opts.knowledgeDir ? resolve(opts.knowledgeDir) : join(pluginRoot, 'knowledge')
  const packLogPath = opts.packLogPath ? resolve(opts.packLogPath) : join(pluginRoot, 'docs', 'PACK_LOG.md')

  const curMeta = readJsonSafe(join(knowledgeDir, 'current.json')).value || {}
  const curVersion = curMeta.pack_version || ''
  let version = targetVersion
  if (!version) {
    if (curMeta.previous_version) version = curMeta.previous_version
    else {
      const packsDir = join(knowledgeDir, 'packs')
      const versions = existsSync(packsDir)
        ? readdirSync(packsDir).filter((v) => !v.startsWith('.') && v !== curVersion).sort()
        : []
      version = versions[versions.length - 1] || ''
    }
  }

  if (!version || !existsSync(join(knowledgeDir, 'packs', version))) {
    return { ok: false, error: `找不到可回退的能力包版本: ${version || '(空)'}` }
  }

  updateCurrentPointer(knowledgeDir, version, curVersion)
  const nextPack = loadCurrentPack({ knowledgeDir })
  const snapshot = exportClientSnapshot(nextPack)
  writeFileSync(join(knowledgeDir, 'current-snapshot.json'), JSON.stringify(snapshot, null, 2) + '\n', 'utf8')

  if (opts.writeLog !== false) {
    appendPackLogEntry(
      packLogPath,
      `### [${new Date().toISOString()}] 回退能力包 v${curVersion || '?'} → v${version}`,
    )
  }

  return { ok: true, packVersion: version, previousVersion: curVersion, snapshot }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2)
  const jsonFlag = args.includes('--json')
  const rollbackIdx = args.indexOf('--rollback')

  let res
  if (rollbackIdx >= 0) {
    const verArg = args[rollbackIdx + 1] && !args[rollbackIdx + 1].startsWith('-') ? args[rollbackIdx + 1] : ''
    res = rollbackPack(verArg)
  } else {
    const src = args.find((a) => !a.startsWith('-'))
    if (!src) {
      console.error('用法: node knowledge/import-pack.mjs <能力包目录> | --rollback [<pack_version>] [--json]')
      process.exit(2)
    }
    res = importPack(src)
  }

  if (jsonFlag) {
    console.log(JSON.stringify(res, null, 2))
  } else if (res.ok) {
    console.log(res.reportMarkdown || `已回退能力包到 v${res.packVersion}`)
  } else {
    console.error(res.reportMarkdown || res.error)
  }
  process.exit(res.ok ? 0 : 1)
}
