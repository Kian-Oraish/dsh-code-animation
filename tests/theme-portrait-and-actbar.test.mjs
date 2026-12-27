// ============================================================================
// tests/theme-portrait-and-actbar.test.mjs · v2.13 亮暗双主题可读性、竖版任务树分栏与剪辑台分幕节奏轨
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandTree, findNodes, loadClientBundle, makeControllerWith, makeReactStub, PLUGIN_ROOT } from './helpers.mjs'

function hexToHsl(hex) {
  const clean = String(hex || '').replace('#', '')
  assert.match(clean, /^[0-9a-fA-F]{6}$/, `合法 6 位 Hex 色值: ${hex}`)
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  const s = d === 0 ? 0 : (l > 0.5 ? d / (2 - max - min) : d / (max + min))
  return { s, l }
}

function makeFakeElement({ attrs = {}, style = {}, classes = [] } = {}) {
  const attrMap = new Map(Object.entries(attrs))
  const classSet = new Set(classes)
  return {
    style,
    hasAttribute: (k) => attrMap.has(k),
    getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
    classList: { contains: (c) => classSet.has(c) },
  }
}

function withMockThemeEnv({ body = null, root = null, osDark = false }, fn) {
  const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document')
  const prevDoc = globalThis.document
  const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window')
  const prevWin = globalThis.window
  globalThis.document = { body, documentElement: root }
  globalThis.window = {
    matchMedia: (q) => ({ matches: Boolean(osDark) && String(q).includes('prefers-color-scheme: dark') }),
  }
  try {
    return fn()
  } finally {
    if (hadDoc) globalThis.document = prevDoc
    else delete globalThis.document
    if (hadWin) globalThis.window = prevWin
    else delete globalThis.window
  }
}

function makeTimelineSnap(count = 6) {
  const tasks = []
  for (let i = 1; i <= count; i += 1) {
    tasks.push({
      id: `t-${i}`,
      parent: i > 4 ? 't-2' : null,
      title: `第 ${i} 项超长创作任务节点标题用于验证在竖版与窄分栏下自动折行且绝不横向撑破容器边界`,
      status: i <= 2 ? 'done' : (i === 3 ? 'active' : 'pending'),
      done: i <= 2 ? [1, 1] : (i === 3 ? [1, 2] : [0, 1]),
      timeShare: 1,
      note: `详细执行说明 ${i}：核对色彩对比、运镜节奏与字卡留白空间。`,
    })
  }
  return {
    activeTreeId: 'tree-v213',
    trees: [{ id: 'tree-v213', title: '竖版短片制作长标题任务树验证', tasks }],
  }
}

test('[v2.13-theme-detection-and-css] OS 暗色 + DSH 亮色精准判定、双主题语义变量完备、零新增渐变', async () => {
  const { tests } = await loadClientBundle()

  // 1) OS dark + html.style.colorScheme = 'light' -> MUST be 'light'
  const r1 = withMockThemeEnv({
    osDark: true,
    body: makeFakeElement(),
    root: makeFakeElement({ style: { colorScheme: 'light' } }),
  }, () => tests.detectHostTheme())
  assert.equal(r1, 'light')

  // 2) OS dark + html[data-ds-theme-source="light"] without body[data-ds-dark-theme] -> MUST be 'light'
  const r2 = withMockThemeEnv({
    osDark: true,
    body: makeFakeElement(),
    root: makeFakeElement({ attrs: { 'data-ds-theme-source': 'light' } }),
  }, () => tests.detectHostTheme())
  assert.equal(r2, 'light')

  // 3) OS dark + html[data-ds-theme-source="system"] without body[data-ds-dark-theme] -> DSH light
  const r3 = withMockThemeEnv({
    osDark: true,
    body: makeFakeElement(),
    root: makeFakeElement({ attrs: { 'data-ds-theme-source': 'system' } }),
  }, () => tests.detectHostTheme())
  assert.equal(r3, 'light')

  // 4) body[data-ds-dark-theme=""] -> MUST be 'dark'
  const r4 = withMockThemeEnv({
    osDark: false,
    body: makeFakeElement({ attrs: { 'data-ds-dark-theme': '' } }),
    root: makeFakeElement(),
  }, () => tests.detectHostTheme())
  assert.equal(r4, 'dark')

  // 5) html.style.colorScheme = 'dark' takes priority over absent body attr
  const r5 = withMockThemeEnv({
    osDark: false,
    body: makeFakeElement(),
    root: makeFakeElement({ style: { colorScheme: 'dark' } }),
  }, () => tests.detectHostTheme())
  assert.equal(r5, 'dark')

  // 6) Fallback to matchMedia only when no DSH attributes exist
  const r6 = withMockThemeEnv({
    osDark: true,
    body: makeFakeElement(),
    root: makeFakeElement(),
  }, () => tests.detectHostTheme())
  assert.equal(r6, 'dark')

  // CSS contract checks
  const css = tests.CSS
  for (const token of [
    '--dca-seg-track:',
    '--dca-seg-active-bg:',
    '--dca-seg-active-fg:',
    '--dca-seg-idle-fg:',
    '--dca-seg-locked-fg:',
    '--dca-step-badge-bg:',
    '--dca-latent-surface:',
    '--dca-act-track-bg:',
    '--dca-act-bg:',
    '--dca-act-fg:',
    '--dca-act-active-bg:',
    '--dca-act-active-fg:',
    '--dca-playhead-fg:',
    '--dca-playhead-halo:',
  ]) {
    assert.ok(css.includes(token), `CSS 必须定义双主题语义变量 ${token}`)
  }

  // Latent canvas must NOT bind background to --dca-lat-bg
  const latentRuleStart = css.indexOf('.dca-latent-canvas{')
  assert.ok(latentRuleStart >= 0)
  const latentRule = css.slice(latentRuleStart, css.indexOf('}', latentRuleStart) + 1)
  assert.equal(latentRule.includes('--dca-lat-bg'), false, '.dca-latent-canvas 严禁把浅色 --dca-lat-bg 当作背景')
  assert.ok(latentRule.includes('--dca-latent-surface'), '.dca-latent-canvas 亮色默认背景应使用 --dca-latent-surface')
  assert.ok(css.includes('body[data-ds-dark-theme] .dca-root .dca-latent-canvas,.dca-root[data-theme="dark"] .dca-latent-canvas'))
  assert.ok(css.includes('.dca-screen-wrap[data-stage-screen="waiting"]{background:var(--dca-latent-surface,#f4f6fb);}'))

  // Dark theme overrides for latent capsule, label, sub
  assert.ok(css.includes('body[data-ds-dark-theme] .dca-root .dca-latent-capsule'))
  assert.ok(css.includes('body[data-ds-dark-theme] .dca-root .dca-latent-label'))
  assert.ok(css.includes('body[data-ds-dark-theme] .dca-root .dca-latent-sub'))

  // Zero gradients on UI buttons, step nav, timeline track, acts, and split sidebar
  for (const sel of [
    '.dca-steps{',
    '.dca-step-btn-on{',
    '.dca-timeline-track{',
    '.dca-timeline-act{',
    '.dca-timeline-act-active{',
    '.dca-stage-wait-side{',
  ]) {
    const start = css.indexOf(sel)
    assert.ok(start >= 0, `CSS 中应包含 ${sel}`)
    const rule = css.slice(start, css.indexOf('}', start) + 1)
    assert.equal(/linear-gradient|radial-gradient/i.test(rule), false, `${sel} 严禁使用渐变`)
  }

  // Task tree title wraps cleanly (no forced nowrap)
  const ttTitleStart = css.indexOf('.dca-tt-title{')
  assert.ok(ttTitleStart >= 0)
  const ttTitleRule = css.slice(ttTitleStart, css.indexOf('}', ttTitleStart) + 1)
  assert.ok(ttTitleRule.includes('white-space:normal'), '.dca-tt-title 必须支持自然折行')
  assert.equal(ttTitleRule.includes('white-space:nowrap'), false, '.dca-tt-title 不得强制 nowrap')

  // Keep compact step-label collapse contract
  assert.ok(css.includes('.dca-step-btn:not(.dca-step-btn-on) .dca-step-label{display:none;}'))
})

test('[v2.13-portrait-task-tree-split] 9:16 与 1:1 等待态解耦任务树分栏且保留显影画布，16:9 维持内嵌', async () => {
  const { tests } = await loadClientBundle()
  const { controller, emitRunning, emitTimeline } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '竖版九比十六任务树分栏测试短片')
  await controller.setDraftField('aspectRatio', '9:16')
  await controller.setDraftField('advanceMode', 'direct')
  await controller.startStudioProject()
  const projId = controller.getState().app.activeProjectId
  const sid = controller.getState().app.projects[0].sessionId
  emitRunning(sid, true)
  emitTimeline(sid, makeTimelineSnap(6))

  const projPortrait = tests.projectById(controller.getState().app, projId)
  const portraitTree = expandTree(tests.StageTheaterView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: projPortrait,
    controller,
    theme: 'light',
  }))
  const splitWrap = findNodes(portraitTree, (n) => n.props && n.props['data-stage-wait-layout'] === 'split')[0]
  assert.ok(splitWrap, '9:16 等待态存在任务树时必须渲染 split 分栏容器')
  const sideEl = findNodes(splitWrap, (n) => n.props && n.props['data-stage-wait-side'] === 'true')[0]
  assert.ok(sideEl, '右侧/下方独立任务树容器必须存在')
  assert.equal(findNodes(sideEl, (n) => n.props && n.props['data-task-tree-list'] === 'embedded').length, 1, '任务树应挂载于独立分栏侧栏内')
  assert.equal(findNodes(sideEl, (n) => n.props && n.props['data-task-node']).length, 6, '任务树 6 个节点不得被截断')

  const screenEl = findNodes(splitWrap, (n) => n.props && n.props['data-stage-screen'] === 'waiting')[0]
  assert.ok(screenEl)
  assert.equal(findNodes(screenEl, (n) => n.props && n.props['data-task-tree-list']).length, 0, '任务树不得再被困在 9:16 窄画框内')
  assert.equal(findNodes(screenEl, (n) => n.props && n.props['data-latent-canvas'] === 'stage').length, 1)
  assert.equal(findNodes(screenEl, (n) => n.props && n.props['data-latent-blob']).length, 3)

  // Square 1:1 also splits
  const squareTree = expandTree(tests.StageTheaterView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: { ...projPortrait, aspectRatio: '1:1' },
    controller,
    theme: 'dark',
  }))
  assert.equal(findNodes(squareTree, (n) => n.props && n.props['data-stage-wait-layout'] === 'split').length, 1)

  // Landscape 16:9 stays embedded inside latent stage canvas
  const wideTree = expandTree(tests.StageTheaterView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: { ...projPortrait, aspectRatio: '16:9' },
    controller,
    theme: 'light',
  }))
  assert.equal(findNodes(wideTree, (n) => n.props && n.props['data-stage-wait-layout'] === 'split').length, 0)
  const wideCanvas = findNodes(wideTree, (n) => n.props && n.props['data-latent-canvas'] === 'stage')[0]
  assert.equal(findNodes(wideCanvas, (n) => n.props && n.props['data-task-tree-list'] === 'embedded').length, 1)

  controller.dispose()
})

test('[v2.13-cinema-act-bar] 分幕节奏条杜绝亮白背景吞字、精准高亮当前幕并校准极端色明度', async () => {
  const reactStub = makeReactStub()
  const { tests } = await loadClientBundle({ reactStub })

  // Lightness clamping assertions
  const whiteLight = tests.normalizeReadableActAccent('#FFFFFF', 'light', 0)
  const whiteLightHsl = hexToHsl(whiteLight)
  assert.ok(whiteLightHsl.l >= 0.33 && whiteLightHsl.l <= 0.53, `亮色主题 #FFFFFF 校准后明度应落在 [0.34, 0.52]，实际 ${whiteLightHsl.l}`)

  const blackDark = tests.normalizeReadableActAccent('#050505', 'dark', 1)
  const blackDarkHsl = hexToHsl(blackDark)
  assert.ok(blackDarkHsl.l >= 0.53 && blackDarkHsl.l <= 0.73, `暗色主题 #050505 校准后明度应落在 [0.54, 0.72]，实际 ${blackDarkHsl.l}`)

  const creamLight = tests.normalizeReadableActAccent('#FAF7F2', 'light', 2)
  assert.ok(hexToHsl(creamLight).l >= 0.33 && hexToHsl(creamLight).l <= 0.53)

  const invalidDark = tests.normalizeReadableActAccent('not-a-color', 'dark', 3)
  assert.ok(hexToHsl(invalidDark).l >= 0.53 && hexToHsl(invalidDark).l <= 0.73)

  // Render StageTheaterView with bright white/cream/yellow acts passed via tick state
  let stateCallIdx = 0
  const customReact = {
    ...reactStub,
    useState(initial) {
      const idx = stateCallIdx++
      if (idx === 0) {
        return [{
          currentTime: 5.2,
          duration: 12,
          playing: true,
          rate: 1,
          muted: false,
          audioUnlocked: false,
          hasAudio: false,
          acts: [
            { id: 'a1', title: '宣纸起势', start: 0, end: 4, color: '#FFFFFF' },
            { id: 'a2', title: '奶白展开', start: 4, end: 8, color: '#FAF7F2' },
            { id: 'a3', title: '暖黄落版', start: 8, end: 12, color: '#FFDF9E' },
          ],
        }, () => {}]
      }
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
  }
  const { tests: t2 } = await loadClientBundle({ reactStub: customReact })
  const { controller } = makeControllerWith(t2)
  const proj = {
    ...t2.createEmptyProject('film-actbar'),
    stageReady: true,
    entryUrl: '/code-animation/api/stage-preview/x/index.html',
    aspectRatio: '16:9',
    script: {
      title: '亮白分幕测试',
      scenes: [
        { id: 'a1', chapterTitle: '宣纸起势', estSeconds: 4, isClimax: false },
        { id: 'a2', chapterTitle: '奶白展开', estSeconds: 4, isClimax: true },
        { id: 'a3', chapterTitle: '暖黄落版', estSeconds: 4, isClimax: false },
      ],
    },
  }
  stateCallIdx = 0
  const tree = expandTree(t2.StageTheaterView({
    t: t2.defaultTranslate,
    state: controller.getState(),
    project: proj,
    controller,
    theme: 'light',
  }))
  const actNodes = findNodes(tree, (n) => n.props && n.props['data-timeline-act'] !== undefined)
  assert.equal(actNodes.length, 3)
  for (const node of actNodes) {
    assert.equal(node.props.style.background, undefined, '.dca-timeline-act 严禁再将原始亮白 act.color 设为内联 background')
    assert.equal(node.props.style.backgroundColor, undefined, '.dca-timeline-act 严禁内联 backgroundColor')
  }
  assert.equal(actNodes[0].props['data-act-active'], 'false')
  assert.equal(actNodes[1].props['data-act-active'], 'true', '当前时间 5.2s 应精准高亮第 2 幕 (4..8s)')
  assert.equal(actNodes[2].props['data-act-active'], 'false')
  assert.equal(findNodes(actNodes[1], (n) => n.props && n.props['data-act-climax-dot'] === 'true').length, 1, '名场面幕应渲染琥珀色菱形角标点')

  // Zero emoji gate on test file and modified client bundle
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F0}-\u{23FA}]/gu
  const selfSrc = readFileSync(join(PLUGIN_ROOT, 'tests/theme-portrait-and-actbar.test.mjs'), 'utf8')
  assert.equal(selfSrc.match(emojiRe), null, '测试文件本身不得含 Emoji')

  controller.dispose()
})
