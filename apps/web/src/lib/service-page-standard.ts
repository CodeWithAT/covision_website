/**
 * Roadmap Section 10: Service-page content standard.
 *
 * Every /services/$slug page follows the same repeatable 8-part buyer flow:
 *   1. Business problem   2. Outcome   3. Capabilities   4. Use cases
 *   5. Delivery approach  6. Technology & integrations   7. Proof   8. CTA
 *
 * Editorial copy below is plain-language draft content written for buyers.
 * It deliberately contains NO numeric performance claims, SLAs or certifications.
 * Owners must review it quarterly (see docs/claim-register.md, CLM-060 series).
 */

export type ServiceContactIntent = 'project' | 'demo' | 'technical' | 'partner' | 'support'

export type OutcomeDimensionName =
  | 'Time'
  | 'Cost'
  | 'Reliability'
  | 'Customer experience'
  | 'Decision quality'

export interface ServiceOutcome {
  dimension: OutcomeDimensionName
  improvement: string
  measuredBy: string
}

export interface ServiceCapability {
  title: string
  detail: string
}

export interface ServiceUseCase {
  title: string
  buyer: string
  scenario: string
  result: string
}

export type DeliveryStageName =
  | 'Discovery'
  | 'Design'
  | 'Build'
  | 'Quality assurance'
  | 'Deployment'
  | 'Support'

export interface ServiceDeliveryStage {
  stage: DeliveryStageName
  summary: string
}

export interface ServicePageStandard {
  slug: string
  plainTitle: string
  heroSummary: string
  businessProblem: {
    headline: string
    body: string
    signals: string[]
  }
  outcomes: ServiceOutcome[]
  capabilities: ServiceCapability[]
  useCases: ServiceUseCase[]
  delivery: ServiceDeliveryStage[]
  integrationFocus: string[]
  relatedProduct: { slug: string; caption: string } | null
  nextStep: {
    label: string
    intent: ServiceContactIntent
    description: string
  }
}

export const DELIVERY_STAGE_ORDER: DeliveryStageName[] = [
  'Discovery',
  'Design',
  'Build',
  'Quality assurance',
  'Deployment',
  'Support',
]

const STANDARDS: Record<string, ServicePageStandard> = {
  'software-engineering': {
    slug: 'software-engineering',
    plainTitle: 'Custom Software',
    heroSummary: 'Custom software, integrations and modernisation that fit the way your business actually works.',
    businessProblem: {
      headline: 'Your business has outgrown spreadsheets and off-the-shelf tools.',
      body: 'Teams copy data between systems, approvals stall in email, and every change to an ageing application feels risky. Packaged software covers the basics but not the way your organisation actually works.',
      signals: [
        'Critical work still lives in spreadsheets or email threads',
        'Systems do not share data, so teams re-enter the same information',
        'Small changes to a legacy application take far too long',
      ],
    },
    outcomes: [
      {
        dimension: 'Time',
        improvement: 'Fewer manual hand-offs and shorter approval cycles.',
        measuredBy: 'Cycle time for key workflows compared with a baseline agreed in discovery.',
      },
      {
        dimension: 'Cost',
        improvement: 'Less rework and lower maintenance effort because the system is built to be maintained.',
        measuredBy: 'Support effort and rework tracked per release against the agreed baseline.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Tested releases and monitored production instead of fragile one-off scripts.',
        measuredBy: 'Defect and incident trends reviewed at every release.',
      },
      {
        dimension: 'Decision quality',
        improvement: 'One trusted source of operational data for managers and leadership.',
        measuredBy: 'Adoption of shared reports and reduction of conflicting spreadsheets.',
      },
    ],
    capabilities: [
      { title: 'Business application development', detail: 'Internal platforms, portals and workflow tools shaped around your processes.' },
      { title: 'System integration & APIs', detail: 'Clean connections between ERP, CRM, payments, HR and in-house systems.' },
      { title: 'Legacy modernisation', detail: 'Step-by-step replacement of ageing modules without stopping daily operations.' },
      { title: 'Data model & architecture design', detail: 'Maintainable structures that can grow with new teams and products.' },
      { title: 'Role-based access & audit trails', detail: 'Permissions and activity history built into the application from the start.' },
      { title: 'Documentation & handover', detail: 'Readable code, runbooks and training so your team can own the system.' },
    ],
    useCases: [
      {
        title: 'Replace spreadsheet-driven operations',
        buyer: 'Operations or finance leaders',
        scenario: 'A team tracks orders, approvals or payroll across several spreadsheets.',
        result: 'A single workflow application with validation, roles and reporting.',
      },
      {
        title: 'Customer or partner portal',
        buyer: 'Product owners and business heads',
        scenario: 'Customers email for status updates and documents.',
        result: 'A secure self-service portal with notifications and history.',
      },
      {
        title: 'Connect ERP, CRM and payments',
        buyer: 'IT and engineering leaders',
        scenario: 'Systems exchange files manually or through brittle scripts.',
        result: 'A documented integration layer with monitoring and retries.',
      },
      {
        title: 'Modernise a legacy application',
        buyer: 'CIO / CTO',
        scenario: 'A critical application is hard to change and hard to hire for.',
        result: 'A phased migration plan that delivers value at each stage.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Map workflows, users, data and constraints; agree outcomes, scope and a baseline.' },
      { stage: 'Design', summary: 'Define architecture, data model, integrations and key screens with your stakeholders.' },
      { stage: 'Build', summary: 'Deliver in short iterations with regular demos so feedback shapes the product.' },
      { stage: 'Quality assurance', summary: 'Automated and manual testing, security checks and acceptance with your team.' },
      { stage: 'Deployment', summary: 'Staged release, data migration and rollback planning for a controlled go-live.' },
      { stage: 'Support', summary: 'Monitoring, fixes and planned improvements under an agreed support model.' },
    ],
    integrationFocus: ['ERP & finance systems', 'CRM & customer data', 'Payments & identity', 'Reporting & analytics'],
    relatedProduct: { slug: 'multi-tenant-crm', caption: 'Looking for a multi-tenant workflow & CRM platform?' },
    nextStep: {
      label: 'Discuss your software project',
      intent: 'project',
      description: 'Share the problem you want to solve and we will suggest a realistic first phase.',
    },
  },

  'app-development': {
    slug: 'app-development',
    plainTitle: 'Web & Mobile Applications',
    heroSummary: 'Web and mobile applications that are fast, dependable and easy to evolve after launch.',
    businessProblem: {
      headline: 'Customers and staff expect fast, simple apps — and yours are slow to change.',
      body: 'Separate iOS, Android and web codebases multiply cost, release cycles drag, and field teams struggle when connectivity is poor. Teams need apps that are dependable, easy to update and accepted by the app stores.',
      signals: [
        'Mobile and web experiences feel inconsistent',
        'Each platform needs its own team and release process',
        'Field or branch staff lose work when the network drops',
      ],
    },
    outcomes: [
      {
        dimension: 'Time',
        improvement: 'Faster releases by sharing code and design across platforms where it makes sense.',
        measuredBy: 'Release frequency and time from approved change to store release.',
      },
      {
        dimension: 'Cost',
        improvement: 'Lower long-term cost by avoiding duplicated builds and rework.',
        measuredBy: 'Effort per feature compared with the previous approach.',
      },
      {
        dimension: 'Customer experience',
        improvement: 'Consistent, responsive screens that are easy to use on real devices.',
        measuredBy: 'Task completion, store feedback and usability test findings.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Apps that behave predictably, including when connectivity is limited.',
        measuredBy: 'Crash and error reporting reviewed each release.',
      },
    ],
    capabilities: [
      { title: 'Native iOS & Android apps', detail: 'Platform-specific apps when performance or device features demand it.' },
      { title: 'Cross-platform apps', detail: 'One shared codebase for iOS and Android where it fits the product.' },
      { title: 'Progressive web apps', detail: 'Installable, fast web experiences without an app-store dependency.' },
      { title: 'Offline-first behaviour', detail: 'Local storage and safe synchronisation for unreliable networks.' },
      { title: 'Backend & API development', detail: 'Secure services that power your apps and connect to your systems.' },
      { title: 'Store release & lifecycle care', detail: 'Submission, updates, OS compatibility and ongoing maintenance.' },
    ],
    useCases: [
      {
        title: 'Customer mobile app',
        buyer: 'Product owners',
        scenario: 'Customers want to order, track and get support from their phone.',
        result: 'A branded app with secure sign-in, notifications and order history.',
      },
      {
        title: 'Field-team or branch app',
        buyer: 'Operations leaders',
        scenario: 'Staff capture data on site with patchy connectivity.',
        result: 'An offline-capable app that synchronises safely when back online.',
      },
      {
        title: 'Consolidate separate apps',
        buyer: 'CTO / engineering leaders',
        scenario: 'Three codebases deliver the same features at different speeds.',
        result: 'A shared architecture that reduces effort and keeps experiences aligned.',
      },
      {
        title: 'Installable web experience',
        buyer: 'Business leaders',
        scenario: 'A full app is not justified yet, but mobile access matters.',
        result: 'A progressive web app that can grow into a store app later.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Clarify users, devices, offline needs, integrations and store requirements.' },
      { stage: 'Design', summary: 'Prototype key journeys and validate them with real users before building.' },
      { stage: 'Build', summary: 'Iterative delivery with working builds shared regularly for review.' },
      { stage: 'Quality assurance', summary: 'Device-matrix testing, accessibility checks and performance profiling.' },
      { stage: 'Deployment', summary: 'Store submission, staged rollout and release-note preparation.' },
      { stage: 'Support', summary: 'OS updates, bug fixes and improvements under an agreed support plan.' },
    ],
    integrationFocus: ['Payments & checkout', 'Push notifications', 'Identity & sign-in', 'Back-office APIs'],
    relatedProduct: { slug: 'enterprise-hrms-ats', caption: 'Looking for a unified web HRMS & ATS portal?' },
    nextStep: {
      label: 'Discuss your app idea',
      intent: 'project',
      description: 'Tell us who the app is for and what it must do — we will outline a practical first release.',
    },
  },

  'data-analytics': {
    slug: 'data-analytics',
    plainTitle: 'Data & Analytics',
    heroSummary: 'Governed data, dashboards and analytics that give leaders numbers they can trust and act on.',
    businessProblem: {
      headline: 'Leaders get conflicting numbers, too late to act on them.',
      body: 'Data is scattered across tools and spreadsheets, reports take days to compile, and teams argue about whose number is right. Decisions get made on instinct because trustworthy insight is slow or unavailable.',
      signals: [
        'Different teams report different figures for the same metric',
        'Weekly reports are assembled by hand',
        'Customer and operational data are not connected',
      ],
    },
    outcomes: [
      {
        dimension: 'Decision quality',
        improvement: 'One governed definition of each key metric, available to the right people.',
        measuredBy: 'Number of agreed KPIs and reduction in conflicting reports.',
      },
      {
        dimension: 'Time',
        improvement: 'Reports that refresh automatically instead of being compiled by hand.',
        measuredBy: 'Hours of manual reporting effort before and after.',
      },
      {
        dimension: 'Customer experience',
        improvement: 'Better understanding of customer journeys to fix friction points.',
        measuredBy: 'Funnel and retention insights acted on each quarter.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Data pipelines with quality checks, ownership and alerting.',
        measuredBy: 'Data freshness and quality checks monitored continuously.',
      },
    ],
    capabilities: [
      { title: 'Data pipelines & warehousing', detail: 'Reliable ingestion and storage for operational and customer data.' },
      { title: 'Executive dashboards', detail: 'Clear, role-based views of the metrics that matter to each team.' },
      { title: 'Metric definitions & governance', detail: 'Shared KPI definitions, access rules and documentation.' },
      { title: 'Customer & conversion analytics', detail: 'Journey, funnel and retention analysis tied to business goals.' },
      { title: 'Forecasting & anomaly alerts', detail: 'Practical predictive models with humans reviewing the results.' },
      { title: 'Self-service reporting & exports', detail: 'Trusted data for finance and operations without custom requests.' },
    ],
    useCases: [
      {
        title: 'Executive KPI dashboard',
        buyer: 'Founders and business leaders',
        scenario: 'Leadership reviews slides compiled from several tools each month.',
        result: 'A live dashboard with agreed definitions and drill-downs.',
      },
      {
        title: 'Unify spreadsheets and SaaS reports',
        buyer: 'Operations and finance',
        scenario: 'Data from sales, support and finance never reconciles.',
        result: 'A governed data layer feeding one source of truth.',
      },
      {
        title: 'Customer journey analysis',
        buyer: 'Product and growth teams',
        scenario: 'Drop-off in sign-up or checkout is hard to explain.',
        result: 'Funnel insight that guides targeted improvements.',
      },
      {
        title: 'Demand and anomaly alerts',
        buyer: 'Operations leaders',
        scenario: 'Problems are noticed only after customers complain.',
        result: 'Threshold alerts and simple forecasts reviewed by owners.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Inventory data sources, define decisions to support and agree KPI definitions.' },
      { stage: 'Design', summary: 'Design the data model, access rules and dashboard layouts with stakeholders.' },
      { stage: 'Build', summary: 'Build pipelines and dashboards in increments, starting with the highest-value view.' },
      { stage: 'Quality assurance', summary: 'Reconcile figures against trusted reports and test refresh and permissions.' },
      { stage: 'Deployment', summary: 'Roll out by team with training, documentation and agreed ownership.' },
      { stage: 'Support', summary: 'Monitor data quality, adjust definitions and extend coverage over time.' },
    ],
    integrationFocus: ['Data warehouses', 'ERP & CRM data', 'Product & web analytics', 'Spreadsheet & file sources'],
    relatedProduct: { slug: 'wealthfound', caption: 'Building high-throughput financial portfolio & NAV pipelines?' },
    nextStep: {
      label: 'Request a data readiness conversation',
      intent: 'project',
      description: 'Tell us which decisions need better data and we will suggest a starting dashboard.',
    },
  },

  'cloud-infrastructure': {
    slug: 'cloud-infrastructure',
    plainTitle: 'Cloud & DevOps',
    heroSummary: 'Cloud, DevOps and edge delivery that make releases routine and systems dependable.',
    businessProblem: {
      headline: 'Your systems are costly to run, slow to release and hard to trust.',
      body: 'Infrastructure was set up once and never revisited, deployments are manual, and nobody is sure what happens if something fails. Cloud bills grow while reliability and release speed do not.',
      signals: [
        'Releases are manual, infrequent and stressful',
        'Cloud spend is hard to explain or control',
        'Failures are discovered by customers first',
      ],
    },
    outcomes: [
      {
        dimension: 'Time',
        improvement: 'Automated pipelines that make safe releases routine.',
        measuredBy: 'Deployment frequency and lead time for changes.',
      },
      {
        dimension: 'Cost',
        improvement: 'Visibility and right-sizing so you pay for what you use.',
        measuredBy: 'Cloud spend reviewed against workload and agreed budgets.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Resilient design, monitoring and rehearsed recovery.',
        measuredBy: 'Incident trends and recovery exercises documented.',
      },
      {
        dimension: 'Customer experience',
        improvement: 'Faster, steadier pages and APIs for the people using them.',
        measuredBy: 'Field performance data reviewed regularly.',
      },
    ],
    capabilities: [
      { title: 'Cloud strategy & migration planning', detail: 'Choose providers and move workloads in controlled stages.' },
      { title: 'Infrastructure as code', detail: 'Repeatable, reviewable environments instead of manual setup.' },
      { title: 'CI/CD & release automation', detail: 'Tested, automated deployments with rollback options.' },
      { title: 'Observability & alerting', detail: 'Logs, metrics and alerts with clear ownership.' },
      { title: 'Cost optimisation', detail: 'Usage reviews and guardrails to keep spend predictable.' },
      { title: 'Edge delivery & CDN architecture', detail: 'Faster content delivery using your chosen cloud and CDN providers.' },
    ],
    useCases: [
      {
        title: 'Cloud migration plan',
        buyer: 'CIO / CTO',
        scenario: 'Workloads run on ageing servers with limited resilience.',
        result: 'A staged migration roadmap with risks and rollback points.',
      },
      {
        title: 'Release automation',
        buyer: 'Engineering leaders',
        scenario: 'Deployments take a weekend and a long checklist.',
        result: 'A tested pipeline that deploys safely on demand.',
      },
      {
        title: 'Observability foundation',
        buyer: 'Operations and platform teams',
        scenario: 'Incidents are diagnosed from scattered logs.',
        result: 'Dashboards, alerts and runbooks owned by named people.',
      },
      {
        title: 'Cost and performance review',
        buyer: 'Finance and technology leaders',
        scenario: 'Cloud spend keeps rising without clear reasons.',
        result: 'Prioritised savings and performance improvements.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Assess current architecture, risks, costs and compliance expectations.' },
      { stage: 'Design', summary: 'Design target architecture, environments and migration or improvement steps.' },
      { stage: 'Build', summary: 'Implement infrastructure as code, pipelines and monitoring in stages.' },
      { stage: 'Quality assurance', summary: 'Test failover, rollback, security settings and performance under load.' },
      { stage: 'Deployment', summary: 'Cut over progressively with monitoring and a clear rollback plan.' },
      { stage: 'Support', summary: 'Operate, patch and optimise under an agreed support and escalation model.' },
    ],
    integrationFocus: ['AWS, Azure & Google Cloud', 'Kubernetes & containers', 'Terraform / OpenTofu', 'CDN & edge providers'],
    relatedProduct: { slug: 'wealthfound', caption: 'Designing containerized Hono & Redis backend infrastructure?' },
    nextStep: {
      label: 'Request a cloud readiness review',
      intent: 'technical',
      description: 'Share your current setup and we will outline risks, quick wins and a staged plan.',
    },
  },

  'ai-ml-integration': {
    slug: 'ai-ml-integration',
    plainTitle: 'AI & Automation',
    heroSummary: 'Practical, supervised AI and automation grounded in your own data, with people in control.',
    businessProblem: {
      headline: 'Teams lose hours to repetitive work, and AI pilots never reach production.',
      body: 'Staff triage tickets, read documents and update systems by hand. Generic chatbots do not know your data, and leaders worry about privacy, accuracy and who is accountable for automated decisions.',
      signals: [
        'Repetitive triage, data entry or document review consumes expert time',
        'AI experiments stall because of data privacy or accuracy concerns',
        'Nobody can explain how an automated decision was made',
      ],
    },
    outcomes: [
      {
        dimension: 'Time',
        improvement: 'Routine work prepared or completed automatically, with people approving what matters.',
        measuredBy: 'Handling time for chosen workflows against a pilot baseline.',
      },
      {
        dimension: 'Cost',
        improvement: 'Experts spend time on judgement instead of repetitive tasks.',
        measuredBy: 'Effort saved per workflow, validated with the process owner.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Guardrails, evaluation sets and fallbacks keep automation predictable.',
        measuredBy: 'Quality checks on a reviewed sample before and after launch.',
      },
      {
        dimension: 'Decision quality',
        improvement: 'Answers grounded in your own approved documents with visible sources.',
        measuredBy: 'Reviewer feedback on accuracy and citation quality.',
      },
    ],
    capabilities: [
      { title: 'Workflow automation', detail: 'Rule-based and AI-assisted automation across your business systems.' },
      { title: 'Private knowledge assistants', detail: 'Search and answers grounded in documents your people are allowed to see.' },
      { title: 'Document & data extraction', detail: 'Turn invoices, forms and emails into structured records.' },
      { title: 'Human approval & escalation', detail: 'Review steps for sensitive actions, with clear ownership.' },
      { title: 'Evaluation & monitoring', detail: 'Test sets, quality scoring and logs to keep results trustworthy.' },
      { title: 'Model-flexible architecture', detail: 'Avoid lock-in to a single AI provider as needs and costs change.' },
    ],
    useCases: [
      {
        title: 'Support ticket triage',
        buyer: 'Support and operations leaders',
        scenario: 'Agents read and categorise every incoming ticket.',
        result: 'Suggested category and draft reply, approved by an agent.',
      },
      {
        title: 'Private knowledge search',
        buyer: 'CIO / CTO',
        scenario: 'Policies and manuals are scattered and hard to search.',
        result: 'Answers with source links, respecting access permissions.',
      },
      {
        title: 'Document processing',
        buyer: 'Finance and back-office teams',
        scenario: 'Invoices and forms are keyed in manually.',
        result: 'Extracted fields flagged for review before posting.',
      },
      {
        title: 'Workflow automation vs. AI agent assessment',
        buyer: 'Business leaders',
        scenario: 'Unsure whether simple automation or an AI agent is the right fit.',
        result: 'A short assessment recommending the simplest approach that works.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Choose one valuable workflow, define data boundaries, risks and success measures.' },
      { stage: 'Design', summary: 'Design the workflow, guardrails, approval steps and evaluation approach.' },
      { stage: 'Build', summary: 'Build a supervised pilot connected to approved systems and documents.' },
      { stage: 'Quality assurance', summary: 'Evaluate against a reviewed sample and test failure and escalation paths.' },
      { stage: 'Deployment', summary: 'Launch with human sign-off, access controls and monitoring in place.' },
      { stage: 'Support', summary: 'Review quality regularly, tune prompts and models, and extend carefully.' },
    ],
    integrationFocus: ['CRM & ticketing', 'Document stores', 'ERP & finance', 'Model providers'],
    relatedProduct: { slug: 'multi-tenant-crm', caption: 'Want MCP-powered workflow automation in your CRM?' },
    nextStep: {
      label: 'Explore an AI workflow',
      intent: 'project',
      description: 'Describe the task your team repeats most and we will suggest a safe, supervised pilot.',
    },
  },

  'ux-ui-design': {
    slug: 'ux-ui-design',
    plainTitle: 'Product Design & UX',
    heroSummary: 'Research-led product design and design systems that make your technology easy to use.',
    businessProblem: {
      headline: 'Great technology is being held back by confusing experiences.',
      body: 'Users abandon sign-ups, support teams answer avoidable questions, and every product looks slightly different. Design decisions are made late, without evidence, and are expensive to change after development.',
      signals: [
        'Users struggle to complete key tasks',
        'Products and pages look and behave inconsistently',
        'Designers and developers hand work over with a lot of rework',
      ],
    },
    outcomes: [
      {
        dimension: 'Customer experience',
        improvement: 'Clearer journeys that people can complete without help.',
        measuredBy: 'Task success and usability findings from tests with real users.',
      },
      {
        dimension: 'Time',
        improvement: 'Smoother design-to-development handoff with shared components.',
        measuredBy: 'Rework and clarification requests per release.',
      },
      {
        dimension: 'Cost',
        improvement: 'Fewer late changes because ideas are tested before they are built.',
        measuredBy: 'Changes after development start, compared with earlier projects.',
      },
      {
        dimension: 'Reliability',
        improvement: 'Consistent, accessible patterns that behave predictably everywhere.',
        measuredBy: 'Accessibility checks against WCAG 2.2 AA targets.',
      },
    ],
    capabilities: [
      { title: 'UX research & audits', detail: 'Understand users and find friction in existing products.' },
      { title: 'Journey & interaction design', detail: 'Flows and screens designed around real tasks.' },
      { title: 'Design systems', detail: 'Reusable components and tokens that keep products consistent.' },
      { title: 'Prototyping & usability testing', detail: 'Test ideas with users before engineering effort begins.' },
      { title: 'Accessibility-minded design', detail: 'Keyboard, contrast, labelling and reduced-motion considered from the start.' },
      { title: 'Design-to-code collaboration', detail: 'Specs and components that developers can implement cleanly.' },
    ],
    useCases: [
      {
        title: 'UX audit of an existing product',
        buyer: 'Product owners',
        scenario: 'Conversion or adoption is below expectations.',
        result: 'Prioritised findings and quick wins backed by evidence.',
      },
      {
        title: 'Design system for several products',
        buyer: 'Design and engineering leaders',
        scenario: 'Each product team builds its own buttons and forms.',
        result: 'A shared component library with usage guidance.',
      },
      {
        title: 'Onboarding or checkout redesign',
        buyer: 'Growth and business leaders',
        scenario: 'Users drop out during sign-up or purchase.',
        result: 'A tested flow ready for implementation.',
      },
      {
        title: 'Accessibility improvement plan',
        buyer: 'Compliance and product teams',
        scenario: 'Key journeys have not been reviewed for accessibility.',
        result: 'A prioritised plan aimed at WCAG 2.2 AA for critical journeys.',
      },
    ],
    delivery: [
      { stage: 'Discovery', summary: 'Review analytics and user feedback; define users, tasks and success measures.' },
      { stage: 'Design', summary: 'Create flows, prototypes and visual design, tested with representative users.' },
      { stage: 'Build', summary: 'Pair designers and developers to implement components and screens faithfully.' },
      { stage: 'Quality assurance', summary: 'Review implementation against designs, accessibility and device checks.' },
      { stage: 'Deployment', summary: 'Release progressively and compare behaviour with the agreed baseline.' },
      { stage: 'Support', summary: 'Iterate from real usage data and extend the design system as needs grow.' },
    ],
    integrationFocus: ['Figma & design tokens', 'React & component libraries', 'Analytics & feedback tools', 'Accessibility testing'],
    relatedProduct: { slug: 'enterprise-hrms-ats', caption: 'Designing multi-role hiring pipelines & employee portals?' },
    nextStep: {
      label: 'Request a UX review',
      intent: 'project',
      description: 'Share the journey you want to improve and we will suggest a focused review.',
    },
  },
}

const FALLBACK_STANDARD: ServicePageStandard = {
  slug: 'default',
  plainTitle: 'Engineering Service',
  heroSummary: 'Dependable engineering delivery with clear outcomes, regular checkpoints and support after launch.',
  businessProblem: {
    headline: 'Your team needs a dependable technology partner for a specific business problem.',
    body: 'Technology decisions are easier when the problem, outcome and delivery approach are clear from the start.',
    signals: ['The problem is understood but the solution path is not', 'Past projects ran over time or scope', 'Ownership and support after launch are unclear'],
  },
  outcomes: [
    { dimension: 'Time', improvement: 'A clear plan and regular delivery checkpoints.', measuredBy: 'Milestones agreed in discovery.' },
    { dimension: 'Reliability', improvement: 'Tested, documented and supportable solutions.', measuredBy: 'Quality checks at each release.' },
    { dimension: 'Decision quality', improvement: 'Transparent trade-offs and recommendations.', measuredBy: 'Decisions documented with your stakeholders.' },
  ],
  capabilities: [
    { title: 'Discovery & architecture', detail: 'Clarify the problem and design a maintainable approach.' },
    { title: 'Engineering delivery', detail: 'Iterative build with demos and feedback.' },
    { title: 'Quality & security checks', detail: 'Testing and review before every release.' },
  ],
  useCases: [
    { title: 'Scoped first phase', buyer: 'Business leaders', scenario: 'A large idea needs a safe starting point.', result: 'A focused first release with clear learning goals.' },
    { title: 'Technical review', buyer: 'CIO / CTO', scenario: 'Architecture or delivery risk needs an independent view.', result: 'Prioritised findings and recommendations.' },
    { title: 'Ongoing improvement', buyer: 'Product owners', scenario: 'A live system needs steady enhancement.', result: 'A prioritised roadmap and support model.' },
  ],
  delivery: [
    { stage: 'Discovery', summary: 'Agree problem, outcomes, scope and a baseline.' },
    { stage: 'Design', summary: 'Define architecture and key experiences with you.' },
    { stage: 'Build', summary: 'Deliver in short iterations with regular demos.' },
    { stage: 'Quality assurance', summary: 'Test, review and accept together.' },
    { stage: 'Deployment', summary: 'Release in a controlled, reversible way.' },
    { stage: 'Support', summary: 'Monitor and improve under an agreed model.' },
  ],
  integrationFocus: ['Business systems', 'Cloud platforms', 'APIs & data'],
  relatedProduct: null,
  nextStep: {
    label: 'Discuss your project',
    intent: 'project',
    description: 'Tell us what you are trying to achieve and we will suggest a sensible next step.',
  },
}

export function getServicePageStandard(slug: string): ServicePageStandard {
  return STANDARDS[slug.toLowerCase()] ?? FALLBACK_STANDARD
}

export const SERVICE_PAGE_PARTS = [
  { id: 'problem', label: 'Business problem' },
  { id: 'outcome', label: 'Outcome' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'use-cases', label: 'Use cases' },
  { id: 'delivery', label: 'Delivery approach' },
  { id: 'technology', label: 'Technology' },
  { id: 'proof', label: 'Proof' },
  { id: 'next-step', label: 'Next step' },
] as const
