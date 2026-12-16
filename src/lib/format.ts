const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export const money = (n: number, sign = false) => {
  const s = `Rs\u00a0${nf.format(Math.abs(Math.round(n)))}`
  if (n < 0) return `-\u2060${s}`
  return sign && n > 0 ? `+\u2060${s}` : s
}
export const num = (n: number) => nf.format(Math.round(n))
/** "1 entry", "2 entries" */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
export const pct = (n: number) => `${(n * 100).toFixed(n < 0.1 && n > 0 ? 1 : 0)}%`
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
/** short figure for tight spaces: 950, 1.2k, 12k, 1.5M */
export const compact = (n: number) => {
  const a = Math.abs(Math.round(n))
  const s = a < 1000 ? String(a) : a < 10000 ? `${(a / 1000).toFixed(1).replace(/\.0$/, '')}k` : a < 1e6 ? `${Math.round(a / 1000)}k` : `${(a / 1e6).toFixed(1).replace(/\.0$/, '')}M`
  return n < 0 ? `-${s}` : s
}
