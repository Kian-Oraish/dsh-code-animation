// ==========================================================================
// icons.js · 统一线性几何矢量图标库（Lucide / SF 级）与画风卡微缩艺术头图
// ==========================================================================

function CodeAnimationIcon(props) {
  var el = React.createElement
  var size = props && typeof props.size === 'number' ? props.size : 18
  var active = props && props.active === true
  var color = active
    ? 'var(--dsw-alias-brand-primary,#6366f1)'
    : 'var(--dsw-alias-label-secondary,#64748b)'
  return el('svg', {
    viewBox: '0 0 36 36',
    width: size,
    height: size,
    'aria-hidden': 'true',
    focusable: 'false',
    style: { display: 'block', flex: 'none', color: color },
  },
    el('rect', { x: 5, y: 7, width: 26, height: 19, rx: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 2.3 }),
    el('path', { d: 'M14.5 12.2L23.2 16.5L14.5 20.8Z', fill: 'currentColor' }),
    el('path', { d: 'M9 29.5H27', stroke: 'currentColor', strokeWidth: 2.3, strokeLinecap: 'round' }),
    el('circle', { cx: 21.5, cy: 29.5, r: 2.4, fill: 'currentColor' }))
}

function SvgMiniIcon(props) {
  var el = React.createElement
  var p = props || {}
  var name = p.name || 'sparkles'
  var size = typeof p.size === 'number' ? p.size : 14
  var baseStyle = Object.assign({ display: 'block', flex: 'none' }, p.style || {})
  var base = {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: typeof p.strokeWidth === 'number' ? p.strokeWidth : 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: p.className || undefined,
    style: baseStyle,
    'aria-hidden': 'true',
    focusable: 'false',
  }

  switch (name) {
    case 'bulb':
      return el('svg', base,
        el('path', { d: 'M9 18h6' }),
        el('path', { d: 'M10 22h4' }),
        el('path', { d: 'M12 2a7 7 0 0 0-4 12.7c.6.4 1 1.1 1 1.8V17h6v-.5c0-.7.4-1.4 1-1.8A7 7 0 0 0 12 2z' }))

    case 'list-tree':
      return el('svg', base,
        el('path', { d: 'M21 12h-8' }),
        el('path', { d: 'M21 6H8' }),
        el('path', { d: 'M21 18h-8' }),
        el('path', { d: 'M3 6v4c0 1.1.9 2 2 2h3' }),
        el('path', { d: 'M3 10v6c0 1.1.9 2 2 2h3' }))

    case 'clapper':
      return el('svg', base,
        el('path', { d: 'M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z' }),
        el('path', { d: 'm6.2 5.3 3.1 3.9' }),
        el('path', { d: 'm12.4 3.4 3.1 4' }),
        el('path', { d: 'M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z' }))

    case 'paperclip':
      return el('svg', base,
        el('path', { d: 'm21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48' }))

    case 'upload':
      return el('svg', base,
        el('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
        el('polyline', { points: '17 8 12 3 7 8' }),
        el('line', { x1: 12, y1: 3, x2: 12, y2: 15 }))

    case 'dice':
      return el('svg', base,
        el('rect', { x: 3, y: 3, width: 18, height: 18, rx: 4 }),
        el('circle', { cx: 8.5, cy: 8.5, r: 0.9, fill: 'currentColor' }),
        el('circle', { cx: 15.5, cy: 8.5, r: 0.9, fill: 'currentColor' }),
        el('circle', { cx: 12, cy: 12, r: 0.9, fill: 'currentColor' }),
        el('circle', { cx: 8.5, cy: 15.5, r: 0.9, fill: 'currentColor' }),
        el('circle', { cx: 15.5, cy: 15.5, r: 0.9, fill: 'currentColor' }))

    case 'folder':
      return el('svg', base,
        el('path', { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' }))

    case 'sliders':
      return el('svg', base,
        el('line', { x1: 4, y1: 21, x2: 4, y2: 14 }),
        el('line', { x1: 4, y1: 10, x2: 4, y2: 3 }),
        el('line', { x1: 12, y1: 21, x2: 12, y2: 12 }),
        el('line', { x1: 12, y1: 8, x2: 12, y2: 3 }),
        el('line', { x1: 20, y1: 21, x2: 20, y2: 16 }),
        el('line', { x1: 20, y1: 12, x2: 20, y2: 3 }),
        el('line', { x1: 2, y1: 14, x2: 6, y2: 14 }),
        el('line', { x1: 10, y1: 8, x2: 14, y2: 8 }),
        el('line', { x1: 18, y1: 16, x2: 22, y2: 16 }))

    case 'rocket':
      return el('svg', base,
        el('path', { d: 'M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z' }),
        el('path', { d: 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z' }),
        el('path', { d: 'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0' }),
        el('path', { d: 'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5' }))

    case 'compass':
      return el('svg', base,
        el('circle', { cx: 12, cy: 12, r: 9 }),
        el('polygon', { points: '16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76' }))

    case 'layers':
      return el('svg', base,
        el('polygon', { points: '12 2 2 7 12 12 22 7 12 2' }),
        el('polyline', { points: '2 17 12 22 22 17' }),
        el('polyline', { points: '2 12 12 17 22 12' }))

    case 'bookmark':
      return el('svg', base,
        el('path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' }))

    case 'bookmark-filled':
      return el('svg', base,
        el('path', { d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z', fill: 'currentColor' }))

    case 'sparkles':
    case 'spark':
      return el('svg', base,
        el('path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' }),
        el('path', { d: 'M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z' }))

    case 'music':
      return el('svg', base,
        el('path', { d: 'M9 18V5l12-2v13' }),
        el('circle', { cx: 6, cy: 18, r: 3 }),
        el('circle', { cx: 18, cy: 16, r: 3 }))

    case 'camera':
      return el('svg', base,
        el('path', { d: 'm16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5' }),
        el('rect', { x: 2, y: 6, width: 14, height: 12, rx: 2 }))

    case 'quote':
      return el('svg', base,
        el('path', { d: 'M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4' }),
        el('path', { d: 'M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4' }))

    case 'transition':
      return el('svg', base,
        el('path', { d: 'M4 16c4 0 5-8 9-8h7' }),
        el('polyline', { points: '17 5 20 8 17 11' }),
        el('path', { d: 'M4 8c4 0 5 8 9 8h7' }),
        el('polyline', { points: '17 13 20 16 17 19' }))

    case 'action-eye':
      return el('svg', base,
        el('path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z' }),
        el('circle', { cx: 12, cy: 12, r: 3 }))

    case 'edit':
      return el('svg', base,
        el('path', { d: 'M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z' }),
        el('path', { d: 'm15 5 4 4' }))

    case 'check':
      return el('svg', base,
        el('polyline', { points: '20 6 9 17 4 12' }))

    case 'check-circle':
      return el('svg', base,
        el('circle', { cx: 12, cy: 12, r: 9 }),
        el('polyline', { points: '9 12.5 11.2 14.7 15.5 9.8' }))

    case 'plus':
      return el('svg', base,
        el('line', { x1: 12, y1: 5, x2: 12, y2: 19 }),
        el('line', { x1: 5, y1: 12, x2: 19, y2: 12 }))

    case 'trash':
      return el('svg', base,
        el('path', { d: 'M3 6h18' }),
        el('path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }),
        el('path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }))

    case 'close':
      return el('svg', base,
        el('line', { x1: 18, y1: 6, x2: 6, y2: 18 }),
        el('line', { x1: 6, y1: 6, x2: 18, y2: 18 }))

    case 'arrow-up':
      return el('svg', base,
        el('line', { x1: 12, y1: 19, x2: 12, y2: 5 }),
        el('polyline', { points: '6 11 12 5 18 11' }))

    case 'arrow-down':
      return el('svg', base,
        el('line', { x1: 12, y1: 5, x2: 12, y2: 19 }),
        el('polyline', { points: '6 13 12 19 18 13' }))

    case 'arrow-left':
      return el('svg', base,
        el('line', { x1: 19, y1: 12, x2: 5, y2: 12 }),
        el('polyline', { points: '11 6 5 12 11 18' }))

    case 'arrow-right':
      return el('svg', base,
        el('line', { x1: 5, y1: 12, x2: 19, y2: 12 }),
        el('polyline', { points: '13 6 19 12 13 18' }))

    case 'chevron-right':
      return el('svg', base,
        el('polyline', { points: '9 18 15 12 9 6' }))

    case 'chevron-left':
      return el('svg', base,
        el('polyline', { points: '15 18 9 12 15 6' }))

    case 'chevron-down':
      return el('svg', base,
        el('polyline', { points: '6 9 12 15 18 9' }))

    case 'lock':
      return el('svg', base,
        el('rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }),
        el('path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }))

    case 'chevrons-right':
      return el('svg', base,
        el('polyline', { points: '6 17 11 12 6 7' }),
        el('polyline', { points: '13 17 18 12 13 7' }))

    case 'chevrons-left':
      return el('svg', base,
        el('polyline', { points: '11 17 6 12 11 7' }),
        el('polyline', { points: '18 17 13 12 18 7' }))

    case 'history':
    case 'clock':
    case 'timeline':
      return el('svg', base,
        el('path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }),
        el('polyline', { points: '3 3 3 8 8 8' }),
        el('polyline', { points: '12 7 12 12 15.5 14' }))

    case 'download':
    case 'video-export':
      return el('svg', base,
        el('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
        el('polyline', { points: '7 10 12 15 17 10' }),
        el('line', { x1: 12, y1: 15, x2: 12, y2: 3 }))

    case 'play':
      return el('svg', base,
        el('polygon', { points: '6 4 20 12 6 20 6 4', fill: 'currentColor', stroke: 'none' }))

    case 'pause':
      return el('svg', base,
        el('rect', { x: 6, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }),
        el('rect', { x: 14, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor', stroke: 'none' }))

    case 'volume-on':
      return el('svg', base,
        el('polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }),
        el('path', { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' }),
        el('path', { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' }))

    case 'volume-off':
      return el('svg', base,
        el('polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }),
        el('line', { x1: 22, y1: 9, x2: 16, y2: 15 }),
        el('line', { x1: 16, y1: 9, x2: 22, y2: 15 }))

    case 'pin-note':
      return el('svg', base,
        el('line', { x1: 12, y1: 17, x2: 12, y2: 22 }),
        el('path', { d: 'M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z' }))

    case 'filmstrip':
    case 'film':
      return el('svg', base,
        el('rect', { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
        el('line', { x1: 7, y1: 4, x2: 7, y2: 20 }),
        el('line', { x1: 17, y1: 4, x2: 17, y2: 20 }),
        el('line', { x1: 2, y1: 9, x2: 7, y2: 9 }),
        el('line', { x1: 2, y1: 15, x2: 7, y2: 15 }),
        el('line', { x1: 17, y1: 9, x2: 22, y2: 9 }),
        el('line', { x1: 17, y1: 15, x2: 22, y2: 15 }))

    case 'refresh':
      return el('svg', base,
        el('path', { d: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }),
        el('polyline', { points: '3 3 3 8 8 8' }),
        el('path', { d: 'M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16' }),
        el('polyline', { points: '16 16 21 16 21 21' }))

    case 'chat':
      return el('svg', base,
        el('path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }))

    case 'code':
      return el('svg', base,
        el('polyline', { points: '16 18 22 12 16 6' }),
        el('polyline', { points: '8 6 2 12 8 18' }))

    case 'cpu':
      return el('svg', base,
        el('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }),
        el('rect', { x: 9, y: 9, width: 6, height: 6, rx: 1 }),
        el('path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }))

    case 'search':
      return el('svg', base,
        el('circle', { cx: 11, cy: 11, r: 7 }),
        el('line', { x1: 20, y1: 20, x2: 16.2, y2: 16.2 }))

    case 'target':
      return el('svg', base,
        el('circle', { cx: 12, cy: 12, r: 9 }),
        el('circle', { cx: 12, cy: 12, r: 5 }),
        el('circle', { cx: 12, cy: 12, r: 1.5, fill: 'currentColor' }))

    case 'star':
      return el('svg', base,
        el('polygon', { points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }))

    default:
      return el('svg', base,
        el('path', { d: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z' }))
  }
}

var SvgIcon = SvgMiniIcon

function VibeStyleMiniArt(props) {
  var el = React.createElement
  var pr = props || {}
  var id = pr.id || ''
  var rawPal = Array.isArray(pr.palette) ? pr.palette : []
  var p = [
    rawPal[0] || '#070B14',
    rawPal[1] || '#162038',
    rawPal[2] || '#38BDF8',
    rawPal[3] || '#E2E8F0',
    rawPal[4] || '#F472B6',
  ]
  var archetype = pr.archetype || ''
  if (!archetype) {
    if (id === 'apple_spatial') archetype = 'bento_spring'
    else if (id === 'precision_geek') archetype = 'linear_beam'
    else if (id === 'kinetic_editorial') archetype = 'kinetic_type'
    else if (id === 'concept_morph') archetype = 'topo_geometry'
    else if (id === 'shader_cinema') archetype = 'liquid_chrome'
    else archetype = 'ink_kintsugi'
  }
  var uid = String(pr.uid || id || archetype).replace(/[^a-zA-Z0-9_-]/g, '')
  var gid = 'vmg-' + uid
  var common = {
    viewBox: '0 0 160 64',
    width: '100%',
    height: '100%',
    preserveAspectRatio: 'xMidYMid slice',
    className: 'dca-vibe-svg',
    'data-vibe-archetype': archetype,
    'aria-hidden': 'true',
  }

  // Keep classic custom_dna three-overlapping-circle mark when no explicit non-default archetype is passed
  if (id === 'custom_dna' && !pr.archetype) {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('circle', { cx: 54, cy: 32, r: 16, fill: p[2], fillOpacity: 0.65, className: 'dca-vm-slide' }),
      el('circle', { cx: 86, cy: 32, r: 16, fill: p[3], fillOpacity: 0.65, className: 'dca-vm-bounce' }),
      el('circle', { cx: 108, cy: 32, r: 11, fill: '#fff', fillOpacity: 0.25, stroke: '#fff', strokeDasharray: '3 2', strokeWidth: 1.5, className: 'dca-vm-orbit' }))
  }

  if (archetype === 'bento_spring') {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('rect', { x: 10, y: 8, width: 66, height: 48, rx: 7, fill: p[1], stroke: p[3], strokeOpacity: 0.22, strokeWidth: 0.8 }),
      el('circle', { cx: 43, cy: 32, r: 13, fill: p[2], fillOpacity: 0.88, className: 'dca-vm-spring' }),
      el('circle', { cx: 43, cy: 32, r: 6, fill: p[3], fillOpacity: 0.9 }),
      el('rect', { x: 82, y: 8, width: 68, height: 21, rx: 6, fill: p[1], stroke: p[2], strokeOpacity: 0.45, strokeWidth: 0.8, className: 'dca-vm-slide' }),
      el('rect', { x: 90, y: 15, width: 32, height: 6, rx: 3, fill: p[3], fillOpacity: 0.78 }),
      el('rect', { x: 82, y: 35, width: 31, height: 21, rx: 6, fill: p[2], fillOpacity: 0.28, stroke: p[2], strokeWidth: 0.8 }),
      el('rect', { x: 119, y: 35, width: 31, height: 21, rx: 6, fill: p[4], fillOpacity: 0.76, className: 'dca-vm-bounce' }))
  }

  if (archetype === 'linear_beam') {
    return el('svg', common,
      el('defs', null,
        el('linearGradient', { id: gid + '-lb', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0 }),
          el('stop', { offset: '50%', stopColor: p[2], stopOpacity: 0.85 }),
          el('stop', { offset: '100%', stopColor: p[4], stopOpacity: 0 }))),
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('path', { d: 'M0 16H160M0 32H160M0 48H160M32 0V64M64 0V64M96 0V64M128 0V64', stroke: p[3], strokeOpacity: 0.12, strokeWidth: 0.8 }),
      el('line', { x1: 12, y1: 58, x2: 148, y2: 6, stroke: 'url(#' + gid + '-lb)', strokeWidth: 3, className: 'dca-vm-beam' }),
      el('rect', { x: 40, y: 16, width: 36, height: 32, rx: 6, fill: p[1], stroke: p[2], strokeWidth: 1.2, className: 'dca-vm-spring' }),
      el('rect', { x: 84, y: 12, width: 34, height: 40, rx: 6, fill: p[1], stroke: p[4], strokeWidth: 1.2, className: 'dca-vm-slide' }),
      el('circle', { cx: 80, cy: 32, r: 4, fill: p[3], className: 'dca-vm-bounce' }))
  }

  if (archetype === 'dot_matrix') {
    var dots = []
    for (var row = 0; row < 4; row += 1) {
      for (var col = 0; col < 10; col += 1) {
        var active = (row === 1 && col >= 2 && col <= 4) || (row === 2 && col >= 3 && col <= 5)
        dots.push(el('circle', {
          key: row + '-' + col,
          cx: 18 + col * 10,
          cy: 14 + row * 12,
          r: active ? 2.4 : 1.5,
          fill: active ? p[2] : p[4],
          fillOpacity: active ? 0.95 : 0.32,
        }))
      }
    }
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('g', null, dots),
      el('g', { className: 'dca-vm-dial' },
        el('circle', { cx: 132, cy: 32, r: 17, fill: p[1], stroke: p[4], strokeOpacity: 0.45, strokeWidth: 1 }),
        el('circle', { cx: 132, cy: 32, r: 11, fill: p[0], fillOpacity: 0.14, stroke: p[2], strokeWidth: 1.4 }),
        el('line', { x1: 132, y1: 32, x2: 132, y2: 19, stroke: p[2], strokeWidth: 2, strokeLinecap: 'round' })),
      el('rect', { x: 14, y: 54, width: 52, height: 3, rx: 1.5, fill: p[2], fillOpacity: 0.85, className: 'dca-vm-slide' }))
  }

  if (archetype === 'riso_grain') {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('circle', { cx: 56, cy: 34, r: 18, fill: p[2], fillOpacity: 0.72, className: 'dca-vm-slide' }),
      el('circle', { cx: 63, cy: 30, r: 18, fill: p[3], fillOpacity: 0.56, className: 'dca-vm-bounce' }),
      el('rect', { x: 90, y: 14, width: 42, height: 36, rx: 8, fill: p[4], fillOpacity: 0.84, transform: 'rotate(-6 111 32)', className: 'dca-vm-spring' }),
      el('rect', { x: 95, y: 18, width: 42, height: 36, rx: 8, fill: 'none', stroke: p[1], strokeWidth: 1.4, transform: 'rotate(4 116 36)' }),
      el('circle', { cx: 28, cy: 16, r: 2.2, fill: p[1], fillOpacity: 0.32 }),
      el('circle', { cx: 146, cy: 50, r: 2, fill: p[2], fillOpacity: 0.45 }))
  }

  if (archetype === 'kinetic_type') {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('rect', { x: 10, y: 9, width: 76, height: 22, rx: 4, fill: p[2], transform: 'rotate(-3 48 20)', className: 'dca-vm-slide' }),
      el('rect', { x: 60, y: 31, width: 90, height: 24, rx: 4, fill: p[1], transform: 'rotate(2 105 43)', className: 'dca-vm-spring' }),
      el('rect', { x: 20, y: 16, width: 42, height: 6, rx: 3, fill: p[0], fillOpacity: 0.88, transform: 'rotate(-3 41 19)' }),
      el('rect', { x: 74, y: 40, width: 58, height: 6, rx: 3, fill: p[0], fillOpacity: 0.82, transform: 'rotate(2 103 43)' }),
      el('circle', { cx: 132, cy: 16, r: 8, fill: p[3], className: 'dca-vm-bounce' }),
      el('rect', { x: 16, y: 41, width: 32, height: 11, rx: 3, fill: p[4] }))
  }

  if (archetype === 'topo_geometry') {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('path', { d: 'M12 52 Q52 12 80 34 T148 16', fill: 'none', stroke: p[2], strokeOpacity: 0.45, strokeWidth: 1.2 }),
      el('path', { d: 'M12 32 H148 M80 6 V58', stroke: p[3], strokeOpacity: 0.22, strokeWidth: 0.8, strokeDasharray: '2 3' }),
      el('circle', { cx: 34, cy: 32, r: 12, fill: p[2], fillOpacity: 0.88, className: 'dca-vm-spring' }),
      el('path', { d: 'M48 32 C62 12, 82 52, 98 32', fill: 'none', stroke: p[3], strokeWidth: 2, strokeDasharray: '3 3', className: 'dca-vm-beam' }),
      el('polygon', { points: '80,17 95,45 65,45', fill: p[3], fillOpacity: 0.88, className: 'dca-vm-orbit' }),
      el('rect', { x: 114, y: 20, width: 24, height: 24, rx: 6, fill: p[4], fillOpacity: 0.9, className: 'dca-vm-bounce' }))
  }

  if (archetype === 'iso_diorama') {
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('path', { d: 'M16 46 L80 16 L144 46 L80 74 Z', fill: p[1], fillOpacity: 0.2 }),
      el('g', { className: 'dca-vm-spring' },
        el('polygon', { points: '80,10 102,21 80,32 58,21', fill: p[3], fillOpacity: 0.94 }),
        el('polygon', { points: '58,21 80,32 80,53 58,42', fill: p[2], fillOpacity: 0.88 }),
        el('polygon', { points: '102,21 80,32 80,53 102,42', fill: p[1], fillOpacity: 0.92 })),
      el('g', { className: 'dca-vm-bounce' },
        el('polygon', { points: '44,28 58,35 44,42 30,35', fill: p[4], fillOpacity: 0.92 }),
        el('polygon', { points: '30,35 44,42 44,56 30,49', fill: p[2], fillOpacity: 0.55 }),
        el('polygon', { points: '58,35 44,42 44,56 58,49', fill: p[1], fillOpacity: 0.72 })),
      el('g', { className: 'dca-vm-slide' },
        el('polygon', { points: '116,26 132,34 116,42 100,34', fill: p[2], fillOpacity: 0.9 }),
        el('polygon', { points: '100,34 116,42 116,56 100,48', fill: p[4], fillOpacity: 0.74 }),
        el('polygon', { points: '132,34 116,42 116,56 132,48', fill: p[1], fillOpacity: 0.85 })))
  }

  if (archetype === 'liquid_chrome') {
    return el('svg', common,
      el('defs', null,
        el('linearGradient', { id: gid + '-lc', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
          el('stop', { offset: '0%', stopColor: p[0] }),
          el('stop', { offset: '55%', stopColor: p[1] }),
          el('stop', { offset: '100%', stopColor: p[0] })),
        el('radialGradient', { id: gid + '-lco', cx: '36%', cy: '34%', r: '62%' },
          el('stop', { offset: '0%', stopColor: p[4], stopOpacity: 0.95 }),
          el('stop', { offset: '45%', stopColor: p[2], stopOpacity: 0.75 }),
          el('stop', { offset: '85%', stopColor: p[3], stopOpacity: 0.45 }),
          el('stop', { offset: '100%', stopColor: p[1], stopOpacity: 0.1 }))),
      el('rect', { width: 160, height: 64, fill: 'url(#' + gid + '-lc)' }),
      el('path', { d: 'M0 44 C38 14, 84 58, 122 20 C140 6, 152 24, 160 16', fill: 'none', stroke: p[2], strokeWidth: 2, strokeOpacity: 0.75, className: 'dca-vm-beam' }),
      el('path', { d: 'M0 52 C42 28, 92 60, 160 28', fill: 'none', stroke: p[3], strokeWidth: 1.6, strokeOpacity: 0.7 }),
      el('ellipse', { cx: 80, cy: 32, rx: 24, ry: 18, fill: 'url(#' + gid + '-lco)', className: 'dca-vm-spring' }),
      el('circle', { cx: 118, cy: 20, r: 4, fill: p[4], fillOpacity: 0.9, className: 'dca-vm-bounce' }))
  }

  if (archetype === 'film_shutter') {
    var holes = [10, 32, 54, 76, 98, 120, 142]
    return el('svg', common,
      el('rect', { width: 160, height: 64, fill: p[0] }),
      el('rect', { x: 0, y: 0, width: 160, height: 9, fill: p[1], fillOpacity: 0.8 }),
      el('rect', { x: 0, y: 55, width: 160, height: 9, fill: p[1], fillOpacity: 0.8 }),
      el('g', null, holes.map(function (x, hi) {
        return el('rect', { key: 't' + hi, x: x, y: 2.5, width: 8, height: 4, rx: 1, fill: p[4], fillOpacity: 0.32 })
      })),
      el('g', null, holes.map(function (x, hi) {
        return el('rect', { key: 'b' + hi, x: x, y: 57.5, width: 8, height: 4, rx: 1, fill: p[4], fillOpacity: 0.32 })
      })),
      el('circle', { cx: 80, cy: 32, r: 16, fill: 'none', stroke: p[2], strokeWidth: 1.4, className: 'dca-vm-dial' }),
      el('circle', { cx: 80, cy: 32, r: 8, fill: p[2], fillOpacity: 0.85, className: 'dca-vm-spring' }),
      el('rect', { x: 18, y: 18, width: 26, height: 28, rx: 2, fill: p[3], fillOpacity: 0.35, className: 'dca-vm-slide' }),
      el('rect', { x: 116, y: 18, width: 26, height: 28, rx: 2, fill: p[4], fillOpacity: 0.28, className: 'dca-vm-slide' }))
  }

  // ink_kintsugi (default art archetype)
  return el('svg', common,
    el('rect', { width: 160, height: 64, fill: p[0] }),
    el('circle', { cx: 48, cy: 36, r: 22, fill: p[3], fillOpacity: 0.26, className: 'dca-vm-spring' }),
    el('path', { d: 'M12 46 Q46 18 78 36 T146 18', fill: 'none', stroke: p[2], strokeWidth: 2, strokeLinecap: 'round', className: 'dca-vm-beam' }),
    el('path', { d: 'M34 52 Q82 28 134 44', fill: 'none', stroke: p[1], strokeOpacity: 0.36, strokeWidth: 1.2, className: 'dca-vm-slide' }),
    el('circle', { cx: 122, cy: 26, r: 10, fill: p[1], fillOpacity: 0.16, className: 'dca-vm-bounce' }),
    el('rect', { x: 118, y: 22, width: 8, height: 8, rx: 1.5, fill: p[4], fillOpacity: 0.9 }))
}

function StyleMiniArt(props) {
  return VibeStyleMiniArt(props)
}

function SparkVisualRefArt(props) {
  var el = React.createElement
  var pr = props || {}
  var comp = pr.composition || 'orbital_rings'
  var rawPal = Array.isArray(pr.palette) ? pr.palette : []
  var p = [
    rawPal[0] || '#090D16',
    rawPal[1] || '#162033',
    rawPal[2] || '#38BDF8',
    rawPal[3] || '#E2E8F0',
    rawPal[4] || '#F472B6',
  ]
  var uid = String(pr.uid || comp).replace(/[^a-zA-Z0-9_-]/g, '')
  var gid = 'spg-' + uid
  var common = {
    viewBox: '0 0 240 112',
    width: '100%',
    height: '100%',
    preserveAspectRatio: 'xMidYMid slice',
    className: 'dca-spark-svg',
    'data-spark-composition': comp,
    'aria-hidden': 'true',
  }

  if (comp === 'domino_cascade') {
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('line', { x1: 18, y1: 90, x2: 222, y2: 90, stroke: p[3], strokeOpacity: 0.22, strokeWidth: 1 }),
      el('path', { d: 'M38 42 Q120 12 204 54', fill: 'none', stroke: p[4], strokeOpacity: 0.55, strokeWidth: 1.4, strokeDasharray: '4 4', className: 'dca-art-drift' }),
      el('g', null,
        el('rect', { x: 34, y: 40, width: 16, height: 48, rx: 3, fill: p[1], stroke: p[3], strokeOpacity: 0.28, transform: 'rotate(-24 42 88)' }),
        el('rect', { x: 64, y: 36, width: 16, height: 52, rx: 3, fill: p[2], fillOpacity: 0.82, transform: 'rotate(-16 72 88)' }),
        el('rect', { x: 96, y: 32, width: 17, height: 56, rx: 3, fill: p[4], fillOpacity: 0.85, transform: 'rotate(-8 104 88)' }),
        el('rect', { x: 129, y: 30, width: 18, height: 58, rx: 3, fill: p[3], fillOpacity: 0.9, transform: 'rotate(-1 138 88)' }),
        el('rect', { x: 162, y: 34, width: 17, height: 54, rx: 3, fill: p[2], fillOpacity: 0.65, transform: 'rotate(5 170 88)' }),
        el('rect', { x: 192, y: 42, width: 15, height: 46, rx: 3, fill: p[1], stroke: p[2], strokeWidth: 1.2, transform: 'rotate(10 199 88)' })),
      el('circle', { cx: 36, cy: 36, r: 6, fill: p[4], className: 'dca-art-pulse' }))
  }

  if (comp === 'fluid_nebula') {
    return el('svg', common,
      el('defs', null,
        el('radialGradient', { id: gid + '-a', cx: '34%', cy: '44%', r: '48%' },
          el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0.88 }),
          el('stop', { offset: '100%', stopColor: p[2], stopOpacity: 0 })),
        el('radialGradient', { id: gid + '-b', cx: '68%', cy: '56%', r: '44%' },
          el('stop', { offset: '0%', stopColor: p[4], stopOpacity: 0.72 }),
          el('stop', { offset: '100%', stopColor: p[4], stopOpacity: 0 }))),
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-a)', className: 'dca-art-pulse' }),
      el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-b)' }),
      el('path', { d: 'M-10 74 C50 28, 118 98, 180 42 C208 16, 226 36, 250 22', fill: 'none', stroke: p[3], strokeOpacity: 0.5, strokeWidth: 1.5, className: 'dca-art-drift' }),
      el('path', { d: 'M-10 88 C62 56, 130 102, 200 60 C222 46, 236 52, 250 44', fill: 'none', stroke: p[2], strokeOpacity: 0.65, strokeWidth: 1.2 }),
      el('circle', { cx: 88, cy: 48, r: 16, fill: p[3], fillOpacity: 0.16, stroke: p[3], strokeOpacity: 0.45, strokeWidth: 1 }),
      el('circle', { cx: 88, cy: 48, r: 6, fill: p[3], fillOpacity: 0.92 }),
      el('circle', { cx: 164, cy: 62, r: 4, fill: p[4], fillOpacity: 0.9 }),
      el('circle', { cx: 140, cy: 30, r: 2.5, fill: p[3], fillOpacity: 0.7 }))
  }

  if (comp === 'isometric_bloom') {
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('path', { d: 'M20 78 L120 30 L220 78 L120 124 Z', fill: p[1], fillOpacity: 0.32 }),
      el('path', { d: 'M46 72 L120 36 L194 72 L120 108 Z', fill: 'none', stroke: p[3], strokeOpacity: 0.22, strokeWidth: 1, strokeDasharray: '3 3' }),
      // back tower
      el('polygon', { points: '120,24 148,38 120,52 92,38', fill: p[3], fillOpacity: 0.92 }),
      el('polygon', { points: '92,38 120,52 120,86 92,72', fill: p[2], fillOpacity: 0.85 }),
      el('polygon', { points: '148,38 120,52 120,86 148,72', fill: p[1], fillOpacity: 0.92 }),
      // left block
      el('polygon', { points: '78,52 98,62 78,72 58,62', fill: p[4], fillOpacity: 0.9 }),
      el('polygon', { points: '58,62 78,72 78,94 58,84', fill: p[2], fillOpacity: 0.5 }),
      el('polygon', { points: '98,62 78,72 78,94 98,84', fill: p[1], fillOpacity: 0.72 }),
      // right block
      el('polygon', { points: '162,48 184,59 162,70 140,59', fill: p[2], fillOpacity: 0.95 }),
      el('polygon', { points: '140,59 162,70 162,92 140,81', fill: p[4], fillOpacity: 0.7 }),
      el('polygon', { points: '184,59 162,70 162,92 184,81', fill: p[1], fillOpacity: 0.85 }),
      el('circle', { cx: 120, cy: 20, r: 3.5, fill: p[4], className: 'dca-art-pulse' }))
  }

  if (comp === 'kinetic_poster') {
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('rect', { x: 14, y: 12, width: 118, height: 34, rx: 6, fill: p[2], transform: 'rotate(-3 73 29)', className: 'dca-art-drift' }),
      el('rect', { x: 96, y: 50, width: 126, height: 38, rx: 7, fill: p[1], transform: 'rotate(2 159 69)' }),
      el('rect', { x: 26, y: 66, width: 62, height: 26, rx: 5, fill: p[4], transform: 'rotate(-2 57 79)' }),
      el('circle', { cx: 186, cy: 26, r: 15, fill: p[3], className: 'dca-art-pulse' }),
      el('rect', { x: 28, y: 24, width: 58, height: 8, rx: 4, fill: p[0], fillOpacity: 0.85, transform: 'rotate(-3 57 28)' }),
      el('rect', { x: 114, y: 64, width: 78, height: 8, rx: 4, fill: p[0], fillOpacity: 0.82, transform: 'rotate(2 153 68)' }),
      el('path', { d: 'M148 16 L160 36 L136 36 Z', fill: p[1], fillOpacity: 0.85 }))
  }

  if (comp === 'infinite_tunnel') {
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('line', { x1: 0, y1: 0, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
      el('line', { x1: 240, y1: 0, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
      el('line', { x1: 0, y1: 112, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
      el('line', { x1: 240, y1: 112, x2: 120, y2: 56, stroke: p[3], strokeOpacity: 0.16, strokeWidth: 1 }),
      el('rect', { x: 22, y: 12, width: 196, height: 88, rx: 14, fill: 'none', stroke: p[1], strokeWidth: 2 }),
      el('rect', { x: 48, y: 23, width: 144, height: 66, rx: 11, fill: 'none', stroke: p[2], strokeOpacity: 0.52, strokeWidth: 1.8 }),
      el('rect', { x: 74, y: 34, width: 92, height: 44, rx: 9, fill: 'none', stroke: p[4], strokeOpacity: 0.72, strokeWidth: 1.6, className: 'dca-art-drift' }),
      el('rect', { x: 96, y: 44, width: 48, height: 24, rx: 6, fill: p[2], fillOpacity: 0.25, stroke: p[3], strokeWidth: 1.4 }),
      el('circle', { cx: 120, cy: 56, r: 5.5, fill: p[3], className: 'dca-art-pulse' }))
  }

  if (comp === 'wave_spectrum') {
    var bars = [18, 34, 24, 52, 68, 42, 74, 48, 32, 60, 38, 22, 46, 26]
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('path', { d: 'M0 58 Q60 18 120 58 T240 58', fill: 'none', stroke: p[4], strokeOpacity: 0.55, strokeWidth: 1.6, className: 'dca-art-drift' }),
      el('g', null, bars.map(function (h, i) {
        var x = 22 + i * 14.5
        return el('rect', {
          key: i,
          x: x,
          y: 58 - h / 2,
          width: 7,
          height: h,
          rx: 3.5,
          fill: i % 3 === 0 ? p[4] : (i % 2 === 0 ? p[2] : p[3]),
          fillOpacity: i % 2 === 0 ? 0.9 : 0.55,
        })
      })),
      el('line', { x1: 12, y1: 58, x2: 228, y2: 58, stroke: p[3], strokeOpacity: 0.26, strokeWidth: 1 }))
  }

  if (comp === 'origami_morph') {
    return el('svg', common,
      el('rect', { width: 240, height: 112, fill: p[0] }),
      el('path', { d: 'M46 58 C84 18, 152 96, 196 46', fill: 'none', stroke: p[3], strokeOpacity: 0.45, strokeWidth: 1.5, strokeDasharray: '4 3', className: 'dca-art-drift' }),
      el('circle', { cx: 48, cy: 56, r: 16, fill: p[2], fillOpacity: 0.88 }),
      el('polygon', { points: '118,22 146,74 90,74', fill: p[4], fillOpacity: 0.86 }),
      el('polygon', { points: '118,22 146,74 118,62', fill: p[1], fillOpacity: 0.35 }),
      el('rect', { x: 170, y: 34, width: 34, height: 34, rx: 7, fill: p[3], fillOpacity: 0.9, transform: 'rotate(14 187 51)', className: 'dca-art-pulse' }),
      el('circle', { cx: 118, cy: 62, r: 3.5, fill: p[0] }))
  }

  // orbital_rings (default)
  return el('svg', common,
    el('defs', null,
      el('radialGradient', { id: gid + '-o', cx: '50%', cy: '50%', r: '52%' },
        el('stop', { offset: '0%', stopColor: p[2], stopOpacity: 0.58 }),
        el('stop', { offset: '62%', stopColor: p[1], stopOpacity: 0.45 }),
        el('stop', { offset: '100%', stopColor: p[0], stopOpacity: 0 }))),
    el('rect', { width: 240, height: 112, fill: p[0] }),
    el('rect', { width: 240, height: 112, fill: 'url(#' + gid + '-o)' }),
    el('ellipse', { cx: 120, cy: 58, rx: 84, ry: 22, fill: 'none', stroke: p[2], strokeOpacity: 0.48, strokeWidth: 1.4, transform: 'rotate(-10 120 58)' }),
    el('ellipse', { cx: 120, cy: 58, rx: 56, ry: 16, fill: 'none', stroke: p[4], strokeOpacity: 0.6, strokeWidth: 1.4, strokeDasharray: '6 4', transform: 'rotate(16 120 58)', className: 'dca-art-drift' }),
    el('circle', { cx: 120, cy: 58, r: 17, fill: p[3], fillOpacity: 0.92, className: 'dca-art-pulse' }),
    el('circle', { cx: 120, cy: 58, r: 8, fill: p[2], fillOpacity: 0.9 }),
    el('circle', { cx: 186, cy: 40, r: 5, fill: p[4] }),
    el('circle', { cx: 68, cy: 76, r: 3.5, fill: p[2] }))
}
