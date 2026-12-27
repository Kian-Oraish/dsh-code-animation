// ==========================================================================
// views/launchpad.js · 灵感启动台（三入口投喂舱 + 拖拽导入 + 脑洞骰子 + 6 画风卡）
// ==========================================================================

function LaunchpadView(props) {
  var el = React.createElement
  var t = props.t
  var state = props.state
  var draft = props.draft || (state && state.app && state.app.launchDraft) || createLaunchDraft()
  var controller = props.controller

  var _drag = React.useState(false)
  var isDragging = _drag[0]
  var setDragging = _drag[1]

  var _prefs = React.useState(false)
  var prefsOpen = _prefs[0]
  var setPrefsOpen = _prefs[1]

  var _err = React.useState('')
  var localErr = _err[0]
  var setLocalErr = _err[1]

  var _starting = React.useState(false)
  var starting = _starting[0]
  var setStarting = _starting[1]

  var _modelOpen = React.useState(false)
  var modelMenuOpen = _modelOpen[0]
  var setModelMenuOpen = _modelOpen[1]

  var _effortOpen = React.useState(false)
  var effortMenuOpen = _effortOpen[0]
  var setEffortMenuOpen = _effortOpen[1]

  var _modelQuery = React.useState('')
  var modelQuery = _modelQuery[0]
  var setModelQuery = _modelQuery[1]

  var _activeIdx = React.useState(0)
  var activeModelIdx = _activeIdx[0]
  var setActiveModelIdx = _activeIdx[1]

  var _favRenameVal = React.useState('')
  var favRenameVal = _favRenameVal[0]
  var setFavRenameVal = _favRenameVal[1]

  var fileInputRef = React.useRef ? React.useRef(null) : { current: null }
  var modelBarRef = React.useRef ? React.useRef(null) : { current: null }

  var modelCatalog = (state && state.modelCatalog) || emptyModelCatalog()
  var effectiveModel = resolveEffectiveLaunchModel(draft, modelCatalog)
  var catalogGroups = (Array.isArray(modelCatalog.groups) ? modelCatalog.groups : []).filter(function (g) {
    return g && typeof g === 'object' && Array.isArray(g.models)
  })
  var totalModelCount = 0
  for (var gi = 0; gi < catalogGroups.length; gi += 1) {
    totalModelCount += catalogGroups[gi].models.filter(Boolean).length
  }
  var showModelSearch = totalModelCount > 4
  var filteredGroups = (showModelSearch ? filterModelCatalogGroups(catalogGroups, modelQuery) : catalogGroups).filter(function (g) {
    return g && typeof g === 'object' && Array.isArray(g.models)
  })
  var flatFilteredModels = []
  for (var fg = 0; fg < filteredGroups.length; fg += 1) {
    var grp = filteredGroups[fg]
    for (var fm = 0; fm < grp.models.length; fm += 1) {
      if (grp.models[fm] && typeof grp.models[fm] === 'object') {
        flatFilteredModels.push({ group: grp, model: grp.models[fm] })
      }
    }
  }
  var effortList = (effectiveModel.reasoning && Array.isArray(effectiveModel.reasoning.efforts))
    ? effectiveModel.reasoning.efforts.filter(function (ef) { return ef && typeof ef === 'object' })
    : []
  var currentEffortObj = null
  for (var ei = 0; ei < effortList.length; ei += 1) {
    if (effortList[ei].id === effectiveModel.reasoningEffort) {
      currentEffortObj = effortList[ei]
      break
    }
  }

  var isMac = true
  try {
    if (typeof navigator !== 'undefined') {
      var plat = String(navigator.platform || navigator.userAgent || '')
      isMac = /mac|iphone|ipad|ipod/i.test(plat)
    }
  } catch (e) { isMac = true }

  React.useEffect(function () {
    if (!modelMenuOpen && !effortMenuOpen) return undefined
    function onDocPointerDown(ev) {
      var box = modelBarRef.current
      if (box && typeof box.contains === 'function' && ev && ev.target && box.contains(ev.target)) return
      setModelMenuOpen(false)
      setEffortMenuOpen(false)
    }
    function onDocKeyDown(ev) {
      if (ev && ev.key === 'Escape') {
        setModelMenuOpen(false)
        setEffortMenuOpen(false)
      }
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('pointerdown', onDocPointerDown)
      document.addEventListener('keydown', onDocKeyDown)
      return function () {
        document.removeEventListener('pointerdown', onDocPointerDown)
        document.removeEventListener('keydown', onDocKeyDown)
      }
    }
    return undefined
  }, [modelMenuOpen, effortMenuOpen])

  function selectCatalogModel(group, model) {
    if (!group || !model || !controller || typeof controller.setDraftModelSelection !== 'function') return
    var defEffort = (model.reasoning && hasContent(model.reasoning.defaultEffort)) ? model.reasoning.defaultEffort : ''
    controller.setDraftModelSelection({
      provider: group.id,
      model: model.id,
      reasoningEffort: defEffort,
      modelName: model.name,
      providerName: group.name,
    })
    setModelMenuOpen(false)
    setModelQuery('')
  }

  function selectEffortLevel(effortId) {
    if (!effectiveModel.provider || !effectiveModel.model || !controller || typeof controller.setDraftModelSelection !== 'function') return
    controller.setDraftModelSelection({
      provider: effectiveModel.provider,
      model: effectiveModel.model,
      reasoningEffort: effortId || '',
      modelName: effectiveModel.modelName,
      providerName: effectiveModel.providerName,
    })
    setEffortMenuOpen(false)
  }

  var modelTriggerText = effectiveModel.modelName
    || (modelCatalog.status === 'loading' ? t('launch.modelLoading') : t('launch.modelFollowDefault'))
  var modelTriggerTitle = effectiveModel.providerName && effectiveModel.modelName
    ? (effectiveModel.providerName + ' / ' + effectiveModel.modelName)
    : modelTriggerText
  var effortLabelText = currentEffortObj
    ? currentEffortObj.name
    : (effectiveModel.reasoningEffort || t('launch.effortDefault'))

  var wsItems = (state.workspaces && Array.isArray(state.workspaces.items)) ? state.workspaces.items : []
  var selectedWsId = draft.workspaceId || (state.workspaces && state.workspaces.selectedId) || (wsItems[0] ? wsItems[0].workspaceId : '')
  var selectedWs = null
  for (var i = 0; i < wsItems.length; i += 1) {
    if (wsItems[i].workspaceId === selectedWsId) { selectedWs = wsItems[i]; break }
  }
  if (!selectedWs && wsItems.length > 0) selectedWs = wsItems[0]

  var recentProjects = startedProjectsOf(state.app).filter(function (item) {
    return item && typeof item === 'object'
  }).slice(0, 4)

  function handleFileRead(file) {
    if (!file) return
    setLocalErr('')
    if (typeof file.text === 'function') {
      file.text().then(function (txt) {
        controller.importDocumentText(file.name || 'imported.md', txt)
      }).catch(function () {
        setLocalErr('读取文档失败，请换一个 .md / .txt / .json 文件试试')
      })
      return
    }
    if (typeof FileReader !== 'undefined') {
      var reader = new FileReader()
      reader.onload = function () {
        controller.importDocumentText(file.name || 'imported.md', String(reader.result || ''))
      }
      reader.readAsText(file)
    }
  }

  function handleStart() {
    if (starting) return
    if (!hasContent(draft.rawInput)) {
      setLocalErr(t('launch.emptyErr'))
      return
    }
    setLocalErr('')
    setStarting(true)
    controller.startStudioProject({
      workspaceId: selectedWs ? selectedWs.workspaceId : selectedWsId,
    }).then(function (res) {
      setStarting(false)
      if (res && res.ok === false) setLocalErr(res.error || '启动失败，请重试')
    }).catch(function (err) {
      setStarting(false)
      setLocalErr(describeErr(err) || '启动失败，请重试')
    })
  }

  var placeholder = draft.entryMode === 'outline'
    ? t('launch.placeholderOutline')
    : (draft.entryMode === 'script' ? t('launch.placeholderScript') : t('launch.placeholderIdea'))

  return el('div', { className: 'dca-launch', 'data-view': 'launch', 'data-width-tier': props.widthTier || 'wide' },
    el('div', { className: 'dca-launch-inner' },
      el('div', { className: 'dca-launch-head' },
        el('h1', { className: 'dca-launch-title' }, t('launch.headline')),
        el('p', { className: 'dca-launch-sub' }, t('launch.sub'))),

      recentProjects.length > 0
        ? el('div', { className: 'dca-recent-section', 'data-recent-projects': 'true' },
          el('div', { className: 'dca-recent-head' },
            el('span', { className: 'dca-section-label' },
              el(SvgMiniIcon, { name: 'history', size: 12 }),
              el('span', null, '最近创作项目 (' + recentProjects.length + ')'))),
          el('div', { className: 'dca-recent-grid' },
            recentProjects.map(function (item) {
              return el('div', { key: item.id, className: 'dca-recent-card' },
                el('button', {
                  type: 'button',
                  className: 'dca-recent-btn',
                  'data-resume-recent': item.id,
                  onClick: function () { controller.resumeStudio(item.id) },
                },
                  el(SvgMiniIcon, { name: 'filmstrip', size: 13 }),
                  el('span', { className: 'dca-recent-title' }, safeText(item.title, '未命名灵感短片') || '未命名灵感短片'),
                  el('span', { className: 'dca-badge dca-badge-neutral' }, projectStageBadge(item))),
                el('button', {
                  type: 'button',
                  className: 'dca-icon-btn dca-icon-btn-danger dca-recent-del',
                  'data-delete-recent': item.id,
                  title: '移除该项目记录',
                  onClick: function (ev) {
                    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation()
                    controller.deleteProject(item.id)
                  },
                }, el(SvgMiniIcon, { name: 'trash', size: 12 })))
            })))
        : null,

      // 三态灵感投喂舱（严格读写独立 launchDraft，绝不污染已建项目）
      el('div', {
        className: 'dca-pod' + (isDragging ? ' dca-pod-drag' : ''),
        'data-entry-pod': draft.entryMode,
        onDragOver: function (e) {
          if (e && typeof e.preventDefault === 'function') e.preventDefault()
          setDragging(true)
        },
        onDragLeave: function () { setDragging(false) },
        onDrop: function (e) {
          if (e && typeof e.preventDefault === 'function') e.preventDefault()
          setDragging(false)
          var f = e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]
          if (f) handleFileRead(f)
        },
      },
        el('div', { className: 'dca-pod-bar' },
          el('div', { className: 'dca-pod-tabs', role: 'tablist' }, [
            { id: 'idea', icon: 'bulb', label: t('launch.entryIdea') },
            { id: 'outline', icon: 'list-tree', label: t('launch.entryOutline') },
            { id: 'script', icon: 'clapper', label: t('launch.entryScript') },
          ].map(function (tab) {
            var on = draft.entryMode === tab.id
            return el('button', {
              key: tab.id,
              type: 'button',
              role: 'tab',
              'aria-selected': on ? 'true' : 'false',
              'data-entry-tab': tab.id,
              className: 'dca-pod-tab' + (on ? ' dca-pod-tab-on' : ''),
              onClick: function () { controller.setDraftField('entryMode', tab.id) },
            }, el(SvgMiniIcon, { name: tab.icon, size: 13 }), el('span', null, tab.label))
          })),
          el('div', { className: 'dca-pod-actions' },
            el('input', {
              ref: fileInputRef,
              type: 'file',
              accept: '.md,.txt,.json',
              style: { display: 'none' },
              'data-import-file-input': 'true',
              onChange: function (e) {
                var f = e && e.target && e.target.files && e.target.files[0]
                if (f) handleFileRead(f)
                if (e && e.target) e.target.value = ''
              },
            }),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-import-doc-btn': 'true',
              title: t('launch.importDoc'),
              'aria-label': t('launch.importDoc'),
              onClick: function () {
                if (fileInputRef.current && typeof fileInputRef.current.click === 'function') {
                  fileInputRef.current.click()
                }
              },
            }, el(SvgMiniIcon, { name: 'upload', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.importDoc'))),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm' + (state.diceSpinSeq > 0 ? ' dca-dice-spin' : ''),
              'data-roll-dice': 'true',
              title: t('launch.dice'),
              'aria-label': t('launch.dice'),
              onClick: function () {
                setLocalErr('')
                if (controller && typeof controller.rollIdeaSparks === 'function') {
                  controller.rollIdeaSparks()
                } else if (controller && typeof controller.rollIdeaBlindbox === 'function') {
                  controller.rollIdeaBlindbox()
                }
              },
            }, el(SvgMiniIcon, { key: 'dice-' + state.diceSpinSeq, name: 'dice', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.dice'))))),

        hasContent(draft.importedFileName)
          ? el('div', { className: 'dca-file-badge', 'data-imported-badge': draft.importedFileName },
            el(SvgMiniIcon, { name: 'paperclip', size: 12 }),
            el('span', null, '已载入：' + draft.importedFileName))
          : null,

        el('textarea', {
          className: 'dca-textarea',
          'data-launch-textarea': 'true',
          value: draft.rawInput || '',
          placeholder: isDragging ? t('launch.dropHint') : placeholder,
          onChange: function (e) {
            if (localErr) setLocalErr('')
            controller.setDraftField('rawInput', e.target.value)
          },
          onKeyDown: function (e) {
            if (e && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              if (typeof e.preventDefault === 'function') e.preventDefault()
              handleStart()
            }
          },
        }),

        el('div', { className: 'dca-pod-foot' },
          el('div', { className: 'dca-pod-model-bar', ref: modelBarRef },
            el('div', { className: 'dca-pod-model-wrap' },
              el('button', {
                type: 'button',
                className: 'dca-model-pill' + (modelMenuOpen ? ' dca-model-pill-on' : ''),
                'data-launch-model-trigger': 'true',
                'aria-haspopup': 'listbox',
                'aria-expanded': modelMenuOpen ? 'true' : 'false',
                title: modelTriggerTitle,
                onClick: function () {
                  var nextOpen = !modelMenuOpen
                  setEffortMenuOpen(false)
                  setModelMenuOpen(nextOpen)
                  if (nextOpen) {
                    setActiveModelIdx(0)
                    if (
                      (modelCatalog.status !== 'ready' || totalModelCount === 0)
                      && modelCatalog.status !== 'loading'
                      && controller && typeof controller.refreshModelCatalog === 'function'
                    ) {
                      controller.refreshModelCatalog(false)
                    }
                  }
                },
              },
                el(SvgMiniIcon, { name: 'cpu', size: 12 }),
                el('span', { className: 'dca-model-pill-label' }, modelTriggerText),
                effectiveModel.badgeText
                  ? el('span', { className: 'dca-model-badge dca-model-badge-' + (effectiveModel.badgeTone || 'neutral') }, effectiveModel.badgeText)
                  : null,
                el(SvgMiniIcon, { name: 'chevron-down', size: 11 })),

              modelMenuOpen
                ? el('div', {
                  className: 'dca-popover dca-model-popover',
                  'data-launch-model-popover': 'true',
                  role: 'listbox',
                  onKeyDown: function (ev) {
                    if (!ev) return
                    if (ev.key === 'Escape') {
                      setModelMenuOpen(false)
                      return
                    }
                    if (ev.key === 'ArrowDown') {
                      if (typeof ev.preventDefault === 'function') ev.preventDefault()
                      if (flatFilteredModels.length > 0) setActiveModelIdx((activeModelIdx + 1) % flatFilteredModels.length)
                      return
                    }
                    if (ev.key === 'ArrowUp') {
                      if (typeof ev.preventDefault === 'function') ev.preventDefault()
                      if (flatFilteredModels.length > 0) setActiveModelIdx((activeModelIdx - 1 + flatFilteredModels.length) % flatFilteredModels.length)
                      return
                    }
                    if (ev.key === 'Enter' && flatFilteredModels[activeModelIdx]) {
                      if (typeof ev.preventDefault === 'function') ev.preventDefault()
                      selectCatalogModel(flatFilteredModels[activeModelIdx].group, flatFilteredModels[activeModelIdx].model)
                    }
                  },
                },
                  el('div', { className: 'dca-model-pop-head' },
                    showModelSearch
                      ? el('div', { className: 'dca-model-search-wrap' },
                        el(SvgMiniIcon, { name: 'search', size: 12 }),
                        el('input', {
                          type: 'text',
                          className: 'dca-model-search',
                          'data-model-search-input': 'true',
                          value: modelQuery,
                          placeholder: t('launch.modelSearch'),
                          onChange: function (ev) {
                            setModelQuery(ev.target.value)
                            setActiveModelIdx(0)
                          },
                        }),
                        modelQuery
                          ? el('button', {
                            type: 'button',
                            className: 'dca-icon-btn dca-model-clear-btn',
                            'aria-label': '清空搜索',
                            onClick: function () { setModelQuery(''); setActiveModelIdx(0) },
                          }, el(SvgMiniIcon, { name: 'close', size: 11 }))
                          : null)
                      : el('span', { className: 'dca-model-pop-title' }, t('launch.modelPlaceholder')),
                    el('button', {
                      type: 'button',
                      className: 'dca-icon-btn',
                      'data-model-refresh': 'true',
                      title: t('launch.modelRefresh'),
                      'aria-label': t('launch.modelRefresh'),
                      onClick: function () {
                        if (controller && typeof controller.refreshModelCatalog === 'function') {
                          controller.refreshModelCatalog(true)
                        }
                      },
                    }, el(SvgMiniIcon, { name: 'refresh', size: 12 }))),

                  filteredGroups.length > 0
                    ? el('div', { className: 'dca-model-groups' }, (function () {
                      var flatCounter = -1
                      return filteredGroups.map(function (group) {
                        var grpModels = group.models.filter(function (m) { return m && typeof m === 'object' })
                        return el('div', { key: safeText(group.id, ''), className: 'dca-model-group' },
                          el('div', { className: 'dca-model-group-label' }, safeText(group.name, group.id)),
                          grpModels.map(function (model) {
                            flatCounter += 1
                            var rowIdx = flatCounter
                            var selected = effectiveModel.provider === group.id && effectiveModel.model === model.id
                            var highlighted = rowIdx === activeModelIdx
                            return el('button', {
                              key: safeText(group.id, '') + '/' + safeText(model.id, ''),
                              type: 'button',
                              role: 'option',
                              'aria-selected': selected ? 'true' : 'false',
                              'data-model-option': safeText(group.id, '') + '/' + safeText(model.id, ''),
                              className: 'dca-model-option' + (selected ? ' dca-model-option-on' : '') + (highlighted ? ' dca-model-option-active' : ''),
                              onMouseEnter: function () { setActiveModelIdx(rowIdx) },
                              onClick: function () { selectCatalogModel(group, model) },
                            },
                              el('span', { className: 'dca-model-opt-main' },
                                el('span', { className: 'dca-model-opt-name' }, safeText(model.name, model.id)),
                                hasContent(model.badgeText)
                                  ? el('span', { className: 'dca-model-badge dca-model-badge-' + safeText(model.badgeTone, 'neutral') }, safeText(model.badgeText, ''))
                                  : null),
                              selected ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null)
                          }))
                      })
                    })())
                    : el('div', { className: 'dca-model-empty' },
                      modelCatalog.status === 'loading'
                        ? t('launch.modelLoading')
                        : (modelQuery
                          ? t('launch.modelNoMatch')
                          : (modelCatalog.status === 'error' && hasContent(modelCatalog.error) ? safeText(modelCatalog.error, '') : t('launch.modelEmpty')))),

                  (Array.isArray(modelCatalog.failures) && modelCatalog.failures.length > 0)
                    ? el('div', { className: 'dca-model-failures' },
                      modelCatalog.failures.filter(function (fl) { return fl && typeof fl === 'object' }).map(function (fl, fi) {
                        return el('div', { key: safeText(fl.id, String(fi)), className: 'dca-model-failure' },
                          el('span', { className: 'dca-model-failure-name' }, safeText(fl.name, '未知渠道') + '：'),
                          el('span', null, safeText(fl.message, '')))
                      }))
                    : null)
                : null),

            effortList.length > 0
              ? el('div', { className: 'dca-pod-effort-wrap' },
                el('button', {
                  type: 'button',
                  className: 'dca-effort-pill' + (effortMenuOpen ? ' dca-model-pill-on' : ''),
                  'data-launch-effort-trigger': 'true',
                  'aria-haspopup': 'listbox',
                  'aria-expanded': effortMenuOpen ? 'true' : 'false',
                  title: t('launch.effortPrefix') + ' · ' + effortLabelText,
                  onClick: function () {
                    setModelMenuOpen(false)
                    setEffortMenuOpen(!effortMenuOpen)
                  },
                },
                  el(SvgMiniIcon, { name: 'sparkles', size: 11 }),
                  el('span', { className: 'dca-effort-prefix' }, t('launch.effortPrefix') + ' · '),
                  el('span', { className: 'dca-effort-val' }, effortLabelText),
                  el(SvgMiniIcon, { name: 'chevron-down', size: 10 })),

                effortMenuOpen
                  ? el('div', {
                    className: 'dca-popover dca-effort-popover',
                    'data-launch-effort-popover': 'true',
                    role: 'listbox',
                  },
                    effortList.map(function (ef) {
                      var efSelected = effectiveModel.reasoningEffort === ef.id
                      return el('button', {
                        key: ef.id,
                        type: 'button',
                        role: 'option',
                        'aria-selected': efSelected ? 'true' : 'false',
                        'data-effort-option': ef.id,
                        className: 'dca-model-option' + (efSelected ? ' dca-model-option-on' : ''),
                        onClick: function () { selectEffortLevel(ef.id) },
                      },
                        el('span', { className: 'dca-model-opt-main' },
                          el('span', { className: 'dca-model-opt-name' }, safeText(ef.name, ef.id))),
                        efSelected ? el(SvgMiniIcon, { name: 'check', size: 12 }) : null)
                    }))
                  : null)
              : null),

          el('span', { className: 'dca-pod-shortcut' }, isMac ? t('launch.shortcutHint') : t('launch.shortcutHintWin'))),

        (function () {
          var sparks = (state && state.sparks) || emptySparkState()
          if (!sparks.open) return null
          var rawTrim = String(draft.rawInput || '').trim()
          var sparkItems = (Array.isArray(sparks.items) ? sparks.items : []).filter(function (sp) {
            return sp && typeof sp === 'object' && !Array.isArray(sp)
          })
          var matchesApplied = false
          for (var si = 0; si < sparkItems.length; si += 1) {
            var spItem = sparkItems[si]
            if (spItem && (rawTrim === String(spItem.prompt || '').trim() || rawTrim === String(spItem.text || '').trim())) {
              matchesApplied = true
              break
            }
          }
          var hasUserSeed = rawTrim.length > 0 && !matchesApplied
          var statusText = sparks.loading
            ? (sparks.modelLabel ? t('spark.loadingWithModel', { model: sparks.modelLabel }) : t('spark.loading'))
            : (sparks.source === 'llm' && sparks.modelLabel
              ? t('spark.sourceLlm', { model: sparks.modelLabel })
              : t('spark.sourceProcedural'))

          return el('div', { className: 'dca-spark-tray', 'data-spark-tray': 'true' },
            el('div', { className: 'dca-spark-head' },
              el('div', { className: 'dca-spark-cats', role: 'tablist' },
                SPARK_CATEGORIES.map(function (cat) {
                  var catOn = (sparks.category || 'random') === cat.id
                  return el('button', {
                    key: cat.id,
                    type: 'button',
                    role: 'tab',
                    'aria-selected': catOn ? 'true' : 'false',
                    'data-spark-cat': cat.id,
                    className: 'dca-spark-cat' + (catOn ? ' dca-spark-cat-on' : ''),
                    disabled: sparks.loading,
                    onClick: function () {
                      if (controller && typeof controller.setSparkCategory === 'function') {
                        controller.setSparkCategory(cat.id)
                      }
                    },
                  }, t(cat.labelKey) || cat.label)
                })),
              el('div', { className: 'dca-spark-tools' },
                hasUserSeed
                  ? el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-sm',
                    'data-spark-expand-seed': 'true',
                    disabled: sparks.loading,
                    onClick: function () {
                      if (controller && typeof controller.rollIdeaSparks === 'function') {
                        controller.rollIdeaSparks({ useSeedText: true, autoApplyFirst: false })
                      }
                    },
                  }, el(SvgMiniIcon, { name: 'sparkles', size: 12 }), el('span', { className: 'dca-spark-tool-label' }, t('spark.expandSeed')))
                  : null,
                el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm' + (state.diceSpinSeq > 0 ? ' dca-dice-spin' : ''),
                  'data-spark-reroll': 'true',
                  disabled: sparks.loading,
                  title: t('spark.reroll'),
                  'aria-label': t('spark.reroll'),
                  onClick: function () {
                    if (controller && typeof controller.rollIdeaSparks === 'function') {
                      controller.rollIdeaSparks({ useSeedText: hasUserSeed, autoApplyFirst: false })
                    }
                  },
                }, el(SvgMiniIcon, { key: 'reroll-' + state.diceSpinSeq, name: 'dice', size: 12 }), el('span', { className: 'dca-spark-tool-label' }, t('spark.reroll'))),
                el('button', {
                  type: 'button',
                  className: 'dca-icon-btn',
                  'data-spark-close': 'true',
                  title: t('spark.close'),
                  'aria-label': t('spark.close'),
                  onClick: function () {
                    if (controller && typeof controller.closeSparkTray === 'function') {
                      controller.closeSparkTray()
                    }
                  },
                }, el(SvgMiniIcon, { name: 'close', size: 12 })))),

            el('div', { className: 'dca-spark-status' },
              el('span', { className: 'dca-spark-source' },
                el(SvgMiniIcon, { name: sparks.loading ? 'sparkles' : 'compass', size: 11 }),
                el('span', null, statusText)),
              !sparks.loading
                ? el('span', { className: 'dca-spark-hint' },
                  (draft.fieldSources && draft.fieldSources.style === 'user')
                    ? t('spark.applyHintKeepStyle')
                    : t('spark.applyHint'))
                : null),

            sparks.loading
              ? el('div', { className: 'dca-spark-grid', 'data-spark-loading': 'true' },
                [0, 1, 2].map(function (idx) {
                  return el('div', { key: idx, className: 'dca-spark-skel', 'aria-hidden': 'true' },
                    el('div', { className: 'dca-spark-skel-art' }),
                    el('div', { className: 'dca-spark-skel-line dca-spark-skel-lg' }),
                    el('div', { className: 'dca-spark-skel-line dca-spark-skel-md' }),
                    el('div', { className: 'dca-spark-skel-line dca-spark-skel-sm' }))
                }))
              : el('div', { className: 'dca-spark-grid', 'data-spark-grid': 'true' },
                sparkItems.slice(0, 3).map(function (sp, idx) {
                  var vr = sp.visualRef || {}
                  var pal = Array.isArray(vr.palette) ? vr.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#F472B6']
                  var isSelected = sparks.activeSparkId === sp.id
                  return el('button', {
                    key: sp.id || idx,
                    type: 'button',
                    className: 'dca-spark-card' + (isSelected ? ' dca-spark-card-on' : ''),
                    'data-spark-card': sp.id || ('spark-' + idx),
                    'aria-pressed': isSelected ? 'true' : 'false',
                    onClick: function () {
                      setLocalErr('')
                      if (controller && typeof controller.applySparkToDraft === 'function') {
                        controller.applySparkToDraft(sp)
                      }
                    },
                  },
                    el('div', { className: 'dca-spark-art' },
                      el(SparkVisualRefArt, { composition: vr.composition, palette: pal, uid: safeText(sp.id, String(idx)) + '-' + idx }),
                      el('div', { className: 'dca-spark-art-badges' },
                        el('span', { className: 'dca-spark-art-tag' }, safeText(sp.tag, '创意灵感') || '创意灵感'),
                        el('span', { className: 'dca-spark-art-tag' }, safeText(sp.aspectRatio, '16:9') || '16:9')),
                      el('span', { className: 'dca-preview-disclaimer', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                      el('div', { className: 'dca-spark-art-dots' },
                        el('span', { className: 'dca-spark-pal-label' }, t('spark.suggestedPairing')),
                        pal.slice(0, 5).map(function (hex, hi) {
                          var c = safeText(hex, '#38BDF8')
                          return el('span', { key: hi, className: 'dca-spark-dot', style: { background: c }, title: c })
                        }))),
                    el('div', { className: 'dca-spark-body' },
                      el('div', { className: 'dca-spark-title-row' },
                        el('span', { className: 'dca-spark-title' }, safeText(sp.title, '灵感提案') || '灵感提案'),
                        isSelected
                          ? el('span', { className: 'dca-spark-applied' },
                            el(SvgMiniIcon, { name: 'check', size: 10 }),
                            el('span', null, t('spark.applied')))
                          : null),
                      el('div', { className: 'dca-spark-hook' }, safeText(sp.hook, '')),
                      el('div', { className: 'dca-spark-motion' },
                        el(SvgMiniIcon, { name: 'camera', size: 11 }),
                        el('span', null, safeText(vr.motionNote, '弹簧过冲 · 丝滑承接') || '弹簧过冲 · 丝滑承接'))))
                })))
        })()),

      // 我的画风收藏夹独立专区 + 6 张动态微缩 Vibe Motion 画风灵感卡
      (function () {
        var favState = (state && state.favoriteStyles) || { items: [], expanded: false, editingFavId: '' }
        var favItems = (Array.isArray(favState.items) ? favState.items : []).filter(function (it) {
          return it && typeof it === 'object' && it.snapshot && typeof it.snapshot === 'object'
        })
        var favExpanded = favState.expanded === true
        var editingFavId = safeText(favState.editingFavId, '')
        var visibleFavs = favExpanded ? favItems : favItems.slice(0, 3)

        var vibeState = (state && state.vibeStyles) || emptyVibeStylesState()
        var vibeItems = (Array.isArray(vibeState.items) && vibeState.items.length > 0 ? vibeState.items : STYLE_CARDS.slice(0, 5))
          .filter(function (c) { return c && typeof c === 'object' })
          .slice(0, 5)
        var customCard = STYLE_CARDS[5]
        var hasRawIdea = hasContent(draft.rawInput)
        var vibeSpin = Number(state && state.vibeSpinSeq || 0)
        var lockedSnap = (draft.styleSnapshot && typeof draft.styleSnapshot === 'object' && !Array.isArray(draft.styleSnapshot))
          ? draft.styleSnapshot
          : null
        var isClassicId = STYLE_CARDS.some(function (sc) { return sc.id === draft.styleId })
        var showDnaBar = Boolean(lockedSnap && draft.styleId !== 'custom_dna' && (!isClassicId || vibeState.mode === 'rolled'))
        var lockedFavHit = lockedSnap ? findFavoriteForStyle(favItems, lockedSnap) : null
        var vibeSourceText = vibeState.source === 'llm' && vibeState.modelLabel
          ? t('vibe.sourceLlm', { model: vibeState.modelLabel })
          : (vibeState.source === 'procedural' ? t('vibe.sourceProcedural') : '')

        function commitFavRename(favId) {
          var nextTitle = String(favRenameVal || '').trim()
          if (nextTitle && controller && typeof controller.renameFavoriteStyle === 'function') {
            controller.renameFavoriteStyle(favId, nextTitle)
          } else if (controller && typeof controller.setEditingFavoriteId === 'function') {
            controller.setEditingFavoriteId('')
          }
        }

        return el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
          favItems.length > 0
            ? el('section', { className: 'dca-fav-vault', 'data-fav-vault': 'true' },
              el('div', { className: 'dca-fav-head' },
                el('span', { className: 'dca-fav-heading' },
                  el(SvgMiniIcon, { name: 'bookmark-filled', size: 12 }),
                  el('span', null, t('fav.title') + ' (' + favItems.length + ')')),
                favItems.length > 3
                  ? el('button', {
                    type: 'button',
                    className: 'dca-btn dca-btn-ghost dca-btn-sm',
                    'data-fav-toggle-expand': 'true',
                    onClick: function () {
                      if (controller && typeof controller.toggleFavoriteVaultExpanded === 'function') {
                        controller.toggleFavoriteVaultExpanded()
                      }
                    },
                  },
                    el('span', null, favExpanded ? t('fav.collapse') : (t('fav.expand') + ' (' + favItems.length + ')')),
                    el(SvgMiniIcon, { name: favExpanded ? 'arrow-up' : 'chevron-down', size: 11 }))
                  : null),
              el('div', { className: 'dca-fav-grid', 'data-fav-grid': 'true' },
                visibleFavs.map(function (entry, fIdx) {
                  var snap = entry.snapshot
                  var fid = safeText(entry.favId, 'fav-' + fIdx)
                  var pal = Array.isArray(snap.palette) && snap.palette.length >= 2 ? snap.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8']
                  var isActiveFav = Boolean(
                    draft.styleId === snap.id
                    || (lockedSnap && computeStyleFingerprint(lockedSnap) === entry.fingerprint)
                  )
                  var isEditingFav = editingFavId === fid
                  return el('div', {
                    key: fid,
                    className: 'dca-fav-card-wrap' + (isActiveFav ? ' dca-fav-card-wrap-on' : ''),
                    'data-fav-entry': fid,
                  },
                    el('button', {
                      type: 'button',
                      className: 'dca-fav-card',
                      'data-fav-card': fid,
                      'aria-pressed': isActiveFav ? 'true' : 'false',
                      title: t('fav.applyTip') + ' · ' + safeText(snap.title, ''),
                      onClick: function () {
                        if (controller && typeof controller.applyFavoriteStyle === 'function') {
                          controller.applyFavoriteStyle(fid)
                        }
                      },
                    },
                      el('div', { className: 'dca-style-art dca-fav-art' },
                        el(VibeStyleMiniArt, {
                          id: safeText(snap.id, fid),
                          archetype: safeText(snap.motionArchetype, ''),
                          palette: pal,
                          uid: 'fav-' + fid + '-' + fIdx,
                        }),
                        el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                        safeText(snap.motionTag, '') ? el('span', { className: 'dca-vibe-tag' }, safeText(snap.motionTag, '')) : null),
                      el('div', { className: 'dca-style-title' },
                        el('span', { className: 'dca-style-name' }, safeText(snap.title, '收藏画风')),
                        el('span', { className: 'dca-dots' }, pal.slice(1, 5).map(function (hex, hi) {
                          return el('span', { key: hi, className: 'dca-dot', style: { background: safeText(hex, '#38BDF8') } })
                        })))),
                    !isEditingFav
                      ? el('div', { className: 'dca-fav-card-tools' },
                        el('button', {
                          type: 'button',
                          className: 'dca-fav-tool-btn',
                          'data-fav-rename': fid,
                          title: t('fav.rename'),
                          'aria-label': t('fav.rename'),
                          onClick: function () {
                            setFavRenameVal(safeText(snap.title, ''))
                            if (controller && typeof controller.setEditingFavoriteId === 'function') {
                              controller.setEditingFavoriteId(fid)
                            }
                          },
                        }, el(SvgMiniIcon, { name: 'edit', size: 11 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-fav-tool-btn dca-fav-tool-danger',
                          'data-fav-remove': fid,
                          title: t('fav.remove'),
                          'aria-label': t('fav.remove'),
                          onClick: function () {
                            if (controller && typeof controller.removeFavoriteStyle === 'function') {
                              controller.removeFavoriteStyle(fid)
                            }
                          },
                        }, el(SvgMiniIcon, { name: 'trash', size: 11 })))
                      : el('div', { className: 'dca-fav-rename-row', 'data-fav-rename-row': fid },
                        el('input', {
                          type: 'text',
                          className: 'dca-fav-rename-input',
                          'data-fav-rename-input': fid,
                          value: favRenameVal,
                          placeholder: t('fav.renamePlaceholder'),
                          onChange: function (e) { setFavRenameVal(e.target.value) },
                          onKeyDown: function (e) {
                            if (!e) return
                            if (e.key === 'Enter') {
                              if (typeof e.preventDefault === 'function') e.preventDefault()
                              commitFavRename(fid)
                            } else if (e.key === 'Escape') {
                              if (controller && typeof controller.setEditingFavoriteId === 'function') {
                                controller.setEditingFavoriteId('')
                              }
                            }
                          },
                        }),
                        el('button', {
                          type: 'button',
                          className: 'dca-fav-tool-btn',
                          'data-fav-rename-confirm': fid,
                          title: '确认重命名',
                          'aria-label': '确认重命名',
                          onClick: function () { commitFavRename(fid) },
                        }, el(SvgMiniIcon, { name: 'check', size: 11 })),
                        el('button', {
                          type: 'button',
                          className: 'dca-fav-tool-btn',
                          'data-fav-rename-cancel': fid,
                          title: '取消',
                          'aria-label': '取消',
                          onClick: function () {
                            if (controller && typeof controller.setEditingFavoriteId === 'function') {
                              controller.setEditingFavoriteId('')
                            }
                          },
                        }, el(SvgMiniIcon, { name: 'close', size: 11 }))))
                })))
            : null,

          el('div', { className: 'dca-style-bar' },
            el('div', { className: 'dca-style-bar-left' },
              el('span', { className: 'dca-dock-label', style: { fontSize: '12px', minWidth: 'auto', whiteSpace: 'nowrap' } }, t('launch.styleHeading')),
              el('div', { className: 'dca-style-cats', role: 'tablist', 'aria-label': t('launch.styleHeading') },
                VIBE_CATEGORIES.map(function (cat) {
                  var catOn = (vibeState.category || 'all') === cat.id && (vibeState.mode === 'rolled' || cat.id === 'all')
                  return el('button', {
                    key: cat.id,
                    type: 'button',
                    role: 'tab',
                    'aria-selected': catOn ? 'true' : 'false',
                    'data-vibe-cat': cat.id,
                    disabled: vibeState.loading,
                    className: 'dca-style-cat' + (catOn ? ' dca-style-cat-on' : ''),
                    onClick: function () {
                      if (controller && typeof controller.setVibeCategory === 'function') {
                        controller.setVibeCategory(cat.id)
                      }
                    },
                  }, t(cat.labelKey) || cat.label)
                }))),
            el('div', { className: 'dca-style-bar-tools' },
              hasRawIdea
                ? el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-sm',
                  'data-vibe-match-idea': 'true',
                  disabled: vibeState.loading,
                  title: t('vibe.matchIdeaBtn'),
                  'aria-label': t('vibe.matchIdeaBtn'),
                  onClick: function () {
                    if (controller && typeof controller.rollVibeStyles === 'function') {
                      controller.rollVibeStyles({ matchIdea: true })
                    }
                  },
                }, el(SvgMiniIcon, { name: 'sparkles', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.matchIdeaBtn')))
                : null,
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm' + (vibeSpin > 0 ? ' dca-dice-spin' : ''),
                'data-roll-vibe-styles': 'true',
                disabled: vibeState.loading,
                title: t('vibe.rollBtn'),
                'aria-label': t('vibe.rollBtn'),
                onClick: function () {
                  if (controller && typeof controller.rollVibeStyles === 'function') {
                    controller.rollVibeStyles({ matchIdea: false })
                  }
                },
              }, el(SvgMiniIcon, { key: 'vibe-dice-' + vibeSpin, name: 'dice', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.rollBtn'))),
              vibeState.mode === 'rolled'
                ? el('button', {
                  type: 'button',
                  className: 'dca-btn dca-btn-ghost dca-btn-sm',
                  'data-reset-classic-styles': 'true',
                  title: t('vibe.resetClassic'),
                  'aria-label': t('vibe.resetClassic'),
                  onClick: function () {
                    if (controller && typeof controller.resetClassicStyles === 'function') {
                      controller.resetClassicStyles()
                    }
                  },
                }, el(SvgMiniIcon, { name: 'refresh', size: 12 }), el('span', { className: 'dca-vibe-tool-label' }, t('vibe.resetClassic')))
                : null)),

          el('div', {
            className: 'dca-style-grid',
            'data-style-grid': 'true',
            'data-vibe-loading': vibeState.loading ? 'true' : 'false',
          },
            vibeState.loading
              ? [0, 1, 2, 3, 4].map(function (idx) {
                return el('div', { key: 'vibe-skel-' + idx, className: 'dca-style-skel', 'aria-hidden': 'true' },
                  el('div', { className: 'dca-style-skel-art' }),
                  el('div', { className: 'dca-style-skel-line dca-style-skel-lg' }),
                  el('div', { className: 'dca-style-skel-line dca-style-skel-sm' }))
              })
              : vibeItems.map(function (card, idx) {
                var cid = safeText(card.id, 'vibe-' + idx)
                var on = draft.styleId === cid
                var pal = Array.isArray(card.palette) && card.palette.length >= 2 ? card.palette : ['#090D16', '#162033', '#38BDF8', '#E2E8F0', '#818CF8']
                var motionTag = safeText(card.motionTag, '')
                var isFav = Boolean(findFavoriteForStyle(favItems, card))
                return el('div', { key: cid, className: 'dca-style-card-wrap' },
                  el('button', {
                    type: 'button',
                    'data-style-card': cid,
                    'aria-pressed': on ? 'true' : 'false',
                    className: 'dca-style-card' + (on ? ' dca-style-card-on' : ''),
                    onClick: function () {
                      if (controller && typeof controller.selectDraftStyle === 'function') {
                        controller.selectDraftStyle(card)
                      } else {
                        controller.setDraftField('styleId', cid)
                      }
                    },
                  },
                    el('div', { className: 'dca-style-art' },
                      el(VibeStyleMiniArt, {
                        id: cid,
                        archetype: safeText(card.motionArchetype, ''),
                        palette: pal,
                        uid: cid + '-' + idx,
                      }),
                      el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                      motionTag ? el('span', { className: 'dca-vibe-tag' }, motionTag) : null),
                    el('div', { className: 'dca-style-title' },
                      el('span', { className: 'dca-style-name' }, safeText(card.title, '画风')),
                      el('span', { className: 'dca-dots' }, pal.slice(1, 5).map(function (hex, hi) {
                        return el('span', { key: hi, className: 'dca-dot', style: { background: safeText(hex, '#38BDF8') } })
                      }))),
                    el('div', { className: 'dca-style-vibe' }, safeText(card.vibe, ''))),
                  el('button', {
                    type: 'button',
                    className: 'dca-style-fav-btn' + (isFav ? ' dca-style-fav-btn-on' : ''),
                    'data-style-fav-toggle': cid,
                    'aria-pressed': isFav ? 'true' : 'false',
                    title: isFav ? t('fav.unsave') : t('fav.save'),
                    'aria-label': isFav ? t('fav.unsave') : t('fav.save'),
                    onClick: function () {
                      if (controller && typeof controller.toggleFavoriteStyle === 'function') {
                        controller.toggleFavoriteStyle(card)
                      }
                    },
                  }, el(SvgMiniIcon, { name: isFav ? 'bookmark-filled' : 'bookmark', size: 11 })))
              }),

            // 第 6 格始终固定为「自由随心调」
            (function () {
              var on = draft.styleId === customCard.id
              return el('button', {
                key: customCard.id,
                type: 'button',
                'data-style-card': customCard.id,
                'aria-pressed': on ? 'true' : 'false',
                className: 'dca-style-card' + (on ? ' dca-style-card-on' : ''),
                onClick: function () {
                  if (controller && typeof controller.selectDraftStyle === 'function') {
                    controller.selectDraftStyle(customCard)
                  } else {
                    controller.setDraftField('styleId', customCard.id)
                  }
                },
              },
                el('div', { className: 'dca-style-art' },
                  el(VibeStyleMiniArt, { id: customCard.id, palette: customCard.palette, uid: customCard.id }),
                  el('span', { className: 'dca-preview-disclaimer dca-preview-disclaimer-sm', 'data-preview-disclaimer': 'true' }, t('spark.previewDisclaimer')),
                  customCard.motionTag ? el('span', { className: 'dca-vibe-tag' }, customCard.motionTag) : null),
                el('div', { className: 'dca-style-title' },
                  el('span', { className: 'dca-style-name' }, customCard.title),
                  el('span', { className: 'dca-dots' }, customCard.palette.slice(1, 5).map(function (hex, idx) {
                    return el('span', { key: idx, className: 'dca-dot', style: { background: hex } })
                  }))),
                el('div', { className: 'dca-style-vibe' }, customCard.vibe))
            })()),

          vibeState.loading
            ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'loading' },
              el(SvgMiniIcon, { name: 'sparkles', size: 11 }),
              el('span', null, vibeState.modelLabel ? t('vibe.loadingWithModel', { model: vibeState.modelLabel }) : t('vibe.loading')))
            : (showDnaBar
              ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'active' },
                el(SvgMiniIcon, { name: 'check', size: 11 }),
                el('span', { className: 'dca-vibe-dna-title' }, t('vibe.selectedDna') + ' · ' + safeText(lockedSnap.title, '')),
                lockedSnap.motionTag ? el('span', { className: 'dca-vibe-dna-chip' }, safeText(lockedSnap.motionTag, '')) : null,
                lockedSnap.motionPhysicsHint ? el('span', { className: 'dca-vibe-dna-desc' }, safeText(lockedSnap.motionPhysicsHint, '')) : null,
                vibeSourceText ? el('span', { className: 'dca-vibe-dna-src' }, vibeSourceText) : null,
                el('button', {
                  type: 'button',
                  className: 'dca-dna-fav-btn' + (lockedFavHit ? ' dca-dna-fav-btn-on' : ''),
                  'data-dna-fav-toggle': 'true',
                  'aria-pressed': lockedFavHit ? 'true' : 'false',
                  title: lockedFavHit ? t('fav.unsave') : t('fav.save'),
                  onClick: function () {
                    if (controller && typeof controller.toggleFavoriteStyle === 'function') {
                      controller.toggleFavoriteStyle(lockedSnap)
                    }
                  },
                },
                  el(SvgMiniIcon, { name: lockedFavHit ? 'bookmark-filled' : 'bookmark', size: 11 }),
                  el('span', { className: 'dca-vibe-tool-label' }, lockedFavHit ? t('fav.saved') : t('fav.save'))))
              : (vibeSourceText && vibeState.mode === 'rolled'
                ? el('div', { className: 'dca-vibe-dna-bar', 'data-vibe-dna-bar': 'source' },
                  el(SvgMiniIcon, { name: 'compass', size: 11 }),
                  el('span', { className: 'dca-vibe-dna-src' }, vibeSourceText))
                : null)),

          draft.styleId === 'custom_dna'
            ? el('div', { className: 'dca-custom-row', 'data-custom-dna-row': 'true' },
              el('input', {
                className: 'dca-input',
                value: draft.customTone || '',
                placeholder: t('launch.customTonePlaceholder'),
                onChange: function (e) { controller.setDraftField('customTone', e.target.value) },
              }),
              el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600 } },
                t('launch.customColorLabel'),
                el('input', {
                  type: 'color',
                  value: draft.customColor || '#60A5FA',
                  style: { width: '28px', height: '24px', border: 'none', background: 'transparent', cursor: 'pointer' },
                  onChange: function (e) { controller.setDraftField('customColor', e.target.value) },
                })),
              el('button', {
                type: 'button',
                className: 'dca-btn dca-btn-sm',
                'data-save-custom-fav': 'true',
                onClick: function () {
                  if (controller && typeof controller.saveCustomDnaAsFavorite === 'function') {
                    controller.saveCustomDnaAsFavorite()
                  }
                },
              }, el(SvgMiniIcon, { name: 'bookmark', size: 12 }), el('span', null, t('fav.saveCustom'))),
              el('span', { style: { width: '100%', fontSize: '11.5px', color: 'var(--dca-muted)' } }, t('launch.customRefHint')))
            : null)
      })(),

      localErr ? el('div', { className: 'dca-err', role: 'alert' }, localErr) : null,

      // 零压迫底部发射栏
      el('div', { className: 'dca-launch-dock' },
        el('div', { className: 'dca-dock-rows' },
          el('div', { className: 'dca-dock-row' },
            el('span', { className: 'dca-dock-label' }, t('launch.durationFeel')),
            DURATION_FEEL_PRESETS.map(function (df) {
              var on = draft.durationFeel === df.id
              return el('button', {
                key: df.id,
                type: 'button',
                className: 'dca-pill' + (on ? ' dca-pill-on' : ''),
                onClick: function () { controller.setDraftField('durationFeel', df.id) },
              }, df.label)
            })),
          (function () {
            var curDurSec = Number(durationFeelById(draft.durationFeel).seconds || 0)
            var seedMinSec = Number(draft.sampleRef && draft.sampleRef.minSeconds || 0)
            if (draft.durationFeel === 'natural' || curDurSec <= 0 || seedMinSec <= curDurSec) return null
            return el('div', { className: 'dca-duration-tip', 'data-duration-mismatch-tip': 'true', role: 'note' },
              el(SvgMiniIcon, { name: 'compass', size: 12 }),
              el('span', null, t('launch.durationMismatchTip', { min: seedMinSec, cur: curDurSec })))
          })(),
          el('div', { className: 'dca-dock-row' },
            el('span', { className: 'dca-dock-label' }, t('launch.aspectLabel')),
            ASPECT_PRESETS.map(function (ap) {
              var on = draft.aspectRatio === ap.id
              return el('button', {
                key: ap.id,
                type: 'button',
                className: 'dca-pill' + (on ? ' dca-pill-on' : ''),
                onClick: function () { controller.setDraftField('aspectRatio', ap.id) },
              }, ap.label)
            }),
            el('span', { style: { width: '12px' } }),
            el('span', { className: 'dca-dock-label' }, t('launch.advanceLabel')),
            el('button', {
              type: 'button',
              'data-advance-pill': 'step_by_step',
              className: 'dca-pill' + (draft.advanceMode === 'step_by_step' ? ' dca-pill-on' : ''),
              onClick: function () { controller.setDraftField('advanceMode', 'step_by_step') },
            }, el(SvgMiniIcon, { name: 'compass', size: 12 }), el('span', null, t('launch.stepByStep'))),
            el('button', {
              type: 'button',
              'data-advance-pill': 'direct',
              className: 'dca-pill' + (draft.advanceMode === 'direct' ? ' dca-pill-on' : ''),
              onClick: function () { controller.setDraftField('advanceMode', 'direct') },
            }, el(SvgMiniIcon, { name: 'rocket', size: 12 }), el('span', null, t('launch.directMode'))))),

        prefsOpen
          ? el('div', { className: 'dca-prefs-pop' },
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
              t('launch.prefsFps'),
              el('select', {
                value: String(draft.fps || 60),
                onChange: function (e) { controller.setDraftField('fps', Number(e.target.value)) },
                style: { borderRadius: '6px', border: '1px solid var(--dca-border)', background: 'var(--dca-surface)', color: 'inherit', padding: '2px 6px' },
              },
                el('option', { value: '60' }, '60fps 丝滑'),
                el('option', { value: '30' }, '30fps 轻快'))),
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' } },
              el('input', {
                type: 'checkbox',
                checked: draft.soundEnabled !== false,
                onChange: function (e) { controller.setDraftField('soundEnabled', e.target.checked) },
              }),
              t('launch.prefsSound')),
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' } },
              el('input', {
                type: 'checkbox',
                checked: draft.ragEnabled !== false,
                onChange: function (e) { controller.setDraftField('ragEnabled', e.target.checked) },
              }),
              t('launch.prefsRag')))
          : null,

        el('div', { className: 'dca-dock-foot' },
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
            wsItems.length > 0
              ? el('label', { className: 'dca-pill', style: { gap: '5px' } },
                el(SvgMiniIcon, { name: 'folder', size: 12 }),
                el('span', null, t('launch.saveTo') + '：'),
                el('select', {
                  value: selectedWs ? selectedWs.workspaceId : '',
                  onChange: function (e) { controller.setDraftField('workspaceId', e.target.value) },
                  style: { border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: 700, outline: 'none', cursor: 'pointer' },
                }, wsItems.map(function (ws) {
                  return el('option', { key: ws.workspaceId, value: ws.workspaceId }, workspaceOptionLabel(ws))
                })))
              : el('span', { style: { fontSize: '12px', color: 'var(--dca-muted)' } }, t('launch.noWs')),
            el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-ghost dca-btn-sm',
              title: t('launch.prefs'),
              'aria-label': t('launch.prefs'),
              onClick: function () { setPrefsOpen(!prefsOpen) },
            }, el(SvgMiniIcon, { name: 'sliders', size: 13 }), el('span', { className: 'dca-pod-btn-label' }, t('launch.prefs')))),
          el('button', {
            type: 'button',
            className: 'dca-btn dca-btn-primary',
            'data-launch-start': 'true',
            disabled: starting || wsItems.length === 0,
            onClick: handleStart,
          },
            el(SvgMiniIcon, { name: 'clapper', size: 14 }),
            el('span', null, starting ? t('launch.starting') : t('launch.startBtn')),
            !starting ? el(SvgMiniIcon, { name: 'arrow-right', size: 14 }) : null)))))
}
