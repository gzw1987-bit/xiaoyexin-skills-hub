"""小野心技能工具箱中枢全链路端到端验证测试。"""
from __future__ import annotations

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "runtime" / "scripts"))
sys.path.insert(0, str(ROOT / "skills-src" / "xyx-help" / "scripts"))

import build_series  # noqa: E402
import serve  # noqa: E402
from updater_core.scan import parse_skill_frontmatter  # noqa: E402
from updater_core.versions import compare_versions  # noqa: E402


class TestXiaoYeXinEndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.manifest = build_series.build_all("http://127.0.0.1:0")
        cls.server = serve.create_server("127.0.0.1", 0, quiet=True)
        cls.port = cls.server.server_address[1]
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        cls.probe_url = f"{cls.base_url}/api/series/xiaoyexin-42/manifest"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def test_01_version_comparison_integer_tuples(self) -> None:
        self.assertEqual(compare_versions("1.10", "1.9"), 1)
        self.assertEqual(compare_versions("1.9", "1.10"), -1)
        self.assertEqual(compare_versions("v2.0", "2.0.0"), 0)
        self.assertEqual(compare_versions("0.9", "1.0"), -1)
        self.assertIsNone(compare_versions("invalid", "1.0"))

    def test_02_manifest_counts_and_all_38_zips_integrity(self) -> None:
        self.assertEqual(self.manifest["counts"]["total"], 45)
        self.assertEqual(self.manifest["counts"]["packages"], 38)
        pkg_dir = ROOT / "dist" / "packages"
        for p in self.manifest["packages"]:
            zp = pkg_dir / f"{p['packageId']}.zip"
            self.assertTrue(zp.is_file(), f"缺少 zip：{zp}")
            with zipfile.ZipFile(zp, "r") as zf:
                self.assertIsNone(zf.testzip(), f"CRC 损坏：{zp}")
                skill_md_name = f"{p['package']}/SKILL.md"
                self.assertIn(skill_md_name, zf.namelist())
                with tempfile.TemporaryDirectory() as tmp:
                    extracted = Path(zf.extract(skill_md_name, tmp))
                    fm = parse_skill_frontmatter(extracted)
                    self.assertEqual(fm.get("name"), p["package"])
                    self.assertEqual(compare_versions(fm.get("version"), p["version"]), 0)

    def test_03_http_probe_and_head_403_contract(self) -> None:
        with urllib.request.urlopen(self.probe_url, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            self.assertIn("application/json", resp.headers.get("Content-Type", ""))
            live = json.loads(resp.read().decode("utf-8"))
        self.assertEqual(live["schemaVersion"], 1)
        self.assertEqual(live["counts"]["packages"], 38)

        sample_dl = live["packages"][0]["downloadUrl"]
        head_req = urllib.request.Request(sample_dl, method="HEAD")
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(head_req, timeout=5)
        self.assertEqual(ctx.exception.code, 403)

        with urllib.request.urlopen(sample_dl, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            self.assertEqual(resp.headers.get("Content-Type"), "application/zip")
            self.assertGreater(len(resp.read()), 500)

        # 验证 HTTPS 反向代理/隧道头（X-Forwarded-Proto）下自动签发 https:// 公网包链接
        proxy_req = urllib.request.Request(
            self.probe_url,
            headers={"Host": "demo.trycloudflare.com", "X-Forwarded-Proto": "https"},
        )
        with urllib.request.urlopen(proxy_req, timeout=5) as resp:
            proxied = json.loads(resp.read().decode("utf-8"))
        self.assertTrue(proxied["source"].startswith("https://demo.trycloudflare.com/"))
        self.assertTrue(proxied["packages"][0]["downloadUrl"].startswith("https://demo.trycloudflare.com/s/"))

    def test_04_xyx_help_cli_catalog_check_install_update_and_faq(self) -> None:
        skills_cli = str(ROOT / "skills-src" / "xyx-help" / "scripts" / "skills.py")
        help_cli = str(ROOT / "skills-src" / "xyx-help" / "scripts" / "help.py")

        # 离线目录检索
        r_cat = subprocess.run([sys.executable, skills_cli, "catalog", "--query", "海报", "--json"], capture_output=True, text=True, check=True)
        cat_out = json.loads(r_cat.stdout)
        self.assertTrue(any(i["package"] == "xyx-poster" for i in cat_out["items"]))

        # FAQ 自检与检索
        r_doc = subprocess.run([sys.executable, help_cli, "doctor"], capture_output=True, text=True, check=True)
        self.assertTrue(json.loads(r_doc.stdout)["ok"])
        r_faq = subprocess.run([sys.executable, help_cli, "answer", "--query", "16号", "--json"], capture_output=True, text=True, check=True)
        self.assertGreaterEqual(len(json.loads(r_faq.stdout)["hits"]), 1)

        with tempfile.TemporaryDirectory() as tmp:
            loc = Path(tmp) / "skills"
            bak = Path(tmp) / "backups"

            # 无 --apply 拒绝安装
            r_dry = subprocess.run(
                [sys.executable, skills_cli, "install", "--package", "xyx-brand", "--location", str(loc), "--probe-url", self.probe_url],
                capture_output=True, text=True, check=False,
            )
            self.assertEqual(r_dry.returncode, 2)
            self.assertFalse((loc / "xyx-brand").exists())

            # 显式 --apply 安装
            r_ins = subprocess.run(
                [sys.executable, skills_cli, "install", "--package", "xyx-brand", "--location", str(loc), "--probe-url", self.probe_url, "--apply", "--json"],
                capture_output=True, text=True, check=True,
            )
            ins_out = json.loads(r_ins.stdout)
            self.assertEqual(ins_out["package"], "xyx-brand")
            self.assertTrue((loc / "xyx-brand" / "scripts" / "brand.py").is_file())

            # 重复安装拒绝覆盖
            r_dup = subprocess.run(
                [sys.executable, skills_cli, "install", "--package", "xyx-brand", "--location", str(loc), "--probe-url", self.probe_url, "--apply"],
                capture_output=True, text=True, check=False,
            )
            self.assertNotEqual(r_dup.returncode, 0)
            self.assertIn("already_exists", r_dup.stderr)

            # 模拟旧版本 0.9 → check 检测 → update --apply 备份升级
            sm = loc / "xyx-brand" / "SKILL.md"
            sm.write_text(sm.read_text(encoding="utf-8").replace('version: "1.0"', 'version: "0.9"'), encoding="utf-8")

            r_chk = subprocess.run(
                [sys.executable, skills_cli, "check", "--location", str(loc), "--probe-url", self.probe_url, "--json"],
                capture_output=True, text=True, check=True,
            )
            chk_out = json.loads(r_chk.stdout)
            self.assertEqual(chk_out["counts"]["upgradable"], 1)

            r_upd = subprocess.run(
                [sys.executable, skills_cli, "update", "--location", str(loc), "--backup-root", str(bak), "--probe-url", self.probe_url, "--apply", "--json"],
                capture_output=True, text=True, check=True,
            )
            upd_out = json.loads(r_upd.stdout)
            self.assertEqual(len(upd_out["updated"]), 1)
            self.assertTrue(Path(upd_out["updated"][0]["backup"]).is_dir())
            self.assertEqual(parse_skill_frontmatter(sm).get("version"), "1.0")

    def test_05_four_core_hub_skills_and_handoff_pipeline(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tdir = Path(tmp)

            # 01 xyx-positioning: 无 --confirm-save 不落盘，有则落盘并通过校验
            pos_cli = str(ROOT / "skills-src" / "xyx-positioning" / "scripts" / "profile_lock.py")
            prof = tdir / "XYX_Profile.md"
            subprocess.run([sys.executable, pos_cli, "init", "--output", str(prof), "--name", "林栀"], capture_output=True, text=True, check=True)
            self.assertFalse(prof.exists())
            subprocess.run([sys.executable, pos_cli, "init", "--output", str(prof), "--name", "林栀", "--confirm-save"], capture_output=True, text=True, check=True)
            r_val = subprocess.run([sys.executable, pos_cli, "validate", "--file", str(prof), "--json"], capture_output=True, text=True, check=True)
            self.assertTrue(json.loads(r_val.stdout)["ok"])

            # 16 xyx-brand: 生成 brand-lock.json + 审计过期物料
            brand_cli = str(ROOT / "skills-src" / "xyx-brand" / "scripts" / "brand.py")
            b_out = tdir / "brand-kit"
            r_b = subprocess.run([sys.executable, brand_cli, "build", "--brand", "小野心", "--preset", "silk-mulberry", "--out", str(b_out), "--json"], capture_output=True, text=True, check=True)
            b_doc = json.loads(r_b.stdout)
            self.assertTrue(b_doc["contrastPassed"])
            self.assertTrue((b_out / "design-tokens.css").is_file())
            self.assertTrue((b_out / "brand-kit-preview.html").is_file())

            down_dir = tdir / "downstream"
            down_dir.mkdir()
            (down_dir / "old-card.meta.json").write_text('{"brandLockHash":"stale0000"}', encoding="utf-8")
            (down_dir / "new-card.meta.json").write_text(json.dumps({"brandLockHash": b_doc["lockHash"]}), encoding="utf-8")
            r_aud = subprocess.run([sys.executable, brand_cli, "audit", "--lock", str(b_out / "brand-lock.json"), "--downstream", str(down_dir), "--json"], capture_output=True, text=True, check=True)
            aud = json.loads(r_aud.stdout)
            self.assertEqual(aud["freshCount"], 1)
            self.assertEqual(aud["staleCount"], 1)

            # D01 -> D02 上下游串联
            d01_cli = str(ROOT / "skills-src" / "xyx-track-doctor" / "scripts" / "track_doctor.py")
            d01_out = tdir / "d01"
            r_d1 = subprocess.run([sys.executable, d01_cli, "diagnose", "--account", "小野心测试号", "--price", "1980", "--avg-views", "8000", "--monthly-inquiries", "1", "--out", str(d01_out), "--json"], capture_output=True, text=True, check=True)
            d1_doc = json.loads(r_d1.stdout)
            self.assertEqual(len(d1_doc["handoffCard"]["lines"]), 5)
            self.assertTrue((d01_out / "track-diagnosis-report.html").is_file())

            d02_cli = str(ROOT / "skills-src" / "xyx-copy-doctor" / "scripts" / "copy_doctor.py")
            r_d2 = subprocess.run(
                [sys.executable, d02_cli, "diagnose", "--handoff", str(d01_out / "handoff-card.json"), "--text", "今天想和大家聊聊女生如何赋能自我、重塑生活底层逻辑，实现成长闭环。", "--json"],
                capture_output=True, text=True, check=True,
            )
            d2_doc = json.loads(r_d2.stdout)
            self.assertTrue(d2_doc["handoffLinked"])
            self.assertGreaterEqual(len(d2_doc["clicheHits"]), 3)
            self.assertEqual(len(d2_doc["suggestedAngles"]), 3)

    def test_06_h5_mobile_route_and_workbuddy_config(self) -> None:
        with urllib.request.urlopen(f"{self.base_url}/h5", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            html = resp.read().decode("utf-8")
        self.assertIn("WorkBuddy", html)
        self.assertIn("assets/h5.js", html)

        with urllib.request.urlopen(urllib.request.Request(f"{self.base_url}/h5", method="HEAD"), timeout=5) as resp:
            self.assertEqual(resp.status, 200)

        with urllib.request.urlopen(f"{self.base_url}/config/workbuddy.json", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            wb = json.loads(resp.read().decode("utf-8"))
        self.assertEqual(wb["schemaVersion"], 1)
        self.assertEqual(wb["appName"], "WorkBuddy")
        self.assertEqual(wb["miniProgramQrImage"], "assets/workbuddy-qr.png")
        self.assertGreaterEqual(len(wb.get("guideSteps", [])), 3)

        with urllib.request.urlopen(f"{self.base_url}/{wb['miniProgramQrImage']}", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            self.assertIn("image/png", resp.headers.get("Content-Type", ""))
            self.assertGreater(len(resp.read()), 10_000)

        fallback_js = (ROOT / "web" / "assets" / "fallback-data.js").read_text(encoding="utf-8")
        self.assertIn('"workbuddy":', fallback_js)

    def test_07_static_pages_site_bundle_for_custom_domain(self) -> None:
        import build_pages

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "gh-pages"
            m = build_pages.build_static_site("xyx.gezhengwen.com", out_dir, restore_local=False)
            self.assertEqual((out_dir / "CNAME").read_text(encoding="utf-8").strip(), "xyx.gezhengwen.com")
            self.assertTrue((out_dir / ".nojekyll").is_file())
            self.assertTrue((out_dir / "h5.html").is_file())
            self.assertTrue((out_dir / "h5" / "index.html").is_file())
            self.assertTrue((out_dir / "assets" / "workbuddy-qr.png").is_file())
            self.assertTrue((out_dir / "config" / "workbuddy.json").is_file())
            api_m = json.loads((out_dir / "api" / "series" / "xiaoyexin-42" / "manifest").read_text(encoding="utf-8"))
            self.assertEqual(api_m["counts"]["packages"], 38)
            self.assertTrue(api_m["packages"][0]["downloadUrl"].startswith("https://xyx.gezhengwen.com/packages/"))
            zips = list((out_dir / "packages").glob("*.zip"))
            self.assertEqual(len(zips), 38)
            # Restore port 0 build for isolation if anything runs after
            self.assertEqual(m["counts"]["packages"], 38)

    def test_08_three_pillars_complete_42_plus_2_coverage(self) -> None:
        with urllib.request.urlopen(f"{self.base_url}/config/pillars.json", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            p_doc = json.loads(resp.read().decode("utf-8"))
        self.assertEqual([p["name"] for p in p_doc["pillars"]], ["人设内容", "流量内容", "带货内容"])
        seen: list[str] = []
        for p in p_doc["pillars"]:
            for g in p["groups"]:
                seen.extend(g["skillIds"])
        expected = [f"{i:02d}" for i in range(1, 43)] + ["D01", "D02"]
        self.assertEqual(len(seen), len(expected), "存在重复或遗漏的工坊编号")
        self.assertEqual(sorted(seen), sorted(expected))
        summaries = p_doc["plainSummaries"]
        for sid in expected + ["help"]:
            self.assertTrue(summaries.get(sid), f"缺少大白话简介：{sid}")

    def test_09_recipes_and_editorial_assets_integrity(self) -> None:
        with urllib.request.urlopen(f"{self.base_url}/config/pillars.json", timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            p_doc = json.loads(resp.read().decode("utf-8"))
        valid_ids = {f"{i:02d}" for i in range(1, 43)} | {"D01", "D02", "help"}
        open_pkg_ids = {s["id"] for s in self.manifest["skills"] if s.get("id") and s.get("downloadUrl")}
        total_recipes = 0
        for p in p_doc["pillars"]:
            cover_path = ROOT / "web" / p["coverImage"]
            self.assertTrue(cover_path.is_file(), f"缺少板块封面图：{cover_path}")
            recipes = p.get("recipes", [])
            self.assertGreaterEqual(len(recipes), 3, f"板块缺少场景配方：{p['id']}")
            for r in recipes:
                total_recipes += 1
                backdrop_path = ROOT / "web" / r["backdrop"]
                self.assertTrue(backdrop_path.is_file(), f"缺少配方底图：{backdrop_path}")
                self.assertTrue(r.get("specimenType"))
                self.assertTrue(r.get("scenarioTag"))
                combo = r.get("combo", [])
                self.assertGreaterEqual(len(combo), 2)
                for step in combo:
                    self.assertIn(step["id"], valid_ids)
                    self.assertIn(step["id"], open_pkg_ids, f"配方包含无直接安装包条目：{step['id']}")
        self.assertEqual(total_recipes, 12)


if __name__ == "__main__":
    unittest.main()
