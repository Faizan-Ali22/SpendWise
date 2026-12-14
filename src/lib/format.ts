const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export const money = (n: number, sign = false) => {
  const s = `Rs\u00a0${nf.format(Math.abs(Math.round(n)))}`
  if (n < 0) return `-\u2060${s}`
  return sign && n > 0 ? `+\u2060${s}` : s
}
export const num = (n: number) => nf.format(Math.round(n))
export const pct = (n: number) => `${(n * 100).toFixed(n < 0.1 && n > 0 ? 1 : 0)}%`
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
