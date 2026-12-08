# Original vs Current Visual Comparison Report

Captured on `2026-12-03` using `poc/scripts/forensic-capture-compare.mjs` across `1440x900` (`desktop`), `768x1024` (`tablet`), and `390x844` (`mobile`), comparing `https://covisioninfotech.com/` (`live`, under `tests/visual-forensics/live/`) against `http://localhost:8080/` (`current`, under `tests/visual-forensics/current/`). Raw metrics reside in `tests/visual-forensics/forensic-report.json`.

## 1. Quantitative Telemetry Comparison (Desktop `1440px`)

| Page | Live `scrollHeight` | Current `scrollHeight` | Live `h1` Size / Weight | Current `h1` Size / Weight | Current `undefined` DOM Hits | Broken Imgs | Overflow |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/` (`home`) | `10,513px` | `6,109px` | `66.4px` / `600` | `72px` / `800` | **14** (`undefined` bullets) | `0` | `false` |
| `/services` | `12,680px` | `4,926px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/saas` | `7,223px` | `2,039px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/ai` | `10,610px` | `10,764px` | `54px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/living-tech` | `6,349px` | `5,898px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/clients` | `6,866px` | `2,297px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/about` | `9,357px` | `2,876px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |
| `/contact` | `4,244px` | `2,315px` | `48px` / `700` | `60px` / `800` | `0` | `0` | `false` |

### Header & Footer Dimensions

- **Header:** Live `76px` (`bg-paper/85..95`) vs Current `72px` (`glass-pill-light` with extra `Insights` link and rounded `Inquiry` pill). Mobile Live shows crisp `Contact` CTA button + hamburger toggle; Current wraps `Get Started ->` oval button on tablet/mobile.
- **Footer:** Live `948px` vs Current `665px`. Live includes giant animated gradient `CoVision Infotech` watermark (`clamp(2.25rem,7.5vw,7.25rem)`), italic-free sub-links (`Privacy & Data Security`, `Enterprise Terms`), whereas Current leaks admin-facing labels `"Privacy & Data Security (Draft)"`, `"Enterprise Terms & SLA (Draft)"`, `"Last reviewed: October 2026 (Needs Owner Confirmation)"`.

## 2. Section-by-Section Visual Regressions Identified

### A. Homepage Above-the-Fold Hero (`live/desktop-home.png` vs `current/desktop-home.png`)

1. **Washed-out Hero Backdrop:** Current sets hero backdrop image to `opacity-35` with heavy beige gradient cover (`bg-[#FAF9F5]/85`), hiding the 3D architectural glass sculpture (`architectural_light_backdrop_2k.webp`) that gives Live (`opacity-85` with top-down vignette + `ambient-glow-cobalt`) its signature gallery depth.
2. **Incorrect Font Weight (`800` vs `600`):** Current `__root.tsx` failed to load `Bricolage Grotesque:600` (`500;700;800` only) and omits `Plus Jakarta Sans`, making `Modern Enterprises` headline visually chunkier (`72px` weight `800` vs `66.4px` weight `600`).
3. **Oversized Circular Pill Hero CTAs:** Current replaced Hero's crisp `rounded-xl` buttons (`Get Started ->` with `.btn-shimmer-cobalt` sweep and frosted `Explore Services ->`) with giant `h-14 rounded-full` `CtaPill` components featuring black circular icons, crowding mobile (`mobile-home.png`).
4. **Missing Bottom Scroll Prompt:** Live renders `"SCROLL TO EXPLORE ECOSYSTEM"` badge + animated mouse wheel dot below the glass dock; Current omits it.
5. **Sparse Bottom Glass Card:** Live uses a 4-column `backdrop-blur-xl` dock inside a full `100dvh` hero container. Current's 3-column dock shows raw CMS internal text `"TestimonialsAndProof Guarantee: Open Cloud Native..."` and lacks horizontal balance. *(Must remain strictly verified CMS data with clean enterprise pillar copy, no fabricated SLAs/client marks).*

### B. Homepage Editorial Body (`live/desktop-home-mid1/2.png` vs `current/desktop-home-mid1/2.png`)

1. **Literal `undefined` Strings Visible to Visitors (`P0 CRITICAL`):**
   - `1. undefined (undefined): undefined` (×3 under *Living Technology*)
   - `1..5. undefined: undefined` (under *The Synergy: Agile × Scrum × DevOps × AI*)
   - `AI-Driven Automation & Intelligence (undefined): undefined` (×6 under *Why Enterprises Choose CoVision Infotech*)
2. **Collapsed Layouts into Generic White Text Boxes:**
   - **Living Technology:** Lost two-column editorial split (`lg:col-span-7` highlighted blue/black display heading + `lg:col-span-5` narrative & 3 icon pills `Deterministic Logic`, `Autonomous Cognition`, `60fps Sensory Media`) and 3 Convergence Trifecta cards.
   - **Practice Portfolios:** Replaced Live's dramatic `2x2` photography grid + full-width horizontal `05. AI as a Service` showcase card (`aspect-[16/9]` images, icon boxes, capability check chips) with flat white 3-column text cards.
   - **Engineering Synergy:** Rendered numbered `undefined` bullets next to the diagram instead of Live's crisp typographic statement (`AI is no longer a support system...`) above the `#070b14` dark glassmorphic architecture schematic (`ai_engineering_lifecycle.webp`).
   - **Why Choose Us:** Rendered flat `<ul>` list (`undefined`) instead of Live's 12-column editorial split (`Why You Choose Us` sticky/left headline + infinite vertical marquee track `.animate-marquee-y` of numbered Lucide cards on the right, switching to horizontal marquee `.animate-marquee` on mobile).
   - **Public Governance Banner Leak:** Homepage renders an internal CMS empty-state box (`(05) ENTERPRISE VERIFICATION & GOVERNANCE / Verified Client & Benchmark Registry / remains hidden in draft review...`) onto the public homepage instead of cleanly omitting unpublished collections or showing verified Open Cloud / Architecture commitments.
   - **Get In Touch Banner:** Current dropped Live's signature multi-frequency harmonic sine-wave `<svg>` backdrop, 2 trust badges, and translucent frosted pill email input bar.

### C. Subpage Headers (`PageHeaderBanner` vs `PageHeroBanner`)

- **Current (`PageHeroBanner.tsx`):** Applies `blur-[1.5px] opacity-15/25` over banner photography inside a short static header, wasting the bespoke 4K architectural banners (`services_banner_4k.webp`, `ai_banner_master_4k.webp`, `living_tech_banner_4k.webp`, `about_banner_4k.webp`, `contact_banner_4k.webp`, `saas_banner_4k.webp`).
- **Live (`App.tsx` `PageHeaderBanner`):** Full-bleed crisp 4K backdrop with top breadcrumb bar (`Return to Ecosystem Overview` + cobalt page badge), cobalt glow gradient, and frosted white card (`bg-white/95 backdrop-blur-md rounded-3xl`) OR `/ai` left-aligned gradient typography overlay (`hero-overlay-left`). Note: Live hides `h1` until scroll (`cardOpacity` starts at `0`), leaving initial viewport at `y=0` blank over dark navy. For SSR/SEO and UX parity, **initial viewport must keep `h1` and CTAs immediately visible at `opacity: 1` while restoring sharp crisp unblurred 4K photography, frosted container/overlay geometry, and subtle scroll depth**.

### D. Subpages (`/services`, `/ai`, `/living-tech`, `/about`, `/contact`, `/saas`, `/clients`)

1. **`/services`:** Missing continuous horizontal `"Six Integrated Practice Areas."` dark square marquee slider, missing centered quick-jump anchor bar, alternating showcases lack full-bleed `4/3` rounded photography badges & blue/black equal-scale headings, and completely missing `TechStackMatrix` (Enterprise Delivery Governance section, though unverified partner badges/SLAs must remain governed by CMS verification status).
2. **`/ai`:** Current dumps 12+ nested `PageBuilderRenderer` white bordered cards vertically (`scrollHeight: 10,764px` desktop, `17,196px` tablet) instead of `AIAutomationSection`'s crisp 3-card Generative Imagery row, 2-card Agentic Mesh + 3-step pipeline cards, and filterable (`All / Operations a,b,c / Solutions e,f / Marketing / Software g`) Bento grid!
3. **`/about`:** Collapsed Vision, Mission, and 6 Core Values (`HeartHandshake`, `Award`, `Users`, `Trophy`, `Lightbulb`, `ShieldCheck` cards) into plain bullets inside one `rich-text` card, and omitted interactive `FaqSection` search + category accordion polish.
4. **`/living-tech`:** Lost `IndustryFootprintSection` accordion/expandable vertical specs formatting & dark/editorial `EngineeringSynergy` block; flattened Technologies into 100 small uniform grey tiles.
5. **`/contact`:** Missing dark left-column executive channel panel (`#070b14`) featuring the interactive D3 `GlobeWireframe`, `FormDots` separator styling inside the architectural brief form card, and celebratory `canvas-confetti` feedback on submission.
