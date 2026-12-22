/**
 * Phase 6.2 — Non-destructive, idempotent CMS SaaS Catalog Reconciliation.
 *
 * Aligns live Payload CMS (PostgreSQL + MinIO) with canonical website SaaS slugs:
 *   - multi-tenant-crm
 *   - enterprise-hrms-ats
 *   - wealthfound
 *
 * Preserves all historical Phase 4 rows (cocommerce, cogniflow-ai, coedge-fabric,
 * coui-studio, datapulse-bi) by archiving them to `_status: 'draft'` and
 * `verificationStatus: 'OBSOLETE'` without deletion.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CmsApiClient, redactSensitiveText } from './cms-api-client.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(MODULE_DIR, '..', '..');
const SNAPSHOT_PATH = path.join(REPO_ROOT, 'apps', 'web', 'src', 'server', 'cms', 'cms-snapshot.json');
const MEDIA_DIR = path.join(REPO_ROOT, 'apps', 'web', 'public', 'cms-media');
const REPORT_PATH = path.join(MODULE_DIR, 'output', 'saas-reconciliation-report.json');

const LEGACY_SLUGS = [
  'cocommerce',
  'cogniflow-ai',
  'coedge-fabric',
  'coui-studio',
  'datapulse-bi',
];

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function detectRasterMime(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function resolveMediaRefFilename(ref) {
  if (!ref || typeof ref !== 'object') return null;
  if (typeof ref.filename === 'string' && ref.filename.trim()) return ref.filename.trim();
  if (typeof ref.url === 'string' && ref.url.includes('/')) {
    return decodeURIComponent(ref.url.split('/').pop() || '').trim() || null;
  }
  return null;
}

async function ensureCanonicalMedia(client, snapshot, report) {
  const existingMedia = await client.findAll('media', 'limit=300&depth=0');
  const byFilename = new Map();
  const bySha = new Map();
  const bySourcePath = new Map();

  for (const doc of existingMedia) {
    if (doc.filename) byFilename.set(doc.filename, doc);
    if (doc.sha256) bySha.set(doc.sha256, doc);
    if (doc.sourcePath) bySourcePath.set(doc.sourcePath, doc);
  }

  const snapMediaByFilename = new Map();
  for (const item of snapshot.collections?.media || []) {
    if (item?.filename) snapMediaByFilename.set(item.filename, item);
  }

  const mediaFilenames = new Set();
  for (const prod of snapshot.collections?.['saas-products'] || []) {
    for (const candidate of [prod.heroImage, prod.logo, prod.seo?.ogImage]) {
      const fn = resolveMediaRefFilename(candidate);
      if (fn) mediaFilenames.add(fn);
    }
  }

  const mediaIdByFilename = new Map();
  for (const fn of Array.from(mediaFilenames).sort()) {
    const absPath = path.join(MEDIA_DIR, fn);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Missing canonical media file on disk: ${absPath}`);
    }
    const buf = fs.readFileSync(absPath);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const detectedMime = detectRasterMime(buf);
    const expectedMime = MIME_BY_EXT[path.extname(fn).toLowerCase()];
    if (!detectedMime || !expectedMime || detectedMime !== expectedMime) {
      throw new Error(`Invalid or mismatched raster signature for media file ${fn}`);
    }

    const sourcePath = `/cms-media/${fn}`;
    const snapDoc = snapMediaByFilename.get(fn) || {};
    const existing = byFilename.get(fn) || bySha.get(sha256) || bySourcePath.get(sourcePath);

    if (existing) {
      mediaIdByFilename.set(fn, existing.id);
      report.media.push({
        filename: fn,
        action: 'reused_existing',
        mediaId: existing.id,
        url: existing.url || null,
        sha256,
      });
      continue;
    }

    const uploadRes = await client.uploadMedia({
      fileBuffer: buf,
      filename: fn,
      mimeType: detectedMime,
      fields: {
        alt: snapDoc.alt || `CoVision ${fn.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}`,
        caption: snapDoc.caption || undefined,
        sourcePath,
        sha256,
        originalSizeBytes: buf.length,
        verificationStatus: 'VERIFIED',
      },
    });

    if (!uploadRes.ok || !uploadRes.json?.doc?.id) {
      throw new Error(
        `Media upload failed for ${fn} (${uploadRes.status}): ${redactSensitiveText(JSON.stringify(uploadRes.json))}`,
      );
    }

    const created = uploadRes.json.doc;
    mediaIdByFilename.set(fn, created.id);
    byFilename.set(fn, created);
    bySha.set(sha256, created);

    let fetchStatus = null;
    if (created.url) {
      const checkRes = await fetch(`${client.baseUrl}${created.url}`);
      fetchStatus = checkRes.status;
      if (!checkRes.ok) {
        throw new Error(`Uploaded media ${fn} returned HTTP ${checkRes.status} on fetch`);
      }
    }

    report.media.push({
      filename: fn,
      action: 'uploaded_to_cms',
      mediaId: created.id,
      url: created.url || null,
      fetchStatus,
      sha256,
      sizeBytes: buf.length,
    });
  }

  return mediaIdByFilename;
}

async function ensureCanonicalTechnologies(client, snapshot, report) {
  const existingTech = await client.findAll('technologies', 'limit=300&depth=0');
  const techIdBySlug = new Map();
  const techIdByExt = new Map();
  for (const doc of existingTech) {
    if (doc.slug) techIdBySlug.set(doc.slug, doc.id);
    if (doc.externalId) techIdByExt.set(doc.externalId, doc.id);
  }

  const requiredTechs = new Map();
  for (const prod of snapshot.collections?.['saas-products'] || []) {
    for (const tech of prod.technologies || []) {
      if (tech && typeof tech === 'object' && tech.slug) {
        requiredTechs.set(tech.slug, tech);
      }
    }
  }

  for (const [slug, snapTech] of requiredTechs.entries()) {
    const existingId = techIdBySlug.get(slug) || techIdByExt.get(snapTech.externalId);
    if (existingId) {
      techIdBySlug.set(slug, existingId);
      report.technologies.push({ slug, action: 'reused_existing', id: existingId });
      continue;
    }

    const createRes = await client.create('technologies', {
      externalId: snapTech.externalId || `tech-${slug}`,
      name: snapTech.name,
      slug: snapTech.slug,
      category: snapTech.category || 'backend',
      summary: snapTech.summary || `${snapTech.name} — enterprise technology stack component.`,
    });

    if (!createRes.ok || !createRes.json?.doc?.id) {
      throw new Error(
        `Technology create failed for ${slug} (${createRes.status}): ${redactSensitiveText(JSON.stringify(createRes.json))}`,
      );
    }

    const created = createRes.json.doc;
    techIdBySlug.set(slug, created.id);
    report.technologies.push({ slug, action: 'created', id: created.id });
  }

  return techIdBySlug;
}

async function archiveLegacySaasProducts(client, existingSaas, report) {
  const ARCHIVE_NOTE =
    '[Phase 6.2] Archived legacy pre-Phase-5.2 SaaS placeholder without deletion; superseded by canonical platforms (multi-tenant-crm, enterprise-hrms-ats, wealthfound).';

  for (let idx = 0; idx < existingSaas.length; idx += 1) {
    const doc = existingSaas[idx];
    if (!LEGACY_SLUGS.includes(doc.slug)) continue;

    const currentNotes = String(doc.verificationNotes || '').trim();
    const nextNotes = currentNotes.includes('[Phase 6.2]')
      ? currentNotes
      : currentNotes
        ? `${currentNotes}\n${ARCHIVE_NOTE}`
        : ARCHIVE_NOTE;

    const nextSortOrder = Math.max(91 + idx, Number(doc.sortOrder || 0) >= 90 ? Number(doc.sortOrder) : 91 + idx);

    if (
      doc._status === 'draft' &&
      doc.verificationStatus === 'OBSOLETE' &&
      currentNotes.includes('[Phase 6.2]')
    ) {
      report.legacyArchived.push({
        id: doc.id,
        slug: doc.slug,
        action: 'already_archived',
        _status: doc._status,
        verificationStatus: doc.verificationStatus,
      });
      continue;
    }

    const patchRes = await client.updateById('saas-products', doc.id, {
      _status: 'draft',
      verificationStatus: 'OBSOLETE',
      sortOrder: nextSortOrder,
      verificationNotes: nextNotes,
    });

    if (!patchRes.ok) {
      throw new Error(
        `Failed to archive legacy SaaS product ${doc.slug} (${patchRes.status}): ${redactSensitiveText(JSON.stringify(patchRes.json))}`,
      );
    }

    report.legacyArchived.push({
      id: doc.id,
      slug: doc.slug,
      action: 'archived_non_destructively',
      previousStatus: doc._status,
      previousVerificationStatus: doc.verificationStatus,
      nextStatus: 'draft',
      nextVerificationStatus: 'OBSOLETE',
    });
  }
}

async function upsertCanonicalSaasProducts(client, snapshot, existingSaas, mediaIdByFilename, techIdBySlug, report) {
  const existingBySlug = new Map(existingSaas.map((d) => [d.slug, d]));
  const existingByExt = new Map(existingSaas.filter((d) => d.externalId).map((d) => [d.externalId, d]));

  const canonicalProducts = snapshot.collections?.['saas-products'] || [];
  if (canonicalProducts.length === 0) {
    throw new Error('No canonical saas-products found in cms-snapshot.json');
  }

  for (const snapProd of canonicalProducts) {
    const heroFilename = resolveMediaRefFilename(snapProd.heroImage);
    const heroImageId = heroFilename ? mediaIdByFilename.get(heroFilename) : undefined;
    const ogFilename = resolveMediaRefFilename(snapProd.seo?.ogImage);
    const ogImageId = ogFilename ? mediaIdByFilename.get(ogFilename) : heroImageId;

    const technologyIds = [];
    for (const tech of snapProd.technologies || []) {
      const id = typeof tech === 'object' && tech?.slug ? techIdBySlug.get(tech.slug) : undefined;
      if (!id) {
        throw new Error(`Missing technology ID for slug ${tech?.slug} on product ${snapProd.slug}`);
      }
      technologyIds.push(id);
    }

    const payload = {
      externalId: snapProd.externalId || `saas-${snapProd.slug}`,
      name: snapProd.name,
      slug: snapProd.slug,
      badge: snapProd.badge || undefined,
      sortOrder: snapProd.sortOrder ?? 1,
      tagline: snapProd.tagline,
      summary: snapProd.summary,
      ...(heroImageId ? { heroImage: heroImageId } : {}),
      productUrl: snapProd.productUrl || `/saas/${snapProd.slug}`,
      verificationStatus: 'VERIFIED',
      verificationNotes:
        'Canonical CoVision product portfolio record reconciled during Phase 6.2 from verified catalog specification.',
      technologies: technologyIds,
      metrics: (snapProd.metrics || []).map(({ label, value }) => ({ label, value })),
      capabilities: (snapProd.capabilities || []).map(({ title, description }) => ({
        title,
        ...(description ? { description } : {}),
      })),
      ...(snapProd.architectureSummary ? { architectureSummary: snapProd.architectureSummary } : {}),
      seo: snapProd.seo
        ? {
            metaTitle: snapProd.seo.metaTitle,
            metaDescription: snapProd.seo.metaDescription,
            canonicalUrl: snapProd.seo.canonicalUrl || `/saas/${snapProd.slug}`,
            ...(ogImageId ? { ogImage: ogImageId } : {}),
            noIndex: Boolean(snapProd.seo.noIndex),
          }
        : undefined,
      _status: 'published',
    };

    const existing = existingBySlug.get(snapProd.slug) || existingByExt.get(snapProd.externalId);
    if (existing) {
      const patchRes = await client.updateById('saas-products', existing.id, payload);
      if (!patchRes.ok) {
        throw new Error(
          `Failed updating canonical product ${snapProd.slug} (${patchRes.status}): ${redactSensitiveText(JSON.stringify(patchRes.json))}`,
        );
      }
      report.canonicalUpserted.push({
        id: existing.id,
        slug: snapProd.slug,
        action: 'updated_published',
      });
    } else {
      const createRes = await client.create('saas-products', payload);
      if (!createRes.ok || !createRes.json?.doc?.id) {
        throw new Error(
          `Failed creating canonical product ${snapProd.slug} (${createRes.status}): ${redactSensitiveText(JSON.stringify(createRes.json))}`,
        );
      }
      report.canonicalUpserted.push({
        id: createRes.json.doc.id,
        slug: snapProd.slug,
        action: 'created_published',
      });
    }
  }
}

async function verifyPublicAndDraftViews(client, report) {
  const pubRes = await fetch(`${client.baseUrl}/api/saas-products?sort=sortOrder&depth=1&limit=50`, {
    headers: { Accept: 'application/json' },
  });
  if (!pubRes.ok) {
    throw new Error(`Public GET /api/saas-products failed (${pubRes.status})`);
  }
  const pubJson = await pubRes.json();
  const publicDocs = (pubJson.docs || []).map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    _status: d._status,
    verificationStatus: d.verificationStatus,
    heroFilename: d.heroImage?.filename || null,
  }));

  const allDraftDocs = await client.findAll('saas-products', 'sort=sortOrder&draft=true&depth=0&limit=50');
  const draftDocs = allDraftDocs.map((d) => ({
    id: d.id,
    slug: d.slug,
    _status: d._status,
    verificationStatus: d.verificationStatus,
  }));

  const expectedCanonicalSlugs = ['multi-tenant-crm', 'enterprise-hrms-ats', 'wealthfound'];
  const actualPublicSlugs = publicDocs.map((d) => d.slug);
  if (JSON.stringify(actualPublicSlugs) !== JSON.stringify(expectedCanonicalSlugs)) {
    throw new Error(
      `Public slug mismatch after reconciliation. Expected ${expectedCanonicalSlugs.join(',')}, got ${actualPublicSlugs.join(',')}`,
    );
  }

  for (const legacySlug of LEGACY_SLUGS) {
    const found = draftDocs.find((d) => d.slug === legacySlug);
    if (!found) {
      throw new Error(`Historical record ${legacySlug} missing — non-destructive invariant violated!`);
    }
    if (found._status !== 'draft' || found.verificationStatus !== 'OBSOLETE') {
      throw new Error(`Legacy record ${legacySlug} not properly archived: ${JSON.stringify(found)}`);
    }
  }

  report.verification = {
    publicCount: publicDocs.length,
    publicSlugs: actualPublicSlugs,
    totalPreservedCount: draftDocs.length,
    publicDocs,
    draftDocs,
  };
}

export async function runSaasReconciliation() {
  if (!fs.existsSync(SNAPSHOT_PATH)) {
    throw new Error(`Missing canonical snapshot at ${SNAPSHOT_PATH}`);
  }
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const client = new CmsApiClient();
  await client.login();

  const report = {
    phase: '6.2',
    startedAt: new Date().toISOString(),
    cmsBaseUrl: client.baseUrl,
    media: [],
    technologies: [],
    legacyArchived: [],
    canonicalUpserted: [],
    verification: null,
  };

  const mediaIdByFilename = await ensureCanonicalMedia(client, snapshot, report);
  const techIdBySlug = await ensureCanonicalTechnologies(client, snapshot, report);
  const existingSaas = await client.findAll('saas-products', 'limit=100&draft=true&depth=0');
  await archiveLegacySaasProducts(client, existingSaas, report);
  await upsertCanonicalSaasProducts(client, snapshot, existingSaas, mediaIdByFilename, techIdBySlug, report);
  await verifyPublicAndDraftViews(client, report);

  report.completedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        mediaActions: report.media.length,
        techActions: report.technologies.filter((t) => t.action === 'created').length,
        legacyArchived: report.legacyArchived.length,
        canonicalUpserted: report.canonicalUpserted.map((c) => `${c.slug}:${c.action}`),
        publicSlugs: report.verification.publicSlugs,
        totalPreservedRows: report.verification.totalPreservedCount,
        reportPath: REPORT_PATH,
      },
      null,
      2,
    ),
  );
}

runSaasReconciliation().catch((err) => {
  console.error(redactSensitiveText(err?.stack || err?.message || String(err)));
  process.exit(1);
});
