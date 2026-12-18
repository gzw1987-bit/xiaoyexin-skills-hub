# 小野心 · 技能工具箱中枢 (`xiaoyexin-skills-hub`) 项目规则

## 项目边界与物理路径

- **物理路径**：`/home/gezhengewen/projects/xiaoyexin-skills-hub`
- **产品名称**：**小野心（XiaoYeXin）** —— 面向 25–40 岁清醒独立女性创作者与一人公司主理人的 AI 灵感工坊与技能分发中枢。
- **定位与隔离**：本仓库独立管理「小野心」品牌技能目录门户（三视图 Web）、权威探针分发底座（`manifest` + 本地打包/服务）、专属总管家技能（`xyx-help`）与核心枢纽技能源码（`skills-src/`）。严禁混入其他项目的私有客户数据、真实手机号或第三方付费课程受版权保护的原文本。

## 核心架构与单一事实源

- 所有目录文案、版本策略、57 条协作边与六维模型均由 `config/` 下三份 JSON 驱动：
  - `config/catalog.json`：七大篇章 42 间工坊 + `xyx-help` 总管家 + `D01/D02` 双诊断室（共 45 条目，38 个唯一活跃包）
  - `config/graph.json`：42 节点 × 7 群组 × 57 条有向赋能边（档案赋能 10 / 产物衔接 36 / 规范赋能 7 / 质量把关 4）
  - `config/compass.json`：「小野心 · 六维跃迁罗盘」上下双三格坐标系与技能映射
- 改动 `config/` 或 `skills-src/` 后，统一运行 `python3 runtime/scripts/build_series.py` 重建全部 `.zip` 包、`dist/manifest.json` 与前端离线回退数据 `web/assets/fallback-data.js`。

## 验收标准（创作者惊叹 vs 工程可证伪）

1. **视觉与人群契合（Google Stitch `Sunlit Studio` 暖阳设计系统，见 [DESIGN.md](DESIGN.md)）**：午后暖阳燕麦奶底（`#FFF9EF`）+ 蜜桃日晕（`#FFDBD0`）+ 焙杏陶土（`#94452C/#C86D51`）+ 尤加利鼠尾草（`#436654/#C2E9D2`）+ 蜂蜜奶油（`#F2E0CA`），零冰冷蓝、零生硬黑线、22px 抱枕卡片与漫射暖影，星图默认「暖阳客厅」并支持切换「烛火晚茶」；零江湖黑话、零廉价粉嫩、零第三方品牌残留。
2. **探针与分发铁律**：
   - 下载端点严格遵循只认 `GET`、`HEAD` 返回 `403`、`Content-Type: application/zip`；
   - 版本号按 `(major, minor)` 整数元组比较（`1.10 > 1.9`）；
   - zip 内 `SKILL.md` frontmatter `version` 为最终权威，不一致即报错跳过；
   - `xyx-help` 默认只读，安装/更新必须显式 `--apply` 且自动备份原目录可回滚。
3. **端到端验证**：`python3 -m unittest discover -s tests -v` 全绿 + 真实浏览器无控制台报错验收三视图（目录页 / 六维罗盘 / 技能星图）。

## 常用项目命令（均带项目语义前缀）

- 构建全量包与探针：`python3 runtime/scripts/build_series.py`
- 启动本地门户与探针服务：`python3 runtime/scripts/serve.py --port 8790`
- 生成标准技能脚手架：`python3 runtime/scripts/scaffold_skill.py --id 08 --pkg xyx-writer --name "深度长文主编"`
- 运行全量测试：`python3 -m unittest discover -s tests -v`

## 隐私与版权红线

- 严禁把任何第三方付费平台的账号 Token、推广兑换码、私有教程原文写入本仓库。
- 所有技能默认输出本地草稿/资产，不自动发帖、不自动扣费、不上传用户私密档案。
- 关键节点按 Orca 规范记录 Checkpoint（`$ORCA_CLI_COMMAND worktree set --worktree active --comment "..." --workspace-status in-review`）。
