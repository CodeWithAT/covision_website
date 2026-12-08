import { execSync } from 'node:child_process'
import zlib from 'node:zlib'

const CMS_URL = process.env.POC_CMS_URL || 'http://localhost:8081'
const MINIO_URL = process.env.POC_MINIO_URL || 'http://127.0.0.1:9000'
const ADMIN_EMAIL = process.env.CMS_ADMIN_EMAIL || 'admin@covisioninfotech.local'
const ADMIN_PASSWORD = process.env.CMS_ADMIN_PASSWORD || 'CoVisionPocAdmin!2026'

const results = []
function record(name, pass, detail) {
  results.push({ name, pass, detail })
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}: ${detail}`)
  if (!pass) process.exitCode = 1
}

function buildPngBuffer(width, height) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1)
    raw[rowStart] = 0
    for (let x = 0; x < width; x += 1) {
      const idx = rowStart + 1 + x * 4
      raw[idx] = 0
      raw[idx + 1] = 82
      raw[idx + 2] = 203
      raw[idx + 3] = 255
    }
  }
  const crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crcTable[n] = c >>> 0
  }
  const crc32 = (buf) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length, 0)
    const typeBuf = Buffer.from(type, 'ascii')
    const crcBuf = Buffer.alloc(4)
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
    return Buffer.concat([len, typeBuf, data, crcBuf])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

async function waitForCmsHealthy() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const r = await fetch(`${CMS_URL}/healthz`)
      if (r.ok) return await r.json()
    } catch {
      // Wait for container restart
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
  throw new Error('CMS failed to recover /healthz after restart')
}

async function run() {
  // 1. Standalone CMS healthz + favicon
  const healthRes = await fetch(`${CMS_URL}/healthz`)
  const healthJson = await healthRes.json()
  const faviconRes = await fetch(`${CMS_URL}/favicon.ico`)
  record(
    'Standalone CMS Health & Storage Readiness',
    healthRes.status === 200 &&
      healthJson.standalone === true &&
      healthJson.database?.ok === true &&
      healthJson.storage?.ok === true &&
      faviconRes.status === 200,
    `status=${healthRes.status} provider=${healthJson.storage?.provider} bucket=${healthJson.storage?.bucket} favicon=${faviconRes.status}`,
  )

  // Login to CMS
  const loginRes = await fetch(`${CMS_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: CMS_URL },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  })
  const adminCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0]

  // 2. Upload 800x600 PNG -> verify Sharp native resize in standalone image -> MinIO objects exist
  const filename = `phase3e-sharp-${Date.now()}.png`
  const form = new FormData()
  form.append('file', new Blob([buildPngBuffer(800, 600)], { type: 'image/png' }), filename)
  form.append('_payload', JSON.stringify({ alt: 'Phase 3E Standalone Sharp Check' }))

  const uploadRes = await fetch(`${CMS_URL}/api/media`, {
    method: 'POST',
    headers: { Cookie: adminCookie, Origin: CMS_URL },
    body: form,
  })
  const uploadJson = await uploadRes.json()
  const doc = uploadJson.doc
  const thumbFilename = doc?.sizes?.thumbnail?.filename
  const thumbProxy = thumbFilename ? await fetch(`${CMS_URL}${doc.sizes.thumbnail.url}`) : null
  const origMinio = doc?.filename ? await fetch(`${MINIO_URL}/covision-media/${doc.filename}`) : null

  record(
    'Standalone Sharp Resize & S3 Storage Upload',
    uploadRes.status === 201 &&
      Boolean(thumbFilename) &&
      Boolean(thumbProxy?.ok) &&
      Boolean(origMinio?.ok),
    `upload=${uploadRes.status} orig=${doc?.filename} thumb=${thumbFilename} minio=${origMinio?.status}`,
  )

  // 3. Container restart persistence verification
  execSync('docker compose --env-file .env.poc -f docker-compose.poc.yml restart cms', {
    stdio: 'pipe',
  })
  const recoveredHealth = await waitForCmsHealthy()
  const persistDocRes = await fetch(`${CMS_URL}/api/media/${doc.id}`, {
    headers: { Cookie: adminCookie },
  })
  const persistFileRes = await fetch(`${CMS_URL}${doc.url}`)

  record(
    'Container Restart Persistence (Postgres + MinIO)',
    recoveredHealth.status === 'ok' && persistDocRes.status === 200 && persistFileRes.status === 200,
    `postRestartHealth=${recoveredHealth.status} docFetch=${persistDocRes.status} fileFetch=${persistFileRes.status}`,
  )

  // 4. Clean object deletion from CMS & MinIO
  const delRes = await fetch(`${CMS_URL}/api/media/${doc.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie, Origin: CMS_URL },
  })
  await new Promise((r) => setTimeout(r, 400))
  const afterDelMinio = await fetch(`${MINIO_URL}/covision-media/${doc.filename}`)
  record(
    'Media & Object Deletion Lifecycle',
    delRes.ok && afterDelMinio.status === 404,
    `cmsDelete=${delRes.status} minioAfterDelete=${afterDelMinio.status}`,
  )
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
