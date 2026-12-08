# Original CoVision Design System Specification

Extracted verbatim from `D:/office/covision_website-main/covision_website-main/src/index.css`, `index.html`, and live rendered telemetry (`tests/visual-forensics/forensic-report.json`).

## 1. Typography System

### Google Fonts Stylesheet (`index.html:231`)

```html
https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300;12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Inter+Tight:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap
```

*Note:* Current `apps/web/src/routes/__root.tsx` only loads `Bricolage+Grotesque:opsz,wght@12..96,500;700;800` (missing weights `300`, `400`, `600`!) and omits `Plus Jakarta Sans` and italic `Inter Tight`. This directly caused weight-`600` headlines to snap up to `800`.

### Font Stacks & Scale

- Display (`--font-bricolage`): `'Bricolage Grotesque', sans-serif`
  - Hero Headline Desktop: `lg:text-[3.75rem] xl:text-[4.15rem]` (`66.4px`), `font-semibold` (`600`), `leading-[1.06]`, `tracking-tight`
  - Editorial Section H2: `text-[2.4rem] sm:text-5xl md:text-6xl`, `font-medium` (`500`), `leading-[1.04]`, `tracking-[-0.03em]`
  - Card H3: `text-2xl sm:text-3xl`, `font-bold` (`700`), `tracking-tight`
- Body / UI (`--font-inter-tight`): `'Inter Tight', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` (`16px` base, `leading-relaxed`)
- Technical Labels (`--font-mono`): `'JetBrains Mono', ui-monospace, monospace` (used in section eyebrows, practice badges, telemetry tags at `10px`–`12px`, `tracking-wider` / `tracking-[0.2em]`)

## 2. Color & Surface Tokens (`src/index.css`)

- `--color-paper`: `#FAF9F5` (primary editorial warm off-white canvas; hero also blends `#F8FAFC` at top into `#FAF9F5`)
- `--color-paper-deep`: `#F2F1EC` (subtle section contrast panels & footer surface)
- `--color-ink`: `#0E1116` (primary dark ink / dark banner card surface; hero headline uses `#090D16`)
- `--color-ink-muted`: `rgba(14, 17, 22, 0.55)`
- `--color-ink-line`: `rgba(14, 17, 22, 0.08)` (hairline architectural borders — `apps/web` currently uses darker `neutral-200` / misses `--color-ink-line`)
- `--color-accent`: `#0052cb` (`--color-accent-hover`: `#003da8`, `--color-accent-light`: `#2563eb`)
- `--color-cyan-accent`: `#38bdf8` (dark-card hero / CTA accent highlight)
- `--color-dark-surface`: `#151A22`, `--color-dark-canvas`: `#070b14` (diagram & contact channel slate panels)

## 3. Easing, Shadows & Utility Classes

- `--ease-premium`: `cubic-bezier(0.16, 1, 0.3, 1)` (Current `app.css` used `0.22, 1, 0.36, 1`)
- `.glass-panel` & `.glass-nav`: crisp frosted translucent containers with subtle cobalt-tinted `1px solid rgba(0, 82, 203, 0.08–0.1)` borders
- `.glass-pill-light`: `background: rgba(15, 23, 42, 0.035); backdrop-filter: blur(14px); box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.9);`
- `.glass-card-hover:hover`: `translateY(-4px)` + cobalt-tinted soft drop shadow (`0 20px 40px -15px rgba(0, 82, 203, 0.16)`)
- `.ambient-glow-cobalt`: `radial-gradient(circle at 50% 100%, rgba(0, 82, 204, 0.08) 0%, rgba(248, 250, 252, 0) 65%)` (bottom upward cobalt caustics behind the hero sculpture)
- `.btn-shimmer-cobalt`: diagonal white gleam `::before` pseudo-element sweeping left-to-right across solid `#0052cb` button on hover (`0.65s`)
- `.bg-grid-pattern`: `36px 36px` cobalt `0.05` line grid
- `.animate-marquee` (`width: max-content` horizontal infinite loop, pauses on hover) & `.animate-marquee-y` (vertical 50% translate infinite card loop, pauses on hover)

## 4. Border Radii & Responsive Grid Discipline

- Outer gallery containers / banners / section cards: `rounded-3xl` (`24px`) or `md:rounded-[36px]` (`GetInTouchBanner`), Value cards `rounded-[24px]`
- Hero & Service action buttons: `rounded-xl` (`12px`) for rectangular primary actions (`Get Started`, `Explore Services`, `Request Scope`), `rounded-full` for pill navigation tabs, category filters, and `CtaPill` editorial actions (`WhyChooseUs` & sub-banners)
- Max container width: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` across all sections for crisp vertical edge alignment.

## 5. Motion & SSR Hydration Rules

- Wrap interactive motion with `prefers-reduced-motion` support and Lenis smooth scrolling already wired in `__root.tsx`.
- For SSR (`TanStack Start`), scroll-triggered reveals using Framer Motion `whileInView` MUST avoid leaving initial above-the-fold elements invisible (`opacity: 0` on SSR first paint), using subtle `y` entrance (`y: 12 -> 0`) or above-the-fold immediate opacity `1`.
