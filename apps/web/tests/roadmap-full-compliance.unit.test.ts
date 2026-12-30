import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  filterPublicTechnologies,
  getProductMaturity,
  sanitizePublicClaimText,
} from '../src/lib/credibility-governance'
import {
  DELIVERY_STAGE_ORDER,
  getServicePageStandard,
  SERVICE_PAGE_PARTS,
} from '../src/lib/service-page-standard'
import { rateWebVitalMetric } from '../src/lib/analytics'
import { buildCanonicalUrl, buildHeadMeta } from '../src/lib/seo'
import { isExcludedRecentPath, MAX_RECENT_ITEMS } from '../src/lib/recently-viewed'
import { CALL_TIME_SLOTS, getUpcomingBusinessDays } from '../src/lib/booking-slots'
import { normalizeLeadIntent } from '../src/components/contact/EnterpriseLeadForm'
import { sanitizeLinkUrl, serializeJsonLdSafe } from '../src/lib/security'
import { resolveCanonicalLegalSlug } from '../src/lib/legal-policies'
import { TelemetryEventSchema } from '../src/routes/api/telemetry'
import { FaqSchema } from '@covision/shared'

const CANONICAL_SERVICE_SLUGS = [
  'software-engineering',
  'app-development',
  'data-analytics',
  'cloud-infrastructure',
  'ai-ml-integration',
  'ux-ui-design',
] as const

const WEB_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(WEB_ROOT, '..', '..')

function readWebFile(relPath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relPath), 'utf8')
}

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8')
}

describe('Roadmap Sections 4–20 & External Standards Full Sentence-Level Verification', () => {
  it('Section 4: enforces Claim Register tracking and softens unverified claims', () => {
    const claimRegister = readRepoFile('docs/claim-register.md')
    expect(claimRegister).toContain('CLM-001')
    expect(claimRegister).toContain('SOFTENED_PENDING_EVIDENCE')
    expect(claimRegister).toContain('ANONYMISED_PENDING_APPROVAL')

    const softened = sanitizePublicClaimText(
      'Guaranteeing 99.99% uptime across 120+ global PoPs with SOC 2 Type II and $240M+ Annual GMV for Puma.',
    )
    expect(softened).not.toMatch(/99\.99%|120\+.*PoPs|SOC 2 Type II|\$240M\+|\bPuma\b/i)
  })

  it('Sections 5 & 17: enforces minimal executive homepage positioning, calm delivery pillars, and focused primary CTAs', () => {
    const hero = readWebFile('src/components/home/HeroEditorialLight.tsx')
    expect(hero).toContain('Technology that moves')
    expect(hero).toContain('your business forward.')
    expect(hero).toContain('Explore Our Capabilities')
    expect(hero).toContain('href="/services"')

    const services = readWebFile('src/components/home/PracticePortfoliosSection.tsx')
    expect(services).toContain('Engineering services built for measurable growth.')

    const saas = readWebFile('src/components/shared/SaaSProductShowcaseSection.tsx')
    expect(saas).toContain('Ready-to-deploy software products.')

    const delivery = readWebFile('src/components/home/LivingTechnologySection.tsx')
    expect(delivery).toContain('Discovery & Design')
    expect(delivery).toContain('Senior Engineering')
    expect(delivery).toContain('Security & Ownership')
    expect(delivery).toContain('Ongoing Support')
  })

  it('Section 6 & NN/g: enforces topic-rooted sticky nav, search trigger, breadcrumbs and footer disclosure', () => {
    const navbar = readWebFile('src/components/layout/CoVisionNavbar.tsx')
    expect(navbar).toContain('GlobalSearchModal')
    expect(navbar).toContain('Case Studies')
    expect(navbar).toContain('Insights Hub')
    expect(navbar).toContain('Security & Trust')

    const mobileBar = readWebFile('src/components/layout/MobileQuickContactBar.tsx')
    expect(mobileBar).toContain('min-h-[44px]')

    const footer = readWebFile('src/components/layout/CoVisionFooter.tsx')
    expect(footer).toContain('Product Comparison')
    expect(footer).toContain('Ownership & Governance')
  })

  it('Section 7 & WCAG 2.2: enforces single sans-serif family, scroll-padding-top, focus-visible & reduced motion', () => {
    const appCss = readWebFile('src/styles/app.css')
    expect(appCss).toContain("--font-inter-tight: 'Inter Tight'")
    expect(appCss).toContain('scroll-padding-top: 5.5rem;')
    expect(appCss).toContain('outline: 2px solid #0052cb;')
    expect(appCss).toContain('@media (prefers-reduced-motion: reduce)')

    const root = readWebFile('src/routes/__root.tsx')
    expect(root).toContain("rel: 'preload'")
    expect(root).toContain('<MotionConfig reducedMotion="user">')
    expect(root).toContain('href="#main-content"')
  })

  it('Section 8 & NN/g: distinguishes product maturity labels, managed scope and comparison matrix', () => {
    expect(getProductMaturity('multi-tenant-crm').status).toBe('Available')
    expect(getProductMaturity('enterprise-hrms-ats').status).toBe('Available')
    expect(getProductMaturity('wealthfound').status).toBe('Available')
    expect(getProductMaturity('wealthfound').readinessNote).toMatch(/PostgreSQL|Redis|Hono/i)

    const saasIndex = readWebFile('src/routes/saas.index.tsx')
    expect(saasIndex).toContain('SaaSProductComparisonMatrix')
  })

  it('Section 9: validates recently-viewed caps, sensitive-path exclusions and progressive scheduler slots', () => {
    expect(MAX_RECENT_ITEMS).toBe(5)
    for (const sensitive of ['/contact', '/admin', '/api/leads', '/preview/articles/test', '/login', '/checkout']) {
      expect(isExcludedRecentPath(sensitive)).toBe(true)
    }
    expect(isExcludedRecentPath('/saas/multi-tenant-crm')).toBe(false)

    const days = getUpcomingBusinessDays(5)
    expect(days).toHaveLength(5)
    expect(CALL_TIME_SLOTS.length).toBeGreaterThanOrEqual(4)
  })

  it('Section 10: verifies 8-part service template across all 6 canonical services and strips legacy monolith tag', () => {
    expect(SERVICE_PAGE_PARTS).toHaveLength(8)
    expect(DELIVERY_STAGE_ORDER).toEqual([
      'Discovery',
      'Design',
      'Build',
      'Quality assurance',
      'Deployment',
      'Support',
    ])
    expect(CANONICAL_SERVICE_SLUGS).toHaveLength(6)
    for (const slug of CANONICAL_SERVICE_SLUGS) {
      const std = getServicePageStandard(slug)
      expect(std.useCases.length).toBeGreaterThanOrEqual(3)
      expect(std.outcomes.length).toBeGreaterThanOrEqual(4)
    }
    expect(
      filterPublicTechnologies([
        { slug: 'react', name: 'React' },
        { slug: 'monolith', name: 'monolith' },
      ]).map((t) => t.slug),
    ).toEqual(['react'])
  })

  it('Sections 11, 12 & 19 (OWASP + WCAG 2.2 + Web.dev Vitals): validates security, privacy, Vitals & telemetry', () => {
    expect(fs.existsSync(path.join(WEB_ROOT, 'public/.well-known/security.txt'))).toBe(true)
    expect(fs.existsSync(path.join(WEB_ROOT, '.env.example'))).toBe(true)
    expect(fs.existsSync(path.join(WEB_ROOT, 'scripts/db-recovery-drill.mjs'))).toBe(true)
    expect(fs.existsSync(path.join(REPO_ROOT, '.github/workflows/ci.yml'))).toBe(true)
    expect(fs.existsSync(path.join(REPO_ROOT, '.github/workflows/uptime-monitor.yml'))).toBe(true)

    for (const alias of ['privacy', 'cookies', 'terms-and-sla', 'accessibility']) {
      expect(resolveCanonicalLegalSlug(alias)).not.toBeNull()
    }

    const root = readWebFile('src/routes/__root.tsx')
    expect(root).not.toContain('covisioninfotech@zohomail.in')
    expect(root).toContain('contact@covisioninfotech.com')
    expect(root).toContain('VITE_GSC_VERIFICATION')

    // WCAG 2.2 SC 3.3.8: never disable paste on forms
    const srcDir = path.join(WEB_ROOT, 'src')
    const walkTsx = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name)
        return e.isDirectory() ? walkTsx(full) : full.endsWith('.tsx') ? [full] : []
      })
    for (const file of walkTsx(srcDir)) {
      expect(fs.readFileSync(file, 'utf8')).not.toContain('onPaste=')
    }

    // Core Web Vitals thresholds from https://web.dev/articles/vitals
    expect(rateWebVitalMetric('LCP', 2500)).toBe('good')
    expect(rateWebVitalMetric('LCP', 2501)).toBe('needs-improvement')
    expect(rateWebVitalMetric('INP', 200)).toBe('good')
    expect(rateWebVitalMetric('INP', 201)).toBe('needs-improvement')
    expect(rateWebVitalMetric('CLS', 0.1)).toBe('good')
    expect(rateWebVitalMetric('CLS', 0.11)).toBe('needs-improvement')

    // OWASP safe serialization & SSRF/redirect defense
    expect(serializeJsonLdSafe({ html: '</script><script>alert(1)</script>' })).not.toContain('</script>')
    expect(sanitizeLinkUrl('//phishing.example')).toBeNull()
    expect(TelemetryEventSchema.safeParse({ event: 'client_error', props: { email: 'x@y.z' } }).success).toBe(false)
  })

  it('Section 13 & Google SEO Starter Guide: verifies 5 insights pillars resolve only canonical service slugs & robots/sitemap config', () => {
    const insights = readWebFile('src/routes/insights.tsx')
    for (const pillar of [
      'AI & Automation',
      'Custom Software',
      'Cloud & Engineering',
      'Products & Releases',
      'Customer Outcomes',
    ]) {
      expect(insights).toContain(pillar)
    }

    const serviceHrefs = [...insights.matchAll(/['"](\/services\/[a-z0-9-]+)['"]/g)].map((m) =>
      m[1].replace('/services/', ''),
    )
    expect(serviceHrefs.length).toBeGreaterThanOrEqual(3)
    for (const slug of serviceHrefs) {
      expect(CANONICAL_SERVICE_SLUGS).toContain(slug)
    }

    const robots = readWebFile('src/routes/robots[.]txt.ts')
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Sitemap: ')

    const seo = buildHeadMeta({
      title: 'Enterprise Cloud',
      description: 'Cloud engineering guide',
      pathname: '/services/cloud-infrastructure',
      publicMediaBaseUrl: '/',
    })
    expect(buildCanonicalUrl('/contact', 'https://covisioninfotech.com')).toBe(
      'https://covisioninfotech.com/contact',
    )
    expect(seo.meta.some((m) => m.name === 'description' && m.content === 'Cloud engineering guide')).toBe(true)
  })

  it('Section 14: validates all 5 lead form intent routes and server spam honeypot protection', () => {
    for (const intent of ['project', 'demo', 'technical', 'partner', 'support'] as const) {
      expect(normalizeLeadIntent(intent)).toBe(intent)
    }
    const leadsApi = readWebFile('src/routes/api/leads.ts')
    expect(leadsApi).toContain('websiteUrl')
    expect(leadsApi).toContain('SPAM_DETECTED')
    expect(leadsApi).toContain('shouldSendVisitorAutoReply')

    const leadForm = readWebFile('src/components/contact/EnterpriseLeadForm.tsx')
    expect(leadForm).toContain("computedBudgetSlot = formattedCallSlot || 'Flexible calendar slot'")
    expect(leadForm).toContain('placeholder={activeConfig.messagePlaceholder}')
  })

  it('Section 12/18 WCAG heading order: empty states and related-work sections never jump from h1 to h3', () => {
    const states = readWebFile('src/components/ui/CmsStates.tsx')
    expect(states).toMatch(/<h2 className="font-bricolage text-xl md:text-2xl font-bold text-ink">\{title\}<\/h2>/)
    expect(states).not.toContain('<h3')

    const eyebrow = readWebFile('src/components/ui/SectionEyebrow.tsx')
    expect(eyebrow).toContain("as?: 'div' | 'h2'")

    const caseStudy = readWebFile('src/routes/case-studies.$slug.tsx')
    expect(caseStudy).toContain('<SectionEyebrow as="h2" number="04"')
  })

  it('Section 12/18: .env.example documents the exact SMTP variable names the mailer reads', () => {
    const envExample = readWebFile('.env.example')
    const mailer = readWebFile('src/server/notifications/mailer.ts')
    for (const name of ['SMTP_USER', 'SMTP_PASS', 'LEADS_NOTIFICATION_EMAIL', 'APP_HASH_PEPPER']) {
      expect(envExample, `${name} must be documented`).toMatch(new RegExp(`^${name}=`, 'm'))
    }
    // Stale names that the code never reads must not come back.
    for (const stale of ['ZOHO_MAIL_APP_PASSWORD', 'ZOHO_MAIL_USER', 'ADMIN_INBOX_EMAIL', 'IP_HASH_SALT']) {
      expect(envExample).not.toMatch(new RegExp(`^${stale}=`, 'm'))
    }
    expect(mailer).toContain('env.SMTP_USER')
    expect(mailer).toContain('env.SMTP_PASS')
    expect(mailer).toContain('env.LEADS_NOTIFICATION_EMAIL')
  })

  it('Sections 5, 7, 9, 12, 13 & 16: validates Partners page, 59/59 WebP CMS assets, evergreen blog/resources, 44px mobile targets, and recurring CI', () => {
    const routing = readRepoFile('packages/shared/src/routing.ts')
    expect(routing).toContain("'/partners'")

    const partners = readWebFile('src/routes/partners.tsx')
    expect(partners).toContain('id="partner-proposition"')
    expect(partners).toContain('id="integration-model"')
    expect(partners).toContain('id="co-selling"')
    expect(partners).toContain('/contact?intent=partner')

    const navbar = readWebFile('src/components/layout/CoVisionNavbar.tsx')
    expect(navbar).toContain("href: '/partners'")
    expect(navbar).not.toMatch(/id="mobile-navigation-drawer"[\s\S]*min-h-\[40px\]/)

    const servicesIdx = readWebFile('src/routes/services.index.tsx')
    expect(servicesIdx).toContain('Indicative Time-to-Value')

    const saasSlug = readWebFile('src/routes/saas.$slug.tsx')
    expect(saasSlug).toContain('/resources/multi-tenant-saas-integration-and-deployment-whitepaper')
    expect(saasSlug).toContain('ContinueExploringStrip')

    for (const cleanRoute of [
      'src/routes/insights.tsx',
      'src/routes/blog.index.tsx',
      'src/routes/resources.index.tsx',
      'src/routes/videos.index.tsx',
      'src/routes/partners.tsx',
      'src/routes/saas.index.tsx',
    ]) {
      expect(readWebFile(cleanRoute)).not.toContain('ContinueExploringStrip')
    }

    const exploringStrip = readWebFile('src/components/shared/ContinueExploringStrip.tsx')
    expect(exploringStrip).toContain("'recently_viewed_opened'")
    expect(exploringStrip).toContain("'recently_viewed_clicked'")

    const snapshot = JSON.parse(readWebFile('src/server/cms/cms-snapshot.json')) as {
      collections: {
        media: Array<{ url?: string; mimeType?: string }>
        'blog-posts': unknown[]
        resources: Array<{ resourceType?: string }>
      }
      globals: { homepage: { sections: Array<{ heading?: string; sectionId?: string; body?: unknown }> } }
    }

    expect(snapshot.collections['blog-posts'].length).toBeGreaterThanOrEqual(5)
    expect(snapshot.collections.resources.length).toBeGreaterThanOrEqual(4)
    expect(new Set(snapshot.collections.resources.map((r) => r.resourceType))).toEqual(
      new Set(['guide', 'checklist', 'whitepaper', 'datasheet']),
    )

    for (const m of snapshot.collections.media) {
      expect(m.url).toMatch(/\.webp$/)
      expect(m.mimeType).toBe('image/webp')
      if (m.url?.startsWith('/cms-media/')) {
        expect(fs.existsSync(path.join(WEB_ROOT, 'public', m.url.slice(1)))).toBe(true)
      }
    }

    const synergyBlock = snapshot.globals.homepage.sections.find((s) =>
      String(s.heading || '').includes('Synergy'),
    )
    expect(JSON.stringify(synergyBlock)).toContain('Discovery')
    expect(JSON.stringify(synergyBlock)).toContain('Solution Design')

    const whyBlock = snapshot.globals.homepage.sections.find(
      (s) => s.sectionId === 'why-choose-us',
    )
    const whyStr = JSON.stringify(whyBlock)
    expect(whyStr).toContain('Ongoing Support')
    expect(whyStr).not.toMatch(/SOC-2 Type II|120\+ global|multi-terabit DDoS/i)

    const ciYml = readRepoFile('.github/workflows/ci.yml')
    expect(ciYml).toContain('schedule:')
    expect(fs.existsSync(path.join(REPO_ROOT, '.github/dependabot.yml'))).toBe(true)
  })

  it('UI polish guard: restores Recently Viewed card box inside Hero and bans decorative AI cliché icons across all public routes and components', () => {
    const hero = readWebFile('src/components/home/HeroEditorialLight.tsx')
    expect(hero).toContain('Recently Viewed')
    expect(hero).toContain('Clear All')
    expect(hero).toContain('resolveRecentThumbnail')

    const recentWidget = readWebFile('src/components/shared/RecentlyViewedWidget.tsx')
    expect(recentWidget).toContain('Recently Viewed')
    expect(recentWidget).not.toContain('fixed right-4 bottom-4')
    expect(recentWidget).not.toContain('Sparkles')

    const searchModal = readWebFile('src/components/layout/GlobalSearchModal.tsx')
    expect(searchModal).not.toContain('Sparkles')
    expect(searchModal).not.toContain('Layers')

    const bannedDecorativeIcons = new Set([
      'Sparkles',
      'Bot',
      'Brain',
      'Cpu',
      'Rocket',
      'Zap',
      'Lightbulb',
      'Trophy',
      'Award',
      'Gauge',
      'Layers',
      'HeartHandshake',
      'Handshake',
      'Compass',
      'Hammer',
      'PenTool',
      'Plug',
      'LifeBuoy',
      'Milestone',
      'Factory',
      'Film',
      'Truck',
      'ShoppingBag',
      'Building2',
      'Briefcase',
      'Code2',
      'Smartphone',
      'BarChart3',
      'Cloud',
      'CloudCog',
      'Palette',
      'Globe2',
      'Users',
      'UserCheck',
      'Target',
      'Workflow',
      'Database',
      'Eye',
      'GitBranch',
      'KeyRound',
      'Server',
      'Shield',
      'ShieldCheck',
      'Lock',
      'Activity',
      'TrendingUp',
      'Cookie',
      'BookOpen',
      'FileText',
      'HelpCircle',
      'Clock',
      'User',
      'MapPin',
      'History',
      'Quote',
      'CheckCircle2',
      'SlidersHorizontal',
    ])

    const srcDir = path.join(WEB_ROOT, 'src')
    const walkPublicTsx = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (entry.name === 'admin') return []
          return walkPublicTsx(full)
        }
        if (!entry.name.endsWith('.tsx') || entry.name === 'admin.tsx') return []
        return [full]
      })

    const violations: string[] = []
    for (const file of walkPublicTsx(srcDir)) {
      const content = fs.readFileSync(file, 'utf8')
      const matches = content.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g)
      for (const m of matches) {
        const icons = m[1]
          .split(',')
          .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
          .filter(Boolean)
        for (const icon of icons) {
          if (bannedDecorativeIcons.has(icon)) {
            violations.push(`${path.relative(srcDir, file)}: ${icon}`)
          }
        }
      }
    }

    expect(violations).toEqual([])
  })

  it('Deep logic audit regression guard (BUG-02 to BUG-13): verifies email safety, search indexing, dark mode, hydration safety, nav drawer, filters, footer fallback, and health endpoint', () => {
    // BUG-02 & BUG-07: dynamic defaultService option + client-deferred timezone/date hydration safety
    const leadForm = readWebFile('src/components/contact/EnterpriseLeadForm.tsx')
    expect(leadForm).toContain('const customDefault = defaultService.trim()')
    expect(leadForm).toContain("const [visitorTz, setVisitorTz] = useState('UTC')")
    expect(leadForm).toContain('setUpcomingDays(getUpcomingBusinessDays(5))')

    // BUG-03 & BUG-09: zero internal Zoho/local emails exposed in public APIs + newsletter GET 405 & honeypot
    const leadsApi = readWebFile('src/routes/api/leads.ts')
    const newsletterApi = readWebFile('src/routes/api/newsletter.ts')
    const leadsService = readWebFile('src/server/leads/service.ts')
    expect(leadsApi).not.toContain('covisioninfotech@zohomail.in')
    expect(newsletterApi).not.toContain('covisioninfotech@zohomail.in')
    expect(leadsService).not.toContain('sales@covisioninfotech.local')
    expect(leadsService).toContain('resolveLeadNotificationRouting')
    expect(newsletterApi).toContain('METHOD_NOT_ALLOWED')
    expect(newsletterApi).toContain('SPAM_DETECTED')

    // BUG-05: Careers page root dark mode surface
    const careers = readWebFile('src/routes/careers.tsx')
    expect(careers).toContain('bg-white dark:bg-[#0B132B] text-[#0A1628] dark:text-slate-100')

    // BUG-06: /partners indexed in global search
    const searchApi = readWebFile('src/routes/api/search.ts')
    expect(searchApi).toContain("href: '/partners'")

    // BUG-08: Mobile navigation drawer includes Home, closes on link tap, and rises above cookie banner (z-[80])
    const navbar = readWebFile('src/components/layout/CoVisionNavbar.tsx')
    expect(navbar).toMatch(/id="mobile-navigation-drawer"[\s\S]*href="\/"[\s\S]*Home/)
    expect(navbar).toContain('onClick={() => setMobileOpenPath(null)}')
    expect(navbar).toContain("mobileOpen ? 'z-[80]' : 'z-50'")

    // BUG-10 & BUG-11: Resources filter resets page & shows filter-empty reset; Case Studies sequential numbering + consistent labels
    const resourcesIdx = readWebFile('src/routes/resources.index.tsx')
    expect(resourcesIdx).toContain('Show All Resources')
    expect(resourcesIdx).toContain("useNavigate({ from: '/resources/' })")

    const caseStudiesIdx = readWebFile('src/routes/case-studies.index.tsx')
    expect(caseStudiesIdx).toContain('anonymizePendingCaseStudy(cs).industryLabel')
    expect(caseStudiesIdx).toContain('sectionNumber={capabilitiesSectionNumber}')
    expect(caseStudiesIdx).toContain('sectionNumber={contactSectionNumber}')

    // BUG-12: Footer always renders a valid contact email fallback
    const footer = readWebFile('src/components/layout/CoVisionFooter.tsx')
    expect(footer).toContain("companyInfo?.primaryContactEmail?.trim() || 'contact@covisioninfotech.com'")

    // BUG-13: Health endpoint handles static snapshot + DB hybrid without failing on localhost CMS
    const healthApi = readWebFile('src/routes/api/health.ts')
    expect(healthApi).toContain("mode: 'static-snapshot-with-db'")
  })

  it('Roadmap completion pass: verifies 10 deduplicated FAQs, /saas/$slug inline Recently Viewed & docs pack, full 5-intent form fields, governance currencies & escalation, SaaS terms, and clean snapshot', () => {
    // Inline Recently Viewed + technical documentation scope on product detail pages
    const saasSlug = readWebFile('src/routes/saas.$slug.tsx')
    expect(saasSlug).toContain('ContinueExploringStrip')
    expect(saasSlug).toContain('dossier.documentationScope')

    // All 5 structured intent fields in EnterpriseLeadForm (timeline, budget, partner geography, support product & issue category)
    const leadForm = readWebFile('src/components/contact/EnterpriseLeadForm.tsx')
    expect(leadForm).toContain('id="lead-timeline"')
    expect(leadForm).toContain('id="lead-budget"')
    expect(leadForm).toContain('id="lead-partnerGeography"')
    expect(leadForm).toContain('id="lead-supportProduct"')
    expect(leadForm).toContain('id="lead-supportCategory"')

    // International currency readiness + 3-tier support escalation ladder + SaaS terms summary
    const gov = readWebFile('src/components/about/AboutGovernanceSection.tsx')
    expect(gov).toContain('USD, EUR, GBP')
    expect(gov).toContain('Support Model &amp; Escalation Path')
    expect(gov).toContain('Tier 1 · Delivery Desk')
    expect(gov).toContain('Tier 3 · Practice Leadership')

    const legal = readWebFile('src/lib/legal-policies.ts')
    expect(legal).toContain("id: 'saas-product-terms'")

    // Expanded 10 deduplicated FAQs & clean raw cms-snapshot.json
    const snapshot = JSON.parse(readWebFile('src/server/cms/cms-snapshot.json')) as {
      collections: {
        faqs: Array<{ question: string }>
        technologies: Array<{ slug: string }>
      }
    }
    expect(snapshot.collections.faqs.length).toBeGreaterThanOrEqual(10)
    expect(snapshot.collections.faqs.every((f) => FaqSchema.safeParse(f).success)).toBe(true)
    const faqQuestions = snapshot.collections.faqs.map((f) => f.question.toLowerCase())
    expect(new Set(faqQuestions).size).toBe(faqQuestions.length)
    expect(snapshot.collections.technologies.some((t) => t.slug === 'monolith')).toBe(false)

    // .gitignore explicitly ignores .env.staging
    const gitignore = readRepoFile('.gitignore')
    expect(gitignore).toContain('.env.staging')

    // Dynamic FAQ category filter pills + per-product-owner demo routing rules
    const aboutPage = readWebFile('src/routes/about.tsx')
    expect(aboutPage).toContain('SaaS Products')
    expect(aboutPage).toContain('Commercial &amp; Process'.replace('&amp;', '&'))
    expect(aboutPage).toContain('Show All Questions')

    const leadsApi = readWebFile('src/routes/api/leads.ts')
    expect(leadsApi).toContain('resolveLeadNotificationRouting')

    // TechStackMatrixSection opposing dual-row logo-only marquee guard (no category filter clutter)
    const techMatrix = readWebFile('src/components/shared/TechStackMatrixSection.tsx')
    expect(techMatrix).toContain("data-marquee-direction={reverse ? 'ltr' : 'rtl'}")
    expect(techMatrix).toContain('requestAnimationFrame')
    expect(techMatrix).toContain('TECH_BRAND_LOGOS')
    expect(techMatrix).not.toContain('All Technologies')
    const logoCatalog = readWebFile('src/lib/tech-brand-logos.ts')
    for (const coreSlug of ['react-js', 'next-js', 'typescript', 'node-js', 'python', 'postgresql', 'docker', 'kubernetes', 'aws']) {
      expect(logoCatalog).toContain(`"${coreSlug}"`)
    }

    // Sec 9.2 (R387/R388): Unobtrusive Support Assistant widget with explicit automated-vs-human disclosure
    const rootRoute = readWebFile('src/routes/__root.tsx')
    expect(rootRoute).toContain('<SupportAssistantWidget />')
    const supportWidget = readWebFile('src/components/shared/SupportAssistantWidget.tsx')
    expect(supportWidget).toContain('Automated Guide · Not a Human Agent')
    expect(supportWidget).toContain('[Support] Automated Assistant Human Handoff')
    expect(supportWidget).toContain('aria-modal="true"')
    expect(supportWidget).toContain("pathname === '/contact'")
  })
})
