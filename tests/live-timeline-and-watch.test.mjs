// ============================================================================
// tests/live-timeline-and-watch.test.mjs · 实时三轨时间线投影 + fs.watch NDJSON 流
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { attachWorkspaceWatchStream, getActiveWatcherCount } from '../lib/host-watcher.js'
import { loadClientBundle, makeControllerWith } from './helpers.mjs'

test('[live-timeline] 同步投影 DSH 0.3.0 transient reasoning/tool-call 半截 JSON 代码流与看图事件', async () => {
  const { tests } = await loadClientBundle()
  const eventWindow = {
    revision: 5,
    entries: [
      {
        type: 'transient',
        event: {
          type: 'assistant/live-chunk',
          seq: 1.1,
          time: 100,
          data: { chunk: { type: 'reasoning-delta', text: '先搭建深邃暗场星环，让光核随弹簧轻轻过冲落位。' } },
        },
      },
      {
        type: 'transient',
        event: {
          type: 'assistant/live-chunk',
          seq: 1.2,
          time: 110,
          data: {
            chunk: {
              type: 'tool-call-delta',
              id: 'call-1',
              name: 'write_file',
              argumentsDelta: '{"Path":"/ws/stage/index.html","Content":"<!doctype html>\\n<html>\\n<script>\\nwindow.__STAGE__ = { version: 2 }\\n',
            },
          },
        },
      },
      {
        type: 'event',
        event: {
          type: 'assistant/message',
          seq: 2,
          time: 120,
          data: {
            content: [
              { type: 'tool-call', id: 'call-img', name: 'read_file', arguments: '{"Path":"/ws/out/frames/frame_03.png"}' },
            ],
          },
        },
      },
    ],
  }

  const proj = tests.projectLiveStudioTimeline(eventWindow, {
    stageReady: true,
    stageMtime: 12345,
    entryUrl: '/code-animation/api/stage-preview/abc/index.html?v=1',
    frames: [{ index: 1, rel: 'out/frames/frame_01.png' }, { index: 2, rel: 'out/frames/frame_02.png' }],
  })

  assert.equal(proj.thoughtStream.active, true)
  assert.ok(proj.thoughtStream.text.includes('光核'))
  assert.equal(proj.codeLiveStream.active, true)
  assert.equal(proj.codeLiveStream.isStreaming, true)
  assert.equal(proj.codeLiveStream.fileName, 'index.html')
  assert.ok(proj.codeLiveStream.lineCount >= 4)
  assert.ok(proj.codeLiveStream.fullCode.includes('window.__STAGE__'))
  assert.equal(proj.visualInspectionEvents.active, true)
  assert.equal(proj.visualInspectionEvents.activeFrameIndex, 3)
  assert.equal(proj.visualInspectionEvents.latestLabel, '第 3 帧')
  assert.equal(proj.hostSync.stageReady, true)
  assert.equal(proj.hostSync.framesCount, 2)
})

test('[live-timeline] 宿主 fs.watch NDJSON 实时推送 story_ready / stage_updated / frame_ready 且断开零泄漏', async () => {
  const ws = mkdtempSync(join(tmpdir(), 'dca-watch-test-'))
  try {
    mkdirSync(join(ws, 'stage'), { recursive: true })
    mkdirSync(join(ws, 'out', 'frames'), { recursive: true })
    const beforeCount = getActiveWatcherCount()

    const req = new EventEmitter()
    const res = new EventEmitter()
    const headers = {}
    const events = []
    res.setHeader = (k, v) => { headers[String(k).toLowerCase()] = v }
    res.write = (chunk) => {
      for (const line of String(chunk).split('\n').filter(Boolean)) {
        try { events.push(JSON.parse(line)) } catch { /* noop */ }
      }
      return true
    }

    const handle = attachWorkspaceWatchStream({
      req,
      res,
      workspaceDir: ws,
      debounceMs: 30,
      heartbeatMs: 60000,
      buildStageEntryUrl: (_dir, ts) => `/code-animation/api/stage-preview/t1/index.html?v=${ts}`,
    })
    try {
      assert.equal(headers['content-type'], 'application/x-ndjson; charset=utf-8')
      assert.ok(String(headers['cache-control']).includes('no-transform'))
      assert.equal(events[0].type, 'watch_ready')
      assert.ok(getActiveWatcherCount() >= beforeCount + 1)

      // Allow macOS FSEvents to arm watchers before writing
      await new Promise((r) => setTimeout(r, 80))

      // Write outline, stage, and frame progressively
      writeFileSync(join(ws, 'stage', 'OUTLINE.json'), JSON.stringify({ title: '实时翻牌故事', chapters: [] }), 'utf8')
      writeFileSync(join(ws, 'stage', 'index.html'), '<html><body>stage</body></html>', 'utf8')
      writeFileSync(join(ws, 'out', 'frames', 'frame_01.png'), Buffer.from('PNG1'))
      writeFileSync(join(ws, 'out', 'frames', 'frame_02.png'), Buffer.from('PNG2'))

      const deadline = Date.now() + 2000
      while (Date.now() < deadline) {
        const gotAll =
          events.some((e) => e.type === 'story_ready' && e.kind === 'outline') &&
          events.some((e) => e.type === 'stage_updated') &&
          events.some((e) => e.type === 'frame_ready' && e.index === 1) &&
          events.some((e) => e.type === 'frame_ready' && e.index === 2)
        if (gotAll) break
        await new Promise((r) => setTimeout(r, 50))
      }

      assert.ok(events.some((e) => e.type === 'story_ready' && e.kind === 'outline' && e.data.title === '实时翻牌故事'))
      assert.ok(events.some((e) => e.type === 'stage_updated' && e.entryUrl.includes('/stage-preview/t1/index.html')))
      assert.ok(events.some((e) => e.type === 'frame_ready' && e.index === 1))
      assert.ok(events.some((e) => e.type === 'frame_ready' && e.index === 2))

      // Disconnect and assert zero watcher handle leak
      req.emit('close')
      assert.equal(getActiveWatcherCount(), beforeCount, '连接断开后必须彻底释放全部 fs.watch 句柄')
      handle.cleanup() // idempotent
      assert.equal(getActiveWatcherCount(), beforeCount)
    } finally {
      handle.cleanup()
    }
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})

test('[live-timeline] 控制器在 AI 回合仍 running 时即可提前热挂载舞台并逐帧点亮胶片带', async () => {
  const { tests } = await loadClientBundle()
  const { controller, emitEntry, emitRunning } = makeControllerWith(tests)
  controller.activate()

  controller.setDraftField('rawInput', '做个粒子星环动画')
  controller.setDraftField('advanceMode', 'direct')
  await controller.startStudioProject()

  const projId = controller.getState().app.activeProjectId
  const sid = controller.getState().app.projects[0].sessionId
  emitRunning(sid, true)
  emitEntry(sid, {
    type: 'transient',
    event: {
      type: 'assistant/live-chunk',
      data: { chunk: { type: 'tool-call-delta', id: 'w1', name: 'write_file', argumentsDelta: '{"Path":"stage/index.html","Content":"<canvas></canvas>\\n<script>1</script>"}' } },
    },
  })

  assert.equal(controller.getState().app.projects[0].status, 'running')
  assert.equal(controller.getState().liveTimeline.codeLiveStream.active, true)

  // Before turn ends, host emits stage_updated & frame_ready
  controller.applyWatchEvent(projId, '/tmp/ws1', {
    type: 'stage_updated',
    mtime: 999,
    entryUrl: '/code-animation/api/stage-preview/live99/index.html?v=999',
  })
  controller.applyWatchEvent(projId, '/tmp/ws1', {
    type: 'frame_ready',
    index: 1,
    total: 8,
    timeSec: 0.4,
    rel: 'out/frames/frame_01.png',
    mtime: 1001,
  })

  const after = controller.getState().app.projects[0]
  assert.equal(after.status, 'running', '回合尚未结束')
  assert.equal(after.stageReady, true, '初版落盘即提前热播')
  assert.equal(after.entryUrl, '/code-animation/api/stage-preview/live99/index.html?v=999')
  assert.equal(after.frames.length, 1, '胶片带立即逐格亮起第 1 帧')

  controller.dispose()
})

test('[live-timeline] 通道 A 支持从 tool-call 与消息内 JSON 代码块中实时提取 OUTLINE.json 与 SCRIPT.json', async () => {
  const { tests } = await loadClientBundle()
  const eventWindow = {
    revision: 9,
    entries: [
      {
        type: 'event',
        event: {
          type: 'assistant/message',
          seq: 1,
          time: 100,
          data: {
            content: [
              {
                type: 'tool-call',
                id: 'tc-outline',
                name: 'write_file',
                arguments: JSON.stringify({
                  Path: '/ws/stage/OUTLINE.json',
                  Content: JSON.stringify({
                    title: '星轨手记',
                    hook: '一束光划破静默。',
                    visualMotif: '悬浮晶格',
                    palette: ['#070B14', '#38BDF8', '#F472B6'],
                    chapters: [{ id: 'ch-1', title: '启程', summary: '光核苏醒', mood: '安静', weight: 1 }],
                  }),
                }),
              },
              {
                type: 'text',
                text: '已完成脚本：\n```json\n{"title":"星轨手记","visualWorld":"深空晶格宇宙","soundscape":"空灵弦乐","scenes":[{"id":"sc-1","chapterTitle":"启程","estSeconds":4,"onScreenText":"光启","visualAction":"晶格旋转","cameraMove":"缓推","transitionToNext":"光环扩散"}]}\n```',
              },
            ],
          },
        },
      },
    ],
  }

  const proj = tests.projectLiveStudioTimeline(eventWindow, {})
  assert.ok(proj.extractedStory.outline, '应从 tool-call 提取出 OUTLINE.json')
  assert.equal(proj.extractedStory.outline.title, '星轨手记')
  assert.equal(proj.extractedStory.outline.chapters.length, 1)
  assert.ok(proj.extractedStory.script, '应从已完成消息的 JSON 代码块提取出 SCRIPT.json')
  assert.equal(proj.extractedStory.script.visualWorld, '深空晶格宇宙')
  assert.equal(proj.extractedStory.script.scenes.length, 1)
  assert.equal(proj.phase, 'script')
})

test('[live-timeline-0.3.0] 兼容 DSH 0.3.0-rc.4 ev.data.message.content、read 行号输出、bash 落盘与 turn/end 强同步', async () => {
  const { tests } = await loadClientBundle()

  const outlineObj = {
    title: '深蓝脉动',
    hook: '从静止到流动，一帧唤醒空间秩序。',
    visualMotif: '半透明玻璃态光线折射体',
    palette: ['#070B14', '#38BDF8', '#E2E8F0'],
    chapters: [{ id: 'ch-1', title: '静置', summary: '光线缓慢穿过几何核心', mood: '克制', weight: 1 }],
  }
  const scriptObj = {
    title: '深蓝脉动',
    visualWorld: '极简空间暗室',
    soundscape: '低频脉冲与水晶泛音',
    scenes: [{ id: 'sc-1', chapterTitle: '静置', estSeconds: 4, onScreenText: '光起', visualAction: '核心缓转', cameraMove: '微推', transitionToNext: '亮度衔接' }],
  }

  // Case A: DSH 0.3.0-rc.4 real structure (ev.data.message.content + callId + read tool numbered output + bash write + turn/end)
  const numberedScript = JSON.stringify(scriptObj, null, 2)
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n')

  const eventWindow = {
    revision: 12,
    entries: [
      {
        type: 'event',
        event: {
          type: 'assistant/message',
          seq: 1,
          time: 100,
          data: {
            message: {
              content: [
                {
                  type: 'tool-call',
                  callId: 'c-bash',
                  name: 'bash',
                  arguments: JSON.stringify({
                    command: `cat <<'EOF' > stage/OUTLINE.json\n${JSON.stringify(outlineObj)}\nEOF`,
                  }),
                },
              ],
            },
          },
        },
      },
      {
        type: 'event',
        event: {
          type: 'tool/result',
          seq: 2,
          time: 150,
          data: {
            toolName: 'read',
            message: {
              content: [
                {
                  type: 'text',
                  text: `<path>/ws/stage/SCRIPT.json</path>\n<type>file</type>\n<content>\n${numberedScript}\n</content>`,
                },
              ],
            },
          },
        },
      },
      {
        type: 'event',
        event: {
          type: 'turn/end',
          seq: 3,
          time: 200,
          data: {},
        },
      },
    ],
  }

  const snap = tests.projectLiveStudioTimeline(eventWindow, {})
  assert.ok(snap.extractedStory.outline, '应从 DSH 0.3.0 ev.data.message.content + bash heredoc 提取 OUTLINE.json')
  assert.equal(snap.extractedStory.outline.title, '深蓝脉动')
  assert.ok(snap.extractedStory.script, '应从 read 工具带行号前缀的 <content> 中提取 SCRIPT.json')
  assert.equal(snap.extractedStory.script.title, '深蓝脉动')
  assert.equal(snap.syncSignal.turnEndCount, 1, '应计数 turn/end 触发强同步')
  assert.ok(snap.syncSignal.artifactTouchCount >= 2, '应计数涉及产物文件的工具调用/结果')

  // Case B: Controller self-heals & triggers refreshProjectState on turn/end
  let stateFetchCount = 0
  const fakeFetch = async (url) => {
    if (String(url).includes('/code-animation/api/token')) return { ok: true, json: async () => ({ ok: true, token: 't-heal' }) }
    if (String(url).includes('/code-animation/api/project/state')) {
      stateFetchCount += 1
      return { ok: true, json: async () => ({ ok: true, outline: outlineObj, script: scriptObj, stageReady: false, frames: [], versions: [] }) }
    }
    return { ok: true, json: async () => ({ ok: true }) }
  }
  const { controller, emitEntry, emitRunning } = makeControllerWith(tests, { fetch: fakeFetch })
  controller.activate()
  await controller.setDraftField('rawInput', '深蓝脉动测试')
  await controller.startStudioProject()
  const sid = controller.getState().app.projects[0].sessionId
  const before = stateFetchCount

  emitRunning(sid, true)
  emitEntry(sid, { type: 'event', event: { type: 'turn/end', seq: 9, time: 300, data: {} } })
  await new Promise((r) => setTimeout(r, 40))

  assert.ok(stateFetchCount > before, '收到 turn/end 事件时必须主动触发 refreshProjectState 强同步')
  controller.dispose()
})

test('[live-timeline-project-isolation] 仅提取当前项目专属目录产物，忽略其他 projects/<otherId>/ 串台路径', async () => {
  const { tests } = await loadClientBundle()
  const foreignOutline = {
    title: '隔壁项目的泄露大纲',
    hook: '不应被提取',
    visualMotif: '旧主角',
    palette: ['#000'],
    chapters: [{ id: 'c1', title: '旧章', summary: '旧内容', mood: '静', weight: 1 }],
  }
  const ownOutline = {
    title: '当前项目专属大纲',
    hook: '只提取当前项目',
    visualMotif: '新主角',
    palette: ['#111', '#38BDF8'],
    chapters: [{ id: 'c1', title: '新章', summary: '新内容', mood: '明快', weight: 1 }],
  }
  const eventWindow = {
    revision: 5,
    entries: [
      {
        type: 'event',
        event: {
          type: 'assistant/message',
          seq: 1,
          time: 100,
          data: {
            message: {
              content: [
                {
                  type: 'tool-call',
                  callId: 'c-foreign',
                  name: 'write',
                  arguments: JSON.stringify({
                    filePath: '/ws/projects/film-old/stage/OUTLINE.json',
                    content: JSON.stringify(foreignOutline),
                  }),
                },
                {
                  type: 'tool-call',
                  callId: 'c-own',
                  name: 'write',
                  arguments: JSON.stringify({
                    filePath: '/ws/projects/film-new/stage/OUTLINE.json',
                    content: JSON.stringify(ownOutline),
                  }),
                },
              ],
            },
          },
        },
      },
    ],
  }

  const snap = tests.projectLiveStudioTimeline(eventWindow, { projectRelDir: 'projects/film-new' })
  assert.ok(snap.extractedStory.outline)
  assert.equal(snap.extractedStory.outline.title, '当前项目专属大纲', '应忽略 projects/film-old 而仅提取 projects/film-new')

  const foreignOnlyWindow = {
    revision: 6,
    entries: [
      {
        type: 'event',
        event: {
          type: 'assistant/message',
          seq: 1,
          time: 100,
          data: {
            message: {
              content: [
                {
                  type: 'tool-call',
                  callId: 'c-foreign-only',
                  name: 'write',
                  arguments: JSON.stringify({
                    filePath: '/ws/projects/film-old/stage/OUTLINE.json',
                    content: JSON.stringify(foreignOutline),
                  }),
                },
              ],
            },
          },
        },
      },
    ],
  }
  const snapForeignOnly = tests.projectLiveStudioTimeline(foreignOnlyWindow, { projectRelDir: 'projects/film-new' })
  assert.equal(snapForeignOnly.extractedStory.outline, null, '纯他项目目录写入必须彻底拦截不被提取')
})

test('[host-watcher-video-ready] 忽略 .tmp- 临时文件并在原子 rename 为 out/final.mp4 后推送 video_ready 且零句柄泄漏', async () => {
  const { renameSync } = await import('node:fs')
  const ws = mkdtempSync(join(tmpdir(), 'dca-watch-video-'))
  try {
    mkdirSync(join(ws, 'stage'), { recursive: true })
    mkdirSync(join(ws, 'out', 'frames'), { recursive: true })
    const beforeCount = getActiveWatcherCount()
    const req = new EventEmitter()
    const res = new EventEmitter()
    const events = []
    res.setHeader = () => {}
    res.write = (chunk) => {
      for (const line of String(chunk).split('\n').filter(Boolean)) {
        try { events.push(JSON.parse(line)) } catch { /* noop */ }
      }
      return true
    }

    const handle = attachWorkspaceWatchStream({
      req,
      res,
      workspaceDir: ws,
      debounceMs: 30,
      heartbeatMs: 60000,
    })
    try {
      await new Promise((r) => setTimeout(r, 80))
      const tmpMp4 = join(ws, 'out', 'final.mp4.tmp-999.mp4')
      const finalMp4 = join(ws, 'out', 'final.mp4')
      writeFileSync(tmpMp4, Buffer.from('PARTIAL_TMP'))
      await new Promise((r) => setTimeout(r, 150))
      assert.equal(events.some((e) => e.type === 'video_ready'), false, '.tmp- 临时压制文件不得触发 video_ready')

      renameSync(tmpMp4, finalMp4)
      const deadline = Date.now() + 2000
      while (Date.now() < deadline) {
        if (events.some((e) => e.type === 'video_ready')) break
        await new Promise((r) => setTimeout(r, 40))
      }
      const vidEvt = events.find((e) => e.type === 'video_ready')
      assert.ok(vidEvt, '原子落盘为 out/final.mp4 后必须推送 video_ready 事件')
      assert.equal(vidEvt.finalVideo.rel, 'out/final.mp4')
      assert.ok(vidEvt.finalVideo.bytes > 0)

      req.emit('close')
      assert.equal(getActiveWatcherCount(), beforeCount, '断开后必须彻底释放包括 out/ 在内的全部 watcher 句柄')
    } finally {
      handle.cleanup()
    }
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})
