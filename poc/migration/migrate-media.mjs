import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CmsApiClient, redactSensitiveText } from './cms-api-client.mjs';
import { EXCLUDED_NON_UPLOAD_ASSETS, REFERENCED_MEDIA_SPECS } from './media-manifest-plan.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(MODULE_DIR, '..', '..');

const MIME_BY_FORMAT = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

function detectRasterMagic(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export async function runMediaMigration(options = {}) {
  const dryRun = Boolean(options.dryRun);
  const mode = options.mode === 'update' ? 'update' : 'import';
  const publicDir = path.join(REPO_ROOT, 'public');
  const outPath = path.join(MODULE_DIR, 'output/media-manifest.json');

  const client = options.client || new CmsApiClient();
  if (!dryRun) {
    await client.login();
  } else {
    try {
      await client.login();
    } catch {
      // Dry run still validates local files even if offline
    }
  }

  let existingMediaDocs = [];
  if (client.cookie) {
    existingMediaDocs = await client.findAll('media', 'limit=300&depth=0');
  }

  const bySha = new Map();
  const bySourcePath = new Map();
  for (const doc of existingMediaDocs) {
    if (doc.sha256) bySha.set(doc.sha256, doc);
    if (doc.sourcePath) bySourcePath.set(doc.sourcePath, doc);
    if (Array.isArray(doc.aliasPaths)) {
      for (const a of doc.aliasPaths) {
        if (a?.path) bySourcePath.set(a.path, doc);
      }
    }
  }

  const summary = {
    mode,
    dryRun,
    timestamp: new Date().toISOString(),
    totalPlannedCanonicalSpecs: REFERENCED_MEDIA_SPECS.length,
    created: 0,
    updated: 0,
    skippedExisting: 0,
    deduplicatedByHash: 0,
    verifiedFetchCount: 0,
    failedCount: 0,
    excludedCount: EXCLUDED_NON_UPLOAD_ASSETS.length,
    entries: [],
    excluded: EXCLUDED_NON_UPLOAD_ASSETS,
    aliasToCanonicalPath: {},
  };

  for (const spec of REFERENCED_MEDIA_SPECS) {
    const abs = path.join(publicDir, spec.sourcePath.replace(/^\//, ''));
    if (!fs.existsSync(abs)) {
      summary.failedCount += 1;
      summary.entries.push({
        sourcePath: spec.sourcePath,
        action: 'failed',
        error: 'Source file does not exist under public/',
      });
      continue;
    }

    const buf = fs.readFileSync(abs);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const actualFormat = detectRasterMagic(buf);
    const ext = path.extname(spec.sourcePath).toLowerCase().replace('.', '');
    const normalizedExt = ext === 'jpg' ? 'jpeg' : ext;
    if (!actualFormat || actualFormat !== normalizedExt) {
      summary.failedCount += 1;
      summary.entries.push({
        sourcePath: spec.sourcePath,
        sha256,
        action: 'rejected_invalid_or_mismatch',
        error: `Magic byte check failed: ext=${ext} actual=${actualFormat}`,
      });
      continue;
    }

    if (buf.length > 5 * 1024 * 1024) {
      summary.failedCount += 1;
      summary.entries.push({
        sourcePath: spec.sourcePath,
        sha256,
        action: 'rejected_exceeds_5mib',
        error: `Size ${buf.length} exceeds 5 MiB limit`,
      });
      continue;
    }

    // Check hash duplicates within source tree & record aliases cleanly
    const aliasObjs = (spec.expectedAliases || []).map((p) => ({ path: p }));
    for (const aliasPath of spec.expectedAliases || []) {
      summary.aliasToCanonicalPath[aliasPath] = spec.sourcePath;
      const aliasAbs = path.join(publicDir, aliasPath.replace(/^\//, ''));
      if (fs.existsSync(aliasAbs)) {
        const aliasHash = crypto.createHash('sha256').update(fs.readFileSync(aliasAbs)).digest('hex');
        if (aliasHash === sha256) {
          summary.deduplicatedByHash += 1;
        }
      }
    }

    const existing = bySha.get(sha256) || bySourcePath.get(spec.sourcePath);
    if (existing) {
      if (mode === 'update' && !dryRun) {
        const patchRes = await client.updateById('media', existing.id, {
          alt: spec.alt,
          caption: spec.caption,
          sourcePath: spec.sourcePath,
          sha256,
          originalSizeBytes: buf.length,
          aliasPaths: aliasObjs,
          verificationStatus: spec.category === 'avatars' ? 'NEEDS_OWNER_CONFIRMATION' : 'VERIFIED',
        });
        if (!patchRes.ok) {
          summary.failedCount += 1;
          summary.entries.push({
            sourcePath: spec.sourcePath,
            sha256,
            mediaId: existing.id,
            action: 'update_failed',
            error: redactSensitiveText(JSON.stringify(patchRes.json)),
          });
          continue;
        }
        summary.updated += 1;
      } else {
        summary.skippedExisting += 1;
      }

      // Verify media URL retrieval when present
      let urlStatus = null;
      if (existing.url && !dryRun) {
        const mediaRes = await fetch(`${client.baseUrl}${existing.url}`);
        urlStatus = mediaRes.status;
        if (mediaRes.ok) summary.verifiedFetchCount += 1;
      }

      summary.entries.push({
        sourcePath: spec.sourcePath,
        sha256,
        sizeBytes: buf.length,
        mediaId: existing.id,
        cmsUrl: existing.url || null,
        urlStatus,
        action: mode === 'update' && !dryRun ? 'updated' : 'skipped_existing',
        aliases: spec.expectedAliases || [],
      });
      continue;
    }

    if (dryRun) {
      summary.entries.push({
        sourcePath: spec.sourcePath,
        sha256,
        sizeBytes: buf.length,
        action: 'would_create',
        aliases: spec.expectedAliases || [],
      });
      continue;
    }

    // Build deterministic non-colliding storage filename derived from canonical path
    const cleanFilename = `${spec.sourcePath.replace(/^\//, '').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploadRes = await client.uploadMedia({
      fileBuffer: buf,
      filename: cleanFilename,
      mimeType: MIME_BY_FORMAT[actualFormat],
      fields: {
        alt: spec.alt,
        caption: spec.caption,
        sourcePath: spec.sourcePath,
        sha256,
        originalSizeBytes: buf.length,
        aliasPaths: aliasObjs,
        verificationStatus: spec.category === 'avatars' ? 'NEEDS_OWNER_CONFIRMATION' : 'VERIFIED',
      },
    });

    if (!uploadRes.ok || !uploadRes.json?.doc?.id) {
      summary.failedCount += 1;
      summary.entries.push({
        sourcePath: spec.sourcePath,
        sha256,
        action: 'create_failed',
        status: uploadRes.status,
        error: redactSensitiveText(JSON.stringify(uploadRes.json)),
      });
      continue;
    }

    const doc = uploadRes.json.doc;
    bySha.set(sha256, doc);
    bySourcePath.set(spec.sourcePath, doc);

    let urlStatus = null;
    if (doc.url) {
      const mediaRes = await fetch(`${client.baseUrl}${doc.url}`);
      urlStatus = mediaRes.status;
      if (mediaRes.ok) summary.verifiedFetchCount += 1;
    }

    summary.created += 1;
    summary.entries.push({
      sourcePath: spec.sourcePath,
      sha256,
      sizeBytes: buf.length,
      mediaId: doc.id,
      cmsUrl: doc.url,
      urlStatus,
      action: 'created',
      aliases: spec.expectedAliases || [],
    });
  }

  if (options.writeReport !== false) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
  }
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('migrate-media.mjs')) {
  const dryRun = process.argv.includes('--dry-run');
  const modeArg = process.argv.find((a) => a.startsWith('--mode='));
  const mode = modeArg ? modeArg.split('=')[1] : 'import';
  runMediaMigration({ dryRun, mode })
    .then((res) => {
      console.log('=== MEDIA MIGRATION RESULT ===');
      console.log(
        JSON.stringify(
          {
            mode: res.mode,
            dryRun: res.dryRun,
            totalPlannedCanonicalSpecs: res.totalPlannedCanonicalSpecs,
            created: res.created,
            updated: res.updated,
            skippedExisting: res.skippedExisting,
            deduplicatedByHash: res.deduplicatedByHash,
            verifiedFetchCount: res.verifiedFetchCount,
            failedCount: res.failedCount,
            excludedCount: res.excludedCount,
          },
          null,
          2,
        ),
      );
      if (res.failedCount > 0) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(redactSensitiveText(err?.stack || err));
      process.exit(1);
    });
}
