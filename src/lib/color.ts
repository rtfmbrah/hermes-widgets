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
