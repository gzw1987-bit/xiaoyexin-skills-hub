"""本机技能目录只读扫描器：提取每个 SKILL.md frontmatter 的 name 与 version。"""
from __future__ import annotations

from pathlib import Path
import re

_FM_RE = re.compile(r"^---\s*\n(.*?)\n---\s*(?:\n|$)", re.DOTALL)
_KV_RE = re.compile(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$")


def parse_skill_frontmatter(skill_md: Path) -> dict[str, str]:
    """纯标准库解析 SKILL.md YAML frontmatter 的顶层标量键值。"""
    text = skill_md.read_text(encoding="utf-8", errors="replace")
    m = _FM_RE.match(text)
    if not m:
        return {}
    meta: dict[str, str] = {}
    for line in m.group(1).splitlines():
        if not line or line[0].isspace():
            continue
        kv = _KV_RE.match(line.strip())
        if not kv:
            continue
        key, val = kv.group(1), kv.group(2).strip()
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            val = val[1:-1]
        meta[key] = val
    return meta


def default_locations() -> list[Path]:
    """默认只读扫描路径清单。"""
    home = Path.home()
    cwd = Path.cwd()
    candidates = [
        home / ".agents" / "skills",
        home / ".claude" / "skills",
        cwd / ".agents" / "skills",
        cwd / ".claude" / "skills",
    ]
    out: list[Path] = []
    seen: set[Path] = set()
    for p in candidates:
        rp = p.resolve()
        if rp not in seen:
            seen.add(rp)
            out.append(p)
    return out


def scan_installed(locations: list[Path]) -> dict[str, list[dict]]:
    """扫描指定目录，返回 {package_name: [{path, version, dir_name, location}]}。"""
    found: dict[str, list[dict]] = {}
    for loc in locations:
        if not loc.exists() or not loc.is_dir():
            continue
        for child in sorted(loc.iterdir()):
            if not child.is_dir():
                continue
            skill_md = child / "SKILL.md"
            if not skill_md.is_file():
                continue
            meta = parse_skill_frontmatter(skill_md)
            pkg_name = meta.get("name") or child.name
            found.setdefault(pkg_name, []).append(
                {
                    "package": pkg_name,
                    "dir_name": child.name,
                    "version": meta.get("version") or None,
                    "path": str(child.resolve()),
                    "location": str(loc.resolve()),
                }
            )
    return found
