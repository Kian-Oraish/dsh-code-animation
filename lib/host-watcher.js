// ============================================================================
// lib/host-watcher.js · 宿主侧工作区 fs.watch + NDJSON 实时显影推送流
// ----------------------------------------------------------------------------
// 设计亮点：
//   - 使用 Content-Type: application/x-ndjson; charset=utf-8 + Cache-Control: no-store, no-transform
//     搭配前端 fetch + ReadableStream（可携带 x-code-animation-token 请求头）。
//   - 实时监听 stage/ 与 out/frames/：
//       1) story_ready  ：OUTLINE.json / SCRIPT.json 落盘即推；
//       2) stage_updated：stage/index.html 或脚本更新即推（不等回合结束抢先热播）；
//       3) frame_ready  ：out/frames/frame_XX.png 每生成一帧即推（逐格点亮胶片带）。
//   - 严格跟踪 activeWatcherCount，断开/错误时幂等销毁所有 fs.watch 与定时器，零句柄泄漏。
// ============================================================================
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, watch } from 'node:fs'
import { join } from 'node:path'

let activeWatcherCount = 0

export function getActiveWatcherCount() {
  return activeWatcherCount
}

function safeReadJson(filePath) {
  if (!existsSync(filePath)) return null
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

function safeStatMtime(filePath) {
  try {
    return statSync(filePath).mtimeMs
  } catch {
    return 0
  }
}

function parseFrameIndex(fileName) {
  const m = String(fileName || '').match(/^frame_(\d+)\.png$/i)
  return m ? Number(m[1]) : 0
}

export function attachWorkspaceWatchStream({
  req,
  res,
  workspaceDir,
  buildStageEntryUrl,
  onAutoVerify = null,
  debounceMs = 120,
  heartbeatMs = 15000,
} = {}) {
  const stageDir = join(workspaceDir, 'stage')
  const outDir = join(workspaceDir, 'out')
  const framesDir = join(outDir, 'frames')
  mkdirSync(stageDir, { recursive: true })
  mkdirSync(outDir, { recursive: true })
  mkdirSync(framesDir, { recursive: true })

  res.statusCode = 200
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  if (typeof res.flushHeaders === 'function') {
    try { res.flushHeaders() } catch { /* noop */ }
  }

  let closed = false
  const watchers = []
  const timers = new Set()
  const lastMtimes = {
    outline: 0,
    script: 0,
    stage: 0,
    video: 0,
    frames: new Map(),
  }

  // Seed initial mtimes so existing files don't spam duplicate events on attach
  lastMtimes.outline = safeStatMtime(join(stageDir, 'OUTLINE.json'))
  lastMtimes.script = safeStatMtime(join(stageDir, 'SCRIPT.json'))
  lastMtimes.stage = safeStatMtime(join(stageDir, 'index.html'))
  lastMtimes.video = safeStatMtime(join(outDir, 'final.mp4'))
  try {
    for (const f of readdirSync(framesDir)) {
      if (parseFrameIndex(f) > 0) {
        lastMtimes.frames.set(f, safeStatMtime(join(framesDir, f)))
      }
    }
  } catch { /* noop */ }

  function writeEvent(payload) {
    if (closed) return
    try {
      res.write(`${JSON.stringify(payload)}\n`)
    } catch {
      cleanup()
    }
  }

  let pendingTimers = {
    outline: null,
    script: null,
    stage: null,
    video: null,
    frames: null,
  }

  function scheduleTask(key, fn, delay = debounceMs) {
    if (closed) return
    if (pendingTimers[key] !== null) {
      clearTimeout(pendingTimers[key])
      timers.delete(pendingTimers[key])
    }
    const t = setTimeout(() => {
      timers.delete(t)
      pendingTimers[key] = null
      if (!closed) fn()
    }, delay)
    if (typeof t.unref === 'function') t.unref()
    pendingTimers[key] = t
    timers.add(t)
  }

  function emitStoryIfChanged(kind) {
    const fileName = kind === 'outline' ? 'OUTLINE.json' : 'SCRIPT.json'
    const full = join(stageDir, fileName)
    const mtime = safeStatMtime(full)
    if (!mtime || mtime <= lastMtimes[kind]) return
    const data = safeReadJson(full)
    if (!data) return
    lastMtimes[kind] = mtime
    writeEvent({ type: 'story_ready', kind, mtime, data })
  }

  function emitStageIfChanged(forceTrigger = false) {
    const full = join(stageDir, 'index.html')
    const mtime = safeStatMtime(full)
    if (!mtime) return
    if (!forceTrigger && mtime <= lastMtimes.stage) return
    lastMtimes.stage = Math.max(lastMtimes.stage, mtime)
    const entryUrl = typeof buildStageEntryUrl === 'function'
      ? buildStageEntryUrl(workspaceDir, Date.now())
      : ''
    writeEvent({ type: 'stage_updated', mtime, entryUrl })
    if (typeof onAutoVerify === 'function') {
      try { onAutoVerify(workspaceDir, mtime) } catch { /* noop */ }
    }
  }

  function emitVideoIfChanged() {
    const full = join(outDir, 'final.mp4')
    if (!existsSync(full)) return
    try {
      const st = statSync(full)
      if (!st || st.size <= 0 || st.mtimeMs <= lastMtimes.video) return
      lastMtimes.video = st.mtimeMs
      writeEvent({
        type: 'video_ready',
        finalVideo: { rel: 'out/final.mp4', bytes: st.size, mtime: st.mtimeMs },
      })
    } catch { /* noop */ }
  }

  function emitFramesIfChanged() {
    let entries = []
    try {
      entries = readdirSync(framesDir).filter((f) => parseFrameIndex(f) > 0).sort()
    } catch {
      return
    }
    const manifest = safeReadJson(join(framesDir, 'frames-manifest.json'))
    const manifestFrames = Array.isArray(manifest?.frames) ? manifest.frames : []
    const manifestByRel = new Map(manifestFrames.map((item) => [item.rel, item]))
    const script = safeReadJson(join(stageDir, 'SCRIPT.json'))
    const estDuration = Number(manifest?.duration || script?.totalDuration || 12)
    const detectedTotal = Math.max(Number(manifest?.total || 0), entries.length, 8)

    for (const fileName of entries) {
      const full = join(framesDir, fileName)
      const mtime = safeStatMtime(full)
      const prev = lastMtimes.frames.get(fileName) || 0
      if (!mtime || mtime <= prev) continue
      lastMtimes.frames.set(fileName, mtime)
      const rel = `out/frames/${fileName}`
      const idx = parseFrameIndex(fileName)
      const meta = manifestByRel.get(rel)
      const total = Number(meta?.total || detectedTotal)
      const u = total > 1 ? (idx - 1) / (total - 1) : 0.5
      const timeSec = typeof meta?.timeSec === 'number'
        ? meta.timeSec
        : Number(((0.02 + u * 0.96) * estDuration).toFixed(2))
      writeEvent({
        type: 'frame_ready',
        index: idx,
        total,
        timeSec,
        rel,
        meanLuma: typeof meta?.meanLuma === 'number' ? meta.meanLuma : null,
        mtime,
      })
    }
  }

  try {
    const stageWatcher = watch(stageDir, (_eventType, fileName) => {
      const name = String(fileName || '')
      if (name.includes('.tmp-')) return
      if (!name) {
        scheduleTask('outline', () => emitStoryIfChanged('outline'))
        scheduleTask('script', () => emitStoryIfChanged('script'))
        scheduleTask('stage', () => emitStageIfChanged(false))
        return
      }
      if (name === 'OUTLINE.json') {
        scheduleTask('outline', () => emitStoryIfChanged('outline'))
      } else if (name === 'SCRIPT.json') {
        scheduleTask('script', () => emitStoryIfChanged('script'))
      } else if (/\.(?:html|htm|js|mjs|css|glsl)$/i.test(name)) {
        const force = name !== 'index.html'
        scheduleTask('stage', () => emitStageIfChanged(force))
      }
    })
    stageWatcher.on('error', () => {})
    watchers.push(stageWatcher)
    activeWatcherCount += 1
  } catch { /* fallback if dir unwatchable */ }

  try {
    const framesWatcher = watch(framesDir, (_eventType, fileName) => {
      const name = String(fileName || '')
      if (name.includes('.tmp-')) return
      if (!name || /^frame_\d+\.png$/i.test(name) || name === 'frames-manifest.json') {
        scheduleTask('frames', () => emitFramesIfChanged(), Math.min(debounceMs, 40))
      }
    })
    framesWatcher.on('error', () => {})
    watchers.push(framesWatcher)
    activeWatcherCount += 1
  } catch { /* fallback */ }

  try {
    const outWatcher = watch(outDir, (_eventType, fileName) => {
      const name = String(fileName || '')
      if (name.includes('.tmp-')) return
      if (!name || name === 'final.mp4') {
        scheduleTask('video', () => emitVideoIfChanged(), Math.min(debounceMs, 80))
      }
    })
    outWatcher.on('error', () => {})
    watchers.push(outWatcher)
    activeWatcherCount += 1
  } catch { /* fallback */ }

  const heartbeat = setInterval(() => {
    writeEvent({ type: 'heartbeat', ts: Date.now() })
  }, heartbeatMs)
  if (typeof heartbeat.unref === 'function') heartbeat.unref()

  function cleanup() {
    if (closed) return
    closed = true
    clearInterval(heartbeat)
    for (const t of timers) clearTimeout(t)
    timers.clear()
    for (const w of watchers) {
      try { w.close() } catch { /* noop */ }
      activeWatcherCount = Math.max(0, activeWatcherCount - 1)
    }
    watchers.length = 0
  }

  if (req && typeof req.on === 'function') {
    req.on('close', cleanup)
    req.on('aborted', cleanup)
    req.on('error', cleanup)
  }
  if (res && typeof res.on === 'function') {
    res.on('close', cleanup)
    res.on('error', cleanup)
  }

  writeEvent({ type: 'watch_ready', workspace: workspaceDir, ts: Date.now() })
  return { cleanup, watcherCount: watchers.length }
}
