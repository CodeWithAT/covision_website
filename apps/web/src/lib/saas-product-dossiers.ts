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
  clientDomain?: string
  intendedUsers: string
  problemSolved: string
  howItWorks: string
  businessImpact?: string
  deploymentOptions: string[]
  demoWalkthrough: string
  supportRouteNote: string
  documentationScope: string[]
  keyComparisonPoints: string[]
  integrations: ProductIntegrationItem[]
  onboardingSteps: ProductOnboardingStep[]
  faqs: ProductFaqItem[]
  releaseNotes: ProductReleaseNote[]
}

const DOSSIERS: Record<string, SaasProductDossier> = {
  'multi-tenant-crm': {
    slug: 'multi-tenant-crm',
    clientDomain: 'Financial & Accounting Firms (Chartered Accountants)',
    intendedUsers:
      'Chartered Accountants, tax & compliance advisory practices, multi-partner accounting firms, and client servicing agencies.',
    problemSolved:
      'Accounting firms and agencies handle thousands of unstructured client messages across WhatsApp and emails, leading to missed deadlines, zero accountability, and slow ticket resolution.',
    howItWorks:
      'We engineered a multi-tenant, Jira-inspired CRM and ticket management platform tailored for Chartered Accountants. It centralizes client communications, turns requests into trackable tasks on a Kanban board, and automates approvals.',
    businessImpact:
      'Eliminated manual follow-ups on WhatsApp, significantly improved team response time, and enabled scalable multi-firm SaaS onboarding.',
    deploymentOptions: [
      'Isolated Multi-Tenant SaaS Onboarding per Firm',
      'Dedicated Private VPC Deployment (PostgreSQL + Redis + Elastic Search)',
      'Custom MCP Automation & ERP Workflow Connector Package',
    ],
    demoWalkthrough:
      'Live walkthrough showing the full-width Kanban ticket workflow, TipTap structured internal notes & replies, instant Elastic Search lookup, MCP approval hooks, and Razorpay subscription checkout.',
    supportRouteNote:
      'Guided firm onboarding covering role-based permissions (RBAC), Elastic Search index setup, OAuth policies, and automated subscription billing.',
    documentationScope: [
      'Multi-tenant PostgreSQL schema isolation & Drizzle ORM migration handbook',
      'OAuth 2.0 & Redis RBAC session architecture reference',
      'Model Context Protocol (MCP) in-app API key & approval webhook specification',
      'Elastic Search indexing runbook & Razorpay billing reconciliation guide',
    ],
    keyComparisonPoints: [
      'Full-width Kanban workflow engine with role-based assignments',
      'Contained scrollable messaging + TipTap rich-text notes & replies',
      'Elastic Search instant ticket lookup, MCP automation & Razorpay billing',
    ],
    integrations: [
      {
        name: 'Elastic Search Global Indexing',
        category: 'Search & Retrieval',
        mode: 'Native',
        notes: 'Indexes tickets, client records, and structured message histories for fast cross-firm queries.',
      },
      {
        name: 'Model Context Protocol (MCP) & In-App API Keys',
        category: 'AI & Workflow Automation',
        mode: 'Native',
        notes: 'Built-in MCP server tooling for in-app key management and automated ticket approval flows.',
      },
      {
        name: 'OAuth Authentication & Redis RBAC Session Cache',
        category: 'Identity & Security',
        mode: 'Native',
        notes: 'Multi-tenant isolation paired with Redis-backed role caching and session deduplication.',
      },
      {
        name: 'Razorpay Subscription Checkout',
        category: 'SaaS Billing',
        mode: 'Native',
        notes: 'Automated subscription plans, tenant billing lifecycle, and webhook reconciliation.',
      },
      {
        name: 'WhatsApp Business & Legacy Email Ingestion',
        category: 'Client Communication',
        mode: 'Custom Service',
        notes: 'Configured per firm to route inbound client requests directly into Kanban intake queues.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Firm Structure & Ticket Workflow Mapping',
        duration: 'Week 1',
        detail: 'Define partner/staff RBAC roles, Kanban ticket stages, approval rules, and tenant hierarchy.',
      },
      {
        step: '02',
        title: 'Tenant Provisioning, OAuth & Razorpay Setup',
        duration: 'Week 2',
        detail: 'Provision isolated PostgreSQL schemas, Redis RBAC caching, OAuth login, and Razorpay subscription plans.',
      },
      {
        step: '03',
        title: 'Elastic Search Indexing & MCP Approval Rules',
        duration: 'Week 3',
        detail: 'Connect historical ticket search indices, TipTap note templates, and MCP API approval triggers.',
      },
      {
        step: '04',
        title: 'Team Rollout & Client Intake Transition',
        duration: 'Week 4+',
        detail: 'Move firm teams off ad-hoc WhatsApp follow-ups onto trackable Kanban workflows.',
      },
    ],
    faqs: [
      {
        question: 'How does the platform keep multiple CA firms isolated?',
        answer:
          'Multi-tenant isolation enforces strict tenant boundaries across PostgreSQL/Drizzle ORM schemas, OAuth tokens, and Redis-backed RBAC session caching with deduplication.',
      },
      {
        question: 'What does MCP integration do inside the CRM?',
        answer:
          'Integrated Model Context Protocol (MCP) support enables secure in-app API key management and automated ticket approval workflows across connected firm tooling.',
      },
      {
        question: 'How fast can staff locate older client tickets or tax discussions?',
        answer:
          'Elastic Search powers instant global search across thousands of tickets, client records, and TipTap message histories in milliseconds.',
      },
    ],
    releaseNotes: [
      {
        version: 'Production Platform Scope',
        stage: 'Current',
        dateLabel: 'Available now',
        summary:
          'Full React, TanStack Router/Query, Hono.js, Drizzle ORM, Elastic Search, TipTap, MCP, and Razorpay SaaS suite.',
        highlights: [
          'Full-width Kanban workflow engine with role-based assignments',
          'TipTap rich-text client reply & internal note workspace',
          'Redis-backed RBAC session deduplication and Razorpay billing',
        ],
      },
      {
        version: 'Extended Client Portal & Audit Exports',
        stage: 'Upcoming',
        dateLabel: 'Planned enhancements (subject to schedule)',
        summary: 'Expanded self-service client document upload tracking and firm-wide compliance export packs.',
        highlights: [
          'Configurable tax-filing deadline reminders tied to Kanban due states',
          'Downloadable partner audit bundles per client ticket lifecycle',
        ],
      },
    ],
  },

  'enterprise-hrms-ats': {
    slug: 'enterprise-hrms-ats',
    clientDomain: 'Corporate Operations & Recruitment Teams',
    intendedUsers:
      'HR leaders, talent acquisition teams, department managers, and growing corporate operations replacing scattered spreadsheets.',
    problemSolved:
      'Growing organizations often rely on disconnected spreadsheets for hiring, employee onboarding, and daily HR operations, resulting in slow recruitment cycles and scattered employee data.',
    howItWorks:
      'We designed and built a unified, scalable HRMS and ATS platform that connects recruitment pipelines directly to employee lifecycle management within a single, high-speed web interface.',
    businessImpact:
      'Centralized HR operations into one platform, reduced hiring coordination overhead, and ensured reliable, automated production deployments.',
    deploymentOptions: [
      'Containerized Docker + CircleCI + Vercel Production Deployment',
      'Decoupled React/Vite Frontend + Hono.js REST API Cluster',
      'Dedicated Organization Instance with Custom RBAC Hierarchies',
    ],
    demoWalkthrough:
      'Walkthrough covering visual ATS hiring stages, candidate-to-employee onboarding conversion, attendance & leave approval hierarchies, and RBAC department controls.',
    supportRouteNote:
      'Includes Docker deployment manifests, CircleCI/Vercel pipeline setup, and HR team onboarding guides.',
    documentationScope: [
      'Hono.js REST API reference & Drizzle ORM relational employee/ATS schema guide',
      'Granular department RBAC permission matrix & leave approval workflow docs',
      'Docker Compose, CircleCI & Vercel staged deployment runbook',
      'CSV/spreadsheet migration templates & payroll export field mapping specs',
    ],
    keyComparisonPoints: [
      'Visual Applicant Tracking System (ATS) hiring & offer pipelines',
      'Digital onboarding checklists, employee directory & RBAC',
      'Leave/attendance approvals + Docker, CircleCI & Vercel CI/CD',
    ],
    integrations: [
      {
        name: 'Decoupled React + Vite & Hono.js REST API',
        category: 'Core Architecture',
        mode: 'Native',
        notes: 'High-speed decoupled web interface backed by type-safe Hono.js + Drizzle ORM endpoints.',
      },
      {
        name: 'PostgreSQL + Drizzle ORM Employee Schema',
        category: 'Data Layer',
        mode: 'Native',
        notes: 'Unified relational data linking candidate ATS pipelines cleanly to employee directories and leave logs.',
      },
      {
        name: 'Docker, CircleCI & Vercel Automated CI/CD',
        category: 'DevOps & Delivery',
        mode: 'Native',
        notes: 'Containerized API workflows and automated build/release pipelines for staged updates.',
      },
      {
        name: 'Payroll Accounting & Biometric Attendance Feeds',
        category: 'External Systems',
        mode: 'Custom Service',
        notes: 'Scoped field mappings to export approved monthly attendance and leave ledgers to payroll tools.',
      },
      {
        name: 'Corporate SSO & Custom Approval Hierarchies',
        category: 'Identity & Governance',
        mode: 'Custom Service',
        notes: 'Tailored department reporting lines and enterprise single sign-on integration.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Department, RBAC & Hiring Stage Setup',
        duration: 'Week 1',
        detail: 'Configure departments, role permissions, ATS interview pipelines, and leave approval policies.',
      },
      {
        step: '02',
        title: 'Spreadsheet Migration & Employee Directory Import',
        duration: 'Week 2',
        detail: 'Consolidate scattered employee profiles and active job openings cleanly into PostgreSQL.',
      },
      {
        step: '03',
        title: 'Docker & CircleCI Pipeline Verification',
        duration: 'Week 3',
        detail: 'Provision isolated production API containers and automated Vercel frontend deployment hooks.',
      },
      {
        step: '04',
        title: 'HR & Recruitment Team Go-Live',
        duration: 'Week 4',
        detail: 'Transition recruiters and managers onto daily attendance, onboarding, and hiring dashboards.',
      },
    ],
    faqs: [
      {
        question: 'How do recruitment (ATS) and HR operations stay connected?',
        answer:
          'When a candidate accepts an offer in the ATS pipeline, their profile transitions directly into digital employee onboarding checklists and the central directory without re-entering data.',
      },
      {
        question: 'How is employee data permissioned across managers and HR?',
        answer:
          'Granular role-based access control (RBAC) restricts sensitive employee records, offer details, and leave approvals strictly by department and role hierarchy.',
      },
      {
        question: 'How are updates deployed safely to production?',
        answer:
          'The backend runs in containerized Docker environments and deploys via automated CircleCI and Vercel CI/CD pipelines for reliable, repeatable releases.',
      },
    ],
    releaseNotes: [
      {
        version: 'Production Platform Scope',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Unified HRMS, visual ATS pipelines, attendance workflows, and automated Docker/CircleCI/Vercel delivery.',
        highlights: [
          'Visual ATS job openings, candidate stage tracking, and offer workflows',
          'Digital onboarding checklists, department directory, and RBAC',
          'Leave request approval hierarchies and daily operational dashboards',
        ],
      },
      {
        version: 'Payroll Export & Performance Review Cycles',
        stage: 'Upcoming',
        dateLabel: 'Planned enhancements (subject to schedule)',
        summary: 'Quarterly appraisal workflows and scheduled payroll summary exports.',
        highlights: [
          'Configurable quarterly manager review templates',
          'One-click monthly attendance summary export for finance teams',
        ],
      },
    ],
  },

  wealthfound: {
    slug: 'wealthfound',
    clientDomain: 'Wealth Management & FinTech',
    intendedUsers:
      'FinTech engineering teams, mutual fund distributors, wealth advisory platforms, and portfolio management operators.',
    problemSolved:
      'Financial and mutual fund platforms require strict data accuracy, fast NAV/market data retrieval, and bulletproof transactional integrity under concurrent user loads.',
    howItWorks:
      'We architected a production-grade FinTech backend engine designed to power mutual fund catalogs, investor portfolios, and secure transaction workflows with minimal latency.',
    businessImpact:
      'Delivered sub-second API response times for portfolio queries and established a rock-solid, scalable foundation for FinTech operations.',
    deploymentOptions: [
      'Containerized Docker Microservices with Horizontal Scaling',
      'Managed PostgreSQL + Redis Cluster inside Client Cloud VPC',
      'API Engine Integration with Existing Distributor Frontend or Mobile App',
    ],
    demoWalkthrough:
      'Backend architecture walkthrough inspecting Hono.js REST API endpoints, Drizzle ORM ACID PostgreSQL ledger schemas, Redis NAV cache invalidation, and Docker deployment parity.',
    supportRouteNote:
      'Delivered with clean TypeScript API contracts, schema migration tooling, Redis cache runbooks, and Docker container configurations.',
    documentationScope: [
      'Type-safe Hono.js REST API contract specification for orders & portfolio queries',
      'PostgreSQL ACID transaction & Drizzle ORM financial ledger modeling guide',
      'Redis NAV & scheme metadata caching / invalidation operations runbook',
      'Containerized Docker deployment & backup/recovery architecture manual',
    ],
    keyComparisonPoints: [
      'High-throughput type-safe Hono.js + TypeScript RESTful APIs',
      'ACID-compliant PostgreSQL financial modeling via Drizzle ORM',
      'Redis NAV & scheme metadata caching + containerized Docker scaling',
    ],
    integrations: [
      {
        name: 'Hono.js & TypeScript REST API Layer',
        category: 'Core Backend',
        mode: 'Native',
        notes: 'Lightweight, type-safe API routes handling portfolio valuation queries and order state transitions.',
      },
      {
        name: 'PostgreSQL + Drizzle ORM Ledger Schemas',
        category: 'Financial Database',
        mode: 'Native',
        notes: 'Strict relational foreign keys and ACID transaction locks protecting order and holding histories.',
      },
      {
        name: 'Redis Mutual Fund & NAV Cache Layer',
        category: 'Performance Caching',
        mode: 'Native',
        notes: 'Caches frequently read mutual fund metadata, schemes, and NAV snapshots to keep DB load low.',
      },
      {
        name: 'RTA, BSE StAR MF & Payment Gateway Feeds',
        category: 'Market Infrastructure',
        mode: 'Custom Service',
        notes: 'Custom adapters connecting order execution webhooks, KYC status checks, and daily NAV sync jobs.',
      },
    ],
    onboardingSteps: [
      {
        step: '01',
        title: 'Scheme Data & Order Flow Schema Review',
        duration: 'Week 1',
        detail: 'Validate mutual fund metadata ingestion, investor account models, and ACID ledger requirements.',
      },
      {
        step: '02',
        title: 'PostgreSQL + Redis Cache Provisioning',
        duration: 'Week 2',
        detail: 'Deploy Drizzle ORM database migrations and tune Redis cache keys for NAV and scheme lookups.',
      },
      {
        step: '03',
        title: 'Concurrency & Transaction Integrity Verification',
        duration: 'Week 3',
        detail: 'Verify idempotent order workflows and sub-second portfolio query responses under concurrent load.',
      },
      {
        step: '04',
        title: 'Docker Production Rollout & Monitoring',
        duration: 'Week 4',
        detail: 'Deploy horizontally scalable Docker containers integrated with your web or mobile investment client.',
      },
    ],
    faqs: [
      {
        question: 'How does Wealthfound ensure transaction accuracy under concurrent orders?',
        answer:
          'Strict relational modeling in PostgreSQL with Drizzle ORM enforces ACID compliance across portfolio balances, order states, and append-only transaction logs.',
      },
      {
        question: 'How does the engine achieve fast NAV and portfolio query responses?',
        answer:
          'Frequently accessed mutual fund schemes, metadata, and NAV figures are served from a Redis caching layer, paired with lightweight Hono.js + TypeScript API handlers.',
      },
      {
        question: 'Can we run Wealthfound inside our own cloud infrastructure?',
        answer:
          'Yes. All backend services are packaged in Docker containers for consistent environment parity and horizontal scaling inside your own cloud account.',
      },
    ],
    releaseNotes: [
      {
        version: 'Production Backend Engine',
        stage: 'Current',
        dateLabel: 'Available now',
        summary: 'Hono.js, TypeScript, PostgreSQL, Drizzle ORM, Redis, and Docker investment backend infrastructure.',
        highlights: [
          'Type-safe REST APIs for real-time portfolio calculations and order flows',
          'ACID-compliant PostgreSQL financial data schemas via Drizzle ORM',
          'Redis caching for mutual fund schemes and NAV retrieval',
        ],
      },
      {
        version: 'Batch SIP Reconciliation & Webhook Bus',
        stage: 'Upcoming',
        dateLabel: 'Planned enhancements (subject to schedule)',
        summary: 'Automated SIP mandate reconciliation and downstream distributor webhook notifications.',
        highlights: [
          'Scheduled SIP settlement reconciliation workers',
          'Signed webhook events for portfolio valuation updates',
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
  documentationScope: [
    'Architecture overview & security boundary specification',
    'API authentication & signed webhook reference',
    'Deployment, backup & operational handover runbook',
  ],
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
