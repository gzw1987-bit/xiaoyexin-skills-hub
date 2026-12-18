#!/usr/bin/env python3
"""构建小野心 GitHub Pages / 纯静态托管发布目录（dist/gh-pages）。

特性：
1. 生成指向 https://<domain>/packages/<packageId>.zip 的静态 manifest 与离线兜底数据；
2. 打包 web/、config/*.json、全部 38 个真实 .zip 包、api/series/xiaoyexin-42/manifest 与 manifest.json；
3. 生成 /h5、/compass、/graph 短路由自动跳转页、.nojekyll 与自定义域名 CNAME；
4. 构建完毕后自动恢复本地开发目录的 http://127.0.0.1:8790 默认探针配置。
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "runtime" / "scripts"))

import build_series  # noqa: E402


def _write_redirect_stub(path: Path, target: str, title: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0;url={target}">
  <title>{title}</title>
  <script>location.replace({json.dumps(target)} + location.search + location.hash);</script>
</head>
<body>
  <p>正在前往 <a href="{target}">{title}</a>…</p>
</body>
</html>
"""
    path.write_text(html, encoding="utf-8")


def build_static_site(domain: str, out_dir: Path, restore_local: bool = True) -> dict:
    domain = domain.strip().removeprefix("https://").removeprefix("http://").strip("/")
    base_url = f"https://{domain}"

    manifest = build_series.build_all(base_url, download_layout="static")

    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Copy full web portal (including freshly built assets/fallback-data.js & workbuddy-qr.png)
    shutil.copytree(ROOT / "web", out_dir, dirs_exist_ok=True)

    # 2. Copy config JSONs for live fetch('/config/*.json')
    cfg_dst = out_dir / "config"
    cfg_dst.mkdir(parents=True, exist_ok=True)
    for cfg in (ROOT / "config").glob("*.json"):
        shutil.copy2(cfg, cfg_dst / cfg.name)

    # 3. Copy all 38 zip packages into /packages/<packageId>.zip
    pkg_dst = out_dir / "packages"
    pkg_dst.mkdir(parents=True, exist_ok=True)
    for zp in (ROOT / "dist" / "packages").glob("*.zip"):
        shutil.copy2(zp, pkg_dst / zp.name)

    # 4. Write manifest JSON to both /manifest.json and /api/series/xiaoyexin-42/manifest
    manifest_text = json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"
    (out_dir / "manifest.json").write_text(manifest_text, encoding="utf-8")
    api_manifest = out_dir / "api" / "series" / manifest["series"] / "manifest"
    api_manifest.parent.mkdir(parents=True, exist_ok=True)
    api_manifest.write_text(manifest_text, encoding="utf-8")

    # 5. Pretty-path redirects (/h5, /compass, /graph)
    _write_redirect_stub(out_dir / "h5" / "index.html", "/h5.html", "小野心 · 创作桌搭 H5")
    _write_redirect_stub(out_dir / "compass" / "index.html", "/compass.html", "小野心 · 六维跃迁罗盘")
    _write_redirect_stub(out_dir / "graph" / "index.html", "/graph.html", "小野心 · 技能赋能星图")

    # 6. GitHub Pages control files
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    (out_dir / "CNAME").write_text(f"{domain}\n", encoding="utf-8")

    if restore_local:
        build_series.build_all("http://127.0.0.1:8790", download_layout="server")

    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="构建小野心 GitHub Pages 静态发布目录")
    parser.add_argument("--domain", default="xyx.gezhengwen.com", help="绑定的公网自定义域名")
    parser.add_argument("--out", default=str(ROOT / "dist" / "gh-pages"), help="静态站点输出目录")
    args = parser.parse_args()
    m = build_static_site(args.domain, Path(args.out), restore_local=True)
    print(
        f"静态站点构建完成：https://{args.domain}/h5.html · "
        f"{m['counts']['packages']} 个 .zip 包 -> {args.out}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
