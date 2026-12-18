#!/usr/bin/env python3
"""小野心·品牌审美管家引擎：OKLCH 色彩计算 + 对比度核验 + 本机中文字体实查 + 下游过期审计。"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys

PRESETS = {
    "sunlit-studio": {
        "label": "午后暖阳 · Google Stitch Sunlit Studio（小野心 v2 默认）",
        "oklchAccent": [0.49, 0.118, 38.0],
        "canvas": "#FFF9EF",
        "surface": "#F9F3EA",
        "ink": "#2C211B",
        "inkMuted": "#55433E",
        "secondary": "#436654",
        "champagne": "#8C633B",
    },
    "silk-mulberry": {
        "label": "桑葚瓷白 · 当代东方画廊",
        "oklchAccent": [0.46, 0.125, 10.0],
        "canvas": "#FAF7F5",
        "surface": "#F2ECEB",
        "ink": "#231A1D",
        "inkMuted": "#64575C",
        "secondary": "#3D6B59",
        "champagne": "#A67942",
    },
    "linen-sage": {
        "label": "亚麻鼠尾草 · 静谧植物手账",
        "oklchAccent": [0.49, 0.072, 162.0],
        "canvas": "#F7F6F2",
        "surface": "#ECEAE2",
        "ink": "#1F2622",
        "inkMuted": "#58635C",
        "secondary": "#8E5B45",
        "champagne": "#A18451",
    },
    "cashmere-cocoa": {
        "label": "羊绒可可 · 都市知性轻奢",
        "oklchAccent": [0.45, 0.068, 52.0],
        "canvas": "#FAF6F1",
        "surface": "#F0E7DE",
        "ink": "#271F1B",
        "inkMuted": "#6B5D54",
        "secondary": "#4D635B",
        "champagne": "#B2874C",
    },
    "moonlight-iris": {
        "label": "月光鸢尾 · 晚间播客专栏",
        "oklchAccent": [0.47, 0.095, 295.0],
        "canvas": "#F8F6FA",
        "surface": "#EFEBF4",
        "ink": "#211C28",
        "inkMuted": "#61586E",
        "secondary": "#456B63",
        "champagne": "#AE8452",
    },
}

RECOMMENDED_CJK_SERIF = ["Noto Serif CJK SC", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong"]
RECOMMENDED_CJK_SANS = ["Noto Sans CJK SC", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "WenQuanYi Micro Hei"]


def oklch_to_hex(L: float, C: float, h_deg: float) -> str:
    """Björn Ottosson Oklab/OKLCH -> sRGB Hex 精确转换。"""
    h = math.radians(h_deg)
    a = C * math.cos(h)
    b = C * math.sin(h)

    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l = l_ ** 3
    m = m_ ** 3
    s = s_ ** 3

    r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    def compand(u: float) -> int:
        u = max(0.0, min(1.0, u))
        v = 12.92 * u if u <= 0.0031308 else 1.055 * (u ** (1.0 / 2.4)) - 0.055
        return max(0, min(255, round(v * 255)))

    return f"#{compand(r_lin):02X}{compand(g_lin):02X}{compand(b_lin):02X}"


def hex_to_rgb(hx: str) -> tuple[int, int, int]:
    s = hx.strip().lstrip("#")
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def relative_luminance(hx: str) -> float:
    def ch(v: int) -> float:
        x = v / 255.0
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4

    r, g, b = hex_to_rgb(hx)
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast_ratio(fg: str, bg: str) -> float:
    l1 = relative_luminance(fg)
    l2 = relative_luminance(bg)
    hi, lo = max(l1, l2), min(l1, l2)
    return round((hi + 0.05) / (lo + 0.05), 2)


def probe_installed_fonts() -> dict:
    """实查本机已安装中文字体，缺字不静默降级。"""
    installed: set[str] = set()
    probe_ok = False
    try:
        res = subprocess.run(
            ["fc-list", ":lang=zh", "family"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        if res.returncode == 0:
            probe_ok = True
            for line in res.stdout.splitlines():
                for fam in line.split(","):
                    cleaned = fam.strip()
                    if cleaned:
                        installed.add(cleaned)
    except (FileNotFoundError, subprocess.SubprocessError):
        probe_ok = False

    serif_hits = [f for f in RECOMMENDED_CJK_SERIF if f in installed]
    sans_hits = [f for f in RECOMMENDED_CJK_SANS if f in installed]
    warnings: list[str] = []
    if not probe_ok:
        warnings.append("本机未检测到 fc-list，请人工确认已安装思源宋体/思源黑体后再执行出图。")
    else:
        if not serif_hits:
            warnings.append("本机缺少推荐中文衬线字体（Noto Serif CJK SC / Source Han Serif SC），建议安装以免标题降级。")
        if not sans_hits:
            warnings.append("本机缺少推荐中文无衬线字体（Noto Sans CJK SC / PingFang SC），建议安装以免正文发细。")

    return {
        "probeAvailable": probe_ok,
        "installedZhCount": len(installed),
        "serifFound": serif_hits,
        "sansFound": sans_hits,
        "warnings": warnings,
    }


def build_brand_lock(brand_name: str, preset_key: str, out_dir: Path) -> dict:
    if preset_key not in PRESETS:
        raise ValueError(f"未知预设：{preset_key}，可选：{', '.join(PRESETS)}")
    p = PRESETS[preset_key]
    L, C, H = p["oklchAccent"]
    accent_hex = oklch_to_hex(L, C, H)
    accent_soft = oklch_to_hex(0.94, min(C * 0.25, 0.03), H)
    accent_deep = oklch_to_hex(max(0.32, L - 0.08), C, H)

    fonts = probe_installed_fonts()
    contrast = {
        "inkOnCanvas": contrast_ratio(p["ink"], p["canvas"]),
        "mutedOnCanvas": contrast_ratio(p["inkMuted"], p["canvas"]),
        "whiteOnAccent": contrast_ratio("#FFFFFF", accent_hex),
        "accentOnSoft": contrast_ratio(accent_hex, accent_soft),
    }

    core_spec = {
        "schemaVersion": 1,
        "brandName": brand_name,
        "preset": preset_key,
        "presetLabel": p["label"],
        "palette": {
            "canvas": p["canvas"],
            "surface": p["surface"],
            "ink": p["ink"],
            "inkMuted": p["inkMuted"],
            "accent": accent_hex,
            "accentDeep": accent_deep,
            "accentSoft": accent_soft,
            "secondary": p["secondary"],
            "champagne": p["champagne"],
        },
        "typography": {
            "displayStack": [*(fonts["serifFound"] or ["Noto Serif SC"]), "Songti SC", "Georgia", "serif"],
            "bodyStack": [*(fonts["sansFound"] or ["PingFang SC"]), "Noto Sans SC", "sans-serif"],
            "bodyLineHeight": 1.78,
            "maxMeasureChars": 38,
        },
        "logoRules": {
            "clearSpaceRatio": 0.25,
            "allowStretch": False,
            "allowOverlayBusyPhoto": False,
        },
        "forbidden": ["高饱和荧光霓虹色", "无留白大字报压屏", "缺字降级系统细体"],
    }
    lock_hash = hashlib.sha256(json.dumps(core_spec, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:16]
    lock_doc = {
        **core_spec,
        "lockHash": lock_hash,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "contrastAudit": contrast,
        "contrastPassed": contrast["inkOnCanvas"] >= 7.0 and contrast["whiteOnAccent"] >= 4.5,
        "fontAudit": fonts,
    }

    out_dir = out_dir.expanduser().resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "brand-lock.json").write_text(json.dumps(lock_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    pal = lock_doc["palette"]
    css = f"""/* Auto-generated by xyx-brand (lockHash: {lock_hash}) */
:root {{
  --xyx-canvas: {pal['canvas']};
  --xyx-surface: {pal['surface']};
  --xyx-ink: {pal['ink']};
  --xyx-ink-muted: {pal['inkMuted']};
  --xyx-accent: {pal['accent']};
  --xyx-accent-deep: {pal['accentDeep']};
  --xyx-accent-soft: {pal['accentSoft']};
  --xyx-secondary: {pal['secondary']};
  --xyx-champagne: {pal['champagne']};
  --xyx-font-display: {", ".join(f'"{f}"' if " " in f else f for f in lock_doc['typography']['displayStack'])};
  --xyx-font-body: {", ".join(f'"{f}"' if " " in f else f for f in lock_doc['typography']['bodyStack'])};
}}
"""
    (out_dir / "design-tokens.css").write_text(css, encoding="utf-8")

    swatches_html = "".join(
        f'<div class="sw"><span class="chip" style="background:{val}"></span><b>{key}</b><code>{val}</code></div>'
        for key, val in pal.items()
    )
    preview_html = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>{brand_name} · 品牌视觉锁预览</title>
<link rel="stylesheet" href="design-tokens.css">
<style>
body{{margin:0;padding:40px;background:var(--xyx-canvas);color:var(--xyx-ink);font-family:var(--xyx-font-body);}}
.wrap{{max-width:860px;margin:0 auto;}}
h1{{font-family:var(--xyx-font-display);font-size:34px;margin:0 0 8px;}}
.meta{{color:var(--xyx-ink-muted);font-size:13px;margin-bottom:28px;}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px;}}
.sw{{background:#fff;border:1px solid #e4d9dd;border-radius:12px;padding:12px;}}
.chip{{display:block;height:56px;border-radius:8px;margin-bottom:8px;border:1px solid rgba(0,0,0,.06);}}
b{{display:block;font-size:13px;}} code{{font-size:12px;color:var(--xyx-ink-muted);}}
</style></head><body><div class="wrap">
<h1>{brand_name} · 品牌视觉锁</h1>
<p class="meta">预设：{p['label']} ｜ lockHash：<code>{lock_hash}</code> ｜ 正文对比度 {contrast['inkOnCanvas']}:1 ｜ 按钮对比度 {contrast['whiteOnAccent']}:1</p>
<div class="grid">{swatches_html}</div>
</div></body></html>
"""
    (out_dir / "brand-kit-preview.html").write_text(preview_html, encoding="utf-8")
    return lock_doc


def audit_downstream(lock_file: Path, downstream_dir: Path) -> dict:
    """扫描下游物料的 meta.json，标出品牌锁已过期的物料。"""
    lock = json.loads(lock_file.read_text(encoding="utf-8"))
    current_hash = lock["lockHash"]
    fresh: list[str] = []
    stale: list[dict] = []
    for meta_path in sorted(downstream_dir.rglob("*.meta.json")):
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except ValueError:
            continue
        used = meta.get("brandLockHash")
        if used == current_hash:
            fresh.append(str(meta_path))
        else:
            stale.append({"file": str(meta_path), "usedHash": used, "expectedHash": current_hash})
    return {
        "currentLockHash": current_hash,
        "freshCount": len(fresh),
        "staleCount": len(stale),
        "stale": stale,
    }


def main() -> int:
    p = argparse.ArgumentParser(description="小野心·品牌审美管家 CLI")
    sub = p.add_subparsers(dest="cmd", required=True)

    p_b = sub.add_parser("build", help="生成 brand-lock.json + design-tokens.css + 预览页")
    p_b.add_argument("--brand", default="小野心")
    p_b.add_argument("--preset", default="sunlit-studio", choices=list(PRESETS.keys()))
    p_b.add_argument("--out", required=True)
    p_b.add_argument("--json", action="store_true")

    p_a = sub.add_parser("audit", help="审计下游物料是否引用了过期品牌锁")
    p_a.add_argument("--lock", required=True)
    p_a.add_argument("--downstream", required=True)
    p_a.add_argument("--json", action="store_true")

    args = p.parse_args()
    if args.cmd == "build":
        doc = build_brand_lock(args.brand, args.preset, Path(args.out))
        if args.json:
            print(json.dumps(doc, ensure_ascii=False, indent=2))
        else:
            print(f"已生成品牌视觉锁：{Path(args.out).resolve()}/brand-lock.json（lockHash={doc['lockHash']}）")
            for w in doc["fontAudit"]["warnings"]:
                print(f"字体提醒：{w}", file=sys.stderr)
        return 0

    res = audit_downstream(Path(args.lock), Path(args.downstream))
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
