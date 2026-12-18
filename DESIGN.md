# Sunlit Studio — Google Stitch Design System

## Brand & Style

This design system embodies a warm, sunlit afternoon living studio aesthetic for **小野心 (XiaoYeXin)**, an AI creator toolkit and 42-workshop hub built for 25–40-year-old independent women creators. The brand personality is grounded, unhurried, and gently empowering—balancing editorial poise with everyday approachability. Rather than feeling like a sterile SaaS dashboard or an aggressive productivity tool, the interface evokes the calm focus of a sunlit desk: linen textures, warm ceramic tones, and quiet confidence.

The visual language blends **Warm Minimalism**, **Tactile Softness**, and subtle **Frosted Glassmorphism**. Generous breathing room and clear editorial hierarchy keep cognitive load low, while soft rounded surfaces, frosted linen overlays, and warm-tinted diffuse shadows create a sense of physical comfort and creative agency.

## Layout & Spacing

This design system uses a **fluid 12-column grid** with a `1.25rem` (20px) gutter and `1.5rem` (24px) outer margins on mobile, expanding gracefully to `3rem`+ margins on wide desktop viewports with a comfortable max-width container (`1280px`) to preserve reading rhythm.

- **Mobile (`< 768px`):** 4-column fluid grid. Workshop cards stack in a single column; toolkits collapse into bottom sheets or full-width drawers.
- **Tablet (`768px – 1024px`):** 8-column fluid grid. Cards arrange in 2-column pairs with `space-lg` vertical rhythm.
- **Desktop (`> 1024px`):** 12-column fluid grid. Supports asymmetric studio layouts (e.g., 8-column workshop workspace paired with a 4-column AI assistant sidebar) and 3-column workshop grids.

All internal component padding and element gaps strictly follow the `space-*` scale (`space-xs` through `space-xl`) to maintain a calm, predictable cadence.

## Elevation & Depth

Visual hierarchy is achieved through **tonal layering**, **frosted linen surfaces**, and **warm diffuse ambient shadows**—never stark borders or heavy drop shadows:

- **Tonal Layers:** Base canvas (`#FBF5EC`) sits beneath elevated oat-linen cards and honey-butter (`#F6E4CE`) highlight containers.
- **Frosted Linen Surfaces:** Floating toolbars, sticky headers, and AI prompt drawers use semi-transparent warm cream (`rgba(251, 245, 236, 0.82)`) with a soft backdrop blur (`12px`–`16px`) and a whisper-thin warm ghost border (`rgba(59, 42, 34, 0.08)`).
- **Warm Diffuse Shadows:** Elevated cards use extra-diffused, low-opacity shadows tinted with warm cocoa (`rgba(59, 42, 34, 0.06)` to `0.10`, large blur radius `24px`–`32px`, `y-offset: 8px`) to evoke soft afternoon sunlight rather than sharp artificial elevation.

## Components

- **Buttons:** Primary buttons use `#C86D51` (apricot clay) with warm cream text, `0.75rem` radius, and a subtle warm shadow on hover. Secondary buttons use `#5A7D6A` (eucalyptus sage) or a soft `#F6E4CE` (honey-butter) fill with `#3B2A22` ink. Ghost buttons use transparent backgrounds with `#3B2A22` text and a warm tinted hover wash.
- **Cards:** `20px` rounded corners, `#FFFDF9` or frosted linen surface, warm diffuse shadow, and `space-lg` (`1.5rem`) internal padding.
- **Chips & Tags:** Pill-shaped (`9999px`), using `#F6E4CE` for category tags and `#5A7D6A` at `12%` opacity with `#5A7D6A` text for completed workshop badges.
- **Inputs & Textareas:** Soft `0.75rem` radius, `#FFFDF9` fill, `1px` warm ghost border (`rgba(59, 42, 34, 0.14)`), transitioning to a `#C86D51` focus ring with a soft honey-butter outer glow.
- **Checkboxes & Radio Buttons:** Rounded squares (`0.375rem`) and circles with `#C86D51` active fills and smooth check animations.
- **Lists:** Generous `space-md` vertical padding with hairline warm-cocoa dividers (`rgba(59, 42, 34, 0.08)`), never stark black lines.
- **Product-Specific Components:**
  - *42-Workshop Progress Card:* Combines `Noto Serif SC` title, eucalyptus sage progress bar, and a subtle honey-butter completion badge.
  - *AI Creator Toolkit Drawer:* Frosted linen overlay with quick-insert prompt chips and a calm, distraction-free output canvas.

## Raw DESIGN.md Tokens

```yaml
---
name: Sunlit Studio
colors:
  surface: '#fff9ef'
  surface-dim: '#dfd9d1'
  surface-bright: '#fff9ef'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f9f3ea'
  surface-container: '#f3ede4'
  surface-container-high: '#ede7df'
  surface-container-highest: '#e7e2d9'
  on-surface: '#1d1b16'
  on-surface-variant: '#55433e'
  inverse-surface: '#32302a'
  inverse-on-surface: '#f6f0e7'
  outline: '#88726c'
  outline-variant: '#dbc1ba'
  surface-tint: '#97472e'
  primary: '#94452c'
  on-primary: '#ffffff'
  primary-container: '#b35c41'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb59f'
  secondary: '#436654'
  on-secondary: '#ffffff'
  secondary-container: '#c2e9d2'
  on-secondary-container: '#476a58'
  tertiary: '#675a49'
  on-tertiary: '#ffffff'
  tertiary-container: '#807260'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbd0'
  primary-fixed-dim: '#ffb59f'
  on-primary-fixed: '#3a0a00'
  on-primary-fixed-variant: '#793019'
  secondary-fixed: '#c5ebd4'
  secondary-fixed-dim: '#aacfb9'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#2c4d3d'
  tertiary-fixed: '#f2e0ca'
  tertiary-fixed-dim: '#d5c4af'
  on-tertiary-fixed: '#231a0d'
  on-tertiary-fixed-variant: '#504535'
  background: '#fff9ef'
  on-background: '#1d1b16'
  surface-variant: '#e7e2d9'
typography:
  display-lg:
    fontFamily: Noto Serif SC
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Noto Serif SC
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Noto Serif SC
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Noto Serif SC
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  headline-md:
    fontFamily: Noto Serif SC
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Noto Serif SC
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  title-lg:
    fontFamily: Noto Sans SC
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-md:
    fontFamily: Noto Sans SC
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
  body-lg:
    fontFamily: Noto Sans SC
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Noto Sans SC
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Noto Sans SC
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Noto Sans SC
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Noto Sans SC
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Noto Sans SC
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system embodies a warm, sunlit afternoon living studio aesthetic for **小野心 (XiaoYeXin)**, an AI creator toolkit and 42-workshop hub built for 25–40-year-old independent women creators. The brand personality is grounded, unhurried, and gently empowering—balancing editorial poise with everyday approachability. Rather than feeling like a sterile SaaS dashboard or an aggressive productivity tool, the interface evokes the calm focus of a sunlit desk: linen textures, warm ceramic tones, and quiet confidence.

The visual language blends **Warm Minimalism**, **Tactile Softness**, and subtle **Frosted Glassmorphism**. Generous breathing room and clear editorial hierarchy keep cognitive load low, while soft rounded surfaces, frosted linen overlays, and warm-tinted diffuse shadows create a sense of physical comfort and creative agency.

## Colors

The palette is strictly light-mode and rooted in sun-warmed, organic pigments:

- **Canvas & Surfaces:** `#FBF5EC` (warm sunlit oat-cream) serves as the primary background canvas. `#F6E4CE` (soft honey-butter) provides tonal highlights, active container fills, and gentle warmth for featured workshop cards.
- **Primary Accent:** `#C86D51` (sun-baked apricot clay) drives primary actions, key CTAs, and active progress indicators.
- **Secondary Accent:** `#5A7D6A` (calm eucalyptus sage) supports secondary actions, completed workshop states, and AI toolkit status tags.
- **Ink & Neutrals:** `#3B2A22` (warm cocoa-walnut) replaces pure black for all primary typography and iconography, paired with muted warm-taupe tones for secondary text and subtle dividers.

**Strict Color Guardrails:** Never introduce cold blues, stark `#000000` black lines, or harsh pure-white (`#FFFFFF`) glare. All borders, shadows, and overlays must be tinted with warm cocoa or oat undertones.

## Typography

The typographic pairing contrasts editorial poise with everyday clarity:

- **Display & Headlines (`Noto Serif SC`):** Used for hero statements, workshop titles, and section headers. Its calligraphic serif details lend a literary, magazine-like warmth that feels personal and thoughtful.
- **Body & UI (`Noto Sans SC`):** Used for long-form workshop notes, AI prompt outputs, form labels, and navigation. Generous line heights (`1.55x`–`1.65x` for body copy) ensure comfortable reading for both Chinese and Latin characters.
- **Responsive Scaling:** Display and large headline roles (`display-lg`, `headline-lg`) step down to mobile-specific variants (`display-lg-mobile`, `headline-lg-mobile`) below `768px` so titles remain balanced without crowding narrow viewports.

## Layout & Spacing

This design system uses a **fluid 12-column grid** with a `1.25rem` (20px) gutter and `1.5rem` (24px) outer margins on mobile, expanding gracefully to `3rem`+ margins on wide desktop viewports with a comfortable max-width container (`1280px`) to preserve reading rhythm.

- **Mobile (`< 768px`):** 4-column fluid grid. Workshop cards stack in a single column; toolkits collapse into bottom sheets or full-width drawers.
- **Tablet (`768px – 1024px`):** 8-column fluid grid. Cards arrange in 2-column pairs with `space-lg` vertical rhythm.
- **Desktop (`> 1024px`):** 12-column fluid grid. Supports asymmetric studio layouts (e.g., 8-column workshop workspace paired with a 4-column AI assistant sidebar) and 3-column workshop grids.

All internal component padding and element gaps strictly follow the `space-*` scale (`space-xs` through `space-xl`) to maintain a calm, predictable cadence.

## Elevation & Depth

Visual hierarchy is achieved through **tonal layering**, **frosted linen surfaces**, and **warm diffuse ambient shadows**—never stark borders or heavy drop shadows:

- **Tonal Layers:** Base canvas (`#FBF5EC`) sits beneath elevated oat-linen cards and honey-butter (`#F6E4CE`) highlight containers.
- **Frosted Linen Surfaces:** Floating toolbars, sticky headers, and AI prompt drawers use semi-transparent warm cream (`rgba(251, 245, 236, 0.82)`) with a soft backdrop blur (`12px`–`16px`) and a whisper-thin warm ghost border (`rgba(59, 42, 34, 0.08)`).
- **Warm Diffuse Shadows:** Elevated cards use extra-diffused, low-opacity shadows tinted with warm cocoa (`rgba(59, 42, 34, 0.06)` to `0.10`, large blur radius `24px`–`32px`, `y-offset: 8px`) to evoke soft afternoon sunlight rather than sharp artificial elevation.

## Shapes

The shape language is **Rounded (`2`)**, prioritizing tactile softness and approachable geometry:

- **Cards & Containers:** Primary workshop cards and studio panels use a soft `20px` (`1.25rem`) border radius, sitting between `rounded-lg` (`1rem`) and `rounded-xl` (`1.5rem`) for a welcoming, cushion-like silhouette.
- **Interactive Controls:** Buttons, inputs, and list items use `0.5rem`–`0.75rem` corners, while status chips and tags use full pill rounding.
- **No Sharp Edges:** Avoid `0px` corners across all UI surfaces to preserve the gentle, living-studio atmosphere.

## Components

- **Buttons:** Primary buttons use `#C86D51` (apricot clay) with warm cream text, `0.75rem` radius, and a subtle warm shadow on hover. Secondary buttons use `#5A7D6A` (eucalyptus sage) or a soft `#F6E4CE` (honey-butter) fill with `#3B2A22` ink. Ghost buttons use transparent backgrounds with `#3B2A22` text and a warm tinted hover wash.
- **Cards:** `20px` rounded corners, `#FFFDF9` or frosted linen surface, warm diffuse shadow, and `space-lg` (`1.5rem`) internal padding.
- **Chips & Tags:** Pill-shaped (`9999px`), using `#F6E4CE` for category tags and `#5A7D6A` at `12%` opacity with `#5A7D6A` text for completed workshop badges.
- **Inputs & Textareas:** Soft `0.75rem` radius, `#FFFDF9` fill, `1px` warm ghost border (`rgba(59, 42, 34, 0.14)`), transitioning to a `#C86D51` focus ring with a soft honey-butter outer glow.
- **Checkboxes & Radio Buttons:** Rounded squares (`0.375rem`) and circles with `#C86D51` active fills and smooth check animations.
- **Lists:** Generous `space-md` vertical padding with hairline warm-cocoa dividers (`rgba(59, 42, 34, 0.08)`), never stark black lines.
- **Product-Specific Components:**
  - *42-Workshop Progress Card:* Combines `Noto Serif SC` title, eucalyptus sage progress bar, and a subtle honey-butter completion badge.
  - *AI Creator Toolkit Drawer:* Frosted linen overlay with quick-insert prompt chips and a calm, distraction-free output canvas.
```
