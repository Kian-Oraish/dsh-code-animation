// ==========================================================================
// controller.js · 灵感片场 v2.2 核心编排控制器（物理隔离 + 草稿解耦 + 渐进门禁 + 任务树）
// ==========================================================================

function describeErr(err) {
  if (!err) return ''
  if (typeof err === 'string') return err
  if (typeof err.message === 'string') return err.message
  if (typeof err.error === 'string') return err.error
  return ''
}

function unrefSafe(t) {
  if (t && typeof t === 'object' && typeof t.unref === 'function') {
    try { t.unref() } catch (e) { /* noop */ }
  }
}

var DRAFT_CONFIG_KEYS = [
  'entryMode', 'rawInput', 'importedFileName', 'styleId', 'styleSnapshot', 'customTone', 'customColor',
  'aspectRatio', 'durationFeel', 'advanceMode', 'fps', 'soundEnabled', 'ragEnabled', 'workspaceId',
  'modelSelection', 'fieldSources', 'sampleRef', 'risks', 'feasibilityNote',
]

function pickDraftConfig(src) {
  var out = {}
  if (!src || typeof src !== 'object') return out
  for (var i = 0; i < DRAFT_CONFIG_KEYS.length; i += 1) {
    var k = DRAFT_CONFIG_KEYS[i]
    if (src[k] !== undefined) out[k] = src[k]
  }
  return out
}

function createController(deps) {
  var services = deps || {}
  var getService = typeof services.get === 'function' ? services.get : function () { return undefined }
  var log = typeof services.log === 'function' ? services.log : function () {}
  var draftStore = createDraftStore(services.storage)
  var fetchImpl = typeof services.fetch === 'function'
    ? services.fetch
    : (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null)

  var disposed = false
  var hostToken = ''
  var activeSessionRef = null
  var unsubSession = null
  var unsubEvents = null
  var unsubTimeline = null
  var unsubModelSelection = null
  var unsubList = null
  var unsubCatalogEvents = []
  var unsubHostReset = null
  var unsubServiceReady = null
  var unsubNativeCatalogStore = null
  var remoteEventsSubscribed = false
  var hostResetSubscribed = false
  var serviceWatcherSubscribed = false
  var catalogSeq = 0
  var sparkSeq = 0
  var sparkAbort = null
  var vibeSeq = 0
  var vibeAbort = null
  var lastAppliedSparkPrompt = ''
  var sessionModelApplied = {} // sessionId -> signature
  var watchAbort = null
  var watchWorkspace = ''
  var exportPollTimer = null
  var runningPollTimer = null
  var bindSeq = 0
  var lastRunSawRunning = false
  var saveTimer = null
  var frameBlobUrls = {} // rel -> blobUrl
  var storySyncMeta = {} // projectId -> { lastStreamOutlineSig, lastStreamScriptSig, outlineSource, scriptSource, titleSource, lastTurnEndCount, lastArtifactTouchCount }
  var recoveringMap = {}
  var autoExportInFlight = {}

  function ensureSyncMeta(pid) {
    if (!storySyncMeta[pid]) {
      storySyncMeta[pid] = {
        lastStreamOutlineSig: '',
        lastStreamScriptSig: '',
        outlineSource: '',
        scriptSource: '',
        titleSource: '',
        lastTurnEndCount: 0,
        lastArtifactTouchCount: 0,
      }
    }
    return storySyncMeta[pid]
  }

  function stopRunningPoll() {
    if (runningPollTimer !== null) {
      clearInterval(runningPollTimer)
      runningPollTimer = null
    }
  }

  function resolveProjectDir(proj) {
    if (!proj) return ''
    var isLegacyRoot = proj.legacyRootBound === true && !hasContent(proj.projectRelDir)
    var dir = projectDirOf(proj)
    if (hasContent(dir)) return dir
    if (hasContent(proj.workspaceId)) {
      var wsObj = resolveWorkspaceById(proj.workspaceId)
      if (wsObj) {
        var wsRoot = workspacePathOf(wsObj)
        if (hasContent(wsRoot)) {
          if (isLegacyRoot) {
            patchProjectById(proj.id, function (p) {
              return Object.assign({}, p, { workspacePath: wsRoot, projectDir: wsRoot })
            }, false)
            return wsRoot
          }
          var rel = hasContent(proj.projectRelDir) ? proj.projectRelDir : ('projects/' + proj.id)
          var computed = joinProjectPath(wsRoot, rel)
          patchProjectById(proj.id, function (p) {
            return Object.assign({}, p, { workspacePath: wsRoot, projectRelDir: rel, projectDir: computed })
          }, false)
          return computed
        }
      }
    }
    return ''
  }

  function syncProjectMetaToHost(proj) {
    if (!proj || !fetchImpl) return
    var targetDir = resolveProjectDir(proj)
    if (!hasContent(targetDir)) return
    hostPostJson('/project/meta', {
      workspace: targetDir,
      projectId: proj.id,
      projectRelDir: proj.legacyRootBound ? '' : (proj.projectRelDir || ('projects/' + proj.id)),
      sessionId: proj.sessionId || '',
      title: proj.title || '',
      entryMode: proj.entryMode || 'idea',
      advanceMode: proj.advanceMode || 'step_by_step',
      rawInput: proj.rawInput || '',
      importedFileName: proj.importedFileName || '',
      styleId: proj.styleId || 'apple_spatial',
      styleSnapshot: proj.styleSnapshot || null,
      aspectRatio: proj.aspectRatio || '16:9',
      fps: Number(proj.fps) === 30 ? 30 : 60,
      modelSelection: proj.modelSelection || null,
    }).catch(function () {})
  }

  function startRunningPoll(projectId) {
    if (disposed || runningPollTimer !== null) return
    runningPollTimer = setInterval(function () {
      if (disposed) { stopRunningPoll(); return }
      var p = projectId ? projectById(store.get().app, projectId) : activeProjectOf(store.get().app)
      if (!p || p.status !== 'running') {
        stopRunningPoll()
        return
      }
      if (hasContent(resolveProjectDir(p))) {
        refreshProjectState(p.id)
      }
    }, 2500)
    unrefSafe(runningPollTimer)
  }

  var initialApp = draftStore.loadAppState()
  var initialProj = projectById(initialApp, initialApp.activeProjectId)

  var store = createStore({
    app: initialApp,
    viewMode: (initialProj && initialProj.started) ? 'studio' : 'launch',
    workspaces: { phase: 'idle', items: [], selectedId: '' },
    modelCatalog: emptyModelCatalog(),
    sparks: emptySparkState(),
    vibeStyles: emptyVibeStylesState(),
    vibeSpinSeq: 0,
    favoriteStyles: {
      items: draftStore.loadFavoriteStyles(),
      expanded: false,
      editingFavId: '',
      loadedFromHost: false,
    },
    activeSessionRef: null,
    boundSessionId: '',
    hostStatus: 'unknown', // 'unknown' | 'online' | 'offline'
    packSnapshot: draftStore.loadPackSnapshot(),
    packHostState: null,
    liveTimeline: projectLiveStudioTimeline(null, initialProj || null),
    taskTree: summarizeTimelineProjection(null),
    frameUrls: {},
    rightView: 'chat', // 'chat' | 'trajectory'
    rightCollapsed: true,
    rightWidth: 360,
    notice: '',
    codeExpanded: false,
    diceSpinSeq: 0,
  })

  function persistApp(nextApp, immediate) {
    if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null }
    if (immediate) {
      draftStore.saveAppState(nextApp)
      return
    }
    saveTimer = setTimeout(function () {
      saveTimer = null
      if (!disposed) draftStore.saveAppState(nextApp)
    }, 180)
    unrefSafe(saveTimer)
  }

  function patchApp(updater, immediate) {
    var cur = store.get().app
    var next = updater(cur)
    if (next === cur) return
    store.set(function (s) { return Object.assign({}, s, { app: next }) })
    persistApp(next, immediate)
  }

  function patchLaunchDraft(updater, immediate) {
    patchApp(function (app) {
      var curDraft = app.launchDraft || createLaunchDraft()
      var nextDraft = updater(curDraft)
      if (nextDraft === curDraft) return app
      return Object.assign({}, app, { launchDraft: nextDraft })
    }, immediate)
  }

  function patchProjectById(pid, updater, immediate) {
    if (!pid) return
    patchApp(function (app) {
      var idx = -1
      for (var i = 0; i < app.projects.length; i += 1) {
        if (app.projects[i].id === pid) { idx = i; break }
      }
      if (idx < 0) return app
      var oldProj = app.projects[idx]
      var updated = updater(oldProj)
      if (updated === oldProj) return app
      var nextProjects = app.projects.slice()
      nextProjects[idx] = Object.assign({}, updated, { updatedAt: Date.now() })
      return Object.assign({}, app, { projects: nextProjects })
    }, immediate)
  }

  function patchActiveProject(updater, immediate) {
    var aid = store.get().app.activeProjectId
    if (!aid) return
    patchProjectById(aid, updater, immediate)
  }

  // ---- 宿主通信（双道鉴权） ----
  async function ensureHostToken(forceRefresh) {
    if (!fetchImpl) return ''
    if (hostToken && !forceRefresh) return hostToken
    try {
      var res = await fetchImpl(HOST_API_BASE + '/token', { method: 'GET', cache: 'no-store' })
      if (!res || !res.ok) {
        store.set(function (s) { return Object.assign({}, s, { hostStatus: 'offline' }) })
        return ''
      }
      var data = await res.json()
      if (data && data.ok && data.token) {
        hostToken = data.token
        var prevStatus = store.get().hostStatus
        store.set(function (s) { return Object.assign({}, s, { hostStatus: 'online' }) })
        var favState = store.get().favoriteStyles
        if (prevStatus !== 'online' && favState && favState.loadedFromHost !== true && !favSyncInFlight) {
          syncFavoriteStylesWithHost().catch(function () {})
        }
        return hostToken
      }
    } catch (e) {
      store.set(function (s) { return Object.assign({}, s, { hostStatus: 'offline' }) })
    }
    return ''
  }

  async function hostFetch(path, opts) {
    if (!fetchImpl) throw new Error('fetch unavailable')
    var needForce = !hostToken || store.get().hostStatus === 'offline'
    var tok = await ensureHostToken(needForce)
    if (!tok) throw new Error('host offline')
    var o = opts || {}
    var headers = Object.assign({}, o.headers || {}, {})
    headers[HOST_TOKEN_HEADER] = tok
    if (o.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
    var res = await fetchImpl(HOST_API_BASE + path, Object.assign({}, o, { headers: headers, cache: 'no-store' }))
    if (res && (res.status === 403 || res.status === 401)) {
      var refreshed = await ensureHostToken(true)
      if (refreshed) {
        headers[HOST_TOKEN_HEADER] = refreshed
        res = await fetchImpl(HOST_API_BASE + path, Object.assign({}, o, { headers: headers, cache: 'no-store' }))
      }
    }
    if (res && res.ok && store.get().hostStatus !== 'online') {
      store.set(function (s) { return Object.assign({}, s, { hostStatus: 'online' }) })
    }
    return res
  }

  async function hostGetJson(path) {
    var res = await hostFetch(path, { method: 'GET' })
    var data = await res.json()
    if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
    return data
  }

  async function hostPostJson(path, body, extraOpts) {
    var eo = extraOpts || {}
    var fetchOpts = { method: 'POST', body: JSON.stringify(body || {}) }
    if (eo.signal) fetchOpts.signal = eo.signal
    var res = await hostFetch(path, fetchOpts)
    var data = await res.json()
    if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
    return data
  }

  // ---- 帧缩略图 Blob 安全加载 ----
  function revokeAllFrameBlobs() {
    var keys = Object.keys(frameBlobUrls)
    for (var i = 0; i < keys.length; i += 1) {
      try {
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(frameBlobUrls[keys[i]])
        }
      } catch (e) { /* noop */ }
    }
    frameBlobUrls = {}
    store.set(function (s) { return Object.assign({}, s, { frameUrls: {} }) })
  }

  async function ensureFrameBlobUrl(projectId, targetDir, rel, mtime) {
    if (!hasContent(targetDir) || !hasContent(rel) || !fetchImpl) return ''
    if (store.get().app.activeProjectId !== projectId) return ''
    var cacheKey = projectId + ':' + rel + ':' + String(mtime || 0)
    if (frameBlobUrls[cacheKey]) return frameBlobUrls[cacheKey]
    try {
      var q = '/artifact?workspace=' + encodeURIComponent(targetDir) + '&rel=' + encodeURIComponent(rel) + '&v=' + encodeURIComponent(String(mtime || Date.now()))
      var res = await hostFetch(q, { method: 'GET' })
      if (!res || !res.ok || typeof res.blob !== 'function') return ''
      if (store.get().app.activeProjectId !== projectId) return ''
      var blob = await res.blob()
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return ''
      var url = URL.createObjectURL(blob)
      frameBlobUrls[cacheKey] = url
      store.set(function (s) {
        if (s.app.activeProjectId !== projectId) return s
        var nextUrls = Object.assign({}, s.frameUrls)
        nextUrls[rel] = url
        return Object.assign({}, s, { frameUrls: nextUrls })
      })
      return url
    } catch (e) {
      return ''
    }
  }

  // ---- 统一项目切换/新建运行时彻底清场（零帧、零事件、零任务树残留） ----
  function stopWorkspaceWatch() {
    if (watchAbort && typeof watchAbort.abort === 'function') {
      try { watchAbort.abort() } catch (e) { /* noop */ }
    }
    watchAbort = null
    watchWorkspace = ''
  }

  function stopExportPolling() {
    if (exportPollTimer !== null) {
      clearInterval(exportPollTimer)
      exportPollTimer = null
    }
  }

  function safeRelease(ref) {
    if (ref && typeof ref.release === 'function') {
      try { ref.release() } catch (e) { /* noop */ }
    }
  }

  function cleanupSessionBinding() {
    if (typeof unsubSession === 'function') { try { unsubSession() } catch (e) { /* noop */ } }
    unsubSession = null
    if (typeof unsubEvents === 'function') { try { unsubEvents() } catch (e) { /* noop */ } }
    unsubEvents = null
    if (typeof unsubTimeline === 'function') { try { unsubTimeline() } catch (e) { /* noop */ } }
    unsubTimeline = null
    if (typeof unsubModelSelection === 'function') { try { unsubModelSelection() } catch (e) { /* noop */ } }
    unsubModelSelection = null
    if (activeSessionRef) {
      safeRelease(activeSessionRef)
      activeSessionRef = null
    }
  }

  function teardownLiveRuntime() {
    bindSeq += 1
    lastRunSawRunning = false
    stopWorkspaceWatch()
    stopExportPolling()
    stopRunningPoll()
    cleanupSessionBinding()
    revokeAllFrameBlobs()
    store.set(function (s) {
      return Object.assign({}, s, {
        activeSessionRef: null,
        boundSessionId: '',
        liveTimeline: projectLiveStudioTimeline(null, null),
        taskTree: summarizeTimelineProjection(null),
        frameUrls: {},
      })
    })
  }

  // ---- 同步实时时间线（通道 A：仅针对当前绑定会话与当前项目的隔离提取） ----
  function syncLiveTimeline(evSrc, expectedSessionId) {
    var st = store.get()
    var proj = projectById(st.app, st.app.activeProjectId)
    if (!proj) return st.liveTimeline
    if (expectedSessionId && proj.sessionId !== expectedSessionId) return st.liveTimeline

    var eventWindow = null
    if (evSrc && typeof evSrc.getSnapshot === 'function') {
      try { eventWindow = evSrc.getSnapshot() } catch (e) { eventWindow = null }
    } else if (
      activeSessionRef && st.boundSessionId === proj.sessionId
      && activeSessionRef.binding && activeSessionRef.binding.eventSource
      && typeof activeSessionRef.binding.eventSource.getSnapshot === 'function'
    ) {
      try { eventWindow = activeSessionRef.binding.eventSource.getSnapshot() } catch (e) { eventWindow = null }
    }

    var nextTimeline = projectLiveStudioTimeline(eventWindow, proj)

    // Channel A: Auto-fill proj.outline / proj.script whenever AI writes valid JSON in this project's session
    var extracted = nextTimeline && nextTimeline.extractedStory ? nextTimeline.extractedStory : null
    if (extracted && proj && hasContent(proj.sessionId) && (!expectedSessionId || proj.sessionId === expectedSessionId)) {
      var meta = ensureSyncMeta(proj.id)
      var patch = null
      var titleUpdated = false
      if (extracted.outline && extracted.outlineSig && extracted.outlineSig !== meta.lastStreamOutlineSig) {
        meta.lastStreamOutlineSig = extracted.outlineSig
        if (!proj.outline || meta.outlineSource !== 'user' || proj.status === 'running') {
          meta.outlineSource = 'stream'
          patch = patch || {}
          patch.outline = extracted.outline
          if (extracted.outline.title && extracted.outline.title !== '未命名灵感短片' && meta.titleSource !== 'user') {
            patch.title = extracted.outline.title
            titleUpdated = true
          }
        }
      }
      if (extracted.script && extracted.scriptSig && extracted.scriptSig !== meta.lastStreamScriptSig) {
        meta.lastStreamScriptSig = extracted.scriptSig
        if (!proj.script || meta.scriptSource !== 'user' || proj.status === 'running') {
          meta.scriptSource = 'stream'
          patch = patch || {}
          patch.script = sanitizeScriptObj(extracted.script, proj.styleId, proj)
          patch.maxUnlockedStep = highestStep(proj.maxUnlockedStep, 'script')
          if (extracted.script.title && extracted.script.title !== '未命名灵感短片' && meta.titleSource !== 'user') {
            patch.title = extracted.script.title
            titleUpdated = true
          }
        }
      }
      if (patch) {
        patchProjectById(proj.id, function (p) { return Object.assign({}, p, patch) }, true)
        if (titleUpdated) {
          var updatedForMeta = projectById(store.get().app, proj.id)
          if (updatedForMeta) syncProjectMetaToHost(updatedForMeta)
        }
      }
      var sig = nextTimeline && nextTimeline.syncSignal ? nextTimeline.syncSignal : null
      if (sig) {
        var shouldSyncDisk = false
        if (sig.turnEndCount > meta.lastTurnEndCount) {
          meta.lastTurnEndCount = sig.turnEndCount
          shouldSyncDisk = true
        }
        if (sig.artifactTouchCount > meta.lastArtifactTouchCount) {
          meta.lastArtifactTouchCount = sig.artifactTouchCount
          shouldSyncDisk = true
        }
        if (shouldSyncDisk && hasContent(resolveProjectDir(proj))) {
          refreshProjectState(proj.id)
        }
      }
    }

    store.set(function (s) { return Object.assign({}, s, { liveTimeline: nextTimeline }) })
    return nextTimeline
  }

  // ---- 隐形读取当前会话绑定模型 ----
  function readSilentModelSelection(sessionId) {
    try {
      if (activeSessionRef && activeSessionRef.binding && activeSessionRef.binding.session && activeSessionRef.binding.session.projections && typeof activeSessionRef.binding.session.projections.faceOf === 'function') {
        var face = activeSessionRef.binding.session.projections.faceOf('modelSelection')
        if (face && typeof face.getSnapshot === 'function') {
          var snap = face.getSnapshot()
          var inner = (snap && typeof snap === 'object' && snap.next && typeof snap.next === 'object') ? snap.next : snap
          if (inner && (inner.model || inner.provider)) return inner
        }
      }
    } catch (e) { /* noop */ }
    try {
      var dirs = getService('modelDirectories')
      if (dirs && typeof dirs.directoryFor === 'function' && hasContent(sessionId)) {
        var dir = dirs.directoryFor(sessionId)
        var dSnap = dir && typeof dir.getSnapshot === 'function' ? dir.getSnapshot() : null
        if (dSnap && dSnap.current) return dSnap.current
      }
    } catch (e) { /* noop */ }
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (proj && proj.modelSelection && (proj.modelSelection.model || proj.modelSelection.provider)) {
      return proj.modelSelection
    }
    return null
  }

  // ---- DSH 全局模型目录加载、订阅与会话模型锁定 ----
  var MODEL_CATALOG_EVENTS = [
    'llm/adapters-updated',
    'llm/models-updated',
    'settings/document-updated',
    'credentials/record-updated',
    'credentials/reference-updated',
  ]

  function modelSelectionSig(sel) {
    if (!sel || !hasContent(sel.provider) || !hasContent(sel.model)) return ''
    return sel.provider + '/' + sel.model + ':' + (sel.reasoningEffort || '')
  }

  function formatModelSelectError(res) {
    var errObj = res && res.error
    var code = errObj && typeof errObj === 'object' ? String(errObj.code || '') : ''
    var msg = describeErr(errObj || res)
    if (code === 'session/writer-held') return '当前会话正在由其他窗口写入，无法切换执行模型，请稍后重试。'
    if (code === 'session/model-unavailable') return '所选模型当前不可用' + (msg ? ('：' + msg) : '，请重新选择可用模型。')
    if (msg) return '切换执行模型失败：' + msg
    return '切换执行模型失败，请重新选择可用模型。'
  }

  function getRemoteModels() {
    try {
      var direct = getService('remote.models')
      if (direct && typeof direct.catalog === 'function') return direct
    } catch (e) { /* noop */ }
    try {
      var remote = getService('remote')
      if (remote && remote.models && typeof remote.models.catalog === 'function') return remote.models
    } catch (e) { /* Cordis throws when reading remote.models without inject */ }
    return null
  }

  function getRemoteSession() {
    try {
      var direct = getService('remote.session')
      if (direct && typeof direct.selectModel === 'function') return direct
    } catch (e) { /* noop */ }
    try {
      var remote = getService('remote')
      if (remote && remote.session && typeof remote.session.selectModel === 'function') return remote.session
    } catch (e) { /* Cordis throws when reading remote.session without inject */ }
    return null
  }

  function getNativeCatalogDirectory() {
    try {
      var dirs = getService('modelDirectories')
      if (dirs && dirs.catalog && typeof dirs.catalog === 'object') return dirs.catalog
    } catch (e) { /* noop */ }
    return null
  }

  function applyNormalizedCatalog(raw) {
    var localeSvc = null
    try { localeSvc = getService('locale') } catch (e) { localeSvc = null }
    var normalized = normalizeModelCatalogResponse(raw, localeSvc, services.t)
    var cur = store.get().modelCatalog
    try {
      if (cur && JSON.stringify(cur) === JSON.stringify(normalized)) return cur
    } catch (e) { /* ignore stringify error */ }
    store.set(function (s) { return Object.assign({}, s, { modelCatalog: normalized }) })
    return normalized
  }

  function syncFromNativeCatalogStore(nativeCat) {
    if (!nativeCat || !nativeCat.store || typeof nativeCat.store.getSnapshot !== 'function') return false
    try {
      var snap = nativeCat.store.getSnapshot()
      if (snap && snap.status === 'ready' && snap.value) {
        applyNormalizedCatalog(snap.value)
        return true
      }
      if (snap && snap.status === 'error' && snap.error) {
        var cur = store.get().modelCatalog || emptyModelCatalog()
        store.set(function (s) {
          return Object.assign({}, s, {
            modelCatalog: {
              status: 'error',
              defaultSelection: cur.defaultSelection || null,
              groups: cur.groups || [],
              failures: cur.failures || [],
              error: describeErr(snap.error) || '模型目录加载失败',
            },
          })
        })
      }
    } catch (e) { /* noop */ }
    return false
  }

  async function refreshModelCatalog(force) {
    var cur = store.get().modelCatalog || emptyModelCatalog()
    if (!force && cur.status === 'loading') return cur
    subscribeModelCatalogUpdates()

    var modelsSvc = getRemoteModels()
    var nativeCat = getNativeCatalogDirectory()
    if (!modelsSvc && !nativeCat) {
      var unavail = {
        status: 'unavailable',
        defaultSelection: null,
        groups: [],
        failures: [],
        error: '',
      }
      store.set(function (s) { return Object.assign({}, s, { modelCatalog: unavail }) })
      return unavail
    }

    var seq = ++catalogSeq
    if (cur.status !== 'ready') {
      store.set(function (s) {
        return Object.assign({}, s, {
          modelCatalog: Object.assign({}, cur, { status: 'loading', error: '' }),
        })
      })
    }
    try {
      var raw = null
      if (modelsSvc) {
        raw = await modelsSvc.catalog()
      } else if (nativeCat) {
        if (force && typeof nativeCat.invalidate === 'function') {
          try { nativeCat.invalidate(false) } catch (e) { /* noop */ }
        }
        if (typeof nativeCat.load === 'function') {
          raw = await nativeCat.load()
        } else if (nativeCat.store && typeof nativeCat.store.getSnapshot === 'function') {
          var snap = nativeCat.store.getSnapshot()
          raw = snap && snap.value ? snap.value : null
        }
      }
      if (disposed || seq !== catalogSeq) return store.get().modelCatalog
      if (!raw) {
        var emptyErr = {
          status: 'error',
          defaultSelection: cur.defaultSelection || null,
          groups: cur.groups || [],
          failures: cur.failures || [],
          error: '模型目录返回为空',
        }
        store.set(function (s) { return Object.assign({}, s, { modelCatalog: emptyErr }) })
        return emptyErr
      }
      return applyNormalizedCatalog(raw)
    } catch (err) {
      if (disposed || seq !== catalogSeq) return store.get().modelCatalog
      var errCat = {
        status: 'error',
        defaultSelection: cur.defaultSelection || null,
        groups: cur.groups || [],
        failures: cur.failures || [],
        error: describeErr(err) || '模型目录加载失败',
      }
      store.set(function (s) { return Object.assign({}, s, { modelCatalog: errCat }) })
      return errCat
    }
  }

  function subscribeModelCatalogUpdates() {
    if (!remoteEventsSubscribed) {
      var remote = null
      try { remote = getService('remote') } catch (e) { remote = null }
      if (remote && typeof remote.$on === 'function') {
        remoteEventsSubscribed = true
        for (var i = 0; i < MODEL_CATALOG_EVENTS.length; i += 1) {
          try {
            var off = remote.$on(MODEL_CATALOG_EVENTS[i], function () {
              if (!disposed) refreshModelCatalog(true).catch(function () {})
            })
            if (typeof off === 'function') unsubCatalogEvents.push(off)
          } catch (e) { /* ignore unsupported event */ }
        }
      }
    }

    if (!unsubNativeCatalogStore) {
      var nativeCat = getNativeCatalogDirectory()
      if (nativeCat && nativeCat.store && typeof nativeCat.store.subscribe === 'function') {
        try {
          unsubNativeCatalogStore = nativeCat.store.subscribe(function () {
            if (!disposed) syncFromNativeCatalogStore(nativeCat)
          })
          syncFromNativeCatalogStore(nativeCat)
        } catch (e) { /* noop */ }
      }
    }

    if (!hostResetSubscribed && typeof services.onHostReset === 'function') {
      hostResetSubscribed = true
      try {
        var offReset = services.onHostReset(function () {
          if (!disposed) refreshModelCatalog(true).catch(function () {})
        })
        if (typeof offReset === 'function') unsubHostReset = offReset
      } catch (e) { /* noop */ }
    }

    if (!serviceWatcherSubscribed && typeof services.onServiceReady === 'function') {
      serviceWatcherSubscribed = true
      try {
        var offSvc = services.onServiceReady(function (name) {
          if (disposed) return
          if (name === 'remote' || name === 'remote.models' || name === 'remote.session' || name === 'modelDirectories') {
            subscribeModelCatalogUpdates()
            var cur = store.get().modelCatalog || emptyModelCatalog()
            if (name === 'remote.models' || name === 'modelDirectories' || cur.status !== 'ready') {
              refreshModelCatalog(true).catch(function () {})
            }
          }
        })
        if (typeof offSvc === 'function') unsubServiceReady = offSvc
      } catch (e) { /* noop */ }
    }
  }

  function setDraftModelSelection(selection) {
    var normalized = normalizeModelSelection(selection)
    if (normalized) {
      var cat = store.get().modelCatalog
      var hit = findModelInCatalog(cat, normalized.provider, normalized.model)
      if (hit) {
        normalized.modelName = hit.model.name
        normalized.providerName = hit.group.name
        if (!hasContent(normalized.reasoningEffort) && hit.model.reasoning && hasContent(hit.model.reasoning.defaultEffort)) {
          normalized.reasoningEffort = hit.model.reasoning.defaultEffort
        }
      }
    }
    patchLaunchDraft(function (d) {
      return Object.assign({}, d, { modelSelection: normalized })
    }, true)
    return normalized
  }

  async function applyModelSelectionToSession(sessionId, selection, sessionRef) {
    var norm = normalizeModelSelection(selection)
    if (!hasContent(sessionId) || !norm) return { ok: true, skipped: true }
    var payload = { provider: norm.provider, model: norm.model }
    if (hasContent(norm.reasoningEffort)) payload.reasoningEffort = norm.reasoningEffort

    var sig = modelSelectionSig(norm)
    var attempted = false
    var res = null

    // Priority 1: DSH native modelDirectories so the chat drawer picker stays in sync
    try {
      var dirs = getService('modelDirectories')
      if (dirs && typeof dirs.directoryFor === 'function') {
        var dir = dirs.directoryFor(sessionId)
        if (dir && typeof dir.select === 'function') {
          attempted = true
          res = await dir.select(payload)
        }
      }
    } catch (dirErr) {
      // Directory scope may not be ready; fall through to direct RPC
      attempted = false
      res = null
      log('modelDirectories.select fallback', dirErr)
    }

    // Priority 2: Direct remote.session.selectModel RPC (dotted service safe)
    if (!attempted) {
      var sessionRpc = getRemoteSession()
      if (sessionRpc && typeof sessionRpc.selectModel === 'function') {
        try {
          attempted = true
          res = await sessionRpc.selectModel(Object.assign({ sessionId: sessionId }, payload))
        } catch (rpcErr) {
          return { ok: false, error: formatModelSelectError(rpcErr) }
        }
      }
    }

    // Priority 3: Test/legacy session.selectModel handle
    if (!attempted) {
      var boundSess = sessionRef && sessionRef.binding && sessionRef.binding.session
      if (boundSess && typeof boundSess.selectModel === 'function') {
        try {
          attempted = true
          res = await boundSess.selectModel(payload)
        } catch (sessErr) {
          return { ok: false, error: formatModelSelectError(sessErr) }
        }
      }
    }

    if (!attempted) {
      return { ok: true, skipped: true }
    }
    if (res && res.ok === false) {
      var errCode = res.error && typeof res.error === 'object' ? String(res.error.code || '') : ''
      return { ok: false, code: errCode, error: formatModelSelectError(res) }
    }
    sessionModelApplied[sessionId] = sig
    return { ok: true, selection: norm }
  }

  // ---- 宿主 fs.watch + NDJSON 实时显影流（严格绑定到项目独立目录） ----
  function applyWatchEvent(projectId, targetDir, ev) {
    if (!ev || typeof ev !== 'object') return
    if (!projectById(store.get().app, projectId)) return
    if (ev.type === 'story_ready') {
      var meta = ensureSyncMeta(projectId)
      if (ev.kind === 'outline' && ev.data) {
        meta.outlineSource = 'disk'
        patchProjectById(projectId, function (p) {
          var normOut = sanitizeOutlineObj(ev.data, p.styleId) || ev.data
          return Object.assign({}, p, {
            title: normOut.title || p.title,
            outline: normOut,
          })
        }, true)
      } else if (ev.kind === 'script' && ev.data) {
        meta.scriptSource = 'disk'
        patchProjectById(projectId, function (p) {
          var normSc = sanitizeScriptObj(ev.data, p.styleId, p) || ev.data
          return Object.assign({}, p, {
            title: normSc.title || p.title,
            script: normSc,
            maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
          })
        }, true)
      }
      if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
    } else if (ev.type === 'stage_updated') {
      patchProjectById(projectId, function (p) {
        var shouldRevealStage = p.activeStep !== 'stage' && (p.advanceMode === 'direct' || p.activeStep === 'stage')
        return Object.assign({}, p, {
          stageReady: true,
          stageMtime: ev.mtime || Date.now(),
          entryUrl: ev.entryUrl || p.entryUrl,
          maxUnlockedStep: highestStep(p.maxUnlockedStep, 'stage'),
          activeStep: shouldRevealStage ? 'stage' : p.activeStep,
        })
      }, true)
      if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
    } else if (ev.type === 'frame_ready') {
      patchProjectById(projectId, function (p) {
        var nextFrames = (Array.isArray(p.frames) ? p.frames : []).slice()
        var found = false
        for (var i = 0; i < nextFrames.length; i += 1) {
          if (nextFrames[i].rel === ev.rel) {
            nextFrames[i] = Object.assign({}, nextFrames[i], ev)
            found = true
            break
          }
        }
        if (!found) nextFrames.push(ev)
        nextFrames.sort(function (a, b) { return (a.index || 0) - (b.index || 0) })
        return Object.assign({}, p, { frames: nextFrames })
      }, false)
      ensureFrameBlobUrl(projectId, targetDir, ev.rel, ev.mtime)
      if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
    } else if (ev.type === 'video_ready' && ev.finalVideo) {
      patchProjectById(projectId, function (p) {
        var nextJob = p.exportJob && p.exportJob.status === 'running'
          ? Object.assign({}, p.exportJob, { status: 'done', percent: 100, bytes: ev.finalVideo.bytes || 0, finishedAt: new Date().toISOString() })
          : p.exportJob
        return Object.assign({}, p, {
          finalVideo: ev.finalVideo,
          exportJob: nextJob,
        })
      }, true)
      if (store.get().app.activeProjectId === projectId) {
        stopExportPolling()
        syncLiveTimeline()
      }
    }
  }

  async function startWorkspaceWatch(projectId, targetDir) {
    if (!hasContent(targetDir) || !fetchImpl) return
    if (watchWorkspace === targetDir && watchAbort) return
    stopWorkspaceWatch()
    watchWorkspace = targetDir
    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
    watchAbort = ac
    try {
      var res = await hostFetch('/project/watch?workspace=' + encodeURIComponent(targetDir), {
        method: 'GET',
        signal: ac ? ac.signal : undefined,
      })
      if (!res || !res.ok || !res.body || typeof res.body.getReader !== 'function') return
      var reader = res.body.getReader()
      var decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null
      var buffer = ''
      while (!disposed && watchAbort === ac) {
        var chunk = await reader.read()
        if (chunk.done) break
        buffer += decoder ? decoder.decode(chunk.value, { stream: true }) : String(chunk.value || '')
        var nl = buffer.indexOf('\n')
        while (nl >= 0) {
          var line = buffer.slice(0, nl).trim()
          buffer = buffer.slice(nl + 1)
          if (line && watchAbort === ac) {
            try {
              applyWatchEvent(projectId, targetDir, JSON.parse(line))
            } catch (e) { /* skip malformed line */ }
          }
          nl = buffer.indexOf('\n')
        }
      }
    } catch (e) {
      // Aborted or offline — ignore quietly
    }
  }

  function applyHostProjectState(projectId, data) {
    if (!data || !data.ok) return
    if (!projectById(store.get().app, projectId)) return
    var meta = ensureSyncMeta(projectId)
    if (data.outline) meta.outlineSource = 'disk'
    if (data.script) meta.scriptSource = 'disk'
    patchProjectById(projectId, function (p) {
      var nextMax = p.maxUnlockedStep || 'outline'
      if (data.script) nextMax = highestStep(nextMax, 'script')
      if (data.stageReady) nextMax = highestStep(nextMax, 'stage')
      return Object.assign({}, p, {
        title: (data.script && data.script.title) || (data.outline && data.outline.title) || (data.project && data.project.title) || p.title,
        modelSelection: data.project && data.project.modelSelection ? (normalizeModelSelection(data.project.modelSelection) || p.modelSelection) : p.modelSelection,
        styleSnapshot: data.project && data.project.styleSnapshot ? (normalizeStyleSnapshot(data.project.styleSnapshot, p.styleId) || p.styleSnapshot) : p.styleSnapshot,
        fieldSources: data.project && data.project.fieldSources ? normalizeFieldSources(data.project.fieldSources) : p.fieldSources,
        sampleRef: data.project && data.project.sampleRef ? (normalizeSampleRef(data.project.sampleRef) || p.sampleRef) : p.sampleRef,
        risks: data.project && Array.isArray(data.project.risks) ? normalizeRisks(data.project.risks) : p.risks,
        feasibilityNote: (data.project && typeof data.project.feasibilityNote === 'string' && data.project.feasibilityNote.trim()) ? data.project.feasibilityNote : p.feasibilityNote,
        outline: data.outline ? (sanitizeOutlineObj(data.outline, p.styleId) || data.outline) : p.outline,
        script: data.script ? sanitizeScriptObj(data.script, p.styleId, Object.assign({}, data.project || p, { outline: data.outline || p.outline })) : p.script,
        stageReady: Boolean(data.stageReady),
        stageMtime: Number(data.stageMtime || 0),
        entryUrl: data.entryUrl || p.entryUrl,
        frames: Array.isArray(data.frames) ? data.frames : p.frames,
        contactSheetRel: data.contactSheetRel || '',
        verifyReport: data.verifyReport || p.verifyReport,
        finalVideo: data.finalVideo || p.finalVideo,
        audioReady: data.audioReady !== undefined ? Boolean(data.audioReady) : Boolean(p.audioReady),
        versions: Array.isArray(data.versions) ? data.versions : p.versions,
        exportJob: data.exportJob || p.exportJob,
        maxUnlockedStep: nextMax,
      })
    }, true)
    if (Array.isArray(data.frames) && store.get().app.activeProjectId === projectId) {
      data.frames.forEach(function (f) {
        if (f && f.rel) ensureFrameBlobUrl(projectId, data.workspace, f.rel, f.mtime)
      })
    }
    if (store.get().app.activeProjectId === projectId) syncLiveTimeline()
  }

  async function refreshProjectState(projectIdOverride) {
    var proj = projectIdOverride ? projectById(store.get().app, projectIdOverride) : projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return null
    var targetDir = resolveProjectDir(proj)
    if (!hasContent(targetDir)) return null
    var wasOffline = store.get().hostStatus === 'offline'
    try {
      var data = await hostGetJson('/project/state?workspace=' + encodeURIComponent(targetDir))
      applyHostProjectState(proj.id, data)
      if ((wasOffline || !watchAbort) && store.get().app.activeProjectId === proj.id) {
        startWorkspaceWatch(proj.id, targetDir)
      }
      return data
    } catch (e) {
      return null
    }
  }

  // ---- 拆片能力包（后台静默联动，完整兼容 dsh-code-film-study） ----
  async function fetchPackState() {
    try {
      var data = await hostGetJson('/pack/state')
      store.set(function (s) {
        var nextSnap = data.snapshot || s.packSnapshot
        if (data.snapshot) draftStore.savePackSnapshot(data.snapshot)
        return Object.assign({}, s, { packHostState: data, packSnapshot: nextSnap })
      })
      return data
    } catch (e) {
      return null
    }
  }

  async function importPackHost(sourcePath) {
    var data = await hostPostJson('/pack/import', { sourcePath: sourcePath || 'knowledge/sample-pack-v0.1.0' })
    if (data && data.state && data.state.snapshot) {
      draftStore.savePackSnapshot(data.state.snapshot)
      store.set(function (s) { return Object.assign({}, s, { packHostState: data.state, packSnapshot: data.state.snapshot }) })
    }
    return data
  }

  async function rollbackPackHost(targetVersion) {
    var data = await hostPostJson('/pack/rollback', { targetVersion: targetVersion || '' })
    if (data && data.state) {
      if (data.state.snapshot) draftStore.savePackSnapshot(data.state.snapshot)
      store.set(function (s) { return Object.assign({}, s, { packHostState: data.state, packSnapshot: data.state.snapshot || s.packSnapshot }) })
    }
    return data
  }

  async function runSelfTestHost() {
    var data = await hostPostJson('/pack/self-test', {})
    if (data && data.state) {
      store.set(function (s) { return Object.assign({}, s, { packHostState: data.state }) })
    }
    return data
  }

  // ---- 工作区与会话绑定 ----
  function refreshWorkspaces() {
    var wsSvc = null
    try { wsSvc = getService('workspaces') } catch (e) { wsSvc = null }
    var snap = null
    try {
      snap = wsSvc && wsSvc.list && typeof wsSvc.list.getSnapshot === 'function' ? wsSvc.list.getSnapshot() : null
    } catch (e) { snap = null }
    if (!snap) {
      store.set(function (s) { return Object.assign({}, s, { workspaces: { phase: 'unavailable', items: [], selectedId: '' } }) })
      return
    }
    var items = Array.isArray(snap.items) ? snap.items : []
    var draft = store.get().app.launchDraft || createLaunchDraft()
    var picked = pickWorkspaceId(items, draft.workspaceId || draftStore.loadWorkspaceId(), '')
    store.set(function (s) {
      return Object.assign({}, s, {
        workspaces: { phase: snap.phase || 'ready', items: items, selectedId: picked },
      })
    })
  }

  function handleSessionRunningState(sessionId, running, lastErr) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj || proj.sessionId !== sessionId) return
    if (running) {
      lastRunSawRunning = true
      if (proj.status !== 'running') {
        patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'running', statusError: '' }) }, true)
      }
      startRunningPoll(proj.id)
      return
    }
    if (lastErr) {
      lastRunSawRunning = false
      stopRunningPoll()
      patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(lastErr) }) }, true)
      return
    }
    if (proj.status === 'running' && lastRunSawRunning) {
      lastRunSawRunning = false
      stopRunningPoll()
      patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'ready', statusError: '' }) }, true)
      refreshProjectState(proj.id).then(function (st) {
        return ensureAutoMp4Output(proj.id, st)
      }).catch(function () {})
    }
  }

  async function bindSession(sessionId) {
    var seq = ++bindSeq
    cleanupSessionBinding()
    store.set(function (s) { return Object.assign({}, s, { activeSessionRef: null, boundSessionId: '', taskTree: summarizeTimelineProjection(null) }) })
    if (!hasContent(sessionId)) return null
    var sessionsSvc = getService('sessions')
    if (!sessionsSvc || typeof sessionsSvc.retain !== 'function') return null

    var ref = null
    try {
      ref = sessionsSvc.retain(sessionId, { source: 'controllerOperation' })
      if (ref && ref.ready && typeof ref.ready.then === 'function') await ref.ready
    } catch (err) {
      log('retain session failed', err)
      safeRelease(ref)
      return null
    }
    if (disposed || seq !== bindSeq) { safeRelease(ref); return null }

    activeSessionRef = ref
    var evSrc = ref && ref.binding ? (ref.binding.eventSource || (ref.binding.session && ref.binding.session.eventSource)) : null

    if (ref && ref.binding && ref.binding.session && typeof ref.binding.session.subscribe === 'function') {
      unsubSession = ref.binding.session.subscribe(function () {
        if (seq !== bindSeq) return
        var sn = ref.binding.session.getSnapshot()
        if (sn) handleSessionRunningState(sessionId, sn.running === true, sn.lastAgentError || sn.promptError)
        syncLiveTimeline(evSrc, sessionId)
      })
      try {
        var initSnap = typeof ref.binding.session.getSnapshot === 'function' ? ref.binding.session.getSnapshot() : null
        var curProj = projectById(store.get().app, store.get().app.activeProjectId)
        if (initSnap && curProj && curProj.sessionId === sessionId) {
          if (initSnap.running === true) {
            lastRunSawRunning = true
            startRunningPoll(curProj.id)
          } else if (curProj.status === 'running') {
            lastRunSawRunning = false
            stopRunningPoll()
            patchProjectById(curProj.id, function (p) { return Object.assign({}, p, { status: 'ready', statusError: '' }) }, true)
            refreshProjectState(curProj.id).then(function (st) {
              return ensureAutoMp4Output(curProj.id, st)
            }).catch(function () {})
          }
        }
      } catch (e) { /* noop */ }
    }
    if (evSrc && typeof evSrc.subscribe === 'function') {
      unsubEvents = evSrc.subscribe(function () {
        if (seq !== bindSeq) return
        syncLiveTimeline(evSrc, sessionId)
      })
    }

    // Subscribe to DSH native @deepseek-ai/dsh-timeline projection
    var syncTaskTree = function (face) {
      if (seq !== bindSeq) return
      try {
        var raw = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : null
        store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(raw) }) })
      } catch (e) { /* noop */ }
    }
    try {
      var projs = ref && ref.binding && ref.binding.session && ref.binding.session.projections
      var tlFace = projs && typeof projs.faceOf === 'function' ? projs.faceOf('timeline') : null
      if (tlFace) {
        syncTaskTree(tlFace)
        if (typeof tlFace.subscribe === 'function') {
          unsubTimeline = tlFace.subscribe(function () { syncTaskTree(tlFace) })
        }
      } else {
        store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(null) }) })
      }
    } catch (e) {
      store.set(function (s) { return Object.assign({}, s, { taskTree: summarizeTimelineProjection(null) }) })
    }

    // Subscribe to DSH native modelSelection projection for bidirectional sync
    var syncModelProjection = function (face) {
      if (seq !== bindSeq) return
      try {
        var raw = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : null
        var inner = (raw && typeof raw === 'object' && raw.next && typeof raw.next === 'object') ? raw.next : raw
        var norm = normalizeModelSelection(inner)
        if (!norm) return
        var cat = store.get().modelCatalog
        var hit = findModelInCatalog(cat, norm.provider, norm.model)
        if (hit) {
          norm.modelName = hit.model.name
          norm.providerName = hit.group.name
        }
        var curProj = projectById(store.get().app, store.get().app.activeProjectId)
        if (!curProj || curProj.sessionId !== sessionId) return
        if (modelSelectionSig(curProj.modelSelection) === modelSelectionSig(norm) && (curProj.modelSelection && curProj.modelSelection.modelName === norm.modelName)) return
        sessionModelApplied[sessionId] = modelSelectionSig(norm)
        patchProjectById(curProj.id, function (p) {
          return Object.assign({}, p, { modelSelection: norm })
        }, true)
        var updatedProj = projectById(store.get().app, curProj.id)
        if (updatedProj) syncProjectMetaToHost(updatedProj)
      } catch (e) { /* noop */ }
    }
    try {
      var mProjs = ref && ref.binding && ref.binding.session && ref.binding.session.projections
      var mFace = mProjs && typeof mProjs.faceOf === 'function' ? mProjs.faceOf('modelSelection') : null
      if (mFace) {
        syncModelProjection(mFace)
        if (typeof mFace.subscribe === 'function') {
          unsubModelSelection = mFace.subscribe(function () { syncModelProjection(mFace) })
        }
      }
    } catch (e) { /* noop */ }

    store.set(function (s) { return Object.assign({}, s, { activeSessionRef: activeSessionRef, boundSessionId: sessionId }) })
    syncLiveTimeline(evSrc, sessionId)
    return ref
  }

  async function createAndSendPrompt(proj, promptText) {
    var sessionsSvc = getService('sessions')
    if (!sessionsSvc) return { ok: false, error: 'sessions 服务不可用' }
    var sessionId = proj.sessionId
    if (!hasContent(sessionId)) {
      if (typeof sessionsSvc.create !== 'function') return { ok: false, error: '无法创建会话' }
      var created = await sessionsSvc.create(hasContent(proj.workspaceId) ? { workspaceId: proj.workspaceId } : {})
      sessionId = normalizeCreatedSession(created)
      if (!hasContent(sessionId)) return { ok: false, error: '创建会话返回异常' }
      patchProjectById(proj.id, function (p) { return Object.assign({}, p, { sessionId: sessionId }) }, true)
      var withSid = projectById(store.get().app, proj.id)
      if (withSid) syncProjectMetaToHost(withSid)
    }

    var ref = activeSessionRef && store.get().boundSessionId === sessionId ? activeSessionRef : await bindSession(sessionId)

    // Strictly lock the project's chosen model BEFORE calling session.prompt
    var latestProj = projectById(store.get().app, proj.id) || proj
    var desiredSel = normalizeModelSelection(latestProj.modelSelection)
    if (desiredSel) {
      var desiredSig = modelSelectionSig(desiredSel)
      if (sessionModelApplied[sessionId] !== desiredSig) {
        var lockRes = await applyModelSelectionToSession(sessionId, desiredSel, ref)
        if (!lockRes || lockRes.ok === false) {
          var lockErr = (lockRes && lockRes.error) || '切换执行模型失败，请重新选择可用模型。'
          stopRunningPoll()
          patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: lockErr }) }, true)
          store.set(function (s) { return Object.assign({}, s, { notice: lockErr }) })
          return { ok: false, code: lockRes && lockRes.code, error: lockErr }
        }
      }
    }

    lastRunSawRunning = false
    patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'running', statusError: '' }) }, true)
    var targetDir = resolveProjectDir(proj)
    if (store.get().hostStatus === 'offline' || !hostToken) {
      ensureHostToken(true).then(function (tok) {
        if (tok && hasContent(targetDir) && store.get().app.activeProjectId === proj.id) {
          startWorkspaceWatch(proj.id, targetDir)
        }
      }).catch(function () {})
    }
    startRunningPoll(proj.id)

    try {
      var res
      if (ref && ref.binding && ref.binding.session && typeof ref.binding.session.prompt === 'function') {
        res = await ref.binding.session.prompt([{ type: 'text', text: promptText }], 'queue')
      } else if (typeof sessionsSvc.using === 'function') {
        res = await sessionsSvc.using(sessionId, { source: 'controllerOperation' }, function (r) {
          return r.binding.session.prompt([{ type: 'text', text: promptText }], 'queue')
        })
      } else {
        return { ok: false, error: '会话发送接口不可用' }
      }
      if (res && res.ok === false) {
        stopRunningPoll()
        patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(res) }) }, true)
        return { ok: false, error: describeErr(res) }
      }
      return { ok: true, sessionId: sessionId }
    } catch (err) {
      stopRunningPoll()
      patchProjectById(proj.id, function (p) { return Object.assign({}, p, { status: 'error', statusError: describeErr(err) }) }, true)
      return { ok: false, error: describeErr(err) }
    }
  }

  // ---- 启动台草稿箱操作（严格仅写 app.launchDraft，绝不修改任何历史项目！） ----
  function resolveWorkspaceById(wsId) {
    var items = store.get().workspaces.items || []
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].workspaceId === wsId) return items[i]
    }
    return items[0] || null
  }

  function setDraftField(field, value) {
    patchLaunchDraft(function (d) {
      var next = Object.assign({}, d)
      var fs = normalizeFieldSources(d.fieldSources)
      next[field] = value
      if (field === 'rawInput') {
        var strVal = String(value || '')
        fs.rawInput = 'user'
        if (!strVal.trim()) {
          lastAppliedSparkPrompt = ''
          next.risks = []
          next.feasibilityNote = ''
          if (d.sampleRef && d.sampleRef.vibeId) {
            next.sampleRef = {
              sparkId: '', motifId: '', heroType: '', mechanismId: '', paletteId: '',
              vibeId: d.sampleRef.vibeId, source: '', vibeSource: d.sampleRef.vibeSource || '',
              modelLabel: '', minSeconds: 0, edited: false,
            }
          } else {
            next.sampleRef = null
          }
        } else if (d.sampleRef && hasContent(d.sampleRef.sparkId)) {
          var editedNow = strVal.trim() !== String(lastAppliedSparkPrompt || '').trim()
          next.sampleRef = Object.assign({}, d.sampleRef, { edited: editedNow || d.sampleRef.edited === true })
        }
      } else if (field === 'styleId' || field === 'customTone' || field === 'customColor') {
        fs.style = 'user'
        if (field === 'styleId' && hasContent(value)) {
          next.sampleRef = Object.assign({}, d.sampleRef || {}, {
            vibeId: String(value).trim(),
            vibeSource: 'preset',
          })
        }
      } else if (field === 'aspectRatio') {
        fs.aspectRatio = 'user'
      } else if (field === 'durationFeel') {
        fs.durationFeel = 'user'
      }
      next.fieldSources = fs
      return next
    }, field === 'workspaceId' || field === 'styleId' || field === 'entryMode' || field === 'advanceMode')
    if (field === 'workspaceId') {
      draftStore.saveWorkspaceId(value)
      reconcileWorkspaceProjects(value).catch(function () {})
    }
  }

  function isPromptFromSparks(rawText, sparkState) {
    var t = String(rawText || '').trim()
    if (!t) return false
    if (lastAppliedSparkPrompt && t === lastAppliedSparkPrompt) return true
    var list = (sparkState && Array.isArray(sparkState.items)) ? sparkState.items : []
    for (var i = 0; i < list.length; i += 1) {
      var sp = list[i]
      if (sp && (t === String(sp.prompt || '').trim() || t === String(sp.text || '').trim())) return true
    }
    return false
  }

  function applySparkToDraft(spark, meta) {
    if (!spark || typeof spark !== 'object') return null
    var m = meta || {}
    var curSparks = store.get().sparks || emptySparkState()
    var promptText = String(spark.prompt || spark.text || '').trim()
    var vr = spark.visualRef && typeof spark.visualRef === 'object' ? spark.visualRef : {}
    var pal = Array.isArray(vr.palette) ? vr.palette : []
    var accentColor = (typeof pal[2] === 'string' && /^#[0-9a-fA-F]{6}$/.test(pal[2])) ? pal[2] : ''
    var sparkSource = hasContent(m.source) ? String(m.source).trim() : (curSparks.source || 'procedural')
    var sparkModelLabel = hasContent(m.modelLabel) ? String(m.modelLabel).trim() : (curSparks.modelLabel || '')
    lastAppliedSparkPrompt = promptText

    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.rawInput = 'sample'
      var nextSampleRef = {
        sparkId: safeText(spark.id, '').trim(),
        motifId: safeText(spark.motifId, '').trim(),
        heroType: safeText(spark.heroType, '').trim(),
        mechanismId: safeText(spark.mechanismId, '').trim(),
        paletteId: safeText(spark.paletteId, '').trim(),
        vibeId: (d.sampleRef && d.sampleRef.vibeId) || '',
        source: sparkSource,
        vibeSource: (d.sampleRef && d.sampleRef.vibeSource) || '',
        modelLabel: sparkModelLabel,
        minSeconds: Math.max(0, Math.round(Number(spark.minSeconds) || 0)),
        edited: false,
      }
      var next = Object.assign({}, d, {
        entryMode: 'idea',
        rawInput: promptText,
        importedFileName: '',
        risks: normalizeRisks(spark.risk),
        feasibilityNote: safeText(spark.feasibilityNote, '').trim(),
      })

      // SH1: 仅当用户未手动选定画风时，才将脑洞卡的「建议搭配」画风填入草稿
      if (fs.style !== 'user') {
        if (hasContent(spark.styleId)) {
          next.styleId = spark.styleId
          nextSampleRef.vibeId = spark.styleId
          nextSampleRef.vibeSource = 'sample'
          if (spark.styleId === 'custom_dna') {
            next.styleSnapshot = null
          } else {
            var baseCard = styleCardById(spark.styleId)
            next.styleSnapshot = normalizeStyleSnapshot(Object.assign({}, baseCard, {
              palette: (pal.length === 5) ? pal : baseCard.palette,
            }), spark.styleId)
          }
        }
        if (hasContent(spark.customTone)) next.customTone = spark.customTone
        if (accentColor) next.customColor = accentColor
        fs.style = 'sample'
      }

      if (fs.aspectRatio !== 'user' && (spark.aspectRatio === '16:9' || spark.aspectRatio === '9:16' || spark.aspectRatio === '1:1')) {
        next.aspectRatio = spark.aspectRatio
        fs.aspectRatio = 'sample'
      }
      if (fs.durationFeel !== 'user' && spark.durationFeel !== undefined && spark.durationFeel !== null && String(spark.durationFeel).trim()) {
        next.durationFeel = String(spark.durationFeel).trim()
        fs.durationFeel = 'sample'
      }

      next.fieldSources = fs
      next.sampleRef = normalizeSampleRef(nextSampleRef)
      return next
    }, true)

    store.set(function (s) {
      var cur = s.sparks || emptySparkState()
      return Object.assign({}, s, {
        sparks: Object.assign({}, cur, { activeSparkId: spark.id || '' }),
      })
    })
    return spark
  }

  function mergeRecentSparkTitles(prev, nextItems) {
    return mergeRecentStrings(
      prev,
      (Array.isArray(nextItems) ? nextItems : []).map(function (it) { return it && it.title }),
      18,
    )
  }

  function abortInFlightSparks() {
    if (sparkAbort && typeof sparkAbort.abort === 'function') {
      try { sparkAbort.abort() } catch (e) { /* noop */ }
    }
    sparkAbort = null
  }

  async function rollIdeaSparks(opts) {
    var o = opts || {}
    abortInFlightSparks()
    var seq = ++sparkSeq
    var spin = store.get().diceSpinSeq + 1
    var curState = store.get()
    var curSparks = curState.sparks || emptySparkState()
    var draft = curState.app.launchDraft || createLaunchDraft()
    var category = hasContent(o.category) ? String(o.category).trim() : (curSparks.category || 'random')
    var trimmedRaw = String(draft.rawInput || '').trim()
    var hasHandwrittenSeed = hasContent(trimmedRaw) && !isPromptFromSparks(trimmedRaw, curSparks)
    var useSeed = o.useSeedText === true ? hasContent(trimmedRaw) : (o.useSeedText === false ? false : hasHandwrittenSeed)
    var seedText = useSeed ? trimmedRaw : ''
    var effModel = resolveEffectiveLaunchModel(draft, curState.modelCatalog)
    var excludeTitles = Array.isArray(curSparks.recentTitles) ? curSparks.recentTitles.slice(0, 18) : []
    var excludeMotifIds = Array.isArray(curSparks.recentMotifIds) ? curSparks.recentMotifIds.slice(0, 18) : []
    var excludeMechanismIds = Array.isArray(curSparks.recentMechanismIds) ? curSparks.recentMechanismIds.slice(0, 18) : []
    var excludeHeroes = Array.isArray(curSparks.recentHeroes) ? curSparks.recentHeroes.slice(0, 18) : []

    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
    sparkAbort = ac

    store.set(function (s) {
      return Object.assign({}, s, {
        diceSpinSeq: spin,
        sparks: Object.assign({}, curSparks, {
          open: true,
          loading: true,
          category: category,
          modelLabel: effModel && effModel.modelName ? effModel.modelName : '',
          error: '',
        }),
      })
    })

    var result = null
    if (fetchImpl) {
      try {
        var res = await hostPostJson('/story/sparks', {
          category: category,
          seedText: seedText,
          provider: effModel ? effModel.provider : '',
          model: effModel ? effModel.model : '',
          excludeTitles: excludeTitles,
          excludeMotifIds: excludeMotifIds,
          excludeMechanismIds: excludeMechanismIds,
          excludeHeroes: excludeHeroes,
        }, ac ? { signal: ac.signal } : {})
        if (disposed || seq !== sparkSeq) return { ok: false, aborted: true }
        if (res && res.ok && Array.isArray(res.sparks) && res.sparks.length > 0) {
          result = {
            source: res.source || 'llm',
            modelLabel: res.modelLabel || (effModel && effModel.modelName) || '',
            items: res.sparks.slice(0, 3),
          }
        }
      } catch (err) {
        if ((err && err.name === 'AbortError') || (ac && ac.signal && ac.signal.aborted)) {
          return { ok: false, aborted: true }
        }
      }
    }

    if (disposed || seq !== sparkSeq) return { ok: false, aborted: true }
    if (sparkAbort === ac) sparkAbort = null

    if (!result) {
      result = {
        source: 'procedural',
        modelLabel: '',
        items: generateClientProceduralSparks({
          category: category,
          seedText: seedText,
          excludeTitles: excludeTitles,
          excludeMotifIds: excludeMotifIds,
          excludeMechanismIds: excludeMechanismIds,
          excludeHeroes: excludeHeroes,
        }),
      }
    }

    var nextRecentTitles = mergeRecentSparkTitles(excludeTitles, result.items)
    var nextRecentMotifs = mergeRecentStrings(excludeMotifIds, result.items.map(function (it) { return it && it.motifId }), 18)
    var nextRecentMechs = mergeRecentStrings(excludeMechanismIds, result.items.map(function (it) { return it && it.mechanismId }), 18)
    var nextRecentHeroes = mergeRecentStrings(excludeHeroes, result.items.map(function (it) { return it && it.hero }), 18)
    // SH7: 程序化兜底卡绝不自动预填到 rawInput，须由用户主动点击选择
    var shouldAutoApply = result.source === 'llm' && !hasHandwrittenSeed && !hasContent(trimmedRaw) && o.autoApplyFirst !== false && result.items.length > 0

    store.set(function (s) {
      var prev = s.sparks || emptySparkState()
      return Object.assign({}, s, {
        sparks: Object.assign({}, prev, {
          open: true,
          loading: false,
          category: category,
          source: result.source,
          modelLabel: result.modelLabel,
          items: result.items,
          activeSparkId: shouldAutoApply ? (result.items[0].id || '') : prev.activeSparkId,
          recentTitles: nextRecentTitles,
          recentMotifIds: nextRecentMotifs,
          recentMechanismIds: nextRecentMechs,
          recentHeroes: nextRecentHeroes,
          error: '',
        }),
      })
    })

    if (shouldAutoApply) {
      applySparkToDraft(result.items[0], { source: result.source, modelLabel: result.modelLabel })
    }

    return { ok: true, source: result.source, modelLabel: result.modelLabel, sparks: result.items }
  }

  function setSparkCategory(category) {
    return rollIdeaSparks({ category: category, autoApplyFirst: false })
  }

  function abortInFlightVibeStyles() {
    if (vibeAbort && typeof vibeAbort.abort === 'function') {
      try { vibeAbort.abort() } catch (e) { /* noop */ }
    }
    vibeAbort = null
  }

  function mergeRecentStrings(prev, nextList, limit) {
    var seen = {}
    var out = []
    var add = function (raw) {
      var v = String(raw || '').trim()
      if (!v) return
      var key = v.toLowerCase()
      if (seen[key]) return
      seen[key] = true
      out.push(v)
    }
    var nArr = Array.isArray(nextList) ? nextList : []
    for (var i = 0; i < nArr.length; i += 1) add(nArr[i])
    var pArr = Array.isArray(prev) ? prev : []
    for (var j = 0; j < pArr.length; j += 1) add(pArr[j])
    return out.slice(0, limit || 20)
  }

  function selectDraftStyle(cardOrId) {
    var isObj = cardOrId && typeof cardOrId === 'object' && !Array.isArray(cardOrId)
    var targetId = isObj ? safeText(cardOrId.id, '').trim() : safeText(cardOrId, '').trim()
    if (!targetId) return null
    var vibeState = store.get().vibeStyles || emptyVibeStylesState()
    var isClassic = STYLE_CARDS.some(function (c) { return c.id === targetId })
    var vibeSource = (vibeState.mode === 'rolled' && !isClassic) ? (vibeState.source || 'procedural') : 'preset'

    if (targetId === 'custom_dna') {
      patchLaunchDraft(function (d) {
        var prevSnap = normalizeStyleSnapshot(d.styleSnapshot, d.styleId)
        var fs = normalizeFieldSources(d.fieldSources)
        fs.style = 'user'
        return Object.assign({}, d, {
          styleId: 'custom_dna',
          customTone: hasContent(d.customTone) ? d.customTone : (prevSnap ? prevSnap.vibe : ''),
          customColor: hasContent(d.customColor) ? d.customColor : (prevSnap && prevSnap.palette && prevSnap.palette[2] ? prevSnap.palette[2] : '#60A5FA'),
          fieldSources: fs,
          sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: 'custom_dna', vibeSource: 'preset' })),
        })
      }, true)
      return styleCardById('custom_dna')
    }

    var source = isObj ? cardOrId : styleCardById(targetId)
    var snap = normalizeStyleSnapshot(source, targetId)
    if (!snap) return null
    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.style = 'user'
      return Object.assign({}, d, {
        styleId: snap.id,
        styleSnapshot: snap,
        customTone: snap.vibe,
        customColor: (snap.palette && snap.palette[2]) || d.customColor || '#60A5FA',
        fieldSources: fs,
        sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: snap.id, vibeSource: vibeSource })),
      })
    }, true)
    return snap
  }

  async function rollVibeStyles(opts) {
    var o = opts || {}
    abortInFlightVibeStyles()
    var seq = ++vibeSeq
    var spin = (store.get().vibeSpinSeq || 0) + 1
    var curState = store.get()
    var curVibe = curState.vibeStyles || emptyVibeStylesState()
    var draft = curState.app.launchDraft || createLaunchDraft()
    var category = hasContent(o.category) ? String(o.category).trim() : (curVibe.category || 'all')
    var trimmedRaw = String(draft.rawInput || '').trim()
    var matchIdea = o.matchIdea === true && hasContent(trimmedRaw)
    var effModel = resolveEffectiveLaunchModel(draft, curState.modelCatalog)
    var excludeIds = Array.isArray(curVibe.recentIds) ? curVibe.recentIds.slice(0, 20) : []
    var excludeTitles = Array.isArray(curVibe.recentTitles) ? curVibe.recentTitles.slice(0, 20) : []

    var ac = typeof AbortController !== 'undefined' ? new AbortController() : null
    vibeAbort = ac

    store.set(function (s) {
      return Object.assign({}, s, {
        vibeSpinSeq: spin,
        vibeStyles: Object.assign({}, curVibe, {
          mode: 'rolled',
          loading: true,
          category: category,
          matchIdea: matchIdea,
          modelLabel: effModel && effModel.modelName ? effModel.modelName : '',
          error: '',
        }),
      })
    })

    var result = null
    if (fetchImpl) {
      try {
        var res = await hostPostJson('/story/vibe-styles', {
          category: category,
          seedText: matchIdea ? trimmedRaw : '',
          matchIdea: matchIdea,
          provider: effModel ? effModel.provider : '',
          model: effModel ? effModel.model : '',
          excludeIds: excludeIds,
          excludeTitles: excludeTitles,
        }, ac ? { signal: ac.signal } : {})
        if (disposed || seq !== vibeSeq) return { ok: false, aborted: true }
        if (res && res.ok && Array.isArray(res.styles) && res.styles.length > 0) {
          var normalizedItems = res.styles.slice(0, 5).map(function (it) {
            return normalizeStyleSnapshot(it, it && it.baseStyleId)
          }).filter(Boolean)
          if (normalizedItems.length > 0) {
            result = {
              source: res.source || 'llm',
              modelLabel: res.modelLabel || (effModel && effModel.modelName) || '',
              items: normalizedItems,
            }
          }
        }
      } catch (err) {
        if ((err && err.name === 'AbortError') || (ac && ac.signal && ac.signal.aborted)) {
          return { ok: false, aborted: true }
        }
      }
    }

    if (disposed || seq !== vibeSeq) return { ok: false, aborted: true }
    if (vibeAbort === ac) vibeAbort = null

    if (!result) {
      result = {
        source: 'procedural',
        modelLabel: '',
        items: generateClientProceduralVibeStyles({
          category: category,
          excludeIds: excludeIds,
          excludeTitles: excludeTitles,
          count: 5,
        }),
      }
    }

    var nextRecentIds = mergeRecentStrings(excludeIds, result.items.map(function (it) { return it.id }), 20)
    var nextRecentTitles = mergeRecentStrings(excludeTitles, result.items.map(function (it) { return it.title }), 20)

    store.set(function (s) {
      var prev = s.vibeStyles || emptyVibeStylesState()
      return Object.assign({}, s, {
        vibeStyles: Object.assign({}, prev, {
          mode: 'rolled',
          loading: false,
          category: category,
          matchIdea: matchIdea,
          source: result.source,
          modelLabel: result.modelLabel,
          items: result.items.slice(0, 5),
          recentIds: nextRecentIds,
          recentTitles: nextRecentTitles,
          error: '',
        }),
      })
    })

    return { ok: true, source: result.source, modelLabel: result.modelLabel, styles: result.items }
  }

  function setVibeCategory(category) {
    return rollVibeStyles({ category: category, matchIdea: false })
  }

  var favSyncInFlight = false

  function commitFavoriteStyles(nextItems, extraPatch) {
    var normalized = mergeFavoriteStyleLists(Array.isArray(nextItems) ? nextItems : [], [], MAX_FAVORITE_STYLES)
    draftStore.saveFavoriteStyles(normalized)
    store.set(function (s) {
      var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
      return Object.assign({}, s, {
        favoriteStyles: Object.assign({}, prev, extraPatch || {}, { items: normalized }),
      })
    })
    return normalized
  }

  function favoriteListsDiffer(a, b) {
    var listA = Array.isArray(a) ? a : []
    var listB = Array.isArray(b) ? b : []
    if (listA.length !== listB.length) return true
    for (var i = 0; i < listA.length; i += 1) {
      if (!listB[i] || listA[i].favId !== listB[i].favId || listA[i].fingerprint !== listB[i].fingerprint || listA[i].lastUsedAt !== listB[i].lastUsedAt || listA[i].customNamed !== listB[i].customNamed) {
        return true
      }
    }
    return false
  }

  async function syncFavoriteStylesWithHost() {
    if (!fetchImpl || favSyncInFlight) return (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    favSyncInFlight = true
    try {
      var localItems = (store.get().favoriteStyles && Array.isArray(store.get().favoriteStyles.items))
        ? store.get().favoriteStyles.items
        : []
      var getRes = await hostGetJson('/style-favorites')
      if (!getRes || !getRes.ok || !Array.isArray(getRes.items)) return localItems
      var hostItems = mergeFavoriteStyleLists(getRes.items, [], MAX_FAVORITE_STYLES)
      var merged = mergeFavoriteStyleLists(hostItems, localItems, MAX_FAVORITE_STYLES)
      var finalItems = merged
      if (favoriteListsDiffer(merged, hostItems)) {
        try {
          var syncRes = await hostPostJson('/style-favorites', { action: 'sync', items: localItems })
          if (syncRes && syncRes.ok && Array.isArray(syncRes.items)) {
            finalItems = syncRes.items
          }
        } catch (e) { /* keep local merged */ }
      }
      return commitFavoriteStyles(finalItems, { loadedFromHost: true })
    } catch (e) {
      return (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    } finally {
      favSyncInFlight = false
    }
  }

  function showNotice(msg) {
    store.set(function (s) { return Object.assign({}, s, { notice: String(msg || '') }) })
  }

  function saveCustomDnaAsFavorite(customTitleOptional) {
    var curDraft = store.get().app.launchDraft || createLaunchDraft()
    var snap = buildCustomDnaSnapshot(curDraft, customTitleOptional)
    if (!snap) return null
    var now = Date.now()
    var entry = normalizeFavoriteStyleEntry({
      savedAt: now,
      lastUsedAt: now,
      customNamed: hasContent(customTitleOptional),
      snapshot: snap,
    }, now)
    if (!entry) return null
    var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    commitFavoriteStyles([entry].concat(curItems))
    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.style = 'user'
      return Object.assign({}, d, {
        styleId: entry.snapshot.id,
        styleSnapshot: entry.snapshot,
        customTone: entry.snapshot.vibe,
        customColor: (entry.snapshot.palette && entry.snapshot.palette[2]) || d.customColor || '#60A5FA',
        fieldSources: fs,
        sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: entry.snapshot.id, vibeSource: 'favorite' })),
      })
    }, true)
    if (fetchImpl) {
      hostPostJson('/style-favorites', { action: 'upsert', entry: entry }).then(function (res) {
        if (res && res.ok && Array.isArray(res.items)) {
          commitFavoriteStyles(res.items, { loadedFromHost: true })
        }
      }).catch(function () {})
    }
    showNotice('已收藏专属画风「' + entry.snapshot.title + '」')
    return entry
  }

  function toggleFavoriteStyle(cardOrSnapshot) {
    if (!cardOrSnapshot) return { action: 'noop' }
    var isObj = typeof cardOrSnapshot === 'object' && !Array.isArray(cardOrSnapshot)
    var rawId = isObj ? safeText(cardOrSnapshot.id, '').trim() : safeText(cardOrSnapshot, '').trim()
    if (rawId === 'custom_dna') {
      var savedEntry = saveCustomDnaAsFavorite()
      return { action: 'added', entry: savedEntry }
    }
    var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    var rawObj = isObj ? cardOrSnapshot : styleCardById(rawId)
    var existing = findFavoriteForStyle(curItems, rawObj)
    if (existing) {
      removeFavoriteStyle(existing.favId)
      return { action: 'removed', favId: existing.favId }
    }
    var snap = normalizeStyleSnapshot(rawObj, rawObj && rawObj.baseStyleId)
    if (!snap) return { action: 'noop' }
    var now = Date.now()
    var entry = normalizeFavoriteStyleEntry({
      savedAt: now,
      lastUsedAt: now,
      customNamed: false,
      snapshot: snap,
    }, now)
    if (!entry) return { action: 'noop' }
    commitFavoriteStyles([entry].concat(curItems))
    if (fetchImpl) {
      hostPostJson('/style-favorites', { action: 'upsert', entry: entry }).then(function (res) {
        if (res && res.ok && Array.isArray(res.items)) {
          commitFavoriteStyles(res.items, { loadedFromHost: true })
        }
      }).catch(function () {})
    }
    showNotice('已收藏画风「' + entry.snapshot.title + '」')
    return { action: 'added', entry: entry }
  }

  function applyFavoriteStyle(favId) {
    var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    var hit = null
    for (var i = 0; i < curItems.length; i += 1) {
      if (curItems[i] && curItems[i].favId === favId) { hit = curItems[i]; break }
    }
    if (!hit || !hit.snapshot) return null
    var snap = normalizeStyleSnapshot(hit.snapshot, hit.snapshot.baseStyleId)
    if (!snap) return null
    // Strictly update style selection ONLY — NEVER touch draft.rawInput or vibeStyles.items
    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.style = 'user'
      return Object.assign({}, d, {
        styleId: snap.id,
        styleSnapshot: snap,
        customTone: snap.vibe,
        customColor: (snap.palette && snap.palette[2]) || d.customColor || '#60A5FA',
        fieldSources: fs,
        sampleRef: normalizeSampleRef(Object.assign({}, d.sampleRef || {}, { vibeId: snap.id, vibeSource: 'favorite' })),
      })
    }, true)
    var now = Date.now()
    var nextItems = curItems.map(function (it) {
      return it.favId === favId ? Object.assign({}, it, { lastUsedAt: now }) : it
    })
    commitFavoriteStyles(nextItems)
    if (fetchImpl) {
      hostPostJson('/style-favorites', { action: 'touch', favId: favId, fingerprint: hit.fingerprint }).then(function (res) {
        if (res && res.ok && Array.isArray(res.items)) {
          commitFavoriteStyles(res.items, { loadedFromHost: true })
        }
      }).catch(function () {})
    }
    return snap
  }

  function renameFavoriteStyle(favId, newTitle) {
    var cleanTitle = String(newTitle || '').trim().slice(0, 32)
    if (!favId || !cleanTitle) return false
    var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    var matched = null
    var nextItems = curItems.map(function (it) {
      if (it.favId !== favId) return it
      var nextSnap = Object.assign({}, it.snapshot, { title: cleanTitle })
      matched = Object.assign({}, it, {
        fingerprint: computeStyleFingerprint(nextSnap),
        customNamed: true,
        lastUsedAt: Date.now(),
        snapshot: nextSnap,
      })
      return matched
    })
    if (!matched) return false
    commitFavoriteStyles(nextItems, { editingFavId: '' })
    var curDraft = store.get().app.launchDraft || createLaunchDraft()
    if (curDraft.styleSnapshot && (curDraft.styleSnapshot.id === matched.snapshot.id || curDraft.styleId === matched.snapshot.id)) {
      patchLaunchDraft(function (d) {
        return Object.assign({}, d, {
          styleSnapshot: Object.assign({}, d.styleSnapshot, { title: cleanTitle }),
        })
      }, true)
    }
    if (fetchImpl) {
      hostPostJson('/style-favorites', { action: 'rename', favId: favId, title: cleanTitle }).then(function (res) {
        if (res && res.ok && Array.isArray(res.items)) {
          commitFavoriteStyles(res.items, { loadedFromHost: true })
        }
      }).catch(function () {})
    }
    return true
  }

  function removeFavoriteStyle(favId) {
    if (!favId) return false
    var curItems = (store.get().favoriteStyles && store.get().favoriteStyles.items) || []
    var target = null
    for (var i = 0; i < curItems.length; i += 1) {
      if (curItems[i] && curItems[i].favId === favId) { target = curItems[i]; break }
    }
    if (!target) return false
    var nextItems = curItems.filter(function (it) { return it.favId !== favId })
    var prevEditing = (store.get().favoriteStyles && store.get().favoriteStyles.editingFavId) || ''
    commitFavoriteStyles(nextItems, prevEditing === favId ? { editingFavId: '' } : undefined)
    if (fetchImpl) {
      hostPostJson('/style-favorites', { action: 'remove', favId: favId, fingerprint: target.fingerprint }).then(function (res) {
        if (res && res.ok && Array.isArray(res.items)) {
          commitFavoriteStyles(res.items, { loadedFromHost: true })
        }
      }).catch(function () {})
    }
    showNotice('已移出收藏夹')
    return true
  }

  function toggleFavoriteVaultExpanded() {
    store.set(function (s) {
      var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
      return Object.assign({}, s, {
        favoriteStyles: Object.assign({}, prev, { expanded: !prev.expanded }),
      })
    })
  }

  function setEditingFavoriteId(favId) {
    store.set(function (s) {
      var prev = s.favoriteStyles || { items: [], expanded: false, editingFavId: '', loadedFromHost: false }
      return Object.assign({}, s, {
        favoriteStyles: Object.assign({}, prev, { editingFavId: String(favId || '') }),
      })
    })
  }

  function resetClassicStyles() {
    vibeSeq += 1
    abortInFlightVibeStyles()
    store.set(function (s) {
      var prev = s.vibeStyles || emptyVibeStylesState()
      return Object.assign({}, s, {
        vibeStyles: Object.assign({}, prev, {
          mode: 'classic',
          loading: false,
          category: 'all',
          matchIdea: false,
          source: '',
          modelLabel: '',
          items: STYLE_CARDS.slice(0, 5),
          error: '',
        }),
      })
    })
  }

  function closeSparkTray() {
    sparkSeq += 1
    abortInFlightSparks()
    store.set(function (s) {
      var prev = s.sparks || emptySparkState()
      return Object.assign({}, s, {
        sparks: Object.assign({}, prev, { open: false, loading: false }),
      })
    })
  }

  function rollIdeaBlindbox() {
    var seq = store.get().diceSpinSeq + 1
    var pick = IDEA_BLINDBOXES[clientRandomInt(IDEA_BLINDBOXES.length)]
    store.set(function (s) { return Object.assign({}, s, { diceSpinSeq: seq }) })
    applySparkToDraft(pick)
    return pick
  }

  async function importDocumentText(fileName, text) {
    var draft = store.get().app.launchDraft || createLaunchDraft()
    var nextMode = draft.entryMode === 'idea' ? 'outline' : draft.entryMode
    lastAppliedSparkPrompt = ''
    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.rawInput = 'user'
      var nextSampleRef = (d.sampleRef && d.sampleRef.vibeId)
        ? normalizeSampleRef({ vibeId: d.sampleRef.vibeId, vibeSource: d.sampleRef.vibeSource || '' })
        : null
      return Object.assign({}, d, {
        entryMode: nextMode,
        rawInput: String(text || ''),
        importedFileName: String(fileName || ''),
        fieldSources: fs,
        sampleRef: nextSampleRef,
        risks: [],
        feasibilityNote: '',
      })
    }, true)
    try {
      var parsed = await hostPostJson('/story/parse-import', {
        text: text,
        fileName: fileName,
        targetKind: nextMode === 'script' ? 'script' : (nextMode === 'outline' ? 'outline' : 'auto'),
        styleId: draft.styleId,
      })
      if (parsed && parsed.ok) {
        patchLaunchDraft(function (d) {
          return Object.assign({}, d, {
            entryMode: parsed.kind === 'script' ? 'script' : 'outline',
          })
        }, true)
        return parsed
      }
    } catch (e) { /* will parse on launch */ }
    return { ok: true, fileName: fileName }
  }

  // ---- 新建项目启动（独立 projects/<pid> 沙箱 + 空白 createEmptyProject + 清场零串台） ----
  async function startStudioProject(opts) {
    var o = opts || {}
    var curDraft = store.get().app.launchDraft || createLaunchDraft()
    var config = createLaunchDraft(Object.assign({}, curDraft, pickDraftConfig(o)))
    if (!hasContent(config.rawInput)) {
      return { ok: false, error: '先写点灵感或导入一份文档吧' }
    }
    var wsObj = resolveWorkspaceById(config.workspaceId || store.get().workspaces.selectedId)
    if (!wsObj) return { ok: false, error: '请先在左侧打开一个文件夹' }
    var wsRoot = workspacePathOf(wsObj)

    // 先彻底清场旧项目的 watch / session / blob / liveTimeline / taskTree
    teardownLiveRuntime()

    var pid = generateProjectId()
    var projectRelDir = 'projects/' + pid
    var projectDir = joinProjectPath(wsRoot, projectRelDir)
    var initialStep = config.entryMode === 'script' ? 'script' : (config.advanceMode === 'direct' ? 'stage' : 'outline')
    var initialMaxStep = config.advanceMode === 'direct' ? 'stage' : (config.entryMode === 'script' ? 'script' : 'outline')

    var initialTitle = deriveDistinctTitleFromInput(config.rawInput, config.importedFileName, '未命名灵感短片')
    var effectiveLaunchModel = resolveEffectiveLaunchModel(config, store.get().modelCatalog)
    var resolvedProjModel = (effectiveLaunchModel && effectiveLaunchModel.provider && effectiveLaunchModel.model)
      ? normalizeModelSelection({
          provider: effectiveLaunchModel.provider,
          model: effectiveLaunchModel.model,
          reasoningEffort: effectiveLaunchModel.reasoningEffort || '',
          modelName: effectiveLaunchModel.modelName || effectiveLaunchModel.model,
          providerName: effectiveLaunchModel.providerName || effectiveLaunchModel.provider,
        })
      : normalizeModelSelection(config.modelSelection)

    var resolvedStyleSnapshot = config.styleId === 'custom_dna'
      ? normalizeStyleSnapshot(config.styleSnapshot, 'custom_dna')
      : (normalizeStyleSnapshot(config.styleSnapshot, config.styleId) || normalizeStyleSnapshot(styleCardById(config.styleId), config.styleId))

    var targetSec = durationFeelById(config.durationFeel).seconds
    var nextRisks = normalizeRisks(config.risks)
    if (config.durationFeel !== 'natural' && targetSec > 0 && config.sampleRef && Number(config.sampleRef.minSeconds) > targetSec) {
      if (nextRisks.indexOf('dense_beats') < 0) nextRisks.push('dense_beats')
    }

    var newProj = Object.assign(createEmptyProject(pid), pickDraftConfig(config), {
      id: pid,
      title: initialTitle,
      started: true,
      workspaceId: wsObj.workspaceId,
      workspacePath: wsRoot,
      projectRelDir: projectRelDir,
      projectDir: projectDir,
      legacyRootBound: false,
      needsSessionRecovery: false,
      sessionId: '',
      styleSnapshot: resolvedStyleSnapshot,
      modelSelection: resolvedProjModel,
      fieldSources: normalizeFieldSources(config.fieldSources),
      sampleRef: normalizeSampleRef(config.sampleRef),
      risks: nextRisks,
      feasibilityNote: safeText(config.feasibilityNote, '').trim(),
      activeStep: initialStep,
      maxUnlockedStep: initialMaxStep,
      status: 'running',
      statusError: '',
      outline: null,
      script: null,
      stageReady: false,
      stageMtime: 0,
      entryUrl: '',
      frames: [],
      contactSheetRel: '',
      verifyReport: null,
      finalVideo: null,
      versions: [],
      exportJob: null,
      updatedAt: Date.now(),
    })

    // 将新项目插入列表头部并清空启动草稿输入（保留用户亲自选过的偏好设置）
    patchApp(function (app) {
      var prevFs = normalizeFieldSources(config.fieldSources)
      var nextDraftFs = {
        rawInput: 'default',
        style: prevFs.style === 'user' ? 'user' : 'default',
        aspectRatio: prevFs.aspectRatio === 'user' ? 'user' : 'default',
        durationFeel: prevFs.durationFeel === 'user' ? 'user' : 'default',
      }
      var keptVibe = (prevFs.style === 'user' && config.sampleRef && config.sampleRef.vibeId)
        ? normalizeSampleRef({ vibeId: config.sampleRef.vibeId, vibeSource: config.sampleRef.vibeSource || '' })
        : null
      var cleanDraft = createLaunchDraft({
        styleId: config.styleId,
        styleSnapshot: config.styleSnapshot,
        customTone: config.customTone,
        customColor: config.customColor,
        aspectRatio: config.aspectRatio,
        durationFeel: config.durationFeel,
        advanceMode: config.advanceMode,
        fps: config.fps,
        soundEnabled: config.soundEnabled,
        ragEnabled: config.ragEnabled,
        modelSelection: config.modelSelection,
        workspaceId: wsObj.workspaceId,
        fieldSources: nextDraftFs,
        sampleRef: keptVibe,
        risks: [],
        feasibilityNote: '',
      })
      return Object.assign({}, app, {
        activeProjectId: pid,
        launchDraft: cleanDraft,
        projects: [newProj].concat(app.projects),
      })
    }, true)
    store.set(function (s) {
      return Object.assign({}, s, {
        viewMode: 'studio',
        liveTimeline: projectLiveStudioTimeline(null, newProj),
        taskTree: summarizeTimelineProjection(null),
      })
    })

    // Bootstrap isolated project directory <wsRoot>/projects/<pid>
    try {
      var boot = await hostPostJson('/project/bootstrap', {
        workspace: wsRoot,
        projectRelDir: projectRelDir,
        projectId: pid,
        title: newProj.title,
        entryMode: newProj.entryMode,
        advanceMode: newProj.advanceMode,
        rawInput: newProj.rawInput,
        importedFileName: newProj.importedFileName,
        aspectRatio: newProj.aspectRatio,
        fps: newProj.fps,
        durationMode: newProj.durationFeel === 'natural' ? 'natural' : 'fixed',
        targetDuration: durationFeelById(newProj.durationFeel).seconds,
        styleId: newProj.styleId,
        styleSnapshot: newProj.styleSnapshot,
        soundEnabled: newProj.soundEnabled,
        ragEnabled: newProj.ragEnabled,
        modelSelection: newProj.modelSelection,
        fieldSources: newProj.fieldSources,
        sampleRef: newProj.sampleRef,
        risks: newProj.risks,
        feasibilityNote: newProj.feasibilityNote,
      })
      if (boot && boot.projectDir) {
        projectDir = boot.projectDir
        patchProjectById(pid, function (p) { return Object.assign({}, p, { projectDir: projectDir }) }, false)
      }
      if (boot && boot.state) applyHostProjectState(pid, boot.state)
    } catch (e) { /* continue offline gracefully */ }

    startWorkspaceWatch(pid, projectDir)
    if (newProj.ragEnabled) fetchPackState().catch(function () {})

    var promptKind = 'outline'

    if (newProj.advanceMode === 'direct') {
      promptKind = 'direct'
    } else if (newProj.entryMode === 'outline') {
      try {
        var parsedOut = await hostPostJson('/story/parse-import', {
          workspace: wsRoot,
          projectRelDir: projectRelDir,
          text: newProj.rawInput,
          fileName: newProj.importedFileName,
          targetKind: 'outline',
          styleId: newProj.styleId,
          styleSnapshot: newProj.styleSnapshot,
          save: true,
        })
        if (parsedOut && parsedOut.ok && parsedOut.data) {
          patchProjectById(pid, function (p) {
            return Object.assign({}, p, {
              title: parsedOut.data.title || p.title,
              outline: parsedOut.data,
              activeStep: 'outline',
              status: 'ready',
            })
          }, true)
          return { ok: true, mode: 'outline_imported', outline: parsedOut.data }
        }
      } catch (e) { /* fall through to AI ideation */ }
    } else if (newProj.entryMode === 'script') {
      try {
        var parsedSc = await hostPostJson('/story/parse-import', {
          workspace: wsRoot,
          projectRelDir: projectRelDir,
          text: newProj.rawInput,
          fileName: newProj.importedFileName,
          targetKind: 'script',
          styleId: newProj.styleId,
          styleSnapshot: newProj.styleSnapshot,
          save: true,
        })
        if (parsedSc && parsedSc.ok && parsedSc.data) {
          patchProjectById(pid, function (p) {
            return Object.assign({}, p, {
              title: parsedSc.data.title || p.title,
              script: parsedSc.data,
              activeStep: 'script',
              maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
              status: 'ready',
            })
          }, true)
          return { ok: true, mode: 'script_imported', script: parsedSc.data }
        }
      } catch (e) { /* fall through to AI generation */ }
    }

    var latest = projectById(store.get().app, pid) || newProj
    var promptText = composeStagePrompt(promptKind, latest, {
      modelInfo: latest.modelSelection || null,
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(latest, promptText)
  }

  // ---- 三步互动推进 & 卡片双向原子保存 ----
  async function saveStoryKind(kind, data) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return null
    var meta = ensureSyncMeta(proj.id)
    if (kind === 'outline') meta.outlineSource = 'user'
    if (kind === 'script') meta.scriptSource = 'user'
    if (data && data.title && data.title !== '未命名灵感短片') meta.titleSource = 'user'
    var normalizedData = kind === 'outline'
      ? (sanitizeOutlineObj(data, proj.styleId) || data)
      : ((kind === 'script' && data) ? sanitizeScriptObj(data, proj.styleId, proj) : data)
    patchProjectById(proj.id, function (p) {
      var patch = {}
      patch[kind] = normalizedData
      if (normalizedData && normalizedData.title) patch.title = normalizedData.title
      if (kind === 'script') patch.maxUnlockedStep = highestStep(p.maxUnlockedStep, 'script')
      return Object.assign({}, p, patch)
    }, true)
    var targetDir = resolveProjectDir(proj)
    if (!hasContent(targetDir)) return { ok: true, data: normalizedData }
    try {
      var res = await hostPostJson('/story/save', {
        workspace: targetDir,
        kind: kind,
        data: normalizedData,
        styleId: proj.styleId,
        styleSnapshot: proj.styleSnapshot,
      })
      if (res && res.state) applyHostProjectState(proj.id, res.state)
      return res
    } catch (e) {
      return { ok: false, error: describeErr(e) }
    }
  }

  async function advanceOutlineToScript(outlineOverride) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return { ok: false, error: '当前没有活动项目' }
    var finalOutline = outlineOverride || proj.outline
    if (finalOutline) await saveStoryKind('outline', finalOutline)
    patchProjectById(proj.id, function (p) {
      return Object.assign({}, p, {
        activeStep: 'script',
        maxUnlockedStep: highestStep(p.maxUnlockedStep, 'script'),
        outline: finalOutline,
      })
    }, true)
    var latest = projectById(store.get().app, proj.id) || proj
    var promptText = composeStagePrompt('script', latest, {
      outline: finalOutline,
      modelInfo: readSilentModelSelection(latest.sessionId),
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(latest, promptText)
  }

  async function rerollOutline(chapterIndex) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return { ok: false, error: '当前没有活动项目' }
    if (typeof chapterIndex === 'number' && proj.outline && Array.isArray(proj.outline.chapters) && proj.outline.chapters[chapterIndex]) {
      var ch = proj.outline.chapters[chapterIndex]
      await saveStoryKind('outline', proj.outline)
      var pVars = resolveProjectPathVars(proj)
      var msg = '请只为 `' + pVars.STAGE_DIR + '/OUTLINE.json` 中的第 ' + (chapterIndex + 1) + ' 章「' + ch.title + '」换一个更有画面感、更意想不到的新构思，保留其它章节不变，并直接调用 `write` 工具更新落盘 `' + pVars.STAGE_DIR + '/OUTLINE.json`（严禁通过 bash/python 绕行，严禁触碰其他项目目录）。'
      return await createAndSendPrompt(proj, msg)
    }
    var promptText = composeStagePrompt('outline', proj, {
      brief: proj.rawInput + '\n（请换一个与之前截然不同的创意角度与视觉主角重新构思！）',
      modelInfo: readSilentModelSelection(proj.sessionId),
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(proj, promptText)
  }

  async function switchOutlineAngle(angleItem) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return { ok: false, error: '当前没有活动项目' }
    var label = ''
    var angle = ''
    if (typeof angleItem === 'string') {
      angle = angleItem.trim()
    } else if (angleItem && typeof angleItem === 'object') {
      label = safeText(angleItem.label, '').trim()
      angle = safeText(angleItem.angle, '').trim()
    }
    var angleText = (label && angle) ? (label + '：' + angle) : (angle || label)
    if (!angleText) return { ok: false, error: '请先选择一个有效的叙事切口' }
    if (proj.outline) await saveStoryKind('outline', proj.outline)
    var pVars = resolveProjectPathVars(proj)
    var angleBrief = (proj.rawInput ? (proj.rawInput + '\n\n') : '')
      + '【切换叙事切口指令】\n'
      + '请以用户原需求为基础，**严格切换至以下新叙事切口**：「' + angleText + '」。\n'
      + '重新确立全片唯一 `corePoint`（朋友复述句）、唯一 `peakMoment`（仅 1 章 `isClimax: true` 名场面）与精炼章节（配角章节主动克制），'
      + '并直接调用 `write` 工具更新落盘 `' + pVars.STAGE_DIR + '/OUTLINE.json`（同时在 `altAngles` 中提供 2 个全新的备选切口；严禁通过 bash/python 绕行，严禁触碰其他项目目录）。'
    var promptText = composeStagePrompt('outline', proj, {
      brief: angleBrief,
      modelInfo: readSilentModelSelection(proj.sessionId),
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(proj, promptText)
  }

  async function advanceScriptToStage(scriptOverride) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return { ok: false, error: '当前没有活动项目' }
    var finalScript = scriptOverride || proj.script
    if (finalScript) await saveStoryKind('script', finalScript)
    if (hasContent(resolveProjectDir(proj)) && proj.stageReady) {
      createProjectSnapshot('开拍前脚本定稿').catch(function () {})
    }
    patchProjectById(proj.id, function (p) {
      return Object.assign({}, p, {
        activeStep: 'stage',
        maxUnlockedStep: 'stage',
        script: finalScript,
      })
    }, true)
    var latest = projectById(store.get().app, proj.id) || proj
    var promptText = composeStagePrompt('stage', latest, {
      script: finalScript,
      modelInfo: readSilentModelSelection(latest.sessionId),
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(latest, promptText)
  }

  async function submitPinpointRevision(payload) {
    var p = payload || {}
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj) return { ok: false, error: '当前没有活动项目' }
    var timeSec = Number(p.timeSec || 0)
    var actTitle = String(p.actTitle || '').trim()
    var note = String(p.note || '').trim()
    if (!note) return { ok: false, error: '先说说你想怎么改吧' }
    if (hasContent(resolveProjectDir(proj)) && proj.stageReady) {
      await createProjectSnapshot('定帧修改前 @ ' + timeSec.toFixed(1) + 's').catch(function () {})
    }
    var pVars = resolveProjectPathVars(proj)
    var ctxLines = [
      '- **目标时间码**：`' + timeSec.toFixed(1) + 's`' + (actTitle ? ('（' + actTitle + '）') : ''),
      '- **导演意见**：' + note,
    ]
    if (p.frameRel) {
      var framePath = pVars.PROJECT_REL_DIR !== '.' ? (pVars.PROJECT_REL_DIR + '/' + p.frameRel) : p.frameRel
      ctxLines.push('- **对应参考帧**：`' + framePath + '`')
    }
    var promptText = composeStagePrompt('pinpoint', proj, {
      timecode: timeSec,
      pinpointContext: ctxLines.join('\n'),
      modelInfo: readSilentModelSelection(proj.sessionId),
      packSnapshot: store.get().packSnapshot,
    })
    return await createAndSendPrompt(proj, promptText)
  }

  // ---- 时光机、快拍验证与 MP4 导出（全部走当前项目专属目录） ----
  async function createProjectSnapshot(note) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    var targetDir = resolveProjectDir(proj)
    if (!proj || !hasContent(targetDir)) return null
    var res = await hostPostJson('/project/snapshot', { workspace: targetDir, note: note || '手动快照' })
    if (res && res.state) applyHostProjectState(proj.id, res.state)
    return res
  }

  async function restoreProjectVersion(versionId) {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    var targetDir = resolveProjectDir(proj)
    if (!proj || !hasContent(targetDir)) return null
    var res = await hostPostJson('/project/restore', { workspace: targetDir, versionId: versionId })
    if (res && res.state) applyHostProjectState(proj.id, res.state)
    store.set(function (s) { return Object.assign({}, s, { notice: '已回到版本 ' + versionId }) })
    return res
  }

  async function triggerVerifyFrames() {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    var targetDir = resolveProjectDir(proj)
    if (!proj || !hasContent(targetDir)) return null
    var res = await hostPostJson('/project/verify', { workspace: targetDir, frames: 8, streamFrames: true })
    if (res && res.state) applyHostProjectState(proj.id, res.state)
    return res
  }

  async function startMp4Export(projectIdOverride) {
    var proj = projectIdOverride
      ? projectById(store.get().app, projectIdOverride)
      : projectById(store.get().app, store.get().app.activeProjectId)
    var targetDir = resolveProjectDir(proj)
    if (!proj || !hasContent(targetDir)) return { ok: false, error: '工作区不可用' }
    var res
    try {
      res = await hostPostJson('/project/export', { workspace: targetDir })
    } catch (err) {
      return { ok: false, error: describeErr(err) }
    }
    if (res && res.job) {
      patchProjectById(proj.id, function (p) { return Object.assign({}, p, { exportJob: res.job }) }, true)
    }
    if (!res || !res.job || res.job.status !== 'running') return res
    stopExportPolling()
    exportPollTimer = setInterval(async function () {
      if (disposed || store.get().app.activeProjectId !== proj.id) { stopExportPolling(); return }
      try {
        var st = await hostGetJson('/project/export-status?workspace=' + encodeURIComponent(targetDir))
        patchProjectById(proj.id, function (p) {
          return Object.assign({}, p, {
            exportJob: st.job || p.exportJob,
            finalVideo: st.finalVideo || p.finalVideo,
          })
        }, true)
        if (!st.job || st.job.status !== 'running') stopExportPolling()
      } catch (e) { stopExportPolling() }
    }, 900)
    unrefSafe(exportPollTimer)
    return res
  }

  async function ensureAutoMp4Output(projectId, latestState) {
    var pid = projectId || store.get().app.activeProjectId
    if (!pid || autoExportInFlight[pid]) return { ok: false, skipped: 'in_flight' }
    var proj = projectById(store.get().app, pid)
    if (!proj || proj.status === 'running') return { ok: false, skipped: 'running' }
    autoExportInFlight[pid] = true
    try {
      if (!latestState && hasContent(resolveProjectDir(proj))) {
        await refreshProjectState(pid)
      }
      proj = projectById(store.get().app, pid)
      if (!proj || !proj.stageReady) return { ok: false, skipped: 'not_ready' }
      if (proj.exportJob && proj.exportJob.status === 'running') return { ok: true, skipped: 'already_running' }
      var fv = proj.finalVideo
      var sm = Number(proj.stageMtime || 0)
      if (fv && Number(fv.bytes || 0) > 0 && (!sm || Number(fv.mtime || 0) >= sm - 1000)) {
        return { ok: true, skipped: 'already_fresh', finalVideo: fv }
      }
      return await startMp4Export(pid)
    } finally {
      delete autoExportInFlight[pid]
    }
  }

  async function downloadFinalVideo() {
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    var targetDir = resolveProjectDir(proj)
    if (!proj || !proj.finalVideo || !hasContent(targetDir)) return { ok: false, error: '暂无成片' }
    var rel = proj.finalVideo.rel || 'out/final.mp4'
    var q = '/artifact?workspace=' + encodeURIComponent(targetDir) + '&rel=' + encodeURIComponent(rel)
    var safeTitle = String(proj.title || 'code-animation').replace(/[\\/:*?"<>|]/g, '_').trim() || 'code-animation'
    try {
      var res = await hostFetch(q, { method: 'GET' })
      if (!res || !res.ok) throw new Error('下载成片失败')
      var blob = typeof res.blob === 'function' ? await res.blob() : null
      if (blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        var blobUrl = URL.createObjectURL(blob)
        var link = document.createElement('a')
        link.href = blobUrl
        link.download = safeTitle + '.mp4'
        if (typeof link.click === 'function') link.click()
        setTimeout(function () {
          try { URL.revokeObjectURL(blobUrl) } catch (e) { /* noop */ }
        }, 1000)
      }
      store.set(function (s) {
        return Object.assign({}, s, { notice: '正在下载成片；文件已保存在 ' + targetDir + '/out/final.mp4' })
      })
      return { ok: true, path: targetDir + '/out/final.mp4', url: HOST_API_BASE + q }
    } catch (err) {
      store.set(function (s) {
        return Object.assign({}, s, { notice: '成片读取失败：' + (describeErr(err) || '请确认 DSH 宿主已重启') })
      })
      return { ok: false, error: describeErr(err) }
    }
  }

  // ---- 多项目磁盘对账与会话真值自愈恢复 ----
  async function recoverProjectFromOwnSession(projectId) {
    if (!projectId || recoveringMap[projectId]) return { ok: false, skipped: true }
    var proj = projectById(store.get().app, projectId)
    if (!proj || !hasContent(proj.sessionId)) return { ok: false, skipped: true }
    var sessionsSvc = getService('sessions')
    if (!sessionsSvc || typeof sessionsSvc.retain !== 'function') return { ok: false, skipped: true }

    recoveringMap[projectId] = true
    var ref = null
    var ownedRef = false
    try {
      if (activeSessionRef && store.get().boundSessionId === proj.sessionId) {
        ref = activeSessionRef
      } else {
        ref = sessionsSvc.retain(proj.sessionId, { source: 'controllerOperation' })
        ownedRef = true
        if (ref && ref.ready && typeof ref.ready.then === 'function') await ref.ready
      }
      var evSrc = ref && ref.binding ? (ref.binding.eventSource || (ref.binding.session && ref.binding.session.eventSource)) : null
      var eventWindow = (evSrc && typeof evSrc.getSnapshot === 'function') ? evSrc.getSnapshot() : null
      if (!eventWindow) return { ok: false, recovered: false }

      var projected = projectLiveStudioTimeline(eventWindow, proj)
      var ext = projected && projected.extractedStory ? projected.extractedStory : null
      var recOutline = ext && ext.outline ? ext.outline : null
      var recScript = ext && ext.script ? ext.script : null
      var recStageHtml = ext && ext.stageHtml ? ext.stageHtml : ''
      var recTitle = (recScript && recScript.title && recScript.title !== '未命名灵感短片' ? recScript.title : '')
        || (recOutline && recOutline.title && recOutline.title !== '未命名灵感短片' ? recOutline.title : '')
        || deriveDistinctTitleFromInput(proj.rawInput, proj.importedFileName, proj.title || '未命名灵感短片')

      patchProjectById(proj.id, function (p) {
        var next = Object.assign({}, p, {
          title: recTitle || p.title,
          outline: recOutline || p.outline,
          script: recScript || p.script,
          needsSessionRecovery: false,
        })
        next.maxUnlockedStep = inferMaxUnlockedStep(next)
        if (!isStepUnlocked(next, next.activeStep)) {
          next.activeStep = isStepUnlocked(next, 'script') ? 'script' : 'outline'
        }
        return next
      }, true)

      var hasRecoveredAsset = Boolean(recOutline || recScript || recStageHtml)
      if (hasRecoveredAsset && fetchImpl) {
        var latest = projectById(store.get().app, proj.id) || proj
        var wsObj = resolveWorkspaceById(latest.workspaceId)
        var wsRoot = latest.workspacePath || (wsObj ? workspacePathOf(wsObj) : '')
        var relDir = hasContent(latest.projectRelDir) ? latest.projectRelDir : ('projects/' + latest.id)
        if (hasContent(wsRoot) && !latest.legacyRootBound) {
          try {
            var boot = await hostPostJson('/project/bootstrap', {
              workspace: wsRoot,
              projectRelDir: relDir,
              projectId: latest.id,
              sessionId: latest.sessionId,
              title: recTitle,
              entryMode: latest.entryMode,
              advanceMode: latest.advanceMode,
              rawInput: latest.rawInput,
              importedFileName: latest.importedFileName,
              styleId: latest.styleId,
              aspectRatio: latest.aspectRatio,
              fps: latest.fps,
              recoveredStageHtml: recStageHtml,
            })
            var isoDir = (boot && boot.projectDir) || joinProjectPath(wsRoot, relDir)
            if (recOutline) {
              await hostPostJson('/story/save', { workspace: isoDir, kind: 'outline', data: recOutline, styleId: latest.styleId, projectId: latest.id, sessionId: latest.sessionId })
            }
            if (recScript) {
              await hostPostJson('/story/save', { workspace: isoDir, kind: 'script', data: recScript, styleId: latest.styleId, projectId: latest.id, sessionId: latest.sessionId })
            }
            if (recStageHtml) {
              await refreshProjectState(latest.id)
            }
          } catch (e) { /* persist best-effort */ }
        }
      }
      return { ok: true, recovered: hasRecoveredAsset, title: recTitle }
    } catch (e) {
      return { ok: false, error: describeErr(e) }
    } finally {
      if (ownedRef && ref) safeRelease(ref)
      delete recoveringMap[projectId]
    }
  }

  async function reconcileWorkspaceProjects(wsIdOverride) {
    var curState = store.get()
    var wsId = wsIdOverride || (curState.app.launchDraft && curState.app.launchDraft.workspaceId) || curState.workspaces.selectedId
    var wsObj = resolveWorkspaceById(wsId)
    var wsRoot = wsObj ? workspacePathOf(wsObj) : ''
    var resolvedWsId = wsObj ? wsObj.workspaceId : (wsId || '')

    // 1) Immediate local arbitration so duplicate root bindings separate right away
    patchApp(function (app) {
      var arb = arbitrateProjectIsolation(app.projects, { workspacePath: wsRoot, workspaceId: resolvedWsId })
      return Object.assign({}, app, { projects: arb })
    }, true)

    // 2) Host /project/list reconciliation (when workspace path & host available)
    if (hasContent(wsRoot) && fetchImpl) {
      try {
        var listData = await hostGetJson('/project/list?workspace=' + encodeURIComponent(wsRoot))
        if (listData && listData.ok) {
          patchApp(function (app) {
            var dismissed = Array.isArray(app.dismissedProjectIds) ? app.dismissedProjectIds : []
            var list = arbitrateProjectIsolation(app.projects, {
              workspacePath: wsRoot,
              workspaceId: resolvedWsId,
              legacyRoot: listData.legacyRoot || null,
            })

            function mergeFromDisk(existing, item, isLegacy) {
              var diskTitle = (item.title && item.title !== '未命名灵感短片') ? item.title : ''
              var localTitle = (existing.title && existing.title !== '未命名灵感短片') ? existing.title : ''
              var bestTitle = diskTitle || localTitle || deriveDistinctTitleFromInput(existing.rawInput || item.rawInput, existing.importedFileName || item.importedFileName, '未命名灵感短片')
              var merged = Object.assign({}, existing, {
                workspaceId: existing.workspaceId || resolvedWsId,
                workspacePath: wsRoot,
                projectRelDir: isLegacy ? '' : (item.projectRelDir || existing.projectRelDir || ('projects/' + existing.id)),
                projectDir: item.projectDir || existing.projectDir,
                legacyRootBound: isLegacy,
                sessionId: existing.sessionId || item.sessionId || '',
                rawInput: existing.rawInput || item.rawInput || '',
                importedFileName: existing.importedFileName || item.importedFileName || '',
                title: bestTitle,
                styleId: existing.styleId || item.styleId || 'apple_spatial',
                styleSnapshot: existing.styleSnapshot || normalizeStyleSnapshot(item.styleSnapshot, item.styleId || existing.styleId) || null,
                modelSelection: existing.modelSelection || normalizeModelSelection(item.modelSelection) || null,
                outline: item.outline || existing.outline,
                script: item.script || existing.script,
                stageReady: Boolean(item.stageReady) || existing.stageReady,
                stageMtime: Math.max(Number(item.stageMtime || 0), Number(existing.stageMtime || 0)),
                entryUrl: item.entryUrl || existing.entryUrl,
                frames: (Array.isArray(item.frames) && item.frames.length > 0) ? item.frames : existing.frames,
                finalVideo: item.finalVideo || existing.finalVideo,
                updatedAt: Math.max(Number(item.updatedAt || 0), Number(existing.updatedAt || 0)),
              })
              if (item.outline || item.script) merged.needsSessionRecovery = false
              merged.maxUnlockedStep = inferMaxUnlockedStep(merged)
              if (!isStepUnlocked(merged, merged.activeStep)) {
                merged.activeStep = isStepUnlocked(merged, 'script') ? 'script' : 'outline'
              }
              return merged
            }

            var diskProjects = Array.isArray(listData.projects) ? listData.projects : []
            for (var i = 0; i < diskProjects.length; i += 1) {
              var dp = diskProjects[i]
              if (!dp || typeof dp !== 'object') continue
              var dpKey = normalizePathKey(dp.projectDir)
              var matchIdx = -1
              for (var j = 0; j < list.length; j += 1) {
                var lp = list[j]
                if ((dp.projectId && lp.id === dp.projectId)
                  || (dpKey && normalizePathKey(projectDirOf(lp)) === dpKey)
                  || (hasContent(dp.sessionId) && lp.sessionId === dp.sessionId)) {
                  matchIdx = j
                  break
                }
              }
              if (matchIdx >= 0) {
                list[matchIdx] = mergeFromDisk(list[matchIdx], dp, false)
              } else if (!dp.projectId || dismissed.indexOf(dp.projectId) < 0) {
                var newId = dp.projectId || generateProjectId()
                var fresh = createEmptyProject(newId)
                fresh.started = true
                fresh.status = 'ready'
                fresh.activeStep = dp.stageReady ? 'stage' : (dp.script ? 'script' : 'outline')
                list.push(mergeFromDisk(fresh, dp, false))
              }
            }

            if (listData.legacyRoot) {
              var leg = listData.legacyRoot
              var legIdx = -1
              for (var k = 0; k < list.length; k += 1) {
                if (list[k].legacyRootBound === true && normalizePathKey(list[k].workspacePath) === normalizePathKey(wsRoot)) {
                  legIdx = k
                  break
                }
              }
              if (legIdx >= 0) {
                list[legIdx] = mergeFromDisk(list[legIdx], leg, true)
              } else {
                var legId = leg.projectId || ('legacy-' + resolvedWsId)
                var legDismissKey = 'legacy-root:' + normalizePathKey(wsRoot)
                if (dismissed.indexOf(legDismissKey) < 0 && dismissed.indexOf(legId) < 0) {
                  var legProj = createEmptyProject(legId)
                  legProj.started = true
                  legProj.status = 'ready'
                  legProj.activeStep = leg.stageReady ? 'stage' : (leg.script ? 'script' : 'outline')
                  list.push(mergeFromDisk(legProj, leg, true))
                }
              }
            }

            // Final deduplication by id and normalized projectDir
            var finalSeenId = {}
            var finalSeenDir = {}
            var deduped = []
            for (var d = 0; d < list.length; d += 1) {
              var item = list[d]
              if (finalSeenId[item.id]) continue
              var dk = normalizePathKey(projectDirOf(item))
              if (dk && finalSeenDir[dk]) continue
              finalSeenId[item.id] = true
              if (dk) finalSeenDir[dk] = true
              deduped.push(item)
            }
            var nextActiveId = deduped.some(function (p) { return p.id === app.activeProjectId })
              ? app.activeProjectId
              : (deduped.length > 0 ? deduped[0].id : '')
            return Object.assign({}, app, { projects: deduped, activeProjectId: nextActiveId })
          }, true)
        }
      } catch (e) { /* offline — keep local arbitration */ }
    }

    // 3) Silent self-healing recovery from each project's own bound session
    var toRecover = store.get().app.projects.filter(function (p) {
      return p && p.started && hasContent(p.sessionId)
        && (p.needsSessionRecovery === true || (!p.outline && !p.script && p.status !== 'running'))
    })
    for (var r = 0; r < toRecover.length; r += 1) {
      await recoverProjectFromOwnSession(toRecover[r].id)
    }
    return store.get().app.projects
  }

  // ---- 视图导航（含步骤渐进门禁硬拦截 + 切换项目彻底清场） ----
  function setActiveStep(step) {
    if (FLOW_STEPS.indexOf(step) < 0) return false
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    if (!proj || !isStepUnlocked(proj, step)) return false
    patchProjectById(proj.id, function (p) { return Object.assign({}, p, { activeStep: step }) }, true)
    var targetDir = resolveProjectDir(proj)
    if (hasContent(targetDir)) {
      refreshProjectState(proj.id)
    }
    return true
  }

  function openLauncher() {
    abortInFlightSparks()
    abortInFlightVibeStyles()
    lastAppliedSparkPrompt = ''
    teardownLiveRuntime()
    patchLaunchDraft(function (d) {
      var fs = normalizeFieldSources(d.fieldSources)
      fs.rawInput = 'default'
      var nextSampleRef = (fs.style === 'user' && d.sampleRef && d.sampleRef.vibeId)
        ? normalizeSampleRef({ vibeId: d.sampleRef.vibeId, vibeSource: d.sampleRef.vibeSource || '' })
        : null
      return Object.assign({}, d, {
        rawInput: '',
        importedFileName: '',
        fieldSources: fs,
        sampleRef: nextSampleRef,
        risks: [],
        feasibilityNote: '',
      })
    }, true)
    store.set(function (s) {
      var prevSparks = s.sparks || emptySparkState()
      return Object.assign({}, s, {
        viewMode: 'launch',
        sparks: Object.assign({}, prevSparks, { loading: false, activeSparkId: '' }),
      })
    })
    reconcileWorkspaceProjects().catch(function () {})
  }

  function resumeStudio(projectId) {
    var app = store.get().app
    var target = projectId ? projectById(app, projectId) : projectById(app, app.activeProjectId)
    if (!target) return false
    teardownLiveRuntime()
    patchApp(function (curApp) { return Object.assign({}, curApp, { activeProjectId: target.id }) }, true)
    store.set(function (s) {
      return Object.assign({}, s, {
        viewMode: 'studio',
        liveTimeline: projectLiveStudioTimeline(null, target),
        taskTree: summarizeTimelineProjection(null),
      })
    })
    var targetDir = resolveProjectDir(target)
    if (hasContent(targetDir)) {
      refreshProjectState(target.id)
      startWorkspaceWatch(target.id, targetDir)
    }
    if (hasContent(target.sessionId)) bindSession(target.sessionId)
    if (target.status === 'running') startRunningPoll(target.id)
    return true
  }

  function deleteProject(projectId) {
    if (!projectId) return false
    var curApp = store.get().app
    var exists = projectById(curApp, projectId)
    if (!exists) return false
    var wasActive = curApp.activeProjectId === projectId
    var remaining = curApp.projects.filter(function (p) { return p.id !== projectId })
    delete storySyncMeta[projectId]

    if (wasActive) teardownLiveRuntime()

    var nextActiveId = wasActive
      ? (remaining.length > 0 ? remaining[0].id : '')
      : curApp.activeProjectId

    patchApp(function (app) {
      var prevDismissed = Array.isArray(app.dismissedProjectIds) ? app.dismissedProjectIds.slice() : []
      if (prevDismissed.indexOf(projectId) < 0) prevDismissed.push(projectId)
      if (exists.legacyRootBound && hasContent(exists.workspacePath)) {
        var legKey = 'legacy-root:' + normalizePathKey(exists.workspacePath)
        if (prevDismissed.indexOf(legKey) < 0) prevDismissed.push(legKey)
      }
      return Object.assign({}, app, {
        activeProjectId: nextActiveId,
        dismissedProjectIds: prevDismissed,
        projects: remaining,
      })
    }, true)

    if (wasActive) {
      if (nextActiveId && store.get().viewMode === 'studio') {
        resumeStudio(nextActiveId)
      } else if (!nextActiveId) {
        store.set(function (s) { return Object.assign({}, s, { viewMode: 'launch' }) })
      }
    }
    return true
  }

  function setRightView(view) {
    var next = view === 'trajectory' ? 'trajectory' : 'chat'
    store.set(function (s) { return Object.assign({}, s, { rightView: next }) })
  }

  function toggleRightCollapsed() {
    store.set(function (s) { return Object.assign({}, s, { rightCollapsed: !s.rightCollapsed }) })
  }

  function setRightCollapsed(collapsed) {
    store.set(function (s) { return Object.assign({}, s, { rightCollapsed: Boolean(collapsed) }) })
  }

  function canOpenNativeTimeline() {
    var sr = getService('sidebarRight')
    return Boolean(sr && (typeof sr.openTabIn === 'function' || typeof sr.openTab === 'function'))
  }

  function openNativeTimelineSidebar() {
    var sr = getService('sidebarRight')
    if (!sr) return false
    var proj = projectById(store.get().app, store.get().app.activeProjectId)
    var sid = proj ? proj.sessionId : ''
    try {
      if (hasContent(sid) && typeof sr.openTabIn === 'function') {
        sr.openTabIn(sid, 'timeline')
        return true
      }
      if (typeof sr.openTab === 'function') {
        sr.openTab('timeline')
        return true
      }
    } catch (e) { /* noop */ }
    return false
  }

  function setRightWidth(w) {
    var clamped = Math.max(260, Math.min(580, Math.round(Number(w) || 360)))
    store.set(function (s) { return Object.assign({}, s, { rightWidth: clamped }) })
  }

  function toggleCodeExpanded() {
    store.set(function (s) { return Object.assign({}, s, { codeExpanded: !s.codeExpanded }) })
  }

  function clearNotice() {
    store.set(function (s) { return Object.assign({}, s, { notice: '' }) })
  }

  function activate() {
    try { refreshWorkspaces() } catch (e) { log('activate refreshWorkspaces failed', e) }
    try { subscribeModelCatalogUpdates() } catch (e) { log('activate subscribeModelCatalogUpdates failed', e) }
    try { refreshModelCatalog().catch(function () {}) } catch (e) { log('activate refreshModelCatalog failed', e) }
    try { reconcileWorkspaceProjects().catch(function () {}) } catch (e) { log('activate reconcileWorkspaceProjects failed', e) }
    try { syncFavoriteStylesWithHost().catch(function () {}) } catch (e) { log('activate syncFavoriteStylesWithHost failed', e) }
    try {
      var proj = projectById(store.get().app, store.get().app.activeProjectId)
      if (store.get().viewMode === 'studio' && proj && proj.started) {
        var targetDir = resolveProjectDir(proj)
        if (hasContent(targetDir)) {
          refreshProjectState(proj.id)
          startWorkspaceWatch(proj.id, targetDir)
        }
        if (hasContent(proj.sessionId)) bindSession(proj.sessionId)
        if (proj.status === 'running') startRunningPoll(proj.id)
      }
    } catch (e) { log('activate studio resume failed', e) }
  }

  function dispose() {
    disposed = true
    abortInFlightSparks()
    abortInFlightVibeStyles()
    teardownLiveRuntime()
    if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null }
    if (typeof unsubList === 'function') { try { unsubList() } catch (e) { /* noop */ } unsubList = null }
    for (var i = 0; i < unsubCatalogEvents.length; i += 1) {
      try { unsubCatalogEvents[i]() } catch (e) { /* noop */ }
    }
    unsubCatalogEvents = []
    remoteEventsSubscribed = false
    hostResetSubscribed = false
    serviceWatcherSubscribed = false
    if (typeof unsubNativeCatalogStore === 'function') { try { unsubNativeCatalogStore() } catch (e) { /* noop */ } unsubNativeCatalogStore = null }
    if (typeof unsubServiceReady === 'function') { try { unsubServiceReady() } catch (e) { /* noop */ } unsubServiceReady = null }
    if (typeof unsubHostReset === 'function') { try { unsubHostReset() } catch (e) { /* noop */ } unsubHostReset = null }
    try { draftStore.saveAppState(store.get().app) } catch (e) { /* noop */ }
  }

  return {
    store: store,
    getState: function () { return store.get() },
    subscribe: function (fn) { return store.subscribe(fn) },
    activate: activate,
    dispose: dispose,
    refreshWorkspaces: refreshWorkspaces,
    refreshModelCatalog: refreshModelCatalog,
    setDraftModelSelection: setDraftModelSelection,
    applyModelSelectionToSession: applyModelSelectionToSession,
    setDraftField: setDraftField,
    rollIdeaBlindbox: rollIdeaBlindbox,
    rollIdeaSparks: rollIdeaSparks,
    applySparkToDraft: applySparkToDraft,
    setSparkCategory: setSparkCategory,
    closeSparkTray: closeSparkTray,
    selectDraftStyle: selectDraftStyle,
    rollVibeStyles: rollVibeStyles,
    setVibeCategory: setVibeCategory,
    resetClassicStyles: resetClassicStyles,
    syncFavoriteStylesWithHost: syncFavoriteStylesWithHost,
    toggleFavoriteStyle: toggleFavoriteStyle,
    saveCustomDnaAsFavorite: saveCustomDnaAsFavorite,
    applyFavoriteStyle: applyFavoriteStyle,
    renameFavoriteStyle: renameFavoriteStyle,
    removeFavoriteStyle: removeFavoriteStyle,
    toggleFavoriteVaultExpanded: toggleFavoriteVaultExpanded,
    setEditingFavoriteId: setEditingFavoriteId,
    importDocumentText: importDocumentText,
    startStudioProject: startStudioProject,
    saveStoryKind: saveStoryKind,
    advanceOutlineToScript: advanceOutlineToScript,
    rerollOutline: rerollOutline,
    switchOutlineAngle: switchOutlineAngle,
    advanceScriptToStage: advanceScriptToStage,
    submitPinpointRevision: submitPinpointRevision,
    createProjectSnapshot: createProjectSnapshot,
    restoreProjectVersion: restoreProjectVersion,
    triggerVerifyFrames: triggerVerifyFrames,
    startMp4Export: startMp4Export,
    ensureAutoMp4Output: ensureAutoMp4Output,
    downloadFinalVideo: downloadFinalVideo,
    openFinalVideoArtifact: downloadFinalVideo,
    reconcileWorkspaceProjects: reconcileWorkspaceProjects,
    recoverProjectFromOwnSession: recoverProjectFromOwnSession,
    refreshProjectState: refreshProjectState,
    setActiveStep: setActiveStep,
    openLauncher: openLauncher,
    resumeStudio: resumeStudio,
    deleteProject: deleteProject,
    teardownLiveRuntime: teardownLiveRuntime,
    setRightView: setRightView,
    toggleRightCollapsed: toggleRightCollapsed,
    setRightCollapsed: setRightCollapsed,
    canOpenNativeTimeline: canOpenNativeTimeline,
    openNativeTimelineSidebar: openNativeTimelineSidebar,
    setRightWidth: setRightWidth,
    toggleCodeExpanded: toggleCodeExpanded,
    clearNotice: clearNotice,
    fetchPackState: fetchPackState,
    importPackHost: importPackHost,
    rollbackPackHost: rollbackPackHost,
    runSelfTestHost: runSelfTestHost,
    applyWatchEvent: applyWatchEvent,
    syncLiveTimeline: syncLiveTimeline,
  }
}
