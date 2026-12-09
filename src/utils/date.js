const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const toDate = (d) => (d instanceof Date ? d : new Date(d))

/** UI format: 09 Dec 2026 */
export function formatDate(d) {
  if (!d) return '—'
  const x = toDate(d)
  if (isNaN(x)) return '—'
  return `${String(x.getDate()).padStart(2, '0')} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`
}

export function formatTime(d) {
  const x = toDate(d)
  let h = x.getHours()
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${String(x.getMinutes()).padStart(2, '0')} ${ampm}`
}

export const formatDateTime = (d) => `${formatDate(d)}, ${formatTime(d)}`

/** ISO date (YYYY-MM-DD) offset from today — used to build relative demo data. */
export function isoDaysFromNow(days) {
  const x = new Date()
  x.setDate(x.getDate() + days)
  // local calendar date (not UTC) so "today" is correct in Bangladesh time
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Local YYYY-MM-DD key for any date/ISO string. */
export function dayKey(d) {
  const x = toDate(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const monthKey = (d) => dayKey(d).slice(0, 7)
export const shortDay = (d) => { const x = toDate(d); return `${String(x.getDate()).padStart(2, '0')} ${MONTHS[x.getMonth()]}` }
export const monthLabel = (key) => MONTHS[Number(key.slice(5, 7)) - 1]

export function daysUntil(d) {
  const ms = toDate(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)
  return Math.round(ms / 86400000)
}
