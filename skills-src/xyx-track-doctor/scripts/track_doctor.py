#!/usr/bin/env python3
"""D01 赛道与人设诊断室引擎：产出 5 行定位交接底卡 + 离线 SVG 坐标系诊断报告。"""
from __future__ import annotations

import argparse
from datetime import date
import html
import json
from pathlib import Path


def diagnose_track(
    account: str,
    audience: str,
    content_type: str,
    offer: str,
    price: int,
    avg_views: int,
    monthly_inquiries: int,
    unique_edge: str,
    subtraction: str,
) -> dict:
    # 1. 商业变现力（0-100）：综合客单价清晰度与真实月咨询数
    offer_score = 35 if offer and offer != "暂无" else 10
    price_score = 25 if price >= 999 else (18 if price >= 299 else (10 if price > 0 else 0))
    inquiry_score = min(40, monthly_inquiries * 4)
    monetization_score = min(100, offer_score + price_score + inquiry_score)

    # 2. 信任与内容承接力（0-100）：综合均播与差异化锚点
    traffic_score = 45 if avg_views >= 5000 else (30 if avg_views >= 1500 else 18)
    edge_score = 35 if len(unique_edge.strip()) >= 8 else 15
    conversion_ratio = (monthly_inquiries / max(avg_views / 1000.0, 1.0))
    fit_score = min(20, round(conversion_ratio * 10))
    trust_score = min(100, traffic_score + edge_score + fit_score)

    if monetization_score < 50 and trust_score >= 55:
        archetype = "叫好不叫座的免费图书馆"
        diagnosis = "内容口碑与阅读体感不差，但作品里缺少「让读者发现自己正需要付费解决」的明确问题入口，导致大家只收藏不下单。"
        next_move = "先不换人设：把每周 30% 的泛共鸣内容替换为「真实客户/读者卡点拆解 + 清晰轻产品钩子」，连续测 4 篇看咨询转化率。"
    elif monetization_score < 50 and trust_score < 55:
        archetype = "模糊泛生活日记"
        diagnosis = "定位与付费问题均不够聚焦，读者逛完主页记不住你是「解决哪一个具体难题的人」，自然难以建立付费信任。"
        next_move = "先做大减法：从过去经历里只留 1 个最值钱的真实硬技能作为主轴，先写透 5 篇「高痛点避坑/方法论」验证人群精准度。"
    elif monetization_score >= 50 and trust_score < 55:
        archetype = "有产品缺声量的隐形行家"
        diagnosis = "商业变现路径已经跑通，但内容表达偏克制或过于专业，导致高客单潜力尚未被更大范围的同频女性看见。"
        next_move = "保留现有产品结构，用真实成交案例的「前后对照 + 生活化切口」做外圈破冰内容，把专业壁垒翻译成普通人听得懂的语言。"
    else:
        archetype = "高潜轻咨询主理人"
        diagnosis = "定位清晰、人设可信且具备明确变现承接，当前重点是把高频经验沉淀为专属 Skill 与标准化小产品放大复利。"
        next_move = "把 1v1 重复回答的问题沉淀为「互动小工具（36号）+ 标准讲义（35号）」，并用 D02 持续打磨高收藏选题切口。"

    handoff_lines = [
        f"1. 同频目标人群：{audience}",
        f"2. 核心付费问题：围绕「{content_type}」中对方愿意花钱节省时间/少走弯路的具象痛点",
        f"3. 差异化经历锚点：{unique_edge}",
        f"4. 主力变现承接：{offer}（参考客单 ¥{price}）",
        f"5. 人设减法红线：{subtraction}",
    ]

    return {
        "schemaVersion": 1,
        "date": date.today().isoformat(),
        "account": account,
        "scores": {
            "monetization": monetization_score,
            "trustFit": trust_score,
        },
        "archetype": archetype,
        "diagnosis": diagnosis,
        "nextMove": next_move,
        "handoffCard": {
            "audience": audience,
            "contentType": content_type,
            "uniqueEdge": unique_edge,
            "offer": offer,
            "price": price,
            "subtraction": subtraction,
            "lines": handoff_lines,
        },
    }


def render_report_html(result: dict) -> str:
    esc = html.escape
    mx = result["scores"]["monetization"]
    ty = result["scores"]["trustFit"]
    # Plot in 320x320 SVG box (margin 40, inner 240x240)
    dot_x = 40 + (mx / 100.0) * 240
    dot_y = 280 - (ty / 100.0) * 240
    lines_li = "".join(f"<li>{esc(line)}</li>" for line in result["handoffCard"]["lines"])

    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>小野心 D01 赛道与人设诊断报告 · {esc(result['account'])}</title>
<style>
body{{margin:0;background:#FAF7F5;color:#231A1D;font-family:"PingFang SC","Noto Sans SC",sans-serif;line-height:1.75;}}
.sheet{{max-width:920px;margin:32px auto;background:#fff;border:1px solid #E4D9DD;border-radius:18px;padding:40px 44px;box-shadow:0 12px 36px rgba(35,26,29,.06);}}
.tag{{display:inline-block;font-size:12px;font-weight:600;color:#8E354A;background:#F7EAEF;border:1px solid #E4C7D0;border-radius:999px;padding:4px 12px;}}
h1{{font-family:"Noto Serif SC","Songti SC",serif;font-size:30px;margin:14px 0 6px;}}
.sub{{color:#64575C;font-size:14px;margin:0 0 28px;}}
.grid{{display:grid;grid-template-columns:340px 1fr;gap:28px;align-items:start;}}
@media(max-width:760px){{.grid{{grid-template-columns:1fr;}}}}
.box{{background:#FAF7F5;border:1px solid #E4D9DD;border-radius:14px;padding:20px;}}
.arch{{font-size:20px;font-family:"Noto Serif SC",serif;color:#8E354A;margin:0 0 10px;}}
.handoff{{margin-top:24px;background:#F7EAEF;border-left:4px solid #8E354A;border-radius:10px;padding:18px 22px;}}
.handoff h3{{margin:0 0 10px;font-size:15px;color:#8E354A;}}
.handoff ul{{margin:0;padding-left:18px;font-size:14px;}}
</style></head><body><div class="sheet">
<span class="tag">小野心 · D01 赛道与人设诊断室</span>
<h1>{esc(result['account'])}</h1>
<p class="sub">诊断日期：{esc(result['date'])} ｜ 商业变现力 {mx}/100 ｜ 信任承接力 {ty}/100</p>
<div class="grid">
  <div class="box">
    <svg viewBox="0 0 320 320" width="100%" aria-label="赛道商业坐标系">
      <rect x="40" y="40" width="240" height="240" fill="#fff" stroke="#D9CBD0" stroke-width="1"/>
      <line x1="160" y1="40" x2="160" y2="280" stroke="#D9CBD0" stroke-dasharray="4 4"/>
      <line x1="40" y1="160" x2="280" y2="160" stroke="#D9CBD0" stroke-dasharray="4 4"/>
      <text x="100" y="64" text-anchor="middle" font-size="11" fill="#64575C">免费图书馆</text>
      <text x="220" y="64" text-anchor="middle" font-size="11" fill="#3D6B59" font-weight="600">高潜主理人</text>
      <text x="100" y="268" text-anchor="middle" font-size="11" fill="#64575C">模糊泛日记</text>
      <text x="220" y="268" text-anchor="middle" font-size="11" fill="#A67942">隐形行家</text>
      <circle cx="{dot_x:.1f}" cy="{dot_y:.1f}" r="14" fill="#8E354A" opacity="0.16"/>
      <circle cx="{dot_x:.1f}" cy="{dot_y:.1f}" r="6" fill="#8E354A"/>
      <text x="160" y="304" text-anchor="middle" font-size="12" fill="#231A1D">商业变现力 → ({mx})</text>
      <text x="16" y="160" text-anchor="middle" font-size="12" fill="#231A1D" transform="rotate(-90 16 160)">信任承接力 → ({ty})</text>
    </svg>
  </div>
  <div>
    <h2 class="arch">当前落点：{esc(result['archetype'])}</h2>
    <p><b>核心诊断：</b>{esc(result['diagnosis'])}</p>
    <p><b>下一步拍板动作：</b>{esc(result['nextMove'])}</p>
    <div class="handoff">
      <h3>5 行定位交接底卡（可直接交接给 D02 选题与文案诊断室）</h3>
      <ul>{lines_li}</ul>
    </div>
  </div>
</div>
</div></body></html>
"""


def main() -> int:
    p = argparse.ArgumentParser(description="小野心 D01 赛道与人设诊断室")
    sub = p.add_subparsers(dest="cmd", required=True)
    pd = sub.add_parser("diagnose", help="生成商业象限诊断、5 行交接底卡与离线 HTML 报告")
    pd.add_argument("--account", required=True)
    pd.add_argument("--audience", default="25–40 岁清醒独立女性")
    pd.add_argument("--content-type", default="职场成长与生活方式分享")
    pd.add_argument("--offer", default="1v1 轻咨询")
    pd.add_argument("--price", type=int, default=999)
    pd.add_argument("--avg-views", type=int, default=3000)
    pd.add_argument("--monthly-inquiries", type=int, default=2)
    pd.add_argument("--unique-edge", default="8 年一线品牌实战与独居轻资产复盘")
    pd.add_argument("--subtraction", default="停发无明确痛点入口的随手拍日常与纯鸡汤金句")
    pd.add_argument("--out", required=True)
    pd.add_argument("--json", action="store_true")

    args = p.parse_args()
    res = diagnose_track(
        args.account,
        args.audience,
        args.content_type,
        args.offer,
        args.price,
        args.avg_views,
        args.monthly_inquiries,
        args.unique_edge,
        args.subtraction,
    )
    out = Path(args.out).expanduser().resolve()
    out.mkdir(parents=True, exist_ok=True)
    (out / "handoff-card.json").write_text(json.dumps(res, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out / "handoff-card.md").write_text(
        f"# {res['account']} · 5 行定位交接底卡\n\n" + "\n".join(res["handoffCard"]["lines"]) + "\n",
        encoding="utf-8",
    )
    (out / "track-diagnosis-report.html").write_text(render_report_html(res), encoding="utf-8")

    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        print(f"诊断完成（{res['archetype']}）：报告与 5 行底卡已输出至 {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
