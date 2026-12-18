/* 小野心 · 六维跃迁罗盘（总坐标系 SVG + 6 张 1:1 小倍数切片 + 对应工坊联动） */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  let compassData = null;
  let skillIndex = {};
  let activeDimId = 'dim-01';

  // 6 顶点角度（顺时针，0=正顶 02/贰，1=右上 03/叁，2=右下 06/陆，3=正底 05/伍，4=左下 04/肆，5=左上 01/壹）
  const ANGLES_DEG = [-90, -30, 30, 90, 150, 210];

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function pt(cx, cy, r, idx) {
    const rad = (ANGLES_DEG[idx] * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function polyStr(cx, cy, r, indices) {
    return indices.map((i) => pt(cx, cy, r, i).map((n) => n.toFixed(1)).join(',')).join(' ');
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  function buildSkillIndex(catalog) {
    const map = {};
    if (!catalog) return map;
    if (catalog.helper) map.help = { id: 'help', name: catalog.helper.name, href: 'index.html#helperCard' };
    for (const cat of catalog.categories || []) {
      for (const s of cat.skills || []) {
        map[s.id] = { id: s.id, name: s.name, href: `index.html#card-${s.id}` };
      }
    }
    for (const s of catalog.doctors?.skills || []) {
      map[s.id] = { id: s.id, name: s.name, href: `index.html#card-${s.id}` };
    }
    return map;
  }

  function renderMainRadar() {
    const svg = document.getElementById('mainRadar');
    svg.innerHTML = '';
    const cx = 210;
    const cy = 206;
    const R = 124;

    // 同心参考六边形（温润亚麻线）
    [0.34, 0.67, 1.0].forEach((ratio, idx) => {
      svg.appendChild(svgEl('polygon', {
        points: polyStr(cx, cy, R * ratio, [0, 1, 2, 3, 4, 5]),
        fill: idx === 2 ? '#FFFBF4' : 'none',
        stroke: idx === 2 ? '#DBC1BA' : '#EDE3DA',
        'stroke-width': idx === 2 ? 1.2 : 1
      }));
    });

    // 放射轴线
    for (let i = 0; i < 6; i++) {
      const [x, y] = pt(cx, cy, R, i);
      svg.appendChild(svgEl('line', {
        x1: cx, y1: cy, x2: x.toFixed(1), y2: y.toFixed(1),
        stroke: '#E8DBD2', 'stroke-width': 1
      }));
    }

    // 水平中界轴（上半稳底盘 / 下半造复利）
    svg.appendChild(svgEl('line', {
      x1: cx - R - 34, y1: cy, x2: cx + R + 34, y2: cy,
      stroke: '#88726C', 'stroke-width': 1.1, 'stroke-dasharray': '3 3'
    }));
    svg.appendChild(svgEl('text', { x: cx - R - 32, y: cy - 8, 'font-size': 10.5, fill: '#94452C', 'font-weight': 600 }, '品牌基本面 ↑'));
    svg.appendChild(svgEl('text', { x: cx - R - 32, y: cy + 16, 'font-size': 10.5, fill: '#436654', 'font-weight': 600 }, 'AI 杠杆力 ↓'));
    svg.appendChild(svgEl('text', { x: cx + R + 32, y: cy - 8, 'text-anchor': 'end', 'font-size': 10.5, fill: '#94452C' }, '实线 · 稳底盘'));
    svg.appendChild(svgEl('text', { x: cx + R + 32, y: cy + 16, 'text-anchor': 'end', 'font-size': 10.5, fill: '#436654' }, '虚线 · 造复利'));

    // 上半三门（焙杏陶土暖光）
    const upperPts = [pt(cx, cy, R, 5), pt(cx, cy, R, 0), pt(cx, cy, R, 1), [cx + R * 0.866, cy], [cx - R * 0.866, cy]];
    svg.appendChild(svgEl('polygon', {
      points: upperPts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '),
      fill: '#C86D51', 'fill-opacity': 0.14, stroke: 'none'
    }));
    svg.appendChild(svgEl('polyline', {
      points: [pt(cx, cy, R, 5), pt(cx, cy, R, 0), pt(cx, cy, R, 1)].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '),
      fill: 'none', stroke: '#94452C', 'stroke-width': 2.2
    }));

    // 下半三门（尤加利鼠尾草双虚线）
    const lowerPts = [[cx - R * 0.866, cy], [cx + R * 0.866, cy], pt(cx, cy, R, 2), pt(cx, cy, R, 3), pt(cx, cy, R, 4)];
    svg.appendChild(svgEl('polygon', {
      points: lowerPts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '),
      fill: '#436654', 'fill-opacity': 0.11, stroke: 'none'
    }));
    svg.appendChild(svgEl('polyline', {
      points: [pt(cx, cy, R, 4), pt(cx, cy, R, 3), pt(cx, cy, R, 2)].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '),
      fill: 'none', stroke: '#436654', 'stroke-width': 2, 'stroke-dasharray': '5 3'
    }));
    svg.appendChild(svgEl('polyline', {
      points: [pt(cx, cy, R - 6, 4), pt(cx, cy, R - 6, 3), pt(cx, cy, R - 6, 2)].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' '),
      fill: 'none', stroke: '#436654', 'stroke-width': 1, 'stroke-dasharray': '3 4', opacity: 0.65
    }));

    // 当前高亮维度扇区
    const activeDim = compassData.dimensions.find((d) => d.id === activeDimId);
    if (activeDim) {
      const vi = activeDim.vertexIndex;
      const prev = (vi + 5) % 6;
      const next = (vi + 1) % 6;
      const [vx, vy] = pt(cx, cy, R, vi);
      const [px, py] = pt(cx, cy, R * 0.56, prev);
      const [nx, ny] = pt(cx, cy, R * 0.56, next);
      const col = activeDim.half === 'upper' ? '#C86D51' : '#436654';
      svg.appendChild(svgEl('polygon', {
        points: `${cx},${cy} ${px.toFixed(1)},${py.toFixed(1)} ${vx.toFixed(1)},${vy.toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}`,
        fill: col, 'fill-opacity': 0.24, stroke: col, 'stroke-width': 1.2
      }));
    }

    // 中心原点
    svg.appendChild(svgEl('circle', { cx, cy, r: 4.5, fill: '#FFF9EF', stroke: '#55433E', 'stroke-width': 1.5 }));

    // 6 顶点标记 + 交互标签
    const labelOffsets = {
      0: { dx: 0, dy: -26, anchor: 'middle' },
      1: { dx: 16, dy: -8, anchor: 'start' },
      2: { dx: 16, dy: 12, anchor: 'start' },
      3: { dx: 0, dy: 28, anchor: 'middle' },
      4: { dx: -16, dy: 12, anchor: 'end' },
      5: { dx: -16, dy: -8, anchor: 'end' }
    };

    for (const dim of compassData.dimensions) {
      const vi = dim.vertexIndex;
      const [vx, vy] = pt(cx, cy, R, vi);
      const isAct = dim.id === activeDimId;
      const col = dim.half === 'upper' ? '#94452C' : '#436654';
      const g = svgEl('g', { style: 'cursor:pointer' });
      g.addEventListener('click', () => setActiveDim(dim.id));
      g.addEventListener('mouseenter', () => setActiveDim(dim.id));

      if (isAct) {
        g.appendChild(svgEl('circle', { cx: vx.toFixed(1), cy: vy.toFixed(1), r: 12, fill: col, opacity: 0.18 }));
      }
      if (dim.half === 'upper') {
        g.appendChild(svgEl('circle', { cx: vx.toFixed(1), cy: vy.toFixed(1), r: isAct ? 6.2 : 4.8, fill: col, stroke: '#fff', 'stroke-width': 1.6 }));
      } else {
        const s = isAct ? 6.8 : 5.4;
        g.appendChild(svgEl('polygon', {
          points: `${vx},${vy - s} ${vx + s},${vy} ${vx},${vy + s} ${vx - s},${vy}`,
          fill: isAct ? col : '#FFF9EF', stroke: col, 'stroke-width': 1.8
        }));
      }

      const off = labelOffsets[vi];
      g.appendChild(svgEl('text', {
        x: (vx + off.dx).toFixed(1),
        y: (vy + off.dy).toFixed(1),
        'text-anchor': off.anchor,
        'font-size': 10.5,
        fill: col,
        'font-weight': 600
      }, `${dim.num} / ${dim.cnNum}`));
      g.appendChild(svgEl('text', {
        x: (vx + off.dx).toFixed(1),
        y: (vy + off.dy + 15).toFixed(1),
        'text-anchor': off.anchor,
        'font-size': 13,
        fill: isAct ? col : '#2C211B',
        'font-weight': 700
      }, dim.name));

      svg.appendChild(g);
    }
  }

  function miniRadarSvg(dim) {
    const cx = 27, cy = 27, R = 21;
    const vi = dim.vertexIndex;
    const col = dim.half === 'upper' ? '#8E354A' : '#3D6B59';
    const [vx, vy] = pt(cx, cy, R, vi);
    const [px, py] = pt(cx, cy, R * 0.52, (vi + 5) % 6);
    const [nx, ny] = pt(cx, cy, R * 0.52, (vi + 1) % 6);
    const marker = dim.half === 'upper'
      ? `<circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="3.4" fill="${col}"/>`
      : `<polygon points="${vx.toFixed(1)},${(vy - 3.8).toFixed(1)} ${(vx + 3.8).toFixed(1)},${vy.toFixed(1)} ${vx.toFixed(1)},${(vy + 3.8).toFixed(1)} ${(vx - 3.8).toFixed(1)},${vy.toFixed(1)}" fill="#fff" stroke="${col}" stroke-width="1.6"/>`;

    return `
      <svg class="mini-radar" viewBox="0 0 54 54" aria-hidden="true">
        <polygon points="${polyStr(cx, cy, R, [0,1,2,3,4,5])}" fill="#FFFBF4" stroke="#DBC1BA" stroke-width="1"/>
        <polygon points="${polyStr(cx, cy, R * 0.52, [0,1,2,3,4,5])}" fill="none" stroke="#EDE3DA" stroke-width="0.8"/>
        <line x1="4" y1="${cy}" x2="50" y2="${cy}" stroke="#CBB6AE" stroke-width="0.8" stroke-dasharray="2 2"/>
        <polygon points="${cx},${cy} ${px.toFixed(1)},${py.toFixed(1)} ${vx.toFixed(1)},${vy.toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="1"/>
        ${marker}
      </svg>`;
  }

  function renderHalves() {
    const col = document.getElementById('halvesCol');
    col.innerHTML = compassData.halves.map((half) => {
      const dims = compassData.dimensions.filter((d) => d.half === half.id);
      const cards = dims.map((d) => `
        <button type="button" class="dim-card is-${esc(d.half)} ${d.id === activeDimId ? 'is-active' : ''}" data-dim-id="${esc(d.id)}" id="${esc(d.id)}">
          <div class="dim-top">
            ${miniRadarSvg(d)}
            <div>
              <div class="dim-num">${esc(d.num)} <small style="font-size:13px;font-weight:500">/ ${esc(d.cnNum)}</small></div>
              <div class="dim-pos">${esc(d.positionLabel)}</div>
            </div>
          </div>
          <h3>${esc(d.name)}</h3>
          <p class="dim-value">${esc(d.value)}</p>
          <p class="dim-desc">${esc(d.desc)}</p>
        </button>`).join('');
      return `
        <section class="half-block is-${esc(half.id)}">
          <div class="half-head">
            <span class="half-badge">${esc(half.badge)}</span>
            <h2>${esc(half.name)}</h2>
            <span class="half-note">${esc(half.desc)}</span>
          </div>
          <div class="mini-grid">${cards}</div>
        </section>`;
    }).join('');
  }

  function renderLinkedShelf() {
    const dim = compassData.dimensions.find((d) => d.id === activeDimId) || compassData.dimensions[0];
    const chips = (dim.skillIds || []).map((id) => {
      const s = skillIndex[id];
      if (!s) return '';
      return `<a class="linked-chip" href="${esc(s.href)}"><span>${esc(s.id)}</span>${esc(s.name)} →</a>`;
    }).join('');
    document.getElementById('linkedShelf').innerHTML = `
      <div class="linked-shelf-head">
        <h3>当前维度：${esc(dim.num)}/${esc(dim.cnNum)} ${esc(dim.name)}（${esc(dim.value)}）</h3>
        <span style="font-size:12.5px;color:var(--xyx-ink-3)">点击工坊直达目录卡片</span>
      </div>
      <div class="linked-chips">${chips}</div>`;
  }

  function setActiveDim(id) {
    if (!compassData.dimensions.some((d) => d.id === id)) return;
    activeDimId = id;
    document.querySelectorAll('.dim-card').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.dimId === id);
    });
    renderMainRadar();
    renderLinkedShelf();
  }

  async function init() {
    const greetEl = document.getElementById('warmGreeting');
    if (greetEl) {
      const h = new Date().getHours();
      greetEl.textContent = h < 11 ? '早安 · 慢慢挑，不赶路' : h < 14 ? '午间好 · 喝杯热茶慢慢看' : h < 18 ? '午后好 · 慢慢挑' : h < 23 ? '晚间好 · 慢享灵感时刻' : '夜深了 · 记得早点休息';
    }
    const fb = window.__XYX_FALLBACK__ || {};
    let catalog = fb.catalog || null;
    compassData = fb.compass || null;

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try { compassData = await (await fetch('/config/compass.json', { cache: 'no-store' })).json(); } catch (_) {}
      try { catalog = await (await fetch('/config/catalog.json', { cache: 'no-store' })).json(); } catch (_) {}
    }
    if (!compassData) return;

    skillIndex = buildSkillIndex(catalog);
    document.getElementById('compassTitle').textContent = compassData.title;
    document.getElementById('compassSub').textContent = compassData.subtitle;
    document.getElementById('figCode').textContent = compassData.figureCode;
    document.getElementById('figTitle').textContent = compassData.figureTitle;
    document.getElementById('figSub').textContent = compassData.figureSubtitle;
    document.getElementById('readingGuide').textContent = compassData.readingGuide;
    document.getElementById('compassFoot').innerHTML =
      `<span><b>${esc(compassData.summaryLeft)}</b>　${esc(compassData.summaryMain)}</span><span>${esc(compassData.summaryRight)}</span>`;

    if (location.hash && location.hash.startsWith('#dim-')) {
      const h = location.hash.slice(1);
      if (compassData.dimensions.some((d) => d.id === h)) activeDimId = h;
    }

    renderHalves();
    renderMainRadar();
    renderLinkedShelf();

    document.getElementById('halvesCol').addEventListener('click', (e) => {
      const btn = e.target.closest('.dim-card[data-dim-id]');
      if (btn) setActiveDim(btn.dataset.dimId);
    });
  }

  init();
})();
