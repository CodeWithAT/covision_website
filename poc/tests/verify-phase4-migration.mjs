import fs from 'node:fs';
import path from 'node:path';
import { CmsApiClient } from '../migration/cms-api-client.mjs';
import { runMediaMigration } from '../migration/migrate-media.mjs';
import { runContentMigration } from '../migration/migrate-content.mjs';
import { runParityVerification } from '../migration/verify-parity.mjs';

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}: ${detail}`);
  if (!pass) process.exitCode = 1;
}

async function run() {
  const client = new CmsApiClient();
  const healthRes = await fetch(`${client.baseUrl}/healthz`);
  record('1. Live CMS Container & MinIO Healthz', healthRes.ok, `status=${healthRes.status}`);

  await client.login();

  // 2. Upload security rejects mismatched .png->JPEG file & SVG XSS spoof
  const mismatchBuf = fs.readFileSync(path.join(process.cwd(), 'public/images/hero/architectural_light_backdrop.png'));
  const mismatchRes = await client.uploadMedia({
    fileBuffer: mismatchBuf,
    filename: 'architectural_light_backdrop.png',
    mimeType: 'image/png',
    fields: { alt: 'Extension mismatch negative test' },
  });

  const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf8');
  const svgRes = await client.uploadMedia({
    fileBuffer: svgBuf,
    filename: 'spoof.png',
    mimeType: 'image/png',
    fields: { alt: 'XSS SVG negative test' },
  });

  record(
    '2. Media Upload Security Rejects Mismatched Extension & Disguised SVG',
    mismatchRes.status === 400 && svgRes.status === 400,
    `mismatchStatus=${mismatchRes.status} svgSpoofStatus=${svgRes.status}`,
  );

  // 3. Missing required field fails cleanly without corrupting CMS state
  const badServiceRes = await client.create('services', { title: 'Broken Test Service' });
  record(
    '3. Invalid Record Rejected Cleanly with HTTP 400 Validation Error',
    badServiceRes.status === 400,
    `status=${badServiceRes.status}`,
  );

  // 4. Live Idempotent Re-runs (Media + Content) produce ZERO duplicates & ZERO failures
  const repeatMedia = await runMediaMigration({ mode: 'import', client });
  const repeatContent = await runContentMigration({ mode: 'import', batchSize: 15, client });
  record(
    '4. Repeat Media & Content Imports Strictly Idempotent (0 Created, 0 Failed)',
    repeatMedia.created === 0 &&
      repeatMedia.failedCount === 0 &&
      repeatMedia.skippedExisting === 56 &&
      repeatContent.totals.created === 0 &&
      repeatContent.totals.failed === 0 &&
      repeatContent.totals.skippedExisting === 207,
    `media(created=${repeatMedia.created}, skipped=${repeatMedia.skippedExisting}, fetched=${repeatMedia.verifiedFetchCount}) content(created=${repeatContent.totals.created}, skipped=${repeatContent.totals.skippedExisting})`,
  );

  // 5. Verify MinIO S3 Retrieval + Hash Deduplication Alias Mapping
  const liveMedia = await client.findAll('media', 'limit=100&depth=0');
  const aliasedDoc = liveMedia.find((m) => m.sourcePath === '/images/services/software_engineering.jpg');
  record(
    '5. MinIO Media Storage Count & SHA-256 Deduplicated Alias Tracking',
    liveMedia.length >= 56 &&
      repeatMedia.verifiedFetchCount === 56 &&
      Array.isArray(aliasedDoc?.aliasPaths) &&
      aliasedDoc.aliasPaths.some((a) => a.path.includes('01_clean_dark_mode_workstation.jpg')),
    `liveMediaDocs=${liveMedia.length} verifiedUrls=${repeatMedia.verifiedFetchCount} dedupAlias=${aliasedDoc?.aliasPaths?.[0]?.path}`,
  );

  // 6. Full Field-by-Field Programmatic Parity + Anonymous Draft/Unverified Isolation
  const parity = await runParityVerification({ client });
  const allSecPass = Object.values(parity.securityChecks).every((s) => s.pass);
  record(
    '6. Programmatic Content Parity (213/213) & Zero Duplicate Anomalies',
    parity.summary.failedMigrations === 0 &&
      parity.summary.duplicateAnomalies === 0 &&
      parity.summary.successfullyMigrated === 213,
    `checked=${parity.summary.totalCheckedRecords} migrated=${parity.summary.successfullyMigrated} failed=${parity.summary.failedMigrations} dupes=${parity.summary.duplicateAnomalies}`,
  );
  record(
    '7. Anonymous Public Isolation (Drafts Withheld, Phones/Socials/Vercel Redacted, POC Preserved)',
    allSecPass,
    JSON.stringify(parity.securityChecks),
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
