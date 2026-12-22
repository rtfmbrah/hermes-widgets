# Hermes Widget Workshop

Component library for the inline widgets Hermes renders in chat (ports & adapters diagrams, charts, sequence diagrams, function plots, calculators, 3D explainers). Vue 3 + Vite + Tailwind v4 + shadcn-vue.

## Agent skills

Repository-local skills describe how to use and extend the library:

- `skills/widget-router/SKILL.md` — start here for any visualization request; decides whether plain text or a widget is appropriate and routes the request to the best template/component.
- `skills/hermes-widget-library/SKILL.md` — repository map ("where to change what"), build/export/publish workflow, template summary, rules and pitfalls.
- `skills/hermes-widget-library/references/templates.md` — props and tuning points for `LinePlot`, `BarChart`, `ScatterPlot`, `Heatmap`, `Sparkline`, `KpiCard`, `GanttChart`, `SequenceDiagram`, `TimingDiagram`, `NodeGraph`, `StateMachine`, `PipelineDiagram`, `MemoryMap`, `Formula`, `Derivation`, `MatrixTransform`, `VectorField`, `SurfacePlot`, `TaylorApprox`, `FunctionPlot`, `CompoundInterest`, `ThreeScene`, `StepStage`, `SvgStage`, math/format helpers and theme tokens.
- `skills/hermes-widget-library/references/explainers.md` — recipe for WebGL explainers with `StepStage` + `ThreeScene`.

## Commands

```bash
pnpm dev                      # showcase at http://localhost:5173 (HMR)
pnpm export                   # build every widget as single-file HTML into dist/widgets/
pnpm export HexPortsDiagram   # build one widget
pnpm typecheck                # vue-tsc
```

Showcase URL parameters: `?theme=dark&width=360&widget=modular-deployment`. The sidebar groups widgets into collapsible categories (from `group` in `registry.ts`, ordered by `widgetGroupOrder`); sidebar and main view scroll independently.

## Layout

- `src/widgets/*.vue` – one widget per file, registered in `src/widgets/registry.ts` for the showcase.
- `skills/` – agent skills (`widget-router`, `hermes-widget-library`) with references for templates and explainers.
- `src/showcase/` – workshop shell (sidebar, theme/width toggles, frame mock). Development only.
- `src/components/ui/` – shadcn-vue components (`pnpm dlx shadcn-vue@latest add <name>`).
- `src/assets/index.css` – theme bridge and base styles for the showcase and exports.
- `scripts/export-widget.mjs` – bundles one widget into a standalone HTML file via `vite-plugin-singlefile`.

## Building blocks (templates)

New widgets build on these templates instead of re-implementing charts, 3D or math every time:

- `src/components/chart/LinePlot.vue` – SVG line chart. Props: `series` (`{ name, color, points, area?, dashed?, width? }`), `xDomain`, `yDomain`, `includeZero`, `height`, `xTicks`, `yTicks`, `formatX`, `formatY`, `formatHoverX`, `formatHoverY`, `showLegend`, `hover`, `areaBase`. Nice tick steps, hover tooltip, ResizeObserver + `resize` listener.
- `src/components/chart/BarChart.vue` – SVG bar chart, grouped or stacked. Props: `categories`, `series` (`{ name, color, values }`), `stacked`, `height`, `yDomain`, `includeZero`, `formatY`, `formatValue`, `showLegend`, `showValues`, `hover`, `label`. ResizeObserver-driven, hover tooltip with column highlight and per-series values, rounded outer corners only on stacked bars.
- `src/components/diagram/SequenceDiagram.vue` – data-driven responsive SVG sequence diagram. Props: `actors` (`{ id, label, subtitle?, color? }`), `messages` (`{ from, to, label, detail?, kind?: 'call' | 'reply', dashed?, color? }`), `rowGap`, `label`. Wraps long labels, supports self-messages, auto-sizes height and measures text on canvas.
- `src/components/three/ThreeScene.vue` – three.js host. Props: `height`, `cameraPosition`, `fov`, `controls: 'orbit' | 'none'`, `lights`, `autoRotate`, `background`, `bare`, `rotateLimit`, `pitchLimit`, `zoomMin`, `zoomMax`. Event `ready(api)` provides `{ scene, camera, renderer, controls, onFrame(cb), invalidate(), setAutoRotate(on), dispose() }`. Scene and controls live in the widget: `controls="none"` for custom control (sliders, pointer), `'orbit'` for a drag/zoom viewer. Default `'orbit'` is free OrbitControls (used by `ThreePlayground` and `EmbedDemos`). With `rotateLimit > 0` — only for explainer demos — the viewer uses a limited orbit instead: yaw and pitch stay within a small window around the initial view, drag past the limit meets rubber-band resistance, releasing springs back inside the window, and the wheel zooms between `zoomMin` and `zoomMax`. Extensible to games, model viewers or data visualisation.
- `src/components/scrolly/StepStage.vue` – step-driven explainer template (Claude-artifact style). Props: `steps` (`{ label?, caption?, duration? }[]`), `autoplay`, `loop`, `interval`, `aspect`, `height`, `showControls`, `ariaLabel`. Event `change(index)`; scoped slot `{ index, step, progress, playing, count }`. Renders title/caption overlays and a full-width scrubber timeline with play/pause, previous/next, a step counter and keyboard controls (←/→/Space). The timeline can be clicked or dragged to seek across all steps. Captions move below the stage under 480 px via a container query.
- `src/components/chart/Sparkline.vue` – responsive inline trend line with gradient area, optional smoothing and last-point dot. Props: `points`, `color` (default `var(--h-acc)`), `height` (`44`), `area` (`true`), `smooth` (`true`), `showLast` (`true`), `strokeWidth` (`1.7`), `label`. Handles flat, single and empty series. `src/components/chart/KpiCard.vue` – metric card wrapper: `label`, `value`, optional `unit`, `delta` with `deltaTone: 'good' | 'bad' | 'neutral'`, `hint`, `color`; default slot for a sparkline. Demo: `SparklineDemo.vue` (CPU load, memory and p95 latency cards, 2 columns on narrow screens with full-width third card).
- `src/components/chart/GanttChart.vue` – responsive SVG Gantt/scheduling timeline. Types in `src/components/chart/gantt.ts`: `GanttRow` (`id`, optional `label`), `GanttSegment` (`id?`, `row`, `start`, `end`, `label?`, `color?`, `textColor?`), `GanttMarker` (`time`, `label?`, `color?`). Props: `rows`, `segments`, `domain`, `ticks` (auto nice ticks plus end tick otherwise), `markers`, `now` (vertical accent cursor), `rowHeight`, `label`. Row tracks, faint gridlines, axis baseline/ticks, continuous adjacent segments, segment labels hidden when too narrow, native `<title>` tooltips. Demo: `GanttDemo.vue` (round-robin CPU schedule, quantum 3, P1/P2/P3 bursts 7/4/2, CPU + per-process rows, average wait 6.67).
- `src/components/chart/Heatmap.vue` – responsive SVG matrix heatmap. Types in `src/components/chart/heatmap.ts`: `HeatmapCell` (`row`, `col`, `value`, optional `label`). Props: `cells`, `rowLabels`, `colLabels`, `min`/`max`, `showValues`, `showLegend`, `unit`, `color` (default `var(--h-acc)`), `maxCellSize` (`36`), `cellGap` (`2`), `formatValue`, `label`. Single-hue intensity ramp via opacity, rounded square cells, header/row labels, HTML gradient legend and hover tooltip with day/hour/value. Demo: `HeatmapDemo.vue` (7×12 synthetic CPU load by weekday and hour, `%`).
- `src/components/chart/ScatterPlot.vue` – responsive SVG scatter plot with optional groups, least-squares trendline and hover tooltips. Props: `points` (`x`, `y`, optional `label`, `group`, `size`, `color`), `groups` (`id`, optional `label`, `color`), `xDomain`/`yDomain`, `xLabel`/`yLabel`, `height` (`220`), `showLegend` (`true`), `trendline` (`false`), `hover` (`true`), `label`. Auto-domains with nice ticks; grouped palette (accent, amber, green, blue, pink); clipped viewport; tooltips show label, group and coordinates. Demo: `ScatterDemo.vue` (kerb weight vs. fuel consumption, Petrol/Diesel groups, pooled fit and Pearson r badge).
- `src/components/diagram/TimingDiagram.vue` – responsive SVG timing diagram for digital signals. Types in `src/components/diagram/timing.ts`: `TimingSignal` (`name`, `kind: 'bit' | 'bus'`, optional `color`, `segments`), `TimingSegment` (`from`, `to`, `value` for bits / `label` for bus cells), `TimingMarker` (`t`, optional `label`, `color`). Props: `signals`, `duration`, `ticks`, `markers`, `formatTime`, `label`. Draws square-wave bit traces, hexagonal bus cells with labels, tick axis and optional dashed vertical guides; labels hide automatically when a bus cell is too narrow. Demo: `TimingDemo.vue` (SPI Mode 0, 8-bit full-duplex transfer with CS_N, SCLK, MOSI 0xA6, MISO 0x59 and rising-edge guides).
- `src/components/diagram/NodeGraph.vue` – responsive SVG node-linked graph with automatic layout. Types in `src/components/diagram/graph.ts`: `GraphNode` (`id`, optional `label`, normalized `x`/`y` for manual layout), `GraphEdge` (`id?`, `from`, `to`, `weight?`, `label?`), `NodeState` (`idle`/`frontier`/`active`/`visited`/`path`/`dimmed`), `EdgeState` (`idle`/`active`/`chosen`/`rejected`/`dimmed`). Props: `nodes`, `edges`, `directed` (`true`), `nodeStates`, `edgeStates` (keys from `edgeKey`), `nodeBadges` (shown inside the node under its label), `layout` (`auto`/`force`/`circle`/`manual`; deterministic force layout fitted to the panel), `mirror` (flip horizontal flow), `height`, `label`. Directed arrows, edge weights, active halo, compact sizing below 480 px. Demo: `DijkstraDemo.vue` (Dijkstra's algorithm on seven weighted nodes, eight steps, distances inside nodes, active/rejected edges and final amber path).
- `src/components/diagram/StateMachine.vue` – responsive SVG finite-state machine with state pills, event-labelled transitions and curved self-loops. Types in `src/components/diagram/statemachine.ts`: `MachineState` (`id`, `label?`, normalized `x`/`y` for manual layout, `initial?`, `accepting?`), `MachineTransition` (`id?`, `from`, `to`, `label?`), `StateVisualState` (`idle`/`active`/`visited`/`dimmed`), `TransitionState` (`idle`/`active`/`taken`/`dimmed`), plus `transitionKey`. Props: `states`, `transitions`, `current`, `stateStates`, `transitionStates`, `layout` (`auto`/`circle`/`manual`; default `auto` uses ellipse arrangement, manual normalized coordinates), `height`, `label`. Initial dot and entry arrow, double border for `accepting`, compact sizing below 480 px. Demo: `StateMachineDemo.vue` (door lock controller with four states, six `StepStage` steps, denied-badge self-loop and relock timeout).
- `src/components/diagram/PipelineDiagram.vue` – responsive SVG stage/time grid for CPU pipelines. Types in `src/components/diagram/pipeline.ts`: `PipelineStage` (`id`, optional `label`, `color`, `textColor`), `PipelineCell` (`cycle` 1-based, `stage`, optional `state`: `normal`/`stall`/`bubble`/`flush`, optional `label`), `PipelineRow` (`id`, optional `label`, `cells`). Props: `stages`, `rows`, `cycles`, `highlightCycle` (bold header), `showLegend`, `label`. Rounded stage cells, hatched dashed stall cells, clean grid, native `<title>` tooltips, compact sizing below 480 px. Demo: `PipelineDemo.vue` (five-stage pipeline, load-use hazard on r1, one freeze cycle and forwarding, cycle 4 emphasized).
- `src/components/diagram/MemoryMap.vue` – responsive schematic memory-layout bands. Types in `src/components/diagram/memory.ts`: `MemorySegment` (`id`, `label`, optional `address`, `detail`, `color`, `weight`, `kind: 'segment' | 'free'`, `growth: 'up' | 'down'`). Props: `segments` (top = high addresses, bottom = low addresses), `height` (`240`), `label`. Weighted band heights, dashed muted free-space band, heap/stack growth arrows, monospaced address ranges, details and addresses hidden automatically when a band is too narrow, native `<title>` tooltips. Demo: `MemoryDemo.vue` (32-bit process layout: stack, free gap, heap, BSS, data, text).
- `src/components/math/Formula.vue` – KaTeX formula renderer. Props: `tex`, `inline` (`false` = display block), `align` (`'center' | 'left'`). Imports the trimmed `src/assets/katex.css` (woff2-only font faces) so exports stay self-contained at ~775 kB including fonts; regenerate it with `node scripts/trim-katex-css.mjs` after upgrading KaTeX.
- `src/components/math/MatrixTransform.vue` – SVG plot of a 2×2 linear map: unit grid, transformed grid, original/transformed unit square, basis vectors and orientation colouring (accent = orientation preserved, amber = flipped, red = collapsed). Props: `matrix` (`[a, b, c, d]`, row-major), `range` (`3`), `label`.
- `src/components/math/TaylorApprox.vue` – plots a target function against a partial series on `LinePlot`. Props: `f(x)`, `terms` (each `(t) => number` with `t = x - center`), `count` (terms included), `center` (`0`), `xDomain`/`yDomain`, `height` (`200`), `samples` (`420`), `targetName`, `approxName`, `showLegend`. Target renders dashed muted, approximation solid accent; values are clamped outside the y-domain to keep paths clean. Demo: `TaylorDemo.vue` (Maclaurin polynomials of sin x, 1–9 terms, live `P₅(x)`-style naming).
- `src/components/math/SurfacePlot.vue` – WebGL surface `z = f(x, y)` built on `ThreeScene` with free orbit controls. Props: `f(x, y)`, `xDomain`/`yDomain` (`[-3, 3]`), `resolution` (`40`), `heightScale` (`1`), `wireframe` (`true`), `height` (`230`), `cameraPosition` (`[6.0, 4.8, 7.2]`), `showHint`. Maps height to a blue → accent → amber vertex-colour gradient, adds a subtle wireframe overlay, and centers the surface vertically.
- `src/components/math/VectorField.vue` – SVG direction field with click-to-trace trajectories. Props: `dx`, `dy` (functions of `x, y`), `xDomain` (`[-3, 3]`), `yDomain` (`[-2, 2]`), `seeds` (with `v-model:seeds`; clicking adds one, capped by `maxTrajectories`), `interactive` (`true`), `density` (`[10, 7]`), `steps` (`260`), `stepSize` (`0.03`), `xLabel`, `yLabel`, `label`. Integrates normalized trajectories forward/backward from each seed and aligns arrows with non-square domains.
- `src/components/math/Derivation.vue` – numbered derivation list. Props: `steps` (`{ tex, note? }[]`), `active` (optional highlighted step index), `start` (first step number), `label`, `reveal` (number of visible steps; unset = all). Wraps `Formula` with step badges and explanatory notes; reveal steps one by one with `reveal` + `active` for animated playback (see `MathDemo.vue`: autoplay, prev/next, pause, replay).
- `src/lib/math/expression.ts` – `compileExpression(text)` parses plain math and LaTeX (`\frac{}{}`, `\sqrt{}`, `\sin`, `^`, `\cdot`, `\left(… )` …) into `{ ok, evaluate(x), error }`.
- `src/lib/format.ts` – `formatNumber`, `formatEuro`, `formatCompact` (en-US).
- `src/components/svg/SvgStage.vue` – responsive SVG canvas for diagrams and sketches. Props `viewBox`, `label`; shapes via slot. Classes `sg-box`, `sg-line`, `sg-acc`, `sg-acc-fill`, `sg-mut`, `sg-mut-fill`, `sg-panel`, `sg-dashed`, `sg-dotted`, `sg-text`, `sg-text-mut`, `sg-text-xs`, `sg-mono`.
- Fixed-embed switches: `FunctionPlot` (`curves: [{ expr, color?, name? }]`, `xMin`, `xMax`, `editable`, `showHeader`, `height`) and `ThreePlayground` (`showControls`, `showHeader`, `initialShape`, `initialSpeed`, `initialWireframe`, `showHint`, `height`). Example: `EmbedDemos.vue`.
- `compileExpression` additionally supports `si(x)` / `\mathrm{Si}(x)` and integrals with a variable upper bound such as `\int_{0}^{x} \frac{\sin(t)}{t}\,dt`.
- `ThreeScene` exposes `scene`, `camera` and `renderer` through `ready(api)`: custom lights, meshes and textures (e.g. procedurally drawn `THREE.CanvasTexture` or embedded data URIs) belong in the widget; the template only supplies the stage, lights and camera controls.

Example widgets using these blocks: `FunctionPlot.vue`, `MathDemo.vue` (animated geometric series derivation), `MatrixDemo.vue` (interactive 2×2 matrix transform), `VectorFieldDemo.vue` (damped pendulum phase portrait with click-to-add trajectories), `SurfaceDemo.vue` (3D ripple/saddle/peak surfaces with height slider and wireframe toggle), `TaylorDemo.vue` (Maclaurin approximations of sin x with term slider), `TimingDemo.vue` (SPI Mode 0 timing diagram), `ScatterDemo.vue` (grouped car kerb-weight vs. fuel-consumption scatter with least-squares fit), `HeatmapDemo.vue` (7×12 weekly CPU load heatmap), `DijkstraDemo.vue` (Dijkstra shortest path with eight animated steps), `StateMachineDemo.vue` (door lock FSM with self-loop and six steps), `PipelineDemo.vue` (five-stage CPU pipeline with load-use stall), `MemoryDemo.vue` (32-bit process memory layout), `GanttDemo.vue` (round-robin CPU scheduling Gantt chart), `SparklineDemo.vue` (KPI cards with 14-day sparklines), `BarChartDemo.vue` (grouped/stacked revenue chart with toggle), `SequenceDemo.vue` (checkout sequence across four services), `CompoundInterest.vue`, `ThreePlayground.vue`, `SvgSketch.vue`, `EmbedDemos.vue`, `ExplainerDemo.vue` (monolith to microservices) and `HandshakeDemo.vue` (TCP handshake with animated packets), both WebGL explainers built on `ThreeScene` + `StepStage`.

## Widget rules

- Root element is `<div class="hw-scope @container p-4 pb-3">`.
- Colors only via semantic tokens (`text-foreground`, `text-muted-foreground`, `text-primary`, `border-border`, `bg-card`). They run through the `--h-*` aliases in `.hw-scope`, which read the variables injected by the Hermes frame (`--foreground`, `--muted-foreground`, `--accent`, `--border`, `--card`). Never define those names on `:root` yourself.
- Responsive via container queries (`@min-[620px]:...`), not viewport breakpoints: in the showcase the frame is a container inside a wide window.
- Animate only `opacity`/`transform` (no height animations; the frame docks to content height). Avoid `mode="out-in"` transitions for text: a keyed span with a CSS animation (`class="swap"`) is robust against dropped rAF frames. `prefers-reduced-motion` is covered globally.
- Base CSS keeps `html, body { margin: 0; padding: 0; overflow: hidden; }` so the preview iframe cannot pick up a stray scrollbar from subpixel rounding.
- No external resources (fonts, CDNs, images). System fonts, everything inline.
- Target size: aim for ≤ 380 px total height at desktop chat width, under 700 px on mobile, no horizontal overflow. (`StepStage` explainers at `aspect="680 / 210"` measure ~373 px total at 928 px width.)
- Code and UI copy are English: identifiers, comments, error messages, docs, aria labels and visible text.

## Publishing into chat

```bash
pnpm export                                              # on peecee
scp peecee:/home/mm/projects/hermes-widgets/dist/widgets/<slug>.html ~/.hermes/widgets/   # from the Hermes LXC
```

Then in chat: `::preview{file="/home/hermes/.hermes/widgets/<slug>.html"}`.

## Dev server

Runs on peecee at `0.0.0.0:5173`. After a peecee reboot or a disconnect:

```bash
cd ~/projects/hermes-widgets
setsid nohup pnpm dev > /tmp/hermes-widgets-dev.log 2>&1 < /dev/null &
```
