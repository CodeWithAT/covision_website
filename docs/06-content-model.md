# 06 — CMS Content Model Specification

**Status:** Phase 1 Design (Derived 1:1 from Phase 0 Audit)

Every single hardcoded datum identified in `docs/01-current-architecture-audit.md` maps cleanly into structured CMS Collections and Globals. **Zero executable JS, raw React code, or unvalidated raw HTML is permitted inside CMS fields.**

---

## 1. Global Singletons

| Global Slug | Managed Fields | Replaces Hardcoded Source |
| :--- | :--- | :--- |
| `site_settings` | Brand name (`CoVision Infotech`), legal name (`COVISION INFOTECH PRIVATE LIMITED`), slogan, corporate email (`contact@covisioninfotech.com`), phone numbers, primary hubs (`Palo Alto`, `London`, `Singapore`, +4), sister company banner (`CogniVision Group`, partner site URL), logo/favicon media, default OG image, analytics/verification tokens | `Navbar.tsx`, `Footer.tsx`, `ContactSection.tsx`, `index.html`, `manifest.json` |
| `navigation` | Primary top-level nav items (label, link target, dropdown service items with title/desc/order), CTA button labels & target URLs | `Navbar.tsx` (`navItems`, `serviceSubItems`) |
| `footer` | 3 link columns (`Services`, `Ecosystem`, `Navigation`), sub-footer watermark headline & monospace subtitle, copyright notice template, legal page references (`/privacy`, `/terms`) | `Footer.tsx` |
| `seo_and_crawler_policy` | Global `<title>` suffix, default meta description, configurable `robots.txt` directives (explicit `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `Bingbot`, `Googlebot`, `Google-Extended` toggles), optional verified AI dossier text (`/llms.txt` & `/llms-full.txt` generated dynamically from published CMS entities) | `index.html`, `public/robots.txt`, `public/llms.txt`, `public/llms-full.txt` |

---

## 2. Core Corporate & Landing Collections

| Collection | Key Schema Fields | Replaces |
| :--- | :--- | :--- |
| `pages` | `title`, `slug` (`/`, `/services`, `/saas`, `/ai`, `/living-tech`, `/clients`, `/about`, `/contact`, `/privacy`, `/terms`), `hero_banner` (badge, title, subtitle, image, video, layout variant, CTA actions), **`sections` (Structured Block Union Page Builder)**, `seo` group (title, description, canonical override, `ogImage`, `noindex`), `_status` (`draft`/`published`) | `App.tsx`, `PageHeaderBanner`, `HeroEditorialLight.tsx`, `LivingTechnologySection.tsx`, `AboutUsSection.tsx`, `LegalModal` |
| `services` | `slug` (`software-engineering`, `app-development`, `data-analytics`, `cloud-infrastructure`, `ai-ml-integration`, `ux-ui-design`), `number`, `title`, `tagline`, `category`, `summary`, `description`, `featured_image`, `sla_summary`, `detailed_scope[]`, `metrics[]`, `sub_modules` (HRMS systems, Payroll engines, ERP points, Mobile solutions, Analytics arsenal & dimensions, Cloud roadmap & Media DAM, Design system principles), `technologies` (relation), `sort_order`, `seo`, `_status` | `IT_SERVICES_DATA` (`mockData.ts`) + duplicate `SERVICE_GRID_CARDS` / `SERVICE_SHOWCASES` / `TAB_NAV` (`ServicesSection.tsx`) |
| `solutions` | Unified model for `ai_automation` capabilities (GenAI cards, Agentic steps, Help capabilities a-g, Marketing) and `ecommerce_suite` offerings: `slug`, `practice_type`, `capability_code`, `title`, `subtitle`, `badge`, `description`, `bullets[]`, `platforms[]`, `image`, `sort_order`, `_status` | `ECOMMERCE_SUITE_DATA`, `AIAutomationSection.tsx` |
| `products` | `slug` (`cocommerce`, `cogniflow-ai`, `coedge-fabric`, `coui-studio`, `datapulse-bi`), `name`, `tagline_badge`, `subdomain`, `category`, `headline`, `description`, `image`, `metrics[]`, `features[]`, `tech_stack` (relation), `demo_url`, `docs_url`, `tier` (`tier_1`/`tier_2`), `sort_order`, `seo`, `_status` | `SAAS_PRODUCTS` (`SaaSProductsSection.tsx`) |
| `case_studies` | `slug`, `client_name`, `industry`, `headline`, `summary`, `challenge`, `solution`, `results[]` (`metric`, `label`), `topology_tiers[]` (`tier`, `title`, `subtitle`), `topology_highlights[]`, `technologies` (relation), `bunny_cdn_used`, `featured_image`, `is_featured`, `sort_order`, `seo`, `_status` | `CASE_STUDIES` (`mockData.ts`) + generic modal blueprint (`CaseStudiesSection.tsx`) |
| `clients` | `name`, `ticker`, `category`, `featured_project`, `highlight_metric`, `icon_key`, `accent_palette`, `marquee_row` (`hero_strip`, `row_1`, `row_2`), `logo_media`, `sort_order`, `_status` | `PILLAR_CLIENTS`, `FEATURED_CLIENTS`, `BRAND_PARTNERS_ROW1/2` |
| `industries` | `slug`, `number`, `title`, `headline`, `description` (Lexical AST), `specs[]`, `metrics[]`, `sort_order`, `_status` | `INDUSTRIES` (`IndustryFootprintSection.tsx`) |
| `testimonials` | `quote`, `author_name`, `role`, `company`, `rating` (1–5), `avatar` (media relation), `verified_enterprise`, `published_on_page` (for honest JSON-LD gating), `sort_order`, `_status` | `TESTIMONIALS` (`mockData.ts`) |
| `faqs` | `question`, `answer` (Lexical AST + plain-text extraction for `FAQPage` JSON-LD), `category`, `show_on_pages[]`, `sort_order`, `_status` | `FAQ_DATA` (`mockData.ts`) |
| `technologies` | `name`, `category` (`language` \| `framework` \| `tool`), `sort_order` | `TECHNOLOGY_SPECTRUM` (`mockData.ts`) |
| `statistics` | `key`, `label`, `numeric_value`, `decimals`, `prefix`, `suffix`, `badge_label`, `sublabel`, `placement` (`hero_strip` \| `guarantees`), `verification_note`, `sort_order` | `HeroEditorialLight.tsx` telemetry + `TestimonialsAndProof.tsx` guarantees |
| `redirects` | `source_path` (unique), `destination_path`, `status_code` (`301` \| `302` \| `307` \| `308`), `is_active`, `notes` | Dynamic server redirect middleware |

---

## 3. Editorial Publishing Collections (Blogs, Videos, Authors, Resources)

| Collection | Key Schema Fields | Public Route |
| :--- | :--- | :--- |
| `authors` | `name`, `slug`, `role`, `credentials`, `bio` (Lexical), `avatar` (media), `social_links[]` (`linkedin`, `github`, `x`), `expertise_topics[]` | `/authors/:slug` |
| `categories` | `name`, `slug`, `description`, `parent_category` (optional self-relation), `seo` | `/categories/:slug` |
| `tags` | `name`, `slug` | Filterable across `/blog`, `/videos`, `/insights`, `/resources` |
| `blog_posts` | `title`, `slug`, `excerpt`, `content` (**Lexical Structured JSON** — headings, paragraphs, code blocks, callouts, images, FAQ sub-blocks), `featured_image` (with mandatory `alt_text`), `author` (relation -> `authors`), `category` (relation -> `categories`), `tags` (relation -> `tags`), `related_services`, `published_at`, `updated_at`, `reading_time_minutes` (computed server-side before save), `seo` (`seo_title`, `seo_description`, `canonical_url`, `og_image`, `noindex`), `_status` (`draft`/`published`) | `/blog`, `/blog/:slug`, `/insights` |
| `videos` | `title`, `slug`, `description`, `provider` (`bunny_stream` \| `youtube` \| `vimeo` \| `self_hosted_mp4`), `video_url`, `embed_id`, `thumbnail` (media + alt), `duration_iso8601` (e.g. `PT12M30S`), `duration_display`, `author` (relation), `transcript` (structured text/paragraphs for SEO & AEO), `captions_vtt` (media VTT subtitle file), `categories`, `tags`, `published_at`, `seo`, `_status` | `/videos`, `/videos/:slug`, `/insights` |
| `resources` | `title`, `slug`, `resource_type` (`whitepaper` \| `architecture_blueprint` \| `checklist`), `summary`, `content` (Lexical), `download_asset` (media/PDF), `cover_image`, `author`, `categories`, `tags`, `published_at`, `seo`, `_status` | `/resources`, `/resources/:slug`, `/insights` |

---

## 4. Predefined Dynamic Page-Builder Block Union (No Raw HTML/JS)

React components stay strictly in source code (`src/components/blocks/*`). Editors compose `pages.sections` exclusively from this typed schema union:
1. `hero_editorial` (eyebrow, title, accent words, subtitle, CTAs, assurances, stat group ref, client strip toggle)
2. `living_tech_overview` (headline, rich copy paragraphs, value badges, optional pillars relation)
3. `practice_portfolios_grid` (heading, selected `services` + featured solution cards)
4. `engineering_synergy` (eyebrow, title, copy, SDLC stages table, diagram media)
5. `clients_marquee_cta` (eyebrow, title, subtitle, client groups, closing CTA)
6. `why_choose_us_marquee` (eyebrow, title, copy, CTA, `value_propositions[]`)
7. `testimonials_and_guarantees` (heading, `testimonials` relation, `statistics[guarantees]`)
8. `cta_banner_quick_capture` (badge, title, accent span, description, SLA pills, form placeholder)
9. `contact_consultation_block` (eyebrow, SLA badges, contact channels ref, globe hubs, form labels/options ref)
10. `delivery_governance_matrix` (hyperscaler pillars, engagement models, compliance badges)
11. `saas_suite_showcase` (`products` showcase selector)
12. `industry_footprint_tabs` (`industries` interactive blueprint selector)
13. `case_studies_spotlight` (`case_studies` showcase)
14. `faq_accordion` (`faqs` filterable block)
15. `insights_feed_preview` (latest N published `blog_posts` / `videos` / `resources`)
