// ============================================================================
// tests/story-engine-and-sync.test.mjs · AIGC 三入口导入解析与卡片手改零丢字同步
// ============================================================================
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseStoryImport, readStoryAssets, saveStoryAsset } from '../lib/story-engine.js'
import { loadClientBundle } from './helpers.mjs'

test('[story-engine] 导个大纲（Markdown / JSON）准确拆解为互动章节扑克牌', () => {
  const md = [
    '# 为什么天空是蓝色的',
    '',
    '## 一束白光出发',
    '太阳光看起来是白的，其实藏着彩虹光谱。',
    '',
    '## 撞进大气微粒',
    '蓝色短波被空气分子四处弹射散开。',
    '',
    '## 穹顶染上蔚蓝',
    '抬头看见的蓝天，正是光线舞蹈的回声。',
  ].join('\n')

  const parsed = parseStoryImport({ text: md, fileName: 'sky.md', targetKind: 'outline', styleId: 'concept_morph' })
  assert.equal(parsed.ok, true)
  assert.equal(parsed.kind, 'outline')
  assert.equal(parsed.data.title, '为什么天空是蓝色的')
  assert.equal(parsed.data.chapters.length, 3)
  assert.ok(parsed.data.chapters[1].summary.includes('短波'))

  const jsonParsed = parseStoryImport({
    text: JSON.stringify({ title: 'JSON大纲', hook: '超级钩子', chapters: [{ title: '第一章', mood: '炸裂', summary: '开场反转' }] }),
    fileName: 'outline.json',
    targetKind: 'outline',
  })
  assert.equal(jsonParsed.ok, true)
  assert.equal(jsonParsed.kind, 'outline')
  assert.equal(jsonParsed.data.chapters[0].title, '第一章')
})

test('[story-engine] 导个脚本兼容旧版 TREATMENT.md 分镜表并自动汇聚自然总时长', () => {
  const treatment = [
    '# 极光耳机发布片',
    '视觉主角：一枚半透明折光声学晶体',
    '主色盘：#070B14 #38BDF8 #F472B6',
    '',
    '| 片段 | 内容 | 时长 | 运镜 |',
    '|---|---|---|---|',
    '| S01 | 微距光核唤醒 | 0–3.5s | 缓慢推近 |',
    '| S02 | 透明腔体展开 | 3.5–8.5s | 环绕升起 |',
    '| S03 | 品牌宣言落版 | 8.5–12.0s | 拉远定格 |',
  ].join('\n')

  const parsed = parseStoryImport({ text: treatment, fileName: 'TREATMENT.md', targetKind: 'script' })
  assert.equal(parsed.ok, true)
  assert.equal(parsed.kind, 'script')
  assert.equal(parsed.source, 'treatment_table')
  assert.equal(parsed.data.scenes.length, 3)
  assert.equal(parsed.data.scenes[0].estSeconds, 3.5)
  assert.equal(parsed.data.scenes[1].estSeconds, 5)
  assert.equal(parsed.data.totalDuration, 12)
  assert.ok(parsed.data.visualWorld.includes('声学晶体'))
})

test('[story-engine] 卡片手改双向原子落盘零丢字，并完整嵌入下游提示词', async () => {
  const ws = mkdtempSync(join(tmpdir(), 'dca-story-sync-'))
  try {
    const editedOutline = {
      title: '我亲手改过的绝密片名',
      hook: '只有我改写过的开场钩子_12345',
      visualMotif: '一只会变成纸飞机的玻璃折纸鹤',
      palette: ['#101828', '#38BDF8', '#F472B6', '#F8FAFC'],
      chapters: [
        { id: 'c1', title: '序幕反转', mood: '惊喜', summary: '折纸鹤从书页里抖落微光飞出。', weight: 1 },
        { id: 'c2', title: '高空穿梭', mood: '自由', summary: '一镜到底穿过云层变成纸飞机。', weight: 1.5 },
      ],
    }

    const saved = saveStoryAsset(ws, 'outline', editedOutline)
    const disk = JSON.parse(readFileSync(saved.filePath, 'utf8'))
    assert.equal(disk.title, editedOutline.title)
    assert.equal(disk.hook, editedOutline.hook)
    assert.equal(disk.chapters[1].summary, editedOutline.chapters[1].summary)

    const loaded = readStoryAssets(ws)
    assert.deepEqual(loaded.outline, disk)

    const { tests } = await loadClientBundle()
    const prompt = tests.composeStagePrompt('script', {
      title: disk.title,
      styleId: 'apple_spatial',
      aspectRatio: '16:9',
      fps: 60,
      durationFeel: 'natural',
      ragEnabled: false,
      outline: disk,
    })
    assert.ok(prompt.includes('只有我改写过的开场钩子_12345'), '下游提示词必须原字不丢嵌入用户手改大纲')
    assert.ok(prompt.includes('一只会变成纸飞机的玻璃折纸鹤'))
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})
