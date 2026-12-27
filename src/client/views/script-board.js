// ==========================================================================
// views/script-board.js · 磨脚本 —— 电影分幕故事板画报阅览态 + 按需编辑态
// ==========================================================================

function ScriptBoardView(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state || {}
  var proj = props.project
  var controller = props.controller

  var _editWorld = React.useState(false)
  var editingWorld = _editWorld[0]
  var setEditingWorld = _editWorld[1]

  var _editScene = React.useState(-1)
  var editingSceneIdx = _editScene[0]
  var setEditingSceneIdx = _editScene[1]

  var rawScript = (proj.script && typeof proj.script === 'object')
    ? sanitizeScriptObj(proj.script, proj.styleId, proj)
    : null
  var scenes = (rawScript && Array.isArray(rawScript.scenes))
    ? rawScript.scenes.filter(function (sc) { return sc && typeof sc === 'object' && !Array.isArray(sc) })
    : []
  var hasScript = Boolean(rawScript && scenes.length > 0)

  var fallbackOutlineCore = (proj.outline && typeof proj.outline === 'object') ? safeText(proj.outline.corePoint, '').trim() : ''
  var effectiveCorePoint = (rawScript && hasContent(rawScript.corePoint)) ? safeText(rawScript.corePoint, '').trim() : fallbackOutlineCore
  var captionedCount = scenes.reduce(function (acc, s) {
    return acc + (safeText(s && s.onScreenText, '').trim().length > 0 ? 1 : 0)
  }, 0)
  var showCaptionDensityTip = scenes.length >= 4 && captionedCount === scenes.length

  var script = rawScript ? Object.assign({}, rawScript, {
    title: safeText(rawScript.title, ''),
    corePoint: effectiveCorePoint,
    visualWorld: safeText(rawScript.visualWorld, ''),
    soundscape: safeText(rawScript.soundscape, ''),
    scenes: scenes,
  }) : {
    title: safeText(proj.title, '未命名灵感短片') || '未命名灵感短片',
    corePoint: fallbackOutlineCore,
    totalDuration: 0,
    durationMode: 'natural',
    styleId: proj.styleId,
    visualWorld: styleCardById(proj.styleId).visualWorldHint,
    soundscape: styleCardById(proj.styleId).soundHint,
    scenes: [],
  }
  var totalSeconds = Number(scenes.reduce(function (sum, s) {
    var sec = Number(s && s.estSeconds)
    return sum + (isFinite(sec) && sec > 0 ? sec : 0)
  }, 0).toFixed(1))

  function updateScript(patch) {
    var nextScenes = (patch.scenes || scenes).filter(function (sc) { return sc && typeof sc === 'object' })
    var nextTotal = Number(nextScenes.reduce(function (sum, s) {
      var sec = Number(s && s.estSeconds)
      return sum + (isFinite(sec) && sec > 0 ? sec : 0)
    }, 0).toFixed(1))
    controller.saveStoryKind('script', Object.assign({}, script, patch, { scenes: nextScenes, totalDuration: nextTotal }))
  }

  function updateScene(idx, patch) {
    var next = scenes.slice()
    next[idx] = Object.assign({}, next[idx], patch)
    updateScript({ scenes: next })
  }

  function setClimaxScene(targetIdx) {
    var next = scenes.map(function (sc, i) {
      return Object.assign({}, sc, { isClimax: i === targetIdx })
    })
    updateScript({ scenes: next })
  }

  function moveScene(idx, dir) {
    var target = idx + dir
    if (target < 0 || target >= scenes.length) return
    var next = scenes.slice()
    var tmp = next[idx]
    next[idx] = next[target]
    next[target] = tmp
    if (editingSceneIdx === idx) setEditingSceneIdx(target)
    else if (editingSceneIdx === target) setEditingSceneIdx(idx)
    updateScript({ scenes: next })
  }

  function removeScene(idx) {
    if (scenes.length <= 1) return
    if (editingSceneIdx === idx) setEditingSceneIdx(-1)
    else if (editingSceneIdx > idx) setEditingSceneIdx(editingSceneIdx - 1)
    updateScript({ scenes: scenes.filter(function (_, i) { return i !== idx }) })
  }

  function addScene() {
    var nextIdx = scenes.length
    updateScript({
      scenes: scenes.concat([{
        id: 'sc-' + (nextIdx + 1),
        chapterTitle: '第 ' + (nextIdx + 1) + ' 幕',
        role: '',
        isClimax: false,
        estSeconds: 4,
        stateChange: '',
        visualAction: '延续上一幕主角动势，切换景深展开新的空间画面…',
        onScreenText: '',
        captionTiming: 'none',
        holdSeconds: 0,
        contrastSetup: '',
        cameraMove: '缓慢推近带阻尼收稳',
        transitionToNext: '丝滑形变衔接',
      }]),
    })
    setEditingSceneIdx(nextIdx)
  }

  // 生成等待态 / 空数据态：水平+垂直居中视觉聚焦（max-width: 620px），绝不渲染空输入框毛坯房！
  if (!hasScript) {
    return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
      el('div', { className: 'dca-center-stage', 'data-step-view': 'script', 'data-script-state': proj.status === 'running' ? 'generating' : 'empty' },
        el('div', { className: 'dca-center-box' },
          proj.status === 'running'
            ? el(LatentCanvasTransition, {
              variant: 'card',
              project: proj,
              liveTimeline: state.liveTimeline,
              taskTree: state.taskTree,
              label: t('script.generatingTitle'),
              subtitle: t('script.generatingSub'),
            })
            : el('div', { className: 'dca-empty-guide', 'data-script-empty': 'true' },
              el('div', { className: 'dca-empty-icon' }, el(SvgMiniIcon, { name: 'clapper', size: 20 })),
              el('strong', { style: { fontSize: '15px' } }, t('script.emptyTitle')),
              el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', maxWidth: '380px', lineHeight: 1.6 } }, t('script.emptySub')),
              el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' } },
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-primary dca-btn-sm',
                  'data-generate-script-btn': 'true',
                  onClick: function () { controller.advanceOutlineToScript(proj.outline) },
                }, el(SvgMiniIcon, { name: 'sparkles', size: 13 }), el('span', null, t('script.generateNow'))),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-add-scene': 'true',
                  onClick: addScene,
                }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('script.addScene'))))))),

      el('div', { className: 'dca-action-bar' },
        el('div', { className: 'dca-action-bar-inner' },
          el('button', {
            type: 'button',
            className: 'dca-btn',
            onClick: function () { controller.setActiveStep('outline') },
          }, el(SvgMiniIcon, { name: 'arrow-left', size: 14 }), el('span', null, t('script.backOutline'))),
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-primary',
            'data-advance-to-stage': 'true',
            disabled: true,
          }, el(SvgMiniIcon, { name: 'clapper', size: 14 }), el('span', null, t('script.nextBtn'))))))
  }

  return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
    el('div', { className: 'dca-scroll-stage dca-denoise-reveal', 'data-step-view': 'script', 'data-script-state': 'ready' },
      el('div', { className: 'dca-reading-col' },
      // 顶部：空间世界观与音景设定卡（默认双栏完整多行呈现）
      el('section', { className: 'dca-editorial-hero', 'data-script-hero': editingWorld ? 'editing' : 'preview' },
        el('div', { className: 'dca-hero-top' },
          el('div', { className: 'dca-hero-title-wrap' },
            el('div', { className: 'dca-hero-kicker' },
              el(SvgMiniIcon, { name: 'clapper', size: 13 }),
              el('span', null, '分幕导演总览')),
            !editingWorld
              ? el('h2', { className: 'dca-hero-title', 'data-script-title-preview': 'true' }, safeText(script.title, '') || safeText(proj.title, '未命名灵感短片'))
              : null),
          el('div', { className: 'dca-hero-actions' },
            el('span', { className: 'dca-badge dca-badge-neutral', 'data-caption-count': captionedCount + '/' + scenes.length },
              '字卡 ' + captionedCount + '/' + scenes.length + ' 幕'),
            el('span', { className: 'dca-badge', 'data-total-duration': String(totalSeconds) },
              '共 ' + scenes.length + ' 幕 · ' + t('script.totalLabel') + '约 ' + totalSeconds + 's'),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm' + (editingWorld ? ' dca-btn-primary' : ''),
              'data-edit-world': editingWorld ? 'done' : 'open',
              onClick: function () { setEditingWorld(!editingWorld) },
            },
              el(SvgMiniIcon, { name: editingWorld ? 'check' : 'edit', size: 12 }),
              el('span', null, editingWorld ? t('script.doneEdit') : t('script.editWorld'))))),

        !editingWorld
          ? el(React.Fragment, null,
            hasContent(effectiveCorePoint)
              ? el('div', { className: 'dca-focal-strip', 'data-script-core-point-preview': 'true' },
                el('div', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'target', size: 13 }),
                  el('span', null, t('script.corePointLabel'))),
                el('p', { className: 'dca-prose-sm' }, effectiveCorePoint))
              : null,
            showCaptionDensityTip
              ? el('div', { className: 'dca-density-tip', 'data-caption-density-tip': 'true', role: 'status' },
                el(SvgMiniIcon, { name: 'quote', size: 12 }),
                el('span', null, t('script.captionDensityTip')))
              : null,
            el('div', { className: 'dca-world-grid' },
              el('div', { className: 'dca-world-box' },
                el('div', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'layers', size: 13 }),
                  el('span', null, t('script.worldLabel'))),
                el('p', { className: 'dca-prose-sm', 'data-script-world-preview': 'true' }, safeText(script.visualWorld, ''))),
              el('div', { className: 'dca-world-box' },
                el('div', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'music', size: 13 }),
                  el('span', null, t('script.soundLabel'))),
                el('p', { className: 'dca-prose-sm', 'data-script-sound-preview': 'true' }, safeText(script.soundscape, '')))))
          : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            el('label', { className: 'dca-field-label' },
              '作品名',
              el('input', {
                className: 'dca-input',
                'data-script-title-input': 'true',
                value: script.title || '',
                onChange: function (e) { updateScript({ title: e.target.value }) },
              })),
            el('label', { className: 'dca-field-label' },
              t('script.corePointLabel'),
              el('textarea', {
                className: 'dca-card-area',
                rows: 2,
                'data-script-core-point-input': 'true',
                placeholder: t('outline.corePointPlaceholder'),
                value: script.corePoint || '',
                onChange: function (e) { updateScript({ corePoint: e.target.value }) },
              })),
            el('div', { className: 'dca-world-grid' },
              el('label', { className: 'dca-field-label' },
                t('script.worldLabel'),
                el('textarea', {
                  className: 'dca-card-area',
                  rows: 3,
                  'data-script-world-input': 'true',
                  value: script.visualWorld || '',
                  onChange: function (e) { updateScript({ visualWorld: e.target.value }) },
                })),
              el('label', { className: 'dca-field-label' },
                t('script.soundLabel'),
                el('textarea', {
                  className: 'dca-card-area',
                  rows: 3,
                  'data-script-sound-input': 'true',
                  value: script.soundscape || '',
                  onChange: function (e) { updateScript({ soundscape: e.target.value }) },
                }))))),

      // 下方：电影分幕故事板卡片流
      el('div', { className: 'dca-scene-flow' },
        scenes.map(function (sc, idx) {
          var isEditing = editingSceneIdx === idx
          var isClimax = sc.isClimax === true
          var safeRole = safeText(sc.role, '')
          var safeCausal = safeText(sc.stateChange, '').trim()
          var safeContrast = safeText(sc.contrastSetup, '')
          var safeQuote = safeText(sc.onScreenText, '')
          var safeTiming = normalizeCaptionTiming(sc.captionTiming, safeQuote)
          var safeSec = (isFinite(Number(sc.estSeconds)) && Number(sc.estSeconds) > 0) ? Number(sc.estSeconds) : 4
          var safeHold = normalizeHoldSeconds(sc.holdSeconds, safeSec)
          var safeTitle = safeText(sc.chapterTitle, '')
          var safeAction = safeText(sc.visualAction, '')
          var safeCam = safeText(sc.cameraMove, '')
          var safeTrans = safeText(sc.transitionToNext, '')
          var safeSoundCue = safeText(sc.soundCue, '')
          var textLen = safeQuote.trim().length
          var tooLong = textLen > 14
          var reqReadSec = hasContent(safeQuote) ? computeRequiredReadSeconds(safeQuote) : 0
          var minSceneSec = hasContent(safeQuote) ? Number((reqReadSec + (safeTiming === 'hold_end' ? 0.6 : 1.0)).toFixed(1)) : 0
          var tightRead = hasContent(safeQuote) && safeSec < minSceneSec
          var timingLabel = safeTiming === 'lead_in'
            ? t('script.timingLeadIn')
            : (safeTiming === 'hold_end' ? t('script.timingHoldEnd') : t('script.timingAfterSettle'))

          return el('article', {
            key: safeText(sc.id, '') || idx,
            className: 'dca-card' + (isClimax ? ' dca-card-climax' : ''),
            'data-script-scene': String(idx),
            'data-card-mode': isEditing ? 'editing' : 'preview',
            'data-scene-climax': isClimax ? 'true' : 'false',
          },
            el('div', { className: 'dca-card-head' },
              el('span', { className: 'dca-badge' }, 'SCENE ' + String(idx + 1).padStart(2, '0')),
              !isEditing
                ? el(React.Fragment, null,
                  el('h3', { className: 'dca-card-title', 'data-scene-title-preview': String(idx) }, safeTitle || ('第 ' + (idx + 1) + ' 幕')),
                  isClimax
                    ? el('span', { className: 'dca-climax-badge', 'data-scene-climax-badge': String(idx) },
                      el(SvgMiniIcon, { name: 'star', size: 11 }),
                      el('span', null, t('script.climaxBadge')))
                    : null,
                  hasContent(safeRole)
                    ? el('span', { className: 'dca-role-pill' }, safeRole)
                    : null,
                  el('span', { className: 'dca-badge dca-badge-neutral' }, String(safeSec) + 's'),
                  safeHold > 0
                    ? el('span', { className: 'dca-hold-pill', 'data-scene-hold-preview': String(idx) }, t('script.holdBadge', { sec: safeHold }))
                    : null)
                : el(React.Fragment, null,
                  el('input', {
                    className: 'dca-input',
                    'data-scene-title-input': String(idx),
                    style: { fontWeight: 700, padding: '4px 8px' },
                    value: safeTitle,
                    onChange: function (e) { updateScene(idx, { chapterTitle: e.target.value }) },
                  }),
                  el('input', {
                    className: 'dca-input',
                    type: 'number',
                    step: '0.5',
                    min: '1.5',
                    max: '30',
                    style: { maxWidth: '68px', textAlign: 'center', padding: '4px 6px' },
                    value: String(safeSec),
                    onChange: function (e) { updateScene(idx, { estSeconds: Number(e.target.value) || 4 }) },
                  }),
                  el('span', { style: { fontSize: '11.5px', color: 'var(--dca-muted)' } }, 's')),
              el('div', { className: 'dca-card-tools' },
                !isEditing
                  ? el(React.Fragment, null,
                    !isClimax
                      ? el('button', {
                        type: 'button',
                        className: 'dca-icon-btn',
                        title: t('script.setClimax'),
                        'data-set-climax-scene': String(idx),
                        onClick: function () { setClimaxScene(idx) },
                      }, el(SvgMiniIcon, { name: 'star', size: 13 }))
                      : null,
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: t('script.editScene'),
                      'data-edit-scene': String(idx),
                      onClick: function () { setEditingSceneIdx(idx) },
                    }, el(SvgMiniIcon, { name: 'edit', size: 13 })),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: '上移',
                      disabled: idx === 0,
                      onClick: function () { moveScene(idx, -1) },
                    }, el(SvgMiniIcon, { name: 'arrow-up', size: 13 })),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: '下移',
                      disabled: idx === scenes.length - 1,
                      onClick: function () { moveScene(idx, 1) },
                    }, el(SvgMiniIcon, { name: 'arrow-down', size: 13 })),
                    scenes.length > 1
                      ? el('button', {
                        type: 'button',
                        className: 'dca-icon-btn dca-icon-btn-danger',
                        title: '删除本幕',
                        onClick: function () { removeScene(idx) },
                      }, el(SvgMiniIcon, { name: 'trash', size: 13 }))
                      : null)
                  : el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-primary dca-btn-sm',
                    'data-done-scene': String(idx),
                    onClick: function () { setEditingSceneIdx(-1) },
                  }, el(SvgMiniIcon, { name: 'check', size: 12 }), el('span', null, t('script.doneEdit'))))),

            !isEditing
              ? el(React.Fragment, null,
                // 屏幕金句高亮带（空则优雅呈现纯画面留白蓄势幕）
                el('div', { className: 'dca-quote-band' + (hasContent(safeQuote) ? '' : ' dca-quote-band-blank') },
                  el(SvgMiniIcon, { name: 'quote', size: 14, style: { color: hasContent(safeQuote) ? 'var(--dca-brand)' : 'var(--dca-muted)', opacity: 0.78 } }),
                  el('span', {
                    className: hasContent(safeQuote) ? 'dca-quote-text' : 'dca-quote-blank',
                    'data-scene-quote-preview': String(idx),
                  }, hasContent(safeQuote) ? safeQuote : t('script.blankQuoteHint')),
                  hasContent(safeQuote)
                    ? el('span', { className: 'dca-timing-pill', 'data-scene-caption-timing': String(idx) }, timingLabel)
                    : null,
                  tooLong
                    ? el('span', { className: 'dca-badge dca-badge-warn', 'data-text-warn': 'true' }, t('script.textWarn'))
                    : null,
                  tightRead
                    ? el('span', { className: 'dca-badge dca-badge-warn', 'data-read-budget-warn': String(idx) }, t('script.readBudgetWarn', { sec: minSceneSec }))
                    : null),

                // 高光反差托举设计（若有）
                hasContent(safeContrast)
                  ? el('div', { className: 'dca-contrast-box', 'data-scene-contrast-preview': String(idx) },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                      el('span', null, t('script.contrastLabel'))),
                    el('p', { className: 'dca-prose-sm' }, safeContrast))
                  : null,

                // 单镜唯一可见因果变化条（若有）
                hasContent(safeCausal)
                  ? el('div', { className: 'dca-causal-strip', 'data-scene-causal-preview': String(idx) },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'target', size: 13 }),
                      el('span', null, t('script.causalLabel'))),
                    el('p', { className: 'dca-prose-sm' }, safeCausal))
                  : null,

                // 画面演绎主描述区
                el('div', { className: 'dca-action-box' },
                  el('div', { className: 'dca-section-label' },
                    el(SvgMiniIcon, { name: 'action-eye', size: 13 }),
                    el('span', null, t('script.actionLabel'))),
                  el('p', { className: 'dca-prose-sm', 'data-scene-action-preview': String(idx) }, safeAction)),

                // 运镜与转场双栏信息区
                el('div', { className: 'dca-meta-duo' },
                  el('div', { className: 'dca-meta-cell' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'camera', size: 13 }),
                      el('span', null, t('script.camLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-scene-camera-preview': String(idx) }, safeCam)),
                  el('div', { className: 'dca-meta-cell' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'transition', size: 13 }),
                      el('span', null, t('script.transLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-scene-transition-preview': String(idx) }, safeTrans))),
                hasContent(safeSoundCue)
                  ? el('div', { className: 'dca-sound-cue-box', 'data-scene-sound-box': String(idx) },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'music', size: 13 }),
                      el('span', null, t('script.soundCueLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-scene-sound-preview': String(idx) }, safeSoundCue))
                  : null)
              : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                  el('input', {
                    className: 'dca-input',
                    'data-scene-role-input': String(idx),
                    style: { maxWidth: '150px', fontSize: '12px', padding: '4px 8px' },
                    placeholder: t('script.rolePlaceholder'),
                    value: safeRole,
                    onChange: function (e) { updateScene(idx, { role: e.target.value }) },
                  }),
                  isClimax
                    ? el('span', { className: 'dca-climax-badge' },
                      el(SvgMiniIcon, { name: 'star', size: 11 }),
                      el('span', null, t('script.climaxBadge')))
                    : el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-edit-set-climax-scene': String(idx),
                      onClick: function () { setClimaxScene(idx) },
                    }, el(SvgMiniIcon, { name: 'star', size: 11 }), el('span', null, t('script.setClimax')))),
                el('div', { className: 'dca-field-label' },
                  el('div', { className: 'dca-field-head' },
                    el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                      el(SvgMiniIcon, { name: 'quote', size: 12 }),
                      el('span', null, t('script.textLabel') + ' (' + textLen + '/14)'),
                      tooLong ? el('span', { className: 'dca-badge dca-badge-warn', 'data-text-warn': 'true' }, t('script.textWarn')) : null),
                    el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-clear-scene-quote': String(idx),
                      disabled: !hasContent(safeQuote),
                      onClick: function () { updateScene(idx, { onScreenText: '', captionTiming: 'none' }) },
                    }, el('span', null, t('script.clearQuote')))),
                  el('input', {
                    className: 'dca-input',
                    'data-scene-quote-input': String(idx),
                    placeholder: t('script.blankQuoteHint'),
                    value: safeQuote,
                    onChange: function (e) {
                      var nextText = e.target.value
                      var nextTiming = hasContent(nextText)
                        ? (safeTiming === 'none' ? 'after_settle' : safeTiming)
                        : 'none'
                      updateScene(idx, { onScreenText: nextText, captionTiming: nextTiming })
                    },
                  }),
                  hasContent(safeQuote)
                    ? el('div', { className: 'dca-timing-seg', role: 'group', 'aria-label': t('script.timingLabel') },
                      [
                        { id: 'after_settle', label: t('script.timingAfterSettle') },
                        { id: 'lead_in', label: t('script.timingLeadIn') },
                        { id: 'hold_end', label: t('script.timingHoldEnd') },
                      ].map(function (opt) {
                        var on = safeTiming === opt.id
                        return el('button', {
                          key: opt.id,
                          type: 'button',
                          className: 'dca-timing-btn' + (on ? ' dca-timing-btn-on' : ''),
                          'data-caption-timing-btn': opt.id,
                          'aria-pressed': on ? 'true' : 'false',
                          onClick: function () { updateScene(idx, { captionTiming: opt.id }) },
                        }, opt.label)
                      }))
                    : null),
                el('div', { className: 'dca-meta-duo' },
                  el('label', { className: 'dca-field-label' },
                    el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                      el(SvgMiniIcon, { name: 'target', size: 12 }),
                      el('span', null, t('script.causalLabel'))),
                    el('input', {
                      className: 'dca-input',
                      'data-scene-causal-input': String(idx),
                      placeholder: t('script.causalPlaceholder'),
                      value: safeCausal,
                      onChange: function (e) { updateScene(idx, { stateChange: e.target.value }) },
                    })),
                  el('label', { className: 'dca-field-label' },
                    el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                      el(SvgMiniIcon, { name: 'clock', size: 12 }),
                      el('span', null, t('script.holdInputLabel'))),
                    el('input', {
                      className: 'dca-input',
                      type: 'number',
                      step: '0.2',
                      min: '0',
                      max: '15',
                      'data-scene-hold-input': String(idx),
                      value: String(safeHold),
                      onChange: function (e) {
                        updateScene(idx, { holdSeconds: normalizeHoldSeconds(e.target.value, safeSec) })
                      },
                    }))),
                el('label', { className: 'dca-field-label' },
                  el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                    el(SvgMiniIcon, { name: 'sparkles', size: 12 }),
                    el('span', null, t('script.contrastLabel'))),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 2,
                    'data-scene-contrast-input': String(idx),
                    placeholder: t('script.contrastPlaceholder'),
                    value: safeContrast,
                    onChange: function (e) { updateScene(idx, { contrastSetup: e.target.value }) },
                  })),
                el('label', { className: 'dca-field-label' },
                  el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                    el(SvgMiniIcon, { name: 'action-eye', size: 12 }),
                    el('span', null, t('script.actionLabel'))),
                  el('textarea', {
                    className: 'dca-card-area',
                    rows: 3,
                    'data-scene-action-input': String(idx),
                    value: safeAction,
                    onChange: function (e) { updateScene(idx, { visualAction: e.target.value }) },
                  })),
                el('div', { className: 'dca-meta-duo' },
                  el('label', { className: 'dca-field-label' },
                    el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                      el(SvgMiniIcon, { name: 'camera', size: 12 }),
                      el('span', null, t('script.camLabel'))),
                    el('textarea', {
                      className: 'dca-card-area',
                      rows: 2,
                      'data-scene-camera-input': String(idx),
                      value: safeCam,
                      onChange: function (e) { updateScene(idx, { cameraMove: e.target.value }) },
                    })),
                  el('label', { className: 'dca-field-label' },
                    el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                      el(SvgMiniIcon, { name: 'transition', size: 12 }),
                      el('span', null, t('script.transLabel'))),
                    el('textarea', {
                      className: 'dca-card-area',
                      rows: 2,
                      'data-scene-transition-input': String(idx),
                      value: safeTrans,
                      onChange: function (e) { updateScene(idx, { transitionToNext: e.target.value }) },
                    }))),
                el('label', { className: 'dca-field-label' },
                  el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
                    el(SvgMiniIcon, { name: 'music', size: 12 }),
                    el('span', null, t('script.soundCueLabel'))),
                  el('input', {
                    className: 'dca-input',
                    'data-scene-sound-input': String(idx),
                    placeholder: t('script.soundCuePlaceholder'),
                    value: safeSoundCue,
                    onChange: function (e) { updateScene(idx, { soundCue: e.target.value }) },
                  }))))
        })),

      el('div', null,
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-sm',
          'data-add-scene': 'true',
          onClick: addScene,
        }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('script.addScene')))))),

    el('div', { className: 'dca-action-bar' },
      el('div', { className: 'dca-action-bar-inner' },
        isStepUnlocked(proj, 'outline')
          ? el('button', {
            type: 'button',
            className: 'dca-btn',
            onClick: function () { controller.setActiveStep('outline') },
          }, el(SvgMiniIcon, { name: 'arrow-left', size: 14 }), el('span', null, t('script.backOutline')))
          : el('span', null),
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-primary',
          'data-advance-to-stage': 'true',
          disabled: proj.status === 'running' && scenes.length === 0,
          onClick: function () { controller.advanceScriptToStage(script) },
        }, el(SvgMiniIcon, { name: 'clapper', size: 14 }), el('span', null, t('script.nextBtn'))))))
}
