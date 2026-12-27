// ============================================================================
// tests/model-adapter-and-prompts.test.mjs · 模型自适应 + 提示词纯净度 + 灵感包 RAG
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildEmpiricalSoftHints, buildInspirationRagBlock, buildSilentModelGuidance, detectModelTier } from '../lib/model-adapter.js'
import { loadClientBundle, PLUGIN_ROOT } from './helpers.mjs'

const PROMPT_FILES = [
  'prompts/01-ideate-outline.md',
  'prompts/02-outline-to-script.md',
  'prompts/03-script-to-stage.md',
  'prompts/04-fast-track-direct.md',
  'prompts/05-pinpoint-revision.md',
]

test('[prompts] 5 套母本提示词与 UI 字典零旧枷锁残留、零工程黑话、零旧备份硬编码', async () => {
  const banned = ['createFGrid', 'vocab.json', 'seam_check', 'Seam Check', 'Provisional', 'Telemetry', '01_插件源码', 'P7.3']
  for (const rel of PROMPT_FILES) {
    const content = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    for (const term of banned) {
      assert.equal(content.includes(term), false, `${rel} 不应包含旧词汇 "${term}"`)
    }
  }
  const { tests } = await loadClientBundle()
  const zhText = JSON.stringify(tests.DICTS.zh)
  const bannedPatterns = [/\bP[0-7]\b/, /Seam Check/i, /Provisional/i, /Telemetry/i, /\bflash\b/i, /\bflagship\b/i, /旗舰模型/, /轻量模型/]
  for (const re of bannedPatterns) {
    assert.equal(re.test(zhText), false, `中文 UI 字典不应暴露工程/档位术语 ${re}`)
  }
})

test('[model-adapter] 后台静默区分旗舰全栈创作与轻量 stage-sdk.js 弹簧护航', () => {
  assert.equal(detectModelTier({ provider: 'deepseek', model: 'deepseek-flash' }), 'agile')
  assert.equal(detectModelTier({ provider: 'google', model: 'gemini-2.5-flash-lite' }), 'agile')
  assert.equal(detectModelTier({ provider: 'deepseek', model: 'deepseek-reasoner' }), 'flagship')
  assert.equal(detectModelTier({ provider: 'anthropic', model: 'claude-opus-4' }), 'flagship')
  assert.equal(detectModelTier(null), 'flagship')

  const agileGuide = buildSilentModelGuidance({ model: 'deepseek-flash' }, { phase: 'stage' })
  assert.ok(agileGuide.includes('stage-sdk.js'))
  assert.ok(agileGuide.includes('StageSDK.spring'))

  const flagshipGuide = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'stage' })
  assert.ok(flagshipGuide.includes('WebGL2'))
  assert.ok(flagshipGuide.includes('window.__STAGE__'))
})

test('[model-adapter] 拆片灵感调料包有包静默增效、无包零报错零打扰', () => {
  assert.equal(buildInspirationRagBlock(null, { styleId: 'apple_spatial', enabled: true }), '')
  assert.equal(buildInspirationRagBlock({ patterns: [{ id: 'p1', name: '扫光' }] }, { enabled: false }), '')

  const rich = buildInspirationRagBlock({
    patterns: [
      { id: 'P-light-sweep-guide', name: '边缘扫光引导', whenToUse: '主视觉揭晓时用光带引导视线', status: 'verified' },
    ],
    films: [{ filmId: 'apple_demo', learnings: ['高潮前留 1.5s 静默蓄势'] }],
    thresholds: { shotDurationRange: [1.5, 2.5], nearBlackMaxRatio: 0.35 },
  }, { styleId: 'apple_spatial', enabled: true })

  assert.ok(rich.includes('边缘扫光引导'))
  assert.ok(rich.includes('高潮前留 1.5s 静默蓄势'))
  assert.ok(rich.includes('1.5–2.5s'))
})

test('[prompt-composer] 客户端 composeStagePrompt 根据所选 modelSelection（含 modelName）匹配敏捷/全栈引导', async () => {
  const { tests } = await loadClientBundle()
  const proj = { ...tests.createEmptyProject('film-tier'), rawInput: '演示光线折射', projectRelDir: 'projects/film-tier' }

  const agilePrompt = tests.composeStagePrompt('stage', proj, {
    modelInfo: { provider: 'google', model: 'gemini-custom', modelName: 'Gemini Flash' },
  })
  assert.ok(agilePrompt.includes('stage-sdk.js'), '敏捷模型应注入 stage-sdk.js 脚手架引导')
  assert.ok(agilePrompt.includes('StageSDK.spring'))

  const flagshipPrompt = tests.composeStagePrompt('stage', proj, {
    modelInfo: { provider: 'deepseek-official', model: 'deepseek-reasoner', modelName: 'DeepSeek Reasoner' },
  })
  assert.ok(flagshipPrompt.includes('WebGL2'), '全栈模型应注入 WebGL2 创作授权引导')
  assert.ok(flagshipPrompt.includes('window.__STAGE__'))
})

test('[prompt-composer] 选中摇出的自定义 Vibe Motion styleSnapshot 时，全阶段完整注入色盘与运动物理基因', async () => {
  const { tests } = await loadClientBundle()
  const customSnap = {
    id: 'vibe-riso-test',
    baseStyleId: 'kinetic_editorial',
    category: 'analog',
    title: 'Riso 孔版弹跳',
    vibe: '粗纹暖纸 · 错版叠印 · 俏皮过冲',
    motionTag: '胶片抽帧',
    motionArchetype: 'riso_grain',
    palette: ['#F4EFE6', '#24305E', '#FF4D8D', '#00A6A6', '#F7C948'],
    visualWorldHint: '温暖棉麻粗纹纸上荧光粉青半透明叠印错位。',
    motionPhysicsHint: '主体采用 12fps 阶梯抽帧质感与 60fps 丝滑运镜形成反差。',
    cameraTransitionHint: '油墨套色层先错开再对齐显影下一幕。',
    typographyHint: '复古粗黑体带轻微双色套印投影。',
    soundHint: '复古印刷机轻响与温润木吉他拨弦。',
  }
  const proj = {
    ...tests.createEmptyProject('film-vibe-inject'),
    rawInput: '介绍一只会折纸的猫',
    projectRelDir: 'projects/film-vibe-inject',
    styleId: customSnap.id,
    styleSnapshot: customSnap,
    outline: { title: '折纸猫', chapters: [{ id: 'c1', title: '开场', summary: '猫折出翅膀', mood: '轻快', weight: 1 }] },
    script: { title: '折纸猫', scenes: [{ id: 's1', chapterTitle: '开场', estSeconds: 4, visualAction: '纸翼展开', onScreenText: '轻盈起飞' }] },
  }

  for (const kind of ['outline', 'script', 'stage', 'direct']) {
    const prompt = tests.composeStagePrompt(kind, proj, {})
    assert.ok(prompt.includes('Riso 孔版弹跳'), `${kind} 阶段必须注入自定义风格名`)
    assert.ok(prompt.includes('#FF4D8D'), `${kind} 阶段必须注入专属 5 色色盘`)
    assert.ok(prompt.includes('12fps 阶梯抽帧质感'), `${kind} 阶段必须注入 motionPhysicsHint`)
    assert.ok(prompt.includes('油墨套色层先错开'), `${kind} 阶段必须注入 cameraTransitionHint`)
    assert.ok(prompt.includes('复古粗黑体带轻微双色套印投影'), `${kind} 阶段必须注入 typographyHint`)
    assert.ok(prompt.includes('复古印刷机轻响'), `${kind} 阶段必须注入 soundHint`)
    assert.equal(prompt.includes('发布会巨幕'), false, `${kind} 阶段不得退化回默认发布会巨幕`)
  }
})

test('[v2.8-fidelity-loop] 清理伪硬规则、完整植入 H1–H9 闭环契约且双端模型分档仅对 agile/命中症状注入经验提示', async () => {
  // 1) All refactored prompt templates & flash skill files must be free of pseudo-hard thresholds and blanket motion bans
  const cleanedFiles = [
    'prompts/03-script-to-stage.md',
    'prompts/04-fast-track-direct.md',
    'prompts/05-pinpoint-revision.md',
    'skills/code-animation-flash/SKILL.md',
    'skills/code-animation-flash/references/spring-motion.md',
  ]
  const pseudoHardTerms = ['>= 85%', '>= 7:1', '>= 0.12s', '禁止匀速', '拒绝匀速', '拒绝死板线性匀速', 'spring_overshoot', '三大高维品质公理']
  for (const rel of cleanedFiles) {
    const content = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    for (const term of pseudoHardTerms) {
      assert.equal(content.includes(term), false, `${rel} 不得再保留伪硬规则或一刀切禁令 "${term}"`)
    }
  }

  // 2) Script template carries S1 density soft hint without rigid act-count lock
  const p02 = readFileSync(join(PLUGIN_ROOT, 'prompts/02-outline-to-script.md'), 'utf8')
  assert.ok(p02.includes('2–3 秒') && p02.includes('纯律动卡点片除外') && p02.includes('不限死固定套路'))

  // 3) Stage & direct templates carry H1–H9 loop contracts
  for (const rel of ['prompts/03-script-to-stage.md', 'prompts/04-fast-track-direct.md']) {
    const txt = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    for (const token of ['BUDGET.md', 'FIDELITY.md', '--stream-frames --beats', '--snapshot', '--compare-with latest', 'domTextIssues', '盲认', '本轮未做视觉验收', '成片高光时刻', '未兑现项或已知缺陷']) {
      assert.ok(txt.includes(token), `${rel} 必须包含闭环关键项 "${token}"`)
    }
  }
  const p05 = readFileSync(join(PLUGIN_ROOT, 'prompts/05-pinpoint-revision.md'), 'utf8')
  for (const token of ['{{STYLE_GUIDE}}', '--snapshot', '--at {{TIMECODE}} --compare-with latest', '严禁未经用户同意直接删除', 'FIDELITY.md', 'stage-export.mjs']) {
    assert.ok(p05.includes(token), `05-pinpoint-revision.md 必须包含 "${token}"`)
  }

  // 4) Dual-end M3 soft-hint alignment (host lib/model-adapter.js & client src/client/prompt-composer.js)
  const { tests } = await loadClientBundle()
  const proj = { ...tests.createEmptyProject('film-m3'), rawInput: '演示物理弹簧', projectRelDir: 'projects/film-m3' }

  const hostAgileStage = buildSilentModelGuidance({ model: 'deepseek-flash' }, { phase: 'stage' })
  const hostFlagshipStage = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'stage' })
  const hostFlagshipDirect = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'direct' })
  const hostFlagshipPinpointNoHit = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'pinpoint', pinpointContext: '把右上角徽章改成圆角' })
  const hostFlagshipPinpointHit = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'pinpoint', pinpointContext: '第 2 幕字卡被主角遮挡，而且暗调发闷' })

  assert.ok(hostAgileStage.includes('经验提示（参考用，可以不采纳，不需要解释）'))
  assert.ok(hostAgileStage.includes('--stream-frames --beats'))
  assert.equal(hostFlagshipStage.includes('经验提示'), false, 'flagship stage 阶段必须保持纯净创作自由')
  assert.equal(hostFlagshipDirect.includes('经验提示'), false, 'flagship direct 阶段必须保持纯净创作自由')
  assert.equal(hostFlagshipPinpointNoHit.includes('经验提示'), false, 'flagship pinpoint 未命中症状时不应塞入提示')
  assert.ok(hostFlagshipPinpointHit.includes('经验提示（参考用，可以不采纳，不需要解释）'))
  assert.ok(hostFlagshipPinpointHit.includes('字卡可读'))
  assert.ok(hostFlagshipPinpointHit.includes('亮度分层'))
  assert.equal(hostFlagshipPinpointHit.includes('构图推进'), false, '只应按需注入命中的症状提示')

  const clientAgileStage = tests.buildSilentGuidanceBlock({ model: 'gemini-flash' }, 'stage', proj, {})
  const clientFlagshipStage = tests.buildSilentGuidanceBlock({ model: 'claude-opus-4' }, 'stage', proj, {})
  const clientFlagshipPinpoint = tests.buildSilentGuidanceBlock({ model: 'claude-opus-4' }, 'pinpoint', proj, { pinpointContext: '画面太僵而且镜头一直不动' })
  assert.ok(clientAgileStage.includes('经验提示（参考用，可以不采纳，不需要解释）'))
  assert.equal(clientFlagshipStage.includes('经验提示'), false)
  assert.ok(clientFlagshipPinpoint.includes('运动质感'))
  assert.ok(clientFlagshipPinpoint.includes('构图推进'))
  assert.equal(buildEmpiricalSoftHints('outline'), '')
})
