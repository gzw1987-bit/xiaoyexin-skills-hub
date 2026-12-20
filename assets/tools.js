/* 小野心 · AI 灵感工坊交互层（复用 fallback-data.js 与实时权威探针） */
(function () {
  'use strict';

  const BASKET_KEY = 'xyx-journal-basket-v1';
  const IMG_VER = 'nb3-20261220';
  function imgUrl(u) {
    if (!u) return '';
    return u.includes('?') ? u : `${u}?v=${IMG_VER}`;
  }

  // 15 张互不重复的暖阳实拍封面映射（待新生成 9 张 tools-*.jpg 落地后零重复全量实拍）
  const WORKBENCH_CARDS = [
    {
      id: 'wb-help',
      kind: 'skill',
      skillId: 'help',
      badge: '建议先装',
      badgeTone: 'warm',
      tag: '领路总管家',
      title: '小野心领路管家',
      sub: '拿不准先装哪几间、查更新升级，随时问它就够。',
      cover: 'assets/editorial/tools-concierge.jpg',
      icon: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.4 2.4 0 1 1 3.7 2c-.9.6-1.3 1.1-1.3 2"/><circle cx="12" cy="16.8" r="0.8" fill="currentColor" stroke="none"/>'
    },
    {
      id: 'wb-doctor',
      kind: 'clinic',
      clinicIds: ['D01', 'D02'],
      badge: '双诊室',
      badgeTone: 'sage',
      tag: '主理人诊断室',
      title: '变现体检与开头抢救',
      sub: '先倒推定位与变现路径，再磨亮平淡稿前 3 秒钩子。',
      cover: 'assets/editorial/tools-doctor.jpg',
      icon: '<path d="M4.5 12h3l2.2-5 4.2 10 2.6-5h3"/>'
    },
    {
      id: 'wb-brand',
      kind: 'skill',
      skillId: '16',
      badge: '视觉枢纽',
      badgeTone: 'default',
      tag: '全平台统一',
      title: '品牌审美管家',
      sub: '一次锁死配色与字体，下游图文海报自动跟随。',
      cover: 'assets/editorial/pillar-1-persona.jpg',
      icon: '<path d="M12 3a9 9 0 1 0 0 18 2.2 2.2 0 0 0 2.2-2.2 2 2 0 0 1 2-2H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><circle cx="8.2" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="11.5" cy="7.8" r="1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="10" r="1" fill="currentColor" stroke="none"/>'
    }
  ];

  // 12 套创作工具专属实拍封面（零重复，与 WORKBENCH_CARDS 完全区分）
  const RECIPE_COVERS = {
    'persona-brand-home': 'assets/editorial/tools-brand-home.jpg',
    'persona-column-essay': 'assets/editorial/tools-column-essay.jpg',
    'persona-podcast-show': 'assets/editorial/recipe-video-reel.jpg',
    'persona-track-audit': 'assets/editorial/tools-track-audit.jpg',
    'traffic-xhs-carousel': 'assets/editorial/recipe-xhs-editorial.jpg',
    'traffic-short-reel': 'assets/editorial/tools-short-reel.jpg',
    'traffic-hook-rescue': 'assets/editorial/pillar-2-traffic.jpg',
    'traffic-healing-voice': 'assets/editorial/tools-healing-voice.jpg',
    'commerce-product-photo': 'assets/editorial/recipe-product-studio.jpg',
    'commerce-landing-page': 'assets/editorial/pillar-3-commerce.jpg',
    'commerce-course-kit': 'assets/editorial/tools-course-kit.jpg',
    'commerce-demo-support': 'assets/editorial/tools-demo-support.jpg'
  };

  // 12 套创作工具专属简洁短文案（2 行内完整呈现，无生硬省略号截断）
  const RECIPE_BLURBS = {
    'persona-brand-home': '锁死专属配色、底纹肌理与 IP 形象，全平台主页统一高级。',
    'persona-column-essay': '把零散感悟写成代表作，洗掉生硬 AI 腔并排成疏朗版面。',
    'persona-podcast-show': '录音或文章变成双人治愈播客，顺手提炼访谈高光金句。',
    'persona-track-audit': '倒推体面赚钱路径、砍掉无效人设，用一手出处与图表立信。',
    'traffic-xhs-carousel': '长文一键拆成 6–9 张呼吸感封面、一图流清单与轻条漫。',
    'traffic-short-reel': '拆解前 3 秒留人节奏，切出高光竖屏并剪掉口误与废话。',
    'traffic-hook-rescue': '从评论区挖真痛点，改出 3 组让人停下手指的真人开头。',
    'traffic-healing-voice': '装 1 次解锁声音工作室：降噪配乐、温润旁白与环境白噪音。',
    'commerce-product-photo': '手机实拍规划静物光影，精修锁死 Logo 并配自然软种草。',
    'commerce-landing-page': '用真实证据编排 7 段式成交长页，同步出海报与合规体检。',
    'commerce-course-kit': '提纲一键做成可改字 PPT，同步出齐作业纸与互动自测页。',
    'commerce-demo-support': '做成聚光引导演示短片，私域按手册温柔答疑不越界。'
  };

  const PILLAR_ICONS = {
    persona: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
    traffic: '<path d="M13 2L4.5 13H11l-1 9 8.5-11H12l1-9Z"/>',
    commerce: '<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>'
  };

  const state = {
    catalog: null,
    manifest: null,
    pillarsDoc: null,
    viralDoc: null,
    workbuddy: null,
    liveProbe: false,
    allSkills: [],
    skillById: {},
    chapterBySkillId: {},
    pillarBySkillId: {},
    manifestByKey: {},
    recipeById: {},
    recipes: [],
    viralById: {},
    viralPresets: [],
    viralArchetype: 'all', // all | A | B | C | D
    navFilter: 'all',      // all | persona | traffic | commerce | viral-templates | catalog
    selectFilter: 'all',   // all | workbench | persona | traffic | commerce | viral-templates | cat-doctors
    viewMode: 'curated',   // curated | catalog
    chapterChip: 'all',    // all | persona | traffic | commerce | cat-doctors
    query: '',
    basketIds: loadBasket(),
    lastCopiedCmd: '',
    drawerStack: [],
    toastTimer: null
  };

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function loadBasket() {
    try {
      const raw = localStorage.getItem(BASKET_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return ['help', '16', '11'];
  }

  function saveBasket() {
    try {
      localStorage.setItem(BASKET_KEY, JSON.stringify(state.basketIds));
    } catch (_) {}
    updateBasketBadges();
  }

  function showToast(msg) {
    const el = document.getElementById('tdToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function normalizeData(bundle) {
    state.catalog = bundle.catalog;
    state.manifest = bundle.manifest;
    state.pillarsDoc = bundle.pillars;
    state.viralDoc = bundle.viralTemplates || null;
    state.workbuddy = bundle.workbuddy;
    state.viralById = {};
    state.viralPresets = Array.isArray(state.viralDoc?.presets) ? state.viralDoc.presets : [];
    state.viralPresets.forEach((vp) => {
      state.viralById[vp.id] = vp;
    });

    state.manifestByKey = {};
    (state.manifest?.skills || []).forEach((ms) => {
      if (ms.id) state.manifestByKey[ms.id] = ms;
      if (ms.package === 'xyx-help') state.manifestByKey.help = ms;
    });

    state.allSkills = [];
    state.skillById = {};
    state.chapterBySkillId = {};
    state.pillarBySkillId = {};
    state.recipeById = {};
    state.recipes = [];

    const plainMap = state.pillarsDoc?.plainSummaries || {};

    // Helper
    if (state.catalog?.helper) {
      const h = {
        ...state.catalog.helper,
        lookupId: 'help',
        displayId: '管家',
        chapterId: 'workbench',
        chapterName: '总入口管家',
        pillarId: 'helper',
        plainSummary: plainMap.help || state.catalog.helper.what
      };
      state.skillById.help = h;
      state.chapterBySkillId.help = 'workbench';
      state.pillarBySkillId.help = 'helper';
      state.allSkills.push(h);
    }

    // 7 categories (01–42)
    (state.catalog?.categories || []).forEach((cat) => {
      (cat.skills || []).forEach((s) => {
        const enriched = {
          ...s,
          lookupId: s.id,
          displayId: s.id,
          chapterId: cat.id,
          chapterName: `${cat.numeral}、${cat.name}`,
          plainSummary: plainMap[s.id] || s.what
        };
        state.skillById[s.id] = enriched;
        state.chapterBySkillId[s.id] = cat.id;
        state.allSkills.push(enriched);
      });
    });

    // Doctors (D01, D02)
    const docCat = state.catalog?.doctors;
    if (docCat?.skills) {
      docCat.skills.forEach((s) => {
        const enriched = {
          ...s,
          lookupId: s.id,
          displayId: s.id,
          chapterId: 'cat-doctors',
          chapterName: docCat.title || '主理人诊断室',
          plainSummary: plainMap[s.id] || s.what
        };
        state.skillById[s.id] = enriched;
        state.chapterBySkillId[s.id] = 'cat-doctors';
        state.allSkills.push(enriched);
      });
    }

    // Pillars & Recipes
    (state.pillarsDoc?.pillars || []).forEach((p) => {
      (p.groups || []).forEach((g) => {
        (g.skillIds || []).forEach((sid) => {
          state.pillarBySkillId[sid] = p.id;
          if (state.skillById[sid]) {
            state.skillById[sid].pillarId = p.id;
            state.skillById[sid].pillarName = p.name;
          }
        });
      });

      (p.recipes || []).forEach((r) => {
        const enriched = {
          ...r,
          pillarId: p.id,
          pillarName: p.name,
          pillarGoal: p.goal,
          cover: RECIPE_COVERS[r.id] || r.backdrop,
          cardBlurb: RECIPE_BLURBS[r.id] || r.resultPromise
        };
        state.recipeById[r.id] = enriched;
        state.recipes.push(enriched);
      });
    });
  }

  function getManifestInfo(skill) {
    return state.manifestByKey[skill.lookupId] || null;
  }

  function isInstallable(skill) {
    const ms = getManifestInfo(skill);
    return Boolean(skill.state === 'open' || (ms && ms.downloadUrl) || (skill.state === 'builtin' && skill.package && !skill.package.includes(' ')));
  }

  function isDirectZip(skill) {
    const ms = getManifestInfo(skill);
    return Boolean(ms && ms.downloadUrl);
  }

  function buildDedupeInfo(ids) {
    const seen = new Map();
    const duplicates = [];
    ids.forEach((id) => {
      const s = state.skillById[id];
      if (!s || s.state === 'referral') return;
      const pkg = s.package;
      if (!pkg) return;
      if (seen.has(pkg)) {
        duplicates.push({ pkg, id: s.displayId, keptId: seen.get(pkg) });
      } else {
        seen.set(pkg, s.displayId);
      }
    });
    const packages = Array.from(seen.keys());
    const prefix = state.catalog?.brand?.commandPrefix || '请安装以下技能：';
    const command = packages.length ? `${prefix}${packages.join(' ')}` : '';
    return { packages, duplicates, command };
  }

  function updateBasketBadges() {
    const valid = state.basketIds.filter((id) => Boolean(state.skillById[id]));
    if (valid.length !== state.basketIds.length) {
      state.basketIds = valid;
    }
    const count = valid.length;
    const railBadge = document.getElementById('railBasketCount');
    const bannerBadge = document.getElementById('bannerBasketCount');
    const mFloatBadge = document.getElementById('mobileFloatCount');
    const mFloatDock = document.getElementById('mobileFloatDock');
    if (railBadge) {
      railBadge.textContent = String(count);
      railBadge.classList.toggle('is-empty', count === 0);
    }
    if (bannerBadge) bannerBadge.textContent = String(count);
    if (mFloatBadge) mFloatBadge.textContent = String(count);
    if (mFloatDock) mFloatDock.hidden = count === 0;
  }

  function toggleBasket(id, silent) {
    if (!state.skillById[id]) return;
    const idx = state.basketIds.indexOf(id);
    if (idx >= 0) {
      state.basketIds.splice(idx, 1);
      if (!silent) showToast(`已移出灵感篮：${state.skillById[id].name}`);
    } else {
      state.basketIds.push(id);
      if (!silent) showToast(`已收入灵感篮：${state.skillById[id].name}`);
    }
    saveBasket();
    renderSections();
    refreshOpenDrawerActions();
  }

  function addManyToBasket(ids) {
    let added = 0;
    ids.forEach((id) => {
      if (state.skillById[id] && !state.basketIds.includes(id)) {
        state.basketIds.push(id);
        added += 1;
      }
    });
    saveBasket();
    renderSections();
    refreshOpenDrawerActions();
    if (added > 0) {
      showToast(`已将 ${added} 间工坊加入灵感篮`);
    } else {
      showToast('这套工具里的能力都已在你的灵感篮中');
    }
  }

  function matchQuery(textParts) {
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = textParts.filter(Boolean).join(' ').toLowerCase();
    return q.split(/\s+/).every((tok) => hay.includes(tok));
  }

  function renderWorkbenchCard(card) {
    const pillCls = card.badgeTone === 'warm'
      ? 'td-card-pill td-card-pill-warm'
      : card.badgeTone === 'sage'
        ? 'td-card-pill td-card-pill-sage'
        : 'td-card-pill';

    const inBasket = card.kind === 'skill' && state.basketIds.includes(card.skillId);
    const dataAttr = card.kind === 'clinic'
      ? `data-open-clinic="1"`
      : `data-open-skill="${esc(card.skillId)}"`;

    return `
      <button type="button" class="td-photo-card" ${dataAttr}>
        <img class="td-photo-card-img" src="${esc(imgUrl(card.cover))}" alt="" loading="eager">
        <span class="td-photo-card-scrim" aria-hidden="true"></span>
        <div class="td-photo-card-top">
          <span class="td-card-pill">${esc(card.tag)}</span>
          <span class="${inBasket ? 'td-card-pill td-card-pill-sage' : pillCls}">${inBasket ? '已在灵感篮' : esc(card.badge)}</span>
        </div>
        <div class="td-photo-card-bottom">
          <div class="td-card-text">
            <div class="td-card-heading">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${card.icon}</svg>
              <strong>${esc(card.title)}</strong>
            </div>
            <p>${esc(card.sub)}</p>
          </div>
          <span class="td-card-arrow" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14">
              <path d="M6 14L14 6M8 6h6v6" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>
          </span>
        </div>
      </button>
    `;
  }

  function renderRecipeCard(r) {
    const stepIds = (r.combo || []).map((c) => c.id);
    const allIn = stepIds.length > 0 && stepIds.every((id) => state.basketIds.includes(id));
    const icon = PILLAR_ICONS[r.pillarId] || PILLAR_ICONS.persona;
    return `
      <button type="button" class="td-photo-card" data-open-recipe="${esc(r.id)}">
        <img class="td-photo-card-img" src="${esc(imgUrl(r.cover))}" alt="" loading="lazy">
        <span class="td-photo-card-scrim" aria-hidden="true"></span>
        <div class="td-photo-card-top">
          <span class="td-card-pill">${esc(r.scenarioTag)}</span>
          <span class="${allIn ? 'td-card-pill td-card-pill-sage' : 'td-card-pill'}">${allIn ? '已收齐' : `${stepIds.length} 步工具`}</span>
        </div>
        <div class="td-photo-card-bottom">
          <div class="td-card-text">
            <div class="td-card-heading">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>
              <strong>${esc(r.title)}</strong>
            </div>
            <p>${esc(r.cardBlurb || r.resultPromise)}</p>
          </div>
          <span class="td-card-arrow" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14">
              <path d="M6 14L14 6M8 6h6v6" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>
          </span>
        </div>
      </button>
    `;
  }

  function cleanCopy(str) {
    return String(str ?? '')
      .replace(/现成配方/g, '创作工具')
      .replace(/成品配方/g, '创作工具')
      .replace(/创作桌搭/g, '创作工具')
      .replace(/桌搭/g, '手账')
      .replace(/配方/g, '工具')
      .replace(/42\s*间工坊[＋+]2\s*间诊断室中文目录/g, '三大板块工坊与诊断室目录')
      .replace(/42\s*个包/g, '全部工具包')
      .replace(/42\s*间常规工坊编号/g, '三大板块常规目录')
      .replace(/42\s*号客服知识库草稿/g, '「私域有据助教」客服知识库草稿')
      .replace(/42\s*间/g, '三大板块')
      .replace(/四十二间/g, '三大板块');
  }

  function pillarLabelOf(s) {
    if (!s) return '灵感工坊';
    if (s.lookupId === 'help') return '领路管家';
    if (s.chapterId === 'cat-doctors') return '诊断室';
    if (s.pillarName) return s.pillarName;
    if (s.pillarId === 'persona') return '人设内容';
    if (s.pillarId === 'traffic') return '流量内容';
    if (s.pillarId === 'commerce') return '带货内容';
    return '灵感工坊';
  }

  function renderSkillCard(s) {
    const inBasket = state.basketIds.includes(s.lookupId);
    const isAudioShared = s.package === 'xyx-audio-studio';
    let stateLabel = '独立工坊';
    let stateCls = '';
    if (s.lookupId === 'help') {
      stateLabel = '建议先装';
      stateCls = 'is-clay';
    } else if (s.state === 'builtin') {
      stateLabel = '核心基座';
      stateCls = 'is-sage';
    } else if (s.state === 'referral') {
      stateLabel = '外站合作';
      stateCls = '';
    } else if (isAudioShared) {
      stateLabel = '一包六景';
      stateCls = 'is-sage';
    } else if (s.chapterId === 'cat-doctors') {
      stateLabel = '诊断室';
      stateCls = 'is-clay';
    }

    const dotCls = `td-pillar-dot is-${s.pillarId || 'persona'}`;
    const btnHtml = s.state === 'referral'
      ? `<span class="td-state-tag">查看配置</span>`
      : `<button type="button" class="td-add-mini ${inBasket ? 'is-in' : ''}" data-toggle-basket="${esc(s.lookupId)}">${inBasket ? '已在篮中' : '+ 灵感篮'}</button>`;

    return `
      <article class="td-skill-card" data-open-skill="${esc(s.lookupId)}" tabindex="0" role="button" aria-label="查看 ${esc(s.name)} 详情">
        <div class="td-skill-card-top">
          <span class="td-skill-id"><span class="${dotCls}"></span>${esc(pillarLabelOf(s))}</span>
          <span class="td-state-tag ${stateCls}">${esc(stateLabel)}</span>
        </div>
        <h3 class="td-skill-title">${esc(s.name)}</h3>
        <p class="td-skill-summary">${esc(cleanCopy(s.plainSummary))}</p>
        <div class="td-skill-foot">
          <span class="td-skill-pkg" title="${esc(s.package)}">${esc(s.package)}</span>
          ${btnHtml}
        </div>
      </article>
    `;
  }

  function renderChapterChips() {
    const chips = [
      { id: 'all', label: '全部板块' },
      { id: 'persona', label: '人设内容' },
      { id: 'traffic', label: '流量内容' },
      { id: 'commerce', label: '带货内容' },
      { id: 'cat-doctors', label: '诊断室' }
    ];
    return `
      <div class="td-chapter-chips" role="tablist" aria-label="三大板块筛选标签">
        ${chips.map((c) => `
          <button type="button" class="td-chip-btn ${state.chapterChip === c.id ? 'is-active' : ''}" data-chip="${esc(c.id)}" role="tab" aria-selected="${state.chapterChip === c.id}">
            ${esc(c.label)}
          </button>
        `).join('')}
      </div>
    `;
  }

  function getFilteredSkills() {
    const effFilter = state.selectFilter !== 'all' ? state.selectFilter : state.chapterChip;
    const hasQuery = state.query.trim().length > 0;
    return state.allSkills.filter((s) => {
      // 领路管家已在「核心工作台」首张大卡突出展示；无搜索且浏览「全部」时隐藏，保证下方 44 间（42+2）呈现整齐 11×4 零孤卡
      if (s.lookupId === 'help' && effFilter === 'all' && !hasQuery && state.viewMode === 'curated') {
        return false;
      }
      if (effFilter === 'workbench') {
        if (!['help', '16', 'D01', 'D02'].includes(s.lookupId)) return false;
      } else if (['persona', 'traffic', 'commerce'].includes(effFilter)) {
        if (s.pillarId !== effFilter) return false;
      } else if (effFilter.startsWith('cat-')) {
        if (s.chapterId !== effFilter) return false;
      }
      return matchQuery([
        s.displayId,
        s.name,
        s.package,
        s.what,
        s.plainSummary,
        s.scene,
        s.chapterName,
        s.pillarName
      ]);
    });
  }

  const VT_BACKDROPS = {
    V01: 'linear-gradient(168deg,#7A5C52 0%,#9A796B 48%,#523934 100%)',
    V02: 'linear-gradient(168deg,#C89E9A 0%,#B48182 52%,#764A52 100%)',
    V03: 'radial-gradient(circle at 50% 48%,rgba(255,244,232,0.88) 0%,rgba(255,232,216,0.22) 34%,#0D090B 66%)',
    V04: 'linear-gradient(168deg,#BA8D76 0%,#A37162 48%,#623C3A 100%)',
    V05: 'linear-gradient(168deg,#D4A8AE 0%,#B88490 50%,#7A4D58 100%)',
    V06: 'linear-gradient(168deg,#7E9985 0%,#5F7D6A 50%,#364A3E 100%)',
    V07: 'linear-gradient(168deg,#51454A 0%,#342B30 52%,#1B1519 100%)',
    V08: 'linear-gradient(168deg,#8EA792 0%,#6F8C78 52%,#3E5448 100%)',
    V09: 'linear-gradient(168deg,#9E8C8E 0%,#6F5E62 54%,#3B2F34 100%)',
    V10: 'linear-gradient(168deg,#C89C84 0%,#A97665 52%,#634039 100%)',
    V11: 'linear-gradient(168deg,#35262E 0%,#1E1419 56%,#0F0A0D 100%)',
    V12: 'linear-gradient(168deg,#C9876E 0%,#A36153 50%,#5C3332 100%)',
    V13: 'linear-gradient(168deg,#575B50 0%,#3D4039 54%,#23241F 100%)',
    V14: 'linear-gradient(168deg,#C9A2A8 0%,#A87985 50%,#6B4450 100%)',
    V15: 'linear-gradient(168deg,#7E9B84 0%,#5C7D68 50%,#354A3E 100%)',
    V16: 'linear-gradient(168deg,#B78B84 0%,#956867 52%,#563638 100%)',
    V17: 'linear-gradient(168deg,#A87282 0%,#7F4B5D 50%,#381C28 100%)',
    V18: 'linear-gradient(168deg,#CBB1AC 0%,#AA8988 52%,#684B4F 100%)',
  };

  const VT_ARCH_SHORT = {
    A: '双语大字',
    B: '招牌错落',
    C: '极简暗黑',
    D: '撞色胶囊',
  };

  function renderViralMockScreen(p, isLarge) {
    const bg = VT_BACKDROPS[p.id] || VT_BACKDROPS.V17;
    const fx = p.effects || {};
    const vig = fx.vignette ? Math.min(0.82, Math.max(0.18, Number(fx.vignette_strength || 0.3))) : 0;
    const subColor = p.subtitle_primary_color || '#FFFFFF';
    const subAccent = p.subtitle_secondary_color || '#FFE066';
    const t1Color = p.title_primary_color || '#FFFFFF';
    const t2Color = p.title_accent_color || '#FFE066';
    const isDarkBox = fx.pill_text_mode === 'subtitle_box';
    const isYellowCap = fx.pill_text_mode === 'yellow_capsule';

    let headerHtml = '';
    if (p.title_line1 || p.title_line2) {
      if (p.archetype === 'B') {
        headerHtml = `
          <div class="vt-head vt-head-b">
            <span class="vt-t1" style="color:${esc(t1Color)}">${esc(p.title_line1)}</span>
            <span class="vt-t2" style="color:${esc(t2Color)}">${esc(p.title_line2)}</span>
          </div>`;
      } else if (p.archetype === 'C') {
        headerHtml = `
          <div class="vt-head vt-head-c">
            <span class="vt-t1" style="color:${esc(t1Color)}">${esc(p.title_line1)}</span>
            <span class="vt-t2" style="color:${esc(t2Color)}">${esc(p.title_line2)}</span>
          </div>`;
      } else if (p.archetype === 'D') {
        headerHtml = `
          <div class="vt-head vt-head-d">
            <span class="vt-t1" style="color:${esc(t1Color)}">${esc(p.title_line1)}</span>
            <span class="vt-t2" style="color:${esc(t2Color)}">${esc(p.title_line2)}</span>
          </div>`;
      } else {
        headerHtml = `
          <div class="vt-head vt-head-a">
            <span class="vt-t1" style="color:${esc(t1Color)}">${esc(p.title_line1)}</span>
            <span class="vt-t2" style="color:${esc(t2Color)}">${esc(p.title_line2)}</span>
          </div>`;
      }
    }

    let subHtml = '';
    const subText = p.sample_sub || p.name;
    if (isYellowCap) {
      subHtml = `<div class="vt-sub-cap"><span>${esc(subText)}</span>${p.bilingual && p.sample_en ? `<small>${esc(p.sample_en)}</small>` : ''}</div>`;
    } else if (isDarkBox) {
      subHtml = `<div class="vt-sub-box" style="color:${esc(subColor)}">${esc(subText)}</div>`;
    } else if (fx.numbered_subtitles) {
      subHtml = `<div class="vt-sub-num" style="color:${esc(subColor)}"><b style="color:${esc(subAccent)}">${esc(subText.slice(0, 2))}</b>${esc(subText.slice(2))}</div>`;
    } else if (p.bilingual && p.sample_en) {
      subHtml = `<div class="vt-sub-bi"><span style="color:${esc(subColor)}">${esc(subText)}</span><small>${esc(p.sample_en)}</small></div>`;
    } else if (p.archetype === 'C') {
      subHtml = `<div class="vt-sub-min" style="color:${esc(subColor)}">${esc(subText)}</div>`;
    } else {
      subHtml = `<div class="vt-sub-bold" style="color:${esc(subColor)}">${esc(subText)}</div>`;
    }

    const tags = [];
    if (fx.spotlight) tags.push('<span class="vt-fx-dot" title="含圆形聚光转场">聚光</span>');
    if (fx.end_card) tags.push('<span class="vt-fx-dot" title="含片尾关注卡">关注卡</span>');
    if (fx.comment_sticker) tags.push('<span class="vt-fx-dot" title="含评论授权贴片">贴片</span>');
    if (fx.vignette && fx.vignette_strength >= 0.5) tags.push('<span class="vt-fx-dot" title="强暗角聚焦">强暗角</span>');

    return `
      <div class="vt-screen ${isLarge ? 'is-large' : ''} is-arch-${esc(p.archetype)}" style="background:${bg}">
        <img class="vt-bg-img" src="${esc(imgUrl(`assets/viral-covers/${p.id}.jpg`))}" alt="" loading="${isLarge ? 'eager' : 'lazy'}">
        <span class="vt-photo-scrim" aria-hidden="true"></span>
        ${fx.spotlight ? '<span class="vt-spotlight-ring" aria-hidden="true"></span>' : ''}
        ${vig > 0 ? `<span class="vt-vignette" style="box-shadow:inset 0 0 ${isLarge ? 72 : 34}px ${isLarge ? 24 : 11}px rgba(14,8,12,${vig})" aria-hidden="true"></span>` : ''}
        <div class="vt-screen-top">
          <span class="vt-id-pill">${esc(p.id)}</span>
          ${tags.join('')}
        </div>
        ${headerHtml}
        ${fx.comment_sticker ? '<span class="vt-sticker" aria-hidden="true">观众留言贴片区</span>' : ''}
        <div class="vt-screen-foot">
          ${subHtml}
          ${fx.end_card ? '<span class="vt-endcard-mini" aria-hidden="true">◉ 关注</span>' : ''}
        </div>
      </div>
    `;
  }

  function renderViralCard(p) {
    return `
      <button type="button" class="vt-card" data-open-viral="${esc(p.id)}" aria-label="查看 ${esc(p.id)} ${esc(p.name)} 模板详情">
        ${renderViralMockScreen(p, false)}
        <div class="vt-card-meta">
          <div class="vt-card-toprow">
            <span class="vt-arch-pill is-${esc(p.archetype)}">版式 ${esc(p.archetype)} · ${esc(VT_ARCH_SHORT[p.archetype] || '')}</span>
            <span class="vt-dur">${esc(p.target_duration_sec)}s</span>
          </div>
          <strong class="vt-card-title">${esc(p.name)}</strong>
          <span class="vt-card-theme">${esc(p.theme)}</span>
        </div>
      </button>
    `;
  }

  function getFilteredViralPresets() {
    if (!state.viralPresets.length) return [];
    return state.viralPresets.filter((p) => {
      if (state.viralArchetype !== 'all' && p.archetype !== state.viralArchetype) return false;
      const sk = state.viralDoc?.skeletons?.[p.skeleton];
      return matchQuery([
        '爆款流量模板', '口播', '竖屏', '模板',
        p.id, p.name, p.theme, p.scene_hint, p.title_line1, p.title_line2,
        (p.aliases || []).join(' '), sk?.name, (sk?.beats || []).join(' '),
      ]);
    });
  }

  function renderViralSection(isSolo) {
    if (!state.viralDoc || !state.viralPresets.length) return { html: '', count: 0 };
    const matched = getFilteredViralPresets();
    if (!matched.length && !isSolo && state.viralArchetype === 'all') return { html: '', count: 0 };

    const archTabs = [
      { id: 'all', label: '全部版式' },
      { id: 'A', label: '版式 A 双语大字' },
      { id: 'B', label: '版式 B 招牌错落' },
      { id: 'C', label: '版式 C 极简暗黑' },
      { id: 'D', label: '版式 D 撞色胶囊' },
    ];
    const dlUrl = state.viralDoc.downloadUrl || 'assets/packages/xyx-viral-templates.zip';

    const bodyHtml = matched.length
      ? `<div class="vt-grid">${matched.map(renderViralCard).join('')}</div>`
      : `<div class="td-empty" style="padding:32px 20px"><h3>当前筛选下没有匹配的口播模板</h3><p>切换回「全部版式」或清空搜索词试试。</p></div>`;

    const html = `
      <section class="td-section" id="sec-viral-templates">
        <div class="td-section-head">
          <div class="td-section-title-group">
            <h2>${esc(state.viralDoc.name || '爆款流量模板')}</h2>
            <p class="td-section-desc">${esc(state.viralDoc.goal || '可直接套拍的竖屏口播版式与分秒骨架，自带合规体检')}</p>
          </div>
          <a class="td-section-action vt-dl-link" href="${esc(dlUrl)}" download>下载模板工具包 (.zip)</a>
        </div>
        <div class="td-chapter-chips vt-arch-chips" role="tablist" aria-label="口播模板版式筛选">
          ${archTabs.map((t) => `
            <button type="button" class="td-chip-btn ${state.viralArchetype === t.id ? 'is-active' : ''}" data-viral-arch="${esc(t.id)}" role="tab" aria-selected="${state.viralArchetype === t.id}">
              ${esc(t.label)}
            </button>
          `).join('')}
        </div>
        ${bodyHtml}
      </section>
    `;
    return { html, count: matched.length };
  }

  function renderSections() {
    const root = document.getElementById('tdSections');
    const countEl = document.getElementById('resultCount');
    if (!root || !state.pillarsDoc) return;

    const select = state.selectFilter;
    const isChapterSelect = select.startsWith('cat-');
    const showCurated = state.viewMode === 'curated' && !isChapterSelect;

    let html = '';
    let visibleRecipes = 0;
    let visibleViral = 0;
    let visibleWorkshops = 0;

    if (showCurated) {
      // 1. 核心工作台
      if (select === 'all' || select === 'workbench') {
        const wb = WORKBENCH_CARDS.filter((c) => {
          const refSkill = c.kind === 'skill' ? state.skillById[c.skillId] : null;
          return matchQuery([c.title, c.sub, c.tag, refSkill?.package, refSkill?.what, c.kind === 'clinic' ? 'D01 D02 诊断 体检 钩子' : '']);
        });
        if (wb.length) {
          html += `
            <section class="td-section" id="sec-workbench">
              <div class="td-section-head">
                <div class="td-section-title-group">
                  <h2>核心工作台</h2>
                  <p class="td-section-desc">第一次来先装总管家、做一次体检、锁好专属视觉。</p>
                </div>
              </div>
              <div class="td-grid-workbench">${wb.map(renderWorkbenchCard).join('')}</div>
            </section>
          `;
        }
      }

      // 2. 前三大板块 × 4 套创作工具
      (state.pillarsDoc.pillars || []).forEach((p) => {
        if (select !== 'all' && select !== p.id) return;
        const matched = (p.recipes || []).map((r) => state.recipeById[r.id]).filter((r) => {
          const comboText = (r.combo || []).map((step) => `${step.id} ${step.step} ${state.skillById[step.id]?.name || ''} ${state.skillById[step.id]?.package || ''}`).join(' ');
          return matchQuery([p.name, p.goal, r.title, r.resultPromise, r.scenarioTag, comboText]);
        });
        if (!matched.length) return;
        visibleRecipes += matched.length;
        html += `
          <section class="td-section" id="sec-${esc(p.id)}">
            <div class="td-section-head">
              <div class="td-section-title-group">
                <h2>${esc(p.name)}</h2>
                <p class="td-section-desc">${esc(p.goal)}</p>
              </div>
              <button type="button" class="td-section-action" data-filter-pillar-catalog="${esc(p.id)}">查看本板块全部工具</button>
            </div>
            <div class="td-grid-recipes">${matched.map(renderRecipeCard).join('')}</div>
          </section>
        `;
      });

      // 3. 第四板块：爆款流量模板（18 个竖屏口播预设）
      if (select === 'all' || select === 'viral-templates') {
        const vtRes = renderViralSection(select === 'viral-templates');
        html += vtRes.html;
        visibleViral = vtRes.count;
      }
    }

    // 全部工具列表（当仅筛选爆款流量模板时不混杂其余技能）
    const skills = select === 'viral-templates' ? [] : getFilteredSkills();
    visibleWorkshops = skills.length;

    const catalogTitle = select === 'cat-doctors'
      ? '主理人诊断室'
      : select === 'persona'
        ? '人设内容 · 配套工具'
        : select === 'traffic'
          ? '流量内容 · 配套工具'
          : select === 'commerce'
            ? '带货内容 · 配套工具'
            : '全部单项工具';

    const showCatalogSection = skills.length > 0;
    if (showCatalogSection) {
      html += `
        <section class="td-section" id="sec-catalog">
          <div class="td-section-head">
            <div class="td-section-title-group">
              <h2>${esc(catalogTitle)}</h2>
              <p class="td-section-desc">点任意卡片看场景、准备材料与安全边界，可按需单个收入灵感篮。</p>
            </div>
          </div>
          ${select === 'all' ? renderChapterChips() : ''}
          <div class="td-grid-workshops">${skills.map(renderSkillCard).join('')}</div>
        </section>
      `;
    }

    if (!html) {
      html = `
        <div class="td-empty">
          <h3>没有找到匹配的工具</h3>
          <p>试试换个关键词（如「小红书」「播客」「暗角」「胶囊」），或者先回到全部内容慢慢逛。</p>
          <button type="button" class="td-btn-primary" id="emptyResetBtn">重置筛选条件</button>
        </div>
      `;
    }

    root.innerHTML = html;

    if (countEl) {
      if (select === 'viral-templates') {
        countEl.textContent = `爆款流量模板 · ${visibleViral} 个`;
      } else if (showCurated && visibleRecipes > 0 && !state.query.trim() && select === 'all') {
        countEl.textContent = `四大板块 · ${visibleRecipes} 工具 · ${visibleViral} 模板`;
      } else if (showCurated && (visibleRecipes > 0 || visibleViral > 0)) {
        const parts = [];
        if (visibleRecipes > 0) parts.push(`${visibleRecipes} 套创作工具`);
        if (visibleViral > 0) parts.push(`${visibleViral} 个口播模板`);
        if (visibleWorkshops > 0) parts.push(`${visibleWorkshops} 项单项`);
        countEl.textContent = parts.join(' / ');
      } else {
        countEl.textContent = `共匹配 ${visibleWorkshops} 项工具`;
      }
    }
  }

  function renderMobileCovers() {
    const root = document.getElementById('mobileCoverView');
    if (!root || !state.pillarsDoc) return;
    const pillars = state.pillarsDoc.pillars || [];
    const totalTools = pillars.reduce((sum, p) => sum + ((p.recipes || []).length), 0);
    const viralCount = state.viralPresets.length;

    const cardsHtml = pillars.map((p) => {
      const badge = cleanCopy(p.badge || `${p.name} · ${(p.recipes || []).length} 套创作工具`);
      const desc = cleanCopy(p.coverSubtitle || p.goal || '');
      const title = `${p.numeral ? `${p.numeral}、` : ''}${p.name}`;
      return `
        <button type="button" class="td-m-cover-card" data-m-enter-pillar="${esc(p.id)}">
          <img class="td-m-cover-img" src="${esc(imgUrl(p.coverImage || ''))}" alt="" loading="eager">
          <span class="td-m-cover-scrim" aria-hidden="true"></span>
          <div class="td-m-cover-content">
            <span class="td-m-cover-badge">${esc(badge)}</span>
            <div class="td-m-cover-bottom">
              <div class="td-m-cover-copy">
                <h2>${esc(title)}</h2>
                <p>${esc(desc)}</p>
              </div>
              <span class="td-m-enter-pill">看工具 →</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    const viralHtml = viralCount ? `
      <button type="button" class="td-m-cover-card is-viral" data-m-enter-pillar="viral-templates">
        <div class="td-m-cover-collage" aria-hidden="true">
          <div class="td-m-mini-phone is-p1"><img src="${esc(imgUrl('assets/viral-covers/V04.jpg'))}" alt="" loading="eager"><span>V04</span></div>
          <div class="td-m-mini-phone is-p2"><img src="${esc(imgUrl('assets/viral-covers/V17.jpg'))}" alt="" loading="eager"><span>V17</span></div>
          <div class="td-m-mini-phone is-p3"><img src="${esc(imgUrl('assets/viral-covers/V14.jpg'))}" alt="" loading="eager"><span>V14</span></div>
        </div>
        <span class="td-m-cover-scrim" aria-hidden="true"></span>
        <div class="td-m-cover-content">
          <span class="td-m-cover-badge">竖屏口播 · ${viralCount} 套模板</span>
          <div class="td-m-cover-bottom">
            <div class="td-m-cover-copy">
              <h2>四、${esc(state.viralDoc?.name || '爆款流量模板')}</h2>
              <p>${esc(state.viralDoc?.goal || '可直接套拍的竖屏口播版式与分秒骨架，自带合规体检')}</p>
            </div>
            <span class="td-m-enter-pill">看模板 →</span>
          </div>
        </div>
      </button>
    ` : '';

    root.innerHTML = `
      <div class="td-m-home-intro">
        <p class="td-m-home-prompt">今天想先做出哪一类作品？</p>
        <span class="td-m-home-count">${pillars.length + (viralCount ? 1 : 0)} 大板块 · ${totalTools} 工具 · ${viralCount} 模板</span>
      </div>
      ${cardsHtml}
      ${viralHtml}
      <div class="td-m-concierge">
        <div class="td-m-concierge-copy">
          <strong>第一次来，拿不准从哪套开始？</strong>
          <span>把你的账号情况告诉管家，帮你挑最合适的工具</span>
        </div>
        <button type="button" class="td-m-concierge-btn" data-open-skill="help">装领路管家</button>
      </div>
    `;
  }

  function syncNavUI() {
    document.querySelectorAll('#railPrimaryNav .td-rail-btn[data-nav]').forEach((btn) => {
      const active = btn.dataset.nav === state.navFilter;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const isMobileHome = state.navFilter === 'all' && state.selectFilter === 'all' && state.viewMode === 'curated' && !state.query.trim();
    const appEl = document.getElementById('tdApp');
    if (appEl) {
      appEl.dataset.mFilter = state.selectFilter !== 'all' ? state.selectFilter : (state.navFilter === 'catalog' ? 'catalog' : 'all');
      appEl.dataset.mQuery = state.query.trim() ? '1' : '0';
      appEl.dataset.mHome = isMobileHome ? '1' : '0';
    }
    const mFloatDock = document.getElementById('mobileFloatDock');
    if (mFloatDock) {
      mFloatDock.hidden = isMobileHome || state.basketIds.length === 0;
    }

    const subTitle = document.getElementById('mobileSubTitle');
    if (subTitle) {
      const titleMap = {
        persona: '一、人设内容',
        traffic: '二、流量内容',
        commerce: '三、带货内容',
        'viral-templates': '四、爆款流量模板',
        workbench: '核心工作台',
        'cat-doctors': '主理人诊断室'
      };
      if (state.query.trim()) subTitle.textContent = '搜索结果';
      else if (titleMap[state.selectFilter]) subTitle.textContent = titleMap[state.selectFilter];
      else if (state.viewMode === 'catalog') subTitle.textContent = '全部单项工具';
      else subTitle.textContent = '小野心';
    }

    const selectEl = document.getElementById('categorySelect');
    if (selectEl && selectEl.value !== state.selectFilter) {
      selectEl.value = state.selectFilter;
    }

    document.querySelectorAll('.td-seg-btn[data-mode]').forEach((btn) => {
      const active = btn.dataset.mode === state.viewMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function setDrawerOpen(open) {
    const backdrop = document.getElementById('detailBackdrop');
    const drawer = document.getElementById('detailDrawer');
    if (!backdrop || !drawer) return;
    backdrop.hidden = !open;
    drawer.hidden = !open;
    if (!open) state.drawerStack = [];
    document.body.style.overflow = (open || !document.getElementById('basketDrawer').hidden || !document.getElementById('qrModal').hidden) ? 'hidden' : '';
  }

  function openRecipeDrawer(recipeId, push) {
    const r = state.recipeById[recipeId];
    if (!r) return;
    const entry = { type: 'recipe', id: recipeId };
    if (push) state.drawerStack.push(entry);
    else state.drawerStack = [entry];
    renderActiveDrawer();
    setDrawerOpen(true);
  }

  function openSkillDrawer(skillId, push) {
    if (!state.skillById[skillId]) return;
    const entry = { type: 'skill', id: skillId };
    if (push) state.drawerStack.push(entry);
    else state.drawerStack = [entry];
    renderActiveDrawer();
    setDrawerOpen(true);
  }

  function openClinicDrawer() {
    state.drawerStack = [{ type: 'clinic' }];
    renderActiveDrawer();
    setDrawerOpen(true);
  }

  function openViralDrawer(viralId) {
    if (!state.viralById[viralId]) return;
    state.drawerStack = [{ type: 'viral', id: viralId }];
    renderActiveDrawer();
    setDrawerOpen(true);
  }

  function refreshOpenDrawerActions() {
    if (!document.getElementById('detailDrawer').hidden && state.drawerStack.length) {
      renderActiveDrawer();
    }
  }

  function renderActiveDrawer() {
    const box = document.getElementById('detailContent');
    const current = state.drawerStack[state.drawerStack.length - 1];
    if (!box || !current) return;
    const canBack = state.drawerStack.length > 1;
    const backBtn = canBack ? `<button type="button" class="td-back-link" id="drawerBackBtn">← 返回上一步</button>` : `<span></span>`;

    if (current.type === 'viral') {
      const p = state.viralById[current.id];
      const arch = state.viralDoc?.archetypes?.[p.archetype] || {};
      const sk = state.viralDoc?.skeletons?.[p.skeleton] || {};
      const dlUrl = state.viralDoc?.downloadUrl || 'assets/packages/xyx-viral-templates.zip';
      const absZipUrl = new URL(dlUrl, window.location.href).href;
      const fx = p.effects || {};
      const fxLabels = [];
      if (fx.spotlight) fxLabels.push('黑底圆形聚光转场');
      if (fx.vignette) fxLabels.push(`暗角聚焦（强度 ${fx.vignette_strength ?? 0.3}）`);
      if (fx.comment_sticker) fxLabels.push('观众留言贴片区');
      if (fx.numbered_subtitles) fxLabels.push('编号高亮字幕');
      if (fx.pill_text_mode === 'yellow_capsule') fxLabels.push('黄底黑字胶囊字幕');
      else if (fx.pill_text_mode === 'subtitle_box') fxLabels.push('半透明暗底字幕框');
      if (fx.end_card) fxLabels.push(`片尾关注卡（${fx.end_card_text || '点赞 · 关注 · 收藏'}）`);
      const beatsText = (sk.beats || []).map((b, i) => `  ${i + 1}. ${b}`).join('\n');
      const promptLines = [
        `请按「小野心 · 爆款流量模板 ${p.id}（${p.name}）」帮我制作一条约 ${p.target_duration_sec} 秒的竖屏口播内容。`,
        `如果当前环境已安装 xyx-viral-templates 技能，直接调用 ${p.id}；如果未安装，可先从 ${absZipUrl} 下载解压安装；若当前云电脑无法下载外部 zip，请不要停下来问我要模板文件，直接严格按下方内置规范执行：`,
        '',
        '【内置版式规范】',
        `- 模板编号：${p.id} · ${p.name}`,
        `- 主题与时长：${p.theme} ｜ 约 ${p.target_duration_sec} 秒 ｜ 1080×1920（9:16 竖屏）`,
        `- 视觉版式：版式 ${p.archetype}（${arch.name || ''}）`,
      ];
      if (p.title_line1 || p.title_line2) {
        promptLines.push(`- 顶部标题：主标「${p.title_line1 || ''}」（${p.title_primary_color || '#FFFFFF'}） / 副标「${p.title_line2 || ''}」（${p.title_accent_color || '#F7D94C'}）`);
      }
      promptLines.push(`- 字幕规范：${p.bilingual ? '中英双语居中字幕' : '中文重点字幕'}（主色 ${p.subtitle_primary_color || '#FFFFFF'}，强调色 ${p.subtitle_secondary_color || '#FFE066'}）`);
      promptLines.push(fxLabels.length ? `- 画面特效：${fxLabels.join('、')}` : '- 画面特效：自然干净无重特效');
      promptLines.push(`- 推荐景别：${p.scene_hint || '自然光竖屏半身近景'}`);
      if (beatsText) promptLines.push(`- 分秒口播骨架（${sk.name || ''}）：\n${beatsText}`);
      promptLines.push(`- 合规提醒：${p.compliance_notes || '避免玄学断言、绝对期限承诺与诱导刷评。'}`);
      promptLines.push(
        '',
        '【请直接输出】',
        '1. 分秒口播逐字稿（含停顿与画面动作提示）',
        '2. 封面标题与排版参数（按上述颜色与版式）',
        '3. 字幕文件（SRT 格式，按口播节奏断句）',
        '4. 可直接套拍/合成的执行方案（若用户未提供原片且需要生视频积分，先出稿+封面+字幕并确认后再生成成片）'
      );
      const promptCmd = promptLines.join('\n');

      box.innerHTML = `
        <div class="td-drawer-head">
          <div>
            <span class="td-state-tag is-clay">爆款流量模板 · ${esc(p.id)} · 版式 ${esc(p.archetype)}</span>
            <h2 id="detailTitle" style="margin-top:6px">${esc(p.name)}</h2>
            <p class="td-drawer-sub">${esc(arch.name || '')}</p>
          </div>
          <button type="button" class="td-close-btn" id="detailCloseBtn" aria-label="关闭详情">×</button>
        </div>
        <div class="td-drawer-scroll">
          <div class="vt-drawer-preview">
            ${renderViralMockScreen(p, true)}
          </div>
          <div class="td-meta-strip">
            <span class="td-meta-pill">约 ${esc(p.target_duration_sec)} 秒</span>
            <span class="td-meta-pill">${esc(p.theme)}</span>
            <span class="td-meta-pill">1080×1920 竖屏</span>
            ${p.bilingual ? '<span class="td-meta-pill">中英双语字幕</span>' : ''}
            ${p.effects?.spotlight ? '<span class="td-meta-pill">黑底圆形聚光</span>' : ''}
            ${p.effects?.end_card ? '<span class="td-meta-pill">片尾关注卡</span>' : ''}
          </div>
          ${sk.beats?.length ? `
            <div class="td-info-card">
              <h3>分秒口播骨架 · ${esc(sk.name || '')}</h3>
              <ol class="vt-beats">${sk.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>
            </div>
          ` : ''}
          <div class="td-info-card">
            <h3>推荐拍摄场景</h3>
            <p>${esc(p.scene_hint || '自然光竖屏半身近景')}</p>
          </div>
          <div class="td-info-card is-honey">
            <h3>合规提醒</h3>
            <p>${esc(p.compliance_notes || '避免玄学断言、绝对期限承诺与诱导刷评。')}</p>
          </div>
          <div class="td-info-card is-sage">
            <h3>套用指令（已内置完整版式规范与 .zip 地址）</h3>
            <p style="margin-bottom:8px">粘贴进 WorkBuddy 即可直接开做；即使云电脑未安装模板包，也不会再停下来问你要文件。</p>
            <pre class="vt-prompt-preview">${esc(promptCmd)}</pre>
          </div>
        </div>
        <div class="td-drawer-foot">
          <button type="button" class="td-btn-primary td-btn-block" id="drawerCopyCmdBtn" data-cmd="${esc(promptCmd)}">一键复制完整口令（免传文件）</button>
          <div class="td-foot-row">
            <a class="td-btn-soft" href="${esc(dlUrl)}" download>下载模板工具包 (.zip)</a>
            <button type="button" class="td-btn-soft" id="drawerOpenQrBtn">WorkBuddy 扫码</button>
          </div>
        </div>
      `;
      return;
    }

    if (current.type === 'recipe') {
      const r = state.recipeById[current.id];
      const stepIds = (r.combo || []).map((c) => c.id);
      const dedupe = buildDedupeInfo(stepIds);
      const allIn = stepIds.every((id) => state.basketIds.includes(id));

      box.innerHTML = `
        <div class="td-drawer-hero">
          <img src="${esc(imgUrl(r.cover))}" alt="">
          <div class="td-drawer-hero-scrim">
            <div class="td-drawer-hero-top">
              ${backBtn}
              <button type="button" class="td-hero-close" id="detailCloseBtn" aria-label="关闭详情">×</button>
            </div>
            <div class="td-drawer-hero-copy">
              <span class="td-card-pill td-card-pill-warm">${esc(r.pillarName)} · ${esc(r.scenarioTag)}</span>
              <h2 id="detailTitle">${esc(r.title)}</h2>
              <p>${esc(r.specimenLabel || '')}</p>
            </div>
          </div>
        </div>
        <div class="td-drawer-scroll">
          <div class="td-info-card">
            <h3>这套工具能帮你做出什么</h3>
            <p>${esc(r.cardBlurb || r.resultPromise)}</p>
          </div>
          <div>
            <h3 style="margin:0 0 10px;font-size:13px;color:var(--xyx-ink-2);font-weight:700">搭配步骤（点击可查看单间工坊）</h3>
            <div class="td-step-list">
              ${(r.combo || []).map((step, i) => {
                const s = state.skillById[step.id];
                return `
                  <button type="button" class="td-step-item" data-drill-skill="${esc(step.id)}">
                    <span class="td-step-num">${i + 1}</span>
                    <span class="td-step-copy">
                      <strong>${esc(s ? s.name : step.id)}</strong>
                      <span>${esc(cleanCopy(s?.plainSummary || ''))}</span>
                    </span>
                    <span class="td-step-role">${esc(step.step)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          <div class="td-info-card is-honey">
            <h3>整套安装口令（已自动去重）</h3>
            <p>${esc(dedupe.command)}</p>
          </div>
        </div>
        <div class="td-drawer-foot">
          <button type="button" class="td-btn-primary td-btn-block" id="drawerCopyCmdBtn" data-cmd="${esc(dedupe.command)}">一键复制整套工具口令</button>
          <div class="td-foot-row">
            <button type="button" class="td-btn-soft ${allIn ? 'is-sage' : ''}" id="drawerAddRecipeBtn" data-ids="${esc(stepIds.join(','))}">${allIn ? '✓ 整套已在灵感篮' : '整套加入灵感篮'}</button>
            <button type="button" class="td-btn-soft" id="drawerOpenQrBtn">WorkBuddy 扫码</button>
          </div>
        </div>
      `;
      return;
    }

    if (current.type === 'clinic') {
      const d1 = state.skillById.D01;
      const d2 = state.skillById.D02;
      const ids = ['D01', 'D02'];
      const dedupe = buildDedupeInfo(ids);
      box.innerHTML = `
        <div class="td-drawer-hero">
          <img src="${esc(imgUrl('assets/editorial/tools-doctor.jpg'))}" alt="">
          <div class="td-drawer-hero-scrim">
            <div class="td-drawer-hero-top">
              ${backBtn}
              <button type="button" class="td-hero-close" id="detailCloseBtn" aria-label="关闭详情">×</button>
            </div>
            <div class="td-drawer-hero-copy">
              <span class="td-card-pill td-card-pill-sage">上下游串联双诊室</span>
              <h2 id="detailTitle">主理人诊断室</h2>
              <p>先定清体面变现路径，再把单篇前 3 秒钩子磨亮</p>
            </div>
          </div>
        </div>
        <div class="td-drawer-scroll">
          <div class="td-info-card">
            <h3>为什么推荐先诊断再动笔</h3>
            <p>很多创作者卡在“文采不错却没人买单”。两间诊断室帮你把顺序理顺：先在 D01 拿到 5 行定位交接底卡，再贴进 D02 体检单篇稿件，避免在错方向上反复返工。</p>
          </div>
          <div class="td-step-list">
            ${[d1, d2].filter(Boolean).map((s, idx) => `
              <button type="button" class="td-step-item" data-drill-skill="${esc(s.lookupId)}">
                <span class="td-step-num">${idx + 1}</span>
                <span class="td-step-copy">
                  <strong>${esc(s.name)}</strong>
                  <span>${esc(cleanCopy(s.plainSummary))}</span>
                </span>
                <span class="td-step-role">${idx === 0 ? '先做体检' : '再磨开头'}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="td-drawer-foot">
          <button type="button" class="td-btn-primary td-btn-block" id="drawerCopyCmdBtn" data-cmd="${esc(dedupe.command)}">复制两间诊断室安装口令</button>
          <div class="td-foot-row">
            <button type="button" class="td-btn-soft" id="drawerAddRecipeBtn" data-ids="D01,D02">两间一起加入灵感篮</button>
            <button type="button" class="td-btn-soft" id="drawerOpenQrBtn">WorkBuddy 扫码</button>
          </div>
        </div>
      `;
      return;
    }

    // Single Skill / Helper
    const s = state.skillById[current.id];
    const ms = getManifestInfo(s);
    const inBasket = state.basketIds.includes(s.lookupId);
    const heroImg = s.lookupId === 'help'
      ? 'assets/editorial/tools-concierge.jpg'
      : s.lookupId === '16'
        ? 'assets/editorial/pillar-1-persona.jpg'
        : s.pillarId === 'traffic'
          ? 'assets/editorial/pillar-2-traffic.jpg'
          : s.pillarId === 'commerce'
            ? 'assets/editorial/pillar-3-commerce.jpg'
            : 'assets/editorial/tools-brand-home.jpg';
    const cmd = s.state !== 'referral' ? buildDedupeInfo([s.lookupId]).command : '';
    const isAudioShared = s.package === 'xyx-audio-studio';

    box.innerHTML = `
      <div class="td-drawer-hero">
        <img src="${esc(imgUrl(heroImg))}" alt="">
        <div class="td-drawer-hero-scrim">
          <div class="td-drawer-hero-top">
            ${backBtn}
            <button type="button" class="td-hero-close" id="detailCloseBtn" aria-label="关闭详情">×</button>
          </div>
          <div class="td-drawer-hero-copy">
            <span class="td-card-pill">${esc(pillarLabelOf(s))}</span>
            <h2 id="detailTitle">${esc(s.name)}</h2>
            <p>${esc(s.package)}</p>
          </div>
        </div>
      </div>
      <div class="td-drawer-scroll">
        <div class="td-meta-strip">
          ${s.version ? `<span class="td-meta-pill">版本 v${esc(s.version)}</span>` : ''}
          ${s.releasedAt ? `<span class="td-meta-pill">${esc(s.releasedAt)}</span>` : ''}
          ${s.pillarName ? `<span class="td-meta-pill">${esc(s.pillarName)}</span>` : ''}
          ${isAudioShared ? `<span class="td-meta-pill" style="background:var(--xyx-sage-soft);color:var(--xyx-sage)">声音工作室一包多景</span>` : ''}
        </div>
        <div class="td-info-card">
          <h3>能帮你做什么</h3>
          <p>${esc(cleanCopy(s.what))}</p>
        </div>
        ${s.builtinNote ? `<div class="td-info-card is-sage"><h3>核心基座说明</h3><p>${esc(cleanCopy(s.builtinNote))}</p></div>` : ''}
        <div class="td-info-card">
          <h3>真实适用场景</h3>
          <p>${esc(cleanCopy(s.scene))}</p>
        </div>
        <div class="td-info-card">
          <h3>开工前准备</h3>
          <p>${esc(cleanCopy(s.prepare))}</p>
        </div>
        <div class="td-info-card is-honey">
          <h3>边界提醒</h3>
          <p>${esc(cleanCopy(s.reminder))}</p>
        </div>
      </div>
      <div class="td-drawer-foot">
        ${s.state === 'referral'
          ? `<a class="td-btn-primary td-btn-block" href="${esc(s.referral?.ctaHref || 'compass.html#dim-02')}">${esc(s.referral?.ctaText || '查看接入配置说明')}</a>`
          : `
            <button type="button" class="td-btn-primary td-btn-block" id="drawerCopyCmdBtn" data-cmd="${esc(cmd)}">复制安装口令</button>
            <div class="td-foot-row">
              <button type="button" class="td-btn-soft ${inBasket ? 'is-sage' : ''}" id="drawerToggleBasketBtn" data-id="${esc(s.lookupId)}">${inBasket ? '✓ 已在灵感篮' : '+ 加入灵感篮'}</button>
              ${ms?.downloadUrl ? `<a class="td-btn-soft" href="${esc(ms.downloadUrl)}" download>下载 .zip</a>` : `<a class="td-btn-soft" href="${esc(s.actionHref || 'compass.html#dim-01')}">${esc(s.actionLabel || '进入体验')}</a>`}
            </div>
          `}
      </div>
    `;
  }

  function setBasketOpen(open) {
    const backdrop = document.getElementById('basketBackdrop');
    const drawer = document.getElementById('basketDrawer');
    if (!backdrop || !drawer) return;
    if (open) renderBasket();
    backdrop.hidden = !open;
    drawer.hidden = !open;
    document.body.style.overflow = (open || !document.getElementById('detailDrawer').hidden || !document.getElementById('qrModal').hidden) ? 'hidden' : '';
  }

  function renderBasket() {
    const list = document.getElementById('basketList');
    const dedupeEl = document.getElementById('basketDedupeNote');
    const previewEl = document.getElementById('basketCmdPreview');
    const copyBtn = document.getElementById('basketCopyBtn');
    if (!list) return;

    if (!state.basketIds.length) {
      list.innerHTML = `<div class="td-empty" style="padding:36px 18px"><h3>灵感篮还是空的</h3><p>点开任意工具卡片，把你眼下需要的先装进来吧。</p></div>`;
      dedupeEl.hidden = true;
      previewEl.hidden = true;
      copyBtn.disabled = true;
      return;
    }

    copyBtn.disabled = false;
    list.innerHTML = state.basketIds.map((id) => {
      const s = state.skillById[id];
      if (!s) return '';
      return `
        <div class="td-basket-item">
          <div>
            <strong>${esc(s.name)}</strong>
            <span>${esc(pillarLabelOf(s))} · ${esc(s.package)}</span>
          </div>
          <button type="button" class="td-basket-remove" data-remove-basket="${esc(id)}" aria-label="移出 ${esc(s.name)}">×</button>
        </div>
      `;
    }).join('');

    const info = buildDedupeInfo(state.basketIds);
    if (info.duplicates.length) {
      const names = Array.from(new Set(info.duplicates.map((d) => d.pkg))).join('、');
      dedupeEl.textContent = `已自动合并 ${info.duplicates.length} 项重复依赖（${names}），不会重复安装。`;
      dedupeEl.hidden = false;
    } else {
      dedupeEl.hidden = true;
    }

    if (info.command) {
      previewEl.textContent = info.command;
      previewEl.hidden = false;
    } else {
      previewEl.hidden = true;
    }
  }

  function setQrOpen(open) {
    const backdrop = document.getElementById('qrBackdrop');
    const modal = document.getElementById('qrModal');
    if (!backdrop || !modal) return;
    if (open) {
      const img = document.getElementById('qrImage');
      if (img && state.workbuddy?.miniProgramQrImage) img.src = state.workbuddy.miniProgramQrImage;
      const stepsEl = document.getElementById('qrSteps');
      if (stepsEl) {
        const steps = state.workbuddy?.guideSteps || [
          '安装口令已复制到剪贴板',
          '长按或微信扫一扫进入 WorkBuddy 小程序',
          '在对话框粘贴并发送，AI 会自动帮你装好'
        ];
        stepsEl.innerHTML = steps.map((st) => `<li>${esc(st)}</li>`).join('');
      }
      const cmdWrap = document.getElementById('qrLastCmdWrap');
      const cmdCode = document.getElementById('qrLastCmd');
      if (state.lastCopiedCmd && cmdWrap && cmdCode) {
        cmdCode.textContent = state.lastCopiedCmd;
        cmdWrap.hidden = false;
      } else if (cmdWrap) {
        cmdWrap.hidden = true;
      }
    }
    backdrop.hidden = !open;
    modal.hidden = !open;
    document.body.style.overflow = (open || !document.getElementById('detailDrawer').hidden || !document.getElementById('basketDrawer').hidden) ? 'hidden' : '';
  }

  async function refreshProbe(manual) {
    const dot = document.getElementById('probeDot');
    const label = document.getElementById('probeLabel');
    try {
      const resp = await fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' });
      if (!resp.ok) throw new Error('probe_http_' + resp.status);
      const live = await resp.json();
      state.manifest = live;
      state.manifestByKey = {};
      (live.skills || []).forEach((ms) => {
        if (ms.id) state.manifestByKey[ms.id] = ms;
        if (ms.package === 'xyx-help') state.manifestByKey.help = ms;
      });
      state.liveProbe = true;
      if (dot) dot.classList.add('is-live');
      if (label) label.textContent = `探针在线 · ${live.counts?.packages || 38} 包`;
      if (manual) showToast('已同步最新权威探针版本');
      refreshOpenDrawerActions();
    } catch (_) {
      state.liveProbe = false;
      if (dot) dot.classList.remove('is-live');
      if (label) label.textContent = '离线回退数据';
      if (manual) showToast('未连上本地探针，当前使用内置快照');
    }
  }

  function resetAllFilters() {
    state.navFilter = 'all';
    state.selectFilter = 'all';
    state.chapterChip = 'all';
    state.viralArchetype = 'all';
    state.viewMode = 'curated';
    state.query = '';
    const input = document.getElementById('toolSearchInput');
    const clear = document.getElementById('toolSearchClear');
    const kbd = document.getElementById('searchKbd');
    if (input) input.value = '';
    if (clear) clear.hidden = true;
    if (kbd) kbd.hidden = false;
    syncNavUI();
    renderSections();
  }

  function bindEvents() {
    function applyNavFilter(nav, scrollTop) {
      state.navFilter = nav;
      if (nav === 'catalog') {
        state.viewMode = 'catalog';
        state.selectFilter = 'all';
        state.chapterChip = 'all';
      } else if (nav === 'all') {
        state.viewMode = 'curated';
        state.selectFilter = 'all';
        state.chapterChip = 'all';
      } else {
        state.viewMode = 'curated';
        state.selectFilter = nav;
        state.chapterChip = nav;
      }
      syncNavUI();
      renderSections();
      if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Left rail navigation
    document.querySelectorAll('#railPrimaryNav .td-rail-btn[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => applyNavFilter(btn.dataset.nav, true));
    });

    // Mobile home 4-cover cards & concierge card
    document.getElementById('mobileCoverView')?.addEventListener('click', (e) => {
      const enter = e.target.closest('[data-m-enter-pillar]');
      if (enter) {
        applyNavFilter(enter.dataset.mEnterPillar, true);
        return;
      }
      const skill = e.target.closest('[data-open-skill]');
      if (skill) {
        openSkillDrawer(skill.dataset.openSkill, false);
      }
    });

    // Mobile top header actions
    const appEl = document.getElementById('tdApp');
    const mSearchBtn = document.getElementById('mobileSearchToggle');
    const closeMobileSearch = () => {
      if (appEl) appEl.classList.remove('is-m-search-open');
      if (mSearchBtn) {
        mSearchBtn.classList.remove('is-active');
        mSearchBtn.setAttribute('aria-expanded', 'false');
      }
    };
    mSearchBtn?.addEventListener('click', () => {
      if (!appEl) return;
      const open = appEl.classList.toggle('is-m-search-open');
      mSearchBtn.classList.toggle('is-active', open);
      mSearchBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        setTimeout(() => document.getElementById('toolSearchInput')?.focus(), 60);
      }
    });
    document.getElementById('mobileBackBtn')?.addEventListener('click', () => {
      closeMobileSearch();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('mobileQrBtn')?.addEventListener('click', () => setQrOpen(true));
    document.getElementById('mobileQrSubBtn')?.addEventListener('click', () => setQrOpen(true));
    document.getElementById('mobileFloatBasketBtn')?.addEventListener('click', () => setBasketOpen(true));
    document.getElementById('mobileFloatGoBtn')?.addEventListener('click', async () => {
      const info = buildDedupeInfo(state.basketIds);
      if (!info.command) {
        setBasketOpen(true);
        return;
      }
      const ok = await copyText(info.command);
      state.lastCopiedCmd = info.command;
      showToast(ok ? `已复制 ${info.packages.length} 个去重包口令` : '请手动复制口令');
      setQrOpen(true);
    });
    document.getElementById('mobileBrandBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileSearch();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('railBrandBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.getElementById('railHelpBtn')?.addEventListener('click', () => openSkillDrawer('help', false));
    document.getElementById('railBasketBtn')?.addEventListener('click', () => setBasketOpen(true));
    document.getElementById('bannerBasketBtn')?.addEventListener('click', () => setBasketOpen(true));
    document.getElementById('bannerQrBtn')?.addEventListener('click', () => setQrOpen(true));
    document.getElementById('probeRefreshBtn')?.addEventListener('click', () => refreshProbe(true));

    document.getElementById('jumpCatalogBtn')?.addEventListener('click', () => {
      state.viewMode = 'catalog';
      state.navFilter = 'catalog';
      state.selectFilter = 'all';
      state.chapterChip = 'all';
      syncNavUI();
      renderSections();
      document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Search input
    const searchInput = document.getElementById('toolSearchInput');
    const clearBtn = document.getElementById('toolSearchClear');
    const kbd = document.getElementById('searchKbd');
    searchInput?.addEventListener('input', () => {
      state.query = searchInput.value;
      const hasVal = state.query.length > 0;
      if (clearBtn) clearBtn.hidden = !hasVal;
      if (kbd) kbd.hidden = hasVal;
      syncNavUI();
      renderSections();
    });
    clearBtn?.addEventListener('click', () => {
      if (!searchInput) return;
      searchInput.value = '';
      state.query = '';
      clearBtn.hidden = true;
      if (kbd) kbd.hidden = false;
      syncNavUI();
      renderSections();
      searchInput.focus();
    });

    // Category dropdown
    document.getElementById('categorySelect')?.addEventListener('change', (e) => {
      const val = e.target.value;
      state.selectFilter = val;
      if (['persona', 'traffic', 'commerce', 'viral-templates'].includes(val)) {
        state.navFilter = val;
        state.chapterChip = val === 'viral-templates' ? 'all' : val;
        if (val === 'viral-templates') state.viewMode = 'curated';
      } else if (val.startsWith('cat-')) {
        state.navFilter = 'catalog';
        state.chapterChip = val;
      } else {
        state.navFilter = 'all';
        state.chapterChip = 'all';
      }
      syncNavUI();
      renderSections();
    });

    // Segmented view mode buttons
    document.querySelectorAll('.td-seg-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.dataset.mode;
        if (state.viewMode === 'catalog') {
          state.navFilter = 'catalog';
        } else if (['persona', 'traffic', 'commerce'].includes(state.selectFilter)) {
          state.navFilter = state.selectFilter;
        } else {
          state.navFilter = 'all';
        }
        syncNavUI();
        renderSections();
      });
    });

    // Delegated clicks inside main sections
    document.getElementById('tdSections')?.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-toggle-basket]');
      if (toggleBtn) {
        e.stopPropagation();
        toggleBasket(toggleBtn.dataset.toggleBasket, false);
        return;
      }
      const chipBtn = e.target.closest('[data-chip]');
      if (chipBtn) {
        state.chapterChip = chipBtn.dataset.chip;
        renderSections();
        return;
      }
      const archBtn = e.target.closest('[data-viral-arch]');
      if (archBtn) {
        state.viralArchetype = archBtn.dataset.viralArch;
        renderSections();
        return;
      }
      const viralCard = e.target.closest('[data-open-viral]');
      if (viralCard) {
        openViralDrawer(viralCard.dataset.openViral);
        return;
      }
      const pillarCatBtn = e.target.closest('[data-filter-pillar-catalog]');
      if (pillarCatBtn) {
        const pid = pillarCatBtn.dataset.filterPillarCatalog;
        state.viewMode = 'catalog';
        state.selectFilter = pid;
        state.chapterChip = pid;
        state.navFilter = pid;
        syncNavUI();
        renderSections();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (e.target.closest('#emptyResetBtn')) {
        resetAllFilters();
        return;
      }
      const recipeCard = e.target.closest('[data-open-recipe]');
      if (recipeCard) {
        openRecipeDrawer(recipeCard.dataset.openRecipe, false);
        return;
      }
      const clinicCard = e.target.closest('[data-open-clinic]');
      if (clinicCard) {
        openClinicDrawer();
        return;
      }
      const skillCard = e.target.closest('[data-open-skill]');
      if (skillCard) {
        openSkillDrawer(skillCard.dataset.openSkill, false);
      }
    });

    // Keyboard activation for skill cards
    document.getElementById('tdSections')?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const skillCard = e.target.closest('.td-skill-card[data-open-skill]');
      if (skillCard && e.target === skillCard) {
        e.preventDefault();
        openSkillDrawer(skillCard.dataset.openSkill, false);
      }
    });

    // Detail drawer actions
    document.getElementById('detailBackdrop')?.addEventListener('click', () => setDrawerOpen(false));
    document.getElementById('detailDrawer')?.addEventListener('click', async (e) => {
      if (e.target.closest('#detailCloseBtn')) {
        setDrawerOpen(false);
        return;
      }
      if (e.target.closest('#drawerBackBtn')) {
        state.drawerStack.pop();
        renderActiveDrawer();
        return;
      }
      const drill = e.target.closest('[data-drill-skill]');
      if (drill) {
        openSkillDrawer(drill.dataset.drillSkill, true);
        return;
      }
      const copyBtn = e.target.closest('#drawerCopyCmdBtn');
      if (copyBtn) {
        const cmd = copyBtn.dataset.cmd;
        if (!cmd) return;
        const ok = await copyText(cmd);
        state.lastCopiedCmd = cmd;
        showToast(ok ? '已复制安装口令，可粘贴进 WorkBuddy' : '请手动复制口令');
        return;
      }
      const addRecipeBtn = e.target.closest('#drawerAddRecipeBtn');
      if (addRecipeBtn) {
        addManyToBasket(addRecipeBtn.dataset.ids.split(',').filter(Boolean));
        return;
      }
      const togBtn = e.target.closest('#drawerToggleBasketBtn');
      if (togBtn) {
        toggleBasket(togBtn.dataset.id, false);
        return;
      }
      if (e.target.closest('#drawerOpenQrBtn')) {
        setQrOpen(true);
      }
    });

    // Basket drawer actions
    document.getElementById('basketBackdrop')?.addEventListener('click', () => setBasketOpen(false));
    document.getElementById('basketCloseBtn')?.addEventListener('click', () => setBasketOpen(false));
    document.getElementById('basketList')?.addEventListener('click', (e) => {
      const rem = e.target.closest('[data-remove-basket]');
      if (rem) {
        toggleBasket(rem.dataset.removeBasket, false);
        renderBasket();
      }
    });
    document.getElementById('basketCopyBtn')?.addEventListener('click', async () => {
      const info = buildDedupeInfo(state.basketIds);
      if (!info.command) return;
      const ok = await copyText(info.command);
      state.lastCopiedCmd = info.command;
      showToast(ok ? `已复制 ${info.packages.length} 个去重包口令` : '请手动复制口令');
    });
    document.getElementById('basketQrBtn')?.addEventListener('click', () => {
      const info = buildDedupeInfo(state.basketIds);
      if (info.command) state.lastCopiedCmd = info.command;
      setQrOpen(true);
    });
    document.getElementById('basketClearBtn')?.addEventListener('click', () => {
      state.basketIds = [];
      saveBasket();
      renderBasket();
      renderSections();
      showToast('已清空灵感篮');
    });

    // QR modal actions
    document.getElementById('qrBackdrop')?.addEventListener('click', () => setQrOpen(false));
    document.getElementById('qrCloseBtn')?.addEventListener('click', () => setQrOpen(false));
    document.getElementById('qrRecopyBtn')?.addEventListener('click', async () => {
      if (!state.lastCopiedCmd) return;
      const ok = await copyText(state.lastCopiedCmd);
      showToast(ok ? '已再次复制口令' : '请手动选中复制');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('qrModal').hidden) setQrOpen(false);
        else if (!document.getElementById('detailDrawer').hidden) setDrawerOpen(false);
        else if (!document.getElementById('basketDrawer').hidden) setBasketOpen(false);
      } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        document.getElementById('toolSearchInput')?.focus();
      }
    });
  }

  function init() {
    if (!window.__XYX_FALLBACK__) {
      showToast('未能加载本地数据快照 fallback-data.js');
      return;
    }
    normalizeData(window.__XYX_FALLBACK__);
    updateBasketBadges();
    renderMobileCovers();
    syncNavUI();
    renderSections();
    bindEvents();
    refreshProbe(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
