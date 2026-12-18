"""安全下载、完整性校验、路径穿越防护、备份与原子替换引擎。"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path
import shutil
import tempfile
import zipfile

from .manifest import http_get
from .scan import parse_skill_frontmatter
from .versions import compare_versions

DOWNLOAD_TIMEOUT = 60


class InstallError(RuntimeError):
    """下载或安装校验未通过（不写半成品）。"""


def _safe_extract(zf: zipfile.ZipFile, dest: Path) -> None:
    """防路径穿越安全解压：拒绝绝对路径、.. 与符号链接逃逸。"""
    dest_resolved = dest.resolve()
    for info in zf.infolist():
        rel = Path(info.filename)
        if rel.is_absolute() or ".." in rel.parts:
            raise InstallError(f"检测到非法归档路径（路径穿越拦截）：{info.filename}")
        target = (dest_resolved / rel).resolve()
        try:
            target.relative_to(dest_resolved)
        except ValueError as exc:
            raise InstallError(f"归档路径超出目标目录：{info.filename}") from exc
    zf.extractall(dest_resolved)


def _locate_skill_root(extracted: Path, expected_pkg: str) -> Path:
    """定位解压后的技能根目录（支持顶层 <pkg>/SKILL.md 或根目录 SKILL.md）。"""
    direct = extracted / expected_pkg / "SKILL.md"
    if direct.is_file():
        return extracted / expected_pkg
    top_dirs = [p for p in extracted.iterdir() if p.is_dir() and not p.name.startswith("__MACOSX")]
    if len(top_dirs) == 1 and (top_dirs[0] / "SKILL.md").is_file():
        return top_dirs[0]
    if (extracted / "SKILL.md").is_file():
        return extracted
    raise InstallError(f"zip 内未找到 {expected_pkg} 的 SKILL.md")


def download_and_verify_zip(pkg_meta: dict, work_dir: Path) -> Path:
    """GET 下载 zip → 校验 Content-Type → testzip → 安全解压 → 核验 SKILL.md name/version。"""
    url = pkg_meta["downloadUrl"]
    expected_pkg = pkg_meta["package"]
    expected_ver = str(pkg_meta["version"])

    ctype, payload = http_get(url, timeout=DOWNLOAD_TIMEOUT)
    if ctype != "application/zip":
        raise InstallError(f"下载端点返回非 application/zip（实际 {ctype!r}）：{url}")

    zip_path = work_dir / f"{expected_pkg}.zip"
    zip_path.write_bytes(payload)

    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            bad = zf.testzip()
            if bad is not None:
                raise InstallError(f"zip CRC 校验失败，损坏文件：{bad}")
            extract_dir = work_dir / "extracted"
            extract_dir.mkdir(parents=True, exist_ok=True)
            _safe_extract(zf, extract_dir)
    except zipfile.BadZipFile as exc:
        raise InstallError(f"非法 zip 归档：{exc}") from exc

    skill_root = _locate_skill_root(extract_dir, expected_pkg)
    fm = parse_skill_frontmatter(skill_root / "SKILL.md")
    actual_name = fm.get("name")
    actual_ver = fm.get("version")

    if actual_name != expected_pkg:
        raise InstallError(
            f"zip 内 SKILL.md name 不一致：期望 {expected_pkg!r}，实际 {actual_name!r}"
        )
    if compare_versions(actual_ver, expected_ver) != 0:
        raise InstallError(
            f"zip 内 SKILL.md version（{actual_ver!r}）与探针声明（{expected_ver!r}）不一致，拒绝静默采信"
        )
    return skill_root


def install_package(pkg_meta: dict, location: Path) -> dict:
    """全新安装指定包到 <location>/<package>；目标已存在则拒绝覆盖。"""
    pkg_name = pkg_meta["package"]
    target = location.expanduser().resolve() / pkg_name
    if target.exists():
        raise InstallError(f"目标目录已存在（already_exists）：{target}，请改用 update --apply")
    target.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="xyx-install-") as tmp:
        staged_root = download_and_verify_zip(pkg_meta, Path(tmp))
        staging = target.parent / f".{pkg_name}.staging-{datetime.now().strftime('%H%M%S%f')}"
        shutil.copytree(staged_root, staging)
        try:
            staging.rename(target)
        except Exception:
            shutil.rmtree(staging, ignore_errors=True)
            raise
    return {
        "action": "install",
        "package": pkg_name,
        "version": pkg_meta["version"],
        "target": str(target),
        "skillIds": pkg_meta.get("skillIds", []),
    }


def update_package(pkg_meta: dict, target_dir: Path, backup_root: Path) -> dict:
    """备份原目录 → 校验下载新包 → 原子替换（失败自动回滚）。"""
    pkg_name = pkg_meta["package"]
    target = target_dir.expanduser().resolve()
    if not target.exists():
        raise InstallError(f"待更新目录不存在：{target}")

    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    backup_dir = backup_root.expanduser().resolve() / f"{pkg_name}-{stamp}"
    backup_dir.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="xyx-update-") as tmp:
        staged_root = download_and_verify_zip(pkg_meta, Path(tmp))
        staging = target.parent / f".{pkg_name}.staging-{stamp}"
        shutil.copytree(staged_root, staging)
        try:
            shutil.move(str(target), str(backup_dir))
            try:
                staging.rename(target)
            except Exception:
                shutil.move(str(backup_dir), str(target))
                raise
        except Exception:
            shutil.rmtree(staging, ignore_errors=True)
            raise

    return {
        "action": "update",
        "package": pkg_name,
        "version": pkg_meta["version"],
        "target": str(target),
        "backup": str(backup_dir),
        "skillIds": pkg_meta.get("skillIds", []),
    }
