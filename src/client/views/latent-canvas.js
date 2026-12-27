// ==========================================================================
// views/latent-canvas.js · 潜空间极光弥散显影过渡画布（Latent Diffusion Transition Canvas）
// --------------------------------------------------------------------------
// 用于 看大片舞台生成等待期、理大纲与磨脚本初次生成等待期：
//   - 固定画幅容器，绝不随内容跳动（CLS = 0）
//   - 由项目 palette 主题色驱动的 3 层慢速流动高斯极光晕染 + 微噪点质感 + 光学柔光扫掠
//   - 单调递增阻尼虚拟显影进度（8% -> 92%），随进度推移光晕向中心凝聚清晰
//   - 底部悬浮固定高度（34px）单行磨砂胶囊 + 2px 丝滑流光进度细线
// ==========================================================================

function resolveLatentPalette(proj) {
  var card = styleCardById(proj && proj.styleId)
  var snapPal = (proj && proj.styleSnapshot && Array.isArray(proj.styleSnapshot.palette) && proj.styleSnapshot.palette.length >= 3)
    ? proj.styleSnapshot.palette
    : null
  var raw = (proj && proj.outline && Array.isArray(proj.outline.palette) && proj.outline.palette.length >= 3)
    ? proj.outline.palette
    : (snapPal || card.palette)
  var c0 = raw[0] || '#070B14'
  var c1 = raw[2] || raw[1] || '#38BDF8'
  var c2 = raw[4] || raw[3] || '#F472B6'
  var c3 = raw[1] || '#6366F1'
  if (proj && proj.styleId === 'custom_dna' && hasContent(proj.customColor)) {
    c1 = proj.customColor
  }
  return [c0, c1, c2, c3]
}

function computeMonotonicLatentPercent(eventCount, timeStep, prevPct) {
  var evScore = Math.max(0, Number(eventCount) || 0)
  var tScore = Math.max(0, Number(timeStep) || 0)
  // Asymptotic curve smoothly mapping activity + gentle time ticks into [8, 92]
  var raw = 8 + 84 * (1 - Math.exp(-(evScore * 0.045 + tScore * 0.055)))
  var clamped = Math.max(8, Math.min(92, Math.round(raw)))
  return Math.max(Number(prevPct) || 8, clamped)
}

function LatentCanvasTransition(props) {
  var el = React.createElement
  var p = props || {}
  var proj = p.project || {}
  var liveTimeline = p.liveTimeline || {}
  var taskTree = p.taskTree || null
  var variant = p.variant || 'card' // 'stage' | 'card'
  var label = p.label || '正在为你构思画面意象…'
  var subtitle = p.subtitle || ''
  var hideEmbeddedTree = Boolean(p.hideEmbeddedTree)
  var palette = resolveLatentPalette(proj)
  var eventCount = Number(liveTimeline.eventCount || 0)

  var _tick = React.useState(0)
  var timeStep = _tick[0]
  var setTimeStep = _tick[1]

  var prevRef = React.useRef ? React.useRef(8) : { current: 8 }
  var rawPercent = computeMonotonicLatentPercent(eventCount, timeStep, prevRef.current)
  var hasTaskTree = Boolean(taskTree && taskTree.hasTree && Array.isArray(taskTree.nodes) && taskTree.nodes.length > 0)
  var percent = hasTaskTree && Number(taskTree.percent) > 0
    ? Math.max(rawPercent, Math.min(96, Number(taskTree.percent)))
    : rawPercent
  if (percent > prevRef.current) prevRef.current = percent

  React.useEffect(function () {
    if (typeof setInterval !== 'function') return undefined
    var timer = setInterval(function () {
      setTimeStep(function (n) { return n < 40 ? n + 1 : n })
    }, 900)
    return function () { clearInterval(timer) }
  }, [])

  // Converge blur & scale softly as virtual developing progresses from 8% -> 92%
  var norm = Math.max(0, Math.min(1, (percent - 8) / 84))
  var focusScale = Number((1.12 - norm * 0.14).toFixed(3))
  var coreOpacity = Number((0.34 + norm * 0.28).toFixed(3))

  var containerCls = 'dca-latent-canvas' + (variant === 'stage' ? ' dca-latent-stage' : ' dca-latent-card')

  var canvasEl = el('div', {
    className: containerCls,
    'data-latent-canvas': variant,
    'data-latent-progress': String(percent),
    style: {
      '--dca-lat-c1': palette[1],
      '--dca-lat-c2': palette[2],
      '--dca-lat-c3': palette[3],
    },
  },
    // 3 层低饱和慢速流动弥散光晕（仅限生成中画布容器内部）
    el('div', {
      className: 'dca-latent-aurora',
      style: { transform: 'scale(' + focusScale + ')', opacity: coreOpacity },
      'aria-hidden': 'true',
    },
      el('div', { className: 'dca-aurora-blob dca-aurora-blob-1', 'data-latent-blob': '1' }),
      el('div', { className: 'dca-aurora-blob dca-aurora-blob-2', 'data-latent-blob': '2' }),
      el('div', { className: 'dca-aurora-blob dca-aurora-blob-3', 'data-latent-blob': '3' })),

    // 细腻胶片微噪点纹理层
    el('div', { className: 'dca-latent-grain', 'aria-hidden': 'true' }),

    // 柔和斜向光学柔光扫掠
    el('div', { className: 'dca-latent-sheen', 'aria-hidden': 'true' }),

    // 居中静态提示语 + 固定高度 34px 磨砂显影胶囊
    el('div', { className: 'dca-latent-overlay' },
      el('div', { className: 'dca-latent-capsule', 'data-latent-capsule': 'true' },
        el('span', { className: 'dca-latent-spin', 'aria-hidden': 'true' },
          el(SvgMiniIcon, { name: 'sparkles', size: 14 })),
        el('span', { className: 'dca-latent-label' }, label),
        el('div', { className: 'dca-latent-progress-track', 'aria-hidden': 'true' },
          el('div', { className: 'dca-latent-progress-fill', style: { width: percent + '%' } }))),
      subtitle
        ? el('div', { className: 'dca-latent-sub' }, subtitle)
        : null,
      variant === 'stage' && hasTaskTree && !hideEmbeddedTree
        ? el('div', { className: 'dca-latent-stage-tree' },
          el(TaskTreeList, { taskTree: taskTree, compact: true }))
        : null))

  if (variant !== 'stage' && hasTaskTree) {
    return el('div', { className: 'dca-latent-stack' },
      canvasEl,
      el(TaskTreeList, { taskTree: taskTree, compact: true }))
  }
  return canvasEl
}
