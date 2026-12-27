// ==========================================================================
// live-timeline.js · DSH 0.3.0 binding.eventSource 实时投影与全通道大纲/脚本提取器
// --------------------------------------------------------------------------
// 完整兼容 DSH 0.3.0-rc.4 持久化事件结构：
//   - assistant/message 位于 ev.data.message.content（兼容 ev.data.content）
//   - tool/call 支持 callId / id、arguments / input
//   - tool/result 位于 ev.data.message.content（支持 read 工具带行号 <content> 剥离）
//   - 全方位提取 OUTLINE.json / SCRIPT.json：
//       1) write / write_file / edit / create / apply_patch 工具写入
//       2) read / read_file 工具返回的 <path>...<content>1: {... 行号文本
//       3) bash / shell 命令内嵌 JSON / heredoc / Python 字典
//       4) 助手已完成回复中的 JSON 代码块
//   - 输出 syncSignal（turnEndCount / artifactTouchCount），驱动 controller 强同步磁盘
// ==========================================================================

function extractUnescapedJsonField(raw, fieldNames) {
  if (typeof raw !== 'string' || !raw) return ''
  for (var i = 0; i < fieldNames.length; i += 1) {
    var fname = fieldNames[i]
    var re = new RegExp('"' + fname + '"\\s*:\\s*"')
    var match = re.exec(raw)
    if (!match) continue
    var start = match.index + match[0].length
    var out = ''
    for (var j = start; j < raw.length; j += 1) {
      var ch = raw[j]
      if (ch === '"') break
      if (ch === '\\') {
        if (j + 1 >= raw.length) break
        var next = raw[j + 1]
        if (next === 'n') { out += '\n'; j += 1 }
        else if (next === 'r') { out += '\r'; j += 1 }
        else if (next === 't') { out += '\t'; j += 1 }
        else if (next === '"') { out += '"'; j += 1 }
        else if (next === '\\') { out += '\\'; j += 1 }
        else if (next === '/') { out += '/'; j += 1 }
        else if (next === 'u' && j + 5 < raw.length) {
          var hex = raw.slice(j + 2, j + 6)
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(parseInt(hex, 16))
            j += 5
          }
        } else {
          out += next
          j += 1
        }
      } else {
        out += ch
      }
    }
    if (out.length > 0) return out
  }
  return ''
}

function isForeignProjectPath(candidateText, currentProjectRelDir) {
  if (!currentProjectRelDir || typeof currentProjectRelDir !== 'string') return false
  var normCur = currentProjectRelDir.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!normCur || normCur === '.' || normCur.indexOf('projects/') !== 0) return false
  if (typeof candidateText !== 'string' || !candidateText) return false
  var normText = candidateText.replace(/\\/g, '/')
  var re = /(?:^|\/|\s|["'`])(projects\/[A-Za-z0-9][A-Za-z0-9._-]{0,80})(?:\/|$|["'`\s<])/g
  var m
  var sawCur = false
  var sawForeign = false
  while ((m = re.exec(normText)) !== null) {
    if (m[1] === normCur) sawCur = true
    else sawForeign = true
  }
  return sawForeign && !sawCur
}

function isStageCodePath(p) {
  if (!p || typeof p !== 'string') return false
  return /(?:^|[\\/])stage[\\/]|(?:\.(?:html?|js|mjs|css|glsl|json))$/i.test(p.trim())
}

function isOutlineJsonPath(p) {
  if (!p || typeof p !== 'string') return false
  return /(?:^|[\\/])OUTLINE\.json$/i.test(p.trim())
}

function isScriptJsonPath(p) {
  if (!p || typeof p !== 'string') return false
  return /(?:^|[\\/])SCRIPT\.json$/i.test(p.trim())
}

function isArtifactTouchText(txt) {
  if (typeof txt !== 'string' || !txt) return false
  return /(?:OUTLINE\.json|SCRIPT\.json|stage[\\/]index\.html|out[\\/]frames[\\/]|out[\\/]final\.mp4|stage-verify\.mjs|stage-export\.mjs|contact-sheet\.png)/i.test(txt)
}

function detectCodeLanguage(fileName) {
  var s = String(fileName || '').toLowerCase()
  if (/\.html?$/.test(s)) return 'html'
  if (/\.css$/.test(s)) return 'css'
  if (/\.json$/.test(s)) return 'json'
  if (/\.glsl$/.test(s)) return 'glsl'
  return 'js'
}

function baseNameOf(p) {
  var s = String(p || '').trim()
  if (!s) return ''
  var idx = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'))
  return idx >= 0 ? s.slice(idx + 1) : s
}

function cleanThoughtSnippet(rawText) {
  if (!rawText || typeof rawText !== 'string') return ''
  var stripped = rawText
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/\{[\s\S]{0,600}?\}/g, ' ')
    .replace(/["'`{}[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!stripped) return ''
  var parts = stripped.split(/(?<=[。！？；\n.!?;])/).map(function (s) { return s.trim() }).filter(function (s) { return s.length >= 4 })
  if (parts.length === 0) return stripped.slice(-110)
  return parts.slice(-2).join(' ').slice(-140)
}

function parseFrameIndexFromPath(p) {
  var m = String(p || '').match(/frame_(\d+)\.png/i)
  return m ? Number(m[1]) : 0
}

function inspectPathCandidate(pathStr, seen, items) {
  if (!pathStr || typeof pathStr !== 'string') return
  var p = pathStr.trim()
  if (!/(?:references\/|out\/frames\/frame_\d+\.png|contact-sheet\.png|cover\.png|\.(?:png|jpe?g|webp)$)/i.test(p)) return
  var key = p.toLowerCase()
  if (seen[key]) return
  seen[key] = true
  var frameIndex = parseFrameIndexFromPath(p)
  var label = frameIndex > 0
    ? ('第 ' + frameIndex + ' 帧')
    : (p.indexOf('contact-sheet') >= 0 ? '总览联系表' : baseNameOf(p))
  items.push({ path: p, label: label, frameIndex: frameIndex })
}

function extractFencedCode(text) {
  if (typeof text !== 'string') return null
  var lastIdx = text.lastIndexOf('```')
  if (lastIdx < 0) return null
  var openMatches = text.match(/```(?:html|js|javascript|css|glsl|json)?\s*\n/gi)
  if (!openMatches) return null
  var re = /```(html|js|javascript|css|glsl|json)?\s*\n([\s\S]*?)(?:```|$)/gi
  var match
  var best = null
  while ((match = re.exec(text)) !== null) {
    if (match[2] && match[2].trim().length > 10) {
      best = { lang: (match[1] || 'html').toLowerCase(), code: match[2] }
    }
  }
  return best
}

function parseJsonObjectSafe(rawText) {
  if (!rawText) return null
  if (typeof rawText === 'object' && !Array.isArray(rawText)) return rawText
  if (typeof rawText !== 'string') return null
  var s = rawText.trim()
  if (!s) return null
  try {
    var direct = JSON.parse(s)
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct
  } catch (e) { /* try balanced slice */ }

  // Scan balanced JSON object candidates (preferring the largest valid object containing chapters/scenes)
  var best = null
  var depth = 0
  var inStr = false
  var esc = false
  var start = -1
  for (var i = 0; i < s.length; i += 1) {
    var ch = s[i]
    if (inStr) {
      if (esc) { esc = false; continue }
      if (ch === '\\') { esc = true; continue }
      if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') { inStr = true; continue }
    if (ch === '{') {
      if (depth === 0) start = i
      depth += 1
    } else if (ch === '}') {
      if (depth > 0) {
        depth -= 1
        if (depth === 0 && start >= 0) {
          var sub = s.slice(start, i + 1)
          if (sub.length >= 24) {
            try {
              var obj = JSON.parse(sub)
              if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                if (Array.isArray(obj.chapters) || Array.isArray(obj.scenes)) return obj
                if (!best) best = obj
              }
            } catch (e2) { /* keep scanning */ }
          }
          start = -1
        }
      }
    }
  }
  if (best) return best

  // Fallback: outermost { ... } slice
  var first = s.indexOf('{')
  var last = s.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try {
      var sliced = JSON.parse(s.slice(first, last + 1))
      if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) return sliced
    } catch (e3) { /* invalid json */ }
  }
  return null
}

function parsePythonLikeObjectSafe(rawText) {
  var direct = parseJsonObjectSafe(rawText)
  if (direct) return direct
  if (typeof rawText !== 'string' || rawText.indexOf('{') < 0) return null
  // Convert simple Python dict literals inside bash heredocs into JSON safely
  var cleaned = rawText
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')
    .replace(/,\s*([}\]])/g, '$1')
  var attempt = parseJsonObjectSafe(cleaned)
  if (attempt) return attempt
  return null
}

function stripLineNumbersFromReadContent(rawText) {
  if (typeof rawText !== 'string' || !rawText) return ''
  var body = rawText
  var m = rawText.match(/<content>([\s\S]*?)(?:<\/content>|$)/i)
  if (m && m[1]) body = m[1]
  var lines = body.replace(/\r\n/g, '\n').split('\n')
  var stripped = lines.map(function (line) {
    return line.replace(/^\s*\d+:\s?/, '')
  }).join('\n')
  return stripped.trim()
}

function stripUnifiedPatchAddedLines(rawPatch) {
  if (typeof rawPatch !== 'string' || !rawPatch) return ''
  var lines = rawPatch.replace(/\r\n/g, '\n').split('\n')
  var added = []
  for (var i = 0; i < lines.length; i += 1) {
    var ln = lines[i]
    if (ln.indexOf('+++') === 0 || ln.indexOf('---') === 0 || ln.indexOf('@@') === 0) continue
    if (ln.charAt(0) === '+') added.push(ln.slice(1))
    else if (ln.charAt(0) === ' ') added.push(ln.slice(1))
  }
  return added.join('\n').trim()
}

function sanitizeClientPalette(raw, fallback) {
  var arr = Array.isArray(raw) ? raw : []
  var out = []
  for (var i = 0; i < arr.length; i += 1) {
    var c = String(arr[i] || '').trim()
    if (/^#[0-9a-fA-F]{3,8}$/.test(c)) out.push(c)
  }
  if (out.length >= 2) return out.slice(0, 6)
  return (Array.isArray(fallback) && fallback.length >= 2 ? fallback : STYLE_CARDS[0].palette).slice()
}

function normalizeClientOutline(obj, styleId) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.chapters) || obj.chapters.length === 0) return null
  var preset = styleCardById(styleId || obj.styleId)
  var chapters = []
  for (var i = 0; i < obj.chapters.length; i += 1) {
    var ch = obj.chapters[i]
    if (typeof ch === 'string' && ch.trim()) {
      chapters.push({
        id: 'ch-' + (i + 1),
        title: ch.trim().slice(0, 28) || ('第 ' + (i + 1) + ' 章'),
        mood: '推进',
        role: '',
        isClimax: false,
        summary: ch.trim(),
        weight: 1,
      })
    } else if (ch && typeof ch === 'object') {
      var title = typeof ch.title === 'string' ? ch.title.trim() : ''
      var summary = typeof ch.summary === 'string' ? ch.summary.trim() : ''
      if (!title && !summary) continue
      var w = Number(ch.weight)
      chapters.push({
        id: (typeof ch.id === 'string' && ch.id.trim()) ? ch.id.trim() : ('ch-' + (i + 1)),
        title: title || ('第 ' + (i + 1) + ' 章'),
        mood: (typeof ch.mood === 'string' && ch.mood.trim()) ? ch.mood.trim() : (i === 0 ? '引入' : (i === obj.chapters.length - 1 ? '落版' : '推进')),
        role: typeof ch.role === 'string' ? ch.role.trim() : '',
        isClimax: ch.isClimax === true,
        summary: summary,
        weight: (isFinite(w) && w > 0) ? Math.max(0.5, Math.min(4, w)) : 1,
      })
    }
  }
  if (chapters.length === 0) return null
  return {
    title: (typeof obj.title === 'string' && obj.title.trim()) ? obj.title.trim() : '未命名灵感短片',
    hook: (typeof obj.hook === 'string' && obj.hook.trim()) ? obj.hook.trim() : (chapters[0].summary || ''),
    corePoint: typeof obj.corePoint === 'string' ? obj.corePoint.trim() : '',
    peakMoment: typeof obj.peakMoment === 'string' ? obj.peakMoment.trim() : '',
    visualMotif: (typeof obj.visualMotif === 'string' && obj.visualMotif.trim()) ? obj.visualMotif.trim() : '',
    palette: sanitizeClientPalette(obj.palette, preset.palette),
    altAngles: normalizeAltAngles(obj.altAngles),
    chapters: enforceSingleClimaxChapters(chapters),
  }
}

function normalizeClientScript(obj, styleId) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.scenes) || obj.scenes.length === 0) return null
  var preset = styleCardById(obj.styleId || styleId)
  var scenes = []
  var total = 0
  for (var i = 0; i < obj.scenes.length; i += 1) {
    var s = obj.scenes[i]
    if (!s || typeof s !== 'object') continue
    var chapterTitle = typeof s.chapterTitle === 'string' ? s.chapterTitle.trim() : (typeof s.title === 'string' ? s.title.trim() : '')
    var visualAction = typeof s.visualAction === 'string' ? s.visualAction.trim() : ''
    var onScreenText = typeof s.onScreenText === 'string' ? s.onScreenText.trim() : ''
    if (!chapterTitle && !visualAction && !onScreenText) continue
    var sec = Number(s.estSeconds)
    var estSeconds = (isFinite(sec) && sec > 0) ? Number(Math.max(1, Math.min(60, sec)).toFixed(1)) : 4
    total += estSeconds
    var sceneObj = {
      id: (typeof s.id === 'string' && s.id.trim()) ? s.id.trim() : ('sc-' + (i + 1)),
      chapterTitle: chapterTitle || ('第 ' + (i + 1) + ' 幕'),
      role: typeof s.role === 'string' ? s.role.trim() : '',
      isClimax: s.isClimax === true,
      estSeconds: estSeconds,
      stateChange: typeof s.stateChange === 'string' ? s.stateChange.trim() : '',
      visualAction: visualAction,
      onScreenText: onScreenText,
      captionTiming: normalizeCaptionTiming(s.captionTiming, onScreenText),
      holdSeconds: normalizeHoldSeconds(s.holdSeconds, estSeconds),
      contrastSetup: typeof s.contrastSetup === 'string' ? s.contrastSetup.trim() : '',
      cameraMove: (typeof s.cameraMove === 'string' && s.cameraMove.trim()) ? s.cameraMove.trim() : '',
      transitionToNext: (typeof s.transitionToNext === 'string' && s.transitionToNext.trim()) ? s.transitionToNext.trim() : '',
    }
    if (typeof s.soundCue === 'string' && s.soundCue.trim()) {
      sceneObj.soundCue = s.soundCue.trim()
    }
    scenes.push(sceneObj)
  }
  if (scenes.length === 0) return null
  var dur = Number(obj.totalDuration)
  var finalTotal = Number(total.toFixed(1))
  if (obj.durationMode === 'fixed' && isFinite(dur) && dur > 0) finalTotal = Number(dur.toFixed(1))
  return {
    title: (typeof obj.title === 'string' && obj.title.trim()) ? obj.title.trim() : '未命名灵感短片',
    corePoint: typeof obj.corePoint === 'string' ? obj.corePoint.trim() : '',
    peakMoment: typeof obj.peakMoment === 'string' ? obj.peakMoment.trim() : '',
    totalDuration: finalTotal,
    durationMode: obj.durationMode === 'fixed' ? 'fixed' : 'natural',
    styleId: (typeof obj.styleId === 'string' && obj.styleId.trim()) ? obj.styleId.trim() : preset.id,
    visualWorld: (typeof obj.visualWorld === 'string' && obj.visualWorld.trim()) ? obj.visualWorld.trim() : preset.visualWorldHint,
    soundscape: (typeof obj.soundscape === 'string' && obj.soundscape.trim()) ? obj.soundscape.trim() : preset.soundHint,
    scenes: enforceSingleClimaxScenes(scenes),
  }
}

function readToolArgsObject(argsRaw) {
  if (!argsRaw) return null
  if (typeof argsRaw === 'object') return argsRaw
  if (typeof argsRaw !== 'string') return null
  try {
    var parsed = JSON.parse(argsRaw)
    if (parsed && typeof parsed === 'object') return parsed
  } catch (e) { /* streaming or partial */ }
  return null
}

function pickFirstString(obj, keys) {
  if (!obj || typeof obj !== 'object') return ''
  for (var i = 0; i < keys.length; i += 1) {
    var v = obj[keys[i]]
    if (typeof v === 'string' && v.length > 0) return v
  }
  return ''
}

function getEventMessageContent(ev) {
  if (!ev || typeof ev !== 'object') return null
  var d = ev.data
  if (d && d.message && d.message.content !== undefined) return d.message.content
  if (d && d.content !== undefined) return d.content
  if (ev.message && ev.message.content !== undefined) return ev.message.content
  if (d && d.result !== undefined) return d.result
  if (d && d.output !== undefined) return d.output
  if (ev.result !== undefined) return ev.result
  return null
}

function flattenContentToText(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    var parts = []
    for (var i = 0; i < content.length; i += 1) {
      var blk = content[i]
      if (typeof blk === 'string') parts.push(blk)
      else if (blk && typeof blk === 'object') {
        if (typeof blk.text === 'string') parts.push(blk.text)
        else if (typeof blk.content === 'string') parts.push(blk.content)
        else if (typeof blk.output === 'string') parts.push(blk.output)
      }
    }
    return parts.join('\n')
  }
  if (content && typeof content === 'object') {
    if (typeof content.content === 'string') return content.content
    if (typeof content.text === 'string') return content.text
    if (typeof content.output === 'string') return content.output
    try { return JSON.stringify(content) } catch (e) { return '' }
  }
  return ''
}

function applyStoryCandidate(parsed, hintPath, styleId, acc) {
  if (!parsed || typeof parsed !== 'object') return false
  var matched = false
  if (isOutlineJsonPath(hintPath) || (!isScriptJsonPath(hintPath) && Array.isArray(parsed.chapters))) {
    var o = normalizeClientOutline(parsed, styleId)
    if (o) {
      acc.outline = o
      acc.outlineSig = JSON.stringify(o)
      matched = true
    }
  }
  if (isScriptJsonPath(hintPath) || (!isOutlineJsonPath(hintPath) && Array.isArray(parsed.scenes))) {
    var s = normalizeClientScript(parsed, styleId)
    if (s) {
      acc.script = s
      acc.scriptSig = JSON.stringify(s)
      matched = true
    }
  }
  return matched
}

function extractStoryJsonFromTextBlocks(text, styleId, acc) {
  if (typeof text !== 'string' || text.indexOf('{') < 0) return
  var re = /```(?:json)?\s*\n([\s\S]*?)```/gi
  var match
  while ((match = re.exec(text)) !== null) {
    var parsed = parseJsonObjectSafe(match[1])
    if (parsed) applyStoryCandidate(parsed, '', styleId, acc)
  }
}

function extractStoryFromReadResultText(resultText, styleId, acc, projectRelDir) {
  if (typeof resultText !== 'string' || !resultText) return false
  var pathMatch = resultText.match(/<path>([^<]+)<\/path>/i)
  var filePath = pathMatch ? pathMatch[1].trim() : ''
  if (filePath && isForeignProjectPath(filePath, projectRelDir)) return false
  var isOutline = isOutlineJsonPath(filePath)
  var isScript = isScriptJsonPath(filePath)
  if (!isOutline && !isScript) {
    if (resultText.indexOf('"chapters"') < 0 && resultText.indexOf('"scenes"') < 0) return false
  }
  var stripped = stripLineNumbersFromReadContent(resultText)
  var parsed = parseJsonObjectSafe(stripped)
  if (!parsed) return false
  return applyStoryCandidate(parsed, filePath, styleId, acc)
}

function extractStoryFromBashCommand(cmdStr, styleId, acc, projectRelDir) {
  if (typeof cmdStr !== 'string' || !cmdStr) return false
  if (isForeignProjectPath(cmdStr, projectRelDir)) return false
  var mentionsOutline = /OUTLINE\.json/i.test(cmdStr)
  var mentionsScript = /SCRIPT\.json/i.test(cmdStr)
  if (!mentionsOutline && !mentionsScript) return false
  var hint = mentionsOutline && !mentionsScript ? 'stage/OUTLINE.json' : (mentionsScript && !mentionsOutline ? 'stage/SCRIPT.json' : '')
  var parsed = parsePythonLikeObjectSafe(cmdStr)
  if (!parsed) return false
  return applyStoryCandidate(parsed, hint, styleId, acc)
}

function projectLiveStudioTimeline(eventWindow, hostWatchState) {
  var entries = (eventWindow && Array.isArray(eventWindow.entries)) ? eventWindow.entries : []
  var watch = hostWatchState || {}
  var styleId = watch.styleId || 'apple_spatial'
  var currentProjectRelDir = typeof watch.projectRelDir === 'string' ? watch.projectRelDir.trim() : ''
  var reasoningBuf = ''
  var textBuf = ''
  var toolBuffers = {}
  var toolOrder = []
  var toolResults = []
  var visualSeen = {}
  var visualItems = []
  var sawTransient = false
  var completedTexts = []
  var chunkChars = 0
  var turnEndCount = 0
  var artifactTouchCount = 0

  function ensureTool(key) {
    if (!toolBuffers[key]) {
      toolBuffers[key] = { key: key, name: '', argsRaw: '' }
      toolOrder.push(key)
    }
    return toolBuffers[key]
  }

  var activeToolKey = ''

  for (var i = 0; i < entries.length; i += 1) {
    var entry = entries[i]
    if (!entry || !entry.event) continue
    var ev = entry.event
    var evType = ev.type || ''

    if (evType === 'turn/end' || evType === 'turn_end') {
      turnEndCount += 1
      continue
    }

    if (entry.type === 'transient' && evType === 'assistant/live-chunk') {
      sawTransient = true
      var chunk = ev.data && ev.data.chunk ? ev.data.chunk : ev.chunk
      if (!chunk || typeof chunk !== 'object') continue
      var cType = chunk.type || ''
      if (cType === 'reasoning-delta' || cType === 'reasoning') {
        var rPart = String(chunk.text !== undefined ? chunk.text : (chunk.delta || ''))
        reasoningBuf += rPart
        chunkChars += rPart.length
      } else if (cType === 'text-delta' || cType === 'text') {
        var tPart = String(chunk.text !== undefined ? chunk.text : (chunk.delta || ''))
        textBuf += tPart
        chunkChars += tPart.length
      } else if (cType === 'tool-call-delta' || cType === 'tool-call') {
        var tk = String(chunk.callId || chunk.id || (chunk.index !== undefined ? ('idx-' + chunk.index) : (activeToolKey || 'live-tool')))
        if (chunk.name) {
          tk = String(chunk.callId || chunk.id || ('tool-' + toolOrder.length))
          activeToolKey = tk
        }
        var tb = ensureTool(tk)
        if (chunk.name) tb.name = String(chunk.name)
        var deltaArgs = chunk.argumentsDelta !== undefined
          ? chunk.argumentsDelta
          : (chunk.arguments !== undefined ? chunk.arguments : (chunk.input !== undefined ? chunk.input : (chunk.delta || '')))
        if (typeof deltaArgs === 'string') {
          tb.argsRaw += deltaArgs
          chunkChars += deltaArgs.length
        } else if (deltaArgs && typeof deltaArgs === 'object') {
          tb.argsRaw = JSON.stringify(deltaArgs)
          chunkChars += tb.argsRaw.length
        }
      }
      continue
    }

    // Durable / published events (DSH 0.3.0-rc.4 ev.data.message.content + legacy ev.data.content)
    if (evType === 'assistant/message') {
      var rawContent = getEventMessageContent(ev)
      var content = Array.isArray(rawContent) ? rawContent : (typeof rawContent === 'string' ? [{ type: 'text', text: rawContent }] : [])
      for (var c = 0; c < content.length; c += 1) {
        var blk = content[c]
        if (!blk || typeof blk !== 'object') continue
        if (blk.type === 'reasoning' && typeof blk.text === 'string') {
          reasoningBuf = blk.text
          chunkChars += blk.text.length
        } else if (blk.type === 'text' && typeof blk.text === 'string') {
          textBuf = blk.text
          completedTexts.push(blk.text)
          chunkChars += blk.text.length
        } else if (blk.type === 'image') {
          inspectPathCandidate((blk.attachment && (blk.attachment.name || blk.attachment.path)) || 'image-attachment.png', visualSeen, visualItems)
        } else if (blk.type === 'tool-call' || blk.type === 'tool_call') {
          var cid = String(blk.callId || blk.id || ('msg-tool-' + toolOrder.length))
          var mtb = ensureTool(cid)
          mtb.name = String(blk.name || mtb.name || '')
          var blkArgs = blk.arguments !== undefined ? blk.arguments : (blk.input !== undefined ? blk.input : {})
          mtb.argsRaw = typeof blkArgs === 'string' ? blkArgs : JSON.stringify(blkArgs || {})
          chunkChars += mtb.argsRaw.length
          if (isArtifactTouchText(mtb.argsRaw)) artifactTouchCount += 1
        }
      }
    } else if (evType === 'tool/call' || evType === 'tool_call') {
      var tName = String((ev.data && (ev.data.name || ev.data.toolName)) || ev.name || '')
      var tArgs = (ev.data && (ev.data.arguments !== undefined ? ev.data.arguments : ev.data.input)) || ev.arguments || ''
      var tId = String((ev.data && (ev.data.callId || ev.data.id)) || ev.callId || ev.id || ('tc-' + toolOrder.length))
      var etb = ensureTool(tId)
      etb.name = tName
      etb.argsRaw = typeof tArgs === 'string' ? tArgs : JSON.stringify(tArgs || {})
      chunkChars += etb.argsRaw.length
      if (isArtifactTouchText(etb.argsRaw)) artifactTouchCount += 1
    } else if (evType === 'tool/result' || evType === 'tool_result') {
      var resContent = getEventMessageContent(ev)
      var resText = flattenContentToText(resContent)
      var resCallId = String((ev.data && (ev.data.callId || ev.data.id)) || ev.callId || ev.id || '')
      var resToolName = String((ev.data && (ev.data.name || ev.data.toolName)) || (resCallId && toolBuffers[resCallId] ? toolBuffers[resCallId].name : '') || '')
      toolResults.push({ callId: resCallId, name: resToolName, text: resText })
      if (isArtifactTouchText(resText) || (resCallId && toolBuffers[resCallId] && isArtifactTouchText(toolBuffers[resCallId].argsRaw))) {
        artifactTouchCount += 1
      }
      var resBlob = resText || JSON.stringify(ev.data || ev.result || '')
      if (/frame_\d+\.png|contact-sheet\.png|references\//i.test(resBlob) && !isForeignProjectPath(resBlob, currentProjectRelDir)) {
        var pm = resBlob.match(/(?:out\/frames\/frame_\d+\.png|out\/contact-sheet\.png|references\/[^"'\s<]+)/gi)
        if (pm) {
          for (var pIdx = 0; pIdx < pm.length; pIdx += 1) inspectPathCandidate(pm[pIdx], visualSeen, visualItems)
        }
      }
    }
  }

  // Channel A: Extract OUTLINE.json & SCRIPT.json from:
  //   1) Assistant completed JSON code blocks
  //   2) Tool calls (write / edit / create / apply_patch / bash)
  //   3) Tool results (read tool line-numbered <content>, etc.) — highest recency when read after write
  var extractedStory = {
    outline: null,
    outlineSig: '',
    script: null,
    scriptSig: '',
    stageHtml: '',
  }

  for (var txtIdx = 0; txtIdx < completedTexts.length; txtIdx += 1) {
    extractStoryJsonFromTextBlocks(completedTexts[txtIdx], styleId, extractedStory)
  }
  if (textBuf && completedTexts.indexOf(textBuf) < 0) {
    extractStoryJsonFromTextBlocks(textBuf, styleId, extractedStory)
  }

  var pathKeys = ['Path', 'path', 'file_path', 'filePath', 'TargetFile', 'target_file', 'filename', 'file']
  var contentKeys = ['Content', 'content', 'Replacement', 'replacement', 'code', 'text', 'data', 'patch', 'diff']
  var cmdKeys = ['command', 'CommandLine', 'cmd', 'script', 'input']

  for (var orderIdx = 0; orderIdx < toolOrder.length; orderIdx += 1) {
    var tItem = toolBuffers[toolOrder[orderIdx]]
    if (!tItem) continue
    var parsedArgs = readToolArgsObject(tItem.argsRaw)
    var toolNameLower = String(tItem.name || '').toLowerCase()

    // Case 2a: bash / shell command writing OUTLINE.json / SCRIPT.json
    if (/(?:bash|shell|exec|command|terminal|run)/i.test(toolNameLower)) {
      var cmdStr = parsedArgs ? pickFirstString(parsedArgs, cmdKeys) : extractUnescapedJsonField(tItem.argsRaw, cmdKeys)
      if (!cmdStr && tItem.argsRaw) cmdStr = tItem.argsRaw
      extractStoryFromBashCommand(cmdStr, styleId, extractedStory, currentProjectRelDir)
      continue
    }

    // Case 2b: write / edit / create / replace / apply_patch
    var tPath = parsedArgs ? pickFirstString(parsedArgs, pathKeys) : extractUnescapedJsonField(tItem.argsRaw, pathKeys)
    var isPatchLike = /patch/i.test(toolNameLower)
    var isWriteLike = !toolNameLower || /(?:write|edit|create|replace|save|patch)/i.test(toolNameLower)
    if (!isWriteLike) continue

    var rawBody = parsedArgs ? pickFirstString(parsedArgs, contentKeys) : extractUnescapedJsonField(tItem.argsRaw, contentKeys)
    if (!rawBody) continue

    if (isPatchLike && !tPath) {
      if (isForeignProjectPath(rawBody, currentProjectRelDir)) continue
      if (/OUTLINE\.json/i.test(rawBody)) tPath = 'stage/OUTLINE.json'
      else if (/SCRIPT\.json/i.test(rawBody)) tPath = 'stage/SCRIPT.json'
    }
    if (!tPath || isForeignProjectPath(tPath, currentProjectRelDir)) continue

    if (isOutlineJsonPath(tPath) || isScriptJsonPath(tPath)) {
      var bodyToParse = isPatchLike ? (stripUnifiedPatchAddedLines(rawBody) || rawBody) : rawBody
      var parsedObj = parseJsonObjectSafe(bodyToParse)
      if (parsedObj) applyStoryCandidate(parsedObj, tPath, styleId, extractedStory)
    } else if (!isPatchLike && /(?:^|[\\/])stage[\\/]index\.html$/i.test(tPath)) {
      if (rawBody && (rawBody.indexOf('<html') >= 0 || rawBody.indexOf('<!doctype') >= 0 || rawBody.indexOf('<!DOCTYPE') >= 0 || rawBody.indexOf('__STAGE__') >= 0)) {
        extractedStory.stageHtml = rawBody
      }
    }
  }

  // Case 3: tool/result outputs (e.g. read tool returning <path>.../OUTLINE.json</path><content>1: {...)
  for (var rIdx = 0; rIdx < toolResults.length; rIdx += 1) {
    var tr = toolResults[rIdx]
    if (!tr || !tr.text) continue
    extractStoryFromReadResultText(tr.text, styleId, extractedStory, currentProjectRelDir)
  }

  // Inspect tool calls for live code writing & image reading
  var codeStream = {
    active: false,
    isStreaming: false,
    fileName: '',
    filePath: '',
    language: 'html',
    lineCount: 0,
    compactLines: [],
    previewLines: [],
    fullCode: '',
  }

  for (var tIdx = toolOrder.length - 1; tIdx >= 0; tIdx -= 1) {
    var tool = toolBuffers[toolOrder[tIdx]]
    if (!tool) continue
    var pArgs = readToolArgsObject(tool.argsRaw)
    var pathVal = pArgs ? pickFirstString(pArgs, pathKeys) : extractUnescapedJsonField(tool.argsRaw, pathKeys)
    if (pathVal && isForeignProjectPath(pathVal, currentProjectRelDir)) continue
    if (pathVal && /(?:read|view|image|open)/i.test(tool.name || '')) {
      inspectPathCandidate(pathVal, visualSeen, visualItems)
    } else if (pathVal && /(?:frame_\d+\.png|contact-sheet\.png|references\/)/i.test(pathVal)) {
      inspectPathCandidate(pathVal, visualSeen, visualItems)
    }
    if (!codeStream.active && /(?:write|edit|create|replace)/i.test(tool.name || 'write') && isStageCodePath(pathVal)) {
      var codeText = pArgs ? pickFirstString(pArgs, contentKeys) : extractUnescapedJsonField(tool.argsRaw, contentKeys)
      if (codeText && codeText.length > 0) {
        var allLines = codeText.replace(/\r\n/g, '\n').split('\n')
        codeStream = {
          active: true,
          isStreaming: sawTransient,
          fileName: baseNameOf(pathVal) || 'index.html',
          filePath: pathVal,
          language: detectCodeLanguage(pathVal),
          lineCount: allLines.length,
          compactLines: allLines.slice(-3),
          previewLines: allLines.slice(-16),
          fullCode: codeText,
        }
      }
    }
  }

  // Fallback to fenced code block in assistant text if no tool code found
  if (!codeStream.active && textBuf) {
    var fenced = extractFencedCode(textBuf)
    if (fenced) {
      var fLines = fenced.code.replace(/\r\n/g, '\n').split('\n')
      codeStream = {
        active: true,
        isStreaming: sawTransient,
        fileName: fenced.lang === 'json' ? 'SCRIPT.json' : 'index.html',
        filePath: fenced.lang === 'json' ? 'stage/SCRIPT.json' : 'stage/index.html',
        language: fenced.lang,
        lineCount: fLines.length,
        compactLines: fLines.slice(-3),
        previewLines: fLines.slice(-16),
        fullCode: fenced.code,
      }
    }
  }

  var thoughtText = cleanThoughtSnippet(reasoningBuf) || cleanThoughtSnippet(textBuf)
  var latestVisual = visualItems.length > 0 ? visualItems[visualItems.length - 1] : null

  var phase = 'idle'
  if (watch.stageReady) {
    phase = 'polish'
  } else if (codeStream.active && !isOutlineJsonPath(codeStream.filePath) && !isScriptJsonPath(codeStream.filePath)) {
    phase = 'stage'
  } else if (extractedStory.script || (codeStream.active && isScriptJsonPath(codeStream.filePath))) {
    phase = 'script'
  } else if (extractedStory.outline || (codeStream.active && isOutlineJsonPath(codeStream.filePath))) {
    phase = 'outline'
  } else if (watch.activeStep === 'stage') {
    phase = 'stage'
  } else if (watch.activeStep === 'script') {
    phase = 'script'
  } else if (watch.activeStep === 'outline') {
    phase = 'outline'
  }

  var eventActivity = entries.length + Math.floor(chunkChars / 180) + toolOrder.length * 3

  return {
    thoughtStream: {
      active: thoughtText.length > 0,
      text: thoughtText,
      isReasoning: Boolean(reasoningBuf),
    },
    codeLiveStream: codeStream,
    visualInspectionEvents: {
      active: visualItems.length > 0,
      latestLabel: latestVisual ? latestVisual.label : '',
      activeFrameIndex: latestVisual ? latestVisual.frameIndex : 0,
      items: visualItems,
    },
    extractedStory: extractedStory,
    syncSignal: {
      turnEndCount: turnEndCount,
      artifactTouchCount: artifactTouchCount,
    },
    phase: phase,
    eventCount: eventActivity,
    hostSync: {
      stageReady: Boolean(watch.stageReady),
      stageMtime: Number(watch.stageMtime || 0),
      entryUrl: watch.entryUrl || '',
      framesCount: Array.isArray(watch.frames) ? watch.frames.length : 0,
      hasOutline: Boolean(watch.outline || extractedStory.outline),
      hasScript: Boolean(watch.script || extractedStory.script),
    },
  }
}
