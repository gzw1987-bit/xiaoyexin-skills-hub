#!/usr/bin/env python3
"""XYX_Profile.md 个人定位档案锁生成器与校验器（显式保存闸门）。"""
from __future__ import annotations

import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import sys

REQUIRED_SECTIONS = [
    "## 1. 起步契机",
    "## 2. 体验资产",
    "## 3. 主场定位",
    "## 4. 隐私与表达边界",
    "## 5. 可持续创作节奏",
    "## 6. 轻变现验证",
]


def render_profile(
    name: str,
    stage: str,
    assets: str,
    audience: str,
    boundary: str,
    rhythm: str,
    offer: str,
) -> str:
    today = date.today().isoformat()
    body = f"""# XYX_Profile · {name} 主理人定位档案

> 档案协议：`xyx-profile-lock/v1` · 更新日期：`{today}` · 仅限主理人显式授权后供下游工坊只读引用。

## 1. 起步契机
{stage}

## 2. 体验资产
{assets}

## 3. 主场定位
{audience}

## 4. 隐私与表达边界
{boundary}

## 5. 可持续创作节奏
{rhythm}

## 6. 轻变现验证
{offer}
"""
    digest = hashlib.sha256(body.encode("utf-8")).hexdigest()[:16]
    return body + f"\n<!-- xyx-profile-hash: {digest} -->\n"


def validate_profile(path: Path) -> dict:
    if not path.is_file():
        return {"ok": False, "error": f"档案不存在：{path}", "missing": REQUIRED_SECTIONS}
    text = path.read_text(encoding="utf-8")
    missing = [sec for sec in REQUIRED_SECTIONS if sec not in text]
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
    return {
        "ok": len(missing) == 0,
        "file": str(path.resolve()),
        "missing": missing,
        "contentHash": digest,
        "sectionsFound": len(REQUIRED_SECTIONS) - len(missing),
    }


def main() -> int:
    p = argparse.ArgumentParser(description="小野心个人定位档案锁工具")
    sub = p.add_subparsers(dest="cmd", required=True)

    p_init = sub.add_parser("init", help="生成 XYX_Profile.md（需 --confirm-save 才落盘）")
    p_init.add_argument("--output", required=True)
    p_init.add_argument("--name", default="主理人")
    p_init.add_argument("--stage", default="希望把过去 8 年的专业与审美积累转化为长期个人品牌。")
    p_init.add_argument("--assets", default="品牌策划实战、独居生活秩序、轻资产财务管理经验。")
    p_init.add_argument("--audience", default="25–40 岁清醒独立女性，主阵地小红书＋公众号＋播客。")
    p_init.add_argument("--boundary", default="不晒家人隐私、不制造容貌或年龄焦虑、不接三无夸大广。")
    p_init.add_argument("--rhythm", default="每周投入 6 小时：2 篇小红书图文 + 1 篇深度专栏/播客。")
    p_init.add_argument("--offer", default="1v1 个人品牌诊断轻咨询 + 可复用的视觉与工作流模板。")
    p_init.add_argument("--confirm-save", action="store_true", help="显式确认写入磁盘")

    p_val = sub.add_parser("validate", help="校验 XYX_Profile.md 六维完整性")
    p_val.add_argument("--file", required=True)
    p_val.add_argument("--json", action="store_true")

    args = p.parse_args()
    if args.cmd == "init":
        content = render_profile(args.name, args.stage, args.assets, args.audience, args.boundary, args.rhythm, args.offer)
        if not args.confirm_save:
            print("【预览模式 · 未写入磁盘】确认无误后请追加 --confirm-save 保存。\n")
            print(content)
            return 0
        out = Path(args.output).expanduser().resolve()
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(content, encoding="utf-8")
        print(f"已保存个人定位档案锁：{out}")
        return 0

    res = validate_profile(Path(args.file))
    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print("校验通过" if res["ok"] else f"校验未通过，缺少：{res['missing']}")
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
