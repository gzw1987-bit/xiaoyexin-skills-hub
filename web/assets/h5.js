/* 小野心 H5 — 三大业务板块（人设内容 / 流量内容 / 带货内容）× 4 套行业标杆 UI 实时引擎 */
(function () {
  'use strict';

  const BASKET_KEY = 'xyx-journal-basket-v1';
  const THEME_KEY = 'xyx-h5-benchmark-theme-v2';
  const VALID_THEMES = ['gallery', 'apple', 'linear', 'editorial'];
  const THEME_COLORS = {
    gallery: '#F7F6F2',
    apple: '#F5F5F7',
    linear: '#FFFFFF',
    editorial: '#F3F2EE'
  };

  const DEFAULT_PILLARS = {
    pillars: [
      {
        id: 'persona', numeral: '一', name: '人设内容', shortName: '人设内容',
        goal: '立住你是谁，让读者记住并信任你',
        featuredId: '16', featuredReason: '先把配色、字体和封面调性定死，发任何内容都像同一个高级品牌。',
        groups: [
          { title: '定位与视觉调性', skillIds: ['01', 'D01', '16', '18'] },
          { title: '个人观点与深度专栏', skillIds: ['08', '06', '02', '03', '07', '14', '38'] },
          { title: '亲密播客与审美资产', skillIds: ['33', '32', '37', '20', '09'] }
        ]
      },
      {
        id: 'traffic', numeral: '二', name: '流量内容', shortName: '流量内容',
        goal: '抓准前 3 秒与高收藏形式，让同频的人刷到你',
        featuredId: '11', featuredReason: '把写好的文字直接拆成 6–9 张呼吸感小红书图文卡，收藏率最高。',
        groups: [
          { title: '爆款选题与前 3 秒钩子', skillIds: ['D02', '04', '05'] },
          { title: '高赞高收藏图文', skillIds: ['11', '12', '13'] },
          { title: '吸睛短视频与多平台切片', skillIds: ['25', '26', '21', '22', '24', '27'] },
          { title: '氛围配音与声音美化（装 1 次解锁全部）', skillIds: ['28', '29', '30', '31'] }
        ]
      },
      {
        id: 'commerce', numeral: '三', name: '带货内容', shortName: '带货内容',
        goal: '把流量体面转化成收入，交付扎实不踩违规线',
        featuredId: '41', featuredReason: '不靠逼单焦虑，用真实证据把产品或课程写成高转化成交长页。',
        groups: [
          { title: '种草脚本与商品视觉', skillIds: ['10', '17', '19', '40'] },
          { title: '成交页与发售物料', skillIds: ['41', '15', '23'] },
          { title: '高客单交付与私域承接', skillIds: ['34', '35', '36', '39', '42'] }
        ]
      }
    ],
    plainSummaries: {}
  };

  let catalogData = null;
  let manifestData = null;
  let workbuddyConfig = null;
  let pillarsData = null;
  let skillById = {};

  let currentTheme = resolveInitialTheme();
  let activePillarId = 'persona';
  let searchQuery = '';
  let expandedFoldId = null; // 小宇宙折页模式下的原地展开项
  let basketIds = loadBasket();

  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function resolveInitialTheme() {
    const params = new URLSearchParams(location.search);
    const fromUrl = params.get('theme');
    if (fromUrl && VALID_THEMES.includes(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved && VALID_THEMES.includes(saved)) return saved;
    } catch (_) {}
    return 'gallery';
  }

  function applyTheme(theme) {
    if (!VALID_THEMES.includes(theme)) return;
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('h5ThemeColorMeta');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme] || '#F7F6F2');
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.setTheme === theme);
    });

    if (catalogData) renderAll();
  }

  function loadBasket() {
    try {
      const raw = localStorage.getItem(BASKET_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return ['16', '11'];
  }

  function saveBasket() {
    try { localStorage.setItem(BASKET_KEY, JSON.stringify(basketIds)); } catch (_) {}
    const countEl = document.getElementById('basketCount');
    if (countEl) countEl.textContent = String(basketIds.length);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('appToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2000);
  }

  async function copyClipboard(text) {
    if (!text) return false;
    const syncCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        const ok = !!document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (_) {
        return false;
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        const ok = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true).catch(() => false),
          new Promise((res) => setTimeout(() => res(false), 320))
        ]);
        if (ok) return true;
      } catch (_) {}
    }
    return syncCopy();
  }

  function plainSummaryOf(skill) {
    const map = pillarsData?.plainSummaries || {};
    if (map[skill.id]) return map[skill.id];
    return String(skill.what || '').split(/[，。；：]/)[0].slice(0, 20);
  }

  function indexSkills() {
    skillById = {};
    const mMap = {};
    for (const s of (manifestData?.skills || [])) {
      mMap[s.id || (s.role === 'helper' ? 'help' : s.package)] = s;
    }

    if (catalogData.helper) {
      const live = mMap.help || {};
      skillById.help = {
        ...catalogData.helper,
        id: 'help',
        _state: 'open',
        _version: live.version || catalogData.helper.version || '1.0',
        _downloadUrl: live.downloadUrl || null
      };
    }

    for (const cat of (catalogData.categories || [])) {
      for (const s of (cat.skills || [])) {
        const live = mMap[s.id] || {};
        skillById[s.id] = {
          ...s,
          _state: live.state || s.state || 'open',
          _version: live.version || s.version || '1.0',
          _downloadUrl: live.downloadUrl || null
        };
      }
    }

    for (const s of (catalogData.doctors?.skills || [])) {
      const live = mMap[s.id] || {};
      skillById[s.id] = {
        ...s,
        _state: live.state || s.state || 'open',
        _version: live.version || s.version || '1.0',
        _downloadUrl: live.downloadUrl || null
      };
    }

    basketIds = basketIds.filter((id) => Boolean(skillById[id]));
  }

  function buildBatchCommand(ids) {
    const seen = new Map();
    const rows = [];
    for (const id of ids) {
      const s = skillById[id];
      if (!s || !s._downloadUrl) continue;
      const label = id === 'help' ? '领路管家' : `${s.id} ${s.name}`;
      if (seen.has(s.package)) {
        seen.get(s.package).names.push(label);
        continue;
      }
      const item = { pkg: s.package, url: s._downloadUrl, names: [label] };
      seen.set(s.package, item);
      rows.push(item);
    }
    if (!rows.length) return { text: '', uniqueCount: 0, mergedCount: 0 };
    const validSelected = ids.filter((id) => skillById[id]?._downloadUrl).length;
    if (rows.length === 1) {
      return {
        text: `${catalogData?.brand?.commandPrefix || '请安装以下技能：'}${rows[0].url}`,
        uniqueCount: 1,
        mergedCount: Math.max(0, validSelected - 1)
      };
    }
    const list = rows.map((r, i) => `${i + 1}. ${r.names.join(' / ')} (${r.pkg})：${r.url}`).join('\n');
    return {
      text: `请按顺序帮我安装以下小野心创作工坊：\n${list}`,
      uniqueCount: rows.length,
      mergedCount: Math.max(0, validSelected - rows.length)
    };
  }

  function actionVerb() {
    if (currentTheme === 'apple') return '获取';
    if (currentTheme === 'linear') return '复制';
    return '使用';
  }

  function countPillarSkills(pillar) {
    return (pillar.groups || []).reduce((sum, g) => sum + (g.skillIds?.length || 0), 0);
  }

  function renderPillarNav() {
    const pillars = pillarsData?.pillars || DEFAULT_PILLARS.pillars;
    const html = pillars.map((p, idx) => {
      const isActive = !searchQuery && p.id === activePillarId;
      const cnt = countPillarSkills(p);
      let labelHtml = '';
      if (currentTheme === 'gallery') {
        labelHtml = `<span class="tab-numeral">${esc(p.numeral)} · </span>${esc(p.name)}`;
      } else if (currentTheme === 'apple') {
        labelHtml = `${esc(p.name)}`;
      } else if (currentTheme === 'linear') {
        labelHtml = `<span class="tab-numeral">0${idx + 1}</span><span>${esc(p.name)}</span><span class="tab-count">${cnt}</span>`;
      } else {
        labelHtml = `${esc(p.numeral)} ${esc(p.name)}`;
      }
      return `<button type="button" role="tab" aria-selected="${isActive}" class="pillar-tab ${isActive ? 'is-active' : ''}" data-pillar="${esc(p.id)}">${labelHtml}</button>`;
    }).join('');
    document.getElementById('pillarNav').innerHTML = html;
  }

  function renderSkillItem(s) {
    const isOpen = s._state === 'open' || s.id === 'help';
    const inBasket = basketIds.includes(s.id);
    const plain = plainSummaryOf(s);
    const numLabel = s.id === 'help' ? '管家' : s.id;

    let subtleTag = '';
    if (s._state === 'builtin') subtleTag = '<span class="skill-tag-subtle">基座</span>';
    else if (s._state === 'referral') subtleTag = '<span class="skill-tag-subtle">生态</span>';
    else if (s.package === 'xyx-audio-studio') subtleTag = '<span class="skill-tag-subtle">声音整包</span>';

    const btnHtml = isOpen && s._downloadUrl
      ? `<button type="button" class="row-action-btn ${inBasket ? 'is-selected' : ''}" data-use-skill="${esc(s.id)}">${inBasket ? '已选' : esc(actionVerb())}</button>`
      : `<a class="row-action-btn" style="text-decoration:none" href="${esc(s.actionHref || s.referral?.ctaHref || 'compass.html')}">查看</a>`;

    const isFoldOpen = currentTheme === 'editorial' && expandedFoldId === s.id;
    const foldHtml = isFoldOpen
      ? `
        <div class="inline-fold">
          <p>${esc(s.what)}</p>
          <p style="color:var(--ink-3);font-size:12.2px;margin-bottom:0">场景：${esc(s.scene)}</p>
          ${isOpen && s._downloadUrl ? `
            <div class="inline-fold-actions">
              <button type="button" class="fold-primary-btn" data-use-skill="${esc(s.id)}">复制口令 · 去 WorkBuddy</button>
              <button type="button" class="fold-secondary-btn" data-toggle-basket="${esc(s.id)}">${inBasket ? '移出清单' : '+ 加入清单'}</button>
            </div>` : ''}
        </div>`
      : '';

    return `
      <div class="skill-item" id="row-${esc(s.id)}">
        <div class="skill-row" data-row-tap="${esc(s.id)}">
          <span class="skill-num">${esc(numLabel)}</span>
          <div class="skill-text">
            <div class="skill-name-line">
              <h3 class="skill-name">${esc(s.name)}</h3>
              ${subtleTag}
            </div>
            <p class="skill-plain">${esc(plain)}</p>
          </div>
          ${btnHtml}
        </div>
        ${foldHtml}
      </div>`;
  }

  function renderMain() {
    const main = document.getElementById('appMain');
    const q = searchQuery.trim().toLowerCase();

    if (q) {
      const hits = Object.values(skillById).filter((s) =>
        [s.id, s.name, plainSummaryOf(s), s.what, s.scene, s.package].filter(Boolean).join(' ').toLowerCase().includes(q)
      );
      main.innerHTML = `
        <div class="pillar-lead">
          <p class="pillar-goal">搜索「${esc(searchQuery.trim())}」· 找到 ${hits.length} 间工坊</p>
        </div>
        <section class="skill-group">
          <div class="group-list">
            ${hits.length ? hits.map(renderSkillItem).join('') : '<div style="padding:28px 20px;color:var(--ink-3);font-size:13.5px">未找到匹配项，试试搜「小红书」「播客」「海报」「种草」或编号。</div>'}
          </div>
        </section>`;
      return;
    }

    const pillars = pillarsData?.pillars || DEFAULT_PILLARS.pillars;
    const pillar = pillars.find((p) => p.id === activePillarId) || pillars[0];
    const totalInPillar = countPillarSkills(pillar);
    const featured = skillById[pillar.featuredId];

    const featuredHtml = featured && featured._downloadUrl
      ? `
        <section class="featured-strip">
          <div class="featured-copy" data-row-tap="${esc(featured.id)}" style="cursor:pointer">
            <span class="featured-tag">本板块首选 · ${esc(featured.id)}</span>
            <h2 class="featured-title">${esc(featured.name)}</h2>
            <p class="featured-desc">${esc(pillar.featuredReason)}</p>
          </div>
          <button type="button" class="row-action-btn is-selected" data-use-skill="${esc(featured.id)}">${esc(actionVerb())}</button>
        </section>`
      : '';

    const groupsHtml = (pillar.groups || []).map((g) => {
      const items = (g.skillIds || []).map((id) => skillById[id]).filter(Boolean);
      if (!items.length) return '';
      return `
        <section class="skill-group">
          <h2 class="group-heading">${esc(g.title)}</h2>
          <div class="group-list">
            ${items.map(renderSkillItem).join('')}
          </div>
        </section>`;
    }).join('');

    main.innerHTML = `
      <div class="pillar-lead">
        <p class="pillar-goal">${esc(pillar.goal)}</p>
        <p class="pillar-subnote">${esc(pillar.numeral)}、${esc(pillar.name)} · 共 ${totalInPillar} 间工坊</p>
      </div>
      ${featuredHtml}
      ${groupsHtml}`;
  }

  function renderAll() {
    renderPillarNav();
    renderMain();
    saveBasket();
  }

  function closeSheets() {
    document.getElementById('sheetBackdrop').hidden = true;
    document.getElementById('detailSheet').hidden = true;
    document.getElementById('basketSheet').hidden = true;
    document.getElementById('wbSheet').hidden = true;
  }

  function openDetailSheet(id) {
    const s = skillById[id];
    if (!s) return;
    closeSheets();

    const isOpen = s._state === 'open' || s.id === 'help';
    const inBasket = basketIds.includes(s.id);
    document.getElementById('detailNum').textContent = s.id === 'help' ? '管家' : s.id;
    document.getElementById('detailTitle').textContent = s.name;

    const actionBlock = isOpen && s._downloadUrl
      ? `
        <div class="detail-actions">
          <button type="button" class="sheet-primary-btn" data-use-skill="${esc(s.id)}">复制口令 · 打开 WorkBuddy 小程序码</button>
          <button type="button" class="sheet-secondary-btn" data-toggle-basket="${esc(s.id)}">${inBasket ? '已加入打包清单（点击移出）' : '加入打包清单，稍后一起装'}</button>
        </div>`
      : `
        <div class="detail-actions">
          <a class="sheet-primary-btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(s.actionHref || s.referral?.ctaHref || 'compass.html')}">查看详细说明</a>
        </div>`;

    document.getElementById('detailBody').innerHTML = `
      <p class="detail-lead">${esc(s.what)}</p>
      <div class="detail-block">
        <span class="detail-label">典型使用场景</span>
        <p class="detail-text">${esc(s.scene)}</p>
      </div>
      <div class="detail-block">
        <span class="detail-label">你需要准备什么</span>
        <p class="detail-text">${esc(s.prepare)}</p>
      </div>
      ${actionBlock}`;

    document.getElementById('sheetBackdrop').hidden = false;
    document.getElementById('detailSheet').hidden = false;
  }

  function openBasketSheet() {
    closeSheets();
    const listEl = document.getElementById('basketList');
    const dedupeEl = document.getElementById('dedupeTip');
    const sumEl = document.getElementById('basketSummary');
    const goBtn = document.getElementById('basketConfirmGoBtn');

    if (!basketIds.length) {
      listEl.innerHTML = '<p class="detail-text" style="text-align:center;padding:24px 0">清单还是空的。点任意工坊可查看详情并加入清单，或直接点右侧按钮单装。</p>';
      dedupeEl.hidden = true;
      sumEl.textContent = '已选 0 间';
      goBtn.disabled = true;
    } else {
      listEl.innerHTML = basketIds.map((id) => {
        const s = skillById[id];
        if (!s) return '';
        return `
          <div class="basket-item">
            <div>
              <strong>${esc(id === 'help' ? s.name : `${s.id} ${s.name}`)}</strong>
              <small>${esc(plainSummaryOf(s))}</small>
            </div>
            <button type="button" class="basket-remove" data-rm-basket="${esc(id)}">移除</button>
          </div>`;
      }).join('');
      const batch = buildBatchCommand(basketIds);
      sumEl.textContent = `已选 ${basketIds.length} 间 · 实际 ${batch.uniqueCount} 个安装包`;
      if (batch.mergedCount > 0) {
        dedupeEl.hidden = false;
        dedupeEl.textContent = `已自动合并 ${batch.mergedCount} 项共用声音整包的工坊。`;
      } else {
        dedupeEl.hidden = true;
      }
      goBtn.disabled = batch.uniqueCount === 0;
    }

    document.getElementById('sheetBackdrop').hidden = false;
    document.getElementById('basketSheet').hidden = false;
  }

  function openWorkBuddySheet(ids) {
    const validIds = (ids || []).filter((id) => skillById[id]?._downloadUrl);
    const targetIds = validIds.length ? validIds : ['help'];
    const batch = buildBatchCommand(targetIds);
    if (!batch.text) {
      showToast('请先选择至少 1 间可安装工坊');
      return;
    }

    // 单击使用时顺手把该工坊记入清单，方便用户感知状态
    if (targetIds.length === 1 && targetIds[0] !== 'help' && !basketIds.includes(targetIds[0])) {
      basketIds.push(targetIds[0]);
      saveBasket();
      renderMain();
    }

    closeSheets();

    const wb = workbuddyConfig || {
      appName: 'WorkBuddy',
      miniProgramQrImage: 'assets/workbuddy-qr.png'
    };
    const qrSrc = wb.miniProgramQrImage || 'assets/workbuddy-qr.png';

    const title = targetIds.length === 1 && skillById[targetIds[0]]
      ? `安装「${skillById[targetIds[0]].name}」`
      : `一次安装 ${batch.uniqueCount} 个工坊`;
    document.getElementById('wbSheetTitle').textContent = title;

    document.getElementById('wbSheetBody').innerHTML = `
      <div class="wb-copy-banner" id="wbCopyBanner">正在复制安装口令…</div>
      <div class="wb-qr-stage">
        <img src="${esc(qrSrc)}" alt="WorkBuddy 微信小程序码">
        <span class="wb-qr-caption">${isWeChat ? '第 1 步：长按上方小程序码进入 WorkBuddy' : '第 1 步：微信扫码打开 WorkBuddy 小程序'}</span>
        <span class="wb-qr-sub">第 2 步：在 WorkBuddy 对话框长按粘贴并发送，自动装好</span>
      </div>
      <div class="wb-cmd-box" id="wbCmdBox">${esc(batch.text)}</div>
      <button type="button" class="sheet-secondary-btn" id="wbRecopyBtn">重新复制安装口令</button>`;

    // 0ms 同步弹出抽屉，绝不被微信剪贴板挂起卡住
    document.getElementById('sheetBackdrop').hidden = false;
    document.getElementById('wbSheet').hidden = false;

    copyClipboard(batch.text).then((ok) => {
      const banner = document.getElementById('wbCopyBanner');
      if (banner) {
        banner.textContent = ok
          ? '✓ 安装口令已自动复制到手机剪贴板'
          : '请点下方「重新复制安装口令」，再长按小程序码';
      }
    });
  }

  async function init() {
    applyTheme(currentTheme);
    const fb = window.__XYX_FALLBACK__ || {};
    catalogData = fb.catalog || null;
    manifestData = fb.manifest || null;
    workbuddyConfig = fb.workbuddy || null;
    pillarsData = fb.pillars?.pillars ? fb.pillars : DEFAULT_PILLARS;

    let live = false;
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      await Promise.all([
        fetch('/config/catalog.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) catalogData = d; }).catch(() => {}),
        fetch('/config/workbuddy.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) workbuddyConfig = d; }).catch(() => {}),
        fetch('/config/pillars.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d?.pillars) pillarsData = d; }).catch(() => {}),
        fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) { manifestData = d; live = true; } }).catch(() => {})
      ]);
    }

    if (!catalogData) return;
    indexSkills();
    renderAll();

    const probeEl = document.getElementById('probeNote');
    if (probeEl) {
      probeEl.textContent = live ? '42 间工坊已同步最新探针' : '42 间工坊离线就绪';
    }
  }

  // 全局事件代理
  document.addEventListener('click', (e) => {
    const themeBtn = e.target.closest('[data-set-theme]');
    if (themeBtn) {
      applyTheme(themeBtn.dataset.setTheme);
      return;
    }

    const pillarBtn = e.target.closest('[data-pillar]');
    if (pillarBtn) {
      searchQuery = '';
      const input = document.getElementById('searchInput');
      if (input) input.value = '';
      document.getElementById('searchClearBtn').hidden = true;
      activePillarId = pillarBtn.dataset.pillar;
      expandedFoldId = null;
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const useBtn = e.target.closest('[data-use-skill]');
    if (useBtn) {
      e.stopPropagation();
      openWorkBuddySheet([useBtn.dataset.useSkill]);
      return;
    }

    const togBtn = e.target.closest('[data-toggle-basket]');
    if (togBtn) {
      e.stopPropagation();
      const id = togBtn.dataset.toggleBasket;
      const idx = basketIds.indexOf(id);
      if (idx >= 0) {
        basketIds.splice(idx, 1);
        showToast('已移出清单');
      } else {
        basketIds.push(id);
        showToast('已加入打包清单');
      }
      saveBasket();
      renderMain();
      if (!document.getElementById('detailSheet').hidden) openDetailSheet(id);
      return;
    }

    const rowTap = e.target.closest('[data-row-tap]');
    if (rowTap) {
      const id = rowTap.dataset.rowTap;
      if (currentTheme === 'editorial') {
        expandedFoldId = expandedFoldId === id ? null : id;
        renderMain();
      } else {
        openDetailSheet(id);
      }
      return;
    }

    const rmBtn = e.target.closest('[data-rm-basket]');
    if (rmBtn) {
      basketIds = basketIds.filter((x) => x !== rmBtn.dataset.rmBasket);
      saveBasket();
      openBasketSheet();
      renderMain();
      return;
    }

    if (e.target.closest('[data-close-sheet]') || e.target.id === 'sheetBackdrop') {
      closeSheets();
      return;
    }

    if (e.target.id === 'wbRecopyBtn') {
      const txt = document.getElementById('wbCmdBox')?.textContent || '';
      copyClipboard(txt).then((ok) => showToast(ok ? '已重新复制口令' : '请长按上方口令框手动复制'));
    }
  });

  document.getElementById('searchToggleBtn').addEventListener('click', () => {
    const panel = document.getElementById('searchPanel');
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    document.getElementById('searchToggleBtn').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) document.getElementById('searchInput').focus();
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    document.getElementById('searchClearBtn').hidden = !searchQuery.trim();
    renderAll();
  });

  document.getElementById('searchClearBtn').addEventListener('click', () => {
    searchQuery = '';
    document.getElementById('searchInput').value = '';
    document.getElementById('searchClearBtn').hidden = true;
    renderAll();
  });

  document.getElementById('openQrDirectBtn').addEventListener('click', () => {
    const valid = basketIds.filter((id) => skillById[id]?._downloadUrl);
    openWorkBuddySheet(valid.length ? valid : ['help']);
  });

  document.getElementById('openBasketBtn').addEventListener('click', openBasketSheet);
  document.getElementById('goWorkBuddyBatchBtn').addEventListener('click', () => {
    const valid = basketIds.filter((id) => skillById[id]?._downloadUrl);
    openWorkBuddySheet(valid.length ? valid : ['16']);
  });
  document.getElementById('basketConfirmGoBtn').addEventListener('click', () => {
    openWorkBuddySheet(basketIds);
  });
  document.getElementById('clearBasketBtn').addEventListener('click', () => {
    basketIds = [];
    saveBasket();
    openBasketSheet();
    renderMain();
    showToast('已清空清单');
  });

  init();
})();
