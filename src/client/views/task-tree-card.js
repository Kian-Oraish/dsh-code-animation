// ==========================================================================
// views/task-tree-card.js · DSH 原生任务树（@deepseek-ai/dsh-timeline）计算与克制渲染组件
// --------------------------------------------------------------------------
// 100% 遵循 @deepseek-ai/dsh-timeline/src/tasks.ts 的父子叶子权重加权聚合规则：
//   - summarizeTimelineProjection(rawSnap) 计算总完成度百分比、分段占比与层次节点列表
//   - TaskTreeList：用于生成等待画布内嵌 & 顶栏浮层详情展示
//   - TaskTreeTopbarPill：顶栏原生「任务树 · XX%」分段进度胶囊 + 详情浮层 + 联动原生右侧栏
// ==========================================================================

function summarizeTimelineProjection(rawSnap) {
  var view = null
  if (rawSnap && typeof rawSnap === 'object') {
    if (Array.isArray(rawSnap.trees)) view = rawSnap
    else if (rawSnap.view && typeof rawSnap.view === 'object' && Array.isArray(rawSnap.view.trees)) view = rawSnap.view
  }
  var trees = (view && Array.isArray(view.trees)) ? view.trees : []
  var activeTreeId = (view && typeof view.activeTreeId === 'string') ? view.activeTreeId : null
  var activeTree = null
  for (var i = 0; i < trees.length; i += 1) {
    if (activeTreeId && trees[i] && trees[i].id === activeTreeId) {
      activeTree = trees[i]
      break
    }
  }
  if (!activeTree && trees.length > 0) activeTree = trees[trees.length - 1]

  if (!activeTree || !Array.isArray(activeTree.tasks)) {
    return {
      hasTree: false,
      treesCount: trees.length,
      activeTreeId: activeTree ? activeTree.id : null,
      title: activeTree ? (activeTree.title || '') : '',
      status: 'pending',
      percent: 0,
      doneCount: 0,
      totalLeaves: 0,
      parts: { done: 0, active: 0, pending: 1, blocked: 0 },
      nodes: [],
    }
  }

  var tasks = activeTree.tasks.filter(function (tk) { return tk && tk.status !== 'retired' })
  if (tasks.length === 0) {
    return {
      hasTree: true,
      treesCount: trees.length,
      activeTreeId: activeTree.id,
      title: activeTree.title || '任务树',
      status: 'pending',
      percent: 0,
      doneCount: 0,
      totalLeaves: 0,
      parts: { done: 0, active: 0, pending: 1, blocked: 0 },
      nodes: [],
    }
  }

  var byParent = {}
  var ROOT_KEY = '__ROOT__'
  for (var t = 0; t < tasks.length; t += 1) {
    var pk = tasks[t].parent ? String(tasks[t].parent) : ROOT_KEY
    if (!byParent[pk]) byParent[pk] = []
    byParent[pk].push(tasks[t])
  }

  var measures = {}
  var totalLeaves = 0
  var doneLeaves = 0

  function remainderState(st) {
    return (st === 'active' || st === 'blocked') ? st : 'pending'
  }

  function visit(parentKey) {
    var rows = byParent[parentKey]
    if (!rows || rows.length === 0) return null
    var vals = []
    var largest = 0
    for (var r = 0; r < rows.length; r += 1) {
      var task = rows[r]
      var share = Number(task.timeShare)
      if (!isFinite(share) || share <= 0) share = 1
      if (share > largest) largest = share
      var childMeasure = visit(String(task.id))
      var m
      if (childMeasure) {
        m = childMeasure
      } else {
        totalLeaves += 1
        var dArr = Array.isArray(task.done) && task.done.length === 2 ? task.done : [0, 1]
        var dNum = Math.max(0, Number(dArr[0]) || 0)
        var dDen = Math.max(1, Number(dArr[1]) || 1)
        var leafStatus = task.status || 'pending'
        var leafProg = leafStatus === 'done' ? 1 : Math.max(0, Math.min(1, dNum / dDen))
        if (leafStatus === 'done') doneLeaves += 1
        var leafParts = { done: leafProg, active: 0, pending: 0, blocked: 0 }
        leafParts[remainderState(leafStatus)] = Math.max(0, 1 - leafProg)
        m = { progress: leafProg, status: leafStatus, parts: leafParts, isLeaf: true }
      }
      measures[String(task.id)] = m
      vals.push({ share: share, m: m })
    }
    if (largest <= 0) largest = 1
    var totalW = 0
    for (var v = 0; v < vals.length; v += 1) totalW += vals[v].share / largest
    if (totalW <= 0) totalW = 1

    var allDone = true
    var hasActive = false
    var hasBlocked = false
    var hasPaused = false
    var weightedProg = 0
    var aggParts = { done: 0, active: 0, pending: 0, blocked: 0 }

    for (var k = 0; k < vals.length; k += 1) {
      var item = vals[k]
      var st = item.m.status
      if (st !== 'done') allDone = false
      if (st === 'active') hasActive = true
      else if (st === 'blocked') hasBlocked = true
      else if (st === 'paused') hasPaused = true
      var wNorm = (item.share / largest) / totalW
      weightedProg += wNorm * item.m.progress
      aggParts.done += wNorm * item.m.parts.done
      aggParts.active += wNorm * item.m.parts.active
      aggParts.pending += wNorm * item.m.parts.pending
      aggParts.blocked += wNorm * item.m.parts.blocked
    }

    var aggStatus = allDone
      ? 'done'
      : (hasActive ? 'active' : (hasBlocked ? 'blocked' : (hasPaused ? 'paused' : 'pending')))
    var finalProg = aggStatus === 'done' ? 1 : Math.min(0.9999, Math.max(0, weightedProg))
    aggParts.done = finalProg
    var rest = aggParts.active + aggParts.pending + aggParts.blocked
    if (rest > 0) {
      aggParts.active = (aggParts.active / rest) * (1 - finalProg)
      aggParts.pending = (aggParts.pending / rest) * (1 - finalProg)
      aggParts.blocked = (aggParts.blocked / rest) * (1 - finalProg)
    } else {
      aggParts[remainderState(aggStatus)] = 1 - finalProg
    }
    return { progress: finalProg, status: aggStatus, parts: aggParts, isLeaf: false }
  }

  var rootMeasure = visit(ROOT_KEY) || { progress: 0, status: 'pending', parts: { done: 0, active: 0, pending: 1, blocked: 0 } }

  // Flatten hierarchy in visual order with depth
  var nodes = []
  var visitedIds = {}
  function collect(parentKey, depth) {
    var rows = byParent[parentKey]
    if (!rows) return
    for (var j = 0; j < rows.length; j += 1) {
      var tk = rows[j]
      var idStr = String(tk.id)
      if (visitedIds[idStr]) continue
      visitedIds[idStr] = true
      var m = measures[idStr] || { progress: 0, status: tk.status || 'pending', isLeaf: true }
      var dArr = Array.isArray(tk.done) && tk.done.length === 2 ? tk.done : null
      nodes.push({
        id: idStr,
        parent: tk.parent ? String(tk.parent) : null,
        title: tk.title || idStr,
        status: m.status || tk.status || 'pending',
        progress: m.progress,
        percent: Math.round(m.progress * 100),
        done: dArr,
        note: typeof tk.note === 'string' ? tk.note.trim() : '',
        depth: depth,
        isLeaf: Boolean(m.isLeaf),
      })
      collect(idStr, depth + 1)
    }
  }
  collect(ROOT_KEY, 0)

  // Include any orphan tasks whose parent was retired/missing
  for (var o = 0; o < tasks.length; o += 1) {
    var ot = tasks[o]
    var oid = String(ot.id)
    if (!visitedIds[oid]) {
      var om = measures[oid] || { progress: ot.status === 'done' ? 1 : 0, status: ot.status || 'pending', isLeaf: true }
      nodes.push({
        id: oid,
        parent: ot.parent ? String(ot.parent) : null,
        title: ot.title || oid,
        status: om.status,
        progress: om.progress,
        percent: Math.round(om.progress * 100),
        done: Array.isArray(ot.done) && ot.done.length === 2 ? ot.done : null,
        note: typeof ot.note === 'string' ? ot.note.trim() : '',
        depth: 0,
        isLeaf: true,
      })
    }
  }

  return {
    hasTree: true,
    treesCount: trees.length,
    activeTreeId: activeTree.id,
    title: activeTree.title || '任务树',
    status: rootMeasure.status,
    percent: Math.round(rootMeasure.progress * 100),
    doneCount: doneLeaves,
    totalLeaves: totalLeaves,
    parts: rootMeasure.parts,
    nodes: nodes,
  }
}

function TaskStatusIndicator(props) {
  var el = React.createElement
  var st = (props && props.status) || 'pending'
  if (st === 'done') {
    return el('span', { className: 'dca-tt-ind dca-tt-ind-done', 'aria-hidden': 'true' },
      el(SvgMiniIcon, { name: 'check', size: 12 }))
  }
  if (st === 'active') {
    return el('span', { className: 'dca-tt-ind dca-tt-ind-active', 'aria-hidden': 'true' },
      el('span', { className: 'dca-tt-spinner' }))
  }
  if (st === 'blocked') {
    return el('span', { className: 'dca-tt-ind dca-tt-ind-blocked', 'aria-hidden': 'true' },
      el('span', { className: 'dca-tt-dot' }))
  }
  return el('span', { className: 'dca-tt-ind dca-tt-ind-pending', 'aria-hidden': 'true' },
    el('span', { className: 'dca-tt-ring' }))
}

function TaskTreeList(props) {
  var el = React.createElement
  var p = props || {}
  var taskTree = p.taskTree
  var compact = Boolean(p.compact)
  if (!taskTree || !taskTree.hasTree || !Array.isArray(taskTree.nodes) || taskTree.nodes.length === 0) {
    return null
  }
  var nodes = taskTree.nodes

  return el('div', {
    className: 'dca-tt-list' + (compact ? ' dca-tt-list-compact' : ''),
    'data-task-tree-list': compact ? 'embedded' : 'popover',
  },
    compact
      ? el('div', { className: 'dca-tt-embed-head' },
        el('div', { className: 'dca-tt-embed-title' },
          el(SvgMiniIcon, { name: 'list-tree', size: 12 }),
          el('span', null, taskTree.title || '创作任务树')),
        el('span', { className: 'dca-tt-embed-pct', 'data-task-tree-percent': String(taskTree.percent) }, taskTree.percent + '%'))
      : null,
    el('ul', { className: 'dca-tt-ul' },
      nodes.map(function (node) {
        var indent = Math.min(2, node.depth || 0) * 12
        return el('li', {
          key: node.id,
          className: 'dca-tt-item',
          'data-task-node': node.id,
          'data-task-status': node.status,
          style: { paddingLeft: (indent + 6) + 'px' },
        },
          el('div', { className: 'dca-tt-row' },
            el(TaskStatusIndicator, { status: node.status }),
            el('span', { className: 'dca-tt-title' + (node.status === 'done' ? ' dca-tt-title-done' : '') }, node.title),
            node.done && node.done[1] > 1
              ? el('span', { className: 'dca-tt-frac' }, node.done[0] + '/' + node.done[1])
              : (node.percent > 0 && node.percent < 100
                ? el('span', { className: 'dca-tt-frac' }, node.percent + '%')
                : null)),
          node.note
            ? el('div', { className: 'dca-tt-note', 'data-task-note': node.id }, node.note)
            : null)
      })))
}

function TaskTreeTopbarPill(props) {
  var el = React.createElement
  var p = props || {}
  var taskTree = p.taskTree || summarizeTimelineProjection(null)
  var controller = p.controller
  var open = Boolean(p.open)
  var onToggle = p.onToggle
  var onClose = p.onClose

  var parts = taskTree.parts || { done: 0, active: 0, pending: 1, blocked: 0 }
  var doneW = Math.round((parts.done || 0) * 100)
  var activeW = Math.round((parts.active || 0) * 100)
  var blockedW = Math.round((parts.blocked || 0) * 100)
  var canOpenSidebar = controller && typeof controller.canOpenNativeTimeline === 'function' && controller.canOpenNativeTimeline()

  return el('div', { className: 'dca-pop-wrap' },
    el('button', {
      type: 'button',
      className: 'dca-btn dca-btn-sm dca-tt-pill' + (open ? ' dca-pill-on' : ''),
      'data-task-tree-pill': 'true',
      'data-task-tree-percent': String(taskTree.percent || 0),
      'aria-label': '创作任务树',
      title: taskTree.hasTree ? ('创作任务树 · ' + taskTree.percent + '%') : '创作任务树',
      onClick: onToggle,
    },
      el(SvgMiniIcon, { name: 'list-tree', size: 13 }),
      el('span', { className: 'dca-btn-label dca-tt-word' }, '任务树'),
      taskTree.hasTree
        ? el('span', { className: 'dca-tt-pct' },
          el('span', { className: 'dca-btn-label' }, ' · '),
          el('span', null, taskTree.percent + '%'))
        : null,
      taskTree.hasTree
        ? el('span', { className: 'dca-tt-segbar', 'aria-hidden': 'true' },
          doneW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-done', style: { width: doneW + '%' } }) : null,
          activeW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-active', style: { width: activeW + '%' } }) : null,
          blockedW > 0 ? el('span', { className: 'dca-tt-seg dca-tt-seg-blocked', style: { width: blockedW + '%' } }) : null)
        : null),
    open
      ? el('div', { className: 'dca-popover dca-tt-popover', 'data-task-tree-popover': 'true' },
        el('div', { className: 'dca-tt-pop-head' },
          el('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 } },
            el('strong', { style: { fontSize: '12.5px', overflowWrap: 'anywhere', lineHeight: 1.35 } },
              taskTree.hasTree ? (taskTree.title || '创作任务树') : 'DSH 原生任务树'),
            taskTree.hasTree
              ? el('span', { style: { fontSize: '11px', color: 'var(--dca-muted)' } },
                '已完成 ' + taskTree.doneCount + '/' + Math.max(taskTree.totalLeaves, taskTree.nodes.length) + ' 项 · ' + taskTree.percent + '%')
              : null),
          canOpenSidebar
            ? el('button', {
              type: 'button',
              className: 'dca-btn dca-btn-sm',
              'data-open-native-timeline': 'true',
              onClick: function () {
                if (typeof onClose === 'function') onClose()
                controller.openNativeTimelineSidebar()
              },
            }, el(SvgMiniIcon, { name: 'timeline', size: 12 }), el('span', null, '在右侧栏打开 DSH 原生任务树'))
            : null),
        taskTree.hasTree && taskTree.nodes.length > 0
          ? el(TaskTreeList, { taskTree: taskTree, compact: false })
          : el('div', { style: { fontSize: '11.5px', color: 'var(--dca-muted)', padding: '8px 4px', lineHeight: 1.55 } },
            '任务启动后，AI 会自动通过 DSH 原生任务树同步每一步创作进展与细节说明。'))
      : null)
}
