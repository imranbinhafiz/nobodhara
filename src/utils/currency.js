const fmt = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 })
const fmt2 = new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** ৳ 1,450 — whole taka by default, pass decimals=true for ৳ 1,450.50 */
export const formatBDT = (n, decimals = false) =>
  `৳${(decimals ? fmt2 : fmt).format(Number(n) || 0)}`

export const formatNumber = (n) => fmt.format(Number(n) || 0)
