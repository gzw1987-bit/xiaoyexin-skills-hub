#!/usr/bin/env python3
"""小野心本地门户与权威探针分发服务器（零第三方依赖）。

路由：
- GET  /                                       -> web/index.html
- GET  /h5      | /h5.html                     -> web/h5.html（移动端 H5 + WorkBuddy 引导）
- GET  /compass | /compass.html                -> web/compass.html
- GET  /graph   | /graph.html                  -> web/graph.html
- GET  /config/<file>.json                     -> config/<file>.json
- GET  /api/series/xiaoyexin-42/manifest       -> 动态改写 Host 的实时探针 JSON
- GET  /s/<packageId>/download                 -> 返回 application/zip（真实技能包）
- HEAD /s/<packageId>/download                 -> 严格返回 403（契约一致性校验）
"""
from __future__ import annotations

import argparse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[2]
WEB_DIR = ROOT / "web"
CONFIG_DIR = ROOT / "config"
DIST_DIR = ROOT / "dist"
PKG_DIR = DIST_DIR / "packages"


def _load_manifest_for_host(host: str, scheme: str = "http") -> tuple[bytes, dict]:
    manifest_file = DIST_DIR / "manifest.json"
    data = json.loads(manifest_file.read_text(encoding="utf-8"))
    origin = f"{scheme}://{host}"
    data["source"] = f"{origin}/api/series/{data['series']}/manifest"
    for p in data.get("packages", []):
        p["downloadUrl"] = f"{origin}/s/{p['packageId']}/download"
    for s in data.get("skills", []):
        if s.get("packageId"):
            s["downloadUrl"] = f"{origin}/s/{s['packageId']}/download"
    return json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8"), data


class XiaoYeXinHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_bytes(self, status: int, ctype: str, body: bytes, extra_headers: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _rewrite_pretty_path(self, path: str) -> None:
        if path in ("/compass", "/six-doors"):
            self.path = "/compass.html"
        elif path in ("/graph", "/skills/graph"):
            self.path = "/graph.html"
        elif path in ("/h5", "/mobile"):
            self.path = "/h5.html"
        elif path in ("/skills", "/"):
            self.path = "/index.html"

    def do_HEAD(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        if path.startswith("/s/") and path.endswith("/download"):
            self._send_bytes(HTTPStatus.FORBIDDEN, "text/plain; charset=utf-8", b"HEAD not allowed on download endpoint")
            return
        self._rewrite_pretty_path(path)
        super().do_HEAD()

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        host = self.headers.get("Host") or f"127.0.0.1:{self.server.server_port}"

        if path in ("/api/series/xiaoyexin-42/manifest", "/manifest.json"):
            xf_proto = (self.headers.get("X-Forwarded-Proto") or "").split(",")[0].strip().lower()
            cf_visitor = self.headers.get("Cf-Visitor") or ""
            scheme = "https" if (xf_proto == "https" or '"https"' in cf_visitor) else "http"
            payload, _ = _load_manifest_for_host(host, scheme=scheme)
            self._send_bytes(
                HTTPStatus.OK,
                "application/json; charset=utf-8",
                payload,
                {"Cache-Control": "public, max-age=60"},
            )
            return

        if path.startswith("/s/") and path.endswith("/download"):
            parts = path.strip("/").split("/")
            if len(parts) == 3 and parts[0] == "s" and parts[2] == "download":
                pid = parts[1]
                zip_path = PKG_DIR / f"{pid}.zip"
                if zip_path.is_file():
                    manifest = json.loads((DIST_DIR / "manifest.json").read_text(encoding="utf-8"))
                    pkg_name = next((p["package"] for p in manifest["packages"] if p["packageId"] == pid), pid)
                    self._send_bytes(
                        HTTPStatus.OK,
                        "application/zip",
                        zip_path.read_bytes(),
                        {
                            "Content-Disposition": f'attachment; filename="{pkg_name}.zip"',
                            "Cache-Control": "public, max-age=3600",
                        },
                    )
                    return
            self._send_bytes(HTTPStatus.NOT_FOUND, "application/json; charset=utf-8", b'{"error":"package_not_found"}')
            return

        if path.startswith("/config/") and path.endswith(".json"):
            fname = Path(path).name
            cfg_file = CONFIG_DIR / fname
            if cfg_file.is_file():
                self._send_bytes(
                    HTTPStatus.OK,
                    "application/json; charset=utf-8",
                    cfg_file.read_bytes(),
                    {"Cache-Control": "no-cache"},
                )
                return
            self._send_bytes(HTTPStatus.NOT_FOUND, "application/json; charset=utf-8", b'{"error":"config_not_found"}')
            return

        self._rewrite_pretty_path(path)
        super().do_GET()

    def log_message(self, format: str, *args) -> None:
        if getattr(self.server, "quiet", False):
            return
        super().log_message(format, *args)


def create_server(host: str = "127.0.0.1", port: int = 8790, quiet: bool = False) -> ThreadingHTTPServer:
    srv = ThreadingHTTPServer((host, port), XiaoYeXinHandler)
    srv.quiet = quiet  # type: ignore[attr-defined]
    return srv


def main() -> int:
    parser = argparse.ArgumentParser(description="启动小野心门户与探针分发服务")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8790)
    args = parser.parse_args()
    srv = create_server(args.host, args.port)
    print(f"小野心门户已启动：http://{args.host}:{args.port}/")
    print(f"  - 桌面创作桌搭：http://{args.host}:{args.port}/")
    print(f"  - 手机 H5 版 ：http://{args.host}:{args.port}/h5.html")
    print(f"  - 六维跃迁罗盘：http://{args.host}:{args.port}/compass.html")
    print(f"  - 技能赋能星图：http://{args.host}:{args.port}/graph.html")
    print(f"  - 权威探针 API：http://{args.host}:{args.port}/api/series/xiaoyexin-42/manifest")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止服务。")
    finally:
        srv.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
