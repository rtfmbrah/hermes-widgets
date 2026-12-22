import type { ElementInfo } from './types'

const ELEMENTS: Record<string, ElementInfo> = {
  H: { symbol: 'H', name: 'Hydrogen', atomicNumber: 1, atomicMass: 1.008, electronegativity: 2.20, color: '#c9d2df', ballRadius: 0.2, spaceRadius: 1.2 },
  B: { symbol: 'B', name: 'Boron', atomicNumber: 5, atomicMass: 10.81, electronegativity: 2.04, color: '#e88c8c', ballRadius: 0.3, spaceRadius: 1.92 },
  C: { symbol: 'C', name: 'Carbon', atomicNumber: 6, atomicMass: 12.011, electronegativity: 2.55, color: '#96a2b4', ballRadius: 0.34, spaceRadius: 1.7 },
  N: { symbol: 'N', name: 'Nitrogen', atomicNumber: 7, atomicMass: 14.007, electronegativity: 3.04, color: '#5f86ff', ballRadius: 0.31, spaceRadius: 1.55 },
  O: { symbol: 'O', name: 'Oxygen', atomicNumber: 8, atomicMass: 15.999, electronegativity: 3.44, color: '#ee6a5e', ballRadius: 0.3, spaceRadius: 1.52 },
  F: { symbol: 'F', name: 'Fluorine', atomicNumber: 9, atomicMass: 18.998, electronegativity: 3.98, color: '#52c7a4', ballRadius: 0.27, spaceRadius: 1.47 },
  Cu: { symbol: 'Cu', name: 'Copper', atomicNumber: 29, atomicMass: 63.546, electronegativity: 1.90, color: '#c88033', ballRadius: 0.36, spaceRadius: 1.4 },
  Zn: { symbol: 'Zn', name: 'Zinc', atomicNumber: 30, atomicMass: 65.38, electronegativity: 1.65, color: '#7d80b0', ballRadius: 0.36, spaceRadius: 1.39 },
  Si: { symbol: 'Si', name: 'Silicon', atomicNumber: 14, atomicMass: 28.085, electronegativity: 1.90, color: '#c9a27a', ballRadius: 0.38, spaceRadius: 2.1 },
  P: { symbol: 'P', name: 'Phosphorus', atomicNumber: 15, atomicMass: 30.974, electronegativity: 2.19, color: '#e08a3c', ballRadius: 0.38, spaceRadius: 1.8 },
  S: { symbol: 'S', name: 'Sulfur', atomicNumber: 16, atomicMass: 32.06, electronegativity: 2.58, color: '#e3c04b', ballRadius: 0.38, spaceRadius: 1.8 },
  Cl: { symbol: 'Cl', name: 'Chlorine', atomicNumber: 17, atomicMass: 35.45, electronegativity: 3.16, color: '#4fb86b', ballRadius: 0.35, spaceRadius: 1.75 },
  Br: { symbol: 'Br', name: 'Bromine', atomicNumber: 35, atomicMass: 79.904, electronegativity: 2.96, color: '#b0553a', ballRadius: 0.37, spaceRadius: 1.85 },
  I: { symbol: 'I', name: 'Iodine', atomicNumber: 53, atomicMass: 126.904, electronegativity: 2.66, color: '#9c5bd6', ballRadius: 0.4, spaceRadius: 1.98 },
}

const FALLBACK: ElementInfo = {
  symbol: '?',
  name: 'Unknown',
  atomicNumber: 0,
  atomicMass: 0,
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
