// ============================================================================
// tests/favorite-styles.test.mjs · v2.10 我的画风收藏夹与双层永久记忆专项测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TOKEN_HEADER, createHostRuntime } from '../lib/host-core.js'
import { computeStyleFingerprint, mergeFavoriteStyleLists, normalizeFavoriteStyleEntry } from '../lib/story-engine.js'
import { expandTree, findNodes, invokeRoute, loadClientBundle, makeControllerWith, makeFakeHostCtx, makeMapStorage, PLUGIN_ROOT, textOf } from './helpers.mjs'

function assertNoNestedButtons(node, insideButton = false) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) assertNoNestedButtons(item, insideButton)
    return
  }
  const isBtn = node.type === 'button'
  if (isBtn && insideButton) {
    assert.fail('严禁在 <button> 内部嵌套 <button>')
  }
  const nextInside = insideButton || isBtn
  if (Array.isArray(node.children)) {
    for (const c of node.children) assertNoNestedButtons(c, nextInside)
  } else if (node.children) {
    assertNoNestedButtons(node.children, nextInside)
  }
}

test('[favorite-styles-helpers] 确定性指纹、双键去重合并与 custom_dna 5 色调和色盘合成', async () => {
  const { tests } = await loadClientBundle()

  const snapA = {
    id: 'vibe-riso-1',
    baseStyleId: 'kinetic_editorial',
    category: 'analog',
    title: '  Riso  孔版弹跳 ',
    vibe: '粗纹暖纸 · 错版叠印',
    motionTag: '胶片抽帧',
    motionArchetype: 'riso_grain',
    palette: ['#f4efe6', '#24305e', '#ff4d8d', '#00a6a6', '#f7c948'],
    visualWorldHint: '粗纹纸叠印',
    motionPhysicsHint: '12fps 抽帧',
    cameraTransitionHint: '错位对齐',
    typographyHint: '粗黑体',
    soundHint: '印刷机轻响',
  }
  const hostFp = computeStyleFingerprint(snapA)
  const clientFp = tests.computeStyleFingerprint(snapA)
  assert.equal(hostFp, clientFp, '宿主与客户端指纹算法必须 100% 一致')
  assert.equal(hostFp, 'riso 孔版弹跳|#F4EFE6,#24305E,#FF4D8D,#00A6A6,#F7C948|riso_grain')

  // Merge deduplicates by fingerprint and prefers customNamed title
  const autoEntry = normalizeFavoriteStyleEntry({ savedAt: 100, lastUsedAt: 200, customNamed: false, snapshot: snapA })
  const renamedEntry = normalizeFavoriteStyleEntry({
    favId: autoEntry.favId,
    savedAt: 150,
    lastUsedAt: 180,
    customNamed: true,
    snapshot: { ...snapA, title: '我的专属孔版风' },
  })
  const mergedHost = mergeFavoriteStyleLists([autoEntry], [renamedEntry], 60)
  const mergedClient = tests.mergeFavoriteStyleLists([autoEntry], [renamedEntry], 60)
  assert.equal(mergedHost.length, 1)
  assert.equal(mergedClient.length, 1)
  assert.equal(mergedHost[0].snapshot.title, '我的专属孔版风')
  assert.equal(mergedHost[0].savedAt, 100)
  assert.equal(mergedHost[0].lastUsedAt, 200)

  // Custom DNA palette synthesis (light vs dark tone detection)
  const lightPal = tests.buildCustomDnaPalette('#E64833', '奶油暖纸、手绘插画')
  const darkPal = tests.buildCustomDnaPalette('#38BDF8', '深邃赛博暗场')
  assert.equal(lightPal.length, 5)
  assert.equal(darkPal.length, 5)
  assert.ok(lightPal.every((h) => /^#[0-9A-F]{6}$/.test(h)))
  assert.ok(darkPal.every((h) => /^#[0-9A-F]{6}$/.test(h)))
  assert.notEqual(lightPal[0], darkPal[0], '亮色暖纸与深邃暗场应生成明显区分的底色')

  const customSnap = tests.buildCustomDnaSnapshot({ customTone: '奶油暖纸、复古胶片', customColor: '#E8833A' })
  assert.equal(customSnap.baseStyleId, 'custom_dna')
  assert.equal(customSnap.palette.length, 5)
  assert.ok(customSnap.title.length > 0)
})

test('[favorite-styles-host-routes] /style-favorites 鉴权门禁、upsert 幂等、rename、touch、remove、sync 与重启持久化恢复', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dca-fav-host-'))
  const favFile = join(tmp, 'favorite-styles.json')
  try {
    const rt1 = createHostRuntime({
      rootDir: PLUGIN_ROOT,
      favoritesFilePath: favFile,
      ctx: makeFakeHostCtx(undefined),
    })
    const routes1 = rt1.createRoutes()
    const find1 = (p) => routes1.find((r) => r.path === p)
    const favRoute = find1('/code-animation/api/style-favorites')
    assert.equal(favRoute.auth, 'required')

    // Missing token -> 403
    const denied = await invokeRoute(favRoute)
    assert.equal(denied.status, 403)

    const token = (await invokeRoute(find1('/code-animation/api/token'))).json.token
    const authHeaders = { [TOKEN_HEADER]: token, 'content-type': 'application/json' }

    // Initially empty
    const init = await invokeRoute(favRoute, { headers: { [TOKEN_HEADER]: token } })
    assert.equal(init.status, 200)
    assert.deepEqual(init.json.items, [])

    const style1 = {
      id: 'vibe-dot-fav',
      baseStyleId: 'precision_geek',
      category: 'tech',
      title: '工业点阵机械',
      vibe: '暖灰哑光 · 橙白点阵',
      motionTag: '刻度落锁',
      motionArchetype: 'dot_matrix',
      palette: ['#E8E6E1', '#2B2B2B', '#FF5500', '#111111', '#6E6D68'],
      visualWorldHint: '哑光工业面板',
      motionPhysicsHint: '离散机械步进',
      cameraTransitionHint: '快门横扫',
      typographyHint: '等宽点阵',
      soundHint: '微动开关',
    }
    const style2 = { ...style1, id: 'vibe-ink-fav', title: '宋韵宣纸墨金', motionArchetype: 'ink_kintsugi', category: 'art' }

    // Upsert idempotently
    const up1 = await invokeRoute(favRoute, { method: 'POST', headers: authHeaders, body: { action: 'upsert', style: style1 } })
    const up1Again = await invokeRoute(favRoute, { method: 'POST', headers: authHeaders, body: { action: 'upsert', style: style1 } })
    assert.equal(up1.status, 200)
    assert.equal(up1Again.json.items.length, 1, '重复 upsert 相同指纹必须幂等')
    const favId1 = up1.json.items[0].favId

    // Rename
    const ren = await invokeRoute(favRoute, { method: 'POST', headers: authHeaders, body: { action: 'rename', favId: favId1, title: '招牌工业风' } })
    assert.equal(ren.status, 200)
    assert.equal(ren.json.items[0].snapshot.title, '招牌工业风')
    assert.equal(ren.json.items[0].customNamed, true)

    // Sync offline local style
    const synced = await invokeRoute(favRoute, { method: 'POST', headers: authHeaders, body: { action: 'sync', items: [style2] } })
    assert.equal(synced.status, 200)
    assert.equal(synced.json.items.length, 2)

    // Touch updates lastUsedAt
    await new Promise((r) => setTimeout(r, 10))
    const touched = await invokeRoute(favRoute, { method: 'POST', headers: authHeaders, body: { action: 'touch', favId: favId1 } })
    assert.equal(touched.json.items[0].favId, favId1, 'touch 后最近调用的画风应排在最前')

    // Simulate host restart reading persisted JSON file
    const rt2 = createHostRuntime({ rootDir: PLUGIN_ROOT, favoritesFilePath: favFile, ctx: makeFakeHostCtx(undefined) })
    const tok2 = (await invokeRoute(rt2.createRoutes().find((r) => r.path === '/code-animation/api/token'))).json.token
    const afterRestart = await invokeRoute(rt2.createRoutes().find((r) => r.path === '/code-animation/api/style-favorites'), {
      headers: { [TOKEN_HEADER]: tok2 },
    })
    assert.equal(afterRestart.json.items.length, 2)
    assert.equal(afterRestart.json.items[0].snapshot.title, '招牌工业风')

    // Remove
    const rem = await invokeRoute(rt2.createRoutes().find((r) => r.path === '/code-animation/api/style-favorites'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: tok2, 'content-type': 'application/json' },
      body: { action: 'remove', favId: favId1 },
    })
    assert.equal(rem.json.items.length, 1)

    // Corrupted JSON file degrades gracefully to []
    writeFileSync(favFile, '{not valid json', 'utf8')
    const corruptRead = await invokeRoute(rt2.createRoutes().find((r) => r.path === '/code-animation/api/style-favorites'), {
      headers: { [TOKEN_HEADER]: tok2 },
    })
    assert.equal(corruptRead.status, 200)
    assert.deepEqual(corruptRead.json.items, [])
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[favorite-styles-ui] 收藏夹独立专区、零嵌套按钮、6 格探索卡不破坏、一键极速调用不改 rawInput 与候选卡、支持 custom_dna 收藏', async () => {
  const { tests } = await loadClientBundle()
  const storage = makeMapStorage()
  const hostCalls = []
  let hostItems = []

  const rt = createHostRuntime({
    rootDir: PLUGIN_ROOT,
    favoritesFilePath: join(mkdtempSync(join(tmpdir(), 'dca-fav-ui-')), 'fav.json'),
    ctx: makeFakeHostCtx(undefined),
  })
  const routes = rt.createRoutes()
  const find = (p) => routes.find((r) => r.path === p)

  const fakeFetch = async (url, init = {}) => {
    const u = String(url)
    const method = (init.method || 'GET').toUpperCase()
    if (u.includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 'tok-ui' }) }
    if (u.includes('/code-animation/api/style-favorites')) {
      const body = init.body ? JSON.parse(init.body) : {}
      hostCalls.push({ method, body })
      if (method === 'GET') return { ok: true, json: async () => ({ ok: true, items: hostItems }) }
      if (body.action === 'upsert') {
        const entry = tests.normalizeFavoriteStyleEntry(body.entry || body.style)
        hostItems = tests.mergeFavoriteStyleLists([entry], hostItems, 60)
      } else if (body.action === 'remove') {
        hostItems = hostItems.filter((it) => it.favId !== body.favId && it.fingerprint !== body.fingerprint)
      } else if (body.action === 'rename') {
        hostItems = hostItems.map((it) => (it.favId === body.favId ? { ...it, customNamed: true, snapshot: { ...it.snapshot, title: body.title } } : it))
      } else if (body.action === 'touch') {
        hostItems = hostItems.map((it) => (it.favId === body.favId ? { ...it, lastUsedAt: Date.now() } : it))
      } else if (body.action === 'sync') {
        hostItems = tests.mergeFavoriteStyleLists(hostItems, body.items || [], 60)
      }
      return { ok: true, json: async () => ({ ok: true, items: hostItems }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }

  const { controller } = makeControllerWith(tests, { fetch: fakeFetch, storage })

  // 1) Empty vault is hidden (zero empty footprint)
  const emptyTree = expandTree(tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller }))
  assert.equal(findNodes(emptyTree, (n) => n.props && n.props['data-fav-vault'] === 'true').length, 0)
  assert.equal(findNodes(emptyTree, (n) => n.props && n.props['data-style-card']).length, 6)
  assertNoNestedButtons(emptyTree)

  // 2) Favorite 4 classic/custom styles -> vault shows top 3 by default and expands to all 4
  controller.setDraftField('rawInput', '不要清空我的灵感文字')
  const prevExploreIds = controller.getState().vibeStyles.items.map((c) => c.id)

  controller.toggleFavoriteStyle(tests.STYLE_CARDS[0])
  controller.toggleFavoriteStyle(tests.STYLE_CARDS[1])
  controller.toggleFavoriteStyle(tests.STYLE_CARDS[2])
  controller.setDraftField('styleId', 'custom_dna')
  controller.setDraftField('customTone', '奶油暖纸、复古胶片')
  controller.setDraftField('customColor', '#E8833A')
  const customSaved = controller.saveCustomDnaAsFavorite()
  assert.ok(customSaved && customSaved.snapshot.palette.length === 5)

  await new Promise((r) => setTimeout(r, 20))
  assert.equal(controller.getState().favoriteStyles.items.length, 4)
  assert.equal(JSON.parse(storage.getItem(tests.STORAGE_FAV_STYLES)).length, 4, '本地 localStorage 必须同步写入')
  assert.equal(hostItems.length, 4, '宿主双层持久化必须同步写入')

  // Collapsed vault shows 3 cards + expand toggle
  const collapsedTree = expandTree(tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller }))
  assert.equal(findNodes(collapsedTree, (n) => n.props && n.props['data-fav-vault'] === 'true').length, 1)
  assert.equal(findNodes(collapsedTree, (n) => n.props && n.props['data-fav-card']).length, 3)
  assert.equal(findNodes(collapsedTree, (n) => n.props && n.props['data-fav-toggle-expand'] === 'true').length, 1)
  assert.equal(findNodes(collapsedTree, (n) => n.props && n.props['data-style-card']).length, 6, '探索网格必须始终保持 6 个 [data-style-card]')
  assertNoNestedButtons(collapsedTree)

  // Expand shows all 4 cards
  controller.toggleFavoriteVaultExpanded()
  const expandedTree = expandTree(tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller }))
  assert.equal(findNodes(expandedTree, (n) => n.props && n.props['data-fav-card']).length, 4)
  assertNoNestedButtons(expandedTree)

  // 3) One-click applyFavoriteStyle applies full DNA without touching rawInput or explore 5 cards
  const firstFav = controller.getState().favoriteStyles.items.find((it) => it.snapshot.id === tests.STYLE_CARDS[1].id)
  assert.ok(firstFav)
  controller.applyFavoriteStyle(firstFav.favId)
  assert.equal(controller.getState().app.launchDraft.styleId, tests.STYLE_CARDS[1].id)
  assert.equal(controller.getState().app.launchDraft.rawInput, '不要清空我的灵感文字', '调用收藏画风绝不得改动 rawInput')
  assert.deepEqual(
    controller.getState().vibeStyles.items.map((c) => c.id),
    prevExploreIds,
    '调用收藏画风绝不得覆盖探索区候选卡',
  )

  // 4) Rename syncs draft title if currently selected
  controller.renameFavoriteStyle(firstFav.favId, '常用极客风')
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(controller.getState().app.launchDraft.styleSnapshot.title, '常用极客风')
  assert.ok(textOf(expandTree(tests.LaunchpadView({ t: tests.defaultTranslate, state: controller.getState(), controller }))).includes('常用极客风'))

  // 5) Remove updates store & localStorage & host
  controller.removeFavoriteStyle(firstFav.favId)
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(controller.getState().favoriteStyles.items.length, 3)
  assert.equal(hostItems.length, 3)
  assert.ok(find && typeof find === 'function')
})
