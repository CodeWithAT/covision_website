import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from 'payload'
import { verificationStatusField } from '../fields/verification'
import { isAdminOrEditor } from '../lib/access'
import {
  UPLOAD_MAX_FILE_BYTES,
  UPLOAD_MAX_REQUEST_BYTES,
  validateUploadedImageBuffer,
} from '../lib/upload-security'

const enforceUploadSecurity: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') {
    return args
  }

  const contentLengthRaw = req.headers?.get?.('content-length')
  if (contentLengthRaw) {
    const contentLength = Number(contentLengthRaw)
    if (Number.isFinite(contentLength) && contentLength > UPLOAD_MAX_REQUEST_BYTES) {
      throw new APIError(
        `Multipart request exceeds maximum allowed size (${UPLOAD_MAX_REQUEST_BYTES} bytes).`,
        413,
        undefined,
        true,
      )
    }
  }

  const file = req.file
  if (!file) {
    return args
  }

  if (!Buffer.isBuffer(file.data)) {
    throw new APIError('Invalid uploaded binary buffer.', 400, undefined, true)
  }

  if (file.size > UPLOAD_MAX_FILE_BYTES) {
    throw new APIError(
      `File size exceeds maximum allowed limit (${UPLOAD_MAX_FILE_BYTES} bytes).`,
      413,
      undefined,
      true,
    )
  }

  try {
    const verified = await validateUploadedImageBuffer({
      buffer: file.data,
      filename: file.name || 'upload.bin',
      declaredMimeType: file.mimetype,
    })
    file.name = verified.safeFilename
    file.mimetype = verified.detectedMime
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid uploaded image asset.'
    const status = message.includes('exceeds maximum') ? 413 : 400
    throw new APIError(message, status, undefined, true)
  }

  return args
}

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
  },
  hooks: {
    beforeOperation: [enforceUploadSecurity],
  },
  upload: {
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
    imageSizes: [
      {
        name: 'thumbnail',
        width: 400,
        height: 250,
        position: 'centre',
      },
      {
        name: 'hero',
        width: 1200,
        height: 630,
        position: 'centre',
      },
    ],
    adminThumbnail: 'thumbnail',
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      defaultValue: 'CoVision media asset',
    },
    {
      name: 'caption',
      type: 'text',
    },
    {
      name: 'sourcePath',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'sha256',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'originalSizeBytes',
      type: 'number',
      admin: { position: 'sidebar' },
    },
    {
      name: 'aliasPaths',
      type: 'array',
      fields: [{ name: 'path', type: 'text', required: true, maxLength: 300 }],
    },
    verificationStatusField('VERIFIED'),
  ],
}
