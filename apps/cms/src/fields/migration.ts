import type { Field } from 'payload'

export function externalIdField(): Field {
  return {
    name: 'externalId',
    type: 'text',
    unique: true,
    index: true,
    admin: {
      position: 'sidebar',
      description: 'Deterministic source record identifier used for idempotent migration',
    },
  }
}

export function visibilityStateField(
  defaultValue: 'active' | 'hidden_commented' | 'archived_route' | 'draft_legal' = 'active',
): Field {
  return {
    name: 'visibilityState',
    type: 'select',
    required: true,
    defaultValue,
    options: [
      { label: 'Active in Original UI', value: 'active' },
      { label: 'Hidden / Commented in Source', value: 'hidden_commented' },
      { label: 'Archived / Replaced Route', value: 'archived_route' },
      { label: 'Draft Legal Modal Content', value: 'draft_legal' },
    ],
    admin: {
      position: 'sidebar',
    },
  }
}

export function sourceComponentField(): Field {
  return {
    name: 'sourceComponent',
    type: 'text',
    maxLength: 160,
    admin: {
      position: 'sidebar',
    },
  }
}

export function verificationNotesField(): Field {
  return {
    name: 'verificationNotes',
    type: 'textarea',
    maxLength: 500,
    admin: {
      position: 'sidebar',
    },
  }
}

export function keyValueMetricsField(name = 'metrics'): Field {
  return {
    name,
    type: 'array',
    fields: [
      { name: 'label', type: 'text', required: true, maxLength: 100 },
      { name: 'value', type: 'text', required: true, maxLength: 100 },
    ],
  }
}
