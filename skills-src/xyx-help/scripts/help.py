#!/usr/bin/env python3
"""小野心有据 FAQ 检索 CLI（只读检索 faqs/ 本地知识库，缺证不猜）。"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
FAQS_DIR = SKILL_ROOT / "faqs"


def _load_manifest() -> dict:
    return json.loads((FAQS_DIR / "manifest.json").read_text(encoding="utf-8"))


def cmd_doctor(_args: argparse.Namespace) -> int:
    m = _load_manifest()
    missing = [e["file"] for e in m["entries"] if not (FAQS_DIR / e["file"]).is_file()]
    ok = not missing
    print(json.dumps({"ok": ok, "entryCount": len(m["entries"]), "missing": missing}, ensure_ascii=False, indent=2))
    return 0 if ok else 1


def cmd_answer(args: argparse.Namespace) -> int:
    m = _load_manifest()
    q = args.query.strip().lower()
    hits = []
    for entry in m["entries"]:
        body = (FAQS_DIR / entry["file"]).read_text(encoding="utf-8")
        score = 0
        for kw in entry.get("keywords", []):
            if kw.lower() in q or q in kw.lower():
                score += 3
        if q and q in entry["title"].lower():
            score += 4
        if q and q in body.lower():
            score += 2
        if score > 0:
            hits.append({"score": score, "id": entry["id"], "title": entry["title"], "content": body.strip()})
    hits.sort(key=lambda x: x["score"], reverse=True)
    if args.json:
        print(json.dumps({"query": args.query, "hits": hits}, ensure_ascii=False, indent=2))
        return 0
    if not hits:
        print(f"知识库暂无关于「{args.query}」的明确条目，请直接咨询主理人或查阅项目文档，不作猜测。")
        return 0
    for h in hits[:3]:
        print(f"【依据：{h['title']}】\n{h['content']}\n")
    return 0


def main() -> int:
    p = argparse.ArgumentParser(description="小野心有据 FAQ 检索")
    sub = p.add_subparsers(dest="cmd", required=True)
    p_doc = sub.add_parser("doctor", help="校验 FAQ 知识库完整性")
    p_doc.set_defaults(func=cmd_doctor)
    p_ans = sub.add_parser("answer", help="检索有据 FAQ 条目")
    p_ans.add_argument("--query", required=True)
    p_ans.add_argument("--json", action="store_true")
    p_ans.set_defaults(func=cmd_answer)
    args = p.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
