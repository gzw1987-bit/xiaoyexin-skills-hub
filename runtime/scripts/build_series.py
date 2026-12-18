#!/usr/bin/env python3
"""小野心系列构建与探针生成引擎。

职责：
1. 读取 config/catalog.json、config/graph.json、config/compass.json。
2. 同步最新 catalog 到 skills-src/xyx-help/catalog/skills-42.json。
3. 为全部 38 个唯一活跃包生成真实 .zip 归档（dist/packages/<packageId>.zip）：
   - skills-src/<pkg>/ 存在时，打包完整重工程源码（含 scripts / references / tests / assets）；
   - 尚未手写源码的其余工坊，按标准工程范式生成完整可用的蓝图技能包（含 SKILL.md frontmatter + README + SOURCE-NOTES + references/工作指南.md）。
4. 输出权威探针 dist/manifest.json（schemaVersion: 1）与前端离线回退数据 web/assets/fallback-data.js。
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[2]
CONFIG_DIR = ROOT / "config"
SKILLS_SRC_DIR = ROOT / "skills-src"
DIST_DIR = ROOT / "dist"
PKG_OUT_DIR = DIST_DIR / "packages"
WEB_ASSETS_DIR = ROOT / "web" / "assets"

EXCLUDE_PARTS = {"__pycache__", ".pytest_cache", ".DS_Store"}


def deterministic_pkg_id(series: str, package: str, version: str) -> str:
    digest = hashlib.sha256(f"{series}:{package}:{version}".encode("utf-8")).hexdigest()
    return f"pkg_{digest[:16]}"


def _collect_all_skills(catalog: dict) -> list[dict]:
    items: list[dict] = []
    for cat in catalog["categories"]:
        for s in cat["skills"]:
            entry = dict(s)
            entry["_category"] = f"{cat['numeral']}｜{cat['name']}"
            items.append(entry)
    for s in (catalog.get("doctors") or {}).get("skills", []):
        entry = dict(s)
        entry["_category"] = catalog["doctors"]["title"]
        items.append(entry)
    helper = dict(catalog["helper"])
    helper["_category"] = "总入口管家"
    items.append(helper)
    return items


def _zip_directory(src_dir: Path, pkg_name: str, out_zip: Path) -> None:
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(src_dir.rglob("*")):
            if any(part in EXCLUDE_PARTS for part in path.parts):
                continue
            if path.is_dir() or path.suffix in {".pyc", ".pyo"}:
                continue
            rel = path.relative_to(src_dir)
            arcname = f"{pkg_name}/{rel.as_posix()}"
            zf.write(path, arcname)


def _zip_blueprint_package(pkg_name: str, entries: list[dict], out_zip: Path) -> None:
    primary = entries[0]
    ver = str(primary.get("version") or "1.0")
    released = str(primary.get("releasedAt") or "2026-12-18")
    is_multi = len(entries) > 1
    display_name = (
        f"小野心·情绪声音工作室（{entries[0]['id']}–{entries[-1]['id']} 一包六景）"
        if is_multi
        else f"小野心·{primary['name']}"
    )
    scenes_md = "\n".join(
        f"- **{e['id']} {e['name']}**：{e['what']}\n  - 典型场景：{e['scene']}\n  - 准备素材：{e['prepare']}\n  - 边界提醒：{e['reminder']}"
        for e in entries
    )
    dep_line = f"\n- **前置依赖**：{primary['depLabel']}（先读取 `brand-lock.json` 再执行）" if primary.get("depLabel") else ""
    warn_line = f"\n- **使用提示**：{primary['warn']}（建议先由上游工坊备好确认底稿）" if primary.get("warn") else ""

    skill_md = f"""---
name: {pkg_name}
version: "{ver}"
display_name: {display_name}
description: {primary['what']}
preferred_when:
  - {primary['scene']}
not_for:
  - 不编造未经主理人核实的事实、数据、评价或案例
  - 不在未经确认的情况下自动对外发布、上传私密文件或触发扣费
---

# {display_name} (`{pkg_name}` v{ver})

> 所属篇章：{primary['_category']} · 发布日期：{released}{dep_line}{warn_line}

## 核心能力与场景

{scenes_md}

## 执行四步法（小野心标准纪律）

1. **先确认底稿与边界**：逐项核对主理人提供的原始素材、目标受众与不愿公开的隐私红线，缺项先提问不脑补。
2. **消费上游确定性锁**：如目录存在 `XYX_Profile.md`（经用户授权）或 `brand-lock.json`，先读取锁文件保持声线与视觉统一。
3. **分阶段交付与自检**：先输出结构骨架供主理人拍板，再生成正文/资产，对照「边界提醒」逐项自查。
4. **交接下游**：交付时标明可直接衔接的下一间小野心工坊编号与建议输入文件。

详见 [references/工作指南.md](references/工作指南.md)。
"""

    readme_md = f"""# {display_name} (`{pkg_name}`)

- 版本：`v{ver}`
- 发布日期：`{released}`
- 覆盖工坊：{", ".join(f"{e['id']} {e['name']}" for e in entries)}

本技能包由 `xiaoyexin-skills-hub` 标准化打包构建，你可以直接在 `skills-src/{pkg_name}/` 下扩展专属 Python 自动化引擎与单元测试（运行 `python3 runtime/scripts/scaffold_skill.py` 一键生成脚手架）。
"""

    source_notes = f"""# 来源与变更记录

- `v{ver}` (`{released}`)：面向「小野心」25–40 岁女性创作者体系初始化标准蓝图包。
"""

    guide_md = f"""# {display_name} · 工作指南与验收清单

## 输入准备检查表

{chr(10).join(f"- [{e['id']} {e['name']}] {e['prepare']}" for e in entries)}

## 发布前底线核查

{chr(10).join(f"- [{e['id']} {e['name']}] {e['reminder']}" for e in entries)}
"""

    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f"{pkg_name}/SKILL.md", skill_md)
        zf.writestr(f"{pkg_name}/README.md", readme_md)
        zf.writestr(f"{pkg_name}/SOURCE-NOTES.md", source_notes)
        zf.writestr(f"{pkg_name}/references/工作指南.md", guide_md)


def build_all(base_url: str, download_layout: str = "server") -> dict:
    base_url = base_url.rstrip("/")
    if download_layout not in ("server", "static"):
        raise ValueError(f"Unsupported download_layout: {download_layout}")
    catalog = json.loads((CONFIG_DIR / "catalog.json").read_text(encoding="utf-8"))
    graph = json.loads((CONFIG_DIR / "graph.json").read_text(encoding="utf-8"))
    compass = json.loads((CONFIG_DIR / "compass.json").read_text(encoding="utf-8"))
    wb_path = CONFIG_DIR / "workbuddy.json"
    workbuddy = json.loads(wb_path.read_text(encoding="utf-8")) if wb_path.is_file() else {}
    pillars_path = CONFIG_DIR / "pillars.json"
    pillars = json.loads(pillars_path.read_text(encoding="utf-8")) if pillars_path.is_file() else {}

    # Sync latest catalog into xyx-help BEFORE packaging xyx-help!
    help_catalog_dst = SKILLS_SRC_DIR / "xyx-help" / "catalog" / "skills-42.json"
    help_catalog_dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(CONFIG_DIR / "catalog.json", help_catalog_dst)

    PKG_OUT_DIR.mkdir(parents=True, exist_ok=True)
    for old_zip in PKG_OUT_DIR.glob("*.zip"):
        old_zip.unlink()

    all_entries = _collect_all_skills(catalog)
    series = catalog["series"]

    # Group downloadable packages (including builtin 01 if it has source code & open download!)
    # Note: 01 has state="builtin" in UI showcase, AND we also ship xyx-positioning as a real skill in skills-src!
    # Keep manifest contract faithful: builtin (01) and referral (40) have downloadUrl=null in manifest unless open;
    # wait: let's also allow xyx-positioning to be downloadable if state is open, OR keep 01 builtin=null to match 1:1 probe semantics!
    # To achieve 1:1 probe semantics ("已内置 1 · 可下载 40 + D01/D02 + help = 38 unique active packages"):
    # 01 (builtin) & 40 (referral) have downloadUrl=null; 02-39 (with 28-33 shared) + 41 + 42 + D01 + D02 + help = 38 unique zips!
    grouped_open: dict[str, list[dict]] = {}
    for e in all_entries:
        if e["state"] == "open":
            grouped_open.setdefault(e["package"], []).append(e)

    packages_manifest: list[dict] = []
    pkg_id_map: dict[str, dict] = {}
    for pkg_name, entries in grouped_open.items():
        ver = str(entries[0]["version"])
        released = str(entries[0]["releasedAt"])
        pid = deterministic_pkg_id(series, pkg_name, ver)
        out_zip = PKG_OUT_DIR / f"{pid}.zip"

        src_dir = SKILLS_SRC_DIR / pkg_name
        if src_dir.is_dir() and (src_dir / "SKILL.md").is_file():
            _zip_directory(src_dir, pkg_name, out_zip)
            kind = "engineered"
        else:
            _zip_blueprint_package(pkg_name, entries, out_zip)
            kind = "blueprint"

        sha256_hex = hashlib.sha256(out_zip.read_bytes()).hexdigest()
        skill_ids = [str(e.get("id") or e.get("role") or "help") for e in entries]
        download_url = (
            f"{base_url}/packages/{pid}.zip"
            if download_layout == "static"
            else f"{base_url}/s/{pid}/download"
        )
        pkg_row = {
            "packageId": pid,
            "package": pkg_name,
            "version": ver,
            "releasedAt": released,
            "downloadUrl": download_url,
            "skillIds": skill_ids,
            "sha256": sha256_hex,
            "sizeBytes": out_zip.stat().st_size,
            "buildKind": kind,
            "latest": pkg_name == "xyx-help",
        }
        packages_manifest.append(pkg_row)
        pkg_id_map[pkg_name] = pkg_row

    # Also zip xyx-positioning separately into dist/builtin-xyx-positioning.zip for local CLI testing
    pos_src = SKILLS_SRC_DIR / "xyx-positioning"
    if pos_src.is_dir():
        _zip_directory(pos_src, "xyx-positioning", DIST_DIR / "builtin-xyx-positioning.zip")

    skills_manifest: list[dict] = []
    for e in all_entries:
        state = e["state"]
        row: dict = {
            "name": e["name"],
            "package": e["package"],
            "state": state,
        }
        if e.get("id"):
            row["id"] = e["id"]
        if e.get("role"):
            row["role"] = e["role"]
        if state == "open":
            pm = pkg_id_map[e["package"]]
            row["version"] = pm["version"]
            row["releasedAt"] = pm["releasedAt"]
            row["downloadUrl"] = pm["downloadUrl"]
            row["packageId"] = pm["packageId"]
        else:
            row["version"] = None
            row["releasedAt"] = None
            row["downloadUrl"] = None
            row["packageId"] = None
        skills_manifest.append(row)

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    manifest = {
        "schemaVersion": 1,
        "series": series,
        "source": f"{base_url}/api/series/{series}/manifest",
        "updatedAt": now_iso,
        "probe": {
            "method": "GET",
            "expectContentType": "application/zip",
            "stateMeaning": {
                "open": "可下载，参与版本探测",
                "builtin": "核心内置基座，无下载包（本地源码位于 skills-src/xyx-positioning）",
                "referral": "外部合作推荐位，非自研包",
            },
        },
        "counts": {
            "total": len(skills_manifest),
            "packages": len(packages_manifest),
        },
        "skills": skills_manifest,
        "packages": packages_manifest,
    }

    manifest_path = DIST_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Emit offline fallback JS bundle for file:// or static preview
    fallback_payload = {
        "catalog": catalog,
        "graph": graph,
        "compass": compass,
        "manifest": manifest,
        "workbuddy": workbuddy,
        "pillars": pillars,
    }
    WEB_ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    fallback_js = (
        "/* Auto-generated by runtime/scripts/build_series.py — do not hand-edit */\n"
        "window.__XYX_FALLBACK__ = "
        + json.dumps(fallback_payload, ensure_ascii=False)
        + ";\n"
    )
    (WEB_ASSETS_DIR / "fallback-data.js").write_text(fallback_js, encoding="utf-8")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="构建小野心全套技能 zip 包与权威探针 manifest")
    parser.add_argument("--base-url", default="http://127.0.0.1:8790", help="探针与下载链接的根域名")
    parser.add_argument(
        "--download-layout",
        choices=("server", "static"),
        default="server",
        help="server=/s/<pkgId>/download（配合 serve.py）；static=/packages/<pkgId>.zip（适配 GitHub Pages 等纯静态托管）",
    )
    args = parser.parse_args()
    m = build_all(args.base_url, download_layout=args.download_layout)
    eng = sum(1 for p in m["packages"] if p["buildKind"] == "engineered")
    bp = sum(1 for p in m["packages"] if p["buildKind"] == "blueprint")
    print(
        f"构建完成：{m['counts']['total']} 条技能条目 · {m['counts']['packages']} 个唯一 zip 包"
        f"（深度工程包 {eng} + 蓝图标准包 {bp}） -> dist/manifest.json"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
