const formatters = new Map<string, Intl.NumberFormat>()

function formatter(digits: number): Intl.NumberFormat {
  const key = `n${digits}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: digits })
    formatters.set(key, f)
  }
  return f
}

function euroFormatter(digits: number): Intl.NumberFormat {
  const key = `e${digits}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits })
    formatters.set(key, f)
  }
  return f
}

export function formatNumber(value: number, digits = 2): string {
  return formatter(digits).format(value)
}

export function formatEuro(value: number, digits = 0): string {
  return euroFormatter(digits).format(value)
}

export function formatCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${formatNumber(value / 1_000_000, 1)} Mio.`
  if (Math.abs(value) >= 1000) return `${formatNumber(value / 1000, 0)}k`
  return formatNumber(value, Math.abs(value) < 10 ? 1 : 0)
}
