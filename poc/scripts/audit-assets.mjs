import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SRC_DIR = path.join(ROOT, 'src');

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function detectFormat(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'mp4';
  }
  const head = buf.subarray(0, 256).toString('utf8').trimStart().toLowerCase();
  if (head.startsWith('<svg') || head.startsWith('<?xml')) {
    return 'svg';
  }
  if (head.startsWith('<!doctype html') || head.startsWith('<html')) {
    return 'html';
  }
  return 'unknown';
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

const scanFiles = [
  path.join(ROOT, 'index.html'),
  ...walk(SRC_DIR).filter((f) => /\.(ts|tsx|js|jsx|css)$/.test(f)),
];

const assetPattern = /(['"`])((?:https?:\/\/covisioninfotech\.com)?\/(?:images|videos|senior_image_catalog|favicon|logo|assets|globe)[^'"`)\s]*|\/[^'"`)\s]+\.(?:webp|png|jpe?g|svg|mp4|webm|ico|gif))\1/gi;
const refMap = new Map();

for (const file of scanFiles) {
  if (!fs.existsSync(file)) continue;
  const relFile = path.relative(ROOT, file).replace(/\\/g, '/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    let match;
    assetPattern.lastIndex = 0;
    while ((match = assetPattern.exec(line)) !== null) {
      const rawRef = match[2];
      const normalized = rawRef.replace(/^https?:\/\/covisioninfotech\.com/i, '').split('?')[0];
      if (!refMap.has(normalized)) refMap.set(normalized, []);
      refMap.get(normalized).push({
        file: relFile,
        line: idx + 1,
        rawRef,
        commented: /^\s*(\/\/|\*|\/\*)/.test(line),
        catalogOnlyFile: relFile === 'src/data/imageCatalogData.ts',
      });
    }
  });
}

// Inspect all files inside public/ (excluding senior_image_catalog details except count, unless referenced)
const publicFiles = walk(PUBLIC_DIR);
const publicNonCatalog = [];
let catalogFileCount = 0;
let catalogTotalBytes = 0;

for (const abs of publicFiles) {
  const rel = '/' + path.relative(PUBLIC_DIR, abs).replace(/\\/g, '/');
  const stat = fs.statSync(abs);
  if (rel.startsWith('/senior_image_catalog/')) {
    catalogFileCount += 1;
    catalogTotalBytes += stat.size;
  } else {
    publicNonCatalog.push({ abs, rel, size: stat.size });
  }
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const referencedAudit = [];
const hashToPaths = new Map();

for (const [assetPath, refs] of [...refMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const abs = path.join(PUBLIC_DIR, assetPath.replace(/^\//, ''));
  const exists = fs.existsSync(abs);
  let size = 0;
  let ext = path.extname(assetPath).toLowerCase().replace('.', '');
  if (ext === 'jpg') ext = 'jpeg';
  let actualFormat = null;
  let hash = null;
  let exceeds5MiB = false;
  let extMismatch = false;
  if (exists) {
    const buf = fs.readFileSync(abs);
    size = buf.length;
    exceeds5MiB = size > MAX_UPLOAD_BYTES;
    actualFormat = detectFormat(buf);
    extMismatch = ext !== actualFormat;
    hash = sha256(buf);
    if (!hashToPaths.has(hash)) hashToPaths.set(hash, []);
    hashToPaths.get(hash).push(assetPath);
  }
  referencedAudit.push({
    assetPath,
    exists,
    size,
    sizeMiB: Number((size / (1024 * 1024)).toFixed(3)),
    exceeds5MiB,
    declaredExt: path.extname(assetPath).toLowerCase(),
    actualFormat,
    extMismatch,
    sha256: hash,
    referenceCount: refs.length,
    onlyCommentedRefs: refs.every((r) => r.commented),
    onlyCatalogDataRefs: refs.every((r) => r.catalogOnlyFile),
    activeSiteRefs: refs.filter((r) => !r.commented && !r.catalogOnlyFile).length,
    refs,
  });
}

const unreferencedNonCatalog = [];
const allNonCatalogHashMap = new Map();
for (const item of publicNonCatalog) {
  const buf = fs.readFileSync(item.abs);
  const hash = sha256(buf);
  const actualFormat = detectFormat(buf);
  if (!allNonCatalogHashMap.has(hash)) allNonCatalogHashMap.set(hash, []);
  allNonCatalogHashMap.get(hash).push(item.rel);
  if (!refMap.has(item.rel)) {
    unreferencedNonCatalog.push({
      assetPath: item.rel,
      size: item.size,
      sizeMiB: Number((item.size / (1024 * 1024)).toFixed(3)),
      actualFormat,
      sha256: hash,
    });
  }
}

const duplicateReferencedHashes = [...hashToPaths.entries()]
  .filter(([, paths]) => paths.length > 1)
  .map(([hash, paths]) => ({ sha256: hash, paths }));

const duplicateNonCatalogHashes = [...allNonCatalogHashMap.entries()]
  .filter(([, paths]) => paths.length > 1)
  .map(([hash, paths]) => ({ sha256: hash, paths }));

const report = {
  generatedAt: new Date().toISOString(),
  publicSummary: {
    totalFiles: publicFiles.length,
    nonCatalogFiles: publicNonCatalog.length,
    seniorImageCatalogFiles: catalogFileCount,
    seniorImageCatalogTotalMiB: Number((catalogTotalBytes / (1024 * 1024)).toFixed(2)),
  },
  referencedSummary: {
    totalUniqueReferencedPaths: referencedAudit.length,
    missingFiles: referencedAudit.filter((r) => !r.exists).map((r) => r.assetPath),
    exceeds5MiB: referencedAudit.filter((r) => r.exceeds5MiB).map((r) => ({ path: r.assetPath, sizeMiB: r.sizeMiB })),
    extMismatches: referencedAudit.filter((r) => r.extMismatch).map((r) => ({ path: r.assetPath, declaredExt: r.declaredExt, actualFormat: r.actualFormat })),
    nonRasterAssets: referencedAudit.filter((r) => r.exists && !['png', 'jpeg', 'webp'].includes(r.actualFormat)).map((r) => ({ path: r.assetPath, actualFormat: r.actualFormat, sizeMiB: r.sizeMiB })),
    duplicateReferencedHashes,
  },
  referencedAudit,
  unreferencedNonCatalog,
  duplicateNonCatalogHashes,
};

const outDir = path.join(ROOT, 'poc', 'migration', 'output');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'asset-audit.json'), JSON.stringify(report, null, 2));

console.log('=== PUBLIC SUMMARY ===');
console.log(JSON.stringify(report.publicSummary, null, 2));
console.log('=== REFERENCED SUMMARY ===');
console.log(JSON.stringify(report.referencedSummary, null, 2));
console.log('=== WEBSITE REFERENCED ASSETS (excluding imageCatalogData-only) ===');
for (const r of referencedAudit.filter((x) => !x.onlyCatalogDataRefs)) {
  console.log(
    `${r.exists ? 'OK' : 'MISSING'} | ${r.sizeMiB.toFixed(3)} MiB | ext=${r.declaredExt} actual=${r.actualFormat}${r.extMismatch ? ' [MISMATCH]' : ''}${r.exceeds5MiB ? ' [>5MiB]' : ''}${r.onlyCommentedRefs ? ' [COMMENTED_ONLY]' : ''} | active=${r.activeSiteRefs} | ${r.assetPath}`
  );
}
console.log(`Total imageCatalogData-only referenced files: ${referencedAudit.filter((x) => x.onlyCatalogDataRefs).length}`);
console.log('=== WEBSITE ACTIVE ASSETS DUPLICATE HASHES ===');
const activeSiteHashGroups = [...hashToPaths.entries()]
  .filter(([, paths]) => paths.some((p) => !referencedAudit.find((r) => r.assetPath === p)?.onlyCatalogDataRefs))
  .filter(([, paths]) => paths.length > 1)
  .map(([hash, paths]) => ({ sha256: hash, paths }));
console.log(JSON.stringify(activeSiteHashGroups, null, 2));
console.log('=== UNREFERENCED NON-CATALOG PUBLIC FILES ===');
for (const u of unreferencedNonCatalog) {
  console.log(`${u.sizeMiB.toFixed(3)} MiB | actual=${u.actualFormat} | ${u.assetPath}`);
}
console.log('=== DUPLICATE HASHES IN NON-CATALOG PUBLIC FILES ===');
console.log(JSON.stringify(duplicateNonCatalogHashes, null, 2));
