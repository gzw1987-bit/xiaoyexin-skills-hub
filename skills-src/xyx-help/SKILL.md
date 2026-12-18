---
name: xyx-help
version: "1.0"
display_name: 小野心·领路管家
description: 小野心工具箱一站式领路管家：离线选工坊（内置 42 间灵感工坊＋2 间主理人诊断室目录）、联机权威探针检更新（输出可更新/已最新/未安装/本机独有四类清单）、安全备份并原子安装或升级技能包、以及有据可查的新手常见问题答疑。
preferred_when:
  - 主理人问「我该先装哪一间工坊」「做小红书/播客/海报推荐哪个技能」—— 查内置目录选型
  - 主理人问「我装的技能是不是最新版」「检查小野心技能更新」—— 联机探针扫描本机
  - 主理人要求「帮我安装 xyx-brand」「把可更新的技能全部升级」—— 确认后备份并原子安装/升级
  - 主理人询问小野心工具箱上手步骤、品牌审美锁依赖、主理人诊断室上下游衔接等 FAQ
not_for:
  - 默认绝不修改本机目录：catalog 与 check 均只读，install 与 update 必须显式传入 --apply
  - 不遍历用户私密档案或外部素材，只扫描技能目录下的 SKILL.md
  - 探针异常或 zip 内版本号与探针不一致时直接报错跳过，绝不静默采信或回退旧缓存
---

# 小野心·领路管家 (`xyx-help` v1.0)

欢迎来到「小野心」灵感工坊。先装好这一个管家，就能一站式解决四件事：

| 你想做什么 | 管家帮你做 | 零依赖命令 |
| :--- | :--- | :--- |
| **① 选哪间工坊** | 离线检索 42 间工坊＋2 间诊断室中文目录 | `python3 scripts/skills.py catalog --query 海报` |
| **② 查哪些要更新** | 读取权威探针，比对本机已装版本输出四类清单 | `python3 scripts/skills.py check` |
| **③ 升级已装技能** | 自动备份原目录、校验 zip 与 frontmatter 后原子替换 | `python3 scripts/skills.py update --apply` |
| **④ 安装指定技能** | 按英文包名下载并安全解压到目标技能目录 | `python3 scripts/skills.py install --package xyx-brand --location ~/.agents/skills --apply` |
| **⑤ 查上手 FAQ** | 在本包 `faqs/` 有据知识库中检索并给出来源标题 | `python3 scripts/help.py answer --query "怎么开始"` |

## 必守五条工程铁律

1. **按唯一包去重探测**：`xyx-audio-studio` 一包六景（28–33）只下载校验一次即可全部生效。
2. **只认 GET，禁发 HEAD**：下载网关对 `HEAD` 返回 `403`，探针与下载统一只用 `GET`。
3. **版本比较用整数元组**：`(major, minor)` 严格按整数比较（`1.10 > 1.9`），禁止字符串或浮点比较。
4. **zip 内 `SKILL.md` 为版本权威**：解压至临时目录后先校验 `name` 与 `version` 与探针完全一致，任一不符立即中止并不写入半成品。
5. **只读优先 + 备份可回滚**：默认只读扫描；执行 `--apply` 更新前必先完整备份原目录。

详见 [references/目录与更新规则.md](references/目录与更新规则.md)。
