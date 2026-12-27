// ============================================================================
// dsh-code-animation v2.0 · Host 半（Cordis 插件入口）
// ----------------------------------------------------------------------------
// 注册受鉴权的本地宿主路由：工作区实时显影 NDJSON 流、安全舞台静态伺服、
// 故事资产双向同步保存、版本时光机、多帧快拍校验与高清 MP4 后台压制，
// 同时 100% 保留 /code-animation/api/pack/* 以兼容 dsh-code-film-study 生态。
// ============================================================================
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHostRuntime } from './host-core.js'

export const name = 'dsh-code-animation'
export const inject = ['webServer', 'connection']

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function apply(ctx) {
  const runtime = createHostRuntime({ rootDir: ROOT_DIR, ctx })
  const routes = runtime.createRoutes()

  for (const route of routes) {
    try {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ctx.webServer.register(route), `code-animation: ${route.path}`)
      } else {
        ctx.webServer.register(route)
      }
    } catch (err) {
      console.error(`dsh-code-animation: 路由注册失败 (${route.path}):`, err)
    }
  }
}
