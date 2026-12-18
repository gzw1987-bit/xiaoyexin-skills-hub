---
name: xyx-brand
version: "1.0"
display_name: 小野心·品牌审美管家
description: 基于 OKLCH 色彩科学、WCAG 对比度核验与本机真实中文字体扫描，产出机器可读的 brand-lock.json、design-tokens.css 与可视化预览页，并支持扫描下游物料的改版过期状态。
preferred_when:
  - 准备使用 11 号小红书图文坊、15 号活动海报馆、23 号演示影棚、34 号课件大师、38 号公众号排版前，先建立统一视觉锁
  - 个人品牌换季改版后，检查哪些旧物料已过期需要同步更新
not_for:
  - 不做商标法律查册，不输出印厂 CMYK 专色分色或字体转曲文件
  - 严禁在本机缺失中文字体时静默降级而不提示主理人
---

# 小野心·品牌审美管家 (`xyx-brand` v1.0)

`16` 号工坊是「小野心」全系统视觉规范总闸（星图规范赋能 5 条出边）。

## 核心工程能力

1. **OKLCH 科学配色 + WCAG 对比度实测**：内置 4 套面向 25–40 岁女性主理人的编辑画廊色板预设（`silk-mulberry` / `linen-sage` / `cashmere-cocoa` / `moonlight-iris`），支持自定义主色并自动校验正文与按钮对比度。
2. **本机中文字体实查（绝不静默降级）**：调用系统字体表核验衬线与无衬线中文字体是否真实安装，缺失时明确输出安装建议。
3. **机器可读视觉锁 (`brand-lock.json` + `design-tokens.css`)**：含 `lockHash` 指纹，供 `11/15/23/34/38` 直接读取。
4. **下游改版标脏审计 (`audit`)**：扫描下游物料元数据，自动列出哪些旧卡片/海报/排版仍引用旧版视觉锁。

## 快速命令

```bash
# 生成品牌视觉锁、CSS Tokens 与预览页
python3 scripts/brand.py build --brand "小野心" --preset silk-mulberry --out ./brand-kit

# 审计下游物料目录是否过期
python3 scripts/brand.py audit --lock ./brand-kit/brand-lock.json --downstream ./my-assets --json
```
