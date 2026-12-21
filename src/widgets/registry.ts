import type { Component } from 'vue'
import CompoundInterest from './CompoundInterest.vue'
import EmbedDemos from './EmbedDemos.vue'
import ExplainerDemo from './ExplainerDemo.vue'
import FunctionPlot from './FunctionPlot.vue'
import HexPortsDiagram from './HexPortsDiagram.vue'
import ModularDeployment from './ModularDeployment.vue'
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
    lead: 'Kern, Ports und austauschbare Adapter',
    component: HexPortsDiagram,
  },
  {
    slug: 'modular-deployment',
    title: 'Modular → Microservice',
    lead: 'Gleicher Core, nur der Adapter tauscht',
    component: ModularDeployment,
  },
  {
    slug: 'function-plot',
    title: 'Funktionsgraph',
    lead: 'Beliebige Funktionen, auch in LaTeX-Notation',
    component: FunctionPlot,
  },
  {
    slug: 'compound-interest',
    title: 'Zinseszins',
    lead: 'Startkapital, Sparrate, Zins und Laufzeit',
    component: CompoundInterest,
  },
  {
    slug: 'three-playground',
    title: '3D-Ansicht (Three.js)',
    lead: 'Vorlage: Szene frei, Controls vom Template',
    component: ThreePlayground,
  },
  {
    slug: 'svg-sketch',
    title: 'SVG-Skizze',
    lead: 'Freie SVG-Fläche für Diagramme und Skizzen',
    component: SvgSketch,
  },
  {
    slug: 'embed-demos',
    title: 'Fest eingebettet',
    lead: 'Templates ohne Eingaben und Controls',
    component: EmbedDemos,
  },
  {
    slug: 'explainer-demo',
    title: 'Animierte Erklärung',
    lead: 'Schrittweise animierte SVG-Szene',
    component: ExplainerDemo,
  },
]
