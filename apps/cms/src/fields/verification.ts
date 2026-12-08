import type { Field } from 'payload'

export const VERIFICATION_STATUS_OPTIONS = [
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Needs Owner Confirmation', value: 'NEEDS_OWNER_CONFIRMATION' },
  { label: 'Obsolete', value: 'OBSOLETE' },
]

export function verificationStatusField(defaultValue: 'VERIFIED' | 'NEEDS_OWNER_CONFIRMATION' = 'NEEDS_OWNER_CONFIRMATION'): Field {
  return {
    name: 'verificationStatus',
    type: 'select',
    required: true,
    defaultValue,
    options: VERIFICATION_STATUS_OPTIONS,
    admin: {
      position: 'sidebar',
    },
  }
}
