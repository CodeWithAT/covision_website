import path from 'node:path'
import sharp from 'sharp'

export const UPLOAD_MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MiB individual image limit
export const UPLOAD_MAX_REQUEST_BYTES = 6 * 1024 * 1024 // 6 MiB multipart envelope limit
export const UPLOAD_MAX_DIMENSION_PX = 8192
export const UPLOAD_MAX_INPUT_PIXELS = 67_108_864 // 8192 * 8192 decompression-bomb protection
export const UPLOAD_MAX_CONCURRENT_TRANSFORMS = 4

export const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])
export const ALLOWED_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])

export type DetectedImageKind = 'image/png' | 'image/jpeg' | 'image/webp'

/**
 * Inspects actual leading binary signatures (magic bytes) rather than trusting client MIME headers.
 */
export function detectImageSignature(buffer: Uint8Array): DetectedImageKind | null {
  if (buffer.byteLength < 12) return null

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png'
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }

  // WebP: "RIFF" + 4 bytes + "WEBP"
  const riff = String.fromCharCode(buffer[0], buffer[1], buffer[2], buffer[3])
  const webp = String.fromCharCode(buffer[8], buffer[9], buffer[10], buffer[11])
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp'
  }

  return null
}

/** Rejects SVG / HTML / XML active-content payloads disguised with image extensions or headers. */
export function containsMarkupSignature(buffer: Uint8Array): boolean {
  const head = Buffer.from(buffer.subarray(0, Math.min(512, buffer.byteLength)))
    .toString('utf8')
    .trimStart()
    .toLowerCase()
  return (
    head.startsWith('<svg') ||
    head.startsWith('<?xml') ||
    head.startsWith('<!doctype') ||
    head.startsWith('<html') ||
    head.includes('<script')
  )
}

export function sanitizeStorageFilename(filename: string): string {
  const base = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '-')
  return base.replace(/^-+/, '') || `upload-${Date.now()}.png`
}

let inFlightSharpCount = 0

async function runWithSharpConcurrencyLimit<T>(fn: () => Promise<T>): Promise<T> {
  if (inFlightSharpCount >= UPLOAD_MAX_CONCURRENT_TRANSFORMS) {
    throw new Error('Image processing capacity limit exceeded; please retry shortly.')
  }
  inFlightSharpCount += 1
  try {
    return await fn()
  } finally {
    inFlightSharpCount -= 1
  }
}

export async function validateUploadedImageBuffer(input: {
  buffer: Buffer
  filename: string
  declaredMimeType?: string
}): Promise<{ detectedMime: DetectedImageKind; width: number; height: number; safeFilename: string }> {
  const { buffer, filename, declaredMimeType } = input

  if (!buffer || buffer.byteLength === 0) {
    throw new Error('Uploaded file buffer is empty.')
  }

  if (buffer.byteLength > UPLOAD_MAX_FILE_BYTES) {
    throw new Error(
      `File size (${buffer.byteLength} bytes) exceeds maximum allowed limit (${UPLOAD_MAX_FILE_BYTES} bytes).`,
    )
  }

  const ext = path.extname(filename).toLowerCase()
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    throw new Error(`File extension "${ext || 'none'}" is not permitted. Allowed: .png, .jpg, .jpeg, .webp.`)
  }

  if (declaredMimeType && !ALLOWED_IMAGE_MIMES.has(declaredMimeType.toLowerCase())) {
    throw new Error(`Declared MIME type "${declaredMimeType}" is not permitted.`)
  }

  if (containsMarkupSignature(buffer)) {
    throw new Error('SVG, HTML, and XML payloads are strictly prohibited in media uploads.')
  }

  const detectedMime = detectImageSignature(buffer)
  if (!detectedMime) {
    throw new Error('File contents do not match a valid PNG, JPEG, or WebP binary signature.')
  }

  const extMatchesSignature =
    (detectedMime === 'image/png' && ext === '.png') ||
    (detectedMime === 'image/jpeg' && (ext === '.jpg' || ext === '.jpeg')) ||
    (detectedMime === 'image/webp' && ext === '.webp')

  if (!extMatchesSignature) {
    throw new Error(`File extension "${ext}" does not match binary signature "${detectedMime}".`)
  }

  const metadata = await runWithSharpConcurrencyLimit(() =>
    sharp(buffer, { limitInputPixels: UPLOAD_MAX_INPUT_PIXELS }).metadata(),
  )

  const width = metadata.width ?? 0
  const height = metadata.height ?? 0
  if (
    width < 1 ||
    height < 1 ||
    width > UPLOAD_MAX_DIMENSION_PX ||
    height > UPLOAD_MAX_DIMENSION_PX
  ) {
    throw new Error(
      `Image dimensions (${width}x${height}) violate allowed bounds (1x1 to ${UPLOAD_MAX_DIMENSION_PX}x${UPLOAD_MAX_DIMENSION_PX}).`,
    )
  }

  return {
    detectedMime,
    width,
    height,
    safeFilename: sanitizeStorageFilename(filename),
  }
}
