import fs from 'node:fs'
import path from 'node:path'

const SCAN_ROOTS = [
  path.resolve('apps/web/src'),
  path.resolve('packages/shared/src'),
]

const FORBIDDEN_PATTERNS = [
  { name: 'mockData_import', regex: /\bmockData\b|src\/data\//g },
  { name: 'unverified_phone', regex: /\+1\s*\(415\)\s*890-4820/g },
  { name: 'vercel_sister_banner', regex: /cogni-media-web\.vercel\.app/g },
  { name: 'generic_social_linkedin', regex: /https:\/\/linkedin\.com(?:['"`\s/)]|$)/g },
  { name: 'generic_social_instagram', regex: /https:\/\/instagram\.com(?:['"`\s/)]|$)/g },
  { name: 'unverified_brand_novapay', regex: /\bNOVAPAY\b|\bFILA\b/g },
  { name: 'unverified_saas_subdomain', regex: /finexy\.covision|datapulse\.covision/g },
  { name: 'legacy_vite_root_component', regex: /\.\.\/\.\.\/src\/components\//g },
]

function walkFiles(dir) {
  const results = []
  if (!fs.existsSync(dir)) return results
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath))
    } else if (/\.(ts|tsx|js|mjs|css)$/.test(entry.name)) {
      results.push(fullPath)
    }
  }
  return results
}

const files = SCAN_ROOTS.flatMap(walkFiles)
const findings = []

for (const file of files) {
  const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
  const content = fs.readFileSync(file, 'utf8')
  for (const rule of FORBIDDEN_PATTERNS) {
    const matches = content.match(rule.regex)
    if (matches && matches.length > 0) {
      findings.push({ file: rel, rule: rule.name, count: matches.length })
    }
  }
}

const report = {
  scannedFiles: files.length,
  violationsCount: findings.length,
  findings,
}

console.log(JSON.stringify(report, null, 2))
if (findings.length > 0) {
  process.exit(1)
}
