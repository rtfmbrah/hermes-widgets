import type { ElementInfo } from './types'

const ELEMENTS: Record<string, ElementInfo> = {
  H: { symbol: 'H', name: 'Hydrogen', color: '#c9d2df', ballRadius: 0.2, spaceRadius: 1.2 },
  B: { symbol: 'B', name: 'Boron', color: '#e88c8c', ballRadius: 0.3, spaceRadius: 1.65 },
  C: { symbol: 'C', name: 'Carbon', color: '#96a2b4', ballRadius: 0.34, spaceRadius: 1.7 },
  N: { symbol: 'N', name: 'Nitrogen', color: '#5f86ff', ballRadius: 0.31, spaceRadius: 1.55 },
  O: { symbol: 'O', name: 'Oxygen', color: '#ee6a5e', ballRadius: 0.3, spaceRadius: 1.52 },
  F: { symbol: 'F', name: 'Fluorine', color: '#52c7a4', ballRadius: 0.27, spaceRadius: 1.47 },
  Si: { symbol: 'Si', name: 'Silicon', color: '#c9a27a', ballRadius: 0.38, spaceRadius: 2.1 },
  P: { symbol: 'P', name: 'Phosphorus', color: '#e08a3c', ballRadius: 0.38, spaceRadius: 1.8 },
  S: { symbol: 'S', name: 'Sulfur', color: '#e3c04b', ballRadius: 0.38, spaceRadius: 1.8 },
  Cl: { symbol: 'Cl', name: 'Chlorine', color: '#4fb86b', ballRadius: 0.35, spaceRadius: 1.75 },
  Br: { symbol: 'Br', name: 'Bromine', color: '#b0553a', ballRadius: 0.37, spaceRadius: 1.85 },
  I: { symbol: 'I', name: 'Iodine', color: '#9c5bd6', ballRadius: 0.4, spaceRadius: 1.98 },
}

const FALLBACK: ElementInfo = {
  symbol: '?',
  name: 'Unknown',
  color: '#8a94a6',
  ballRadius: 0.32,
  spaceRadius: 1.6,
}

export function getElement(symbol: string): ElementInfo {
  const trimmed = symbol.trim()
  if (!trimmed) return { ...FALLBACK }
  const key = trimmed.length > 1
    ? trimmed[0]!.toUpperCase() + trimmed.slice(1).toLowerCase()
    : trimmed.toUpperCase()
  return ELEMENTS[key] ?? { ...FALLBACK, symbol: key, name: key }
}
