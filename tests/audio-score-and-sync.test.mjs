// ============================================================================
// tests/audio-score-and-sync.test.mjs · v2.9 音画同源交响引擎专项测试
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { TOKEN_HEADER, createHostRuntime } from '../lib/host-core.js'
import { normalizeScript } from '../lib/story-engine.js'
import { buildSilentModelGuidance } from '../lib/model-adapter.js'
import { auditWavBuffer, findChromeExecutable, verifyStage } from '../templates/stage-kit/tools/stage-verify.mjs'
import { expandTree, findNodes, invokeRoute, loadClientBundle, makeControllerWith, makeFakeHostCtx, PLUGIN_ROOT, textOf } from './helpers.mjs'

function loadStageSdk() {
  const sdkSrc = readFileSync(join(PLUGIN_ROOT, 'templates/stage-kit/stage/stage-sdk.js'), 'utf8')
  const ctx = {
    window: {},
    globalThis: null,
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Boolean,
    RegExp,
    isFinite,
    Float32Array,
    Uint8Array,
    ArrayBuffer,
    DataView,
    Promise,
    parseInt,
    module: { exports: {} },
  }
  ctx.globalThis = ctx
  runInNewContext(sdkSrc, ctx)
  return ctx.window.StageSDK
}

function channelRmsRange(pcm, startSec, endSec) {
  const sr = pcm.sampleRate
  const i0 = Math.max(0, Math.floor(startSec * sr))
  const i1 = Math.min(pcm.length, Math.floor(endSec * sr))
  let sumL = 0
  let sumR = 0
  const count = Math.max(1, i1 - i0)
  for (let i = i0; i < i1; i += 1) {
    sumL += pcm.left[i] * pcm.left[i]
    sumR += pcm.right[i] * pcm.right[i]
  }
  return { l: Math.sqrt(sumL / count), r: Math.sqrt(sumR / count), avg: Math.sqrt((sumL + sumR) / (2 * count)) }
}

test('[audio-score] StageSDK.music 音高/音阶/和弦准确且 createScore 确定性幂等、立体声声像、抽真空与母带安全全通过', () => {
  const sdk = loadStageSdk()
  assert.ok(sdk.music && typeof sdk.createScore === 'function' && typeof sdk.encodeWav === 'function')
  assert.ok(sdk.AudioScore && sdk.AudioScore.createScore === sdk.createScore)

  // 1) Music theory helpers
  assert.ok(Math.abs(sdk.music.noteToFreq('A4') - 440) < 1e-6)
  assert.ok(Math.abs(sdk.music.noteToFreq('a4') - 440) < 1e-6)
  assert.ok(sdk.music.noteToFreq('C#4') > sdk.music.noteToFreq('C4'))
  assert.ok(sdk.music.noteToFreq('Bb3') < sdk.music.noteToFreq('B3'))
  const scale = sdk.music.scaleNotes('D3', 'dorian', 2)
  assert.equal(scale.length, 14)
  for (let i = 1; i < scale.length; i += 1) {
    assert.ok(scale[i] > scale[i - 1], '音阶频率必须严格升序')
  }
  assert.equal(sdk.music.chordFreqs('D3', 'min9').length, 5)

  // 2) Determinism: identical config & seed yields byte-identical 48kHz stereo WAV
  function buildDemoScore(seed = 'det-seed-1') {
    return sdk.createScore({ duration: 2.5, sampleRate: 48000, seed, bpm: 112, reverbMix: 0.25, delayMix: 0.14 })
      .pad(0, 2.4, sdk.music.chordFreqs('D3', 'min7'), { gain: 0.28, attack: 0.1, release: 0.3 })
      .glass(0.25, 'A4', { gain: 0.32, pan: -0.35 })
      .pluck(0.55, 'D4', { gain: 0.3, pan: 0.35 })
      .riser(0.6, 0.7, 220, 1800, { gain: 0.24 })
      .vacuum(1.35, 1.75, { depth: 0.96, fadeIn: 0.06, fadeOut: 0.04, shimmer: 0.008 })
      .impact(1.78, { gain: 0.78 })
      .tick(0.4, { gain: 0.2 })
      .whoosh(1.85, 0.45, 300, 1600, { pan: -0.6, panEnd: 0.6 })
  }

  const sA = buildDemoScore('same-seed')
  const sB = buildDemoScore('same-seed')
  const wavA = Buffer.from(sA.toWav(48000))
  const wavB = Buffer.from(sB.toWav(48000))
  assert.equal(wavA.length, wavB.length)
  assert.equal(Buffer.compare(wavA, wavB), 0, '同一种子两次合成 WAV 必须逐字节 100% 一致')

  // Validate WAV header
  assert.equal(wavA.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wavA.toString('ascii', 8, 12), 'WAVE')
  assert.equal(wavA.readUInt16LE(20), 1)
  assert.equal(wavA.readUInt16LE(22), 2)
  assert.equal(wavA.readUInt32LE(24), 48000)
  assert.equal(wavA.readUInt16LE(34), 16)
  assert.equal(wavA.readInt16LE(44), 0, '第 0 帧左声道必须绝对静音')
  assert.equal(wavA.readInt16LE(46), 0, '第 0 帧右声道必须绝对静音')

  // Validate PCM master safety (no NaN, peak <= 0.98)
  const pcm = sA.render(48000)
  let peak = 0
  for (let i = 0; i < pcm.length; i += 1) {
    assert.ok(Number.isFinite(pcm.left[i]) && Number.isFinite(pcm.right[i]), 'PCM 不应含 NaN/Infinity')
    peak = Math.max(peak, Math.abs(pcm.left[i]), Math.abs(pcm.right[i]))
  }
  assert.ok(peak > 0.1 && peak <= 0.98, `母带峰值应健康且 <= 0.98，实际: ${peak}`)

  // 3) Vacuum region attenuation (> 12dB drop vs surrounding active energy)
  const beforeVac = channelRmsRange(pcm, 0.7, 1.15)
  const inVac = channelRmsRange(pcm, 1.42, 1.68)
  const afterVac = channelRmsRange(pcm, 1.8, 2.2)
  const dropBeforeDb = 20 * Math.log10(beforeVac.avg / Math.max(1e-6, inVac.avg))
  const dropAfterDb = 20 * Math.log10(afterVac.avg / Math.max(1e-6, inVac.avg))
  assert.ok(dropBeforeDb >= 12, `抽真空区间相对前段应至少衰减 12dB，实际: ${dropBeforeDb.toFixed(1)}dB`)
  assert.ok(dropAfterDb >= 12, `抽真空区间相对后段应至少衰减 12dB，实际: ${dropAfterDb.toFixed(1)}dB`)

  // 4) Stereo panning verification (dry-heavy left & right tests)
  const leftPcm = sdk.createScore({ duration: 0.8, sampleRate: 48000, seed: 'pan-l', reverbMix: 0, delayMix: 0 })
    .glass(0.05, 'E4', { gain: 0.6, pan: -0.9, send: 0 })
    .render(48000)
  const lRms = channelRmsRange(leftPcm, 0.05, 0.5)
  assert.ok(lRms.l > lRms.r * 3, `pan=-0.9 时左声道 RMS(${lRms.l}) 应显著大于右声道(${lRms.r})`)

  const rightPcm = sdk.createScore({ duration: 0.8, sampleRate: 48000, seed: 'pan-r', reverbMix: 0, delayMix: 0 })
    .glass(0.05, 'E4', { gain: 0.6, pan: 0.9, send: 0 })
    .render(48000)
  const rRms = channelRmsRange(rightPcm, 0.05, 0.5)
  assert.ok(rRms.r > rRms.l * 3, `pan=+0.9 时右声道 RMS(${rRms.r}) 应显著大于左声道(${rRms.l})`)
})

test('[audio-audit] stage-verify auditWavBuffer 准确识别正常立体声、静音、削波与时长偏差', () => {
  const sdk = loadStageSdk()
  const okWav = Buffer.from(
    sdk.createScore({ duration: 2, sampleRate: 48000, seed: 'audit-ok' })
      .pad(0, 2, ['D3', 'A3', 'F4'], { gain: 0.4 })
      .toWav(48000),
  )
  const okAudit = auditWavBuffer(okWav, 2)
  assert.equal(okAudit.present, true)
  assert.equal(okAudit.valid, true)
  assert.equal(okAudit.sampleRate, 48000)
  assert.equal(okAudit.channels, 2)
  assert.equal(okAudit.durationMatch, true)
  assert.equal(okAudit.silent, false)
  assert.ok(okAudit.peak > 0.1 && okAudit.peak <= 0.98)
  assert.equal(okAudit.clippingRatio, 0)

  const mismatchAudit = auditWavBuffer(okWav, 5)
  assert.equal(mismatchAudit.durationMatch, false, '时长误差超过 ±0.3s 必须标记 durationMatch: false')

  const silentPcm = {
    sampleRate: 48000,
    length: 48000,
    left: new Float32Array(48000),
    right: new Float32Array(48000),
  }
  const silentAudit = auditWavBuffer(Buffer.from(sdk.encodeWav(silentPcm, 'sil')), 1)
  assert.equal(silentAudit.present, true)
  assert.equal(silentAudit.silent, true)
  assert.ok(silentAudit.rmsDb < -55)

  const clipLeft = new Float32Array(24000)
  const clipRight = new Float32Array(24000)
  clipLeft.fill(1.0)
  clipRight.fill(-1.0)
  const clipAudit = auditWavBuffer(Buffer.from(sdk.encodeWav({ sampleRate: 48000, length: 24000, left: clipLeft, right: clipRight }, 'clip')), 0.5)
  assert.ok(clipAudit.peak >= 0.999)
  assert.ok(clipAudit.clippingRatio > 0.5)
})

test('[audio-verify-chrome] 样板舞台经 Headless Chrome 自动烘焙 out/audio.wav 并输出健康 audioAudit（soundEnabled=false 自动跳过）', async (t) => {
  const chrome = findChromeExecutable()
  if (!chrome) { t.skip('未检测到 Chrome'); return }
  const tmp = mkdtempSync(join(tmpdir(), 'dca-audio-chrome-'))
  try {
    const rt = createHostRuntime({ rootDir: PLUGIN_ROOT, ctx: makeFakeHostCtx(undefined) })
    const token = (await invokeRoute(rt.createRoutes().find((r) => r.path === '/code-animation/api/token'))).json.token
    await invokeRoute(rt.createRoutes().find((r) => r.path === '/code-animation/api/project/bootstrap'), {
      method: 'POST',
      headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
      body: { workspace: tmp, title: '同源交响样板', installSampleStage: true, initGit: false, soundEnabled: true },
    })

    const report = await verifyStage({ workspaceDir: tmp, frames: 4, streamFrames: false })
    assert.equal(report.ok, true)
    assert.ok(existsSync(join(tmp, 'out', 'audio.wav')), '验证应自动提取并落盘 out/audio.wav')
    assert.equal(report.audioAudit.present, true)
    assert.equal(report.audioAudit.valid, true)
    assert.equal(report.audioAudit.silent, false)
    assert.equal(report.audioAudit.durationMatch, true)
    assert.ok(report.audioAudit.peak <= 0.98)

    // Verify /project/state exposes audioReady: true
    const stRes = await invokeRoute(rt.createRoutes().find((r) => r.path === '/code-animation/api/project/state'), {
      headers: { [TOKEN_HEADER]: token },
      url: `/code-animation/api/project/state?workspace=${encodeURIComponent(tmp)}`,
    })
    assert.equal(stRes.json.audioReady, true)

    // Verify soundEnabled: false skips audio audit cleanly
    const projMetaPath = join(tmp, 'stage', 'project.json')
    const meta = JSON.parse(readFileSync(projMetaPath, 'utf8'))
    writeFileSync(projMetaPath, JSON.stringify({ ...meta, soundEnabled: false }, null, 2))
    const silentReport = await verifyStage({ workspaceDir: tmp, frames: 2, streamFrames: false })
    assert.equal(silentReport.audioAudit.skipped, true)
    assert.equal(silentReport.audioAudit.soundEnabled, false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[audio-prompts-and-ui] SOUND_SPEC 随开关切换、normalizeScript 兼容 soundCue、脚本卡与放映厅声音解锁交互正常', async () => {
  const { tests } = await loadClientBundle()

  // 1) SOUND_SPEC toggling & agile/flagship separation
  const pOn = { ...tests.createEmptyProject('film-snd-on'), rawInput: '演示音波', projectRelDir: 'projects/film-snd-on', soundEnabled: true }
  const pOff = { ...tests.createEmptyProject('film-snd-off'), rawInput: '演示音波', projectRelDir: 'projects/film-snd-off', soundEnabled: false }

  assert.ok(tests.formatSoundSpec(pOn).includes('StageSDK.createScore'))
  assert.ok(tests.formatSoundSpec(pOn).includes('audioAudit'))
  assert.ok(tests.formatSoundSpec(pOff).includes('纯视觉静音短片'))
  assert.equal(tests.formatSoundSpec(pOff).includes('audioAudit'), false)
  assert.equal(tests.formatSoundSpec(pOff).includes('StageSDK.createScore'), false)

  for (const kind of ['stage', 'direct', 'pinpoint']) {
    const promptOn = tests.composeStagePrompt(kind, pOn, {})
    const promptOff = tests.composeStagePrompt(kind, pOff, {})
    assert.ok(promptOn.includes('音画同源声音规格（已开启）'), `${kind} 开启音效时应注入音画同源声音规格`)
    assert.ok(promptOn.includes('StageSDK.createScore'), `${kind} 开启音效时应包含 StageSDK.createScore`)
    assert.ok(promptOff.includes('声音规格（已关闭）'), `${kind} 关闭音效时应注入静音声音规格`)
    assert.ok(promptOff.includes('纯视觉静音短片'), `${kind} 关闭音效时应明确为静音短片`)
    assert.equal(promptOff.includes('音画同源声音规格（已开启）'), false)
  }
  assert.ok(buildSilentModelGuidance({ model: 'deepseek-flash' }, { phase: 'stage' }).includes('StageSDK.createScore'))
  assert.equal(buildSilentModelGuidance({ model: 'deepseek-reasoner' }, { phase: 'stage' }).includes('经验提示'), false)

  // 2) normalizeScript preserves optional soundCue and omits empty
  const sc = normalizeScript({
    title: '声音脚本',
    scenes: [
      { id: 's1', chapterTitle: '第一幕', estSeconds: 4, visualAction: '光球跳动', onScreenText: '启程', soundCue: '三次上行马林巴泛音' },
      { id: 's2', chapterTitle: '第二幕', estSeconds: 4, visualAction: '静默展开', onScreenText: '留白' },
    ],
  })
  assert.equal(sc.scenes[0].soundCue, '三次上行马林巴泛音')
  assert.equal(sc.scenes[1].soundCue, undefined)

  // 3) ScriptBoardView renders soundCue box only when present
  const { controller } = makeControllerWith(tests)
  const projScript = {
    ...tests.createEmptyProject('film-sc-ui'),
    script: sc,
    activeStep: 'script',
    maxUnlockedStep: 'script',
  }
  const scriptTree = expandTree(tests.ScriptBoardView({ t: tests.defaultTranslate, state: controller.store.get(), project: projScript, controller }))
  const soundBoxes = findNodes(scriptTree, (n) => n.props && n.props['data-scene-sound-box'] !== undefined)
  assert.equal(soundBoxes.length, 1, '仅有 soundCue 的第 1 幕应展示声画卡点区')
  assert.ok(textOf(soundBoxes[0]).includes('三次上行马林巴泛音'))

  // 4) StageTheaterView renders unlock-pending state when audioReady=true and tick not unlocked
  const projStage = {
    ...tests.createEmptyProject('film-st-ui'),
    stageReady: true,
    audioReady: true,
    soundEnabled: true,
    entryUrl: '/code-animation/api/stage-preview/tok/index.html',
    activeStep: 'stage',
    maxUnlockedStep: 'stage',
  }
  const stageTree = expandTree(tests.StageTheaterView({ t: tests.defaultTranslate, state: controller.store.get(), project: projStage, controller }))
  const unlockBtns = findNodes(stageTree, (n) => n.props && n.props['data-audio-unlock-pending'] === 'true')
  assert.equal(unlockBtns.length, 1, '有音轨且未解锁浏览器手势时应展示点按出声提示按钮')
  assert.ok(textOf(unlockBtns[0]).includes('点按出声'))
})
