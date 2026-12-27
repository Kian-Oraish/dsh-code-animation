// ==========================================================================
// views/outline-deck.js · 理大纲 —— 故事画报阅览卡（Read-First）+ 按需编辑态
// ==========================================================================

function renderWeightMeter(weight) {
  var el = React.createElement
  var w = Number(weight)
  if (!isFinite(w) || w <= 0) w = 1
  var lit = Math.max(1, Math.min(4, Math.round(w * 1.6)))
  var heights = [5, 7, 10, 12]
  return el('span', { className: 'dca-weight-meter', title: '节奏比重 ' + w + 'x' },
    el('span', { className: 'dca-weight-bars', 'aria-hidden': 'true' },
      heights.map(function (h, i) {
        return el('span', {
          key: i,
          className: 'dca-weight-bar' + (i < lit ? ' dca-weight-bar-on' : ''),
          style: { height: h + 'px' },
        })
      })),
    el('span', null, '节奏 ' + w + 'x'))
}

function OutlineDeckView(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state || {}
  var proj = props.project
  var controller = props.controller

  var _editSoul = React.useState(false)
  var editingSoul = _editSoul[0]
  var setEditingSoul = _editSoul[1]

  var _editCh = React.useState(-1)
  var editingChapterIdx = _editCh[0]
  var setEditingChapterIdx = _editCh[1]

  var rawOutline = (proj.outline && typeof proj.outline === 'object')
    ? sanitizeOutlineObj(proj.outline, proj.styleId)
    : null
  var chapters = (rawOutline && Array.isArray(rawOutline.chapters))
    ? rawOutline.chapters.filter(function (c) { return c && typeof c === 'object' && !Array.isArray(c) })
    : []
  var safeOutlineTitle = rawOutline ? safeText(rawOutline.title, '') : ''
  var safeOutlineHook = rawOutline ? safeText(rawOutline.hook, '') : ''
  var safeOutlineCorePoint = rawOutline ? safeText(rawOutline.corePoint, '') : ''
  var safeOutlinePeakMoment = rawOutline ? safeText(rawOutline.peakMoment, '') : ''
  var safeOutlineMotif = rawOutline ? safeText(rawOutline.visualMotif, '') : ''
  var safeAltAngles = (rawOutline && Array.isArray(rawOutline.altAngles)) ? rawOutline.altAngles : []
  var safePalette = (rawOutline && Array.isArray(rawOutline.palette))
    ? rawOutline.palette.filter(function (hex) { return typeof hex === 'string' && hex.trim() })
    : styleCardById(proj.styleId).palette
  if (safePalette.length === 0) safePalette = styleCardById(proj.styleId).palette
  var hasOutline = Boolean(rawOutline && (chapters.length > 0 || hasContent(safeOutlineHook) || hasContent(safeOutlineMotif)))

  var outline = rawOutline ? Object.assign({}, rawOutline, {
    title: safeOutlineTitle,
    hook: safeOutlineHook,
    corePoint: safeOutlineCorePoint,
    peakMoment: safeOutlinePeakMoment,
    visualMotif: safeOutlineMotif,
    palette: safePalette,
    altAngles: safeAltAngles,
    chapters: chapters,
  }) : {
    title: safeText(proj.title, '未命名灵感短片') || '未命名灵感短片',
    hook: '',
    corePoint: '',
    peakMoment: '',
    visualMotif: '',
    palette: styleCardById(proj.styleId).palette,
    altAngles: [],
    chapters: [],
  }

  function updateOutline(patch) {
    var next = Object.assign({}, outline, patch)
    controller.saveStoryKind('outline', next)
  }

  function updateChapter(idx, patch) {
    var nextCh = chapters.slice()
    nextCh[idx] = Object.assign({}, nextCh[idx], patch)
    updateOutline({ chapters: nextCh })
  }

  function setClimaxChapter(targetIdx) {
    var nextCh = chapters.map(function (ch, i) {
      if (i === targetIdx) {
        return Object.assign({}, ch, {
          isClimax: true,
          role: hasContent(ch.role) ? safeText(ch.role, '').trim() : '全片名场面',
        })
      }
      var prevRole = safeText(ch.role, '').trim()
      return Object.assign({}, ch, {
        isClimax: false,
        role: prevRole === '全片名场面' ? '' : prevRole,
      })
    })
    updateOutline({ chapters: nextCh })
  }

  function moveChapter(idx, dir) {
    var target = idx + dir
    if (target < 0 || target >= chapters.length) return
    var nextCh = chapters.slice()
    var tmp = nextCh[idx]
    nextCh[idx] = nextCh[target]
    nextCh[target] = tmp
    if (editingChapterIdx === idx) setEditingChapterIdx(target)
    else if (editingChapterIdx === target) setEditingChapterIdx(idx)
    updateOutline({ chapters: nextCh })
  }

  function removeChapter(idx) {
    if (chapters.length <= 1) return
    var nextCh = chapters.filter(function (_, i) { return i !== idx })
    if (editingChapterIdx === idx) setEditingChapterIdx(-1)
    else if (editingChapterIdx > idx) setEditingChapterIdx(editingChapterIdx - 1)
    updateOutline({ chapters: nextCh })
  }

  function addChapter() {
    var nextIdx = chapters.length
    var nextCh = chapters.concat([{
      id: 'ch-' + (nextIdx + 1),
      title: '第 ' + (nextIdx + 1) + ' 章',
      mood: '推进',
      role: '',
      isClimax: false,
      summary: '描述这一章会发生什么精彩的画面转变…',
      weight: 1,
    }])
    updateOutline({ chapters: nextCh })
    setEditingChapterIdx(nextIdx)
  }

  // 生成等待态 / 空数据态：水平+垂直居中视觉聚焦（max-width: 620px），绝不渲染空毛坯表单！
  if (!hasOutline) {
    return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
      el('div', { className: 'dca-center-stage', 'data-step-view': 'outline', 'data-outline-state': proj.status === 'running' ? 'generating' : 'empty' },
        el('div', { className: 'dca-center-box' },
          proj.status === 'running'
            ? el(LatentCanvasTransition, {
              variant: 'card',
              project: proj,
              liveTimeline: state.liveTimeline,
              taskTree: state.taskTree,
              label: t('outline.generatingTitle'),
              subtitle: t('outline.generatingSub'),
            })
            : el('div', { className: 'dca-empty-guide', 'data-outline-empty': 'true' },
              el('div', { className: 'dca-empty-icon' }, el(SvgMiniIcon, { name: 'list-tree', size: 20 })),
              el('strong', { style: { fontSize: '15px' } }, t('outline.emptyTitle')),
              el('span', { style: { fontSize: '12.5px', color: 'var(--dca-muted)', maxWidth: '380px', lineHeight: 1.6 } }, t('outline.emptySub')),
              el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' } },
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-primary dca-btn-sm',
                  'data-generate-outline-btn': 'true',
                  onClick: function () { controller.rerollOutline() },
                }, el(SvgMiniIcon, { name: 'sparkles', size: 13 }), el('span', null, t('outline.generateNow'))),
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-add-chapter': 'true',
                  onClick: addChapter,
                }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('outline.addChapter'))))))),

      el('div', { className: 'dca-action-bar' },
        el('div', { className: 'dca-action-bar-inner' },
          el('button', {
            type: 'button',
            className: 'dca-btn',
            disabled: proj.status === 'running',
            onClick: function () { controller.rerollOutline() },
          }, el(SvgMiniIcon, { name: 'dice', size: 14 }), el('span', null, t('outline.rerollAll'))),
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-primary',
            'data-advance-to-script': 'true',
            disabled: true,
          }, el(SvgMiniIcon, { name: 'check', size: 14 }), el('span', null, t('outline.nextBtn')), el(SvgMiniIcon, { name: 'arrow-right', size: 14 })))))
  }

  return el('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0 } },
    el('div', { className: 'dca-scroll-stage dca-denoise-reveal', 'data-step-view': 'outline', 'data-outline-state': 'ready' },
      el('div', { className: 'dca-reading-col' },
      // 顶部：故事总纲画报卡（默认完整阅读态，点击编辑切换多行编辑态）
      el('section', { className: 'dca-editorial-hero', 'data-outline-hero': editingSoul ? 'editing' : 'preview' },
        el('div', { className: 'dca-hero-top' },
          el('div', { className: 'dca-hero-title-wrap' },
            el('div', { className: 'dca-hero-kicker' },
              el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
              el('span', null, t('outline.soulTitle'))),
            !editingSoul
              ? el('h2', { className: 'dca-hero-title', 'data-outline-title-preview': 'true' }, safeText(outline.title, '') || safeText(proj.title, '未命名灵感短片'))
              : null),
          el('div', { className: 'dca-hero-actions' },
            el('div', { className: 'dca-dots', 'aria-label': t('outline.paletteLabel') },
              (Array.isArray(outline.palette) ? outline.palette : []).map(function (hex, idx) {
                var c = safeText(hex, '')
                return el('span', { key: idx, className: 'dca-swatch', title: c, style: { background: c } })
              })),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm' + (editingSoul ? ' dca-btn-primary' : ''),
              'data-edit-soul': editingSoul ? 'done' : 'open',
              onClick: function () { setEditingSoul(!editingSoul) },
            },
              el(SvgMiniIcon, { name: editingSoul ? 'check' : 'edit', size: 12 }),
              el('span', null, editingSoul ? t('outline.doneEdit') : t('outline.editSoul'))))),

        !editingSoul
          ? el(React.Fragment, null,
            hasContent(outline.hook)
              ? el('blockquote', { className: 'dca-hook-quote', 'data-outline-hook-preview': 'true' }, safeText(outline.hook, ''))
              : null,
            (hasContent(outline.corePoint) || hasContent(outline.peakMoment))
              ? el('div', { className: 'dca-focal-duo' },
                hasContent(outline.corePoint)
                  ? el('div', { className: 'dca-focal-cell' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'target', size: 13 }),
                      el('span', null, t('outline.corePointLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-outline-core-point-preview': 'true' }, safeText(outline.corePoint, '')))
                  : null,
                hasContent(outline.peakMoment)
                  ? el('div', { className: 'dca-focal-cell dca-focal-cell-peak' },
                    el('div', { className: 'dca-section-label' },
                      el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                      el('span', null, t('outline.peakMomentLabel'))),
                    el('p', { className: 'dca-prose-sm', 'data-outline-peak-moment-preview': 'true' }, safeText(outline.peakMoment, '')))
                  : null)
              : null,
            hasContent(outline.visualMotif)
              ? el('div', { className: 'dca-motif-band' },
                el('div', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'sparkles', size: 13 }),
                  el('span', null, t('outline.motifLabel'))),
                el('p', { className: 'dca-prose', 'data-outline-motif-preview': 'true' }, safeText(outline.visualMotif, '')))
              : null,
            safeAltAngles.length > 0
              ? el('div', { className: 'dca-alt-angles', 'data-alt-angles-bar': 'true' },
                el('div', { className: 'dca-section-label' },
                  el(SvgMiniIcon, { name: 'compass', size: 13 }),
                  el('span', null, t('outline.altAnglesLabel'))),
                el('div', { className: 'dca-alt-angles-row' },
                  safeAltAngles.map(function (ang, idx) {
                    return el('button', {
                      key: ang.id || ('ang-' + idx),
                      type: 'button',
                      className: 'dca-angle-pill',
                      'data-alt-angle-btn': String(idx),
                      disabled: proj.status === 'running',
                      onClick: function () { return controller.switchOutlineAngle(ang) },
                    },
                      el('span', { className: 'dca-angle-label' }, safeText(ang.label, '')),
                      hasContent(ang.angle) && ang.angle !== ang.label
                        ? el('span', { className: 'dca-angle-desc' }, safeText(ang.angle, ''))
                        : null)
                  })))
              : null)
          : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            el('label', { className: 'dca-field-label' },
              t('outline.titleLabel'),
              el('input', {
                className: 'dca-input',
                'data-outline-title': 'true',
                value: outline.title || '',
                onChange: function (e) { updateOutline({ title: e.target.value }) },
              })),
            el('label', { className: 'dca-field-label' },
              t('outline.hookLabel'),
              el('textarea', {
                className: 'dca-card-area',
                rows: 2,
                'data-outline-hook-input': 'true',
                value: outline.hook || '',
                onChange: function (e) { updateOutline({ hook: e.target.value }) },
              })),
            el('label', { className: 'dca-field-label' },
              t('outline.corePointLabel'),
              el('textarea', {
                className: 'dca-card-area',
                rows: 2,
                'data-outline-core-point-input': 'true',
                placeholder: t('outline.corePointPlaceholder'),
                value: outline.corePoint || '',
                onChange: function (e) { updateOutline({ corePoint: e.target.value }) },
              })),
            el('label', { className: 'dca-field-label' },
              t('outline.peakMomentLabel'),
              el('textarea', {
                className: 'dca-card-area',
                rows: 2,
                'data-outline-peak-moment-input': 'true',
                placeholder: t('outline.peakMomentPlaceholder'),
                value: outline.peakMoment || '',
                onChange: function (e) { updateOutline({ peakMoment: e.target.value }) },
              })),
            el('label', { className: 'dca-field-label' },
              t('outline.motifLabel'),
              el('textarea', {
                className: 'dca-card-area',
                rows: 3,
                'data-outline-motif-input': 'true',
                value: outline.visualMotif || '',
                onChange: function (e) { updateOutline({ visualMotif: e.target.value }) },
              })))),

      // 下方：章节故事卡片流（默认舒展阅读态）
      el('div', { className: 'dca-chapter-flow' },
        chapters.map(function (ch, idx) {
          var isEditing = editingChapterIdx === idx
          var isClimax = ch.isClimax === true
          var safeRole = safeText(ch.role, '')
          return el('article', {
            key: ch.id || idx,
            className: 'dca-card' + (isClimax ? ' dca-card-climax' : ''),
            'data-outline-card': String(idx),
            'data-card-mode': isEditing ? 'editing' : 'preview',
            'data-chapter-climax': isClimax ? 'true' : 'false',
          },
            el('div', { className: 'dca-card-head' },
              el('span', { className: 'dca-badge' }, String(idx + 1).padStart(2, '0')),
              !isEditing
                ? el('h3', { className: 'dca-card-title', 'data-chapter-title-preview': String(idx) }, safeText(ch.title, '') || ('第 ' + (idx + 1) + ' 章'))
                : el('input', {
                  className: 'dca-input',
                  'data-chapter-title-input': String(idx),
                  style: { fontWeight: 700, padding: '4px 8px' },
                  value: safeText(ch.title, ''),
                  onChange: function (e) { updateChapter(idx, { title: e.target.value }) },
                }),
              el('div', { className: 'dca-card-tools' },
                !isEditing
                  ? el(React.Fragment, null,
                    !isClimax
                      ? el('button', {
                        type: 'button',
                        className: 'dca-icon-btn',
                        title: t('outline.setClimax'),
                        'data-set-climax-chapter': String(idx),
                        onClick: function () { setClimaxChapter(idx) },
                      }, el(SvgMiniIcon, { name: 'star', size: 13 }))
                      : null,
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: '上移',
                      disabled: idx === 0,
                      onClick: function () { moveChapter(idx, -1) },
                    }, el(SvgMiniIcon, { name: 'arrow-up', size: 13 })),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: '下移',
                      disabled: idx === chapters.length - 1,
                      onClick: function () { moveChapter(idx, 1) },
                    }, el(SvgMiniIcon, { name: 'arrow-down', size: 13 })),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: t('outline.rerollChapter'),
                      onClick: function () { controller.rerollOutline(idx) },
                    }, el(SvgMiniIcon, { name: 'sparkles', size: 13 })),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      title: t('outline.editChapter'),
                      'data-edit-chapter': String(idx),
                      onClick: function () { setEditingChapterIdx(idx) },
                    }, el(SvgMiniIcon, { name: 'edit', size: 13 })),
                    chapters.length > 1
                      ? el('button', {
                        type: 'button',
                        className: 'dca-icon-btn dca-icon-btn-danger',
                        title: '删除本章',
                        onClick: function () { removeChapter(idx) },
                      }, el(SvgMiniIcon, { name: 'trash', size: 13 }))
                      : null)
                  : el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-primary dca-btn-sm',
                    'data-done-chapter': String(idx),
                    onClick: function () { setEditingChapterIdx(-1) },
                  }, el(SvgMiniIcon, { name: 'check', size: 12 }), el('span', null, t('outline.doneEdit'))))),

            !isEditing
              ? el(React.Fragment, null,
                el('div', { className: 'dca-card-tags' },
                  isClimax
                    ? el('span', { className: 'dca-climax-badge', 'data-chapter-climax-badge': String(idx) },
                      el(SvgMiniIcon, { name: 'star', size: 11 }),
                      el('span', null, t('outline.climaxBadge')))
                    : null,
                  hasContent(safeRole) && !(isClimax && safeRole === '全片名场面')
                    ? el('span', { className: 'dca-role-pill' }, safeRole)
                    : null,
                  hasContent(ch.mood) ? el('span', { className: 'dca-mood-pill' }, safeText(ch.mood, '')) : null,
                  renderWeightMeter(ch.weight)),
                el('p', { className: 'dca-prose-sm', 'data-chapter-summary-preview': String(idx) }, safeText(ch.summary, '')))
              : el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                  el('input', {
                    className: 'dca-input',
                    'data-chapter-role-input': String(idx),
                    style: { maxWidth: '132px', fontSize: '12px', padding: '4px 8px' },
                    value: safeRole,
                    placeholder: t('outline.rolePlaceholder'),
                    onChange: function (e) { updateChapter(idx, { role: e.target.value }) },
                  }),
                  el('input', {
                    className: 'dca-input',
                    style: { maxWidth: '110px', fontSize: '12px', padding: '4px 8px' },
                    value: safeText(ch.mood, ''),
                    placeholder: '情绪词',
                    onChange: function (e) { updateChapter(idx, { mood: e.target.value }) },
                  }),
                  el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: 'var(--dca-muted)' } },
                    '节奏比重',
                    el('input', {
                      className: 'dca-input',
                      type: 'number',
                      step: '0.5',
                      min: '0.5',
                      max: '4',
                      style: { maxWidth: '64px', textAlign: 'center', padding: '4px 6px' },
                      value: String(ch.weight || 1),
                      onChange: function (e) { updateChapter(idx, { weight: Number(e.target.value) || 1 }) },
                    })),
                  isClimax
                    ? el('span', { className: 'dca-climax-badge' },
                      el(SvgMiniIcon, { name: 'star', size: 11 }),
                      el('span', null, t('outline.climaxBadge')))
                    : el('button', {
                      type: 'button',
                      className: 'dca-btn dca-btn-sm',
                      'data-edit-set-climax-chapter': String(idx),
                      onClick: function () { setClimaxChapter(idx) },
                    }, el(SvgMiniIcon, { name: 'star', size: 11 }), el('span', null, t('outline.setClimax')))),
                el('textarea', {
                  className: 'dca-card-area',
                  rows: 4,
                  'data-chapter-summary-input': String(idx),
                  value: ch.summary || '',
                  onChange: function (e) { updateChapter(idx, { summary: e.target.value }) },
                })))
        })),

      el('div', null,
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-sm',
          'data-add-chapter': 'true',
          onClick: addChapter,
        }, el(SvgMiniIcon, { name: 'plus', size: 13 }), el('span', null, t('outline.addChapter')))))),

    el('div', { className: 'dca-action-bar' },
      el('div', { className: 'dca-action-bar-inner' },
        el('button', {
          type: 'button',
          className: 'dca-btn',
          onClick: function () { controller.rerollOutline() },
        }, el(SvgMiniIcon, { name: 'dice', size: 14 }), el('span', null, t('outline.rerollAll'))),
        el('button', {
          type: 'button',
          className: 'dca-btn dca-btn-primary',
          'data-advance-to-script': 'true',
          disabled: proj.status === 'running' && chapters.length === 0,
          onClick: function () { controller.advanceOutlineToScript(outline) },
        }, el(SvgMiniIcon, { name: 'check', size: 14 }), el('span', null, t('outline.nextBtn')), el(SvgMiniIcon, { name: 'arrow-right', size: 14 })))))
}
