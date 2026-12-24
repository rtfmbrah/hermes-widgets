import type { Component } from 'vue'
import BarChartDemo from './BarChartDemo.vue'
import ScatterDemo from './ScatterDemo.vue'
import HeatmapDemo from './HeatmapDemo.vue'
import SparklineDemo from './SparklineDemo.vue'
import CompoundInterest from '@/components/calc/CompoundInterest.vue'
import EmbedDemos from './EmbedDemos.vue'
import ExplainerDemo from './ExplainerDemo.vue'
import FunctionPlot from '@/components/chart/FunctionPlot.vue'
import HandshakeDemo from './HandshakeDemo.vue'
import HexPortsDiagram from './HexPortsDiagram.vue'
import MathDemo from './MathDemo.vue'
import MatrixDemo from './MatrixDemo.vue'
import VectorFieldDemo from './VectorFieldDemo.vue'
import SurfaceDemo from './SurfaceDemo.vue'
import TaylorDemo from './TaylorDemo.vue'
import ModularDeployment from './ModularDeployment.vue'
import SequenceDemo from './SequenceDemo.vue'
import TimingDemo from './TimingDemo.vue'
import DijkstraDemo from './DijkstraDemo.vue'
import StateMachineDemo from './StateMachineDemo.vue'
import GanttDemo from './GanttDemo.vue'
import PipelineDemo from './PipelineDemo.vue'
import MemoryDemo from './MemoryDemo.vue'
import FlashcardsDemo from './FlashcardsDemo.vue'
import SvgSketch from './SvgSketch.vue'
import MapDemo from './MapDemo.vue'
import HtmlViewDemo from './HtmlViewDemo.vue'
import ThreePlayground from './ThreePlayground.vue'
import MoleculeDemo from './MoleculeDemo.vue'
import ReactionDemo from './ReactionDemo.vue'

export type WidgetGroup =
  | 'Charts & Plots'
  | 'Diagrams'
  | 'Math & Simulation'
  | 'Study & Practice'
  | '3D & Explainers'
  | 'Templates & Canvases'

export const widgetGroupOrder: WidgetGroup[] = [
  'Charts & Plots',
  'Diagrams',
  'Math & Simulation',
  'Study & Practice',
  '3D & Explainers',
  'Templates & Canvases',
]

export interface WidgetEntry {
  slug: string
  title: string
  lead: string
  group: WidgetGroup
  component: Component
}

export const widgets: WidgetEntry[] = [
  {
    slug: 'hex-ports-diagram',
    title: 'Hexagonal: Ports & Adapters',
    lead: 'Core, ports and swappable adapters',
    group: 'Diagrams',
    component: HexPortsDiagram,
  },
  {
    slug: 'modular-deployment',
    title: 'Modular → Microservice',
    lead: 'Same core, only the adapter changes',
    group: 'Diagrams',
    component: ModularDeployment,
  },
  {
    slug: 'function-plot',
    title: 'Function Plot',
    lead: 'Any function, LaTeX notation included',
    group: 'Charts & Plots',
    component: FunctionPlot,
  },
  {
    slug: 'bar-chart-demo',
    title: 'Bar Chart',
    lead: 'Grouped or stacked bars with hover details',
    group: 'Charts & Plots',
    component: BarChartDemo,
  },
  {
    slug: 'scatter-demo',
    title: 'Scatter Plot',
    lead: 'Grouped points, least-squares line and hover details',
    group: 'Charts & Plots',
    component: ScatterDemo,
  },
  {
    slug: 'heatmap-demo',
    title: 'Heatmap',
    lead: 'Weekday and hour grid with hover readout',
    group: 'Charts & Plots',
    component: HeatmapDemo,
  },
  {
    slug: 'sparkline-demo',
    title: 'KPI Cards',
    lead: 'Metric cards with sparklines and deltas',
    group: 'Charts & Plots',
    component: SparklineDemo,
  },
  {
    slug: 'compound-interest',
    title: 'Compound Interest',
    lead: 'Starting capital, contribution, rate and term',
    group: 'Math & Simulation',
    component: CompoundInterest,
  },
  {
    slug: 'sequence-demo',
    title: 'Sequence Diagram',
    lead: 'Actors, lifelines and typed messages',
    group: 'Diagrams',
    component: SequenceDemo,
  },
  {
    slug: 'timing-demo',
    title: 'Timing Diagram',
    lead: 'Digital waveforms, buses and clock edges',
    group: 'Diagrams',
    component: TimingDemo,
  },
  {
    slug: 'dijkstra-demo',
    title: 'Node Graph',
    lead: 'Dijkstra shortest path with animated steps',
    group: 'Diagrams',
    component: DijkstraDemo,
  },
  {
    slug: 'memory-demo',
    title: 'Memory Layout',
    lead: 'Stack, heap, data and text segments',
    group: 'Diagrams',
    component: MemoryDemo,
  },
  {
    slug: 'pipeline-demo',
    title: 'CPU Pipeline',
    lead: 'Five-stage pipeline with a load-use stall',
    group: 'Diagrams',
    component: PipelineDemo,
  },
  {
    slug: 'gantt-demo',
    title: 'Gantt Chart',
    lead: 'Round-robin CPU schedule with process rows',
    group: 'Charts & Plots',
    component: GanttDemo,
  },
  {
    slug: 'state-machine-demo',
    title: 'State Machine',
    lead: 'Door lock states, transitions and a self-loop',
    group: 'Diagrams',
    component: StateMachineDemo,
  },
  {
    slug: 'flashcards-demo',
    title: 'Flashcards',
    lead: 'Flip-and-reveal study deck with navigation',
    group: 'Study & Practice',
    component: FlashcardsDemo,
  },
  {
    slug: 'math-demo',
    title: 'Math Derivation',
    lead: 'Typeset formulas and stepped derivations',
    group: 'Math & Simulation',
    component: MathDemo,
  },
  {
    slug: 'matrix-demo',
    title: 'Matrix Transform',
    lead: 'Interactive 2×2 linear transformation on the unit grid',
    group: 'Math & Simulation',
    component: MatrixDemo,
  },
  {
    slug: 'vector-field-demo',
    title: 'Vector Field',
    lead: 'Phase portrait with click-to-trace trajectories',
    group: 'Math & Simulation',
    component: VectorFieldDemo,
  },
  {
    slug: 'surface-demo',
    title: 'Surface Plot',
    lead: 'Interactive 3D surfaces with orbit controls',
    group: 'Math & Simulation',
    component: SurfaceDemo,
  },
  {
    slug: 'taylor-demo',
    title: 'Taylor Approximation',
    lead: 'Maclaurin polynomials approaching sin x',
    group: 'Math & Simulation',
    component: TaylorDemo,
  },
  {
    slug: 'three-playground',
    title: '3D View (Three.js)',
    lead: 'Template: free scene, built-in controls',
    group: '3D & Explainers',
    component: ThreePlayground,
  },
  {
    slug: 'svg-sketch',
    title: 'SVG Sketch',
    lead: 'Free SVG canvas for diagrams and sketches',
    group: 'Templates & Canvases',
    component: SvgSketch,
  },
  {
    slug: 'map-demo',
    title: 'Explore Cologne',
    lead: 'Browse restaurants, find nearby places, or plan a route by car, bike, foot or transit',
    group: 'Templates & Canvases',
    component: MapDemo,
  },
  {
    slug: 'html-view',
    title: 'HTML View',
    lead: 'Run, inspect and download any self-contained HTML app',
    group: 'Templates & Canvases',
    component: HtmlViewDemo,
  },
  {
    slug: 'embed-demos',
    title: 'Fixed Embed',
    lead: 'Templates without inputs or controls',
    group: 'Templates & Canvases',
    component: EmbedDemos,
  },
  {
    slug: 'molecule-demo',
    title: 'Molecule Viewer',
    lead: 'Water, ethanol and caffeine in 3D — drag to inspect',
    group: '3D & Explainers',
    component: MoleculeDemo,
  },
  {
    slug: 'reaction-demo',
    title: 'Redox Reaction',
    lead: 'Electron transfer from zinc to copper(II), step by step',
    group: '3D & Explainers',
    component: ReactionDemo,
  },
  {
    slug: 'explainer-demo',
    title: 'Animated Explainer',
    lead: 'Step-driven WebGL explainer scene',
    group: '3D & Explainers',
    component: ExplainerDemo,
  },
  {
    slug: 'handshake-demo',
    title: 'TCP Handshake',
    lead: 'Three-way handshake as a 3D explainer',
    group: '3D & Explainers',
    component: HandshakeDemo,
  },
]
