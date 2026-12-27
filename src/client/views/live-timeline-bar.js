// ==========================================================================
// views/live-timeline-bar.js · 零抖动恒定高度（36px）静谧片场状态细条
// --------------------------------------------------------------------------
// 严格约束：
//   - 高度恒定 36px，flex-wrap: nowrap，overflow: hidden，严禁任何换行或高度跳变
//   - 严禁渲染流式思考文本（thought.text）与半截源代码窗（.dca-code-glass）
//   - 只安静呈现当前所处阶段短语与固定宽度状态徽章
// ==========================================================================

function resolveQuietPhaseLabel(t, proj, tl) {
  if (proj && proj.status === 'running') {
    var phase = (tl && tl.phase) || proj.activeStep || 'outline'
    if (proj.stageReady || phase === 'polish') return t('live.phasePolish')
    if (phase === 'outline') return t('live.phaseOutline')
    if (phase === 'script') return t('live.phaseScript')
    return t('live.phaseStage')
  }
  if (proj && proj.exportJob && proj.exportJob.status === 'running') {
    return t('live.autoExporting', { pct: Number(proj.exportJob.percent || 0) })
  }
  if (proj && proj.finalVideo) return t('live.idleMp4Ready')
  return t('live.idle')
}

function LiveTimelineBar(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state
  var proj = props.project
  var tl = state.liveTimeline || {}
  var visual = tl.visualInspectionEvents || {}
  var isRunning = proj.status === 'running'
  var isExporting = Boolean(proj.exportJob && proj.exportJob.status === 'running')
  var isActive = isRunning || isExporting
  var framesCount = Array.isArray(proj.frames) ? proj.frames.length : 0
  var statusLabel = resolveQuietPhaseLabel(t, proj, tl)

  return el('div', {
    className: 'dca-pulse-bar',
    'data-live-pulse': isActive ? 'active' : 'idle',
  },
    el('div', { className: 'dca-pulse-row' },
      el('span', { className: isActive ? 'dca-live-dot' : 'dca-idle-dot', 'aria-hidden': 'true' }),
      el('span', {
        className: 'dca-pulse-status' + (isActive ? '' : ' dca-pulse-muted'),
        'data-live-phase': isRunning ? (tl.phase || proj.activeStep || 'running') : (isExporting ? 'exporting' : 'idle'),
        title: statusLabel,
      }, statusLabel),

      el('div', { className: 'dca-pulse-meta' },
        (proj.modelSelection && (proj.modelSelection.modelName || proj.modelSelection.model))
          ? el('span', {
            className: 'dca-pulse-chip',
            'data-active-model-chip': 'true',
            title: (proj.modelSelection.providerName ? (proj.modelSelection.providerName + ' / ') : '')
              + (proj.modelSelection.modelName || proj.modelSelection.model)
              + (proj.modelSelection.reasoningEffort ? (' · ' + proj.modelSelection.reasoningEffort) : ''),
          },
            el(SvgMiniIcon, { name: 'cpu', size: 12 }),
            el('span', { className: 'dca-chip-label' }, proj.modelSelection.modelName || proj.modelSelection.model))
          : null,
        isRunning && visual.active
          ? el('span', {
            className: 'dca-pulse-chip dca-pulse-chip-brand',
            'data-live-visual': 'true',
            title: t('live.inspecting') + (visual.latestLabel ? ('：' + visual.latestLabel) : ''),
          },
            el(SvgMiniIcon, { name: 'action-eye', size: 12 }),
            el('span', { className: 'dca-chip-label' }, t('live.inspecting') + (visual.latestLabel ? ('：' + visual.latestLabel) : '')))
          : null,
        proj.stageReady
          ? el('span', { className: 'dca-pulse-chip', title: '放映厅已就绪' },
            el(SvgMiniIcon, { name: 'clapper', size: 12 }),
            el('span', { className: 'dca-chip-label' }, '放映厅已就绪'))
          : null,
        framesCount > 0
          ? el('span', { className: 'dca-pulse-chip', title: '已显影 ' + framesCount + ' 帧' },
            el(SvgMiniIcon, { name: 'filmstrip', size: 12 }),
            el('span', { className: 'dca-chip-label' }, '已显影 '),
            el('span', null, String(framesCount)),
            el('span', { className: 'dca-chip-label' }, ' 帧'))
          : null)))
}
