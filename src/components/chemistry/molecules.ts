import type { Molecule } from './types'

export const WATER: Molecule = {
  name: 'Water',
  formula: 'H2O',
  atoms: [
    { id: 'O1', element: 'O', position: [0, -0.391, 0] },
    { id: 'H1', element: 'H', position: [-0.757, 0.195, 0] },
    { id: 'H2', element: 'H', position: [0.757, 0.195, 0] },
  ],
  bonds: [
    { a: 'O1', b: 'H1' },
    { a: 'O1', b: 'H2' },
  ],
};

export const ETHANOL: Molecule = {
  name: 'Ethanol',
  formula: 'C2H6O',
  atoms: [
    { id: 'O1', element: 'O', position: [-1.171, 0.3, 0] },
    { id: 'C1', element: 'C', position: [-0.046, -0.567, 0] },
    { id: 'C2', element: 'C', position: [1.218, 0.267, 0] },
    { id: 'H1', element: 'H', position: [-0.096, -1.212, 0.882] },
    { id: 'H2', element: 'H', position: [-0.095, -1.194, -0.895] },
    { id: 'H3', element: 'H', position: [2.105, -0.372, -0.018] },
    { id: 'H4', element: 'H', position: [1.243, 0.931, -0.87] },
    { id: 'H5', element: 'H', position: [1.262, 0.905, 0.889] },
    { id: 'H6', element: 'H', position: [-1.129, 0.836, 0.81] },
  ],
  bonds: [
    { a: 'O1', b: 'C1' },
    { a: 'O1', b: 'H6' },
    { a: 'C1', b: 'C2' },
    { a: 'C1', b: 'H1' },
    { a: 'C1', b: 'H2' },
    { a: 'C2', b: 'H3' },
    { a: 'C2', b: 'H4' },
    { a: 'C2', b: 'H5' },
  ],
};

export const CAFFEINE: Molecule = {
  name: 'Caffeine',
  formula: 'C8H10N4O2',
  atoms: [
    { id: 'O1', element: 'O', position: [0.47, 2.569, 0.001] },
    { id: 'O2', element: 'O', position: [-3.127, -0.444, 0] },
    { id: 'N1', element: 'N', position: [-0.969, -1.312, 0] },
    { id: 'N2', element: 'N', position: [2.218, 0.141, 0] },
    { id: 'N3', element: 'N', position: [-1.348, 1.08, 0] },
    { id: 'N4', element: 'N', position: [1.412, -1.937, 0] },
    { id: 'C1', element: 'C', position: [0.858, 0.259, -0.001] },
    { id: 'C2', element: 'C', position: [0.39, -1.026, 0] },
    { id: 'C3', element: 'C', position: [0.031, 1.422, -0.001] },
    { id: 'C4', element: 'C', position: [-1.906, -0.249, 0] },
    { id: 'C5', element: 'C', position: [2.503, -1.2, 0] },
    { id: 'C6', element: 'C', position: [-1.428, -2.696, 0.001] },
    { id: 'C7', element: 'C', position: [3.193, 1.206, 0] },
    { id: 'C8', element: 'C', position: [-2.297, 2.188, 0.001] },
    { id: 'H1', element: 'H', position: [3.516, -1.579, 0.001] },
    { id: 'H2', element: 'H', position: [-1.045, -3.197, -0.894] },
    { id: 'H3', element: 'H', position: [-2.519, -2.76, 0.001] },
    { id: 'H4', element: 'H', position: [-1.045, -3.196, 0.896] },
    { id: 'H5', element: 'H', position: [4.199, 0.78, 0] },
    { id: 'H6', element: 'H', position: [3.047, 1.809, -0.899] },
    { id: 'H7', element: 'H', position: [3.047, 1.808, 0.9] },
    { id: 'H8', element: 'H', position: [-1.809, 3.165, 0] },
    { id: 'H9', element: 'H', position: [-2.932, 2.103, 0.888] },
    { id: 'H10', element: 'H', position: [-2.935, 2.102, -0.885] },
  ],
  bonds: [
    { a: 'O1', b: 'C3', order: 2 },
    { a: 'O2', b: 'C4', order: 2 },
    { a: 'N1', b: 'C2' },
    { a: 'N1', b: 'C4' },
    { a: 'N1', b: 'C6' },
    { a: 'N2', b: 'C1' },
    { a: 'N2', b: 'C5' },
    { a: 'N2', b: 'C7' },
    { a: 'N3', b: 'C3' },
    { a: 'N3', b: 'C4' },
    { a: 'N3', b: 'C8' },
    { a: 'N4', b: 'C2' },
    { a: 'N4', b: 'C5', order: 2 },
    { a: 'C1', b: 'C2', order: 2 },
    { a: 'C1', b: 'C3' },
    { a: 'C5', b: 'H1' },
    { a: 'C6', b: 'H2' },
    { a: 'C6', b: 'H3' },
    { a: 'C6', b: 'H4' },
    { a: 'C7', b: 'H5' },
    { a: 'C7', b: 'H6' },
    { a: 'C7', b: 'H7' },
    { a: 'C8', b: 'H8' },
    { a: 'C8', b: 'H9' },
    { a: 'C8', b: 'H10' },
  ],
};

export const MOLECULES = {
  water: WATER,
  ethanol: ETHANOL,
  caffeine: CAFFEINE,
} as const

export type MoleculeName = keyof typeof MOLECULES
