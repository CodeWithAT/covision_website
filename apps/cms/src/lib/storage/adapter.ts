import {
  CreateBucketCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'

export type StorageProviderKind = 'minio-poc' | 's3' | 'r2-s3'

export interface MediaStorageConfig {
  provider: StorageProviderKind
  endpoint: string
  bucket: string
  region: string
  accessKeyId: string
  secretAccessKey: string
  forcePathStyle: boolean
  publicBaseUrl?: string
}

export interface MediaStorageHealth {
  ok: boolean
  provider: StorageProviderKind
  bucket: string
  endpointHost: string
  latencyMs: number
  error?: string
}

export interface StorageObjectMetadata {
  key: string
  sizeBytes?: number
  contentType?: string
  eTag?: string
  lastModified?: string
}

export function sanitizeStorageKey(rawKey: string): string {
  const normalized = rawKey
    .replaceAll('\\', '/')
    .replaceAll('\0', '')
    .split('/')
    .filter((segment) => segment && segment !== '.' && segment !== '..')
    .join('/')
  if (!normalized) {
    throw new Error('Invalid empty object storage key')
  }
  return normalized
}

export function resolveMediaStorageConfig(): MediaStorageConfig {
  const rawProvider = (process.env.STORAGE_PROVIDER || 'minio-poc').toLowerCase()
  const provider: StorageProviderKind =
    rawProvider === 's3' || rawProvider === 'r2-s3' ? rawProvider : 'minio-poc'

  const endpoint =
    process.env.STORAGE_ENDPOINT || process.env.MINIO_ENDPOINT || 'http://minio:9000'
  const bucket =
    process.env.STORAGE_BUCKET || process.env.MINIO_BUCKET || 'covision-media'
  const region = process.env.STORAGE_REGION || process.env.MINIO_REGION || 'us-east-1'
  const accessKeyId =
    process.env.STORAGE_ACCESS_KEY || process.env.MINIO_ACCESS_KEY || ''
  const secretAccessKey =
    process.env.STORAGE_SECRET_KEY || process.env.MINIO_SECRET_KEY || ''
  const forcePathStyle =
    (process.env.STORAGE_FORCE_PATH_STYLE || 'true').toLowerCase() !== 'false'
  const publicBaseUrl =
    process.env.STORAGE_PUBLIC_BASE_URL || process.env.MINIO_PUBLIC_URL || undefined

  return {
    provider,
    endpoint,
    bucket,
    region,
    accessKeyId,
    secretAccessKey,
    forcePathStyle,
    publicBaseUrl,
  }
}

export function buildPublicMediaUrl(
  filename: string,
  config: MediaStorageConfig = resolveMediaStorageConfig(),
): string {
  const safeKey = sanitizeStorageKey(filename)
  if (config.publicBaseUrl) {
    return `${config.publicBaseUrl.replace(/\/+$/, '')}/${safeKey}`
  }
  return `/api/media/file/${encodeURIComponent(safeKey)}`
}

export class S3CompatibleStorageAdapter {
  readonly config: MediaStorageConfig
  private readonly client: S3Client

  constructor(config: MediaStorageConfig = resolveMediaStorageConfig()) {
    this.config = config
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }

  async ensureBucketReady(): Promise<void> {
    for (let attempt = 1; attempt <= 12; attempt += 1) {
      try {
        await this.client.send(new HeadBucketCommand({ Bucket: this.config.bucket }))
        break
      } catch {
        try {
          await this.client.send(new CreateBucketCommand({ Bucket: this.config.bucket }))
          break
        } catch (err) {
          if (attempt === 12) {
            console.warn('[CMS Storage] Bucket initialization deferred:', err)
            return
          }
          await new Promise((resolve) => setTimeout(resolve, 1500))
        }
      }
    }

    // Apply public read policy only for local MinIO POC when explicit private mode is not set
    if (process.env.STORAGE_PUBLIC_READ_POLICY !== 'false') {
      try {
        await this.client.send(
          new PutBucketPolicyCommand({
            Bucket: this.config.bucket,
            Policy: JSON.stringify({
              Version: '2012-10-17',
              Statement: [
                {
                  Sid: 'PublicReadGetObject',
                  Effect: 'Allow',
                  Principal: '*',
                  Action: ['s3:GetObject'],
                  Resource: [`arn:aws:s3:::${this.config.bucket}/*`],
                },
              ],
            }),
          }),
        )
      } catch (err) {
        console.warn('[CMS Storage] Bucket policy skipped:', err)
      }
    }
  }

  async checkHealth(): Promise<MediaStorageHealth> {
    const start = Date.now()
    let endpointHost = this.config.endpoint
    try {
      endpointHost = new URL(this.config.endpoint).host
    } catch {
      // keep raw string
    }

    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.config.bucket }))
      return {
        ok: true,
        provider: this.config.provider,
        bucket: this.config.bucket,
        endpointHost,
        latencyMs: Date.now() - start,
      }
    } catch (error) {
      return {
        ok: false,
        provider: this.config.provider,
        bucket: this.config.bucket,
        endpointHost,
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  async putObject(params: {
    key: string
    body: Uint8Array | Buffer
    contentType: string
  }): Promise<StorageObjectMetadata> {
    const safeKey = sanitizeStorageKey(params.key)
    const out = await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: safeKey,
        Body: params.body,
        ContentType: params.contentType,
      }),
    )
    return {
      key: safeKey,
      sizeBytes: params.body.byteLength,
      contentType: params.contentType,
      eTag: out.ETag,
    }
  }

  async headObject(key: string): Promise<StorageObjectMetadata | null> {
    const safeKey = sanitizeStorageKey(key)
    try {
      const head = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.config.bucket,
          Key: safeKey,
        }),
      )
      return {
        key: safeKey,
        sizeBytes: head.ContentLength,
        contentType: head.ContentType,
        eTag: head.ETag,
        lastModified: head.LastModified?.toISOString(),
      }
    } catch {
      return null
    }
  }

  async deleteObject(key: string): Promise<void> {
    const safeKey = sanitizeStorageKey(key)
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.config.bucket,
        Key: safeKey,
      }),
    )
  }
}

let adapterSingleton: S3CompatibleStorageAdapter | null = null

export function getMediaStorageAdapter(): S3CompatibleStorageAdapter {
  if (!adapterSingleton) {
    adapterSingleton = new S3CompatibleStorageAdapter()
  }
  return adapterSingleton
}
