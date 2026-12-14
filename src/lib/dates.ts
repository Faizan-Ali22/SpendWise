const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toISO(new Date())
export const nowTime = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (iso: string, n: number) => {
  const d = parse(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export const diffDays = (a: string, b: string) =>
  Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)

export const monthKey = (iso: string) => iso.slice(0, 7)
export const monthStart = (key: string) => `${key}-01`
export const monthEnd = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return toISO(new Date(y, m, 0))
}
export const shiftMonth = (key: string, n: number) => {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
export const daysInMonth = (key: string) => Number(monthEnd(key).slice(8))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const fmtMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return `${LONG[m - 1]} ${y}`
}
export const fmtShort = (iso: string) => {
  const d = parse(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}
export const fmtDay = (iso: string) => {
  const t = today()
  if (iso === t) return 'Today'
  if (iso === addDays(t, -1)) return 'Yesterday'
  if (iso === addDays(t, 1)) return 'Tomorrow'
  const d = parse(iso)
  return `${WD[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export const weekday = (iso: string) => parse(iso).getDay()
export const WD_SHORT = WD
export const MONTHS_SHORT = MONTHS
/** "Monday, 14 December" (adds the year when it isn't this year) */
export const fmtLong = (iso: string) => {
  const d = parse(iso)
  const y = d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${LONG[d.getMonth()]}${y}`
}
/** "1 – 7 Dec" or "29 Nov – 5 Dec" */
export const fmtRange = (a: string, b: string) => {
  const x = parse(a)
  const y = parse(b)
  return x.getMonth() === y.getMonth() ? `${x.getDate()} – ${y.getDate()} ${MONTHS[y.getMonth()]}` : `${fmtShort(a)} – ${fmtShort(b)}`
}
