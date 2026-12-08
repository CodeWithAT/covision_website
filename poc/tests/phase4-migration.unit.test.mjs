import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { buildLexicalDocument, extractPlainTextFromLexical, validateLexicalDocument } from '../migration/lexical-builder.mjs';
import { CmsApiClient, redactSensitiveText } from '../migration/cms-api-client.mjs';
import { resolveRefsDeep, runContentMigration } from '../migration/migrate-content.mjs';
import { runMediaMigration } from '../migration/migrate-media.mjs';
import { buildFullMigrationCatalog } from '../migration/source-catalog.mjs';

describe('Phase 4 Content & Media Migration Unit Suite', () => {
  it('1. converts rich structures safely into Payload Lexical JSON and rejects unsafe links/HTML', () => {
    const doc = buildLexicalDocument(
      [
        { type: 'heading', tag: 'h2', text: 'Enterprise Architecture' },
        {
          type: 'paragraph',
          runs: [
            { text: 'Zero lock-in ', bold: true },
            { text: 'using open standards ', italic: true },
            { text: 'View Services', href: '/services' },
          ],
        },
        { type: 'list', listType: 'bullet', items: ['Item Alpha', 'Item Beta'] },
      ],
      'unit-test',
    );

    assert.deepEqual(validateLexicalDocument(doc), { valid: true });
    const plain = extractPlainTextFromLexical(doc);
    assert.ok(plain.includes('Enterprise Architecture'));
    assert.ok(plain.includes('Zero lock-in'));
    assert.ok(plain.includes('Item Alpha'));

    assert.throws(
      () => buildLexicalDocument([{ type: 'paragraph', runs: [{ text: 'bad', href: 'javascript:alert(1)' }] }]),
      /Unsafe link URL/i,
    );
    assert.throws(
      () => buildLexicalDocument([{ type: 'paragraph', text: '<script>alert(1)</script>' }]),
      /Unsafe HTML\/script/i,
    );
  });

  it('2. guarantees zero slug/externalId collisions and quarantines unverified items in draft state', () => {
    const catalog = buildFullMigrationCatalog();
    const collections = [
      ['categories', catalog.categories],
      ['tags', catalog.tags],
      ['authors', catalog.authors],
      ['technologies', catalog.technologies],
      ['clients', catalog.clients],
      ['statistics', catalog.statistics],
      ['faqs', catalog.faqs],
      ['services', catalog.services],
      ['solutions', catalog.solutions],
      ['saasProducts', catalog.saasProducts],
      ['industries', catalog.industries],
      ['caseStudies', catalog.caseStudies],
      ['testimonials', catalog.testimonials],
      ['pages', catalog.pages],
      ['redirects', catalog.redirects],
    ];

    for (const [label, list] of collections) {
      const extIds = new Set();
      const slugs = new Set();
      for (const item of list) {
        if (item.externalId) {
          assert.equal(extIds.has(item.externalId), false, `${label} duplicate externalId ${item.externalId}`);
          extIds.add(item.externalId);
        }
        if (item.slug) {
          assert.equal(slugs.has(item.slug), false, `${label} duplicate slug ${item.slug}`);
          slugs.add(item.slug);
        }
      }
    }

    assert.ok(catalog.caseStudies.every((c) => c._status === 'draft'));
    assert.ok(catalog.testimonials.every((t) => t._status === 'draft'));
    assert.ok(catalog.clients.every((c) => c._status === 'draft'));
    assert.ok(catalog.saasProducts.every((p) => p._status === 'draft' && p.productUrl.startsWith('/saas/')));

    const publishedPagesJson = JSON.stringify(catalog.pages.filter((p) => p._status === 'published'));
    assert.equal(publishedPagesJson.includes('cogni-media-web.vercel.app'), false);
    assert.equal(publishedPagesJson.includes('+1 (415) 890-4820'), false);
    assert.equal(publishedPagesJson.includes('https://linkedin.com'), false);
  });

  it('3. detects broken media references clearly without hiding errors', () => {
    const fakeCtx = {
      deferCaseStudyLinks: true,
      getMediaId: (p) => {
        if (p.includes('missing')) throw new Error(`Broken media reference: "${p}"`);
        return 101;
      },
      resolveId: () => 1,
      resolveIds: () => [1],
    };

    assert.throws(
      () => resolveRefsDeep({ title: 'Hero', heroImageMediaPath: '/images/missing.webp' }, fakeCtx),
      /Broken media reference/,
    );
  });

  it('4. maintains repeat-import idempotency, update reconciliation, failed-batch reporting, and secret redaction', async () => {
    const stores = new Map();
    let nextId = 1;
    const ensureCol = (col) => {
      if (!stores.has(col)) stores.set(col, []);
      return stores.get(col);
    };

    const catalog = buildFullMigrationCatalog();
    const mediaPaths = new Set();
    JSON.stringify(catalog, (k, v) => {
      if (k === 'mediaPath' || k.endsWith('MediaPath')) {
        if (v) mediaPaths.add(String(v).split('?')[0]);
      }
      return v;
    });
    const mediaStore = ensureCol('media');
    for (const mp of mediaPaths) {
      mediaStore.push({ id: nextId++, sourcePath: mp, url: `/api/media/file/${nextId}` });
    }

    const fakeClient = {
      cookie: 'payload-token=super-secret-jwt-value',
      async login() {
        return { authenticated: true };
      },
      async findAll(col) {
        return [...ensureCol(col)];
      },
      async create(col, data) {
        if (col === 'tags' && data.slug === 'react') {
          return { ok: false, status: 400, json: { error: 'Simulated missing required field failure' } };
        }
        const doc = { id: nextId++, ...data };
        ensureCol(col).push(doc);
        return { ok: true, status: 201, json: { doc } };
      },
      async updateById(col, id, data) {
        const list = ensureCol(col);
        const idx = list.findIndex((d) => d.id === id);
        if (idx === -1) return { ok: false, status: 404, json: { error: 'Not found' } };
        list[idx] = { ...list[idx], ...data };
        return { ok: true, status: 200, json: { doc: list[idx] } };
      },
      async updateGlobal(_slug, data) {
        return { ok: true, status: 200, json: data };
      },
    };

    const minimalCatalog = {
      ...catalog,
      tags: [
        { externalId: 'tag-broken', name: 'React', slug: 'react' },
        { externalId: 'tag-valid', name: 'TypeScript', slug: 'typescript' },
      ],
      categories: catalog.categories.slice(0, 1),
      authors: catalog.authors,
      technologies: catalog.technologies,
      statistics: catalog.statistics.slice(0, 1),
      faqs: catalog.faqs.slice(0, 1),
      redirects: catalog.redirects.slice(0, 1),
      industries: catalog.industries,
      clients: catalog.clients,
      services: catalog.services.slice(0, 1).map((s) => ({ ...s, relatedCaseStudyExternalIds: [] })),
      saasProducts: [],
      caseStudies: [],
      testimonials: [],
      solutions: [],
      pages: [],
      homepage: {
        ...catalog.homepage,
        featuredServiceExternalIds: [catalog.services[0].externalId],
        sections: [],
      },
    };

    const run1 = await runContentMigration({
      mode: 'import',
      batchSize: 5,
      client: fakeClient,
      catalog: minimalCatalog,
      writeReport: false,
    });
    assert.equal(run1.totals.failed, 1);
    assert.equal(run1.failures[0].externalId, 'tag-broken');
    assert.equal(run1.collections.tags.created, 1);

    // Repeat import without broken item -> strictly idempotent
    minimalCatalog.tags = [{ externalId: 'tag-valid', name: 'TypeScript', slug: 'typescript' }];
    const run2 = await runContentMigration({
      mode: 'import',
      batchSize: 5,
      client: fakeClient,
      catalog: minimalCatalog,
      writeReport: false,
    });
    assert.equal(run2.totals.failed, 0);
    assert.equal(run2.totals.created, 0);

    const expectedTotal =
      minimalCatalog.tags.length +
      minimalCatalog.categories.length +
      minimalCatalog.authors.length +
      minimalCatalog.technologies.length +
      minimalCatalog.statistics.length +
      minimalCatalog.faqs.length +
      minimalCatalog.redirects.length +
      minimalCatalog.industries.length +
      minimalCatalog.clients.length +
      minimalCatalog.services.length;
    assert.equal(run2.totals.skippedExisting, expectedTotal);

    const run3 = await runContentMigration({
      mode: 'update',
      batchSize: 5,
      client: fakeClient,
      catalog: minimalCatalog,
      writeReport: false,
    });
    assert.equal(run3.totals.failed, 0);
    assert.equal(run3.totals.created, 0);
    assert.equal(run3.totals.updated, expectedTotal);

    const scrubbed = redactSensitiveText(
      'Cookie: payload-token=abc123.xyz Authorization: Bearer tok_999 {"password":"secret"}',
    );
    assert.equal(scrubbed.includes('abc123.xyz'), false);
    assert.equal(scrubbed.includes('tok_999'), false);
    assert.equal(scrubbed.includes('secret'), false);
  });

  it('5. recovers from transient HTTP 503 batch errors via exponential backoff retry', async () => {
    const client = new CmsApiClient({
      baseUrl: 'http://127.0.0.1:8081',
      email: 'test@local',
      password: 'pass',
      maxRetries: 3,
      baseDelayMs: 5,
    });

    const originalFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      if (calls < 3) {
        return new Response(JSON.stringify({ error: 'temporary unavailable' }), { status: 503 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    try {
      const res = await client.request('/api/tags', { method: 'GET' });
      assert.equal(calls, 3);
      assert.equal(res.ok, true);
      assert.equal(res.status, 200);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('6. dry-run media migration detects hash duplicates & exclusions without writing to CMS', async () => {
    // Ensure output dir stays valid during dry-run with offline mock client
    const offlineClient = {
      cookie: '',
      async login() {
        throw new Error('offline');
      },
      async findAll() {
        return [];
      },
    };
    const origOut = path.join(os.tmpdir(), `phase4-media-unit-${Date.now()}`);
    assert.ok(fs.existsSync(origOut) === false);

    const dry = await runMediaMigration({ dryRun: true, mode: 'import', client: offlineClient, writeReport: false });
    assert.equal(dry.failedCount, 0);
    assert.equal(dry.deduplicatedByHash, 3);
    assert.equal(dry.excludedCount, 3);
    assert.equal(dry.entries.filter((e) => e.action === 'would_create').length, 56);
  });

  it('7. verifies zero undefined, NaN, or [object Object] serialization anywhere in built CMS catalog', () => {
    const catalog = buildFullMigrationCatalog();
    const hits = [];
    const scan = (val, p = 'root') => {
      if (typeof val === 'string') {
        if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(val)) {
          hits.push({ p, sample: val.slice(0, 120) });
        }
      } else if (Array.isArray(val)) {
        val.forEach((x, i) => scan(x, `${p}[${i}]`));
      } else if (val && typeof val === 'object') {
        Object.entries(val).forEach(([k, v]) => scan(v, `${p}.${k}`));
      }
    };
    scan({ ...catalog, extracted: undefined });
    assert.deepEqual(hits, [], `Unexpected malformed serialized strings: ${JSON.stringify(hits)}`);
  });
});
