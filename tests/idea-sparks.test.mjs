// ============================================================================
// tests/idea-sparks.test.mjs · 四维真随机熵源 × DSH ctx.llm 脑洞推演引擎测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHostRuntime } from '../lib/host-core.js'
import {
  extractSparksJson,
  generateProceduralSparks,
  VISUAL_REF_COMPOSITIONS,
} from '../lib/idea-sparks.js'
import { invokeRoute } from './helpers.mjs'

function makeMockLlmResult(sparks) {
  return JSON.stringify({ sparks })
}

test('[idea-sparks] POST /story/sparks 直连 ctx.llm（零 sessions.create）、推理模型选 low 且不传 temperature、完整保留 prepared.config', async () => {
  let sessionsCreateCalls = 0
  let capturedPrepareConfig = null
  let capturedConfigureResult = null
  let capturedStreamOptions = null
  let capturedUserPrompt = ''

  const sampleSparks = [
    {
      title: '浓缩坠入冰牛奶',
      tag: '流体冷知识',
      hook: '深褐浓缩撞入冰奶，流体涡环演完密度与扩散的舞蹈。',
      prompt: '一滴温热浓缩咖啡悬空坠落撞击冰奶液面，分裂出翻滚涡环与对流羽流，最后慢慢缠绕成云朵纹路静止。',
      styleId: 'custom_dna',
      customTone: '复古胶片、暖橙逆光、微距散景',
      aspectRatio: '16:9',
      durationFeel: '25',
      visualRef: {
        composition: 'fluid_nebula',
        palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'],
        motionNote: '微距流体 · 柔和散景',
      },
    },
    {
      title: '键帽多米诺城市',
      tag: '解压物理机关',
      hook: '一次清脆敲击唤醒整座键盘城市，键帽掀起弹性波浪。',
      prompt: '乳白机械键帽触底回弹推倒首排光柱，波浪沿等轴测街道错峰连锁倾覆，末枚键帽点亮全城暖灯。',
      styleId: 'kinetic_editorial',
      customTone: '奶油纸感、弹性撞色、复古海报',
      aspectRatio: '1:1',
      durationFeel: '25',
      visualRef: {
        composition: 'domino_cascade',
        palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'],
        motionNote: '物理连锁 · 弹簧过冲',
      },
    },
    {
      title: '黑胶声波峡谷',
      tag: '治愈光影剧场',
      hook: '老式唱针轻吻旋转黑胶沟槽，在起伏金波峡谷里散步。',
      prompt: '唱臂阻尼缓降轻落唱片沟槽，微距镜头穿梭于跃动的金色声波峡谷，乐句落幕化作满天余音微尘。',
      styleId: 'apple_spatial',
      customTone: '午夜墨蓝、黄铜微光、精密景深',
      aspectRatio: '9:16',
      durationFeel: '45',
      visualRef: {
        composition: 'wave_spectrum',
        palette: ['#0A101B', '#1A2438', '#D4A853', '#F5E6C4', '#60A5FA'],
        motionNote: '声波谐振 · 阻尼缓降',
      },
    },
  ]

  const fakeLlm = {
    listProviders: () => [{ id: 'deepseek-official', name: 'DeepSeek' }],
    listModels: async () => [{ id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' }],
    async prepareCall(config, signal, configure) {
      capturedPrepareConfig = { ...config }
      const modelInfo = {
        provider: config.provider,
        id: config.model,
        name: 'DeepSeek Reasoner',
        reasoning: {
          defaultEffort: 'high',
          efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }],
        },
      }
      const nextControls = configure({ maxTokens: config.maxTokens, temperature: 0.5 }, modelInfo)
      capturedConfigureResult = { ...nextControls }
      const resolvedConfig = Object.freeze({ ...nextControls, provider: config.provider, model: config.model })
      return Object.freeze({
        config: resolvedConfig,
        async *stream(options) {
          capturedStreamOptions = options
          capturedUserPrompt = options.messages[0].content[0].text
          // Verify prepared.config fields are preserved intact for callConfigEquals
          assert.equal(options.provider, resolvedConfig.provider)
          assert.equal(options.model, resolvedConfig.model)
          assert.equal(options.reasoningEffort, 'low')
          assert.equal('temperature' in options, false, '推理模型严禁携带 temperature')
          yield { type: 'text-delta', index: 0, text: makeMockLlmResult(sampleSparks) }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      })
    },
  }

  const fakeCtx = {
    get(name) {
      if (name === 'llm') return fakeLlm
      if (name === 'sessions') return { create() { sessionsCreateCalls += 1; throw new Error('严禁创建会话') } }
      return undefined
    },
  }

  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-sparks-test-'))
  const runtime = createHostRuntime({ ctx: fakeCtx, processToken: 'tok-sparks', sampleStatsFilePath: join(tmpStatsDir, 'stats.json') })
  const route = runtime.createRoutes().find((r) => r.path === '/code-animation/api/story/sparks')
  assert.ok(route, '必须注册 /code-animation/api/story/sparks')
  assert.equal(route.auth, 'required')

  const res = await invokeRoute(route, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-sparks', 'content-type': 'application/json' },
    body: {
      category: 'random',
      provider: 'deepseek-official',
      model: 'deepseek-reasoner',
      excludeTitles: ['旧片名甲', '旧片名乙'],
    },
  })

  assert.equal(res.status, 200)
  assert.equal(res.json.ok, true)
  assert.equal(res.json.source, 'llm')
  assert.equal(res.json.modelLabel, 'DeepSeek Reasoner')
  assert.equal(res.json.sparks.length, 3)
  assert.equal(sessionsCreateCalls, 0, '脑洞推演全程严禁调用 sessions.create')
  assert.equal(capturedPrepareConfig.provider, 'deepseek-official')
  assert.equal(capturedPrepareConfig.model, 'deepseek-reasoner')
  assert.equal(capturedConfigureResult.reasoningEffort, 'low')
  assert.equal('temperature' in capturedConfigureResult, false)
  assert.ok(capturedStreamOptions)
  assert.ok(capturedUserPrompt.includes('旧片名甲'), '必须把 excludeTitles 注入推演提示词防重复')

  for (const sp of res.json.sparks) {
    assert.ok(VISUAL_REF_COMPOSITIONS.includes(sp.visualRef.composition))
    assert.equal(sp.visualRef.palette.length, 5)
    for (const hex of sp.visualRef.palette) {
      assert.match(hex, /^#[0-9A-F]{6}$/)
    }
  }
})

test('[idea-sparks] 非推理模型设置 temperature: 0.9，并支持 fenced JSON 提取', async () => {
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
              sparks: [{ title: '光束折纸', tag: '光学实验', hook: '白光折出彩虹空间', prompt: '一束白光折纸展开成光谱空间', styleId: 'concept_morph', aspectRatio: '16:9', durationFeel: '25', visualRef: { composition: 'origami_morph', palette: ['#F3F7FB', '#18283B', '#2563EB', '#10B981', '#F97316'], motionNote: '折痕展开' } }],
            }) + '\n```',
          }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      })
    },
  }
  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-sparks-nr-'))
  const runtime = createHostRuntime({
    ctx: { get: (n) => (n === 'llm' ? nonReasoningLlm : undefined) },
    processToken: 'tok-nr',
    sampleStatsFilePath: join(tmpStatsDir, 'stats.json'),
  })
  const route = runtime.createRoutes().find((r) => r.path === '/code-animation/api/story/sparks')
  const res = await invokeRoute(route, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-nr', 'content-type': 'application/json' },
    body: { category: 'curious_science', seedText: '光与棱镜' },
  })
  assert.equal(res.status, 200)
  assert.equal(capturedTemp, 0.9, '非推理模型应设置 temperature: 0.9')
  assert.equal(res.json.source, 'llm')
  assert.equal(res.json.sparks.length, 3, '模型少于 3 项时应由程序化引擎自动补足至 3 张')
  assert.equal(res.json.sparks[0].title, '光束折纸')
  assert.equal(extractSparksJson('invalid text'), null)
})

test('[idea-sparks] 无 llm 或调用抛错时自动回退 generateProceduralSparks，多次真随机抽样不死循环', async () => {
  const tmpStatsDir = mkdtempSync(join(tmpdir(), 'dca-sparks-off-'))
  const statsPath = join(tmpStatsDir, 'stats.json')
  // Missing llm service
  const runtimeNoLlm = createHostRuntime({ ctx: { get: () => undefined }, processToken: 'tok-off', sampleStatsFilePath: statsPath })
  const routeNoLlm = runtimeNoLlm.createRoutes().find((r) => r.path === '/code-animation/api/story/sparks')
  const res1 = await invokeRoute(routeNoLlm, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-off', 'content-type': 'application/json' },
    body: { category: 'random' },
  })
  assert.equal(res1.status, 200)
  assert.equal(res1.json.ok, true)
  assert.equal(res1.json.source, 'procedural')
  assert.equal(res1.json.sparks.length, 3)

  // Erroring llm service falls back cleanly
  const runtimeErr = createHostRuntime({
    ctx: {
      get: (n) => (n === 'llm' ? { listProviders: () => [{ id: 'x', name: 'X' }], prepareCall: async () => { throw new Error('BOOM') } } : undefined),
    },
    processToken: 'tok-err',
    sampleStatsFilePath: statsPath,
  })
  const routeErr = runtimeErr.createRoutes().find((r) => r.path === '/code-animation/api/story/sparks')
  const res2 = await invokeRoute(routeErr, {
    method: 'POST',
    peer: { principal: { kind: 'owner' } },
    headers: { 'x-code-animation-token': 'tok-err', 'content-type': 'application/json' },
    body: { category: 'kinetic_contraption', provider: 'x', model: 'm1' },
  })
  assert.equal(res2.status, 200)
  assert.equal(res2.json.source, 'procedural')
  assert.equal(res2.json.sparks.length, 3)

  // Entropy check across repeated procedural rolls
  const titleSets = new Set()
  for (let i = 0; i < 6; i += 1) {
    const batch = generateProceduralSparks({ category: 'random', count: 3 })
    assert.equal(batch.length, 3)
    const titles = batch.map((s) => s.title)
    assert.equal(new Set(titles).size, 3, '同一批 3 张卡必须互不重复')
    titleSets.add(titles.sort().join('|'))
  }
  assert.ok(titleSets.size >= 3, '连续多次真随机抽样应呈现丰富多样性而非固定死循环')
})
