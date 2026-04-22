# TaskFlow — Design Rules

> **Purpose:** This document is the single source of truth for all design decisions. When implementing any new page, feature, or component, strictly follow these rules without deviation unless explicitly instructed otherwise.

---

## 1. Design Tokens

All values **must** be consumed from CSS custom properties. Hardcoding colors, radii, shadows, or font families anywhere in the codebase is forbidden.

```css
:root {
  /* Colors */
  --background:           #ffffff;
  --foreground:           #0a0a0a;
  --card:                 #ffffff;
  --muted:                #f5f5f5;
  --muted-fg:             #8a8a8a;
  --border:               #e5e5e5;
  --input:                #e8e8e8;
  --primary:              #0a0a0a;
  --primary-fg:           #fafafa;
  --destructive:          #dc2626;
  --destructive-bg:       #fff1f1;
  --destructive-border:   #fecaca;

  /* Border Radii */
  --radius:               0.625rem;                     /* base */
  --radius-sm:            calc(var(--radius) * 0.6);    /* ~0.375rem */
  --radius-md:            calc(var(--radius) * 0.8);    /* ~0.5rem   */

  /* Font Stacks */
  --font-sans:  'Geist Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-serif: 'Instrument Serif', Georgia, 'Times New Roman', serif;

  /* Shadows */
  --shadow-card:       0 1px 3px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.04);
  --shadow-card-hover: 0 4px 16px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.05);
}
```

---

## 2. Typography

### Font Families

| Role | Family | Source |
|---|---|---|
| All UI text, body, labels, inputs | `var(--font-sans)` → Geist Variable | `@fontsource-variable/geist` via CDN |
| Logotype / wordmark only | `var(--font-serif)` → Instrument Serif | Google Fonts (`ital` variant) |

The serif font is **exclusively** for the brand wordmark. Never use it for headings, body copy, or any UI element.

### Type Scale

| Element | Size | Weight | Letter-spacing | Notes |
|---|---|---|---|---|
| Logo wordmark | `1.875rem` | — | `-0.03em` | Italic, `var(--font-serif)` |
| Card title / H1 | `1.1875rem` | `600` | `-0.03em` | `line-height: 1.2` |
| Body / description | `0.8125rem` | `400` | — | `color: var(--muted-fg)`, `line-height: 1.4` |
| Form label | `0.8125rem` | `500` | — | `color: var(--foreground)` |
| Form input | `0.875rem` | `400` | — | |
| Button | `0.875rem` | `500` | `-0.01em` | |
| Footer / helper text | `0.8125rem` | `400` | — | `color: var(--muted-fg)` |
| Inline error message | `0.75rem` | `400` | — | `color: var(--destructive)`, `line-height: 1.2` |
| Proto badge | `0.625rem` | `700` | `0.1em` | Uppercase |

Global rendering: always set `-webkit-font-smoothing: antialiased` and `-moz-osx-font-smoothing: grayscale` on `body`.

---

## 3. Color Usage

### Palette Rules

| Token | Hex | When to use |
|---|---|---|
| `--background` | `#ffffff` | Page background |
| `--foreground` | `#0a0a0a` | Primary text, active elements, primary button fill |
| `--card` | `#ffffff` | Card / panel surface |
| `--muted` | `#f5f5f5` | Hovered UI chrome, subtle backgrounds |
| `--muted-fg` | `#8a8a8a` | Secondary/placeholder text, metadata |
| `--border` | `#e5e5e5` | Dividers, card borders, separators |
| `--input` | `#e8e8e8` | Default input border |
| `--primary` | `#0a0a0a` | Primary button background, strong accents |
| `--primary-fg` | `#fafafa` | Text on primary button |
| `--destructive` | `#dc2626` | Error text, invalid state borders |
| `--destructive-bg` | `#fff1f1` | Error banner background |
| `--destructive-border` | `#fecaca` | Error banner border |

Do **not** introduce new colors outside this palette. If a new semantic color is genuinely needed, add it as a CSS custom property and document it here first.

### Interactive Feedback

- Hover on primary button: `opacity: 0.86`
- Active/pressed on primary button: `opacity: 0.74; transform: scale(0.99)`
- Hover on card: switch shadow from `--shadow-card` to `--shadow-card-hover`
- Focus on input: `border-color: var(--foreground)` + `box-shadow: 0 0 0 3px rgba(10,10,10,0.06)`
- Invalid input: `border-color: var(--destructive)` + `box-shadow: 0 0 0 3px rgba(220,38,38,0.08)`

---

## 4. Motion & Animation

Keep animations purposeful and subtle. No decorative motion.

| Name | Usage | Spec |
|---|---|---|
| `fadeSlideIn` | View / page transitions | `opacity 0→1`, `translateY(8px→0)`, `0.28s cubic-bezier(0.16, 1, 0.3, 1)` |
| `spin` | Loading spinner | `rotate 360deg`, `0.65s linear infinite` |
| `pulse` | Loading label | `opacity 1→0.45→1`, `2s ease-in-out infinite` |

Every animation must serve a functional purpose. Do not add animations for decoration.

---

## 5. Responsive Rules

| Breakpoint | Changes |
|---|---|
| `≤ 480px` | Card padding → `1.5rem 1.25rem`; hide supplementary top-bar hints |

No other breakpoints are defined. The auth card is fluid up to its `376px` max-width.

---

## 6. Accessibility

- Every `<input>` must have a `<label>` with a matching `for`/`id` pair.
- Icon-only buttons must have an `aria-label`.
- Error messages must be linked to their inputs via `aria-describedby`.
- Error banners must carry `role="alert"` so screen readers announce them on appearance.
- Use `autocomplete` on all auth inputs: `email`, `current-password`, `new-password`, `name`.
- Maintain a minimum contrast ratio of 4.5:1. The defined palette satisfies this; do not introduce colors that break it.

---

## 7. What Not To Do

- Do **not** introduce new typefaces. Only Geist Variable and Instrument Serif are permitted.
- Do **not** add colors outside the defined token palette without updating this document.
- Do **not** use `px` for spacing values except for 1px borders and hairlines.
- Do **not** use `display: none` / `display: block` toggling for animated show/hide — use `opacity` + `max-height` with CSS transitions.
- Do **not** use Inter, Roboto, Arial, or any system sans-serif as a primary font.
- Do **not** use purple gradients, decorative shadows, or any visual pattern not established in this document.
- Do **not** hardcode hex values in component styles — always reference a CSS custom property.
- Do **not** add animations purely for decoration — every motion must have a functional purpose.