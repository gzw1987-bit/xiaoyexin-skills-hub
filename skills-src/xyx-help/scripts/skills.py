#!/usr/bin/env python3
"""小野心领路管家 CLI：离线选工坊 / 探针检更新 / 备份原子更新 / 指定安装。"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_ROOT = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from updater_core.install import InstallError, install_package, update_package  # noqa: E402
from updater_core.manifest import DEFAULT_PROBE_URL, ProbeError, fetch_manifest  # noqa: E402
from updater_core.report import build_check_report, format_report_text  # noqa: E402
from updater_core.scan import default_locations, scan_installed  # noqa: E402


def _load_catalog() -> dict:
    cat_file = SKILL_ROOT / "catalog" / "skills-42.json"
    if not cat_file.is_file():
        raise FileNotFoundError(f"内置目录文件缺失：{cat_file}")
    return json.loads(cat_file.read_text(encoding="utf-8"))


def _flatten_catalog(cat: dict) -> list[dict]:
    items: list[dict] = []
    if cat.get("helper"):
        h = dict(cat["helper"])
        h["id"] = "help"
        h["category"] = "总入口管家"
        items.append(h)
    for group in cat.get("categories", []):
        gname = f"{group['numeral']}｜{group['name']}"
        for s in group.get("skills", []):
            row = dict(s)
            row["category"] = gname
            items.append(row)
    docs = cat.get("doctors") or {}
    for s in docs.get("skills", []):
        row = dict(s)
        row["category"] = docs.get("title", "主理人诊断室")
        items.append(row)
    return items


def cmd_catalog(args: argparse.Namespace) -> int:
    cat = _load_catalog()
    rows = _flatten_catalog(cat)
    q = (args.query or "").strip().lower()
    if q:
        matched = []
        for r in rows:
            hay = " ".join(
                str(r.get(k) or "")
                for k in ("id", "name", "package", "category", "what", "scene", "prepare", "reminder")
            ).lower()
            if q in hay:
                matched.append(r)
        rows = matched

    if args.json:
        print(json.dumps({"count": len(rows), "items": rows}, ensure_ascii=False, indent=2))
        return 0

    if not rows:
        print(f"未找到与「{args.query}」匹配的工坊，试试换个场景词（如：小红书、播客、海报、诊断）。")
        return 0

    print(f"小野心灵感工坊目录（命中 {len(rows)} 间）\n")
    for r in rows:
        dep_note = f"  [依赖：{r['depLabel']}]" if r.get("depLabel") else ""
        warn_note = f"  [提示：{r['warn']}]" if r.get("warn") else ""
        print(f"[{r['id']}] {r['name']} ({r['package']}) · {r['category']}{dep_note}{warn_note}")
        print(f"    用途：{r['what']}")
        if r.get("scene"):
            print(f"    场景：{r['scene']}")
    return 0


def _resolve_locations(locs: list[str] | None) -> list[Path]:
    if locs:
        return [Path(p).expanduser() for p in locs]
    return default_locations()


def cmd_check(args: argparse.Namespace) -> int:
    try:
        manifest = fetch_manifest(args.probe_url)
    except ProbeError as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 2
    installed = scan_installed(_resolve_locations(args.location))
    report = build_check_report(manifest, installed)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(format_report_text(report))
    return 0


def cmd_install(args: argparse.Namespace) -> int:
    if not args.apply:
        print("只读演练模式：请显式追加 --apply 确认写入本机技能目录。", file=sys.stderr)
        return 2
    try:
        manifest = fetch_manifest(args.probe_url)
    except ProbeError as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 2
    remote_by_pkg = {p["package"]: p for p in manifest["packages"]}
    pkg_meta = remote_by_pkg.get(args.package)
    if not pkg_meta:
        print(f"错误：not_in_probe（探针中不存在可下载包 {args.package!r}）", file=sys.stderr)
        return 2
    try:
        res = install_package(pkg_meta, Path(args.location))
    except InstallError as exc:
        print(f"安装失败：{exc}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(f"已安装 {res['package']} v{res['version']} -> {res['target']}")
    return 0


def cmd_update(args: argparse.Namespace) -> int:
    try:
        manifest = fetch_manifest(args.probe_url)
    except ProbeError as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 2
    installed = scan_installed(_resolve_locations(args.location))
    report = build_check_report(manifest, installed)
    targets = report["upgradable"]
    if args.package:
        targets = [t for t in targets if t["package"] == args.package]

    if not targets:
        msg = {"updated": [], "message": "所有已安装的小野心技能均已是最新版本"}
        print(json.dumps(msg, ensure_ascii=False, indent=2) if args.json else msg["message"])
        return 0

    if not args.apply:
        if args.json:
            print(json.dumps({"dryRun": True, "pending": targets}, ensure_ascii=False, indent=2))
        else:
            print(f"发现 {len(targets)} 个可更新技能（只读演练；追加 --apply 执行备份并替换）：")
            for t in targets:
                print(f"  - {t['package']}: v{t['localVersion']} -> v{t['remoteVersion']} ({t['path']})")
        return 0

    remote_by_pkg = {p["package"]: p for p in manifest["packages"]}
    backup_root = Path(args.backup_root).expanduser()
    results = []
    errors = []
    for item in targets:
        try:
            res = update_package(remote_by_pkg[item["package"]], Path(item["path"]), backup_root)
            results.append(res)
        except InstallError as exc:
            errors.append({"package": item["package"], "path": item["path"], "error": str(exc)})

    summary = {"updated": results, "failed": errors}
    if args.json:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
    else:
        for r in results:
            print(f"已更新 {r['package']} -> v{r['version']}（备份：{r['backup']}）")
        for e in errors:
            print(f"跳过 {e['package']}：{e['error']}", file=sys.stderr)
    return 1 if errors else 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="小野心领路管家 · 选工坊 / 检更新 / 安全安装升级")
    sub = p.add_subparsers(dest="cmd", required=True)

    p_cat = sub.add_parser("catalog", help="离线检索 42+2 灵感工坊中文目录")
    p_cat.add_argument("--query", default="", help="按关键词筛选")
    p_cat.add_argument("--json", action="store_true", help="JSON 输出")
    p_cat.set_defaults(func=cmd_catalog)

    p_chk = sub.add_parser("check", help="联网探测权威探针并与本机已装版本比对（只读）")
    p_chk.add_argument("--probe-url", default=DEFAULT_PROBE_URL)
    p_chk.add_argument("--location", action="append", help="指定扫描目录，可多次传入")
    p_chk.add_argument("--json", action="store_true")
    p_chk.set_defaults(func=cmd_check)

    p_ins = sub.add_parser("install", help="下载并全新安装指定技能包（需 --apply）")
    p_ins.add_argument("--package", required=True, help="英文包名，如 xyx-brand")
    p_ins.add_argument("--location", required=True, help="目标技能根目录")
    p_ins.add_argument("--probe-url", default=DEFAULT_PROBE_URL)
    p_ins.add_argument("--apply", action="store_true", help="显式确认执行写入")
    p_ins.add_argument("--json", action="store_true")
    p_ins.set_defaults(func=cmd_install)

    p_upd = sub.add_parser("update", help="备份并原子更新本机可升级技能（需 --apply）")
    p_upd.add_argument("--package", default="", help="仅更新指定包名")
    p_upd.add_argument("--location", action="append", help="指定扫描目录")
    p_upd.add_argument("--backup-root", default=str(Path.home() / ".xiaoyexin-skill-backups"))
    p_upd.add_argument("--probe-url", default=DEFAULT_PROBE_URL)
    p_upd.add_argument("--apply", action="store_true", help="显式确认执行备份与替换")
    p_upd.add_argument("--json", action="store_true")
    p_upd.set_defaults(func=cmd_update)

    return p


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
