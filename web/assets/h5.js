/* 小野心 · 创作桌搭 Mobile H5 引擎（自动复制口令 + WorkBuddy 小程序引导 + 灵感篮自动去重） */
(function () {
  'use strict';

  const BASKET_KEY = 'xyx-journal-basket-v1';

  const MOODS = [
    { id: 'mood-direction', title: '有点迷茫，想先定方向', sub: '理清定位与变现路径', duration: '约 25 分钟', steps: ['01', 'D01', '04'] },
    { id: 'mood-writing', title: '有想法，想写成好文章', sub: '书摘成文再洗去班味', duration: '约 20 分钟', steps: ['02', '08', '06'] },
    { id: 'mood-visual', title: '想让主页变好看有质感', sub: '锁死审美配色与图文', duration: '约 20 分钟', steps: ['16', '11', '15'] },
    { id: 'mood-monetize', title: '准备体面变现与轻咨询', sub: '切口体检到合规成交', duration: '约 30 分钟', steps: ['D02', '41', '39'] }
  ];

  const STICKY_TIPS = {
    'cat-1': '先在 01 号理顺你的《XYX_Profile.md》个人档案，下游 10 间工坊都会自动读懂你的分寸与声线。',
    'cat-2': '08 号深度长文主编是全站内容中枢，先铺好骨架，再交给 06 号文字去班味。',
    'cat-3': '先装 16 号品牌审美管家锁定配色与字体，11 号图文坊和 15 号海报馆会自动跟着走。',
    'cat-4': '录口播卡壳直接进 25 号精剪台；长访谈交给 26 号一键切 9:16 高光竖屏。',
    'cat-5': '28–33 六间声音工坊共用同一个整包（xyx-audio-studio），安装一次即全部解锁！',
    'cat-6': '36 号互动体验工坊建议先由 35 号讲义坊或 38 号公众号备好内容底稿再使用。',
    'cat-7': '41 号用证据编号写清交付边界 → 39 号合规预审 → 42 号变成有边界的私域助教。',
    'cat-doctors': '先在 D01 产出「5 行定位交接底卡」，再贴给 D02 体检单篇稿件与前 3 秒钩子。'
  };

  let catalogData = null;
  let manifestData = null;
  let workbuddyConfig = null;
  let skillById = {};
  let chapterBySkillId = {};

  let activeTab = 'cover';
  let activeMoodId = 'mood-visual';
  let activeStepId = '16';
  let searchQuery = '';
  let basketIds = loadBasket();

  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function loadBasket() {
    try {
      const raw = localStorage.getItem(BASKET_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return ['help', '16', '11'];
  }

  function saveBasket() {
    try { localStorage.setItem(BASKET_KEY, JSON.stringify(basketIds)); } catch (_) {}
    document.getElementById('h5BasketCount').textContent = String(basketIds.length);
  }

  function setGreeting() {
    const h = new Date().getHours();
    const txt = h < 11 ? '早安 · 慢慢挑' : h < 14 ? '午间好 · 慢慢看' : h < 18 ? '午后好 · 慢慢挑' : h < 23 ? '晚间好 · 慢享灵感' : '夜深了 · 早点休息';
    const el = document.getElementById('h5Greeting');
    if (el) el.textContent = txt;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('h5Toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2200);
  }

  async function copyClipboard(text) {
    if (!text) return false;
    // 在微信内置 WebView / iOS Safari 中，同步 execCommand 往往比异步 clipboard API 更稳且不会挂起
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
        const result = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true).catch(() => false),
          new Promise((resolve) => setTimeout(() => resolve(false), 350))
        ]);
        if (result) return true;
      } catch (_) {}
    }
    return syncCopy();
  }

  function indexSkills() {
    skillById = {};
    chapterBySkillId = {};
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
        _downloadUrl: live.downloadUrl || null,
        _catName: '总入口管家'
      };
      chapterBySkillId.help = 'cover';
    }
    for (const cat of (catalogData.categories || [])) {
      for (const s of (cat.skills || [])) {
        const live = mMap[s.id] || {};
        skillById[s.id] = {
          ...s,
          _state: live.state || s.state || 'open',
          _version: live.version || s.version,
          _downloadUrl: live.downloadUrl || null,
          _catName: `${cat.numeral}｜${cat.name}`
        };
        chapterBySkillId[s.id] = cat.id;
      }
    }
    if (catalogData.doctors) {
      for (const s of (catalogData.doctors.skills || [])) {
        const live = mMap[s.id] || {};
        skillById[s.id] = {
          ...s,
          _state: live.state || s.state || 'open',
          _version: live.version || s.version,
          _downloadUrl: live.downloadUrl || null,
          _catName: catalogData.doctors.title
        };
        chapterBySkillId[s.id] = catalogData.doctors.id;
      }
    }
    basketIds = basketIds.filter((id) => Boolean(skillById[id]));
  }

  function buildBatchCommand(ids) {
    const seen = new Map();
    const lines = [];
    for (const id of ids) {
      const s = skillById[id];
      if (!s || !s._downloadUrl) continue;
      const label = id === 'help' ? '领路管家' : `${s.id} ${s.name}`;
      if (seen.has(s.package)) {
        seen.get(s.package).names.push(label);
        continue;
      }
      const row = { pkg: s.package, url: s._downloadUrl, names: [label] };
      seen.set(s.package, row);
      lines.push(row);
    }
    if (!lines.length) return { text: '', uniqueCount: 0, mergedCount: 0 };
    if (lines.length === 1) {
      return {
        text: `${catalogData.brand.commandPrefix || '请安装以下技能：'}${lines[0].url}`,
        uniqueCount: 1,
        mergedCount: Math.max(0, ids.filter((id) => skillById[id]?._downloadUrl).length - 1)
      };
    }
    const body = lines.map((it, i) => `${i + 1}. ${it.names.join(' / ')} (${it.pkg})：${it.url}`).join('\n');
    return {
      text: `请按顺序帮我安装以下小野心灵感工坊技能包：\n${body}`,
      uniqueCount: lines.length,
      mergedCount: Math.max(0, ids.filter((id) => skillById[id]?._downloadUrl).length - lines.length)
    };
  }

  function renderTabs() {
    const shortNames = {
      'cat-1': '01 定位', 'cat-2': '02 写作', 'cat-3': '03 视觉', 'cat-4': '04 影像',
      'cat-5': '05 声音', 'cat-6': '06 沙龙', 'cat-7': '07 变现'
    };
    const items = [
      `<button type="button" class="h5-tab ${activeTab === 'cover' && !searchQuery ? 'is-active' : ''}" data-tab="cover">☀ 心境速选</button>`,
      ...(catalogData.categories || []).map((c) => `<button type="button" class="h5-tab ${activeTab === c.id && !searchQuery ? 'is-active' : ''}" data-tab="${esc(c.id)}">${esc(shortNames[c.id] || c.name)}</button>`),
      `<button type="button" class="h5-tab is-doctor ${activeTab === 'cat-doctors' && !searchQuery ? 'is-active' : ''}" data-tab="cat-doctors">✦ 诊断室</button>`
    ];
    document.getElementById('h5Tabs').innerHTML = items.join('');
  }

  function renderCard(s) {
    const isOpen = s._state === 'open' || s.id === 'help';
    const inBasket = basketIds.includes(s.id);
    const verCls = s._state === 'builtin' ? 'is-sage' : s._state === 'referral' ? 'is-gold' : '';
    const verTxt = s._state === 'builtin' ? '核心基座' : s._state === 'referral' ? '外站合作' : `v${s._version || '1.0'}`;

    const actions = isOpen && s._downloadUrl
      ? `
        <div class="h5-card-actions">
          <button type="button" class="h5-wb-cta" data-use-wb="${esc(s.id)}">去 WorkBuddy 安装使用 ↗</button>
          <a class="h5-dl-secondary" href="${esc(s._downloadUrl)}" download="${esc(s.package)}.zip">下载 zip</a>
        </div>`
      : `
        <div class="h5-card-actions">
          <a class="h5-wb-cta" style="text-align:center;text-decoration:none;background:var(--xyx-sage)" href="${esc(s.actionHref || 'compass.html')}">${s._state === 'builtin' ? '去六维跃迁罗盘 →' : '查看生态接入说明 →'}</a>
        </div>`;

    return `
      <article class="h5-card" id="h5-card-${esc(s.id)}">
        <div class="h5-card-top">
          <div class="h5-card-title">
            <h3>${s.id === 'help' ? '' : `<span style="color:var(--xyx-primary);margin-right:4px">${esc(s.id)}</span>`}${esc(s.name)}</h3>
            <span class="h5-ver ${verCls}">${esc(verTxt)}</span>
          </div>
          ${isOpen ? `<button type="button" class="h5-add-btn ${inBasket ? 'is-in' : ''}" data-toggle-basket="${esc(s.id)}">${inBasket ? '✓ 已在篮中' : '+ 收入篮'}</button>` : ''}
        </div>
        ${s.dep ? `<button type="button" class="h5-dep-pill" data-jump-skill="${esc(s.dep)}">↳ ${esc(s.depLabel)}</button>` : ''}
        ${s.warn ? `<span class="h5-warn-pill">！${esc(s.warn)}</span>` : ''}
        <p class="h5-desc">${esc(s.what)}</p>
        <div class="h5-scene"><b>适用场景</b>${esc(s.scene)}</div>
        <details>
          <summary>准备什么 · 温柔提醒 ▾</summary>
          <p><b>准备：</b>${esc(s.prepare)}</p>
          <p><b>提醒：</b>${esc(s.reminder)}</p>
        </details>
        ${actions}
      </article>`;
  }

  function renderMain() {
    renderTabs();
    const main = document.getElementById('h5Main');

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hits = Object.values(skillById).filter((s) =>
        [s.id, s.name, s.package, s._catName, s.what, s.scene].filter(Boolean).join(' ').toLowerCase().includes(q)
      );
      main.innerHTML = `
        <div class="h5-sec-head">
          <h2>找到 ${hits.length} 间匹配工坊</h2>
          <button type="button" class="text-btn" id="h5ResetSearch">返回翻页</button>
        </div>
        ${hits.length ? hits.map(renderCard).join('') : '<div class="h5-hero-card"><p class="h5-desc">没找到匹配工坊，试试搜「小红书」「播客」「海报」或「诊断」。</p></div>'}`;
      return;
    }

    if (activeTab === 'cover') {
      const mood = MOODS.find((m) => m.id === activeMoodId) || MOODS[2];
      if (!mood.steps.includes(activeStepId)) activeStepId = mood.steps[0];
      const spot = skillById[activeStepId] || skillById['16'];
      const helper = skillById.help;

      const wb = workbuddyConfig || {};
      const qrSpotId = spot && spot._downloadUrl ? spot.id : 'help';
      const inlineQrHtml = wb.miniProgramQrImage
        ? `
          <section class="h5-inline-qr-card" id="h5InlineQrCard">
            <div class="h5-inline-qr-head">
              <span class="h5-eyebrow" style="margin:0">微信直达 · WorkBuddy 小程序</span>
              <span class="h5-inline-qr-tag">${isWeChat ? '长按识别进入' : '微信扫码进入'}</span>
            </div>
            <div class="h5-inline-qr-body">
              <img src="${esc(wb.miniProgramQrImage)}" alt="WorkBuddy 微信小程序码" width="144" height="144">
              <div class="h5-inline-qr-copy">
                <strong>先挑工坊复制口令，再长按进 WorkBuddy</strong>
                <p>点任意工坊的「去 WorkBuddy 安装使用」会自动复制安装口令；进小程序粘贴发送即可装好。</p>
                <button type="button" class="h5-wb-cta" style="padding:8px 12px;font-size:12.5px" data-use-wb="${esc(qrSpotId)}">复制当前工坊口令并看大图 ↗</button>
              </div>
            </div>
          </section>`
        : '';

      main.innerHTML = `
        <section class="h5-hero-card">
          <div class="h5-hero-top">
            <span class="h5-eyebrow" style="margin:0">小野心 · 手机灵感客厅</span>
            <button type="button" class="h5-qr-pill" data-open-qr-only>WorkBuddy 小程序码 ↗</button>
          </div>
          <h1>今天想做好哪件小事？</h1>
          <p class="h5-hero-sub">选一个此刻心境，点「去 WorkBuddy 安装使用」即自动复制口令，进小程序粘贴即装。</p>
          <div class="h5-mood-grid">
            ${MOODS.map((m) => `
              <button type="button" class="h5-mood-chip ${m.id === mood.id ? 'is-active' : ''}" data-mood="${esc(m.id)}">
                <strong>${esc(m.title)}</strong>
                <small>${esc(m.sub)}</small>
              </button>`).join('')}
          </div>
        </section>

        <section class="h5-recipe-card">
          <div class="h5-sec-head">
            <h2>今日 3 步轻链路 · ${esc(mood.duration)}</h2>
            <button type="button" class="h5-add-btn" data-add-many="${esc(mood.steps.join(','))}">+ 全收入篮</button>
          </div>
          <div class="h5-step-row">
            ${mood.steps.map((sid, i) => {
              const s = skillById[sid];
              return s ? `
                <button type="button" class="h5-step-pill ${sid === activeStepId ? 'is-active' : ''}" data-step="${esc(sid)}">
                  <small>第 ${i + 1} 步 · ${esc(s.id)}</small>
                  <strong>${esc(s.name)}</strong>
                </button>` : '';
            }).join('')}
          </div>
          ${renderCard(spot)}
        </section>

        ${inlineQrHtml}

        ${helper ? `
          <section class="h5-sticky">
            <div class="h5-sticky-title">✦ 新手便签 · 先装「${esc(helper.name)}」v${esc(helper._version)}</div>
            <p>拿不准选哪间、或想检查已装工坊是不是最新版，直接把领路管家发给 WorkBuddy 就够啦。</p>
            <div class="h5-sticky-foot">
              <button type="button" class="h5-wb-cta" style="padding:8px 14px;font-size:12.5px" data-use-wb="help">去 WorkBuddy 安装管家 ↗</button>
              <button type="button" class="h5-add-btn ${basketIds.includes('help') ? 'is-in' : ''}" data-toggle-basket="help">${basketIds.includes('help') ? '✓ 已在篮中' : '+ 收入篮'}</button>
            </div>
          </section>` : ''}`;
      return;
    }

    const isDoc = activeTab === 'cat-doctors';
    const grp = isDoc ? catalogData.doctors : (catalogData.categories || []).find((c) => c.id === activeTab);
    if (!grp) return;
    const skills = (grp.skills || []).map((s) => skillById[s.id]).filter(Boolean);
    const openIds = skills.filter((s) => s._state === 'open').map((s) => s.id);

    main.innerHTML = `
      <section class="h5-sticky">
        <div class="h5-sticky-title">✦ ${esc(isDoc ? grp.title : `${grp.numeral}｜${grp.name}`)} · 主理人便签</div>
        <p>${esc(STICKY_TIPS[activeTab] || grp.desc)}</p>
        ${openIds.length ? `
          <div class="h5-sticky-foot">
            <button type="button" class="h5-add-btn" data-add-many="${esc(openIds.join(','))}">+ 本篇章全部 ${openIds.length} 间收入灵感篮</button>
          </div>` : ''}
      </section>
      ${skills.map(renderCard).join('')}`;
  }

  function closeAllSheets() {
    document.getElementById('h5BasketMask').hidden = true;
    document.getElementById('h5BasketSheet').hidden = true;
    document.getElementById('h5WbMask').hidden = true;
    document.getElementById('h5WbSheet').hidden = true;
  }

  function openBasketSheet() {
    closeAllSheets();
    const listEl = document.getElementById('h5BasketList');
    const dedupeEl = document.getElementById('h5DedupeNote');
    const sumEl = document.getElementById('h5BasketSummary');
    const goBtn = document.getElementById('h5BasketGoBtn');

    if (!basketIds.length) {
      listEl.innerHTML = '<p class="h5-desc" style="text-align:center;padding:24px 0">灵感篮还是空的，在工坊卡片点「+ 收入篮」即可一次打包带去 WorkBuddy。</p>';
      dedupeEl.hidden = true;
      sumEl.textContent = '已选 0 间';
      goBtn.disabled = true;
    } else {
      listEl.innerHTML = basketIds.map((id) => {
        const s = skillById[id];
        return s ? `
          <div class="basket-row">
            <div>
              <strong>${id === 'help' ? '✦ ' : `${esc(id)} `}${esc(s.name)}</strong>
              <small>${esc(s.package)} · v${esc(s._version || '1.0')}</small>
            </div>
            <button type="button" class="basket-rm" data-rm-basket="${esc(id)}">×</button>
          </div>` : '';
      }).join('');
      const batch = buildBatchCommand(basketIds);
      sumEl.textContent = `已选 ${basketIds.length} 间 · 去重后 ${batch.uniqueCount} 个技能包`;
      if (batch.mergedCount > 0) {
        dedupeEl.hidden = false;
        dedupeEl.textContent = `已自动合并 ${batch.mergedCount} 项同包工坊（声音工作室 28–33 共用整包）。`;
      } else {
        dedupeEl.hidden = true;
      }
      goBtn.disabled = batch.uniqueCount === 0;
    }

    document.getElementById('h5BasketMask').hidden = false;
    document.getElementById('h5BasketSheet').hidden = false;
  }

  function openWorkBuddySheet(ids) {
    const batch = buildBatchCommand(ids);
    if (!batch.text) {
      showToast('请先选择至少 1 间可下载的灵感工坊');
      return;
    }
    closeAllSheets();

    const wb = workbuddyConfig || {
      appName: 'WorkBuddy',
      miniProgramQrImage: 'assets/workbuddy-qr.png',
      urlSchemeOrShortLink: '',
      openLaunchWeapp: { enabled: false },
      guideSteps: ['安装口令已自动复制到手机剪贴板', '长按上方 WorkBuddy 小程序码，1 秒进入小程序', '在 WorkBuddy 对话框长按粘贴并发送，AI 会自动帮你装好']
    };

    const isLocalhost = ['127.0.0.1', 'localhost'].includes(location.hostname);
    const titleLabel = ids.length === 1 && skillById[ids[0]]
      ? `去 ${wb.appName} 安装「${skillById[ids[0]].name}」`
      : `去 ${wb.appName} 一次安装 ${batch.uniqueCount} 个技能包`;
    document.getElementById('h5WbTitle').textContent = titleLabel;

    // 根据配置动态渲染最丝滑的跳转方式（开放标签 / 官方直达短链 / 小程序码长按识别）
    let launchHtml = '';
    if (isWeChat && wb.openLaunchWeapp?.enabled && wb.openLaunchWeapp?.username) {
      launchHtml = `
        <wx-open-launch-weapp id="wbOpenLaunch" username="${esc(wb.openLaunchWeapp.username)}" path="${esc(wb.openLaunchWeapp.path || 'pages/index/index')}">
          <script type="text/wxtag-template">
            <style>.wx-go-btn{width:100%;padding:13px 16px;border-radius:14px;border:0;background:#94452C;color:#fff;font-size:15px;font-weight:600;}</style>
            <button class="wx-go-btn">一键打开 ${esc(wb.appName)} 小程序 ↗</button>
          <\/script>
        </wx-open-launch-weapp>`;
    } else if (wb.urlSchemeOrShortLink) {
      launchHtml = `<a class="btn-warm-full" href="${esc(wb.urlSchemeOrShortLink)}">直接唤起 ${esc(wb.appName)} 微信小程序 ↗</a>`;
    }

    const qrBlock = wb.miniProgramQrImage
      ? `
        <div class="wb-qr-card">
          <img src="${esc(wb.miniProgramQrImage)}" alt="${esc(wb.appName)} 微信小程序码">
          <strong style="font-size:13.5px;color:var(--xyx-ink)">${isWeChat ? '长按上方小程序码 · 1 秒进入 WorkBuddy' : '微信扫一扫或保存图片识别进入 WorkBuddy'}</strong>
        </div>`
      : `
        <div class="wb-qr-card">
          <div class="wb-qr-placeholder">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM19 19h2v2h-2zM14 20h3"/></svg>
            <strong>WorkBuddy 小程序码</strong>
            <span>放入 workbuddy-qr.png 即可长按直达</span>
          </div>
          <p style="margin:0;font-size:12px;line-height:1.65;color:var(--xyx-ink-2)">${esc(wb.qrSetupHint || '')}</p>
        </div>`;

    document.getElementById('h5WbBody').innerHTML = `
      <div class="wb-status-pill" id="h5WbCopyStatus">正在为你复制安装口令…</div>
      <div class="wb-cmd-preview" id="h5WbCmdBox">${esc(batch.text)}</div>
      <button type="button" class="btn-warm-full is-sage" id="h5WbRecopyBtn">再次复制安装口令</button>
      ${launchHtml}
      ${qrBlock}
      <ol class="wb-steps">
        ${(wb.guideSteps || []).map((st) => `<li>${esc(st)}</li>`).join('')}
      </ol>
      ${isLocalhost ? '<p class="wb-local-warn">提示：当前为本机预览地址（127.0.0.1），上线发给手机用户前，请先运行 <code>python3 runtime/scripts/build_series.py --base-url https://你的公网域名</code> 替换公网包链接。</p>' : ''}`;

    // 先同步秒开弹层与小程序码，绝不被微信 WebView 剪贴板权限挂起阻塞
    document.getElementById('h5WbMask').hidden = false;
    document.getElementById('h5WbSheet').hidden = false;

    copyClipboard(batch.text).then((copied) => {
      const st = document.getElementById('h5WbCopyStatus');
      if (st) {
        st.textContent = copied
          ? '✓ 已自动复制安装口令，进入小程序直接粘贴即可'
          : '请点下方绿色按钮复制口令，再长按小程序码进入';
      }
    });
  }

  async function init() {
    setGreeting();
    const fb = window.__XYX_FALLBACK__ || {};
    catalogData = fb.catalog || null;
    manifestData = fb.manifest || null;
    workbuddyConfig = fb.workbuddy || null;
    let live = false;

    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try { catalogData = await (await fetch('/config/catalog.json', { cache: 'no-store' })).json(); } catch (_) {}
      try { workbuddyConfig = await (await fetch('/config/workbuddy.json', { cache: 'no-store' })).json(); } catch (_) {}
      try {
        manifestData = await (await fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' })).json();
        live = true;
      } catch (_) {}
    }
    if (!catalogData) return;

    indexSkills();
    saveBasket();
    renderMain();
    document.getElementById('h5ProbeNote').textContent = live
      ? `权威探针实时同步 · 38 个技能包就绪（${(manifestData.updatedAt || '').slice(0, 10)}）`
      : '离线快照模式 · 42 间灵感工坊就绪';
  }

  // 事件绑定
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('.h5-tab[data-tab]');
    if (tab) {
      searchQuery = '';
      document.getElementById('h5SearchInput').value = '';
      document.getElementById('h5SearchClear').hidden = true;
      activeTab = tab.dataset.tab;
      renderMain();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const mood = e.target.closest('.h5-mood-chip[data-mood]');
    if (mood) {
      activeMoodId = mood.dataset.mood;
      const m = MOODS.find((x) => x.id === activeMoodId);
      if (m) activeStepId = m.steps[0];
      renderMain();
      return;
    }

    const step = e.target.closest('.h5-step-pill[data-step]');
    if (step) {
      activeStepId = step.dataset.step;
      renderMain();
      return;
    }

    const tog = e.target.closest('[data-toggle-basket]');
    if (tog) {
      const id = tog.dataset.toggleBasket;
      const idx = basketIds.indexOf(id);
      if (idx >= 0) { basketIds.splice(idx, 1); showToast('已移出灵感篮'); }
      else { basketIds.push(id); showToast('已收入我的灵感篮'); }
      saveBasket();
      renderMain();
      return;
    }

    const addMany = e.target.closest('[data-add-many]');
    if (addMany) {
      let n = 0;
      for (const id of addMany.dataset.addMany.split(',').filter(Boolean)) {
        const s = skillById[id];
        if (s && (s._state === 'open' || id === 'help') && !basketIds.includes(id)) {
          basketIds.push(id);
          n++;
        }
      }
      saveBasket();
      renderMain();
      showToast(n ? `已收入 ${n} 间工坊进灵感篮` : '这些工坊都在灵感篮里啦');
      return;
    }

    const jump = e.target.closest('[data-jump-skill]');
    if (jump) {
      const id = jump.dataset.jumpSkill;
      if (chapterBySkillId[id]) {
        activeTab = chapterBySkillId[id];
        renderMain();
        setTimeout(() => document.getElementById(`h5-card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }
      return;
    }

    const openQrOnly = e.target.closest('[data-open-qr-only]');
    if (openQrOnly) {
      const candidates = basketIds.filter((id) => skillById[id]?._downloadUrl);
      const fallbackId = skillById[activeStepId]?._downloadUrl ? activeStepId : 'help';
      openWorkBuddySheet(candidates.length ? candidates : [fallbackId]);
      return;
    }

    const useWb = e.target.closest('[data-use-wb]');
    if (useWb) {
      openWorkBuddySheet([useWb.dataset.useWb]);
      return;
    }

    const rm = e.target.closest('[data-rm-basket]');
    if (rm) {
      basketIds = basketIds.filter((x) => x !== rm.dataset.rmBasket);
      saveBasket();
      openBasketSheet();
      renderMain();
      return;
    }

    if (e.target.closest('[data-close-sheets]') || e.target.id === 'h5BasketMask' || e.target.id === 'h5WbMask') {
      closeAllSheets();
      return;
    }

    if (e.target.id === 'h5WbRecopyBtn') {
      const txt = document.getElementById('h5WbCmdBox')?.textContent || '';
      copyClipboard(txt).then((ok) => showToast(ok ? '已重新复制口令 ✓' : '请长按上方文字手动复制'));
      return;
    }

    if (e.target.id === 'h5ResetSearch' || e.target.id === 'h5SearchClear') {
      searchQuery = '';
      document.getElementById('h5SearchInput').value = '';
      document.getElementById('h5SearchClear').hidden = true;
      renderMain();
    }
  });

  document.getElementById('h5SearchToggle').addEventListener('click', () => {
    const form = document.getElementById('h5SearchForm');
    form.hidden = !form.hidden;
    if (!form.hidden) document.getElementById('h5SearchInput').focus();
  });

  document.getElementById('h5SearchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    document.getElementById('h5SearchClear').hidden = !searchQuery.trim();
    renderMain();
  });

  document.getElementById('h5SearchForm').addEventListener('submit', (e) => e.preventDefault());
  document.getElementById('h5BasketBtn').addEventListener('click', openBasketSheet);
  document.getElementById('h5GoWorkbuddyAll').addEventListener('click', () => openWorkBuddySheet(basketIds));
  document.getElementById('h5BasketGoBtn').addEventListener('click', () => openWorkBuddySheet(basketIds));
  document.getElementById('h5ClearBasketBtn').addEventListener('click', () => {
    basketIds = [];
    saveBasket();
    openBasketSheet();
    renderMain();
    showToast('已清空我的灵感篮');
  });

  init();
})();
