/* 小野心 · 灵感工坊目录实时探针渲染、搜索、依赖定位与一键复制引擎 */
(function () {
  'use strict';

  const POLL_MS = 5 * 60 * 1000;
  let catalogData = null;
  let manifestData = null;
  let liveMode = false;

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function nowHM() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  async function fetchJsonSafe(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) throw new Error(`unexpected content-type: ${ct}`);
    return await res.json();
  }

  async function loadData(isManual) {
    const fb = window.__XYX_FALLBACK__ || {};
    let loadedCatalog = fb.catalog || null;
    let loadedManifest = fb.manifest || null;
    liveMode = false;

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try {
        loadedCatalog = await fetchJsonSafe('/config/catalog.json');
      } catch (_) {}
      try {
        loadedManifest = await fetchJsonSafe('/api/series/xiaoyexin-42/manifest');
        liveMode = true;
      } catch (_) {}
    }

    catalogData = loadedCatalog;
    manifestData = loadedManifest;
    if (!catalogData) {
      document.getElementById('catalogRoot').innerHTML =
        '<p class="pack-banner">未能加载配置数据，请先运行 <code>python3 runtime/scripts/build_series.py</code>。</p>';
      return;
    }

    renderAll();
    updateProbeBar(isManual);
  }

  function manifestByKey() {
    const map = {};
    if (!manifestData || !Array.isArray(manifestData.skills)) return map;
    for (const s of manifestData.skills) {
      const k = s.id || (s.role === 'helper' ? 'help' : s.package);
      map[k] = s;
    }
    return map;
  }

  function copyBlockHtml(cmdId, cmdText, btnLabel, doneTip) {
    return `
      <div class="cmd-box">
        <code class="cmd-code" id="${esc(cmdId)}">${esc(cmdText)}</code>
        <span class="copy-wrap">
          <button type="button" class="copy-btn" data-copy-target="${esc(cmdId)}"
                  data-label="${esc(btnLabel || '复制命令')}"
                  data-tip="${esc(doneTip || '已复制，直接发给你的 AI Agent 即可')}">${esc(btnLabel || '复制命令')}</button>
          <span class="copy-tip" role="status"></span>
        </span>
      </div>`;
  }

  function renderHelper(mMap) {
    const h = catalogData.helper;
    const live = mMap.help || {};
    const ver = live.version || h.version;
    const rel = live.releasedAt || h.releasedAt;
    const dl = live.downloadUrl || '#';
    const cmd = (catalogData.brand.commandPrefix || '请安装以下技能：') + dl;

    const el = document.getElementById('helperCard');
    el.innerHTML = `
      <div>
        <div class="helper-head">
          <h2 id="helperTitle">${esc(h.name)}</h2>
          <span class="badge-soft">${esc(h.badge)}</span>
        </div>
        <p class="pkg-slug">${esc(h.package)}</p>
        <p class="helper-desc">${esc(h.what)}</p>
      </div>
      <div>
        <div class="release-line">
          <span class="ver-pill">v${esc(ver)}</span>
          <span>${esc(rel)} 发布</span>
        </div>
        <div class="action-row">
          <a class="btn-primary" href="${esc(dl)}" download="${esc(h.package)}.zip">下载技能包 ↓</a>
        </div>
        ${copyBlockHtml('cmd-help', cmd, '复制命令', '已复制，粘给 Agent 即可自动安装')}
      </div>`;
  }

  function renderSkillCard(skill, mMap, isDoctor) {
    const live = mMap[skill.id] || {};
    const state = live.state || skill.state || 'open';
    const ver = live.version || skill.version;
    const rel = live.releasedAt || skill.releasedAt;
    const dl = live.downloadUrl || null;
    const cmdPrefix = catalogData.brand.commandPrefix || '请安装以下技能：';

    let stateLabel = skill.stateLabel || (state === 'open' ? '可下载' : state === 'builtin' ? '核心基座' : '外站合作位');
    if (isDoctor) stateLabel = '独立诊断室';

    const depHtml = skill.dep
      ? `<a class="dep-chip" href="#card-${esc(skill.dep)}" data-jump-card="${esc(skill.dep)}">${esc(skill.depLabel)}</a>`
      : '';
    const warnHtml = skill.warn
      ? `<span class="warn-chip">${esc(skill.warn)}</span>`
      : '';

    const builtinHtml = skill.builtinNote
      ? `<p class="builtin-note">${esc(skill.builtinNote)}</p>`
      : '';

    let footerHtml = '';
    if (state === 'builtin') {
      footerHtml = `
        <div class="card-footer">
          <div class="action-row" style="margin-bottom:0">
            <span class="pack-pill">核心基座 · 六维定位源头</span>
            <a class="btn-primary is-sage" href="${esc(skill.actionHref || 'compass.html#dim-01')}">${esc(skill.actionLabel || '进入六维罗盘')} →</a>
          </div>
        </div>`;
    } else if (state === 'referral') {
      const ref = skill.referral || {};
      const steps = (ref.steps || []).map((st) => `<li>${esc(st)}</li>`).join('');
      footerHtml = `
        <div class="card-footer">
          <div class="referral-box">
            <div class="release-line" style="margin-bottom:0">
              <span class="ver-pill" style="color:var(--xyx-gold);background:var(--xyx-gold-soft)">${esc(ref.badgeText || '可配置生态入口')}</span>
            </div>
            <a class="btn-primary is-gold" href="${esc(ref.ctaHref || 'compass.html')}">${esc(ref.ctaText || '查看配置说明')} →</a>
            ${steps ? `<ol class="referral-steps">${steps}</ol>` : ''}
          </div>
        </div>`;
    } else {
      const cmdId = `cmd-${skill.id}`;
      const cmdText = cmdPrefix + (dl || '');
      footerHtml = `
        <div class="card-footer">
          <div class="release-line">
            <span class="ver-pill">v${esc(ver || '1.0')}</span>
            <span>${esc(rel || '2026-12-18')} 发布</span>
            ${skill.packTag ? `<span class="pack-pill">${esc(skill.packTag)}</span>` : ''}
          </div>
          <div class="action-row">
            <a class="btn-primary ${isDoctor ? 'is-gold' : ''}" href="${esc(dl || '#')}" download="${esc(skill.package)}.zip">下载技能包 ↓</a>
          </div>
          ${copyBlockHtml(cmdId, cmdText)}
        </div>`;
    }

    const searchBlob = [
      skill.id, skill.name, skill.package, skill.what, skill.scene, skill.prepare, skill.reminder, skill.depLabel, skill.warn
    ].filter(Boolean).join(' ').toLowerCase();

    return `
      <article class="skill-card" id="card-${esc(skill.id)}" data-id="${esc(skill.id)}"
               data-state="${esc(state)}" ${isDoctor ? 'data-role="doctor"' : ''}
               data-search="${esc(searchBlob)}">
        <header class="card-header">
          <span class="num-badge">${esc(skill.id)}</span>
          <h3>${esc(skill.name)}</h3>
          <span class="state-tag">${esc(stateLabel)}</span>
          ${depHtml}${warnHtml}
        </header>
        <p class="pkg-slug">${esc(skill.package)}</p>
        <p class="card-what">${esc(skill.what)}</p>
        ${builtinHtml}
        <p class="scene-box"><b>什么时候用</b>${esc(skill.scene)}</p>
        <details>
          <summary>准备什么 · 边界提醒</summary>
          <p><b>你需要准备：</b>${esc(skill.prepare)}</p>
          <p><b>边界提醒：</b>${esc(skill.reminder)}</p>
        </details>
        ${footerHtml}
      </article>`;
  }

  function renderAll() {
    const b = catalogData.brand;
    const mMap = manifestByKey();

    document.getElementById('heroKicker').textContent = b.kicker;
    const parts = (b.tagline || '').split('，');
    if (parts.length >= 2) {
      document.getElementById('heroTitle').innerHTML =
        `${esc(parts[0])}，<span class="accent-line">${esc(parts.slice(1).join('，'))}</span>`;
    }
    document.getElementById('heroLede').textContent = b.lede;

    renderHelper(mMap);

    // Category nav
    const navHtml = [
      '<a class="cat-pill is-active" href="#top" data-clear-search>全部 42 间</a>',
      ...catalogData.categories.map((c) => `<a class="cat-pill" href="#${esc(c.id)}" data-clear-search>${esc(c.name)}</a>`),
      catalogData.doctors ? `<a class="cat-pill is-doctor" href="#${esc(catalogData.doctors.id)}" data-clear-search>${esc(catalogData.doctors.title)}</a>` : ''
    ].join('');
    document.getElementById('catNav').innerHTML = navHtml;

    // Sections
    const sections = catalogData.categories.map((cat) => `
      <section class="cat-section" id="${esc(cat.id)}" aria-labelledby="${esc(cat.id)}-title">
        <div class="cat-head">
          <h2 id="${esc(cat.id)}-title">${esc(cat.numeral)}｜${esc(cat.name)}<small>${esc(cat.range)}</small></h2>
          <p>${esc(cat.desc)}</p>
        </div>
        ${cat.banner ? `<p class="pack-banner">${esc(cat.banner)}</p>` : ''}
        <div class="card-grid">
          ${cat.skills.map((s) => renderSkillCard(s, mMap, false)).join('')}
        </div>
      </section>`).join('');

    const doc = catalogData.doctors;
    const docSection = doc ? `
      <section class="cat-section is-doctor" id="${esc(doc.id)}" aria-labelledby="${esc(doc.id)}-title">
        <div class="cat-head">
          <h2 id="${esc(doc.id)}-title">${esc(doc.title)}<small>${esc(doc.range)}</small></h2>
          <p>${esc(doc.desc)}</p>
        </div>
        ${doc.banner ? `<p class="pack-banner">${esc(doc.banner)}</p>` : ''}
        <div class="card-grid">
          ${doc.skills.map((s) => renderSkillCard(s, mMap, true)).join('')}
        </div>
      </section>` : '';

    document.getElementById('catalogRoot').innerHTML = sections + docSection;

    // Live stat counter
    const allMainCards = document.querySelectorAll('.cat-section:not(.is-doctor) .skill-card');
    let builtinCount = 0;
    let openCount = 0;
    allMainCards.forEach((c) => {
      if (c.dataset.state === 'builtin') builtinCount++;
      if (c.dataset.state === 'open') openCount++;
    });
    const pkgCount = manifestData?.counts?.packages ?? 38;
    document.getElementById('openStat').innerHTML =
      `已内置 <b>${builtinCount}</b> · 可下载 <b>${openCount}</b>（含管家与诊断室共 <b>${pkgCount}</b> 个唯一包）`;

    document.getElementById('pageFoot').innerHTML = `
      <p>${esc(b.footerNote)}</p>
      <p>${esc(b.footerDisclaimer)}</p>`;

    applySearch();
    highlightHashTarget();
  }

  function updateProbeBar(isManual) {
    const dot = document.getElementById('probeDot');
    const status = document.getElementById('probeStatus');
    const updated = manifestData?.updatedAt ? manifestData.updatedAt.slice(0, 10) : '2026-12-18';
    if (liveMode) {
      dot.classList.remove('is-fallback');
      status.textContent = `版本与下载链接由权威探针实时驱动 · 数据日期 ${updated} · 最近核对 ${nowHM()}${isManual ? '（已刷新）' : ''} · 停留每 5 分钟自动同步`;
    } else {
      dot.classList.add('is-fallback');
      status.textContent = `当前为离线本地模式（使用内置快照 ${updated}）· 启动 runtime/scripts/serve.py 即可启用实时探针与本地 zip 下载`;
    }
  }

  function applySearch() {
    const input = document.getElementById('searchInput');
    const note = document.getElementById('resultNote');
    const term = (input.value || '').trim().toLowerCase();
    const cards = document.querySelectorAll('.skill-card');
    const secs = document.querySelectorAll('.cat-section');
    let hits = 0;

    cards.forEach((card) => {
      const match = !term || (card.dataset.search || '').includes(term);
      card.hidden = !match;
      if (match) hits++;
      const details = card.querySelector('details');
      if (details) {
        if (term && details.textContent.toLowerCase().includes(term)) details.open = true;
        else if (!term) details.open = false;
      }
    });

    secs.forEach((sec) => {
      sec.hidden = !sec.querySelector('.skill-card:not([hidden])');
    });

    if (!term) {
      note.hidden = true;
      note.innerHTML = '';
    } else {
      note.hidden = false;
      note.innerHTML = hits
        ? `<span>找到 <b>${hits}</b> 间匹配工坊</span><button type="button" class="reset-btn" id="clearSearchBtn">清空筛选</button>`
        : `<span>未找到与「${esc(input.value.trim())}」匹配的工坊，换个关键词试试</span><button type="button" class="reset-btn" id="clearSearchBtn">显示全部</button>`;
    }
  }

  function highlightHashTarget() {
    if (!location.hash || !location.hash.startsWith('#card-')) return;
    const target = document.querySelector(location.hash);
    if (!target) return;
    target.classList.remove('is-highlighted');
    void target.offsetWidth;
    target.classList.add('is-highlighted');
    setTimeout(() => target.classList.remove('is-highlighted'), 2600);
  }

  // Copy handler
  const copyTimers = new WeakMap();
  function showCopyFeedback(btn, ok) {
    const tip = btn.nextElementSibling;
    const orig = btn.dataset.label || '复制命令';
    clearTimeout(copyTimers.get(btn));
    btn.removeAttribute('data-copied');
    btn.removeAttribute('data-failed');
    btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    btn.textContent = ok ? '已复制' : '重试';
    if (tip) tip.textContent = ok ? (btn.dataset.tip || '已复制') : '复制失败，请手动选中命令';
    copyTimers.set(btn, setTimeout(() => {
      btn.removeAttribute('data-copied');
      btn.removeAttribute('data-failed');
      btn.textContent = orig;
      if (tip) tip.textContent = '';
    }, 2200));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = !!document.execCommand('copy'); } catch (_) { ok = false; }
    ta.remove();
    return ok;
  }

  document.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('.copy-btn[data-copy-target]');
    if (copyBtn) {
      const target = document.getElementById(copyBtn.dataset.copyTarget);
      const text = target ? target.textContent.trim() : '';
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => showCopyFeedback(copyBtn, true),
          () => showCopyFeedback(copyBtn, fallbackCopy(text))
        );
      } else {
        showCopyFeedback(copyBtn, fallbackCopy(text));
      }
      return;
    }

    if (e.target.closest('#clearSearchBtn') || e.target.closest('[data-clear-search]')) {
      const input = document.getElementById('searchInput');
      if (input.value) {
        input.value = '';
        applySearch();
      }
      const pill = e.target.closest('.cat-pill');
      if (pill) {
        document.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('is-active'));
        pill.classList.add('is-active');
      }
      return;
    }

    const depLink = e.target.closest('a[data-jump-card]');
    if (depLink) {
      const input = document.getElementById('searchInput');
      if (input.value) { input.value = ''; applySearch(); }
      const target = document.getElementById('card-' + depLink.dataset.jumpCard);
      if (target) {
        target.classList.remove('is-highlighted');
        void target.offsetWidth;
        target.classList.add('is-highlighted');
        setTimeout(() => target.classList.remove('is-highlighted'), 2600);
      }
    }
  });

  document.getElementById('searchInput').addEventListener('input', applySearch);
  document.getElementById('searchForm').addEventListener('submit', (e) => { e.preventDefault(); applySearch(); });
  document.getElementById('refreshProbeBtn').addEventListener('click', () => loadData(true));
  window.addEventListener('hashchange', highlightHashTarget);

  loadData(false);
  setInterval(() => loadData(false), POLL_MS);
})();
