import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTaxonomyAndGlobals } from './source-catalog-taxonomy.mjs';
import { buildOfferingsAndPages } from './source-catalog-offerings.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

export function loadSourceExtracted(
  extractedPath = path.join(MODULE_DIR, 'output/source-extracted.json'),
) {
  return JSON.parse(fs.readFileSync(extractedPath, 'utf8'));
}

export function buildFullMigrationCatalog(extractedPath) {
  const extracted = loadSourceExtracted(extractedPath);
  const taxonomyAndGlobals = buildTaxonomyAndGlobals(extracted);
  const offeringsAndPages = buildOfferingsAndPages(extracted);

  return {
    extracted,
    ...taxonomyAndGlobals,
    ...offeringsAndPages,
  };
}
