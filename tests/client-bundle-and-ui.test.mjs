// ============================================================================
// tests/client-bundle-and-ui.test.mjs · v2.1 Bundle 零漂移、零 Emoji 门禁、画报阅览卡与潜空间过渡测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { expandTree, findNodes, loadClientBundle, makeControllerWith, makeMapStorage, makeReactStub, PLUGIN_ROOT, textOf } from './helpers.mjs'

function walkFiles(dir, ext, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, ext, out)
    else if (entry.name.endsWith(ext)) out.push(full)
  }
  return out
}

function makeStatefulReactStub() {
  const base = makeReactStub()
  const states = []
  const refs = []
  let sIdx = 0
  let rIdx = 0
  const stub = {
    ...base,
    useState(initial) {
      const idx = sIdx++
      if (!(idx in states)) {
        states[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setter = (next) => {
        states[idx] = typeof next === 'function' ? next(states[idx]) : next
      }
      return [states[idx], setter]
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
  return stub
}

test('[bundle-compliance] bundle_client.mjs --check 零漂移且严格遵守 DSH 槽位红线', async () => {
  const check = spawnSync(process.execPath, [join(PLUGIN_ROOT, 'tools/build/bundle_client.mjs'), '--check'], { encoding: 'utf8' })
  assert.equal(check.status, 0, check.stderr || check.stdout)

  const src = readFileSync(join(PLUGIN_ROOT, 'lib/client.js'), 'utf8')
  assert.equal(src.includes('selectPanel'), false, '严禁调用 selectPanel 抢切面板')
  assert.equal(src.includes('document.body.appendChild'), false, '严禁注入 document.body 浮层')

  const { definition, tests } = await loadClientBundle()
  assert.equal(definition.id, 'dsh-code-animation')

  // Verify exact slot registrations
  const registered = []
  const injected = []
  const fakeCtx = {
    get(name) {
      if (name === 'slots') {
        return {
          inject(slotName, fn) { injected.push(slotName); return fn() },
          register(spec, comp) { registered.push({ spec, comp }); return () => {} },
        }
      }
      return undefined
    },
    effect(fn) { return fn() },
  }
  const mod = definition.factory((m) => { if (m === 'react') return makeReactStub(); throw new Error(m) })
  mod.apply(fakeCtx)

  assert.deepEqual(injected, ['sidebar.panellist', 'main'])
  assert.ok(registered.some((r) => r.spec.name === 'sidebar.panellist' && r.spec.id === 'code-animation'))
  assert.ok(registered.some((r) => r.spec.name === 'main' && r.spec.key === 'code-animation' && r.spec.children['code-animation.stage-chat']))
  assert.ok(registered.some((r) => r.spec.name === 'code-animation.stage-chat'))
  assert.equal(registered.some((r) => ['conversation.session', 'main.conversation', 'shell.leading'].includes(r.spec.name)), false)
  assert.ok(tests.IDEA_BLINDBOXES.length >= 6)
  assert.equal(tests.STYLE_CARDS.length, 6)
})

test('[zero-emoji-gate] src/client/**、lib/client.js 与 locale/*.json 严格零 Emoji 且全量使用内联 SVG 图标', async () => {
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F0}-\u{23FA}]/gu
  const roughStepRe = /[①②③➔]/gu

  const files = [
    ...walkFiles(join(PLUGIN_ROOT, 'src/client'), '.js'),
    join(PLUGIN_ROOT, 'lib/client.js'),
    ...walkFiles(join(PLUGIN_ROOT, 'locale'), '.json'),
  ]
  assert.ok(files.length >= 16, '应当扫描全部客户端源码、产出的 lib/client.js 与 locale 词典')

  for (const file of files) {
    const content = readFileSync(file, 'utf8')
    const emojiHits = content.match(emojiRe)
    assert.equal(emojiHits, null, `在 ${file} 中检出禁止的 Emoji 字符: ${JSON.stringify(emojiHits)}`)
    const roughHits = content.match(roughStepRe)
    assert.equal(roughHits, null, `在 ${file} 中检出粗糙步骤/箭头字符: ${JSON.stringify(roughHits)}`)
  }

  // Verify unified Lucide/SF linear SVG icon set
  const { tests } = await loadClientBundle()
  const requiredIcons = [
    'bulb', 'list-tree', 'clapper', 'paperclip', 'upload', 'dice', 'folder', 'sliders',
    'rocket', 'layers', 'sparkles', 'music', 'camera', 'quote', 'transition', 'action-eye',
    'edit', 'check', 'plus', 'trash', 'close', 'arrow-up', 'arrow-down', 'arrow-left',
    'chevron-right', 'history', 'download', 'video-export', 'check-circle', 'play', 'pause',
    'volume-on', 'volume-off', 'pin-note', 'filmstrip', 'refresh', 'chat', 'timeline',
    'cpu', 'search',
  ]
  for (const name of requiredIcons) {
    const svg = tests.SvgMiniIcon({ name, size: 16 })
    assert.equal(svg.type, 'svg', `图标 ${name} 必须返回 <svg>`)
    assert.equal(svg.props.viewBox, '0 0 24 24')
    assert.equal(svg.props.stroke, 'currentColor')
    assert.equal(svg.props.strokeWidth, 1.8)
    assert.equal(svg.props.fill, 'none')
  }
})

test('[ui-render] 启动台渲染三态入口、摇骰子灵感、6 画风卡与纯 SVG 图标', async () => {
  const { tests } = await loadClientBundle()
  const { controller } = makeControllerWith(tests)
  const tree = tests.CodeAnimationPanel({ controller, t: tests.defaultTranslate })

  assert.equal(findNodes(tree, (n) => n.props && n.props['data-entry-tab']).length, 3)
  assert.equal(findNodes(tree, (n) => n.props && n.props['data-style-card']).length, 6)
  assert.ok(findNodes(tree, (n) => n.props && n.props['data-roll-dice']).length === 1)
  assert.ok(findNodes(tree, (n) => n.props && n.props['data-import-doc-btn']).length === 1)
  assert.ok(findNodes(tree, (n) => n.props && n.props['data-launch-start']).length === 1)
  assert.ok(findNodes(tree, (n) => n.type === 'svg').length >= 8, '启动台应使用内联 SVG 矢量图标')

  const picked = controller.rollIdeaBlindbox()
  assert.ok(picked && picked.text.length > 10)
  assert.equal(controller.getState().app.launchDraft.rawInput, picked.text, '摇脑洞应只写入独立 launchDraft')
  assert.equal(controller.getState().app.projects.length, 0, '未开拍前不应产生已建项目记录')
  controller.dispose()
})

test('[editorial-cards & dual-channel] 离线时通道 A 自动同步大纲/脚本，默认展示完整画报阅览卡，支持按需编辑切换', async () => {
  const reactStub = makeStatefulReactStub()
  const { tests } = await loadClientBundle({ reactStub })
  const { controller, emitEntry, emitRunning } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '一部关于深海发光水母的极简代码动画')
  await controller.startStudioProject()
  const sid = controller.getState().app.projects[0].sessionId

  // 1) Generating state (running + no outline/script yet): MUST NOT render empty <input>/<textarea>; MUST render LatentCanvasTransition
  emitRunning(sid, true)
  const outlineWaitTree = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.equal(findNodes(outlineWaitTree, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '大纲生成等待态严禁渲染空输入框')
  assert.equal(findNodes(outlineWaitTree, (n) => n.props && n.props['data-latent-canvas'] === 'card').length, 1, '大纲生成等待态应展示潜空间显影画布')

  const scriptWaitTree = tests.ScriptBoardView({
    t: tests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.equal(findNodes(scriptWaitTree, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '脚本生成等待态严禁渲染空输入框')
  assert.equal(findNodes(scriptWaitTree, (n) => n.props && n.props['data-latent-canvas'] === 'card').length, 1, '脚本生成等待态应展示潜空间显影画布')

  // 2) Channel A: AI writes OUTLINE.json and SCRIPT.json via eventSource tool-call (host offline!)
  const sampleOutline = {
    title: '深海光脉冲',
    hook: '当万米深渊陷入绝对静默，第一缕生物冷光唤醒了整片暗海。',
    visualMotif: '一枚半透明琉璃水母核心，随着呼吸脉冲释放克莱因蓝光环，并在镜头推进中化作星河网格。',
    palette: ['#040914', '#0E1F3D', '#38BDF8', '#A78BFA', '#F0F9FF'],
    chapters: [
      { id: 'ch-1', title: '静默深渊', summary: '暗蓝洋流中微粒缓慢下沉，中央水母核心轻微蓄力收缩。', mood: '静谧蓄势', weight: 1 },
      { id: 'ch-2', title: '光环绽放', summary: '水母伞盖突然舒张，三道克莱因蓝光波向四周荡开并点亮全屏。', mood: '高潮爆发', weight: 2 },
    ],
  }
  const sampleScript = {
    title: '深海光脉冲',
    visualWorld: '深海无边暗场空间，前景漂浮高折射微尘，中景悬浮玻璃态生物发光核心。',
    soundscape: '低频次声波海底共鸣叠加清脆水滴合成音，随光环爆发升调。',
    scenes: [
      {
        id: 'sc-1',
        chapterTitle: '静默深渊',
        estSeconds: 4.5,
        onScreenText: '暗海深处，微光初醒',
        visualAction: '水母核心在画面中心完成一次 12% 反向蓄力压缩，触须拖曳微弱荧光尾迹。',
        cameraMove: '镜头缓慢推近 15%，轻微手持呼吸漂移。',
        transitionToNext: '核心光脉冲瞬间扩张充满视口，自然切入下一幕绽放。',
      },
    ],
  }

  emitEntry(sid, {
    type: 'event',
    event: {
      type: 'assistant/message',
      seq: 10,
      time: 200,
      data: {
        content: [
          { type: 'tool-call', id: 'tc-out', name: 'write_file', arguments: JSON.stringify({ Path: '/tmp/ws1/stage/OUTLINE.json', Content: JSON.stringify(sampleOutline) }) },
          { type: 'tool-call', id: 'tc-scr', name: 'write_file', arguments: JSON.stringify({ Path: '/tmp/ws1/stage/SCRIPT.json', Content: JSON.stringify(sampleScript) }) },
        ],
      },
    },
  })
  emitRunning(sid, false)

  const syncedProj = controller.getState().app.projects[0]
  assert.equal(syncedProj.outline.title, '深海光脉冲', '通道 A 必须在无宿主条件下自动填充 proj.outline')
  assert.equal(syncedProj.outline.chapters.length, 2)
  assert.equal(syncedProj.script.title, '深海光脉冲', '通道 A 必须在无宿主条件下自动填充 proj.script')
  assert.equal(syncedProj.script.scenes.length, 1)

  // 3) Read-first editorial preview cards (OutlineDeckView)
  reactStub.resetRenderCursor()
  const outlinePreview = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    project: syncedProj,
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.equal(findNodes(outlinePreview, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '大纲默认阅览态不应出现输入框')
  const outlineText = textOf(outlinePreview)
  assert.ok(outlineText.includes('深海光脉冲'))
  assert.ok(outlineText.includes(sampleOutline.hook), '大纲画报卡必须完整展示 hook 段落')
  assert.ok(outlineText.includes(sampleOutline.visualMotif), '大纲画报卡必须完整展示 visualMotif 段落')
  assert.ok(outlineText.includes(sampleOutline.chapters[0].summary), '大纲章节卡必须完整展示 summary 描述')
  assert.ok(outlineText.includes(sampleOutline.chapters[1].mood), '大纲章节卡必须展示情绪标签')

  // Interactive toggle: click [编辑总纲] -> edit hook -> click [完成]
  const editHeroBtn = findNodes(outlinePreview, (n) => n.props && n.props['data-edit-soul'] === 'open')[0]
  assert.ok(editHeroBtn)
  editHeroBtn.props.onClick()

  reactStub.resetRenderCursor()
  const outlineEditTree = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  const hookAreas = findNodes(outlineEditTree, (n) => n.type === 'textarea')
  assert.ok(hookAreas.length >= 2, '点击编辑总纲后应展开多行 textarea')
  hookAreas[0].props.onChange({ target: { value: '修订后的深海核心钩子文案' } })
  const saveHeroBtn = findNodes(outlineEditTree, (n) => n.props && n.props['data-edit-soul'] === 'done')[0]
  assert.ok(saveHeroBtn)
  saveHeroBtn.props.onClick()
  assert.equal(controller.getState().app.projects[0].outline.hook, '修订后的深海核心钩子文案')

  // Verify returning back to read-first preview mode after clicking [完成]
  reactStub.resetRenderCursor()
  const outlineBackPreview = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.equal(findNodes(outlineBackPreview, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '点完成后应回到纯净阅览态')
  assert.ok(textOf(outlineBackPreview).includes('修订后的深海核心钩子文案'))

  // 4) Read-first editorial preview cards (ScriptBoardView)
  const scriptReactStub = makeStatefulReactStub()
  const { tests: scriptTests } = await loadClientBundle({ reactStub: scriptReactStub })
  scriptReactStub.resetRenderCursor()
  const scriptPreview = scriptTests.ScriptBoardView({
    t: scriptTests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.equal(findNodes(scriptPreview, (n) => n.type === 'input' || n.type === 'textarea').length, 0, '脚本默认阅览态不应出现输入框')
  const scriptText = textOf(scriptPreview)
  assert.ok(scriptText.includes(sampleScript.visualWorld), '脚本设定卡必须完整展示 visualWorld')
  assert.ok(scriptText.includes(sampleScript.soundscape), '脚本设定卡必须完整展示 soundscape')
  assert.ok(scriptText.includes(sampleScript.scenes[0].onScreenText), '脚本分幕卡必须展示屏幕金句')
  assert.ok(scriptText.includes(sampleScript.scenes[0].visualAction), '脚本分幕卡必须完整展示画面演绎描述')
  assert.ok(scriptText.includes(sampleScript.scenes[0].cameraMove), '脚本分幕卡必须完整展示运镜路径')
  assert.ok(scriptText.includes(sampleScript.scenes[0].transitionToNext), '脚本分幕卡必须完整展示衔接方式')

  // Interactive toggle on scene 0
  const editSceneBtn = findNodes(scriptPreview, (n) => n.props && n.props['data-edit-scene'] === '0')[0]
  assert.ok(editSceneBtn)
  editSceneBtn.props.onClick()
  scriptReactStub.resetRenderCursor()
  const scriptEditTree = scriptTests.ScriptBoardView({
    t: scriptTests.defaultTranslate,
    project: controller.getState().app.projects[0],
    controller,
    liveTimeline: controller.getState().liveTimeline,
  })
  assert.ok(findNodes(scriptEditTree, (n) => n.type === 'textarea').length >= 3, '点击编辑分幕后应出现多行编辑框')

  controller.dispose()
})

test('[channel-b-sync] 切换顶部步骤时主动拉取宿主磁盘大纲/脚本并渲染空态引导无空表单', async () => {
  const { tests } = await loadClientBundle()
  const fetchedUrls = []
  const fakeFetch = async (url) => {
    fetchedUrls.push(String(url))
    if (String(url).includes('/code-animation/api/token')) {
      return { ok: true, json: async () => ({ ok: true, token: 'tok-test' }) }
    }
    if (String(url).includes('/code-animation/api/project/state')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          outline: { title: '磁盘加载大纲', hook: '来自工作区磁盘的完整故事', visualMotif: '发光几何棱镜', palette: ['#070B14', '#38BDF8', '#F472B6'], chapters: [{ id: 'c1', title: '开篇', summary: '完整磁盘章节摘要', mood: '轻快', weight: 1 }] },
          script: { title: '磁盘加载脚本', visualWorld: '极简空间', soundscape: '合成音', scenes: [{ id: 's1', chapterTitle: '开篇', estSeconds: 4, onScreenText: '你好世界', visualAction: '棱镜折射光线', cameraMove: '推进', transitionToNext: '淡化衔接' }] },
          stageReady: false,
          frames: [],
          versions: [],
          video: null,
        }),
      }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }

  const { controller } = makeControllerWith(tests, { fetch: fakeFetch })
  controller.activate()
  await controller.setDraftField('rawInput', '测试已有项目同步')
  await controller.startStudioProject()

  // Before disk sync completes or when idle with null outline, empty guidance card has zero inputs
  const idleEmpty = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    project: { ...controller.getState().app.projects[0], status: 'idle', outline: null },
    controller,
    liveTimeline: {},
  })
  assert.equal(findNodes(idleEmpty, (n) => n.props && n.props['data-outline-empty']).length, 1)
  assert.equal(findNodes(idleEmpty, (n) => n.type === 'input' || n.type === 'textarea').length, 0)

  // Step switch actively invokes refreshProjectState()
  controller.setActiveStep('outline')
  await new Promise((r) => setTimeout(r, 30))

  assert.ok(fetchedUrls.some((u) => u.includes('/code-animation/api/project/state')), '切换步骤时必须主动请求宿主磁盘状态')
  assert.equal(controller.getState().app.projects[0].outline.title, '磁盘加载大纲')
  assert.equal(controller.getState().app.projects[0].script.title, '磁盘加载脚本')
  controller.dispose()
})

test('[zero-cls & latent-canvas] 运行态严禁暴露代码窗与思考刷屏，等待舞台渲染潜空间弥散画布且步骤条使用圆环徽章与 SVG 箭头', async () => {
  const { tests } = await loadClientBundle()
  const { controller, emitEntry, emitRunning } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '一部星核短片')
  await controller.setDraftField('advanceMode', 'direct')
  await controller.startStudioProject()
  const projId = controller.getState().app.activeProjectId
  const sid = controller.getState().app.projects[0].sessionId

  // Emit live thought & code write while running (stage NOT ready yet)
  emitRunning(sid, true)
  emitEntry(sid, {
    type: 'transient',
    event: {
      type: 'assistant/live-chunk',
      data: { chunk: { type: 'reasoning-delta', text: '绝不能泄漏到顶部条的大脑思考草稿文本SECRET_THOUGHT_TEXT' } },
    },
  })
  emitEntry(sid, {
    type: 'transient',
    event: {
      type: 'assistant/live-chunk',
      data: { chunk: { type: 'tool-call-delta', id: 'c1', name: 'write_file', argumentsDelta: '{"Path":"/tmp/ws1/stage/index.html","Content":"const SECRET_CODE_LEAK = 42;"}' } },
    },
  })
  controller.setActiveStep('stage')

  const waitingStudio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })

  // 1) Zero .dca-code-glass and zero leaked thought/code text
  assert.equal(findNodes(waitingStudio, (n) => n.props && String(n.props.className || '').includes('dca-code-glass')).length, 0, '界面严禁再渲染 .dca-code-glass 实时代码窗')
  const waitingText = textOf(waitingStudio)
  assert.equal(waitingText.includes('SECRET_THOUGHT_TEXT'), false, '顶部状态条严禁刷屏显示 thought.text')
  assert.equal(waitingText.includes('SECRET_CODE_LEAK'), false, '界面严禁暴露正在敲写的源码片段')

  // 2) Step nav uses circular number badges + SVG chevron separators
  assert.equal(findNodes(waitingStudio, (n) => n.props && n.props['data-flow-step']).length, 3)
  assert.equal(findNodes(waitingStudio, (n) => n.props && n.props.className === 'dca-step-num').length, 3)

  // 3) Waiting stage renders LatentCanvasTransition with aurora blobs & monotonic progress
  assert.equal(findNodes(waitingStudio, (n) => n.props && n.props['data-latent-canvas'] === 'stage').length, 1)
  assert.equal(findNodes(waitingStudio, (n) => n.props && n.props['data-latent-blob']).length, 3)
  assert.equal(findNodes(waitingStudio, (n) => n.props && n.props['data-live-pulse'] === 'active').length, 1)

  // 4) CSS guarantees zero-CLS fixed 34px pulse bar & denoise reveal animation
  const css = tests.CSS
  assert.ok(css.includes('.dca-pulse-bar') && css.includes('height:34px') && css.includes('flex-wrap:nowrap'), '顶部状态细条必须锁死 34px 单行高度确保 CLS = 0')
  assert.equal(css.includes('.dca-code-glass'), false, 'CSS 中不应再残留 .dca-code-glass')
  assert.ok(css.includes('.dca-denoise-reveal') && css.includes('blur(12px)'), '必须定义去噪显影过渡动效')

  // 5) Once stage_updated arrives while still running: iframe mounts with denoise-reveal + floating refining badge (no layout shift)
  controller.applyWatchEvent(projId, '/tmp/ws1', { type: 'stage_updated', mtime: 10, entryUrl: '/code-animation/api/stage-preview/x/index.html?v=1' })
  controller.applyWatchEvent(projId, '/tmp/ws1', { type: 'frame_ready', index: 1, total: 8, timeSec: 0.4, rel: 'out/frames/frame_01.png', mtime: 10 })

  // Default state: right chat pane MUST be collapsed (immersive canvas) with NO floating expand button!
  assert.equal(controller.getState().rightCollapsed, true, '默认必须隐藏右侧 DSH 对话栏')
  const liveStudio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  const iframe = findNodes(liveStudio, (n) => n.props && n.props['data-stage-iframe'])[0]
  assert.ok(iframe)
  assert.ok(String(iframe.props.className || '').includes('dca-denoise-reveal'), '真实舞台加载时应带去噪显影过渡类名')
  assert.equal(findNodes(liveStudio, (n) => n.props && n.props['data-polishing-badge']).length, 1, '运行中热更新应悬浮固定尺寸精修徽章')
  assert.equal(findNodes(liveStudio, (n) => n.props && n.props['data-frame-ready'] === '1').length, 1)
  assert.equal(findNodes(liveStudio, (n) => n.props && n.props['data-right-pane']).length, 0, '默认隐藏态不得挂载右侧对话栏')
  assert.equal(findNodes(liveStudio, (n) => n.props && n.props['data-right-expand']).length, 0, '不得渲染突兀的右上角悬浮展开按钮')
  assert.equal(findNodes(liveStudio, (n) => n.props && n.props['data-toggle-chat']).length, 1, '顶栏右侧必须提供克制的按需对话抽屉开关')

  // Clicking toggle opens the right drawer with Chat + Trajectory tabs; setRightCollapsed(true) closes cleanly
  controller.toggleRightCollapsed()
  assert.equal(controller.getState().rightCollapsed, false)
  const openedStudio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  assert.equal(findNodes(openedStudio, (n) => n.props && n.props['data-right-pane']).length, 1)
  assert.equal(findNodes(openedStudio, (n) => n.props && n.props['data-right-tab']).length, 2)
  controller.setRightCollapsed(true)
  assert.equal(controller.getState().rightCollapsed, true)

  // Unlock DSH 0.3.0 native trajectory view
  const renderCalls = []
  const chatOut = tests.StageChatView({ renderSlot: (s, p) => { renderCalls.push([s, p]); return { s, p } } })
  const trajOut = tests.StageTrajectoryView({ renderSlot: (s, p) => { renderCalls.push([s, p]); return { s, p } } })
  assert.deepEqual(chatOut, { s: 'conversation.session', p: { view: 'chat' } })
  assert.deepEqual(trajOut, { s: 'conversation.session', p: { view: 'trajectory' } })

  const factoryCalls = []
  tests.StageChatBody({
    view: 'trajectory',
    renderFactorySlot: (name, opts, extra) => { factoryCalls.push({ name, opts, extra }); return 'ok' },
  })
  assert.equal(factoryCalls[0].name, 'conversation.content')
  assert.equal(factoryCalls[0].extra.slots.views, tests.StageTrajectoryView)

  // Check UI text has no forbidden jargon
  const renderedText = textOf(liveStudio)
  assert.equal(/P0|P7|Seam Check|Provisional|Telemetry/i.test(renderedText), false)
  controller.dispose()
})

test('[zero-gradient-dsh-native-gate] 所有 UI 按钮/标题/页面背景/状态条严格零渐变且 Prompt 规范落实直接 write 与任务树', async () => {
  const { tests } = await loadClientBundle()
  const css = tests.CSS

  // Extract rule blocks for UI selectors that MUST have zero linear/radial-gradient
  const forbiddenGradientSelectors = [
    '.dca-btn-primary',
    '.dca-launch{',
    '.dca-launch-title{',
    '.dca-pulse-bar{',
    '.dca-quote-band{',
    '.dca-sticky{',
  ]
  for (const sel of forbiddenGradientSelectors) {
    const start = css.indexOf(sel)
    assert.ok(start >= 0, `CSS 中应包含选择器 ${sel}`)
    const end = css.indexOf('}', start)
    const rule = css.slice(start, end + 1)
    assert.equal(/linear-gradient|radial-gradient/i.test(rule), false, `选择器 ${sel} 严禁使用渐变: ${rule}`)
  }
  assert.ok(css.includes('.dca-btn-primary{') && css.includes('box-shadow:none'), '主按钮必须采用 DSH 原生高对比纯色且无霓虹阴影')
  assert.ok(css.includes('max-width:680px') && css.includes('max-width:620px') && css.includes('max-width:820px'), '必须具备 680/620/820 视觉聚焦居中宽度')

  // Verify package.json declares @deepseek-ai/dsh-client-ui-sidebar-right
  const pkg = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'package.json'), 'utf8'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar-right'), 'package.json 必须注入 @deepseek-ai/dsh-client-ui-sidebar-right')

  // Verify prompts mandate direct write tool + timeline_tree/timeline_tasks, and remove "原子写入"
  for (const fname of ['01-ideate-outline.md', '02-outline-to-script.md', '04-fast-track-direct.md']) {
    const content = readFileSync(join(PLUGIN_ROOT, 'prompts', fname), 'utf8')
    assert.equal(content.includes('原子写入'), false, `${fname} 不应再包含容易诱发 python 脚本绕行的“原子写入”措辞`)
    assert.ok(content.includes('write'), `${fname} 必须明确要求调用 write 工具落盘`)
    assert.ok(content.includes('timeline_tree') && content.includes('timeline_tasks'), `${fname} 必须包含 DSH 原生任务树上报规范`)
  }
})

test('[native-task-tree-integration] 订阅 DSH timeline 投影并渲染顶栏任务树胶囊、等待画布内嵌任务树与原生右侧栏联动', async () => {
  const { tests } = await loadClientBundle()
  const { controller, calls, emitRunning, emitTimeline } = makeControllerWith(tests)
  controller.activate()

  await controller.setDraftField('rawInput', '深海晶格星环短片')
  await controller.startStudioProject()
  const sid = controller.getState().app.projects[0].sessionId
  emitRunning(sid, true)

  // Emit authentic @deepseek-ai/dsh-timeline projection snapshot
  emitTimeline(sid, {
    activeTreeId: 'tree-1',
    trees: [
      {
        id: 'tree-1',
        title: '短片故事大纲创作',
        tasks: [
          { id: 't1', parent: null, title: '拆解核心意图与风格色板', status: 'done', done: [1, 1], timeShare: 1, note: '已选定深海蓝视觉意象' },
          { id: 't2', parent: null, title: '编排章节弧线', status: 'active', done: [1, 2], timeShare: 1, note: '正在打磨高潮章节奏' },
          { id: 't3', parent: null, title: '写入 stage/OUTLINE.json', status: 'pending', done: [0, 1], timeShare: 1, note: '' },
        ],
      },
    ],
  })

  const tt = controller.getState().taskTree
  assert.equal(tt.hasTree, true)
  assert.equal(tt.percent, 50, '3 个等权叶子任务：100% + 50% + 0% 加权总进度应为 50%')
  assert.equal(tt.nodes.length, 3)

  // 1) Waiting outline canvas embeds live compact task tree
  const outlineWait = tests.OutlineDeckView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
  })
  assert.equal(findNodes(outlineWait, (n) => n.props && n.props['data-task-tree-list'] === 'embedded').length, 1, '等待画布下方应内嵌精简任务树')
  assert.ok(textOf(outlineWait).includes('拆解核心意图与风格色板'))
  assert.ok(textOf(outlineWait).includes('50%'))

  // 2) Topbar pill shows 任务树 · 50% and popover opens native timeline sidebar
  const studio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: controller.getState().app.projects[0],
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  const pill = findNodes(studio, (n) => n.props && n.props['data-task-tree-pill'])[0]
  assert.ok(pill, '顶栏必须渲染任务树胶囊')
  assert.ok(textOf(pill).includes('任务树 · 50%'))

  const popTree = tests.TaskTreeTopbarPill({
    taskTree: tt,
    controller,
    open: true,
    onToggle: () => {},
    onClose: () => {},
  })
  const openBtn = findNodes(popTree, (n) => n.props && n.props['data-open-native-timeline'])[0]
  assert.ok(openBtn, '当 sidebarRight 可用时浮层应展示原生右侧栏跳转按钮')
  openBtn.props.onClick()
  assert.ok(calls.some((c) => c[0] === 'sidebarRight.openTabIn' && c[1] === sid && c[2] === 'timeline'), '点击后应调用 sidebarRight.openTabIn(sid, "timeline")')

  controller.dispose()
})

test('[multi-project-isolation] 多项目连续创作严格隔离目录、草稿、会话、产物与切换管理 UI', async () => {
  const reactStub = makeStatefulReactStub()
  const { tests } = await loadClientBundle({ reactStub })
  const bootstrapBodies = []
  const fakeFetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 't-iso' }) }
    if (u.includes('/code-animation/api/project/bootstrap')) {
      const body = init && init.body ? JSON.parse(init.body) : {}
      bootstrapBodies.push(body)
      const projectDir = body.projectRelDir ? `${body.workspace}/${body.projectRelDir}` : body.workspace
      return { ok: true, json: async () => ({ ok: true, projectDir, stageReady: false, versions: [] }) }
    }
    if (u.includes('/code-animation/api/project/state')) {
      return { ok: true, json: async () => ({ ok: true, outline: null, script: null, stageReady: false, frames: [], versions: [] }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }
  const { controller, emitTimeline, emitRunning } = makeControllerWith(tests, { fetch: fakeFetch })
  controller.activate()

  // 1) 创建并推进项目 A 到完整成片态
  controller.setDraftField('rawInput', '项目 A：发光深海灯笼鱼的一镜到底')
  const startA = await controller.startStudioProject()
  assert.equal(startA.ok, true)
  const projA = controller.getState().app.projects[0]
  assert.ok(projA.projectRelDir.startsWith('projects/'), '新建项目必须分配 projects/<pid> 独立相对目录')
  assert.ok(projA.projectDir.endsWith('/' + projA.projectRelDir), 'projectDir 必须锚定到独立物理子目录')
  assert.equal(bootstrapBodies[0].projectRelDir, projA.projectRelDir)

  const outlineA = {
    title: '深海灯笼鱼',
    hook: '漆黑海沟亮起第一盏生物冷光',
    visualMotif: '半透明灯笼鱼触须',
    palette: ['#070B14', '#38BDF8', '#F472B6'],
    chapters: [{ id: 'ch-a1', title: '微光初现', summary: '深海微光渐亮', mood: '静谧', weight: 1 }],
  }
  const scriptA = {
    title: '深海灯笼鱼',
    visualWorld: '深渊荧光剧场',
    soundscape: '低频海流声',
    scenes: [{ id: 'sc-a1', chapterTitle: '微光初现', estSeconds: 5, onScreenText: '光在深海苏醒', visualAction: '鱼群绕光环游', cameraMove: '缓推', transitionToNext: '微光扩散' }],
  }
  controller.saveStoryKind('outline', outlineA)
  await controller.advanceOutlineToScript(outlineA)
  controller.saveStoryKind('script', scriptA)
  await controller.advanceScriptToStage(scriptA)
  controller.applyWatchEvent(projA.id, projA.projectDir, {
    type: 'stage_updated',
    mtime: 1001,
    entryUrl: '/code-animation/api/stage-preview/ticket-a/index.html?v=1',
  })
  controller.applyWatchEvent(projA.id, projA.projectDir, {
    type: 'frame_ready',
    index: 1,
    total: 4,
    timeSec: 0.5,
    rel: 'out/frames/frame_01.png',
    mtime: 1001,
  })
  emitTimeline(projA.sessionId, {
    activeTreeId: 'tree-a',
    trees: [
      {
        id: 'tree-a',
        title: '项目 A 专属任务树',
        tasks: [
          { id: 'tA1', parent: null, title: '项目 A 专属任务', status: 'active', done: [1, 2], timeShare: 1, note: '' },
        ],
      },
    ],
  })
  emitRunning(projA.sessionId, true)
  assert.equal(controller.getState().taskTree.hasTree, true)

  // 2) 点击「换个新片」返回启动台：实时流必须彻底 teardown，草稿栏清空且绝不污染项目 A
  controller.openLauncher()
  assert.equal(controller.getState().viewMode, 'launch')
  assert.equal(controller.getState().app.launchDraft.rawInput, '', '返回启动台后新片草稿必须干净清空')
  assert.equal(controller.getState().taskTree.hasTree, false, '返回启动台必须重置 taskTree')
  assert.equal(controller.getState().activeSessionRef, null, '返回启动台必须释放旧会话引用')

  // 在启动台编辑新片草稿：项目 A 必须毫发无损
  controller.setDraftField('rawInput', '项目 B：极简瑞士网格钟表结构拆解')
  const projAAfterDraft = tests.projectById(controller.getState().app, projA.id)
  assert.equal(projAAfterDraft.rawInput, '项目 A：发光深海灯笼鱼的一镜到底', '编辑启动台草稿绝不得污染已有项目 A')
  assert.equal(projAAfterDraft.stageReady, true)
  assert.equal(projAAfterDraft.outline.title, '深海灯笼鱼')

  // 启动台渲染「最近创作项目」列表
  const launchTree = tests.CodeAnimationPanel({ controller, t: tests.defaultTranslate })
  assert.equal(findNodes(launchTree, (n) => n.props && n.props['data-recent-projects']).length, 1, '启动台应展示最近创作项目列表')
  assert.equal(findNodes(launchTree, (n) => n.props && n.props['data-resume-recent'] === projA.id).length, 1)

  // 3) 启动项目 B：必须 100% 干净零串台
  const startB = await controller.startStudioProject()
  assert.equal(startB.ok, true)
  const projB = tests.projectById(controller.getState().app, controller.getState().app.activeProjectId)
  assert.notEqual(projB.id, projA.id)
  assert.notEqual(projB.projectRelDir, projA.projectRelDir)
  assert.notEqual(projB.projectDir, projA.projectDir)
  assert.notEqual(projB.sessionId, projA.sessionId)
  assert.equal(projB.outline, null, '新项目 B 严禁继承项目 A 的大纲')
  assert.equal(projB.script, null, '新项目 B 严禁继承项目 A 的脚本')
  assert.equal(projB.stageReady, false, '新项目 B 严禁继承项目 A 的舞台就绪态')
  assert.equal(projB.entryUrl, '', '新项目 B 严禁继承项目 A 的预览地址')
  assert.equal(projB.frames.length, 0, '新项目 B 严禁继承项目 A 的胶片帧')
  assert.equal(controller.getState().taskTree.hasTree, false, '新项目 B 严禁残留项目 A 的任务树')

  // 4) 顶栏项目切换器渲染并支持双向无缝切换与删除
  const studioB = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: projB,
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  assert.equal(findNodes(studioB, (n) => n.props && n.props['data-project-switcher'] === projB.id).length, 1, '顶栏应渲染当前项目身份切换胶囊')

  // 切回项目 A：完整恢复项目 A 的大纲、脚本与舞台
  await controller.resumeStudio(projA.id)
  assert.equal(controller.getState().app.activeProjectId, projA.id)
  const restoredA = tests.projectById(controller.getState().app, projA.id)
  assert.equal(restoredA.outline.title, '深海灯笼鱼')
  assert.equal(restoredA.script.scenes.length, 1)
  assert.equal(restoredA.stageReady, true)

  // 删除项目 B
  controller.deleteProject(projB.id)
  assert.equal(tests.projectById(controller.getState().app, projB.id), null)
  assert.equal(tests.startedProjectsOf(controller.getState().app).length, 1)

  controller.dispose()
})

test('[progressive-step-lock] 顶部三步导航严格渐进解锁，未达成前禁止越级跳转', async () => {
  const { tests } = await loadClientBundle()
  const { controller } = makeControllerWith(tests)
  controller.activate()

  // 1) 默认「边看边拍」+「丢个想法」开局：仅解锁 step 1 (outline)，step 2/3 锁定
  controller.setDraftField('rawInput', '一部关于折射棱镜的极简短片')
  controller.setDraftField('entryMode', 'idea')
  controller.setDraftField('advanceMode', 'step_by_step')
  await controller.startStudioProject()
  let proj = tests.projectById(controller.getState().app, controller.getState().app.activeProjectId)
  assert.equal(proj.activeStep, 'outline')
  assert.equal(tests.isStepUnlocked(proj, 'outline'), true)
  assert.equal(tests.isStepUnlocked(proj, 'script'), false)
  assert.equal(tests.isStepUnlocked(proj, 'stage'), false)

  // 控制器强拦截越级跳转
  assert.equal(controller.setActiveStep('script'), false, '未解锁脚本前 setActiveStep("script") 必须返回 false')
  assert.equal(controller.setActiveStep('stage'), false, '未解锁舞台前 setActiveStep("stage") 必须返回 false')
  assert.equal(tests.projectById(controller.getState().app, proj.id).activeStep, 'outline')

  // 顶栏按钮 UI 正确禁用并展示锁定态
  const studioStep1 = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: proj,
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  const btnOutline = findNodes(studioStep1, (n) => n.props && n.props['data-flow-step'] === 'outline')[0]
  const btnScript = findNodes(studioStep1, (n) => n.props && n.props['data-flow-step'] === 'script')[0]
  const btnStage = findNodes(studioStep1, (n) => n.props && n.props['data-flow-step'] === 'stage')[0]
  assert.equal(btnOutline.props.disabled, false)
  assert.equal(btnScript.props.disabled, true)
  assert.equal(btnScript.props['data-step-locked'], 'true')
  assert.equal(btnStage.props.disabled, true)
  assert.equal(btnStage.props['data-step-locked'], 'true')

  // 2) 确认大纲进入脚本后：解锁 step 2，step 3 依然锁定
  const outline = {
    title: '棱镜折射',
    hook: '白光一分为七',
    visualMotif: '三棱镜',
    palette: ['#070B14', '#38BDF8'],
    chapters: [{ id: 'c1', title: '入射', summary: '光束进入棱镜', mood: '清澈', weight: 1 }],
  }
  await controller.advanceOutlineToScript(outline)
  proj = tests.projectById(controller.getState().app, proj.id)
  assert.equal(proj.activeStep, 'script')
  assert.equal(tests.isStepUnlocked(proj, 'script'), true)
  assert.equal(tests.isStepUnlocked(proj, 'stage'), false)
  assert.equal(controller.setActiveStep('stage'), false, '脚本未定稿开拍前仍禁止跳到看大片')
  assert.equal(controller.setActiveStep('outline'), true, '允许随时回看已解锁的大纲')
  assert.equal(controller.setActiveStep('script'), true, '允许切回已解锁的脚本')

  // 3) 脚本定稿开拍后：解锁 step 3
  const script = {
    title: '棱镜折射',
    visualWorld: '纯净光学暗室',
    soundscape: '玻璃共鸣',
    scenes: [{ id: 's1', chapterTitle: '入射', estSeconds: 4, onScreenText: '一束白光', visualAction: '光束射入棱镜', cameraMove: '定格微推', transitionToNext: '色散展开' }],
  }
  await controller.advanceScriptToStage(script)
  proj = tests.projectById(controller.getState().app, proj.id)
  assert.equal(proj.activeStep, 'stage')
  assert.equal(tests.isStepUnlocked(proj, 'stage'), true)

  // 4) 「导个脚本」开局：直接解锁 script，锁定 outline（无大纲）与 stage
  controller.openLauncher()
  controller.setDraftField('entryMode', 'script')
  controller.setDraftField('advanceMode', 'step_by_step')
  controller.setDraftField('rawInput', '{"title":"直导脚本","scenes":[{"id":"s1","chapterTitle":"幕一","estSeconds":4,"onScreenText":"你好","visualAction":"开场"}]}')
  await controller.startStudioProject()
  const scriptStartProj = tests.projectById(controller.getState().app, controller.getState().app.activeProjectId)
  assert.equal(scriptStartProj.activeStep, 'script')
  assert.equal(tests.isStepUnlocked(scriptStartProj, 'outline'), false)
  assert.equal(tests.isStepUnlocked(scriptStartProj, 'script'), true)
  assert.equal(tests.isStepUnlocked(scriptStartProj, 'stage'), false)

  // 5) 「一键直出」开局：3 步全部解锁
  controller.openLauncher()
  controller.setDraftField('entryMode', 'idea')
  controller.setDraftField('advanceMode', 'direct')
  controller.setDraftField('rawInput', '一键直出的星云演进')
  await controller.startStudioProject()
  const directProj = tests.projectById(controller.getState().app, controller.getState().app.activeProjectId)
  assert.equal(tests.isStepUnlocked(directProj, 'outline'), true)
  assert.equal(tests.isStepUnlocked(directProj, 'script'), true)
  assert.equal(tests.isStepUnlocked(directProj, 'stage'), true)

  controller.dispose()
})

test('[legacy-dedup-and-session-recovery] 历史重名根目录项目唯一仲裁剥离、会话真值自愈恢复与删除防复活', async () => {
  const { tests } = await loadClientBundle()
  const { makeMapStorage, makeWorkspaceService } = await import('./helpers.mjs')

  const sharedOutline = {
    title: '慢下来的一分钟',
    hook: '深呼吸，让时间慢下来',
    visualMotif: '柔和呼吸光环',
    palette: ['#070B14', '#38BDF8'],
    chapters: [{ id: 'c1', title: '呼气', summary: '光环缓缓舒张', mood: '静谧', weight: 1 }],
  }
  const realOutline1 = {
    title: '光为什么会弯曲',
    hook: '穿过引力场的一束星光',
    visualMotif: '时空网格与光弧',
    palette: ['#060712', '#818CF8', '#38BDF8'],
    chapters: [{ id: 'c1', title: '曲率', summary: '星光沿着弯曲时空前行', mood: '震撼', weight: 1 }],
  }
  const realScript1 = {
    title: '光为什么会弯曲',
    visualWorld: '深空引力透镜空间',
    soundscape: '空灵弦乐',
    scenes: [{ id: 's1', chapterTitle: '曲率', estSeconds: 5, onScreenText: '光随空间而弯', visualAction: '光束绕行质量体', cameraMove: '缓推', transitionToNext: '拉远' }],
  }

  // Seed legacy localStorage where BOTH projects pointed at root /tmp/ws1 and were polluted with 《慢下来的一分钟》
  const storage = makeMapStorage({
    'dsh-code-animation:v2:state': JSON.stringify({
      version: 2,
      activeProjectId: 'proj-slow',
      projects: [
        {
          id: 'proj-light',
          title: '慢下来的一分钟',
          started: true,
          entryMode: 'idea',
          rawInput: '把《光为什么会弯曲》做成一镜到底的发光变形短片',
          workspaceId: 'ws1',
          workspacePath: '/tmp/ws1',
          projectRelDir: '',
          projectDir: '/tmp/ws1',
          sessionId: 'sess-light',
          activeStep: 'stage',
          status: 'ready',
          outline: sharedOutline,
          script: null,
          stageReady: true,
          finalVideo: { rel: 'out/final.mp4', bytes: 1234, mtime: 500 },
          updatedAt: 100,
        },
        {
          id: 'proj-slow',
          title: '慢下来的一分钟',
          started: true,
          entryMode: 'idea',
          rawInput: '做一个《慢下来的一分钟》呼吸冥想短片',
          workspaceId: 'ws1',
          workspacePath: '/tmp/ws1',
          projectRelDir: '',
          projectDir: '/tmp/ws1',
          sessionId: 'sess-slow',
          activeStep: 'stage',
          status: 'ready',
          outline: sharedOutline,
          script: null,
          stageReady: true,
          finalVideo: { rel: 'out/final.mp4', bytes: 1234, mtime: 500 },
          updatedAt: 200,
        },
      ],
    }),
  })

  const calls = []
  const savedPaths = []
  const fakeFetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-rec' }) }
    if (u.includes('/code-animation/api/project/list')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          workspace: '/tmp/ws1',
          projects: [],
          legacyRoot: {
            projectId: '',
            projectRelDir: '',
            projectDir: '/tmp/ws1',
            workspacePath: '/tmp/ws1',
            sessionId: '',
            title: '慢下来的一分钟',
            outline: sharedOutline,
            script: null,
            stageReady: true,
            stageMtime: 500,
            entryUrl: '/code-animation/api/stage-preview/root/index.html',
            frames: [],
            finalVideo: { rel: 'out/final.mp4', bytes: 1234, mtime: 500 },
            updatedAt: 200,
          },
        }),
      }
    }
    if (u.includes('/code-animation/api/project/bootstrap')) {
      const b = init && init.body ? JSON.parse(init.body) : {}
      savedPaths.push(['bootstrap', b.projectRelDir, b.title])
      return { ok: true, json: async () => ({ ok: true, projectDir: `/tmp/ws1/${b.projectRelDir}` }) }
    }
    if (u.includes('/code-animation/api/story/save')) {
      const b = init && init.body ? JSON.parse(init.body) : {}
      savedPaths.push(['story/save', b.workspace, b.kind, b.data?.title])
      return { ok: true, json: async () => ({ ok: true }) }
    }
    if (u.includes('/code-animation/api/project/state')) {
      return { ok: true, json: async () => ({ ok: true, outline: sharedOutline, stageReady: true, finalVideo: { rel: 'out/final.mp4', bytes: 1234, mtime: 500 } }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }

  const fakeSessions = {
    create: async () => 'sess-new',
    retain(sid) {
      calls.push(['retain', sid])
      const entries = sid === 'sess-light'
        ? [{
          type: 'event',
          event: {
            type: 'assistant/message',
            seq: 1,
            time: 100,
            data: {
              message: {
                content: [
                  { type: 'tool-call', callId: 'c1', name: 'write', arguments: JSON.stringify({ filePath: '/tmp/ws1/stage/OUTLINE.json', content: JSON.stringify(realOutline1) }) },
                  { type: 'tool-call', callId: 'c2', name: 'write', arguments: JSON.stringify({ filePath: '/tmp/ws1/stage/SCRIPT.json', content: JSON.stringify(realScript1) }) },
                ],
              },
            },
          },
        }]
        : []
      const evSrc = { getSnapshot: () => ({ revision: 1, entries }), subscribe: () => () => {} }
      const binding = {
        eventSource: evSrc,
        session: {
          eventSource: evSrc,
          getSnapshot: () => ({ running: false }),
          subscribe: () => () => {},
          projections: { faceOf: () => null },
        },
      }
      return { sessionId: sid, binding, ready: Promise.resolve(binding), release() { calls.push(['release', sid]) } }
    },
  }

  const controller = tests.createController({
    get(name) {
      if (name === 'sessions') return fakeSessions
      if (name === 'workspaces') return makeWorkspaceService([{ workspaceId: 'ws1', title: '工作区', path: '/tmp/ws1' }])
      return undefined
    },
    storage,
    fetch: fakeFetch,
  })
  controller.refreshWorkspaces()
  await controller.reconcileWorkspaceProjects()

  const pSlow = tests.projectById(controller.getState().app, 'proj-slow')
  const pLight = tests.projectById(controller.getState().app, 'proj-light')
  assert.ok(pSlow && pLight)
  assert.equal(pSlow.legacyRootBound, true, '标题/rawInput 与根目录吻合的项目应保留根目录归属')
  assert.equal(pSlow.title, '慢下来的一分钟')
  assert.equal(pLight.legacyRootBound, false, '另一个历史项目必须立即从共享根目录剥离')
  assert.equal(pLight.projectRelDir, 'projects/proj-light')
  assert.equal(pLight.finalVideo, null, '剥离后不得残留另一个项目的克隆 finalVideo')
  assert.equal(pLight.title, '光为什么会弯曲', '应从自身 sessionId 会话历史中找回真实片名')
  assert.equal(pLight.outline.title, '光为什么会弯曲')
  assert.equal(pLight.script.title, '光为什么会弯曲')
  assert.ok(savedPaths.some((s) => s[0] === 'bootstrap' && s[1] === 'projects/proj-light' && s[2] === '光为什么会弯曲'), '恢复后的项目应自动固化至专属隔离目录')
  assert.ok(savedPaths.some((s) => s[0] === 'story/save' && s[1].endsWith('projects/proj-light') && s[2] === 'outline' && s[3] === '光为什么会弯曲'))
  assert.ok(calls.some((c) => c[0] === 'release' && c[1] === 'sess-light'), '临时 retain 读取完非当前项目会话必须 release')

  // Verify delete prevents resurrection on subsequent /project/list scan
  controller.deleteProject('proj-slow')
  await controller.reconcileWorkspaceProjects()
  assert.equal(tests.projectById(controller.getState().app, 'proj-slow'), null, '已删除的根目录项目不得在重新对账时复活')
  assert.equal(controller.getState().app.projects.length, 1)
  controller.dispose()
})

test('[responsive-width-tiers-and-svg-prominence] 全尺寸容器宽度分级、零重叠 Grid 顶栏、纯 SVG 图标凸显与窄屏浮层抽屉', async () => {
  const { tests } = await loadClientBundle()
  assert.equal(tests.resolveWidthTier(1024), 'wide')
  assert.equal(tests.resolveWidthTier(800), 'medium')
  assert.equal(tests.resolveWidthTier(600), 'compact')
  assert.equal(tests.resolveWidthTier(420), 'narrow')

  const css = tests.CSS
  assert.ok(css.includes('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)'), '顶栏必须采用永不重叠三区 Grid 布局')
  assert.ok(css.includes('container-type:inline-size;container-name:dca-top'), '顶栏应支持容器查询')
  assert.ok(css.includes('@container dca-top (max-width:859px)'), '应包含 medium 档容器查询')
  assert.ok(css.includes('@container dca-top (max-width:659px)'), '应包含 compact 档容器查询')
  assert.ok(css.includes('@container dca-top (max-width:499px)'), '应包含 narrow 档容器查询')
  assert.ok(css.includes('max-width:min(340px,calc(100vw - 24px))'), '下拉浮层必须有视口防溢出保护')
  assert.ok(css.includes('.dca-step-btn:not(.dca-step-btn-on) .dca-step-label{display:none;}'), 'compact 下应隐藏非激活步骤文字凸显状态图标')

  const { controller } = makeControllerWith(tests)
  controller.activate()
  controller.setDraftField('rawInput', '响应式测试短片')
  controller.setDraftField('advanceMode', 'direct')
  await controller.startStudioProject()
  controller.toggleRightCollapsed()

  const proj = controller.getState().app.projects[0]
  const narrowStudio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: proj,
    controller,
    widthTier: 'narrow',
    panelWidth: 440,
    isPanelNarrow: true,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  const topbar = findNodes(narrowStudio, (n) => n.props && String(n.props.className || '').includes('dca-topbar'))[0]
  assert.equal(topbar.props['data-width-tier'], 'narrow')
  const leftPane = findNodes(narrowStudio, (n) => n.props && String(n.props.className || '').includes('dca-left-pane'))[0]
  assert.equal(leftPane.props['data-width-tier'], 'narrow')
  assert.equal(findNodes(narrowStudio, (n) => n.props && n.props['data-right-backdrop']).length, 1, '窄屏展开右栏必须渲染遮罩')
  const rightPane = findNodes(narrowStudio, (n) => n.props && n.props['data-right-pane'])[0]
  assert.ok(String(rightPane.props.className || '').includes('dca-right-pane-overlay'), '窄屏右栏必须切换为浮层抽屉')

  // All collapsible icon buttons must have descriptive title attributes
  for (const attr of ['data-back-launcher', 'data-project-switcher', 'data-task-tree-pill', 'data-versions-btn', 'data-toggle-chat']) {
    const btn = findNodes(narrowStudio, (n) => n.props && n.props[attr])[0]
    assert.ok(btn && btn.props.title, `${attr} 必须带 title 提示方便纯图标态识别`)
  }
  controller.dispose()
})

test('[unified-auto-mp4-no-manual-btn] 移除手动导出 MP4 按钮、回合结束自动兜底压制与带令牌 Blob 下载', async () => {
  const { tests } = await loadClientBundle()
  let exportCallCount = 0
  let artifactAuthHeader = ''
  let hostStageReady = false
  let hostStageMtime = 0
  let hostFinalVideo = null
  const fakeFetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-mp4' }) }
    if (u.includes('/code-animation/api/project/state')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          stageReady: hostStageReady,
          stageMtime: hostStageMtime,
          entryUrl: hostStageReady ? '/code-animation/api/stage-preview/auto/index.html?v=1' : '',
          frames: [],
          versions: [],
          finalVideo: hostFinalVideo,
        }),
      }
    }
    if (u.includes('/code-animation/api/project/export-status')) {
      return { ok: true, json: async () => ({ ok: true, job: { status: 'done', percent: 100 }, finalVideo: { rel: 'out/final.mp4', bytes: 2048, mtime: 2000 } }) }
    }
    if (u.includes('/code-animation/api/project/export')) {
      exportCallCount += 1
      return { ok: true, json: async () => ({ ok: true, job: { status: 'running', percent: 35 } }) }
    }
    if (u.includes('/code-animation/api/artifact')) {
      artifactAuthHeader = (init && init.headers && init.headers['x-code-animation-token']) || ''
      return { ok: true, blob: async () => new Blob(['MP4DATA'], { type: 'video/mp4' }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }
  const { controller, emitRunning } = makeControllerWith(tests, { fetch: fakeFetch })
  controller.activate()
  controller.setDraftField('rawInput', '自动成片测试短片')
  controller.setDraftField('advanceMode', 'direct')
  await controller.startStudioProject()
  const projId = controller.getState().app.activeProjectId
  const proj = tests.projectById(controller.getState().app, projId)

  // 1) Manual export MP4 button MUST NOT exist anywhere in topbar
  const studio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: proj,
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  assert.equal(findNodes(studio, (n) => n.props && n.props['data-export-mp4']).length, 0, '顶栏严禁再保留手动导出 MP4 按钮')

  // 2) Turn ends with stageReady=true & no final.mp4 -> auto-triggers /project/export fallback
  emitRunning(proj.sessionId, true)
  hostStageReady = true
  hostStageMtime = 1500
  controller.applyWatchEvent(projId, proj.projectDir, {
    type: 'stage_updated',
    mtime: 1500,
    entryUrl: '/code-animation/api/stage-preview/auto/index.html?v=1',
  })
  emitRunning(proj.sessionId, false)
  await new Promise((r) => setTimeout(r, 40))
  assert.equal(exportCallCount, 1, '回合结束且缺少 final.mp4 时必须自动兜底发起压制')

  const synthesizingProj = tests.projectById(controller.getState().app, projId)
  assert.equal(tests.projectStageBadge(synthesizingProj), '合成中')
  const synthBar = tests.LiveTimelineBar({ t: tests.defaultTranslate, state: controller.getState(), project: synthesizingProj })
  assert.ok(textOf(synthBar).includes('正在自动合成 MP4 成片'), '状态细条应安静显示自动合成进度')

  // 3) Once video_ready arrives, badge unifies to 已成片 & fresh check skips duplicate export
  hostFinalVideo = { rel: 'out/final.mp4', bytes: 4096, mtime: 2000 }
  controller.applyWatchEvent(projId, proj.projectDir, {
    type: 'video_ready',
    finalVideo: hostFinalVideo,
  })
  const readyProj = tests.projectById(controller.getState().app, projId)
  assert.equal(tests.projectStageBadge(readyProj), '已成片', '统一状态文案为 已成片（不再区分 已导片）')
  const readyBar = tests.LiveTimelineBar({ t: tests.defaultTranslate, state: controller.getState(), project: readyProj })
  assert.ok(textOf(readyBar).includes('片场就绪 · MP4 已输出'))

  const readyStudio = tests.StudioWorkspaceView({
    t: tests.defaultTranslate,
    state: controller.getState(),
    project: readyProj,
    controller,
    renderSlot: (name, args) => ({ slot: name, args }),
    SessionProvider: ({ children }) => children,
    ErrorBoundaryComp: null,
  })
  assert.equal(findNodes(readyStudio, (n) => n.props && n.props['data-download-mp4']).length, 1)
  assert.equal(findNodes(readyStudio, (n) => n.props && n.props['data-theater-download-mp4']).length, 1)

  const skipRes = await controller.ensureAutoMp4Output(projId, { ok: true })
  assert.equal(skipRes.skipped, 'already_fresh')
  assert.equal(exportCallCount, 1, 'final.mp4 已最新时绝不重复压制')

  // 4) Authenticated Blob download sends x-code-animation-token and sets notice with out/final.mp4
  const dlRes = await controller.downloadFinalVideo()
  assert.equal(dlRes.ok, true)
  assert.equal(artifactAuthHeader, 'tok-mp4', '成片下载必须携带进程令牌头避免 403')
  assert.ok(controller.getState().notice.includes('out/final.mp4'))

  controller.dispose()
})

test('[model-catalog-ordering-and-filtering] package.json 注入齐全、分组按原生排序、过滤官方 off 档并支持搜索与实时刷新', async () => {
  const pkg = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'package.json'), 'utf8'))
  const injects = pkg.dsh && pkg.dsh.client && pkg.dsh.client.inject
  assert.ok(Array.isArray(injects))
  assert.ok(injects.includes('@deepseek-ai/dsh-api-remotes'))
  assert.equal(injects.includes('@deepseek-ai/dsh-api-settings-controller'), false, '不应注入无 ./client 导出的宿主专用包 dsh-api-settings-controller')
  assert.ok(injects.includes('@deepseek-ai/dsh-client-ui-model-selection'))

  const { tests } = await loadClientBundle()
  const rawCatalog = {
    ok: true,
    value: {
      default: { provider: 'deepseek-official', model: 'deepseek-chat', reasoningEffort: 'medium' },
      routableProviders: ['google', 'deepseek-official', 'deepseek-account'],
      groups: [
        {
          id: 'google',
          name: 'Google',
          models: [
            {
              id: 'gemini-2.5-flash',
              name: 'Gemini Flash',
              badge: { text: { zh: '极速', en: 'Fast' }, tone: 'success' },
              reasoning: {
                defaultEffort: 'low',
                efforts: [
                  { id: 'off', name: 'Off' },
                  { id: 'low', name: 'Low' },
                  { id: 'high', name: 'High' },
                ],
              },
            },
          ],
        },
        {
          id: 'deepseek-official',
          name: 'DeepSeek API',
          models: [
            {
              id: 'deepseek-chat',
              name: 'DeepSeek Chat',
              reasoning: {
                defaultEffort: 'medium',
                efforts: [
                  { id: 'off', name: 'Off' },
                  { id: 'low', name: 'Low' },
                  { id: 'medium', name: 'Medium' },
                  { id: 'high', name: 'High' },
                ],
              },
            },
          ],
        },
        {
          id: 'deepseek-account',
          name: 'Account',
          models: [
            {
              id: 'deepseek-r1',
              name: 'DeepSeek R1',
              badge: { text: '推荐', tone: 'info' },
              reasoning: {
                defaultEffort: 'high',
                efforts: [
                  { id: 'off', name: 'Off' },
                  { id: 'high', name: 'High' },
                ],
              },
            },
            { id: 'deepseek-v3', name: 'DeepSeek V3' },
            { id: 'deepseek-pro', name: 'DeepSeek Pro' },
          ],
        },
      ],
      failures: [{ id: 'anthropic', name: 'Anthropic', message: '缺少 API Key' }],
    },
  }

  const normalized = tests.normalizeModelCatalogResponse(rawCatalog, null, tests.defaultTranslate)
  assert.equal(normalized.status, 'ready')
  assert.deepEqual(normalized.groups.map((g) => g.id), ['deepseek-account', 'deepseek-official', 'google'])
  assert.equal(normalized.groups[0].name, 'DeepSeek 账号')
  // Official providers hide 'off' unless it is defaultEffort
  assert.deepEqual(normalized.groups[0].models[0].reasoning.efforts.map((e) => e.id), ['high'])
  assert.deepEqual(normalized.groups[1].models[0].reasoning.efforts.map((e) => e.id), ['low', 'medium', 'high'])
  // Third-party keeps 'off'
  assert.deepEqual(normalized.groups[2].models[0].reasoning.efforts.map((e) => e.id), ['off', 'low', 'high'])
  assert.equal(normalized.groups[2].models[0].badgeText, '极速')
  assert.equal(normalized.failures.length, 1)

  const filtered = tests.filterModelCatalogGroups(normalized.groups, 'flash')
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].models[0].id, 'gemini-2.5-flash')

  // Live refresh via remote.$on & connection/reset
  let catalogCalls = 0
  const eventHandlers = {}
  let resetHandler = null
  const remote = {
    models: {
      async catalog() {
        catalogCalls += 1
        return rawCatalog
      },
    },
    $on(name, fn) {
      eventHandlers[name] = fn
      return () => { delete eventHandlers[name] }
    },
  }
  const { controller } = makeControllerWith(tests, {
    remote,
    onHostReset(fn) {
      resetHandler = fn
      return () => { resetHandler = null }
    },
  })
  controller.activate()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(catalogCalls, 1)
  assert.equal(controller.getState().modelCatalog.status, 'ready')
  for (const evName of ['llm/adapters-updated', 'llm/models-updated', 'settings/document-updated', 'credentials/record-updated', 'credentials/reference-updated']) {
    assert.equal(typeof eventHandlers[evName], 'function', `必须订阅 ${evName}`)
  }
  eventHandlers['llm/models-updated']()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(catalogCalls, 2)
  assert.equal(typeof resetHandler, 'function')
  resetHandler()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(catalogCalls, 3)

  controller.dispose()
  assert.equal(eventHandlers['llm/models-updated'], undefined, 'dispose 时必须解绑 remote.$on')
  assert.equal(resetHandler, null, 'dispose 时必须解绑 connection/reset')
})

test('[launchpad-model-selection-locks-session-before-prompt] 首页选模型开拍前严格锁定会话、匹配首轮引导、记忆偏好并隔离项目', async () => {
  const reactStub = makeStatefulReactStub()
  const { tests } = await loadClientBundle({ reactStub })
  const catalogData = {
    ok: true,
    value: {
      default: { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'high' },
      routableProviders: ['deepseek-official', 'google'],
      groups: [
        {
          id: 'deepseek-official',
          name: 'DeepSeek API',
          models: [
            {
              id: 'deepseek-reasoner',
              name: 'DeepSeek Reasoner',
              reasoning: { defaultEffort: 'high', efforts: [{ id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }] },
            },
            { id: 'deepseek-v3', name: 'DeepSeek V3' },
            { id: 'deepseek-v3-turbo', name: 'DeepSeek V3 Turbo' },
          ],
        },
        {
          id: 'google',
          name: 'Google',
          models: [
            {
              id: 'gemini-2.5-flash',
              name: 'Gemini 2.5 Flash',
              badge: { text: '极速', tone: 'success' },
              reasoning: { defaultEffort: 'low', efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] },
            },
            { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
          ],
        },
      ],
      failures: [],
    },
  }

  let failNextSelect = false
  const selectCalls = []
  const remote = {
    models: { catalog: async () => catalogData },
    session: {
      selectModel: async (payload) => {
        calls.push(['selectModel', payload])
        selectCalls.push(payload)
        if (failNextSelect) {
          return { ok: false, error: { code: 'session/model-unavailable', message: '该模型暂不可用' } }
        }
        return { ok: true }
      },
    },
  }
  const { controller, calls, emitModelSelection } = makeControllerWith(tests, {
    remote,
    subscribeModelProjection: true,
  })
  controller.activate()
  await new Promise((r) => setTimeout(r, 20))

  // Launchpad renders model pill & opens popover with search (total models = 5 > 4)
  reactStub.resetRenderCursor()
  const launchTree1 = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  const modelTrigger = findNodes(launchTree1, (n) => n.props && n.props['data-launch-model-trigger'] === 'true')[0]
  assert.ok(modelTrigger, '首页对话框内应渲染模型选择胶囊')
  assert.ok(textOf(modelTrigger).includes('DeepSeek Reasoner'), '未手动选择时应显示全局默认模型')
  assert.equal(findNodes(launchTree1, (n) => n.props && n.props['data-launch-effort-trigger'] === 'true').length, 1, '支持推理强度的模型应显示思考强度胶囊')

  modelTrigger.props.onClick()
  reactStub.resetRenderCursor()
  const launchTreeOpen = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  assert.equal(findNodes(launchTreeOpen, (n) => n.props && n.props['data-launch-model-popover'] === 'true').length, 1)
  assert.equal(findNodes(launchTreeOpen, (n) => n.props && n.props['data-model-search-input'] === 'true').length, 1, '可选模型 > 4 时显示搜索框')
  assert.equal(findNodes(launchTreeOpen, (n) => n.props && n.props['data-model-refresh'] === 'true').length, 1)

  // Choose agile model with high reasoning effort and launch Project 1 in direct mode
  controller.setDraftModelSelection({ provider: 'google', model: 'gemini-2.5-flash', reasoningEffort: 'high' })
  controller.setDraftField('advanceMode', 'direct')
  controller.setDraftField('rawInput', '一部关于星轨旋转的极简动画')
  const start1 = await controller.startStudioProject()
  assert.equal(start1.ok, true)

  const selectIdx = calls.findIndex((c) => c[0] === 'selectModel')
  const promptIdx = calls.findIndex((c) => c[0] === 'prompt')
  assert.ok(selectIdx >= 0 && promptIdx >= 0, '必须同时调用 selectModel 与 prompt')
  assert.ok(selectIdx < promptIdx, 'remote.session.selectModel 必须严格先于 session.prompt 调用')
  assert.deepEqual(selectCalls[0], {
    sessionId: start1.sessionId,
    provider: 'google',
    model: 'gemini-2.5-flash',
    reasoningEffort: 'high',
  })

  // Step 1 prompt got agile model guidance (stage-sdk.js)
  const sentPrompt1 = calls[promptIdx][2][0].text
  assert.ok(sentPrompt1.includes('stage-sdk.js'), '一键直出首轮提示词必须按所选敏捷模型注入 stage-sdk.js 护航')

  // LiveTimelineBar renders active model chip
  const proj1 = controller.getState().app.projects[0]
  const barTree = tests.LiveTimelineBar({ t: tests.defaultTranslate, state: controller.getState(), project: proj1 })
  const chip = findNodes(barTree, (n) => n.props && n.props['data-active-model-chip'] === 'true')[0]
  assert.ok(chip && textOf(chip).includes('Gemini 2.5 Flash'))

  // Mid-session projection sync updates active project's modelSelection
  emitModelSelection(proj1.sessionId, { next: { provider: 'deepseek-official', model: 'deepseek-reasoner', reasoningEffort: 'medium' } })
  assert.equal(tests.projectById(controller.getState().app, proj1.id).modelSelection.model, 'deepseek-reasoner')
  assert.equal(tests.projectById(controller.getState().app, proj1.id).modelSelection.reasoningEffort, 'medium')

  // Opening launcher remembers user's draft preference (google/gemini-2.5-flash)
  controller.openLauncher()
  assert.equal(controller.getState().app.launchDraft.modelSelection.model, 'gemini-2.5-flash')

  // Error path: session/model-unavailable aborts prompt send
  failNextSelect = true
  calls.length = 0
  controller.setDraftField('rawInput', '第二个应当被拦截的项目')
  const start2 = await controller.startStudioProject()
  assert.equal(start2.ok, false)
  assert.equal(start2.code, 'session/model-unavailable')
  assert.equal(calls.some((c) => c[0] === 'prompt'), false, '切换模型失败时严禁盲发 prompt')
  assert.ok(controller.getState().notice.includes('不可用'))
  // Project 1 remains isolated
  assert.equal(tests.projectById(controller.getState().app, proj1.id).modelSelection.model, 'deepseek-reasoner')

  controller.dispose()
})

test('[model-catalog-graceful-degradation] 无 remote.models 服务时首页降级显示默认文案且仍可顺畅开拍', async () => {
  const { tests } = await loadClientBundle()
  const { controller, calls } = makeControllerWith(tests, { remote: undefined })
  controller.activate()
  await new Promise((r) => setTimeout(r, 15))
  assert.equal(controller.getState().modelCatalog.status, 'unavailable')

  const launchTree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  const trigger = findNodes(launchTree, (n) => n.props && n.props['data-launch-model-trigger'] === 'true')[0]
  assert.ok(trigger && textOf(trigger).includes('跟随默认模型'))

  controller.setDraftField('rawInput', '无模型目录服务也能正常开拍')
  const res = await controller.startStudioProject()
  assert.equal(res.ok, true)
  assert.equal(calls.some((c) => c[0] === 'prompt'), true)
  controller.dispose()
})

test('[cordis-dotted-remote-services-and-late-mount] 模拟真实 Cordis Proxy 禁读 remote.models、异步晚挂载恢复与 modelDirectories.catalog 兜底', async () => {
  const { tests } = await loadClientBundle()
  const catalogData = {
    ok: true,
    value: {
      default: { provider: 'deepseek-account', model: 'deepseek-chat', reasoningEffort: 'high' },
      routableProviders: ['deepseek-account'],
      groups: [
        {
          id: 'deepseek-account',
          name: 'Account',
          models: [
            {
              id: 'deepseek-chat',
              name: 'DeepSeek Chat',
              reasoning: { defaultEffort: 'high', efforts: [{ id: 'off', name: 'Off' }, { id: 'high', name: 'High' }] },
            },
          ],
        },
      ],
      failures: [],
    },
  }

  // Case 1: Real Cordis Proxy throws when accessing remote.models / remote.session directly
  const order = []
  const remoteProxy = new Proxy({ $on: () => () => {} }, {
    get(target, prop) {
      if (prop === 'models' || prop === 'session') {
        throw new Error(`cannot get property "remote.${String(prop)}" without inject`)
      }
      return target[prop]
    },
  })
  const calls1 = []
  const sh1 = makeControllerWith(tests, {
    remote: remoteProxy,
    remoteModels: {
      async catalog() {
        order.push('catalog')
        return catalogData
      },
    },
    remoteSession: {
      async selectModel(payload) {
        order.push(['selectModel', payload.provider, payload.model, payload.reasoningEffort])
        calls1.push(payload)
        return { ok: true }
      },
    },
  })
  sh1.controller.activate()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(sh1.controller.getState().modelCatalog.status, 'ready', '必须通过 ctx.get("remote.models") 绕过 Cordis without inject 报错')
  assert.equal(sh1.controller.getState().modelCatalog.groups[0].models[0].id, 'deepseek-chat')

  sh1.controller.setDraftField('rawInput', '测试 Cordis 点号服务直读')
  const startRes = await sh1.controller.startStudioProject()
  assert.equal(startRes.ok, true)
  assert.equal(calls1.length, 1)
  assert.equal(calls1[0].model, 'deepseek-chat')
  assert.equal(order.some((x) => Array.isArray(x) && x[0] === 'selectModel'), true)
  sh1.controller.dispose()

  // Case 2: Late mount via internal/service recovers from unavailable -> ready and binds remote.$on
  let mounted = false
  let serviceReadyFn = null
  const lateEvents = {}
  const lateCtrl = tests.createController({
    get(name) {
      if (name === 'sessions') return makeControllerWith(tests).controller ? undefined : undefined
      if (name === 'remote' && mounted) {
        return {
          $on(ev, fn) {
            lateEvents[ev] = fn
            return () => { delete lateEvents[ev] }
          },
        }
      }
      if (name === 'remote.models' && mounted) {
        return { catalog: async () => catalogData }
      }
      return undefined
    },
    storage: undefined,
    t: tests.defaultTranslate,
    onServiceReady(fn) {
      serviceReadyFn = fn
      return () => { serviceReadyFn = null }
    },
  })
  lateCtrl.activate()
  await new Promise((r) => setTimeout(r, 15))
  assert.equal(lateCtrl.getState().modelCatalog.status, 'unavailable')
  mounted = true
  assert.equal(typeof serviceReadyFn, 'function')
  serviceReadyFn('remote.models')
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(lateCtrl.getState().modelCatalog.status, 'ready', 'remote.models 异步晚挂载后应自动恢复 ready')
  assert.equal(typeof lateEvents['llm/models-updated'], 'function', '晚挂载后应自动补绑 remote.$on 事件')
  lateCtrl.dispose()
  assert.equal(serviceReadyFn, null)

  // Case 3: Fallback to modelDirectories.catalog.load() when remote.models is absent
  let nativeLoadCalls = 0
  let storeListener = null
  const nativeStore = {
    getSnapshot: () => ({ status: 'idle', value: null, error: null }),
    subscribe: (fn) => { storeListener = fn; return () => { storeListener = null } },
  }
  const sh3 = makeControllerWith(tests, {
    remote: undefined,
    remoteModels: undefined,
    modelDirectories: {
      catalog: {
        store: nativeStore,
        async load() {
          nativeLoadCalls += 1
          return catalogData.value
        },
        invalidate() {},
      },
    },
  })
  sh3.controller.activate()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(nativeLoadCalls, 1)
  assert.equal(sh3.controller.getState().modelCatalog.status, 'ready')
  assert.equal(sh3.controller.getState().modelCatalog.groups[0].models[0].name, 'DeepSeek Chat')
  assert.equal(typeof storeListener, 'function')
  sh3.controller.dispose()
  assert.equal(storeListener, null)
})

test('[idea-sparks-gallery-and-seed-guard] 摇个脑洞 2.0 渲染 3 张 SVG 参考卡、联动填充草稿、保护用户手写关键词与窄屏自适应', async () => {
  const { tests } = await loadClientBundle()
  const sparkBodies = []
  const batch1 = [
    {
      id: 'sp-1',
      title: '浓缩坠入冰牛奶',
      tag: '流体冷知识',
      hook: '一滴深褐咖啡撞入冰奶，演完流体涡环舞蹈。',
      prompt: '拍一支浓缩坠入冰牛奶的微距流体短片：水珠撞击液面分裂出对流羽流并缓缓静止。',
      styleId: 'custom_dna',
      customTone: '复古胶片、暖橙逆光、微距散景',
      aspectRatio: '16:9',
      durationFeel: '25',
      visualRef: { composition: 'fluid_nebula', palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'], motionNote: '微距流体 · 柔和散景' },
    },
    {
      id: 'sp-2',
      title: '键帽多米诺城市',
      tag: '解压物理机关',
      hook: '清脆敲击唤醒整座键盘城市，掀开弹性波浪。',
      prompt: '拍一支键帽多米诺城市短片：乳白机械键帽回弹推倒光柱，末枚点亮全城暖灯。',
      styleId: 'kinetic_editorial',
      customTone: '奶油纸感、弹性撞色、复古海报',
      aspectRatio: '9:16',
      durationFeel: '10',
      visualRef: { composition: 'domino_cascade', palette: ['#FBF6EC', '#1D2433', '#E64833', '#2359D1', '#F0B429'], motionNote: '物理连锁 · 弹簧过冲' },
    },
    {
      id: 'sp-3',
      title: '千纸鹤的风洞舞',
      tag: '治愈光影剧场',
      hook: '折纸千纸鹤迎着青色流线滑翔展开重组。',
      prompt: '拍一支千纸鹤风洞短片：方纸沿对角折痕立起成翼，迎风穿梭流线漩涡。',
      styleId: 'concept_morph',
      customTone: '抹茶和纸、朱砂点睛、温润留白',
      aspectRatio: '1:1',
      durationFeel: '45',
      visualRef: { composition: 'origami_morph', palette: ['#F2F0E4', '#2F3E34', '#C84B31', '#6E8B6B', '#1C221E'], motionNote: '折痕展开 · 立体重组' },
    },
  ]

  const fakeFetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-sp' }) }
    if (u.includes('/code-animation/api/story/sparks')) {
      const body = init && init.body ? JSON.parse(init.body) : {}
      sparkBodies.push(body)
      return { ok: true, json: async () => ({ ok: true, source: 'llm', modelLabel: 'DeepSeek V3', sparks: batch1 }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }

  const { controller } = makeControllerWith(tests, { fetch: fakeFetch })

  // 1) Empty input -> rollIdeaSparks opens tray, fetches /story/sparks, auto-applies card 1
  const r1 = await controller.rollIdeaSparks()
  assert.equal(r1.ok, true)
  assert.equal(r1.source, 'llm')
  assert.equal(sparkBodies[0].seedText, '')
  assert.equal(controller.getState().sparks.open, true)
  assert.equal(controller.getState().sparks.items.length, 3)
  assert.equal(controller.getState().app.launchDraft.rawInput, batch1[0].prompt, '空输入框首摇应自动预填第 1 张卡片')

  // Render Launchpad and assert 3 spark cards + SparkVisualRefArt SVG compositions
  const tree1 = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  assert.equal(findNodes(tree1, (n) => n.props && n.props['data-spark-tray'] === 'true').length, 1)
  const cards = findNodes(tree1, (n) => n.props && n.props['data-spark-card']).slice(0, 3)
  assert.equal(cards.length, 3)
  assert.equal(findNodes(tree1, (n) => n.props && n.props['data-spark-composition']).length, 3)
  assert.ok(textOf(tree1).includes('由 DeepSeek V3 实时推演'))

  // Clicking card 2 syncs prompt, styleId, aspectRatio, durationFeel, customColor, customTone
  cards[1].props.onClick()
  const draftAfter2 = controller.getState().app.launchDraft
  assert.equal(draftAfter2.rawInput, batch1[1].prompt)
  assert.equal(draftAfter2.styleId, 'kinetic_editorial')
  assert.equal(draftAfter2.aspectRatio, '9:16')
  assert.equal(draftAfter2.durationFeel, '10')
  assert.equal(draftAfter2.customColor, '#E64833')
  assert.equal(draftAfter2.customTone, batch1[1].customTone)

  // Verify all 8 SparkVisualRefArt compositions render valid <svg viewBox="0 0 240 112">
  for (const comp of tests.VISUAL_REF_COMPOSITIONS) {
    const svg = tests.SparkVisualRefArt({ composition: comp, palette: ['#111111', '#222222', '#3366FF', '#EEEEEE', '#FF6644'], uid: comp })
    assert.equal(svg.type, 'svg', `构图 ${comp} 必须返回 <svg>`)
    assert.equal(svg.props.viewBox, '0 0 240 112')
  }

  // 2) Handwritten text guard: user types their own words -> NEVER overwritten, sent as seedText
  controller.setDraftField('rawInput', '会发光的机械鲸鱼')
  const seedTree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  assert.equal(findNodes(seedTree, (n) => n.props && n.props['data-spark-expand-seed'] === 'true').length, 1, '手写关键词时应出现「顺着当前词推演」按钮')

  await controller.rollIdeaSparks()
  assert.equal(sparkBodies[1].seedText, '会发光的机械鲸鱼', '手写关键词必须作为 seedText 传给宿主推演')
  assert.equal(controller.getState().app.launchDraft.rawInput, '会发光的机械鲸鱼', '严禁粗暴覆盖用户手写文字')
  assert.ok(controller.getState().sparks.recentTitles.includes('浓缩坠入冰牛奶'))

  // 3) Switching category calls /story/sparks with selected category
  await controller.setSparkCategory('curious_science')
  assert.equal(sparkBodies[2].category, 'curious_science')
  assert.ok(sparkBodies[2].excludeTitles.includes('键帽多米诺城市'))

  // 4) Close tray cleanly
  controller.closeSparkTray()
  assert.equal(controller.getState().sparks.open, false)

  // 5) Responsive single-column rule present in CSS
  assert.ok(tests.CSS.includes('@container dca-launch (max-width:619px){.dca-spark-grid{grid-template-columns:1fr;}'))
  assert.ok(tests.CSS.includes('.dca-launch[data-width-tier="narrow"] .dca-spark-grid{grid-template-columns:1fr;}'))

  controller.dispose()
})

test('[white-screen-hardening] 依赖注入含 ui-session、畸形持久化状态零崩溃、HMR 冲突不阻断 main 注册、顶层 ErrorBoundary 含恢复卡片', async () => {
  const pkg = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'package.json'), 'utf8'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-session'), 'package.json 必须注入 @deepseek-ai/dsh-client-ui-session 以保障 session scope adapter')

  const { module: clientMod, tests } = await loadClientBundle()

  // 1) Malformed persisted states normalize cleanly and render without throwing
  const malformedCases = [
    {
      name: 'outline-null-chapter-and-object-fields',
      state: {
        version: 2,
        activeProjectId: 'p1',
        projects: [{
          id: 'p1',
          started: true,
          activeStep: 'outline',
          title: { bad: 1 },
          outline: { title: { nested: true }, hook: 42, visualMotif: { x: 1 }, palette: [null, '#111111', '#222222'], chapters: [null, { id: null, title: null, summary: { s: 1 }, weight: 'bad' }] },
        }],
      },
    },
    {
      name: 'script-null-scene-and-object-fields',
      state: {
        version: 4,
        activeProjectId: 'p1',
        projects: [{
          id: 'p1',
          started: true,
          activeStep: 'script',
          script: { title: { bad: 1 }, visualWorld: { nested: 1 }, soundscape: null, scenes: [null, { chapterTitle: null, estSeconds: 'NaN', onScreenText: 123, visualAction: { nested: 2 } }] },
        }],
      },
    },
    {
      name: 'stage-null-frames-and-versions',
      state: {
        version: 4,
        activeProjectId: 'p1',
        projects: [{
          id: 'p1',
          started: true,
          activeStep: 'stage',
          stageReady: true,
          entryUrl: '/code-animation/api/stage-preview/index.html',
          frames: [null, { index: 1, rel: 'out/frames/frame_01.png' }],
          versions: [null, { id: 'v1', label: { bad: 1 }, note: { n: 2 } }],
          script: { title: 'T', scenes: [null, { id: 's1', chapterTitle: { c: 1 }, estSeconds: -5 }] },
        }],
      },
    },
  ]

  for (const tc of malformedCases) {
    const store = makeMapStorage({ 'dsh-code-animation:v2:state': JSON.stringify(tc.state) })
    const ctrl = tests.createController({ get: () => undefined, storage: store })
    const tree = tests.CodeAnimationPanel({ controller: ctrl, t: tests.defaultTranslate })
    const expanded = expandTree(tree)
    assert.ok(expanded, `${tc.name} 必须成功渲染`)
    assert.equal(typeof tests.safeText({ bad: 1 }, 'ok'), 'string')
    assert.equal(tests.safeText({ bad: 1 }, 'ok'), 'ok')
    assert.equal(tests.safeText(123, ''), '123')
    ctrl.dispose()
  }

  // 2) Direct view render with un-normalized null/object fields still survives
  const dirtyProj = Object.assign(tests.createEmptyProject('dirty'), {
    started: true,
    activeStep: 'outline',
    maxUnlockedStep: 'stage',
    outline: { title: { bad: 1 }, hook: { h: 1 }, visualMotif: null, palette: [null], chapters: [null, { title: { t: 1 }, summary: { s: 1 }, mood: 7 }] },
    script: { title: { bad: 1 }, visualWorld: { w: 1 }, soundscape: 99, scenes: [null, { chapterTitle: null, estSeconds: 'oops', onScreenText: { q: 1 }, visualAction: { a: 1 } }] },
    stageReady: true,
    entryUrl: '/x',
    frames: [null, { index: 2 }],
    versions: [null, { id: 'v2' }],
  })
  const dirtyCtrl = tests.createController({ get: () => undefined, storage: makeMapStorage() })
  dirtyCtrl.store.set((s) => ({ ...s, viewMode: 'studio', app: { ...s.app, activeProjectId: 'dirty', projects: [dirtyProj] } }))
  for (const step of ['outline', 'script', 'stage']) {
    dirtyProj.activeStep = step
    const viewTree = tests.StudioWorkspaceView({ t: tests.defaultTranslate, state: dirtyCtrl.getState(), project: dirtyProj, controller: dirtyCtrl })
    assert.ok(expandTree(viewTree), `dirty ${step} 视图不得抛出`)
  }
  dirtyCtrl.dispose()

  // 3) apply(ctx) survives throwing ctx.get, bulk locale.register HMR conflict, and stage-chat child registration error
  const registered = []
  const localeCalls = []
  const fakeSlots = {
    inject(_name, fn) { return fn() },
    register(meta, _comp) {
      if (meta.name === 'code-animation.stage-chat') throw new Error('HMR child conflict')
      registered.push(meta.name)
      return () => {}
    },
  }
  const fakeLocale = {
    register(ns, arg1) {
      if (typeof arg1 === 'object' && arg1 !== null) {
        localeCalls.push('bulk-throw')
        throw new Error('locale namespace already has locale')
      }
      localeCalls.push('lang-' + arg1)
      return () => {}
    },
    bind() { return (k) => k },
  }
  const fakeCtx = {
    get(name) {
      if (name === 'slots') return fakeSlots
      if (name === 'locale') return fakeLocale
      throw new Error('cannot get property "' + name + '" without inject')
    },
    effect(fn) { return fn() },
    on() { return () => {} },
  }
  clientMod.apply(fakeCtx)
  assert.ok(registered.includes('sidebar.panellist'), '应成功注册 sidebar.panellist')
  assert.ok(registered.includes('main'), '子槽注册异常时仍应保留 main 注册')
  assert.deepEqual(localeCalls, ['bulk-throw', 'lang-zh', 'lang-en'], 'HMR 整包注册冲突时应逐语言回退')

  // 4) PanelErrorBoundary implements getDerivedStateFromError & renders native recovery card with retry + home buttons
  const PanelEB = tests.makePanelErrorBoundary()
  assert.equal(typeof PanelEB.getDerivedStateFromError, 'function')
  const derived = PanelEB.getDerivedStateFromError(new Error('boom-render'))
  assert.equal(derived.failed, true)
  assert.equal(derived.error, 'boom-render')
  const inst = new PanelEB({ onRetry() {}, onResetToLaunch() {}, children: null })
  inst.state = derived
  const ebTree = inst.render()
  assert.equal(findNodes(ebTree, (n) => n.props && n.props['data-panel-error-retry'] === 'true').length, 1)
  assert.equal(findNodes(ebTree, (n) => n.props && n.props['data-panel-error-home'] === 'true').length, 1)
  assert.ok(textOf(ebTree).includes('boom-render'))
  assert.ok(tests.CSS.includes('flex:1 1 auto;width:100%;height:100%'))

  // 5) makeErrorBoundary also implements getDerivedStateFromError
  const SubEB = tests.makeErrorBoundary('fallback')
  assert.equal(typeof SubEB.getDerivedStateFromError, 'function')
  assert.equal(SubEB.getDerivedStateFromError(new Error('sub-boom')).failed, true)
})

test('[vibe-motion-styles-ui] 摇一摇画风刷新前 5 格并保留 custom_dna、10 种 SVG 母本全通、保护 rawInput、恢复经典保留已选基因、联动等待画布色盘', async () => {
  const { tests } = await loadClientBundle()
  const vibeBodies = []
  const rolledBatch = [
    {
      id: 'vibe-dot-demo',
      baseStyleId: 'precision_geek',
      category: 'tech',
      title: '工业点阵机械',
      vibe: '暖灰哑光 · 橙白点阵 · 刻度落锁',
      motionTag: '刻度落锁',
      motionArchetype: 'dot_matrix',
      palette: ['#E8E6E1', '#2B2B2B', '#FF5500', '#111111', '#6E6D68'],
      visualWorldHint: '浅暖灰哑光工业面板与信号橙旋钮。',
      motionPhysicsHint: '离散机械步进与 60ms 清脆落锁感。',
      cameraTransitionHint: '机械快门拨片横扫。',
      typographyHint: '工业等宽点阵字标。',
      soundHint: '微动开关咔哒声。',
    },
    {
      id: 'vibe-riso-demo',
      baseStyleId: 'kinetic_editorial',
      category: 'analog',
      title: 'Riso 孔版错印',
      vibe: '粗纹暖纸 · 错版叠印 · 俏皮过冲',
      motionTag: '胶片抽帧',
      motionArchetype: 'riso_grain',
      palette: ['#F4EFE6', '#24305E', '#FF4D8D', '#00A6A6', '#F7C948'],
      visualWorldHint: '粗纹暖纸双色叠印。',
      motionPhysicsHint: '12fps 抽帧与 60fps 运镜对比。',
      cameraTransitionHint: '套色层对齐显影。',
      typographyHint: '复古粗黑体套印投影。',
      soundHint: '复古印刷机轻响。',
    },
    {
      id: 'vibe-song-demo',
      baseStyleId: 'shader_cinema',
      category: 'art',
      title: '宋韵宣纸墨金',
      vibe: '宣纸留白 · 水墨青岚 · 金缮流光',
      motionTag: '墨韵留白',
      motionArchetype: 'ink_kintsugi',
      palette: ['#F2EFE6', '#1F2928', '#B88940', '#4A6B69', '#8E352E'],
      visualWorldHint: '米白宣纸留白与青岚水墨。',
      motionPhysicsHint: '毛细渗透缓出与金线一笔画。',
      cameraTransitionHint: '水墨青烟揭示下一重留白。',
      typographyHint: '宋体疏朗排印配朱印。',
      soundHint: '悠远古琴泛音。',
    },
    {
      id: 'vibe-iso-demo',
      baseStyleId: 'apple_spatial',
      category: 'geo',
      title: '等轴测微缩沙盘',
      vibe: '柔和雾灰 · 2.5D 建筑 · 错峰落位',
      motionTag: '错峰生长',
      motionArchetype: 'iso_diorama',
      palette: ['#EEF2F6', '#2B3A4E', '#3B82F6', '#F97316', '#10B981'],
      visualWorldHint: '2.5D 等轴测微缩沙盘。',
      motionPhysicsHint: '沿 Z 轴错峰弹入落位。',
      cameraTransitionHint: '等轴测斜向平滑跟拍。',
      typographyHint: '悬浮精炼短标牌。',
      soundHint: '清脆木块轻落声。',
    },
    {
      id: 'vibe-kodak-demo',
      baseStyleId: 'custom_dna',
      category: 'analog',
      title: '复古柯达慢快门',
      vibe: '胶片暗角 · 暖橙青灰 · 柔焦呼吸',
      motionTag: '慢门呼吸',
      motionArchetype: 'film_shutter',
      palette: ['#1A1614', '#312A27', '#E8833A', '#6DA3A8', '#F5E6D3'],
      visualWorldHint: '35mm 胶片影调与银盐颗粒。',
      motionPhysicsHint: '沉稳慢门呼吸缓动。',
      cameraTransitionHint: '快门叶片开合转场。',
      typographyHint: '电影字幕式衬线。',
      soundHint: '胶片底噪与快门咔嚓。',
    },
  ]

  const fakeFetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-vibe-ui' }) }
    if (u.includes('/code-animation/api/story/vibe-styles')) {
      vibeBodies.push(init && init.body ? JSON.parse(init.body) : {})
      return { ok: true, json: async () => ({ ok: true, source: 'llm', modelLabel: 'DeepSeek V3', styles: rolledBatch }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }

  const { controller } = makeControllerWith(tests, { fetch: fakeFetch })

  // 1) All 10 motionArchetype SVGs render cleanly with viewBox 0 0 160 64
  assert.equal(tests.VIBE_MOTION_ARCHETYPES.length, 10)
  for (const arch of tests.VIBE_MOTION_ARCHETYPES) {
    const svg = tests.VibeStyleMiniArt({
      id: 'test-' + arch,
      archetype: arch,
      palette: ['#101820', '#203040', '#FF5500', '#EEEEEE', '#38BDF8'],
      uid: arch,
    })
    assert.equal(svg.type, 'svg', `动效母本 ${arch} 必须返回 <svg>`)
    assert.equal(svg.props.viewBox, '0 0 160 64')
    assert.equal(svg.props['data-vibe-archetype'], arch)
  }

  // 2) User types idea -> [贴合想法推演] appears, rolling styles NEVER clears rawInput
  controller.setDraftField('rawInput', '介绍一只会打爵士鼓的太空猫')
  const beforeTree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  assert.equal(findNodes(beforeTree, (n) => n.props && n.props['data-vibe-match-idea'] === 'true').length, 1)
  assert.equal(findNodes(beforeTree, (n) => n.props && n.props['data-roll-vibe-styles'] === 'true').length, 1)
  assert.equal(findNodes(beforeTree, (n) => n.props && n.props['data-style-card']).length, 6)

  // Roll via button handler
  const rollBtn = findNodes(beforeTree, (n) => n.props && n.props['data-roll-vibe-styles'] === 'true')[0]
  rollBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 20))

  assert.equal(vibeBodies.length, 1)
  assert.equal(vibeBodies[0].matchIdea, false)
  assert.equal(controller.getState().app.launchDraft.rawInput, '介绍一只会打爵士鼓的太空猫', '摇画风绝不得清空上方输入框')
  assert.equal(controller.getState().vibeStyles.mode, 'rolled')

  // Render rolled grid: first 5 are rolled cards + 6th is always custom_dna
  const rolledTree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  const styleCards = findNodes(rolledTree, (n) => n.props && n.props['data-style-card'])
  assert.equal(styleCards.length, 6)
  assert.equal(styleCards[0].props['data-style-card'], 'vibe-dot-demo')
  assert.equal(styleCards[5].props['data-style-card'], 'custom_dna', '第 6 格必须永远保留自由随心调')
  assert.ok(findNodes(rolledTree, (n) => n.props && n.props['data-reset-classic-styles'] === 'true').length === 1)

  // Select rolled card 1 (Riso) -> updates styleId/styleSnapshot/customColor/customTone without touching rawInput
  styleCards[1].props.onClick()
  const draftAfterPick = controller.getState().app.launchDraft
  assert.equal(draftAfterPick.styleId, 'vibe-riso-demo')
  assert.equal(draftAfterPick.styleSnapshot.motionTag, '胶片抽帧')
  assert.equal(draftAfterPick.customColor, '#FF4D8D')
  assert.equal(draftAfterPick.customTone, '粗纹暖纸 · 错版叠印 · 俏皮过冲')
  assert.equal(draftAfterPick.rawInput, '介绍一只会打爵士鼓的太空猫')

  // DNA feedback bar displays locked Vibe DNA
  const dnaTree = tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller })
  const dnaBar = findNodes(dnaTree, (n) => n.props && n.props['data-vibe-dna-bar'] === 'active')[0]
  assert.ok(dnaBar)
  assert.ok(textOf(dnaBar).includes('Riso 孔版错印'))
  assert.ok(textOf(dnaBar).includes('胶片抽帧'))

  // Match my idea sends matchIdea: true + seedText
  const matchBtn = findNodes(dnaTree, (n) => n.props && n.props['data-vibe-match-idea'] === 'true')[0]
  matchBtn.props.onClick()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(vibeBodies[1].matchIdea, true)
  assert.equal(vibeBodies[1].seedText, '介绍一只会打爵士鼓的太空猫')

  // Reset classic restores 5 classic cards while keeping draft.styleSnapshot intact
  const resetBtn = findNodes(dnaTree, (n) => n.props && n.props['data-reset-classic-styles'] === 'true')[0]
  resetBtn.props.onClick()
  const afterReset = controller.getState()
  assert.equal(afterReset.vibeStyles.mode, 'classic')
  assert.equal(afterReset.vibeStyles.items[0].id, 'apple_spatial')
  assert.equal(afterReset.app.launchDraft.styleSnapshot.id, 'vibe-riso-demo', '恢复经典后应仍保留已选自定义 Vibe 基因')

  // Latent canvas palette prioritizes styleSnapshot.palette when outline is absent
  const latentPal = tests.resolveLatentPalette({
    styleId: 'vibe-riso-demo',
    styleSnapshot: draftAfterPick.styleSnapshot,
    outline: null,
  })
  assert.equal(latentPal[0], '#F4EFE6')
  assert.equal(latentPal[1], '#FF4D8D')

  controller.dispose()
})
