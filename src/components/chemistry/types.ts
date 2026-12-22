export type Vec3 = [number, number, number]

export type MoleculeMode = 'ball-stick' | 'space-filling'

export interface Atom {
  id: string
  element: string
  position: Vec3
  label?: string
  charge?: number
  color?: string
  radius?: number
}

export interface Bond {
  a: string
  b: string
  order?: 1 | 2 | 3
}

export interface Molecule {
  name: string
  formula: string
  atoms: Atom[]
  bonds: Bond[]
}

export interface ElementInfo {
  symbol: string
  name: string
  atomicNumber: number
  atomicMass: number
  electronegativity?: number
  color: string
  ballRadius: number
  spaceRadius: number
}
