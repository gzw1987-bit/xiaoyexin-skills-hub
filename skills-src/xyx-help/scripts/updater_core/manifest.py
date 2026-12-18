"""权威探针拉取、归一化与强校验模块。

工程铁律：
1. 严格 GET-only（下载端点对 HEAD 返回 403）。
2. 强制校验 Content-Type == application/json，拒绝 SPA 回退 HTML。
3. 强制校验 schemaVersion == 1 与关键字段；失败直接抛 ProbeError，绝不回退旧缓存。
4. 按 packageId/包名去重，跳过无下载包的 builtin / referral。
"""
from __future__ import annotations

import json
import os
import socket
import time
import urllib.error
import urllib.request

DEFAULT_PROBE_URL = os.environ.get(
    "XYX_PROBE_URL",
    "http://127.0.0.1:8790/api/series/xiaoyexin-42/manifest",
)
SUPPORTED_SCHEMA = 1
TIMEOUT = 20
MAX_RETRIES = 3
RETRY_BACKOFF = 1.2


class ProbeError(RuntimeError):
    """探针不可用或契约校验失败。"""


def http_get(url: str, timeout: int = TIMEOUT) -> tuple[str, bytes]:
    """执行 GET 请求并返回 (content_type, body)，支持指数退避重试。"""
    last_err: Exception | None = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            req = urllib.request.Request(
                url,
                method="GET",
                headers={"User-Agent": "xyx-help/1.0"},
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
                return ctype, resp.read()
        except (urllib.error.URLError, urllib.error.HTTPError, socket.timeout, TimeoutError, OSError) as exc:
            last_err = exc
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_BACKOFF * attempt)
    raise ProbeError(f"探针请求失败（已重试 {MAX_RETRIES} 次）：{last_err}")


def fetch_manifest(url: str = DEFAULT_PROBE_URL, timeout: int = TIMEOUT) -> dict:
    """拉取、归一化并校验权威探针 JSON。"""
    ctype, body = http_get(url, timeout=timeout)
    if ctype != "application/json":
        raise ProbeError(
            f"探针 Content-Type 非 application/json（实际 {ctype!r}）；"
            "服务可能未部署或回退为 HTML，拒绝采信"
        )
    try:
        data = json.loads(body.decode("utf-8"))
    except (ValueError, UnicodeDecodeError) as exc:
        raise ProbeError(f"探针内容非合法 JSON：{exc}") from exc
    data = normalize_manifest(data)
    validate_manifest(data)
    return data


def normalize_manifest(data: dict) -> dict:
    """将权威系列探针归一化为按唯一包名去重且携带 skillIds 的结构。"""
    if not isinstance(data, dict) or not isinstance(data.get("skills"), list):
        return data
    skills = data["skills"]
    pkgs = data.get("packages") or []
    ids_by_pkg_id: dict[str, list[str]] = {}
    for s in skills:
        if not isinstance(s, dict):
            continue
        pid = s.get("packageId")
        if not pid or s.get("state") in ("referral",) or not s.get("downloadUrl"):
            continue
        label = s.get("id") or s.get("role") or "help"
        ids_by_pkg_id.setdefault(pid, []).append(str(label))

    seen_pkg_names: set[str] = set()
    unique_pkgs: list[dict] = []
    for p in pkgs:
        if not isinstance(p, dict):
            continue
        name = p.get("package")
        if not name or name in seen_pkg_names:
            continue
        seen_pkg_names.add(name)
        item = dict(p)
        if not item.get("skillIds"):
            item["skillIds"] = ids_by_pkg_id.get(p.get("packageId"), [])
        unique_pkgs.append(item)

    out = dict(data)
    out["packages"] = unique_pkgs
    return out


def validate_manifest(data: dict) -> None:
    """校验探针契约完整性，非法即抛 ProbeError。"""
    if not isinstance(data, dict):
        raise ProbeError("探针顶层必须是 JSON 对象")
    if data.get("schemaVersion") != SUPPORTED_SCHEMA:
        raise ProbeError(f"不支持的 schemaVersion：{data.get('schemaVersion')!r}（期望 {SUPPORTED_SCHEMA}）")
    for key in ("skills", "packages"):
        if not isinstance(data.get(key), list) or not data[key]:
            raise ProbeError(f"探针缺少非空 {key} 列表")
    for p in data["packages"]:
        for field in ("packageId", "package", "version", "downloadUrl", "skillIds"):
            if field not in p:
                raise ProbeError(f"packages 条目缺少字段 {field}：{p.get('packageId')!r}")
        if not isinstance(p["skillIds"], list) or not p["skillIds"]:
            raise ProbeError(f"包 {p['packageId']} 的 skillIds 为空")
    for s in data["skills"]:
        for field in ("name", "package", "state"):
            if field not in s:
                raise ProbeError(f"skills 条目缺少字段 {field}：{s.get('id')!r}")
        if s["state"] not in ("open", "builtin", "referral"):
            raise ProbeError(f"未知 state：{s['state']!r}")
