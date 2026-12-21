import type { Component } from 'vue'
import HexPortsDiagram from './HexPortsDiagram.vue'
import ModularDeployment from './ModularDeployment.vue'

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
]
