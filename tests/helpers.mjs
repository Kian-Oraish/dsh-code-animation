// ============================================================================
// tests/helpers.mjs · v2.0 灵感片场测试工具箱
// ============================================================================
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const CLIENT_FILE = fileURLToPath(new URL('../lib/client.js', import.meta.url))
export const PLUGIN_ROOT = fileURLToPath(new URL('..', import.meta.url))

export function makeReactStub() {
  function Component(props) {
    this.props = props
    this.state = {}
  }
  Component.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state) : patch)
  }
  return {
    Component,
    createElement: (...args) => ({ type: args[0], props: args[1] || {}, children: args.slice(2) }),
    useState: (value) => [typeof value === 'function' ? value() : value, () => {}],
    useEffect: () => {},
    useRef: (value) => ({ current: value }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    Fragment: 'Fragment',
  }
}

export async function loadClientBundle(options = {}) {
  const reactEnabled = options.react !== false
  const reactStub = options.reactStub !== undefined ? options.reactStub : makeReactStub()
  const definitions = []
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window')
  const previousWindow = globalThis.window
  globalThis.window = {
    __ModuleLoader__: {
      load(definition) { definitions.push(definition) },
    },
  }
  try {
    const targetFile = options.filePath || CLIENT_FILE
    const url = pathToFileURL(targetFile).href + '?case=' + Date.now() + '-' + Math.random().toString(16).slice(2)
    await import(url)
    assert.equal(definitions.length, 1, 'window.__ModuleLoader__.load 必须被调用且只调用一次')
    const definition = definitions[0]
    const requireStub = (name) => {
      if (name === 'react' && reactEnabled) return reactStub
      throw new Error('client bundle 请求了未预期的模块: ' + name)
    }
    const moduleExports = definition.factory(requireStub)
    assert.ok(moduleExports && typeof moduleExports === 'object')
    return { definition, module: moduleExports, tests: moduleExports.__tests__ }
  } finally {
    if (hadWindow) globalThis.window = previousWindow
    else delete globalThis.window
  }
}

export function makeMapStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    map,
    getItem(k) { return map.has(k) ? map.get(k) : null },
    setItem(k, v) { map.set(k, String(v)) },
    removeItem(k) { map.delete(k) },
  }
}

export function makeWorkspaceService(items = []) {
  return { list: { getSnapshot: () => ({ phase: 'ready', items }) } }
}

export function makeSessionService(options = {}) {
  const calls = options.calls || []
  let seq = 0
  const states = new Map()
  const listeners = new Map()
  const evData = new Map()
  const evListeners = new Map()
  const timelineSnaps = new Map()
  const timelineListeners = new Map()
  const modelSnaps = new Map()
  const modelListeners = new Map()

  function ensureEv(sid) {
    if (!evData.has(sid)) evData.set(sid, { seq: 0, revision: 0, entries: [] })
    return evData.get(sid)
  }

  function makeTimelineFace(sid) {
    return {
      getSnapshot() {
        return timelineSnaps.has(sid) ? timelineSnaps.get(sid) : (options.initialTimeline || null)
      },
      subscribe(fn) {
        if (!timelineListeners.has(sid)) timelineListeners.set(sid, new Set())
        timelineListeners.get(sid).add(fn)
        return () => timelineListeners.get(sid)?.delete(fn)
      },
    }
  }

  function makeModelFace(sid) {
    return {
      getSnapshot() {
        return modelSnaps.has(sid) ? modelSnaps.get(sid) : (options.modelSelection || null)
      },
      subscribe(fn) {
        if (!modelListeners.has(sid)) modelListeners.set(sid, new Set())
        modelListeners.get(sid).add(fn)
        return () => modelListeners.get(sid)?.delete(fn)
      },
    }
  }

  function ensureState(sid) {
    if (!states.has(sid)) {
      states.set(sid, { sessionId: sid, running: false, lastAgentError: null, promptError: null, projections: null })
    }
    ensureEv(sid)
    return states.get(sid)
  }

  function makeEventSource(sid) {
    return {
      getSnapshot() {
        const d = ensureEv(sid)
        return { entries: d.entries.slice(), revision: d.revision }
      },
      subscribe(fn) {
        if (!evListeners.has(sid)) evListeners.set(sid, new Set())
        evListeners.get(sid).add(fn)
        return () => evListeners.get(sid)?.delete(fn)
      },
    }
  }

  const sessions = {
    async create(payload) {
      calls.push(['create', payload])
      seq += 1
      const sid = 'sess-' + seq
      ensureState(sid)
      return sid
    },
    retain(sid) {
      calls.push(['retain', sid])
      ensureState(sid)
      const eventSource = makeEventSource(sid)
      const modelSnap = options.modelSelection || null
      const binding = {
        eventSource,
        session: {
          eventSource,
          getSnapshot: () => ensureState(sid),
          subscribe(fn) {
            if (!listeners.has(sid)) listeners.set(sid, new Set())
            listeners.get(sid).add(fn)
            return () => listeners.get(sid)?.delete(fn)
          },
          prompt(parts, mode) {
            calls.push(['prompt', sid, parts, mode])
            return Promise.resolve({ ok: true })
          },
          projections: {
            faceOf: (k) => {
              if (k === 'modelSelection' && (modelSnap || modelSnaps.has(sid) || options.subscribeModelProjection)) {
                return makeModelFace(sid)
              }
              if (k === 'timeline') return makeTimelineFace(sid)
              return null
            },
          },
        },
      }
      return {
        sessionId: sid,
        binding,
        ready: Promise.resolve(binding),
        release() { calls.push(['release', sid]) },
      }
    },
  }

  function emitRunning(sid, running) {
    const cur = ensureState(sid)
    states.set(sid, { ...cur, running })
    for (const fn of [...(listeners.get(sid) || [])]) fn()
  }

  function emitEntry(sid, entry) {
    const d = ensureEv(sid)
    d.revision += 1
    d.entries.push(entry)
    for (const fn of [...(evListeners.get(sid) || [])]) fn()
  }

  function emitTimeline(sid, snapshot) {
    timelineSnaps.set(sid, snapshot)
    for (const fn of [...(timelineListeners.get(sid) || [])]) fn()
  }

  function emitModelSelection(sid, snapshot) {
    modelSnaps.set(sid, snapshot)
    for (const fn of [...(modelListeners.get(sid) || [])]) fn()
  }

  return { sessions, calls, emitRunning, emitEntry, emitTimeline, emitModelSelection }
}

export function makeControllerWith(tests, options = {}) {
  const calls = []
  const workspaces = options.workspaces || makeWorkspaceService([
    { workspaceId: 'ws1', title: '测试片场', path: options.workspacePath || '/tmp/ws1' },
  ])
  const sh = makeSessionService({
    calls,
    modelSelection: options.modelSelection,
    initialTimeline: options.initialTimeline,
    subscribeModelProjection: options.subscribeModelProjection,
  })
  const storage = options.storage || makeMapStorage()
  const sidebarRight = options.sidebarRight !== undefined
    ? options.sidebarRight
    : {
      openTabIn(sid, kind) {
        calls.push(['sidebarRight.openTabIn', sid, kind])
      },
    }
  const controller = tests.createController({
    get(name) {
      if (name === 'sessions') return sh.sessions
      if (name === 'workspaces') return workspaces
      if (name === 'sidebarRight') return sidebarRight
      if (name === 'remote') return options.remote
      if (name === 'remote.models') return options.remoteModels
      if (name === 'remote.session') return options.remoteSession
      if (name === 'locale') return options.locale
      if (name === 'modelDirectories') {
        if (options.modelDirectories !== undefined) return options.modelDirectories
        if (options.modelSelection) {
          return { directoryFor: () => ({ getSnapshot: () => ({ current: options.modelSelection }) }) }
        }
        return undefined
      }
      return undefined
    },
    storage,
    fetch: options.fetch,
    t: options.t || tests.defaultTranslate,
    onHostReset: options.onHostReset,
    onServiceReady: options.onServiceReady,
  })
  return {
    controller,
    calls,
    emitRunning: sh.emitRunning,
    emitEntry: sh.emitEntry,
    emitTimeline: sh.emitTimeline,
    emitModelSelection: sh.emitModelSelection,
    storage,
  }
}

export function makeFakeHostCtx(rejectionCode = undefined) {
  return {
    get(name) {
      if (name === 'connection') return { requestRejection: () => rejectionCode }
      return undefined
    },
  }
}

export function invokeRoute(route, { method = 'GET', url = route.path, headers = {}, body = null, peer = undefined } = {}) {
  return new Promise((resolveDone) => {
    const req = new EventEmitter()
    req.method = method
    req.url = url
    req.headers = { ...headers }

    const resHeaders = {}
    const resChunks = []
    const res = {
      statusCode: 200,
      setHeader(k, v) { resHeaders[String(k).toLowerCase()] = v },
      end(chunk) {
        if (chunk !== undefined && chunk !== null) {
          resChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'))
        }
        const buf = Buffer.concat(resChunks)
        const text = buf.toString('utf8')
        let json = null
        try { json = JSON.parse(text) } catch { /* non-json */ }
        resolveDone({ status: res.statusCode, headers: resHeaders, buf, text, json })
      },
    }

    route.handler(req, res, peer)
    queueMicrotask(() => {
      if (body !== null) {
        req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8'))
      }
      req.emit('end')
    })
  })
}

export function expandTree(node) {
  if (!node || typeof node !== 'object') return node
  if (Array.isArray(node)) return node.map(expandTree)
  if (typeof node.type === 'function') {
    if (node.type.prototype && typeof node.type.prototype.render === 'function') {
      return expandTree(node.children)
    }
    const rendered = node.type(Object.assign({}, node.props || {}, { children: node.children }))
    return expandTree(rendered)
  }
  const kids = Array.isArray(node.children) ? node.children.map(expandTree) : expandTree(node.children)
  return { ...node, children: kids }
}

export function findNodes(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const item of node) findNodes(item, predicate, out)
    return out
  }
  if (typeof node.type === 'function') {
    const expanded = expandTree(node)
    return findNodes(expanded, predicate, out)
  }
  if (predicate(node)) out.push(node)
  if (Array.isArray(node.children)) {
    for (const c of node.children) findNodes(c, predicate, out)
  } else if (node.children) {
    findNodes(node.children, predicate, out)
  }
  return out
}

export function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node.type === 'function') return textOf(expandTree(node))
  if (Array.isArray(node.children)) return node.children.map(textOf).join('')
  return ''
}
