import type { Component } from 'vue'
import BarChartDemo from './BarChartDemo.vue'
import ScatterDemo from './ScatterDemo.vue'
import HeatmapDemo from './HeatmapDemo.vue'
import SparklineDemo from './SparklineDemo.vue'
import CompoundInterest from './CompoundInterest.vue'
import EmbedDemos from './EmbedDemos.vue'
import ExplainerDemo from './ExplainerDemo.vue'
import FunctionPlot from './FunctionPlot.vue'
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
import SvgSketch from './SvgSketch.vue'
import ThreePlayground from './ThreePlayground.vue'

export interface WidgetEntry {
  slug: string
  title: string
  lead: string
  component: Component
}

export const widgets: WidgetEntry[] = [
  {
    slug: 'hex-ports-diagram',
    title: 'Hexagonal: Ports & Adapters',
    lead: 'Core, ports and swappable adapters',
    component: HexPortsDiagram,
  },
  {
    slug: 'modular-deployment',
    title: 'Modular → Microservice',
    lead: 'Same core, only the adapter changes',
    component: ModularDeployment,
  },
  {
    slug: 'function-plot',
    title: 'Function Plot',
    lead: 'Any function, LaTeX notation included',
    component: FunctionPlot,
  },
  {
    slug: 'bar-chart-demo',
    title: 'Bar Chart',
    lead: 'Grouped or stacked bars with hover details',
    component: BarChartDemo,
  },
  {
    slug: 'scatter-demo',
    title: 'Scatter Plot',
    lead: 'Grouped points, least-squares line and hover details',
    component: ScatterDemo,
  },
  {
    slug: 'heatmap-demo',
    title: 'Heatmap',
    lead: 'Weekday and hour grid with hover readout',
    component: HeatmapDemo,
  },
  {
    slug: 'sparkline-demo',
    title: 'KPI Cards',
    lead: 'Metric cards with sparklines and deltas',
    component: SparklineDemo,
  },
  {
    slug: 'compound-interest',
    title: 'Compound Interest',
    lead: 'Starting capital, contribution, rate and term',
    component: CompoundInterest,
  },
  {
    slug: 'sequence-demo',
    title: 'Sequence Diagram',
    lead: 'Actors, lifelines and typed messages',
    component: SequenceDemo,
  },
  {
    slug: 'timing-demo',
    title: 'Timing Diagram',
    lead: 'Digital waveforms, buses and clock edges',
    component: TimingDemo,
  },
  {
    slug: 'dijkstra-demo',
    title: 'Node Graph',
    lead: 'Dijkstra shortest path with animated steps',
    component: DijkstraDemo,
  },
  {
    slug: 'pipeline-demo',
    title: 'CPU Pipeline',
    lead: 'Five-stage pipeline with a load-use stall',
    component: PipelineDemo,
  },
  {
    slug: 'gantt-demo',
    title: 'Gantt Chart',
    lead: 'Round-robin CPU schedule with process rows',
    component: GanttDemo,
  },
  {
    slug: 'state-machine-demo',
    title: 'State Machine',
    lead: 'Door lock states, transitions and a self-loop',
    component: StateMachineDemo,
  },
  {
    slug: 'math-demo',
    title: 'Math Derivation',
    lead: 'Typeset formulas and stepped derivations',
    component: MathDemo,
  },
  {
    slug: 'matrix-demo',
    title: 'Matrix Transform',
    lead: 'Interactive 2×2 linear transformation on the unit grid',
    component: MatrixDemo,
  },
  {
    slug: 'vector-field-demo',
    title: 'Vector Field',
    lead: 'Phase portrait with click-to-trace trajectories',
    component: VectorFieldDemo,
  },
  {
    slug: 'surface-demo',
    title: 'Surface Plot',
    lead: 'Interactive 3D surfaces with orbit controls',
    component: SurfaceDemo,
  },
  {
    slug: 'taylor-demo',
    title: 'Taylor Approximation',
    lead: 'Maclaurin polynomials approaching sin x',
    component: TaylorDemo,
  },
  {
    slug: 'three-playground',
    title: '3D View (Three.js)',
    lead: 'Template: free scene, built-in controls',
    component: ThreePlayground,
  },
  {
    slug: 'svg-sketch',
    title: 'SVG Sketch',
    lead: 'Free SVG canvas for diagrams and sketches',
    component: SvgSketch,
  },
  {
    slug: 'embed-demos',
    title: 'Fixed Embed',
    lead: 'Templates without inputs or controls',
    component: EmbedDemos,
  },
  {
    slug: 'explainer-demo',
    title: 'Animated Explainer',
    lead: 'Step-driven WebGL explainer scene',
    component: ExplainerDemo,
  },
  {
    slug: 'handshake-demo',
    title: 'TCP Handshake',
    lead: 'Three-way handshake as a 3D explainer',
    component: HandshakeDemo,
  },
]
