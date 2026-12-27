#!/usr/bin/env node
// ============================================================================
// tools/build/bundle_client.mjs · 零第三方依赖确定性客户端拼接打包器
// ----------------------------------------------------------------------------
// 用法：
//   node tools/build/bundle_client.mjs          # 编译输出 lib/client.js 并做语法/槽位门禁检查
//   node tools/build/bundle_client.mjs --check  # 仅校验 lib/client.js 与 src/client/* 零漂移
// ============================================================================
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUTPUT_PATH = join(ROOT_DIR, 'lib', 'client.js')

export const CLIENT_MANIFEST = [
  'src/client/constants.js',
  'src/client/i18n.js',
  'src/client/live-timeline.js',
  'src/client/prompt-composer.js',
  'src/client/store.js',
  'src/client/controller.js',
  'src/client/styles.js',
  'src/client/icons.js',
  'src/client/views/task-tree-card.js',
  'src/client/views/latent-canvas.js',
  'src/client/views/launchpad.js',
  'src/client/views/live-timeline-bar.js',
  'src/client/views/outline-deck.js',
  'src/client/views/script-board.js',
  'src/client/views/stage-theater.js',
  'src/client/panel.js',
]

const PROMPT_FILES = {
  ideateOutline: 'prompts/01-ideate-outline.md',
  outlineToScript: 'prompts/02-outline-to-script.md',
  scriptToStage: 'prompts/03-script-to-stage.md',
  fastTrackDirect: 'prompts/04-fast-track-direct.md',
  pinpointRevision: 'prompts/05-pinpoint-revision.md',
}

const HEADER = `// ============================================================================
// dsh-code-animation v2.0 · 灵感片场 Client 半
// 由 tools/build/bundle_client.mjs 从 src/client/* + prompts/*.md 确定性生成，请勿直接手改！
// ============================================================================
window.__ModuleLoader__.load({
  id: 'dsh-code-animation',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    var React = (function () {
      try {
        return typeof require === 'function' ? require('react') : undefined
      } catch (_err) {
        return undefined
      }
    })()
    if (React !== undefined && React !== null && typeof React.createElement !== 'function') React = undefined
`

const FOOTER = `    return module.exports
  },
})
`

function indentBody(source) {
  return source
    .replace(/\r\n/g, '\n')
    .trimEnd()
    .split('\n')
    .map((line) => (line.length > 0 ? `    ${line}` : ''))
    .join('\n')
}

function buildEmbeddedPrompts(rootDir) {
  const dict = {}
  for (const [key, rel] of Object.entries(PROMPT_FILES)) {
    const full = join(rootDir, rel)
    if (!existsSync(full)) {
      throw new Error(`Missing prompt template: ${rel}`)
    }
    dict[key] = readFileSync(full, 'utf8').replace(/\r\n/g, '\n').trim()
  }
  return `    // --- embedded prompt templates SSOT ---\n    var __DCA_PROMPTS__ = ${JSON.stringify(dict, null, 2).replace(/\n/g, '\n    ')}\n`
}

export function generateClientBundle(rootDir = ROOT_DIR) {
  const parts = [HEADER, '\n', buildEmbeddedPrompts(rootDir)]
  for (const rel of CLIENT_MANIFEST) {
    const full = join(rootDir, rel)
    if (!existsSync(full)) {
      throw new Error(`Missing client module: ${rel}`)
    }
    const raw = readFileSync(full, 'utf8')
    parts.push(`\n    // --- module: ${rel} ---\n${indentBody(raw)}\n`)
  }
  parts.push(FOOTER)
  return parts.join('')
}

function verifySlotInjections(source) {
  const found = [...source.matchAll(/\.inject\(\s*(["'`])([^"'`]+)\1/g)].map((m) => m[2])
  const unique = [...new Set(found)]
  const expected = ['sidebar.panellist', 'main']
  if (JSON.stringify(unique) !== JSON.stringify(expected)) {
    throw new Error(`Slot inject mismatch! Expected ${JSON.stringify(expected)}, got ${JSON.stringify(unique)}`)
  }
}

function main() {
  const checkOnly = process.argv.includes('--check')
  const generated = generateClientBundle(ROOT_DIR)
  verifySlotInjections(generated)

  if (checkOnly) {
    const current = existsSync(OUTPUT_PATH) ? readFileSync(OUTPUT_PATH, 'utf8') : ''
    if (current !== generated) {
      console.error('lib/client.js is out of sync with src/client/* or prompts/*.md. Run: npm run build:client')
      process.exit(1)
    }
    console.log(`OK: lib/client.js matches src/client/* (${CLIENT_MANIFEST.length} modules, ${generated.split('\n').length} lines, slots verified)`)
    return
  }

  writeFileSync(OUTPUT_PATH, generated, 'utf8')
  const syntax = spawnSync(process.execPath, ['--check', OUTPUT_PATH], { encoding: 'utf8' })
  if (syntax.status !== 0) {
    console.error(`Generated lib/client.js failed syntax check:\n${syntax.stderr || syntax.stdout}`)
    process.exit(1)
  }
  console.log(`Built lib/client.js from ${CLIENT_MANIFEST.length} modules (${generated.split('\n').length} lines, syntax OK, slots verified)`)
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main()
}
