#!/usr/bin/env node
// ============================================================================
// tools/stage-verify.mjs · 灵感片场 v2.0 确定性舞台校验 & 流式多帧显影快拍器
// ----------------------------------------------------------------------------
// 零第三方依赖：使用 Node 内置 http + fetch + WebSocket 直连本机 Headless Chrome CDP，
// 逐帧调用 window.__STAGE__.seek(t)，实时输出 out/frames/frame_01..08.png 点亮胶片带，
// 并验证 0 运行时报错、健康亮度曝光与 seek(t) 确定性，合成 out/contact-sheet.png 与 out/cover.png。
//
// 用法：
//   node tools/stage-verify.mjs [--workspace <dir>] [--frames 8] [--stream-frames] [--beats]
//                               [--at "peak@3.2,card@6.1"] [--snapshot [note]]
//                               [--compare-with <latest|vN>] [--json]
// ============================================================================
import { createServer } from 'node:http'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { analyzeFrame, buildContactSheet, compositeSideBySide, decodePng, frameDiffMetrics } from './lib/png.mjs'

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH || '',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.glsl': 'text/plain; charset=utf-8',
}

export function findChromeExecutable() {
  for (const p of CHROME_CANDIDATES) {
    if (p && existsSync(p)) return p
  }
  return ''
}

function writeFileAtomic(targetPath, data) {
  const tmp = `${targetPath}.tmp-${process.pid}-${Date.now()}`
  writeFileSync(tmp, data)
  renameSync(tmp, targetPath)
}

function startStaticStageServer(stageDir) {
  const base = resolve(stageDir)
  return new Promise((res, rej) => {
    const server = createServer((req, resp) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
        let rel = decodeURIComponent(reqUrl.pathname || '/')
        if (rel === '/' || rel === '') rel = '/index.html'
        if (rel.includes('\0')) {
          resp.statusCode = 400
          resp.end('Bad path')
          return
        }
        const safeRel = rel.replace(/^\/+/, '')
        const abs = resolve(base, safeRel)
        if (abs !== base && !abs.startsWith(base + sep)) {
          resp.statusCode = 403
          resp.end('Forbidden')
          return
        }
        if (!existsSync(abs) || statSync(abs).isDirectory()) {
          resp.statusCode = 404
          resp.end('Not found')
          return
        }
        const buf = readFileSync(abs)
        resp.statusCode = 200
        resp.setHeader('Content-Type', MIME_TYPES[extname(abs).toLowerCase()] || 'application/octet-stream')
        resp.setHeader('Cache-Control', 'no-store')
        resp.end(buf)
      } catch (err) {
        resp.statusCode = 500
        resp.end(String(err?.message || err))
      }
    })
    server.on('error', rej)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      res({
        server,
        url: `http://127.0.0.1:${addr.port}/index.html`,
        close() {
          return new Promise((done) => server.close(() => done()))
        },
      })
    })
  })
}

export class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.ws = null
    this.nextId = 1
    this.pending = new Map()
    this.eventHandlers = new Map()
  }

  on(method, fn) {
    if (!this.eventHandlers.has(method)) this.eventHandlers.set(method, [])
    this.eventHandlers.get(method).push(fn)
  }

  async connect(timeoutMs = 10000) {
    return new Promise((resolvePromise, rejectPromise) => {
      const ws = new WebSocket(this.wsUrl)
      this.ws = ws
      const timer = setTimeout(() => {
        try { ws.close() } catch { /* noop */ }
        rejectPromise(new Error('CDP WebSocket connection timeout'))
      }, timeoutMs)
      ws.addEventListener('open', () => {
        clearTimeout(timer)
        resolvePromise()
      })
      ws.addEventListener('error', (ev) => {
        clearTimeout(timer)
        rejectPromise(new Error(`CDP WebSocket error: ${ev?.message || 'failed'}`))
      })
      ws.addEventListener('message', (ev) => {
        let msg = null
        try { msg = JSON.parse(String(ev.data)) } catch { return }
        if (msg && msg.id && this.pending.has(msg.id)) {
          const { res, rej, t } = this.pending.get(msg.id)
          this.pending.delete(msg.id)
          clearTimeout(t)
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)))
          else res(msg.result || {})
          return
        }
        if (msg && msg.method && this.eventHandlers.has(msg.method)) {
          for (const fn of this.eventHandlers.get(msg.method)) {
            try { fn(msg.params || {}) } catch { /* noop */ }
          }
        }
      })
      ws.addEventListener('close', () => {
        for (const [, entry] of this.pending.entries()) {
          clearTimeout(entry.t)
          entry.rej(new Error('CDP WebSocket closed'))
        }
        this.pending.clear()
      })
    })
  }

  send(method, params = {}, timeoutMs = 20000) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('CDP WebSocket not open'))
    }
    const id = this.nextId++
    return new Promise((res, rej) => {
      const t = setTimeout(() => {
        this.pending.delete(id)
        rej(new Error(`CDP call timed out: ${method}`))
      }, timeoutMs)
      this.pending.set(id, { res, rej, t })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  close() {
    try { this.ws?.close() } catch { /* noop */ }
  }
}

export async function launchHeadlessChrome(chromeBin) {
  const userDataDir = mkdtempSync(join(tmpdir(), 'dca-chrome-'))
  const args = [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-extensions',
    '--disable-default-apps',
    '--disable-crash-reporter',
    '--hide-scrollbars',
    '--mute-audio',
    '--force-color-profile=srgb',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ]
  const child = spawn(chromeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] })
  let stderrBuf = ''
  const wsBrowserUrl = await new Promise((res, rej) => {
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch { /* noop */ }
      rej(new Error(`Chrome failed to expose DevTools port: ${stderrBuf.slice(-400)}`))
    }, 15000)
    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8')
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[^\s]+)/)
      if (m) {
        clearTimeout(timer)
        res(m[1])
      }
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      rej(new Error(`Chrome exited prematurely (${code}): ${stderrBuf.slice(-400)}`))
    })
  })

  const portMatch = wsBrowserUrl.match(/127\.0\.0\.1:(\d+)/)
  const port = portMatch ? Number(portMatch[1]) : 0
  let pageWsUrl = ''
  for (let i = 0; i < 25; i += 1) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`)
      const targets = await resp.json()
      const page = Array.isArray(targets) ? targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) : null
      if (page) {
        pageWsUrl = page.webSocketDebuggerUrl
        break
      }
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 80))
  }
  if (!pageWsUrl) {
    try { child.kill('SIGKILL') } catch { /* noop */ }
    rmSync(userDataDir, { recursive: true, force: true })
    throw new Error('Could not find Chrome page DevTools target')
  }

  const cdp = new CdpClient(pageWsUrl)
  await cdp.connect()

  return {
    cdp,
    async dispose() {
      cdp.close()
      try { child.kill('SIGTERM') } catch { /* noop */ }
      await new Promise((r) => setTimeout(r, 120))
      try {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      } catch { /* noop */ }
      try { child.stdout?.destroy() } catch { /* noop */ }
      try { child.stderr?.destroy() } catch { /* noop */ }
      try { child.unref() } catch { /* noop */ }
      try { rmSync(userDataDir, { recursive: true, force: true }) } catch { /* noop */ }
    },
  }
}

export function downscaleRgba(rgba, srcW, srcH, dstW, dstH) {
  const out = new Uint8ClampedArray(dstW * dstH * 4)
  for (let y = 0; y < dstH; y += 1) {
    const sy = Math.min(srcH - 1, Math.floor((y / dstH) * srcH))
    for (let x = 0; x < dstW; x += 1) {
      const sx = Math.min(srcW - 1, Math.floor((x / dstW) * srcW))
      const si = (sy * srcW + sx) * 4
      const di = (y * dstW + x) * 4
      out[di] = rgba[si]
      out[di + 1] = rgba[si + 1]
      out[di + 2] = rgba[si + 2]
      out[di + 3] = 255
    }
  }
  return out
}

function sanitizeBeatLabel(label) {
  return String(label || 'BEAT')
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24) || 'BEAT'
}

function safeReadJsonFile(filePath) {
  if (!existsSync(filePath)) return null
  try { return JSON.parse(readFileSync(filePath, 'utf8')) } catch { return null }
}

export function readProjectSoundEnabled(workspaceDir) {
  const ws = resolve(workspaceDir || process.cwd())
  const meta = safeReadJsonFile(join(ws, 'stage', 'project.json'))
  if (meta && meta.soundEnabled === false) return false
  return true
}

export function isAudioWavFresh(workspaceDir) {
  const ws = resolve(workspaceDir || process.cwd())
  const wavPath = join(ws, 'out', 'audio.wav')
  if (!existsSync(wavPath)) return false
  let wavStat = null
  try { wavStat = statSync(wavPath) } catch { return false }
  if (!wavStat || wavStat.size <= 44) return false
  const deps = [join(ws, 'stage', 'index.html'), join(ws, 'stage', 'score.js')]
  for (const dep of deps) {
    if (!existsSync(dep)) continue
    try {
      if (wavStat.mtimeMs < statSync(dep).mtimeMs) return false
    } catch { /* ignore */ }
  }
  return true
}

export function auditWavBuffer(buf, expectedDurationSec = 0) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || [])
  if (b.length < 44) {
    return { present: b.length > 0, valid: false, durationSec: 0, durationMatch: false, rmsDb: -120, peak: 0, clippingRatio: 0, silent: true }
  }
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') {
    return { present: true, valid: false, durationSec: 0, durationMatch: false, rmsDb: -120, peak: 0, clippingRatio: 0, silent: true }
  }

  let offset = 12
  let audioFormat = 0
  let channels = 0
  let sampleRate = 0
  let bitsPerSample = 0
  let dataStart = 0
  let dataLen = 0
  while (offset + 8 <= b.length) {
    const chunkId = b.toString('ascii', offset, offset + 4)
    const chunkSize = b.readUInt32LE(offset + 4)
    const bodyStart = offset + 8
    if (chunkId === 'fmt ' && chunkSize >= 16 && bodyStart + 16 <= b.length) {
      audioFormat = b.readUInt16LE(bodyStart)
      channels = b.readUInt16LE(bodyStart + 2)
      sampleRate = b.readUInt32LE(bodyStart + 4)
      bitsPerSample = b.readUInt16LE(bodyStart + 14)
    } else if (chunkId === 'data') {
      dataStart = bodyStart
      dataLen = Math.min(chunkSize, b.length - bodyStart)
    }
    offset = bodyStart + chunkSize + (chunkSize & 1)
  }

  if (channels <= 0 || sampleRate <= 0 || dataLen <= 0 || (bitsPerSample !== 16 && bitsPerSample !== 24 && bitsPerSample !== 32)) {
    return { present: true, valid: false, sampleRate, channels, bitsPerSample, durationSec: 0, durationMatch: false, rmsDb: -120, peak: 0, clippingRatio: 0, silent: true }
  }

  const bytesPerSample = bitsPerSample / 8
  const blockAlign = bytesPerSample * channels
  const frameCount = Math.floor(dataLen / blockAlign)
  const durationSec = Number((frameCount / sampleRate).toFixed(3))
  const totalSamples = frameCount * channels

  let sumSq = 0
  let peak = 0
  let clipped = 0
  let pos = dataStart
  for (let i = 0; i < totalSamples; i += 1) {
    let s = 0
    if (audioFormat === 3 && bitsPerSample === 32) {
      s = b.readFloatLE(pos)
    } else if (bitsPerSample === 16) {
      s = b.readInt16LE(pos) / 32768
    } else if (bitsPerSample === 24) {
      const lo = b[pos] | (b[pos + 1] << 8) | (b[pos + 2] << 16)
      const val = (lo & 0x800000) ? (lo - 0x1000000) : lo
      s = val / 8388608
    } else if (bitsPerSample === 32) {
      s = b.readInt32LE(pos) / 2147483648
    }
    pos += bytesPerSample
    if (!Number.isFinite(s)) s = 0
    const absS = Math.abs(s)
    if (absS > peak) peak = absS
    if (absS >= 0.999) clipped += 1
    sumSq += s * s
  }

  const rms = totalSamples > 0 ? Math.sqrt(sumSq / totalSamples) : 0
  const rmsDb = rms > 1e-6 ? Number((20 * Math.log10(rms)).toFixed(2)) : -120
  const durationMatch = expectedDurationSec > 0 ? Math.abs(durationSec - expectedDurationSec) <= 0.3 : true
  return {
    present: true,
    valid: true,
    sampleRate,
    channels,
    bitsPerSample,
    durationSec,
    durationMatch,
    rmsDb,
    peak: Number(peak.toFixed(4)),
    clippingRatio: totalSamples > 0 ? Number((clipped / totalSamples).toFixed(6)) : 0,
    silent: rmsDb < -55,
  }
}

export function auditAudioWavFile(wavPath, expectedDurationSec = 0) {
  if (!existsSync(wavPath)) {
    return { present: false, valid: false, durationSec: 0, durationMatch: false, rmsDb: -120, peak: 0, clippingRatio: 0, silent: true }
  }
  try {
    return auditWavBuffer(readFileSync(wavPath), expectedDurationSec)
  } catch {
    return { present: true, valid: false, durationSec: 0, durationMatch: false, rmsDb: -120, peak: 0, clippingRatio: 0, silent: true }
  }
}

export async function extractAudioWavViaCdp(cdp, workspaceDir, sampleRate = 48000) {
  const ws = resolve(workspaceDir || process.cwd())
  try {
    const res = await cdp.send('Runtime.evaluate', {
      expression: `(async () => {
        const s = window.__STAGE__;
        let out = null;
        if (s && typeof s.renderAudioWav === 'function') {
          out = await s.renderAudioWav(${Number(sampleRate) || 48000});
        } else if (window.FilmScore && typeof window.FilmScore.synthesizeAudio === 'function') {
          out = await window.FilmScore.synthesizeAudio(${Number(sampleRate) || 48000});
        } else {
          return { ok: false, reason: 'no_hook' };
        }
        if (!out) return { ok: false, reason: 'empty_output' };
        if (typeof out === 'string') {
          const clean = out.replace(/^data:audio\\/wav;base64,/i, '').trim();
          return { ok: true, base64: clean };
        }
        if (out && typeof out.wav === 'object' && out.wav !== null) out = out.wav;
        let bytes = null;
        if (out instanceof Uint8Array) bytes = out;
        else if (out instanceof ArrayBuffer) bytes = new Uint8Array(out);
        else if (ArrayBuffer.isView(out)) bytes = new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
        if (!bytes || bytes.length < 44) return { ok: false, reason: 'invalid_bytes' };
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(bytes.length, i + chunk)));
        }
        return { ok: true, base64: btoa(bin) };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    }, 45000)
    const val = res && res.result ? res.result.value : null
    if (!val || !val.ok || !val.base64) {
      return { ok: false, reason: (val && val.reason) || 'extract_failed' }
    }
    const buf = Buffer.from(val.base64, 'base64')
    if (buf.length <= 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
      return { ok: false, reason: 'invalid_wav_header' }
    }
    const outDir = join(ws, 'out')
    mkdirSync(outDir, { recursive: true })
    const wavPath = join(outDir, 'audio.wav')
    writeFileAtomic(wavPath, buf)
    return { ok: true, path: wavPath, bytes: buf.length }
  } catch (err) {
    return { ok: false, reason: err?.message || 'cdp_audio_error' }
  }
}

function measureNearWhiteRatio(rgba) {
  const pixels = Math.max(1, Math.floor(rgba.length / 4))
  let whiteCount = 0
  for (let i = 0; i < pixels; i += 1) {
    const idx = i * 4
    const luma = (0.2126 * rgba[idx] + 0.7152 * rgba[idx + 1] + 0.0722 * rgba[idx + 2]) / 255
    if (luma > 0.97) whiteCount += 1
  }
  return Number((whiteCount / pixels).toFixed(4))
}

function detectBlankStretches(entries) {
  const stretches = []
  const sorted = [...entries].sort((a, b) => a.timeSec - b.timeSec)
  let runKind = ''
  let runStart = 0
  let runEnd = 0
  const flush = () => {
    if (runKind && runEnd - runStart > 1.0) {
      stretches.push({
        kind: runKind,
        startSec: Number(runStart.toFixed(2)),
        endSec: Number(runEnd.toFixed(2)),
        durationSec: Number((runEnd - runStart).toFixed(2)),
      })
    }
    runKind = ''
  }
  for (const f of sorted) {
    const kind = f.meanLuma < 0.015 ? 'black' : (f.meanLuma > 0.96 ? 'white' : '')
    if (!kind) {
      flush()
      continue
    }
    if (kind === runKind) {
      runEnd = f.timeSec
    } else {
      flush()
      runKind = kind
      runStart = f.timeSec
      runEnd = f.timeSec
    }
  }
  flush()
  return stretches
}

export function parseAtSpecs(rawList, duration = 0) {
  const maxDur = Number(duration) > 0 ? Number(duration) : Infinity
  const items = Array.isArray(rawList) ? rawList : (rawList ? [rawList] : [])
  const out = []
  let autoIdx = 1
  for (const rawEntry of items) {
    const parts = String(rawEntry || '').split(',').map((s) => s.trim()).filter(Boolean)
    for (const part of parts) {
      const atIdx = part.indexOf('@')
      let label = ''
      let numStr = ''
      if (atIdx >= 0) {
        label = sanitizeBeatLabel(part.slice(0, atIdx))
        numStr = part.slice(atIdx + 1).replace(/s$/i, '').trim()
      } else {
        label = `AT_${String(autoIdx++).padStart(2, '0')}`
        numStr = part.replace(/s$/i, '').trim()
      }
      const sec = Number(numStr)
      if (!Number.isFinite(sec)) continue
      const clamped = Number(Math.max(0, Math.min(maxDur, sec)).toFixed(2))
      out.push({ label, timeSec: clamped, kind: 'custom' })
    }
  }
  return out
}

export function auditScriptCognitiveBudget(scriptJson = null) {
  const empty = {
    totalScenes: 0,
    captionedSceneCount: 0,
    captionOverload: false,
    readingBudgetWarnings: [],
    multiBlockQuotes: [],
    missingStateChanges: [],
    climaxHoldShort: false,
  }
  if (!scriptJson || typeof scriptJson !== 'object') return empty
  const scenes = Array.isArray(scriptJson.scenes) ? scriptJson.scenes.filter((s) => s && typeof s === 'object') : []
  if (scenes.length === 0) return empty

  let captionedSceneCount = 0
  const readingBudgetWarnings = []
  const multiBlockQuotes = []
  const missingStateChanges = []
  let climaxHoldShort = false

  for (let i = 0; i < scenes.length; i += 1) {
    const sc = scenes[i]
    const sceneId = String(sc.id || `sc-${i + 1}`)
    const chapterTitle = String(sc.chapterTitle || `第 ${i + 1} 幕`)
    const estSeconds = Number(sc.estSeconds) || 0
    const holdSeconds = Number(sc.holdSeconds) || 0
    const rawText = typeof sc.onScreenText === 'string' ? sc.onScreenText.trim() : ''
    const visualAction = typeof sc.visualAction === 'string' ? sc.visualAction.trim() : ''
    const stateChange = typeof sc.stateChange === 'string' ? sc.stateChange.trim() : ''
    const captionTiming = rawText
      ? ((sc.captionTiming === 'lead_in' || sc.captionTiming === 'hold_end' || sc.captionTiming === 'after_settle') ? sc.captionTiming : 'after_settle')
      : 'none'

    if (visualAction && !stateChange) {
      missingStateChanges.push(sceneId)
    }

    if (sc.isClimax === true) {
      if ((holdSeconds > 0 && holdSeconds < 1.0) || (estSeconds > 0 && estSeconds < 3.0)) {
        climaxHoldShort = true
      }
    }

    if (!rawText) continue
    captionedSceneCount += 1

    const charCount = rawText.replace(/\s+/g, '').length
    const requiredReadSec = Number((0.2 * charCount + 0.5).toFixed(2))
    const recommendedSceneSec = Number((requiredReadSec + (captionTiming === 'hold_end' ? 0.6 : 1.0)).toFixed(2))
    if (estSeconds < recommendedSceneSec || (holdSeconds > 0 && holdSeconds < requiredReadSec)) {
      readingBudgetWarnings.push({
        sceneId,
        chapterTitle,
        charCount,
        estSeconds,
        holdSeconds,
        requiredReadSec,
        recommendedSceneSec,
      })
    }

    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const slashParts = rawText.split(/[\/|｜]/).map((p) => p.replace(/\s+/g, '').trim()).filter((p) => p.length >= 3)
    const isMultiLine = lines.length >= 3
    const isDualClause = slashParts.length >= 2
    const isOverLong = charCount > 14
    if (isMultiLine || isDualClause || isOverLong) {
      multiBlockQuotes.push({
        sceneId,
        chapterTitle,
        text: rawText,
        charCount,
        reason: isMultiLine ? 'multi_line' : (isDualClause ? 'dual_clause' : 'too_long'),
      })
    }
  }

  const totalScenes = scenes.length
  const captionOverload = totalScenes >= 4 && captionedSceneCount > Math.ceil(totalScenes / 2) + 1
  return {
    totalScenes,
    captionedSceneCount,
    captionOverload,
    readingBudgetWarnings,
    multiBlockQuotes,
    missingStateChanges,
    climaxHoldShort,
  }
}

export function computeBeatSamplePlan(meta = {}, scriptJson = null, maxPoints = 24) {
  const duration = Math.max(0.5, Number(meta?.duration || scriptJson?.totalDuration || 10))
  const scenes = Array.isArray(scriptJson?.scenes) ? scriptJson.scenes : []
  const rawActs = Array.isArray(meta?.acts) && meta.acts.length > 0 ? meta.acts : []

  const resolveTiming = (sc, hasText) => {
    if (!hasText) return 'none'
    const raw = sc && typeof sc.captionTiming === 'string' ? sc.captionTiming.trim() : ''
    if (raw === 'lead_in' || raw === 'hold_end' || raw === 'after_settle') return raw
    return 'after_settle'
  }

  let spans = []
  if (rawActs.length > 0) {
    spans = rawActs.map((act, idx) => {
      const start = Math.max(0, Number(act?.start ?? 0))
      const end = Math.min(duration, Number(act?.end ?? duration))
      const matchedScene = scenes[idx] || scenes.find((s) => s?.id === act?.id || (act?.title && s?.chapterTitle === act.title)) || null
      const hasText = Boolean(matchedScene && typeof matchedScene.onScreenText === 'string' && matchedScene.onScreenText.trim().length > 0)
      return {
        index: idx + 1,
        start,
        end: Math.max(start + 0.1, end),
        hasText,
        captionTiming: resolveTiming(matchedScene, hasText),
        title: String(act?.title || matchedScene?.chapterTitle || `Scene ${idx + 1}`),
      }
    })
  } else if (scenes.length > 0) {
    let cursor = 0
    const rawSum = scenes.reduce((acc, s) => acc + Math.max(0.5, Number(s?.estSeconds || 3)), 0) || 1
    const scale = duration / rawSum
    spans = scenes.map((sc, idx) => {
      const len = Math.max(0.5, Number(sc?.estSeconds || 3)) * scale
      const start = cursor
      const end = idx === scenes.length - 1 ? duration : Math.min(duration, cursor + len)
      cursor = end
      const hasText = Boolean(typeof sc?.onScreenText === 'string' && sc.onScreenText.trim().length > 0)
      return {
        index: idx + 1,
        start,
        end: Math.max(start + 0.1, end),
        hasText,
        captionTiming: resolveTiming(sc, hasText),
        title: String(sc?.chapterTitle || `Scene ${idx + 1}`),
      }
    })
  } else {
    spans = [{ index: 1, start: 0, end: duration, hasText: true, captionTiming: 'after_settle', title: 'Main' }]
  }

  const rawPoints = []
  for (let i = 0; i < spans.length; i += 1) {
    const sp = spans[i]
    const len = sp.end - sp.start
    const tag = `S${String(sp.index).padStart(2, '0')}`
    const inOffset = Math.min(0.15, len * 0.12)
    const outOffset = Math.min(0.15, len * 0.12)
    rawPoints.push({ label: `${tag}_IN`, timeSec: Number((sp.start + inOffset).toFixed(2)), kind: 'act_in' })
    if (sp.hasText) {
      if (sp.captionTiming === 'lead_in') {
        rawPoints.push({ label: `${tag}_TXT`, timeSec: Number((sp.start + Math.max(0.22, Math.min(0.65, len * 0.24))).toFixed(2)), kind: 'text_read' })
        rawPoints.push({ label: `${tag}_PEAK`, timeSec: Number((sp.start + len * 0.64).toFixed(2)), kind: 'act_peak' })
      } else if (sp.captionTiming === 'hold_end') {
        rawPoints.push({ label: `${tag}_PEAK`, timeSec: Number((sp.start + len * 0.42).toFixed(2)), kind: 'act_peak' })
        rawPoints.push({ label: `${tag}_TXT`, timeSec: Number((sp.start + len * 0.78).toFixed(2)), kind: 'text_read' })
      } else {
        rawPoints.push({ label: `${tag}_PEAK`, timeSec: Number((sp.start + len * 0.42).toFixed(2)), kind: 'act_peak' })
        rawPoints.push({ label: `${tag}_TXT`, timeSec: Number((sp.start + len * 0.74).toFixed(2)), kind: 'text_read' })
      }
    } else {
      rawPoints.push({ label: `${tag}_PEAK`, timeSec: Number((sp.start + len * 0.46).toFixed(2)), kind: 'act_peak' })
      if (len >= 3.0) {
        rawPoints.push({ label: `${tag}_HOLD`, timeSec: Number((sp.start + len * 0.74).toFixed(2)), kind: 'hold_settle' })
      }
    }
    rawPoints.push({ label: `${tag}_OUT`, timeSec: Number(Math.max(sp.start, sp.end - outOffset).toFixed(2)), kind: 'act_out' })
    if (i < spans.length - 1) {
      const nextSp = spans[i + 1]
      const trTime = (sp.end + nextSp.start) * 0.5
      rawPoints.push({ label: `TR_${String(sp.index).padStart(2, '0')}_${String(nextSp.index).padStart(2, '0')}`, timeSec: Number(trTime.toFixed(2)), kind: 'transition' })
    }
  }

  rawPoints.sort((a, b) => a.timeSec - b.timeSec)
  const merged = []
  for (const pt of rawPoints) {
    const clamped = Number(Math.max(0, Math.min(duration, pt.timeSec)).toFixed(2))
    const prev = merged[merged.length - 1]
    if (prev && Math.abs(clamped - prev.timeSec) < 0.12) {
      // Keep transition / text_read / hold_settle label if higher diagnostic priority
      if (pt.kind === 'transition' || pt.kind === 'text_read' || pt.kind === 'hold_settle') {
        prev.label = pt.label
        prev.kind = pt.kind
      }
      continue
    }
    merged.push({ ...pt, timeSec: clamped })
  }

  if (merged.length <= maxPoints) return merged
  const thinned = []
  for (let i = 0; i < maxPoints; i += 1) {
    const idx = Math.round((i / Math.max(1, maxPoints - 1)) * (merged.length - 1))
    thinned.push(merged[idx])
  }
  return thinned
}

export function createStageSnapshot(workspaceDir, note = '精修前快照') {
  const ws = resolve(workspaceDir || process.cwd())
  const versionsDir = join(ws, '.dca-versions')
  mkdirSync(versionsDir, { recursive: true })
  const existing = readdirSync(versionsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^v\d+$/.test(d.name))
    .map((d) => Number(d.name.slice(1)))
  const nextNum = existing.length > 0 ? Math.max(...existing) + 1 : 1
  const id = `v${nextNum}`
  const dst = join(versionsDir, id)
  const stageSrc = join(ws, 'stage')
  mkdirSync(join(dst, 'stage'), { recursive: true })
  if (existsSync(stageSrc)) {
    cpSync(stageSrc, join(dst, 'stage'), { recursive: true })
  }
  const framesSrc = join(ws, 'out', 'frames')
  if (existsSync(framesSrc)) {
    mkdirSync(join(dst, 'out', 'frames'), { recursive: true })
    cpSync(framesSrc, join(dst, 'out', 'frames'), { recursive: true })
  }
  const meta = {
    id,
    label: `v${nextNum}`,
    note: String(note || '').slice(0, 80),
    createdAt: new Date().toISOString(),
  }
  writeFileAtomic(join(dst, 'meta.json'), JSON.stringify(meta, null, 2))
  return meta
}

export function resolveSnapshotDir(workspaceDir, ref = 'latest') {
  const ws = resolve(workspaceDir || process.cwd())
  const versionsDir = join(ws, '.dca-versions')
  if (!existsSync(versionsDir)) return null
  const cleanRef = String(ref || 'latest').trim()
  if (cleanRef === 'latest') {
    const entries = readdirSync(versionsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^v\d+$/.test(d.name))
      .map((d) => ({ name: d.name, num: Number(d.name.slice(1)) }))
      .sort((a, b) => b.num - a.num)
    if (entries.length === 0) return null
    return { id: entries[0].name, dir: join(versionsDir, entries[0].name) }
  }
  if (!/^v\d+$/.test(cleanRef)) return null
  const dir = join(versionsDir, cleanRef)
  return existsSync(dir) ? { id: cleanRef, dir } : null
}

function findMatchingSnapshotFrame(snapshotDir, targetTimeSec, toleranceSec = 0.25) {
  const framesDir = join(snapshotDir, 'out', 'frames')
  if (!existsSync(framesDir)) return null
  const manifests = [
    safeReadJsonFile(join(framesDir, 'beats-manifest.json')),
    safeReadJsonFile(join(framesDir, 'frames-manifest.json')),
  ].filter(Boolean)
  let best = null
  for (const mf of manifests) {
    const list = Array.isArray(mf.frames) ? mf.frames : []
    for (const f of list) {
      if (!f || typeof f.timeSec !== 'number' || !f.rel) continue
      const diff = Math.abs(f.timeSec - targetTimeSec)
      if (diff <= toleranceSec && (!best || diff < best.diff)) {
        const abs = join(snapshotDir, f.rel)
        if (existsSync(abs)) best = { abs, timeSec: f.timeSec, diff }
      }
    }
  }
  return best
}

export async function verifyStage({
  workspaceDir,
  frames = 8,
  streamFrames = true,
  beats = false,
  at = [],
  compareWith = '',
  width = 0,
  height = 0,
  dpr = 1,
  onFrame = null,
} = {}) {
  const ws = resolve(workspaceDir || process.cwd())
  const stageDir = join(ws, 'stage')
  const indexHtml = join(stageDir, 'index.html')
  if (!existsSync(indexHtml)) {
    return { ok: false, error: `找不到舞台文件: ${indexHtml}` }
  }
  const chromeBin = findChromeExecutable()
  if (!chromeBin) {
    return { ok: false, error: '本机未检测到 Chrome/Chromium，无法执行无头多帧快拍' }
  }

  const outDir = join(ws, 'out')
  const framesDir = join(outDir, 'frames')
  mkdirSync(framesDir, { recursive: true })

  const serverInfo = await startStaticStageServer(stageDir)
  const session = await launchHeadlessChrome(chromeBin)
  const runtimeErrors = []
  const consoleErrors = []

  try {
    const { cdp } = session
    cdp.on('Runtime.exceptionThrown', (params) => {
      const desc = params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text || 'Unhandled exception'
      runtimeErrors.push(String(desc))
    })
    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params?.type === 'error') {
        const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ')
        consoleErrors.push(text || 'console.error')
      }
    })

    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: width > 0 ? width : 1280,
      height: height > 0 ? height : 720,
      deviceScaleFactor: dpr > 0 ? dpr : 1,
      mobile: false,
    })

    await cdp.send('Page.navigate', { url: serverInfo.url })

    // Wait for window.__STAGE__ to mount
    const metaEval = await cdp.send('Runtime.evaluate', {
      expression: `(async () => {
        const start = Date.now()
        while (Date.now() - start < 8000) {
          if (window.__STAGE__ && typeof window.__STAGE__.seek === 'function') break
          await new Promise(r => setTimeout(r, 40))
        }
        const s = window.__STAGE__
        if (!s) return { ready: false }
        if (typeof s.pause === 'function') s.pause()
        if (document.fonts && document.fonts.ready) { try { await document.fonts.ready } catch {} }
        return {
          ready: true,
          version: s.version,
          title: s.title || '',
          duration: Number(s.duration || 0),
          fps: Number(s.fps || 60),
          width: Number(s.width || 1920),
          height: Number(s.height || 1080),
          acts: Array.isArray(s.acts) ? s.acts : [],
          hasSeek: typeof s.seek === 'function',
          hasPlay: typeof s.play === 'function',
          hasPause: typeof s.pause === 'function',
        }
      })()`,
      awaitPromise: true,
      returnByValue: true,
    })

    const meta = metaEval?.result?.value || { ready: false }
    if (!meta.ready) {
      return {
        ok: false,
        error: '舞台未在 8 秒内挂载 window.__STAGE__ 契约对象',
        runtimeErrors,
        consoleErrors,
      }
    }
    if (!(meta.version === 2 && meta.duration > 0 && meta.hasSeek && meta.hasPlay && meta.hasPause)) {
      return {
        ok: false,
        error: 'window.__STAGE__ 契约不完整（需要 version:2, duration>0, seek/play/pause）',
        stage: meta,
        runtimeErrors,
        consoleErrors,
      }
    }

    // Use lightweight aspect-matched preview viewport (<= 640px wide) for fast filmstrip developing
    const targetW = width > 0 ? width : 640
    const targetH = height > 0
      ? height
      : Math.max(240, Math.round((targetW * meta.height) / Math.max(1, meta.width)) & ~1)

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: targetW,
      height: targetH,
      deviceScaleFactor: dpr > 0 ? dpr : 1,
      mobile: false,
    })

    const totalCount = Math.max(2, Math.min(16, Math.round(Number(frames) || 8)))
    const sampleTimes = []
    for (let i = 0; i < totalCount; i += 1) {
      const u = totalCount === 1 ? 0.5 : i / (totalCount - 1)
      const clampedU = 0.02 + u * 0.96
      sampleTimes.push(Number((clampedU * meta.duration).toFixed(2)))
    }

    async function captureAt(tSec, { checkDomText = true } = {}) {
      const evalSeek = await cdp.send('Runtime.evaluate', {
        expression: `(async () => {
          window.__STAGE__.seek(${Number(tSec)});
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          if (!${checkDomText ? 'true' : 'false'}) return { issues: [], multiAnchor: null };
          const issues = [];
          const vw = window.innerWidth || document.documentElement.clientWidth || 0;
          const vh = window.innerHeight || document.documentElement.clientHeight || 0;
          const boxes = [];
          const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
          const seenEls = new Set();
          let node;
          while ((node = walker.nextNode())) {
            if (!node.nodeValue || !node.nodeValue.trim()) continue;
            const el = node.parentElement;
            if (!el || seenEls.has(el)) continue;
            seenEls.add(el);
            const tag = (el.tagName || '').toUpperCase();
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'TITLE' || tag === 'DEFS' || tag === 'DESC' || tag === 'METADATA') continue;
            const cs = window.getComputedStyle(el);
            if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') <= 0.05) continue;
            const rect = el.getBoundingClientRect();
            if (!rect || rect.width <= 1 || rect.height <= 1) continue;
            const text = String(el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
            if (!text) continue;
            const clippedViewport = vw > 0 && vh > 0 && (rect.left < -1 || rect.top < -1 || rect.right > vw + 1 || rect.bottom > vh + 1);
            const overflowHidden = cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflowY === 'hidden' || cs.overflow === 'clip';
            const clippedOverflow = overflowHidden && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2);
            if (clippedViewport || clippedOverflow) {
              issues.push({ type: 'clipped', timeSec: ${Number(tSec)}, text, detail: clippedViewport ? 'out_of_viewport' : 'overflow_hidden', rect: [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)] });
            }
            boxes.push({ el, text, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, cx: rect.left + rect.width * 0.5, cy: rect.top + rect.height * 0.5, area: rect.width * rect.height });
          }
          for (let i = 0; i < boxes.length; i += 1) {
            for (let j = i + 1; j < boxes.length; j += 1) {
              const a = boxes[i];
              const b = boxes[j];
              if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
              const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
              const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
              if (ix <= 0 || iy <= 0) continue;
              const inter = ix * iy;
              const minArea = Math.min(a.area, b.area);
              if (minArea > 0 && inter / minArea > 0.15) {
                issues.push({ type: 'overlap', timeSec: ${Number(tSec)}, text: a.text + ' <> ' + b.text, ratio: Number((inter / minArea).toFixed(2)) });
              }
            }
          }
          let multiAnchor = null;
          if (boxes.length >= 2 && vw > 0 && vh > 0) {
            const topBoxes = boxes.filter((b) => !boxes.some((o) => o !== b && o.el.contains(b.el)));
            if (topBoxes.length >= 2) {
              const minDim = Math.min(vw, vh);
              const parent = topBoxes.map((_, idx) => idx);
              const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
              const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent[rb] = ra; };
              let maxDist = 0;
              for (let i = 0; i < topBoxes.length; i += 1) {
                for (let j = i + 1; j < topBoxes.length; j += 1) {
                  const a = topBoxes[i];
                  const b = topBoxes[j];
                  const dx = a.cx - b.cx;
                  const dy = a.cy - b.cy;
                  const dist = Math.hypot(dx, dy);
                  if (dist > maxDist) maxDist = dist;
                  const gapX = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
                  const gapY = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
                  const separated = dist > 0.34 * minDim && (gapX > 0.18 * vw || gapY > 0.22 * vh);
                  if (!separated) union(i, j);
                }
              }
              const groups = new Map();
              for (let i = 0; i < topBoxes.length; i += 1) {
                const r = find(i);
                if (!groups.has(r)) groups.set(r, []);
                groups.get(r).push(topBoxes[i].text);
              }
              if (groups.size >= 2) {
                const texts = [...groups.values()].map((arr) => arr.join(' ').slice(0, 40));
                multiAnchor = {
                  count: groups.size,
                  texts,
                  spanRatio: Number((maxDist / Math.max(1, Math.hypot(vw, vh))).toFixed(2)),
                };
              }
            }
          }
          return { issues, multiAnchor };
        })()`,
        awaitPromise: true,
        returnByValue: true,
      })
      if (evalSeek?.exceptionDetails) {
        runtimeErrors.push(evalSeek.exceptionDetails.text || 'seek() error')
      }
      const domIssues = Array.isArray(evalSeek?.result?.value?.issues) ? evalSeek.result.value.issues : []
      const multiAnchor = evalSeek?.result?.value?.multiAnchor || null
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: targetW, height: targetH, scale: 1 },
      })
      return { pngBuf: Buffer.from(shot.data, 'base64'), domIssues, multiAnchor }
    }

    const scriptJson = safeReadJsonFile(join(stageDir, 'SCRIPT.json'))
    const frameEntries = []
    const contactThumbs = []
    const allDomTextIssues = []
    const multiTextAnchorFrames = []
    const manifestPath = join(framesDir, 'frames-manifest.json')
    let coverBuf = null

    for (let i = 0; i < sampleTimes.length; i += 1) {
      const idx = i + 1
      const timeSec = sampleTimes[i]
      const { pngBuf, domIssues, multiAnchor } = await captureAt(timeSec)
      const fname = `frame_${String(idx).padStart(2, '0')}.png`
      for (const iss of domIssues) allDomTextIssues.push({ ...iss, frame: fname })
      if (multiAnchor) multiTextAnchorFrames.push({ frame: fname, timeSec, count: multiAnchor.count, texts: multiAnchor.texts, spanRatio: multiAnchor.spanRatio })
      const rel = `out/frames/${fname}`
      const abs = join(framesDir, fname)
      writeFileAtomic(abs, pngBuf)

      const decoded = decodePng(pngBuf)
      const metrics = analyzeFrame(decoded.width, decoded.height, decoded.rgba)
      const nearWhiteRatio = measureNearWhiteRatio(decoded.rgba)
      const st = statSync(abs)
      const entry = {
        index: idx,
        total: sampleTimes.length,
        timeSec,
        rel,
        width: decoded.width,
        height: decoded.height,
        meanLuma: metrics.mean_luma,
        nearBlackRatio: metrics.near_black_ratio,
        nearWhiteRatio,
        mtime: st.mtimeMs,
      }
      frameEntries.push(entry)

      // Downscale thumbnail for crisp compact contact sheet
      const thumbW = 320
      const thumbH = Math.max(120, Math.round((thumbW * decoded.height) / Math.max(1, decoded.width)) & ~1)
      contactThumbs.push({
        width: thumbW,
        height: thumbH,
        rgba: downscaleRgba(decoded.rgba, decoded.width, decoded.height, thumbW, thumbH),
        label: `${String(idx).padStart(2, '0')}  ${timeSec.toFixed(1)}S`,
      })

      if (i === Math.floor(sampleTimes.length * 0.55)) {
        coverBuf = pngBuf
      }

      if (streamFrames) {
        writeFileAtomic(
          manifestPath,
          JSON.stringify({
            version: 2,
            title: meta.title,
            duration: meta.duration,
            total: sampleTimes.length,
            updatedAt: Date.now(),
            frames: frameEntries,
          }, null, 2),
        )
        const evt = {
          type: 'frame_ready',
          index: idx,
          total: sampleTimes.length,
          timeSec,
          rel,
          meanLuma: metrics.mean_luma,
          mtime: st.mtimeMs,
        }
        if (typeof onFrame === 'function') onFrame(evt)
        else if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
          process.stdout.write(`${JSON.stringify(evt)}\n`)
        }
      }
    }

    // Always write final manifest even if streamFrames=false
    writeFileAtomic(
      manifestPath,
      JSON.stringify({
        version: 2,
        title: meta.title,
        duration: meta.duration,
        total: sampleTimes.length,
        updatedAt: Date.now(),
        frames: frameEntries,
      }, null, 2),
    )

    // Beat-aligned + custom --at keyframe sampling (H6)
    const customAtSpecs = parseAtSpecs(at, meta.duration)
    const beatEntries = []
    const beatRgbaByLabel = new Map()
    let beatsContactSheetRel = ''
    if (beats || customAtSpecs.length > 0) {
      const plan = beats ? computeBeatSamplePlan(meta, scriptJson) : []
      const combined = [...plan, ...customAtSpecs].sort((a, b) => a.timeSec - b.timeSec)
      const dedupBeats = []
      for (const pt of combined) {
        const prev = dedupBeats[dedupBeats.length - 1]
        if (prev && Math.abs(pt.timeSec - prev.timeSec) < 0.05 && pt.kind !== 'custom') continue
        dedupBeats.push(pt)
      }
      const beatThumbs = []
      for (let i = 0; i < dedupBeats.length; i += 1) {
        const pt = dedupBeats[i]
        const { pngBuf, domIssues, multiAnchor } = await captureAt(pt.timeSec)
        const safeLbl = sanitizeBeatLabel(pt.label)
        const fname = `b_${String(i + 1).padStart(2, '0')}_${safeLbl}_${pt.timeSec.toFixed(1)}s.png`
        const rel = `out/frames/${fname}`
        const abs = join(framesDir, fname)
        writeFileAtomic(abs, pngBuf)
        for (const iss of domIssues) allDomTextIssues.push({ ...iss, frame: fname })
        if (multiAnchor) multiTextAnchorFrames.push({ frame: fname, timeSec: pt.timeSec, count: multiAnchor.count, texts: multiAnchor.texts, spanRatio: multiAnchor.spanRatio })

        const decoded = decodePng(pngBuf)
        beatRgbaByLabel.set(pt.label, { timeSec: pt.timeSec, frame: fname, rgba: decoded.rgba })
        const metrics = analyzeFrame(decoded.width, decoded.height, decoded.rgba)
        const nearWhiteRatio = measureNearWhiteRatio(decoded.rgba)
        beatEntries.push({
          index: i + 1,
          label: pt.label,
          kind: pt.kind,
          timeSec: pt.timeSec,
          rel,
          width: decoded.width,
          height: decoded.height,
          meanLuma: metrics.mean_luma,
          nearBlackRatio: metrics.near_black_ratio,
          nearWhiteRatio,
        })
        const thumbW = 320
        const thumbH = Math.max(120, Math.round((thumbW * decoded.height) / Math.max(1, decoded.width)) & ~1)
        beatThumbs.push({
          width: thumbW,
          height: thumbH,
          rgba: downscaleRgba(decoded.rgba, decoded.width, decoded.height, thumbW, thumbH),
          label: `${safeLbl} ${pt.timeSec.toFixed(1)}S`,
        })
      }
      writeFileAtomic(
        join(framesDir, 'beats-manifest.json'),
        JSON.stringify({
          version: 2,
          title: meta.title,
          duration: meta.duration,
          total: beatEntries.length,
          updatedAt: Date.now(),
          frames: beatEntries,
        }, null, 2),
      )
      const beatSheetCols = beatThumbs.length <= 4 ? Math.max(1, beatThumbs.length) : 4
      const beatSheetBuf = buildContactSheet(beatThumbs, beatSheetCols)
      if (beatSheetBuf) {
        writeFileAtomic(join(outDir, 'beats-contact-sheet.png'), beatSheetBuf)
        beatsContactSheetRel = 'out/beats-contact-sheet.png'
      }
    }

    // Determinism check: jump away and back to midpoint, verify pixel diff === 0 (or <= 0.001)
    const midTime = sampleTimes[Math.floor(sampleTimes.length / 2)]
    const detA = decodePng((await captureAt(midTime, { checkDomText: false })).pngBuf)
    await captureAt(sampleTimes[0], { checkDomText: false })
    const detB = decodePng((await captureAt(midTime, { checkDomText: false })).pngBuf)
    const detDiff = frameDiffMetrics(detA.rgba, detB.rgba)
    const deterministic = detDiff.mean_abs_diff <= 0.001

    // Same-timecode before/after side-by-side comparison (--compare-with latest|vN)
    const compareImages = []
    if (compareWith) {
      const snapInfo = resolveSnapshotDir(ws, compareWith)
      if (snapInfo) {
        const compareDir = join(outDir, 'compare')
        mkdirSync(compareDir, { recursive: true })
        const targets = customAtSpecs.length > 0
          ? customAtSpecs.slice(0, 6).map((c) => {
            const match = beatEntries.find((b) => Math.abs(b.timeSec - c.timeSec) <= 0.08)
            return { label: c.label, timeSec: c.timeSec, afterRel: match ? match.rel : '' }
          })
          : (beatEntries.length > 0
            ? beatEntries.filter((_, i) => i % Math.max(1, Math.ceil(beatEntries.length / 6)) === 0).slice(0, 6).map((b) => ({ label: b.label, timeSec: b.timeSec, afterRel: b.rel }))
            : frameEntries.filter((_, i) => i % Math.max(1, Math.ceil(frameEntries.length / 6)) === 0).slice(0, 6).map((f) => ({ label: `F${String(f.index).padStart(2, '0')}`, timeSec: f.timeSec, afterRel: f.rel })))

        let oldServer = null
        let navigatedOld = false
        try {
          for (let i = 0; i < targets.length; i += 1) {
            const tgt = targets[i]
            let afterBuf = null
            if (tgt.afterRel && existsSync(join(ws, tgt.afterRel))) {
              afterBuf = readFileSync(join(ws, tgt.afterRel))
            } else {
              if (navigatedOld) {
                await cdp.send('Page.navigate', { url: serverInfo.url })
                navigatedOld = false
                await cdp.send('Runtime.evaluate', {
                  expression: `(async () => { const s=Date.now(); while(Date.now()-s<5000){ if(window.__STAGE__&&window.__STAGE__.seek) break; await new Promise(r=>setTimeout(r,40)); } window.__STAGE__?.pause?.(); })()`,
                  awaitPromise: true,
                })
              }
              afterBuf = (await captureAt(tgt.timeSec, { checkDomText: false })).pngBuf
            }
            let beforeBuf = null
            const cached = findMatchingSnapshotFrame(snapInfo.dir, tgt.timeSec, 0.25)
            if (cached) {
              beforeBuf = readFileSync(cached.abs)
            } else if (existsSync(join(snapInfo.dir, 'stage', 'index.html'))) {
              if (!oldServer) oldServer = await startStaticStageServer(join(snapInfo.dir, 'stage'))
              if (!navigatedOld) {
                await cdp.send('Page.navigate', { url: oldServer.url })
                navigatedOld = true
                await cdp.send('Runtime.evaluate', {
                  expression: `(async () => { const s=Date.now(); while(Date.now()-s<6000){ if(window.__STAGE__&&window.__STAGE__.seek) break; await new Promise(r=>setTimeout(r,40)); } window.__STAGE__?.pause?.(); })()`,
                  awaitPromise: true,
                })
              }
              beforeBuf = (await captureAt(tgt.timeSec, { checkDomText: false })).pngBuf
            }
            if (!beforeBuf || !afterBuf) continue
            const decB = decodePng(beforeBuf)
            const decA = decodePng(afterBuf)
            const thumbW = 320
            const thumbH = Math.max(120, Math.round((thumbW * decA.height) / Math.max(1, decA.width)) & ~1)
            const panelBuf = compositeSideBySide([
              { label: `BEFORE ${snapInfo.id.toUpperCase()} ${tgt.timeSec.toFixed(1)}S`, width: thumbW, height: thumbH, rgba: downscaleRgba(decB.rgba, decB.width, decB.height, thumbW, thumbH) },
              { label: `AFTER ${tgt.timeSec.toFixed(1)}S`, width: thumbW, height: thumbH, rgba: downscaleRgba(decA.rgba, decA.width, decA.height, thumbW, thumbH) },
            ])
            if (panelBuf) {
              const safeLbl = sanitizeBeatLabel(tgt.label)
              const cname = `cmp_${String(i + 1).padStart(2, '0')}_${safeLbl}_${tgt.timeSec.toFixed(1)}s.png`
              writeFileAtomic(join(compareDir, cname), panelBuf)
              compareImages.push({ label: tgt.label, timeSec: tgt.timeSec, snapshotId: snapInfo.id, rel: `out/compare/${cname}` })
            }
          }
        } finally {
          if (oldServer) await oldServer.close()
        }
      }
    }

    // Contact sheet + cover
    const cols = sampleTimes.length <= 4 ? sampleTimes.length : 4
    const sheetBuf = buildContactSheet(contactThumbs, cols)
    if (sheetBuf) writeFileAtomic(join(outDir, 'contact-sheet.png'), sheetBuf)
    if (coverBuf) writeFileAtomic(join(outDir, 'cover.png'), coverBuf)

    // Audio baking & objective acoustic audit
    const soundEnabled = readProjectSoundEnabled(ws)
    let audioAudit
    if (!soundEnabled) {
      audioAudit = { soundEnabled: false, present: false, skipped: true }
    } else {
      const wavPath = join(outDir, 'audio.wav')
      if (!isAudioWavFresh(ws)) {
        await extractAudioWavViaCdp(cdp, ws, 48000)
      }
      audioAudit = { soundEnabled: true, ...auditAudioWavFile(wavPath, meta.duration) }
    }

    // Zero-overhead hold settle stability audit using cached beat RGBA frames
    const unsettledHoldBeats = []
    for (const [label, holdData] of beatRgbaByLabel.entries()) {
      const m = /^S(\d{2})_(TXT|HOLD)$/.exec(label)
      if (!m) continue
      const outData = beatRgbaByLabel.get(`S${m[1]}_OUT`)
      if (!outData) continue
      const dt = Number((outData.timeSec - holdData.timeSec).toFixed(2))
      if (dt < 0.2 || dt > 1.5) continue
      if (!holdData.rgba || !outData.rgba || holdData.rgba.length !== outData.rgba.length) continue
      const diff = frameDiffMetrics(holdData.rgba, outData.rgba)
      if (diff.mean_abs_diff > 0.18) {
        unsettledHoldBeats.push({
          sceneTag: `S${m[1]}`,
          fromLabel: label,
          toLabel: `S${m[1]}_OUT`,
          fromFrame: holdData.frame,
          toFrame: outData.frame,
          dtSec: dt,
          meanAbsDiff: diff.mean_abs_diff,
        })
      }
    }

    const cognitiveBudget = auditScriptCognitiveBudget(scriptJson)
    const cognitiveAudit = {
      ...cognitiveBudget,
      multiTextAnchorFrames,
      unsettledHoldBeats,
    }

    const avgLuma = Number((frameEntries.reduce((s, f) => s + f.meanLuma, 0) / frameEntries.length).toFixed(4))
    const allBlack = frameEntries.every((f) => f.meanLuma < 0.015)
    const blankStretches = detectBlankStretches([...frameEntries, ...beatEntries])
    const ok = runtimeErrors.length === 0 && consoleErrors.length === 0 && !allBlack && deterministic

    const report = {
      ok,
      checkedAt: new Date().toISOString(),
      stage: meta,
      deterministic,
      determinismDiff: detDiff,
      avgLuma,
      allBlack,
      blankStretches,
      domTextIssues: allDomTextIssues,
      cognitiveAudit,
      audioAudit,
      runtimeErrors,
      consoleErrors,
      frames: frameEntries,
      beatFrames: beatEntries,
      contactSheetRel: 'out/contact-sheet.png',
      beatsContactSheetRel,
      compareImages,
      coverRel: 'out/cover.png',
    }
    writeFileAtomic(join(outDir, 'verify-report.json'), JSON.stringify(report, null, 2))
    return report
  } finally {
    await session.dispose()
    await serverInfo.close()
  }
}

function resolveDefaultWorkspaceDir(metaUrl) {
  try {
    const scriptParent = resolve(dirname(fileURLToPath(metaUrl)), '..')
    if (existsSync(join(scriptParent, 'stage'))) return scriptParent
  } catch { /* fallback to cwd */ }
  return process.cwd()
}

async function main() {
  const argv = process.argv.slice(2)
  let workspaceDir = resolveDefaultWorkspaceDir(import.meta.url)
  let frames = 8
  let streamFrames = argv.includes('--stream-frames')
  let beats = argv.includes('--beats')
  let compareWith = ''
  let snapshotRequested = false
  let snapshotNote = '精修前快照'
  const atSpecs = []
  let width = 0
  let height = 0
  let dpr = 1
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--workspace' || a === '--project') workspaceDir = argv[++i] || workspaceDir
    else if (a === '--frames') frames = Number(argv[++i] || 8)
    else if (a === '--width') width = Number(argv[++i] || 0)
    else if (a === '--height') height = Number(argv[++i] || 0)
    else if (a === '--dpr') dpr = Number(argv[++i] || 1)
    else if (a === '--at') atSpecs.push(argv[++i] || '')
    else if (a === '--compare-with') compareWith = argv[++i] || 'latest'
    else if (a === '--snapshot') {
      snapshotRequested = true
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) snapshotNote = argv[++i]
    }
  }
  if (snapshotRequested) {
    const snapshot = createStageSnapshot(workspaceDir, snapshotNote)
    if (!streamFrames && !beats && atSpecs.length === 0 && !compareWith) {
      process.stdout.write(`${JSON.stringify({ ok: true, snapshot })}\n`)
      process.exit(0)
    }
  }
  const report = await verifyStage({ workspaceDir, frames, streamFrames, beats, at: atSpecs, compareWith, width, height, dpr })
  if (argv.includes('--json') || !streamFrames) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    const cog = report.cognitiveAudit || {}
    const cognitiveWarningCount =
      (Array.isArray(cog.multiTextAnchorFrames) ? cog.multiTextAnchorFrames.length : 0)
      + (Array.isArray(cog.readingBudgetWarnings) ? cog.readingBudgetWarnings.length : 0)
      + (Array.isArray(cog.multiBlockQuotes) ? cog.multiBlockQuotes.length : 0)
      + (Array.isArray(cog.unsettledHoldBeats) ? cog.unsettledHoldBeats.length : 0)
      + (cog.captionOverload ? 1 : 0)
      + (cog.climaxHoldShort ? 1 : 0)
    process.stdout.write(`${JSON.stringify({
      type: 'verify_done',
      ok: report.ok,
      avgLuma: report.avgLuma,
      deterministic: report.deterministic,
      domTextIssueCount: Array.isArray(report.domTextIssues) ? report.domTextIssues.length : 0,
      cognitiveWarningCount,
      beatFrameCount: Array.isArray(report.beatFrames) ? report.beatFrames.length : 0,
      compareCount: Array.isArray(report.compareImages) ? report.compareImages.length : 0,
    })}\n`)
  }
  process.exit(report.ok ? 0 : 1)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((err) => {
    process.stderr.write(`${err?.message || err}\n`)
    process.exit(1)
  })
}
