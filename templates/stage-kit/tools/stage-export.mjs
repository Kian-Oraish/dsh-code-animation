#!/usr/bin/env node
// ============================================================================
// tools/stage-export.mjs · 灵感片场 v2.0 高清逐帧 MP4 压制导出器
// ----------------------------------------------------------------------------
// 逐帧驱动 window.__STAGE__.seek(f / fps) 抓拍 PNG 流式喂给 ffmpeg image2pipe，
// 若存在 out/audio.wav 则自动混流 AAC 音轨，输出标准 H.264/yuv420p MP4。
//
// 用法：
//   node tools/stage-export.mjs [--workspace <dir>] [--out out/final.mp4] [--fps 30] [--width 1920] [--height 1080]
// ============================================================================
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  extractAudioWavViaCdp,
  findChromeExecutable,
  isAudioWavFresh,
  launchHeadlessChrome,
  readProjectSoundEnabled,
} from './stage-verify.mjs'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glsl': 'text/plain; charset=utf-8',
}

export function resolveFfmpegBin() {
  const candidates = [
    process.env.FFMPEG_BIN || '',
    join(homedir(), '.local', 'bin', 'ffmpeg'),
    '/opt/homebrew/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    'ffmpeg',
  ].filter(Boolean)
  for (const bin of candidates) {
    try {
      const check = spawnSync(bin, ['-version'], { encoding: 'utf8', timeout: 3000 })
      if (check.status === 0) return bin
    } catch { /* next */ }
  }
  return ''
}

function startStaticStageServer(stageDir) {
  const base = resolve(stageDir)
  return new Promise((res, rej) => {
    const server = createServer((req, resp) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
        let rel = decodeURIComponent(reqUrl.pathname || '/')
        if (rel === '/' || rel === '') rel = '/index.html'
        const abs = resolve(base, rel.replace(/^\/+/, ''))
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
        resp.statusCode = 200
        resp.setHeader('Content-Type', MIME_TYPES[extname(abs).toLowerCase()] || 'application/octet-stream')
        resp.setHeader('Cache-Control', 'no-store')
        resp.end(readFileSync(abs))
      } catch (err) {
        resp.statusCode = 500
        resp.end(String(err?.message || err))
      }
    })
    server.on('error', rej)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      res({
        url: `http://127.0.0.1:${addr.port}/index.html`,
        close: () => new Promise((done) => server.close(() => done())),
      })
    })
  })
}

export async function exportStageMp4({
  workspaceDir,
  outRel = 'out/final.mp4',
  fps = 0,
  width = 0,
  height = 0,
  maxDurationSec = 0,
  soundEnabled: soundEnabledOpt = undefined,
  onProgress = null,
} = {}) {
  const ws = resolve(workspaceDir || process.cwd())
  const stageDir = join(ws, 'stage')
  if (!existsSync(join(stageDir, 'index.html'))) {
    return { ok: false, error: '找不到 stage/index.html' }
  }
  const chromeBin = findChromeExecutable()
  if (!chromeBin) {
    return { ok: false, error: '未检测到本机 Chrome/Chromium' }
  }
  const ffmpegBin = resolveFfmpegBin()
  if (!ffmpegBin) {
    return { ok: false, error: '未检测到 ffmpeg，请先安装 ffmpeg' }
  }

  const targetMp4 = resolve(ws, outRel)
  const tmpMp4 = `${targetMp4}.tmp-${process.pid}-${Date.now()}.mp4`
  mkdirSync(dirname(targetMp4), { recursive: true })
  const soundEnabled = soundEnabledOpt !== undefined ? Boolean(soundEnabledOpt) : readProjectSoundEnabled(ws)
  const audioWav = join(ws, 'out', 'audio.wav')
  let hasAudio = false

  const serverInfo = await startStaticStageServer(stageDir)
  const session = await launchHeadlessChrome(chromeBin)
  let ffmpegProc = null

  try {
    const { cdp } = session
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Page.navigate', { url: serverInfo.url })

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
          duration: Number(s.duration || 10),
          fps: Number(s.fps || 30),
          width: Number(s.width || 1920),
          height: Number(s.height || 1080),
        }
      })()`,
      awaitPromise: true,
      returnByValue: true,
    })
    const meta = metaEval?.result?.value || { ready: false }
    if (!meta.ready) return { ok: false, error: '舞台未挂载 window.__STAGE__' }

    // Same-source audio track baking: respect project soundEnabled, reuse fresh WAV, or synthesize via CDP
    if (soundEnabled) {
      if (isAudioWavFresh(ws)) {
        hasAudio = true
      } else {
        const baked = await extractAudioWavViaCdp(cdp, ws, 48000)
        if (baked.ok) {
          hasAudio = true
        } else if (baked.reason === 'no_hook' && existsSync(audioWav)) {
          try { hasAudio = statSync(audioWav).size > 44 } catch { hasAudio = false }
        }
      }
    }

    const outFps = fps > 0 ? Math.min(60, Math.max(10, Math.round(fps))) : Math.min(60, Math.max(24, Math.round(meta.fps || 30)))
    const outW = (width > 0 ? Math.round(width) : Math.round(meta.width || 1920)) & ~1
    const outH = (height > 0 ? Math.round(height) : Math.round(meta.height || 1080)) & ~1
    const effectiveDur = maxDurationSec > 0 ? Math.min(meta.duration, maxDurationSec) : meta.duration
    const totalFrames = Math.max(2, Math.round(effectiveDur * outFps))

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: outW,
      height: outH,
      deviceScaleFactor: 1,
      mobile: false,
    })

    const ffArgs = [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-framerate', String(outFps),
      '-i', 'pipe:0',
    ]
    if (hasAudio) {
      ffArgs.push('-i', audioWav, '-c:a', 'aac', '-b:a', '192k', '-shortest')
    }
    ffArgs.push(
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-preset', 'fast',
      '-movflags', '+faststart',
      '-f', 'mp4',
      tmpMp4,
    )

    let ffStderr = ''
    ffmpegProc = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] })
    ffmpegProc.stderr.on('data', (d) => { ffStderr += d.toString('utf8') })
    const ffDone = new Promise((res, rej) => {
      ffmpegProc.on('error', rej)
      ffmpegProc.on('close', (code) => {
        if (code === 0) res()
        else rej(new Error(`ffmpeg exited ${code}: ${ffStderr.slice(-400)}`))
      })
    })

    for (let f = 0; f < totalFrames; f += 1) {
      const t = f / outFps
      await cdp.send('Runtime.evaluate', {
        expression: `(async () => {
          window.__STAGE__.seek(${t});
          await new Promise(r => requestAnimationFrame(r));
          return true;
        })()`,
        awaitPromise: true,
        returnByValue: true,
      })
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: outW, height: outH, scale: 1 },
      })
      const buf = Buffer.from(shot.data, 'base64')
      const canWrite = ffmpegProc.stdin.write(buf)
      if (!canWrite) {
        await new Promise((r) => ffmpegProc.stdin.once('drain', r))
      }
      if (f === 0 || f === totalFrames - 1 || f % Math.max(1, Math.floor(totalFrames / 25)) === 0) {
        const percent = Math.round(((f + 1) / totalFrames) * 100)
        const evt = { type: 'export_progress', frame: f + 1, totalFrames, percent }
        if (typeof onProgress === 'function') onProgress(evt)
        else if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
          process.stdout.write(`${JSON.stringify(evt)}\n`)
        }
      }
    }

    ffmpegProc.stdin.end()
    await ffDone
    if (!existsSync(tmpMp4) || statSync(tmpMp4).size <= 0) {
      throw new Error('ffmpeg 输出文件为空或未生成')
    }
    renameSync(tmpMp4, targetMp4)
    const st = statSync(targetMp4)
    return {
      ok: true,
      outRel,
      outPath: targetMp4,
      bytes: st.size,
      width: outW,
      height: outH,
      fps: outFps,
      duration: Number(effectiveDur.toFixed(2)),
      totalFrames,
      hasAudio,
    }
  } catch (err) {
    try { ffmpegProc?.kill('SIGKILL') } catch { /* noop */ }
    try { if (existsSync(tmpMp4)) rmSync(tmpMp4, { force: true }) } catch { /* noop */ }
    return { ok: false, error: err?.message || String(err) }
  } finally {
    try { if (existsSync(tmpMp4)) rmSync(tmpMp4, { force: true }) } catch { /* noop */ }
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
  let outRel = 'out/final.mp4'
  let fps = 0
  let width = 0
  let height = 0
  let maxDurationSec = 0
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--workspace' || a === '--project') workspaceDir = argv[++i] || workspaceDir
    else if (a === '--out') outRel = argv[++i] || outRel
    else if (a === '--fps') fps = Number(argv[++i] || 0)
    else if (a === '--width') width = Number(argv[++i] || 0)
    else if (a === '--height') height = Number(argv[++i] || 0)
    else if (a === '--max-duration') maxDurationSec = Number(argv[++i] || 0)
  }
  const result = await exportStageMp4({ workspaceDir, outRel, fps, width, height, maxDurationSec })
  process.stdout.write(`${JSON.stringify(result)}\n`)
  process.exit(result.ok ? 0 : 1)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((err) => {
    process.stderr.write(`${err?.message || err}\n`)
    process.exit(1)
  })
}
