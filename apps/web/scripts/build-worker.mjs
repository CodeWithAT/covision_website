import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const webRoot = path.resolve(__dirname, '..')
const entryFile = path.join(webRoot, 'scripts', 'worker-entry.ts')
const outDir = path.join(webRoot, '.output', 'worker')
const outFile = path.join(outDir, 'index.mjs')

fs.mkdirSync(outDir, { recursive: true })

const bundle = await rolldown({
  input: entryFile,
  platform: 'node',
  external: ['pg-native'],
})

try {
  await bundle.write({
    file: outFile,
    format: 'esm',
    codeSplitting: false,
  })
} finally {
  await bundle.close()
}

const stats = fs.statSync(outFile)
console.log(`Built outbox worker bundle: ${path.relative(webRoot, outFile)} (${(stats.size / 1024).toFixed(1)} kB)`)
