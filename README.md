# Hermes Widget Workshop

Component library for the inline widgets Hermes renders in chat, built with Vue 3, Vite, Tailwind CSS v4, and shadcn-vue. Each showcase entry exports as one HTML file with bundled scripts, styles and assets. The map uses runtime tiles and routing/search APIs; other widgets are offline by default.

## Commands

```bash
pnpm dev                      # showcase at http://localhost:5173 (HMR)
pnpm export                   # build every widget as single-file HTML into dist/widgets/
pnpm export HexPortsDiagram   # build one widget
pnpm typecheck                # vue-tsc
```

Showcase URL parameters: `?theme=dark&width=360&widget=modular-deployment`. The default width is `auto` (fluid preview sheet filling the main column, auto height); `width=360` renders a 360 px widget column. The sidebar groups widgets into collapsible categories from `group` in `src/widgets/registry.ts`, ordered by `widgetGroupOrder`; sidebar and main view scroll independently.

## Repository layout

- `src/widgets/*.vue` — demos, one per widget file, registered in `src/widgets/registry.ts` for the showcase.
- `src/components/` — reusable templates: `chart/`, `calc/`, `diagram/`, `controls/`, `chemistry/`, `map/`, `math/`, `study/`, `three/`, `svg/`, `scrolly/`, and shadcn-vue `ui/`.
- `src/composables/` — shared Vue composables (`useElementWidth`).
- `src/lib/` — expression parser, chart scales/tooltips, Three.js canvas/motion helpers, chemistry scene builders, CSS color resolution, and number/currency formatting helpers.
- `src/showcase/` — workshop shell (sidebar, theme/width toggles, preview sheet). Development only.
- `src/assets/index.css` — theme bridge, shared widget classes, and base styles for the showcase and exports.
- `scripts/export-widget.mjs` — bundles one widget into a standalone HTML file via `vite-plugin-singlefile`.
- `skills/` — agent skills (`widget-router`, `hermes-widget-library`) with references for templates and explainers.

## Building blocks

New widgets compose these templates instead of reimplementing charts, diagrams, 3D, or math. Full prop lists and tuning notes live in [`references/templates.md`](skills/hermes-widget-library/references/templates.md); this table is the quick map.

| Template | Kind | Use for | Key props | Demo |
| --- | --- | --- | --- | --- |
| [`LinePlot`](src/components/chart/LinePlot.vue) | Chart | SVG line chart with nice ticks, hover readout, and optional area fill. Responsive via `useElementWidth`. | `series`, `xDomain`, `yDomain`, `includeZero`, `height`, `xTicks`, `yTicks`, `formatX`, `formatY`, `formatHoverX`, `formatHoverY`, `showLegend`, `hover`, `areaBase` | [`TaylorDemo`](src/widgets/TaylorDemo.vue) |
| [`BarChart`](src/components/chart/BarChart.vue) | Chart | SVG bars, grouped or stacked, with column hover highlight and values. | `categories`, `series`, `stacked`, `height`, `yDomain`, `includeZero`, `formatY`, `formatValue`, `showLegend`, `showValues`, `hover`, `label` | [`BarChartDemo`](src/widgets/BarChartDemo.vue) |
| [`ScatterPlot`](src/components/chart/ScatterPlot.vue) | Chart | SVG points, optional groups, least-squares trendline, and nearest-point tooltip. | `points`, `groups`, `xDomain`, `yDomain`, `xLabel`, `yLabel`, `height`, `showLegend`, `trendline`, `hover`, `label` | [`ScatterDemo`](src/widgets/ScatterDemo.vue) |
| [`Heatmap`](src/components/chart/Heatmap.vue) | Chart | Responsive matrix heatmap with single-hue ramp, labels, legend, and hover details. | `cells`, `rowLabels`, `colLabels`, `min`, `max`, `showValues`, `showLegend`, `unit`, `color`, `maxCellSize`, `cellGap`, `formatValue`, `label` | [`HeatmapDemo`](src/widgets/HeatmapDemo.vue) |
| [`Sparkline`](src/components/chart/Sparkline.vue) | Chart | Inline trend line with gradient area, optional smoothing, and last-point dot. | `points`, `color`, `height`, `area`, `smooth`, `showLast`, `strokeWidth`, `label` | [`SparklineDemo`](src/widgets/SparklineDemo.vue) |
| [`KpiCard`](src/components/chart/KpiCard.vue) | Chart | Metric card with optional unit, delta tone, hint, and default slot for a sparkline. | `label`, `value`, `unit`, `delta`, `deltaTone` (`good` / `bad` / `neutral`), `hint`, `color` | [`SparklineDemo`](src/widgets/SparklineDemo.vue) |
| [`GanttChart`](src/components/chart/GanttChart.vue) | Chart | Scheduling timeline with rows, colored segments, ticks, markers, and now cursor. | `rows`, `segments`, `domain`, `ticks`, `markers`, `now`, `rowHeight`, `label` | [`GanttDemo`](src/widgets/GanttDemo.vue) |
| [`SequenceDiagram`](src/components/diagram/SequenceDiagram.vue) | Diagram | Data-driven sequence diagram with lifelines, calls/replies, self-messages, and wrapped labels. | `actors`, `messages`, `rowGap`, `label` | [`SequenceDemo`](src/widgets/SequenceDemo.vue) |
| [`TimingDiagram`](src/components/diagram/TimingDiagram.vue) | Diagram | Digital timing diagram with bit traces, hexagonal bus cells, tick axis, and edge markers. | `signals`, `duration`, `ticks`, `markers`, `formatTime`, `label` | [`TimingDemo`](src/widgets/TimingDemo.vue) |
| [`NodeGraph`](src/components/diagram/NodeGraph.vue) | Diagram | Directed graph with deterministic auto/force/circle/manual layouts, node badges, and edge states. | `nodes`, `edges`, `directed`, `nodeStates`, `edgeStates`, `nodeBadges`, `layout`, `mirror`, `height`, `label` | [`DijkstraDemo`](src/widgets/DijkstraDemo.vue) |
| [`StateMachine`](src/components/diagram/StateMachine.vue) | Diagram | Finite-state machine with state pills, labelled transitions, self-loops, and initial/accepting marks. | `states`, `transitions`, `current`, `stateStates`, `transitionStates`, `layout`, `height`, `label` | [`StateMachineDemo`](src/widgets/StateMachineDemo.vue) |
| [`PipelineDiagram`](src/components/diagram/PipelineDiagram.vue) | Diagram | CPU pipeline stage/time grid with normal, stall, bubble, and flush cells. | `stages`, `rows`, `cycles`, `highlightCycle`, `showLegend`, `label` | [`PipelineDemo`](src/widgets/PipelineDemo.vue) |
| [`MemoryMap`](src/components/diagram/MemoryMap.vue) | Diagram | Schematic memory bands (stack, heap, data, text) with weighted heights, growth arrows, and addresses. | `segments`, `height`, `label` | [`MemoryDemo`](src/widgets/MemoryDemo.vue) |
| [`PortsAdaptersDiagram`](src/components/diagram/PortsAdaptersDiagram.vue) | Diagram | Hexagonal-architecture explainer with driving/driven adapter cards, a hexagonal core, configurable ports, and a summary line. | `title`, `lead`, `showHeader`, `drivingLabel`, `drivenLabel`, `drivingAdapters`, `drivenAdapters`, `inboundPort`, `inboundHint`, `coreTitle`, `coreDetails`, `outboundPort`, `outboundHint`, `summary`, `detail` | [`HexPortsDiagram`](src/widgets/HexPortsDiagram.vue) |
| [`DeploymentComparison`](src/components/diagram/DeploymentComparison.vue) | Diagram | Toggleable deployment comparison: configurable modes with frame labels, link labels, notes, and module cards in a responsive grid. | `title`, `lead`, `showHeader`, `modes`, `modules`, `footnote` | [`ModularDeployment`](src/widgets/ModularDeployment.vue) |
| [`Formula`](src/components/math/Formula.vue) | Math | KaTeX renderer using the trimmed local stylesheet and embedded woff2 fonts. | `tex`, `inline`, `align` | [`MathDemo`](src/widgets/MathDemo.vue) |
| [`Derivation`](src/components/math/Derivation.vue) | Math | Numbered derivation with notes, optional active step, and stepped reveal for playback. | `steps`, `active`, `start`, `label`, `reveal` | [`MathDemo`](src/widgets/MathDemo.vue) |
| [`MatrixTransform`](src/components/math/MatrixTransform.vue) | Math | SVG plot of a 2×2 map: unit grid, transformed grid, unit square, basis vectors, and orientation color. | `matrix` (`[a, b, c, d]`), `range`, `label` | [`MatrixDemo`](src/widgets/MatrixDemo.vue) |
| [`VectorField`](src/components/math/VectorField.vue) | Math | Direction field with click-to-add seeds and forward/backward trajectories. | `dx`, `dy`, `xDomain`, `yDomain`, `seeds` (`v-model:seeds`), `interactive`, `maxTrajectories`, `density`, `steps`, `stepSize`, `xLabel`, `yLabel`, `label` | [`VectorFieldDemo`](src/widgets/VectorFieldDemo.vue) |
| [`SurfacePlot`](src/components/math/SurfacePlot.vue) | Math | WebGL surface on `ThreeScene` with height color ramp, wire overlay, and free orbit controls. | `f`, `xDomain`, `yDomain`, `resolution`, `heightScale`, `wireframe`, `height`, `cameraPosition`, `showHint` | [`SurfaceDemo`](src/widgets/SurfaceDemo.vue) |
| [`TaylorApprox`](src/components/math/TaylorApprox.vue) | Math | Plots a target function against a partial Taylor series on `LinePlot`. | `f`, `terms`, `count`, `center`, `xDomain`, `yDomain`, `height`, `samples`, `targetName`, `approxName`, `showLegend` | [`TaylorDemo`](src/widgets/TaylorDemo.vue) |
| [`Flashcards`](src/components/study/Flashcards.vue) | Study | Flip-and-reveal study deck with 3D card flip, deck swipe, neutral stacked under-cards, and 28 px controls. Types in [`flashcards.ts`](src/components/study/flashcards.ts). | `cards`, `startIndex`, `wrap`, `label` | [`FlashcardsDemo`](src/widgets/FlashcardsDemo.vue) |
| [`SliderField`](src/components/controls/SliderField.vue) | Controls | Labeled shadcn slider in stacked or inline layout; binds a number. Optional label slot for typeset variables. | `label`, `modelValue`, `min`, `max`, `step`, `format`, `layout` (`stacked` / `inline`), `labelClass`, `valueClass`, `ariaLabel`, `class` | [`CompoundInterest`](src/components/calc/CompoundInterest.vue), [`TaylorDemo`](src/widgets/TaylorDemo.vue) |
| [`SwitchField`](src/components/controls/SwitchField.vue) | Controls | Labeled shadcn switch row with disabled state. | `label`, `modelValue`, `disabled`, `title`, `ariaLabel` | [`MoleculeDemo`](src/widgets/MoleculeDemo.vue), [`SurfaceDemo`](src/widgets/SurfaceDemo.vue) |
| [`SegmentedControl`](src/components/controls/SegmentedControl.vue) | Controls | Single-choice segmented control around `ToggleGroup` with typed options; pass a Lucide component as `icon` for an icon-only segment (label stays as `aria-label` and `title`). | `options` (`{ value, label, icon? }[]`), `modelValue`, `ariaLabel` | [`SurfaceDemo`](src/widgets/SurfaceDemo.vue), [`MoleculeDemo`](src/widgets/MoleculeDemo.vue), [`HtmlView`](src/components/html/HtmlView.vue) |
| [`StepStage`](src/components/scrolly/StepStage.vue) | Explainer | Step-driven timeline shell with captions, full-width scrubber, play/pause, arrows, and keyboard seek. Slot exposes `{ index, step, progress, playing, count }`. | `steps`, `autoplay`, `loop`, `interval`, `aspect`, `height`, `showControls`, `ariaLabel`; event `change(index)` | [`ExplainerDemo`](src/widgets/ExplainerDemo.vue), [`HandshakeDemo`](src/widgets/HandshakeDemo.vue) |
| [`ExplainerScene`](src/components/three/ExplainerScene.vue) | Explainer | `StepStage` + bare `ThreeScene` + hint in one shell for WebGL explainers, with limited orbit and damping defaults. | `steps`, `ariaLabel`, `aspect`, `autoplay`, `loop`, `interval`, `cameraPosition`, `fov`, `rotateLimit`, `pitchLimit`, `zoomMin`, `zoomMax`, `lights`, `hint`, `showHint`; events `ready(api)`, `change(index)` | [`ExplainerDemo`](src/widgets/ExplainerDemo.vue), [`HandshakeDemo`](src/widgets/HandshakeDemo.vue) |
| [`ThreeScene`](src/components/three/ThreeScene.vue) | 3D | Three.js host with lighting, camera, and either free OrbitControls or a damped limited orbit. Scene code belongs in the widget; `ready(api)` exposes `{ scene, camera, renderer, controls, onFrame, invalidate, setAutoRotate, dispose }`. Overlay captions use the shared `SceneHint`. | `height`, `cameraPosition`, `fov`, `controls`, `lights`, `autoRotate`, `background`, `bare`, `rotateLimit`, `pitchLimit`, `zoomMin`, `zoomMax` | [`ThreePlayground`](src/widgets/ThreePlayground.vue), [`SurfacePlot`](src/components/math/SurfacePlot.vue) |
| [`MoleculeViewer`](src/components/chemistry/MoleculeViewer.vue) | 3D | Data-driven molecule viewer on `ThreeScene`: CPK-colored atoms, single/double/triple bonds, cursor-following atom card on hover (mass, protons, neutrons, electrons adjusted for charge, electronegativity, vdW radius), optional hover-only translucent vdW sphere with a zoom-stable dashed silhouette outline, click selection, auto-fit camera, ball-and-stick or space-filling. Types in [`types.ts`](src/components/chemistry/types.ts), element table in [`elements.ts`](src/components/chemistry/elements.ts), presets in [`molecules.ts`](src/components/chemistry/molecules.ts). | `molecule`, `mode` (`'ball-stick'` / `'space-filling'`), `height`, `autoRotate`, `showHint`, `showTooltip`, `showVdw`, `hint`, `label`; events `select(atom)`, `hover(atom)`; slot `atom-card` with `{ atom, element, stats }` | [`MoleculeDemo`](src/widgets/MoleculeDemo.vue) |
| [`ReactionViewer`](src/components/chemistry/ReactionViewer.vue) | 3D | Step-driven reaction stage on `ThreeScene`: species from `Molecule` data, charge labels, dashed electron-transfer path, animated electrons, auto-fit camera. Types in [`types.ts`](src/components/chemistry/types.ts), preset in [`reactions.ts`](src/components/chemistry/reactions.ts). | `reaction`, `step`, `height`, `showHint`, `hint`, `label` | [`ReactionDemo`](src/widgets/ReactionDemo.vue) |
| [`MapView`](src/components/map/MapView.vue) | Map | Bundled Leaflet with generated place sets, viewport search, and on-demand Drive/Bike/Walk/Transit routes in one full-width card. | `center`, `zoom`, `height`, `mobileHeight`, `label`, `places`, `placesLabel`, `areaSearchEndpoint` | [`MapDemo`](src/widgets/MapDemo.vue) |
| [`SvgStage`](src/components/svg/SvgStage.vue) | Canvas | Responsive SVG canvas for diagrams and sketches; shapes go in the slot. Shared classes: `sg-box`, `sg-line`, `sg-acc`, `sg-acc-fill`, `sg-mut`, `sg-mut-fill`, `sg-panel`, `sg-dashed`, `sg-dotted`, `sg-text`, `sg-text-mut`, `sg-text-xs`, `sg-mono`. | `viewBox`, `label` | [`SvgSketch`](src/widgets/SvgSketch.vue) |
| [`HtmlView`](src/components/html/HtmlView.vue) | Embed | Sandboxed preview of a self-contained HTML document with an icon-only Preview/Code switch, syntax-highlighted line-numbered code view (highlight.js, HTML/CSS/JS), and a Download button. Inline scripts and WebGL run; `allowSameOrigin` is opt-in for trusted documents. | `html`, `filename`, `title`, `lead`, `showHeader`, `height`, `initialView`, `allowSameOrigin` | [`HtmlViewDemo`](src/widgets/HtmlViewDemo.vue) |
| [`compileExpression`](src/lib/math/expression.ts) | Utility | Parses plain math and LaTeX (`\frac`, `\sqrt`, `\sin`, `^`, `\cdot`, `\left(...\right)`, `si(x)`, and integrals with a variable upper bound) into `{ ok, evaluate(x), error }`. | `text` | [`FunctionPlot`](src/components/chart/FunctionPlot.vue), [`TaylorDemo`](src/widgets/TaylorDemo.vue) |
| [`format.ts`](src/lib/format.ts) | Utility | Number, euro, and compact formatting in en-US style. | `formatNumber`, `formatEuro`, `formatCompact` | [`CompoundInterest`](src/components/calc/CompoundInterest.vue) |
| [`FunctionPlot`](src/components/chart/FunctionPlot.vue) | Composite | Line plot for editable curves with live KaTeX previews under each input and a rendered legend. Also works as a fixed embed. | `curves`, `xMin`, `xMax`, `editable`, `showHeader`, `height` | [`FunctionPlot`](src/widgets/FunctionPlot.vue) |
| [`CompoundInterest`](src/components/calc/CompoundInterest.vue) | Composite | Editable compound-interest what-if calculator: `SliderField` inputs, computed series, and `LinePlot`; copy and change `fields` for other calculators. | — (no props; copy and adapt) | [`CompoundInterest`](src/widgets/CompoundInterest.vue) |

Fixed embeds: set `editable=false` on `FunctionPlot` and `showControls=false` on `ThreePlayground`, plus `showHeader=false`; [`EmbedDemos.vue`](src/widgets/EmbedDemos.vue) shows both. Limited orbit (`rotateLimit > 0`) is reserved for explainer demos; `controls="none"` lets a widget drive its own camera. `Formula` imports the trimmed `src/assets/katex.css` (woff2-only); regenerate it with `node scripts/trim-katex-css.mjs` after upgrading KaTeX.

[`HtmlView`](src/components/html/HtmlView.vue) runs arbitrary self-contained HTML in a nested sandboxed iframe: pass the full document string as `html`, and the preview supports inline scripts, CSS, canvas, WebGL, forms, popups, fullscreen, pointer lock, and gamepads where the host permits them. The default sandbox omits `allow-same-origin`, so scripts cannot reach the host or use its storage; pass `allowSameOrigin` only for trusted HTML. Keep HTML payloads self-contained (inline libraries and assets) for reliable offline previews; external CDN URLs depend on the host's network and CSP. The demo embeds [`html-view-demo.html`](src/widgets/html-view-demo.html) via `?raw`.

Shared internals stay behind these templates: `useElementWidth` (`src/composables/useElementWidth.ts`) drives every chart and diagram resize; tick math and tooltip layout live in `src/lib/chart/` with `SvgChartTooltip.vue`; explainer canvas textures, color helpers, damping and root scaling live in `src/lib/three/` and `src/lib/color.ts`; atom/bond creation and cleanup for chemistry scenes live in `src/components/chemistry/scene.ts`. Use the shared controls (`SliderField`, `SwitchField`, `SegmentedControl`) instead of hand-written shadcn slider/switch/toggle markup.

Demo widgets that are not just a thin wrapper around one template: [`ExplainerDemo`](src/widgets/ExplainerDemo.vue) and [`HandshakeDemo`](src/widgets/HandshakeDemo.vue) (WebGL explainers), [`MoleculeDemo`](src/widgets/MoleculeDemo.vue) (interactive molecule presets), and [`ThreePlayground`](src/widgets/ThreePlayground.vue), [`SvgSketch`](src/widgets/SvgSketch.vue), [`EmbedDemos`](src/widgets/EmbedDemos.vue), [`MathDemo`](src/widgets/MathDemo.vue). `HexPortsDiagram`, `ModularDeployment`, `FunctionPlot`, `CompoundInterest`, and `HtmlViewDemo` are thin export wrappers around reusable components.

## Widget rules

- Root element is `<div class="hw-scope hw-widget">`; `.hw-widget`, `.hw-title`, and `.hw-lead` live in `src/assets/index.css` and are shared by every demo. Use shadcn-vue `Button` with Lucide icons for controls instead of ad-hoc button CSS.
- Colors only via semantic tokens (`text-foreground`, `text-muted-foreground`, `text-primary`, `border-border`, `bg-card`). They run through the `--h-*` aliases in `.hw-scope`, which read the variables injected by the Hermes frame (`--foreground`, `--muted-foreground`, `--accent`, `--border`, `--card`). Never define those names on `:root` yourself.
- `.hw-scope` also defines `--radius-sm`…`--radius-4xl` explicitly because `@theme inline` does not emit them; without those variables shadcn controls that use `rounded-[min(var(--radius-md),12px)]` compute to zero radius.
- Responsive via container queries (`@min-[620px]:...`), not viewport breakpoints: in the showcase the frame is a container inside a wide window.
- Animate only `opacity`/`transform` (no height animations; the frame docks to content height). Avoid `mode="out-in"` transitions for text: a keyed span with a CSS animation (`class="swap"`) is robust against dropped rAF frames. `prefers-reduced-motion` is covered globally.
- Base CSS keeps `html, body { margin: 0; padding: 0; overflow: hidden; }` so the preview iframe cannot pick up a stray scrollbar from subpixel rounding.
- Use system fonts and inline assets. Only live maps use runtime external tiles and APIs. Check `MapDemo` with `check-widget.py dist/widgets/map-demo.html --desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache`; the offline checker is expected to fail this export.
- The public [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) prohibits autocomplete and caps traffic at one request per second across the application. This single-user demo debounces viewport changes, caches responses and spaces calls by at least 1.1 seconds. Only the Esri base tiles load at startup; Nominatim is an interaction-only checker host. The public endpoint is opted in by `MapDemo`, not by the reusable `MapView`. In hosted copies of the demo, set `<meta name="map-area-search" content="…">` before startup to change the endpoint (empty content disables it). For shared deployments use a compliant, identifiable backend with shared throttling and caching.
- For a generated map, pass `:places="restaurants" places-label="Restaurants near Cologne"` to `MapView`. Each `MapPlace` supplies `name`, `point: [longitude, latitude]`, and optional address fields. The demo bundles 11 restaurant records from Photon/OpenStreetMap; initial load fits the pins without geocoder calls. Omit `places` for an empty Explore view. With no `placesLabel`, the card shows the place count.
- Search and route states cross-fade in one docked card that grows and shrinks (220 ms, disabled for reduced motion). Photon provides autocomplete. Choose **Search all places**, press Enter without a highlight, or choose a suggestion to search the current viewport with Nominatim. Search favors POIs, groups similar names and shows up to 20 pins, ordered by proximity within each rank. User pan or zoom refreshes the active search without refitting; an explicitly submitted single match opens at zoom 16. The Route button uses the Lucide Navigation icon; route drawing is unchanged. Place pins are 36 px, A/B pins 40 px, both with 52 px targets; the demo measures 868 px desktop and 823 px mobile including padding.
- Target size: aim for ≤ 380 px total height at desktop chat width, under 700 px on mobile, no horizontal overflow. (`StepStage` explainers at `aspect="680 / 210"` measure ~373 px total at 928 px width.)
- Code and UI copy are English: identifiers, comments, error messages, docs, aria labels, and visible text.

## Agent skills

Repository-local skills describe how to use and extend the library:

- [`skills/widget-router/SKILL.md`](skills/widget-router/SKILL.md) — start here for any visualization request; decides whether plain text or a widget is appropriate and routes to the best template/component.
- [`skills/hermes-widget-library/SKILL.md`](skills/hermes-widget-library/SKILL.md) — repository map, build/export/publish workflow, template summary, rules, and pitfalls.
- [`skills/hermes-widget-library/references/templates.md`](skills/hermes-widget-library/references/templates.md) — props and tuning points for the templates, math/format helpers, and theme tokens.
- [`skills/hermes-widget-library/references/explainers.md`](skills/hermes-widget-library/references/explainers.md) — recipe for WebGL explainers with `StepStage` + `ThreeScene`.

## Publishing into chat

```bash
pnpm export
```

Each widget lands in `dist/widgets/<slug>.html`. Attach it to a Hermes reply with the preview directive on its own line, using an absolute path:

```text
::preview{file="/absolute/path/to/dist/widgets/<slug>.html"}
```

## Dev server

`pnpm dev` serves the showcase at `http://localhost:5173`. Pass `-- --host 0.0.0.0` to expose it on the local network. To keep it running in the background:

```bash
setsid nohup pnpm dev > /tmp/hermes-widgets-dev.log 2>&1 < /dev/null &
```

## License

MIT — see [LICENSE](LICENSE). Bundled third-party dependencies keep their own licenses.