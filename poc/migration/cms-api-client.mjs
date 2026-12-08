import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function loadPocEnv(envPath = path.join(REPO_ROOT, '.env.poc')) {
  const vars = {
    CMS_URL: process.env.POC_CMS_URL || 'http://localhost:8081',
    WEB_URL: process.env.POC_WEB_URL || 'http://localhost:8080',
    MINIO_URL: process.env.POC_MINIO_URL || 'http://127.0.0.1:9000',
    CMS_ADMIN_EMAIL: process.env.CMS_ADMIN_EMAIL || '',
    CMS_ADMIN_PASSWORD: process.env.CMS_ADMIN_PASSWORD || '',
  };

  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key === 'CMS_ADMIN_EMAIL' && !vars.CMS_ADMIN_EMAIL) vars.CMS_ADMIN_EMAIL = val;
      if (key === 'CMS_ADMIN_PASSWORD' && !vars.CMS_ADMIN_PASSWORD) vars.CMS_ADMIN_PASSWORD = val;
      if (key === 'PUBLIC_CMS_URL' && !process.env.POC_CMS_URL) vars.CMS_URL = val;
      if (key === 'PUBLIC_WEB_URL' && !process.env.POC_WEB_URL) vars.WEB_URL = val;
    }
  }
  return vars;
}

export function redactSensitiveText(input) {
  let out = String(input || '');
  out = out.replace(/payload-token=[^;\s]+/gi, 'payload-token=[REDACTED]');
  out = out.replace(/"password"\s*:\s*"[^"]*"/gi, '"password":"[REDACTED]"');
  out = out.replace(/"token"\s*:\s*"[^"]*"/gi, '"token":"[REDACTED]"');
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
  return out;
}

export class CmsApiClient {
  constructor(options = {}) {
    const env = loadPocEnv();
    this.baseUrl = (options.baseUrl || env.CMS_URL).replace(/\/$/, '');
    this.email = options.email || env.CMS_ADMIN_EMAIL;
    this.password = options.password || env.CMS_ADMIN_PASSWORD;
    this.cookie = '';
    this.maxRetries = options.maxRetries ?? 3;
    this.baseDelayMs = options.baseDelayMs ?? 300;
  }

  async login() {
    if (!this.email || !this.password) {
      throw new Error('Missing CMS_ADMIN_EMAIL or CMS_ADMIN_PASSWORD for CMS authentication');
    }
    const res = await fetch(`${this.baseUrl}/api/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: this.baseUrl,
      },
      body: JSON.stringify({ email: this.email, password: this.password }),
    });
    if (!res.ok) {
      const msg = redactSensitiveText(await res.text());
      throw new Error(`CMS login failed (${res.status}): ${msg}`);
    }
    const setCookie = res.headers.get('set-cookie') || '';
    this.cookie = setCookie.split(';')[0];
    if (!this.cookie) {
      throw new Error('CMS login succeeded without returning auth cookie');
    }
    return { authenticated: true };
  }

  async request(urlPath, init = {}) {
    let lastErr;
    for (let attempt = 1; attempt <= this.maxRetries; attempt += 1) {
      try {
        const headers = {
          ...(init.headers || {}),
          Origin: this.baseUrl,
          ...(this.cookie ? { Cookie: this.cookie } : {}),
        };
        const res = await fetch(`${this.baseUrl}${urlPath}`, { ...init, headers });
        const text = await res.text();
        let json = null;
        try {
          json = text ? JSON.parse(text) : null;
        } catch {
          json = { rawText: text };
        }
        if (res.status >= 500 && attempt < this.maxRetries) {
          await new Promise((r) => setTimeout(r, this.baseDelayMs * Math.pow(2, attempt - 1)));
          continue;
        }
        return { ok: res.ok, status: res.status, json };
      } catch (err) {
        lastErr = err;
        if (attempt < this.maxRetries) {
          await new Promise((r) => setTimeout(r, this.baseDelayMs * Math.pow(2, attempt - 1)));
          continue;
        }
      }
    }
    throw new Error(`CMS request failed after retries (${urlPath}): ${redactSensitiveText(lastErr?.message)}`);
  }

  async findAll(collection, extraQuery = 'limit=200&draft=true&depth=0') {
    const res = await this.request(`/api/${collection}?${extraQuery}`, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`GET /api/${collection} failed (${res.status}): ${redactSensitiveText(JSON.stringify(res.json))}`);
    }
    return res.json?.docs || [];
  }

  async create(collection, data) {
    return this.request(`/api/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  async updateById(collection, id, data) {
    return this.request(`/api/${collection}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  async updateGlobal(globalSlug, data) {
    return this.request(`/api/globals/${globalSlug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  async getGlobal(globalSlug, authenticated = true, depth = 2) {
    const headers = authenticated && this.cookie ? { Cookie: this.cookie, Origin: this.baseUrl } : {};
    const res = await fetch(`${this.baseUrl}/api/globals/${globalSlug}?depth=${depth}`, { headers });
    return { ok: res.ok, status: res.status, json: await res.json().catch(() => null) };
  }

  async uploadMedia({ fileBuffer, filename, mimeType, fields }) {
    const form = new FormData();
    form.append('file', new Blob([fileBuffer], { type: mimeType }), filename);
    form.append('_payload', JSON.stringify(fields));
    return this.request('/api/media', {
      method: 'POST',
      body: form,
    });
  }
}
