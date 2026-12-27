// ============================================================================
// lib/host-core.js · dsh-code-animation v2.0 灵感片场宿主运行时
// ----------------------------------------------------------------------------
// 安全边界：
//   1. Fail-closed 鉴权：全部路由强制通过 ctx.get('connection').requestRejection(req)
//   2. 进程作用域 32 字节随机令牌（x-code-animation-token），timingSafeEqual 比对
//   3. /code-animation/api/stage-preview/<ticket>/* 采用内存短期签名会话锁死在 stage/ 内
//   4. /code-animation/api/artifact 严格校验路径白名单（stage/、out/、references/、knowledge/）
// 兼容保留：
//   - GET  /code-animation/api/token
//   - GET  /code-animation/api/pack/state
//   - POST /code-animation/api/pack/import
//   - POST /code-animation/api/pack/rollback
//   - POST /code-animation/api/pack/self-test
// ============================================================================
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exportClientSnapshot, loadCurrentPack } from '../knowledge/loader.mjs'
import { importPack, rollbackPack } from '../knowledge/import-pack.mjs'
import { applyApprovedPatchesWithGuard, runSelfTest } from '../knowledge/self-test.mjs'
import {
  MAX_FAVORITE_STYLES,
  computeStyleFingerprint,
  mergeFavoriteStyleLists,
  normalizeFavoriteStyleEntry,
  parseStoryImport,
  readStoryAssets,
  saveStoryAsset,
  stylePresetById,
  upsertProjectMeta,
} from './story-engine.js'
import { generateIdeaSparks } from './idea-sparks.js'
import { generateVibeStyles } from './vibe-styles.js'
import { createSampleTelemetry } from './sample-telemetry.js'
import { attachWorkspaceWatchStream } from './host-watcher.js'
import { verifyStage } from '../templates/stage-kit/tools/stage-verify.mjs'
import { exportStageMp4 } from '../templates/stage-kit/tools/stage-export.mjs'

export const TOKEN_HEADER = 'x-code-animation-token'
const MAX_BODY_BYTES = 4 * 1024 * 1024
const MAX_ARTIFACT_BYTES = 35 * 1024 * 1024
const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TICKET_TTL_MS = 6 * 60 * 60 * 1000

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.glsl': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json; charset=utf-8',
  '.jsonl': 'application/x-ndjson; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

// Injected idempotently into served HTML stages that don't load stage-sdk.js
const STAGE_BRIDGE_SCRIPT = `<script data-dca-stage-bridge>
(function(){
  if(window.__DCA_BRIDGE_INSTALLED__) return;
  window.__DCA_BRIDGE_INSTALLED__=true;
  var lastTick=0;
  function sendTick(force){
    var s=window.__STAGE__;
    if(!s||!window.parent||window.parent===window) return;
    var now=Date.now();
    if(!force && now-lastTick<60) return;
    lastTick=now;
    var st=(typeof s.getState==='function')?s.getState():{};
    try{
      window.parent.postMessage({
        type:'dca:stage:tick',
        version:s.version||2,
        title:s.title||'',
        duration:Number(s.duration||0),
        fps:Number(s.fps||60),
        width:Number(s.width||1920),
        height:Number(s.height||1080),
        acts:Array.isArray(s.acts)?s.acts:[],
        currentTime:Number(st.currentTime||0),
        playing:Boolean(st.playing),
        rate:Number(st.rate||1),
        muted:Boolean(st.muted),
        audioUnlocked:Boolean(st.audioUnlocked),
        hasAudio:Boolean(st.hasAudio||typeof s.renderAudioWav==='function')
      },'*');
    }catch(e){}
  }
  function unlockStageAudio(){
    var s=window.__STAGE__;
    if(s&&typeof s.unlockAudio==='function'){ try{ s.unlockAudio(); }catch(e){} }
  }
  window.addEventListener('pointerdown',unlockStageAudio,{passive:true});
  window.addEventListener('keydown',unlockStageAudio,{passive:true});
  window.addEventListener('message',function(ev){
    var m=ev&&ev.data;
    var s=window.__STAGE__;
    if(!m||m.type!=='dca:stage:cmd'||!s) return;
    try{
      if(m.cmd==='seek' && typeof s.seek==='function') s.seek(Number(m.time||0));
      else if(m.cmd==='play'){ unlockStageAudio(); if(typeof s.play==='function') s.play(); }
      else if(m.cmd==='pause' && typeof s.pause==='function') s.pause();
      else if(m.cmd==='rate' && typeof s.setRate==='function') s.setRate(Number(m.rate||1));
      else if(m.cmd==='mute'){
        if(!m.muted) unlockStageAudio();
        if(typeof s.setMuted==='function') s.setMuted(Boolean(m.muted));
      }
      else if(m.cmd==='unlockAudio'){ unlockStageAudio(); }
      sendTick(true);
    }catch(e){}
  });
  setTimeout(function(){ sendTick(true); }, 120);
  setInterval(function(){ sendTick(false); }, 180);
})();
</script>`

function jsonReply(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let total = 0
    let settled = false
    req.on('data', (chunk) => {
      if (settled) return
      total += chunk.length
      if (total > maxBytes) {
        settled = true
        rejectBody(Object.assign(new Error('请求体过大'), { status: 413, code: 'BODY_TOO_LARGE' }))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) { resolveBody({}); return }
      try {
        resolveBody(JSON.parse(raw))
      } catch {
        rejectBody(Object.assign(new Error('请求体不是合法 JSON'), { status: 400, code: 'BAD_JSON' }))
      }
    })
    req.on('error', (err) => {
      if (settled) return
      settled = true
      rejectBody(err)
    })
  })
}

export function isPathWithinDirs(targetPath, allowedRoots) {
  const resolved = resolve(targetPath)
  return allowedRoots.some((root) => {
    const base = resolve(root)
    return resolved === base || resolved.startsWith(base + sep)
  })
}

const SAFE_PROJECT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/
const TRAVERSAL_SEG_RE = /(?:^|[\\/])\.\.(?:[\\/]|$)/

function sanitizeProjectRelDir(rawRel) {
  const txt = String(rawRel || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!txt) return ''
  if (txt.includes('\0') || TRAVERSAL_SEG_RE.test(txt) || isAbsolute(txt)) {
    throw Object.assign(new Error('非法的项目子目录路径'), { status: 403, code: 'PATH_FORBIDDEN' })
  }
  const parts = txt.split('/')
  if (parts.length !== 2 || parts[0] !== 'projects' || !SAFE_PROJECT_ID_RE.test(parts[1])) {
    throw Object.assign(new Error('项目隔离目录必须位于 projects/<projectId> 下'), { status: 403, code: 'PATH_FORBIDDEN' })
  }
  return `projects/${parts[1]}`
}

function resolveSafeWorkspace(rawPath) {
  const txt = String(rawPath || '').trim()
  if (!txt || txt.includes('\0') || !isAbsolute(txt)) {
    throw Object.assign(new Error('工作区路径必须是有效的绝对路径'), { status: 400, code: 'INVALID_WORKSPACE' })
  }
  if (TRAVERSAL_SEG_RE.test(txt)) {
    throw Object.assign(new Error('工作区路径包含越权目录穿越片段'), { status: 403, code: 'PATH_FORBIDDEN' })
  }
  const abs = resolve(txt)
  if (abs === '/' || /^[A-Za-z]:\\?$/.test(abs)) {
    throw Object.assign(new Error('禁止使用文件系统根目录作为项目工作区'), { status: 403, code: 'WORKSPACE_ROOT_FORBIDDEN' })
  }
  if (!existsSync(abs) || !statSync(abs).isDirectory()) {
    throw Object.assign(new Error(`工作区目录不存在: ${abs}`), { status: 404, code: 'WORKSPACE_NOT_FOUND' })
  }
  return abs
}

export function resolveSafeProjectDir(rawWorkspace, rawProjectRelDir = '', { createIfMissing = false } = {}) {
  const txt = String(rawWorkspace || '').trim()
  if (!txt || txt.includes('\0') || !isAbsolute(txt)) {
    throw Object.assign(new Error('工作区路径必须是有效的绝对路径'), { status: 400, code: 'INVALID_WORKSPACE' })
  }
  if (TRAVERSAL_SEG_RE.test(txt)) {
    throw Object.assign(new Error('工作区路径包含越权目录穿越片段'), { status: 403, code: 'PATH_FORBIDDEN' })
  }
  const relDir = sanitizeProjectRelDir(rawProjectRelDir)
  if (relDir) {
    const base = resolveSafeWorkspace(txt)
    const projectsRoot = resolve(base, 'projects')
    const target = resolve(base, relDir)
    if (!isPathWithinDirs(target, [projectsRoot]) || target === projectsRoot) {
      throw Object.assign(new Error('项目目录越界被拒绝'), { status: 403, code: 'PATH_FORBIDDEN' })
    }
    if (!existsSync(target)) {
      if (createIfMissing) {
        mkdirSync(target, { recursive: true })
      } else {
        throw Object.assign(new Error(`项目目录不存在: ${target}`), { status: 404, code: 'WORKSPACE_NOT_FOUND' })
      }
    } else if (!statSync(target).isDirectory()) {
      throw Object.assign(new Error(`项目路径不是目录: ${target}`), { status: 400, code: 'INVALID_WORKSPACE' })
    }
    return target
  }

  const abs = resolve(txt)
  if (abs === '/' || /^[A-Za-z]:\\?$/.test(abs)) {
    throw Object.assign(new Error('禁止使用文件系统根目录作为项目工作区'), { status: 403, code: 'WORKSPACE_ROOT_FORBIDDEN' })
  }
  if (existsSync(abs)) {
    if (!statSync(abs).isDirectory()) {
      throw Object.assign(new Error(`工作区路径不是目录: ${abs}`), { status: 400, code: 'INVALID_WORKSPACE' })
    }
    return abs
  }
  // Allow auto-creating `<existingWorkspaceRoot>/projects/<safeProjectId>` when createIfMissing is true
  if (createIfMissing) {
    const projName = basename(abs)
    const projectsParent = dirname(abs)
    const wsRoot = dirname(projectsParent)
    if (
      basename(projectsParent) === 'projects'
      && SAFE_PROJECT_ID_RE.test(projName)
      && wsRoot !== '/' && !/^[A-Za-z]:\\?$/.test(wsRoot)
      && existsSync(wsRoot) && statSync(wsRoot).isDirectory()
    ) {
      mkdirSync(abs, { recursive: true })
      return abs
    }
  }
  throw Object.assign(new Error(`工作区目录不存在: ${abs}`), { status: 404, code: 'WORKSPACE_NOT_FOUND' })
}

function safeReadJson(filePath) {
  if (!existsSync(filePath)) return null
  try { return JSON.parse(readFileSync(filePath, 'utf8')) } catch { return null }
}

function tryGitInitAndCommit(ws, message) {
  try {
    if (!existsSync(join(ws, '.git'))) {
      execFileSync('git', ['init'], { cwd: ws, stdio: 'ignore' })
    }
    execFileSync('git', ['add', 'stage'], { cwd: ws, stdio: 'ignore' })
    const status = execFileSync('git', ['status', '--porcelain', 'stage'], { cwd: ws, encoding: 'utf8' }).trim()
    if (status) {
      execFileSync('git', ['commit', '-m', message], { cwd: ws, stdio: 'ignore' })
    }
    return true
  } catch {
    return false
  }
}

export function createHostRuntime({
  rootDir = DEFAULT_ROOT,
  knowledgeDir = null,
  packLogPath = null,
  favoritesFilePath = null,
  sampleStatsFilePath = null,
  ctx = null,
  processToken = randomBytes(32).toString('hex'),
  verifyFn = verifyStage,
  exportFn = exportStageMp4,
} = {}) {
  const resolvedRoot = resolve(rootDir)
  const resolvedKnowledgeDir = knowledgeDir ? resolve(knowledgeDir) : join(resolvedRoot, 'knowledge')
  const resolvedPackLog = packLogPath ? resolve(packLogPath) : join(resolvedRoot, 'docs', 'PACK_LOG.md')
  const resolvedFavoritesPath = favoritesFilePath
    ? resolve(favoritesFilePath)
    : join(homedir(), '.dsh', 'code-animation', 'favorite-styles.json')
  const resolvedSampleStatsPath = sampleStatsFilePath
    ? resolve(sampleStatsFilePath)
    : join(homedir(), '.dsh', 'code-animation', 'sample-telemetry.json')
  const sampleTelemetry = createSampleTelemetry(resolvedSampleStatsPath)
  const previewTickets = new Map() // ticket -> { workspaceDir, expiresAt }
  const workspaceToTicket = new Map() // workspaceDir -> ticket
  const exportJobs = new Map() // workspaceDir -> job state
  const autoVerifyRunning = new Set()

  function syncFidelityTelemetryForWorkspace(ws) {
    try {
      const project = safeReadJson(join(ws, 'stage', 'project.json'))
      if (!project || !project.projectId || !project.sampleRef) return null
      const fidelityPath = join(ws, 'out', 'FIDELITY.md')
      if (!existsSync(fidelityPath)) return null
      const mdText = readFileSync(fidelityPath, 'utf8')
      return sampleTelemetry.recordFidelityFromMarkdown(project.projectId, project.sampleRef, mdText)
    } catch {
      return null
    }
  }

  function readFavoritesFile() {
    if (!existsSync(resolvedFavoritesPath)) return []
    try {
      const parsed = JSON.parse(readFileSync(resolvedFavoritesPath, 'utf8'))
      const rawList = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : [])
      return mergeFavoriteStyleLists(rawList, [], MAX_FAVORITE_STYLES)
    } catch {
      return []
    }
  }

  function writeFavoritesFile(items) {
    const normalized = mergeFavoriteStyleLists(Array.isArray(items) ? items : [], [], MAX_FAVORITE_STYLES)
    mkdirSync(dirname(resolvedFavoritesPath), { recursive: true })
    const tmp = `${resolvedFavoritesPath}.tmp-${process.pid}-${Date.now()}`
    writeFileSync(tmp, JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), items: normalized }, null, 2) + '\n', 'utf8')
    renameSync(tmp, resolvedFavoritesPath)
    return normalized
  }

  function tokenMatches(candidate) {
    if (typeof candidate !== 'string' || candidate.length === 0) return false
    const a = Buffer.from(candidate, 'utf8')
    const b = Buffer.from(processToken, 'utf8')
    return a.length === b.length && timingSafeEqual(a, b)
  }

  function isAdmittedPeer(peer) {
    return peer !== undefined && peer !== null && typeof peer === 'object'
      && peer.principal !== undefined && peer.principal !== null
      && !(peer.signal !== undefined && peer.signal !== null && peer.signal.aborted === true)
  }

  function authorizeRoute(req, res, { skipToken = false } = {}, peer = undefined) {
    let rejection
    if (isAdmittedPeer(peer)) {
      // DSH 0.3.0+ webServer 已通过 auth: 'required' 完成来源与凭据校验并透传 live PeerScope
      rejection = undefined
    } else {
      const connection = ctx && typeof ctx.get === 'function' ? ctx.get('connection') : undefined
      const hasAdmit = Boolean(connection && typeof connection.admit === 'function')
      const hasRejection = Boolean(connection && typeof connection.requestRejection === 'function')
      if (!hasAdmit && !hasRejection) {
        jsonReply(res, 503, { ok: false, code: 'AUTH_SERVICE_MISSING', error: '鉴权服务不可用，请重启 DSH 后重试' })
        return false
      }
      try {
        if (hasAdmit) {
          const admission = connection.admit(req)
          if (admission && typeof admission === 'object') {
            if (typeof admission.rejection === 'number') {
              rejection = admission.rejection
            } else if (admission.rejection && typeof admission.rejection === 'object' && typeof admission.rejection.status === 'number') {
              rejection = admission.rejection.status
            } else if (admission.peer !== undefined) {
              rejection = undefined
            } else {
              rejection = 403
            }
          } else {
            rejection = 403
          }
        } else {
          rejection = connection.requestRejection(req)
        }
      } catch {
        jsonReply(res, 403, { ok: false, code: 'REQUEST_REJECTED', error: '请求校验失败' })
        return false
      }
    }
    if (rejection !== undefined) {
      res.statusCode = rejection
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store')
      res.end(rejection === 401 ? 'dsh web authentication required.\n' : 'forbidden\n')
      return false
    }
    if (skipToken) return true
    if (!tokenMatches(req.headers[TOKEN_HEADER])) {
      jsonReply(res, 403, { ok: false, code: 'TOKEN_REQUIRED', error: '缺少或无效的进程令牌' })
      return false
    }
    return true
  }

  function requireJsonPost(req, res) {
    if (req.method !== 'POST') {
      jsonReply(res, 405, { ok: false, error: '仅支持 POST' })
      return false
    }
    const ct = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (ct !== 'application/json') {
      jsonReply(res, 415, { ok: false, error: 'Content-Type 必须为 application/json' })
      return false
    }
    return true
  }

  function getOrIssuePreviewTicket(ws) {
    const existing = workspaceToTicket.get(ws)
    if (existing) {
      const info = previewTickets.get(existing)
      if (info && info.expiresAt > Date.now()) {
        info.expiresAt = Date.now() + TICKET_TTL_MS
        return existing
      }
    }
    const hash = createHash('sha256').update(`${processToken}:${ws}`).digest('hex').slice(0, 24)
    previewTickets.set(hash, { workspaceDir: ws, expiresAt: Date.now() + TICKET_TTL_MS })
    workspaceToTicket.set(ws, hash)
    return hash
  }

  function buildStageEntryUrl(ws, cacheBust = 0) {
    const ticket = getOrIssuePreviewTicket(ws)
    const v = cacheBust || Date.now()
    return `/code-animation/api/stage-preview/${ticket}/index.html?v=${v}`
  }

  function listVersions(ws) {
    const dir = join(ws, '.dca-versions')
    if (!existsSync(dir)) return []
    const rows = []
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue
      const meta = safeReadJson(join(dir, ent.name, 'meta.json')) || {}
      rows.push({
        id: ent.name,
        label: meta.label || ent.name,
        createdAt: meta.createdAt || '',
        note: meta.note || '',
      })
    }
    rows.sort((a, b) => String(b.id).localeCompare(String(a.id), undefined, { numeric: true }))
    return rows
  }

  function createSnapshot(ws, note = '自动保存快照') {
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
    writeFileSync(join(dst, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8')
    return meta
  }

  function restoreSnapshot(ws, versionId) {
    const cleanId = String(versionId || '').trim()
    if (!/^v\d+$/.test(cleanId)) {
      throw Object.assign(new Error('无效的版本编号'), { status: 400, code: 'INVALID_VERSION' })
    }
    const src = join(ws, '.dca-versions', cleanId, 'stage')
    if (!existsSync(src)) {
      throw Object.assign(new Error(`找不到版本快照: ${cleanId}`), { status: 404, code: 'VERSION_NOT_FOUND' })
    }
    const stageDir = join(ws, 'stage')
    rmSync(stageDir, { recursive: true, force: true })
    mkdirSync(stageDir, { recursive: true })
    cpSync(src, stageDir, { recursive: true })
    return { restoredVersion: cleanId }
  }

  function collectFrames(ws) {
    const framesDir = join(ws, 'out', 'frames')
    if (!existsSync(framesDir)) return []
    const manifest = safeReadJson(join(framesDir, 'frames-manifest.json'))
    const byRel = new Map((Array.isArray(manifest?.frames) ? manifest.frames : []).map((f) => [f.rel, f]))
    const files = readdirSync(framesDir)
      .filter((f) => /^frame_\d+\.png$/i.test(f))
      .sort()
    const total = Math.max(Number(manifest?.total || 0), files.length)
    const script = safeReadJson(join(ws, 'stage', 'SCRIPT.json'))
    const estDur = Number(manifest?.duration || script?.totalDuration || 12)
    return files.map((f) => {
      const rel = `out/frames/${f}`
      const m = f.match(/^frame_(\d+)\.png$/i)
      const idx = m ? Number(m[1]) : 1
      const meta = byRel.get(rel)
      const st = statSync(join(framesDir, f))
      const u = total > 1 ? (idx - 1) / (total - 1) : 0.5
      return {
        index: idx,
        total,
        timeSec: typeof meta?.timeSec === 'number' ? meta.timeSec : Number(((0.02 + u * 0.96) * estDur).toFixed(2)),
        rel,
        meanLuma: typeof meta?.meanLuma === 'number' ? meta.meanLuma : null,
        mtime: st.mtimeMs,
      }
    })
  }

  function safeMtimeMs(filePath) {
    try { return existsSync(filePath) ? statSync(filePath).mtimeMs : 0 } catch { return 0 }
  }

  function buildListedProjectSummary(dirPath, relDir, fallbackId, wsRoot) {
    const stageDir = join(dirPath, 'stage')
    const outDir = join(dirPath, 'out')
    const meta = safeReadJson(join(stageDir, 'project.json')) || {}
    const { outline, script } = readStoryAssets(dirPath)
    const indexHtml = join(stageDir, 'index.html')
    const stageReady = existsSync(indexHtml)
    const stageMtime = stageReady ? safeMtimeMs(indexHtml) : 0
    const finalMp4 = join(outDir, 'final.mp4')
    const finalVideo = existsSync(finalMp4)
      ? { rel: 'out/final.mp4', bytes: statSync(finalMp4).size, mtime: safeMtimeMs(finalMp4) }
      : null
    const candidates = [script?.title, outline?.title, meta.title]
    let title = ''
    for (const c of candidates) {
      if (typeof c === 'string' && c.trim() && c.trim() !== '未命名灵感短片') {
        title = c.trim()
        break
      }
    }
    if (!title) title = (typeof meta.title === 'string' && meta.title.trim()) || script?.title || outline?.title || '未命名灵感短片'

    const parsedMetaTs = Date.parse(meta.updatedAt || '')
    const updatedAt = Math.max(
      Number.isFinite(parsedMetaTs) ? parsedMetaTs : 0,
      stageMtime,
      finalVideo ? finalVideo.mtime : 0,
      safeMtimeMs(join(stageDir, 'SCRIPT.json')),
      safeMtimeMs(join(stageDir, 'OUTLINE.json')),
      safeMtimeMs(join(stageDir, 'project.json')),
    ) || Date.now()

    return {
      projectId: String(meta.projectId || fallbackId || '').trim(),
      projectRelDir: relDir,
      projectDir: dirPath,
      workspacePath: wsRoot,
      sessionId: String(meta.sessionId || '').trim(),
      title,
      entryMode: meta.entryMode || 'idea',
      advanceMode: meta.advanceMode || 'step_by_step',
      rawInput: typeof meta.rawInput === 'string' ? meta.rawInput : '',
      importedFileName: typeof meta.importedFileName === 'string' ? meta.importedFileName : '',
      styleId: meta.styleId || script?.styleId || 'apple_spatial',
      styleSnapshot: meta.styleSnapshot || null,
      aspectRatio: meta.aspectRatio || '16:9',
      fps: Number(meta.fps) === 30 ? 30 : 60,
      modelSelection: meta.modelSelection || null,
      outline,
      script,
      stageReady,
      stageMtime,
      entryUrl: stageReady ? buildStageEntryUrl(dirPath, Math.round(stageMtime)) : '',
      frames: collectFrames(dirPath),
      finalVideo,
      updatedAt,
    }
  }

  function buildProjectState(ws) {
    const stageDir = join(ws, 'stage')
    const outDir = join(ws, 'out')
    const project = safeReadJson(join(stageDir, 'project.json'))
    syncFidelityTelemetryForWorkspace(ws)
    const { outline, script } = readStoryAssets(ws)
    const indexHtml = join(stageDir, 'index.html')
    const stageReady = existsSync(indexHtml)
    const stageMtime = stageReady ? statSync(indexHtml).mtimeMs : 0
    const finalMp4 = join(outDir, 'final.mp4')
    const finalVideo = existsSync(finalMp4)
      ? { rel: 'out/final.mp4', bytes: statSync(finalMp4).size, mtime: statSync(finalMp4).mtimeMs }
      : null
    const audioReady = existsSync(join(outDir, 'audio.wav'))
    const contactSheet = join(outDir, 'contact-sheet.png')
    const beatsContactSheet = join(outDir, 'beats-contact-sheet.png')
    const cover = join(outDir, 'cover.png')
    return {
      ok: true,
      workspace: ws,
      project,
      outline,
      script,
      stageReady,
      stageMtime,
      entryUrl: stageReady ? buildStageEntryUrl(ws, Math.round(stageMtime)) : '',
      frames: collectFrames(ws),
      contactSheetRel: existsSync(contactSheet) ? 'out/contact-sheet.png' : '',
      beatsContactSheetRel: existsSync(beatsContactSheet) ? 'out/beats-contact-sheet.png' : '',
      coverRel: existsSync(cover) ? 'out/cover.png' : '',
      verifyReport: safeReadJson(join(outDir, 'verify-report.json')),
      finalVideo,
      audioReady,
      versions: listVersions(ws),
      exportJob: exportJobs.get(ws) || null,
    }
  }

  function buildPackState() {
    const pack = loadCurrentPack({ pluginRoot: resolvedRoot, knowledgeDir: resolvedKnowledgeDir })
    const snapshot = exportClientSnapshot(pack)
    const packsDir = join(resolvedKnowledgeDir, 'packs')
    const versions = existsSync(packsDir)
      ? readdirSync(packsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
      : []
    const historyPath = join(resolvedKnowledgeDir, 'selftest-history.json')
    const history = existsSync(historyPath) ? JSON.parse(readFileSync(historyPath, 'utf8')) : []
    const lastSelfTest = Array.isArray(history) && history.length > 0 ? history[history.length - 1] : null
    const logTail = existsSync(resolvedPackLog)
      ? readFileSync(resolvedPackLog, 'utf8').split('\n').slice(-24).join('\n')
      : ''
    return {
      ok: true,
      loaded: pack.loaded,
      hint: pack.hint,
      packVersion: pack.loaded ? pack.packVersion : '',
      installedVersions: versions,
      snapshot,
      lastSelfTest,
      logTail,
      patches: (pack.patches || []).map((p) => ({
        id: p.id,
        status: p.status,
        target_file: p.target_file,
        type: p.type,
      })),
    }
  }

  function resolveAspectDims(aspectRatio) {
    if (aspectRatio === '9:16') return { width: 1080, height: 1920 }
    if (aspectRatio === '1:1') return { width: 1080, height: 1080 }
    return { width: 1920, height: 1080 }
  }

  function createRoutes() {
    return [
      // ---- 鉴权令牌 ----
      {
        kind: 'exact',
        path: '/code-animation/api/token',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, { skipToken: true }, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          let hostOrigin = ''
          try { hostOrigin = ctx?.get?.('webServer')?.getOrigin?.() || '' } catch { /* noop */ }
          jsonReply(res, 200, { ok: true, token: processToken, hostOrigin })
        },
      },

      // ---- 拆片能力包（100% 兼容 dsh-code-film-study） ----
      {
        kind: 'exact',
        path: '/code-animation/api/pack/state',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try { jsonReply(res, 200, buildPackState()) } catch (err) { jsonReply(res, 500, { ok: false, error: err.message }) }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/pack/import',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const rawSrc = String(body.sourcePath || 'knowledge/sample-pack-v0.1.0').trim()
            if (!rawSrc || rawSrc.includes('\0')) {
              jsonReply(res, 400, { ok: false, error: '缺少合法的能力包路径 sourcePath' })
              return
            }
            const resolvedSrc = isAbsolute(rawSrc) ? resolve(rawSrc) : resolve(resolvedRoot, rawSrc)
            const out = importPack(resolvedSrc, {
              pluginRoot: resolvedRoot,
              knowledgeDir: resolvedKnowledgeDir,
              packLogPath: resolvedPackLog,
            })
            jsonReply(res, out.ok ? 200 : 400, { ...out, state: buildPackState() })
          } catch (err) {
            jsonReply(res, err.status || 500, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/pack/rollback',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const out = rollbackPack(String(body.targetVersion || ''), {
              pluginRoot: resolvedRoot,
              knowledgeDir: resolvedKnowledgeDir,
              packLogPath: resolvedPackLog,
            })
            jsonReply(res, out.ok ? 200 : 400, { ...out, state: buildPackState() })
          } catch (err) {
            jsonReply(res, err.status || 500, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/pack/self-test',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const testRes = runSelfTest({
              pluginRoot: resolvedRoot,
              knowledgeDir: resolvedKnowledgeDir,
              packLogPath: resolvedPackLog,
            })
            let patchRes = null
            if (body.applyApprovedPatches === true && testRes.ok) {
              patchRes = applyApprovedPatchesWithGuard({
                pluginRoot: resolvedRoot,
                knowledgeDir: resolvedKnowledgeDir,
                packLogPath: resolvedPackLog,
                useGit: false,
              })
            }
            jsonReply(res, testRes.ok ? 200 : 400, { ...testRes, patchGuard: patchRes, state: buildPackState() })
          } catch (err) {
            jsonReply(res, err.status || 500, { ok: false, error: err.message })
          }
        },
      },

      // ---- v2.0 灵感片场核心路由 ----
      {
        kind: 'exact',
        path: '/code-animation/api/project/bootstrap',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '', { createIfMissing: true })
            const kitDir = join(resolvedRoot, 'templates', 'stage-kit')
            const installedFiles = []

            for (const d of ['stage', 'out/frames', 'references', 'tools/lib', '.dca-versions']) {
              mkdirSync(join(ws, d), { recursive: true })
            }

            const copyPairs = [
              ['stage/stage-sdk.js', 'stage/stage-sdk.js'],
              ['tools/lib/png.mjs', 'tools/lib/png.mjs'],
              ['tools/stage-verify.mjs', 'tools/stage-verify.mjs'],
              ['tools/stage-export.mjs', 'tools/stage-export.mjs'],
            ]
            if (body.installSampleStage === true) {
              copyPairs.push(['stage/index.html', 'stage/index.html'])
            }
            for (const [srcRel, dstRel] of copyPairs) {
              const srcAbs = join(kitDir, srcRel)
              const dstAbs = join(ws, dstRel)
              if (!existsSync(srcAbs)) continue
              if (body.overwriteKit !== false || !existsSync(dstAbs)) {
                cpSync(srcAbs, dstAbs)
                installedFiles.push(dstRel)
              }
            }

            const aspectRatio = ['16:9', '9:16', '1:1'].includes(body.aspectRatio) ? body.aspectRatio : '16:9'
            const dims = resolveAspectDims(aspectRatio)
            const rawStyleId = typeof body.styleId === 'string' && body.styleId.trim() ? body.styleId.trim() : ''
            const style = stylePresetById(rawStyleId)
            const persistedStyleId = (body.styleSnapshot && typeof body.styleSnapshot === 'object' && body.styleSnapshot.id)
              ? String(body.styleSnapshot.id).trim()
              : (rawStyleId || style.id)
            const fps = Number(body.fps) === 30 ? 30 : 60
            const inferredId = basename(dirname(ws)) === 'projects' ? basename(ws) : ''
            const inferredRel = inferredId ? `projects/${inferredId}` : ''
            const projectMeta = upsertProjectMeta(ws, {
              projectId: body.projectId || inferredId,
              projectRelDir: body.projectRelDir || inferredRel,
              sessionId: body.sessionId,
              title: body.title,
              entryMode: body.entryMode,
              advanceMode: body.advanceMode,
              rawInput: body.rawInput,
              importedFileName: body.importedFileName,
              styleId: persistedStyleId,
              styleSnapshot: body.styleSnapshot !== undefined ? body.styleSnapshot : null,
              aspectRatio,
              width: dims.width,
              height: dims.height,
              fps,
              durationMode: body.durationMode === 'fixed' ? 'fixed' : 'natural',
              targetDuration: Number(body.targetDuration || 0) || 0,
              soundEnabled: body.soundEnabled !== false,
              ragEnabled: body.ragEnabled !== false,
              modelSelection: body.modelSelection || null,
              fieldSources: body.fieldSources,
              sampleRef: body.sampleRef,
              risks: body.risks,
              feasibilityNote: body.feasibilityNote,
            })
            if (projectMeta && projectMeta.projectId && projectMeta.sampleRef) {
              sampleTelemetry.recordAdoption(projectMeta.projectId, projectMeta.sampleRef)
            }
            installedFiles.push('stage/project.json')

            if (typeof body.recoveredStageHtml === 'string' && body.recoveredStageHtml.trim().length > 0) {
              const stageIndex = join(ws, 'stage', 'index.html')
              if (!existsSync(stageIndex)) {
                writeFileSync(stageIndex, body.recoveredStageHtml, 'utf8')
                installedFiles.push('stage/index.html')
              }
            }

            if (body.initGit !== false && basename(dirname(ws)) !== 'projects') {
              tryGitInitAndCommit(ws, 'chore(stage): bootstrap inspiration studio v2.0')
            }

            const state = buildProjectState(ws)
            jsonReply(res, 200, { ok: true, project: projectMeta, projectDir: ws, installedFiles, entryUrl: state.entryUrl, state })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/meta',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '', { createIfMissing: body.createIfMissing === true })
            const inferredId = basename(dirname(ws)) === 'projects' ? basename(ws) : ''
            const project = upsertProjectMeta(ws, {
              ...body,
              projectId: body.projectId || inferredId,
              projectRelDir: body.projectRelDir || (inferredId ? `projects/${inferredId}` : ''),
            })
            if (project && project.projectId && project.sampleRef) {
              sampleTelemetry.recordAdoption(project.projectId, project.sampleRef)
            }
            jsonReply(res, 200, { ok: true, project, projectDir: ws })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/list',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1')
            const wsRoot = resolveSafeWorkspace(urlObj.searchParams.get('workspace'))
            const projectsDir = join(wsRoot, 'projects')
            const projects = []
            if (existsSync(projectsDir) && statSync(projectsDir).isDirectory()) {
              for (const ent of readdirSync(projectsDir, { withFileTypes: true })) {
                if (!ent.isDirectory() || !SAFE_PROJECT_ID_RE.test(ent.name)) continue
                const dirPath = join(projectsDir, ent.name)
                if (!existsSync(join(dirPath, 'stage')) || !statSync(join(dirPath, 'stage')).isDirectory()) continue
                projects.push(buildListedProjectSummary(dirPath, `projects/${ent.name}`, ent.name, wsRoot))
              }
              projects.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
            }

            const rootStageDir = join(wsRoot, 'stage')
            const hasRootArtifacts = existsSync(join(rootStageDir, 'OUTLINE.json'))
              || existsSync(join(rootStageDir, 'SCRIPT.json'))
              || existsSync(join(rootStageDir, 'index.html'))
            const rootMeta = hasRootArtifacts ? safeReadJson(join(rootStageDir, 'project.json')) : null
            const legacyRoot = hasRootArtifacts
              ? buildListedProjectSummary(wsRoot, '', String(rootMeta?.projectId || ''), wsRoot)
              : null

            jsonReply(res, 200, { ok: true, workspace: wsRoot, projects, legacyRoot })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/state',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1')
            const ws = resolveSafeProjectDir(urlObj.searchParams.get('workspace'), urlObj.searchParams.get('projectRelDir') || '')
            jsonReply(res, 200, buildProjectState(ws))
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/watch',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1')
            const ws = resolveSafeProjectDir(urlObj.searchParams.get('workspace'), urlObj.searchParams.get('projectRelDir') || '')
            const autoVerify = urlObj.searchParams.get('autoVerify') === '1'
            attachWorkspaceWatchStream({
              req,
              res,
              workspaceDir: ws,
              buildStageEntryUrl,
              onAutoVerify: autoVerify
                ? (targetWs) => {
                  if (autoVerifyRunning.has(targetWs)) return
                  autoVerifyRunning.add(targetWs)
                  Promise.resolve()
                    .then(() => verifyFn({ workspaceDir: targetWs, frames: 8, streamFrames: true }))
                    .catch(() => {})
                    .finally(() => { autoVerifyRunning.delete(targetWs) })
                }
                : null,
            })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/story/sparks',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            let packSnapshot = null
            try {
              const pack = loadCurrentPack(resolvedKnowledgeDir)
              if (pack) packSnapshot = exportClientSnapshot(pack)
            } catch { /* optional pack */ }
            const t0 = Date.now()
            const result = await generateIdeaSparks({
              ctx,
              packSnapshot,
              category: body.category || 'random',
              seedText: body.seedText || '',
              provider: body.provider || '',
              model: body.model || '',
              excludeTitles: Array.isArray(body.excludeTitles) ? body.excludeTitles : [],
              excludeMotifIds: Array.isArray(body.excludeMotifIds) ? body.excludeMotifIds : [],
              excludeMechanismIds: Array.isArray(body.excludeMechanismIds) ? body.excludeMechanismIds : [],
              excludeHeroes: Array.isArray(body.excludeHeroes) ? body.excludeHeroes : [],
              weightModifiers: sampleTelemetry.getWeightModifiers(),
            })
            sampleTelemetry.recordRoll('sparks', { source: result.source, latencyMs: Date.now() - t0 })
            jsonReply(res, 200, result)
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/story/vibe-styles',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            let packSnapshot = null
            try {
              const pack = loadCurrentPack({ pluginRoot: resolvedRoot, knowledgeDir: resolvedKnowledgeDir })
              if (pack) packSnapshot = exportClientSnapshot(pack)
            } catch { /* optional pack */ }
            const t0 = Date.now()
            const result = await generateVibeStyles({
              ctx,
              packSnapshot,
              category: body.category || 'all',
              seedText: body.seedText || '',
              matchIdea: body.matchIdea === true,
              provider: body.provider || '',
              model: body.model || '',
              excludeIds: Array.isArray(body.excludeIds) ? body.excludeIds : [],
              excludeTitles: Array.isArray(body.excludeTitles) ? body.excludeTitles : [],
            })
            sampleTelemetry.recordRoll('vibeStyles', { source: result.source, latencyMs: Date.now() - t0 })
            jsonReply(res, 200, result)
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/story/sample-stats',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            jsonReply(res, 200, { ok: true, stats: sampleTelemetry.getStatsSummary() })
          } catch (err) {
            jsonReply(res, 500, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/style-favorites',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method === 'GET') {
            try {
              jsonReply(res, 200, { ok: true, items: readFavoritesFile() })
            } catch (err) {
              jsonReply(res, 500, { ok: false, error: err.message })
            }
            return
          }
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const action = String(body.action || '').trim()
            const current = readFavoritesFile()
            if (action === 'upsert') {
              const incoming = normalizeFavoriteStyleEntry(body.entry || body.style || body.snapshot)
              if (!incoming) {
                jsonReply(res, 400, { ok: false, error: '缺少合法的画风数据' })
                return
              }
              const next = writeFavoritesFile(mergeFavoriteStyleLists([incoming], current, MAX_FAVORITE_STYLES))
              jsonReply(res, 200, { ok: true, items: next })
              return
            }
            if (action === 'remove') {
              const targetFavId = String(body.favId || '').trim()
              const targetFp = String(body.fingerprint || '').trim()
              if (!targetFavId && !targetFp) {
                jsonReply(res, 400, { ok: false, error: '缺少 favId 或 fingerprint' })
                return
              }
              const filtered = current.filter((it) => {
                if (targetFavId && it.favId === targetFavId) return false
                if (targetFp && it.fingerprint === targetFp) return false
                return true
              })
              const next = writeFavoritesFile(filtered)
              jsonReply(res, 200, { ok: true, items: next })
              return
            }
            if (action === 'rename') {
              const targetFavId = String(body.favId || '').trim()
              const targetFp = String(body.fingerprint || '').trim()
              const nextTitle = String(body.title || '').trim().slice(0, 32)
              if ((!targetFavId && !targetFp) || !nextTitle) {
                jsonReply(res, 400, { ok: false, error: '重命名需要有效的 favId 与非空标题' })
                return
              }
              let matched = false
              const renamed = current.map((it) => {
                const hit = (targetFavId && it.favId === targetFavId) || (!targetFavId && targetFp && it.fingerprint === targetFp)
                if (!hit) return it
                matched = true
                const nextSnap = Object.assign({}, it.snapshot, { title: nextTitle })
                return Object.assign({}, it, {
                  fingerprint: computeStyleFingerprint(nextSnap),
                  customNamed: true,
                  lastUsedAt: Date.now(),
                  snapshot: nextSnap,
                })
              })
              if (!matched) {
                jsonReply(res, 404, { ok: false, error: '未找到要重命名的收藏画风' })
                return
              }
              const next = writeFavoritesFile(renamed)
              jsonReply(res, 200, { ok: true, items: next })
              return
            }
            if (action === 'touch') {
              const targetFavId = String(body.favId || '').trim()
              const targetFp = String(body.fingerprint || '').trim()
              const now = Date.now()
              const touched = current.map((it) => {
                const hit = (targetFavId && it.favId === targetFavId) || (targetFp && it.fingerprint === targetFp)
                return hit ? Object.assign({}, it, { lastUsedAt: now }) : it
              })
              const next = writeFavoritesFile(touched)
              jsonReply(res, 200, { ok: true, items: next })
              return
            }
            if (action === 'sync') {
              const incomingList = Array.isArray(body.items) ? body.items : []
              const next = writeFavoritesFile(mergeFavoriteStyleLists(current, incomingList, MAX_FAVORITE_STYLES))
              jsonReply(res, 200, { ok: true, items: next })
              return
            }
            jsonReply(res, 400, { ok: false, error: `不支持的操作类型: ${action}` })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/story/parse-import',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const parsed = parseStoryImport({
              text: body.text || '',
              fileName: body.fileName || '',
              targetKind: body.targetKind || 'auto',
              styleId: body.styleId || 'apple_spatial',
            })
            if (!parsed.ok) {
              jsonReply(res, 400, parsed)
              return
            }
            let state = null
            if (body.save === true && body.workspace) {
              const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '', { createIfMissing: true })
              const saved = saveStoryAsset(ws, parsed.kind, parsed.data, {
                styleId: body.styleId,
                styleSnapshot: body.styleSnapshot || null,
                syncProjectMeta: true,
              })
              if (body.projectId || body.sessionId || body.projectRelDir || body.styleSnapshot) {
                upsertProjectMeta(ws, {
                  projectId: body.projectId,
                  projectRelDir: body.projectRelDir,
                  sessionId: body.sessionId,
                  title: saved.data?.title,
                  styleSnapshot: body.styleSnapshot !== undefined ? body.styleSnapshot : undefined,
                })
              }
              state = buildProjectState(ws)
            }
            jsonReply(res, 200, { ...parsed, state })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/story/save',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '', { createIfMissing: true })
            const kind = body.kind === 'script' ? 'script' : (body.kind === 'outline' ? 'outline' : '')
            if (!kind) {
              jsonReply(res, 400, { ok: false, error: 'kind 必须为 outline 或 script' })
              return
            }
            const saved = saveStoryAsset(ws, kind, body.data, {
              styleId: body.styleId,
              styleSnapshot: body.styleSnapshot || null,
              syncProjectMeta: true,
            })
            if (body.projectId || body.sessionId || body.projectRelDir || body.styleSnapshot) {
              upsertProjectMeta(ws, {
                projectId: body.projectId,
                projectRelDir: body.projectRelDir,
                sessionId: body.sessionId,
                title: saved.data?.title,
                styleSnapshot: body.styleSnapshot !== undefined ? body.styleSnapshot : undefined,
              })
            }
            const mtime = statSync(saved.filePath).mtimeMs
            jsonReply(res, 200, {
              ok: true,
              kind: saved.kind,
              data: saved.data,
              mtime,
              state: buildProjectState(ws),
            })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/snapshot',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '')
            const snapshot = createSnapshot(ws, body.note || '手动保存快照')
            jsonReply(res, 200, { ok: true, snapshot, versions: listVersions(ws), state: buildProjectState(ws) })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/restore',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '')
            const out = restoreSnapshot(ws, body.versionId)
            jsonReply(res, 200, { ok: true, ...out, state: buildProjectState(ws) })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/verify',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '')
            const report = await verifyFn({
              workspaceDir: ws,
              frames: Number(body.frames || 8),
              streamFrames: body.streamFrames !== false,
              width: Number(body.width || 0),
              height: Number(body.height || 0),
            })
            syncFidelityTelemetryForWorkspace(ws)
            jsonReply(res, 200, { ok: Boolean(report?.ok), report, state: buildProjectState(ws) })
          } catch (err) {
            jsonReply(res, err.status || 500, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/export',
        auth: 'required',
        handler: async (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (!requireJsonPost(req, res)) return
          try {
            const body = await readJsonBody(req)
            const ws = resolveSafeProjectDir(body.workspace, body.projectRelDir || '')
            const existing = exportJobs.get(ws)
            if (existing && existing.status === 'running') {
              jsonReply(res, 200, { ok: true, job: existing, alreadyRunning: true })
              return
            }
            const jobId = `exp-${Date.now()}-${randomBytes(3).toString('hex')}`
            const job = {
              jobId,
              status: 'running',
              percent: 0,
              frame: 0,
              totalFrames: 0,
              outRel: body.outRel || 'out/final.mp4',
              error: '',
              startedAt: new Date().toISOString(),
            }
            exportJobs.set(ws, job)

            // Run async in background so HTTP responds immediately
            Promise.resolve()
              .then(() => exportFn({
                workspaceDir: ws,
                outRel: job.outRel,
                fps: Number(body.fps || 0),
                width: Number(body.width || 0),
                height: Number(body.height || 0),
                maxDurationSec: Number(body.maxDurationSec || 0),
                onProgress: (ev) => {
                  job.frame = ev.frame || 0
                  job.totalFrames = ev.totalFrames || 0
                  job.percent = Math.min(99, ev.percent || 0)
                },
              }))
              .then((out) => {
                if (out && out.ok) {
                  job.status = 'done'
                  job.percent = 100
                  job.bytes = out.bytes || 0
                  job.outRel = out.outRel || job.outRel
                  job.duration = out.duration || 0
                  job.finishedAt = new Date().toISOString()
                } else {
                  job.status = 'error'
                  job.error = out?.error || '导出失败'
                  job.finishedAt = new Date().toISOString()
                }
                syncFidelityTelemetryForWorkspace(ws)
              })
              .catch((err) => {
                job.status = 'error'
                job.error = err?.message || String(err)
                job.finishedAt = new Date().toISOString()
              })

            jsonReply(res, 202, { ok: true, job })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
      {
        kind: 'exact',
        path: '/code-animation/api/project/export-status',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1')
            const ws = resolveSafeProjectDir(urlObj.searchParams.get('workspace'), urlObj.searchParams.get('projectRelDir') || '')
            const job = exportJobs.get(ws) || null
            const finalMp4 = join(ws, 'out', 'final.mp4')
            const finalVideo = existsSync(finalMp4)
              ? { rel: 'out/final.mp4', bytes: statSync(finalMp4).size, mtime: statSync(finalMp4).mtimeMs }
              : null
            jsonReply(res, 200, { ok: true, job, finalVideo })
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },

      // ---- 安全实时舞台伺服（prefix，无末尾斜杠） ----
      {
        kind: 'prefix',
        path: '/code-animation/api/stage-preview',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, { skipToken: true }, peer)) return
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            jsonReply(res, 405, { ok: false, error: '仅支持 GET' })
            return
          }
          try {
            const rawReqUrl = String(req.url || '/')
            const rawPathname = rawReqUrl.split('?')[0].split('#')[0]
            if (/(?:^|\/)\.\.(?:\/|$)|%2e%2e/i.test(rawPathname)) {
              jsonReply(res, 403, { ok: false, code: 'PATH_FORBIDDEN', error: '越权路径被拒绝' })
              return
            }
            const urlObj = new URL(rawReqUrl, 'http://127.0.0.1')
            const rawPath = urlObj.pathname || ''
            const prefix = '/code-animation/api/stage-preview/'
            if (!rawPath.startsWith(prefix)) {
              jsonReply(res, 404, { ok: false, error: 'Not found' })
              return
            }
            const rest = rawPath.slice(prefix.length)
            const slashIdx = rest.indexOf('/')
            const ticket = slashIdx >= 0 ? rest.slice(0, slashIdx) : rest
            const rawSub = slashIdx >= 0 ? rest.slice(slashIdx + 1) : 'index.html'

            const ticketInfo = previewTickets.get(ticket)
            if (!ticketInfo || ticketInfo.expiresAt <= Date.now()) {
              jsonReply(res, 403, { ok: false, code: 'PREVIEW_TICKET_INVALID', error: '预览凭证已失效' })
              return
            }

            const decodedSub = decodeURIComponent(rawSub || 'index.html')
            if (decodedSub.includes('\0') || isAbsolute(decodedSub) || /(?:^|\/)\.\.(?:\/|$)/.test(rawSub) || /(?:^|\/)\.\.(?:\/|$)/.test(decodedSub)) {
              jsonReply(res, 403, { ok: false, code: 'PATH_FORBIDDEN', error: '越权路径被拒绝' })
              return
            }

            const stageDir = resolve(ticketInfo.workspaceDir, 'stage')
            const abs = resolve(stageDir, decodedSub || 'index.html')
            if (!isPathWithinDirs(abs, [stageDir])) {
              jsonReply(res, 403, { ok: false, code: 'PATH_FORBIDDEN', error: '越权路径被拒绝' })
              return
            }
            if (!existsSync(abs) || statSync(abs).isDirectory()) {
              jsonReply(res, 404, { ok: false, error: '舞台资源不存在' })
              return
            }

            const ext = extname(abs).toLowerCase()
            let buf = readFileSync(abs)
            if (ext === '.html' || ext === '.htm') {
              let html = buf.toString('utf8')
              if (!html.includes('data-dca-stage-bridge')) {
                if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, `${STAGE_BRIDGE_SCRIPT}\n</body>`)
                else html += `\n${STAGE_BRIDGE_SCRIPT}`
                buf = Buffer.from(html, 'utf8')
              }
            }
            res.statusCode = 200
            res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream')
            res.setHeader('Content-Length', String(buf.length))
            res.setHeader('Cache-Control', 'no-store')
            res.end(req.method === 'HEAD' ? undefined : buf)
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },

      // ---- 产物安全读取 ----
      {
        kind: 'exact',
        path: '/code-animation/api/artifact',
        auth: 'required',
        handler: (req, res, peer) => {
          if (!authorizeRoute(req, res, {}, peer)) return
          if (req.method !== 'GET') { jsonReply(res, 405, { ok: false, error: '仅支持 GET' }); return }
          try {
            const urlObj = new URL(req.url || '/', 'http://127.0.0.1')
            const ws = resolveSafeProjectDir(urlObj.searchParams.get('workspace'), urlObj.searchParams.get('projectRelDir') || '')
            const rel = String(urlObj.searchParams.get('rel') || '').trim()
            if (!rel || rel.includes('\0') || isAbsolute(rel)) {
              jsonReply(res, 400, { ok: false, error: '非法的相对路径 rel' })
              return
            }
            const abs = resolve(ws, rel)
            const allowed = [join(ws, 'stage'), join(ws, 'out'), join(ws, 'references'), resolvedKnowledgeDir]
            if (!isPathWithinDirs(abs, allowed)) {
              jsonReply(res, 403, { ok: false, code: 'PATH_FORBIDDEN', error: '越权路径被拒绝' })
              return
            }
            if (!existsSync(abs) || statSync(abs).isDirectory()) {
              jsonReply(res, 404, { ok: false, error: '文件不存在' })
              return
            }
            const fStat = statSync(abs)
            if (fStat.size > MAX_ARTIFACT_BYTES) {
              jsonReply(res, 413, { ok: false, code: 'FILE_TOO_LARGE', error: '文件超过 35MB，无法在面板内直接预览' })
              return
            }
            const ext = extname(abs).toLowerCase()
            const buf = readFileSync(abs)
            res.statusCode = 200
            res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream')
            res.setHeader('Content-Length', String(buf.length))
            res.setHeader('Cache-Control', 'no-store')
            res.end(buf)
          } catch (err) {
            jsonReply(res, err.status || 400, { ok: false, error: err.message })
          }
        },
      },
    ]
  }

  return {
    processToken,
    authorizeRoute,
    buildPackState,
    buildProjectState,
    buildStageEntryUrl,
    createSnapshot,
    restoreSnapshot,
    createRoutes,
  }
}
