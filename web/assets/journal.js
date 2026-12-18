/* 小野心 · 手账工具桌（方案 C 实体手账文件夹 × 方案 A 午后心境速选与文具篮一键打包） */
(function () {
  'use strict';

  const POLL_MS = 5 * 60 * 1000;
  const BASKET_KEY = 'xyx-journal-basket-v1';

  // 4 种午后心境与 3 步轻链路（方案 A 核心灵魂）
  const MOODS = [
    {
      id: 'mood-direction',
      title: '有点迷茫，想先定方向',
      sub: '理清定位、避开免费图书馆陷阱，找到同频读者',
      duration: '约 25 分钟',
      steps: ['01', 'D01', '04'],
      why: '先别急着赶更新。用 01 定位教练厘清你的真实边界，再用 D01 诊断室倒推商业路径，最后让 04 评论洞察镜告诉你读者真正在问什么。',
      icon: '<circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/>'
    },
    {
      id: 'mood-writing',
      title: '有了想法，想写成好文章',
      sub: '把书摘、经历变成有呼吸感的深度专栏或口播',
      duration: '约 20 分钟',
      steps: ['02', '08', '06'],
      why: '从带出处的阅读卡片出发，交给 08 号深度长文主编铺好骨肉，最后过一遍 06 号文字去班味，彻底洗掉 AI 腔和汇报感。',
      icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'
    },
    {
      id: 'mood-visual',
      title: '想让主页变好看有质感',
      sub: '锁死专属色彩字体，小红书与活动海报不再东拼西凑',
      duration: '约 20 分钟',
      steps: ['16', '11', '15'],
      why: '不需要懂复杂的设计术语。先用 16 号品牌审美管家定好你的专属色板与中文字体锁，11 号图文坊和 15 号海报馆就能自动跟着走，主页第一眼就让人安心停留。',
      icon: '<circle cx="12" cy="12" r="9"/><path d="M8.5 10.5h.01M12 8.5h.01M15.5 10.5h.01M14 15.5a2 2 0 1 1 0-4"/>'
    },
    {
      id: 'mood-monetize',
      title: '准备体面变现与轻咨询',
      sub: '打磨高共鸣切口，用真实证据写出不制造焦虑的成交页',
      duration: '约 30 分钟',
      steps: ['D02', '41', '39'],
      why: '好产品值得被体面地卖出去。先用 D02 给核心内容升级前 3 秒钩子，再用 41 号以证据编号写清交付边界，发布前交 39 号审校守住合规底线。',
      icon: '<path d="M12 21c4.5-2.6 7-6.3 7-11a7 7 0 0 0-14 0c0 4.7 2.5 8.4 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
    }
  ];

  // 各篇章专属纸胶带便利贴与推荐动线（方案 C 核心灵魂）
  const CHAPTER_META = {
    'cat-1': {
      en: 'CHAPTER 01 · POSITIONING & INSPIRATION',
      pages: 'P. 01 — 05',
      shortTab: '定位采风',
      sticky: '先在 01 号沉淀一份属于你的《XYX_Profile.md》定位档案，后面 10 间工坊都会自动读懂你的分寸与声线哦。',
      flow: ['01', '→', '02', '→', '08']
    },
    'cat-2': {
      en: 'CHAPTER 02 · CLEAR EXPRESSION',
      pages: 'P. 06 — 10',
      shortTab: '清醒写作',
      sticky: '08 号深度长文主编是全站第一内容枢纽！先写完结构，再单独交给 06 号去班味，文字立刻像跟闺蜜喝茶聊天。',
      flow: ['07', '→', '08', '→', '06', '→', '09']
    },
    'cat-3': {
      en: 'CHAPTER 03 · VISUAL STUDIO',
      pages: 'P. 11 — 20',
      shortTab: '美学视觉',
      sticky: '先装 16 号品牌审美管家锁定配色与本机字体，后面的 11 号小红书卡片和 15 号海报才不会每篇变脸哦。',
      flow: ['16', '→', '11', '/', '15', '→', '19']
    },
    'cat-4': {
      en: 'CHAPTER 04 · FILM & SHORT VIDEO',
      pages: 'P. 21 — 27',
      shortTab: '影像短片',
      sticky: '录口播别怕卡壳：直接拍完丢进 25 号口播精剪台，分关确认删口误、绝不误剪否定词；长访谈交给 26 号一键切 9:16 高光。',
      flow: ['21', '→', '22', '→', '25', '→', '27']
    },
    'cat-5': {
      en: 'CHAPTER 05 · AUDIO & PODCAST',
      pages: 'P. 28 — 33',
      shortTab: '声音播客',
      sticky: '偷懒福利：28–33 六间声音工坊共用同一个「情绪声音工作室」整包（xyx-audio-studio），下载一次就全部解锁啦！',
      flow: ['32', '→', '31', '→', '28', '→', '33']
    },
    'cat-6': {
      en: 'CHAPTER 06 · KNOWLEDGE & SALON',
      pages: 'P. 34 — 38',
      shortTab: '知识沙龙',
      sticky: '36 号互动体验工坊不推荐单独开工哦！先用 35 号训练营讲义坊或 38 号公众号把规则底稿理顺，再一键编译成离线互动小作品。',
      flow: ['35', '→', '36', '/', '34', '→', '38']
    },
    'cat-7': {
      en: 'CHAPTER 07 · MONETIZATION & TRUST',
      pages: 'P. 39 — 42',
      shortTab: '体面变现',
      sticky: '体面收钱三步走：41 号用真实证据编号写清含与不含 → 交 39 号过一遍合规风控 → 同源导入 42 号变成有边界的私域助教。',
      flow: ['40', '→', '41', '→', '39', '→', '42']
    },
    'cat-doctors': {
      en: 'SPECIAL CLINIC · D01 — D02',
      pages: 'CLINIC · 02 间',
      shortTab: '主理人诊断室',
      sticky: '两间诊断室严格上下游串联：先在 D01 拿到「5 行定位交接底卡」，再贴给 D02 体检单篇稿件，绝不在错方向上白费文采。',
      flow: ['D01', '→', 'D02', '→', '08']
    }
  };

  let catalogData = null;
  let manifestData = null;
  let liveMode = false;
  let skillById = {};
  let chapterBySkillId = {};

  // 当前交互状态
  let activeTab = 'cover';       // 'cover' | 'cat-1'..'cat-7' | 'cat-doctors'
  let activeMoodId = 'mood-visual';
  let activeStepId = '16';
  let searchQuery = '';
  let highlightId = null;
  let basketIds = loadBasket();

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
    // 初次进入贴心预置领路管家＋16＋11，让用户一眼看懂文具篮打包威力
    return ['help', '16', '11'];
  }

  function saveBasket() {
    try { localStorage.setItem(BASKET_KEY, JSON.stringify(basketIds)); } catch (_) {}
    updateBasketBadge(false);
  }

  function greetingTitle() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return '早安，今天想做好哪件小事？';
    if (h >= 11 && h < 14) return '午间好，喝杯热茶挑一间工坊吧';
    if (h >= 14 && h < 18) return '午后好，今天想做好哪件小事？';
    if (h >= 18 && h < 23) return '晚间好，慢享属于自己的灵感时刻';
    return '夜深了，挑一间趁手工具早点收工吧';
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('warmToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  function copyText(text, onOk) {
    if (!text) return;
    const finish = (ok) => {
      if (ok && onOk) onOk();
      else if (!ok) showToast('复制未成功，请手动选中命令');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => finish(true), () => finish(legacyCopy(text)));
    } else {
      finish(legacyCopy(text));
    }
  }

  function legacyCopy(text) {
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

  function manifestMap() {
    const m = {};
    for (const s of (manifestData?.skills || [])) {
      const k = s.id || (s.role === 'helper' ? 'help' : s.package);
      m[k] = s;
    }
    return m;
  }

  function indexAllSkills() {
    skillById = {};
    chapterBySkillId = {};
    const mMap = manifestMap();

    if (catalogData.helper) {
      const h = { ...catalogData.helper, id: 'help', _catId: 'cover', _catName: '总入口管家' };
      const live = mMap.help || {};
      h._version = live.version || h.version || '1.0';
      h._releasedAt = live.releasedAt || h.releasedAt || '2026-12-18';
      h._downloadUrl = live.downloadUrl || null;
      skillById.help = h;
      chapterBySkillId.help = 'cover';
    }
    for (const cat of (catalogData.categories || [])) {
      for (const s of (cat.skills || [])) {
        const live = mMap[s.id] || {};
        const merged = {
          ...s,
          _catId: cat.id,
          _catName: `${cat.numeral}｜${cat.name}`,
          _version: live.version || s.version,
          _releasedAt: live.releasedAt || s.releasedAt,
          _downloadUrl: live.downloadUrl || null,
          _state: live.state || s.state || 'open'
        };
        skillById[s.id] = merged;
        chapterBySkillId[s.id] = cat.id;
      }
    }
    const doc = catalogData.doctors;
    if (doc) {
      for (const s of (doc.skills || [])) {
        const live = mMap[s.id] || {};
        const merged = {
          ...s,
          _catId: doc.id,
          _catName: doc.title,
          _version: live.version || s.version,
          _releasedAt: live.releasedAt || s.releasedAt,
          _downloadUrl: live.downloadUrl || null,
          _state: live.state || s.state || 'open',
          _isDoctor: true
        };
        skillById[s.id] = merged;
        chapterBySkillId[s.id] = doc.id;
      }
    }
    // 清理无效篮中 ID
    basketIds = basketIds.filter((id) => Boolean(skillById[id]));
  }

  function toggleBasket(id) {
    const s = skillById[id];
    if (!s) return;
    if (s._state !== 'open' && id !== 'help') {
      showToast(`「${s.name}」无需下载包，直接查看使用说明即可`);
      return;
    }
    const idx = basketIds.indexOf(id);
    if (idx >= 0) {
      basketIds.splice(idx, 1);
      showToast(`已从文具篮移出「${s.name}」`);
    } else {
      basketIds.push(id);
      showToast(`已将「${s.name}」放入今日文具篮`);
    }
    saveBasket();
    updateBasketBadge(true);
    renderCurrentSpread();
    if (!document.getElementById('basketDrawer').hidden) renderBasketDrawer();
  }

  function addManyToBasket(ids) {
    let added = 0;
    for (const id of ids) {
      const s = skillById[id];
      if (!s || (s._state !== 'open' && id !== 'help')) continue;
      if (!basketIds.includes(id)) {
        basketIds.push(id);
        added++;
      }
    }
    saveBasket();
    updateBasketBadge(true);
    renderCurrentSpread();
    showToast(added ? `已为你收入 ${added} 间可下载工坊进文具篮` : '这几间工坊都在你的文具篮里啦');
  }

  function buildBatchCommand(ids) {
    const seenPkg = new Map();
    const lines = [];
    for (const id of ids) {
      const s = skillById[id];
      if (!s || !s._downloadUrl) continue;
      if (seenPkg.has(s.package)) {
        seenPkg.get(s.package).names.push(`${s.id === 'help' ? '管家' : s.id} ${s.name}`);
        continue;
      }
      const entry = { pkg: s.package, url: s._downloadUrl, names: [`${s.id === 'help' ? '管家' : s.id} ${s.name}`] };
      seenPkg.set(s.package, entry);
      lines.push(entry);
    }
    if (!lines.length) return { text: '', uniqueCount: 0, mergedCount: 0 };
    if (lines.length === 1) {
      return {
        text: `${catalogData.brand.commandPrefix || '请安装以下技能：'}${lines[0].url}`,
        uniqueCount: 1,
        mergedCount: ids.length - 1
      };
    }
    const body = lines.map((it, i) => `${i + 1}. ${it.names.join(' / ')} (${it.pkg})：${it.url}`).join('\n');
    return {
      text: `请按顺序帮我安装以下小野心灵感工坊技能包：\n${body}`,
      uniqueCount: lines.length,
      mergedCount: Math.max(0, ids.filter((id) => skillById[id]?._downloadUrl).length - lines.length)
    };
  }

  function updateBasketBadge(pulse) {
    const countEl = document.getElementById('basketCount');
    const trig = document.getElementById('basketTrigger');
    if (countEl) countEl.textContent = String(basketIds.length);
    if (pulse && trig) {
      trig.classList.remove('is-pulse');
      void trig.offsetWidth;
      trig.classList.add('is-pulse');
    }
  }

  function renderTabs() {
    const tabsEl = document.getElementById('folderTabs');
    const coverBtn = `
      <button type="button" class="folder-tab is-cover ${activeTab === 'cover' && !searchQuery ? 'is-active' : ''}" data-tab="cover" role="tab">
        <span>☀ 午后心境速选</span>
      </button>`;
    const catBtns = (catalogData.categories || []).map((cat, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const shortName = CHAPTER_META[cat.id]?.shortTab || cat.name;
      return `
        <button type="button" class="folder-tab ${activeTab === cat.id && !searchQuery ? 'is-active' : ''}" data-tab="${esc(cat.id)}" role="tab">
          <span class="tab-num">${num}</span><span>${esc(shortName)}</span>
        </button>`;
    }).join('');
    tabsEl.innerHTML = coverBtn + catBtns;

    const ribbon = document.getElementById('doctorRibbon');
    const isDoc = activeTab === 'cat-doctors' && !searchQuery;
    ribbon.classList.toggle('is-active', isDoc);
    ribbon.setAttribute('aria-pressed', String(isDoc));
  }

  function renderIndexCard(s) {
    const inBasket = basketIds.includes(s.id);
    const isOpen = s._state === 'open' || s.id === 'help';
    const verClass = s._state === 'builtin' ? 'is-sage' : s._state === 'referral' ? 'is-gold' : '';
    const verText = s._state === 'builtin' ? '核心基座' : s._state === 'referral' ? '外站合作位' : `v${s._version || '1.0'}`;

    const rightBtn = isOpen
      ? `<button type="button" class="basket-add-btn ${inBasket ? 'is-in' : ''}" data-toggle-basket="${esc(s.id)}">${inBasket ? '✓ 已在篮中' : '+ 放入篮子'}</button>`
      : `<a class="basket-add-btn" href="${esc(s.actionHref || 'compass.html')}" style="text-decoration:none">${s._state === 'builtin' ? '去六维罗盘 →' : '查看配置 →'}</a>`;

    const metaChips = [];
    if (s.dep) metaChips.push(`<button type="button" class="dep-chip" style="border:0;cursor:pointer" data-jump-skill="${esc(s.dep)}">↳ ${esc(s.depLabel)}</button>`);
    if (s.warn) metaChips.push(`<span class="warn-chip">！${esc(s.warn)}</span>`);
    if (s.packTag) metaChips.push(`<span class="pack-pill">${esc(s.packTag)}</span>`);

    const cmdPrefix = catalogData.brand.commandPrefix || '请安装以下技能：';
    const cmdText = s._downloadUrl ? `${cmdPrefix}${s._downloadUrl}` : '';

    const bottomStrip = isOpen && s._downloadUrl
      ? `
        <div class="tear-strip">
          <code class="tear-cmd" title="${esc(cmdText)}">${esc(cmdText)}</code>
          <div class="tear-actions">
            <a class="tear-dl" href="${esc(s._downloadUrl)}" download="${esc(s.package)}.zip">下载 ↓</a>
            <button type="button" class="tear-copy-btn" data-copy-cmd="${esc(cmdText)}">✂ 撕下复制</button>
          </div>
        </div>`
      : s.builtinNote
        ? `<p class="builtin-note" style="margin-top:8px">${esc(s.builtinNote)}</p>`
        : s.referral
          ? `<div class="tear-strip"><span style="font-size:12px;color:var(--xyx-ink-3)">${esc(s.referral.label)}</span><a class="tear-dl" href="${esc(s.referral.ctaHref || 'compass.html')}">${esc(s.referral.ctaText)} →</a></div>`
          : '';

    const isHl = highlightId && highlightId === s.id;
    return `
      <article class="index-card ${isHl ? 'is-highlighted' : ''}" id="card-${esc(s.id)}">
        <div class="index-card-top">
          <div class="index-card-title">
            <h4>${s.id === 'help' ? '' : `<span style="color:var(--xyx-primary);margin-right:4px">${esc(s.id)}</span>`}${esc(s.name)}</h4>
            <span class="ver-stamp ${verClass}">${esc(verText)}</span>
          </div>
          ${rightBtn}
        </div>
        <p class="index-card-desc">${esc(s.what)}</p>
        ${metaChips.length ? `<div class="index-meta-row">${metaChips.join('')}</div>` : ''}
        <details ${isHl ? 'open' : ''}>
          <summary>适用场景与温柔提醒</summary>
          <div class="index-details-box">
            <p><b>什么时候用：</b>${esc(s.scene)}</p>
            <p><b>需要准备：</b>${esc(s.prepare)}</p>
            <p><b>边界提醒：</b>${esc(s.reminder)}</p>
          </div>
        </details>
        ${bottomStrip}
      </article>`;
  }

  function renderCoverSpread() {
    const mood = MOODS.find((m) => m.id === activeMoodId) || MOODS[2];
    if (!mood.steps.includes(activeStepId)) activeStepId = mood.steps[0];
    const spot = skillById[activeStepId] || skillById['16'];
    const helper = skillById.help;

    // 左页：方案 A 午后心境问诊 + 方案 C 纸胶带领路管家便利贴
    const moodBtns = MOODS.map((m) => `
      <button type="button" class="mood-btn ${m.id === mood.id ? 'is-active' : ''}" data-mood="${esc(m.id)}">
        <span class="mood-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${m.icon}</svg></span>
        <span class="mood-copy">
          <strong>${esc(m.title)}</strong>
          <small>${esc(m.sub)}</small>
        </span>
      </button>`).join('');

    const helpIn = basketIds.includes('help');
    document.getElementById('leftPage').innerHTML = `
      <div class="page-meta-row">
        <span>小野心 · 午后客厅</span>
        <span>COVER · 42+2 灵感工坊</span>
      </div>
      <h1 class="left-title">${esc(greetingTitle())}</h1>
      <p class="left-subtitle">不必一口气翻完 42 间。挑一个此刻最贴近你心境的起点，右边立刻为你配好顺手的 3 步轻链路。</p>
      <div class="mood-list">${moodBtns}</div>
      ${helper ? `
        <div class="sticky-note">
          <div class="sticky-head">✦ 新手偷懒贴士 · 先装领路管家（${esc(helper.package)} v${esc(helper._version)}）</div>
          <p class="sticky-body">不知道装哪个、或想一键检查本机 42 间工坊是不是最新版？先把「${esc(helper.name)}」放进文具篮，以后问它就够啦。</p>
          <div class="sticky-actions">
            <button type="button" class="basket-add-btn ${helpIn ? 'is-in' : ''}" data-toggle-basket="help">${helpIn ? '✓ 管家已在文具篮' : '+ 领路管家放入篮子'}</button>
            ${helper._downloadUrl ? `<a class="tear-dl" href="${esc(helper._downloadUrl)}" download="${esc(helper.package)}.zip">直接下载管家 ↓</a>` : ''}
          </div>
        </div>` : ''}`;

    // 右页：今日推荐 3 步轻链路 + 单间聚焦大卡 + 今日桌搭打包条
    const stepsHtml = mood.steps.map((sid, idx) => {
      const s = skillById[sid];
      if (!s) return '';
      return `
        <button type="button" class="recipe-step ${sid === activeStepId ? 'is-active' : ''}" data-step="${esc(sid)}">
          <span class="step-circle">${idx + 1}</span>
          <span class="step-info">
            <small>${idx === 0 ? '第一步' : idx === 1 ? '当前核心' : '收口跃迁'}</small>
            <strong>${esc(s.id)} ${esc(s.name)}</strong>
          </span>
        </button>`;
    }).join('');

    const spotIn = basketIds.includes(spot.id);
    const spotIsOpen = spot._state === 'open';
    const spotCmd = spot._downloadUrl ? `${catalogData.brand.commandPrefix || '请安装以下技能：'}${spot._downloadUrl}` : '';

    const basketChips = basketIds.slice(0, 5).map((id) => {
      const item = skillById[id];
      return item ? `<span class="mini-chip">${esc(item.id === 'help' ? '领路管家' : `${item.id} ${item.name}`)}</span>` : '';
    }).join('') + (basketIds.length > 5 ? `<span class="mini-chip">+ 其余 ${basketIds.length - 5} 间</span>` : '');

    document.getElementById('rightPage').innerHTML = `
      <div class="recipe-panel">
        <div class="recipe-head">
          <h3>今日推荐 3 步轻链路 · ${esc(mood.duration)}</h3>
          <button type="button" class="basket-add-btn" data-add-recipe="${esc(mood.steps.join(','))}">+ 整条链路收入文具篮</button>
        </div>
        <div class="recipe-steps">${stepsHtml}</div>
      </div>

      <article class="spotlight-card">
        <div class="spotlight-top">
          <span class="badge-sage">${esc(spot._catName)} · ${spot._state === 'builtin' ? '核心基座' : 'v' + esc(spot._version || '1.0')}</span>
          <button type="button" class="link-btn" style="text-decoration:none;font-weight:600" data-jump-skill="${esc(spot.id)}">翻开所在篇章全部工坊 →</button>
        </div>
        <h2>${esc(spot.id)} ${esc(spot.name)}</h2>
        <p class="pkg-slug" style="margin:0 0 6px">${esc(spot.package)}</p>
        ${spot.id === '16' ? `
          <div class="swatch-row">
            <span>Sunlit Studio 暖阳色板：</span>
            <span class="swatch-dot" style="background:#FFF9EF" title="#FFF9EF 燕麦奶"></span>
            <span class="swatch-dot" style="background:#FFDBD0" title="#FFDBD0 蜜桃日晕"></span>
            <span class="swatch-dot" style="background:#F2E0CA" title="#F2E0CA 蜂蜜奶油"></span>
            <span class="swatch-dot" style="background:#94452C" title="#94452C 焙杏陶土"></span>
            <span class="swatch-dot" style="background:#436654" title="#436654 尤加利绿"></span>
          </div>` : ''}
        <p class="index-card-desc">${esc(spot.what)}</p>
        <div class="why-box">
          <strong>为什么此刻推荐它</strong>
          <p>${esc(mood.why)}</p>
        </div>
        <div class="why-box" style="background:#FFF6F1">
          <strong>真实适用场景</strong>
          <p>${esc(spot.scene)}</p>
        </div>
        <div class="action-split" style="margin-top:14px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${spotIsOpen && spot._downloadUrl
              ? `<a class="btn-primary" href="${esc(spot._downloadUrl)}" download="${esc(spot.package)}.zip">立即下载工坊 ↓</a>
                 <button type="button" class="basket-add-btn ${spotIn ? 'is-in' : ''}" data-toggle-basket="${esc(spot.id)}">${spotIn ? '✓ 已在文具篮' : '+ 放入文具篮'}</button>`
              : `<a class="btn-primary is-sage" href="compass.html#dim-01">进入六维定位罗盘 →</a>`}
          </div>
          ${spotCmd ? `<button type="button" class="tear-copy-btn" data-copy-cmd="${esc(spotCmd)}">✂ 撕下复制命令</button>` : ''}
        </div>
      </article>

      <div class="quick-basket-bar">
        <div class="quick-basket-chips">
          <strong style="font-size:12.5px;color:var(--xyx-ink)">我的今日桌搭：</strong>
          ${basketChips || '<span style="font-size:12px;color:var(--xyx-ink-3)">还没有放入工坊，点上面「+ 放入文具篮」试试</span>'}
        </div>
        <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px" id="quickCopyBasketBtn">一键打包复制全部命令</button>
      </div>`;
  }

  function renderChapterSpread(tabId) {
    const isDoctor = tabId === 'cat-doctors';
    const group = isDoctor
      ? catalogData.doctors
      : (catalogData.categories || []).find((c) => c.id === tabId);
    if (!group) return;

    const meta = CHAPTER_META[tabId] || { en: 'WORKSHOPS', pages: '', sticky: group.desc, flow: [] };
    const skills = (group.skills || []).map((s) => skillById[s.id]).filter(Boolean);
    const openIds = skills.filter((s) => s._state === 'open').map((s) => s.id);
    const inCount = openIds.filter((id) => basketIds.includes(id)).length;

    const flowHtml = meta.flow.map((tok) => {
      if (tok === '→' || tok === '/') return `<span class="wf-arrow">${tok}</span>`;
      const target = skillById[tok];
      if (!target) return '';
      const cls = tok === '16' || tok === '01' || tok === '08' || tok === 'D01' ? 'is-hub' : (tok === '11' || tok === 'D02' ? 'is-sage' : '');
      return `<button type="button" class="wf-node ${cls}" data-jump-skill="${esc(tok)}">${esc(tok)} ${esc(target.name)}</button>`;
    }).join('');

    const titleText = isDoctor ? group.title : `第${group.numeral}章 · ${group.name}`;
    document.getElementById('leftPage').innerHTML = `
      <div class="page-meta-row">
        <span>${esc(meta.en)}</span>
        <span>${esc(meta.pages)}</span>
      </div>
      <h1 class="left-title">${esc(titleText)}</h1>
      <p class="left-subtitle">${esc(group.desc)}</p>

      <div class="sticky-note">
        <div class="sticky-head">✦ 主理人手写贴士</div>
        <p class="sticky-body">${esc(meta.sticky)}</p>
        ${openIds.length ? `
          <div class="sticky-actions">
            <button type="button" class="basket-add-btn" data-add-recipe="${esc(openIds.join(','))}">+ 本篇章全部可下载工坊收入篮中（${inCount}/${openIds.length}）</button>
          </div>` : ''}
      </div>

      ${group.banner ? `<p class="pack-banner" style="margin:0 0 18px">${esc(group.banner)}</p>` : ''}

      <div class="workflow-box">
        <div class="workflow-title">
          <span>✦ 推荐创作动线 · 手账路线图</span>
          <a href="graph.html" style="font-size:12px;color:var(--xyx-primary)">完整 57 边星图 →</a>
        </div>
        <div class="workflow-map">${flowHtml}</div>
      </div>`;

    document.getElementById('rightPage').innerHTML = `
      <div class="right-head">
        <h3><span>📖 工坊索引卡 · Library Index</span></h3>
        <span class="badge-sage">共 ${skills.length} 枚工具卡</span>
      </div>
      <div class="index-list">
        ${skills.map(renderIndexCard).join('')}
      </div>`;

    if (highlightId) {
      const targetCard = document.getElementById(`card-${highlightId}`);
      if (targetCard) {
        setTimeout(() => targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }
    }
  }

  function renderSearchSpread() {
    const q = searchQuery.trim().toLowerCase();
    const all = Object.values(skillById);
    const hits = all.filter((s) => {
      const blob = [s.id, s.name, s.package, s._catName, s.what, s.scene, s.prepare, s.reminder].filter(Boolean).join(' ').toLowerCase();
      return blob.includes(q);
    });

    document.getElementById('leftPage').innerHTML = `
      <div class="page-meta-row">
        <span>SEARCH INDEX · 全书检索</span>
        <span>命中 ${hits.length} 枚</span>
      </div>
      <h1 class="left-title">正在手账里找「${esc(searchQuery.trim())}」</h1>
      <p class="left-subtitle">已为你扫描全部 42 间灵感工坊、2 间主理人诊断室与领路管家，直接挑趁手的放入文具篮吧。</p>
      <div class="sticky-note">
        <div class="sticky-head">✦ 检索小贴士</div>
        <p class="sticky-body">可以搜场景词（如「小红书」「播客」「海报」「去班味」「变现」），也可以直接输入编号（如「16」「D01」）。</p>
        <div class="sticky-actions">
          <button type="button" class="basket-add-btn" id="clearSearchInlineBtn">返回手账翻页视图</button>
        </div>
      </div>`;

    document.getElementById('rightPage').innerHTML = `
      <div class="right-head">
        <h3><span>🔍 检索结果索引卡</span></h3>
        <span class="badge-sage">共 ${hits.length} 枚命中</span>
      </div>
      <div class="index-list">
        ${hits.length ? hits.map(renderIndexCard).join('') : '<p class="pack-banner">暂时没找到完全匹配的工坊，试试换个更日常的词（如：配音、长文、诊断、封面）。</p>'}
      </div>`;
  }

  function renderCurrentSpread() {
    renderTabs();
    if (searchQuery.trim()) {
      renderSearchSpread();
    } else if (activeTab === 'cover') {
      renderCoverSpread();
    } else {
      renderChapterSpread(activeTab);
    }
  }

  function renderBasketDrawer() {
    const listEl = document.getElementById('basketList');
    const summaryEl = document.getElementById('basketSummary');
    const dedupeEl = document.getElementById('basketDedupeNote');
    const copyBtn = document.getElementById('copyAllBasketBtn');

    if (!basketIds.length) {
      listEl.innerHTML = '<p class="pack-banner" style="text-align:center;margin-top:24px">你的今日文具篮还是空的。<br>去手账里点任意工坊右上角「+ 放入篮子」，就能在这里一键打包复制安装命令哦。</p>';
      summaryEl.textContent = '已选 0 间工坊';
      dedupeEl.hidden = true;
      copyBtn.disabled = true;
      return;
    }

    listEl.innerHTML = basketIds.map((id) => {
      const s = skillById[id];
      if (!s) return '';
      return `
        <div class="basket-item">
          <div>
            <strong>${id === 'help' ? '✦ ' : `${esc(id)} `}${esc(s.name)}</strong>
            <small>${esc(s.package)} · v${esc(s._version || '1.0')}</small>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            ${s._downloadUrl ? `<a class="tear-dl" href="${esc(s._downloadUrl)}" download="${esc(s.package)}.zip">↓</a>` : ''}
            <button type="button" class="basket-rm" data-remove-basket="${esc(id)}" aria-label="移出">×</button>
          </div>
        </div>`;
    }).join('');

    const batch = buildBatchCommand(basketIds);
    summaryEl.textContent = `已选 ${basketIds.length} 间工坊 · 共 ${batch.uniqueCount} 个下载包`;
    if (batch.mergedCount > 0) {
      dedupeEl.hidden = false;
      dedupeEl.textContent = `已为你自动合并去重 ${batch.mergedCount} 项同包工坊（例如情绪声音工作室 28–33 共用同一个包，下载一次即全部生效）。`;
    } else {
      dedupeEl.hidden = true;
    }
    copyBtn.disabled = batch.uniqueCount === 0;
  }

  function openBasket() {
    renderBasketDrawer();
    document.getElementById('basketBackdrop').hidden = false;
    document.getElementById('basketDrawer').hidden = false;
  }

  function closeBasket() {
    document.getElementById('basketBackdrop').hidden = true;
    document.getElementById('basketDrawer').hidden = true;
  }

  function jumpToSkill(id) {
    const targetTab = chapterBySkillId[id];
    if (!targetTab) return;
    searchQuery = '';
    const inp = document.getElementById('deskSearchInput');
    if (inp) inp.value = '';
    document.getElementById('searchClearBtn').hidden = true;
    activeTab = targetTab;
    highlightId = id;
    renderCurrentSpread();
    setTimeout(() => {
      highlightId = null;
      document.querySelectorAll('.index-card.is-highlighted').forEach((c) => c.classList.remove('is-highlighted'));
    }, 2800);
  }

  function syncFromHash() {
    if (!location.hash) return;
    if (location.hash.startsWith('#card-')) {
      const id = location.hash.slice('#card-'.length);
      if (skillById[id]) jumpToSkill(id);
    } else if (location.hash === '#helperCard') {
      activeTab = 'cover';
      renderCurrentSpread();
    }
  }

  function updateProbeBar(isManual) {
    const dot = document.getElementById('probeDot');
    const st = document.getElementById('probeStatus');
    const updated = manifestData?.updatedAt ? manifestData.updatedAt.slice(0, 10) : '2026-12-18';
    const d = new Date();
    const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (liveMode) {
      dot.classList.remove('is-fallback');
      st.textContent = `权威探针实时同步中 · 38 个活跃技能包就绪 · 数据日期 ${updated} · 最近核对 ${hm}${isManual ? '（已刷新）' : ''}`;
    } else {
      dot.classList.add('is-fallback');
      st.textContent = `离线手账模式（内置快照 ${updated}）· 启动 runtime/scripts/serve.py 即可启用实时探针与本地下载`;
    }
  }

  async function fetchJsonSafe(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  }

  async function loadAll(isManual) {
    const fb = window.__XYX_FALLBACK__ || {};
    let cat = fb.catalog || null;
    let man = fb.manifest || null;
    liveMode = false;
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try { cat = await fetchJsonSafe('/config/catalog.json'); } catch (_) {}
      try { man = await fetchJsonSafe('/api/series/xiaoyexin-42/manifest'); liveMode = true; } catch (_) {}
    }
    catalogData = cat;
    manifestData = man;
    if (!catalogData) return;

    indexAllSkills();
    updateBasketBadge(false);
    renderCurrentSpread();
    updateProbeBar(isManual);
    if (!isManual) syncFromHash();
  }

  // 全局事件绑定
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.folder-tab[data-tab]');
    if (tabBtn) {
      searchQuery = '';
      document.getElementById('deskSearchInput').value = '';
      document.getElementById('searchClearBtn').hidden = true;
      activeTab = tabBtn.dataset.tab;
      highlightId = null;
      renderCurrentSpread();
      return;
    }

    if (e.target.closest('#doctorRibbon')) {
      searchQuery = '';
      document.getElementById('deskSearchInput').value = '';
      document.getElementById('searchClearBtn').hidden = true;
      activeTab = activeTab === 'cat-doctors' ? 'cover' : 'cat-doctors';
      highlightId = null;
      renderCurrentSpread();
      return;
    }

    const moodBtn = e.target.closest('.mood-btn[data-mood]');
    if (moodBtn) {
      activeMoodId = moodBtn.dataset.mood;
      const m = MOODS.find((x) => x.id === activeMoodId);
      if (m) activeStepId = m.steps[0];
      renderCurrentSpread();
      return;
    }

    const stepBtn = e.target.closest('.recipe-step[data-step]');
    if (stepBtn) {
      activeStepId = stepBtn.dataset.step;
      renderCurrentSpread();
      return;
    }

    const tog = e.target.closest('[data-toggle-basket]');
    if (tog) {
      toggleBasket(tog.dataset.toggleBasket);
      return;
    }

    const addRec = e.target.closest('[data-add-recipe]');
    if (addRec) {
      addManyToBasket(addRec.dataset.addRecipe.split(',').filter(Boolean));
      return;
    }

    const jump = e.target.closest('[data-jump-skill]');
    if (jump) {
      jumpToSkill(jump.dataset.jumpSkill);
      return;
    }

    const cpBtn = e.target.closest('[data-copy-cmd]');
    if (cpBtn) {
      copyText(cpBtn.dataset.copyCmd, () => {
        cpBtn.setAttribute('data-copied', '');
        const orig = cpBtn.textContent;
        cpBtn.textContent = '✓ 已撕下复制';
        showToast('已复制安装命令，直接粘给你的 AI Agent 即可');
        setTimeout(() => {
          cpBtn.removeAttribute('data-copied');
          cpBtn.textContent = orig;
        }, 2000);
      });
      return;
    }

    if (e.target.closest('#quickCopyBasketBtn') || e.target.closest('#copyAllBasketBtn')) {
      const batch = buildBatchCommand(basketIds);
      if (!batch.text) {
        showToast('文具篮里还没有可下载的工坊哦');
        return;
      }
      copyText(batch.text, () => {
        showToast(`已打包复制 ${batch.uniqueCount} 个技能包的安装命令，粘给 Agent 即可一次装好！`);
      });
      return;
    }

    const rm = e.target.closest('[data-remove-basket]');
    if (rm) {
      basketIds = basketIds.filter((x) => x !== rm.dataset.removeBasket);
      saveBasket();
      renderBasketDrawer();
      renderCurrentSpread();
      return;
    }

    if (e.target.closest('#clearSearchInlineBtn') || e.target.closest('#searchClearBtn')) {
      searchQuery = '';
      document.getElementById('deskSearchInput').value = '';
      document.getElementById('searchClearBtn').hidden = true;
      renderCurrentSpread();
    }
  });

  document.getElementById('basketTrigger').addEventListener('click', openBasket);
  document.getElementById('basketCloseBtn').addEventListener('click', closeBasket);
  document.getElementById('basketBackdrop').addEventListener('click', closeBasket);
  document.getElementById('clearBasketBtn').addEventListener('click', () => {
    basketIds = [];
    saveBasket();
    renderBasketDrawer();
    renderCurrentSpread();
    showToast('已清空今日文具篮');
  });
  document.getElementById('refreshProbeBtn').addEventListener('click', () => loadAll(true));

  const searchInput = document.getElementById('deskSearchInput');
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    document.getElementById('searchClearBtn').hidden = !searchQuery.trim();
    renderCurrentSpread();
  });
  document.getElementById('deskSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    searchQuery = searchInput.value;
    renderCurrentSpread();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeBasket();
  });
  window.addEventListener('hashchange', syncFromHash);

  loadAll(false);
  setInterval(() => loadAll(false), POLL_MS);
})();
