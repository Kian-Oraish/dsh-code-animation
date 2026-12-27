// ============================================================================
// tests/narrative-focal-guidance.test.mjs · v2.12 人类靶心叙事引导、唯一名场面与反伪金句测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  enforceSingleClimaxChapters,
  enforceSingleClimaxScenes,
  normalizeAltAngles,
  normalizeOutline,
  normalizeScript,
  readStoryAssets,
  saveStoryAsset,
} from '../lib/story-engine.js'
import { buildSilentModelGuidance } from '../lib/model-adapter.js'
import { findNodes, loadClientBundle, makeControllerWith, makeReactStub, PLUGIN_ROOT, textOf } from './helpers.mjs'

function makeStatefulReactStub() {
  const base = makeReactStub()
  const states = []
  const refs = []
  let sIdx = 0
  let rIdx = 0
  return {
    ...base,
    useState(initial) {
      const idx = sIdx++
      if (!(idx in states)) {
        states[idx] = typeof initial === 'function' ? initial() : initial
      }
      return [
        states[idx],
        (next) => { states[idx] = typeof next === 'function' ? next(states[idx]) : next },
      ]
    },
    useRef(initial) {
      const idx = rIdx++
      if (!(idx in refs)) refs[idx] = { current: initial }
      return refs[idx]
    },
    resetRenderCursor() {
      sIdx = 0
      rIdx = 0
    },
  }
}

function assertNoNestedInteractive(node, inButton = false, inLabel = false) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const child of node) assertNoNestedInteractive(child, inButton, inLabel)
    return
  }
  const isBtn = node.type === 'button'
  const isLbl = node.type === 'label'
  if (isBtn && inButton) assert.fail('严禁 <button> 嵌套 <button>')
  if (isBtn && inLabel) assert.fail('严禁 <button> 嵌套在 <label> 内')
  const children = node.children || (node.props && node.props.children)
  assertNoNestedInteractive(children, inButton || isBtn, inLabel || isLbl)
}

function countClimax(list) {
  return (Array.isArray(list) ? list : []).filter((it) => it && it.isClimax === true).length
}

test('[v2.12-invariant] 三端同构唯一名场面不变量覆盖未标/多标/单章/双章/五章与脚本继承及留白保护', async () => {
  const { tests } = await loadClientBundle()

  const outlineFns = [
    ['lib.normalizeOutline', (raw) => normalizeOutline(raw)],
    ['store.sanitizeOutlineObj', (raw) => tests.sanitizeOutlineObj(raw, 'apple_spatial')],
    ['live.normalizeClientOutline', (raw) => tests.normalizeClientOutline(raw, 'apple_spatial')],
  ]
  const scriptFns = [
    ['lib.normalizeScript', (raw) => normalizeScript(raw)],
    ['store.sanitizeScriptObj', (raw) => tests.sanitizeScriptObj(raw, 'apple_spatial')],
    ['live.normalizeClientScript', (raw) => tests.normalizeClientScript(raw, 'apple_spatial')],
  ]

  // Outline: 1/2/3/5 chapters unmarked (equal & unequal weights) + multiple marked
  const outlineCases = [
    {
      name: '单章未标',
      expectedIdx: 0,
      chapters: [{ id: 'c1', title: '唯一章', summary: '单章演绎', weight: 1 }],
    },
    {
      name: '双章等权未标取第2章',
      expectedIdx: 1,
      chapters: [
        { id: 'c1', title: '铺垫', summary: '引入', weight: 1 },
        { id: 'c2', title: '反转', summary: '高光', weight: 1 },
      ],
    },
    {
      name: '三章等权未标取倒数第2章',
      expectedIdx: 1,
      chapters: [
        { id: 'c1', title: '一', summary: '破题', weight: 1 },
        { id: 'c2', title: '二', summary: '核心', weight: 1 },
        { id: 'c3', title: '三', summary: '余韵', weight: 1 },
      ],
    },
    {
      name: '五章不等权未标取最高weight并列靠后',
      expectedIdx: 3,
      chapters: [
        { id: 'c1', title: '一', summary: 'a', weight: 1 },
        { id: 'c2', title: '二', summary: 'b', weight: 2 },
        { id: 'c3', title: '三', summary: 'c', weight: 1 },
        { id: 'c4', title: '四', summary: 'd', weight: 2 },
        { id: 'c5', title: '五', summary: 'e', weight: 1 },
      ],
    },
    {
      name: '多章误标取weight最高且并列靠后',
      expectedIdx: 2,
      chapters: [
        { id: 'c1', title: '一', summary: 'a', weight: 1, isClimax: true },
        { id: 'c2', title: '二', summary: 'b', weight: 2.5, isClimax: true },
        { id: 'c3', title: '三', summary: 'c', weight: 2.5, isClimax: true },
        { id: 'c4', title: '四', summary: 'd', weight: 3, isClimax: false },
      ],
    },
  ]

  for (const [fnName, fn] of outlineFns) {
    for (const tc of outlineCases) {
      const out = fn({
        title: '测试片',
        corePoint: '核心一句话',
        peakMoment: '高光瞬间',
        altAngles: [
          { id: 'a1', label: '痛点切口', angle: '先展示混乱再收束' },
          { id: 'a2', label: '微观切口', angle: '从内部零件切入' },
          { id: 'a3', label: '超量切口', angle: '应当被截断丢弃' },
          { label: '', angle: '' },
        ],
        chapters: tc.chapters,
      })
      assert.equal(countClimax(out.chapters), 1, `${fnName} · ${tc.name} 必须有且仅有 1 章 isClimax`)
      assert.equal(out.chapters[tc.expectedIdx].isClimax, true, `${fnName} · ${tc.name} 选中索引应为 ${tc.expectedIdx}`)
      assert.ok(out.chapters[tc.expectedIdx].role.length > 0, `${fnName} · ${tc.name} 名场面章未填 role 时应补默认`)
      assert.equal(out.altAngles.length, 2, `${fnName} · altAngles 最多保留 2 项`)
      assert.equal(out.corePoint, '核心一句话')
      assert.equal(out.peakMoment, '高光瞬间')
    }
  }

  // Script: unmarked (by role / count) + multiple marked + empty onScreenText preserved
  const scriptCases = [
    {
      name: '单幕未标',
      expectedIdx: 0,
      scenes: [{ id: 's1', chapterTitle: '一', estSeconds: 4, visualAction: '开场', onScreenText: '' }],
    },
    {
      name: '双幕未标取第2幕',
      expectedIdx: 1,
      scenes: [
        { id: 's1', chapterTitle: '蓄势', estSeconds: 3, visualAction: '蓄力', onScreenText: '' },
        { id: 's2', chapterTitle: '落地', estSeconds: 4, visualAction: '展开', onScreenText: '点睛' },
      ],
    },
    {
      name: '五幕未标优先匹配role含高潮',
      expectedIdx: 1,
      scenes: [
        { id: 's1', chapterTitle: '破题', role: '引入', estSeconds: 3, visualAction: 'a', onScreenText: '' },
        { id: 's2', chapterTitle: '爆发', role: '名场面爆发', estSeconds: 4, visualAction: 'b', onScreenText: '反转' },
        { id: 's3', chapterTitle: '展开', role: '延展', estSeconds: 5, visualAction: 'c', onScreenText: '' },
        { id: 's4', chapterTitle: '收束', role: '整理', estSeconds: 3, visualAction: 'd', onScreenText: '' },
        { id: 's5', chapterTitle: '落版', role: '余韵', estSeconds: 3, visualAction: 'e', onScreenText: '结束' },
      ],
    },
    {
      name: '五幕无role未标取倒数第2幕',
      expectedIdx: 3,
      scenes: [
        { id: 's1', chapterTitle: '一', estSeconds: 3, visualAction: 'a', onScreenText: '' },
        { id: 's2', chapterTitle: '二', estSeconds: 3, visualAction: 'b', onScreenText: '' },
        { id: 's3', chapterTitle: '三', estSeconds: 3, visualAction: 'c', onScreenText: '' },
        { id: 's4', chapterTitle: '四', estSeconds: 3, visualAction: 'd', onScreenText: '核心' },
        { id: 's5', chapterTitle: '五', estSeconds: 3, visualAction: 'e', onScreenText: '' },
      ],
    },
    {
      name: '多幕误标取estSeconds最长并列靠后',
      expectedIdx: 2,
      scenes: [
        { id: 's1', chapterTitle: '一', estSeconds: 3, visualAction: 'a', onScreenText: '', isClimax: true },
        { id: 's2', chapterTitle: '二', estSeconds: 6, visualAction: 'b', onScreenText: 'b', isClimax: true },
        { id: 's3', chapterTitle: '三', estSeconds: 6, visualAction: 'c', onScreenText: '', isClimax: true },
      ],
    },
  ]

  for (const [fnName, fn] of scriptFns) {
    for (const tc of scriptCases) {
      const out = fn({
        title: '脚本测试',
        scenes: tc.scenes,
      })
      assert.equal(countClimax(out.scenes), 1, `${fnName} · ${tc.name} 必须有且仅有 1 幕 isClimax`)
      assert.equal(out.scenes[tc.expectedIdx].isClimax, true, `${fnName} · ${tc.name} 选中索引应为 ${tc.expectedIdx}`)
      for (let i = 0; i < tc.scenes.length; i += 1) {
        if (tc.scenes[i].onScreenText === '') {
          assert.equal(out.scenes[i].onScreenText, '', `${fnName} · 空 onScreenText 绝不得被填充成默认废话`)
        }
      }
    }
  }

  // Exported helper sanity checks
  assert.equal(normalizeAltAngles(['一个纯字符串切口']).length, 1)
  assert.equal(countClimax(enforceSingleClimaxChapters([{ weight: 1 }, { weight: 1 }, { weight: 1 }])), 1)
  assert.equal(countClimax(enforceSingleClimaxScenes([{ estSeconds: 3 }, { estSeconds: 3 }])), 1)

  // saveStoryAsset & readStoryAssets auto-inherit corePoint / peakMoment from OUTLINE.json
  const ws = mkdtempSync(join(tmpdir(), 'dca-focal-inherit-'))
  try {
    saveStoryAsset(ws, 'outline', {
      title: '反重力咖啡杯',
      corePoint: '一杯咖啡悬停半空，提醒你慢下来喘口气',
      peakMoment: '最后一滴水珠逆流回到杯口并冻结出彩虹光环',
      chapters: [
        { id: 'c1', title: '忙碌清晨', summary: '桌面震动', weight: 1 },
        { id: 'c2', title: '时间悬停', summary: '液滴逆流', weight: 2, isClimax: true },
      ],
    })
    const savedSc = saveStoryAsset(ws, 'script', {
      title: '反重力咖啡杯',
      scenes: [
        { id: 's1', chapterTitle: '忙碌清晨', estSeconds: 3, visualAction: '桌面震动', onScreenText: '' },
        { id: 's2', chapterTitle: '时间悬停', estSeconds: 5, visualAction: '液滴逆流', onScreenText: '慢下来', contrastSetup: '全静音骤停 0.4s', isClimax: true },
      ],
    })
    assert.equal(savedSc.data.corePoint, '一杯咖啡悬停半空，提醒你慢下来喘口气')
    assert.equal(savedSc.data.peakMoment, '最后一滴水珠逆流回到杯口并冻结出彩虹光环')
    assert.equal(savedSc.data.scenes[0].onScreenText, '')
    assert.equal(savedSc.data.scenes[1].contrastSetup, '全静音骤停 0.4s')

    const loaded = readStoryAssets(ws)
    assert.equal(loaded.script.corePoint, savedSc.data.corePoint)
    assert.equal(loaded.script.peakMoment, savedSc.data.peakMoment)
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})

test('[v2.12-prompts] 全链路提示词与双端模型护航植入靶心、反差、反伪金句与 H4/H5 核验行', async () => {
  const p01 = readFileSync(join(PLUGIN_ROOT, 'prompts/01-ideate-outline.md'), 'utf8')
  const p02 = readFileSync(join(PLUGIN_ROOT, 'prompts/02-outline-to-script.md'), 'utf8')
  const p03 = readFileSync(join(PLUGIN_ROOT, 'prompts/03-script-to-stage.md'), 'utf8')
  const p04 = readFileSync(join(PLUGIN_ROOT, 'prompts/04-fast-track-direct.md'), 'utf8')

  for (const tok of ['corePoint', 'peakMoment', 'isClimax', 'altAngles', '朋友复述测试', '无情删减测试']) {
    assert.ok(p01.includes(tok), `01-ideate-outline.md 必须包含 ${tok}`)
  }
  for (const tok of ['corePoint', 'peakMoment', 'isClimax', 'contrastSetup', 'onScreenText": ""', '反伪金句']) {
    assert.ok(p02.includes(tok), `02-outline-to-script.md 必须包含 ${tok}`)
  }
  for (const tok of ['核心重点与名场面', 'isClimax: true', '哪一帧/哪一幕看起来是全片最高光名场面']) {
    assert.ok(p03.includes(tok), `03-script-to-stage.md 必须包含 ${tok}`)
    assert.ok(p04.includes(tok), `04-fast-track-direct.md 必须包含 ${tok}`)
  }
  for (const tok of ['corePoint', 'peakMoment', 'altAngles', 'contrastSetup', '反伪金句']) {
    assert.ok(p04.includes(tok), `04-fast-track-direct.md 必须包含 ${tok}`)
  }

  // Model guidance (both host & client) removed old "1 句 <=14 字屏幕金句" per-scene bait
  const hostAgileOutline = buildSilentModelGuidance({ model: 'deepseek-flash' }, { phase: 'outline' })
  const hostAgileScript = buildSilentModelGuidance({ model: 'deepseek-flash' }, { phase: 'script' })
  const hostFlagshipOutline = buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'outline' })
  assert.equal(hostAgileOutline.includes('1 句 <=14 字屏幕金句'), false)
  assert.ok(hostAgileScript.includes('大胆留空 ""') && hostAgileScript.includes('伪金句'))
  assert.ok(hostFlagshipOutline.includes('corePoint') && hostFlagshipOutline.includes('peakMoment'))

  const { tests } = await loadClientBundle()
  const proj = tests.createEmptyProject('film-v212')
  const clientAgileScript = tests.buildSilentGuidanceBlock({ model: 'gemini-flash' }, 'script', proj, {})
  const clientFlagshipOutline = tests.buildSilentGuidanceBlock({ model: 'claude-opus-4' }, 'outline', proj, {})
  assert.equal(clientAgileScript.includes('1 句 <=14 字屏幕金句'), false)
  assert.ok(clientAgileScript.includes('大胆留空 ""') && clientAgileScript.includes('伪金句'))
  assert.ok(clientFlagshipOutline.includes('corePoint') && clientFlagshipOutline.includes('peakMoment'))
})

test('[v2.12-ui-and-controller] 大纲/脚本阅览态零输入、唯一名场面切换、备选切口重构、编辑态首框保序与字卡留白提醒', async () => {
  const reactStub = makeStatefulReactStub()
  const { tests } = await loadClientBundle({ reactStub })
  const { controller, calls, emitRunning } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '讲解降噪耳机为什么让人秒静下来')
  await controller.startStudioProject()
  const projId = controller.getState().app.activeProjectId
  const sid = controller.getState().app.projects[0].sessionId
  emitRunning(sid, true)
  emitRunning(sid, false)

  const sampleOutline = {
    title: '一秒静音',
    hook: '地铁轰鸣里，按下一颗小按钮，整座城市突然屏息。',
    corePoint: '降噪不是捂住耳朵，而是用反向声波把噪音抵消归零。',
    peakMoment: '杂乱波形迎面撞上反向镜像波，0.3 秒拉成一条发亮直线。',
    visualMotif: '一条会随声压起伏的青白色声波丝带。',
    palette: ['#070B14', '#162038', '#38BDF8', '#E2E8F0', '#F472B6'],
    altAngles: [
      { id: 'ang-1', label: '反直觉痛点切口', angle: '先让观众感受噪音淹没思绪，再瞬间反波消音。' },
      { id: 'ang-2', label: '微观声场切口', angle: '潜入耳罩内部，特写声波镜像抵消的瞬间。' },
    ],
    chapters: [
      { id: 'c1', title: '喧嚣压顶', role: '反差破题', mood: '压迫', summary: '城市噪音化作杂乱红波挤满屏幕。', weight: 1, isClimax: false },
      { id: 'c2', title: '反向相消', role: '全片名场面', mood: '惊艳', summary: '反向青波精准贴合抵消成直线。', weight: 2, isClimax: true },
      { id: 'c3', title: '留白呼吸', role: '克制余韵', mood: '平静', summary: '静默中亮起耳机轮廓收尾。', weight: 1, isClimax: false },
    ],
  }
  await controller.saveStoryKind('outline', sampleOutline)

  // 1) OutlineDeckView preview mode: 0 inputs/textareas, renders focal duo, sole climax badge, altAngles buttons
  reactStub.resetRenderCursor()
  const outlineTree = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: tests.projectById(controller.getState().app, projId),
    controller,
  })
  assert.equal(findNodes(outlineTree, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '大纲默认阅览态必须 0 input/textarea')
  assertNoNestedInteractive(outlineTree)
  assert.equal(findNodes(outlineTree, (n) => n.props && n.props['data-outline-core-point-preview']).length, 1)
  assert.equal(findNodes(outlineTree, (n) => n.props && n.props['data-outline-peak-moment-preview']).length, 1)
  assert.equal(findNodes(outlineTree, (n) => n.props && n.props['data-chapter-climax-badge']).length, 1)
  assert.equal(findNodes(outlineTree, (n) => n.props && n.props['data-alt-angle-btn']).length, 2)
  assert.ok(textOf(outlineTree).includes(sampleOutline.corePoint))
  assert.ok(textOf(outlineTree).includes(sampleOutline.peakMoment))

  // 2) Clicking data-set-climax-chapter switches sole climax to chapter 0
  const setClimaxCh0 = findNodes(outlineTree, (n) => n.props && n.props['data-set-climax-chapter'] === '0')[0]
  assert.ok(setClimaxCh0)
  setClimaxCh0.props.onClick()
  const afterChSwitch = tests.projectById(controller.getState().app, projId).outline
  assert.equal(countClimax(afterChSwitch.chapters), 1)
  assert.equal(afterChSwitch.chapters[0].isClimax, true)
  assert.equal(afterChSwitch.chapters[1].isClimax, false)

  // 3) Clicking data-alt-angle-btn invokes switchOutlineAngle and sends prompt with selected angle
  const angleBtn1 = findNodes(outlineTree, (n) => n.props && n.props['data-alt-angle-btn'] === '1')[0]
  assert.ok(angleBtn1)
  assert.equal(angleBtn1.props.disabled, false, '非运行态下备选切口按钮必须可点击')
  await angleBtn1.props.onClick()
  const promptCalls = calls.filter((c) => c[0] === 'prompt')
  assert.ok(promptCalls.length >= 2, 'switchOutlineAngle 应向当前项目会话发送新切口重构指令')
  const latestPrompt = promptCalls[promptCalls.length - 1][2][0].text
  assert.ok(latestPrompt.includes('微观声场切口') && latestPrompt.includes('潜入耳罩内部'), 'switchOutlineAngle 必须发送所选切口指令')

  // 4) OutlineDeckView editing mode: FIRST <textarea> MUST remain outline.hook!
  const editSoulBtn = findNodes(outlineTree, (n) => n.props && n.props['data-edit-soul'] === 'open')[0]
  editSoulBtn.props.onClick()
  reactStub.resetRenderCursor()
  const outlineEdit = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: tests.projectById(controller.getState().app, projId),
    controller,
  })
  assertNoNestedInteractive(outlineEdit)
  const editAreas = findNodes(outlineEdit, (n) => n.type === 'textarea')
  assert.ok(editAreas.length >= 4)
  assert.equal(editAreas[0].props['data-outline-hook-input'], 'true', '编辑态第 1 个 textarea 必须仍是 outline.hook')
  assert.equal(editAreas[1].props['data-outline-core-point-input'], 'true')
  assert.equal(editAreas[2].props['data-outline-peak-moment-input'], 'true')
  assert.equal(editAreas[3].props['data-outline-motif-input'], 'true')

  // 5) ScriptBoardView: 4 scenes all with quotes triggers caption density tip; clearing 1 removes it
  const scStub = makeStatefulReactStub()
  const { tests: scTests } = await loadClientBundle({ reactStub: scStub })
  const fullQuoteScript = {
    title: '一秒静音',
    visualWorld: '极简声学暗场',
    soundscape: '110 BPM · D 小调，高潮前留 0.4s 抽真空静默',
    scenes: [
      { id: 's1', chapterTitle: '喧嚣', role: '破题悬念', estSeconds: 3, visualAction: '红波涌动', onScreenText: '吵到听不见', isClimax: false },
      { id: 's2', chapterTitle: '蓄压', role: '蓄压铺垫', estSeconds: 2.5, visualAction: '波形紧缩', onScreenText: '下一秒反转', isClimax: false },
      { id: 's3', chapterTitle: '相消', role: '名场面爆发', estSeconds: 4.5, visualAction: '镜像拉平', onScreenText: '归零', contrastSetup: '0.4s 抽真空后瞬间破光', isClimax: true },
      { id: 's4', chapterTitle: '余韵', role: '余韵落版', estSeconds: 3, visualAction: '柔和收束', onScreenText: '安静下来', isClimax: false },
    ],
  }
  await controller.saveStoryKind('script', fullQuoteScript)

  scStub.resetRenderCursor()
  const scriptPreview = scTests.ScriptBoardView({
    t: scTests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assert.equal(findNodes(scriptPreview, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '脚本默认阅览态必须 0 input/textarea')
  assertNoNestedInteractive(scriptPreview)
  assert.equal(findNodes(scriptPreview, (n) => n.props && n.props['data-scene-climax-badge']).length, 1)
  assert.equal(findNodes(scriptPreview, (n) => n.props && n.props['data-scene-contrast-preview'] === '2').length, 1)
  assert.equal(findNodes(scriptPreview, (n) => n.props && n.props['data-script-core-point-preview']).length, 1)
  assert.equal(findNodes(scriptPreview, (n) => n.props && n.props['data-caption-density-tip']).length, 1, '4 幕全塞字卡时应显示反伪金句温和提醒')

  // Switch sole climax scene to scene 0
  const setClimaxSc0 = findNodes(scriptPreview, (n) => n.props && n.props['data-set-climax-scene'] === '0')[0]
  assert.ok(setClimaxSc0)
  setClimaxSc0.props.onClick()
  const afterScSwitch = controller.getState().app.projects[0].script
  assert.equal(countClimax(afterScSwitch.scenes), 1)
  assert.equal(afterScSwitch.scenes[0].isClimax, true)

  // Edit scene 1 and click [留白此幕] -> onScreenText becomes "" and density tip disappears
  const editSc1 = findNodes(scriptPreview, (n) => n.props && n.props['data-edit-scene'] === '1')[0]
  editSc1.props.onClick()
  scStub.resetRenderCursor()
  const scriptEdit = scTests.ScriptBoardView({
    t: scTests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assertNoNestedInteractive(scriptEdit)
  const clearBtn = findNodes(scriptEdit, (n) => n.props && n.props['data-clear-scene-quote'] === '1')[0]
  assert.ok(clearBtn)
  clearBtn.props.onClick()
  assert.equal(controller.getState().app.projects[0].script.scenes[1].onScreenText, '')

  const doneSc1 = findNodes(scriptEdit, (n) => n.props && n.props['data-done-scene'] === '1')[0]
  doneSc1.props.onClick()
  scStub.resetRenderCursor()
  const scriptAfterBlank = scTests.ScriptBoardView({
    t: scTests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assert.equal(findNodes(scriptAfterBlank, (n) => n.props && n.props['data-caption-density-tip']).length, 0, '留白 1 幕后温和提醒应消失')
  assert.ok(textOf(scriptAfterBlank).includes('（纯画面留白蓄势幕）'))

  // 6) Verify new icons & zero gradients on new CSS rules & zero emoji in prompt/lib/client
  for (const name of ['target', 'star']) {
    const svg = tests.SvgMiniIcon({ name, size: 16 })
    assert.equal(svg.type, 'svg')
    assert.equal(svg.props.viewBox, '0 0 24 24')
    assert.equal(svg.props.fill, 'none')
  }
  const newCssSelectors = ['.dca-focal-duo{', '.dca-focal-cell{', '.dca-focal-strip{', '.dca-angle-pill{', '.dca-card-climax{', '.dca-climax-badge{', '.dca-contrast-box{', '.dca-density-tip{']
  for (const sel of newCssSelectors) {
    const start = tests.CSS.indexOf(sel)
    assert.ok(start >= 0, `CSS 应包含 ${sel}`)
    const rule = tests.CSS.slice(start, tests.CSS.indexOf('}', start) + 1)
    assert.equal(/linear-gradient|radial-gradient/i.test(rule), false, `${sel} 严禁使用渐变`)
  }
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F0}-\u{23FA}]/gu
  for (const rel of ['prompts/01-ideate-outline.md', 'prompts/02-outline-to-script.md', 'prompts/03-script-to-stage.md', 'prompts/04-fast-track-direct.md', 'lib/story-engine.js', 'lib/model-adapter.js']) {
    const txt = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    assert.equal(emojiRe.test(txt), false, `${rel} 严禁出现 Emoji`)
  }

  controller.dispose()
})
