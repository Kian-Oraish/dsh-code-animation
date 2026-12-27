#!/usr/bin/env node
// ============================================================================
// knowledge/validate-pack.mjs · 能力包规范 v1 导入/导出校验器（Spec §7）
// ----------------------------------------------------------------------------
// 用法：
//   node knowledge/validate-pack.mjs <能力包目录> [--json]
// 导出：validatePack(packDir) -> { ok, errors, warnings, summary }
// ============================================================================
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve, relative, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  REQUIRED_CALIBRATION_KEYS,
  REQUIRED_PATTERN_SECTIONS,
  REQUIRED_PATCH_SECTIONS,
  REQUIRED_SHOT_CATEGORIES,
  REQUIRED_VOCAB_CATEGORIES,
  VALID_PATCH_STATUSES,
  VALID_PATCH_TYPES,
  extractMarkdownSections,
  extractVocabTermSets,
  findSectionContent,
  listDirFiles,
  parseFrontmatterMarkdown,
  readJsonSafe,
  unwrapVocabCategories,
  vocabEntryHasDescription,
} from './lib/pack-utils.mjs'

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/

function isInsideDir(rootDir, targetPath) {
  const rel = relative(rootDir, targetPath)
  return rel === '' || (!rel.startsWith('..') && !rel.startsWith('/'))
}

function asArray(v) {
  if (Array.isArray(v)) return v
  if (v === undefined || v === null || v === '') return []
  return [v]
}

function checkEnumList(vocabSets, category, values, ctxLabel, errors) {
  const set = vocabSets[category]
  if (!set || set.size === 0) {
    errors.push(`${ctxLabel}: vocab 缺少类目 ${category}`)
    return
  }
  const items = asArray(values)
  for (const val of items) {
    if (typeof val !== 'string' || !set.has(val)) {
      errors.push(`${ctxLabel}: 字段 ${category}="${val}" 不在 vocab.json 允许词表中`)
    }
  }
}

export function validatePack(rawPackDir) {
  const errors = []
  const warnings = []
  const packDir = resolve(String(rawPackDir || ''))

  if (!rawPackDir || !existsSync(packDir) || !statSync(packDir).isDirectory()) {
    return { ok: false, errors: [`能力包目录不存在: ${packDir}`], warnings, summary: null }
  }

  // 1. manifest.json
  const manifestPath = join(packDir, 'manifest.json')
  if (!existsSync(manifestPath)) {
    errors.push('缺少 manifest.json')
    return { ok: false, errors, warnings, summary: null }
  }
  const mfRes = readJsonSafe(manifestPath)
  if (!mfRes.ok) {
    errors.push(`manifest.json JSON 解析失败: ${mfRes.error}`)
    return { ok: false, errors, warnings, summary: null }
  }
  const manifest = mfRes.value
  if (String(manifest.spec_version || '') !== '1') {
    errors.push(`manifest.spec_version 必须为 "1"，当前为 "${manifest.spec_version}"`)
  }
  if (typeof manifest.pack_version !== 'string' || !SEMVER_RE.test(manifest.pack_version)) {
    errors.push(`manifest.pack_version 必须符合语义化版本 (如 0.3.0)，当前为 "${manifest.pack_version}"`)
  }
  if (typeof manifest.created_at !== 'string' || manifest.created_at.trim() === '') {
    errors.push('manifest.created_at 缺失')
  }
  if (!Array.isArray(manifest.films) || manifest.films.length === 0) {
    errors.push('manifest.films 必须是非空影片 ID 数组')
  }
  if (!manifest.counts || typeof manifest.counts !== 'object') {
    errors.push('manifest.counts 缺失')
  } else {
    for (const k of ['shots', 'patterns', 'examples', 'exams', 'patches_pending']) {
      if (typeof manifest.counts[k] !== 'number' || !Number.isInteger(manifest.counts[k]) || manifest.counts[k] < 0) {
        errors.push(`manifest.counts.${k} 必须是非负整数`)
      }
    }
  }
  if (typeof manifest.executor_model !== 'string' || manifest.executor_model.trim() === '') {
    errors.push('manifest.executor_model 缺失')
  }
  if (!Array.isArray(manifest.changelog)) {
    errors.push('manifest.changelog 必须是数组')
  }

  // 2. vocab.json
  const vocabPath = join(packDir, 'vocab.json')
  let vocabSets = {}
  if (!existsSync(vocabPath)) {
    errors.push('缺少 vocab.json')
  } else {
    const vRes = readJsonSafe(vocabPath)
    if (!vRes.ok) {
      errors.push(`vocab.json 解析失败: ${vRes.error}`)
    } else {
      const vocab = unwrapVocabCategories(vRes.value)
      for (const cat of REQUIRED_VOCAB_CATEGORIES) {
        if (!vocab[cat] || (typeof vocab[cat] !== 'object')) {
          errors.push(`vocab.json 缺少必需类目: ${cat}`)
        }
      }
      vocabSets = extractVocabTermSets(vRes.value)
      for (const cat of REQUIRED_VOCAB_CATEGORIES) {
        const rawCat = vocab[cat]
        if (!vocabSets[cat] || vocabSets[cat].size === 0) {
          errors.push(`vocab.json 类目 ${cat} 不能为空`)
          continue
        }
        if (Array.isArray(rawCat)) {
          rawCat.forEach((entry, i) => {
            if (!vocabEntryHasDescription(entry)) {
              warnings.push(`vocab.json[${cat}][${i}] 缺少定义或判别标准`)
            }
          })
        } else if (rawCat && typeof rawCat === 'object') {
          for (const term of Object.keys(rawCat)) {
            if (!vocabEntryHasDescription(rawCat[term])) {
              warnings.push(`vocab.json[${cat}].${term} 缺少定义或判别标准`)
            }
          }
        }
      }
      if (vocabSets.shot_category) {
        for (const reqCat of REQUIRED_SHOT_CATEGORIES) {
          if (!vocabSets.shot_category.has(reqCat)) {
            errors.push(`vocab.json shot_category 缺少必需分组类别 "${reqCat}"`)
          }
        }
      }
    }
  }

  // 3. calibration.json
  const calPath = join(packDir, 'calibration.json')
  let calibration = null
  if (!existsSync(calPath)) {
    errors.push('缺少 calibration.json')
  } else {
    const calRes = readJsonSafe(calPath)
    if (!calRes.ok) {
      errors.push(`calibration.json 解析失败: ${calRes.error}`)
    } else {
      calibration = calRes.value
      if (typeof calibration.sample_films !== 'number' || !Number.isInteger(calibration.sample_films) || calibration.sample_films < 0) {
        errors.push('calibration.sample_films 必须是非负整数')
      }
      if (typeof calibration.provisional !== 'boolean') {
        errors.push('calibration.provisional 必须是布尔值')
      } else if (typeof calibration.sample_films === 'number' && calibration.sample_films < 3 && calibration.provisional !== true) {
        errors.push(`calibration.sample_films=${calibration.sample_films} (< 3) 时，provisional 必须为 true`)
      }
      for (const key of REQUIRED_CALIBRATION_KEYS) {
        if (calibration[key] === undefined) {
          errors.push(`calibration.json 缺少关键标定字段: ${key}`)
        }
      }
    }
  }

  // 4. patterns/*.md
  const patternsDir = join(packDir, 'patterns')
  const patternIds = new Set()
  const patternStatusMap = {}
  const patternFiles = listDirFiles(patternsDir, '.md')
  if (patternFiles.length === 0) {
    errors.push('patterns/ 目录下至少需要 1 张手法卡片')
  }
  for (const fileName of patternFiles) {
    const filePath = join(patternsDir, fileName)
    const rawMd = readFileSync(filePath, 'utf8')
    const parsed = parseFrontmatterMarkdown(rawMd)
    const expectedId = basename(fileName, '.md')
    if (!parsed.hasFrontmatter) {
      errors.push(`patterns/${fileName}: 缺少 YAML frontmatter`)
      continue
    }
    const fm = parsed.meta
    if (typeof fm.id !== 'string' || fm.id.trim() === '') {
      errors.push(`patterns/${fileName}: frontmatter 缺少 id`)
    } else {
      if (fm.id !== expectedId) {
        errors.push(`patterns/${fileName}: frontmatter.id ("${fm.id}") 与文件名 "${expectedId}" 不一致`)
      }
      patternIds.add(fm.id)
      patternStatusMap[fm.id] = fm.status
    }
    for (const reqField of ['name', 'tags', 'shot_category', 'emotion', 'energy_range', 'sources', 'status']) {
      if (fm[reqField] === undefined || fm[reqField] === '') {
        errors.push(`patterns/${fileName}: frontmatter 缺少 ${reqField}`)
      }
    }
    if (fm.shot_category !== undefined) {
      checkEnumList(vocabSets, 'shot_category', fm.shot_category, `patterns/${fileName}`, errors)
    }
    if (fm.emotion !== undefined) {
      checkEnumList(vocabSets, 'emotion', fm.emotion, `patterns/${fileName}`, errors)
    }
    if (!Array.isArray(fm.energy_range) || fm.energy_range.length !== 2 ||
        typeof fm.energy_range[0] !== 'number' || typeof fm.energy_range[1] !== 'number' ||
        fm.energy_range[0] > fm.energy_range[1]) {
      errors.push(`patterns/${fileName}: energy_range 必须是 [min, max] 数字数组`)
    }
    if (!['verified', 'candidate'].includes(fm.status)) {
      errors.push(`patterns/${fileName}: status 必须为 verified 或 candidate，当前 "${fm.status}"`)
    }
    const sources = asArray(fm.sources).filter((s) => String(s).trim() !== '')
    if (fm.status === 'verified' && sources.length < 2) {
      errors.push(`patterns/${fileName}: status=verified 要求 sources 至少有 2 个不同来源，当前 ${sources.length} 个`)
    }
    const { sections } = extractMarkdownSections(parsed.body)
    for (const secName of REQUIRED_PATTERN_SECTIONS) {
      const content = findSectionContent(sections, secName)
      if (content === undefined || content.trim() === '') {
        errors.push(`patterns/${fileName}: 缺少必填正文节 "## ${secName}"`)
      }
    }
  }

  // 5. index.json
  const indexPath = join(packDir, 'index.json')
  if (!existsSync(indexPath)) {
    errors.push('缺少 index.json')
  } else {
    const idxRes = readJsonSafe(indexPath)
    if (!idxRes.ok) {
      errors.push(`index.json 解析失败: ${idxRes.error}`)
    } else {
      const entries = Array.isArray(idxRes.value)
        ? idxRes.value
        : (Array.isArray(idxRes.value && idxRes.value.patterns) ? idxRes.value.patterns : null)
      if (entries === null) {
        errors.push('index.json 必须是索引条目数组（或含 patterns 数组）')
      } else {
        for (let i = 0; i < entries.length; i += 1) {
          const item = entries[i]
          if (!item || typeof item.id !== 'string' || !patternIds.has(item.id)) {
            errors.push(`index.json[${i}]: id="${item && item.id}" 在 patterns/ 中不存在`)
          }
          if (typeof item.file !== 'string' || item.file.trim() === '') {
            errors.push(`index.json[${i}]: 缺少 file 路径`)
          } else {
            const resolvedFile = resolve(packDir, item.file)
            if (!isInsideDir(packDir, resolvedFile) || !existsSync(resolvedFile)) {
              errors.push(`index.json[${i}]: 引用的文件不存在 (${item.file})`)
            }
          }
          if (item.shot_category !== undefined) {
            checkEnumList(vocabSets, 'shot_category', item.shot_category, `index.json[${item.id}]`, errors)
          }
          if (item.emotion !== undefined) {
            checkEnumList(vocabSets, 'emotion', item.emotion, `index.json[${item.id}]`, errors)
          }
        }
        const indexedIds = new Set(entries.map((e) => e && e.id))
        for (const pid of patternIds) {
          if (!indexedIds.has(pid)) {
            errors.push(`patterns/${pid}.md 未在 index.json 中建索引`)
          }
        }
      }
    }
  }

  // 6. films/<film_id>/
  let totalShots = 0
  if (Array.isArray(manifest.films)) {
    for (const filmId of manifest.films) {
      const filmDir = join(packDir, 'films', filmId)
      if (!existsSync(filmDir)) {
        errors.push(`manifest 声明的影片目录不存在: films/${filmId}/`)
        continue
      }
      const metaPath = join(filmDir, 'meta.json')
      if (!existsSync(metaPath)) {
        errors.push(`films/${filmId}/ 缺少 meta.json`)
      } else {
        const metaRes = readJsonSafe(metaPath)
        if (!metaRes.ok) errors.push(`films/${filmId}/meta.json 解析失败: ${metaRes.error}`)
        else {
          const m = metaRes.value
          for (const reqMeta of ['structure', 'energy_curve', 'palette_script']) {
            if (m[reqMeta] === undefined) warnings.push(`films/${filmId}/meta.json 建议补充 ${reqMeta}`)
          }
        }
      }

      const metricsPath = join(filmDir, 'metrics.json')
      if (!existsSync(metricsPath)) {
        errors.push(`films/${filmId}/ 缺少 metrics.json`)
      } else {
        const mtRes = readJsonSafe(metricsPath)
        if (!mtRes.ok) errors.push(`films/${filmId}/metrics.json 解析失败: ${mtRes.error}`)
      }

      const shotsPath = join(filmDir, 'shots.jsonl')
      if (!existsSync(shotsPath)) {
        errors.push(`films/${filmId}/ 缺少 shots.jsonl`)
      } else {
        const lines = readFileSync(shotsPath, 'utf8').split(/\r?\n/).filter((l) => l.trim() !== '')
        if (lines.length === 0) errors.push(`films/${filmId}/shots.jsonl 不能为空`)
        lines.forEach((line, idx) => {
          let shot
          try {
            shot = JSON.parse(line)
          } catch (err) {
            errors.push(`films/${filmId}/shots.jsonl:${idx + 1} JSON 解析失败`)
            return
          }
          totalShots += 1
          const ctx = `films/${filmId}/shots.jsonl:${idx + 1}`
          for (const rf of [
            'film_id', 'shot_no', 't_in', 't_out', 'duration', 'shot_category',
            'shot_size', 'camera_move', 'composition', 'layers', 'elements',
            'text_treatment', 'light', 'palette', 'emotion', 'energy', 'transition_out', 'purpose',
          ]) {
            if (shot[rf] === undefined) errors.push(`${ctx}: 缺少必填字段 ${rf}`)
          }
          if (shot.shot_category !== undefined) checkEnumList(vocabSets, 'shot_category', shot.shot_category, ctx, errors)
          if (shot.shot_size !== undefined) checkEnumList(vocabSets, 'shot_size', shot.shot_size, ctx, errors)
          if (shot.camera_move !== undefined) checkEnumList(vocabSets, 'camera_move', shot.camera_move, ctx, errors)
          if (shot.composition !== undefined) checkEnumList(vocabSets, 'composition', shot.composition, ctx, errors)
          if (shot.text_treatment !== undefined) checkEnumList(vocabSets, 'text_treatment', shot.text_treatment, ctx, errors)
          if (shot.light !== undefined) checkEnumList(vocabSets, 'light', shot.light, ctx, errors)
          if (shot.emotion !== undefined) checkEnumList(vocabSets, 'emotion', shot.emotion, ctx, errors)
          if (shot.transition_out !== undefined) checkEnumList(vocabSets, 'transition', shot.transition_out, ctx, errors)
          if (Array.isArray(shot.elements)) {
            shot.elements.forEach((elItem, eIdx) => {
              if (elItem && elItem.role !== undefined) {
                checkEnumList(vocabSets, 'layer_role', elItem.role, `${ctx}.elements[${eIdx}]`, errors)
              }
            })
          }
          if (Array.isArray(shot.reusable_patterns)) {
            for (const pid of shot.reusable_patterns) {
              if (!patternIds.has(pid)) {
                errors.push(`${ctx}: 引用的 reusable_patterns "${pid}" 在 patterns/ 中不存在`)
              }
            }
          }
        })
      }

      const codeMapPath = join(filmDir, 'code_map.json')
      if (existsSync(codeMapPath)) {
        const cmRes = readJsonSafe(codeMapPath)
        if (!cmRes.ok || !Array.isArray(cmRes.value)) {
          errors.push(`films/${filmId}/code_map.json 必须是合法 JSON 数组`)
        } else {
          cmRes.value.forEach((entry, ci) => {
            if (entry && typeof entry.snippet_ref === 'string' && entry.snippet_ref.trim() !== '') {
              const targetRef = resolve(packDir, entry.snippet_ref)
              if (!isInsideDir(packDir, targetRef) || !existsSync(targetRef)) {
                errors.push(`films/${filmId}/code_map.json[${ci}]: snippet_ref 不存在 (${entry.snippet_ref})`)
              }
            }
          })
        }
      }
    }
  }

  // 7. examples/<example_id>/
  const examplesDir = join(packDir, 'examples')
  const exampleDirs = listDirFiles(examplesDir).filter((name) => statSync(join(examplesDir, name)).isDirectory())
  for (const exId of exampleDirs) {
    const exDir = join(examplesDir, exId)
    const specPath = join(exDir, 'spec.json')
    if (!existsSync(specPath)) {
      errors.push(`examples/${exId}/ 缺少 spec.json`)
    } else {
      const sRes = readJsonSafe(specPath)
      if (!sRes.ok) errors.push(`examples/${exId}/spec.json 解析失败`)
      else {
        const sp = sRes.value
        const pid = sp.pattern_id || (Array.isArray(sp.reusable_patterns) ? sp.reusable_patterns[0] : '')
        if (!pid || !patternIds.has(pid)) {
          errors.push(`examples/${exId}/spec.json: 引用的 pattern_id "${pid}" 在 patterns/ 中不存在`)
        }
        if (sp.shot_category !== undefined) checkEnumList(vocabSets, 'shot_category', sp.shot_category, `examples/${exId}`, errors)
        if (sp.shot_size !== undefined) checkEnumList(vocabSets, 'shot_size', sp.shot_size, `examples/${exId}`, errors)
        if (sp.camera_move !== undefined) checkEnumList(vocabSets, 'camera_move', sp.camera_move, `examples/${exId}`, errors)
        if (sp.composition !== undefined) checkEnumList(vocabSets, 'composition', sp.composition, `examples/${exId}`, errors)
        if (sp.emotion !== undefined) checkEnumList(vocabSets, 'emotion', sp.emotion, `examples/${exId}`, errors)
        if (sp.transition_out !== undefined) checkEnumList(vocabSets, 'transition', sp.transition_out, `examples/${exId}`, errors)
      }
    }
    const codePath = join(exDir, 'code.js')
    if (!existsSync(codePath) || readFileSync(codePath, 'utf8').trim() === '') {
      errors.push(`examples/${exId}/ 缺少或为空 code.js`)
    }
    const pngPath = join(exDir, 'render.png')
    if (!existsSync(pngPath) || statSync(pngPath).size === 0) {
      errors.push(`examples/${exId}/ 缺少或为空 render.png`)
    }
    const notesPath = join(exDir, 'notes.md')
    if (!existsSync(notesPath) || readFileSync(notesPath, 'utf8').trim() === '') {
      errors.push(`examples/${exId}/ 缺少或为空 notes.md`)
    }
  }

  // 8. exams/<exam_id>/
  const examsDir = join(packDir, 'exams')
  const examDirs = listDirFiles(examsDir).filter((name) => statSync(join(examsDir, name)).isDirectory())
  for (const examId of examDirs) {
    const examDir = join(examsDir, examId)
    const qPath = join(examDir, 'question.json')
    if (!existsSync(qPath)) {
      errors.push(`exams/${examId}/ 缺少 question.json`)
    } else {
      const qRes = readJsonSafe(qPath)
      if (!qRes.ok) errors.push(`exams/${examId}/question.json 解析失败`)
      else {
        const q = qRes.value
        if (typeof q.exam_id !== 'string' || q.exam_id.trim() === '') errors.push(`exams/${examId}/question.json 缺少 exam_id`)
        if (typeof q.pattern_id !== 'string' || !patternIds.has(q.pattern_id)) {
          errors.push(`exams/${examId}/question.json: 引用的 pattern_id "${q.pattern_id}" 在 patterns/ 中不存在`)
        }
        if (!q.shot_spec || typeof q.shot_spec !== 'object') {
          errors.push(`exams/${examId}/question.json 缺少 shot_spec 对象`)
        } else {
          if (q.shot_spec.code_recipe !== undefined) {
            errors.push(`exams/${examId}/question.json: 考题 shot_spec 严禁携带参考答案 code_recipe`)
          }
          if (q.shot_spec.shot_category !== undefined) checkEnumList(vocabSets, 'shot_category', q.shot_spec.shot_category, `exams/${examId}`, errors)
          if (q.shot_spec.shot_size !== undefined) checkEnumList(vocabSets, 'shot_size', q.shot_spec.shot_size, `exams/${examId}`, errors)
          if (q.shot_spec.camera_move !== undefined) checkEnumList(vocabSets, 'camera_move', q.shot_spec.camera_move, `exams/${examId}`, errors)
          if (q.shot_spec.composition !== undefined) checkEnumList(vocabSets, 'composition', q.shot_spec.composition, `exams/${examId}`, errors)
          if (q.shot_spec.emotion !== undefined) checkEnumList(vocabSets, 'emotion', q.shot_spec.emotion, `exams/${examId}`, errors)
        }
        if (!Array.isArray(q.constraints) || q.constraints.length === 0) {
          errors.push(`exams/${examId}/question.json 缺少 constraints 数组`)
        }
      }
    }
    const refDir = join(examDir, 'reference')
    if (!existsSync(refDir) || !statSync(refDir).isDirectory()) {
      errors.push(`exams/${examId}/ 缺少 reference/ 目录`)
    } else if (listDirFiles(refDir).length === 0) {
      errors.push(`exams/${examId}/reference/ 不能为空`)
    }
    const rPath = join(examDir, 'rubric.json')
    if (!existsSync(rPath)) {
      errors.push(`exams/${examId}/ 缺少 rubric.json`)
    } else {
      const rRes = readJsonSafe(rPath)
      if (!rRes.ok || !rRes.value || typeof rRes.value !== 'object') {
        errors.push(`exams/${examId}/rubric.json 解析失败`)
      } else {
        let totalWeight = 0
        for (const k of Object.keys(rRes.value)) {
          const item = rRes.value[k]
          if (!item || typeof item.weight !== 'number' || item.weight < 0) {
            errors.push(`exams/${examId}/rubric.json.${k} 缺少有效 numeric weight`)
          } else {
            totalWeight += item.weight
          }
        }
        if (Math.abs(totalWeight - 100) > 1e-6) {
          errors.push(`exams/${examId}/rubric.json 权重总和必须为 100，当前为 ${totalWeight}`)
        }
      }
    }
  }

  // 9. lessons/ & lessons/patches/
  const lessonsPath = join(packDir, 'lessons', 'lessons.md')
  if (!existsSync(lessonsPath)) {
    errors.push('缺少 lessons/lessons.md')
  }
  const patchesDir = join(packDir, 'lessons', 'patches')
  const patchFiles = listDirFiles(patchesDir, '.md')
  const patchStatusCounts = { pending: 0, approved: 0, rejected: 0, applied: 0 }
  for (const pf of patchFiles) {
    const parsed = parseFrontmatterMarkdown(readFileSync(join(patchesDir, pf), 'utf8'))
    if (!parsed.hasFrontmatter) {
      errors.push(`lessons/patches/${pf}: 缺少 YAML frontmatter`)
      continue
    }
    const fm = parsed.meta
    for (const rf of ['id', 'target_plugin', 'target_file', 'type', 'status', 'based_on']) {
      if (fm[rf] === undefined || fm[rf] === '') {
        errors.push(`lessons/patches/${pf}: frontmatter 缺少 ${rf}`)
      }
    }
    if (fm.type !== undefined && !VALID_PATCH_TYPES.includes(fm.type)) {
      errors.push(`lessons/patches/${pf}: type="${fm.type}" 必须是 ${VALID_PATCH_TYPES.join('/')}`)
    }
    if (fm.status !== undefined) {
      if (!VALID_PATCH_STATUSES.includes(fm.status)) {
        errors.push(`lessons/patches/${pf}: status="${fm.status}" 必须是 ${VALID_PATCH_STATUSES.join('/')}`)
      } else {
        patchStatusCounts[fm.status] += 1
      }
    }
    if (!Array.isArray(fm.based_on) || fm.based_on.length === 0) {
      errors.push(`lessons/patches/${pf}: based_on 必须是非空经验 id 数组`)
    }
    const { sections } = extractMarkdownSections(parsed.body)
    for (const secName of REQUIRED_PATCH_SECTIONS) {
      const content = findSectionContent(sections, secName)
      if (content === undefined || content.trim() === '') {
        errors.push(`lessons/patches/${pf}: 缺少必填节 "## ${secName}"`)
      }
    }
  }

  const summary = {
    packVersion: manifest.pack_version || '',
    films: Array.isArray(manifest.films) ? manifest.films.slice() : [],
    shotsCount: totalShots,
    patternsCount: patternFiles.length,
    verifiedPatterns: Object.values(patternStatusMap).filter((s) => s === 'verified').length,
    examplesCount: exampleDirs.length,
    examsCount: examDirs.length,
    patches: patchStatusCounts,
    provisional: calibration ? calibration.provisional === true : true,
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary,
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2)
  const jsonFlag = args.includes('--json')
  const target = args.find((a) => !a.startsWith('-'))
  if (!target) {
    console.error('用法: node knowledge/validate-pack.mjs <能力包目录> [--json]')
    process.exit(2)
  }
  const result = validatePack(target)
  if (jsonFlag) {
    console.log(JSON.stringify(result, null, 2))
  } else if (result.ok) {
    console.log(`PASS: 能力包校验通过 (${result.summary.packVersion}) — ${result.summary.patternsCount} 张卡片, ${result.summary.examplesCount} 个样例, ${result.summary.examsCount} 道考题`)
    if (result.warnings.length > 0) console.log(`提示 (${result.warnings.length}):\n- ${result.warnings.join('\n- ')}`)
  } else {
    console.error(`FAIL: 能力包校验未通过，共 ${result.errors.length} 个错误:\n- ${result.errors.join('\n- ')}`)
  }
  process.exit(result.ok ? 0 : 1)
}
