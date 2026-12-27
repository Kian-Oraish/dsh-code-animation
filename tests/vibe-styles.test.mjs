// ============================================================================
// tests/vibe-styles.test.mjs · Vibe Motion 画风推演引擎 + 母本库 + 元数据持久化测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHostRuntime } from '../lib/host-core.js'
import {
  extractVibeStylesJson,
  generateProceduralVibeStyles,
  isLightHex,
  VIBE_CATEGORIES,
  VIBE_MOTION_ARCHETYPES,
  VIBE_MOTION_POOL,
} from '../lib/vibe-styles.js'
import { invokeRoute } from './helpers.mjs'

test('[vibe-styles] 内置母本库 >= 24 款，覆盖全部 5 分类与 10 种 motionArchetype 且亮暗均衡', () => {
  assert.ok(VIBE_MOTION_POOL.length >= 24, `母本库应至少 24 款，当前 ${VIBE_MOTION_POOL.length}`)
  assert.equal(VIBE_MOTION_ARCHETYPES.length, 10)
  const cats = new Set(VIBE_MOTION_POOL.map((s) => s.category))
  for (const c of VIBE_CATEGORIES) {
    if (c.id === 'all') continue
    assert.ok(cats.has(c.id), `母本库应覆盖分类 ${c.id}`)
  }
  const archs = new Set(VIBE_MOTION_POOL.map((s) => s.motionArchetype))
  for (const a of VIBE_MOTION_ARCHETYPES) {
    assert.ok(archs.has(a), `母本库应覆盖母本原型 ${a}`)
  }
  const lightCount = VIBE_MOTION_POOL.filter((s) => isLightHex(s.palette[0])).length
  const darkCount = VIBE_MOTION_POOL.length - lightCount
  assert.ok(lightCount >= 8 && darkCount >= 8, `应同时包含充足亮场与暗场母本 (light=${lightCount}, dark=${darkCount})`)
})

test('[vibe-styles] POST /story/vibe-styles 直连 ctx.llm（零 sessions.create）、推理模型选 low 且禁 temperature、支持 matchIdea 与去重', async () => {
  let sessionsCreateCalls = 0
  let capturedPrepareConfig = null
  let capturedConfigureResult = null
  let capturedUserPrompt = ''

  const sampleStyles = [
    {
      id: 'vibe-ru-kiln',
      baseStyleId: 'shader_cinema',
      category: 'art',
      title: '汝窑天青流釉',
      vibe: '天青温润 · 开片金丝 · 缓流定格',
      motionTag: '流釉缓停',
      motionArchetype: 'ink_kintsugi',
      palette: ['#E8EFEA', '#3B4F4B', '#8AB0AB', '#C8A15A', '#263331'],
      visualWorldHint: '天青瓷釉微距曲面，柔和自然天光映出细腻开片纹路。',
      motionPhysicsHint: '长尾阻尼缓出，金丝沿着裂纹如墨水渗流般一笔延伸。',
      cameraTransitionHint: '微距滑轨横掠瓷面切入下一器物视角。',
      typographyHint: '纤细宋刻标题疏朗落款。',
      soundHint: '清冽瓷磬余音叠加轻柔水滴共鸣。',
    },
    {
      id: 'vibe-kiln-bento',
      baseStyleId: 'apple_spatial',
      category: 'tech',
      title: '窑火空间展台',
      vibe: '深炭陶土 · 暖金卡槽 · 指数急停',
      motionTag: '高阻尼急停',
      motionArchetype: 'bento_spring',
      palette: ['#131110', '#292320', '#D97736', '#F4EAE0', '#8FB2A8'],
      visualWorldHint: '暗调博物馆玻璃展柜陈列温润青瓷碎片。',
      motionPhysicsHint: '采用指数急停 cubic-bezier(0.16, 1, 0.3, 1)，卡槽错峰 0.1s 落位。',
      cameraTransitionHint: '单卡放大推镜接管视口。',
      typographyHint: '干净无衬线短标题垂直浮现。',
      soundHint: '低沉窑炉环境音与玻璃轻叩声。',
    },
    {
      id: 'vibe-kiln-riso',
      baseStyleId: 'kinetic_editorial',
      category: 'analog',
      title: '青瓷孔版手册',
      vibe: '棉麻粗纸 · 错版叠印 · 俏皮抽帧',
      motionTag: '胶片抽帧',
      motionArchetype: 'riso_grain',
      palette: ['#F5F0E6', '#223843', '#4EA699', '#D77A61', '#E0B04B'],
      visualWorldHint: '手工纸纹叠印图谱风格。',
      motionPhysicsHint: '局部 12fps 抽帧与 60fps 运镜形成节奏反差。',
      cameraTransitionHint: '套色层先错开再骤然对齐换景。',
      typographyHint: '粗黑体配等宽编号角标。',
      soundHint: '轻快纸张翻动与手鼓节拍。',
    },
    {
      id: 'vibe-kiln-grid',
      baseStyleId: 'precision_geek',
      category: 'geo',
      title: '器型拓扑网格',
      vibe: '深海蓝图 · 旋转剖面 · 精确变形',
      motionTag: '拓扑变形',
      motionArchetype: 'topo_geometry',
      palette: ['#0B1726', '#16304B', '#67E8F9', '#FDE68A', '#F8FAFC'],
      visualWorldHint: '坐标线框演绎拉坯曲率演化。',
      motionPhysicsHint: '连续参数样条插值形变无顿挫。',
      cameraTransitionHint: '俯仰切换从二维剖面拉升至三维。',
      typographyHint: '等宽数据标注随曲线高亮淡入。',
      soundHint: '清透合成器琶音。',
    },
    {
      id: 'vibe-kiln-shutter',
      baseStyleId: 'apple_spatial',
      category: 'analog',
      title: '博物胶片慢镜',
      vibe: '暖棕暗角 · 柔焦散景 · 呼吸慢移',
      motionTag: '慢门呼吸',
      motionArchetype: 'film_shutter',
      palette: ['#1B1714', '#332B24', '#C69C6D', '#89A8A2', '#F3E9DC'],
      visualWorldHint: '35mm 纪录片银盐影调。',
      motionPhysicsHint: '沉稳慢速缓动拒绝急躁弹跳。',
      cameraTransitionHint: '快门叶片开合自然转场。',
      typographyHint: '典雅衬线居中字幕。',
      soundHint: '老相机快门轻响与温暖弦乐。',
    },
  ]

  const fakeLlm = {
    listProviders: () => [{ id: 'deepseek-official', name: 'DeepSeek' }],
    listModels: async () => [{ id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' }],
    async prepareCall(config, signal, configure) {
      capturedPrepareConfig = { ...config }
      const next = configure(
        { maxTokens: config.maxTokens, temperature: 0.4 },
        {
          provider: config.provider,
          id: config.model,
          name: 'DeepSeek Reasoner',
          reasoning: { defaultEffort: 'high', efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] },
        },
      )
      capturedConfigureResult = { ...next }
      const resolvedConfig = Object.freeze({ ...next, provider: config.provider, model: config.model })
      return Object.freeze({
        config: resolvedConfig,
        async *stream(options) {
          capturedUserPrompt = options.messages[0].content[0].text
          assert.equal(options.reasoningEffort, 'low')
          assert.equal('temperature' in options, false, '推理模型严禁携带 temperature')
          yield { type: 'text-delta', index: 0, text: JSON.stringify({ styles: sampleStyles }) }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      })
    },
  }

  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-vibe-stats-'))
  const runtime = createHostRuntime({
    ctx: {
      get(name) {
        if (name === 'llm') return fakeLlm
        if (name === 'sessions') return { create() { sessionsCreateCalls += 1; throw new Error('严禁创建会话') } }
        return undefined
      },
    },
    processToken: 'tok-vibe',
    sampleStatsFilePath: join(tmpStatsDir, 'stats.json'),
  })
  const route = runtime.createRoutes().find((r) => r.path === '/code-animation/api/story/vibe-styles')
  assert.ok(route, '必须注册 /code-animation/api/story/vibe-styles')
  assert.equal(route.auth, 'required')

  const res = await invokeRoute(route, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-vibe', 'content-type': 'application/json' },
    body: {
      category: 'all',
      matchIdea: true,
      seedText: '宋代汝窑开片与釉色呼吸',
      provider: 'deepseek-official',
      model: 'deepseek-reasoner',
      excludeIds: ['vibe-old-1'],
      excludeTitles: ['旧风格甲'],
    },
  })

  assert.equal(res.status, 200)
  assert.equal(res.json.ok, true)
  assert.equal(res.json.source, 'llm')
  assert.equal(res.json.matchIdea, true)
  assert.equal(res.json.modelLabel, 'DeepSeek Reasoner')
  assert.equal(res.json.styles.length, 5)
  assert.equal(sessionsCreateCalls, 0, '画风推演严禁调用 sessions.create')
  assert.equal(capturedPrepareConfig.provider, 'deepseek-official')
  assert.equal(capturedConfigureResult.reasoningEffort, 'low')
  assert.equal('temperature' in capturedConfigureResult, false)
  assert.ok(capturedUserPrompt.includes('宋代汝窑开片与釉色呼吸'), 'matchIdea 必须携带用户题材文本')
  assert.ok(capturedUserPrompt.includes('旧风格甲'), '必须注入 excludeTitles 去重')
  assert.equal(res.json.styles[0].title, '汝窑天青流釉')
  for (const st of res.json.styles) {
    assert.ok(VIBE_MOTION_ARCHETYPES.includes(st.motionArchetype))
    assert.equal(st.palette.length, 5)
    assert.ok(st.motionPhysicsHint.length > 4)
  }
})

test('[vibe-styles] 非推理模型设 temperature: 0.9，且支持 fenced JSON 提取与自动补足 5 款', async () => {
  let capturedTemp = null
  const nonReasoningLlm = {
    listProviders: () => [{ id: 'openai', name: 'OpenAI' }],
    listModels: async () => [{ id: 'gpt-4o-mini', name: 'GPT-4o Mini' }],
    async prepareCall(config, signal, configure) {
      const next = configure({ maxTokens: config.maxTokens }, { provider: config.provider, id: config.model, name: 'GPT-4o Mini' })
      capturedTemp = next.temperature
      const resolvedConfig = Object.freeze({ ...next, provider: config.provider, model: config.model })
      return Object.freeze({
        config: resolvedConfig,
        async *stream() {
          yield {
            type: 'text-delta',
            index: 0,
            text: '```json\n' + JSON.stringify({
              styles: [{
                id: 'vibe-one',
                baseStyleId: 'precision_geek',
                category: 'tech',
                title: '单款演示风格',
                vibe: '极简网格 · 利落弹簧 · 通透留白',
                motionTag: '刚性弹簧',
                motionArchetype: 'linear_beam',
                palette: ['#0A0D14', '#161F30', '#38BDF8', '#E2E8F0', '#F472B6'],
                visualWorldHint: '暗调网格空间。',
                motionPhysicsHint: '高刚度弹簧无拖拽。',
                cameraTransitionHint: '细光束切镜。',
                typographyHint: '无衬线利落切入。',
                soundHint: '清脆脉冲音。',
              }],
            }) + '\n```',
          }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      })
    },
  }
  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-vibe-nr-'))
  const runtime = createHostRuntime({
    ctx: { get: (n) => (n === 'llm' ? nonReasoningLlm : undefined) },
    processToken: 'tok-vibe-nr',
    sampleStatsFilePath: join(tmpStatsDir, 'stats.json'),
  })
  const route = runtime.createRoutes().find((r) => r.path === '/code-animation/api/story/vibe-styles')
  const res = await invokeRoute(route, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-vibe-nr', 'content-type': 'application/json' },
    body: { category: 'tech' },
  })
  assert.equal(res.status, 200)
  assert.equal(capturedTemp, 0.9)
  assert.equal(res.json.source, 'llm')
  assert.equal(res.json.styles.length, 5)
  assert.equal(res.json.styles[0].title, '单款演示风格')
  assert.equal(extractVibeStylesJson('not json'), null)
})

test('[vibe-styles] 无 llm 或抛错时离线兜底稳定返回 5 款不重复 Vibe Motion，且 project.json 完整持久化 styleSnapshot', async () => {
  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-vibe-off-'))
  const statsPath = join(tmpStatsDir, 'stats.json')
  const runtimeNoLlm = createHostRuntime({ ctx: { get: () => undefined }, processToken: 'tok-vibe-off', sampleStatsFilePath: statsPath })
  const routes = runtimeNoLlm.createRoutes()
  const vibeRoute = routes.find((r) => r.path === '/code-animation/api/story/vibe-styles')
  const res1 = await invokeRoute(vibeRoute, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-vibe-off', 'content-type': 'application/json' },
    body: { category: 'all' },
  })
  assert.equal(res1.status, 200)
  assert.equal(res1.json.source, 'procedural')
  assert.equal(res1.json.styles.length, 5)

  const errRuntime = createHostRuntime({
    ctx: { get: (n) => (n === 'llm' ? { listProviders: () => [{ id: 'p', name: 'P' }], prepareCall: async () => { throw new Error('TIMEOUT') } } : undefined) },
    processToken: 'tok-vibe-err',
    sampleStatsFilePath: statsPath,
  })
  const errRoute = errRuntime.createRoutes().find((r) => r.path === '/code-animation/api/story/vibe-styles')
  const res2 = await invokeRoute(errRoute, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-vibe-err', 'content-type': 'application/json' },
    body: { category: 'analog', provider: 'p', model: 'm' },
  })
  assert.equal(res2.status, 200)
  assert.equal(res2.json.source, 'procedural')
  assert.equal(res2.json.styles.length, 5)
  assert.ok(res2.json.styles.every((s) => s.category === 'analog'))

  // Diversity check across repeated rolls
  const sigs = new Set()
  for (let i = 0; i < 6; i += 1) {
    const batch = generateProceduralVibeStyles({ category: 'all', count: 5 })
    assert.equal(batch.length, 5)
    assert.equal(new Set(batch.map((s) => s.id)).size, 5)
    sigs.add(batch.map((s) => s.id).sort().join('|'))
  }
  assert.ok(sigs.size >= 3, '连续多次真随机抽取应呈现丰富组合')

  // Persistence check: bootstrap -> meta -> list round-trips styleSnapshot
  const ws = mkdtempSync(join(tmpdir(), 'dca-vibe-meta-'))
  try {
    const chosen = res1.json.styles[0]
    const bootRoute = routes.find((r) => r.path === '/code-animation/api/project/bootstrap')
    const listRoute = routes.find((r) => r.path === '/code-animation/api/project/list')
    const bootRes = await invokeRoute(bootRoute, {
      method: 'POST',
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-vibe-off', 'content-type': 'application/json' },
      body: {
        workspace: ws,
        projectRelDir: 'projects/film-vibe-1',
        projectId: 'film-vibe-1',
        title: '测试风格基因项目',
        styleId: chosen.id,
        styleSnapshot: chosen,
      },
    })
    assert.equal(bootRes.status, 200)
    const metaDisk = JSON.parse(readFileSync(join(ws, 'projects/film-vibe-1/stage/project.json'), 'utf8'))
    assert.equal(metaDisk.styleSnapshot.id, chosen.id)
    assert.equal(metaDisk.styleSnapshot.motionTag, chosen.motionTag)
    assert.equal(metaDisk.styleSnapshot.motionPhysicsHint, chosen.motionPhysicsHint)

    const listRes = await invokeRoute(listRoute, {
      method: 'GET',
      url: `/code-animation/api/project/list?workspace=${encodeURIComponent(ws)}`,
      peer: { principal: { kind: 'owner' } },
      headers: { 'x-code-animation-token': 'tok-vibe-off' },
    })
    assert.equal(listRes.status, 200)
    assert.equal(listRes.json.projects.length, 1)
    assert.equal(listRes.json.projects[0].styleSnapshot.id, chosen.id)
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})
