#!/usr/bin/env python3
"""小野心标准技能工程脚手架生成器。

用法：
  python3 runtime/scripts/scaffold_skill.py --id 08 --pkg xyx-writer --name "深度长文主编" --desc "结合档案与核实素材编排深度长文"
"""
from __future__ import annotations

import argparse
from datetime import date
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
SKILLS_SRC = ROOT / "skills-src"


def scaffold_skill(skill_id: str, pkg: str, name: str, desc: str, version: str = "1.0", force: bool = False) -> Path:
    target = SKILLS_SRC / pkg
    if target.exists() and not force:
        raise FileExistsError(f"目录已存在：{target}（追加 --force 可覆盖）")
    today = date.today().isoformat()

    (target / "references").mkdir(parents=True, exist_ok=True)
    (target / "scripts").mkdir(parents=True, exist_ok=True)
    (target / "tests").mkdir(parents=True, exist_ok=True)
    (target / "examples").mkdir(parents=True, exist_ok=True)

    (target / "SKILL.md").write_text(
        f"""---
name: {pkg}
version: "{version}"
display_name: 小野心·{name}
description: {desc}
preferred_when:
  - 主理人需要执行「{skill_id} {name}」场景并获得确定性验收结果
not_for:
  - 不编造未经核实的事实与数据
  - 不在未经确认的情况下自动对外发布或覆盖原文件
---

# 小野心·{name} (`{pkg}` v{version})

> 编号：`{skill_id}` · 创建日期：`{today}`

## 核心职责

{desc}

## 执行纪律

1. 先核对主理人输入与前置锁文件（`XYX_Profile.md` / `brand-lock.json`）。
2. 先产出结构方案待主理人拍板，再执行本地脚本生成产物。
3. 交付前运行 `python3 scripts/run.py --self-check` 并附验收摘要。

参考文档：[references/专业方法.md](references/专业方法.md) · [references/执行与验收.md](references/执行与验收.md)
""",
        encoding="utf-8",
    )

    (target / "README.md").write_text(
        f"# 小野心·{name} (`{pkg}`)\n\n- 编号：`{skill_id}`\n- 版本：`v{version}`\n- 定位：{desc}\n",
        encoding="utf-8",
    )
    (target / "SOURCE-NOTES.md").write_text(
        f"# 来源与变更记录\n\n- `v{version}` (`{today}`)：由 `scaffold_skill.py` 初始化标准工程骨架。\n",
        encoding="utf-8",
    )
    (target / "references" / "专业方法.md").write_text(
        f"# {name} · 专业方法与反幻觉边界\n\n- 输入检查项：\n- 关键判断框架：\n- 禁用清单：\n",
        encoding="utf-8",
    )
    (target / "references" / "执行与验收.md").write_text(
        f"# {name} · 执行与验收清单\n\n- [ ] 已读取并核对上游锁文件\n- [ ] 无编造数据与越界承诺\n- [ ] 单元测试通过\n",
        encoding="utf-8",
    )
    (target / "scripts" / "run.py").write_text(
        f'''#!/usr/bin/env python3
"""{name} ({pkg}) 确定性执行脚本骨架。"""
from __future__ import annotations

import argparse
import json


def self_check() -> dict:
    return {{"ok": True, "package": "{pkg}", "version": "{version}"}}


def main() -> int:
    p = argparse.ArgumentParser(description="小野心·{name} CLI")
    p.add_argument("--self-check", action="store_true", help="运行确定性自检")
    args = p.parse_args()
    if args.self_check:
        print(json.dumps(self_check(), ensure_ascii=False, indent=2))
        return 0
    print("请传入 --self-check 或扩展业务逻辑。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
''',
        encoding="utf-8",
    )
    (target / "tests" / f"test_{pkg.replace('-', '_')}.py").write_text(
        f'''import importlib.util
from pathlib import Path
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "run.py"


class TestSkillScaffold(unittest.TestCase):
    def test_self_check(self):
        spec = importlib.util.spec_from_file_location("skill_run", SCRIPT)
        mod = importlib.util.module_from_spec(spec)
        assert spec and spec.loader
        spec.loader.exec_module(mod)
        res = mod.self_check()
        self.assertTrue(res["ok"])
        self.assertEqual(res["package"], "{pkg}")


if __name__ == "__main__":
    unittest.main()
''',
        encoding="utf-8",
    )
    return target


def main() -> int:
    p = argparse.ArgumentParser(description="生成小野心标准化工程技能脚手架")
    p.add_argument("--id", required=True, dest="skill_id", help="工坊编号，如 08 / D03")
    p.add_argument("--pkg", required=True, help="英文包名，如 xyx-writer")
    p.add_argument("--name", required=True, help="中文名称")
    p.add_argument("--desc", default="待补充工坊职责说明")
    p.add_argument("--version", default="1.0")
    p.add_argument("--force", action="store_true")
    args = p.parse_args()
    try:
        out = scaffold_skill(args.skill_id, args.pkg, args.name, args.desc, args.version, args.force)
    except FileExistsError as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 1
    print(f"已生成技能工程脚手架：{out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
