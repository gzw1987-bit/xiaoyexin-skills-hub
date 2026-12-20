/* 小野心 · Twilight Indigo Glass (V1) 移动端 6 屏全交互应用
 * 单一事实源：优先读取 /api/series/xiaoyexin-42/manifest，离线自动回退 window.__XYX_FALLBACK__
 */
(function () {
  'use strict';

  const BOOKMARK_KEY = 'xyx-twilight-bookmarks-v1';
  const state = {
    tab: 'workshops',
    chapter: 'all',
    query: '',
    selectedDim: 'dim-03',
    selectedNode: '01',
    graphFocus: true,
    edgeTypeFilter: 'all',
    graphZoom: 1,
    probeLive: false,
    probeCheckedAt: '',
    probeLatencyMs: 0,
    bookmarks: new Set()
  };

  let data = { catalog: null, compass: null, graph: null, manifest: null, workbuddy: null, plainSummaries: {} };
  const skillMap = new Map();
  const chapterBySkill = new Map();
  const pkgBySkill = new Map();

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadBookmarks() {
    try {
      const arr = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]');
      if (Array.isArray(arr)) state.bookmarks = new Set(arr);
    } catch (_) {}
  }

  function saveBookmarks() {
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(Array.from(state.bookmarks)));
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('twToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2200);
  }

  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(okMsg || '已复制到剪贴板');
    } catch (_) {
      showToast('复制失败，请手动长按复制');
    }
  }

  function initData() {
    const fb = window.__XYX_FALLBACK__ || {};
    data.catalog = fb.catalog || {};
    data.compass = fb.compass || {};
    data.graph = fb.graph || {};
    data.manifest = fb.manifest || { counts: { total: 45, packages: 38 }, packages: [] };
    data.workbuddy = fb.workbuddy || {};
    data.plainSummaries = (fb.pillars && fb.pillars.plainSummaries) || fb.plainSummaries || {};

    skillMap.clear();
    chapterBySkill.clear();
    pkgBySkill.clear();

    if (data.catalog.helper) {
      const h = { ...data.catalog.helper, id: 'help' };
      skillMap.set('help', h);
      chapterBySkill.set('help', '领路总管家');
    }
    (data.catalog.categories || []).forEach((cat) => {
      (cat.skills || []).forEach((s) => {
        skillMap.set(s.id, s);
        chapterBySkill.set(s.id, `${cat.numeral} · ${cat.name}`);
      });
    });
    ((data.catalog.doctors || {}).skills || []).forEach((s) => {
      skillMap.set(s.id, s);
      chapterBySkill.set(s.id, '主理人诊断室 · D01–D02');
    });

    bindManifestPackages(data.manifest);
  }

  function bindManifestPackages(manifest) {
    pkgBySkill.clear();
    (manifest.packages || []).forEach((p) => {
      (p.skillIds || []).forEach((sid) => pkgBySkill.set(sid, p));
      if (p.package === 'xyx-help') pkgBySkill.set('help', p);
    });
  }

  async function probeManifest(silent) {
    if (location.protocol === 'file:') {
      if (!silent) showToast('当前为本地离线快照（38 唯一技能包已就绪）');
      return;
    }
    const t0 = performance.now();
    try {
      const resp = await fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const live = await resp.json();
      data.manifest = live;
      bindManifestPackages(live);
      state.probeLive = true;
      state.probeLatencyMs = Math.max(1, Math.round(performance.now() - t0));
      state.probeCheckedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false });
      if (!silent) showToast(`探针已校验：${live.counts.packages} 个技能包在线（${state.probeLatencyMs}ms）`);
      render();
    } catch (_) {
      state.probeLive = false;
      if (!silent) showToast('暂未连上本机探针，已平滑回退离线目录');
    }
  }

  function installCmd(skill) {
    const pkg = pkgBySkill.get(skill.id);
    const ver = skill.version || (pkg && pkg.version) || '1.0';
    const url = (pkg && pkg.downloadUrl) ? `（下载地址：${pkg.downloadUrl}）` : '';
    return `请帮我安装小野心工坊「${skill.id === 'help' ? '' : skill.id + ' '}${skill.name}」（包名 ${skill.package || 'xyx'} v${ver}）${url}`;
  }

  function summaryOf(skill) {
    return data.plainSummaries[skill.id] || skill.what || '';
  }

  function downloadUrlOf(skill) {
    const pkg = pkgBySkill.get(skill.id);
    return pkg && pkg.downloadUrl ? pkg.downloadUrl : '';
  }

  function dimScores() {
    // 基于收藏进度 + 基准平衡度生成直观视觉分（非虚假后端上报）
    const base = { 'dim-01': 84, 'dim-02': 80, 'dim-03': 78, 'dim-04': 75, 'dim-05': 72, 'dim-06': 68 };
    const out = {};
    (data.compass.dimensions || []).forEach((d) => {
      const bonus = (d.skillIds || []).filter((id) => state.bookmarks.has(id)).length * 3;
      out[d.id] = Math.min(99, (base[d.id] || 72) + bonus);
    });
    return out;
  }

  /* ==================== TAB 1: 工坊首页 + 42 间全目录 ==================== */
  function renderWorkshops() {
    const scores = dimScores();
    const dims = data.compass.dimensions || [];
    const avg = dims.length ? Math.round(dims.reduce((a, d) => a + (scores[d.id] || 75), 0) / dims.length) : 76;
    const circ = 2 * Math.PI * 38;
    const dashOffset = (circ * (1 - avg / 100)).toFixed(1);

    const cats = data.catalog.categories || [];
    const docs = (data.catalog.doctors || {}).skills || [];
    const q = state.query.trim().toLowerCase();

    const matches = (s) => {
      if (!q) return true;
      const hay = `${s.id} ${s.name} ${s.package || ''} ${summaryOf(s)} ${s.what || ''} ${s.scene || ''}`.toLowerCase();
      return hay.includes(q);
    };

    let displayed = [];
    let sectionTitle = '高频灵感工坊与全部 42 间';
    if (q) {
      cats.forEach((c) => (c.skills || []).forEach((s) => { if (matches(s)) displayed.push(s); }));
      docs.forEach((s) => { if (matches(s)) displayed.push(s); });
      sectionTitle = `搜索结果`;
    } else if (state.chapter === 'all') {
      cats.forEach((c) => (c.skills || []).forEach((s) => displayed.push(s)));
      sectionTitle = '42 间灵感工坊全目录';
    } else if (state.chapter === 'doctors') {
      displayed = docs.slice();
      sectionTitle = '主理人诊断室 · D01–D02';
    } else {
      const hit = cats.find((c) => c.id === state.chapter);
      if (hit) {
        displayed = hit.skills || [];
        sectionTitle = `${hit.numeral} · ${hit.name}（${hit.range}）`;
      }
    }

    const totalPkgs = (data.manifest.counts && data.manifest.counts.packages) || 38;
    const edgeCount = (data.graph.edges || []).length || 57;

    return `
      <header class="glass-card tw-topbar">
        <div class="tw-title-group">
          <h1 class="tw-title">小野心</h1>
          <p class="tw-subtitle">42 间灵感工坊 · 清醒创作者中枢</p>
        </div>
        <button type="button" class="glass-pill" data-go-tab="helper">
          <span class="tw-dot"></span>
          <span>总管家 xyx-help</span>
        </button>
      </header>

      <div class="tw-search-wrap">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="8.8" cy="8.8" r="5.6"></circle>
          <path d="M13.1 13.1L17 17" stroke-linecap="round"></path>
        </svg>
        <input id="twSearchInput" type="search" value="${esc(state.query)}" placeholder="搜索工坊名、场景或编号（如 D01 / 小红书 / 报价）" autocomplete="off">
        ${state.query ? '<button type="button" class="tw-search-clear" id="twSearchClear">清除</button>' : ''}
      </div>

      ${!q && state.chapter === 'all' ? `
      <section class="glass-card tw-hero">
        <div class="tw-hero-top">
          <div class="tw-hero-title">
            <span class="tw-dot"></span>
            <span>六维跃迁罗盘 · 本周聚焦</span>
          </div>
          <span class="glass-pill" style="padding:3px 10px;font-size:11px;cursor:default;">${esc(data.compass.figureCode || 'FIG. 01')}</span>
        </div>
        <div class="tw-hero-mid">
          <div class="tw-ring-box">
            <svg viewBox="0 0 92 92" aria-hidden="true">
              <defs>
                <linearGradient id="twRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#818CF8"></stop>
                  <stop offset="100%" stop-color="#C4B5FD"></stop>
                </linearGradient>
              </defs>
              <circle cx="46" cy="46" r="38" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="6"></circle>
              <circle cx="46" cy="46" r="38" fill="none" stroke="url(#twRingGrad)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset}"></circle>
            </svg>
            <div class="tw-ring-label">
              <div class="tw-ring-pct">${avg}%</div>
              <div class="tw-ring-sub">跃迁度</div>
            </div>
          </div>
          <div class="tw-dim-mini-grid">
            ${dims.map((d) => {
              const shortMap = { 'dim-01': '辨识人设', 'dim-02': '清醒选题', 'dim-03': '高级质感', 'dim-04': '通用提效', 'dim-05': '专属风格', 'dim-06': '轻咨询' };
              return `
              <button type="button" class="tw-dim-mini" data-jump-dim="${esc(d.id)}">
                <span>${esc(shortMap[d.id] || d.name.slice(0, 4))}</span>
                <strong>${scores[d.id]}%</strong>
              </button>
            `;
            }).join('')}
          </div>
        </div>
        <div class="tw-hero-foot">
          <span class="tw-hero-tip">今日推荐：从 01 定位或 11 小红书图文起手</span>
          <button type="button" class="glow-btn" style="padding:8px 15px;font-size:12.5px;" data-go-tab="compass">进入罗盘 →</button>
        </div>
      </section>
      ` : ''}

      <div class="tw-pills-row" role="tablist" aria-label="篇章筛选">
        <button type="button" class="glass-pill ${state.chapter === 'all' ? 'is-active' : ''}" data-chapter="all">全部 44</button>
        <button type="button" class="glass-pill ${state.chapter === 'doctors' ? 'is-active' : ''}" data-chapter="doctors">D01–D02 诊断室</button>
        ${cats.map((c) => `
          <button type="button" class="glass-pill ${state.chapter === c.id ? 'is-active' : ''}" data-chapter="${esc(c.id)}">${esc(c.numeral)}·${esc(c.name.slice(0, 4))}</button>
        `).join('')}
      </div>

      ${!q && state.chapter === 'all' ? `
      <section class="glass-card tw-doctors">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title" style="font-size:14px;">主理人诊断室 · D01–D02</h2>
          <span class="tw-sec-meta" style="color:var(--tw-apricot);">先求证再动手</span>
        </div>
        <div class="tw-doctors-grid">
          ${docs.map((s) => `
            <button type="button" class="glass-inner tw-doc-tile" data-open-skill="${esc(s.id)}">
              <div class="tw-doc-code"><span>${esc(s.id)}</span><span>↗</span></div>
              <div class="tw-doc-name">${esc(s.name)}</div>
              <div class="tw-doc-desc">${esc(summaryOf(s))}</div>
            </button>
          `).join('')}
        </div>
      </section>
      ` : ''}

      <div class="tw-sec-head">
        <h2 class="tw-sec-title">${esc(sectionTitle)}</h2>
        <span class="tw-sec-meta">${displayed.length} 间</span>
      </div>

      ${displayed.length ? `
      <section class="tw-bento-grid">
        ${displayed.map((s) => {
          const dl = downloadUrlOf(s);
          const ver = s.version ? `v${s.version}` : '外联';
          return `
            <article class="glass-card tw-skill-card" data-open-skill="${esc(s.id)}">
              <div class="tw-skill-top">
                <span class="tw-skill-id">${esc(s.id)}</span>
                <span class="tw-ver-tag">${esc(ver)}</span>
              </div>
              <h3 class="tw-skill-name">${esc(s.name)}</h3>
              <p class="tw-skill-summary">${esc(summaryOf(s))}</p>
              <div class="tw-skill-actions">
                ${dl ? `<a class="tw-mini-btn is-primary" href="${esc(dl)}" data-stop-card>下载包</a>` : `<button type="button" class="tw-mini-btn is-primary" data-open-skill="${esc(s.id)}">查看详情</button>`}
                <button type="button" class="tw-mini-btn" data-copy-skill="${esc(s.id)}">复制命令</button>
              </div>
            </article>
          `;
        }).join('')}
      </section>
      ` : `
      <div class="glass-card" style="padding:26px;text-align:center;color:var(--tw-ink-3);font-size:13px;">
        没有找到匹配「${esc(state.query)}」的工坊，试试搜「小红书」「播客」「报价」或「D01」。
      </div>
      `}

      <footer class="glass-card tw-status-strip">
        <div class="tw-status-left">
          <span class="tw-dot ${state.probeLive ? 'tw-dot-mint' : ''}"></span>
          <span>${totalPkgs} 个活跃包 · ${edgeCount} 条赋能边 · ${state.probeLive ? '探针在线' : '离线就绪'}</span>
        </div>
        <a class="tw-switch-link" href="h5.html">暖阳版 ↗</a>
      </footer>
    `;
  }

  /* ==================== TAB 2: 六维跃迁罗盘 ==================== */
  function renderCompass() {
    const dims = data.compass.dimensions || [];
    const scores = dimScores();
    const avg = dims.length ? (dims.reduce((a, d) => a + (scores[d.id] || 75), 0) / dims.length).toFixed(1) : '76.2';

    // 6 vertices clockwise starting at top (vertexIndex 0 = -90deg)
    const cx = 180, cy = 148, R = 82;
    const angleFor = (vIdx) => (-90 + vIdx * 60) * Math.PI / 180;
    const pt = (vIdx, ratio) => {
      const a = angleFor(vIdx);
      return [cx + Math.cos(a) * R * ratio, cy + Math.sin(a) * R * ratio];
    };

    const hexRing = (ratio) => [0, 1, 2, 3, 4, 5].map((i) => pt(i, ratio).map((n) => n.toFixed(1)).join(',')).join(' ');
    const upperIds = ['dim-01', 'dim-02', 'dim-03'];
    const lowerIds = ['dim-04', 'dim-05', 'dim-06'];

    const dimById = Object.fromEntries(dims.map((d) => [d.id, d]));
    const upperPts = upperIds.map((id) => {
      const d = dimById[id];
      return pt(d.vertexIndex, (scores[id] || 78) / 100);
    });
    const lowerPts = lowerIds.map((id) => {
      const d = dimById[id];
      return pt(d.vertexIndex, (scores[id] || 72) / 100);
    });
    const polyAll = [0, 1, 2, 3, 4, 5].map((vIdx) => {
      const d = dims.find((x) => x.vertexIndex === vIdx);
      const r = d ? (scores[d.id] || 75) / 100 : 0.75;
      return pt(vIdx, r).map((n) => n.toFixed(1)).join(',');
    }).join(' ');

    const upperPath = upperPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const lowerPath = lowerPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

    const upperDims = dims.filter((d) => d.half === 'upper');
    const lowerDims = dims.filter((d) => d.half === 'lower');

    const renderDimCard = (d) => {
      const active = state.selectedDim === d.id;
      const bound = (d.skillIds || []).map((id) => skillMap.get(id)).filter(Boolean);
      return `
        <article class="glass-card tw-dim-card ${active ? 'is-highlight' : ''}" data-select-dim="${esc(d.id)}">
          <div class="tw-dim-card-head">
            <div class="tw-dim-card-title">${esc(d.num)} ${esc(d.name)}<span class="tw-dim-card-sub">· ${esc(d.value)}</span></div>
            <span class="tw-dim-pct">${scores[d.id]}%</span>
          </div>
          ${active ? `
            <p style="margin:0;font-size:12px;color:var(--tw-ink-2);line-height:1.5;">${esc(d.desc)}</p>
            <div class="tw-dim-skills">
              ${bound.slice(0, 6).map((s) => `
                <button type="button" class="glass-pill" data-open-skill="${esc(s.id)}">${esc(s.id)} ${esc(s.name)}</button>
              `).join('')}
            </div>
            ${bound[0] ? `<button type="button" class="glow-btn" style="width:100%;" data-open-skill="${esc(bound[0].id)}">进入推荐工坊：${esc(bound[0].name)} →</button>` : ''}
          ` : ''}
        </article>
      `;
    };

    return `
      <header class="glass-card tw-topbar">
        <div class="tw-title-group">
          <h1 class="tw-title">六维跃迁罗盘</h1>
          <p class="tw-subtitle">上半稳底盘 · 下半造复利</p>
        </div>
        <span class="glass-pill" style="cursor:default;font-family:var(--tw-mono);">${esc(data.compass.figureCode || 'FIG. 01')}</span>
      </header>

      <section class="glass-card tw-compass-stage">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title" style="font-size:14.5px;">六维平衡场总坐标系</h2>
          <span class="tw-sec-meta" style="color:var(--tw-accent-soft);">综合平衡度 ${avg}%</span>
        </div>

        <div class="tw-compass-svg-wrap">
          <svg class="tw-compass-svg" viewBox="0 0 360 296" role="img" aria-label="六维平衡场总坐标系">
            <defs>
              <linearGradient id="compFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#818CF8" stop-opacity="0.34"></stop>
                <stop offset="100%" stop-color="#C4B5FD" stop-opacity="0.16"></stop>
              </linearGradient>
            </defs>
            ${[1, 0.72, 0.44].map((r) => `<polygon points="${hexRing(r)}" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"></polygon>`).join('')}
            ${[0, 1, 2].map((i) => {
              const p1 = pt(i, 1), p2 = pt(i + 3, 1);
              return `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-width="1"></line>`;
            }).join('')}
            <line x1="56" y1="${cy}" x2="304" y2="${cy}" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="4 4"></line>
            <polygon points="${polyAll}" fill="url(#compFill)"></polygon>
            <path d="${upperPath}" fill="none" stroke="#A5B4FC" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(129,140,248,0.65));"></path>
            <path d="${lowerPath}" fill="none" stroke="#C4B5FD" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"></path>
            ${dims.map((d) => {
              const p = pt(d.vertexIndex, (scores[d.id] || 75) / 100);
              const lp = pt(d.vertexIndex, 1.30);
              const isSel = state.selectedDim === d.id;
              const anchor = lp[0] < cx - 20 ? 'end' : (lp[0] > cx + 20 ? 'start' : 'middle');
              const lx = lp[0] < cx - 20 ? lp[0] + 8 : (lp[0] > cx + 20 ? lp[0] - 8 : lp[0]);
              const ly = d.vertexIndex === 0 ? lp[1] + 6 : (d.vertexIndex === 3 ? lp[1] + 4 : lp[1]);
              const svgName = d.id === 'dim-06' ? '轻咨询赋能' : d.name;
              const marker = d.half === 'upper'
                ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${isSel ? 6 : 4.5}" fill="${isSel ? '#FFFFFF' : '#A5B4FC'}" stroke="#6366F1" stroke-width="2"></circle>`
                : `<rect x="${(p[0] - 4.5).toFixed(1)}" y="${(p[1] - 4.5).toFixed(1)}" width="9" height="9" transform="rotate(45 ${p[0].toFixed(1)} ${p[1].toFixed(1)})" fill="#161936" stroke="${isSel ? '#FFFFFF' : '#C4B5FD'}" stroke-width="2"></rect>`;
              return `
                <g data-select-dim="${esc(d.id)}" style="cursor:pointer;">
                  ${marker}
                  <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="${isSel ? '#FFFFFF' : '#CBD5E1'}" font-size="11" font-weight="${isSel ? '700' : '500'}">${esc(d.num)} ${esc(svgName)}</text>
                  <text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="${anchor}" fill="#A5B4FC" font-size="10.5" font-weight="600">${scores[d.id]}%</text>
                </g>
              `;
            }).join('')}
          </svg>
        </div>

        <div class="tw-compass-legend">
          <span>● 实线实心 · 稳底盘</span>
          <span>◇ 双虚线菱形 · 造复利</span>
        </div>
      </section>

      <div class="tw-sec-head">
        <h2 class="tw-sec-title">板块一 · 个人品牌基本面 (01–03)</h2>
        <span class="tw-sec-meta">点击展开工坊</span>
      </div>
      <div class="tw-dim-list">${upperDims.map(renderDimCard).join('')}</div>

      <div class="tw-sec-head">
        <h2 class="tw-sec-title">板块二 · AI 杠杆跃迁力 (04–06)</h2>
        <span class="tw-sec-meta">造复利阶梯</span>
      </div>
      <div class="tw-dim-list">${lowerDims.map(renderDimCard).join('')}</div>
    `;
  }

  /* ==================== TAB 3: 57 边技能赋能星图 ==================== */
  function renderGraph() {
    const groups = data.graph.groups || [];
    const types = data.graph.types || {};
    const allEdges = data.graph.edges || [];
    const groupColor = {};
    groups.forEach((g) => { groupColor[g.id] = g.darkColor || g.color || '#A5B4FC'; });

    // 构建 42+ 节点坐标（按 7 群组排布于同心轨道，保证移动端清晰可读）
    const nodeList = [];
    const cats = data.catalog.categories || [];
    cats.forEach((cat, gi) => {
      const g = groups[gi] || {};
      const col = g.darkColor || '#A5B4FC';
      (cat.skills || []).forEach((s, si) => {
        nodeList.push({ id: s.id, name: s.name, gi, si, count: (cat.skills || []).length, color: col });
      });
    });
    ((data.catalog.doctors || {}).skills || []).forEach((s, si) => {
      nodeList.push({ id: s.id, name: s.name, gi: 6, si: 4 + si, count: 6, color: '#F0A28A' });
    });

    const filteredEdges = state.edgeTypeFilter === 'all'
      ? allEdges
      : allEdges.filter((e) => e.type === state.edgeTypeFilter);

    const sel = state.selectedNode || '01';
    const relatedEdges = filteredEdges.filter((e) => e.s === sel || e.t === sel);
    const neighborIds = new Set([sel]);
    relatedEdges.forEach((e) => { neighborIds.add(e.s); neighborIds.add(e.t); });

    const visibleNodes = state.graphFocus
      ? nodeList.filter((n) => neighborIds.has(n.id))
      : nodeList;
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = state.graphFocus ? relatedEdges : filteredEdges.filter((e) => visibleIds.has(e.s) && visibleIds.has(e.t));

    // 为可见节点分配干净的坐标
    const pos = {};
    const cx = 185, cy = 170;
    if (state.graphFocus) {
      pos[sel] = [cx, cy];
      const others = visibleNodes.filter((n) => n.id !== sel);
      others.forEach((n, idx) => {
        const a = (-90 + (360 / Math.max(1, others.length)) * idx) * Math.PI / 180;
        const rad = others.length > 8 ? (idx % 2 === 0 ? 115 : 82) : 108;
        pos[n.id] = [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
      });
    } else {
      visibleNodes.forEach((n) => {
        const sector = (-90 + n.gi * (360 / 7)) * Math.PI / 180;
        const spread = ((n.si - (n.count - 1) / 2) * 0.14);
        const r = 68 + (n.si % 3) * 34;
        pos[n.id] = [cx + Math.cos(sector + spread) * r, cy + Math.sin(sector + spread) * r];
      });
      if (pos['01']) pos['01'] = [cx, cy];
    }

    const vbW = (370 / state.graphZoom).toFixed(1);
    const vbH = (340 / state.graphZoom).toFixed(1);
    const vbX = (cx - 185 / state.graphZoom).toFixed(1);
    const vbY = (cy - 170 / state.graphZoom).toFixed(1);

    const selSkill = skillMap.get(sel) || { id: sel, name: sel };
    const typeCounts = {};
    allEdges.forEach((e) => { typeCounts[e.type] = (typeCounts[e.type] || 0) + 1; });

    return `
      <header class="glass-card tw-topbar">
        <div class="tw-title-group">
          <h1 class="tw-title">技能赋能星图</h1>
          <p class="tw-subtitle">42 节点 · 7 群组 · ${allEdges.length} 条有向赋能边</p>
        </div>
        <button type="button" class="glass-pill ${state.graphFocus ? 'is-active' : ''}" id="twGraphFocusBtn">
          <span>${state.graphFocus ? '聚焦主线' : '全景星系'}</span>
        </button>
      </header>

      <section class="glass-card tw-graph-card">
        <svg class="tw-graph-svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" role="img" aria-label="技能赋能星图">
          <circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4"></circle>
          <circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4"></circle>
          ${visibleEdges.map((e) => {
            const p1 = pos[e.s], p2 = pos[e.t];
            if (!p1 || !p2) return '';
            const mx = (p1[0] + p2[0]) / 2 + (p2[1] - p1[1]) * 0.12;
            const my = (p1[1] + p2[1]) / 2 - (p2[0] - p1[0]) * 0.12;
            const col = (types[e.type] && types[e.type].darkColor) || '#9CB8DE';
            const hot = e.s === sel || e.t === sel;
            return `<path d="M${p1[0].toFixed(1)},${p1[1].toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}" fill="none" stroke="${col}" stroke-opacity="${hot ? '0.78' : '0.22'}" stroke-width="${hot ? '2' : '1'}" ${e.solid ? '' : 'stroke-dasharray="4 3"'}></path>`;
          }).join('')}
          ${visibleNodes.map((n) => {
            const p = pos[n.id];
            if (!p) return '';
            const isSel = n.id === sel;
            const r = isSel ? 13 : (state.graphFocus ? 8 : 5.5);
            const showLabel = state.graphFocus || isSel || neighborIds.has(n.id);
            return `
              <g data-select-node="${esc(n.id)}" style="cursor:pointer;">
                <circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r + 5}" fill="${n.color}" fill-opacity="${isSel ? '0.26' : '0.12'}"></circle>
                <circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${isSel ? '#818CF8' : '#161936'}" stroke="${n.color}" stroke-width="${isSel ? '2.5' : '1.6'}"></circle>
                ${showLabel ? `<text x="${p[0].toFixed(1)}" y="${(p[1] + r + 14).toFixed(1)}" text-anchor="middle" fill="${isSel ? '#FFFFFF' : '#CBD5E1'}" font-size="${isSel ? '11.5' : '9.5'}" font-weight="${isSel ? '700' : '500'}">${esc(n.id)} ${esc(n.name.slice(0, 6))}</text>` : ''}
              </g>
            `;
          }).join('')}
        </svg>
        <div class="tw-graph-zoom">
          <button type="button" class="tw-zoom-btn" data-zoom="in" aria-label="放大">+</button>
          <button type="button" class="tw-zoom-btn" data-zoom="out" aria-label="缩小">−</button>
          <button type="button" class="tw-zoom-btn" data-zoom="reset" aria-label="重置">◎</button>
        </div>
      </section>

      <div class="tw-pills-row">
        <button type="button" class="glass-pill ${state.edgeTypeFilter === 'all' ? 'is-active' : ''}" data-edge-type="all">全部边 ${allEdges.length}</button>
        ${Object.entries(types).map(([k, info]) => `
          <button type="button" class="glass-pill ${state.edgeTypeFilter === k ? 'is-active' : ''}" data-edge-type="${esc(k)}">
            <span class="tw-dot" style="background:${esc(info.darkColor || '#A5B4FC')};"></span>
            <span>${esc(info.name)} ${typeCounts[k] || 0}</span>
          </button>
        `).join('')}
      </div>

      <section class="glass-card tw-node-drawer">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title">${esc(selSkill.id)} ${esc(selSkill.name)}</h2>
          <span class="glass-pill" style="padding:3px 10px;font-size:11px;cursor:default;">关联 ${relatedEdges.length} 条赋能边</span>
        </div>
        <div class="tw-edge-list">
          ${relatedEdges.slice(0, 4).map((e) => {
            const otherId = e.s === sel ? e.t : e.s;
            const other = skillMap.get(otherId) || { id: otherId, name: otherId };
            const dir = e.s === sel ? '→ 下游' : '← 上游';
            return `
              <div class="glass-inner tw-edge-item" data-select-node="${esc(otherId)}">
                <strong>${dir} ${esc(other.id)} ${esc(other.name)}</strong> · ${esc(e.label || '')}
                <div style="color:var(--tw-ink-3);margin-top:2px;">${esc((e.ev || '').slice(0, 56))}</div>
              </div>
            `;
          }).join('') || '<div class="glass-inner tw-edge-item">当前筛选条件下暂无关联边，点击上方「全部边」或切换其他节点。</div>'}
        </div>
        <button type="button" class="glow-btn" style="width:100%;" data-open-skill="${esc(sel)}">打开「${esc(selSkill.name)}」详情与下载 →</button>
      </section>
    `;
  }

  /* ==================== TAB 4: 小野心领路管家 xyx-help ==================== */
  function renderHelper() {
    const helper = skillMap.get('help') || { id: 'help', name: '小野心领路管家', package: 'xyx-help', version: '1.0' };
    const counts = data.manifest.counts || { total: 45, packages: 38 };
    const featuredIds = ['11', '06', 'D01'];
    const featured = featuredIds.map((id) => skillMap.get(id)).filter(Boolean);
    const helperDl = downloadUrlOf(helper);

    const prompts = [
      '按我的六维罗盘，挑 3 间最值得先装的小野心工坊',
      '联机读取小野心版本探针，列出本机可更新与最新技能清单',
      '生成 --apply 安全升级命令并先自动备份我的原技能目录'
    ];

    return `
      <header class="glass-card tw-topbar">
        <div class="tw-title-group">
          <h1 class="tw-title">${esc(helper.name)}</h1>
          <p class="tw-subtitle">${esc(helper.package)} v${esc(helper.version || '1.0')} · 权威探针与安全更新中枢</p>
        </div>
        <span class="glass-pill" style="cursor:default;">
          <span class="tw-dot ${state.probeLive ? 'tw-dot-mint' : ''}"></span>
          <span>${state.probeLive ? '探针在线' : '离线快照'}</span>
        </span>
      </header>

      <section class="glass-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title" style="font-size:15px;">本机技能包与版本探针体检</h2>
          <span class="tw-sec-meta">${state.probeCheckedAt ? `已校验 ${state.probeCheckedAt}` : 'GET-only 探针'}</span>
        </div>
        <div class="tw-kpi-row">
          <div class="glass-inner tw-kpi-box"><span>唯一技能包</span><strong>${counts.packages}</strong></div>
          <div class="glass-inner tw-kpi-box is-accent"><span>已收藏关注</span><strong>${state.bookmarks.size}</strong></div>
          <div class="glass-inner tw-kpi-box"><span>全部条目</span><strong>${counts.total}</strong></div>
        </div>
        <button type="button" class="glow-btn" id="twRunProbeBtn" style="width:100%;">联机复查版本探针</button>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${helperDl ? `<a class="ghost-btn" href="${esc(helperDl)}">下载 xyx-help</a>` : `<button type="button" class="ghost-btn" data-copy-skill="help">复制安装命令</button>`}
          <button type="button" class="ghost-btn" id="twOpenQrBtn">WorkBuddy 码</button>
        </div>
      </section>

      <section class="glass-card" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title" style="font-size:14px;">优先启用的 3 间核心工坊</h2>
          <span class="tw-ver-tag">自动备份 · 可回滚</span>
        </div>
        ${featured.map((s) => {
          const dl = downloadUrlOf(s);
          return `
            <div class="glass-inner tw-upgrade-row">
              <div class="tw-upgrade-info" data-open-skill="${esc(s.id)}" style="cursor:pointer;">
                <strong>${esc(s.id)} ${esc(s.name)}</strong>
                <span>${esc(s.package || '')} · v${esc(s.version || '1.0')}</span>
              </div>
              ${dl ? `<a class="glass-pill" href="${esc(dl)}">下载包</a>` : `<button type="button" class="glass-pill" data-copy-skill="${esc(s.id)}">复制口令</button>`}
            </div>
          `;
        }).join('')}
      </section>

      <section class="glass-card" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
        <div class="tw-sec-head" style="padding:0;">
          <h2 class="tw-sec-title" style="font-size:14.5px;">一句话唤醒总管家</h2>
          <span class="tw-sec-meta">点按即复制</span>
        </div>
        ${prompts.map((p) => `
          <button type="button" class="glass-inner tw-prompt-row" data-copy-raw="${esc(p)}">
            <span style="text-align:left;">${esc(p)}</span>
            <span style="color:var(--tw-accent-soft);font-size:11.5px;flex-shrink:0;">复制</span>
          </button>
        `).join('')}
      </section>

      <div class="glass-card tw-status-strip">
        <div class="tw-status-left">
          <span class="tw-dot tw-dot-mint"></span>
          <span>默认只读不改文件 · 显式 --apply 写入 · 自动保留历史快照</span>
        </div>
      </div>
    `;
  }

  /* ==================== View 06: 单间工坊详情弹层 ==================== */
  function openSkillDetail(skillId) {
    const s = skillMap.get(skillId);
    if (!s) return;
    const modal = document.getElementById('twModal');
    const sheet = document.getElementById('twDetailSheet');
    const dl = downloadUrlOf(s);
    const chapter = chapterBySkill.get(s.id) || '小野心灵感工坊';
    const isSaved = state.bookmarks.has(s.id);
    const allEdges = data.graph.edges || [];
    const upstream = allEdges.filter((e) => e.t === s.id).map((e) => skillMap.get(e.s)).filter(Boolean);
    const downstream = allEdges.filter((e) => e.s === s.id).map((e) => skillMap.get(e.t)).filter(Boolean);
    const wakeup = `请用「${s.id === 'help' ? '' : s.id + ' '}${s.name}」，结合我的定位档案完成这项任务：${s.scene ? s.scene.slice(0, 48) + '…' : summaryOf(s)}`;

    sheet.innerHTML = `
      <div class="tw-sheet-bar">
        <button type="button" class="glass-pill" id="twCloseModal">← 返回</button>
        <span style="font-size:12px;color:var(--tw-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(chapter)}</span>
        <button type="button" class="glass-pill ${isSaved ? 'is-active' : ''}" data-toggle-bookmark="${esc(s.id)}">${isSaved ? '★ 已收藏' : '☆ 收藏'}</button>
      </div>

      <section class="glass-card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="tw-skill-id" style="width:44px;height:44px;font-size:14px;">${esc(s.id === 'help' ? '管家' : s.id)}</span>
          <div style="min-width:0;">
            <h2 id="twDetailTitle" style="margin:0;font-size:18px;font-weight:700;">${esc(s.name)}</h2>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;">
              <span class="tw-ver-tag">${esc(s.package || 'xyx')} · v${esc(s.version || '1.0')}</span>
              <span class="tw-ver-tag" style="color:var(--tw-mint);border-color:rgba(134,239,172,0.3);">● 已是最新</span>
            </div>
          </div>
        </div>
        <p style="margin:0;font-size:13px;color:var(--tw-ink-2);line-height:1.6;">${esc(s.what || summaryOf(s))}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          ${dl ? `<a class="glow-btn" href="${esc(dl)}">下载技能包 (.zip)</a>` : `<button type="button" class="glow-btn" data-copy-skill="${esc(s.id)}">复制使用口令</button>`}
          <button type="button" class="ghost-btn" data-copy-skill="${esc(s.id)}">复制安装命令</button>
        </div>
      </section>

      ${(upstream.length || downstream.length) ? `
      <section class="glass-card" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <div class="tw-sec-head" style="padding:0;">
          <h3 class="tw-sec-title" style="font-size:14px;">协同赋能链路（星图联动）</h3>
          <button type="button" class="tw-switch-link" style="border:0;background:none;cursor:pointer;font-size:12px;" data-jump-graph="${esc(s.id)}">去星图看 →</button>
        </div>
        ${upstream.length ? `
          <div style="font-size:11.5px;color:var(--tw-ink-3);">上游输入</div>
          <div class="tw-dim-skills">${upstream.slice(0, 4).map((u) => `<button type="button" class="glass-pill" data-open-skill="${esc(u.id)}">← ${esc(u.id)} ${esc(u.name)}</button>`).join('')}</div>
        ` : ''}
        ${downstream.length ? `
          <div style="font-size:11.5px;color:var(--tw-ink-3);">下游输出</div>
          <div class="tw-dim-skills">${downstream.slice(0, 4).map((d) => `<button type="button" class="glass-pill" data-open-skill="${esc(d.id)}">→ ${esc(d.id)} ${esc(d.name)}</button>`).join('')}</div>
        ` : ''}
      </section>
      ` : ''}

      <section class="glass-card" style="padding:16px;display:flex;flex-direction:column;gap:8px;">
        <h3 class="tw-sec-title" style="font-size:14px;">三步开箱使用指南</h3>
        <div class="glass-inner tw-step-item"><span class="tw-step-num">01</span><div><strong>适用场景：</strong>${esc(s.scene || summaryOf(s))}</div></div>
        <div class="glass-inner tw-step-item"><span class="tw-step-num">02</span><div><strong>准备素材：</strong>${esc(s.prepare || '你的核心主题、参考草稿或定位档案')}</div></div>
        <div class="glass-inner tw-step-item"><span class="tw-step-num">03</span><div><strong>合规与边界：</strong>${esc(s.reminder || '事实出处与对外发布均由主理人最终确认。')}</div></div>
      </section>

      <section class="glass-card" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <h3 class="tw-sec-title" style="font-size:14px;">一键复制唤醒词</h3>
        <div class="glass-inner tw-quote-box">
          <span>${esc(wakeup)}</span>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="glass-pill" data-copy-raw="${esc(wakeup)}">复制唤醒词</button>
          </div>
        </div>
      </section>
    `;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function openQrModal() {
    const modal = document.getElementById('twModal');
    const sheet = document.getElementById('twDetailSheet');
    const wb = data.workbuddy || {};
    sheet.innerHTML = `
      <div class="tw-sheet-bar">
        <button type="button" class="glass-pill" id="twCloseModal">← 返回</button>
        <span style="font-size:13px;font-weight:600;">WorkBuddy 微信小程序</span>
        <span></span>
      </div>
      <section class="glass-card" style="padding:20px;text-align:center;display:flex;flex-direction:column;gap:12px;">
        <img class="tw-qr-img" src="${esc(wb.miniProgramQrImage || 'assets/workbuddy-qr.png')}" alt="WorkBuddy 小程序码">
        <div style="font-size:14px;font-weight:600;">微信长按识别 · 粘贴口令即装</div>
        <p style="margin:0;font-size:12px;color:var(--tw-ink-3);line-height:1.55;">${esc(wb.qrSetupHint || '复制任意工坊的安装命令，粘贴给 WorkBuddy 即可自动安装。')}</p>
        <button type="button" class="glow-btn" data-copy-skill="help">先复制「领路管家 xyx-help」安装口令</button>
      </section>
    `;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = document.getElementById('twModal');
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  function syncDock() {
    document.querySelectorAll('.tw-dock-btn').forEach((btn) => {
      const active = btn.dataset.tab === state.tab;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function render() {
    const main = document.getElementById('twMain');
    if (!main) return;
    if (state.tab === 'workshops') main.innerHTML = renderWorkshops();
    else if (state.tab === 'compass') main.innerHTML = renderCompass();
    else if (state.tab === 'graph') main.innerHTML = renderGraph();
    else main.innerHTML = renderHelper();
    syncDock();
    bindDynamicEvents();
  }

  function bindDynamicEvents() {
    const input = document.getElementById('twSearchInput');
    if (input) {
      input.addEventListener('input', (e) => {
        state.query = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById('twSearchInput');
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
    const clr = document.getElementById('twSearchClear');
    if (clr) clr.addEventListener('click', () => { state.query = ''; render(); });

    const focusBtn = document.getElementById('twGraphFocusBtn');
    if (focusBtn) focusBtn.addEventListener('click', () => { state.graphFocus = !state.graphFocus; state.graphZoom = 1; render(); });

    const probeBtn = document.getElementById('twRunProbeBtn');
    if (probeBtn) probeBtn.addEventListener('click', () => probeManifest(false));

    const qrBtn = document.getElementById('twOpenQrBtn');
    if (qrBtn) qrBtn.addEventListener('click', openQrModal);
  }

  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, a, [data-open-skill], [data-select-dim], [data-select-node], [data-zoom], [data-edge-type]');
    if (!target) {
      if (e.target.id === 'twModal') closeModal();
      return;
    }
    if (target.id === 'twCloseModal') { closeModal(); return; }
    if (target.hasAttribute('data-stop-card')) { e.stopPropagation(); return; }

    if (target.dataset.tab) {
      state.tab = target.dataset.tab;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }
    if (target.dataset.goTab) {
      state.tab = target.dataset.goTab;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }
    if (target.dataset.chapter) {
      state.chapter = target.dataset.chapter;
      render();
      return;
    }
    if (target.dataset.jumpDim) {
      state.selectedDim = target.dataset.jumpDim;
      state.tab = 'compass';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }
    if (target.dataset.selectDim) {
      state.selectedDim = target.dataset.selectDim;
      render();
      return;
    }
    if (target.dataset.jumpGraph) {
      closeModal();
      state.selectedNode = target.dataset.jumpGraph;
      state.graphFocus = true;
      state.tab = 'graph';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }
    if (target.dataset.selectNode) {
      state.selectedNode = target.dataset.selectNode;
      render();
      return;
    }
    if (target.dataset.edgeType) {
      state.edgeTypeFilter = target.dataset.edgeType;
      render();
      return;
    }
    if (target.dataset.zoom) {
      if (target.dataset.zoom === 'in') state.graphZoom = Math.min(2.0, +(state.graphZoom + 0.25).toFixed(2));
      else if (target.dataset.zoom === 'out') state.graphZoom = Math.max(0.75, +(state.graphZoom - 0.25).toFixed(2));
      else state.graphZoom = 1;
      render();
      return;
    }
    if (target.dataset.copySkill) {
      e.stopPropagation();
      const s = skillMap.get(target.dataset.copySkill);
      if (s) copyText(installCmd(s), `已复制「${s.name}」安装命令`);
      return;
    }
    if (target.dataset.copyRaw) {
      e.stopPropagation();
      copyText(target.dataset.copyRaw, '已复制到剪贴板');
      return;
    }
    if (target.dataset.toggleBookmark) {
      const sid = target.dataset.toggleBookmark;
      if (state.bookmarks.has(sid)) { state.bookmarks.delete(sid); showToast('已取消收藏'); }
      else { state.bookmarks.add(sid); showToast('已加入个人收藏'); }
      saveBookmarks();
      openSkillDetail(sid);
      render();
      return;
    }
    if (target.dataset.openSkill) {
      openSkillDetail(target.dataset.openSkill);
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  loadBookmarks();
  initData();
  render();
  probeManifest(true);
})();
