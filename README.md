# 小野心 · XiaoYeXin 技能工具箱中枢

> 面向 25–40 岁清醒独立女性创作者与轻创业主理人的 AI 灵感工坊与工程化技能分发体系。

## 包含三大完整模块

1. **前端三视图交互门户 (`web/`)**
   - **灵感工坊目录 (`index.html`)**：七大篇章 42 间工坊 + 2 间主理人诊断室（`D01/D02`）+「小野心领路管家（`xyx-help`）」，支持权威探针每 5 分钟实时同步、分类筛选、全文检索自动展开折叠详情、依赖锚点高亮与一键复制 Agent 安装指令。
   - **六维跃迁罗盘 (`compass.html`)**：主六边形平衡场 SVG + 6 张 1:1 小倍数切片，悬停/点击任意维度实时联动高亮对应技能并一键跳转。
   - **技能赋能星图 (`graph.html`)**：42 节点 × 7 篇章 × 57 条有向赋能边（档案赋能 10 / 产物衔接 36 / 规范赋能 7 / 质量把关 4），支持「技能星环 / 七大群组」双视图、图例筛选、节点上下游聚焦抽屉、流光粒子动效、滚轮缩放拖拽与暖昼/暗夜双主题。
2. **权威探针与零摩擦分发底座 (`runtime/scripts/` + `skills-src/xyx-help/`)**
   - `build_series.py`：一键将全部技能打包为标准 `.zip` 技能包（全部 38 个活跃下载包），生成 `schemaVersion: 1` 规范的 `dist/manifest.json` 并同步前端离线回退数据。
   - `serve.py`：零依赖 HTTP 服务，同时托管三视图门户、实时探针 `/api/series/xiaoyexin-42/manifest` 与下载网关 `/s/<packageId>/download`（严格 GET-only / HEAD→403 / `application/zip`）。
   - `xyx-help`（小野心领路管家）：零依赖 Python CLI，支持离线目录选型（`catalog`）、联机探针扫描本机版本（`check`）、备份原子升级（`update --apply`）、指定包全新安装（`install --apply`）与有据 FAQ 检索（`help.py`）。
   - `scaffold_skill.py`：一键生成符合标准目录范式（`SKILL.md + README + SOURCE-NOTES + references + scripts + tests`）的新技能脚手架。
3. **重工程化核心枢纽技能源码 (`skills-src/`)**
   - `xyx-help`（总管家）：选型 + 探针检测 + 备份原子安装更新 + FAQ。
   - `xyx-positioning`（01 个人定位教练）：6 维主理人访谈与 `XYX_Profile.md` 档案锁校验器。
   - `xyx-brand`（16 品牌审美管家）：OKLCH 色彩计算 + 本机中文字体实查 + `brand-lock.json` / `design-tokens.css` 生成 + 下游物料过期标脏审计。
   - `xyx-track-doctor`（D01 赛道与人设诊断室）：商业变现路径倒推 + 5 行定位交接底卡 + 独立离线 HTML 坐标系诊断报告生成。
   - `xyx-copy-doctor`（D02 选题与文案诊断室）：承接 D01 5 行底卡 + 选题三档评级 + 前 3 秒留存与情绪起伏体检报告生成。

## 30 秒快速启动

```bash
# 1. 一键构建全部 38 个技能 zip 包、权威探针 manifest.json 与离线数据
python3 runtime/scripts/build_series.py

# 2. 启动本地门户与探针分发服务（默认 http://127.0.0.1:8790）
python3 runtime/scripts/serve.py --port 8790

# 3. 运行全量端到端自动化测试（含探针契约、38 包完整性与 CLI 实测）
python3 -m unittest discover -s tests -v
```

## 替换为你的真实业务资产

只需编辑 `config/catalog.json`、`config/graph.json`、`config/compass.json`（或在 `skills-src/` 下用 `scaffold_skill.py` 扩展技能源码），再重新执行 `python3 runtime/scripts/build_series.py` 即可全站同步生效。
