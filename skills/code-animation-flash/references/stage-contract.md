# `window.__STAGE__` v2.0 最小物理契约

所有在 `stage/index.html` 中构建的代码动画只需在 `window` 上暴露：

| 字段 | 类型 | 说明 |
|---|---|---|
| `version` | `2` | 固定为 `2` |
| `title` | `string` | 短片标题 |
| `duration` | `number` | 总时长（秒，必须 `> 0`） |
| `fps` | `number` | 目标帧率（默认 `60` 或 `30`） |
| `width` / `height` | `number` | 设计画幅像素（如 `1920` × `1080`） |
| `acts` | `Array<{id,title,start,end,color?}>` | 分幕区间，驱动播放器彩色章节进度条 |
| `seek(t)` | `(t: number) => number` | 纯时间函数，同步绘制精确 `t` 秒画面，100% 幂等 |
| `play()` | `() => void` | 开始播放 |
| `pause()` | `() => void` | 暂停播放 |

宿主伺服 HTML 时会自动注入幂等 `postMessage` 桥接脚本（`dca:stage:cmd` ⇄ `dca:stage:tick`），即便手写原生 WebGL2 / Three.js 舞台也能获得毫秒级拖拽跳帧体验。
