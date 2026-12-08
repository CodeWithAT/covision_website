import { buildLexicalDocument } from './lexical-builder.mjs';

function slugify(input) {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export const TECH_ALIAS_MAP = {
  React: 'React.js',
  Tailwind: 'Tailwind CSS',
  Kafka: 'Apache Kafka',
};

export function normalizeTechName(raw) {
  const clean = String(raw || '').trim();
  return TECH_ALIAS_MAP[clean] || clean;
}

const TECH_CATEGORY_BY_NAME = {
  // Frontend
  'React.js': 'frontend',
  'Next.js': 'frontend',
  'TanStack Query': 'frontend',
  TanStack: 'frontend',
  'Vue.js': 'frontend',
  'Angular.js': 'frontend',
  Flutter: 'frontend',
  'React Native': 'frontend',
  SwiftUI: 'frontend',
  'Android SDK': 'frontend',
  Ionic: 'frontend',
  Capacitor: 'frontend',
  'Tailwind CSS': 'frontend',
  'Framer Motion': 'frontend',
  'Covision Lattice': 'frontend',
  monolith: 'frontend',
  'Design Tokens': 'frontend',
  'Figma Tokens': 'frontend',
  WebAssembly: 'frontend',
  HTML5: 'frontend',
  CSS3: 'frontend',
  TypeScript: 'frontend',
  JavaScript: 'frontend',
  Figma: 'frontend',
  'Adobe XD': 'frontend',
  Unity: 'frontend',
  Blender: 'frontend',
  'Adobe After Effects': 'frontend',
  // Cloud & Infra
  AWS: 'cloud',
  'Microsoft Azure': 'cloud',
  'Google Cloud': 'cloud',
  Kubernetes: 'cloud',
  Docker: 'cloud',
  Terraform: 'cloud',
  'AWS IoT': 'cloud',
  Cloudflare: 'cloud',
  'Cloudflare Edge': 'cloud',
  'Global Anycast Edge': 'cloud',
  'Anycast CDN': 'cloud',
  'HTTP/3': 'cloud',
  'AWS CLI': 'cloud',
  'Google Cloud Console': 'cloud',
  'Azure CLI': 'cloud',
  // AI & Data
  Python: 'ai_data',
  R: 'ai_data',
  Julia: 'ai_data',
  Scala: 'ai_data',
  PyTorch: 'ai_data',
  TensorFlow: 'ai_data',
  'Scikit-Learn': 'ai_data',
  Midjourney: 'ai_data',
  'Jupyter Notebook': 'ai_data',
  'Google Colab': 'ai_data',
  'Google Data Studio': 'ai_data',
  'Google Analytics': 'ai_data',
  Tableau: 'ai_data',
  'Qlik Sense': 'ai_data',
  Mixpanel: 'ai_data',
  LangChain: 'ai_data',
  'Vector DB': 'ai_data',
  vLLM: 'ai_data',
  Qdrant: 'ai_data',
  // Database
  SQL: 'database',
  PostgreSQL: 'database',
  MongoDB: 'database',
  Cassandra: 'database',
  Redis: 'database',
  ClickHouse: 'database',
  // Backend & Integration
  'Node.js': 'backend',
  FastAPI: 'backend',
  GraphQL: 'backend',
  'Apache Kafka': 'backend',
  // DevOps & Security / Tooling
  Bash: 'devops',
  'GitHub Actions': 'devops',
  'CI/CD Pipelines': 'devops',
  Xcode: 'devops',
  'Android Studio': 'devops',
  Postman: 'devops',
};

export function buildTaxonomyAndGlobals(extracted) {
  const categories = [
    {
      externalId: 'cat-enterprise-engineering',
      name: 'Enterprise Engineering',
      slug: 'enterprise-engineering',
      description: 'Core software engineering, mobile platforms, ERP/HRMS systems, and enterprise architecture.',
    },
    {
      externalId: 'cat-ai-automation',
      name: 'AI & Automation',
      slug: 'ai-automation',
      description: 'Generative AI media pipelines, autonomous multi-agent systems, IDP/OCR, and enterprise RAG.',
    },
    {
      externalId: 'cat-cloud-infrastructure',
      name: 'Cloud & Infrastructure',
      slug: 'cloud-infrastructure',
      description: 'Multi-cloud clusters, Kubernetes GitOps, zero-downtime migration, and global Anycast edge routing.',
    },
    {
      externalId: 'cat-saas-platforms',
      name: 'SaaS Platforms',
      slug: 'saas-platforms',
      description: 'Multi-tenant software products, CoVision Lattice Studio design systems, and BI telemetry hubs.',
    },
    {
      externalId: 'cat-corporate-governance',
      name: 'Corporate & Governance',
      slug: 'corporate-governance',
      description: 'Company vision, engagement models, engineering methodology, and compliance documentation.',
    },
  ];

  const tags = [
    { externalId: 'tag-react', name: 'React', slug: 'react' },
    { externalId: 'tag-typescript', name: 'TypeScript', slug: 'typescript' },
    { externalId: 'tag-tanstack', name: 'TanStack Start', slug: 'tanstack-start' },
    { externalId: 'tag-nodejs', name: 'Node.js', slug: 'nodejs' },
    { externalId: 'tag-cloud-native', name: 'Cloud Native', slug: 'cloud-native' },
    { externalId: 'tag-generative-ai', name: 'Generative AI', slug: 'generative-ai' },
    { externalId: 'tag-agentic-workflows', name: 'Agentic Workflows', slug: 'agentic-workflows' },
    { externalId: 'tag-data-bi', name: 'Data & BI', slug: 'data-bi' },
    { externalId: 'tag-ux-design-systems', name: 'UX Design Systems', slug: 'ux-design-systems' },
    { externalId: 'tag-enterprise-security', name: 'Enterprise Security', slug: 'enterprise-security' },
  ];

  const authors = [
    {
      externalId: 'author-covision-editorial',
      fullName: 'CoVision Editorial Team',
      slug: 'covision-editorial-team',
      roleTitle: 'Enterprise Architecture & Editorial Desk',
      bio: buildLexicalDocument([
        {
          type: 'paragraph',
          text: 'Provisional organizational editorial identity representing CoVision Infotech architecture, cloud engineering, and AI practice communications. Individual named staff profiles require owner confirmation before publication.',
        },
      ]),
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'No real individual author profiles exist in source codebase; retained as provisional editorial team attribution.',
    },
  ];

  const spectrum = extracted.mockData.TECHNOLOGY_SPECTRUM || { languages: [], frameworks: [], tools: [] };
  const techMap = new Map();
  const addTech = (name, sourceGroup) => {
    const cleanName = normalizeTechName(name);
    if (!cleanName || techMap.has(cleanName.toLowerCase())) return;
    const baseSlug = cleanName === 'C++' ? 'cpp' : slugify(cleanName);
    techMap.set(cleanName.toLowerCase(), {
      externalId: `tech-${baseSlug}`,
      name: cleanName,
      slug: baseSlug,
      category: TECH_CATEGORY_BY_NAME[cleanName] || 'backend',
      summary: `${cleanName} — extracted from ${sourceGroup}.`,
    });
  };

  for (const t of spectrum.languages || []) addTech(t, 'TECHNOLOGY_SPECTRUM.languages');
  for (const t of spectrum.frameworks || []) addTech(t, 'TECHNOLOGY_SPECTRUM.frameworks');
  for (const t of spectrum.tools || []) addTech(t, 'TECHNOLOGY_SPECTRUM.tools');

  for (const svc of extracted.mockData.IT_SERVICES_DATA || []) {
    for (const t of svc.techStack || []) addTech(t, `IT_SERVICES_DATA.${svc.id}`);
  }
  for (const prod of extracted.saasProducts?.SAAS_PRODUCTS || []) {
    for (const t of prod.techStack || []) addTech(t, `SAAS_PRODUCTS.${prod.id}`);
  }
  for (const cs of extracted.mockData.CASE_STUDIES || []) {
    for (const t of cs.technologies || []) addTech(t, `CASE_STUDIES.${cs.id}`);
  }
  const technologies = [...techMap.values()];

  // Canonical deduplicated Clients & Vertical Placeholders across Hero, mockData, PillarClients, CaseStudies, Testimonials
  const clients = [
    {
      externalId: 'client-puma',
      name: 'Puma',
      slug: 'puma',
      entityKind: 'enterprise_brand',
      sector: 'Global Sportswear & Omnichannel Retail',
      scale: '140+ Global Retail Stores',
      impact: 'Omnichannel headless retail storefronts and mobile commerce engagement claims pending client permission.',
      sortOrder: 1,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged duplicate aliases ("PUMA", "Puma", "Puma Global", "Puma Retail Suite", "Puma Global Retail"). Case study metrics & brand usage permission unconfirmed.',
      _status: 'draft',
    },
    {
      externalId: 'client-novapay-global',
      name: 'NovaPay Global',
      slug: 'novapay-global',
      entityKind: 'enterprise_brand',
      sector: 'FinTech & Core Banking',
      scale: 'Low-Latency Distributed Rails',
      impact: 'Payment routing modernization claims pending owner verification.',
      sortOrder: 2,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged "NOVAPAY", "NovaPay Global", "NovaPay Global Banking". Requires verification of client existence & metrics.',
      _status: 'draft',
    },
    {
      externalId: 'client-fila',
      name: 'Fila',
      slug: 'fila',
      entityKind: 'enterprise_brand',
      sector: 'Sportswear & Global Retail',
      scale: 'Global Multi-Region Brand',
      impact: 'Mobile & omnichannel retail architecture engineering reference pending confirmation.',
      sortOrder: 3,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged "FILA", "Fila", "Fila Footwear". Permission to display logo/name requires confirmation.',
      _status: 'draft',
    },
    {
      externalId: 'client-silver-maharaja',
      name: 'Silver Maharaja',
      slug: 'silver-maharaja',
      entityKind: 'enterprise_brand',
      sector: 'Travel, Tourism & Leisure',
      scale: 'Omnichannel Commerce',
      impact: 'Digital reservation & luxury hospitality experience engineering pending confirmation.',
      sortOrder: 4,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged "SILVER MAHARAJA", "Silver Maharaja". Requires client sign-off.',
      _status: 'draft',
    },
    {
      externalId: 'client-bloomberg',
      name: 'Bloomberg',
      slug: 'bloomberg',
      entityKind: 'enterprise_brand',
      sector: 'Enterprise Financial Data',
      scale: 'Enterprise Media & Data',
      impact: 'Appears in HeroEditorialLight FEATURED_CLIENTS & llms.txt; not listed in PILLAR_CLIENTS.',
      sortOrder: 5,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Appears only in Hero FEATURED_CLIENTS marquee; requires explicit written endorsement before publishing.',
      _status: 'draft',
    },
    {
      externalId: 'client-novartis',
      name: 'Novartis',
      slug: 'novartis',
      entityKind: 'enterprise_brand',
      sector: 'Healthcare & Life Sciences',
      scale: 'Global Life Sciences',
      impact: 'Appears in HeroEditorialLight FEATURED_CLIENTS; not in PILLAR_CLIENTS.',
      sortOrder: 6,
      featuredOnHomepage: true,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Appears only in Hero FEATURED_CLIENTS marquee; requires explicit written endorsement before publishing.',
      _status: 'draft',
    },
    {
      externalId: 'client-mango',
      name: 'Mango',
      slug: 'mango',
      entityKind: 'enterprise_brand',
      sector: 'Fashion & Apparel Retail',
      scale: '18 European Distribution Hubs',
      impact: 'Multi-region edge re-platforming reference pending confirmation.',
      sortOrder: 7,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged "Mango", "Mango Fashion", "Mango Fashion Group". Requires owner confirmation.',
      _status: 'draft',
    },
    {
      externalId: 'client-bertelsmann-group',
      name: 'Bertelsmann Group',
      slug: 'bertelsmann-group',
      entityKind: 'enterprise_brand',
      sector: 'Global Media & Enterprise',
      scale: 'Multi-Country Media Conglomerate',
      impact: 'Digital media platform architecture reference pending confirmation.',
      sortOrder: 8,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires owner sign-off and engagement proof before publishing.',
      _status: 'draft',
    },
    {
      externalId: 'client-estee-lauder-companies',
      name: 'Estée Lauder Companies',
      slug: 'estee-lauder-companies',
      entityKind: 'enterprise_brand',
      sector: 'Luxury Beauty & Cosmetics',
      scale: 'Multi-Brand Global Flagship',
      impact: 'Omnichannel storefront & AR beauty commerce reference pending confirmation.',
      sortOrder: 9,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Merged "Estée Lauder Companies" and "Estée Lauder Cos". Requires owner confirmation.',
      _status: 'draft',
    },
    {
      externalId: 'client-rugs-usa',
      name: 'Rugs USA',
      slug: 'rugs-usa',
      entityKind: 'enterprise_brand',
      sector: 'Home Decor & eCommerce',
      scale: 'High-SKU Digital Commerce',
      impact: 'Search/filter & headless retail scale reference pending confirmation.',
      sortOrder: 10,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires owner confirmation prior to publication.',
      _status: 'draft',
    },
    {
      externalId: 'client-hmd-global',
      name: 'HMD Global',
      slug: 'hmd-global',
      entityKind: 'enterprise_brand',
      sector: 'Telecom & Consumer Electronics',
      scale: 'Global Multi-Region Web Systems',
      impact: 'Localized hardware catalog & edge acceleration reference pending confirmation.',
      sortOrder: 11,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires owner confirmation prior to publication.',
      _status: 'draft',
    },
    {
      externalId: 'client-aura-health-ai',
      name: 'Aura Health AI',
      slug: 'aura-health-ai',
      entityKind: 'enterprise_brand',
      sector: 'HealthTech & Clinical AI',
      scale: 'Private Cloud Clinical Triage',
      impact: 'HIPAA-compliant triage AI case study attribution pending confirmation.',
      sortOrder: 12,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires owner confirmation of real client status.',
      _status: 'draft',
    },
    {
      externalId: 'client-finglobal-technologies',
      name: 'FinGlobal Technologies (London)',
      slug: 'finglobal-technologies',
      entityKind: 'enterprise_brand',
      sector: 'Financial Services',
      scale: 'Enterprise Payments Platform',
      impact: 'Testimonial attribution (Marcus Vance) pending confirmation.',
      sortOrder: 13,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Listed exclusively in mockData.TESTIMONIALS with placeholder author Marcus Vance.',
      _status: 'draft',
    },
    {
      externalId: 'client-synapse-ai-systems',
      name: 'Synapse AI Systems (San Francisco)',
      slug: 'synapse-ai-systems',
      entityKind: 'enterprise_brand',
      sector: 'AI Systems',
      scale: 'Global Edge API Consumer',
      impact: 'Testimonial attribution (Dr. Elena Rostova) pending confirmation.',
      sortOrder: 14,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Listed exclusively in mockData.TESTIMONIALS with placeholder author Dr. Elena Rostova.',
      _status: 'draft',
    },
    {
      externalId: 'client-logicore-global',
      name: 'LogiCore Global (Singapore)',
      slug: 'logicore-global',
      entityKind: 'enterprise_brand',
      sector: 'Supply Chain & Infrastructure',
      scale: 'Regional Enterprise Portal',
      impact: 'Testimonial attribution (Siddharth Mehta) pending confirmation.',
      sortOrder: 15,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Listed exclusively in mockData.TESTIMONIALS with placeholder author Siddharth Mehta.',
      _status: 'draft',
    },
    {
      externalId: 'client-apto-hrms-suite',
      name: 'Apto HRMS Suite',
      slug: 'apto-hrms-suite',
      entityKind: 'product_ecosystem',
      sector: 'HR & Workforce Tech',
      scale: 'Internal/Partner Ecosystem Suite',
      impact: 'Featured in PillarClientsSection row 2 & IT_SERVICES_DATA hrmsSystems.',
      sortOrder: 16,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Product ecosystem card separated from corporate client brands for schema clarity.',
      _status: 'draft',
    },
    // Generic industry vertical entries separated from real client records
    {
      externalId: 'client-vertical-bfsi',
      name: 'Banking and Financial Services (Vertical Showcase)',
      slug: 'vertical-banking-financial-services',
      entityKind: 'industry_vertical_placeholder',
      sector: 'FinTech & Banking Vertical',
      scale: 'Multi-Region Core Banking',
      impact: 'Category card in legacy PILLAR_CLIENTS & BRAND_PARTNERS_ROW2; separated from named company clients.',
      sortOrder: 17,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Reconciled generic category placeholder out of named brand list into industry_vertical_placeholder.',
      _status: 'draft',
    },
    {
      externalId: 'client-vertical-hr',
      name: 'Human Resource Platforms (Vertical Showcase)',
      slug: 'vertical-human-resource',
      entityKind: 'industry_vertical_placeholder',
      sector: 'Workforce Automation Vertical',
      scale: '50K+ Active Employees',
      impact: 'Category card in legacy PILLAR_CLIENTS separated into industry_vertical_placeholder.',
      sortOrder: 18,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Generic industry vertical card in mockData.PILLAR_CLIENTS.',
      _status: 'draft',
    },
    {
      externalId: 'client-vertical-ecommerce',
      name: 'E-Commerce Industry (Vertical Showcase)',
      slug: 'vertical-ecommerce-industry',
      entityKind: 'industry_vertical_placeholder',
      sector: 'Retail & Digital Commerce Vertical',
      scale: '$250M+ GMV Supported',
      impact: 'Category card in legacy PILLAR_CLIENTS separated into industry_vertical_placeholder.',
      sortOrder: 19,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Generic industry vertical card in mockData.PILLAR_CLIENTS; contains unverified $250M+ GMV claim.',
      _status: 'draft',
    },
    {
      externalId: 'client-vertical-education',
      name: 'Education & Training (Vertical Showcase)',
      slug: 'vertical-education-training',
      entityKind: 'industry_vertical_placeholder',
      sector: 'EdTech & LMS Vertical',
      scale: '100K+ Daily Active Learners',
      impact: 'Category card in legacy PILLAR_CLIENTS separated into industry_vertical_placeholder.',
      sortOrder: 20,
      featuredOnHomepage: false,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Generic industry vertical card in mockData.PILLAR_CLIENTS; contains unverified 100K+ learner count.',
      _status: 'draft',
    },
  ];

  // Unverified Statistics & Guarantee Claims preserved cleanly as Drafts
  const statistics = [
    {
      externalId: 'stat-hero-uptime',
      label: 'Uptime Reliability',
      metricValue: '99.99',
      unitOrSuffix: '%',
      context: 'HeroEditorialLight KPI card 1 ("High-Availability Clusters", LIVE SLA badge). Note TechStackMatrix cites 99.995%.',
      sourceSection: 'HeroEditorialLight',
      sortOrder: 1,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires contractual verification and reconciliation between 99.99% and 99.995%.',
      _status: 'draft',
    },
    {
      externalId: 'stat-hero-velocity',
      label: 'Developer Velocity',
      metricValue: '10',
      unitOrSuffix: 'x',
      context: 'HeroEditorialLight KPI card 2 ("AI-Assisted CI/CD Pipelines").',
      sourceSection: 'HeroEditorialLight',
      sortOrder: 2,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Unverified marketing multiplier claim pending empirical benchmark.',
      _status: 'draft',
    },
    {
      externalId: 'stat-hero-zero-debt',
      label: 'Zero-Debt Delivery',
      metricValue: '100',
      unitOrSuffix: '%',
      context: 'HeroEditorialLight KPI card 3 ("SOC-2 & ISO 27001 Standards").',
      sourceSection: 'HeroEditorialLight',
      sortOrder: 3,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'SOC-2 Type II & ISO 27001 claims require formal audit certificate numbers.',
      _status: 'draft',
    },
    {
      externalId: 'stat-proof-ip-transfer',
      label: 'IP Ownership Transfer',
      metricValue: '100',
      unitOrSuffix: '%',
      context: 'TestimonialsAndProof Guarantee: Full copyright and git assignment.',
      sourceSection: 'TestimonialsAndProof',
      sortOrder: 4,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Legal MSA clause confirmation required.',
      _status: 'draft',
    },
    {
      externalId: 'stat-proof-p1-sla',
      label: 'P1 Incident SLA',
      metricValue: '15',
      unitOrSuffix: 'Mins',
      context: 'TestimonialsAndProof & Footer Enterprise Terms: 24/7 dedicated escalation on-call.',
      sourceSection: 'TestimonialsAndProof',
      sortOrder: 5,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Managed SRE contractual SLA requires sign-off.',
      _status: 'draft',
    },
    {
      externalId: 'stat-proof-certifications',
      label: 'Certified Security Protocols',
      metricValue: 'SOC 2 & ISO',
      unitOrSuffix: 'Aligned',
      context: 'TestimonialsAndProof & TechStackMatrix compliance badges (SOC-2 Type II, ISO 27001, HIPAA, GDPR, PCI-DSS).',
      sourceSection: 'TestimonialsAndProof',
      sortOrder: 6,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Formal audit certification status needs owner verification.',
      _status: 'draft',
    },
    {
      externalId: 'stat-proof-open-cloud',
      label: 'Vendor Lock-In Guarantee',
      metricValue: '0',
      unitOrSuffix: 'Lock-In',
      context: 'Open Cloud Native (Docker, Kubernetes & Standard OpenTofu)',
      sourceSection: 'TestimonialsAndProof',
      sortOrder: 7,
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Architectural portability statement aligned with open-source stack strategy.',
      _status: 'published',
    },
    // Case Study Results (9)
    {
      externalId: 'stat-cs-novapay-latency',
      label: 'P99 Latency (down from 1.4s)',
      metricValue: '78',
      unitOrSuffix: 'ms',
      context: 'NovaPay Global Case Study outcome metric.',
      sourceSection: 'CASE_STUDIES.novapay-global',
      sortOrder: 8,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Case study performance metric unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-novapay-uptime',
      label: 'Yearly Platform Availability',
      metricValue: '99.999',
      unitOrSuffix: '%',
      context: 'NovaPay Global Case Study availability claim.',
      sourceSection: 'CASE_STUDIES.novapay-global',
      sortOrder: 9,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Case study availability metric unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-novapay-savings',
      label: 'Cloud Infrastructure Savings',
      metricValue: '$4.2M',
      unitOrSuffix: 'USD',
      context: 'NovaPay Global Case Study financial savings claim.',
      sourceSection: 'CASE_STUDIES.novapay-global',
      sortOrder: 10,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Unverified financial claim.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-puma-conversion',
      label: 'Mobile Conversion Increase',
      metricValue: '38',
      unitOrSuffix: '%',
      context: 'Puma Retail Suite Case Study conversion metric.',
      sourceSection: 'CASE_STUDIES.puma-omnichannel',
      sortOrder: 11,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Case study commercial metric unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-puma-lag',
      label: 'Inventory Lag Across Stores',
      metricValue: '0',
      unitOrSuffix: 's',
      context: 'Puma Retail Suite Case Study POS synchronization metric.',
      sourceSection: 'CASE_STUDIES.puma-omnichannel',
      sortOrder: 12,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Case study operational metric unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-puma-rating',
      label: 'App Store Customer Rating',
      metricValue: '4.9/5',
      unitOrSuffix: 'Rating',
      context: 'Puma Retail Suite Case Study app rating claim.',
      sourceSection: 'CASE_STUDIES.puma-omnichannel',
      sortOrder: 13,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'App Store rating claim unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-aura-timecut',
      label: 'Physician Admin Time Cut',
      metricValue: '68',
      unitOrSuffix: '%',
      context: 'Aura Health AI Case Study productivity metric.',
      sourceSection: 'CASE_STUDIES.aura-health-ai',
      sortOrder: 14,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Healthcare outcome metric unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-aura-accuracy',
      label: 'Diagnostic Extraction Accuracy',
      metricValue: '99.4',
      unitOrSuffix: '%',
      context: 'Aura Health AI Case Study extraction accuracy.',
      sourceSection: 'CASE_STUDIES.aura-health-ai',
      sortOrder: 15,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Healthcare AI accuracy benchmark unverified.',
      _status: 'draft',
    },
    {
      externalId: 'stat-cs-aura-hipaa',
      label: 'HIPAA & SOC 2 Compliance',
      metricValue: '100',
      unitOrSuffix: '%',
      context: 'Aura Health AI Case Study compliance claim.',
      sourceSection: 'CASE_STUDIES.aura-health-ai',
      sortOrder: 16,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Requires formal HIPAA BAA & SOC 2 attestation confirmation.',
      _status: 'draft',
    },
    // Internal Source Discrepancy Metrics Captured for Audit Reconciliation
    {
      externalId: 'stat-sla-conflict-response',
      label: 'Enquiry Response SLA (< 2h vs 4h Conflict)',
      metricValue: '< 2h / 4h',
      unitOrSuffix: 'CONFLICT',
      context: 'ContactSection claims "Response < 2h" while GetInTouchBanner claims "Guaranteed 4-Hour Response".',
      sourceSection: 'ContactSection vs GetInTouchBanner',
      sortOrder: 17,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Unreconciled internal source conflict between 2-hour and 4-hour enquiry SLA.',
      _status: 'draft',
    },
    {
      externalId: 'stat-warranty-conflict-days',
      label: 'Post-Launch Warranty (60d vs 90d Conflict)',
      metricValue: '60d / 90d',
      unitOrSuffix: 'CONFLICT',
      context: 'Footer Terms & FAQ claim "60-Day Hypercare Warranty" while TechStackMatrix claims "90-day warranty & hypercare".',
      sourceSection: 'Footer/FAQ vs TechStackMatrix',
      sortOrder: 18,
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Unreconciled internal source conflict between 60-day and 90-day post-launch warranty.',
      _status: 'draft',
    },
  ];

  // FAQs (5 from mockData.FAQ_DATA + 4 from index.html JSON-LD FAQPage)
  const faqCategoryMap = {
    'Security & NDA': 'security',
    Architecture: 'services',
    Engagement: 'general',
    Pricing: 'pricing',
  };
  const faqData = extracted.mockData.FAQ_DATA || [];
  const faqs = faqData.map((item, idx) => {
    const id = `faq-mock-${idx + 1}`;
    const isDescriptive = idx === 1 || idx === 3;
    const isObsolete = idx === 2;
    return {
      externalId: id,
      question: item.question,
      answer: buildLexicalDocument([{ type: 'paragraph', text: item.answer }], id),
      category: faqCategoryMap[item.category] || 'general',
      sourceGroup: 'mockData.FAQ_DATA',
      sortOrder: idx + 1,
      verificationStatus: isObsolete ? 'OBSOLETE' : isDescriptive ? 'VERIFIED' : 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: isObsolete
        ? 'References 360° eCommerce Suite whose standalone navigation route was replaced in App.tsx.'
        : isDescriptive
          ? 'Descriptive architectural / migration methodology question.'
          : 'Contains legal IP/MNDA, SLA response time (15-min P1), or 60-day warranty commitment pending owner confirmation.',
      _status: isDescriptive ? 'published' : 'draft',
    };
  });

  const htmlFaqEntity =
    extracted.indexHtml?.jsonLd?.[0]?.['@graph']?.find((n) => n['@type'] === 'FAQPage')?.mainEntity || [];
  htmlFaqEntity.forEach((item, idx) => {
    const id = `faq-html-${idx + 1}`;
    const q = item.name;
    const a = item.acceptedAnswer?.text || '';
    const isDescriptive = idx === 0 || idx === 1;
    faqs.push({
      externalId: id,
      question: q,
      answer: buildLexicalDocument([{ type: 'paragraph', text: a }], id),
      category: idx === 2 ? 'security' : idx === 3 ? 'services' : 'general',
      sourceGroup: 'index.html.FAQPage',
      sortOrder: 5 + idx + 1,
      verificationStatus: isDescriptive ? 'VERIFIED' : 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes:
        idx === 3
          ? 'Contains unverified 99.99% uptime SLA and source typo ("automated failover motherboards"). Quarantined as draft.'
          : idx === 2
            ? 'Claims unverified SOC-2 Type II, ISO/IEC 27001, and HIPAA certifications. Quarantined as draft.'
            : 'Descriptive overview from index.html structured schema.',
      _status: isDescriptive ? 'published' : 'draft',
    });
  });

  // Globals (excluding Homepage which references Services/Products)
  const websiteSettings = {
    siteName: 'CoVision Infotech',
    siteTagline: 'Living Technology: Architecture & Digital Systems',
    brandLogoMediaPath: '/images/hero/architectural_light_backdrop_2k.webp',
    maintenanceMode: false,
    analytics: {
      enabled: false,
      provider: 'none',
      measurementId: '',
    },
  };

  const navigation = {
    primaryItems: [
      {
        label: 'Services',
        href: '/services',
        children: [
          { label: '01. Software Engineering', href: '/services/software-engineering', summary: 'Custom Software, HRMS & ERP Solutions' },
          {
            label: '02. Application Development',
            href: '/services/app-development',
            summary: 'Native, Cross-Platform, Hybrid & PWAs',
          },
          { label: '03. Data Analytics', href: '/services/data-analytics', summary: 'Predictive Intelligence & 9 Performance Dimensions' },
          { label: '04. Cloud and Infrastructure', href: '/services/cloud-infrastructure', summary: 'Hyperscalers, Migration & Media DAM Cloud' },
          { label: '05. AI/ML Integration', href: '/services/ai-ml-integration', summary: 'Autonomous Agents, Computer Vision & RAG' },
          { label: '06. UX/UI Design', href: '/services/ux-ui-design', summary: 'Cognitive Science & CoVision Lattice / Monolith' },
        ],
      },
      { label: 'SaaS Platforms', href: '/saas', children: [] },
      { label: 'AI & Automation', href: '/ai', children: [] },
      { label: 'About', href: '/about', children: [] },
    ],
    headerCtaLabel: 'Get Started',
    headerCtaHref: '/contact',
  };

  const footer = {
    brandStatement:
      'An enterprise engineering consultancy architecting resilient living systems, intelligent commerce workflows, and autonomous AI infrastructure.',
    columns: [
      {
        heading: 'Services',
        links: [
          { label: 'Software Engineering', href: '/services/software-engineering' },
          { label: 'App Development', href: '/services/app-development' },
          { label: 'Cloud & Infrastructure', href: '/services/cloud-infrastructure' },
          { label: 'AI & Automation Practice', href: '/ai' },
          { label: 'Data Analytics & BI', href: '/services/data-analytics' },
          { label: 'UX/UI & CoVision Lattice™', href: '/services/ux-ui-design' },
          { label: 'Global Edge Network', href: '/services/cloud-infrastructure' },
        ],
      },
      {
        heading: 'Ecosystem',
        links: [
          { label: 'AI & Automation', href: '/ai' },
          { label: 'SaaS Platforms', href: '/saas' },
          { label: 'Living Technology', href: '/living-tech' },
          { label: 'Client Work & Case Studies', href: '/clients' },
          { label: 'Why Choose Us', href: '/about' },
          { label: 'Executive Team & Values', href: '/about' },
        ],
      },
      {
        heading: 'Navigation',
        links: [
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: 'SaaS Suite', href: '/saas' },
          { label: 'About Us', href: '/about' },
          { label: 'Contact & Consultation', href: '/contact' },
        ],
      },
    ],
    legalLinks: [
      { label: 'Privacy & Data Security', href: '/legal/privacy-policy' },
      { label: 'Enterprise Terms', href: '/legal/terms-and-sla' },
    ],
    lastLegalReviewLabel: 'Last reviewed: October 2026',
    sisterBrand: {
      label: 'Explore Sister Domain: CogniMedia (OBSOLETE UNVERIFIED)',
      tagline: 'CogniVision Group Unified Ecosystem — temporary Vercel preview domain quarantined pending official domain confirmation.',
      url: 'https://cogni-media-web.vercel.app/',
      verificationStatus: 'OBSOLETE',
    },
    copyrightNotice: '© 2026 COVISION INFOTECH PRIVATE LIMITED. All rights reserved.',
  };

  const companyInformation = {
    legalEntityName: 'CoVision Infotech Private Limited',
    primaryContactEmail: 'contact@covisioninfotech.com',
    secondaryEmails: [
      {
        label: 'Solutions Desk (from index.html fallback)',
        email: 'solutions@covisioninfotech.com',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
    ],
    phones: [
      {
        label: 'North America & Global On-Call',
        phoneNumber: '+1 (415) 890-4820',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
    ],
    offices: [
      {
        city: 'Palo Alto',
        country: 'United States',
        streetAddress: 'Unverified regional lab label from ContactSection; physical street address missing.',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
      {
        city: 'London',
        country: 'United Kingdom',
        streetAddress: 'Unverified regional desk label from ContactSection; physical street address missing.',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
      {
        city: 'Singapore',
        country: 'Singapore',
        streetAddress: 'Unverified regional desk label from ContactSection; physical street address missing.',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
    ],
    regionalHubs: [
      {
        name: '4 Global Tech Hubs',
        markets: 'Americas, Europe, India, Asia-Pacific',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
    ],
    slaCommitments: [
      {
        label: 'Enquiry Response Time',
        value: '2 hours vs 4 hours (unresolved conflict)',
        conflictNote: 'ContactSection specifies "Response < 2h"; GetInTouchBanner specifies "Guaranteed 4-Hour Response".',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
      {
        label: 'Post-Launch Warranty Duration',
        value: '60 days vs 90 days (unresolved conflict)',
        conflictNote: 'Footer Terms & FAQ_DATA specify 60-Day Hypercare; TechStackMatrix specifies 90-day warranty.',
        verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      },
    ],
    socialProfiles: [
      {
        platform: 'LinkedIn (Generic Placeholder)',
        url: 'https://linkedin.com',
        verificationStatus: 'OBSOLETE',
      },
      {
        platform: 'Instagram (Generic Placeholder)',
        url: 'https://instagram.com',
        verificationStatus: 'OBSOLETE',
      },
    ],
  };

  const globalSeoSettings = {
    titleTemplate: '%s | CoVision Infotech',
    defaultMetaDescription:
      extracted.indexHtml?.metaDescription ||
      'Enterprise custom software, proprietary SaaS platforms, autonomous AI automation, and multi-cloud engineering.',
    defaultOgImageMediaPath: '/images/banners/services_banner_4k.jpg',
    canonicalBaseUrl: 'https://covisioninfotech.com',
    robotsPolicy: 'User-agent: *\nAllow: /',
  };

  return {
    categories,
    tags,
    authors,
    technologies,
    clients,
    statistics,
    faqs,
    globals: {
      'website-settings': websiteSettings,
      navigation,
      footer,
      'company-information': companyInformation,
      'global-seo-settings': globalSeoSettings,
    },
  };
}
