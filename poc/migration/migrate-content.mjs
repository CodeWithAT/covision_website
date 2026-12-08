import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CmsApiClient, redactSensitiveText } from './cms-api-client.mjs';
import { buildFullMigrationCatalog } from './source-catalog.mjs';
import { validateLexicalDocument } from './lexical-builder.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

function chunkArray(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

export function resolveRefsDeep(value, context) {
  if (Array.isArray(value)) {
    return value.map((item) => resolveRefsDeep(item, context));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }

  // Preserve Lexical AST untouched except verifying safety
  if (value.root && value.root.type === 'root') {
    const check = validateLexicalDocument(value);
    if (!check.valid) {
      throw new Error(`Invalid Lexical AST detected: ${check.error}`);
    }
    return value;
  }

  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === 'mediaPath') {
      if (v) out.media = context.getMediaId(v);
      continue;
    }
    if (k.endsWith('MediaPath')) {
      const targetKey = k.slice(0, -'MediaPath'.length);
      if (v) out[targetKey] = context.getMediaId(v);
      continue;
    }
    if (k === 'techNames') {
      out.technologies = context.resolveIds('technologies', v, true);
      continue;
    }
    if (k === 'serviceExternalIds') {
      out.services = context.resolveIds('services', v);
      continue;
    }
    if (k === 'serviceExternalId') {
      if (v) out.service = context.resolveId('services', v);
      continue;
    }
    if (k === 'industryExternalIds') {
      out.industries = context.resolveIds('industries', v);
      continue;
    }
    if (k === 'industryExternalId') {
      if (v) out.industry = context.resolveId('industries', v);
      continue;
    }
    if (k === 'clientExternalId') {
      if (v) out.client = context.resolveId('clients', v);
      continue;
    }
    if (k === 'outcomeExternalIds') {
      out.outcomes = context.resolveIds('statistics', v);
      continue;
    }
    if (k === 'caseStudyExternalIds') {
      out.caseStudies = context.resolveIds('case-studies', v);
      continue;
    }
    if (k === 'testimonialExternalIds') {
      out.testimonials = context.resolveIds('testimonials', v);
      continue;
    }
    if (k === 'faqExternalIds') {
      out.faqs = context.resolveIds('faqs', v);
      continue;
    }
    if (k === 'statExternalIds') {
      out.items = context.resolveIds('statistics', v);
      continue;
    }
    if (k === 'featuredServiceExternalIds') {
      out.featuredServices = context.resolveIds('services', v);
      continue;
    }
    if (k === 'featuredProductExternalIds') {
      out.featuredProducts = context.resolveIds('saas-products', v);
      continue;
    }
    if (k === 'featuredCaseStudyExternalIds') {
      out.featuredCaseStudies = context.resolveIds('case-studies', v);
      continue;
    }
    if (k === 'heroStatExternalIds') {
      out.heroStats = context.resolveIds('statistics', v);
      continue;
    }
    if (k === 'relatedCaseStudyExternalIds') {
      // Deferred to post-pass after case-studies exist unless already resolved
      if (context.deferCaseStudyLinks) continue;
      out.relatedCaseStudies = context.resolveIds('case-studies', v);
      continue;
    }

    out[k] = resolveRefsDeep(v, context);
  }
  return out;
}

export async function runContentMigration(options = {}) {
  const dryRun = Boolean(options.dryRun);
  const mode = options.mode === 'update' ? 'update' : 'import';
  const batchSize = Math.max(1, Number(options.batchSize || 15));
  const catalog = options.catalog || buildFullMigrationCatalog();

  const client = options.client || new CmsApiClient();
  let loggedIn = false;
  if (!dryRun) {
    await client.login();
    loggedIn = true;
  } else {
    try {
      await client.login();
      loggedIn = true;
    } catch {
      loggedIn = false;
    }
  }

  // Build media index from live CMS media
  const mediaByPath = new Map();
  if (loggedIn) {
    const mediaDocs = await client.findAll('media', 'limit=300&depth=0');
    for (const doc of mediaDocs) {
      if (doc.sourcePath) mediaByPath.set(doc.sourcePath, doc.id);
      if (Array.isArray(doc.aliasPaths)) {
        for (const a of doc.aliasPaths) {
          if (a?.path) mediaByPath.set(a.path, doc.id);
        }
      }
    }
  }

  // Registry: collection -> Map(externalId/slug/nameLower -> id)
  const idMaps = {
    categories: new Map(),
    tags: new Map(),
    authors: new Map(),
    technologies: new Map(),
    statistics: new Map(),
    faqs: new Map(),
    redirects: new Map(),
    industries: new Map(),
    clients: new Map(),
    services: new Map(),
    'saas-products': new Map(),
    'case-studies': new Map(),
    testimonials: new Map(),
    solutions: new Map(),
    pages: new Map(),
  };

  if (loggedIn) {
    for (const col of Object.keys(idMaps)) {
      const existing = await client.findAll(col, 'limit=300&draft=true&depth=0');
      for (const doc of existing) {
        if (doc.externalId) idMaps[col].set(`ext:${doc.externalId}`, doc.id);
        if (doc.slug) idMaps[col].set(`slug:${doc.slug}`, doc.id);
        if (doc.sourcePath) idMaps[col].set(`path:${doc.sourcePath}`, doc.id);
        if (doc.name) idMaps[col].set(`name:${String(doc.name).toLowerCase()}`, doc.id);
      }
    }
  }

  const refContext = {
    deferCaseStudyLinks: true,
    getMediaId(rawPath) {
      const cleanPath = String(rawPath).split('?')[0];
      if (dryRun && !loggedIn) return -1;
      const found = mediaByPath.get(cleanPath);
      if (!found) {
        if (dryRun) return -1;
        throw new Error(`Broken media reference: CMS media record not found for "${cleanPath}"`);
      }
      return found;
    },
    resolveId(collection, key, byName = false) {
      if (dryRun && !loggedIn) return -1;
      const map = idMaps[collection];
      if (!map) throw new Error(`Unknown collection map "${collection}"`);
      const id =
        map.get(`ext:${key}`) ||
        map.get(`slug:${key}`) ||
        (byName ? map.get(`name:${String(key).toLowerCase()}`) : undefined);
      if (!id) {
        if (dryRun) return -1;
        throw new Error(`Missing relational target in "${collection}" for key "${key}"`);
      }
      return id;
    },
    resolveIds(collection, keys = [], byName = false) {
      return (keys || []).map((k) => refContext.resolveId(collection, k, byName));
    },
  };

  const report = {
    mode,
    dryRun,
    batchSize,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    collections: {},
    globals: {},
    totals: {
      planned: 0,
      created: 0,
      updated: 0,
      skippedExisting: 0,
      wouldCreate: 0,
      wouldUpdate: 0,
      failed: 0,
    },
    failures: [],
  };

  async function syncCollection(collection, items) {
    const colStats = {
      planned: items.length,
      created: 0,
      updated: 0,
      skippedExisting: 0,
      wouldCreate: 0,
      wouldUpdate: 0,
      failed: 0,
    };
    report.collections[collection] = colStats;
    report.totals.planned += items.length;

    const batches = chunkArray(items, batchSize);
    for (const batch of batches) {
      for (const rawItem of batch) {
        const lookupKey = rawItem.externalId
          ? `ext:${rawItem.externalId}`
          : rawItem.slug
            ? `slug:${rawItem.slug}`
            : rawItem.sourcePath
              ? `path:${rawItem.sourcePath}`
              : null;
        const existingId =
          (lookupKey && idMaps[collection].get(lookupKey)) ||
          (rawItem.slug && idMaps[collection].get(`slug:${rawItem.slug}`)) ||
          (rawItem.sourcePath && idMaps[collection].get(`path:${rawItem.sourcePath}`)) ||
          null;

        let payload;
        try {
          payload = resolveRefsDeep(rawItem, refContext);
        } catch (err) {
          colStats.failed += 1;
          report.totals.failed += 1;
          report.failures.push({
            collection,
            externalId: rawItem.externalId || rawItem.slug || rawItem.sourcePath,
            stage: 'reference_resolution',
            error: redactSensitiveText(err?.message || err),
          });
          continue;
        }

        if (dryRun) {
          if (existingId && mode === 'import') {
            colStats.skippedExisting += 1;
            report.totals.skippedExisting += 1;
          } else if (existingId && mode === 'update') {
            colStats.wouldUpdate += 1;
            report.totals.wouldUpdate += 1;
          } else {
            colStats.wouldCreate += 1;
            report.totals.wouldCreate += 1;
          }
          continue;
        }

        if (existingId) {
          if (mode === 'import') {
            colStats.skippedExisting += 1;
            report.totals.skippedExisting += 1;
            continue;
          }
          const res = await client.updateById(collection, existingId, payload);
          if (!res.ok) {
            colStats.failed += 1;
            report.totals.failed += 1;
            report.failures.push({
              collection,
              externalId: rawItem.externalId || rawItem.slug,
              status: res.status,
              stage: 'update',
              error: redactSensitiveText(JSON.stringify(res.json)),
            });
            continue;
          }
          colStats.updated += 1;
          report.totals.updated += 1;
          continue;
        }

        const createRes = await client.create(collection, payload);
        if (!createRes.ok || !createRes.json?.doc?.id) {
          colStats.failed += 1;
          report.totals.failed += 1;
          report.failures.push({
            collection,
            externalId: rawItem.externalId || rawItem.slug || rawItem.sourcePath,
            status: createRes.status,
            stage: 'create',
            error: redactSensitiveText(JSON.stringify(createRes.json)),
          });
          continue;
        }

        const doc = createRes.json.doc;
        if (doc.externalId) idMaps[collection].set(`ext:${doc.externalId}`, doc.id);
        if (doc.slug) idMaps[collection].set(`slug:${doc.slug}`, doc.id);
        if (doc.sourcePath) idMaps[collection].set(`path:${doc.sourcePath}`, doc.id);
        if (doc.name) idMaps[collection].set(`name:${String(doc.name).toLowerCase()}`, doc.id);
        colStats.created += 1;
        report.totals.created += 1;
      }
    }
  }

  // Stage 1: Independent taxonomy, statistics, FAQs, redirects, industries
  await syncCollection('categories', catalog.categories);
  await syncCollection('tags', catalog.tags);
  await syncCollection('authors', catalog.authors);
  await syncCollection('technologies', catalog.technologies);
  await syncCollection('statistics', catalog.statistics);
  await syncCollection('faqs', catalog.faqs);
  await syncCollection('redirects', catalog.redirects);
  await syncCollection('industries', catalog.industries);

  // Stage 2: Clients & Offerings
  await syncCollection('clients', catalog.clients);
  await syncCollection('services', catalog.services);
  await syncCollection('saas-products', catalog.saasProducts);
  await syncCollection('case-studies', catalog.caseStudies);
  await syncCollection('testimonials', catalog.testimonials);
  await syncCollection('solutions', catalog.solutions);

  // Stage 3: Backfill Services -> relatedCaseStudies cleanly now that case-studies IDs exist
  refContext.deferCaseStudyLinks = false;
  if (!dryRun && report.totals.failed === 0) {
    for (const svc of catalog.services) {
      if (!svc.relatedCaseStudyExternalIds?.length) continue;
      const svcId = idMaps.services.get(`ext:${svc.externalId}`);
      if (!svcId) continue;
      const relatedCaseStudies = refContext.resolveIds('case-studies', svc.relatedCaseStudyExternalIds);
      const patchRes = await client.updateById('services', svcId, {
        relatedCaseStudies,
        _status: svc._status,
      });
      if (!patchRes.ok) {
        report.totals.failed += 1;
        report.failures.push({
          collection: 'services',
          externalId: svc.externalId,
          stage: 'backfill_case_studies',
          status: patchRes.status,
          error: redactSensitiveText(JSON.stringify(patchRes.json)),
        });
      }
    }
  }

  // Stage 4: Pages & 6 Globals
  await syncCollection('pages', catalog.pages);

  const globalsOrder = [
    ['website-settings', catalog.globals['website-settings']],
    ['navigation', catalog.globals.navigation],
    ['footer', catalog.globals.footer],
    ['company-information', catalog.globals['company-information']],
    ['global-seo-settings', catalog.globals['global-seo-settings']],
    ['homepage', catalog.homepage],
  ];

  for (const [slug, rawGlobal] of globalsOrder) {
    let payload;
    try {
      payload = resolveRefsDeep(rawGlobal, refContext);
    } catch (err) {
      report.totals.failed += 1;
      report.globals[slug] = { status: 'failed', error: redactSensitiveText(err?.message || err) };
      report.failures.push({ global: slug, stage: 'reference_resolution', error: redactSensitiveText(err?.message || err) });
      continue;
    }

    if (dryRun) {
      report.globals[slug] = { status: 'would_update' };
      continue;
    }

    const res = await client.updateGlobal(slug, payload);
    if (!res.ok) {
      report.totals.failed += 1;
      report.globals[slug] = { status: 'failed', httpStatus: res.status };
      report.failures.push({
        global: slug,
        stage: 'update',
        status: res.status,
        error: redactSensitiveText(JSON.stringify(res.json)),
      });
    } else {
      report.globals[slug] = { status: 'updated', httpStatus: res.status };
    }
  }

  report.finishedAt = new Date().toISOString();
  if (options.writeReport !== false) {
    const outPath = path.join(MODULE_DIR, 'output/migration-execution-report.json');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  }
  return report;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('migrate-content.mjs')) {
  const dryRun = process.argv.includes('--dry-run');
  const modeArg = process.argv.find((a) => a.startsWith('--mode='));
  const batchArg = process.argv.find((a) => a.startsWith('--batch-size='));
  const mode = modeArg ? modeArg.split('=')[1] : 'import';
  const batchSize = batchArg ? Number(batchArg.split('=')[1]) : 15;

  runContentMigration({ dryRun, mode, batchSize })
    .then((report) => {
      console.log('=== CONTENT MIGRATION RESULT ===');
      console.log(JSON.stringify({ mode: report.mode, dryRun: report.dryRun, totals: report.totals, collections: report.collections, globals: report.globals, failures: report.failures }, null, 2));
      if (report.totals.failed > 0) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(redactSensitiveText(err?.stack || err));
      process.exit(1);
    });
}
