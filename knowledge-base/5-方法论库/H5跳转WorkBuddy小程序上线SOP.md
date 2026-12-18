# 小野心 H5 跳转 WorkBuddy 微信小程序上线 SOP

- **沉淀形态**：标准作业流程（SOP）
- **出处与日期**：`xiaoyexin-skills-hub` 移动端 H5 落地闭环（2026-12-18）
- **退役条件**：当微信小程序开放跨沙箱接收浏览器下载文件，或项目不再以 WorkBuddy 小程序作为移动端承接入口时归档/删除。

## 1. 微信端硬边界（设计前提）

1. **禁止无交互自动跳转**：微信禁止 H5 页面在触发文件下载后静默自动拉起第三方小程序，必须由用户主动点击或长按识别。
2. **禁止跨沙箱传 `.zip` 文件**：手机浏览器/微信内置 WebView 下载到本地的 `.zip` 无法自动传给 WorkBuddy 小程序；最稳方案是点击「去 WorkBuddy 安装使用」时**自动复制标准安装口令**（`请安装以下技能：<公网zip链接>`，多选时自动按 `package` 去重），进入小程序直接粘贴发送。
3. **三条跳转通道的能力分级**：
   - **零门槛立即可用（推荐首期）**：配置 WorkBuddy 小程序码图片（微信内长按识别 1 秒进小程序）。
   - **外部浏览器一键唤起（可选）**：仅当拿到 WorkBuddy 官方提供的 `URL Scheme` / 短链（`weixin://dl/business/...`）时可用，第三方无法代签。
   - **微信内原生按钮直达（进阶）**：需自有已认证微信服务号 + 配置 JS 安全域名 + 后端提供 JS-SDK 签名接口 + 填入 WorkBuddy 小程序原始 ID（`gh_xxxx`）以启用 `<wx-open-launch-weapp>`。

## 2. 上线配置两步走

### 第一步：WorkBuddy 小程序码（已预置）

1. 已从 `https://www.workbuddy.cn/` 下载区域提取官方 430×430 微信小程序码并保存至 `web/assets/workbuddy-qr.png`。
2. `config/workbuddy.json` 已默认配置 `"miniProgramQrImage": "assets/workbuddy-qr.png"`：
   - 后续如官方更新小程序码，直接覆盖替换该 PNG 文件即可；
   - 若拿到官方直达短链可填入 `"urlSchemeOrShortLink"`；
   - 若未来接入自有认证服务号，可开启 `"openLaunchWeapp.enabled": true` 并填入 `username`（`gh_xxxx`）与后端签名接口。

### 第二步：切换公网 HTTPS 域名并重建

手机真机无法访问 `http://127.0.0.1:8790`。部署到公网 HTTPS 域名（如 `https://skills.example.com`）前，务必运行：

```bash
cd /home/gezhengewen/projects/xiaoyexin-skills-hub
python3 runtime/scripts/build_series.py --base-url https://你的公网域名
python3 -m unittest discover -s tests -v
```

> 注意：跑完 `unittest` 后需再次执行带真实公网 `--base-url` 的 `build_series.py`，确保 `dist/manifest.json` 与 `web/assets/fallback-data.js` 中的下载链接为正式 HTTPS 地址。

## 3. 正式线上架构与一键更新（已上线）

- **线上永久入口**：
  - 手机 H5 版：`https://xyx.gezhengwen.com/h5.html`（短链 `https://xyx.gezhengwen.com/h5`）
  - 桌面创作桌搭：`https://xyx.gezhengwen.com/`
  - 六维跃迁罗盘：`https://xyx.gezhengwen.com/compass.html`
  - 技能赋能星图：`https://xyx.gezhengwen.com/graph.html`
- **托管组合**：阿里云 DNS（`gezhengwen.com` → `xyx CNAME gzw1987-bit.github.io`）+ GitHub Pages（`gzw1987-bit/xiaoyexin-skills-hub` `gh-pages` 分支 + 自动 Let's Encrypt HTTPS）。
- **避坑经验（2026-12-18 实测）**：
  1. 阿里云国内大陆 ECS（如杭州 `8.136.138.244`）在域名未完成 ICP 备案前会对 80/443 拦截返回 `Non-compliance ICP Filing`；使用海外静态托管（GitHub Pages）+ 阿里云子域名 CNAME 可免备案当天获得正式 HTTPS。
  2. 手机热点 + 本地代理环境下不要依赖 `cloudflared` 临时隧道（代理节点切换会导致 Fake-IP 断链报 `Error 1033`）。
  3. 微信 WebView 中 `navigator.clipboard.writeText` 可能偶发挂起阻塞，必须先同步展开 WorkBuddy 弹层再异步执行带超时竞速与 `execCommand('copy')` 兜底的剪贴板写入；同时在 H5 首页保留常驻小程序码卡片，保证零点击也能肉眼看到。
- **后续改完代码一键更新线上站点**：
  ```bash
  cd /home/gezhengewen/projects/xiaoyexin-skills-hub
  python3 runtime/scripts/build_pages.py --domain xyx.gezhengwen.com
  cd dist/gh-pages && git init -b gh-pages && git add -A && git commit -m "deploy: update" \
    && git push --force https://github.com/gzw1987-bit/xiaoyexin-skills-hub.git gh-pages:gh-pages && rm -rf .git
  ```

## 4. 验收标准

- [ ] 微信内打开 `https://你的公网域名/h5` 或 `/h5.html`，390px 视口无横向滚动条、控制台零报错。
- [ ] 点击任意工坊「去 WorkBuddy 安装使用 ↗」，剪贴板自动写入 HTTPS 安装口令，弹层清晰展示口令预览与小程序码。
- [ ] 「我的灵感篮」选中 `28–33` 多间声音工坊时，批量口令自动去重为 1 个 `xyx-audio-studio` 包。
- [ ] 在微信内长按小程序码进入 WorkBuddy，粘贴发送后能正常下载并安装技能包。
