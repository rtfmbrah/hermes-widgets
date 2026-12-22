export function resolveCssColor(el: HTMLElement, variable: string, fallback: string): string {
  const raw = getComputedStyle(el).getPropertyValue(variable).trim() || fallback
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return fallback
  ctx.fillStyle = '#000000'
  ctx.fillStyle = raw
  const normalized = ctx.fillStyle
  if (typeof normalized === 'string' && normalized !== '#000000') return normalized
  return raw.startsWith('#') ? raw : fallback
}

function parseColor(input: string): [number, number, number] {
  const value = input.trim()
  if (value.startsWith('#')) {
    let hex = value.slice(1)
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ]
  }
  const match = value.match(/rgba?\(([^)]+)\)/)
  if (match) {
    const parts = match[1]!.split(/[,\s/]+/).filter(Boolean).map(Number)
    return [parts[0] ?? 128, parts[1] ?? 128, parts[2] ?? 128]
  }
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (ctx) {
    ctx.fillStyle = '#000000'
    ctx.fillStyle = value
    ctx.fillRect(0, 0, 1, 1)
    const pixel = ctx.getImageData(0, 0, 1, 1).data
    return [pixel[0]!, pixel[1]!, pixel[2]!]
  }
  return [128, 128, 128]
}

export function withAlpha(color: string, alpha: number): string {
  const [r, g, b] = parseColor(color)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
