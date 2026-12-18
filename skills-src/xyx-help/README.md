# 小野心·领路管家 (`xyx-help`)

「小野心」创作者技能体系的总入口管家，纯 Python 标准库零第三方依赖实现，支持：

- **离线选型**：`python3 scripts/skills.py catalog [--query 关键词] [--json]`
- **版本探测**：`python3 scripts/skills.py check [--probe-url URL] [--location DIR] [--json]`
- **备份升级**：`python3 scripts/skills.py update --apply [--package PKG] [--backup-root DIR]`
- **指定安装**：`python3 scripts/skills.py install --package PKG --location DIR --apply`
- **有据 FAQ**：`python3 scripts/help.py answer --query "问题"` / `doctor`
