/* 小野心 · Sunlit Studio 温暖版目录渲染、实时探针轮询、检索与一键复制引擎 */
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

  function setWarmGreeting() {
    const el = document.getElementById('warmGreeting');
    if (!el) return;
    const h = new Date().getHours();
    if (h >= 5 && h < 11) el.textContent = '早安 · 慢慢挑，不赶路';
    else if (h >= 11 && h < 14) el.textContent = '午间好 · 喝杯热茶慢慢看';
    else if (h >= 14 && h < 18) el.textContent = '午后好 · 慢慢挑';
    else if (h >= 18 && h < 23) el.textContent = '晚间好 · 慢享灵感时刻';
    else el.textContent = '夜深了 · 记得早点休息';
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
      try { loadedCatalog = await fetchJsonSafe('/config/catalog.json'); } catch (_) {}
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
                  data-label="${esc(btnLabel || '复制')}"
                  data-tip="${esc(doneTip || '已复制，粘给你的 AI Agent 即可')}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>${esc(btnLabel || '复制')}</span>
          </button>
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
      <div class="helper-left">
        <div class="helper-icon-tile" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4v2M4 18h16M6 18a6 6 0 0 1 12 0"/><circle cx="12" cy="9" r="1.2" fill="currentColor"/>
          </svg>
        </div>
        <div>
          <div class="helper-meta-row">
            <span class="badge-sage">${esc(h.badge)}</span>
            <span class="ver-pill">v${esc(ver)} · ${esc(rel)}</span>
          </div>
          <h2 id="helperTitle">${esc(h.name)}（${esc(h.package)}）</h2>
          <p class="helper-desc">${esc(h.what)}</p>
        </div>
      </div>
      <div class="helper-right">
        <div class="action-split">
          <span class="release-date">不知道先装哪一间？先找它聊聊</span>
          <a class="btn-primary" href="${esc(dl)}" download="${esc(h.package)}.zip">下载领路管家 ↓</a>
        </div>
        ${copyBlockHtml('cmd-help', cmd, '复制命令', '已复制，发给 Agent 即可自动安装')}
      </div>`;
  }

  function renderSkillCard(skill, chapterLabel, mMap, isDoctor) {
    const live = mMap[skill.id] || {};
    const state = live.state || skill.state || 'open';
    const ver = live.version || skill.version;
    const rel = live.releasedAt || skill.releasedAt;
    const dl = live.downloadUrl || null;
    const cmdPrefix = catalogData.brand.commandPrefix || '请安装以下技能：';

    const topRightBadge = state === 'builtin'
      ? '核心基座'
      : state === 'referral'
        ? '外站合作位'
        : `v${ver || '1.0'}`;

    const metaChips = [];
    if (skill.dep) {
      metaChips.push(`<a class="dep-chip" href="#card-${esc(skill.dep)}" data-jump-card="${esc(skill.dep)}">↳ ${esc(skill.depLabel)}</a>`);
    }
    if (skill.warn) {
      metaChips.push(`<span class="warn-chip">！${esc(skill.warn)}</span>`);
    }
    if (skill.packTag) {
      metaChips.push(`<span class="pack-pill">${esc(skill.packTag)}</span>`);
    }

    const builtinHtml = skill.builtinNote
      ? `<p class="builtin-note">${esc(skill.builtinNote)}</p>`
      : '';

    let footerHtml = '';
    if (state === 'builtin') {
      footerHtml = `
        <div class="card-footer">
          <div class="action-split">
            <span class="release-date">六维定位源头 · 离线源码已就绪</span>
            <a class="btn-primary is-sage" href="${esc(skill.actionHref || 'compass.html#dim-01')}">${esc(skill.actionLabel || '进入六维罗盘')} →</a>
          </div>
        </div>`;
    } else if (state === 'referral') {
      const ref = skill.referral || {};
      const steps = (ref.steps || []).map((st) => `<li>${esc(st)}</li>`).join('');
      footerHtml = `
        <div class="card-footer">
          <div class="referral-box">
            <div class="action-split">
              <span class="release-date">${esc(ref.badgeText || '可配置生态合作入口')}</span>
              <a class="btn-primary is-honey" href="${esc(ref.ctaHref || 'compass.html')}">${esc(ref.ctaText || '查看接入说明')} →</a>
            </div>
            ${steps ? `<ol class="referral-steps">${steps}</ol>` : ''}
          </div>
        </div>`;
    } else {
      const cmdId = `cmd-${skill.id}`;
      const cmdText = cmdPrefix + (dl || '');
      footerHtml = `
        <div class="card-footer">
          <div class="action-split">
            <span class="release-date">${esc(rel || '2026-12-18')} 更新</span>
            <a class="btn-primary ${isDoctor ? 'is-honey' : ''}" href="${esc(dl || '#')}" download="${esc(skill.package)}.zip">下载工坊 ↓</a>
          </div>
          ${copyBlockHtml(cmdId, cmdText)}
        </div>`;
    }

    const searchBlob = [
      skill.id, skill.name, skill.package, chapterLabel, skill.what, skill.scene, skill.prepare, skill.reminder, skill.depLabel, skill.warn
    ].filter(Boolean).join(' ').toLowerCase();

    return `
      <article class="skill-card" id="card-${esc(skill.id)}" data-id="${esc(skill.id)}"
               data-state="${esc(state)}" ${isDoctor ? 'data-role="doctor"' : ''}
               data-search="${esc(searchBlob)}">
        <div class="card-top-badges">
          <span class="chapter-chip">${esc(chapterLabel)}</span>
          <span class="ver-pill">${esc(topRightBadge)}</span>
        </div>

        <div class="card-title-row">
          <h3><span class="card-title-num">${esc(skill.id)}</span>${esc(skill.name)}</h3>
        </div>
        <p class="pkg-slug">${esc(skill.package)}</p>
        ${metaChips.length ? `<div class="meta-chips">${metaChips.join('')}</div>` : ''}

        <p class="card-what">${esc(skill.what)}</p>
        ${builtinHtml}

        <div class="scene-box">
          <div class="scene-label">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21c4.5-2.6 7-6.3 7-11a7 7 0 0 0-14 0c0 4.7 2.5 8.4 7 11z"/><path d="M12 10v6"/></svg>
            <span>适用场景</span>
          </div>
          <p class="scene-text">${esc(skill.scene)}</p>
        </div>

        <details>
          <summary>展开准备清单与边界提醒</summary>
          <div class="details-body">
            <p><b>你需要准备：</b>${esc(skill.prepare)}</p>
            <p><b>温柔提醒：</b>${esc(skill.reminder)}</p>
          </div>
        </details>

        ${footerHtml}
      </article>`;
  }

  function renderAll() {
    const b = catalogData.brand;
    const mMap = manifestByKey();

    const parts = (b.tagline || '').split('，');
    if (parts.length >= 2) {
      document.getElementById('heroTitle').innerHTML =
        `${esc(parts[0])}，<span class="accent-line">${esc(parts.slice(1).join('，'))}</span>`;
    }
    document.getElementById('heroLede').textContent = b.lede;

    renderHelper(mMap);

    const navHtml = [
      '<a class="cat-pill is-active" href="#workshops" data-clear-search>全部工坊</a>',
      ...catalogData.categories.map((c) => `<a class="cat-pill" href="#${esc(c.id)}" data-clear-search>${esc(c.numeral)}｜${esc(c.name)}</a>`),
      catalogData.doctors ? `<a class="cat-pill is-doctor" href="#${esc(catalogData.doctors.id)}" data-clear-search>${esc(catalogData.doctors.title)}</a>` : ''
    ].join('');
    document.getElementById('catNav').innerHTML = navHtml;

    const sections = catalogData.categories.map((cat) => {
      const chapShort = `${cat.numeral}｜${cat.name}`;
      return `
        <section class="cat-section" id="${esc(cat.id)}" aria-labelledby="${esc(cat.id)}-title">
          <div class="cat-head">
            <h2 id="${esc(cat.id)}-title">${esc(chapShort)}<small>${esc(cat.range)}</small></h2>
            <p>${esc(cat.desc)}</p>
          </div>
          ${cat.banner ? `<p class="pack-banner">${esc(cat.banner)}</p>` : ''}
          <div class="card-grid">
            ${cat.skills.map((s) => renderSkillCard(s, chapShort, mMap, false)).join('')}
          </div>
        </section>`;
    }).join('');

    const doc = catalogData.doctors;
    const docSection = doc ? `
      <section class="cat-section is-doctor" id="${esc(doc.id)}" aria-labelledby="${esc(doc.id)}-title">
        <div class="cat-head">
          <h2 id="${esc(doc.id)}-title">${esc(doc.title)}<small>${esc(doc.range)}</small></h2>
          <p>${esc(doc.desc)}</p>
        </div>
        ${doc.banner ? `<p class="pack-banner">${esc(doc.banner)}</p>` : ''}
        <div class="card-grid">
          ${doc.skills.map((s) => renderSkillCard(s, doc.title, mMap, true)).join('')}
        </div>
      </section>` : '';

    document.getElementById('catalogRoot').innerHTML = sections + docSection;

    const allMainCards = document.querySelectorAll('.cat-section:not(.is-doctor) .skill-card');
    let builtinCount = 0;
    let openCount = 0;
    allMainCards.forEach((c) => {
      if (c.dataset.state === 'builtin') builtinCount++;
      if (c.dataset.state === 'open') openCount++;
    });
    const pkgCount = manifestData?.counts?.packages ?? 38;
    document.getElementById('openStat').innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="#8C633B" stroke-width="1.8"><path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z"/></svg>
      已内置 <b>${builtinCount}</b> · 可下载 <b>${openCount}</b>（共 <b>${pkgCount}</b> 个唯一包）`;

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
      status.textContent = `权威探针实时同步中 · 数据更新于 ${updated} · 最近核对 ${nowHM()}${isManual ? '（已刷新）' : ''} · 停留时每 5 分钟静默同步`;
    } else {
      dot.classList.add('is-fallback');
      status.textContent = `当前为离线暖阳预览模式（快照 ${updated}）· 启动 runtime/scripts/serve.py 即可启用实时探针与本地 zip 下载`;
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
        ? `<span>为你找到 <b>${hits}</b> 间契合的灵感工坊</span><button type="button" class="reset-btn" id="clearSearchBtn">清空筛选</button>`
        : `<span>暂时没找到与「${esc(input.value.trim())}」匹配的工坊，换个场景词试试吧</span><button type="button" class="reset-btn" id="clearSearchBtn">查看全部</button>`;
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

  const copyTimers = new WeakMap();
  function showCopyFeedback(btn, ok) {
    const tip = btn.nextElementSibling;
    const labelSpan = btn.querySelector('span');
    const orig = btn.dataset.label || '复制';
    clearTimeout(copyTimers.get(btn));
    btn.removeAttribute('data-copied');
    btn.removeAttribute('data-failed');
    btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (labelSpan) labelSpan.textContent = ok ? '已复制' : '重试';
    if (tip) tip.textContent = ok ? (btn.dataset.tip || '已复制') : '复制失败，请手动选中命令';
    copyTimers.set(btn, setTimeout(() => {
      btn.removeAttribute('data-copied');
      btn.removeAttribute('data-failed');
      if (labelSpan) labelSpan.textContent = orig;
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
      if (input.value) { input.value = ''; applySearch(); }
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

  setWarmGreeting();
  loadData(false);
  setInterval(() => loadData(false), POLL_MS);
})();
