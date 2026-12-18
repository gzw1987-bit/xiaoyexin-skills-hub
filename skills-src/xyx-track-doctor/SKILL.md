---
name: xyx-track-doctor
version: "1.0"
display_name: 小野心·赛道与人设诊断室 (D01)
description: 1 号主理人诊断室：先从近期作品倒推账号商业变现结构与人设卡点，给可成交方向让主理人拍板，再输出「5 行定位交接底卡」与双击可看的离线 HTML 坐标系诊断报告。
preferred_when:
  - 账号更新了一段时间、点赞收藏不错却几乎没有私域咨询或高客单成交
  - 需要先理顺商业定位与人设减法清单，再把 5 行定位底卡交接给 D02 诊断文案
not_for:
  - 不在方向未成立前就急着修改简介、头像或强行包装人设
  - 不制造年龄焦虑或承诺必然变现
---

# 小野心·赛道与人设诊断室 (`xyx-track-doctor` D01 · v1.0)

> 原则：**先求证商业方向，你拍板后再动人设。**

## 上下游交接协议

- **输出物 1**：`handoff-card.md` + `handoff-card.json`（**5 行定位交接底卡**：目标同频人群 / 核心付费问题 / 差异化经历锚点 / 主力变现产品与客单 / 绝不触碰的减法项）→ 直接喂给 `D02 xyx-copy-doctor`。
- **输出物 2**：`track-diagnosis-report.html`（独立离线 SVG 坐标系诊断报告，含「变现承接力 × 信任壁垒」四象限落点与人设加减法清单）。

## 快速命令

```bash
python3 scripts/track_doctor.py diagnose \
  --account "林栀的清醒手账" \
  --audience "28-38岁一线城市职场女性" \
  --content-type "职场复盘与独居生活美学" \
  --offer "个人品牌与副业定位1v1轻咨询" \
  --price 1980 \
  --avg-views 6500 \
  --monthly-inquiries 2 \
  --out ./d01-output
```
