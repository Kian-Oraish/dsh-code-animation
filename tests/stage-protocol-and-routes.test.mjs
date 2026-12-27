// ============================================================================
// tests/stage-protocol-and-routes.test.mjs · 舞台确定性、快拍验证、安全路由与时光机
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TOKEN_HEADER, createHostRuntime, isPathWithinDirs } from '../lib/host-core.js'
import { computeBeatSamplePlan, createStageSnapshot, findChromeExecutable, parseAtSpecs, resolveSnapshotDir, verifyStage } from '../templates/stage-kit/tools/stage-verify.mjs'
import { resolveFfmpegBin } from '../templates/stage-kit/tools/stage-export.mjs'
import { invokeRoute, makeFakeHostCtx, PLUGIN_ROOT } from './helpers.mjs'

const require = createRequire(import.meta.url)

test('[stage-sdk] 解析解弹簧、确定性伪随机与面积守恒挤压缩放 100% 幂等', () => {
  const sdkSrc = readFileSync(join(PLUGIN_ROOT, 'templates/stage-kit/stage/stage-sdk.js'), 'utf8')
  const ctx = { window: {}, globalThis: null, console, Math, Date, Number, String, Array, Object, Boolean, isFinite }
  ctx.globalThis = ctx
  runInNewContext(sdkSrc, ctx)
  const sdk = ctx.window.StageSDK
  const s1 = sdk.spring(0.32, { stiffness: 180, damping: 14, from: 0, to: 1 })
  const s2 = sdk.spring(0.32, { stiffness: 180, damping: 14, from: 0, to: 1 })
  assert.equal(s1, s2)
  assert.ok(s1 > 0.9, '欠阻尼弹簧应在 0.32s 接近或微过冲目标值')
  assert.equal(sdk.spring(0, { from: 10, to: 20 }), 10)

  const rngA = sdk.createRng('seed-42')
  const rngB = sdk.createRng('seed-42')
  assert.deepEqual([rngA(), rngA(), rngA()], [rngB(), rngB(), rngB()])

  const sq = sdk.squashStretch(0.7, 0.16)
  assert.ok(Math.abs(sq.sx * sq.sy - 1) < 1e-6)
})

test('[host-routes] 双道鉴权、bootstrap、时光机、stage-preview 安全伺服与 /artifact 越权拦截', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dca-v2-routes-'))
  try {
    const ws = join(tmp, 'my-film')
    mkdirSync(ws, { recursive: true })
    writeFileSync(join(tmp, 'secret.txt'), 'TOP_SECRET_DATA', 'utf8')

    // 1) 无 connection 服务 fail-closed 503
    const noConn = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: { get: () => undefined } })
    const r503 = await invokeRoute(noConn.createRoutes().find((r) => r.path === '/code-animation/api/token'))
    assert.equal(r503.status, 503)

    // 2) 未登录 401
    const unauth = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: makeFakeHostCtx(401) })
    const r401 = await invokeRoute(unauth.createRoutes().find((r) => r.path === '/code-animation/api/token'))
    assert.equal(r401.status, 401)

    // 3) 正常鉴权 + 缺 token 403
    const rt = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      knowledgeDir: join(tmp, 'knowledge'),
      packLogPath: join(tmp, 'PACK_LOG.md'),
      ctx: makeFakeHostCtx(undefined),
    })
    const routes = rt.createRoutes()
    const find = (p) => routes.find((r) => r.path === p)

    const rNoTok = await invokeRoute(find('/code-animation/api/project/state'), { url: `/code-animation/api/project/state?workspace=${encodeURIComponent(ws)}` })
    assert.equal(rNoTok.status, 403)
    assert.equal(rNoTok.json.code, 'TOKEN_REQUIRED')

    const token = (await invokeRoute(find('/code-animation/api/token'))).json.token

    // 4) Bootstrap 预装工具包与示例舞台
    const boot = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: ws, title: '测试星核', aspectRatio: '16:9', fps: 60, installSampleStage: true, initGit: false },
    })
    assert.equal(boot.status, 200)
    assert.equal(boot.json.ok, true)
    assert.equal(boot.json.state.stageReady, true)
    assert.ok(boot.json.installedFiles.includes('stage/stage-sdk.js'))
    assert.ok(boot.json.installedFiles.includes('tools/stage-verify.mjs'))
    assert.ok(boot.json.installedFiles.includes('tools/stage-export.mjs'))

    // 5) 时光机快照与一键回退
    const snap1 = await invokeRoute(find('/code-animation/api/project/snapshot'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: ws, note: '初版星核' },
    })
    assert.equal(snap1.status, 200)
    assert.equal(snap1.json.snapshot.id, 'v1')

    writeFileSync(join(ws, 'stage', 'index.html'), '<html><body>MODIFIED_V2</body></html>', 'utf8')
    const restored = await invokeRoute(find('/code-animation/api/project/restore'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: ws, versionId: 'v1' },
    })
    assert.equal(restored.status, 200)
    assert.ok(readFileSync(join(ws, 'stage', 'index.html'), 'utf8').includes('星核跃迁'))

    // 6) stage-preview 自动注入桥接脚本并拦截 ../ 越权
    const entryUrl = boot.json.entryUrl
    const okPreview = await invokeRoute(find('/code-animation/api/stage-preview'), { url: entryUrl })
    assert.equal(okPreview.status, 200)
    assert.ok(okPreview.text.includes('data-dca-stage-bridge'))

    const ticket = entryUrl.split('/')[4]
    const badPreview = await invokeRoute(find('/code-animation/api/stage-preview'), {
      url: `/code-animation/api/stage-preview/${ticket}/../../secret.txt`,
    })
    assert.equal(badPreview.status, 403)
    assert.equal(badPreview.json.code, 'PATH_FORBIDDEN')

    // 7) /artifact 越权拦截
    const badArt = await invokeRoute(find('/code-animation/api/artifact'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/artifact?workspace=${encodeURIComponent(ws)}&rel=${encodeURIComponent('../secret.txt')}`,
    })
    assert.equal(badArt.status, 403)
    assert.equal(badArt.json.code, 'PATH_FORBIDDEN')
    assert.equal(isPathWithinDirs('/etc/passwd', [ws]), false)

    // 8) /api/pack/state 兼容保留
    const packState = await invokeRoute(find('/code-animation/api/pack/state'), { headers: { [TOKEN_HEADER]: token } })
    assert.equal(packState.status, 200)
    assert.equal(packState.json.ok, true)

    // 9) 后台异步 export / export-status 接口可用（用可控 stub 避免长耗时）
    const rtExp = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      ctx: makeFakeHostCtx(undefined),
      exportFn: async ({ workspaceDir, onProgress }) => {
        onProgress({ frame: 10, totalFrames: 10, percent: 100 })
        mkdirSync(join(workspaceDir, 'out'), { recursive: true })
        writeFileSync(join(workspaceDir, 'out', 'final.mp4'), 'FAKE_MP4')
        return { ok: true, outRel: 'out/final.mp4', bytes: 8, duration: 12 }
      },
    })
    const expTok = (await invokeRoute(rtExp.createRoutes().find((r) => r.path === '/code-animation/api/token'))).json.token
    const expStart = await invokeRoute(rtExp.createRoutes().find((r) => r.path === '/code-animation/api/project/export'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: expTok, 'content-type': 'application/json' },
      body: { workspace: ws },
    })
    assert.equal(expStart.status, 202)
    await new Promise((r) => setTimeout(r, 80))
    const expStatus = await invokeRoute(rtExp.createRoutes().find((r) => r.path === '/code-animation/api/project/export-status'), {
      headers: { [TOKEN_HEADER]: expTok },
      url: `/code-animation/api/project/export-status?workspace=${encodeURIComponent(ws)}`,
    })
    assert.equal(expStatus.status, 200)
    assert.equal(expStatus.json.job.status, 'done')
    assert.equal(expStatus.json.job.percent, 100)
    assert.equal(expStatus.json.finalVideo.rel, 'out/final.mp4')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[host-auth-0.3.0] DSH 0.3.0-rc.4 路由显式声明 auth:required，支持第 3 参数 peer 与 connection.admit（无 requestRejection 不返 503）', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dca-030-auth-'))
  try {
    const ws = join(tmp, 'ws-030')
    mkdirSync(ws, { recursive: true })

    // 1) DSH 0.3.0-rc.4：connection 上已移除 requestRejection，但 webServer 网关传入 peer
    const rtPeer = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      ctx: { get: (n) => (n === 'connection' ? {} : undefined) },
    })
    const routes = rtPeer.createRoutes()
    assert.ok(routes.length >= 14)
    for (const r of routes) {
      assert.equal(r.auth, 'required', `路由 ${r.path} 必须显式声明 auth: 'required'`)
    }
    const find = (p) => routes.find((r) => r.path === p)
    const livePeer = { principal: { kind: 'owner', id: 'u1' }, signal: { aborted: false } }

    const tokRes = await invokeRoute(find('/code-animation/api/token'), { peer: livePeer })
    assert.equal(tokRes.status, 200, 'DSH 0.3.0 透传 live peer 时 /token 必须返回 200 而非 503')
    const token = tokRes.json.token
    assert.ok(token)

    // 带 peer + token 保存与读取大纲/状态均返回 200
    const saveRes = await invokeRoute(find('/code-animation/api/story/save'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: ws, kind: 'outline', data: { title: '0.3.0 实机大纲', hook: '钩子', visualMotif: '意象', palette: ['#000'], chapters: [{ id: 'c1', title: '一', summary: '内容', mood: '静', weight: 1 }] } },
      peer: livePeer,
    })
    assert.equal(saveRes.status, 200)

    const stateRes = await invokeRoute(find('/code-animation/api/project/state'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(ws)}`,
      peer: livePeer,
    })
    assert.equal(stateRes.status, 200)
    assert.equal(stateRes.json.outline.title, '0.3.0 实机大纲')

    // 缺少进程令牌仍被 403 拦截（保留二次鉴权）
    const noTokRes = await invokeRoute(find('/code-animation/api/project/state'), {
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(ws)}`,
      peer: livePeer,
    })
    assert.equal(noTokRes.status, 403)

    // aborted peer 不能通过放行
    const abortedRes = await invokeRoute(find('/code-animation/api/token'), {
      peer: { principal: { kind: 'owner' }, signal: { aborted: true } },
    })
    assert.equal(abortedRes.status, 503)

    // 2) 回退兼容 connection.admit(req)
    const rtAdmitOk = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      ctx: {
        get: (n) => (n === 'connection'
          ? { admit: () => ({ peer: { principal: { kind: 'owner' } } }) }
          : undefined),
      },
    })
    const admitTok = await invokeRoute(rtAdmitOk.createRoutes().find((r) => r.path === '/code-animation/api/token'))
    assert.equal(admitTok.status, 200)

    const rtAdmitDeny = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      ctx: {
        get: (n) => (n === 'connection'
          ? { admit: () => ({ rejection: { status: 401, code: 'UNAUTHORIZED' } }) }
          : undefined),
      },
    })
    const admit401 = await invokeRoute(rtAdmitDeny.createRoutes().find((r) => r.path === '/code-animation/api/token'))
    assert.equal(admit401.status, 401)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[stage-verify] 本机 Headless Chrome 实测 --stream-frames 逐帧显影与确定性校验', async (t) => {
  const chrome = findChromeExecutable()
  if (!chrome) { t.skip('未检测到 Chrome'); return }
  const tmp = mkdtempSync(join(tmpdir(), 'dca-chrome-verify-'))
  try {
    const rt = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: makeFakeHostCtx(undefined) })
    const token = (await invokeRoute(rt.createRoutes().find((r) => r.path === '/code-animation/api/token'))).json.token
    await invokeRoute(rt.createRoutes().find((r) => r.path === '/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, title: 'Chrome 实测', installSampleStage: true, initGit: false },
    })

    const streamed = []
    const report = await verifyStage({
      workspaceDir: tmp,
      frames: 4,
      streamFrames: true,
      onFrame: (evt) => streamed.push(evt),
    })

    assert.equal(report.ok, true, '示例舞台应通过全部无头检验: ' + JSON.stringify(report.runtimeErrors))
    assert.equal(report.deterministic, true, 'seek(t) 重跳必须 100% 像素确定性')
    assert.equal(streamed.length, 4)
    assert.ok(existsSync(join(tmp, 'out', 'frames', 'frame_01.png')))
    assert.ok(existsSync(join(tmp, 'out', 'frames', 'frame_04.png')))
    assert.ok(existsSync(join(tmp, 'out', 'contact-sheet.png')))
    assert.ok(existsSync(join(tmp, 'out', 'cover.png')))
    assert.ok(resolveFfmpegBin().length > 0, '本机应检测到可用 ffmpeg')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[host-project-isolation] 宿主物理目录隔离 projects/<pid>、零串台状态读取、越权拦截与工具默认目录锚定', async () => {
  const { execFileSync } = await import('node:child_process')
  const tmp = mkdtempSync(join(tmpdir(), 'dca-proj-iso-'))
  try {
    const rt = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: makeFakeHostCtx(undefined) })
    const find = (p) => rt.createRoutes().find((r) => r.path === p)
    const token = (await invokeRoute(find('/code-animation/api/token'))).json.token

    // 1) 在同一工作区下初始化两个完全隔离的项目目录
    const bootA = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, projectRelDir: 'projects/film-alpha', title: '项目甲', installSampleStage: true, initGit: false },
    })
    assert.equal(bootA.status, 200)
    const dirA = bootA.json.projectDir
    assert.ok(dirA.endsWith('/projects/film-alpha'))

    const bootB = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, projectRelDir: 'projects/film-beta', title: '项目乙', installSampleStage: false, initGit: false },
    })
    assert.equal(bootB.status, 200)
    const dirB = bootB.json.projectDir
    assert.ok(dirB.endsWith('/projects/film-beta'))

    // 2) 只给项目甲写大纲和示例舞台，项目乙必须 100% 干净
    const saveA = await invokeRoute(find('/code-animation/api/story/save'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: {
        workspace: dirA,
        kind: 'outline',
        data: { title: '甲片专属大纲', hook: '甲钩子', visualMotif: '甲主角', palette: ['#000'], chapters: [{ id: 'c1', title: '甲一', summary: '甲内容', mood: '静', weight: 1 }] },
      },
    })
    assert.equal(saveA.status, 200)

    const stateA = await invokeRoute(find('/code-animation/api/project/state'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(dirA)}`,
    })
    assert.equal(stateA.status, 200)
    assert.equal(stateA.json.outline.title, '甲片专属大纲')
    assert.equal(stateA.json.stageReady, true)

    const stateB = await invokeRoute(find('/code-animation/api/project/state'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(dirB)}`,
    })
    assert.equal(stateB.status, 200)
    assert.equal(stateB.json.outline, null, '项目乙磁盘状态严禁读到项目甲的大纲')
    assert.equal(stateB.json.stageReady, false, '项目乙磁盘状态严禁读到项目甲的舞台')

    // 3) 恶意目录穿越 projectRelDir 必须被 403/400 拦截
    const evilBoot = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, projectRelDir: 'projects/../../etc', title: '越权测试' },
    })
    assert.equal(evilBoot.status, 403, '包含 .. 的 projectRelDir 必须被拦截')

    // 4) 工具脚本默认锚定：从工作区根目录执行不传 --workspace，也必须自动锚定到 projects/film-alpha 而非根目录
    const verifyToolPath = join(dirA, 'tools', 'stage-verify.mjs')
    assert.ok(existsSync(verifyToolPath), '独立项目应拷贝专属 tools/stage-verify.mjs')
    const out = execFileSync(process.execPath, [
      '-e',
      `const fs = require('node:fs'); const src = fs.readFileSync(${JSON.stringify(verifyToolPath)}, 'utf8'); console.log(src.includes('resolveDefaultWorkspaceDir') ? 'ANCHOR_OK' : 'MISSING')`,
    ], { cwd: tmp, encoding: 'utf8' })
    assert.equal(out.trim(), 'ANCHOR_OK')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[project-list-and-meta] stage/project.json 元数据持久化、/project/meta 更新、/story/save 标题联动与 /project/list 扫描', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dca-proj-list-'))
  try {
    const rt = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: makeFakeHostCtx(undefined) })
    const find = (p) => rt.createRoutes().find((r) => r.path === p)
    const token = (await invokeRoute(find('/code-animation/api/token'))).json.token

    // 1) Bootstrap two isolated projects with rich metadata
    const boot1 = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: {
        workspace: tmp,
        projectRelDir: 'projects/film-one',
        projectId: 'film-one',
        title: '初始一',
        entryMode: 'idea',
        advanceMode: 'step_by_step',
        rawInput: '第一部关于光线的动画',
        styleId: 'apple_spatial',
        aspectRatio: '16:9',
        fps: 60,
        initGit: false,
      },
    })
    assert.equal(boot1.status, 200)
    assert.equal(boot1.json.project.projectId, 'film-one')
    assert.equal(boot1.json.project.rawInput, '第一部关于光线的动画')
    assert.ok(boot1.json.project.createdAt && boot1.json.project.updatedAt)

    // 2) POST /project/meta binds sessionId & updates title
    const metaRes = await invokeRoute(find('/code-animation/api/project/meta'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: {
        workspace: boot1.json.projectDir,
        sessionId: 'sess-one-real',
        title: '光影交响曲',
      },
    })
    assert.equal(metaRes.status, 200)
    assert.equal(metaRes.json.project.sessionId, 'sess-one-real')
    assert.equal(metaRes.json.project.title, '光影交响曲')

    // 3) /story/save with non-default title automatically syncs stage/project.json
    const boot2 = await invokeRoute(find('/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, projectRelDir: 'projects/film-two', title: '未命名灵感短片', initGit: false },
    })
    assert.equal(boot2.status, 200)
    await invokeRoute(find('/code-animation/api/story/save'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: {
        workspace: boot2.json.projectDir,
        kind: 'outline',
        data: { title: '折纸星河', hook: '纸鹤飞入宇宙', visualMotif: '折纸鹤', palette: ['#000', '#38BDF8'], chapters: [{ id: 'c1', title: '启程', summary: '展开翅膀', mood: '轻盈', weight: 1 }] },
      },
    })
    const meta2Disk = JSON.parse(readFileSync(join(boot2.json.projectDir, 'stage', 'project.json'), 'utf8'))
    assert.equal(meta2Disk.title, '折纸星河', '/story/save 应同步更新 stage/project.json 标题')

    // Simulate final.mp4 on film-one
    mkdirSync(join(boot1.json.projectDir, 'out'), { recursive: true })
    writeFileSync(join(boot1.json.projectDir, 'out', 'final.mp4'), 'FAKE_MP4_BYTES')

    // 4) GET /project/list discovers both isolated projects, legacyRoot is null when root stage/ is clean
    const listClean = await invokeRoute(find('/code-animation/api/project/list'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/list?workspace=${encodeURIComponent(tmp)}`,
    })
    assert.equal(listClean.status, 200)
    assert.equal(listClean.json.projects.length, 2)
    assert.equal(listClean.json.legacyRoot, null)
    const pOne = listClean.json.projects.find((p) => p.projectId === 'film-one')
    const pTwo = listClean.json.projects.find((p) => p.projectId === 'film-two')
    assert.equal(pOne.title, '光影交响曲')
    assert.equal(pOne.sessionId, 'sess-one-real')
    assert.equal(pOne.finalVideo.rel, 'out/final.mp4')
    assert.equal(pTwo.title, '折纸星河')
    assert.equal(pTwo.outline.title, '折纸星河')
    assert.equal(pTwo.finalVideo, null)

    // 5) Legacy root artifacts appear as legacyRoot separately without colliding with projects/*
    mkdirSync(join(tmp, 'stage'), { recursive: true })
    writeFileSync(join(tmp, 'stage', 'OUTLINE.json'), JSON.stringify({ title: '慢下来的一分钟', hook: '呼吸', chapters: [] }), 'utf8')
    const listWithLegacy = await invokeRoute(find('/code-animation/api/project/list'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/list?workspace=${encodeURIComponent(tmp)}`,
    })
    assert.equal(listWithLegacy.status, 200)
    assert.ok(listWithLegacy.json.legacyRoot)
    assert.equal(listWithLegacy.json.legacyRoot.title, '慢下来的一分钟')

    // 6) Verify atomic tmp staging exists in stage-export.mjs template
    const exporterSrc = readFileSync(join(PLUGIN_ROOT, 'templates/stage-kit/tools/stage-export.mjs'), 'utf8')
    assert.ok(exporterSrc.includes('.tmp-') && exporterSrc.includes('renameSync(tmpMp4, targetMp4)'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[stage-verify-fidelity-loop] 节拍规划、快照、同时间码对比图与 DOM 文本裁切/重叠检测', async (t) => {
  // 1) Pure helper assertions
  const parsed = parseAtSpecs(['peak@2.4,card@5.1s', '99'], 8)
  assert.deepEqual(parsed, [
    { label: 'peak', timeSec: 2.4, kind: 'custom' },
    { label: 'card', timeSec: 5.1, kind: 'custom' },
    { label: 'AT_01', timeSec: 8, kind: 'custom' },
  ])
  const plan = computeBeatSamplePlan(
    { duration: 8, acts: [{ id: 'a1', title: '开场', start: 0, end: 4 }, { id: 'a2', title: '高潮', start: 4, end: 8 }] },
    { scenes: [{ id: 'a1', onScreenText: '你好' }, { id: 'a2', onScreenText: '再见' }] },
  )
  assert.ok(plan.some((p) => p.kind === 'act_in' && p.label === 'S01_IN'))
  assert.ok(plan.some((p) => p.kind === 'act_peak' && p.label === 'S01_PEAK'))
  assert.ok(plan.some((p) => p.kind === 'text_read' && p.label === 'S01_TXT'))
  assert.ok(plan.some((p) => p.kind === 'transition' && p.label === 'TR_01_02'))

  const chrome = findChromeExecutable()
  if (!chrome) { t.skip('未检测到 Chrome'); return }

  const tmp = mkdtempSync(join(tmpdir(), 'dca-fidelity-loop-'))
  try {
    mkdirSync(join(tmp, 'stage'), { recursive: true })
    mkdirSync(join(tmp, 'out'), { recursive: true })
    writeFileSync(join(tmp, 'stage', 'SCRIPT.json'), JSON.stringify({
      title: '闭环测试',
      totalDuration: 6,
      scenes: [
        { id: 's1', chapterTitle: '第一幕', estSeconds: 3, onScreenText: '第一幕金句' },
        { id: 's2', chapterTitle: '第二幕', estSeconds: 3, onScreenText: '第二幕金句' },
      ],
    }))
    // Stage v1 intentionally contains both an overlapped pair and a clipped label
    const makeStageHtml = (bg, showBadText) => `<!doctype html><html><body style="margin:0;background:${bg};color:#fff;overflow:hidden;">
      <div id="hero" style="position:absolute;left:40px;top:40px;width:120px;height:120px;border-radius:60px;background:#38bdf8;"></div>
      ${showBadText ? `
        <div style="position:absolute;left:180px;top:120px;font-size:28px;white-space:nowrap;">OVERLAP_ONE</div>
        <div style="position:absolute;left:185px;top:122px;font-size:28px;white-space:nowrap;">OVERLAP_TWO</div>
        <div style="position:absolute;left:580px;top:10px;font-size:24px;white-space:nowrap;">CLIPPED_EDGE_TEXT</div>
      ` : `<div style="position:absolute;left:220px;top:80px;font-size:24px;white-space:nowrap;">CLEAN_TEXT</div>`}
      <script>
        window.__STAGE__ = {
          version: 2, title: 'Loop', duration: 6, fps: 30, width: 640, height: 360,
          acts: [{ id: 's1', title: 'S1', start: 0, end: 3 }, { id: 's2', title: 'S2', start: 3, end: 6 }],
          seek(t) { document.getElementById('hero').style.left = (40 + t * 20) + 'px'; return t },
          play() {}, pause() {}
        };
      </script></body></html>`

    writeFileSync(join(tmp, 'stage', 'index.html'), makeStageHtml('#101828', true))

    // 2) Run beats + custom --at verification on v1
    const r1 = await verifyStage({ workspaceDir: tmp, frames: 4, streamFrames: false, beats: true, at: ['hero@1.5'] })
    assert.equal(r1.ok, true)
    assert.equal(r1.beatsContactSheetRel, 'out/beats-contact-sheet.png')
    assert.ok(existsSync(join(tmp, 'out', 'beats-contact-sheet.png')))
    assert.ok(r1.beatFrames.length >= 4)
    assert.ok(r1.domTextIssues.some((i) => i.type === 'overlap'), '应检出互相重叠的 DOM 文本')
    assert.ok(r1.domTextIssues.some((i) => i.type === 'clipped'), '应检出超出视口被裁切的 DOM 文本')

    // 3) Snapshot v1 (including frames/), fix stage into v2, run compareWith: 'latest'
    const snap = createStageSnapshot(tmp, '精修前')
    assert.equal(snap.id, 'v1')
    assert.ok(resolveSnapshotDir(tmp, 'latest')?.id === 'v1')
    assert.ok(existsSync(join(tmp, '.dca-versions', 'v1', 'out', 'frames', 'frames-manifest.json')))

    writeFileSync(join(tmp, 'stage', 'index.html'), makeStageHtml('#172554', false))
    const r2 = await verifyStage({ workspaceDir: tmp, frames: 4, streamFrames: false, beats: true, at: ['hero@1.5'], compareWith: 'latest' })
    assert.equal(r2.ok, true)
    assert.equal(r2.domTextIssues.length, 0, '修复后不应再有 DOM 文本裁切或重叠缺陷')
    assert.ok(r2.compareImages.length >= 1, '应生成至少 1 张同时间码前后并排对比图')
    assert.ok(existsSync(join(tmp, r2.compareImages[0].rel)))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
