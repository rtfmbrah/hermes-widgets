export interface SvgTooltipLine {
  text: string
  bold?: boolean
  muted?: boolean
  color?: string
}

export const TOOLTIP_ROW_HEIGHT = 13

export function tooltipBoxHeight(rows: number, top = 12): number {
  return top + rows * TOOLTIP_ROW_HEIGHT
}

export function estimateTooltipWidth(
  lines: ReadonlyArray<Pick<SvgTooltipLine, 'text' | 'bold'>>,
  options: { min: number, max: number, boldChar?: number, char?: number, padding?: number },
): number {
  const char = options.char ?? 5.8
  const boldChar = options.boldChar ?? char
  const padding = options.padding ?? 18
  const widest = Math.max(0, ...lines.map(line => line.text.length * (line.bold ? boldChar : char)))
  return Math.min(options.max, Math.max(options.min, widest + padding))
}

export function clampTooltipLeft(left: number, boxWidth: number, boundsWidth: number, margin = 4): number {
  return Math.min(Math.max(margin, left), Math.max(margin, boundsWidth - boxWidth - margin))
}
