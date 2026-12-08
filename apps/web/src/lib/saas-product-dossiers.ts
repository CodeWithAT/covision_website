export interface ProductIntegrationItem {
  name: string
  category: string
  mode: 'Native' | 'Custom Service'
  notes: string
}

export interface ProductOnboardingStep {
  step: string
  title: string
  duration: string
  detail: string
}

export interface ProductFaqItem {
  question: string
  answer: string
}

export interface ProductReleaseNote {
  version: string
  stage: string
  dateLabel: string
  summary: string
  highlights: string[]
}

export interface SaasProductDossier {
  slug: string
  intendedUsers: string
  problemSolved: string
  howItWorks: string
  deploymentOptions: string[]
  demoWalkthrough: string
  supportRouteNote: string
  keyComparisonPoints: string[]
  integrations: ProductIntegrationItem[]
  onboardingSteps: ProductOnboardingStep[]
  faqs: ProductFaqItem[]
  releaseNotes: ProductReleaseNote[]
}

const DOSSIERS: Record<string, SaasProductDossier> = {
  cocommerce: {
    slug: 'cocommerce',
    intendedUsers:
      'Mid-market & enterprise retail merchants, omnichannel brand teams, and commerce engineering leaders managing multi-warehouse catalogues.',
    problemSolved:
      'Replaces slow monolithic storefronts and brittle ERP sync scripts that stall during seasonal peaks or multi-region launches.',
    howItWorks:
      'Separates storefront presentation from catalogue, pricing, inventory, and order orchestration APIs so teams launch tailored web/mobile checkouts while syncing stock reliably with ERP and warehouse tools.',
    deploymentOptions: [
      'Dedicated Single-Tenant Cloud VPC (AWS / Azure / GCP)',
      'Headless Storefront + Existing ERP Hybrid',
      'Client-Owned Codebase & Full IP Transfer Option',
    ],
    demoWalkthrough:
      'Guided sandbox walkthrough covering multi-region catalogue filtering, real-time stock reservation, checkout flow, and order-management routing.',
    supportRouteNote:
      'Dedicated commerce implementation engineer during onboarding, plus scheduled release support windows.',
    keyComparisonPoints: [
      'Headless storefront SDK (React / Next.js / mobile)',
      'Multi-warehouse order & inventory orchestration',
      'Traffic surge protection & checkout reliability patterns',
    ],
    integrations: [
      {
        name: 'Stripe & Adyen Payment APIs',
        category: 'Payments & Checkout',
        mode: 'Native',
        notes: 'Supported via standard tokenized checkout webhooks and refund reconciliation hooks.',
      },
      {
        name: 'Shopify Plus & Headless Storefront SDK',
        category: 'Storefront & Catalogue',
        mode: 'Native',
        notes: 'Ready-to-connect GraphQL/REST storefront adapters for React, Next.js, and mobile apps.',
      },
      {
        name: 'REST / GraphQL Webhooks & Event Bus',
        category: 'Developer APIs',
        mode: 'Native',
        notes: 'Signed HMAC webhooks for order lifecycle, pricing changes, and customer events.',
      },
      {
        name: 'SAP S/4HANA, NetSuite & Microsoft Dynamics',
        category: 'ERP & Finance',
        mode: 'Custom Service',
        notes: 'Tailored field mapping, batch/real-time sync rules, and reconciliation built around your ERP schema.',
      },
      {
        name: 'Warehouse Management (WMS) & Regional Couriers',
        category: 'Fulfillment & Logistics',
        mode: 'Custom Service',
        notes: 'Configured per regional carrier labels, split-shipment logic, and inventory cutoffs.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Catalogue & Checkout Discovery',
        duration: 'Week 1–2',
        detail: 'Audit SKUs, regional currencies, tax rules, payment gateways, and existing ERP/WMS contracts.',
      },
      {
        step: '02',
        title: 'Sandbox Storefront & ERP Connector Setup',
        duration: 'Week 3–5',
        detail: 'Provision an isolated staging tenant, connect sample catalogue feeds, and validate order sync workflows.',
      },
      {
        step: '03',
        title: 'Load Testing & Checkout QA',
        duration: 'Week 6–7',
        detail: 'Run automated checkout regression tests, accessibility checks, and peak-concurrency simulations.',
      },
      {
        step: '04',
        title: 'Staged Launch & Operations Handover',
        duration: 'Week 8+',
        detail: 'Roll out progressively by region or storefront channel with observability dashboards and team runbooks.',
      },
    ],
    faqs: [
      {
        question: 'Can we adopt CoCommerce without replacing our existing ERP immediately?',
        answer:
          'Yes. CoCommerce is designed to sit cleanly between your customer-facing storefront and existing ERP or OMS, letting you modernise checkout and catalogue speed first without risky big-bang migrations.',
      },
      {
        question: 'What does "Early Access" mean for CoCommerce today?',
        answer:
          'CoCommerce is available today through guided enterprise onboarding where our engineering team configures your dedicated environment, storefront connectors, and ERP sync rules alongside your stakeholders.',
      },
      {
        question: 'Who owns the custom storefront code and customer data?',
        answer:
          'Your organisation retains full ownership of customer data, order records, and custom storefront extensions deployed inside your isolated cloud account.',
      },
    ],
    releaseNotes: [
      {
        version: 'Early Access Scope',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Guided enterprise onboarding build with modular checkout APIs and multi-warehouse routing.',
        highlights: [
          'Composable cart, promotions, and split-fulfillment order state machine',
          'Signed webhook delivery queue with automatic retries and dead-letter inspection',
          'Headless TypeScript SDK for React and mobile storefronts',
        ],
      },
      {
        version: 'General Availability Path',
        stage: 'Upcoming',
        dateLabel: 'Planned direction (subject to change)',
        summary: 'Self-service merchant admin templates and expanded pre-built regional tax/shipping adapters.',
        highlights: [
          'Role-based merchandising console for promotions and localized pricing',
          'Expanded connector library for regional shipping and tax engines',
        ],
      },
    ],
  },

  'cogniflow-ai': {
    slug: 'cogniflow-ai',
    intendedUsers:
      'Operations leaders, CIO/CTO teams, customer support managers, and internal automation squads looking for safe, auditable AI workflows.',
    problemSolved:
      'Eliminates repetitive manual triage, document extraction, and disconnected chatbots by embedding permission-aware AI steps inside real business workflows with human approval gates.',
    howItWorks:
      'Connects to approved internal knowledge sources and business APIs, runs structured agent workflows with explicit confidence thresholds, routes sensitive actions to human reviewers, and logs every prompt, retrieval, and decision for auditability.',
    deploymentOptions: [
      'Private Cloud / Dedicated VPC (Designed to Avoid External Model Training)',
      'Model-Flexible LLM Routing (Commercial or Self-Hosted Models)',
      'Scoped Pilot Environment Before Enterprise Rollout',
    ],
    demoWalkthrough:
      'Live guided workflow showing document intake, permission-checked knowledge retrieval, human-in-the-loop approval screen, and an audit log.',
    supportRouteNote:
      'AI engineering pod handles guardrail tuning, evaluation datasets, and prompt-security reviews during onboarding.',
    keyComparisonPoints: [
      'Human-in-the-loop approval checkpoints & escalation rules',
      'Private retrieval grounded strictly in role-authorized data',
      'Full prompt, source-citation & tool-call audit trails',
    ],
    integrations: [
      {
        name: 'OpenAI, Anthropic, Gemini & Private Open-Weight Models',
        category: 'Model Providers',
        mode: 'Native',
        notes: 'Model-agnostic routing layer so workloads are never locked to one vendor.',
      },
      {
        name: 'PostgreSQL / pgvector & Private Document Stores',
        category: 'Knowledge Retrieval',
        mode: 'Native',
        notes: 'Chunking, metadata filtering, and citation tracking over PDFs, DOCX, and structured tables.',
      },
      {
        name: 'REST Webhooks, Slack & Email Notifications',
        category: 'Human Approval & Alerts',
        mode: 'Native',
        notes: 'Routes review cards and escalations to operations owners before write actions execute.',
      },
      {
        name: 'Salesforce, Zendesk, Jira & ServiceNow',
        category: 'CRM & Ticketing',
        mode: 'Custom Service',
        notes: 'Configured with least-privilege API tokens and custom ticket/field governance rules.',
      },
      {
        name: 'SAP, Internal ERPs & Legacy Databases',
        category: 'Enterprise Back-Office',
        mode: 'Custom Service',
        notes: 'Scoped read/write bridges with sandbox validation and strict action allowlists.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Use-Case Selection & Risk Boundary Review',
        duration: 'Week 1',
        detail: 'Select 1–2 high-value workflows, define data sensitivity rules, and set clear human approval thresholds.',
      },
      {
        step: '02',
        title: 'Private Knowledge Indexing & Guardrail Setup',
        duration: 'Week 2–3',
        detail: 'Connect approved documents and read-only systems inside an isolated tenant with role-based access.',
      },
      {
        step: '03',
        title: 'Golden-Set Evaluation & Shadow Run',
        duration: 'Week 4–5',
        detail: 'Test outputs alongside your team on historical cases to measure accuracy, citation quality, and exception handling.',
      },
      {
        step: '04',
        title: 'Supervised Production Rollout',
        duration: 'Week 6+',
        detail: 'Launch with human sign-off gates, continuous quality telemetry, and scheduled guardrail reviews.',
      },
    ],
    faqs: [
      {
        question: 'Does CogniFlow AI train external public models on our company data?',
        answer:
          'The platform is designed so that customer documents, prompts, and outputs stay inside your designated environment and are not used to train external foundation models. Exact data-handling terms are confirmed in your agreement.',
      },
      {
        question: 'How do you prevent autonomous agents from taking unintended actions?',
        answer:
          'Every workflow defines explicit tool allowlists, confidence thresholds, and mandatory human approval steps for high-impact actions such as financial updates or customer-facing commitments.',
      },
      {
        question: 'Can we start with a narrow pilot before committing to a broad deployment?',
        answer:
          'Yes. Most teams start with a focused 4–6 week Early Access pilot targeting a single operational bottleneck such as ticket triage, contract review, or internal knowledge assistance.',
      },
    ],
    releaseNotes: [
      {
        version: 'Early Access Scope',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Supervised workflow orchestration with role-checked RAG citations and human approval queues.',
        highlights: [
          'Human-in-the-loop review inbox with side-by-side source citations',
          'Multi-provider LLM routing with fallback and cost controls',
          'Structured JSON audit log export for security and compliance teams',
        ],
      },
      {
        version: 'Evaluation & Governance Tooling',
        stage: 'Upcoming',
        dateLabel: 'Planned direction (subject to change)',
        summary: 'Visual workflow builder and automated regression scoring across prompt and model updates.',
        highlights: [
          'Scheduled regression test suites before switching model versions',
          'Expanded pre-built connectors for enterprise ITSM and CRM tools',
        ],
      },
    ],
  },

  'coedge-fabric': {
    slug: 'coedge-fabric',
    intendedUsers:
      'CTOs, platform engineering teams, and high-traffic media or retail operators seeking faster global page loads and resilient cloud edge caching.',
    problemSolved:
      'Resolves slow regional asset delivery, high origin bandwidth costs, and misconfigured caching rules across international web and mobile properties.',
    howItWorks:
      'Explicitly delivered as a Managed Edge Architecture & CDN Engineering Offering (not a standalone proprietary ISP network): we design, codify, and operate edge caching, image/media optimization, WAF protection, and observability on top of AWS CloudFront, Cloudflare, Azure Front Door, or Google Cloud CDN in your own cloud account.',
    deploymentOptions: [
      'Managed Infrastructure-as-Code inside Client AWS / Cloudflare / Azure / GCP Account',
      'Origin Shielding + Media Optimization Pipeline',
      'Architecture Advisory & Hands-On Migration Pilot',
    ],
    demoWalkthrough:
      'Architecture review walking through multi-region cache policy blueprints, automated WebP/AVIF media pipelines, WAF rules, and real-time latency telemetry.',
    supportRouteNote:
      'Operated by CoVision cloud infrastructure engineers with transparent IaC templates (Terraform/OpenTofu) your team can inspect and own.',
    keyComparisonPoints: [
      'Managed edge architecture over AWS, Cloudflare, Azure, or GCP',
      'Automated WebP/AVIF media optimization & cache invalidation',
      'DDoS/WAF policy hardening & real-time edge observability',
    ],
    integrations: [
      {
        name: 'Cloudflare Workers, CDN & WAF',
        category: 'Edge Provider',
        mode: 'Native',
        notes: 'Codified caching rules, edge routing, and WAF guardrails deployed in your Cloudflare account.',
      },
      {
        name: 'AWS CloudFront, S3 & Lambda@Edge',
        category: 'Edge Provider',
        mode: 'Native',
        notes: 'Terraform-managed distributions, origin access control, and regional cache policies.',
      },
      {
        name: 'OpenTelemetry, Prometheus & CloudWatch',
        category: 'Observability',
        mode: 'Native',
        notes: 'Real-time cache-hit ratio, origin latency, and edge error dashboards.',
      },
      {
        name: 'Custom Origin CMS, Commerce & Media Storage',
        category: 'Origin Integration',
        mode: 'Custom Service',
        notes: 'Surrogate-key cache invalidation hooks tailored to your CMS or commerce publishing pipeline.',
      },
      {
        name: 'Multi-CDN Failover & Compliance Geo-Fencing',
        category: 'Traffic Governance',
        mode: 'Custom Service',
        notes: 'Custom DNS health checks and regional routing policies for regulated jurisdictions.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Traffic, Origin & Core Web Vitals Audit',
        duration: 'Week 1',
        detail: 'Inspect current TTFB, asset payloads, cache-hit gaps, and regional traffic patterns.',
      },
      {
        step: '02',
        title: 'Edge Blueprint & IaC Policy Design',
        duration: 'Week 2',
        detail: 'Author reproducible Terraform/OpenTofu templates for CDN caching, WAF rules, and media transforms.',
      },
      {
        step: '03',
        title: 'Staging Rollout & Cache Invalidation Testing',
        duration: 'Week 3',
        detail: 'Validate dynamic content purge hooks, signed media URLs, and fallback behavior without touching live traffic.',
      },
      {
        step: '04',
        title: 'Progressive DNS Cutover & Monitoring Handover',
        duration: 'Week 4',
        detail: 'Shift production traffic safely with automated alerts, runbooks, and full infrastructure ownership.',
      },
    ],
    faqs: [
      {
        question: 'Is CoEdge Fabric a proprietary physical CDN network owned by CoVision?',
        answer:
          'No—we believe in complete transparency. CoEdge Fabric is a managed edge architecture and engineering offering built on leading global cloud/CDN providers (such as Cloudflare, AWS CloudFront, Azure Front Door, or GCP Cloud CDN) inside your own cloud accounts.',
      },
      {
        question: 'Why is CoEdge Fabric labelled "Pilot"?',
        answer:
          'We currently deliver CoEdge Fabric as a structured pilot and managed architecture engagement tailored to each client’s origin stack, rather than a self-serve public SaaS console.',
      },
      {
        question: 'Do we keep full control of our cloud provider accounts and Terraform code?',
        answer:
          'Yes. All infrastructure-as-code modules, edge scripts, and observability dashboards live in your repositories under your cloud billing and security policies.',
      },
    ],
    releaseNotes: [
      {
        version: 'Managed Pilot Blueprint',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Standardized Terraform/OpenTofu edge modules for Cloudflare and AWS CloudFront with image optimization.',
        highlights: [
          'Reusable origin-shielding and surrogate-key cache purge modules',
          'Automated WebP/AVIF media resizing pipeline templates',
          'Baseline OWASP WAF rule sets and OpenTelemetry edge logging',
        ],
      },
      {
        version: 'Multi-CDN Observability Pack',
        stage: 'Upcoming',
        dateLabel: 'Planned direction (subject to change)',
        summary: 'Unified edge telemetry pack combining CWV field signals with origin cost tracking.',
        highlights: [
          'Cross-provider cache efficiency comparison dashboards',
          'Automated synthetic latency checks for key buyer regions',
        ],
      },
    ],
  },

  'coui-studio': {
    slug: 'coui-studio',
    intendedUsers:
      'Product design leads, frontend architects, and multi-product engineering teams standardising UI consistency and accessibility across web and mobile apps.',
    problemSolved:
      'Eliminates inconsistent interfaces, duplicated CSS/component code, and slow design-to-development handoffs across growing product portfolios.',
    howItWorks:
      'Provides a shared token architecture (colour, typography, spacing, elevation, motion) paired with WCAG 2.2 AA-aligned React & Tailwind components, keyboard-accessible primitives, and Figma-to-code documentation.',
    deploymentOptions: [
      'Private NPM / Monorepo UI Package (Available Today)',
      'Figma Token Kit + React / TypeScript Component Library',
      'Brand-Themed Customization Workshop for Client Teams',
    ],
    demoWalkthrough:
      'Interactive walkthrough of design tokens, accessible form/navigation/modal components, reduced-motion defaults, and dark/light theme adaptation.',
    supportRouteNote:
      'Available today for immediate adoption, with optional design-system customization sprints led by our UX/UI and frontend specialists.',
    keyComparisonPoints: [
      'Available today as React, TypeScript & Tailwind component library',
      'WCAG 2.2 AA keyboard, focus, contrast & reduced-motion defaults',
      'Design-token bridge aligning Figma libraries with production code',
    ],
    integrations: [
      {
        name: 'React 19, TypeScript & Tailwind CSS v4',
        category: 'Frontend Frameworks',
        mode: 'Native',
        notes: 'Tree-shakeable component primitives with strict TypeScript props and CSS token variables.',
      },
      {
        name: 'Figma Variables & Style Dictionary Tokens',
        category: 'Design Tooling',
        mode: 'Native',
        notes: 'Structured JSON token exports keeping typography, spacing, and brand colours synced.',
      },
      {
        name: 'Storybook & Automated Accessibility Checks',
        category: 'Documentation & QA',
        mode: 'Native',
        notes: 'Interactive component specs paired with keyboard and contrast verification checks.',
      },
      {
        name: 'React Native / Cross-Platform Mobile Tokens',
        category: 'Mobile UI',
        mode: 'Custom Service',
        notes: 'Shared design-token mapping adapted for iOS and Android component libraries.',
      },
      {
        name: 'Legacy Angular / Vue Migration Bridges',
        category: 'Enterprise Modernization',
        mode: 'Custom Service',
        notes: 'Incremental styling and token bridges for teams modernising older portals.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'UI Inventory & Brand Token Mapping',
        duration: 'Week 1',
        detail: 'Map your brand colours, typography scale, spacing density, and accessibility contrast targets.',
      },
      {
        step: '02',
        title: 'Component Package Installation & Theming',
        duration: 'Week 2',
        detail: 'Configure the Lattice token stylesheet and install core form, table, modal, and navigation primitives.',
      },
      {
        step: '03',
        title: 'Figma & Engineering Team Enablement',
        duration: 'Week 3',
        detail: 'Pair with designers and frontend developers to establish contribution rules and PR accessibility gates.',
      },
      {
        step: '04',
        title: 'Continuous Governance & Versioning',
        duration: 'Ongoing',
        detail: 'Roll out semantic component updates safely across multiple apps without visual regressions.',
      },
    ],
    faqs: [
      {
        question: 'Why is CoVision Lattice Studio marked "Available" today?',
        answer:
          'Unlike early-access vertical suites, Lattice Studio’s design-token architecture and accessible React/Tailwind component primitives are built from the patterns used across CoVision web builds and are ready for adoption today.',
      },
      {
        question: 'Does adopting Lattice Studio lock our app into CoVision’s visual branding?',
        answer:
          'Not at all. Every colour, font family, corner radius, and spacing token is driven by CSS custom properties so the system adopts your organisation’s brand identity cleanly.',
      },
      {
        question: 'Are accessibility standards built into the components?',
        answer:
          'Yes. Interactive components follow WCAG 2.2 AA conventions including keyboard focus rings, ARIA states, semantic landmarks, contrast ratios, and prefers-reduced-motion support.',
      },
    ],
    releaseNotes: [
      {
        version: 'Available Component Library',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Enterprise light/navy token architecture, accessible navigation/breadcrumbs, and reduced-motion guards.',
        highlights: [
          'WCAG 2.2 AA focus-visible, ARIA breadcrumb, and modal Escape primitives',
          'Global prefers-reduced-motion stylesheet guardrails',
          'Tailwind CSS v4 theme variable architecture with clean semantic layers',
        ],
      },
      {
        version: 'Data Table & Chart Kit',
        stage: 'Upcoming',
        dateLabel: 'Planned direction (subject to change)',
        summary: 'Expanded accessible data tables, filter pills, and executive KPI visualization components.',
        highlights: [
          'Keyboard-navigable sortable data tables with CSV export hooks',
          'Standardized empty, loading, and error state patterns',
        ],
      },
    ],
  },

  'datapulse-bi': {
    slug: 'datapulse-bi',
    intendedUsers:
      'Operations directors, finance & growth leaders, and data engineering teams consolidating scattered spreadsheets and SaaS reports into one governed view.',
    problemSolved:
      'Eliminates conflicting department spreadsheets and delayed weekly exports by unifying operational, product, and revenue signals into role-based executive dashboards.',
    howItWorks:
      'Ingests scheduled or streaming data from your approved warehouses and operational databases, models consistent KPI definitions with role-based permissions, and delivers interactive executive dashboards with clean CSV/XLSX/PDF/API exports.',
    deploymentOptions: [
      'Private Warehouse-Native Deployment (BigQuery / Snowflake / PostgreSQL)',
      'Managed Pilot Workspace with Role-Based Dashboards',
      'Embedded Executive Analytics inside Existing Web Portals',
    ],
    demoWalkthrough:
      'Walkthrough of sample executive KPI dashboards, drill-down cohort views, role-based access filtering, and scheduled report exports.',
    supportRouteNote:
      'Data engineers assist with initial warehouse modelling, metric definitions, and access governance during pilot onboarding.',
    keyComparisonPoints: [
      'Warehouse-native connectors (PostgreSQL, BigQuery, Snowflake)',
      'Role-based executive dashboards & governed KPI definitions',
      'Clean CSV, XLSX, PDF & API data exports with audit logging',
    ],
    integrations: [
      {
        name: 'PostgreSQL, Google BigQuery & Snowflake',
        category: 'Data Warehouses',
        mode: 'Native',
        notes: 'Direct read-only SQL/warehouse connectors with scheduled refresh or incremental sync.',
      },
      {
        name: 'dbt Semantic Models & SQL Views',
        category: 'Data Transformation',
        mode: 'Native',
        notes: 'Consumes version-controlled metric models so finance and ops see identical numbers.',
      },
      {
        name: 'CSV, Excel (XLSX), PDF & REST Export API',
        category: 'Reporting & Export',
        mode: 'Native',
        notes: 'Role-scoped downloads and scheduled executive digests.',
      },
      {
        name: 'Power BI / Looker Hybrid Coexistence',
        category: 'BI Ecosystem',
        mode: 'Custom Service',
        notes: 'Shared warehouse metric layers allowing gradual migration alongside existing BI tools.',
      },
      {
        name: 'Custom ERP, CRM & Proprietary Event Streams',
        category: 'Ingestion Pipelines',
        mode: 'Custom Service',
        notes: 'Tailored ETL/streaming pipelines configured around your operational schemas.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'KPI Dictionary & Source Audit',
        duration: 'Week 1',
        detail: 'Align stakeholders on core metric definitions, data freshness needs, and role visibility rules.',
      },
      {
        step: '02',
        title: 'Read-Only Warehouse Connection & Data Modelling',
        duration: 'Week 2–3',
        detail: 'Connect approved databases/warehouses using least-privilege credentials and build clean metric views.',
      },
      {
        step: '03',
        title: 'Pilot Dashboard Build & Number Reconciliation',
        duration: 'Week 4–5',
        detail: 'Validate dashboard metrics line-by-line against finance and operations ground-truth reports.',
      },
      {
        step: '04',
        title: 'Role Rollout & Scheduled Digest Setup',
        duration: 'Week 6+',
        detail: 'Enable SSO access by department, configure export permissions, and hand over documentation.',
      },
    ],
    faqs: [
      {
        question: 'Does DataPulse BI copy all our raw data into a third-party multi-tenant database?',
        answer:
          'No. DataPulse BI is designed to query your governed PostgreSQL, BigQuery, or Snowflake warehouse directly—or run inside your dedicated cloud VPC—so sensitive business data stays under your control.',
      },
      {
        question: 'What does "Pilot" status mean for DataPulse BI?',
        answer:
          'DataPulse BI is currently deployed through guided pilot engagements where our data engineers connect your warehouse, validate core KPI definitions, and configure role-based dashboards with your team.',
      },
      {
        question: 'Can teams export underlying tables for board decks or finance reviews?',
        answer:
          'Yes. Authorised roles can export filtered tables to CSV or Excel (XLSX), generate summary PDFs, or consume governed metrics via REST API.',
      },
    ],
    releaseNotes: [
      {
        version: 'Pilot Scope',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Warehouse-native connector pack with role-based KPI views and audit-logged exports.',
        highlights: [
          'Read-only connectors for PostgreSQL, BigQuery, and Snowflake',
          'Department-level RBAC scoping and export permission controls',
          'Scheduled refresh pipelines with data-freshness indicators',
        ],
      },
      {
        version: 'Anomaly Alerts & Embedded SDK',
        stage: 'Upcoming',
        dateLabel: 'Planned direction (subject to change)',
        summary: 'Threshold alerts and embeddable React chart modules for customer-facing SaaS portals.',
        highlights: [
          'Configurable metric threshold alerts via Slack and email',
          'Embeddable dashboard widgets with signed tenant tokens',
        ],
      },
    ],
  },
}

const FALLBACK_DOSSIER: SaasProductDossier = {
  slug: 'default',
  intendedUsers: 'Enterprise engineering, product, and operations leaders.',
  problemSolved:
    'Addresses operational bottlenecks with modular, maintainable cloud software tailored to real business workflows.',
  howItWorks:
    'Deployed in an isolated environment with clean API hooks, role-based access, and transparent handover documentation.',
  deploymentOptions: ['Dedicated Cloud VPC (AWS / Azure / GCP)', 'Guided Enterprise Onboarding'],
  demoWalkthrough: 'Live guided walkthrough tailored to your operational workflows and integration requirements.',
  supportRouteNote: 'Direct access to CoVision engineering leads during discovery, onboarding, and post-launch support.',
  keyComparisonPoints: [
    'Modular API-first enterprise architecture',
    'Isolated tenant deployment & private data boundaries',
    'Structured onboarding and documentation',
  ],
  integrations: [
    {
      name: 'REST / GraphQL APIs & Signed Webhooks',
      category: 'Developer Interfaces',
      mode: 'Native',
      notes: 'Standardized API contracts with token authentication and audit trails.',
    },
    {
      name: 'Enterprise ERP, CRM & Identity Systems',
      category: 'Business Systems',
      mode: 'Custom Service',
      notes: 'Scoped and validated during technical discovery.',
    },
  ],
  onboardingSteps: [
    {
      step: '01',
      title: 'Technical Discovery & Fit Assessment',
      duration: 'Week 1',
      detail: 'Confirm workflows, data boundaries, and integration scope with your team.',
    },
    {
      step: '02',
      title: 'Pilot Environment Provisioning',
      duration: 'Week 2–3',
      detail: 'Deploy a sandbox tenant and validate key user journeys.',
    },
    {
      step: '03',
      title: 'Integration & QA Verification',
      duration: 'Week 4–5',
      detail: 'Verify security controls, performance, and team handover documentation.',
    },
    {
      step: '04',
      title: 'Staged Production Launch',
      duration: 'Week 6+',
      detail: 'Roll out cleanly with monitoring and agreed support cadences.',
    },
  ],
  faqs: [
    {
      question: 'How can our team evaluate this platform before committing?',
      answer:
        'Request a guided demo session where our product specialists walk through capabilities, integration fit, and realistic onboarding timelines for your use case.',
    },
  ],
  releaseNotes: [
    {
      version: 'Current Guided Release',
      stage: 'Current',
      dateLabel: 'Available now',
      summary: 'Available for structured enterprise discovery and guided onboarding.',
      highlights: [
        'Isolated single-tenant deployment architecture',
        'Role-based access controls and structured documentation',
      ],
    },
  ],
}

export function getSaasProductDossier(slug: string): SaasProductDossier {
  return DOSSIERS[slug.toLowerCase()] ?? FALLBACK_DOSSIER
}
