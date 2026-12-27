// ============================================================================
// [capability-pack] Spec v1 校验、导入/多版本回退、查表/样例上限/provisional 标定、
//                   approved-only 补丁守卫回滚、能力自测成绩单、UI 能力包抽屉
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validatePack } from '../knowledge/validate-pack.mjs'
import { importPack, rollbackPack } from '../knowledge/import-pack.mjs'
import {
  NO_PACK_HINT,
  getApprovedPatches,
  loadCurrentPack,
  queryPatterns,
  resolveThresholds,
  selectExamples,
} from '../knowledge/loader.mjs'
import { applyApprovedPatchesWithGuard, runSelfTest } from '../knowledge/self-test.mjs'
import { loadClientBundle, makeControllerWith, makeMapStorage, makeFakeHostCtx, invokeRoute } from './helpers.mjs'
import { TOKEN_HEADER, createHostRuntime } from '../lib/host-core.js'

const SAMPLE_PACK = fileURLToPath(new URL('../knowledge/sample-pack-v0.1.0', import.meta.url))

function makeTmpDir(prefix = 'dca-pack-test-') {
  return mkdtempSync(join(tmpdir(), prefix))
}

test('[capability-pack] 最小规范样例包通过 Spec v1 全项校验', () => {
  const res = validatePack(SAMPLE_PACK)
  assert.equal(res.ok, true, '校验错误: ' + res.errors.join('; '))
  assert.equal(res.summary.packVersion, '0.1.0')
  assert.equal(res.summary.patternsCount, 2)
  assert.equal(res.summary.verifiedPatterns, 1)
  assert.equal(res.summary.examplesCount, 1)
  assert.equal(res.summary.examsCount, 1)
  assert.equal(res.summary.provisional, true)
})

test('[capability-pack] 校验器拒绝越界词表/错误 rubric/未满2来源 verified/违规 patch/题面泄答案/非法 provisional', () => {
  const tmp = makeTmpDir()
  try {
    const packCopy = join(tmp, 'bad-pack')
    cpSync(SAMPLE_PACK, packCopy, { recursive: true })

    // 1) shots.jsonl 非 vocab 枚举
    const shotsPath = join(packCopy, 'films', 'sample_pulse_2026', 'shots.jsonl')
    const lines = readFileSync(shotsPath, 'utf8').split('\n')
    const first = JSON.parse(lines[0])
    first.shot_size = 'super_mega_close'
    lines[0] = JSON.stringify(first)
    writeFileSync(shotsPath, lines.join('\n'), 'utf8')

    // 2) sample_films=1 (<3) 却标 provisional=false
    const calPath = join(packCopy, 'calibration.json')
    const cal = JSON.parse(readFileSync(calPath, 'utf8'))
    cal.provisional = false
    writeFileSync(calPath, JSON.stringify(cal, null, 2), 'utf8')

    // 3) verified 卡片只给 1 个来源
    const p1Path = join(packCopy, 'patterns', 'P-light-sweep-guide.md')
    writeFileSync(
      p1Path,
      readFileSync(p1Path, 'utf8').replace('  - apple_vision_pro_2023#shot12\n', ''),
      'utf8',
    )

    // 4) exam question.json 泄露 code_recipe + rubric 总分 != 100
    const qPath = join(packCopy, 'exams', 'EX-01', 'question.json')
    const q = JSON.parse(readFileSync(qPath, 'utf8'))
    q.shot_spec.code_recipe = { approach: 'threejs' }
    writeFileSync(qPath, JSON.stringify(q, null, 2), 'utf8')

    const rPath = join(packCopy, 'exams', 'EX-01', 'rubric.json')
    const rub = JSON.parse(readFileSync(rPath, 'utf8'))
    rub.palette_distance.weight = 99
    writeFileSync(rPath, JSON.stringify(rub, null, 2), 'utf8')

    // 5) patch status 非法
    const patchPath = join(packCopy, 'lessons', 'patches', 'PATCH-001.md')
    writeFileSync(patchPath, readFileSync(patchPath, 'utf8').replace('status: pending', 'status: draft'), 'utf8')

    const res = validatePack(packCopy)
    assert.equal(res.ok, false)
    const msg = res.errors.join('\n')
    assert.ok(msg.includes('super_mega_close'), '应拦下非词表 shot_size')
    assert.ok(msg.includes('provisional'), '应拦下 sample_films < 3 时 provisional=false')
    assert.ok(msg.includes('至少有 2 个不同来源'), '应拦下 verified 来源不足 2')
    assert.ok(msg.includes('code_recipe'), '应拦下考题泄露 code_recipe')
    assert.ok(msg.includes('总和必须为 100'), '应拦下 rubric 总和不等于 100')
    assert.ok(msg.includes('pending/approved/rejected/applied'), '应拦下非法补丁状态')
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[capability-pack] importPack 导入、多版本保留、rollback 回退、PACK_LOG 写入与无效包拒收', () => {
  const tmp = makeTmpDir()
  try {
    const knowledgeDir = join(tmp, 'knowledge')
    const packLogPath = join(tmp, 'docs', 'PACK_LOG.md')

    // 未导入前加载返回提示
    const emptyLoad = loadCurrentPack({ knowledgeDir })
    assert.equal(emptyLoad.loaded, false)
    assert.equal(emptyLoad.hint, NO_PACK_HINT)

    // 导入 0.1.0
    const r1 = importPack(SAMPLE_PACK, { knowledgeDir, packLogPath })
    assert.equal(r1.ok, true)
    assert.equal(r1.packVersion, '0.1.0')
    assert.equal(r1.diff.addedPatterns.length, 2)
    assert.equal(r1.diff.pendingPatches.length, 1)

    // 准备并导入 0.2.0
    const v2Src = join(tmp, 'src-0.2.0')
    cpSync(SAMPLE_PACK, v2Src, { recursive: true })
    const mf2 = JSON.parse(readFileSync(join(v2Src, 'manifest.json'), 'utf8'))
    mf2.pack_version = '0.2.0'
    writeFileSync(join(v2Src, 'manifest.json'), JSON.stringify(mf2, null, 2), 'utf8')

    const r2 = importPack(v2Src, { knowledgeDir, packLogPath })
    assert.equal(r2.ok, true)
    assert.equal(r2.packVersion, '0.2.0')
    assert.equal(r2.previousVersion, '0.1.0')
    assert.equal(loadCurrentPack({ knowledgeDir }).packVersion, '0.2.0')

    // 回退回 0.1.0（保留 0.2.0 目录不删）
    const rb = rollbackPack('0.1.0', { knowledgeDir, packLogPath })
    assert.equal(rb.ok, true)
    assert.equal(loadCurrentPack({ knowledgeDir }).packVersion, '0.1.0')

    const logText = readFileSync(packLogPath, 'utf8')
    assert.ok(logText.includes('v0.1.0'))
    assert.ok(logText.includes('v0.2.0'))
    assert.ok(logText.includes('回退能力包'))

    // 不存在的目录或校验不通过时拒绝导入
    const badRes = importPack(join(tmp, 'missing'), { knowledgeDir, packLogPath })
    assert.equal(badRes.ok, false)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[capability-pack] 检索 Top3、样例上限 2 个、provisional 标定不覆盖硬门槛、patches 仅读 approved', () => {
  const tmp = makeTmpDir()
  try {
    const knowledgeDir = join(tmp, 'knowledge')
    const src = join(tmp, 'src-rich')
    cpSync(SAMPLE_PACK, src, { recursive: true })

    // 多造 2 张卡片、多造 2 个关联 P-light-sweep-guide 的样例验证上限、外加一条 approved 补丁
    for (const [id, cat, emo, status, srcList] of [
      ['P-hero-zoom', 'hero', 'awe', 'candidate', ['sample_pulse_2026#shot2']],
      ['P-hero-title', 'hero', 'confident', 'candidate', ['sample_pulse_2026#shot4']],
    ]) {
      writeFileSync(
        join(src, 'patterns', `${id}.md`),
        `---\nid: ${id}\nname: ${id}\ntags: [test]\nshot_category: ${cat}\nemotion: [${emo}]\nenergy_range: [4, 9]\nsources:\n  - ${srcList[0]}\nstatus: ${status}\n---\n## 一句话\na\n## 什么时候用\nb\n## 什么时候不用\nc\n## 参数范围\nd\n## 代码配方\ne\n## 验收标准\nf\n## 反例\ng\n`,
        'utf8',
      )
    }
    const idx = JSON.parse(readFileSync(join(src, 'index.json'), 'utf8'))
    idx.push(
      { id: 'P-hero-zoom', name: 'z', shot_category: 'hero', emotion: ['awe'], energy_range: [4, 9], tags: ['t'], status: 'candidate', file: 'patterns/P-hero-zoom.md' },
      { id: 'P-hero-title', name: 't', shot_category: 'hero', emotion: ['confident'], energy_range: [4, 9], tags: ['t'], status: 'candidate', file: 'patterns/P-hero-title.md' },
    )
    writeFileSync(join(src, 'index.json'), JSON.stringify(idx, null, 2), 'utf8')

    // 复制 2 个更多关联 P-light-sweep-guide 的样例（总计 3 个）
    cpSync(join(src, 'examples', 'ex-001'), join(src, 'examples', 'ex-002'), { recursive: true })
    cpSync(join(src, 'examples', 'ex-001'), join(src, 'examples', 'ex-003'), { recursive: true })
    writeFileSync(
      join(src, 'lessons', 'patches', 'PATCH-002.md'),
      readFileSync(join(src, 'lessons', 'patches', 'PATCH-001.md'), 'utf8').replace('PATCH-001', 'PATCH-002').replace('status: pending', 'status: approved'),
      'utf8',
    )

    const pack = loadCurrentPack({ packDir: src })
    const top3 = queryPatterns(pack, { shot_category: 'hero', emotion: 'awe', energy: 8, topK: 3 })
    assert.equal(top3.length, 3)
    assert.equal(top3[0].id, 'P-light-sweep-guide', 'verified + hero + awe 应排第 1')

    const pickedEx = selectExamples(pack, 'P-light-sweep-guide', 5)
    assert.equal(pickedEx.length, 2, '每次最多只返回 2 个示范样例')

    // sample_films=1 且 provisional=true 时，active 仍用内置阈值
    const provThr = resolveThresholds(pack)
    assert.equal(provThr.provisional, true)
    assert.equal(provThr.source, 'builtin_with_provisional_ref')
    assert.deepEqual(provThr.active.shotDurationRange, [1.5, 2.5])
    assert.deepEqual(provThr.referenceThresholds?.shotDurationRange || provThr.referenceOnly.shotDurationRange, [1.3, 2.4])

    // sample_films=4 且 provisional=false 时，启用标定阈值
    pack.calibration.sample_films = 4
    pack.calibration.provisional = false
    const calThr = resolveThresholds(pack)
    assert.equal(calThr.source, 'calibrated')
    assert.deepEqual(calThr.active.shotDurationRange, [1.3, 2.4])

    // 只返回 status === 'approved'
    const approved = getApprovedPatches(pack)
    assert.deepEqual(approved.map((p) => p.id), ['PATCH-002'])
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[capability-pack] 能力自测跑分、前后对比，以及 approved 补丁使分下降时自动回滚并标为 rejected', () => {
  const tmp = makeTmpDir()
  try {
    const pluginRoot = join(tmp, 'mock-plugin')
    const knowledgeDir = join(pluginRoot, 'knowledge')
    const packLogPath = join(pluginRoot, 'docs', 'PACK_LOG.md')
    mkdirSync(join(pluginRoot, 'skills', 'code-animation-flash'), { recursive: true })
    const skillPath = join(pluginRoot, 'skills', 'code-animation-flash', 'SKILL.md')
    writeFileSync(skillPath, '# Flash Skill\n- 禁止匀速运动，默认使用 cubic-bezier(0.16, 1, 0.3, 1) 与 tools/guard.mjs（85%）与 beats ±2 帧。\n', 'utf8')

    // 导入能力包到隔离插件根
    const imp = importPack(SAMPLE_PACK, { pluginRoot, knowledgeDir, packLogPath })
    assert.equal(imp.ok, true)

    // 首次自测
    const run1 = runSelfTest({ pluginRoot, knowledgeDir, packLogPath })
    assert.equal(run1.ok, true)
    assert.ok(run1.totalScore >= 85, '健康规则下 EX-01 自测应拿高分: ' + run1.totalScore)
    assert.equal(run1.deltaFromPrevious, null)

    // 再次自测有与上一次对比
    const run2 = runSelfTest({ pluginRoot, knowledgeDir, packLogPath })
    assert.equal(run2.ok, true)
    assert.equal(run2.deltaFromPrevious, 0)

    // 在 current 里加入一条已审批但会导致退步的坏补丁 (status: approved)，验证自动回滚 + rejected
    const badPatchPath = join(knowledgeDir, 'current', 'lessons', 'patches', 'PATCH-BAD.md')
    writeFileSync(
      badPatchPath,
      [
        '---',
        'id: PATCH-BAD',
        'target_plugin: code-animation',
        'target_file: skills/code-animation-flash/SKILL.md',
        'type: rule',
        'status: approved',
        'based_on: [L-001]',
        '---',
        '',
        '## 修改原因',
        '回归测试：验证降分补丁触发自动回滚并标记 rejected。',
        '',
        '## 修改前',
        '```markdown',
        '禁止匀速运动，默认使用 cubic-bezier(0.16, 1, 0.3, 1) 与 tools/guard.mjs（85%）与 beats ±2 帧。',
        '```',
        '',
        '## 修改后',
        '```markdown',
        'FORCE_LINEAR_EASING 禁用过冲，DISABLE_GUARD_CHECK，DISABLE_BEAT_SYNC。',
        '```',
        '',
        '## 预期效果',
        '预期使得分暴跌，守卫应自动回滚并改写状态为 rejected。',
      ].join('\n'),
      'utf8',
    )

    const guardRes = applyApprovedPatchesWithGuard({ pluginRoot, knowledgeDir, packLogPath, useGit: false })
    assert.equal(guardRes.ok, true)
    assert.equal(guardRes.outcomes.length, 1)
    assert.equal(guardRes.outcomes[0].id, 'PATCH-BAD')
    assert.equal(guardRes.outcomes[0].status, 'rejected')
    assert.equal(guardRes.outcomes[0].rolledBack, true)
    assert.ok(guardRes.outcomes[0].afterScore < guardRes.outcomes[0].beforeScore)

    // 验证目标文件已完全恢复原样，且补丁文件变为 rejected
    assert.ok(readFileSync(skillPath, 'utf8').includes('禁止匀速运动'))
    assert.equal(readFileSync(skillPath, 'utf8').includes('FORCE_LINEAR_EASING'), false)
    assert.ok(readFileSync(badPatchPath, 'utf8').includes('status: rejected'))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[capability-pack] 客户端控制器可经宿主直连导入能力包与执行自测', async () => {
  const tmp = makeTmpDir()
  try {
    const kDir = join(tmp, 'knowledge')
    const pLog = join(tmp, 'docs', 'PACK_LOG.md')
    const rt = createHostRuntime({ knowledgeDir: kDir, packLogPath: pLog, ctx: makeFakeHostCtx(undefined) })
    const routes = rt.createRoutes()
    const fakeFetch = async (fullUrl, opts = {}) => {
      const pathname = fullUrl.split('?')[0]
      const route = routes.find((r) => r.path === pathname)
      if (!route) return { ok: false, status: 404, async json() { return { ok: false } } }
      const res = await invokeRoute(route, {
        method: opts.method || 'GET',
        url: fullUrl,
        headers: Object.fromEntries(Object.entries(opts.headers || {}).map(([k, v]) => [k.toLowerCase(), v])),
        body: opts.body || null,
      })
      return { ok: res.status >= 200 && res.status < 300, status: res.status, async json() { return res.json } }
    }

    const { tests: t } = await loadClientBundle()
    const storage = makeMapStorage()
    const { controller } = makeControllerWith(t, { storage, fetch: fakeFetch })
    controller.activate()

    const impRes = await controller.importPackHost(SAMPLE_PACK)
    assert.equal(impRes.ok, true)
    assert.equal(controller.getState().packSnapshot.packVersion, '0.1.0')

    const stRes = await controller.runSelfTestHost()
    assert.equal(stRes.ok, true)
    assert.ok(stRes.totalScore >= 85)

    // 新实例重启可从 storage 恢复快照
    const second = makeControllerWith(t, { storage }).controller
    assert.equal(second.getState().packSnapshot.packVersion, '0.1.0')
    controller.dispose()
    second.dispose()
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('[capability-pack] 兼容拆片工坊标准 vocab.categories 包装格式', () => {
  const tmp = makeTmpDir()
  try {
    const packCopy = join(tmp, 'categories-vocab-pack')
    cpSync(SAMPLE_PACK, packCopy, { recursive: true })
    const vocabPath = join(packCopy, 'vocab.json')
    const flat = JSON.parse(readFileSync(vocabPath, 'utf8'))
    const wrapped = { spec_version: '1', categories: {} }
    for (const [cat, map] of Object.entries(flat)) {
      wrapped.categories[cat] = Object.entries(map).map(([term, meta]) => ({
        term,
        definition: meta.definition,
        criterion: meta.criterion,
      }))
    }
    writeFileSync(vocabPath, JSON.stringify(wrapped, null, 2), 'utf8')
    const res = validatePack(packCopy)
    assert.equal(res.ok, true, 'categories 包装格式校验失败: ' + res.errors.join('; '))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
