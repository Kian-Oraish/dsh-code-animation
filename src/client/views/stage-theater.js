// ==========================================================================
// views/stage-theater.js · 看大片 —— 潜空间弥散显影 + 实时热播放映厅 + 多帧胶片带 + 定帧批注
// ==========================================================================

var ACT_COLORS = ['#6366f1', '#0ea5e9', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6']
var SAFE_ACT_ACCENTS = ['#3b82f6', '#14b8a6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4']

function normalizeReadableActAccent(rawColor, theme, fallbackIdx) {
  var fallback = SAFE_ACT_ACCENTS[(Math.abs(Math.floor(Number(fallbackIdx) || 0))) % SAFE_ACT_ACCENTS.length]
  var candidate = typeof rawColor === 'string' ? rawColor.trim() : ''
  var validHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(candidate)
  var chosen = validHex ? candidate : fallback
  var rgb = hexToRgb(chosen)
  var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
  if ((hsl.s < 0.12 && hsl.l > 0.78) || hsl.l < 0.15 || hsl.l > 0.92) {
    rgb = hexToRgb(fallback)
    hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
  }
  var isDark = theme === 'dark'
  var l = isDark
    ? Math.max(0.54, Math.min(0.72, hsl.l))
    : Math.max(0.34, Math.min(0.52, hsl.l))
  var s = Math.max(0.45, hsl.s)
  return hslToHex(hsl.h, s, l)
}

function StageTheaterView(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state
  var proj = props.project
  var controller = props.controller
  var theme = props.theme || detectHostTheme()

  var iframeRef = React.useRef ? React.useRef(null) : { current: null }
  var _tick = React.useState({ currentTime: 0, duration: 12, playing: true, rate: 1, muted: false, audioUnlocked: false, hasAudio: false, acts: [] })
  var tick = _tick[0]
  var setTick = _tick[1]

  var _pinOpen = React.useState(false)
  var pinOpen = _pinOpen[0]
  var setPinOpen = _pinOpen[1]

  var _pinNote = React.useState('')
  var pinNote = _pinNote[0]
  var setPinNote = _pinNote[1]

  var _pinTime = React.useState(0)
  var pinTime = _pinTime[0]
  var setPinTime = _pinTime[1]

  React.useEffect(function () {
    if (typeof window === 'undefined') return undefined
    function onMsg(ev) {
      var d = ev && ev.data
      if (!d || d.type !== 'dca:stage:tick') return
      setTick({
        currentTime: Number(d.currentTime || 0),
        duration: Number(d.duration || 12) || 12,
        playing: Boolean(d.playing),
        rate: Number(d.rate || 1) || 1,
        muted: Boolean(d.muted),
        audioUnlocked: Boolean(d.audioUnlocked),
        hasAudio: Boolean(d.hasAudio),
        acts: Array.isArray(d.acts) ? d.acts : [],
      })
    }
    window.addEventListener('message', onMsg)
    return function () { window.removeEventListener('message', onMsg) }
  }, [])

  function sendStageCmd(cmd, extra) {
    var win = iframeRef.current && iframeRef.current.contentWindow
    if (!win || typeof win.postMessage !== 'function') return
    try { win.postMessage(Object.assign({ type: 'dca:stage:cmd', cmd: cmd }, extra || {}), '*') } catch (e) { /* noop */ }
  }

  var scriptScenes = (proj.script && Array.isArray(proj.script.scenes))
    ? proj.script.scenes.filter(function (sc) { return sc && typeof sc === 'object' && !Array.isArray(sc) })
    : []
  var acts = (Array.isArray(tick.acts) && tick.acts.length > 0)
    ? tick.acts.filter(function (a) { return a && typeof a === 'object' })
    : (scriptScenes.length > 0
      ? (function () {
        var cursor = 0
        return scriptScenes.map(function (sc, i) {
          var dur = Number(sc.estSeconds)
          if (!isFinite(dur) || dur <= 0) dur = 4
          var start = cursor
          cursor += dur
          return { id: safeText(sc.id, '') || ('act-' + i), title: safeText(sc.chapterTitle, '') || ('幕 ' + (i + 1)), start: start, end: cursor, color: ACT_COLORS[i % ACT_COLORS.length] }
        })
      })()
      : [{ id: 'a1', title: '开场', start: 0, end: 4, color: '#6366f1' }, { id: 'a2', title: '展开', start: 4, end: 8, color: '#0ea5e9' }, { id: 'a3', title: '落版', start: 8, end: 12, color: '#ec4899' }])
  if (acts.length === 0) acts = [{ id: 'a1', title: '开场', start: 0, end: 4, color: '#6366f1' }]

  var totalDuration = Number(tick.duration || (proj.script && proj.script.totalDuration) || acts[acts.length - 1].end || 12)
  var progressPct = Math.max(0, Math.min(100, (tick.currentTime / Math.max(0.1, totalDuration)) * 100))
  var tl = state.liveTimeline || {}
  var visual = tl.visualInspectionEvents || {}
  var frames = Array.isArray(proj.frames)
    ? proj.frames.filter(function (f) { return f && typeof f === 'object' && !Array.isArray(f) })
    : []
  var slotCount = Math.max(8, frames.length)

  var screenCls = 'dca-screen-wrap' + (proj.aspectRatio === '9:16' ? ' dca-screen-portrait' : (proj.aspectRatio === '1:1' ? ' dca-screen-square' : ''))

  function findActTitleAt(timeSec) {
    for (var i = 0; i < acts.length; i += 1) {
      if (timeSec >= acts[i].start && timeSec <= acts[i].end) return acts[i].title || ('第 ' + (i + 1) + ' 幕')
    }
    return ''
  }

  function findClosestFrameRel(timeSec) {
    var best = null
    var bestDist = Infinity
    for (var i = 0; i < frames.length; i += 1) {
      var d = Math.abs(Number(frames[i].timeSec || 0) - timeSec)
      if (d < bestDist) { bestDist = d; best = frames[i] }
    }
    return best ? best.rel : ''
  }

  function openPinpoint() {
    sendStageCmd('pause')
    setPinTime(tick.currentTime)
    setPinOpen(true)
  }

  function submitPinpoint() {
    if (!hasContent(pinNote)) return
    var note = pinNote
    setPinOpen(false)
    setPinNote('')
    controller.submitPinpointRevision({
      timeSec: pinTime,
      actTitle: findActTitleAt(pinTime),
      frameRel: findClosestFrameRel(pinTime),
      note: note,
    })
  }

  var theaterCls = 'dca-theater' + (proj.stageReady ? ' dca-theater-live' : ' dca-theater-waiting')
  var isNonWideStage = proj.aspectRatio === '9:16' || proj.aspectRatio === '1:1'
  var hasStageTaskTree = Boolean(state.taskTree && state.taskTree.hasTree && Array.isArray(state.taskTree.nodes) && state.taskTree.nodes.length > 0)
  var useSplitWaiting = !proj.stageReady && isNonWideStage && hasStageTaskTree

  var screenWrapEl = el('div', { className: screenCls, 'data-stage-screen': proj.stageReady ? 'live' : 'waiting' },
    proj.stageReady && hasContent(proj.entryUrl)
      ? el('iframe', {
        ref: iframeRef,
        key: proj.entryUrl,
        className: 'dca-iframe dca-denoise-reveal',
        'data-stage-iframe': 'true',
        src: proj.entryUrl,
        title: safeText(proj.title, 'stage preview') || 'stage preview',
        sandbox: 'allow-scripts allow-same-origin',
      })
      : el(LatentCanvasTransition, {
        variant: 'stage',
        project: proj,
        liveTimeline: tl,
        taskTree: state.taskTree,
        hideEmbeddedTree: useSplitWaiting,
        label: proj.status === 'running' ? t('stage.waitingTitle') : t('stage.emptyTitle'),
        subtitle: proj.status === 'running' ? t('stage.waitingSub') : t('stage.emptySub'),
      }),

    proj.stageReady && proj.status === 'running'
      ? el('div', { className: 'dca-polishing-badge', 'data-polishing-badge': 'true' },
        el('span', { className: 'dca-latent-spin', 'aria-hidden': 'true' },
          el(SvgMiniIcon, { name: 'sparkles', size: 12 })),
        el('span', null, t('stage.polishingBadge')))
      : null)

  var stageAreaEl = useSplitWaiting
    ? el('div', {
      className: 'dca-stage-wait-split' + (proj.aspectRatio === '9:16' ? ' dca-stage-wait-portrait' : ' dca-stage-wait-square'),
      'data-stage-wait-layout': 'split',
    },
      screenWrapEl,
      el('aside', { className: 'dca-stage-wait-side', 'data-stage-wait-side': 'true' },
        el(TaskTreeList, { taskTree: state.taskTree, compact: true })))
    : screenWrapEl

  return el('div', { className: theaterCls, 'data-step-view': 'stage' },
    // 主放映厅（未就绪时居中呈现潜空间弥散显影画布 + 任务树；竖/方形自动分栏解耦；就绪后舒展至全屏高屏占比！）
    stageAreaEl,

    // 专业剪辑台统一语义分幕进度条 + 播控栏
    el('div', { className: 'dca-controls' },
      el('div', {
        className: 'dca-timeline-track',
        'data-stage-timeline': 'true',
        onClick: function (e) {
          if (!e || !e.currentTarget || typeof e.currentTarget.getBoundingClientRect !== 'function') return
          var rect = e.currentTarget.getBoundingClientRect()
          var u = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
          var targetT = u * totalDuration
          setTick(function (prev) { return Object.assign({}, prev, { currentTime: targetT }) })
          sendStageCmd('seek', { time: targetT })
        },
      },
        acts.map(function (act, idx) {
          var actStart = Number(act.start || 0)
          var actEnd = Number(act.end || actStart + 4)
          var actSpan = Math.max(0.1, actEnd - actStart)
          var wPct = Math.max(8, (actSpan / Math.max(0.1, totalDuration)) * 100)
          var isLast = idx === acts.length - 1
          var isActiveAct = tick.currentTime >= actStart && (isLast ? tick.currentTime <= actEnd + 0.05 : tick.currentTime < actEnd)
          var fillPct = 0
          if (tick.currentTime >= actEnd) fillPct = 100
          else if (tick.currentTime > actStart) fillPct = Math.max(0, Math.min(100, ((tick.currentTime - actStart) / actSpan) * 100))
          var safeAccent = normalizeReadableActAccent(act.color || ACT_COLORS[idx % ACT_COLORS.length], theme, idx)
          var isClimaxAct = Boolean(scriptScenes[idx] && scriptScenes[idx].isClimax)
          return el('div', {
            key: act.id || idx,
            className: 'dca-timeline-act' + (isActiveAct ? ' dca-timeline-act-active' : ''),
            'data-timeline-act': String(idx),
            'data-act-active': isActiveAct ? 'true' : 'false',
            style: { width: wPct + '%', '--dca-act-accent': safeAccent },
            title: act.title,
          },
            el('span', { className: 'dca-timeline-act-dot', style: { background: safeAccent }, 'aria-hidden': 'true' }),
            el('span', { className: 'dca-timeline-act-label' }, act.title),
            isClimaxAct
              ? el('span', { className: 'dca-timeline-act-climax', 'data-act-climax-dot': 'true', 'aria-hidden': 'true' })
              : null,
            fillPct > 0
              ? el('span', { className: 'dca-timeline-act-fill', style: { width: fillPct + '%', background: safeAccent }, 'aria-hidden': 'true' })
              : null)
        }),
        el('div', { className: 'dca-timeline-head', style: { left: progressPct + '%' } })),
      el('div', { className: 'dca-ctrl-row' },
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-sm',
          disabled: !proj.stageReady,
          title: tick.playing ? t('stage.pause') : t('stage.play'),
          'aria-label': tick.playing ? t('stage.pause') : t('stage.play'),
          onClick: function () {
            if (!tick.playing && !tick.muted) sendStageCmd('unlockAudio')
            sendStageCmd(tick.playing ? 'pause' : 'play')
          },
        }, el(SvgMiniIcon, { name: tick.playing ? 'pause' : 'play', size: 12 }), el('span', { className: 'dca-ctrl-label' }, tick.playing ? t('stage.pause') : t('stage.play'))),
        el('span', { className: 'dca-tc' }, formatTimecode(tick.currentTime) + ' / ' + formatTimecode(totalDuration)),
        el('button', {
          type: 'button',
          className: 'dca-pill' + (tick.rate === 0.5 ? ' dca-pill-on' : ''),
          title: tick.rate === 0.5 ? '切换为 1x 播放速度' : '切换为 0.5x 慢放',
          onClick: function () { sendStageCmd('rate', { rate: tick.rate === 0.5 ? 1 : 0.5 }) },
        }, tick.rate === 0.5 ? '0.5x' : '1x'),
        (function () {
          var needsUnlock = proj.soundEnabled !== false && proj.stageReady && !tick.muted && !tick.audioUnlocked && (tick.hasAudio || proj.audioReady)
          var soundCls = 'dca-pill' + (!tick.muted ? ' dca-pill-on' : '') + (needsUnlock ? ' dca-pill-unlock' : '')
          var soundLabel = needsUnlock ? t('stage.soundUnlock') : (tick.muted ? t('stage.soundOff') : t('stage.soundOn'))
          var soundTip = needsUnlock ? t('stage.soundUnlockTip') : (tick.muted ? t('stage.soundEnableTip') : t('stage.soundMuteTip'))
          return el('button', {
            type: 'button',
            className: soundCls,
            'data-stage-sound-btn': 'true',
            'data-audio-unlock-pending': needsUnlock ? 'true' : undefined,
            title: soundTip,
            'aria-label': soundTip,
            onClick: function () {
              if (needsUnlock) {
                sendStageCmd('unlockAudio')
                sendStageCmd('mute', { muted: false })
              } else {
                var nextMuted = !tick.muted
                if (!nextMuted) sendStageCmd('unlockAudio')
                sendStageCmd('mute', { muted: nextMuted })
              }
            },
          },
            el(SvgMiniIcon, { name: tick.muted ? 'volume-off' : 'volume-on', size: 12 }),
            el('span', { className: 'dca-ctrl-label' }, soundLabel))
        })(),
        el('span', { style: { flex: '1 1 auto' } }),
        proj.finalVideo
          ? el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-sm dca-mp4-ready-btn',
            'data-theater-download-mp4': 'true',
            title: t('top.mp4DownloadTip'),
            'aria-label': t('top.mp4DownloadTip'),
            onClick: function () { controller.downloadFinalVideo() },
          }, el(SvgMiniIcon, { name: 'video-export', size: 12 }), el('span', { className: 'dca-ctrl-label' }, t('top.mp4Ready')))
          : null,
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-sm',
          'data-pinpoint-open': 'true',
          disabled: !proj.stageReady,
          title: t('stage.pinpointBtn'),
          'aria-label': t('stage.pinpointBtn'),
          onClick: openPinpoint,
        }, el(SvgMiniIcon, { name: 'pin-note', size: 13 }), el('span', { className: 'dca-ctrl-label' }, t('stage.pinpointBtn'))))),

    // 定帧导演批注浮层
    pinOpen
      ? el('div', { className: 'dca-sticky', 'data-pinpoint-sticky': 'true' },
        el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
          el('strong', { style: { fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '6px' } },
            el(SvgMiniIcon, { name: 'pin-note', size: 13 }),
            el('span', null, t('stage.pinpointTitle') + ' · @ ' + formatTimecode(pinTime) + (findActTitleAt(pinTime) ? (' · ' + findActTitleAt(pinTime)) : ''))),
          el('button', { type: 'button', className: 'dca-btn dca-btn-ghost dca-btn-sm', onClick: function () { setPinOpen(false) } }, t('stage.cancel'))),
        el('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
          PINPOINT_QUICK_CHIPS.map(function (chip) {
            return el('button', {
              key: chip.id,
              type: 'button',
              className: 'dca-pill',
              'data-pinpoint-chip': chip.id,
              onClick: function () { setPinNote(chip.prompt) },
            }, chip.label)
          })),
        el('div', { style: { display: 'flex', gap: '8px' } },
          el('input', {
            className: 'dca-input',
            'data-pinpoint-input': 'true',
            value: pinNote,
            placeholder: t('stage.pinpointPlaceholder'),
            onChange: function (e) { setPinNote(e.target.value) },
            onKeyDown: function (e) {
              if (e && e.key === 'Enter') {
                if (typeof e.preventDefault === 'function') e.preventDefault()
                submitPinpoint()
              }
            },
          }),
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-primary dca-btn-sm',
            'data-pinpoint-submit': 'true',
            onClick: submitPinpoint,
          }, t('stage.pinpointSend'))))
      : null,

    // 多帧逐格显影胶片带（Live Filmstrip）
    el('div', { className: 'dca-filmstrip-box', 'data-live-filmstrip': 'true' },
      el('div', { className: 'dca-filmstrip-head' },
        el('span', { className: 'dca-filmstrip-title' },
          el(SvgMiniIcon, { name: 'filmstrip', size: 14 }),
          el('span', null, t('stage.filmstripTitle') + (frames.length > 0 ? (' (' + frames.length + '/' + slotCount + ')') : (' · ' + t('stage.filmstripWaiting'))))),
        proj.stageReady
          ? el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-ghost dca-btn-sm',
            title: t('stage.refreshFrames'),
            'aria-label': t('stage.refreshFrames'),
            onClick: function () { controller.triggerVerifyFrames() },
          }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', { className: 'dca-ctrl-label' }, t('stage.refreshFrames')))
          : null),
      el('div', { className: 'dca-filmstrip-row' },
        Array.from({ length: slotCount }).map(function (_, i) {
          var idx = i + 1
          var frame = null
          for (var j = 0; j < frames.length; j += 1) {
            if (frames[j].index === idx) { frame = frames[j]; break }
          }
          var isInspected = Boolean(visual.active && visual.activeFrameIndex === idx)
          if (!frame) {
            return el('div', { key: 'skel-' + idx, className: 'dca-frame-tile', 'data-frame-slot': 'pending-' + idx },
              el('div', { className: 'dca-frame-skel' }),
              el('div', { className: 'dca-frame-meta' }, el('span', null, '#' + String(idx).padStart(2, '0')), el('span', null, '…')))
          }
          var frameRel = safeText(frame.rel, '') || ('frame-' + frame.index)
          var imgUrl = state.frameUrls && state.frameUrls[frameRel] ? state.frameUrls[frameRel] : ''
          return el('button', {
            key: frameRel,
            type: 'button',
            className: 'dca-frame-tile' + (isInspected ? ' dca-frame-inspect' : ''),
            'data-frame-ready': String(frame.index || idx),
            onClick: function () {
              setTick(function (prev) { return Object.assign({}, prev, { currentTime: Number(frame.timeSec || 0) }) })
              sendStageCmd('seek', { time: Number(frame.timeSec || 0) })
            },
          },
            imgUrl
              ? el('img', { className: 'dca-frame-img', src: imgUrl, alt: 'frame ' + (frame.index || idx) })
              : el('div', { className: 'dca-frame-skel' }),
            el('div', { className: 'dca-frame-meta' },
              el('span', null, '#' + String(frame.index || idx).padStart(2, '0')),
              el('span', null, formatTimecode(frame.timeSec))))
        }))))
}
