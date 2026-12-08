import { buildLexicalDocument } from './lexical-builder.mjs';
import { normalizeTechName } from './source-catalog-taxonomy.mjs';

function uniqueNormalizedTech(list = []) {
  return [...new Set((list || []).map(normalizeTechName).filter(Boolean))];
}

function buildServiceModalLexical(service, showcase) {
  const blocks = [
    { type: 'heading', tag: 'h2', text: `${service.title} — Technical & Functional Dossier` },
    { type: 'paragraph', text: service.tagline || service.description },
  ];

  if (showcase?.headline) {
    blocks.push({ type: 'heading', tag: 'h3', text: showcase.headline });
    blocks.push({ type: 'paragraph', text: showcase.body || '' });
  }

  if (Array.isArray(service.detailedScope) && service.detailedScope.length > 0) {
    blocks.push({ type: 'heading', tag: 'h3', text: 'Core Scope & Deliverables' });
    blocks.push({ type: 'list', listType: 'bullet', items: service.detailedScope });
  }

  if (Array.isArray(service.hrmsSystems)) {
    blocks.push({ type: 'heading', tag: 'h3', text: 'Enterprise HRMS Systems' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: service.hrmsSystems.map((x) => `${x.name}: ${x.desc}`),
    });
  }

  if (Array.isArray(service.payrollSystems)) {
    blocks.push({ type: 'heading', tag: 'h3', text: 'Automated Global Payroll Systems' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: service.payrollSystems.map((x) => `${x.name}: ${x.desc}`),
    });
  }

  if (Array.isArray(service.erpPoints)) {
    blocks.push({ type: 'heading', tag: 'h3', text: 'Unified ERP Integration Scope' });
    blocks.push({ type: 'list', listType: 'bullet', items: service.erpPoints });
  }

  if (Array.isArray(service.mobileSolutions)) {
    blocks.push({ type: 'heading', tag: 'h3', text: 'Application Engineering Delivery Modes' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: service.mobileSolutions.map((x) => `${x.title}: ${x.desc}`),
    });
  }

  if (service.analyticsArsenal) {
    if (service.analyticsArsenal.leadText) {
      blocks.push({ type: 'paragraph', text: service.analyticsArsenal.leadText });
    }
    blocks.push({ type: 'heading', tag: 'h3', text: 'Enterprise Data & Analytics Tools (16 Platforms)' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: (service.analyticsArsenal.tools || []).map((t) => (typeof t === 'string' ? t : `${t.name}: ${t.focus}`)),
    });
    blocks.push({ type: 'heading', tag: 'h3', text: '9 Core Performance Dimensions' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: (service.analyticsArsenal.dimensions || []).map((d) =>
        typeof d === 'string' ? d : `${d.title}: ${d.desc}`,
      ),
    });
  }

  if (service.cloudRoadmap) {
    blocks.push({ type: 'heading', tag: 'h3', text: `Cloud Strategy — ${service.cloudRoadmap.strategyLead}` });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: (service.cloudRoadmap.strategyPoints || []).map((p) => `${p.title}: ${p.desc}`),
    });
    blocks.push({ type: 'heading', tag: 'h3', text: 'Cloud Migration Capabilities' });
    blocks.push({ type: 'list', listType: 'bullet', items: service.cloudRoadmap.migrationPoints || [] });
    blocks.push({ type: 'heading', tag: 'h3', text: 'Media & DAM Cloud Infrastructure' });
    blocks.push({
      type: 'list',
      listType: 'bullet',
      items: (service.cloudRoadmap.mediaCloudPoints || []).map((p) => `${p.title} (${p.headline}): ${p.desc}`),
    });
  }

  if (service.designSystem) {
    blocks.push({ type: 'heading', tag: 'h3', text: service.designSystem.systemName });
    blocks.push({ type: 'quote', text: service.designSystem.leadQuote });
    blocks.push({ type: 'paragraph', text: `${service.designSystem.cognitiveTitle}: ${service.designSystem.cognitiveText}` });
    blocks.push({ type: 'paragraph', text: service.designSystem.systemText });
  }

  return buildLexicalDocument(blocks, `service.${service.id}`);
}

export function buildOfferingsAndPages(extracted) {
  const showcases = extracted.servicesSection?.SERVICE_SHOWCASES || [];
  const rawServices = extracted.mockData?.IT_SERVICES_DATA || [];

  const services = rawServices.map((svc, idx) => {
    const showcase = showcases[idx] || {};
    const deliverables = (showcase.bullets || []).map((b) => ({
      label: String(b.title || '').slice(0, 180),
      detail: String(b.desc || '').slice(0, 500),
    }));
    // Append detailedScope bullets cleanly if not redundant
    if (deliverables.length === 0 && Array.isArray(svc.detailedScope)) {
      for (const s of svc.detailedScope) {
        const [lbl, ...rest] = String(s).split(':');
        deliverables.push({
          label: lbl.trim().slice(0, 180),
          detail: rest.join(':').trim().slice(0, 500),
        });
      }
    }

    const techNames = uniqueNormalizedTech(svc.techStack);
    const hasSlugMismatchNote = svc.id === 'app-development';
    const analyticsToolCountNote =
      svc.id === 'data-analytics'
        ? 'Source mockData.analyticsArsenal.tools lists 16 tools whereas showcase prose says "14+". '
        : '';

    return {
      externalId: `service-${svc.id}`,
      title: svc.title,
      slug: svc.id,
      serviceNumber: svc.number,
      sortOrder: idx + 1,
      tagline: svc.tagline,
      summary: String(svc.description || '').slice(0, 600),
      sla: svc.sla || '',
      heroImageMediaPath: showcase.image || svc.image,
      techNames,
      relatedCaseStudyExternalIds:
        svc.id === 'software-engineering' || svc.id === 'cloud-infrastructure'
          ? ['cs-novapay-global']
          : svc.id === 'app-development' || svc.id === 'ux-ui-design'
            ? ['cs-puma-omnichannel']
            : ['cs-aura-health-ai'],
      metrics: (svc.metrics || []).map((m) => ({
        label: String(m.label || '').slice(0, 100),
        value: String(m.value || '').slice(0, 100),
      })),
      deliverables,
      detailedModalBody: buildServiceModalLexical(svc, showcase),
      visibilityState: 'active',
      sourceComponent: 'src/data/mockData.ts + src/components/ServicesSection.tsx + ServiceDetailModal.tsx',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes:
        `${analyticsToolCountNote}${hasSlugMismatchNote ? 'Navbar serviceSubItems uses "application-development" whereas IT_SERVICES_DATA & Footer use "app-development" — normalized to canonical "app-development". ' : ''}` +
        'Descriptive practice scope is authentic; numeric SLA/ROI metrics (e.g. 99.99%, 120+ PoPs, +300% ROI, 99% CSAT) require owner confirmation before marketing publication.',
      seo: {
        metaTitle: `${svc.title} | CoVision Infotech`,
        metaDescription: String(svc.description || '').slice(0, 320),
        canonicalUrl: `/services/${svc.id}`,
        ogImageMediaPath: showcase.image || svc.image,
      },
      _status: 'published',
    };
  });

  // SaaS Products (5 platforms — ALL quarantined as draft with internal /saas/<slug> routes)
  const rawProducts = extracted.saasProducts?.SAAS_PRODUCTS || [];
  const saasProducts = rawProducts.map((prod, idx) => ({
    externalId: `saas-${prod.id}`,
    name: prod.name,
    slug: prod.id,
    badge: prod.tag || prod.category,
    sortOrder: idx + 1,
    tagline: String(prod.headline || '').slice(0, 200),
    summary: String(prod.description || '').slice(0, 600),
    heroImageMediaPath: prod.image,
    productUrl: `/saas/${prod.id}`,
    legacyUnverifiedUrl: `https://${prod.subdomain}`,
    legacyDemoUrl: prod.liveDemoUrl,
    legacyDocsUrl: prod.documentationUrl,
    verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
    verificationNotes: `Quarantined unverified subdomain "https://${prod.subdomain}", docs/demo URLs, and performance/GMV metrics ("${(prod.metrics || []).map((m) => `${m.label}=${m.value}`).join(', ')}"). Internal canonical route set to /saas/${prod.id}.`,
    techNames: uniqueNormalizedTech(prod.techStack),
    metrics: (prod.metrics || []).map((m) => ({
      label: String(m.label || '').slice(0, 100),
      value: String(m.value || '').slice(0, 100),
    })),
    capabilities: (prod.features || []).map((f) => {
      const [t, ...rest] = String(f).split(':');
      return {
        title: t.trim().slice(0, 140),
        description: (rest.join(':').trim() || t.trim()).slice(0, 500),
      };
    }),
    architectureSummary: buildLexicalDocument(
      [
        { type: 'heading', tag: 'h2', text: `${prod.name} — ${prod.headline}` },
        { type: 'paragraph', text: prod.description },
        { type: 'heading', tag: 'h3', text: 'Platform Capabilities' },
        { type: 'list', listType: 'bullet', items: prod.features || [] },
      ],
      `saas.${prod.id}`,
    ),
    seo: {
      metaTitle: `${prod.name} — ${prod.category} | CoVision Infotech`,
      metaDescription: String(prod.description || '').slice(0, 320),
      canonicalUrl: `/saas/${prod.id}`,
      ogImageMediaPath: prod.image,
    },
    _status: 'draft',
  }));

  // Industries (6 verticals from IndustryFootprintSection.tsx)
  const rawIndustries = extracted.industries?.INDUSTRIES || [];
  const industries = rawIndustries.map((ind, idx) => ({
    externalId: `industry-${ind.id}`,
    title: ind.title,
    slug: ind.id,
    subtitle: String(ind.headline || '').slice(0, 200),
    sortOrder: idx + 1,
    overview: String(ind.description || '').slice(0, 600),
    specs: (ind.specs || []).map((s) => ({ label: String(s).slice(0, 140) })),
    metrics: (ind.metrics || []).map((m) => ({
      label: String(m.label || '').slice(0, 100),
      value: String(m.value || '').slice(0, 100),
    })),
    body: buildLexicalDocument(
      [
        { type: 'heading', tag: 'h2', text: `${ind.title} — ${ind.headline}` },
        { type: 'paragraph', text: ind.description },
        { type: 'heading', tag: 'h3', text: 'Technical Domain Specifications' },
        { type: 'list', listType: 'bullet', items: ind.specs || [] },
      ],
      `industry.${ind.id}`,
    ),
    visibilityState: 'active',
    sourceComponent: 'src/components/IndustryFootprintSection.tsx',
    verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
    verificationNotes: `Sector capabilities verified; illustrative vertical metrics (${(ind.metrics || []).map((m) => `${m.label}: ${m.value}`).join('; ')}) await owner sign-off. Note original UI uses CSS/Lucide icons without bespoke image files.`,
    seo: {
      metaTitle: `${ind.title} Engineering | CoVision Infotech`,
      metaDescription: String(ind.description || '').slice(0, 320),
      canonicalUrl: `/industries/${ind.id}`,
    },
    _status: 'published',
  }));

  // Solutions (7 non-duplicating offerings uniting PracticePortfolios, AIAutomationSection, TechStackMatrix & archived eCommerce Suite)
  const coreSolutions = extracted.practicePortfolios?.CORE_SOLUTIONS || [];
  const aiFeatured = extracted.practicePortfolios?.AI_FEATURED_SOLUTION || {};
  const ecommerceSuite = extracted.mockData?.ECOMMERCE_SUITE_DATA || [];
  const deliveryPillars = extracted.techStackMatrix?.DELIVERY_PILLARS || [];
  const engagementModels = extracted.techStackMatrix?.ENGAGEMENT_MODELS || [];

  const solutions = [
    {
      externalId: 'solution-custom-saas-development',
      title: coreSolutions[1]?.title || 'Custom SaaS Development',
      slug: 'custom-saas-development',
      badge: coreSolutions[1]?.badge || 'Proprietary IP',
      sortOrder: 1,
      tagline: 'Multi-tenant cloud platforms engineered for secure, scalable business operations.',
      summary: coreSolutions[1]?.desc || 'Purpose-built SaaS platforms, designed for secure, scalable business operations.',
      heroImageMediaPath: coreSolutions[1]?.image || '/images/disciplines/saas_development.webp',
      serviceExternalIds: ['service-software-engineering', 'service-cloud-infrastructure'],
      industryExternalIds: ['industry-ecommerce', 'industry-fintech'],
      techNames: uniqueNormalizedTech(['TypeScript', 'React.js', 'Next.js', 'PostgreSQL', 'Kubernetes']),
      sections: [
        {
          blockType: 'rich-text',
          sectionId: 'saas-solution-overview',
          heading: 'Purpose-Built SaaS Architecture',
          body: buildLexicalDocument([
            { type: 'paragraph', text: coreSolutions[1]?.desc || 'Purpose-built SaaS platforms.' },
            { type: 'list', listType: 'bullet', items: coreSolutions[1]?.highlights || [] },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/PracticePortfoliosSection.tsx',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Distinct from Services; overlaps linked cleanly via relationships without duplicating service records.',
      _status: 'published',
    },
    {
      externalId: 'solution-ai-as-a-service',
      title: aiFeatured.title || 'AI as a Service',
      slug: 'ai-as-a-service',
      badge: aiFeatured.badge || 'Autonomous Intelligence',
      sortOrder: 2,
      tagline: 'Autonomous multi-agent workflows, enterprise RAG, and AI integrations.',
      summary: aiFeatured.desc || 'AI agents, intelligent automation, and AI-powered integrations that streamline workflows and extend business capabilities.',
      heroImageMediaPath: aiFeatured.image || '/images/services/ai_robot_puzzle.webp',
      serviceExternalIds: ['service-ai-ml-integration'],
      industryExternalIds: ['industry-healthcare', 'industry-fintech', 'industry-ecommerce'],
      techNames: ['Python', 'PyTorch', 'TensorFlow', 'vLLM', 'Qdrant'],
      sections: [
        {
          blockType: 'rich-text',
          sectionId: 'aiaas-highlights',
          heading: 'AI as a Service Capabilities',
          body: buildLexicalDocument([
            { type: 'paragraph', text: aiFeatured.desc || '' },
            { type: 'list', listType: 'bullet', items: aiFeatured.highlights || [] },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/PracticePortfoliosSection.tsx',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Featured practice portfolio card 05.',
      _status: 'published',
    },
    {
      externalId: 'solution-generative-ai-production',
      title: 'Generative AI for Creative Production & Digital Experiences',
      slug: 'generative-ai-creative-production',
      badge: '01 • Generative Intelligence',
      sortOrder: 3,
      tagline: 'AI-generated text, imagery, 3D visuals, simulation, and adaptive digital interfaces.',
      summary:
        'From AI-generated text, images, videos, and 3D visuals to animations, code, and multimedia content, we power creative production and engaging digital experiences.',
      heroImageMediaPath: '/images/ai_automation/01_cognitive_media_creative_production.jpg',
      serviceExternalIds: ['service-ai-ml-integration', 'service-ux-ui-design'],
      techNames: ['Python', 'PyTorch', 'Midjourney', 'Blender', 'Adobe After Effects'],
      sections: [
        {
          blockType: 'image-and-text',
          heading: 'Creative Production & Generative Imagery',
          imageMediaPath: '/images/ai_automation/01_cognitive_media_creative_production.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'High-impact commercial visuals, photo-real text-to-image synthesis, and branded multimedia content produced at infinite scale.',
            },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '3D Visuals, Simulation & Motion',
          imageMediaPath: '/images/ai_automation/02_generative_3d_visuals_simulation.jpg',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'Interactive 3D asset generation, procedural particle motion, spatial environments, and dynamic video animations for brand storytelling.',
            },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: 'Code, Interfaces & Multimedia',
          imageMediaPath: '/images/ai_automation/03_digital_experiences_interfaces.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'AI-powered frontend components, conversational digital interfaces, real-time localized copy, and rich multi-device user experiences.',
            },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/AIAutomationSection.tsx (Section 01)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Active generative AI practice showcase cards.',
      _status: 'published',
    },
    {
      externalId: 'solution-autonomous-agentic-ai',
      title: 'AI Agents & Agentic AI',
      slug: 'autonomous-agentic-ai',
      badge: '02 • Autonomous Agents',
      sortOrder: 4,
      tagline: 'From Intelligent Assistance to Autonomous Action.',
      summary:
        'Move beyond passive chatbot prompts. Our agentic systems perceive context, formulate multi-step plans, invoke enterprise tools securely, and execute complex business goals autonomously with audited validation.',
      heroImageMediaPath: '/images/ai_automation/04_autonomous_agentic_workflow_mesh.jpg',
      serviceExternalIds: ['service-ai-ml-integration'],
      techNames: uniqueNormalizedTech(['Python', 'TypeScript', 'PostgreSQL', 'Qdrant', 'Kafka']),
      sections: [
        {
          blockType: 'image-and-text',
          heading: 'Autonomous Multi-Role Agent Swarms',
          imageMediaPath: '/images/ai_automation/04_autonomous_agentic_workflow_mesh.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'Specialized agents collaborate across discovery, verification, calculation, and database writes.',
            },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: 'Private Grounded Domain Context & Knowledge Graph',
          imageMediaPath: '/images/ai_automation/05_neural_knowledge_graph_context.jpg',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'Agents query real-time enterprise ERP, CRM, and SOPs with strict grounding and audit controls.',
            },
            {
              type: 'list',
              listType: 'number',
              items: [
                'Context Perception & Reasoning: Agents analyze unstructured customer inputs, system alerts, and enterprise state to determine the optimal workflow path.',
                'Autonomous Tool Calling: Seamlessly interact with REST APIs, SQL databases, SAP, Salesforce, and microservices under strict permission controls.',
                'Verification & Human Oversight: Every high-stakes financial or operational action triggers automated validation checkpoints with human sign-off escalation.',
              ],
            },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/AIAutomationSection.tsx (Section 02)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Updated absolute zero-hallucination claim cleanly in rich-text note while preserving verbatim UI concepts.',
      _status: 'published',
    },
    {
      externalId: 'solution-ai-enterprise-capabilities',
      title: 'Enterprise AI Operations, Marketing & Engineering Capabilities (a–g)',
      slug: 'enterprise-ai-capabilities-suite',
      badge: '03 • Capabilities (a–g)',
      sortOrder: 5,
      tagline: 'Applied AI across ERP/CRM integrations, IDP, workflow automation, custom agents, predictive intelligence, recommendations, marketing & engineering.',
      summary:
        'Full matrix of CoVision AI automation capabilities (a–g) plus AI Powered Marketing spanning operational software integration, OCR document routing, predictive analytics, and AI-assisted software delivery.',
      heroImageMediaPath: '/images/disciplines/software_engineering.webp',
      serviceExternalIds: ['service-ai-ml-integration', 'service-software-engineering', 'service-data-analytics'],
      techNames: ['Python', 'PyTorch', 'TypeScript', 'PostgreSQL', 'React.js'],
      sections: [
        {
          blockType: 'image-and-text',
          heading: '(a) AI Integration with Business Software',
          imageMediaPath: '/senior_image_catalog/19_API_Gateways_and_Integration/04_bi-directional_sap_and_salesforc.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Connect AI agents with CRM, ERP, HRMS, ticketing systems, databases, and other business applications so they can retrieve information and perform authorised actions.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(b) Intelligent Document Processing',
          imageMediaPath: '/senior_image_catalog/05_Enterprise_AI_and_Robotics/09_autonomous_document_intelligence.jpg',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Create agents that read forms, invoices, reports, and other documents, extract relevant information, validate records, and route items for further processing.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(c) Agentic Workflow Automation',
          imageMediaPath: '/senior_image_catalog/05_Enterprise_AI_and_Robotics/05_autonomous_workflow_robotic_stat.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Connect multiple tasks into a coordinated process. For example, when a customer raises a complaint, AI can classify it, retrieve relevant records, assign it to the right team, and track the next steps.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(d) Custom AI Agents',
          imageMediaPath: '/senior_image_catalog/05_Enterprise_AI_and_Robotics/04_synthetic_intelligence_core_proc.jpg',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Digital assistants designed to perform specific business tasks, such as answering enquiries, finding information, preparing documents, and updating records.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(e) Predictive Intelligence',
          imageMediaPath: '/senior_image_catalog/07_Data_Analytics_and_BI/06_predictive_statistical_forecast_.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'From Insight to Foresight. Anticipate customer behaviour, demand fluctuations, operational risks, and business trends using predictive models and data-driven forecasting.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(f) Personalisation & Recommendation Engines',
          imageMediaPath: '/senior_image_catalog/06_eCommerce_and_Retail/10_commerce_conversion_funnel_telem.jpg',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Make Every Experience More Relevant. Deliver personalised products, content, and service recommendations based on user preferences, behaviour, and contextual data.' },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: 'AI Powered Marketing (Lead Generation & Promotion)',
          imageMediaPath: '/senior_image_catalog/07_Data_Analytics_and_BI/01_financial_bi_telemetry_hub.jpg',
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'AI powered marketing (lead generation, promotion) with algorithmic audience targeting, dynamic creative variation testing, automated outreach sequencing, and cross-channel conversion optimization.' },
            { type: 'list', listType: 'bullet', items: ['Predictive Lead Scoring & Routing', 'Algorithmic Audience Targeting', 'Dynamic Creative Variations Testing', 'Cross-Channel Conversion Optimization'] },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: '(g) AI-Powered Software Engineering',
          imageMediaPath: '/images/disciplines/software_engineering.webp',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Build Smarter. Develop Faster. Use AI to support coding, documentation, testing, code analysis, and application modernisation while keeping engineering quality and human oversight central.' },
            { type: 'list', listType: 'bullet', items: ['Automated Unit Testing & Coverage', 'Legacy System Modernisation', 'Static Code Security & Audits', 'Zero-Debt Architecture Standards'] },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/AIAutomationSection.tsx (Section 03)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Migrated all capabilities a-g + AI Powered Marketing with mapped senior_image_catalog & local assets.',
      _status: 'published',
    },
    {
      externalId: 'solution-delivery-and-engagement-models',
      title: 'Enterprise Cloud Alliances, Delivery Pods & Governance Matrix',
      slug: 'delivery-pods-and-governance-matrix',
      badge: 'TechStackMatrix',
      sortOrder: 6,
      tagline: 'Hyperscaler alliances, dedicated engineering squads, engagement models, and security governance.',
      summary:
        'Captures TechStackMatrix.tsx 3 delivery pillars, 3 engagement models (Turnkey, Dedicated Pod, Modernization Advisory), and 5 compliance protocols. Held as DRAFT pending verification of cloud partner tiers, 99.995% SLA, and 90-day warranty conflict.',
      heroImageMediaPath: '/senior_image_catalog/01_Cloud_and_Datacenter/01_enterprise_datacenter_array.jpg',
      serviceExternalIds: ['service-cloud-infrastructure', 'service-software-engineering'],
      techNames: ['Kubernetes', 'Docker', 'Terraform', 'GitHub Actions', 'AWS CLI', 'Google Cloud Console', 'Azure CLI'],
      metrics: [
        { label: 'Delivery Cadence', value: '14-Day Sprint Cycles' },
        { label: 'Partner Badges (Unverified)', value: 'AWS / Azure / GCP / NVIDIA' },
        { label: 'Claimed Uptime vs Hero', value: '99.995% vs 99.99%' },
        { label: 'Warranty vs Footer', value: '90-Day vs 60-Day' },
      ],
      sections: [
        ...deliveryPillars.map((dp) => ({
          blockType: 'image-and-text',
          heading: `${dp.number}. ${dp.title} — ${dp.subtitle}`,
          imageMediaPath: dp.image,
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: dp.description },
            { type: 'list', listType: 'bullet', items: (dp.highlights || []).map((h) => `${h.title} [${h.badge}]: ${h.detail}`) },
          ]),
        })),
        {
          blockType: 'rich-text',
          sectionId: 'engagement-models',
          heading: '3 Commercial Engagement Models',
          body: buildLexicalDocument(
            engagementModels.flatMap((em) => [
              { type: 'heading', tag: 'h3', text: `${em.title} (${em.tag})` },
              { type: 'paragraph', text: em.description },
              { type: 'list', listType: 'bullet', items: em.features || [] },
            ]),
          ),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/components/TechStackMatrix.tsx',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Contains unverified AWS Advanced / Azure Solutions / GCP Premier / NVIDIA Inception partner tiers, SOC 2 Type II & ISO 27001 claims, 99.995% SLA, and 90-day warranty (conflicting with 60-day in Footer/FAQ).',
      _status: 'draft',
    },
    {
      externalId: 'solution-ecommerce-suite-archive',
      title: '360° eCommerce Suite (Archived Replaced Route)',
      slug: 'ecommerce-suite-archive',
      badge: 'ARCHIVED / OBSOLETE',
      sortOrder: 7,
      tagline: 'Preserved ECOMMERCE_SUITE_DATA offerings replaced by AI & Automation route in App.tsx.',
      summary:
        'Preserves all 5 legacy ECOMMERCE_SUITE_DATA modules (custom storefronts, zero-downtime migration, ERP middleware, 3D/AR visuals, warehouse RFID operations) cleanly in archived draft state.',
      heroImageMediaPath: '/images/ecommerce/enterprise_ecommerce.jpg',
      industryExternalIds: ['industry-ecommerce'],
      techNames: uniqueNormalizedTech(['React.js', 'Next.js', 'Kafka', 'Blender']),
      sections: ecommerceSuite.map((ec, idx) => ({
        blockType: 'image-and-text',
        heading: `${ec.title} — ${ec.subtitle}`,
        imageMediaPath: ec.image,
        mediaPosition: idx % 2 === 0 ? 'left' : 'right',
        body: buildLexicalDocument([
          { type: 'paragraph', text: ec.description },
          { type: 'list', listType: 'bullet', items: ec.capabilities || [] },
          { type: 'paragraph', text: `Referenced Platforms: ${(ec.platforms || []).join(', ')}` },
        ]),
      })),
      visibilityState: 'archived_route',
      sourceComponent: 'src/data/mockData.ts (ECOMMERCE_SUITE_DATA) + src/App.tsx:40',
      verificationStatus: 'OBSOLETE',
      verificationNotes: 'App.tsx line 40 replaced standalone #ecommerce route with #ai ("replaces ecommerce suit as instructed"). Retained strictly as draft archive for zero data loss.',
      _status: 'draft',
    },
  ];

  // Case Studies (3 — ALL unverified -> _status: 'draft')
  const rawCaseStudies = extracted.mockData?.CASE_STUDIES || [];
  const csClientMap = {
    'novapay-global': 'client-novapay-global',
    'puma-omnichannel': 'client-puma',
    'aura-health-ai': 'client-aura-health-ai',
  };
  const csIndustryMap = {
    'novapay-global': 'industry-fintech',
    'puma-omnichannel': 'industry-ecommerce',
    'aura-health-ai': 'industry-healthcare',
  };
  const csOutcomeMap = {
    'novapay-global': ['stat-cs-novapay-latency', 'stat-cs-novapay-uptime', 'stat-cs-novapay-savings'],
    'puma-omnichannel': ['stat-cs-puma-conversion', 'stat-cs-puma-lag', 'stat-cs-puma-rating'],
    'aura-health-ai': ['stat-cs-aura-timecut', 'stat-cs-aura-accuracy', 'stat-cs-aura-hipaa'],
  };

  const caseStudies = rawCaseStudies.map((cs, idx) => ({
    externalId: `cs-${cs.id}`,
    title: cs.headline,
    slug: cs.id,
    sortOrder: idx + 1,
    legacyCategory: cs.industry,
    metricValue: cs.results?.[0]?.metric || '',
    metricLabel: cs.results?.[0]?.label || '',
    summary: String(cs.summary || '').slice(0, 600),
    clientExternalId: csClientMap[cs.id],
    industryExternalId: csIndustryMap[cs.id],
    serviceExternalIds:
      cs.id === 'novapay-global'
        ? ['service-software-engineering', 'service-cloud-infrastructure']
        : cs.id === 'puma-omnichannel'
          ? ['service-app-development', 'service-ux-ui-design']
          : ['service-ai-ml-integration'],
    techNames: uniqueNormalizedTech(cs.technologies),
    outcomeExternalIds: csOutcomeMap[cs.id] || [],
    coverImageMediaPath: cs.image,
    challenge: buildLexicalDocument([{ type: 'paragraph', text: cs.challenge }], `cs.${cs.id}.challenge`),
    architecture: buildLexicalDocument([{ type: 'paragraph', text: cs.solution }], `cs.${cs.id}.architecture`),
    verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
    verificationNotes:
      cs.id === 'novapay-global'
        ? 'Unverified $1.2B daily throughput & $4.2M savings claim; note Strategic Spotlights cites "$1.2B+ Daily Transaction Volume" while early audit doc referenced $4.2B. Client approval required.'
        : 'All case study client attributions, metrics, and compliance claims require written sign-off prior to publishing.',
    seo: {
      metaTitle: `${cs.client}: ${cs.headline}`.slice(0, 120),
      metaDescription: String(cs.summary || '').slice(0, 320),
      canonicalUrl: `/clients/${cs.id}`,
      ogImageMediaPath: cs.image,
    },
    _status: 'draft',
  }));

  // Testimonials (3 — ALL unverified -> _status: 'draft')
  const rawTestimonials = extracted.mockData?.TESTIMONIALS || [];
  const tClientMap = [
    'client-finglobal-technologies',
    'client-synapse-ai-systems',
    'client-logicore-global',
  ];
  const testimonials = rawTestimonials.map((t, idx) => ({
    externalId: `testimonial-${idx + 1}`,
    quote: t.quote,
    authorName: t.author,
    authorRole: t.role,
    companyName: t.company,
    avatarMediaPath: t.avatarUrl,
    clientExternalId: tClientMap[idx],
    serviceExternalId: idx === 0 ? 'service-software-engineering' : idx === 1 ? 'service-cloud-infrastructure' : 'service-ux-ui-design',
    featured: true,
    sortOrder: idx + 1,
    verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
    verificationNotes: `Placeholder executive testimonial profile (${t.author}, ${t.company}) requires verification and written client endorsement; quote #2 also cites deprecated "360° eCommerce Suite".`,
    _status: 'draft',
  }));

  // Pages (Home + 7 SPA subpages + 2 Legal modals + 1 Legacy Archived sections)
  const philosophy = extracted.mockData?.COVISION_PHILOSOPHY || {};
  const aboutDetails = extracted.mockData?.ABOUT_US_DETAILS || {};
  const valueProps = extracted.whyChooseUs?.VALUE_PROPS || [];
  const definingPillars = extracted.livingTech?.DEFINING_PILLARS || [];
  const strategicSpotlights = extracted.pillarClients?.STRATEGIC_SPOTLIGHTS || [];

  const pages = [
    {
      externalId: 'page-home',
      title: 'Home — Living Technology for Modern Enterprises',
      slug: 'home',
      pageType: 'standard',
      summary:
        'Primary CoVision Infotech landing view uniting Living Technology overview, 01–05 Practice Portfolios, Engineering Synergy, Why Choose Us, Executive Proof, and Enterprise Contact scoping.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'Living Technology • Technology, AI & Multimedia Convergence',
          headline: 'Living Technology for Modern Enterprises',
          subheadline:
            'We engineer resilient software, intelligent digital ecosystems, and cloud-native infrastructure that unite technology, commerce, and creativity to drive business agility, innovation, and sustainable growth.',
          primaryCtaLabel: 'Get Started',
          primaryCtaHref: '/contact',
          secondaryCtaLabel: 'Explore Services',
          secondaryCtaHref: '/services',
          mediaPath: '/images/hero/architectural_light_backdrop_2k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'living-technology-intro',
          heading: 'Living Technology: Technology That Connects Business and Creativity',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'A human-centric engineering paradigm combining Deterministic Logic, Autonomous Cognition, and 60fps Sensory Media across continuous delivery pipelines.',
            },
            {
              type: 'list',
              listType: 'bullet',
              items: (philosophy.trifecta || []).map((t) => {
                if (!t?.title || !t?.role || !t?.desc) {
                  throw new Error(`Invalid philosophy.trifecta entry: ${JSON.stringify(t)}`);
                }
                return `${t.title} — ${t.role}: ${t.desc}`;
              }),
            },
          ]),
        },
        {
          blockType: 'image-and-text',
          heading: 'The Synergy: Agile × Scrum × DevOps × AI',
          imageMediaPath: '/images/living/ai_engineering_lifecycle.webp',
          mediaPosition: 'right',
          body: buildLexicalDocument([
            {
              type: 'list',
              listType: 'number',
              items: (philosophy.synergySDLC || []).map((s) => {
                if (!s?.layer || !s?.aiContribution) {
                  throw new Error(`Invalid philosophy.synergySDLC entry: ${JSON.stringify(s)}`);
                }
                return `${s.layer}: ${s.aiContribution}`;
              }),
            },
          ]),
          ctaLabel: 'Explore Living Technology',
          ctaHref: '/living-tech',
        },
        {
          blockType: 'services-grid',
          heading: 'Core Engineering Practices',
          intro: 'Architecture-led delivery across 6 core software, mobile, cloud, data, AI, and design practices.',
          serviceExternalIds: services.map((s) => s.externalId),
        },
        {
          blockType: 'rich-text',
          sectionId: 'why-choose-us',
          heading: 'Why Enterprises Choose CoVision Infotech',
          body: buildLexicalDocument([
            {
              type: 'list',
              listType: 'bullet',
              items: valueProps.map((v) => {
                if (!v?.title || !v?.description) {
                  throw new Error(`Invalid VALUE_PROPS entry: ${JSON.stringify(v)}`);
                }
                return `${v.title}: ${v.description}`;
              }),
            },
          ]),
        },
        {
          blockType: 'statistics',
          heading: 'Open Cloud Architecture Standard',
          statExternalIds: ['stat-proof-open-cloud'],
        },
        {
          blockType: 'cta',
          headline: "Let's engineer your digital next.",
          description: 'Direct architectural scoping desk backed by Mutual NDA readiness.',
          primaryLabel: 'Request Architecture Scope',
          primaryHref: '/contact',
          secondaryLabel: 'Explore AI & Automation',
          secondaryHref: '/ai',
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === home)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Unverified hero stats, client marquee, and placeholder testimonials intentionally omitted from published homepage blocks until owner confirmation.',
      seo: {
        metaTitle: 'CoVision Infotech | Enterprise IT Engineering, SaaS & AI Solutions',
        metaDescription: String(extracted.indexHtml?.metaDescription || '').slice(0, 320),
        canonicalUrl: '/',
        ogImageMediaPath: '/images/banners/services_banner_4k.jpg',
      },
      _status: 'published',
    },
    {
      externalId: 'page-services',
      title: 'Services & Cloud Fabric',
      slug: 'services',
      pageType: 'standard',
      summary: "An evolving suite of solutions tailored to our clients' changing needs and the dynamic demands of modern enterprises.",
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'Services & Cloud Fabric',
          headline: 'Empowering a Better Tomorrow.',
          subheadline:
            "An evolving suite of solutions tailored to our clients' changing needs and the dynamic demands of modern enterprises. By harnessing emerging technologies, advancing development practices, and integrating cutting-edge AI capabilities, we deliver innovative solutions that keep businesses ahead.",
          primaryCtaLabel: 'Explore All 6 Practices',
          primaryCtaHref: '/services',
          secondaryCtaLabel: 'Request Scope',
          secondaryCtaHref: '/contact',
          mediaPath: '/images/banners/services_banner_4k.webp',
        },
        {
          blockType: 'services-grid',
          heading: 'Six Core Engineering Practices',
          intro: 'Comprehensive software engineering, application development, data analytics, cloud infrastructure, AI/ML integration, and UX/UI design.',
          serviceExternalIds: services.map((s) => s.externalId),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === services)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Maps Services banner + ServicesSection (TechStackMatrix partner badges isolated in draft Solution).',
      seo: {
        metaTitle: 'Enterprise Engineering Services & Cloud Fabric | CoVision Infotech',
        metaDescription: 'Explore 6 enterprise IT engineering practices across custom software, mobile apps, data BI, multi-cloud, AI/ML, and CoVision Lattice UX.',
        canonicalUrl: '/services',
        ogImageMediaPath: '/images/banners/services_banner_4k.webp',
      },
      _status: 'published',
    },
    {
      externalId: 'page-saas',
      title: 'SaaS Platforms Suite',
      slug: 'saas',
      pageType: 'standard',
      summary: 'Battle-tested standalone digital platforms engineered for enterprise deployment, telemetry, multi-tenant isolation, and rapid scaling.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'SaaS Platforms Suite',
          headline: 'Proprietary Platforms. Built for Scale.',
          subheadline:
            'Battle-tested standalone digital platforms engineered for sovereign enterprise deployment, live telemetry, multi-tenant isolation, and rapid market scaling with sub-50ms response times.',
          primaryCtaLabel: 'Request Platform Demo',
          primaryCtaHref: '/contact',
          mediaPath: '/images/banners/saas_banner_4k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'saas-industry-overview',
          heading: 'Standalone SaaS Suite & Six Core Industries',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'CoVision Architects design five specialized platforms (CoCommerce™, CogniFlow AI™, CoEdge Fabric™, CoVision Lattice Studio™, DataPulse BI™) tailored across eCommerce, FinTech, Healthcare, Logistics, Media, and Manufacturing.',
            },
            {
              type: 'paragraph',
              text: 'Notice: Individual SaaS product records remain in draft status with internal /saas/<slug> routes while public subdomains and live telemetry benchmarks await owner sign-off.',
            },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === saas)',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Page shell published; linked SaaSProducts remain drafts until subdomain deployment and performance figures are verified.',
      seo: {
        metaTitle: 'Proprietary SaaS Platforms Suite | CoVision Infotech',
        metaDescription: 'Enterprise multi-tenant platforms spanning commerce, AI orchestration, edge fabric, UI systems, and BI telemetry.',
        canonicalUrl: '/saas',
        ogImageMediaPath: '/images/banners/saas_banner_4k.webp',
      },
      _status: 'published',
    },
    {
      externalId: 'page-ai',
      title: 'AI & Automation Practice',
      slug: 'ai',
      pageType: 'standard',
      summary: "Unite Generative AI creativity with autonomous Agentic AI execution tailored to your organization's unique workflows.",
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'AI & Automation Practice',
          headline: 'Transform Intelligence into Business Impact.',
          subheadline:
            "Unite Generative AI creativity with autonomous Agentic AI execution. Engineered to learn your organization's unique workflows, automate mission-critical operations, and deliver measurable enterprise value.",
          primaryCtaLabel: 'Request AI Scoping Session',
          primaryCtaHref: '/contact',
          mediaPath: '/images/banners/ai_banner_master_4k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'ai-practice-matrix',
          heading: 'Three Pillars: Generative AI, Autonomous Agents & Enterprise Capabilities (a–g)',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'Generative AI and AI agents are the two foundational pillars of business-specific AI transformation. By learning and adapting to each organization’s unique processes, workflows, and customer needs, they enable personalized, context-aware solutions that preserve the human touch and distinctive value of every business.',
            },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === ai)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'CaseStudies block omitted from published page until client sign-off.',
      seo: {
        metaTitle: 'Generative & Agentic AI Practice | CoVision Infotech',
        metaDescription: 'Enterprise Generative AI creative pipelines, multi-agent workflow orchestration, IDP, RAG, and AI-powered engineering.',
        canonicalUrl: '/ai',
        ogImageMediaPath: '/images/banners/ai_banner_master_4k.webp',
      },
      _status: 'published',
    },
    {
      externalId: 'page-living-tech',
      title: 'Living Technology Philosophy',
      slug: 'living-tech',
      pageType: 'standard',
      summary: 'Architectural methodology uniting Deterministic Logic, Autonomous Cognition, and 60fps Sensory Media.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'Living Technology Philosophy',
          headline: 'Living Technology: Architecture & Delivery Framework',
          subheadline:
            'CoVision Infotech: Technology That Connects Business and Creativity. Engineering proprietary software products, SaaS platforms, and cloud infrastructure built for evolving business demands.',
          primaryCtaLabel: 'Explore Architecture',
          primaryCtaHref: '/services',
          mediaPath: '/images/banners/living_tech_banner_4k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'living-tech-pillars',
          heading: 'Three Convergence Value Pillars',
          body: buildLexicalDocument([
            {
              type: 'list',
              listType: 'bullet',
              items: [
                'Deterministic Logic: Strongly-typed transactional engineering and fault-tolerant microservices.',
                'Autonomous Cognition: Context-aware agentic pipelines and private enterprise RAG.',
                '60fps Sensory Media: Interactive 3D, WebGL, and kinetic design craft.',
              ],
            },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === living-tech)',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Commented-out 5 DEFINING_PILLARS cards quarantined inside legacy-archived-sections page.',
      seo: {
        metaTitle: 'Living Technology Philosophy | CoVision Infotech',
        metaDescription: 'How CoVision Infotech unites Agile, Scrum, DevOps, and Autonomous AI into resilient enterprise platforms.',
        canonicalUrl: '/living-tech',
        ogImageMediaPath: '/images/banners/living_tech_banner_4k.webp',
      },
      _status: 'published',
    },
    {
      externalId: 'page-clients',
      title: 'Client Ecosystem & Case Studies',
      slug: 'clients',
      pageType: 'standard',
      summary: 'Showcase page for enterprise clients, case studies, and CTO testimonials — held in DRAFT pending owner verification.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'Client Ecosystem & Case Studies',
          headline: 'Enterprise Case Studies & Deployments (Pending Owner Verification)',
          subheadline: 'Showcase of enterprise outcomes across global retail, core FinTech, and clinical AI.',
          mediaPath: '/images/banners/case_studies_banner_4k.webp',
        },
        {
          blockType: 'case-studies',
          heading: 'Case Studies Pending Confirmation',
          intro: 'NovaPay Global, Puma Retail Suite, and Aura Health AI dossiers.',
          caseStudyExternalIds: ['cs-novapay-global', 'cs-puma-omnichannel', 'cs-aura-health-ai'],
        },
        {
          blockType: 'testimonials',
          heading: 'Executive Testimonials Pending Confirmation',
          testimonialExternalIds: ['testimonial-1', 'testimonial-2', 'testimonial-3'],
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === clients)',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Page explicitly held as DRAFT until client logos, case study metrics, and testimonial attributions are approved by leadership.',
      seo: {
        metaTitle: 'Client Ecosystem & Case Studies | CoVision Infotech',
        metaDescription: 'Client engagements across retail, banking, and healthcare (draft pending verification).',
        canonicalUrl: '/clients',
        ogImageMediaPath: '/images/banners/case_studies_banner_4k.webp',
        noIndex: true,
      },
      _status: 'draft',
    },
    {
      externalId: 'page-about',
      title: 'About CoVision Infotech',
      slug: 'about',
      pageType: 'standard',
      summary: 'Corporate identity, sustainable enterprise vision, mission statement, and 6 guiding values.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'About CoVision Infotech',
          headline: 'Engineering Living Technology. Where AI Converges.',
          subheadline:
            'A premier enterprise digital engineering partner. We combine deep systems architecture, cognitive AI agents, and behavioral science design to build software ecosystems that adapt dynamically as enterprises scale.',
          primaryCtaLabel: 'Consult Lead Architect',
          primaryCtaHref: '/contact',
          mediaPath: '/images/banners/about_banner_4k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'vision-mission-values',
          heading: 'Our Vision, Mission & Six Core Values',
          body: buildLexicalDocument([
            { type: 'heading', tag: 'h3', text: 'Our Vision — A Global Leader in Sustainable Solutions' },
            { type: 'paragraph', text: aboutDetails.vision || '' },
            { type: 'heading', tag: 'h3', text: 'Our Mission — Empowering Clients Through Integrated Solutions' },
            { type: 'paragraph', text: aboutDetails.mission || '' },
            { type: 'heading', tag: 'h3', text: 'Our Core Values' },
            {
              type: 'list',
              listType: 'bullet',
              items: (aboutDetails.values || []).map((v) => `${v.title}: ${v.desc}`),
            },
          ]),
        },
        {
          blockType: 'faqs',
          heading: 'Architecture & Methodology FAQs',
          faqExternalIds: ['faq-mock-2', 'faq-mock-4', 'faq-html-1', 'faq-html-2'],
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === about) + AboutUsSection.tsx',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Includes only verified Vision/Mission/Values & descriptive FAQs; SLA/IP/unverified FAQs remain in draft.',
      seo: {
        metaTitle: 'About CoVision Infotech — Vision, Mission & Core Values',
        metaDescription: 'Learn about CoVision Infotech engineering mission, sustainable technology vision, and six core values.',
        canonicalUrl: '/about',
        ogImageMediaPath: '/images/banners/about_banner_4k.webp',
      },
      _status: 'published',
    },
    {
      externalId: 'page-contact',
      title: 'Contact & Enterprise Consultation',
      slug: 'contact',
      pageType: 'standard',
      summary: 'Direct engagement scoping page for senior solutions architects, project requirements, and verified contact@covisioninfotech.com communication.',
      sections: [
        {
          blockType: 'hero',
          eyebrow: 'Enterprise Scoping',
          headline: 'Consult with Lead Enterprise Architects',
          subheadline:
            'Direct line to senior engineers and technical partners. Receive tailored architectural proposals, milestone schedules, and scoping assessments.',
          mediaPath: '/images/banners/contact_banner_4k.webp',
        },
        {
          blockType: 'rich-text',
          sectionId: 'contact-scoping-guide',
          heading: 'Direct Enterprise Scoping Options',
          body: buildLexicalDocument([
            { type: 'paragraph', text: 'Primary Verified Contact Desk: contact@covisioninfotech.com. Telephone lines, physical office street addresses, and 2-hour vs 4-hour SLA commitments remain flagged in CompanyInformation pending owner sign-off.' },
            { type: 'heading', tag: 'h3', text: 'Available Project Enquiry Scopes (12 Categories)' },
            { type: 'list', listType: 'bullet', items: extracted.contactSection?.INQUIRY_OPTIONS || [] },
            { type: 'heading', tag: 'h3', text: 'Target Delivery Timelines' },
            { type: 'list', listType: 'bullet', items: extracted.contactSection?.TIMELINES || [] },
          ]),
        },
      ],
      visibilityState: 'active',
      sourceComponent: 'src/App.tsx (activePage === contact) + ContactSection.tsx',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Omits unverified phone number (+1 415 890-4820), office addresses, and generic social links from public copy.',
      seo: {
        metaTitle: 'Contact Enterprise Solutions Architects | CoVision Infotech',
        metaDescription: 'Initiate an architectural consultation or technical project scoping request with CoVision Infotech.',
        canonicalUrl: '/contact',
        ogImageMediaPath: '/images/banners/contact_banner_4k.webp',
      },
      _status: 'published',
    },
    // Legal Modals Converted into Structured Draft Legal Pages
    {
      externalId: 'page-legal-privacy',
      title: 'Privacy & Data Security Governance',
      slug: 'legal-privacy-policy',
      pageType: 'legal',
      summary: 'Draft Data Security & Privacy Governance clauses extracted from Footer.tsx modal (awaiting counsel/owner sign-off).',
      sections: [
        {
          blockType: 'rich-text',
          sectionId: 'privacy-governance-clauses',
          heading: 'Data Security & Privacy Governance (Draft — Last reviewed: October 2026)',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'IMPORTANT: Migrated directly from Footer.tsx privacy modal into draft status. Requires formal legal counsel verification of SOC 2 Type II, GDPR/CCPA notices, ISO 27001 status, and IP transfer language prior to publication.',
            },
            { type: 'heading', tag: 'h3', text: '100% Intellectual Property (IP) Transfer' },
            { type: 'paragraph', text: 'All source code, bespoke algorithms, design tokens, and deployment scripts produced during client engagements are fully assigned to the client company upon milestone completion.' },
            { type: 'heading', tag: 'h3', text: 'Mutual Non-Disclosure Agreement (MNDA)' },
            { type: 'paragraph', text: 'Every engineering sprint and client communication is guarded by a legally binding bilateral MNDA. Access to client repositories and cloud credentials is strictly air-gapped on a need-to-know basis.' },
            { type: 'heading', tag: 'h3', text: 'Zero-Data Retention on Private AI Pipelines' },
            { type: 'paragraph', text: 'Proprietary business records and LLM prompts processed via our AIaaS integrations are processed in isolated enclaves and never cached or retained to train third-party foundation models.' },
            { type: 'heading', tag: 'h3', text: 'Encryption & Global Compliance' },
            { type: 'paragraph', text: 'All data in transit is encrypted using TLS 1.3, and data at rest is secured via AES-256 encryption. We comply with EU GDPR, California CCPA, and ISO 27001 data governance frameworks.' },
          ]),
        },
      ],
      visibilityState: 'draft_legal',
      sourceComponent: 'src/components/Footer.tsx (legalModalTab === privacy)',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Unreviewed legal terms containing unverified SOC 2 Type II & ISO 27001 compliance statements.',
      seo: {
        metaTitle: 'Privacy & Data Security Governance (Draft) | CoVision Infotech',
        canonicalUrl: '/legal/privacy-policy',
        noIndex: true,
      },
      _status: 'draft',
    },
    {
      externalId: 'page-legal-terms',
      title: 'Enterprise Terms of Service & SLA',
      slug: 'legal-terms-and-sla',
      pageType: 'legal',
      summary: 'Draft Enterprise Terms & SLA clauses extracted from Footer.tsx modal (awaiting counsel/owner sign-off).',
      sections: [
        {
          blockType: 'rich-text',
          sectionId: 'terms-sla-clauses',
          heading: 'Enterprise Terms of Service & SLA (Draft — Last reviewed: October 2026)',
          body: buildLexicalDocument([
            {
              type: 'paragraph',
              text: 'IMPORTANT: Migrated from Footer.tsx terms modal into draft status. Note unresolved conflict: 60-Day Hypercare Warranty vs 90-Day warranty in TechStackMatrix.tsx.',
            },
            { type: 'heading', tag: 'h3', text: '99.99% Cloud Infrastructure SLA' },
            { type: 'paragraph', text: 'Production deployments architected across multi-region cloud clusters and Tier-1 Anycast CDNs guarantee continuous uptime, automated health check failovers, and low latency.' },
            { type: 'heading', tag: 'h3', text: '15-Minute Critical Incident Escalation' },
            { type: 'paragraph', text: 'For Priority 1 (P1) mission-critical outages, our Site Reliability Engineering (SRE) team guarantees response and active investigation within 15 minutes 24/7/365.' },
            { type: 'heading', tag: 'h3', text: '60-Day Complimentary Hypercare Warranty' },
            { type: 'paragraph', text: 'Following production launch, CoVision Infotech provides 60 continuous days of warranty support covering bug remediation, regression resolution, and performance telemetry tuning at zero added charge.' },
            { type: 'heading', tag: 'h3', text: 'Transparent Sprint Cadence' },
            { type: 'paragraph', text: 'All deliverables operate under structured bi-weekly Agile sprint intervals with documented burn-down charts, code reviews, and staging demo approvals prior to main branch merge.' },
          ]),
        },
      ],
      visibilityState: 'draft_legal',
      sourceComponent: 'src/components/Footer.tsx (legalModalTab === terms)',
      verificationStatus: 'NEEDS_OWNER_CONFIRMATION',
      verificationNotes: 'Contains unverified 99.99% SLA, 15-min P1 SLA, and 60-day vs 90-day warranty conflict.',
      seo: {
        metaTitle: 'Enterprise Terms & SLA (Draft) | CoVision Infotech',
        canonicalUrl: '/legal/terms-and-sla',
        noIndex: true,
      },
      _status: 'draft',
    },
    // Archived & Commented Legacy Components Preserved Losslessly as Draft
    {
      externalId: 'page-legacy-archived-sections',
      title: 'Archived & Commented Legacy UI Sections',
      slug: 'archive-legacy-sections',
      pageType: 'archive',
      summary:
        'Preserves commented Hero.tsx obsidian globe poster/video metadata, commented LivingTechnologySection 5 DEFINING_PILLARS, and commented PillarClientsSection 3 STRATEGIC_SPOTLIGHTS.',
      sections: [
        {
          blockType: 'video',
          heading: 'Archived Dark Obsidian Globe Hero (Hero.tsx)',
          fallbackVideoUrl: '/globe.mp4',
          posterImageMediaPath: '/globe_poster.webp',
          caption: 'Commented backup hero in App.tsx. Note /globe.mp4 (7.444 MiB) excluded from CMS Media image gate; poster frame preserved in MinIO.',
        },
        ...definingPillars.map((p) => ({
          blockType: 'image-and-text',
          heading: `[Commented DEFINING_PILLARS ${p.number}] ${p.title} — ${p.subtitle}`,
          imageMediaPath: p.image,
          mediaPosition: 'left',
          body: buildLexicalDocument([
            { type: 'paragraph', text: `${p.tagline} — ${p.summary}` },
            { type: 'list', listType: 'bullet', items: p.bullets || [] },
          ]),
        })),
        ...strategicSpotlights.map((s) => ({
          blockType: 'image-and-text',
          heading: `[Commented STRATEGIC_SPOTLIGHTS] ${s.client}: ${s.headline}`,
          imageMediaPath: s.image,
          mediaPosition: 'right',
          body: buildLexicalDocument([
            { type: 'paragraph', text: `${s.summary} (Impact: ${s.impact}; Claim: ${s.verifiedTag})` },
            { type: 'list', listType: 'bullet', items: s.architecture || [] },
          ]),
        })),
      ],
      visibilityState: 'hidden_commented',
      sourceComponent: 'Hero.tsx + LivingTechnologySection.tsx (DEFINING_PILLARS) + PillarClientsSection.tsx (STRATEGIC_SPOTLIGHTS)',
      verificationStatus: 'OBSOLETE',
      verificationNotes: 'Hidden/commented source variants preserved purely for archival parity; includes conflicting $1.2B vs $4.2B and 4.2M shopper claims.',
      seo: {
        metaTitle: 'Archived Legacy Sections | CoVision Infotech',
        noIndex: true,
      },
      _status: 'draft',
    },
  ];

  const homepage = {
    heroBadge: 'Living Technology • Technology, AI & Multimedia Convergence',
    heroHeadline: 'Living Technology for Modern Enterprises',
    heroSubheadline:
      'We engineer resilient software, intelligent digital ecosystems, and cloud-native infrastructure that unite technology, commerce, and creativity to drive business agility, innovation, and sustainable growth.',
    primaryCtaLabel: 'Get Started',
    primaryCtaHref: '/contact',
    assurances: [
      { label: 'Enterprise Software & SaaS Platforms' },
      { label: 'Autonomous AI & Cloud Infrastructure' },
      { label: 'Agile × Scrum × DevOps × AI Delivery' },
    ],
    featuredServiceExternalIds: services.map((s) => s.externalId),
    featuredProductExternalIds: [],
    featuredCaseStudyExternalIds: [],
    heroStatExternalIds: [],
    sections: pages[0].sections,
    seo: {
      metaTitle: 'CoVision Infotech | Enterprise IT Engineering, SaaS & AI Solutions',
      metaDescription: String(extracted.indexHtml?.metaDescription || '').slice(0, 320),
      canonicalUrl: '/',
      ogImageMediaPath: '/images/banners/services_banner_4k.jpg',
    },
  };

  // Safe Redirect Compatibility Rules (hash URLs aren't sent to HTTP servers, so document SPA path aliases only)
  const redirects = [
    {
      externalId: 'redir-ecommerce',
      sourcePath: '/ecommerce',
      destinationUrl: '/ai',
      statusCode: '301',
      isActive: true,
      note: 'Legacy eCommerce suite path replaced by AI & Automation practice per src/App.tsx:40.',
    },
    {
      externalId: 'redir-ecommerce-suite',
      sourcePath: '/ecommerce-suite',
      destinationUrl: '/ai',
      statusCode: '301',
      isActive: true,
      note: 'Legacy eCommerce suite alias replaced by AI & Automation practice per src/App.tsx:40.',
    },
    {
      externalId: 'redir-living-technology',
      sourcePath: '/living-technology',
      destinationUrl: '/living-tech',
      statusCode: '301',
      isActive: true,
      note: 'Friendly URL alias normalized to /living-tech.',
    },
  ];

  const result = {
    services,
    solutions,
    saasProducts,
    industries,
    caseStudies,
    testimonials,
    pages,
    redirects,
    homepage,
  };

  // Strict serialization guard: never emit literal undefined, NaN, or [object Object]
  JSON.stringify(result, (key, val) => {
    if (typeof val === 'string' && /\bundefined\b|\bNaN\b|\[object Object\]/.test(val)) {
      throw new Error(`Malformed serialized CMS catalog string at key "${key}": ${val.slice(0, 140)}`);
    }
    return val;
  });

  return result;
}
