// ==========================================================================
// panel.js · 双栏互动片场工作台 + DSH 0.3.0 原生轨迹时间线解锁 + 槽位挂载
// --------------------------------------------------------------------------
// 严格合规：
//   - 全文件仅有两处槽位注入：sidebar.panellist 与 main
//   - 私有子槽 'code-animation.stage-chat' 通过 main.children 声明并 register
//   - 右栏顶角提供「对话 / 轨迹时间线」纯 SVG 胶囊切换，轨迹视图带 ErrorBoundary 回退
// ==========================================================================

var activeController = null
var activeRightView = 'chat'

function useStoreValue(store) {
  var _s = React.useState(function () { return store.get() })
  var val = _s[0]
  var setVal = _s[1]
  React.useEffect(function () {
    setVal(store.get())
    return store.subscribe(function (next) { setVal(next) })
  }, [store])
  return val
}

function useElementWidth(ref) {
  var _w = React.useState(0)
  var width = _w[0]
  var setWidth = _w[1]
  React.useEffect(function () {
    var node = ref && ref.current ? ref.current : null
    if (!node) return undefined
    function measure() {
      try {
        if (typeof node.getBoundingClientRect === 'function') {
          var rect = node.getBoundingClientRect()
          if (rect && typeof rect.width === 'number') setWidth(Math.round(rect.width))
        }
      } catch (e) { /* noop */ }
    }
    measure()
    var ro = null
    if (typeof ResizeObserver === 'function') {
      try {
        ro = new ResizeObserver(function (entries) {
          var ent = entries && entries[0]
          if (ent && ent.contentRect && typeof ent.contentRect.width === 'number') {
            setWidth(Math.round(ent.contentRect.width))
          } else {
            measure()
          }
        })
        ro.observe(node)
      } catch (e) { ro = null }
    }
    var hasWin = typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    if (hasWin) window.addEventListener('resize', measure)
    return function () {
      if (ro && typeof ro.disconnect === 'function') ro.disconnect()
      if (hasWin && typeof window.removeEventListener === 'function') window.removeEventListener('resize', measure)
    }
  }, [])
  return width
}

function makeErrorBoundary(fallbackMessage, onRecover) {
  if (React === undefined || typeof React.Component !== 'function' || !React.Component.prototype) return null
  function Boundary(props) {
    React.Component.call(this, props)
    this.state = { failed: false, error: '' }
  }
  Boundary.prototype = Object.create(React.Component.prototype)
  Boundary.prototype.constructor = Boundary
  Boundary.getDerivedStateFromError = function (error) {
    return { failed: true, error: (error && error.message) || String(error || '') }
  }
  Boundary.prototype.componentDidCatch = function (error) {
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error('[dsh-code-animation] boundary caught:', error)
    }
    this.setState({ failed: true, error: (error && error.message) || String(error || '') })
    if (typeof onRecover === 'function') {
      try { onRecover(error) } catch (e) { /* noop */ }
    }
  }
  Boundary.prototype.render = function () {
    if (this.state.failed) {
      return React.createElement('div', { className: 'dca-chat-fallback', 'data-trajectory-fallback': 'true' },
        React.createElement('span', null, fallbackMessage || '视图暂不可用，已安全切回对话。'),
        this.state.error ? React.createElement('code', { style: { fontSize: '11px', opacity: 0.7 } }, this.state.error) : null)
    }
    return this.props.children
  }
  return Boundary
}

function makePanelErrorBoundary() {
  if (React === undefined || typeof React.Component !== 'function' || !React.Component.prototype) return null
  function PanelBoundary(props) {
    React.Component.call(this, props)
    this.state = { failed: false, error: '' }
  }
  PanelBoundary.prototype = Object.create(React.Component.prototype)
  PanelBoundary.prototype.constructor = PanelBoundary
  PanelBoundary.getDerivedStateFromError = function (error) {
    return { failed: true, error: (error && error.message) || String(error || '') }
  }
  PanelBoundary.prototype.componentDidCatch = function (error) {
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error('[dsh-code-animation] panel boundary caught:', error)
    }
    this.setState({ failed: true, error: (error && error.message) || String(error || '') })
  }
  PanelBoundary.prototype.render = function () {
    if (this.state.failed) {
      var self = this
      var el = React.createElement
      return el('div', { className: 'dca-panel-error', 'data-panel-error-boundary': 'true', role: 'alert' },
        el('div', { className: 'dca-panel-error-card' },
          el('strong', { style: { fontSize: '14px' } }, '灵感片场遇到了一点小状况'),
          el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', lineHeight: 1.55 } }, '已为你拦住异常，避免界面白屏。你可以重试当前画面，或回到启动台新建作品。'),
          this.state.error
            ? el('code', { className: 'dca-panel-error-detail' }, this.state.error)
            : null,
          el('div', { className: 'dca-panel-error-actions' },
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm dca-btn-primary',
              'data-panel-error-retry': 'true',
              onClick: function () {
                self.setState({ failed: false, error: '' })
                if (self.props && typeof self.props.onRetry === 'function') self.props.onRetry()
              },
            }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', null, '重试')),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-panel-error-home': 'true',
              onClick: function () {
                self.setState({ failed: false, error: '' })
                if (self.props && typeof self.props.onResetToLaunch === 'function') self.props.onResetToLaunch()
              },
            }, el(SvgMiniIcon, { name: 'arrow-left', size: 12 }), el('span', null, '回到灵感启动台')))))
    }
    return this.props.children
  }
  return PanelBoundary
}

function StageChatView(props) {
  if (!props || typeof props.renderSlot !== 'function') return null
  return props.renderSlot('conversation.session', { view: 'chat' })
}

function StageTrajectoryView(props) {
  if (!props || typeof props.renderSlot !== 'function') return null
  return props.renderSlot('conversation.session', { view: 'trajectory' })
}

function StageChatBody(props) {
  if (React === undefined) return null
  if (!props || typeof props.renderFactorySlot !== 'function') {
    return React.createElement('div', { className: 'dca-chat-fallback' }, '等待对话视图就绪…')
  }
  var requestedView = (props && props.view === 'trajectory') ? 'trajectory' : activeRightView
  var viewComp = requestedView === 'trajectory' ? StageTrajectoryView : StageChatView
  return props.renderFactorySlot(
    FACTORY_CONVERSATION,
    { variant: 'embedded', phase: 'active', hero: false },
    { slots: { views: viewComp } },
  )
}

function StudioWorkspaceView(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state
  var proj = props.project
  var controller = props.controller
  var renderSlot = props.renderSlot
  var SessionProvider = props.SessionProvider
  var ErrorBoundaryComp = props.ErrorBoundaryComp

  var _verOpen = React.useState(false)
  var verOpen = _verOpen[0]
  var setVerOpen = _verOpen[1]

  var _taskTreeOpen = React.useState(false)
  var taskTreeOpen = _taskTreeOpen[0]
  var setTaskTreeOpen = _taskTreeOpen[1]

  var _projMenuOpen = React.useState(false)
  var projMenuOpen = _projMenuOpen[0]
  var setProjMenuOpen = _projMenuOpen[1]

  var _trajErr = React.useState(false)
  var trajErr = _trajErr[0]
  var setTrajErr = _trajErr[1]

  var topbarRef = React.useRef ? React.useRef(null) : { current: null }
  var leftPaneRef = React.useRef ? React.useRef(null) : { current: null }
  var measuredTopW = useElementWidth(topbarRef)
  var measuredLeftW = useElementWidth(leftPaneRef)
  var effectivePanelW = measuredTopW || Number(props.panelWidth || 0)
  var topTier = props.widthTier || resolveWidthTier(effectivePanelW)
  var leftTier = props.leftWidthTier || (measuredLeftW > 0 ? resolveWidthTier(measuredLeftW) : (props.widthTier || resolveWidthTier(effectivePanelW)))
  var useOverlayDrawer = Boolean(props.isPanelNarrow) || (effectivePanelW > 0 && effectivePanelW < 720)
  var clampedRightW = (effectivePanelW >= 720)
    ? Math.min(state.rightWidth || 360, Math.max(260, Math.floor(effectivePanelW * 0.44)))
    : (state.rightWidth || 360)

  activeRightView = (state.rightView === 'trajectory' && !trajErr) ? 'trajectory' : 'chat'

  // 按 Esc 立即收起右侧对话抽屉与顶栏浮层，保持纯净无遮挡画布
  React.useEffect(function () {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    function onKeyDown(ev) {
      if (!ev || ev.key !== 'Escape') return
      setVerOpen(false)
      setTaskTreeOpen(false)
      setProjMenuOpen(false)
      if (!controller.store.get().rightCollapsed && typeof controller.setRightCollapsed === 'function') {
        controller.setRightCollapsed(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return function () { window.removeEventListener('keydown', onKeyDown) }
  }, [controller])

  var TrajBoundary = React.useMemo(function () {
    return makeErrorBoundary(t('right.trajectoryFallback'), function () {
      setTrajErr(true)
      controller.setRightView('chat')
    })
  }, [])

  function beginDragSplit(ev) {
    if (!ev || typeof window === 'undefined') return
    if (typeof ev.preventDefault === 'function') ev.preventDefault()
    var startX = ev.clientX
    var startW = state.rightWidth || 360
    function onMove(moveEv) {
      var delta = startX - moveEv.clientX
      controller.setRightWidth(startW + delta)
    }
    function onUp() {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  var exportJob = proj.exportJob
  var isExporting = Boolean(exportJob && exportJob.status === 'running')
  var versions = Array.isArray(proj.versions)
    ? proj.versions.filter(function (v) { return v && typeof v === 'object' && !Array.isArray(v) })
    : []

  var rightContent = null
  if (hasContent(proj.sessionId) && state.activeSessionRef !== null && typeof SessionProvider === 'function' && typeof renderSlot === 'function') {
    var innerSlot = renderSlot(STAGE_CHAT_SLOT, { view: activeRightView })
    var bound = el(SessionProvider, { key: proj.sessionId + ':' + activeRightView, session: state.activeSessionRef }, innerSlot)
    var Guard = activeRightView === 'trajectory' ? (TrajBoundary || ErrorBoundaryComp) : ErrorBoundaryComp
    rightContent = Guard ? el(Guard, { key: 'eb-' + activeRightView }, bound) : bound
  } else {
    rightContent = el('div', { className: 'dca-chat-fallback', 'data-chat-placeholder': 'true' },
      el('strong', { className: 'dca-chat-fallback-head' },
        el(SvgMiniIcon, { name: 'chat', size: 14 }),
        el('span', null, '导演协作台')),
      el('span', null, activeRightView === 'trajectory'
        ? '当对话启动后，这里将解锁 DSH 原生轨迹时间线视图。'
        : '随时可以在这里插话调整构思、节奏与画面细节。'))
  }

  var stepBody = null
  if (proj.activeStep === 'outline') {
    stepBody = el(OutlineDeckView, { t: t, state: state, project: proj, controller: controller })
  } else if (proj.activeStep === 'script') {
    stepBody = el(ScriptBoardView, { t: t, state: state, project: proj, controller: controller })
  } else {
    stepBody = el(StageTheaterView, { t: t, state: state, project: proj, controller: controller, theme: props.theme || detectHostTheme() })
  }

  var startedList = startedProjectsOf(state.app)

  return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }, 'data-view': 'studio' },
    // 顶部三区自适应导航条（永不重叠 Grid 布局 + 容器宽度分级纯 SVG 折叠）
    el('header', {
      ref: topbarRef,
      className: 'dca-topbar',
      'data-width-tier': topTier,
    },
      el('div', { className: 'dca-top-left' },
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-ghost dca-btn-sm dca-back-btn',
          'data-back-launcher': 'true',
          title: t('nav.newFilm'),
          'aria-label': t('nav.newFilm'),
          onClick: function () {
            setProjMenuOpen(false)
            controller.openLauncher()
          },
        }, el(SvgMiniIcon, { name: 'arrow-left', size: 13 }), el('span', { className: 'dca-btn-label' }, t('nav.newFilm'))),

        el('div', { className: 'dca-pop-wrap dca-proj-wrap' },
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-ghost dca-btn-sm dca-proj-btn' + (projMenuOpen ? ' dca-btn-ghost-on' : ''),
            'data-project-switcher': proj.id,
            'aria-expanded': projMenuOpen ? 'true' : 'false',
            'aria-label': proj.title || '未命名灵感短片',
            title: proj.title || '未命名灵感短片',
            onClick: function () {
              setVerOpen(false)
              setTaskTreeOpen(false)
              setProjMenuOpen(!projMenuOpen)
            },
          },
            el(SvgMiniIcon, { name: 'filmstrip', size: 13 }),
            el('span', { className: 'dca-proj-title' }, proj.title || '未命名灵感短片'),
            el(SvgMiniIcon, { name: 'chevron-down', size: 12 })),
          projMenuOpen
            ? el('div', { className: 'dca-popover dca-proj-popover', 'data-project-switcher-popover': 'true' },
              el('div', { className: 'dca-proj-pop-head' }, '已建创作项目 (' + startedList.length + ')'),
              startedList.map(function (item) {
                var isCur = item.id === proj.id
                return el('div', { key: item.id, className: 'dca-proj-row' + (isCur ? ' dca-proj-row-on' : '') },
                  el('button', {
                    type: 'button',
                    className: 'dca-proj-row-main',
                    'data-switch-project': item.id,
                    onClick: function () {
                      setProjMenuOpen(false)
                      if (!isCur) controller.resumeStudio(item.id)
                    },
                  },
                    el('span', { className: 'dca-proj-check', 'aria-hidden': 'true' },
                      isCur ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null),
                    el('span', { className: 'dca-proj-row-title' }, item.title || '未命名灵感短片'),
                    el('span', { className: 'dca-badge dca-badge-neutral' }, projectStageBadge(item))),
                  el('button', {
                    type: 'button',
                    className: 'dca-icon-btn dca-icon-btn-danger',
                    'data-delete-project': item.id,
                    title: '移除该项目记录',
                    onClick: function (ev) {
                      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation()
                      setProjMenuOpen(false)
                      controller.deleteProject(item.id)
                    },
                  }, el(SvgMiniIcon, { name: 'trash', size: 12 })))
              }),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm',
                'data-new-blank-project': 'true',
                onClick: function () {
                  setProjMenuOpen(false)
                  controller.openLauncher()
                },
              }, el(SvgMiniIcon, { name: 'plus', size: 12 }), el('span', null, '新建空白短片')))
            : null)),

      el('nav', { className: 'dca-steps', 'aria-label': '创作步骤' }, [
        { id: 'outline', num: '1', label: t('step.outline'), lockTip: '当前由脚本直接开局，未包含大纲阶段' },
        { id: 'script', num: '2', label: t('step.script'), lockTip: '请先确认大纲并开始生成脚本' },
        { id: 'stage', num: '3', label: t('step.stage'), lockTip: '请先确认脚本并正式开拍' },
      ].map(function (st, idx) {
        var on = proj.activeStep === st.id
        var unlocked = isStepUnlocked(proj, st.id)
        var completed = isStepCompleted(proj, st.id)
        return el(React.Fragment, { key: st.id },
          idx > 0
            ? el('span', { className: 'dca-step-arrow', 'aria-hidden': 'true' },
              el(SvgMiniIcon, { name: 'chevron-right', size: 13 }))
            : null,
          el('button', {
            type: 'button',
            'data-flow-step': st.id,
            'data-step-locked': !unlocked ? 'true' : 'false',
            'data-step-done': completed ? 'true' : 'false',
            disabled: !unlocked,
            'aria-disabled': !unlocked ? 'true' : undefined,
            'aria-label': st.label,
            title: !unlocked ? st.lockTip : st.label,
            className: 'dca-step-btn'
              + (on ? ' dca-step-btn-on' : '')
              + (!unlocked ? ' dca-step-btn-locked' : '')
              + (completed && !on ? ' dca-step-btn-done' : ''),
            onClick: function () {
              if (!unlocked) return
              controller.setActiveStep(st.id)
            },
          },
            el('span', { className: 'dca-step-num' },
              !unlocked
                ? el(SvgMiniIcon, { name: 'lock', size: 10 })
                : (completed && !on ? el(SvgMiniIcon, { name: 'check', size: 11 }) : st.num)),
            el('span', { className: 'dca-step-label' }, st.label)))
      })),

      el('div', { className: 'dca-top-right' },
        el(TaskTreeTopbarPill, {
          taskTree: state.taskTree,
          controller: controller,
          open: taskTreeOpen,
          onToggle: function () {
            setVerOpen(false)
            setProjMenuOpen(false)
            setTaskTreeOpen(!taskTreeOpen)
          },
          onClose: function () { setTaskTreeOpen(false) },
        }),

        el('div', { className: 'dca-pop-wrap' },
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-sm',
            'data-versions-btn': 'true',
            title: t('top.versions') + (versions.length > 0 ? (' (' + versions.length + ')') : ''),
            'aria-label': t('top.versions'),
            onClick: function () {
              setTaskTreeOpen(false)
              setProjMenuOpen(false)
              setVerOpen(!verOpen)
            },
          },
            el(SvgMiniIcon, { name: 'history', size: 13 }),
            el('span', { className: 'dca-btn-label' }, t('top.versions')),
            versions.length > 0 ? el('span', { className: 'dca-ver-count' }, String(versions.length)) : null),
          verOpen
            ? el('div', { className: 'dca-popover' },
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm',
                onClick: function () { controller.createProjectSnapshot('手动保存快照') },
              }, el(SvgMiniIcon, { name: 'plus', size: 12 }), el('span', null, t('top.saveSnap'))),
              versions.length === 0
                ? el('span', { style: { fontSize: '11.5px', color: 'var(--dca-muted)', padding: '4px' } }, t('top.noVersions'))
                : versions.map(function (v, vi) {
                  var vid = safeText(v.id, 'v-' + vi) || ('v-' + vi)
                  var vLabel = safeText(v.label, vid) || vid
                  var vNote = safeText(v.note, '')
                  return el('div', { key: vid, className: 'dca-ver-row' },
                    el('div', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                      el('strong', null, vLabel),
                      vNote ? el('span', { style: { marginLeft: '6px', color: 'var(--dca-muted)' } }, vNote) : null),
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      onClick: function () {
                        setVerOpen(false)
                        controller.restoreProjectVersion(vid)
                      },
                    }, t('top.restore')))
                }))
            : null),

        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-ghost dca-btn-sm' + (!state.rightCollapsed ? ' dca-btn-ghost-on' : ''),
          'data-toggle-chat': 'true',
          'aria-expanded': !state.rightCollapsed ? 'true' : 'false',
          'aria-label': t('right.chatTab'),
          title: '查看后台对话记录',
          onClick: function () { controller.toggleRightCollapsed() },
        }, el(SvgMiniIcon, { name: 'chat', size: 13 }), el('span', { className: 'dca-btn-label' }, t('right.chatTab'))),

        proj.finalVideo && !isExporting
          ? el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-sm dca-mp4-ready-btn',
            'data-download-mp4': 'true',
            title: t('top.mp4DownloadTip'),
            'aria-label': t('top.mp4DownloadTip'),
            onClick: function () { controller.downloadFinalVideo() },
          }, el(SvgMiniIcon, { name: 'video-export', size: 13 }), el('span', { className: 'dca-btn-label' }, t('top.mp4Ready')))
          : null)),

    // 主体双栏（左：恒定高度状态条 + 画报/舞台 / 右：对话 + 原生轨迹时间线；窄屏自动切为右侧浮层抽屉）
    el('div', { className: 'dca-studio-body' },
      el('div', { ref: leftPaneRef, className: 'dca-left-pane', 'data-width-tier': leftTier },
        el(LiveTimelineBar, { t: t, state: state, project: proj, controller: controller }),
        proj.statusError ? el('div', { style: { padding: '8px 14px' } }, el('div', { className: 'dca-err' }, proj.statusError)) : null,
        stepBody),

      !state.rightCollapsed && !useOverlayDrawer
        ? el('div', { className: 'dca-splitter', onMouseDown: beginDragSplit, title: '拖动调整宽度' })
        : null,

      !state.rightCollapsed && useOverlayDrawer
        ? el('div', {
          className: 'dca-right-backdrop',
          'data-right-backdrop': 'true',
          onClick: function () { controller.setRightCollapsed(true) },
        })
        : null,

      !state.rightCollapsed
        ? el('aside', {
          className: 'dca-right-pane' + (useOverlayDrawer ? ' dca-right-pane-overlay' : ''),
          style: useOverlayDrawer ? undefined : { width: clampedRightW + 'px' },
          'data-right-pane': activeRightView,
        },
          el('div', { className: 'dca-right-head' },
            el('div', { className: 'dca-pod-tabs' },
              el('button', {
                type: 'button',
                'data-right-tab': 'chat',
                className: 'dca-pod-tab' + (activeRightView === 'chat' ? ' dca-pod-tab-on' : ''),
                onClick: function () { setTrajErr(false); controller.setRightView('chat') },
              }, el(SvgMiniIcon, { name: 'chat', size: 12 }), el('span', null, t('right.chatTab'))),
              el('button', {
                type: 'button',
                'data-right-tab': 'trajectory',
                className: 'dca-pod-tab' + (activeRightView === 'trajectory' ? ' dca-pod-tab-on' : ''),
                onClick: function () { setTrajErr(false); controller.setRightView('trajectory') },
              }, el(SvgMiniIcon, { name: 'timeline', size: 12 }), el('span', null, t('right.trajectoryTab')))),
            el('button', {
              type: 'button',
              className: 'dca-icon-btn',
              title: t('right.collapse'),
              'data-right-collapse': 'true',
              onClick: function () { controller.toggleRightCollapsed() },
            }, el(SvgMiniIcon, { name: 'chevrons-right', size: 14 }))),
          el('div', { className: 'dca-right-body' }, rightContent))
        : null))
}

function CodeAnimationPanel(props) {
  if (React === undefined) return null
  var el = React.createElement
  var controller = (props && props.controller) || activeController
  if (!controller) return null
  var t = (props && typeof props.t === 'function') ? props.t : defaultTranslate
  var state = useStoreValue(controller.store)
  var _theme = React.useState(detectHostTheme)
  var theme = _theme[0]
  var setTheme = _theme[1]
  var _retry = React.useState(0)
  var retrySeq = _retry[0]
  var setRetrySeq = _retry[1]
  var rootRef = React.useRef ? React.useRef(null) : { current: null }
  var panelWidth = useElementWidth(rootRef)
  var panelTier = (props && props.widthTier) || resolveWidthTier(panelWidth)
  var isPanelNarrow = (props && props.panelNarrow !== undefined) ? Boolean(props.panelNarrow) : (panelWidth > 0 && panelWidth < 720)
  var ErrorBoundaryComp = React.useMemo(function () { return makeErrorBoundary('画面加载遇到小状况，已自动保护。') }, [])
  var PanelErrorBoundary = React.useMemo(function () { return makePanelErrorBoundary() }, [])

  React.useEffect(function () {
    try { controller.activate() } catch (err) {
      if (typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error('[dsh-code-animation] activate failed:', err)
      }
    }
    var syncTheme = function () { setTheme(detectHostTheme()) }
    syncTheme()
    var obs = null
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      try {
        obs = new MutationObserver(syncTheme)
        if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style', 'class'] })
        if (document.documentElement) obs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-ds-theme-source', 'data-theme', 'data-color-scheme', 'class'] })
      } catch (e) { obs = null }
    }
    var mql = null
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        mql = window.matchMedia('(prefers-color-scheme: dark)')
        if (mql && typeof mql.addEventListener === 'function') mql.addEventListener('change', syncTheme)
      } catch (e) { mql = null }
    }
    return function () {
      if (obs) obs.disconnect()
      if (mql && typeof mql.removeEventListener === 'function') mql.removeEventListener('change', syncTheme)
    }
  }, [controller])

  var activeProj = projectById(state.app, state.app.activeProjectId)
  var showStudio = state.viewMode === 'studio' && Boolean(activeProj && activeProj.started === true)
  var draft = (state.app && state.app.launchDraft) || createLaunchDraft()

  var mainBody = showStudio
    ? el(StudioWorkspaceView, {
      t: t,
      state: state,
      project: activeProj,
      controller: controller,
      theme: theme,
      widthTier: props && props.widthTier ? props.widthTier : panelTier,
      panelWidth: panelWidth,
      isPanelNarrow: isPanelNarrow,
      renderSlot: props ? props.renderSlot : undefined,
      SessionProvider: props ? props.SessionProvider : undefined,
      ErrorBoundaryComp: ErrorBoundaryComp,
    })
    : el(LaunchpadView, { t: t, state: state, draft: draft, widthTier: panelTier, controller: controller })

  return el('div', {
    ref: rootRef,
    className: 'dca-root',
    'data-code-animation': 'panel',
    'data-theme': theme,
    'data-width-tier': panelTier,
    'data-panel-narrow': isPanelNarrow ? 'true' : 'false',
    role: 'region',
    'aria-label': t('panel.aria'),
  },
    PanelErrorBoundary
      ? el(PanelErrorBoundary, {
        key: 'panel-eb-' + retrySeq + '-' + (showStudio ? activeProj.id : 'launch'),
        onRetry: function () { setRetrySeq(function (n) { return n + 1 }) },
        onResetToLaunch: function () {
          setRetrySeq(function (n) { return n + 1 })
          try { controller.openLauncher() } catch (e) { /* noop */ }
        },
      }, mainBody)
      : mainBody,
    state.notice
      ? el('div', { className: 'dca-notice', role: 'status', onClick: function () { controller.clearNotice() } }, state.notice)
      : null)
}

function disposeHandle(h) {
  if (typeof h === 'function') h()
  else if (h && typeof h.dispose === 'function') h.dispose()
}

function mountSlot(slots, fn) {
  try {
    fn()
    return true
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[dsh-code-animation] slot mount failed', err)
    }
    return false
  }
}

function apply(ctx) {
  if (!ctx || React === undefined) return
  var slots = typeof ctx.get === 'function' ? ctx.get('slots') : undefined
  if (!slots || typeof slots.register !== 'function' || typeof slots.inject !== 'function') return

  var disposeStyles = insertStyles(CSS)
  if (typeof ctx.effect === 'function') {
    try { ctx.effect(function () { return disposeStyles }, 'code-animation: styles') } catch (e) { /* noop */ }
  }

  var locale = undefined
  try { locale = typeof ctx.get === 'function' ? ctx.get('locale') : undefined } catch (_e) { locale = undefined }
  if (locale && typeof locale.register === 'function') {
    var regDicts = function () {
      try { return locale.register(NS, DICTS) } catch (_err) {
        var disposers = []
        for (var lang in DICTS) {
          if (!Object.prototype.hasOwnProperty.call(DICTS, lang)) continue
          try {
            disposers.push(locale.register(NS, lang, DICTS[lang]))
          } catch (_inner) { /* keep existing HMR dictionary */ }
        }
        return function () {
          for (var i = 0; i < disposers.length; i += 1) {
            try { disposeHandle(disposers[i]) } catch (_d) { /* noop */ }
          }
        }
      }
    }
    try {
      if (typeof ctx.effect === 'function') ctx.effect(regDicts, 'code-animation: dicts')
      else regDicts()
    } catch (e) { /* noop */ }
  }

  var translate = bindTranslate(ctx)
  var controller = createController({
    get: function (name) {
      try { return ctx && typeof ctx.get === 'function' ? ctx.get(name) : undefined } catch (_e) { return undefined }
    },
    storage: safeStorage(),
    t: translate,
    translate: translate,
    onHostReset: function (handler) {
      if (typeof ctx.on === 'function') {
        try { return ctx.on('connection/reset', handler) } catch (e) { return function () {} }
      }
      return function () {}
    },
    onServiceReady: function (handler) {
      if (typeof ctx.on === 'function') {
        try { return ctx.on('internal/service', handler) } catch (e) { return function () {} }
      }
      return function () {}
    },
  })
  activeController = controller
  if (typeof ctx.effect === 'function') {
    try {
      ctx.effect(function () {
        return function () {
          controller.dispose()
          if (activeController === controller) activeController = null
        }
      }, 'code-animation: controller')
    } catch (e) { /* noop */ }
  }

  var injected = function () { return { controller: controller, t: translate } }

  // NOTE: Keep strictly two slot injection calls for DSH static compat checker!
  mountSlot(slots, function () {
    slots.inject('sidebar.panellist', function () {
      try {
        return slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: PANEL_ORDER,
          label: function () { return translate('panel.title') },
        }, CodeAnimationIcon)
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[dsh-code-animation] register sidebar.panellist failed', err)
        }
        return undefined
      }
    })
  })

  mountSlot(slots, function () {
    slots.inject('main', function () {
      var offMain = undefined
      try {
        offMain = slots.register({
          name: 'main',
          key: PANEL_ID,
          inject: injected,
          children: { 'code-animation.stage-chat': { kind: 'single', scope: 'session' } },
        }, CodeAnimationPanel)
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[dsh-code-animation] register main failed', err)
        }
        return undefined
      }
      var offChild = undefined
      try {
        offChild = slots.register({
          name: STAGE_CHAT_SLOT,
        }, StageChatBody)
      } catch (childErr) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[dsh-code-animation] register stage-chat child failed', childErr)
        }
      }
      return function () {
        disposeHandle(offChild)
        disposeHandle(offMain)
      }
    })
  })
}

exports.inject = ['slots']
exports.apply = apply
exports.__tests__ = {
  NS: NS,
  PANEL_ID: PANEL_ID,
  PANEL_ORDER: PANEL_ORDER,
  SLOTS: { panelIcon: SLOT_PANEL_ICON, main: SLOT_MAIN, stageChat: STAGE_CHAT_SLOT },
  ENTRY_MODES: ENTRY_MODES,
  FLOW_STEPS: FLOW_STEPS,
  ADVANCE_MODES: ADVANCE_MODES,
  ASPECT_PRESETS: ASPECT_PRESETS,
  DURATION_FEEL_PRESETS: DURATION_FEEL_PRESETS,
  PINPOINT_QUICK_CHIPS: PINPOINT_QUICK_CHIPS,
  IDEA_BLINDBOXES: IDEA_BLINDBOXES,
  SPARK_CATEGORIES: SPARK_CATEGORIES,
  VISUAL_REF_COMPOSITIONS: VISUAL_REF_COMPOSITIONS,
  VIBE_CATEGORIES: VIBE_CATEGORIES,
  VIBE_MOTION_ARCHETYPES: VIBE_MOTION_ARCHETYPES,
  STYLE_CARDS: STYLE_CARDS,
  DICTS: DICTS,
  CSS: CSS,
  defaultTranslate: defaultTranslate,
  projectLiveStudioTimeline: projectLiveStudioTimeline,
  detectClientModelTier: detectClientModelTier,
  buildEmpiricalSoftHints: buildEmpiricalSoftHints,
  buildSilentGuidanceBlock: buildSilentGuidanceBlock,
  composeStagePrompt: composeStagePrompt,
  formatSoundSpec: formatSoundSpec,
  formatStyleGuide: formatStyleGuide,
  buildFieldSourcesBlock: buildFieldSourcesBlock,
  buildRiskBudgetBlock: buildRiskBudgetBlock,
  sanitizeOutlineObj: sanitizeOutlineObj,
  sanitizeScriptObj: sanitizeScriptObj,
  normalizeClientOutline: normalizeClientOutline,
  normalizeClientScript: normalizeClientScript,
  normalizeAltAngles: normalizeAltAngles,
  enforceSingleClimaxChapters: enforceSingleClimaxChapters,
  enforceSingleClimaxScenes: enforceSingleClimaxScenes,
  normalizeCaptionTiming: normalizeCaptionTiming,
  computeRequiredReadSeconds: computeRequiredReadSeconds,
  normalizeFieldSources: normalizeFieldSources,
  normalizeSampleRef: normalizeSampleRef,
  normalizeRisks: normalizeRisks,
  resolveLatentPalette: resolveLatentPalette,
  resolveProjectPathVars: resolveProjectPathVars,
  createEmptyProject: createEmptyProject,
  createLaunchDraft: createLaunchDraft,
  emptySparkState: emptySparkState,
  generateClientProceduralSparks: generateClientProceduralSparks,
  normalizeStyleSnapshot: normalizeStyleSnapshot,
  emptyVibeStylesState: emptyVibeStylesState,
  generateClientProceduralVibeStyles: generateClientProceduralVibeStyles,
  STORAGE_FAV_STYLES: STORAGE_FAV_STYLES,
  computeStyleFingerprint: computeStyleFingerprint,
  findFavoriteForStyle: findFavoriteForStyle,
  normalizeFavoriteStyleEntry: normalizeFavoriteStyleEntry,
  mergeFavoriteStyleLists: mergeFavoriteStyleLists,
  buildCustomDnaPalette: buildCustomDnaPalette,
  buildCustomDnaSnapshot: buildCustomDnaSnapshot,
  emptyModelCatalog: emptyModelCatalog,
  normalizeModelSelection: normalizeModelSelection,
  normalizeModelCatalogResponse: normalizeModelCatalogResponse,
  resolveEffectiveLaunchModel: resolveEffectiveLaunchModel,
  filterModelCatalogGroups: filterModelCatalogGroups,
  filterProviderEfforts: filterProviderEfforts,
  generateProjectId: generateProjectId,
  joinProjectPath: joinProjectPath,
  projectDirOf: projectDirOf,
  isStepUnlocked: isStepUnlocked,
  isStepCompleted: isStepCompleted,
  projectStageBadge: projectStageBadge,
  startedProjectsOf: startedProjectsOf,
  resolveWidthTier: resolveWidthTier,
  deriveDistinctTitleFromInput: deriveDistinctTitleFromInput,
  arbitrateProjectIsolation: arbitrateProjectIsolation,
  normalizePathKey: normalizePathKey,
  emptyAppState: emptyAppState,
  normalizeAppState: normalizeAppState,
  activeProjectOf: activeProjectOf,
  projectById: projectById,
  createDraftStore: createDraftStore,
  safeText: safeText,
  createStore: createStore,
  makeErrorBoundary: makeErrorBoundary,
  makePanelErrorBoundary: makePanelErrorBoundary,
  createController: createController,
  formatTimecode: formatTimecode,
  detectHostTheme: detectHostTheme,
  normalizeReadableActAccent: normalizeReadableActAccent,
  CodeAnimationIcon: CodeAnimationIcon,
  SvgMiniIcon: SvgMiniIcon,
  SvgIcon: SvgIcon,
  VibeStyleMiniArt: VibeStyleMiniArt,
  StyleMiniArt: StyleMiniArt,
  SparkVisualRefArt: SparkVisualRefArt,
  summarizeTimelineProjection: summarizeTimelineProjection,
  TaskTreeList: TaskTreeList,
  TaskTreeTopbarPill: TaskTreeTopbarPill,
  LatentCanvasTransition: LatentCanvasTransition,
  CodeAnimationPanel: CodeAnimationPanel,
  StudioWorkspaceView: StudioWorkspaceView,
  LaunchpadView: LaunchpadView,
  LiveTimelineBar: LiveTimelineBar,
  OutlineDeckView: OutlineDeckView,
  ScriptBoardView: ScriptBoardView,
  StageTheaterView: StageTheaterView,
  StageChatBody: StageChatBody,
  StageChatView: StageChatView,
  StageTrajectoryView: StageTrajectoryView,
}
