// The API sends calendar dates as "YYYY-MM-DD". Parse them as local dates. `new Date(iso)` would
// read them as UTC midnight, which shows the previous day in US time zones.
export function parseDateOnly(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toDateOnly(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(iso: string, days: number): string {
  const date = parseDateOnly(iso)
  date.setDate(date.getDate() + days)
  return toDateOnly(date)
}

/** "Today", "Tomorrow", "3 days overdue", or "Thu, Dec 4". */
export function describeDue(dueDate: string, today: string): string {
  if (dueDate === today) return 'Today'
  if (dueDate === addDays(today, 1)) return 'Tomorrow'
  const diff = Math.round((parseDateOnly(today).getTime() - parseDateOnly(dueDate).getTime()) / 86_400_000)
  if (diff > 0) return diff === 1 ? '1 day overdue' : `${diff} days overdue`
  return parseDateOnly(dueDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
