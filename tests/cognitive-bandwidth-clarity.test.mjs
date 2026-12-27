// ============================================================================
// tests/cognitive-bandwidth-clarity.test.mjs · v2.14 动态认知带宽与信息入脑闭环测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  computeRequiredReadSeconds,
  normalizeCaptionTiming,
  normalizeScript,
  readStoryAssets,
  saveStoryAsset,
} from '../lib/story-engine.js'
import { buildSilentModelGuidance } from '../lib/model-adapter.js'
import {
  auditScriptCognitiveBudget,
  computeBeatSamplePlan,
  findChromeExecutable,
  verifyStage,
} from '../templates/stage-kit/tools/stage-verify.mjs'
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

test('[v2.14-normalization] 三端同构 stateChange / captionTiming / holdSeconds 与 computeRequiredReadSeconds', async () => {
  const { tests } = await loadClientBundle()

  // Shared helper contract
  for (const [label, normTiming, calcRead] of [
    ['lib', normalizeCaptionTiming, computeRequiredReadSeconds],
    ['client', tests.normalizeCaptionTiming, tests.computeRequiredReadSeconds],
  ]) {
    assert.equal(normTiming('after_settle', ''), 'none', `${label}: 空字卡必须强制归 none`)
    assert.equal(normTiming('lead_in', '   '), 'none', `${label}: 空白字卡必须强制归 none`)
    assert.equal(normTiming('', '点睛短句'), 'after_settle', `${label}: 有字卡缺省必须归 after_settle`)
    assert.equal(normTiming('none', '点睛短句'), 'after_settle', `${label}: 有字卡非法 none 应修正为 after_settle`)
    assert.equal(normTiming('lead_in', '先立靶'), 'lead_in', `${label}: 合法 lead_in 保留`)
    assert.equal(normTiming('hold_end', '落版'), 'hold_end', `${label}: 合法 hold_end 保留`)
    assert.equal(normTiming('after_settle', '定型出'), 'after_settle', `${label}: 合法 after_settle 保留`)

    assert.equal(calcRead(''), 0, `${label}: 空文字需读 0s`)
    assert.equal(calcRead('   '), 0, `${label}: 纯空白需读 0s`)
    assert.equal(calcRead('四个字啊'), 1.3, `${label}: 4 字 -> 0.2*4+0.5=1.3`)
    assert.equal(calcRead('一 二 三 四 五'), 1.5, `${label}: 剥离空白后 5 字 -> 1.5`)
  }

  const rawScript = {
    title: '认知带宽测试片',
    scenes: [
      {
        id: 's1',
        chapterTitle: '留白铺垫',
        estSeconds: 3.5,
        stateChange: '  散乱红波 -> 因按键触发反波 -> 波形开始收敛  ',
        visualAction: '声波靠近参照水平线',
        onScreenText: '',
        captionTiming: 'lead_in',
        holdSeconds: -2,
      },
      {
        id: 's2',
        chapterTitle: '核心爆发',
        estSeconds: 5.0,
        stateChange: '杂乱波形 -> 镜像波贴合抵消 -> 拉成亮直线',
        visualAction: '波形撞击静止基准线',
        onScreenText: '反波抵消噪音',
        captionTiming: 'bogus',
        holdSeconds: 9.9,
        isClimax: true,
      },
      {
        id: 's3',
        chapterTitle: '收束',
        estSeconds: 4.0,
        visualAction: '定格呼吸',
        onScreenText: '一秒静音',
        captionTiming: 'hold_end',
        holdSeconds: 1.44,
      },
    ],
  }

  const scriptFns = [
    ['lib.normalizeScript', (r) => normalizeScript(r)],
    ['store.sanitizeScriptObj', (r) => tests.sanitizeScriptObj(r, 'apple_spatial')],
    ['live.normalizeClientScript', (r) => tests.normalizeClientScript(r, 'apple_spatial')],
  ]
  for (const [name, fn] of scriptFns) {
    const out = fn(rawScript)
    assert.equal(out.scenes[0].stateChange, '散乱红波 -> 因按键触发反波 -> 波形开始收敛', name)
    assert.equal(out.scenes[0].captionTiming, 'none', name)
    assert.equal(out.scenes[0].holdSeconds, 0, name)

    assert.equal(out.scenes[1].captionTiming, 'after_settle', name)
    assert.equal(out.scenes[1].holdSeconds, 5, `${name}: holdSeconds 不得超过本幕 estSeconds`)

    assert.equal(out.scenes[2].stateChange, '', `${name}: 未提供 stateChange 时保持空字符串`)
    assert.equal(out.scenes[2].captionTiming, 'hold_end', name)
    assert.equal(out.scenes[2].holdSeconds, 1.4, `${name}: holdSeconds 应保留 1 位小数`)
  }

  // Persistence round-trip via saveStoryAsset / readStoryAssets
  const ws = mkdtempSync(join(tmpdir(), 'dca-v214-persist-'))
  try {
    saveStoryAsset(ws, 'script', rawScript)
    const loaded = readStoryAssets(ws)
    assert.equal(loaded.script.scenes[0].captionTiming, 'none')
    assert.equal(loaded.script.scenes[1].stateChange, '杂乱波形 -> 镜像波贴合抵消 -> 拉成亮直线')
    assert.equal(loaded.script.scenes[1].captionTiming, 'after_settle')
    assert.equal(loaded.script.scenes[1].holdSeconds, 5)
    assert.equal(loaded.script.scenes[2].captionTiming, 'hold_end')
    assert.equal(loaded.script.scenes[2].holdSeconds, 1.4)
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})

test('[v2.14-prompts-and-hints] 5 阶段提示词植入认知带宽约束、零伪硬禁令、零 Emoji，双端症状护航精准命中', async () => {
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F0}-\u{23FA}]/gu
  const bannedHard = ['>= 85%', '>= 7:1', '>= 0.12s', '禁止匀速', '拒绝匀速', '拒绝死板线性匀速', 'spring_overshoot', '三大高维品质公理']

  for (const rel of [
    'prompts/01-ideate-outline.md',
    'prompts/02-outline-to-script.md',
    'prompts/03-script-to-stage.md',
    'prompts/04-fast-track-direct.md',
    'prompts/05-pinpoint-revision.md',
  ]) {
    const txt = readFileSync(join(PLUGIN_ROOT, rel), 'utf8')
    assert.equal(txt.match(emojiRe), null, `${rel} 不得包含 Emoji`)
    for (const bad of bannedHard) {
      assert.equal(txt.includes(bad), false, `${rel} 不得包含伪硬禁用词 "${bad}"`)
    }
  }

  const p01 = readFileSync(join(PLUGIN_ROOT, 'prompts/01-ideate-outline.md'), 'utf8')
  assert.ok(p01.includes('严禁外壳吞没机制') && p01.includes('<= 3') && p01.includes('从什么可见状态变成什么可见状态'))

  const p02 = readFileSync(join(PLUGIN_ROOT, 'prompts/02-outline-to-script.md'), 'utf8')
  for (const tok of ['stateChange', 'captionTiming', 'holdSeconds', 'after_settle', 'lead_in', 'hold_end', '70 / 20 / 10', '同义复读', '只准出现 1 块字卡', '2–3 秒', '纯律动卡点片除外', '不限死固定套路', 'corePoint', 'peakMoment', 'isClimax', 'contrastSetup', 'onScreenText": ""', '反伪金句']) {
    assert.ok(p02.includes(tok), `02-outline-to-script.md 必须包含 "${tok}"`)
  }

  const p03 = readFileSync(join(PLUGIN_ROOT, 'prompts/03-script-to-stage.md'), 'utf8')
  const p04 = readFileSync(join(PLUGIN_ROOT, 'prompts/04-fast-track-direct.md'), 'utf8')
  for (const [label, txt] of [['03', p03], ['04', p04]]) {
    for (const tok of ['cognitiveAudit', 'multiTextAnchorFrames', 'readingBudgetWarnings', '核心视觉物种', '冻结非焦点', '0.5 秒内指认唯一焦点']) {
      assert.ok(txt.includes(tok), `${label} 必须包含 "${tok}"`)
    }
  }

  const p05 = readFileSync(join(PLUGIN_ROOT, 'prompts/05-pinpoint-revision.md'), 'utf8')
  assert.ok(p05.includes('冻结非焦点配角杂动') && p05.includes('合并单块字牌'))

  // Dual-end symptom hints
  const { tests } = await loadClientBundle()
  const proj = tests.createEmptyProject('film-v214-hints')
  for (const [label, fn] of [
    ['host', (tierModel, phase, ctx) => buildSilentModelGuidance({ model: tierModel }, { phase, pinpointContext: ctx })],
    ['client', (tierModel, phase, ctx) => tests.buildSilentGuidanceBlock({ model: tierModel }, phase, proj, { pinpointContext: ctx })],
  ]) {
    const flagStage = fn('deepseek-reasoner', 'stage', '')
    const flagDirect = fn('deepseek-reasoner', 'direct', '')
    assert.equal(flagStage.includes('经验提示'), false, `${label}: flagship stage 不得注入经验提示`)
    assert.equal(flagDirect.includes('经验提示'), false, `${label}: flagship direct 不得注入经验提示`)

    const neutral = fn('deepseek-reasoner', 'pinpoint', '把右上角徽章改成圆角')
    assert.equal(neutral.includes('经验提示'), false, `${label}: 中性修改不得误触经验提示`)

    const cogHit = fn('deepseek-reasoner', 'pinpoint', '画面好看但空洞没重点，字卡和动作互相抢戏看不懂')
    assert.ok(cogHit.includes('焦点与入脑') && cogHit.includes('字卡可读'), `${label}: 应精准命中 cognitive_focus 与 typography`)
    assert.ok(cogHit.includes('0.5s + 每字 0.2s'), `${label}: typography 文案应已升级`)

    const typoAndContrast = fn('deepseek-reasoner', 'pinpoint', '第 2 幕字卡被主角遮挡，而且暗调发闷')
    assert.ok(typoAndContrast.includes('字卡可读') && typoAndContrast.includes('亮度分层'))
    assert.equal(typoAndContrast.includes('焦点与入脑'), false, `${label}: 不应误触 cognitive_focus`)
  }
})

test('[v2.14-stage-verify] 节拍错峰采样、Sxx_HOLD、脚本预算审计与真实 Chrome 双字牌检测', async (t) => {
  // 1) Beat plan stagger ordering & Sxx_HOLD for blank >= 3.0s scene
  const plan = computeBeatSamplePlan(
    {
      duration: 16,
      acts: [
        { id: 's1', title: 'S1', start: 0, end: 4 },
        { id: 's2', title: 'S2', start: 4, end: 8 },
        { id: 's3', title: 'S3', start: 8, end: 12 },
        { id: 's4', title: 'S4', start: 12, end: 16 },
      ],
    },
    {
      scenes: [
        { id: 's1', onScreenText: '', captionTiming: 'none' },
        { id: 's2', onScreenText: '定型出字', captionTiming: 'after_settle' },
        { id: 's3', onScreenText: '先立靶子', captionTiming: 'lead_in' },
        { id: 's4', onScreenText: '落版定格', captionTiming: 'hold_end' },
      ],
    },
  )
  const byLbl = new Map(plan.map((p) => [p.label, p]))
  assert.equal(byLbl.has('S01_TXT'), false, '无字幕不得再误产 S01_TXT')
  assert.equal(byLbl.get('S01_HOLD')?.kind, 'hold_settle', '无字 >= 3s 幕应产出 S01_HOLD')
  assert.ok(byLbl.get('S02_PEAK').timeSec < byLbl.get('S02_TXT').timeSec, 'after_settle: PEAK 应先于 TXT')
  assert.ok(byLbl.get('S03_TXT').timeSec < byLbl.get('S03_PEAK').timeSec, 'lead_in: TXT 应先于 PEAK')
  assert.ok(byLbl.get('S04_PEAK').timeSec < byLbl.get('S04_TXT').timeSec && byLbl.get('S04_TXT').timeSec > byLbl.get('S02_TXT').timeSec - 4 + 8, 'hold_end: TXT 靠尾')

  // 2) Script cognitive budget static audit
  const audit = auditScriptCognitiveBudget({
    scenes: [
      { id: 's1', chapterTitle: '一', estSeconds: 2.0, visualAction: '动作1', stateChange: '', onScreenText: '这是一句很长的屏幕文字', captionTiming: 'after_settle', holdSeconds: 0.6 },
      { id: 's2', chapterTitle: '二', estSeconds: 2.5, visualAction: '动作2', stateChange: 'A->B', onScreenText: '左边结论 / 右边结论', captionTiming: 'after_settle', holdSeconds: 0.5, isClimax: true },
      { id: 's3', chapterTitle: '三', estSeconds: 4.0, visualAction: '动作3', stateChange: 'B->C', onScreenText: '第三幕字', captionTiming: 'lead_in', holdSeconds: 1.5 },
      { id: 's4', chapterTitle: '四', estSeconds: 4.0, visualAction: '动作4', stateChange: 'C->D', onScreenText: '第四幕字', captionTiming: 'hold_end', holdSeconds: 1.5 },
    ],
  })
  assert.equal(audit.totalScenes, 4)
  assert.equal(audit.captionedSceneCount, 4)
  assert.equal(audit.captionOverload, true, '4 幕全有字卡应触发 captionOverload')
  assert.ok(audit.readingBudgetWarnings.some((w) => w.sceneId === 's1'), 's1 阅读时长不足应告警')
  assert.ok(audit.multiBlockQuotes.some((q) => q.sceneId === 's2' && q.reason === 'dual_clause'), '双字牌分隔符应检出')
  assert.deepEqual(audit.missingStateChanges, ['s1'])
  assert.equal(audit.climaxHoldShort, true, '高潮幕 holdSeconds < 1.0 且 estSeconds < 3.0 应置 true')

  // 3) Live Chrome DOM multiTextAnchorFrames check
  const chrome = findChromeExecutable()
  if (!chrome) { t.skip('未检测到 Chrome'); return }

  const makeHtml = (dual) => `<!doctype html><html><body style="margin:0;background:#111827;color:#f8fafc;overflow:hidden;font-family:sans-serif;">
    <div id="hero" style="position:absolute;left:260px;top:110px;width:120px;height:120px;border-radius:60px;background:#38bdf8;"></div>
    ${dual
      ? `<div style="position:absolute;left:20px;bottom:24px;font-size:20px;white-space:nowrap;">LEFT_PLAQUE</div>
         <div style="position:absolute;right:20px;bottom:24px;font-size:20px;white-space:nowrap;">RIGHT_PLAQUE</div>`
      : `<div style="position:absolute;left:240px;bottom:28px;font-size:20px;white-space:nowrap;">SINGLE_PLAQUE</div>`}
    <script>
      window.__STAGE__ = {
        version: 2, title: 'MultiAnchor', duration: 4, fps: 30, width: 640, height: 360,
        acts: [{ id: 's1', title: 'S1', start: 0, end: 4 }],
        seek(t) { document.getElementById('hero').style.top = (110 + Math.sin(t) * 6) + 'px'; return t },
        play() {}, pause() {}
      }
    </script></body></html>`

  const ws = mkdtempSync(join(tmpdir(), 'dca-v214-chrome-'))
  try {
    mkdirSync(join(ws, 'stage'), { recursive: true })
    writeFileSync(join(ws, 'stage', 'SCRIPT.json'), JSON.stringify({
      title: 'DualPlaque',
      totalDuration: 4,
      scenes: [{ id: 's1', chapterTitle: 'S1', estSeconds: 4, stateChange: 'A->B', visualAction: '微呼吸', onScreenText: '单块测试', captionTiming: 'after_settle', holdSeconds: 1.5, isClimax: true }],
    }))
    writeFileSync(join(ws, 'stage', 'project.json'), JSON.stringify({ soundEnabled: false }))
    writeFileSync(join(ws, 'stage', 'index.html'), makeHtml(true))

    const badReport = await verifyStage({ workspaceDir: ws, frames: 3, beats: true, streamFrames: false })
    assert.ok(badReport.cognitiveAudit, 'verify-report.json 必须包含 cognitiveAudit')
    assert.ok(badReport.cognitiveAudit.multiTextAnchorFrames.length > 0, '应检出左下+右下分离双字牌')
    assert.ok(badReport.cognitiveAudit.multiTextAnchorFrames[0].count >= 2)

    writeFileSync(join(ws, 'stage', 'index.html'), makeHtml(false))
    const goodReport = await verifyStage({ workspaceDir: ws, frames: 3, beats: true, streamFrames: false })
    assert.equal(goodReport.cognitiveAudit.multiTextAnchorFrames.length, 0, '修复为单字牌后告警必须归零')
    assert.equal(goodReport.cognitiveAudit.unsettledHoldBeats.length, 0, '稳定定型驻留帧不应误报未停稳')
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})

test('[v2.14-script-board-ui] 阅览态零输入、因果条/错峰徽章/驻留徽章/紧读告警与编辑态交互且新增 CSS 零渐变', async () => {
  const reactStub = makeStatefulReactStub()
  const { tests } = await loadClientBundle({ reactStub })
  const { controller } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '动态认知带宽 UI 测试短片')
  await controller.startStudioProject()
  const script = {
    title: '清晰入脑短片',
    visualWorld: '极简空间',
    soundscape: '安静氛围音',
    scenes: [
      {
        id: 's1',
        chapterTitle: '紧读测试幕',
        role: '名场面爆发',
        isClimax: true,
        estSeconds: 2.0,
        stateChange: '混乱颗粒 -> 反向声波收束 -> 定格成直线',
        visualAction: '对照静止刻度线收束',
        onScreenText: '一二三四五六七八九十',
        captionTiming: 'after_settle',
        holdSeconds: 1.2,
      },
      {
        id: 's2',
        chapterTitle: '留白幕',
        estSeconds: 3.5,
        stateChange: '',
        visualAction: '呼吸推进',
        onScreenText: '',
        captionTiming: 'none',
        holdSeconds: 0,
      },
    ],
  }
  await controller.saveStoryKind('script', script)

  reactStub.resetRenderCursor()
  const preview = tests.ScriptBoardView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assert.equal(findNodes(preview, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '阅览态严格 0 input/textarea')
  assertNoNestedInteractive(preview)
  assert.ok(findNodes(preview, (n) => n.props && n.props['data-scene-causal-preview'] === '0').length === 1)
  assert.ok(textOf(preview).includes('混乱颗粒 -> 反向声波收束 -> 定格成直线'))
  assert.ok(findNodes(preview, (n) => n.props && n.props['data-scene-caption-timing'] === '0').length === 1)
  assert.ok(findNodes(preview, (n) => n.props && n.props['data-scene-hold-preview'] === '0').length === 1)
  assert.ok(findNodes(preview, (n) => n.props && n.props['data-read-budget-warn'] === '0').length === 1, '10字仅2.0s必须提示读字偏赶')
  assert.equal(findNodes(preview, (n) => n.props && n.props['data-scene-caption-timing'] === '1').length, 0, '留白幕不渲染出字时机徽章')

  // Enter edit mode on scene 0
  findNodes(preview, (n) => n.props && n.props['data-edit-scene'] === '0')[0].props.onClick()
  reactStub.resetRenderCursor()
  const editTree = tests.ScriptBoardView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assertNoNestedInteractive(editTree)

  // Switch timing to lead_in
  const leadBtn = findNodes(editTree, (n) => n.props && n.props['data-caption-timing-btn'] === 'lead_in')[0]
  assert.ok(leadBtn)
  leadBtn.props.onClick()
  assert.equal(controller.getState().app.projects[0].script.scenes[0].captionTiming, 'lead_in')

  // Edit causal sentence
  const causalInput = findNodes(editTree, (n) => n.props && n.props['data-scene-causal-input'] === '0')[0]
  assert.ok(causalInput)
  causalInput.props.onChange({ target: { value: '修订后的因果变化句' } })
  assert.equal(controller.getState().app.projects[0].script.scenes[0].stateChange, '修订后的因果变化句')

  // Clicking [留白此幕] clears text and sets captionTiming to 'none'
  const clearBtn = findNodes(editTree, (n) => n.props && n.props['data-clear-scene-quote'] === '0')[0]
  clearBtn.props.onClick()
  assert.equal(controller.getState().app.projects[0].script.scenes[0].onScreenText, '')
  assert.equal(controller.getState().app.projects[0].script.scenes[0].captionTiming, 'none')

  // Zero gradients on new CSS classes
  for (const sel of ['.dca-causal-strip{', '.dca-timing-pill{', '.dca-hold-pill{', '.dca-timing-seg{', '.dca-timing-btn{', '.dca-timing-btn-on{']) {
    const start = tests.CSS.indexOf(sel)
    assert.ok(start >= 0, `CSS 应包含 ${sel}`)
    const rule = tests.CSS.slice(start, tests.CSS.indexOf('}', start) + 1)
    assert.equal(/linear-gradient|radial-gradient/i.test(rule), false, `${sel} 严禁使用渐变`)
  }

  controller.dispose()
})
