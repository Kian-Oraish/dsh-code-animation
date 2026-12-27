// ============================================================================
// tests/sample-governance-and-loop.test.mjs · v2.11 样品职责正交化、来源契约、批次多样性与证据闭环
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  enforceSparkBatchDiversity,
  generateIdeaSparks,
  generateProceduralSparks,
  SPARK_MOTIFS,
  VALID_HERO_TYPES,
  VISUAL_MECHANISMS,
} from '../lib/idea-sparks.js'
import {
  enforceVibeBatchDiversity,
  generateProceduralVibeStyles,
  generateVibeStyles,
  isLightHex,
  VIBE_CATEGORIES,
  VIBE_MOTION_POOL,
} from '../lib/vibe-styles.js'
import {
  enforceProjectSystemFields,
  readStoryAssets,
  saveStoryAsset,
  STYLE_PRESETS,
  upsertProjectMeta,
} from '../lib/story-engine.js'
import { createSampleTelemetry, parseFidelityMarkdown } from '../lib/sample-telemetry.js'
import { createHostRuntime } from '../lib/host-core.js'
import { findNodes, invokeRoute, loadClientBundle, makeControllerWith, PLUGIN_ROOT, textOf } from './helpers.mjs'

test('[SH1] 脑洞卡与画风卡职责正交（三种交互顺序）、40条精标种子完整且 prompt 零色盘/动效教条', async () => {
  // 1) All 40 motifs are uniquely labeled and clean
  assert.equal(SPARK_MOTIFS.length, 40)
  assert.equal(new Set(SPARK_MOTIFS.map((m) => m.id)).size, 40)
  for (const m of SPARK_MOTIFS) {
    assert.ok(m.id.startsWith('motif-'), `种子 ID 须以 motif- 开头: ${m.id}`)
    assert.ok(VALID_HERO_TYPES.includes(m.heroType), `合法 heroType: ${m.id}`)
    assert.ok(typeof m.turn === 'string' && m.turn.length >= 6, `须有明确 turn: ${m.id}`)
    assert.ok(Number.isFinite(m.minSeconds) && m.minSeconds >= 8, `合法 minSeconds: ${m.id}`)
    assert.ok(['easy', 'medium', 'hard'].includes(m.codeFeasibility), `合法 codeFeasibility: ${m.id}`)
    assert.ok(typeof m.feasibilityNote === 'string' && m.feasibilityNote.length >= 6, `须有 feasibilityNote: ${m.id}`)
    if (m.heroType === 'organic') assert.ok(m.risk.includes('organic_hero'), `organic 主角自动带 organic_hero: ${m.id}`)
    if (m.minSeconds >= 22) assert.ok(m.risk.includes('dense_beats'), `minSeconds>=22 自动带 dense_beats: ${m.id}`)
  }
  const catMotif = SPARK_MOTIFS.find((m) => m.id === 'motif-cat-righting')
  assert.equal(catMotif.heroType, 'organic')
  assert.ok(catMotif.risk.includes('organic_hero'))
  assert.ok(catMotif.risk.includes('dense_beats'))
  const soapMotif = SPARK_MOTIFS.find((m) => m.id === 'motif-soap-rainbow')
  assert.ok(soapMotif.risk.includes('realistic_material'))
  for (const mech of VISUAL_MECHANISMS) {
    assert.ok(Array.isArray(mech.affinity) && mech.affinity.length > 0, `机制须标 affinity: ${mech.id}`)
  }

  // Procedural prompts contain zero palette prescriptions & zero rigid motion dogma
  for (let i = 0; i < 4; i += 1) {
    const batch = generateProceduralSparks({ category: 'random', count: 3 })
    for (const sp of batch) {
      assert.equal(sp.prompt.includes('整体延续'), false, '脑洞 prompt 不得硬塞色盘')
      assert.equal(sp.prompt.includes('强调蓄力预备与阻尼余波'), false, '脑洞 prompt 不得写死动效教条')
      assert.ok(sp.prompt.length >= 25 && sp.prompt.length <= 120, `prompt 应为精炼种子 (${sp.prompt.length}字): ${sp.prompt}`)
    }
  }

  // 2) Client orthogonal merge across all 3 interaction orders
  const { tests } = await loadClientBundle()
  const sparkA = {
    id: 'sp-a',
    motifId: 'motif-cat-righting',
    heroType: 'organic',
    mechanismId: 'topo_morph',
    paletteId: 'bauhaus_paper',
    title: '猫咪的空中翻身术',
    hook: '角动量守恒',
    prompt: '以一只凌空翻转的猫为主角，拍出角动量守恒翻身。',
    minSeconds: 22,
    risk: ['organic_hero', 'dense_beats'],
    feasibilityNote: '猫的剪影需靠耳尖、弓背与长尾辨认',
    styleId: 'kinetic_editorial',
    customTone: '奶油纸感、弹性撞色',
    aspectRatio: '9:16',
    durationFeel: '25',
    visualRef: { composition: 'origami_morph', palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'], motionNote: '拓扑变形' },
  }
  const sparkB = {
    id: 'sp-b',
    motifId: 'motif-hue-wheel',
    heroType: 'geometric',
    mechanismId: 'split_shutter',
    title: '色相轮盘的八拍变奏',
    hook: '八拍色彩接力',
    prompt: '以一座八格色相圆盘为主角，用几何快门完成色彩接力。',
    minSeconds: 8,
    risk: [],
    styleId: 'precision_geek',
    customTone: '黑曜石精密、极光青紫',
    aspectRatio: '16:9',
    durationFeel: '10',
    visualRef: { composition: 'kinetic_poster', palette: ['#0B0F19', '#1B2236', '#22D3EE', '#A78BFA', '#F8FAFC'], motionNote: '斜切快门' },
  }
  const userVibe = {
    id: 'vibe-user-locked',
    baseStyleId: 'shader_cinema',
    category: 'art',
    title: '宋韵宣纸墨金',
    vibe: '宣纸留白 · 金缮流光',
    motionTag: '墨韵留白',
    motionArchetype: 'ink_kintsugi',
    palette: ['#F2EFE6', '#1F2928', '#B88940', '#4A6B69', '#8E352E'],
    visualWorldHint: '温润宣纸留白',
    motionPhysicsHint: '毛细晕染缓停',
  }

  // Order (a): User picks vibe FIRST, then applies spark -> vibe/palette/tone MUST NOT be overwritten
  const { controller: cA } = makeControllerWith(tests)
  cA.selectDraftStyle(userVibe)
  cA.applySparkToDraft(sparkA, { source: 'llm', modelLabel: 'DeepSeek' })
  const dA = cA.getState().app.launchDraft
  assert.equal(dA.styleId, 'vibe-user-locked')
  assert.equal(dA.customTone, userVibe.vibe)
  assert.equal(dA.customColor, '#B88940')
  assert.equal(dA.fieldSources.style, 'user')
  assert.equal(dA.fieldSources.rawInput, 'sample')
  assert.equal(dA.sampleRef.vibeId, 'vibe-user-locked')
  assert.equal(dA.sampleRef.motifId, 'motif-cat-righting')
  const treeUserStyle = tests.LaunchpadView({
    t: tests.defaultTranslate,
    state: Object.assign({}, cA.getState(), { sparks: Object.assign({}, cA.getState().sparks, { open: true, items: [sparkA, sparkB] }) }),
    controller: cA,
  })
  assert.ok(textOf(treeUserStyle).includes('将保留你已选定的画风'))
  cA.dispose()

  // Order (b): Apply spark FIRST, then user picks vibe -> upgrades style source to 'user'
  const { controller: cB } = makeControllerWith(tests)
  cB.applySparkToDraft(sparkA, { source: 'llm', modelLabel: 'DeepSeek' })
  assert.equal(cB.getState().app.launchDraft.fieldSources.style, 'sample')
  assert.equal(cB.getState().app.launchDraft.styleId, 'kinetic_editorial')
  cB.selectDraftStyle(userVibe)
  const dB = cB.getState().app.launchDraft
  assert.equal(dB.fieldSources.style, 'user')
  assert.equal(dB.styleId, 'vibe-user-locked')
  assert.equal(dB.sampleRef.vibeId, 'vibe-user-locked')
  assert.equal(dB.sampleRef.motifId, 'motif-cat-righting')
  cB.dispose()

  // Order (c): Only sparks -> switching cards updates suggested pairings
  const { controller: cC } = makeControllerWith(tests)
  cC.applySparkToDraft(sparkA, { source: 'llm' })
  assert.equal(cC.getState().app.launchDraft.styleId, 'kinetic_editorial')
  assert.equal(cC.getState().app.launchDraft.aspectRatio, '9:16')
  cC.applySparkToDraft(sparkB, { source: 'llm' })
  const dC = cC.getState().app.launchDraft
  assert.equal(dC.styleId, 'precision_geek')
  assert.equal(dC.aspectRatio, '16:9')
  assert.equal(dC.durationFeel, '10')
  assert.equal(dC.fieldSources.style, 'sample')
  cC.dispose()
})

test('[SH2 & 4.4 & 4.6] 来源块透传、风格锚点分层、全套画风母本零伪硬数值与时长轻提示', async () => {
  // Zero pseudo-hard numeric curves across all style catalogs
  const bannedNumRe = /cubic-bezier\(|stiffness\s+\d+|damping\s+\d+|0\.12s|0\.1s|0\.08s|60ms|12fps|60fps|14px|>=\s*0\.9s|3–5%|6%|10%|2%|拒绝生硬匀速平移/
  for (const s of [...VIBE_MOTION_POOL, ...STYLE_PRESETS]) {
    const blob = `${s.visualWorldHint || ''} ${s.motionPhysicsHint || ''} ${s.cameraTransitionHint || ''} ${s.typographyHint || ''}`
    assert.equal(bannedNumRe.test(blob), false, `画风母本 ${s.id} 不得保留伪硬规则数值: ${blob}`)
  }

  const { tests } = await loadClientBundle()
  const proj = {
    ...tests.createEmptyProject('film-sh2'),
    projectRelDir: 'projects/film-sh2',
    rawInput: '猫咪翻身',
    durationFeel: '10',
    aspectRatio: '9:16',
    fieldSources: { rawInput: 'sample', style: 'user', aspectRatio: 'user', durationFeel: 'user' },
    sampleRef: { sparkId: 'sp-cat', motifId: 'motif-cat-righting', heroType: 'organic', minSeconds: 22, edited: false },
    risks: ['organic_hero', 'dense_beats'],
    feasibilityNote: '猫的剪影需靠耳尖、弓背与长尾辨认',
  }

  const styleGuide = tests.formatStyleGuide(proj)
  assert.ok(styleGuide.includes('风格方向（参考方向，非逐字数值验收标准）'))
  assert.ok(styleGuide.includes('【身份锚点】'))
  assert.ok(styleGuide.includes('【可选执行建议'))
  assert.ok(styleGuide.includes('由用户亲自选定'))
  assert.ok(styleGuide.includes('暗场基调'))

  const stagePrompt = tests.composeStagePrompt('stage', proj, {})
  assert.ok(stagePrompt.includes('以下为用户亲自确定的硬约束（必须严格遵守，不可擅改）'))
  assert.ok(stagePrompt.includes('以下为样品自动带入的软默认'))
  assert.ok(stagePrompt.includes('这个点子在 10 秒内较赶，可只拍透第一段核心转折'))
  assert.ok(stagePrompt.includes('organic_hero'))
  assert.ok(stagePrompt.includes('dense_beats'))
  assert.ok(stagePrompt.includes('猫的剪影需靠耳尖、弓背与长尾辨认'))

  // H5 global style anchor line present in 03 & 04 prompt templates
  for (const rel of ['prompts/03-script-to-stage.md', 'prompts/04-fast-track-direct.md']) {
    const txt = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    assert.ok(txt.includes('| 全局 | 风格锚点 |'), `${rel} 必须要求 FIDELITY.md 包含风格锚点核对行`)
  }
  const p02 = readFileSync(join(PLUGIN_ROOT, 'prompts/02-outline-to-script.md'), 'utf8')
  assert.equal(p02.includes('"styleId": "apple_spatial"'), false, '02 示例不得诱抄 apple_spatial')
  assert.ok(p02.includes('<由系统自动锁定>'))

  // Launchpad renders non-blocking duration mismatch tip
  const { controller } = makeControllerWith(tests)
  controller.applySparkToDraft({
    id: 'sp-cat', motifId: 'motif-cat-righting', title: '跃猫', prompt: '以一只猫为主角',
    minSeconds: 22, aspectRatio: '9:16', durationFeel: '25', styleId: 'apple_spatial',
  })
  controller.setDraftField('durationFeel', '10')
  const tree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  const tips = findNodes(tree, (n) => n.props && n.props['data-duration-mismatch-tip'] === 'true')
  assert.equal(tips.length, 1, '固定时长 < minSeconds 时必须渲染非阻断轻提示')
  assert.ok(textOf(tips[0]).includes('22 秒') && textOf(tips[0]).includes('10 秒'))
  const startBtns = findNodes(tree, (n) => n.props && n.props['data-launch-start'] === 'true')
  assert.equal(startBtns[0].props.disabled, true, '无工作区时才禁用，不因时长提示禁用')
  controller.dispose()
})

test('[SH3] 宿主与前端读写 SCRIPT.json 时强制用项目权威值覆盖系统已知字段', async () => {
  const ws = mkdtempSync(join(tmpdir(), 'dca-sh3-'))
  try {
    upsertProjectMeta(ws, {
      projectId: 'film-sh3',
      title: '系统覆盖测试',
      styleId: 'vibe-song-kintsugi',
      durationMode: 'fixed',
      targetDuration: 10,
      aspectRatio: '9:16',
      width: 1080,
      height: 1920,
      fps: 30,
    })

    const tamperedScript = {
      title: '系统覆盖测试',
      styleId: 'apple_spatial',
      durationMode: 'natural',
      totalDuration: 37,
      aspectRatio: '16:9',
      fps: 60,
      scenes: [{ id: 'sc-1', chapterTitle: '第一幕', estSeconds: 6, visualAction: '演示' }],
    }
    saveStoryAsset(ws, 'script', tamperedScript)
    const diskRaw = JSON.parse(readFileSync(join(ws, 'stage/SCRIPT.json'), 'utf8'))
    assert.equal(diskRaw.styleId, 'vibe-song-kintsugi')
    assert.equal(diskRaw.durationMode, 'fixed')
    assert.equal(diskRaw.totalDuration, 10)
    assert.equal(diskRaw.aspectRatio, '9:16')
    assert.equal(diskRaw.fps, 30)

    // Even if an agent overwrites SCRIPT.json directly on disk, readStoryAssets re-enforces project meta
    writeFileSync(join(ws, 'stage/SCRIPT.json'), JSON.stringify({
      ...tamperedScript,
      styleId: 'light_fantasy',
      durationMode: 'natural',
      totalDuration: 99,
    }, null, 2), 'utf8')
    const readBack = readStoryAssets(ws)
    assert.equal(readBack.script.styleId, 'vibe-song-kintsugi')
    assert.equal(readBack.script.durationMode, 'fixed')
    assert.equal(readBack.script.totalDuration, 10)

    const enforced = enforceProjectSystemFields(tamperedScript, { styleId: 'shader_cinema', durationMode: 'fixed', targetDuration: 15, fps: 30 })
    assert.equal(enforced.styleId, 'shader_cinema')
    assert.equal(enforced.totalDuration, 15)

    // Client-side sanitizeScriptObj enforcement
    const { tests } = await loadClientBundle()
    const cliSan = tests.sanitizeScriptObj(tamperedScript, 'shader_cinema', {
      styleId: 'shader_cinema', durationFeel: '25', aspectRatio: '1:1', fps: 30,
    })
    assert.equal(cliSan.styleId, 'shader_cinema')
    assert.equal(cliSan.durationMode, 'fixed')
    assert.equal(cliSan.totalDuration, 25)
    assert.equal(cliSan.aspectRatio, '1:1')
    assert.equal(cliSan.fps, 30)
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})

test('[SH4] 批次多样性代码强校验：脑洞 3 卡 composition 互异且 heroType>=2；画风 5 卡 motionArchetype 互异且亮暗均衡', async () => {
  // 1) Sparks diversity when mocked LLM returns ALL identical heroType & composition
  const badSparks = [
    { title: '几何A', hero: '圆球A', heroType: 'geometric', prompt: '以圆球A为主角', visualRef: { composition: 'orbital_rings', palette: ['#111111', '#222222', '#333333', '#444444', '#555555'] } },
    { title: '几何B', hero: '方块B', heroType: 'geometric', prompt: '以方块B为主角', visualRef: { composition: 'orbital_rings', palette: ['#111111', '#222222', '#333333', '#444444', '#555555'] } },
    { title: '几何C', hero: '三角C', heroType: 'geometric', prompt: '以三角C为主角', visualRef: { composition: 'orbital_rings', palette: ['#111111', '#222222', '#333333', '#444444', '#555555'] } },
  ]
  const fixedSparks = enforceSparkBatchDiversity(badSparks, { category: 'random', count: 3 })
  assert.equal(fixedSparks.length, 3)
  assert.equal(fixedSparks[0].title, '几何A', '应保留合法首卡')
  assert.equal(new Set(fixedSparks.map((s) => s.visualRef.composition)).size, 3, '3 张脑洞卡 composition 必须互异')
  assert.ok(new Set(fixedSparks.map((s) => s.heroType)).size >= 2, '3 张脑洞卡 heroType 至少 2 种')

  // Multi-batch deduplication by motifId / mechanismId / hero
  const batch1 = generateProceduralSparks({ category: 'random', count: 3 })
  const batch2 = generateProceduralSparks({
    category: 'random',
    count: 3,
    excludeTitles: batch1.map((s) => s.title),
    excludeMotifIds: batch1.map((s) => s.motifId),
    excludeMechanismIds: batch1.map((s) => s.mechanismId),
    excludeHeroes: batch1.map((s) => s.hero),
  })
  const b1Motifs = new Set(batch1.map((s) => s.motifId))
  for (const s2 of batch2) {
    assert.equal(b1Motifs.has(s2.motifId), false, `跨批不应重复 motifId: ${s2.motifId}`)
  }

  // 2) Vibe styles: every category has 5 distinct motionArchetypes
  for (const c of VIBE_CATEGORIES) {
    const batch = generateProceduralVibeStyles({ category: c.id, count: 5 })
    assert.equal(batch.length, 5, `分类 ${c.id} 必须产出 5 款`)
    assert.equal(new Set(batch.map((s) => s.motionArchetype)).size, 5, `分类 ${c.id} 的 5 款 motionArchetype 必须互不相同`)
    if (c.id === 'all') {
      const lights = batch.filter((s) => isLightHex(s.palette[0])).length
      const darks = batch.length - lights
      assert.ok(lights >= 2 && darks >= 2, `all 模式必须亮暗各>=2 (light=${lights}, dark=${darks})`)
    }
  }

  // LLM returning 5 duplicate motionArchetypes & all-dark gets repaired cleanly
  const badVibes = [0, 1, 2, 3, 4].map((i) => ({
    id: `dup-${i}`,
    baseStyleId: 'apple_spatial',
    category: 'tech',
    title: `重复暗调风格${i}`,
    vibe: '暗场 · 极光',
    motionTag: '弹簧',
    motionArchetype: 'bento_spring',
    palette: ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8'],
  }))
  const fixedVibes = enforceVibeBatchDiversity(badVibes, { category: 'all', count: 5 })
  assert.equal(fixedVibes.length, 5)
  assert.equal(new Set(fixedVibes.map((s) => s.motionArchetype)).size, 5, '修正后 5 款 motionArchetype 必须互异')
  assert.ok(fixedVibes.filter((s) => isLightHex(s.palette[0])).length >= 2)
  assert.ok(fixedVibes.filter((s) => !isLightHex(s.palette[0])).length >= 2)

  // Verify generateIdeaSparks & generateVibeStyles run enforcement on LLM output
  const fakeLlmDup = {
    listProviders: () => [{ id: 'p', name: 'P' }],
    async prepareCall(cfg, sig, configure) {
      const next = configure({ maxTokens: cfg.maxTokens }, { provider: cfg.provider, id: cfg.model, name: 'Mock' })
      return Object.freeze({
        config: Object.freeze({ ...next, provider: cfg.provider, model: cfg.model }),
        async *stream() {
          const text = cfg.maxTokens >= 2000
            ? JSON.stringify({ styles: badVibes })
            : JSON.stringify({ sparks: badSparks })
          yield { type: 'text-delta', text }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      })
    },
  }
  const spOut = await generateIdeaSparks({ ctx: { get: (n) => (n === 'llm' ? fakeLlmDup : undefined) }, provider: 'p', model: 'm' })
  assert.equal(spOut.source, 'llm')
  assert.equal(new Set(spOut.sparks.map((s) => s.visualRef.composition)).size, 3)
  assert.ok(new Set(spOut.sparks.map((s) => s.heroType)).size >= 2)
  const vbOut = await generateVibeStyles({ ctx: { get: (n) => (n === 'llm' ? fakeLlmDup : undefined) }, provider: 'p', model: 'm', category: 'all' })
  assert.equal(vbOut.source, 'llm')
  assert.equal(new Set(vbOut.styles.map((s) => s.motionArchetype)).size, 5)
})

test('[SH6 & 6.2] sampleRef 追踪、FIDELITY.md 自动幂等回写、/story/sample-stats 与低兑现温和降权闭环', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dca-telemetry-'))
  try {
    const ws = join(tmpDir, 'workspace')
    const statsFile = join(tmpDir, 'sample-telemetry.json')
    mkdirSync(ws, { recursive: true })

    const parsed = parseFidelityMarkdown([
      '| 幕 | 项 | 脚本承诺 | 时间码 | 帧 | 结果 | 原因 |',
      '|---|---|---|---|---|---|---|',
      '| 全局 | 风格锚点 | 色盘主色 | 全片 | beats.png | 已兑现 | — |',
      '| sc-1 | 主动作 | 猫咪翻身 | 1.2s | b1.png | 未兑现 | 剪影失真 |',
      '| sc-1 | 运镜 | 环绕升镜 | 0-3s | b2.png | 未兑现 | 机位不动 |',
      '| sc-1 | 字卡 | 一句标题 | 2.0s | b3.png | 部分兑现 | 偏淡 |',
    ].join('\n'))
    assert.deepEqual(parsed, { fulfilled: 1, partial: 1, unfulfilled: 2, total: 4, ratio: 0.25 })

    const runtime = createHostRuntime({
      sampleStatsFilePath: statsFile,
      favoritesFilePath: join(tmpDir, 'favs.json'),
      processToken: 'tok-sh6',
      ctx: { get: () => undefined },
    })
    const routes = runtime.createRoutes()
    const bootRoute = routes.find((r) => r.path === '/code-animation/api/project/bootstrap')
    const stateRoute = routes.find((r) => r.path === '/code-animation/api/project/state')
    const sparksRoute = routes.find((r) => r.path === '/code-animation/api/story/sparks')
    const statsRoute = routes.find((r) => r.path === '/code-animation/api/story/sample-stats')
    assert.ok(statsRoute && statsRoute.auth === 'required')

    await invokeRoute(sparksRoute, {
      method: 'POST',
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-sh6', 'content-type': 'application/json' },
      body: { category: 'random' },
    })

    // Create 3 low-fidelity projects for motif-cat-righting (and 3 high-fidelity for motif-hue-wheel)
    const lowMd = [
      '| 幕 | 项 | 脚本承诺 | 时间码 | 帧 | 结果 | 原因 |',
      '|---|---|---|---|---|---|---|',
      '| sc-1 | 主动作 | 跃猫 | 1s | b1.png | 未兑现 | 像幼虫 |',
      '| sc-1 | 运镜 | 环绕 | 2s | b2.png | 未兑现 | 没动 |',
      '| sc-1 | 字卡 | 标题 | 3s | b3.png | 已兑现 | 可读 |',
    ].join('\n')
    const highMd = [
      '| 幕 | 项 | 脚本承诺 | 时间码 | 帧 | 结果 | 原因 |',
      '|---|---|---|---|---|---|---|',
      '| sc-1 | 主动作 | 轮盘 | 1s | b1.png | 已兑现 | 清晰 |',
      '| sc-1 | 运镜 | 切镜 | 2s | b2.png | 已兑现 | 利落 |',
    ].join('\n')

    for (let i = 1; i <= 3; i += 1) {
      const pid = `film-low-${i}`
      await invokeRoute(bootRoute, {
        method: 'POST',
        peer: { principal: { kind: 'owner' } },
        headers: { 'x-code-animation-token': 'tok-sh6', 'content-type': 'application/json' },
        body: {
          workspace: ws,
          projectRelDir: `projects/${pid}`,
          projectId: pid,
          title: `低兑现${i}`,
          sampleRef: {
            sparkId: `sp-low-${i}`, motifId: 'motif-cat-righting', heroType: 'organic',
            mechanismId: 'topo_morph', vibeId: 'vibe-bento-spatial', source: 'llm', edited: i === 1,
          },
          risks: ['organic_hero', 'dense_beats'],
        },
      })
      const fidPath = join(ws, 'projects', pid, 'out', 'FIDELITY.md')
      mkdirSync(join(ws, 'projects', pid, 'out'), { recursive: true })
      writeFileSync(fidPath, lowMd, 'utf8')
      // Call /project/state twice to verify idempotency
      await invokeRoute(stateRoute, {
        method: 'GET',
        url: `/code-animation/api/project/state?workspace=${encodeURIComponent(join(ws, 'projects', pid))}`,
        peer: { principal: { kind: 'owner' } },
        headers: { 'x-code-animation-token': 'tok-sh6' },
      })
      await invokeRoute(stateRoute, {
        method: 'GET',
        url: `/code-animation/api/project/state?workspace=${encodeURIComponent(join(ws, 'projects', pid))}`,
        peer: { principal: { kind: 'owner' } },
        headers: { 'x-code-animation-token': 'tok-sh6' },
      })
    }

    const hpId = 'film-high-1'
    await invokeRoute(bootRoute, {
      method: 'POST',
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-sh6', 'content-type': 'application/json' },
      body: {
        workspace: ws,
        projectRelDir: `projects/${hpId}`,
        projectId: hpId,
        title: '高兑现测试',
        sampleRef: { sparkId: 'sp-hi', motifId: 'motif-hue-wheel', heroType: 'geometric', mechanismId: 'split_shutter', source: 'llm', edited: false },
      },
    })
    mkdirSync(join(ws, 'projects', hpId, 'out'), { recursive: true })
    writeFileSync(join(ws, 'projects', hpId, 'out', 'FIDELITY.md'), highMd, 'utf8')
    await invokeRoute(stateRoute, {
      method: 'GET',
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(join(ws, 'projects', hpId))}`,
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-sh6' },
    })

    const statsRes = await invokeRoute(statsRoute, {
      method: 'GET',
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-sh6' },
    })
    assert.equal(statsRes.status, 200)
    const st = statsRes.json.stats
    assert.equal(st.rolls.sparks.total, 1)
    assert.equal(st.rolls.sparks.fallbackRate, 1)
    assert.equal(st.adoptions.totalProjects, 4)
    assert.equal(st.adoptions.editedCount, 1)
    assert.equal(st.fidelity.totalFilms, 4, '重复调用 /project/state 不得重复累加')
    assert.equal(st.fidelity.byMotif['motif-cat-righting'].films, 3)
    assert.equal(st.weightModifiers.motif['motif-cat-righting'], 0.5, '连续 3 个低兑现成片触发 0.5 温和降权')
    assert.equal(st.weightModifiers.motif['motif-hue-wheel'], undefined, '绝不对高兑现种子加权强化')
    assert.ok(SPARK_MOTIFS.some((m) => m.id === 'motif-cat-righting'), '降权不删除种子')

    // Client rawInput edit sets sampleRef.edited = true
    const { tests } = await loadClientBundle()
    const { controller } = makeControllerWith(tests)
    controller.applySparkToDraft({ id: 'sp-ed', motifId: 'motif-paper-lamp', heroType: 'object', prompt: '原句种子' }, { source: 'llm' })
    assert.equal(controller.getState().app.launchDraft.sampleRef.edited, false)
    controller.setDraftField('rawInput', '用户亲手改写后的需求')
    assert.equal(controller.getState().app.launchDraft.sampleRef.edited, true)
    controller.dispose()

    // Direct telemetry check
    const tel = createSampleTelemetry(statsFile)
    assert.equal(tel.getWeightModifiers().motif['motif-cat-righting'], 0.5)
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('[SH7] 兜底不自动预填 rawInput、带 seedText 兜底包含原词与具象主角、UI 含气质示意与严格 6 卡无嵌套 button', async () => {
  // 1) Server procedural fallback with valid seedText includes original keyword & concrete hero, zero boilerplate
  const seededCards = generateProceduralSparks({ seedText: '量子折纸', count: 3 })
  assert.equal(seededCards.length, 3)
  assert.equal(new Set(seededCards.map((c) => c.visualRef.composition)).size, 3)
  assert.ok(new Set(seededCards.map((c) => c.heroType)).size >= 2)
  for (const c of seededCards) {
    assert.ok(c.prompt.includes('量子折纸'), '带 seedText 的兜底卡必须包含用户原词')
    assert.ok(c.hero.includes('量子折纸'), '主角须具体化且关联用户原词')
    assert.equal(c.prompt.includes('静默蓄势登场'), false, '严禁空泛套话模板')
  }

  // Pure punctuation seedText falls back cleanly to real SPARK_MOTIFS
  const symCards = generateProceduralSparks({ seedText: '！？…', count: 3 })
  assert.equal(symCards.length, 3)
  assert.ok(symCards.every((c) => c.motifId && c.motifId.startsWith('motif-')), '无效词应直接回退真实精标种子池')

  // 2) Client rollIdeaSparks NEVER auto-applies procedural fallback to rawInput
  const { tests } = await loadClientBundle()
  const procFetch = async (url) => {
    const u = String(url)
    if (u.includes('/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-p' }) }
    if (u.includes('/story/sparks')) {
      return { ok: true, json: async () => ({ ok: true, source: 'procedural', modelLabel: '', sparks: seededCards }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }
  const { controller } = makeControllerWith(tests, { fetch: procFetch })
  const res = await controller.rollIdeaSparks()
  assert.equal(res.source, 'procedural')
  assert.equal(controller.getState().sparks.open, true)
  assert.equal(controller.getState().app.launchDraft.rawInput, '', 'SH7: procedural 兜底绝不自动预填 rawInput')

  // Launchpad DOM invariants
  const tree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  assert.equal(findNodes(tree, (n) => n.props && n.props['data-style-card']).length, 6, '[data-style-card] 必须严格等于 6')
  const disclaimers = findNodes(tree, (n) => n.props && n.props['data-preview-disclaimer'] === 'true')
  assert.ok(disclaimers.length >= 9, '脑洞卡(3)与画风卡(6)均须标注「气质示意」')
  assert.ok(textOf(disclaimers[0]).includes('气质示意'))

  // Ensure zero nested <button>
  function assertNoNestedButton(node, inBtn = false) {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) { node.forEach((c) => assertNoNestedButton(c, inBtn)); return }
    const isBtn = node.type === 'button'
    assert.equal(inBtn && isBtn, false, '严禁 <button> 嵌套 <button>')
    if (Array.isArray(node.children)) assertNoNestedButton(node.children, inBtn || isBtn)
    else if (node.props && node.props.children) assertNoNestedButton(node.props.children, inBtn || isBtn)
  }
  assertNoNestedButton(tree)

  // Client procedural seedText fallback check
  const cliSeed = tests.generateClientProceduralSparks({ seedText: '深海钟摆' })
  assert.equal(cliSeed.length, 3)
  assert.ok(cliSeed.every((c) => c.prompt.includes('深海钟摆') && !c.prompt.includes('静默蓄势登场')))
  const cliSym = tests.generateClientProceduralSparks({ seedText: '。！？' })
  assert.ok(cliSym.every((c) => c.motifId && c.motifId.startsWith('motif-')))
  controller.dispose()
})
