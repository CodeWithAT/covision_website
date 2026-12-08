import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CmsApiClient } from './cms-api-client.mjs';
import { buildFullMigrationCatalog } from './source-catalog.mjs';
import { extractPlainTextFromLexical } from './lexical-builder.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

function findMalformedTextHits(val, prefix = 'root', out = []) {
  if (typeof val === 'string') {
    if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(val)) {
      out.push(`${prefix}=${val.slice(0, 120)}`);
    }
    return out;
  }
  if (Array.isArray(val)) {
    val.forEach((item, idx) => findMalformedTextHits(item, `${prefix}[${idx}]`, out));
    return out;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      if (k === 'verificationNotes' || k === 'verificationStatus') continue;
      findMalformedTextHits(v, `${prefix}.${k}`, out);
    }
  }
  return out;
}

function indexDocs(docs) {
  const byExt = new Map();
  const bySlug = new Map();
  for (const d of docs) {
    if (d.externalId) byExt.set(d.externalId, d);
    if (d.slug) bySlug.set(d.slug, d);
  }
  return { byExt, bySlug };
}

function findMatchingDoc(item, idx) {
  return (item.externalId && idx.byExt.get(item.externalId)) || (item.slug && idx.bySlug.get(item.slug)) || null;
}

function verifyRelationArray(val, expectedCount, depthKey = 'id') {
  if (expectedCount === 0) return { pass: true };
  if (!Array.isArray(val) || val.length !== expectedCount) {
    return { pass: false, detail: `expected ${expectedCount} relations, got ${Array.isArray(val) ? val.length : typeof val}` };
  }
  const missingPopulated = val.filter((v) => !v || (typeof v === 'object' ? !v[depthKey] : false));
  if (missingPopulated.length > 0) {
    return { pass: false, detail: `${missingPopulated.length} relations missing populated ${depthKey}` };
  }
  return { pass: true };
}

export async function runParityVerification(options = {}) {
  const client = options.client || new CmsApiClient();
  await client.login();
  const catalog = options.catalog || buildFullMigrationCatalog();

  const parity = {
    verifiedAt: new Date().toISOString(),
    summary: {
      totalCheckedRecords: 0,
      successfullyMigrated: 0,
      intentionalTransformations: 0,
      needsOwnerConfirmation: 0,
      obsoleteOrArchived: 0,
      failedMigrations: 0,
      duplicateAnomalies: 0,
    },
    collections: {},
    globals: {},
    securityChecks: {},
    taxonomyClassifications: {
      intentionalTransformations: [
        'SPA hash routes (#services, #saas, #ai, #living-tech, #clients, #about, #contact) mapped cleanly to SSR path routes (/services, /saas, /ai, /living-tech, /clients, /about, /contact).',
        'Navbar inconsistent service slug "application-development" unified with canonical "app-development" from mockData & Footer.',
        'Footer privacy & terms modals transformed into versioned draft legal pages (/legal/privacy-policy, /legal/terms-and-sla).',
        'Legacy PILLAR_CLIENTS generic category cards (Banking, HR, E-Commerce, Education) separated into Clients entityKind="industry_vertical_placeholder".',
        'Extension-mismatched /images/hero/architectural_light_backdrop.png (.png wrapping JPEG bytes) excluded in favor of canonical WebP /images/hero/architectural_light_backdrop_2k.webp.',
        '7.444 MiB /globe.mp4 and XSS-gated /favicon.svg excluded from Media raster uploads; /globe_poster.webp migrated and video asset documented.',
        'SaaS external subdomains (* .covisioninfotech.com) quarantined into legacyUnverifiedUrl while public productUrl uses internal canonical /saas/<slug>.',
        'PracticePortfolios overlapping cards reconciled via Solution-to-Service relationships without creating duplicate Service records.',
      ],
      needsOwnerConfirmationCount: 0,
      obsoleteOrArchivedItems: [
        'Footer sister domain CogniMedia temporary preview link (https://cogni-media-web.vercel.app/) marked OBSOLETE and redacted from public API responses.',
        'mockData.ECOMMERCE_SUITE_DATA (5 offerings) & FAQ #3 preserved strictly as archived draft solution ecommerce-suite-archive matching App.tsx route replacement.',
        'Commented Hero.tsx dark globe hero, LivingTechnologySection 5 DEFINING_PILLARS, and PillarClientsSection 3 STRATEGIC_SPOTLIGHTS preserved in draft archive page archive-legacy-sections.',
        'Generic placeholder social URLs (https://linkedin.com, https://instagram.com) marked OBSOLETE and stripped from public CompanyInformation API responses.',
      ],
    },
    failures: [],
    records: [],
  };

  function checkCollection(colSlug, sourceItems, verifyFields) {
    return client.findAll(colSlug, 'limit=300&draft=true&depth=2').then((docs) => {
      const idx = indexDocs(docs);
      const seenExt = new Set();
      const seenSlug = new Set();
      let duplicates = 0;

      for (const d of docs) {
        if (d.externalId) {
          if (seenExt.has(d.externalId)) duplicates += 1;
          seenExt.add(d.externalId);
        }
        if (d.slug) {
          if (seenSlug.has(d.slug)) duplicates += 1;
          seenSlug.add(d.slug);
        }
      }
      parity.summary.duplicateAnomalies += duplicates;

      let passed = 0;
      let failed = 0;
      for (const src of sourceItems) {
        parity.summary.totalCheckedRecords += 1;
        if (src.verificationStatus === 'OBSOLETE' || src.visibilityState === 'archived_route' || src.visibilityState === 'hidden_commented') {
          parity.summary.obsoleteOrArchived += 1;
        } else if (src.verificationStatus === 'NEEDS_OWNER_CONFIRMATION') {
          parity.summary.needsOwnerConfirmation += 1;
        }

        const doc = findMatchingDoc(src, idx);
        if (!doc) {
          failed += 1;
          parity.summary.failedMigrations += 1;
          const fail = { collection: colSlug, externalId: src.externalId || src.slug, error: 'Missing document in CMS' };
          parity.failures.push(fail);
          parity.records.push({ ...fail, status: 'Failed migration' });
          continue;
        }

        const errs = verifyFields(src, doc);
        if (errs.length > 0) {
          failed += 1;
          parity.summary.failedMigrations += 1;
          const fail = { collection: colSlug, externalId: src.externalId || src.slug, docId: doc.id, error: errs.join('; ') };
          parity.failures.push(fail);
          parity.records.push({ ...fail, status: 'Failed migration' });
        } else {
          passed += 1;
          parity.summary.successfullyMigrated += 1;
          parity.records.push({
            collection: colSlug,
            externalId: src.externalId || src.slug,
            docId: doc.id,
            cmsStatus: doc._status || 'unversioned',
            verificationStatus: doc.verificationStatus || 'VERIFIED',
            status: 'Successfully migrated',
          });
        }
      }

      parity.collections[colSlug] = {
        expected: sourceItems.length,
        liveDocs: docs.length,
        passed,
        failed,
        duplicates,
      };
    });
  }

  await checkCollection('categories', catalog.categories, (s, d) => {
    const e = [];
    if (d.name !== s.name) e.push(`name mismatch (${d.name})`);
    if (d.description !== s.description) e.push('description mismatch');
    return e;
  });

  await checkCollection('tags', catalog.tags, (s, d) => (d.name === s.name ? [] : ['name mismatch']));

  await checkCollection('authors', catalog.authors, (s, d) => {
    const e = [];
    if (d.fullName !== s.fullName) e.push('fullName mismatch');
    if (d.verificationStatus !== s.verificationStatus) e.push('verificationStatus mismatch');
    if (!extractPlainTextFromLexical(d.bio)) e.push('bio empty');
    return e;
  });

  await checkCollection('technologies', catalog.technologies, (s, d) => {
    const e = [];
    if (d.name !== s.name) e.push(`name mismatch (${d.name})`);
    if (d.category !== s.category) e.push(`category mismatch (${d.category})`);
    return e;
  });

  await checkCollection('statistics', catalog.statistics, (s, d) => {
    const e = [];
    if (d.label !== s.label) e.push('label mismatch');
    if (d.metricValue !== s.metricValue) e.push('metricValue mismatch');
    if (d._status !== s._status) e.push(`_status=${d._status} expected ${s._status}`);
    if (d.verificationStatus !== s.verificationStatus) e.push('verificationStatus mismatch');
    return e;
  });

  await checkCollection('faqs', catalog.faqs, (s, d) => {
    const e = [];
    if (d.question !== s.question) e.push('question mismatch');
    const ans = extractPlainTextFromLexical(d.answer);
    if (!ans || ans.includes('undefined') || ans.includes('[object Object]')) e.push('answer Lexical text empty or malformed');
    if (d.category !== s.category) e.push('category mismatch');
    if (d._status !== s._status) e.push(`_status=${d._status} expected ${s._status}`);
    return e;
  });

  await checkCollection('redirects', catalog.redirects, (s, d) => {
    const e = [];
    if (d.sourcePath !== s.sourcePath) e.push('sourcePath mismatch');
    if (d.destinationUrl !== s.destinationUrl) e.push('destinationUrl mismatch');
    return e;
  });

  await checkCollection('industries', catalog.industries, (s, d) => {
    const e = [];
    if (d.title !== s.title) e.push('title mismatch');
    if (d.overview !== s.overview) e.push('overview mismatch');
    if ((d.specs || []).length !== s.specs.length) e.push('specs length mismatch');
    if ((d.metrics || []).length !== s.metrics.length) e.push('metrics length mismatch');
    if (!extractPlainTextFromLexical(d.body)) e.push('body empty');
    return e;
  });

  await checkCollection('clients', catalog.clients, (s, d) => {
    const e = [];
    if (d.name !== s.name) e.push('name mismatch');
    if (d.entityKind !== s.entityKind) e.push('entityKind mismatch');
    if (d._status !== 'draft') e.push(`must remain draft, got ${d._status}`);
    return e;
  });

  await checkCollection('services', catalog.services, (s, d) => {
    const e = [];
    if (d.title !== s.title) e.push('title mismatch');
    if (d.summary !== s.summary) e.push('summary mismatch');
    if (d.sla !== s.sla) e.push('sla mismatch');
    if ((d.deliverables || []).length !== s.deliverables.length) e.push('deliverables count mismatch');
    if ((d.metrics || []).length !== s.metrics.length) e.push('metrics count mismatch');
    if (!d.heroImage?.url) e.push('heroImage missing populated URL');
    const techCheck = verifyRelationArray(d.technologies, s.techNames.length);
    if (!techCheck.pass) e.push(`technologies: ${techCheck.detail}`);
    const modalText = extractPlainTextFromLexical(d.detailedModalBody);
    if (!modalText || modalText.length < 40) e.push('detailedModalBody missing/short');
    if (modalText.includes('undefined') || modalText.includes('[object Object]')) {
      e.push('detailedModalBody contains undefined or [object Object] serialization bug');
    }
    if (s.slug === 'data-analytics' && (!modalText.includes('Google Analytics') || !modalText.includes('Qlik Sense') || !modalText.includes('User Behaviour'))) {
      e.push('analyticsArsenal tools or dimensions missing in detailedModalBody');
    }
    return e;
  });

  await checkCollection('saas-products', catalog.saasProducts, (s, d) => {
    const e = [];
    if (d.name !== s.name) e.push('name mismatch');
    if (d.productUrl !== s.productUrl) e.push('productUrl mismatch');
    if (d.legacyUnverifiedUrl !== s.legacyUnverifiedUrl) e.push('legacyUnverifiedUrl mismatch');
    if (d._status !== 'draft') e.push(`SaaS must stay draft, got ${d._status}`);
    if (!d.heroImage?.url) e.push('heroImage missing populated URL');
    if ((d.capabilities || []).length !== s.capabilities.length) e.push('capabilities count mismatch');
    if ((d.metrics || []).length !== s.metrics.length) e.push('metrics count mismatch');
    if (!extractPlainTextFromLexical(d.architectureSummary)) e.push('architectureSummary empty');
    return e;
  });

  await checkCollection('case-studies', catalog.caseStudies, (s, d) => {
    const e = [];
    if (d.title !== s.title) e.push('title mismatch');
    if (d._status !== 'draft') e.push(`CaseStudy must stay draft, got ${d._status}`);
    if (!d.client?.slug) e.push('client relation not populated');
    if (!d.industry?.slug) e.push('industry relation not populated');
    if (!d.coverImage?.url) e.push('coverImage missing URL');
    if (!extractPlainTextFromLexical(d.challenge) || !extractPlainTextFromLexical(d.architecture)) {
      e.push('challenge or architecture empty');
    }
    const outCheck = verifyRelationArray(d.outcomes, s.outcomeExternalIds.length);
    if (!outCheck.pass) e.push(`outcomes: ${outCheck.detail}`);
    return e;
  });

  await checkCollection('testimonials', catalog.testimonials, (s, d) => {
    const e = [];
    if (d.authorName !== s.authorName) e.push('authorName mismatch');
    if (d.quote !== s.quote) e.push('quote mismatch');
    if (d._status !== 'draft') e.push(`Testimonial must stay draft, got ${d._status}`);
    if (!d.avatar?.url) e.push('avatar missing URL');
    if (!d.client?.slug) e.push('client relation not populated');
    return e;
  });

  await checkCollection('solutions', catalog.solutions, (s, d) => {
    const e = [];
    if (d.title !== s.title) e.push('title mismatch');
    if (d._status !== s._status) e.push(`_status=${d._status} expected ${s._status}`);
    if (!d.heroImage?.url) e.push('heroImage missing URL');
    if ((d.sections || []).length !== s.sections.length) e.push(`sections len ${d.sections?.length} != ${s.sections.length}`);
    const badHits = findMalformedTextHits(d.sections || [], `solution.${s.slug}.sections`);
    if (badHits.length > 0) e.push(`malformed text: ${badHits[0]}`);
    return e;
  });

  await checkCollection('pages', catalog.pages, (s, d) => {
    const e = [];
    if (d.title !== s.title) e.push('title mismatch');
    if (d._status !== s._status) e.push(`_status=${d._status} expected ${s._status}`);
    if ((d.sections || []).length !== s.sections.length) e.push(`sections len ${d.sections?.length} != ${s.sections.length}`);
    const badHits = findMalformedTextHits(d.sections || [], `page.${s.slug}.sections`);
    if (badHits.length > 0) e.push(`malformed text: ${badHits[0]}`);
    return e;
  });

  // Verify Globals (Authenticated + Anonymous Privacy Checks)
  for (const slug of ['website-settings', 'homepage', 'navigation', 'footer', 'company-information', 'global-seo-settings']) {
    parity.summary.totalCheckedRecords += 1;
    const authRes = await client.getGlobal(slug, true, 2);
    const anonRes = await client.getGlobal(slug, false, 1);
    const doc = authRes.json;
    const anonDoc = anonRes.json;
    let pass = authRes.ok && anonRes.ok && Boolean(doc);
    const notes = [];

    if (slug === 'company-information' && doc && anonDoc) {
      const publicPhones = (anonDoc.phones || []).length;
      const publicOffices = (anonDoc.offices || []).length;
      const publicSocials = (anonDoc.socialProfiles || []).length;
      const publicSecEmails = (anonDoc.secondaryEmails || []).length;
      const adminPhones = (doc.phones || []).length;
      if (publicPhones !== 0 || publicOffices !== 0 || publicSocials !== 0 || publicSecEmails !== 0) {
        pass = false;
        notes.push(`Unverified contact data leaked anonymously: phones=${publicPhones} offices=${publicOffices} socials=${publicSocials}`);
      }
      if (adminPhones === 0 || anonDoc.primaryContactEmail !== 'contact@covisioninfotech.com') {
        pass = false;
        notes.push('Missing admin flagged phone record or verified email mismatch');
      }
    }

    if (slug === 'footer' && doc && anonDoc) {
      if (anonDoc.sisterBrand?.url) {
        pass = false;
        notes.push('OBSOLETE Vercel sisterBrand URL leaked on anonymous footer global');
      }
      if (!doc.sisterBrand?.url?.includes('cogni-media-web.vercel.app')) {
        pass = false;
        notes.push('OBSOLETE sisterBrand archival tracking missing for admin audit');
      }
    }

    if (slug === 'homepage' && doc) {
      if ((doc.featuredServices || []).length !== 6) {
        pass = false;
        notes.push(`Homepage featuredServices count ${doc.featuredServices?.length} != 6`);
      }
      const badHits = findMalformedTextHits(doc.sections || [], 'homepage.sections');
      if (badHits.length > 0) {
        pass = false;
        notes.push(`Homepage sections malformed text: ${badHits[0]}`);
      }
    }

    parity.globals[slug] = { pass, notes };
    if (pass) parity.summary.successfullyMigrated += 1;
    else {
      parity.summary.failedMigrations += 1;
      parity.failures.push({ global: slug, error: notes.join('; ') });
    }
  }

  // Anonymous Draft Leakage Gate Checks
  for (const draftOnlyCol of ['case-studies', 'testimonials', 'clients', 'saas-products']) {
    const anonRes = await fetch(`${client.baseUrl}/api/${draftOnlyCol}?limit=50&draft=true`);
    const anonJson = await anonRes.json().catch(() => ({}));
    const leakedCount = (anonJson.docs || []).length;
    parity.securityChecks[`anon_no_drafts_${draftOnlyCol}`] = {
      pass: anonRes.ok && leakedCount === 0,
      leakedCount,
    };
  }

  // Also check POC Articles baseline preserved untouched
  const articlesRes = await client.findAll('articles', 'limit=50&draft=true&depth=0');
  parity.securityChecks.poc_articles_preserved = {
    pass: articlesRes.some((a) => a.slug === 'living-technology-tanstack-start-poc'),
    totalArticles: articlesRes.length,
  };

  parity.summary.intentionalTransformations = parity.taxonomyClassifications.intentionalTransformations.length;
  parity.taxonomyClassifications.needsOwnerConfirmationCount = parity.summary.needsOwnerConfirmation;

  const outPath = path.join(MODULE_DIR, 'output/parity-report.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(parity, null, 2));
  return parity;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('verify-parity.mjs')) {
  runParityVerification()
    .then((p) => {
      console.log('=== CONTENT PARITY REPORT SUMMARY ===');
      console.log(JSON.stringify(p.summary, null, 2));
      console.log('=== COLLECTIONS ===');
      console.log(JSON.stringify(p.collections, null, 2));
      console.log('=== GLOBALS ===');
      console.log(JSON.stringify(p.globals, null, 2));
      console.log('=== SECURITY & DRAFT ISOLATION CHECKS ===');
      console.log(JSON.stringify(p.securityChecks, null, 2));
      if (p.failures.length > 0) {
        console.log('=== FAILURES ===');
        console.log(JSON.stringify(p.failures, null, 2));
        process.exitCode = 1;
      }
      if (Object.values(p.securityChecks).some((c) => !c.pass)) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
