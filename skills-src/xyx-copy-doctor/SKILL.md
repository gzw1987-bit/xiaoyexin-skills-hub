---
name: xyx-copy-doctor
version: "1.0"
display_name: 小野心·选题与文案诊断室 (D02)
description: 2 号主理人诊断室：承接 D01 产出的 5 行定位交接底卡，对单篇稿件做选题三档评级、前 3 秒钩子强度体检、AI 班味词扫描与反焦虑红线核查，先选切口再改稿。
preferred_when:
  - 刚写完一篇口播稿或小红书图文觉得平淡、担心前 3 秒留不住读者
  - 已经通过 D01 拿到 5 行定位底卡，准备批量体检并升级本周选题与文案
not_for:
  - 不为追求点击率而刻意制造容貌焦虑、年龄焦虑或虚构经历
  - 不在未确认选题切口前直接把稿件改得面目全非
---

# 小野心·选题与文案诊断室 (`xyx-copy-doctor` D02 · v1.0)

> 原则：**先判选题切口，你选定后再精修前 3 秒与阅读节奏。**

## 快速命令

```bash
python3 scripts/copy_doctor.py diagnose \
  --handoff ./d01-output/handoff-card.json \
  --text "今天想和大家聊聊女生如何赋能自我、重塑生活底层逻辑，实现个人成长闭环。" \
  --json
```
