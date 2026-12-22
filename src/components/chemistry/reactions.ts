import type { ReactionSpec } from './types'

export const ZINC_COPPER_REDOX: ReactionSpec = {
  id: 'zn-cu2',
  name: 'Zinc and copper(II)',
  formula: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
  equation: '\\mathrm{Zn + Cu^{2+} \\rightarrow Zn^{2+} + Cu}',
  species: [
    {
      id: 'zinc',
      position: [-2.2, -0.25, 0],
      molecule: {
        name: 'Zinc',
        formula: 'Zn',
        atoms: [{ id: 'zn', element: 'Zn', position: [0, 0, 0] }],
        bonds: [],
      },
    },
    {
      id: 'copper',
      position: [2.2, -0.25, 0],
      molecule: {
        name: 'Copper(II) ion',
        formula: 'Cu²⁺',
        atoms: [{ id: 'cu', element: 'Cu', position: [0, 0, 0], charge: 2 }],
        bonds: [],
      },
    },
  ],
  steps: [
    {
      label: 'Reactants',
      caption: 'Zinc is neutral; copper(II) ions wait in solution.',
      states: {
        zinc: { charge: 0, label: 'Zn' },
        copper: { charge: 2, label: 'Cu²⁺' },
      },
      electrons: { from: 'zinc', to: 'copper', visible: false, progress: 0, count: 2, arc: 1.4 },
    },
    {
      label: 'Oxidation',
      caption: 'Zinc loses two electrons and becomes Zn²⁺.',
      states: {
        zinc: { charge: 2, label: 'Zn²⁺' },
        copper: { charge: 2, label: 'Cu²⁺' },
      },
      electrons: { from: 'zinc', to: 'copper', visible: true, progress: 0.5, count: 2, arc: 1.4 },
    },
    {
      label: 'Reduction',
      caption: 'The electrons reach Cu²⁺; copper metal forms.',
      states: {
        zinc: { charge: 2, label: 'Zn²⁺' },
        copper: { charge: 0, label: 'Cu' },
      },
      electrons: { from: 'zinc', to: 'copper', visible: true, progress: 1, count: 2, arc: 1.4 },
    },
    {
      label: 'Overall',
      caption: 'Zn²⁺ stays in solution while reddish-brown copper deposits.',
      states: {
        zinc: { charge: 2, label: 'Zn²⁺' },
        copper: { charge: 0, label: 'Cu' },
      },
      electrons: { from: 'zinc', to: 'copper', visible: false, progress: 1, count: 2, arc: 1.4 },
    },
  ],
  derivation: [
    {
      tex: '\\mathrm{Zn \\rightarrow Zn^{2+} + 2\\,e^{-}}',
      note: 'Zinc gives up two electrons; its oxidation state rises from 0 to +II.',
    },
    {
      tex: '\\mathrm{Cu^{2+} + 2\\,e^{-} \\rightarrow Cu}',
      note: 'Copper(II) accepts two electrons; its oxidation state drops from +II to 0.',
    },
    {
      tex: '\\mathrm{Zn + Cu^{2+} \\rightarrow Zn^{2+} + Cu}',
      note: 'The electrons cancel, leaving a balanced overall equation.',
    },
  ],
}

export const REACTIONS: Record<string, ReactionSpec> = {
  'zn-cu2': ZINC_COPPER_REDOX,
}
