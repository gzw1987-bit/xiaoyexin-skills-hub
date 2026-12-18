"""四类状态比对与可读报告生成（可更新 / 已最新 / 未安装 / 本机独有）。"""
from __future__ import annotations

from .versions import compare_versions


def build_check_report(manifest: dict, installed: dict[str, list[dict]]) -> dict:
    """将线上探针包清单与本机扫描结果归纳为四类清晰状态。"""
    remote_by_pkg = {p["package"]: p for p in manifest["packages"]}
    upgradable: list[dict] = []
    up_to_date: list[dict] = []
    not_installed: list[dict] = []
    local_only: list[dict] = []

    for pkg_name, remote in remote_by_pkg.items():
        locals_list = installed.get(pkg_name)
        if not locals_list:
            not_installed.append(
                {
                    "package": pkg_name,
                    "remoteVersion": remote["version"],
                    "skillIds": remote["skillIds"],
                    "downloadUrl": remote["downloadUrl"],
                }
            )
            continue

        needs_upgrade = []
        latest_entries = []
        for loc in locals_list:
            cmp_res = compare_versions(loc.get("version"), remote["version"])
            entry = {
                "package": pkg_name,
                "localVersion": loc.get("version"),
                "remoteVersion": remote["version"],
                "path": loc["path"],
                "skillIds": remote["skillIds"],
                "downloadUrl": remote["downloadUrl"],
                "status": "unknown_local_version" if cmp_res is None else ("upgradable" if cmp_res < 0 else "up_to_date"),
            }
            if cmp_res is None or cmp_res < 0:
                needs_upgrade.append(entry)
            else:
                latest_entries.append(entry)

        upgradable.extend(needs_upgrade)
        up_to_date.extend(latest_entries)

    for pkg_name, locals_list in installed.items():
        if pkg_name not in remote_by_pkg:
            for loc in locals_list:
                local_only.append(
                    {
                        "package": pkg_name,
                        "localVersion": loc.get("version"),
                        "path": loc["path"],
                    }
                )

    return {
        "series": manifest.get("series"),
        "updatedAt": manifest.get("updatedAt"),
        "counts": {
            "upgradable": len(upgradable),
            "up_to_date": len(up_to_date),
            "not_installed": len(not_installed),
            "local_only": len(local_only),
        },
        "upgradable": upgradable,
        "up_to_date": up_to_date,
        "not_installed": not_installed,
        "local_only": local_only,
    }


def format_report_text(report: dict) -> str:
    """格式化终端可读中文摘要。"""
    c = report["counts"]
    lines = [
        f"小野心技能探针检测报告（系列：{report.get('series')} · 探针更新：{report.get('updatedAt')}）",
        f"统计：可更新 {c['upgradable']} ｜ 已最新 {c['up_to_date']} ｜ 未安装 {c['not_installed']} ｜ 本机独有 {c['local_only']}",
        "",
    ]
    if report["upgradable"]:
        lines.append("【可更新】")
        for item in report["upgradable"]:
            ids = ",".join(item["skillIds"])
            lines.append(
                f"  - {item['package']} ({ids}): v{item['localVersion'] or '?'} -> v{item['remoteVersion']} ({item['path']})"
            )
        lines.append("")
    if report["up_to_date"]:
        lines.append("【已最新】")
        for item in report["up_to_date"]:
            ids = ",".join(item["skillIds"])
            lines.append(f"  - {item['package']} ({ids}): v{item['localVersion']} ({item['path']})")
        lines.append("")
    if report["not_installed"]:
        lines.append(f"【未安装（{len(report['not_installed'])} 个包）】")
        for item in report["not_installed"][:12]:
            ids = ",".join(item["skillIds"])
            lines.append(f"  - {item['package']} ({ids}): v{item['remoteVersion']}")
        if len(report["not_installed"]) > 12:
            lines.append(f"  ... 其余 {len(report['not_installed']) - 12} 个包可用 --json 查看")
        lines.append("")
    if report["local_only"]:
        lines.append("【本机独有（仅提示，不修改）】")
        for item in report["local_only"]:
            lines.append(f"  - {item['package']}: v{item['localVersion'] or '?'} ({item['path']})")
    return "\n".join(lines).rstrip()
