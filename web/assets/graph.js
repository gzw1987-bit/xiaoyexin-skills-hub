/* 小野心 · 技能赋能星图（42 节点 × 7 篇章 × 57 条有向边 × 星环/群组双视图 × 流光 × 暖昼/暗夜） */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const R = 372;

  let graphData = null;
  let catalogData = null;
  let manifestMap = {};
  let nodes = [];
  let nodeById = {};
  let posById = {};

  // 交互状态
  let activeTypes = new Set(['profile', 'flow', 'spec', 'review']);
  let showSolid = true;
  let showDashed = true;
  let selectedGroupIdx = null;
  let lockedNodeId = null;
  let hoveredNodeId = null;
  let searchQuery = '';
  let flowEnabled = true;
  let currentView = 'ring';

  // 平移缩放状态
  let scale = 1.0;
  let tx = 0;
  let ty = 0;
  let isDragging = false;
  let dragStart = null;

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isDark() {
    return document.documentElement.getAttribute('data-theme') !== 'light';
  }

  function groupColor(gi) {
    const g = graphData.groups[gi];
    return isDark() ? g.darkColor : g.color;
  }

  function typeColor(tk) {
    const t = graphData.types[tk];
    return isDark() ? t.darkColor : t.color;
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  function polar(angleRad, radius) {
    return [Math.cos(angleRad) * radius, Math.sin(angleRad) * radius];
  }

  function buildNodesAndPositions() {
    nodes = [];
    nodeById = {};
    posById = {};

    (catalogData.categories || []).forEach((cat, gi) => {
      (cat.skills || []).forEach((s) => {
        const node = {
          id: s.id,
          name: s.name,
          pkg: s.package,
          g: gi,
          state: s.state,
          what: s.what,
          scene: s.scene,
          packTag: s.packTag || null,
          depLabel: s.depLabel || null,
          warn: s.warn || null
        };
        nodes.push(node);
        nodeById[node.id] = node;
      });
    });

    // 7 群组按带间隙的环形角度排布（从 12 点钟微偏右顺时针）
    const groupGap = 0.14;
    const totalGap = groupGap * 7;
    const usable = Math.PI * 2 - totalGap;
    const step = usable / nodes.length;

    let cursor = -Math.PI / 2 + groupGap * 0.5;
    const groupArcs = [];

    (catalogData.categories || []).forEach((cat, gi) => {
      const ids = (cat.skills || []).map((s) => s.id);
      const startAng = cursor;
      ids.forEach((id, idx) => {
        const ang = cursor + idx * step;
        const [x, y] = polar(ang, R);
        posById[id] = { x, y, ang };
      });
      const endAng = cursor + (ids.length - 1) * step;
      groupArcs.push({ gi, startAng: startAng - step * 0.35, endAng: endAng + step * 0.35, ids });
      cursor = endAng + step + groupGap;
    });

    return groupArcs;
  }

  function arcPath(r, startAng, endAng) {
    const [x1, y1] = polar(startAng, r);
    const [x2, y2] = polar(endAng, r);
    const large = endAng - startAng > Math.PI ? 1 : 0;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  function edgeCurve(sId, tId) {
    const p1 = posById[sId];
    const p2 = posById[tId];
    // 向圆心适度弯曲，避免压过中心徽章
    const mx = (p1.x + p2.x) * 0.24;
    const my = (p1.y + p2.y) * 0.24;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  function edgeVisible(e) {
    if (!activeTypes.has(e.type)) return false;
    if (e.solid && !showSolid) return false;
    if (!e.solid && !showDashed) return false;
    if (selectedGroupIdx !== null) {
      if (nodeById[e.s]?.g !== selectedGroupIdx && nodeById[e.t]?.g !== selectedGroupIdx) return false;
    }
    return true;
  }

  let groupArcsCache = [];

  function renderGalaxy() {
    const svg = document.getElementById('galaxySvg');
    svg.innerHTML = '';

    // Defs: 暖阳陶土柔光中心渐变与箭头标记
    const defs = svgEl('defs');
    const grad = svgEl('radialGradient', { id: 'centerGlow', cx: '38%', cy: '30%', r: '72%' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': isDark() ? '#F4B69F' : '#E39A7E' }));
    grad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': '#B35C41' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#853C25' }));
    defs.appendChild(grad);

    for (const tk of Object.keys(graphData.types)) {
      const mk = svgEl('marker', {
        id: `arrow-${tk}`, viewBox: '0 0 8 8', refX: '7', refY: '4',
        markerWidth: '5.5', markerHeight: '5.5', orient: 'auto'
      });
      mk.appendChild(svgEl('path', { d: 'M 0 1 L 7 4 L 0 7 z', fill: typeColor(tk) }));
      defs.appendChild(mk);
    }
    svg.appendChild(defs);

    const rootG = svgEl('g', { id: 'viewportG', transform: `translate(${tx},${ty}) scale(${scale})` });

    // 参考星轨圈
    [R * 0.42, R * 0.72, R].forEach((rad, i) => {
      rootG.appendChild(svgEl('circle', {
        cx: 0, cy: 0, r: rad.toFixed(1),
        fill: 'none',
        stroke: isDark() ? 'rgba(242,224,202,0.1)' : 'rgba(148,69,44,0.11)',
        'stroke-width': 1,
        'stroke-dasharray': i === 2 ? 'none' : '3 5'
      }));
    });

    // 七大篇章外弧与弧形文字
    groupArcsCache.forEach((arc) => {
      const col = groupColor(arc.gi);
      const dimmed = selectedGroupIdx !== null && selectedGroupIdx !== arc.gi;
      const g = svgEl('g', { opacity: dimmed ? 0.25 : 0.92, style: 'cursor:pointer' });
      g.addEventListener('click', () => {
        selectedGroupIdx = selectedGroupIdx === arc.gi ? null : arc.gi;
        updateLegendUI();
        renderGalaxy();
      });
      g.appendChild(svgEl('path', {
        d: arcPath(R + 116, arc.startAng, arc.endAng),
        fill: 'none', stroke: col, 'stroke-width': 3.5, 'stroke-linecap': 'round'
      }));
      const midAng = (arc.startAng + arc.endAng) / 2;
      const [lx, ly] = polar(midAng, R + 136);
      const deg = (midAng * 180) / Math.PI;
      const flip = deg > 0 && deg < 180;
      g.appendChild(svgEl('text', {
        x: lx.toFixed(1), y: ly.toFixed(1),
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        fill: col,
        'font-size': 13,
        'font-weight': 700,
        transform: `rotate(${(flip ? deg - 90 : deg + 90).toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})`
      }, graphData.groups[arc.gi].name));
      rootG.appendChild(g);
    });

    // 一包六景弧形括注（28–33，沿内弧切线排列，绝不遮挡节点文字）
    const br = graphData.sharedPackBracket;
    if (br && br.ids.length >= 2 && posById[br.ids[0]] && posById[br.ids[br.ids.length - 1]]) {
      const a1 = posById[br.ids[0]].ang;
      const a2 = posById[br.ids[br.ids.length - 1]].ang;
      rootG.appendChild(svgEl('path', {
        id: 'sharedPackArc',
        d: arcPath(R - 26, a1, a2),
        fill: 'none', stroke: groupColor(4), 'stroke-width': 1.4, 'stroke-dasharray': '4 4', opacity: 0.78
      }));
      const textEl = svgEl('text', { fill: groupColor(4), 'font-size': 10.5, dy: '14', opacity: 0.9 });
      const tp = svgEl('textPath', { href: '#sharedPackArc', startOffset: '50%', 'text-anchor': 'middle' }, br.label);
      textEl.appendChild(tp);
      rootG.appendChild(textEl);
    }

    // 焦点关联计算
    const focusId = lockedNodeId || hoveredNodeId;
    const focusNeighbors = new Set();
    if (focusId) {
      focusNeighbors.add(focusId);
      graphData.edges.forEach((e) => {
        if (!edgeVisible(e)) return;
        if (e.s === focusId) focusNeighbors.add(e.t);
        if (e.t === focusId) focusNeighbors.add(e.s);
      });
    }

    // 57 条有向赋能边 + 流光粒子
    const edgesLayer = svgEl('g', { id: 'edgesLayer' });
    graphData.edges.forEach((e, idx) => {
      if (!edgeVisible(e)) return;
      const col = typeColor(e.type);
      const isFocused = !focusId || e.s === focusId || e.t === focusId;
      const pathD = edgeCurve(e.s, e.t);
      const pathId = `edge-p-${idx}`;

      const path = svgEl('path', {
        id: pathId,
        class: 'edge-path',
        d: pathD,
        stroke: col,
        'stroke-width': focusId && isFocused ? 2.1 : 1.15,
        'stroke-dasharray': e.solid ? 'none' : '4 4',
        opacity: focusId ? (isFocused ? 0.92 : 0.06) : (e.solid ? 0.42 : 0.24),
        'marker-end': isFocused ? `url(#arrow-${e.type})` : 'none'
      });
      edgesLayer.appendChild(path);

      if (flowEnabled && isFocused && (!focusId ? idx % 2 === 0 : true)) {
        const dot = svgEl('circle', { r: focusId ? 2.7 : 2.0, fill: col, opacity: focusId ? 0.95 : 0.72 });
        const anim = svgEl('animateMotion', {
          dur: `${(2.8 + (idx % 5) * 0.45).toFixed(2)}s`,
          repeatCount: 'indefinite',
          begin: `${((idx % 7) * 0.35).toFixed(2)}s`
        });
        const mp = svgEl('mpath', { href: `#${pathId}` });
        anim.appendChild(mp);
        dot.appendChild(anim);
        edgesLayer.appendChild(dot);
      }
    });
    rootG.appendChild(edgesLayer);

    // 中心徽章
    const centerG = svgEl('g', { style: 'cursor:pointer' });
    centerG.addEventListener('click', () => {
      lockedNodeId = null;
      selectedGroupIdx = null;
      closeDrawer();
      updateLegendUI();
      renderGalaxy();
    });
    centerG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 58, fill: isDark() ? 'rgba(232,150,123,0.14)' : 'rgba(255,219,208,0.65)' }));
    centerG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 44, fill: 'url(#centerGlow)', stroke: isDark() ? '#F6D4C6' : '#FFF9EF', 'stroke-width': 1.8 }));
    centerG.appendChild(svgEl('text', { x: 0, y: -5, 'text-anchor': 'middle', fill: '#FFF9EF', 'font-size': 15.5, 'font-weight': 700, 'font-family': 'var(--font-display)' }, '小野心'));
    centerG.appendChild(svgEl('text', { x: 0, y: 15, 'text-anchor': 'middle', fill: 'rgba(255,249,239,0.9)', 'font-size': 11, 'letter-spacing': '0.12em' }, '四十二坊'));
    rootG.appendChild(centerG);

    // 节点度数统计（核心枢纽放大显示）
    const degree = {};
    graphData.edges.forEach((e) => {
      degree[e.s] = (degree[e.s] || 0) + 1;
      degree[e.t] = (degree[e.t] || 0) + 1;
    });

    // 42 个节点
    const q = searchQuery.trim().toLowerCase();
    const nodesLayer = svgEl('g', { id: 'nodesLayer' });
    nodes.forEach((n) => {
      const p = posById[n.id];
      const col = groupColor(n.g);
      const deg = degree[n.id] || 0;
      const radius = deg >= 8 ? 8.2 : deg >= 4 ? 6.4 : 5.0;
      const matchesSearch = !q || `${n.id} ${n.name} ${n.pkg} ${n.what}`.toLowerCase().includes(q);
      const matchesGroup = selectedGroupIdx === null || n.g === selectedGroupIdx;
      const inFocus = !focusId || focusNeighbors.has(n.id);
      const visibleOpacity = !matchesSearch || !matchesGroup ? 0.14 : (inFocus ? 1 : 0.18);

      const g = svgEl('g', { class: 'node-group', opacity: visibleOpacity });
      g.addEventListener('mouseenter', () => {
        if (!lockedNodeId) { hoveredNodeId = n.id; renderGalaxy(); }
      });
      g.addEventListener('mouseleave', () => {
        if (!lockedNodeId && hoveredNodeId === n.id) { hoveredNodeId = null; renderGalaxy(); }
      });
      g.addEventListener('click', (ev) => {
        ev.stopPropagation();
        lockedNodeId = lockedNodeId === n.id ? null : n.id;
        if (lockedNodeId) openDrawer(n.id);
        else closeDrawer();
        renderGalaxy();
      });

      if (lockedNodeId === n.id || (q && matchesSearch)) {
        g.appendChild(svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: radius + 6, fill: col, opacity: 0.24 }));
      }
      g.appendChild(svgEl('circle', {
        cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: radius,
        fill: col, stroke: isDark() ? '#1E1714' : '#FFF9EF', 'stroke-width': 1.8
      }));

      // 放射状外侧文字标签（自动翻转保持可读）
      const degAng = (p.ang * 180) / Math.PI;
      const leftHalf = degAng > 90 || degAng < -90;
      const [txLabel, tyLabel] = polar(p.ang, R + 15);
      const textRot = leftHalf ? degAng + 180 : degAng;
      const labelText = leftHalf ? `${n.name} ${n.id}` : `${n.id} ${n.name}`;
      g.appendChild(svgEl('text', {
        x: txLabel.toFixed(1), y: tyLabel.toFixed(1),
        'text-anchor': leftHalf ? 'end' : 'start',
        'dominant-baseline': 'middle',
        fill: lockedNodeId === n.id ? col : (isDark() ? '#F3E8DF' : '#3B2A22'),
        'font-size': deg >= 8 ? 11.8 : 10.6,
        'font-weight': deg >= 8 || lockedNodeId === n.id ? 700 : 500,
        transform: `rotate(${textRot.toFixed(1)} ${txLabel.toFixed(1)} ${tyLabel.toFixed(1)})`
      }, labelText));

      nodesLayer.appendChild(g);
    });
    rootG.appendChild(nodesLayer);
    svg.appendChild(rootG);
  }

  function renderGroupsView() {
    const stage = document.getElementById('groupsStage');
    const q = searchQuery.trim().toLowerCase();
    stage.innerHTML = graphData.groups.map((grp, gi) => {
      const members = nodes.filter((n) => n.g === gi && (!q || `${n.id} ${n.name} ${n.pkg}`.toLowerCase().includes(q)));
      const intra = graphData.edges.filter((e) => nodeById[e.s]?.g === gi && nodeById[e.t]?.g === gi).length;
      const cross = graphData.edges.filter((e) => (nodeById[e.s]?.g === gi) !== (nodeById[e.t]?.g === gi)).length;
      const col = groupColor(gi);
      const btns = members.map((m) => `
        <button type="button" class="cluster-node-btn" data-open-node="${esc(m.id)}">
          <small style="color:${col}">${esc(m.id)}</small>${esc(m.name)}
        </button>`).join('');
      return `
        <section class="cluster-card" style="border-top:3px solid ${col}">
          <div class="cluster-head">
            <h2 style="color:${col}">${esc(grp.name)}</h2>
            <span class="cluster-meta">${members.length} 间 · 组内 ${intra} / 跨组 ${cross} 条边</span>
          </div>
          <div class="cluster-nodes">${btns || '<span class="cluster-meta">无匹配工坊</span>'}</div>
        </section>`;
    }).join('');
  }

  function openDrawer(id) {
    const n = nodeById[id];
    if (!n) return;
    const live = manifestMap[id] || {};
    const dl = live.downloadUrl || null;
    const ver = live.version ? `v${live.version}` : (n.state === 'builtin' ? '核心内置基座' : '外站合作位');
    const upstream = graphData.edges.filter((e) => e.t === id);
    const downstream = graphData.edges.filter((e) => e.s === id);

    const renderList = (list, dir) => {
      if (!list.length) return '<p style="font-size:12px;color:var(--g-ink-3);margin:0">暂无直接连线</p>';
      return list.map((e) => {
        const peerId = dir === 'in' ? e.s : e.t;
        const peer = nodeById[peerId];
        const tMeta = graphData.types[e.type];
        const col = typeColor(e.type);
        const arrow = dir === 'in' ? `${peerId} ${peer.name} → 本坊` : `本坊 → ${peerId} ${peer.name}`;
        return `
          <button type="button" class="edge-item" data-jump-node="${esc(peerId)}">
            <b><span style="color:${col}">●</span> ${esc(arrow)} · ${esc(tMeta.name)}（${e.solid ? '明示' : '推断'}）</b>
            <small>${esc(e.label)}：${esc(e.ev)}</small>
          </button>`;
      }).join('');
    };

    const cmd = dl ? `请安装以下技能：${dl}` : '';
    const actionBtns = dl
      ? `<a class="drawer-btn is-solid" href="${esc(dl)}" download="${esc(n.pkg)}.zip">下载技能包 ↓</a>
         <button type="button" class="drawer-btn" id="drawerCopyBtn" data-cmd="${esc(cmd)}">复制 Agent 安装命令</button>`
      : `<a class="drawer-btn is-solid" href="index.html#card-${esc(id)}">在目录页查看详情 →</a>`;

    document.getElementById('drawerBody').innerHTML = `
      <div class="drawer-kicker">${esc(graphData.groups[n.g].name)} · ${esc(ver)}</div>
      <h2 class="drawer-title">${esc(n.id)} ${esc(n.name)}</h2>
      <p class="drawer-pkg">${esc(n.pkg)}${n.packTag ? ' · ' + esc(n.packTag) : ''}</p>
      <p class="drawer-desc">${esc(n.what)}</p>
      <div class="drawer-actions">${actionBtns}<a class="drawer-btn" href="index.html#card-${esc(id)}">定位到目录</a></div>
      <div class="drawer-sec">
        <h3>上游赋能来源（${upstream.length}）</h3>
        ${renderList(upstream, 'in')}
      </div>
      <div class="drawer-sec">
        <h3>向下游赋能输出（${downstream.length}）</h3>
        ${renderList(downstream, 'out')}
      </div>`;

    document.getElementById('nodeDrawer').hidden = false;
  }

  function closeDrawer() {
    document.getElementById('nodeDrawer').hidden = true;
  }

  function buildLegend() {
    const countsByType = {};
    let solidCount = 0;
    let dashedCount = 0;
    graphData.edges.forEach((e) => {
      countsByType[e.type] = (countsByType[e.type] || 0) + 1;
      if (e.solid) solidCount++;
      else dashedCount++;
    });

    const tf = document.getElementById('typeFilters');
    tf.innerHTML = Object.entries(graphData.types).map(([tk, meta]) => `
      <button type="button" class="filter-pill" data-filter-type="${tk}">
        <span class="swatch" style="background:${typeColor(tk)}"></span>${esc(meta.name)} <b>${countsByType[tk] || 0}</b>
      </button>`).join('') + `
      <button type="button" class="filter-pill" data-filter-ev="solid">实线明示 <b>${solidCount}</b></button>
      <button type="button" class="filter-pill" data-filter-ev="dashed">虚线推断 <b>${dashedCount}</b></button>`;

    const gp = document.getElementById('groupPills');
    gp.innerHTML = graphData.groups.map((g, gi) => `
      <button type="button" class="filter-pill" data-filter-group="${gi}">
        <span class="swatch" style="background:${groupColor(gi)}"></span>${esc(g.short)}
      </button>`).join('');
    updateLegendUI();
  }

  function updateLegendUI() {
    document.querySelectorAll('[data-filter-type]').forEach((b) => {
      b.classList.toggle('is-off', !activeTypes.has(b.dataset.filterType));
    });
    const sb = document.querySelector('[data-filter-ev="solid"]');
    const db = document.querySelector('[data-filter-ev="dashed"]');
    if (sb) sb.classList.toggle('is-off', !showSolid);
    if (db) db.classList.toggle('is-off', !showDashed);
    document.querySelectorAll('[data-filter-group]').forEach((b) => {
      const gi = Number(b.dataset.filterGroup);
      b.classList.toggle('is-off', selectedGroupIdx !== null && selectedGroupIdx !== gi);
    });
  }

  function applyTransform() {
    const g = document.getElementById('viewportG');
    if (g) g.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`);
    document.getElementById('zoomReadout').textContent = `${Math.round(scale * 100)}%`;
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('xyx-graph-theme', theme); } catch (_) {}
    document.getElementById('themeToggleBtn').textContent = theme === 'dark' ? '☀ 暖阳' : '☾ 烛火';
    if (graphData) {
      buildLegend();
      renderGalaxy();
      renderGroupsView();
    }
  }

  function bindEvents() {
    // 视图切换
    document.querySelectorAll('.seg-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        document.querySelectorAll('.seg-btn').forEach((b) => {
          const act = b.dataset.view === currentView;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-selected', String(act));
        });
        document.getElementById('ringStage').hidden = currentView !== 'ring';
        document.getElementById('groupsStage').hidden = currentView !== 'groups';
        if (currentView === 'groups') renderGroupsView();
      });
    });

    // 搜索 & 快捷键
    const searchEl = document.getElementById('graphSearch');
    searchEl.addEventListener('input', () => {
      searchQuery = searchEl.value;
      renderGalaxy();
      if (currentView === 'groups') renderGroupsView();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== searchEl) {
        e.preventDefault();
        searchEl.focus();
      } else if (e.key === 'Escape') {
        lockedNodeId = null;
        closeDrawer();
        renderGalaxy();
      }
    });

    // 图例筛选
    document.getElementById('legendPanel').addEventListener('click', (e) => {
      const tb = e.target.closest('[data-filter-type]');
      if (tb) {
        const tk = tb.dataset.filterType;
        if (activeTypes.has(tk)) activeTypes.delete(tk);
        else activeTypes.add(tk);
        updateLegendUI();
        renderGalaxy();
        return;
      }
      const evb = e.target.closest('[data-filter-ev]');
      if (evb) {
        if (evb.dataset.filterEv === 'solid') showSolid = !showSolid;
        else showDashed = !showDashed;
        updateLegendUI();
        renderGalaxy();
        return;
      }
      const gb = e.target.closest('[data-filter-group]');
      if (gb) {
        const gi = Number(gb.dataset.filterGroup);
        selectedGroupIdx = selectedGroupIdx === gi ? null : gi;
        updateLegendUI();
        renderGalaxy();
      }
    });

    document.getElementById('legendCollapseBtn').addEventListener('click', (e) => {
      const body = document.getElementById('legendBody');
      body.hidden = !body.hidden;
      e.target.textContent = body.hidden ? '展开图例' : '收起';
    });

    // 抽屉事件
    document.getElementById('drawerClose').addEventListener('click', () => {
      lockedNodeId = null;
      closeDrawer();
      renderGalaxy();
    });
    document.getElementById('nodeDrawer').addEventListener('click', (e) => {
      const jump = e.target.closest('[data-jump-node]');
      if (jump) {
        lockedNodeId = jump.dataset.jumpNode;
        openDrawer(lockedNodeId);
        renderGalaxy();
        return;
      }
      const cp = e.target.closest('#drawerCopyBtn');
      if (cp) {
        const txt = cp.dataset.cmd || '';
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        cp.textContent = '已复制 ✓';
        setTimeout(() => { cp.textContent = '复制 Agent 安装命令'; }, 1800);
      }
    });

    // 群组点击跳转到星环并锁定抽屉
    document.getElementById('groupsStage').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-node]');
      if (!btn) return;
      lockedNodeId = btn.dataset.openNode;
      document.querySelector('.seg-btn[data-view="ring"]').click();
      openDrawer(lockedNodeId);
      renderGalaxy();
    });

    // SVG 缩放与拖拽平移
    const svg = document.getElementById('galaxySvg');
    svg.addEventListener('click', () => {
      if (lockedNodeId) {
        lockedNodeId = null;
        closeDrawer();
        renderGalaxy();
      }
    });
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      scale = Math.max(0.55, Math.min(2.6, scale * factor));
      applyTransform();
    }, { passive: false });
    svg.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.node-group')) return;
      isDragging = true;
      dragStart = { x: e.clientX - tx, y: e.clientY - ty };
      svg.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !dragStart) return;
      tx = e.clientX - dragStart.x;
      ty = e.clientY - dragStart.y;
      applyTransform();
    });
    window.addEventListener('pointerup', () => {
      isDragging = false;
      svg.classList.remove('is-dragging');
    });

    // 工具栏按钮
    document.getElementById('zoomInBtn').addEventListener('click', () => { scale = Math.min(2.6, scale * 1.15); applyTransform(); });
    document.getElementById('zoomOutBtn').addEventListener('click', () => { scale = Math.max(0.55, scale / 1.15); applyTransform(); });
    document.getElementById('resetViewBtn').addEventListener('click', () => { scale = 1; tx = 0; ty = 0; applyTransform(); });
    document.getElementById('flowToggleBtn').addEventListener('click', (e) => {
      flowEnabled = !flowEnabled;
      e.target.classList.toggle('is-on', flowEnabled);
      renderGalaxy();
    });
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      setTheme(isDark() ? 'light' : 'dark');
    });
    document.getElementById('fullscreenBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    });
  }

  async function init() {
    try {
      const saved = localStorage.getItem('xyx-graph-theme');
      if (saved === 'light' || saved === 'dark') {
        document.documentElement.setAttribute('data-theme', saved);
        document.getElementById('themeToggleBtn').textContent = saved === 'dark' ? '☀ 暖阳' : '☾ 烛火';
      }
    } catch (_) {}

    const fb = window.__XYX_FALLBACK__ || {};
    graphData = fb.graph || null;
    catalogData = fb.catalog || null;
    let manifest = fb.manifest || null;

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try { graphData = await (await fetch('/config/graph.json', { cache: 'no-store' })).json(); } catch (_) {}
      try { catalogData = await (await fetch('/config/catalog.json', { cache: 'no-store' })).json(); } catch (_) {}
      try { manifest = await (await fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' })).json(); } catch (_) {}
    }

    if (manifest && Array.isArray(manifest.skills)) {
      manifest.skills.forEach((s) => {
        if (s.id) manifestMap[s.id] = s;
      });
    }
    if (!graphData || !catalogData) return;

    groupArcsCache = buildNodesAndPositions();
    buildLegend();
    bindEvents();
    renderGalaxy();
    renderGroupsView();
  }

  init();
})();
