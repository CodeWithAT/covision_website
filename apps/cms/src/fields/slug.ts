import type { Field } from 'payload'

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

export function slugField(options?: {
  sourceField?: string
  unique?: boolean
  required?: boolean
}): Field {
  const sourceField = options?.sourceField || 'title'
  return {
    name: 'slug',
    type: 'text',
    required: options?.required ?? true,
    unique: options?.unique ?? true,
    index: true,
    admin: {
      position: 'sidebar',
    },
    validate: (value: unknown) => {
      if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
        return 'Slug must contain lowercase letters, numbers, and single hyphens only'
      }
      return true
    },
    hooks: {
      beforeValidate: [
        ({ value, siblingData }) => {
          if (typeof value === 'string' && value.trim()) {
            return slugifyText(value)
          }
          const source = siblingData?.[sourceField]
          if (typeof source === 'string' && source.trim()) {
            return slugifyText(source)
          }
          return value
        },
      ],
    },
  }
}
