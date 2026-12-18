/* 小野心 H5 — App Store Today 三大封面 × 醒图配方「看成品挑工具组合」交互引擎 */
(function () {
  'use strict';

  const BASKET_KEY = 'xyx-recipe-basket-v2';
  const VALID_PILLARS = ['persona', 'traffic', 'commerce'];

  // 每一间单品工坊专属的「成品小样」视觉元数据（展开单品库、搜索与详情抽屉均带视觉样张，绝无干瘪文字表）
  const MINI_SPECIMENS = {
    help: { tone: 'warm', tag: '智能配单样张', sample: '「按你的定位推荐 16 + 11 号组合」' },
    '01': { tone: 'warm', tag: '定位档案卡', sample: '人设边界 · 第一阶段变现主航道' },
    '02': { tone: 'warm', tag: '读书谈资卡', sample: '核心论点 + 原书页码金句摘录卡' },
    '03': { tone: 'rose', tag: '人物故事稿', sample: '高光转折叙事 + 原话金句切片' },
    '04': { tone: 'sage', tag: '高赞痛点榜', sample: '128 条真实评论提炼 5 个爆款选题' },
    '05': { tone: 'espresso', tag: '爆款节奏表', sample: '0-3s 悬念钩子 · 12s 情绪转折表' },
    '06': { tone: 'sage', tag: '去AI味改稿', sample: '删掉“底层闭环” → 自然松弛真人话' },
    '07': { tone: 'warm', tag: '事实核查单', sample: '✓ 3 处数据已交叉核对一手出处' },
    '08': { tone: 'warm', tag: '深度代表作', sample: '3000 字有温度专栏长文成稿' },
    '09': { tone: 'sage', tag: '地道双语稿', sample: '英文母语刊物级专栏与双语字幕' },
    '10': { tone: 'rose', tag: '软种草脚本', sample: '痛点切入 · 不喊买它的好物短稿' },
    '11': { tone: 'rose', tag: '小红书多图', sample: '封面 + 6 张呼吸感杂志图文卡' },
    '12': { tone: 'warm', tag: '一图流清单', sample: '单张高收藏步骤路线图 / 对比表' },
    '13': { tone: 'rose', tag: '四格轻条漫', sample: '主角形象统一的治愈四格漫画' },
    '14': { tone: 'warm', tag: '杂志插画组', sample: '全篇笔触配色统一的专栏配图' },
    '15': { tone: 'espresso', tag: '发售邀请函', sample: '沙龙 / 直播 / 新课单页质感海报' },
    '16': { tone: 'espresso', tag: '品牌色卡锁', sample: '专属四色卡 + 标题正文字体规范' },
    '17': { tone: 'warm', tag: '静物大片图', sample: '自然晨光影调商品白底与氛围图' },
    '18': { tone: 'rose', tag: 'IP定妆三视图', sample: '正/侧/背三视图锁定多期不走形' },
    '19': { tone: 'warm', tag: '无损精修图', sample: '光影质感精修 · 品牌 Logo 零变形' },
    '20': { tone: 'sage', tag: '美学统计图', sample: '经济学人风克制配色数据图表' },
    '21': { tone: 'espresso', tag: '电影感分镜', sample: '景别运镜光影 + 可直出生视频词' },
    '22': { tone: 'espresso', tag: '短剧分镜本', sample: '冲突钩子 + 逐场台词拍摄脚本' },
    '23': { tone: 'espresso', tag: '聚光演示片', sample: '柔光放大引导的产品高质感短片' },
    '24': { tone: 'warm', tag: '数字人分身片', sample: '本人授权形象免化妆自然口播片' },
    '25': { tone: 'sage', tag: '流畅口播片', sample: '✂ 自动剪净 14 处气口卡壳与废话' },
    '26': { tone: 'espresso', tag: '9:16高光竖屏', sample: '长对谈切出黄金钩子爆款短视频' },
    '27': { tone: 'sage', tag: '出海双语片', sample: '中英双语字幕 + 海外声线配音片' },
    '28': { tone: 'rose', tag: '温润旁白轨', sample: '松弛有呼吸感的真人感女声配音' },
    '29': { tone: 'warm', tag: '原创氛围乐', sample: '贴合情绪起伏的不撞曲专属 BGM' },
    '30': { tone: 'sage', tag: '治愈白噪音', sample: '落雨 / 翻书 / 咖啡杯沉浸环境音' },
    '31': { tone: 'sage', tag: '-38dB纯净音', sample: '滤除空调与环境杂音的干净人声' },
    '32': { tone: 'warm', tag: '说话人精校稿', sample: '区分主理人与嘉宾的时间码底稿' },
    '33': { tone: 'espresso', tag: '双人治愈播客', sample: '有来有回的 20 分钟双人对谈音频' },
    '34': { tone: 'espresso', tag: '16:9高定PPT', sample: '文字随时可改的极简高级感课件' },
    '35': { tone: 'warm', tag: '训练营交付包', sample: '讲师逐字教案 + 学员作业纸三件套' },
    '36': { tone: 'sage', tag: '互动自测工具', sample: '读者可点可算的测评卡 / 计算器' },
    '37': { tone: 'rose', tag: '专属品牌底纹', sample: '丝绸水纹与几何肌理高分辨率底图' },
    '38': { tone: 'warm', tag: '公众号美学版', sample: '疏朗留白 + 金句引文框排版成品' },
    '39': { tone: 'sage', tag: '合规绿灯报告', sample: '✓ 已扫清极限词与违规收益承诺' },
    '40': { tone: 'warm', tag: '选品价格雷达', sample: '蓝海价格带与差评痛点选品参考' },
    '41': { tone: 'espresso', tag: '7段式成交页', sample: '不逼单重证据的高转化招募长页' },
    '42': { tone: 'rose', tag: '私域答疑卡片', sample: '按手册温柔有据秒回 · 退改转本人' },
    D01: { tone: 'espresso', tag: '变现体检报告', sample: '客单价×成交漏斗倒推 + 定位交接卡' },
    D02: { tone: 'rose', tag: '3组爆款开头', sample: '揪出平淡陈词 · 改出前 3 秒留人钩子' }
  };

  let catalogData = null;
  let manifestData = null;
  let workbuddyConfig = null;
  let pillarsData = null;
  let skillById = {};

  let currentView = 'home'; // 'home' | 'pillar'
  let activePillarId = 'persona';
  let activeScenario = 'all';
  let showAllGallery = false;
  let searchQuery = '';
  let basketIds = loadBasket();

  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (c) => ({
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
    return [];
  }

  function saveBasket() {
    try { localStorage.setItem(BASKET_KEY, JSON.stringify(basketIds)); } catch (_) {}
    const countEl = document.getElementById('basketCount');
    if (countEl) countEl.textContent = String(basketIds.length);
    const bar = document.getElementById('bottomBar');
    const shell = document.getElementById('appShell');
    const hasItems = basketIds.length > 0;
    if (bar) bar.hidden = !hasItems;
    if (shell) shell.classList.toggle('has-dock', hasItems);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('appToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2100);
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
    return String(skill.what || '').split(/[，。；：]/)[0].slice(0, 22);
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
      text: `请按顺序帮我安装以下小野心创作配方工坊：\n${list}`,
      uniqueCount: rows.length,
      mergedCount: Math.max(0, validSelected - rows.length)
    };
  }

  function countPillarSkills(pillar) {
    return (pillar.groups || []).reduce((sum, g) => sum + (g.skillIds?.length || 0), 0);
  }

  /* ==================== 12 套真实「成品效果样张」渲染器 ==================== */
  function renderSpecimenArtwork(type) {
    switch (type) {
      case 'brand-home':
        return `
          <div class="sp-brand-card">
            <div class="sp-brand-top">
              <div class="sp-avatar-row">
                <span class="sp-avatar">栀</span>
                <div class="sp-profile-meta">
                  <strong>林栀 · 生活美学笔记</strong>
                  <span>全平台配色字体已锁定 ✓</span>
                </div>
              </div>
              <div class="sp-swatches" aria-hidden="true">
                <i style="background:#3B2C26"></i>
                <i style="background:#C48F73"></i>
                <i style="background:#DFD3C3"></i>
                <i style="background:#FAF7F2"></i>
              </div>
            </div>
            <div class="sp-grid-3">
              <div class="sp-post-thumb"><small>VOL.01</small><p>晨间书桌的三个留白习惯</p></div>
              <div class="sp-post-thumb"><small>VOL.02</small><p>小而美品牌的视觉克制感</p></div>
              <div class="sp-post-thumb"><small>VOL.03</small><p>长期主义者的精力记账法</p></div>
            </div>
          </div>`;

      case 'column-essay':
        return `
          <div class="sp-essay-spread">
            <div class="sp-ai-draft">
              <span class="sp-kicker">去 AI 味前</span>
              <del>赋能个体底层逻辑，构建自我成长闭环</del>
              <ins>→ 像和老友坐下喝杯热茶，把弯路聊透</ins>
            </div>
            <div class="sp-wechat-page">
              <h4>慢下来那半年，我反而把一件事做成了</h4>
              <div class="sp-wechat-quote">真正留住读者的从来不是宏大方法论，而是你踩过坑后的诚实细节。</div>
              <div class="sp-wechat-foot"><span>疏朗留白版式</span><span>阅读 1.8w · 在看 640</span></div>
            </div>
          </div>`;

      case 'podcast-show':
        return `
          <div class="sp-podcast-card">
            <div class="sp-pod-head">
              <span class="sp-pod-ep">EP.14 · 双人治愈播客成片</span>
              <span class="sp-pod-time">06:42 / 24:15</span>
            </div>
            <h4 class="sp-pod-title">把热爱做成一门不慌不忙的小生意</h4>
            <div class="sp-wave-row" aria-hidden="true">
              <span class="sp-play-dot">▶</span>
              ${[45, 80, 55, 95, 65, 40, 88, 72, 50, 92, 60, 78, 48, 84, 58, 70].map((h) => `<i class="sp-wave-bar" style="height:${h}%"></i>`).join('')}
            </div>
            <div class="sp-pod-lines">主理人：「很多人怕起步太晚…」 · 嘉宾：「其实作品一出来，同频的人自己会找来。」</div>
          </div>`;

      case 'track-audit':
        return `
          <div class="sp-audit-card">
            <div class="sp-audit-top">
              <strong>账号变现漏斗体检单</strong>
              <span class="sp-ok-pill">✓ 一手出处已核验</span>
            </div>
            <div class="sp-bar-group">
              <div class="sp-bar-row"><span>精准垂类粉</span><div class="sp-bar-track"><div class="sp-bar-fill" style="width:86%"></div></div></div>
              <div class="sp-bar-row"><span>私域咨询率</span><div class="sp-bar-track"><div class="sp-bar-fill" style="width:68%"></div></div></div>
              <div class="sp-bar-row"><span>¥1980 成交</span><div class="sp-bar-track"><div class="sp-bar-fill" style="width:52%"></div></div></div>
            </div>
            <div class="sp-audit-verdict">结论：砍掉泛娱乐日常，聚焦「主理人视觉陪跑」月入 3w 路径成立</div>
          </div>`;

      case 'xhs-carousel':
        return `
          <div class="sp-xhs-fan">
            <div class="sp-xhs-page sp-xhs-left">
              <div>
                <span class="sp-xhs-tag">P2 · 一图清单</span>
                <ul class="sp-mini-list">
                  <li>1. 砍掉晨间无效刷屏</li>
                  <li>2. 留 40 分钟深度创作</li>
                  <li>3. 睡前复盘 1 件小确幸</li>
                </ul>
              </div>
              <div class="sp-xhs-stats"><span>路线图</span><span>2/7</span></div>
            </div>
            <div class="sp-xhs-page sp-xhs-center">
              <div>
                <span class="sp-xhs-tag">封面 · 呼吸感排版</span>
                <h4 class="sp-xhs-h">30 岁后，靠这 3 件小事把能量养回来</h4>
              </div>
              <div class="sp-xhs-stats"><span>♡ 4.2k</span><span>☆ 6.8k</span></div>
            </div>
            <div class="sp-xhs-page sp-xhs-right">
              <span class="sp-xhs-tag">P5 · 治愈条漫</span>
              <div class="sp-comic-grid">
                <span class="sp-comic-cell">周一焦虑</span>
                <span class="sp-comic-cell">泡杯热茶</span>
                <span class="sp-comic-cell">写完初稿</span>
                <span class="sp-comic-cell">安心打烊</span>
              </div>
            </div>
          </div>`;

      case 'short-reel':
        return `
          <div class="sp-reel-stage">
            <div class="sp-phone-916">
              <span class="sp-reel-pill">黄金前 3 秒 ✓</span>
              <div class="sp-reel-sub">“别再一上来就拍流水账了！”</div>
            </div>
            <div class="sp-reel-notes">
              <div class="sp-cut-chip">
                <strong>9:16 竖屏高光自动切出</strong>
                <span>对标爆款第 2.4 秒情绪反差钩子</span>
              </div>
              <div class="sp-cut-chip">
                <strong>✂ 已净除 14 处气口与卡壳</strong>
                <span>保留自然语气，完播率提升一倍</span>
              </div>
            </div>
          </div>`;

      case 'hook-rescue':
        return `
          <div class="sp-hook-stack">
            <div class="sp-hook-before">
              <small>平淡原稿 · 易划走</small>“今天想和大家分享几个提升专注力的小方法…”
            </div>
            <div class="sp-hook-after">
              <small>✓ 评论痛点抢救后 · 前 3 秒留人开头</small>
              <strong>“为什么越自律、待办列得越满的人，下班后越像被掏空？”</strong>
            </div>
          </div>`;

      case 'healing-voice':
        return `
          <div class="sp-audio-rack">
            <div class="sp-track-row">
              <span>轨 1 · 温润松弛女声旁白</span>
              <span class="sp-track-meter"><i style="width:84%"></i></span>
            </div>
            <div class="sp-track-row">
              <span>轨 2 · 午后木吉他原创配乐</span>
              <span class="sp-track-meter"><i style="width:62%"></i></span>
            </div>
            <div class="sp-track-row">
              <span>轨 3 · 翻书与窗外细雨 + 纯净降噪</span>
              <span class="sp-track-meter"><i style="width:48%"></i></span>
            </div>
          </div>`;

      case 'product-photo':
        return `
          <div class="sp-commerce-duo">
            <div class="sp-shot-frame">
              <img class="sp-shot-img" src="assets/editorial/recipe-product-studio.jpg" alt="">
              <span>自然晨光影调</span>
              <span>Logo 零变形 ✓</span>
            </div>
            <div class="sp-soft-note">
              <small>不硬广软种草成稿</small>
              <p>“不催你买，只聊它替我省下的那半小时晨间慌乱。”</p>
              <em>☆ 高收藏好物笔记 · 自然带货</em>
            </div>
          </div>`;

      case 'landing-page':
        return `
          <div class="sp-landing-duo">
            <div class="sp-sales-page">
              <h4>秋季主理人私教营 · 招募长页</h4>
              <div class="sp-sec-pills">
                <span>1 痛点共鸣</span><span>2 真实案例</span><span>3 交付清单</span><span>4 安心答疑</span>
              </div>
              <div class="sp-safe-bar"><span>广告法极限词体检</span><span>0 违规 ✓</span></div>
            </div>
            <div class="sp-poster-mini">
              <small>INVITATION</small>
              <strong>周日晚 8 点直播发售海报</strong>
            </div>
          </div>`;

      case 'course-kit':
        return `
          <div class="sp-course-trio">
            <div class="sp-ppt-slide">
              <small>MODULE 01 · 16:9 可编辑高定课件</small>
              <strong>个人品牌审美与高客单商业闭环</strong>
            </div>
            <div class="sp-course-bottom">
              <div class="sp-sheet-mini">配套学员作业纸<span>含课后实操评分表</span></div>
              <div class="sp-sheet-mini">互动变现自测卡<span>读者可点选出诊断分</span></div>
            </div>
          </div>`;

      case 'demo-support':
      default:
        return `
          <div class="sp-demo-chat">
            <div class="sp-spotlight-bar">
              <span>产品录屏聚光演示成片</span>
              <span class="sp-spotlight-dot">● 柔光焦点引导 00:48</span>
            </div>
            <div class="sp-chat-box">
              <div class="sp-chat-q">私域提问：「零基础平时还要上班，跟得上吗？」</div>
              <div class="sp-chat-a">温柔助教：「每天只需 30 分钟，附第 1 周拆解日历（据手册 §2）· 退改需求已转本人」</div>
            </div>
          </div>`;
    }
  }

  /* ==================== 视图路由与顶栏同步 ==================== */
  function syncHeaderMode() {
    const isSub = !searchQuery.trim() && currentView === 'pillar';
    document.getElementById('topbarHome').hidden = isSub;
    document.getElementById('topbarSub').hidden = !isSub;
    if (isSub) {
      const pillars = pillarsData?.pillars || [];
      const p = pillars.find((x) => x.id === activePillarId) || pillars[0];
      if (p) {
        document.getElementById('subbarTitle').textContent = `${p.numeral}、${p.name}`;
      }
    }
  }

  function applyHashRoute() {
    const hash = (location.hash || '').replace(/^#/, '').trim();
    if (VALID_PILLARS.includes(hash)) {
      currentView = 'pillar';
      activePillarId = hash;
    } else {
      currentView = 'home';
    }
  }

  function navigateToPillar(pillarId, pushHash = true) {
    if (!VALID_PILLARS.includes(pillarId)) return;
    searchQuery = '';
    const input = document.getElementById('searchInput');
    if (input) input.value = '';
    document.getElementById('searchClearBtn').hidden = true;
    document.getElementById('searchPanel').hidden = true;

    activePillarId = pillarId;
    activeScenario = 'all';
    showAllGallery = false;
    currentView = 'pillar';
    if (pushHash && location.hash !== `#${pillarId}`) {
      history.pushState({ view: 'pillar', pillarId }, '', `#${pillarId}`);
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateHome(pushHash = true) {
    searchQuery = '';
    const input = document.getElementById('searchInput');
    if (input) input.value = '';
    document.getElementById('searchClearBtn').hidden = true;
    document.getElementById('searchPanel').hidden = true;

    currentView = 'home';
    if (pushHash && location.hash) {
      history.pushState({ view: 'home' }, '', location.pathname + location.search);
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ==================== 画面 1：首屏三大质感封面大卡 ==================== */
  function renderHomeView() {
    const pillars = pillarsData?.pillars || [];
    const cardsHtml = pillars.map((p) => {
      const recipeCount = (p.recipes || []).length || 4;
      const skillCount = countPillarSkills(p);
      const badgeText = p.badge || `${p.name} · ${recipeCount} 套现成配方`;
      const descText = p.coverSubtitle || p.goal;
      const coverSrc = p.coverImage || 'assets/editorial/pillar-1-persona.jpg';

      return `
        <button type="button" class="pillar-cover-card" data-open-pillar="${esc(p.id)}" aria-label="进入${esc(p.numeral)}、${esc(p.name)}（${recipeCount}套配方，${skillCount}间工坊）">
          <img class="pillar-cover-img" src="${esc(coverSrc)}" alt="" loading="eager">
          <div class="pillar-cover-scrim"></div>
          <div class="pillar-cover-content">
            <div class="cover-top-row">
              <span class="cover-glass-badge">${esc(badgeText)}</span>
            </div>
            <div class="cover-bottom-row">
              <div class="cover-copy">
                <h2 class="cover-title">${esc(p.numeral)}、${esc(p.name)}</h2>
                <p class="cover-desc">${esc(descText)}</p>
              </div>
              <span class="cover-enter-pill">挑配方 →</span>
            </div>
          </div>
        </button>`;
    }).join('');

    return `
      <div class="home-intro">
        <p class="home-prompt">今天想先做出哪一类作品？</p>
        <span class="home-count-note">12 套现成配方 · 42 间工坊</span>
      </div>
      <div class="pillar-cover-stack">
        ${cardsHtml}
      </div>`;
  }

  /* ==================== 画面 2：醒图配方大卡 + 按需展开单品小样画廊 ==================== */
  function renderRecipeCard(recipe) {
    const comboIds = (recipe.combo || []).map((c) => c.id);
    const downloadableIds = comboIds.filter((id) => skillById[id]?._downloadUrl);
    const allSaved = downloadableIds.length > 0 && downloadableIds.every((id) => basketIds.includes(id));

    const stepsHtml = (recipe.combo || []).map((c, idx) => {
      const sk = skillById[c.id];
      const skName = sk ? `${sk.id} ${sk.name}` : c.id;
      return `
        <button type="button" class="combo-step-btn" data-open-detail="${esc(c.id)}">
          <span class="combo-step-left">
            <span class="combo-step-idx">${idx + 1}</span>
            <span class="combo-step-role">${esc(c.step)}</span>
            <span class="combo-step-skill">· ${esc(skName)}</span>
          </span>
          <span class="combo-step-arrow">小样 ›</span>
        </button>`;
    }).join('');

    return `
      <article class="recipe-card" id="recipe-${esc(recipe.id)}">
        <div class="specimen-stage">
          <img class="specimen-backdrop" src="${esc(recipe.backdrop || 'assets/editorial/pillar-1-persona.jpg')}" alt="" loading="lazy">
          <div class="specimen-ambient"></div>
          <span class="specimen-badge">${esc(recipe.specimenLabel || '成品效果样张')}</span>
          <div class="specimen-canvas">
            ${renderSpecimenArtwork(recipe.specimenType)}
          </div>
        </div>
        <div class="recipe-body">
          <div class="recipe-head-row">
            <h3 class="recipe-title">${esc(recipe.title)}</h3>
            <span class="recipe-scenario-tag">${esc(recipe.scenarioTag)}</span>
          </div>
          <p class="recipe-promise">${esc(recipe.resultPromise)}</p>
          <div class="combo-box">
            <div class="combo-box-label">
              <span>配好的 ${comboIds.length} 步工具组合</span>
              <span>点单步可单看</span>
            </div>
            <div class="combo-steps">
              ${stepsHtml}
            </div>
          </div>
          <div class="recipe-actions">
            <button type="button" class="recipe-use-btn" data-use-recipe="${esc(recipe.id)}">一键用这套配方 · 去 WorkBuddy</button>
            <button type="button" class="recipe-save-btn ${allSaved ? 'is-saved' : ''}" data-save-recipe="${esc(recipe.id)}">${allSaved ? '✓ 已收' : '+ 清单'}</button>
          </div>
        </div>
      </article>`;
  }

  function renderMiniWorkshopCard(s) {
    const meta = MINI_SPECIMENS[s.id] || { tone: 'warm', tag: '成品小样', sample: plainSummaryOf(s) };
    const isOpen = (s._state === 'open' || s.id === 'help') && Boolean(s._downloadUrl);
    const inBasket = basketIds.includes(s.id);
    const numLabel = s.id === 'help' ? '管家' : s.id;

    const actionHtml = isOpen
      ? `
        <button type="button" class="mini-use-btn is-primary" data-use-skill="${esc(s.id)}">去使用</button>
        <button type="button" class="mini-plus-btn ${inBasket ? 'is-saved' : ''}" data-toggle-basket="${esc(s.id)}" aria-label="${inBasket ? '移出清单' : '加入清单'}">${inBasket ? '✓' : '+'}</button>`
      : `
        <button type="button" class="mini-use-btn" data-open-detail="${esc(s.id)}">${s._state === 'builtin' ? '内置基座' : '选品说明'}</button>`;

    return `
      <article class="mini-card">
        <div class="mini-specimen tone-${esc(meta.tone)}" data-open-detail="${esc(s.id)}">
          <div class="mini-spec-top">
            <span class="mini-num-pill">${esc(numLabel)}</span>
            <span class="mini-artifact-tag">${esc(meta.tag)}</span>
          </div>
          <div class="mini-visual-preview">${esc(meta.sample)}</div>
        </div>
        <div class="mini-card-body">
          <div class="mini-card-copy" data-open-detail="${esc(s.id)}">
            <h4 class="mini-card-name">${esc(s.name)}</h4>
            <p class="mini-card-plain">${esc(plainSummaryOf(s))}</p>
          </div>
          <div class="mini-card-foot">
            ${actionHtml}
          </div>
        </div>
      </article>`;
  }

  function renderPillarView() {
    const pillars = pillarsData?.pillars || [];
    const idx = Math.max(0, pillars.findIndex((p) => p.id === activePillarId));
    const pillar = pillars[idx] || pillars[0];
    const nextPillar = pillars[(idx + 1) % pillars.length];
    const recipes = pillar.recipes || [];
    const totalSkills = countPillarSkills(pillar);

    const filteredRecipes = activeScenario === 'all'
      ? recipes
      : recipes.filter((r) => r.id === activeScenario);

    const chipsHtml = [
      `<button type="button" class="scenario-chip ${activeScenario === 'all' ? 'is-active' : ''}" data-scenario="all">全部配方 (${recipes.length})</button>`,
      ...recipes.map((r) =>
        `<button type="button" class="scenario-chip ${activeScenario === r.id ? 'is-active' : ''}" data-scenario="${esc(r.id)}">${esc(r.scenarioTag)}</button>`
      )
    ].join('');

    const galleryGroupsHtml = showAllGallery
      ? `
        <div class="mini-gallery-section">
          ${(pillar.groups || []).map((g) => {
            const items = (g.skillIds || []).map((id) => skillById[id]).filter(Boolean);
            if (!items.length) return '';
            return `
              <h3 class="mini-group-title">${esc(g.title)}</h3>
              <div class="mini-gallery-grid">
                ${items.map(renderMiniWorkshopCard).join('')}
              </div>`;
          }).join('')}
        </div>`
      : '';

    const nextHtml = nextPillar
      ? `
        <button type="button" class="next-pillar-card" data-open-pillar="${esc(nextPillar.id)}">
          <div>
            <small>继续浏览下一板块</small>
            <strong>${esc(nextPillar.numeral)}、${esc(nextPillar.name)}</strong>
          </div>
          <span class="expand-chevron">看配方 →</span>
        </button>`
      : '';

    return `
      <div class="pillar-hero-head">
        <span class="pillar-question-eyebrow">${esc(pillar.numeral)}、${esc(pillar.name)} · 看成品挑组合</span>
        <h2 class="pillar-question-title">你想先做出哪件成品？</h2>
        <p class="pillar-question-sub">点选目标，直接拿走配好的工具配方，不用自己查表拼凑</p>
      </div>

      <div class="scenario-rail" role="tablist" aria-label="你想做什么">
        ${chipsHtml}
      </div>

      <section class="recipe-feed">
        ${filteredRecipes.map(renderRecipeCard).join('')}
      </section>

      <section class="all-workshops-drawer">
        <button type="button" class="expand-gallery-btn" id="toggleAllGalleryBtn" aria-expanded="${showAllGallery}">
          <div class="expand-gallery-copy">
            <strong>按单间工坊挑选（本板块全部 ${totalSkills} 间）</strong>
            <span>每间均附成品小样，想单装某 1 个工具点这里</span>
          </div>
          <span class="expand-chevron">${showAllGallery ? '收起 ▴' : '展开样张 ▾'}</span>
        </button>
        ${galleryGroupsHtml}
      </section>

      ${nextHtml}`;
  }

  /* ==================== 搜索视图（先匹配现成配方样张，再匹配单品小样卡） ==================== */
  function renderSearchView(qRaw) {
    const q = qRaw.toLowerCase();
    const pillars = pillarsData?.pillars || [];
    const matchedRecipes = [];
    for (const p of pillars) {
      for (const r of (p.recipes || [])) {
        const hay = [r.title, r.scenarioTag, r.resultPromise, r.specimenLabel, ...(r.combo || []).map((c) => `${c.id} ${c.step} ${skillById[c.id]?.name || ''}`)].join(' ').toLowerCase();
        if (hay.includes(q)) matchedRecipes.push(r);
      }
    }

    const matchedSkills = Object.values(skillById).filter((s) =>
      [s.id, s.name, plainSummaryOf(s), s.what, s.scene, MINI_SPECIMENS[s.id]?.tag, MINI_SPECIMENS[s.id]?.sample].filter(Boolean).join(' ').toLowerCase().includes(q)
    );

    if (!matchedRecipes.length && !matchedSkills.length) {
      return `
        <div class="pillar-hero-head">
          <h2 class="pillar-question-title">未找到「${esc(qRaw)}」</h2>
          <p class="pillar-question-sub">试试搜：小红书、播客、短视频、配色、种草、成交页、PPT</p>
        </div>`;
    }

    return `
      <div class="pillar-hero-head">
        <span class="pillar-question-eyebrow">搜索结果</span>
        <h2 class="pillar-question-title">找到 ${matchedRecipes.length} 套现成配方 · ${matchedSkills.length} 间工坊</h2>
      </div>
      ${matchedRecipes.length ? `<section class="recipe-feed" style="margin-bottom:20px">${matchedRecipes.map(renderRecipeCard).join('')}</section>` : ''}
      ${matchedSkills.length ? `
        <h3 class="mini-group-title">匹配的单间工坊小样</h3>
        <div class="mini-gallery-grid">${matchedSkills.map(renderMiniWorkshopCard).join('')}</div>` : ''}`;
  }

  function renderMain() {
    const main = document.getElementById('appMain');
    const q = searchQuery.trim();
    if (q) {
      main.innerHTML = renderSearchView(q);
      return;
    }
    main.innerHTML = currentView === 'pillar' ? renderPillarView() : renderHomeView();
  }

  function renderAll() {
    syncHeaderMode();
    renderMain();
    saveBasket();
  }

  /* ==================== 抽屉逻辑（单品详情 / 清单 / WorkBuddy 0ms 秒开） ==================== */
  function findRecipeById(recipeId) {
    for (const p of (pillarsData?.pillars || [])) {
      for (const r of (p.recipes || [])) {
        if (r.id === recipeId) return r;
      }
    }
    return null;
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

    const meta = MINI_SPECIMENS[s.id] || { tone: 'warm', tag: '成品小样', sample: plainSummaryOf(s) };
    const isOpen = (s._state === 'open' || s.id === 'help') && Boolean(s._downloadUrl);
    const inBasket = basketIds.includes(s.id);

    document.getElementById('detailNum').textContent = s.id === 'help' ? '管家' : s.id;
    document.getElementById('detailTitle').textContent = s.name;

    const actionBlock = isOpen
      ? `
        <div class="detail-actions">
          <button type="button" class="sheet-primary-btn" data-use-skill="${esc(s.id)}">复制口令 · 去 WorkBuddy 安装</button>
          <button type="button" class="sheet-secondary-btn" data-toggle-basket="${esc(s.id)}">${inBasket ? '✓ 已在打包清单中（点击移出）' : '+ 加入打包清单，稍后一起装'}</button>
        </div>`
      : `
        <div class="detail-actions">
          <a class="sheet-primary-btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(s.actionHref || s.referral?.ctaHref || 'compass.html')}">查看使用方式</a>
        </div>`;

    document.getElementById('detailBody').innerHTML = `
      <div class="detail-specimen-card">
        <div class="mini-specimen tone-${esc(meta.tone)}" style="cursor:default;height:82px">
          <div class="mini-spec-top">
            <span class="mini-num-pill">做出来的成品小样</span>
            <span class="mini-artifact-tag">${esc(meta.tag)}</span>
          </div>
          <div class="mini-visual-preview">${esc(meta.sample)}</div>
        </div>
      </div>
      <p class="detail-lead">${esc(s.what)}</p>
      <div class="detail-block">
        <span class="detail-label">适合什么时候用</span>
        <p class="detail-text">${esc(s.scene)}</p>
      </div>
      <div class="detail-block">
        <span class="detail-label">你只需准备</span>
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
      listEl.innerHTML = '<p class="detail-text" style="text-align:center;padding:22px 0">清单还是空的，挑一套喜欢的配方点「+ 清单」或直接点「一键用这套配方」即可。</p>';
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
        dedupeEl.textContent = `✓ 已自动合并 ${batch.mergedCount} 项共用「声音工作室整包」的工坊，装 1 次全解锁。`;
      } else {
        dedupeEl.hidden = true;
      }
      goBtn.disabled = batch.uniqueCount === 0;
    }

    document.getElementById('sheetBackdrop').hidden = false;
    document.getElementById('basketSheet').hidden = false;
  }

  function openWorkBuddySheet(ids, customTitle) {
    const validIds = (ids || []).filter((id) => skillById[id]?._downloadUrl);
    const targetIds = validIds.length ? validIds : ['help'];
    const batch = buildBatchCommand(targetIds);
    if (!batch.text) {
      showToast('未找到可安装的技能包');
      return;
    }

    closeSheets();

    const wb = workbuddyConfig || {
      appName: 'WorkBuddy',
      miniProgramQrImage: 'assets/workbuddy-qr.png'
    };
    const qrSrc = wb.miniProgramQrImage || 'assets/workbuddy-qr.png';

    const title = customTitle
      || (targetIds.length === 1 && skillById[targetIds[0]]
        ? `安装「${skillById[targetIds[0]].name}」`
        : `一次装齐 ${targetIds.length} 间配方工坊`);
    document.getElementById('wbSheetTitle').textContent = title;

    const tagsHtml = targetIds.map((id) => {
      const s = skillById[id];
      if (!s) return '';
      return `<span>${esc(id === 'help' ? s.name : `${s.id} ${s.name}`)}</span>`;
    }).join('');

    document.getElementById('wbSheetBody').innerHTML = `
      <div class="wb-copy-banner" id="wbCopyBanner">正在复制配方口令…</div>
      <div class="wb-combo-tags">${tagsHtml}</div>
      <div class="wb-qr-stage">
        <img src="${esc(qrSrc)}" alt="WorkBuddy 微信小程序码">
        <span class="wb-qr-caption">${isWeChat ? '第 1 步：长按上方小程序码进入 WorkBuddy' : '第 1 步：微信扫码打开 WorkBuddy 小程序'}</span>
        <span class="wb-qr-sub">第 2 步：对话框长按「粘贴」发送，整套自动装好</span>
      </div>
      <div class="wb-cmd-box" id="wbCmdBox">${esc(batch.text)}</div>
      <button type="button" class="sheet-secondary-btn" id="wbRecopyBtn">重新复制安装口令</button>`;

    // 0ms 同步弹出，绝不被剪贴板 Promise 阻塞
    document.getElementById('sheetBackdrop').hidden = false;
    document.getElementById('wbSheet').hidden = false;

    copyClipboard(batch.text).then((ok) => {
      const banner = document.getElementById('wbCopyBanner');
      if (banner) {
        banner.textContent = ok
          ? '✓ 配方安装口令已自动复制到剪贴板'
          : '请点下方「重新复制安装口令」，再长按小程序码';
      }
    });
  }

  /* ==================== 数据初始化 ==================== */
  async function init() {
    applyHashRoute();
    const fb = window.__XYX_FALLBACK__ || {};
    catalogData = fb.catalog || null;
    manifestData = fb.manifest || null;
    workbuddyConfig = fb.workbuddy || null;
    pillarsData = fb.pillars?.pillars ? fb.pillars : null;

    let live = false;
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      await Promise.all([
        fetch('/config/catalog.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) catalogData = d; }).catch(() => {}),
        fetch('/config/workbuddy.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) workbuddyConfig = d; }).catch(() => {}),
        fetch('/config/pillars.json', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d?.pillars) pillarsData = d; }).catch(() => {}),
        fetch('/api/series/xiaoyexin-42/manifest', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) { manifestData = d; live = true; } }).catch(() => {})
      ]);
    }

    if (!catalogData || !pillarsData) return;
    indexSkills();
    renderAll();

    const probeEl = document.getElementById('probeNote');
    if (probeEl) {
      probeEl.textContent = live
        ? '12 套配方 · WorkBuddy 小程序即粘即装'
        : '离线就绪 · WorkBuddy 小程序即粘即装';
    }
  }

  /* ==================== 全局交互代理 ==================== */
  window.addEventListener('popstate', () => {
    applyHashRoute();
    renderAll();
  });

  window.addEventListener('hashchange', () => {
    applyHashRoute();
    renderAll();
  });

  document.addEventListener('click', (e) => {
    const openPillarBtn = e.target.closest('[data-open-pillar]');
    if (openPillarBtn) {
      navigateToPillar(openPillarBtn.dataset.openPillar);
      return;
    }

    const scenarioBtn = e.target.closest('[data-scenario]');
    if (scenarioBtn) {
      activeScenario = scenarioBtn.dataset.scenario;
      renderMain();
      return;
    }

    if (e.target.closest('#toggleAllGalleryBtn')) {
      showAllGallery = !showAllGallery;
      renderMain();
      return;
    }

    const useRecipeBtn = e.target.closest('[data-use-recipe]');
    if (useRecipeBtn) {
      const recipe = findRecipeById(useRecipeBtn.dataset.useRecipe);
      if (recipe) {
        const ids = (recipe.combo || []).map((c) => c.id);
        openWorkBuddySheet(ids, `使用「${recipe.title}」`);
      }
      return;
    }

    const saveRecipeBtn = e.target.closest('[data-save-recipe]');
    if (saveRecipeBtn) {
      const recipe = findRecipeById(saveRecipeBtn.dataset.saveRecipe);
      if (recipe) {
        const ids = (recipe.combo || []).map((c) => c.id).filter((id) => skillById[id]?._downloadUrl);
        const allSaved = ids.length > 0 && ids.every((id) => basketIds.includes(id));
        if (allSaved) {
          basketIds = basketIds.filter((id) => !ids.includes(id));
          showToast('已将整套配方移出清单');
        } else {
          for (const id of ids) {
            if (!basketIds.includes(id)) basketIds.push(id);
          }
          showToast(`已将「${recipe.scenarioTag}」${ids.length} 间工具加入清单`);
        }
        saveBasket();
        renderMain();
      }
      return;
    }

    const useSkillBtn = e.target.closest('[data-use-skill]');
    if (useSkillBtn) {
      e.stopPropagation();
      openWorkBuddySheet([useSkillBtn.dataset.useSkill]);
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
        showToast('已加入清单');
      }
      saveBasket();
      renderMain();
      if (!document.getElementById('detailSheet').hidden) openDetailSheet(id);
      return;
    }

    const detailTrigger = e.target.closest('[data-open-detail]');
    if (detailTrigger) {
      openDetailSheet(detailTrigger.dataset.openDetail);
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
      copyClipboard(txt).then((ok) => showToast(ok ? '✓ 已重新复制口令' : '请长按上方口令框手动复制'));
    }
  });

  document.getElementById('backHomeBtn').addEventListener('click', () => navigateHome());

  document.getElementById('searchToggleBtn').addEventListener('click', () => {
    const panel = document.getElementById('searchPanel');
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    document.getElementById('searchToggleBtn').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      document.getElementById('searchInput').focus();
    } else if (searchQuery) {
      searchQuery = '';
      document.getElementById('searchInput').value = '';
      document.getElementById('searchClearBtn').hidden = true;
      renderAll();
    }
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

  const openDirectQr = () => {
    const valid = basketIds.filter((id) => skillById[id]?._downloadUrl);
    openWorkBuddySheet(valid.length ? valid : ['16', '11'], valid.length ? undefined : '打开 WorkBuddy 微信小程序');
  };
  document.getElementById('openQrDirectBtn').addEventListener('click', openDirectQr);
  document.getElementById('openQrSubBtn').addEventListener('click', openDirectQr);

  document.getElementById('openBasketBtn').addEventListener('click', openBasketSheet);
  document.getElementById('goWorkBuddyBatchBtn').addEventListener('click', () => {
    const valid = basketIds.filter((id) => skillById[id]?._downloadUrl);
    openWorkBuddySheet(valid.length ? valid : ['16', '11']);
  });
  document.getElementById('basketConfirmGoBtn').addEventListener('click', () => {
    openWorkBuddySheet(basketIds);
  });
  document.getElementById('clearBasketBtn').addEventListener('click', () => {
    basketIds = [];
    saveBasket();
    closeSheets();
    renderMain();
    showToast('已清空清单');
  });

  init();
})();
