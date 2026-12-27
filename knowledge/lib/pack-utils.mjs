// ============================================================================
// knowledge/lib/pack-utils.mjs · 能力包通用解析、词表提取与文档读写工具
// 零第三方运行时依赖，供 validate-pack / import-pack / loader / self-test 共用。
// ============================================================================
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const VALID_PATCH_TYPES = ['rule', 'threshold', 'template', 'example', 'forbidden']
export const VALID_PATCH_STATUSES = ['pending', 'approved', 'rejected', 'applied']
export const REQUIRED_VOCAB_CATEGORIES = [
  'shot_size',
  'camera_move',
  'composition',
  'transition',
  'shot_category',
  'layer_role',
  'motion_easing',
  'text_treatment',
  'emotion',
  'light',
]
export const REQUIRED_SHOT_CATEGORIES = ['hero', 'a_roll', 'b_roll', 'title_card', 'transition_bridge']
export const REQUIRED_PATTERN_SECTIONS = [
  '一句话',
  '什么时候用',
  '什么时候不用',
  '参数范围',
  '代码配方',
  '验收标准',
  '反例',
]
export const REQUIRED_PATCH_SECTIONS = ['修改原因', '修改前', '修改后', '预期效果']
export const REQUIRED_CALIBRATION_KEYS = [
  'shot_duration_s',
  'cuts_on_beat_ratio',
  'same_shot_size_consecutive_ratio',
  'transition_mix',
  'camera_static_ratio',
  'easing_mix',
  'luma',
  'text_on_screen_ratio',
  'max_glow_sources',
]

export function readJsonSafe(filePath) {
  try {
    const raw = readFileSync(filePath, 'utf8')
    return { ok: true, value: JSON.parse(raw) }
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) }
  }
}

export function stripInlineComment(line) {
  let inSingle = false
  let inDouble = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '\'' && !inDouble) inSingle = !inSingle
    else if (ch === '"' && !inSingle) inDouble = !inDouble
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd()
    }
  }
  return line.trimEnd()
}

export function parseScalar(raw) {
  const text = raw.trim()
  if (text === '') return ''
  if (text === 'true') return true
  if (text === 'false') return false
  if (text === 'null') return null
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text)
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith('\'') && text.endsWith('\''))) {
    return text.slice(1, -1)
  }
  if (text.startsWith('[') && text.endsWith(']')) {
    const inner = text.slice(1, -1).trim()
    if (inner === '') return []
    return inner.split(',').map((item) => parseScalar(item))
  }
  return text
}

/** 解析 Markdown frontmatter 与 body；兼容 inline/multiline list 与标量。 */
export function parseFrontmatterMarkdown(markdownText) {
  const src = String(markdownText || '').replace(/\r\n/g, '\n')
  const match = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) return { hasFrontmatter: false, meta: {}, body: src }

  const lines = match[1].split('\n')
  const meta = {}
  let currentListKey = null
  for (let i = 0; i < lines.length; i += 1) {
    const cleaned = stripInlineComment(lines[i])
    if (cleaned.trim() === '') continue
    const listMatch = cleaned.match(/^\s+-\s+(.*)$/)
    if (listMatch && currentListKey !== null) {
      meta[currentListKey].push(parseScalar(listMatch[1]))
      continue
    }
    const kv = cleaned.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/)
    if (!kv) {
      currentListKey = null
      continue
    }
    const key = kv[1]
    const rest = kv[2].trim()
    if (rest === '') {
      meta[key] = []
      currentListKey = key
    } else {
      meta[key] = parseScalar(rest)
      currentListKey = null
    }
  }
  return { hasFrontmatter: true, meta, body: match[2] || '' }
}

/** 将 ## 二级标题切分为 { [title]: content } 映射。 */
export function extractMarkdownSections(body) {
  const lines = String(body || '').replace(/\r\n/g, '\n').split('\n')
  const sections = {}
  const order = []
  let active = null
  let buf = []

  function flush() {
    if (active !== null) {
      sections[active] = buf.join('\n').trim()
    }
  }

  for (let i = 0; i < lines.length; i += 1) {
    const heading = lines[i].match(/^##+\s+(.+?)\s*$/)
    if (heading) {
      flush()
      active = heading[1].replace(/（.*?）/g, '').trim()
      // 也保留原始完整标题方便精确查阅
      if (active !== heading[1].trim()) order.push(heading[1].trim())
      order.push(active)
      buf = []
    } else if (active !== null) {
      buf.push(lines[i])
    }
  }
  flush()
  return { sections, order }
}

export function findSectionContent(sections, targetName) {
  if (!sections) return undefined
  if (Object.hasOwn(sections, targetName)) return sections[targetName]
  const keys = Object.keys(sections)
  for (let i = 0; i < keys.length; i += 1) {
    if (keys[i].startsWith(targetName)) return sections[keys[i]]
  }
  return undefined
}

/** 兼容平铺结构 `vocab[cat]` 与拆片工坊标准结构 `vocab.categories[cat]`。 */
export function unwrapVocabCategories(vocabObj) {
  if (!vocabObj || typeof vocabObj !== 'object') return {}
  if (vocabObj.categories && typeof vocabObj.categories === 'object' && !Array.isArray(vocabObj.categories)) {
    return vocabObj.categories
  }
  return vocabObj
}

/** 从 vocab.json 提取每个类目的合法枚举值 Set（兼容对象/数组及 categories 包装三种结构）。 */
export function extractVocabTermSets(vocabObj) {
  const root = unwrapVocabCategories(vocabObj)
  const sets = {}
  if (!root || typeof root !== 'object') return sets
  for (const cat of REQUIRED_VOCAB_CATEGORIES) {
    const raw = root[cat]
    const set = new Set()
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === 'string' && item.trim() !== '') set.add(item.trim())
        else if (item && typeof item === 'object') {
          const term = item.term || item.id || item.name || item.key
          if (typeof term === 'string' && term.trim() !== '') set.add(term.trim())
        }
      }
    } else if (raw && typeof raw === 'object') {
      for (const k of Object.keys(raw)) {
        if (k.trim() !== '') set.add(k.trim())
      }
    }
    sets[cat] = set
  }
  return sets
}

/** 判断单个 vocab 词条是否附有定义或判别标准。 */
export function vocabEntryHasDescription(entry) {
  if (typeof entry === 'string') return entry.trim().length > 0
  if (entry && typeof entry === 'object') {
    const def = entry.definition || entry.desc || entry.description || entry.zh || ''
    const crit = entry.criterion || entry.rule || entry.discriminant || ''
    return String(def).trim().length > 0 && (crit === '' || String(crit).trim().length > 0)
  }
  return false
}

export function listDirFiles(dirPath, extFilter = null) {
  if (!existsSync(dirPath)) return []
  return readdirSync(dirPath, { withFileTypes: true })
    .filter((d) => !d.name.startsWith('.') && (extFilter === null || (d.isFile() && d.name.endsWith(extFilter))))
    .map((d) => d.name)
    .sort()
}

export function serializeFrontmatterUpdate(markdownText, nextStatus) {
  const src = String(markdownText || '').replace(/\r\n/g, '\n')
  const match = src.match(/^---\n([\s\S]*?)\n---(\n?[\s\S]*)$/)
  if (!match) return src
  let fm = match[1]
  if (/^status\s*:/m.test(fm)) {
    fm = fm.replace(/^status\s*:.*$/m, 'status: ' + nextStatus)
  } else {
    fm += '\nstatus: ' + nextStatus
  }
  return '---\n' + fm + '\n---' + match[2]
}

export function appendPackLogEntry(logPath, entryMarkdown) {
  mkdirSync(dirname(logPath), { recursive: true })
  const header = existsSync(logPath)
    ? readFileSync(logPath, 'utf8')
    : [
      '# 能力包与自测版本日志（docs/PACK_LOG.md）',
      '',
      '> 记录能力包导入版本、补丁审批应用/回滚历史与每次「能力自测」成绩变化。',
      '',
    ].join('\n')
  const sep = header.endsWith('\n\n') ? '' : (header.endsWith('\n') ? '\n' : '\n\n')
  writeFileSync(logPath, header + sep + entryMarkdown.trim() + '\n', 'utf8')
}

export function pluginRootFrom(importMetaUrl) {
  return resolve(dirname(fileURLToPath(importMetaUrl)), '..')
}
