"""整数元组版本号解析与比较（杜绝 1.10 < 1.9 字符串排序缺陷）。"""
from __future__ import annotations

import re

_VER_RE = re.compile(r"^\s*v?(\d+)(?:\.(\d+))?(?:\.(\d+))?\s*$", re.IGNORECASE)


def parse_version(raw: str | None) -> tuple[int, ...] | None:
    """将 '1.10' / 'v2.3.1' 解析为整数元组，无法解析返回 None。"""
    if not raw or not isinstance(raw, str):
        return None
    m = _VER_RE.match(raw)
    if not m:
        return None
    parts = [int(p) for p in m.groups() if p is not None]
    while len(parts) < 2:
        parts.append(0)
    return tuple(parts)


def compare_versions(a: str | None, b: str | None) -> int | None:
    """比较版本号 a 与 b：a < b 返回 -1，a == b 返回 0，a > b 返回 1；任一非法返回 None。"""
    pa = parse_version(a)
    pb = parse_version(b)
    if pa is None or pb is None:
        return None
    n = max(len(pa), len(pb))
    pa = pa + (0,) * (n - len(pa))
    pb = pb + (0,) * (n - len(pb))
    if pa < pb:
        return -1
    if pa > pb:
        return 1
    return 0
