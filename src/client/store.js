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
