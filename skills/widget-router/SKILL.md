---
name: widget-router
description: Decide whether and which chat widget template fits.
version: 0.1.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [widgets, routing, visualization, hermes-chat]
    related_skills: [hermes-widget-library]
---

# Widget Router

## Overview

Use this skill first whenever a user asks for an explanation, a visual, a chart, a 3D scene, or an interactive example in chat. It decides whether a widget adds value and which template/component to start from. Implementation details live in `hermes-widget-library`; this router only chooses the route.

## When to Use

- A request could become an inline visual: architecture, process, function, data series, numeric what-if, 3D object, step-by-step explainer.
- You need to decide between plain text, a static diagram, a chart, or an animated/3D widget.
- The user asks "can you show/draw/visualize this?" but has not named a component.

Don't use for: pure implementation questions after the route is chosen, or simple facts that should stay text.

## Decision gate: text or widget?

Answer in plain text without a widget when the request is:
- a single fact, a short definition, a list, or a direct yes/no;
- a small formula that reads fine inline;
- a code-only answer or a debugging explanation;
- purely conversational or too vague to visualize.

Build a widget only when at least one of these is true:
- it shows a relationship, structure, or flow better than prose;
- it has parameters the user will want to change (function, rate, shape, step);
- it compares options or shows change over time;
- it needs spatial depth or motion to be understood (3D, animated process).

If unsure, give the short text answer and offer the visual as a next step.

## Route by request

| Request looks like | Best fit | Start from / why |
|---|---|---|
| Ports and adapters, layers, modules, deployment comparison | `PortsAdaptersDiagram.vue` or `DeploymentComparison.vue` | `src/components/diagram/`; pass props for labels, adapters, modules and modes instead of copying markup |
| Geographic locations, pins, nearby results, or a route on a map | `MapView.vue` | `src/components/map/`; bundle Leaflet; use theme-aware Esri Gray Canvas base tiles, Photon autocomplete, bounded search on submission with a configured Nominatim-compatible endpoint, and on-demand Drive/Bike/Walk/Transit directions. For a full-height map, verify with `check-widget.py --desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache`. For offline-only requests, use `SvgStage` with bundled geographic data instead |
| Free-form diagram, control loop, state machine, sketch with boxes/arrows/labels | `SvgStage.vue` | `SvgSketch.vue`; responsive SVG slot with `sg-*` classes |
| Playable HTML game, raw HTML document, code preview with download | `HtmlView.vue` | `src/components/html/HtmlView.vue`; pass the full self-contained HTML string as `html` and a `filename`; Preview/Code switch and Download included. For games prefer inline WebGL/scripts and a tall `height` (e.g. 430–540) |
| Function plot, LaTeX input, integral/derivative, parameterized curve | `FunctionPlot.vue` | `src/components/chart/FunctionPlot.vue` + `LinePlot.vue` + `expression.ts`; editable by default, bake values in for an embed |
| KPI tiles, metric cards, small trend lines | `KpiCard.vue` + `Sparkline.vue` | `SparklineDemo.vue`; delta tone good/bad/neutral, slot takes the sparkline; grid via container queries |
| Heatmaps, weekday/hour grids, intensity matrices | `Heatmap.vue` | `HeatmapDemo.vue`; row/col labels, auto grid from cells, hover tooltip; types in `heatmap.ts` |
| Scatter plots, correlation, grouped point clouds | `ScatterPlot.vue` | `ScatterDemo.vue`; supply points and optional groups; `trendline` adds the least-squares fit |
| Own data series, trends, comparison of measured data | `LinePlot.vue` | Define `series`, `xDomain`, `yDomain`, formatting yourself |
| Categorical comparison, part-to-whole, grouped/stacked bars | `BarChart.vue` | `BarChartDemo.vue`; categories + series, grouped or stacked, hover tooltip |
| Request/response flow, service calls, protocol between actors | `SequenceDiagram.vue` | `SequenceDemo.vue`; actors + typed call/reply messages, auto layout and wrapping |
| CPU scheduling, Gantt timelines, task lanes, process timelines | `GanttChart.vue` | `GanttDemo.vue`; rows + segments, auto time ticks, markers/cursor |
| Memory layout, stack vs heap, text/data/BSS segments, address space | `MemoryMap.vue` | `MemoryDemo.vue`; `segments` top=high address, `kind: 'free'`, `growth` arrows |
| CPU pipelines, hazards, stalls, IF/ID/EX/MEM/WB timing | `PipelineDiagram.vue` | `PipelineDemo.vue`; rows of cells by cycle, `state: 'stall'|'bubble'|'flush'`, `highlightCycle` |
| State machines, FSM transitions, self-loops, protocol/lifecycle states | `StateMachine.vue` + `StepStage.vue` | `StateMachineDemo.vue`; `current`, `stateStates`, `transitionStates`, state labels and events |
| Node-link graphs, BFS/DFS/Dijkstra, shortest-path steps | `NodeGraph.vue` + `StepStage.vue` | `DijkstraDemo.vue`; states via `nodeStates`/`edgeStates`, distances via `nodeBadges`, auto force layout (add `mirror` for left-to-right flow) |
| Digital signals, buses, SPI/I2C/UART waveforms, clock edges | `TimingDiagram.vue` | `TimingDemo.vue`; data-driven bit/bus segments plus optional markers |
| Equation, formula, derivation, algebra/calculus steps | `Formula.vue` / `Derivation.vue` | `MathDemo.vue`; `Formula` for one typeset equation, `Derivation` for numbered steps with notes; prefer chat Markdown math for a single short inline formula |
| Linear algebra, matrix transformation, eigenvectors/determinant intuition | `MatrixTransform.vue` | `MatrixDemo.vue`; 2×2 matrix sliders update grid, unit square, basis vectors and determinant in real time |
| Vector fields, phase portraits, ODE/dynamical systems, stability intuition | `VectorField.vue` | `VectorFieldDemo.vue`; supply `dx`/`dy` callbacks, initial seeds, optional click-to-add trajectories |
| Multivariable functions, 3D surfaces, extrema/saddle intuition | `SurfacePlot.vue` | `SurfaceDemo.vue`; pass `f(x, y)`, optional height exaggeration and wireframe toggle; free orbit camera |
| Taylor/Maclaurin series, polynomial approximation, convergence | `TaylorApprox.vue` | `TaylorDemo.vue`; supply target `f` and term functions; controlled `count` drives the slider |
| Compound interest, growth, rates and contributions | `CompoundInterest.vue` | `src/components/calc/CompoundInterest.vue`; editable `SliderField` inputs + `LinePlot`, copy and adapt for similar what-if calculators |
| Atoms, bonds, molecules, chemical structures in 3D | `MoleculeViewer.vue` | `MoleculeDemo.vue`; supply `Molecule` with `atoms` (`id`, `element`, `position`), `bonds` (`a`, `b`, `order`), and optional `formula`; CPK colors/radii in `elements.ts` |
| 3D object/model viewer, free inspect, rotate and zoom | `ThreePlayground.vue` or `ThreeScene.vue` with `controls="orbit"` | Default free OrbitControls; no `rotate-limit` |
| Flashcards, quiz cards, reveal-answer study decks | `Flashcards.vue` | `FlashcardsDemo.vue`; cards with front/back/hint/tag, prev/next, progress |
| Step-by-step "how X works" with ordered phases, ideally 3D | `StepStage.vue` + `ThreeScene.vue` | Copy `ExplainerDemo.vue` or `HandshakeDemo.vue`; limited orbit, full-width timeline |
| Ordered explanation that is clear in 2.5D/SVG without WebGL | `StepStage.vue` + inline SVG/CSS | Same timeline/controls, lighter scene; finish animations with keyed CSS |
| Fixed showcase of a template without inputs | `EmbedDemos.vue` pattern | Set `editable=false`, `showControls=false`, `showHeader=false` and pass fixed props |
| Numeric what-if with a few knobs and a chart | shadcn-vue inputs + `LinePlot.vue` | Follow `src/components/calc/CompoundInterest.vue` structure |
| Static table, short derivation, one number, yes/no | No widget | Plain text is faster and clearer |

## Routing rules

- **Simplest template that works.** Prefer `SvgStage`/`LinePlot`/`BarChart`/`SequenceDiagram` over `ThreeScene`; use 3D only when depth, silhouette, or spatial motion carries meaning. For request/response flows use `SequenceDiagram` unless a 3D explainer adds real value.
- **Static for structure, animated for process.** Architecture and state diagrams stay static; use `StepStage` only when the explanation has an ordered sequence (typically 2–4 steps).
- **Editable only when useful.** If the user wants to explore values, keep inputs; if values are illustrative, bake them in and remove controls (`EmbedDemos` pattern).
- **Free orbit is the default for 3D viewers.** Pass `rotate-limit`, `pitch-limit`, `zoom-min`, `zoom-max` only to explainer demos; never to `ThreePlayground`/`EmbedDemos`/`MoleculeViewer`.
- **One idea per widget.** Do not combine a calculator, a diagram and a 3D scene; split or pick the main one.
- **Size budget.** Chat widgets stay compact: compact target ≤ 380 px at desktop chat width and hard check budgets 450 px desktop / 600 px mobile (interactive maps can use the full budget) for single-file `::preview` payloads (taller embedded HTML/game views pass `--max-height`, e.g. 520). **3D scene widgets are the exception:** `ThreeScene` defaults to a large responsive frame (`clamp(460px, 75cqw, 640px)`), has no fullscreen button, and is built with `make-widget.py … --scene` (800 px desktop / 680 px mobile budgets). No horizontal overflow and no internal scrollbars; mobile layouts must work at 360 px. Verify with `make-widget.py`/`check-widget.py` from `hermes-widget-library` before attaching.
- **Prefer an existing template.** If an existing component almost matches (function graph, compound interest, handshake, ports/adapters, monolith/microservices), pass its props or lightly adapt it before writing a new scene.

## Handoff

1. State the route to yourself in one line: text vs widget, template, editable vs fixed, static vs animated.
2. Choose the workflow: **derived chat widget by default** — do not edit `hermes-widgets`; compose from existing templates, build temporary source outside the repo and export a standalone HTML. Only use the library-edit workflow if the user explicitly asked for a reusable template/demo in `src/components` + showcase + registry.
3. Load `hermes-widget-library` and follow the matching workflow for building, verifying, exporting and publishing. For derived widgets, keep the repo clean and attach the exported HTML with the preview directive.