import type { Validate } from 'payload'

export function isSafeHttpOrRelativeUrl(rawValue: string): boolean {
  const trimmed = rawValue.trim()
  if (!trimmed) return false

  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed.charCodeAt(i) < 32 || trimmed.charCodeAt(i) === 127) {
      return false
    }
  }

  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//')
  }

  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const validateSafeUrl: Validate<string | null | undefined> = (value) => {
  if (value === undefined || value === null || value === '') {
    return true
  }
  if (typeof value !== 'string' || !isSafeHttpOrRelativeUrl(value)) {
    return 'URL must be a relative path starting with / or an http(s):// URL'
  }
  return true
}

export const validateAbsoluteHttpUrl: Validate<string | null | undefined> = (value) => {
  if (value === undefined || value === null || value === '') {
    return true
  }
  if (typeof value !== 'string') {
    return 'URL must be an http(s):// URL'
  }
  const trimmed = value.trim()
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return true
    }
  } catch {
    // Fall through to error message
  }
  return 'Must be a valid http:// or https:// URL'
}
