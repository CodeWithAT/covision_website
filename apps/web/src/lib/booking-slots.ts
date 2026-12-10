export interface BusinessDayOption {
  isoDate: string
  dayShort: string
  dateLabel: string
}

export interface CallTimeSlot {
  id: string
  label: string
  detail: string
}

export const CALL_TIME_SLOTS: CallTimeSlot[] = [
  { id: '10:00-ist', label: '10:00 IST', detail: 'APAC / Morning India' },
  { id: '14:00-ist', label: '14:00 IST', detail: '08:30 UTC • EU Morning' },
  { id: '16:30-ist', label: '16:30 IST', detail: '11:00 UTC • UK / EU Midday' },
  { id: '18:30-ist', label: '18:30 IST', detail: '08:00 US East • Overlap' },
]

/** Returns the next N Mon–Fri business days starting from tomorrow. */
export function getUpcomingBusinessDays(count = 5, fromDate = new Date()): BusinessDayOption[] {
  const days: BusinessDayOption[] = []
  const cursor = new Date(
    Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate()),
  )
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  while (days.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    const dow = cursor.getUTCDay()
    if (dow === 0 || dow === 6) continue

    const yyyy = cursor.getUTCFullYear()
    const mm = String(cursor.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(cursor.getUTCDate()).padStart(2, '0')
    days.push({
      isoDate: `${yyyy}-${mm}-${dd}`,
      dayShort: dayNames[dow] || 'Day',
      dateLabel: `${cursor.getUTCDate()} ${monthNames[cursor.getUTCMonth()] || ''}`,
    })
  }
  return days
}

export function formatSelectedCallSlot(day: BusinessDayOption, slot: CallTimeSlot, timeZone?: string): string {
  const tzPart = timeZone ? ` (Visitor TZ: ${timeZone})` : ''
  return `${day.dayShort}, ${day.dateLabel} (${day.isoDate}) at ${slot.label}${tzPart}`
}

export function getConfiguredCalendarBookingUrl(): string | null {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>).VITE_CALENDAR_BOOKING_URL
      : undefined
  const clean = (raw || '').trim()
  if (clean.startsWith('https://')) return clean
  return null
}
