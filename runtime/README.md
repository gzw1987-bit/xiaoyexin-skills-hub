# Runtime Scripts

- `build_series.py`：读取 `config/*.json` 与 `skills-src/*`，打包全部 38 个活跃 `.zip`、生成 `dist/manifest.json` 并同步 `web/assets/fallback-data.js`。
- `serve.py`：零依赖本地 HTTP 服务，提供门户三视图、实时探针 `/api/series/xiaoyexin-42/manifest` 与严格 GET-only 下载端点 `/s/<packageId>/download`。
- `scaffold_skill.py`：一键初始化符合小野心工程规范的新技能源码目录（含 `SKILL.md + references + scripts + tests`）。
