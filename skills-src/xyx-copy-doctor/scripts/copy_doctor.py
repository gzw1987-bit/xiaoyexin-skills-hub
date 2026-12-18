#!/usr/bin/env python3
"""D02 选题与文案诊断室引擎：吃进 D01 5 行定位底卡 + 待诊稿件，输出三档选题与前 3 秒体检。"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re

CLICHE_WORDS = ["赋能", "底层逻辑", "抓手", "闭环", "重塑", "全维度", "破圈", "生态", "颗粒度", "心智"]
ANXIETY_WORDS = ["再不", "就晚了", "被淘汰", "显老", "配不上", "毁掉你", "活该"]
VAGUE_OPENINGS = ["今天想和大家聊聊", "今天来分享", "大家好", "众所周知", "在这个时代", "随着社会的发展"]


def diagnose_copy(text: str, handoff: dict | None = None) -> dict:
    clean = text.strip()
    first_45 = clean[:45]
    cliche_hits = [w for w in CLICHE_WORDS if w in clean]
    anxiety_hits = [w for w in ANXIETY_WORDS if w in clean]
    vague_opening = next((p for p in VAGUE_OPENINGS if first_45.startswith(p)), None)

    has_number = bool(re.search(r"\d+", first_45))
    has_contrast = any(k in first_45 for k in ["但", "却", "不是", "反而", "停掉", "删掉", "拒绝", "以为"])

    # 前 3 秒钩子评分
    hook_score = 55
    if vague_opening:
        hook_score -= 25
    if has_number:
        hook_score += 18
    if has_contrast:
        hook_score += 18
    if len(cliche_hits) >= 2:
        hook_score -= 15
    hook_score = max(10, min(100, hook_score))

    # 选题三档判定
    if anxiety_hits:
        tier = "方向错位（触碰焦虑红线）"
        reason = f"检测到焦虑营销词：{', '.join(anxiety_hits)}，违背「清醒体面、不贩卖焦虑」的品牌底色。"
    elif len(cliche_hits) >= 2 or (vague_opening and not has_contrast):
        tier = "平庸大路货（开篇发散、班味偏重）"
        reason = "前 3 秒缺少具体生活现场、真实数字或认知反差，容易被 25–40 岁挑剔读者直接划走。"
    elif hook_score >= 70:
        tier = "高共鸣妙切口"
        reason = "开篇自带具体细节或清醒反差，可直接进入节奏微调与结尾承接优化。"
    else:
        tier = "平庸大路货（可升级为妙切口）"
        reason = "观点成立但切口偏宽，建议收窄到一个具象场景后再动笔。"

    offer_hint = ""
    audience_hint = "25–40 岁清醒女性"
    if handoff and isinstance(handoff.get("handoffCard"), dict):
        hc = handoff["handoffCard"]
        offer_hint = hc.get("offer") or ""
        audience_hint = hc.get("audience") or audience_hint

    angle_options = [
        f"切口 A（反常识减法）：「我停掉这 3 件看似自律的事后，{audience_hint}反而更容易稳住节奏」",
        f"切口 B（真实账本/细节）：「把真实花费、时间和踩坑摊开算完，才懂为什么别人不敢轻易告诉你真相」",
        f"切口 C（高客单信任承接）：「为什么读过很多道理依然卡住？从真实案例拆解到『{offer_hint or '下一步轻行动'}』」",
    ]

    return {
        "schemaVersion": 1,
        "handoffLinked": bool(handoff),
        "charCount": len(clean),
        "first3SecondsPreview": first_45,
        "hookScore": hook_score,
        "topicTier": tier,
        "diagnosis": reason,
        "clicheHits": cliche_hits,
        "anxietyRedFlags": anxiety_hits,
        "vagueOpeningDetected": vague_opening,
        "suggestedAngles": angle_options,
    }


def main() -> int:
    p = argparse.ArgumentParser(description="小野心 D02 选题与文案诊断室")
    sub = p.add_subparsers(dest="cmd", required=True)
    pd = sub.add_parser("diagnose", help="对单篇稿件做选题三档与前 3 秒体检")
    pd.add_argument("--text", default="", help="直接传入待诊文本")
    pd.add_argument("--file", default="", help="或传入待诊文本文件路径")
    pd.add_argument("--handoff", default="", help="D01 产出的 handoff-card.json 路径（推荐）")
    pd.add_argument("--json", action="store_true")

    args = p.parse_args()
    text = args.text
    if args.file:
        text = Path(args.file).expanduser().read_text(encoding="utf-8")
    if not text.strip():
        raise SystemExit("错误：请通过 --text 或 --file 提供待诊断稿件。")

    handoff = None
    if args.handoff:
        handoff = json.loads(Path(args.handoff).expanduser().read_text(encoding="utf-8"))

    res = diagnose_copy(text, handoff)
    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(f"选题档位：{res['topicTier']}（前 3 秒得分 {res['hookScore']}/100）")
        print(f"诊断：{res['diagnosis']}")
        if res["clicheHits"]:
            print(f"班味/空话词：{', '.join(res['clicheHits'])}")
        print("推荐切口（请先拍板再改稿）：")
        for opt in res["suggestedAngles"]:
            print(f"  - {opt}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
