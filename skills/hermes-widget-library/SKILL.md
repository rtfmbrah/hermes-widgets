---
name: hermes-widget-library
description: Build, export, and publish Vue chat widgets.
version: 0.1.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [hermes-widgets, vue, shadcn-vue, three, diagrams]
    related_skills: [widget-router]
---

# Hermes Widget Library

## Overview

Reusable Vue 3 + Vite + Tailwind v4 + shadcn-vue (reka-nova) components for inline HTML widgets in Hermes chats. Every widget is built as one standalone HTML file (inlined JS/CSS via `vite-plugin-singlefile`) and attached to a reply with `::preview{file="..."}`.

Use `widget-router` first to decide whether a widget is needed and which template fits. This skill covers both **library work** (adding or changing reusable templates in this repo) and **derived chat widgets** (temporary one-off visuals composed from the existing templates outside this repo). Everything in the repo is English: identifiers, comments, errors, README, aria labels and visible UI copy.

## Derived chat widgets vs library changes

- **Default for a chat visual request: derived widget.** Do not add a new template, demo, registry entry or doc line to `hermes-widgets` for a one-off request. Compose from existing templates, keep source temporary outside the repo (e.g. `~/.hermes/cache/scratch/derived/<slug>/` with `Widget.vue` as entry), build a standalone HTML into `~/.hermes/widgets/<slug>.html`, and leave the repo clean.
- On Hermes Agent machines, the reusable templates are snapshotted in `~/.hermes/widget-lib` (`src/components`, `src/lib`, `src/composables`, `src/assets` + `node_modules`; no showcase/widgets source). Build locally with `node ~/.hermes/widget-lib/scripts/build-derived.mjs <source-dir> <slug>` — no repo checkout and no `src` on Mirza's PC required. Only refresh that snapshot when library templates change intentionally.
- **Library change only when explicitly requested:** add/change a reusable template or showcase demo in this repo, update registry/docs, run checks, commit. If unsure whether something is derived or reusable library work, keep it derived and temporary; Mirza will say when he wants it in the library.
- **Repo sync:** whenever this skill's `SKILL.md`, references or scripts change in the Hermes profile, port the same improvement into `skills/hermes-widget-library/` in the repo (remove host-specific paths), update `AGENTS.md` if the workflow changed, and commit.
- **Work-related derived widgets are ephemeral.** If a widget covers Mirza's job/employer work, delete it after the reply: built HTML from `~/.hermes/widgets/`, derived source from `~/.hermes/cache/scratch/derived/<slug>/`, and the `~/.hermes/cache/widget-checks/<slug>/` folder. Keep only generic technique notes in references, never work project names or content.

### Build a derived widget

1. Route with `widget-router` and pick the closest existing template; do not add a template, demo, registry entry or doc line for a one-off visual.
2. Put temporary source in `~/.hermes/cache/scratch/derived/<slug>/` with `Widget.vue` as entry (helper `.vue`/`.ts` beside it); start by copying `templates/derived/Widget.vue` so the wrapper, header, tokens and spacing are already compliant. Never put derived source under `~/.hermes/widgets/` — that directory is mirrored to other Hermes instances/profiles; only the built HTML belongs there. Quick matching template/import picks: `references/recipes.md`.
3. Use imports like `@/components/controls/SegmentedControl.vue`, `@/components/three/ThreeScene.vue`, `@/components/chemistry/MoleculeViewer.vue`, and relative imports for helpers in the same folder. `@` resolves to the local template snapshot, not the repo checkout.
4. Build and verify in one call: `python3 ~/.hermes/widget-lib/scripts/make-widget.py <source-dir> <slug>` (append `--scene` for 3D scene widgets: 800 px desktop / 680 px mobile budgets). It runs `build-derived.mjs` (base CSS, template snapshot + derived sources, Vite single-file → `~/.hermes/widgets/<slug>.html`), runs `check-widget.py` with source lint and the height budgets, restores the content-hash cache when the HTML and budgets are unchanged, and on PASS writes `~/.hermes/cache/widget-checks/<slug>/montage.png` for the single vision pass.
5. Details and fallbacks: `node ~/.hermes/widget-lib/scripts/build-derived.mjs <source-dir> <slug>` and `~/.hermes/widget-lib/scripts/check-widget.py <absolute path> [<second.html> ...] [--source <dir>] [--max-height 520]`. The checker lints built HTML and derived source before Chromium (external fonts/URLs, hardcoded white/black backgrounds, gradient/rules notes), reuses one Chromium per viewport across a batch, and aborts a viewport probe on errors. Then at most 1–2 final `vision_analyze` calls on the screenshots/montage. Attach with `::preview{file="<absolute path>.html"}`. The library repo must stay clean; no commit for derived widgets.
6. If the local template snapshot is missing, recreate `~/.hermes/widget-lib` from the repo read-only (copy only `src/components`, `src/lib`, `src/composables`, `src/assets`, `package.json`, `pnpm-lock.yaml`, `node_modules`; no `src/widgets`/`src/showcase`) and copy `scripts/build-derived.mjs` from this skill there. Refresh the snapshot only when library templates intentionally change.

Details, snapshot layout and the atomistic-molecule recipe: `references/derived-widgets.md`.

## Quick commands

```bash
# derived chat widget: build + lint + check + montage
python3 ~/.hermes/widget-lib/scripts/make-widget.py <source-dir> <slug>
# library repo
pnpm install
pnpm dev                 # showcase at http://localhost:5173
pnpm typecheck
pnpm export              # all widgets
pnpm export HandshakeDemo # one widget by component name
```

Showcase URL parameters: `?theme=dark&width=360&widget=handshake-demo`. Width defaults to `auto` (fluid preview sheet); `width=360` uses the narrow 360 px column.

Exports land in `dist/widgets/<slug>.html`. The showcase runs at `http://localhost:5173`; run `pnpm typecheck` and `pnpm export` from the repo checkout after editing.

## Where to change what

| Goal | File |
|---|---|
| Add or edit a concrete widget | `src/widgets/<PascalName>.vue` |
| Register a widget in the showcase | `src/widgets/registry.ts` (`slug`, `title`, `lead`, `component`) |
| Line chart template (series, axes, hover, zero line) | `src/components/chart/LinePlot.vue` |
| Gantt / scheduling timeline (rows, segments, markers) | `src/components/chart/GanttChart.vue`, `gantt.ts` |
| Bar chart template (grouped/stacked, hover tooltip) | `src/components/chart/BarChart.vue` |
| Sequence diagram template (actors, lifelines, replies) | `src/components/diagram/SequenceDiagram.vue` |
| Timing diagram (digital waveforms, buses) | `src/components/diagram/TimingDiagram.vue`, `timing.ts` |
| Node-link graph (BFS/DFS/Dijkstra, weighted routes) | `src/components/diagram/NodeGraph.vue`, `graph.ts` |
| Finite-state machine (states, events, self-loops) | `src/components/diagram/StateMachine.vue`, `statemachine.ts` |
| CPU pipeline timing (IF/ID/EX/MEM/WB, stalls, bubbles) | `src/components/diagram/PipelineDiagram.vue`, `pipeline.ts` |
| Memory layout (stack/heap/data/text bands) | `src/components/diagram/MemoryMap.vue`, `memory.ts` |
| Math templates: formula, derivation, 2×2 matrix, vector field, 3D surface, Taylor approx | `src/components/math/Formula.vue`, `src/components/math/Derivation.vue`, `src/components/math/MatrixTransform.vue`, `src/components/math/VectorField.vue`, `src/components/math/SurfacePlot.vue`, `src/components/math/TaylorApprox.vue` |
| Trimmed KaTeX CSS (woff2 only) + refresh script | `src/assets/katex.css`, `scripts/trim-katex-css.mjs` |
| Function plot template (editable LaTeX/plain math) | `src/components/chart/FunctionPlot.vue` + `src/lib/math/expression.ts` |
| Compound-interest calculator template | `src/components/calc/CompoundInterest.vue` |
| Architecture templates (ports & adapters, deployment comparison) | `src/components/diagram/PortsAdaptersDiagram.vue`, `DeploymentComparison.vue` |
| 3D scene template (lights, camera, orbit controls) | `src/components/three/ThreeScene.vue` + `src/components/three/types.ts` + `SceneHint.vue` |
| 3D playground widget | `src/widgets/ThreePlayground.vue` |
| Molecule viewer template + data | `src/components/chemistry/MoleculeViewer.vue`, `types.ts`, `elements.ts`, `molecules.ts` |
| Molecule demo | `src/widgets/MoleculeDemo.vue` |
| Reaction stage + redox preset | `src/components/chemistry/ReactionViewer.vue`, `reactions.ts`, `types.ts` |
| Reaction explainer demo | `src/widgets/ReactionDemo.vue` |
| Flashcard deck (reveal answer, prev/next, progress) | `src/components/study/Flashcards.vue`, `flashcards.ts` |
| Labeled slider, switch, segmented control | `src/components/controls/SliderField.vue`, `SwitchField.vue`, `SegmentedControl.vue` |
| Step timeline / explainer controls | `src/components/scrolly/StepStage.vue` |
| WebGL explainer shell and shared helpers | `src/components/three/ExplainerScene.vue`, `src/lib/three/canvas.ts`, `motion.ts`, `src/lib/color.ts` |
| WebGL explainer examples | `src/widgets/ExplainerDemo.vue`, `src/widgets/HandshakeDemo.vue` |
| Chart/diagram resize composable | `src/composables/useElementWidth.ts` |
| Shared chart scales and tooltip | `src/lib/chart/scale.ts`, `tooltip.ts`, `src/components/chart/SvgChartTooltip.vue` |
| Shared chemistry atom/bond builder | `src/components/chemistry/scene.ts` |
| Live map (Leaflet, address search, directions) | `src/components/map/MapView.vue`, `MapCanvas.vue`, `MapAddressField.vue`, `MapDirections.vue`, `MapPlaceDetails.vue`, `services.ts`, `types.ts`; demo in `src/widgets/MapDemo.vue` |
| SVG canvas template | `src/components/svg/SvgStage.vue` |
| HTML preview / code / download template | `src/components/html/HtmlView.vue`; demo payload in `src/widgets/html-view-demo.html` |
| Free SVG sketch widget | `src/widgets/SvgSketch.vue` |
| Architecture diagrams | Templates: `src/components/diagram/PortsAdaptersDiagram.vue`, `DeploymentComparison.vue`; demo wrappers: `src/widgets/HexPortsDiagram.vue`, `ModularDeployment.vue` |
| Fixed embeds without inputs | `src/widgets/EmbedDemos.vue` |
| Theme tokens, base CSS, `hw-scope` / `sg-*` styles | `src/assets/index.css` |
| Showcase shell and layout | `src/showcase/ShowcaseApp.vue`, `src/showcase/showcase.css` |
| Single-file export script | `scripts/export-widget.mjs` |

**Live map:** Use `MapView` with pre-resolved `places: MapPlace[]` and optional `placesLabel` for generated nearby recommendations. `MapDemo` opens on 11 real restaurants near Cologne; omitting the prop starts Explore empty. Do not fetch places at mount. Photon supplies autocomplete. Set `areaSearchEndpoint` to a Nominatim-compatible endpoint you are authorized to use for viewport submissions; the public endpoint is opted in by `MapDemo` only. Prefer POIs and similar names, sort ties by distance and show up to 20 pins. User pan or zoom refreshes the active search with a debounce, session cache and at least 1.1 seconds between calls. Observe the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/): no autocomplete, at most one request per second per application. The checker allows Nominatim only after interaction. Explore, results, focus, route and endpoint details share one bottom card. The map-only height transition fits the contents while panels cross-fade; skip both animations with reduced motion. Pins use 36/40 px symbols and 52 px hit targets. For the tall demo use `--desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache`. See [interactive maps](references/interactive-maps.md).

Existing widgets: `HexPortsDiagram`, `ModularDeployment`, `FunctionPlot`, `MathDemo`, `MatrixDemo`, `VectorFieldDemo`, `SurfaceDemo`, `TaylorDemo`, `TimingDemo`, `DijkstraDemo`, `StateMachineDemo`, `PipelineDemo`, `MemoryDemo`, `FlashcardsDemo`, `GanttDemo`, `ScatterDemo`, `HeatmapDemo`, `SparklineDemo`, `BarChartDemo`, `SequenceDemo`, `CompoundInterest`, `ThreePlayground`, `SvgSketch`, `MapDemo`, `HtmlViewDemo`, `EmbedDemos`, `ExplainerDemo`, `HandshakeDemo`, `MoleculeDemo`.

## Add or change a library widget

Only do this when Mirza explicitly asks for a reusable library template/demo. For a one-off chat visual use the derived-widget workflow above instead.

1. Route the request with `widget-router`; if it is not visual, skip the widget.
2. Create `src/widgets/<PascalName>.vue` with root `<div class="hw-scope hw-widget">` and a demo header using `.hw-title` and `.hw-lead` (all shared classes live in `src/assets/index.css`). Use semantic Tailwind tokens (`text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-secondary`), shadcn-vue `Button` + Lucide icons, `Formula` for math, and the existing chart/diagram templates already in the repo. Avoid portaled shadcn components (Select, Tooltip, Popover) — they leave `.hw-scope` and lose the `--h-*` variables.
3. Register it in `src/widgets/registry.ts` with a kebab-case `slug` matching the export filename, plus `title` and `lead`. Completion check: `pnpm dev` shows the widget in the showcase.
4. Make it responsive with container queries (`@min-[620px]:...`), not viewport breakpoints. Keep visible UI text English. No external fonts, scripts or CDNs. The live `MapView` is the only exception for runtime tiles and API requests. Full-height map widgets intentionally exceed the default 450/600 px budgets; check with `--desktop-max-height 890 --mobile-max-height 840 --allow-network`.
5. Keep height compact: target ≤ ~380 px total at desktop chat width and no horizontal overflow at 360 px. Full-height interactive maps use the explicit 890 px desktop / 840 px mobile budgets above. 3D scene widgets use a separate budget — ThreeScene defaults to a large responsive frame (`clamp(460px, 75cqw, 640px)`) and uses the `--scene` budgets. Avoid internal scroll containers; the preview frame sizes from content height.
6. Run `pnpm typecheck` and `pnpm export <PascalName>`; both must exit 0.
7. Publish: put `::preview{file="/absolute/path/to/dist/widgets/<slug>.html"}` alone on its own line in the reply, pointing at the exported file. Never deliver an unverified widget.

## Templates at a glance

- **`SliderField` / `SwitchField` / `SegmentedControl`** — reusable controls for demo widgets. `SliderField` binds a number (`label`, `modelValue`, `min`, `max`, `step`, `format`, `layout: 'stacked' | 'inline'`, `labelClass`, `valueClass`, `ariaLabel`, `class`, optional `#label` slot). `SwitchField` is a labeled switch row (`label`, `modelValue`, `disabled`, `title`, `ariaLabel`). `SegmentedControl` wraps a single outline `ToggleGroup` with typed `options` (`{ value, label, icon? }[]`); an optional Lucide `icon` renders an icon-only segment with `label` as `aria-label` and `title`, while active icons use foreground and inactive icons stay muted. Use these instead of copy-pasted shadcn slider/switch/toggle markup; the switch-thumb visibility fix lives in `.hw-scope` in `src/assets/index.css`.
- **`ExplainerScene`** — shell for WebGL explainers: `steps`, `ariaLabel`, `aspect` (`680 / 210`), `autoplay`, `loop`, `interval`, `cameraPosition`, `fov`, `rotateLimit`, `pitchLimit`, `zoomMin`, `zoomMax`, `lights`, `hint`, `showHint`; emits `ready(api)` and `change(index)`. It wires `StepStage` + bare `ThreeScene` + bottom-right hint and applies the explainer-only limited orbit defaults. Pair it with `makeCanvasTexture`, `makeShadowTexture`, `makeSlab`, `withAlpha`, `damp`, and `createRootScaling` from `src/lib/three/` + `src/lib/color.ts`.
- **`PortsAdaptersDiagram`** — hexagon ports-and-adapters explainer inside a `hw-scope hw-widget` wrapper: `title`, `lead`, `showHeader`, `drivingLabel`, `drivenLabel`, `drivingAdapters` / `drivenAdapters` (`{ name, flow }[]`), `inboundPort`/`inboundHint`, `coreTitle`, `coreDetails: string[]`, `outboundPort`/`outboundHint`, `summary`, `detail`. Use `showHeader=false` when embedding the diagram inside another widget. Demo wrapper: `HexPortsDiagram.vue`.
- **`DeploymentComparison`** — toggleable deployment comparison with `SegmentedControl`: `title`, `lead`, `showHeader`, `modes` (`{ value, label, frame, links: string[], note, dashed? }[]`), `modules` (`{ name, primary, secondary }[]`), `footnote`. Each mode's `links` aligns with the gaps between modules; the grid handles any module count. Demo wrapper: `ModularDeployment.vue`.
- **`LinePlot`** — series chart: `series` (`name`, `color`, `points`), `xDomain`, `yDomain`, `includeZero`, `height`, `formatX`, `formatY`, hover. Responsive via the shared `useElementWidth` composable; verify narrow layouts by loading fresh at 360 px.
- **`GanttChart`** — responsive scheduling/Gantt timeline: `rows`, `segments`, `domain`, `ticks`, `markers`, `now`, `rowHeight`, `label`; row tracks with continuous adjacent bars, faint gridlines, axis baseline, auto ticks with end tick, hidden labels when narrow, native tooltips. Demo: `GanttDemo.vue` (round-robin CPU schedule, slug `gantt-demo`, ~247 px desktop / ~244 px mobile).
- **`Sparkline` / `KpiCard`** — responsive mini trend line (`points`, `color`, `height`, `area`, `smooth`, `showLast`, `strokeWidth`, `label`) and metric card wrapper (`label`, `value`, `unit`, `delta`, `deltaTone`, `hint`, `color`, slot). Demo: `SparklineDemo.vue` (CPU/memory/latency cards, slug `sparkline-demo`).
- **`Heatmap`** — responsive SVG matrix heatmap: `cells` (`HeatmapCell`), `rowLabels`, `colLabels`, `min`/`max`, `showValues`, `showLegend`, `unit`, `color`, `maxCellSize`, `cellGap`, `formatValue`, `label`. Single-hue ramp, hover tooltip, HTML legend. Demo: `HeatmapDemo.vue` (weekly CPU load, slug `heatmap-demo`).
- **`ScatterPlot`** — responsive SVG scatter: `points` (`x`, `y`, `label?`, `group?`, `size?`, `color?`), `groups`, domains, `xLabel`/`yLabel`, `height`, `showLegend`, `trendline`, `hover`, `label`. Group palette, least-squares fit, nearest-point tooltip, auto domains/ticks. Demo: `ScatterDemo.vue` (kerb weight vs. fuel consumption, slug `scatter-demo`).
- **`MapView`** — bundled Leaflet with theme-aware Esri Gray Canvas base tiles. Start on an empty map or pass generated places. Photon suggests places while typing; Nominatim resolves submitted viewport searches. Selecting a pin opens its details; the Navigation icon on the Route button opens Drive/Bike/Walk/Transit directions and prefills only the destination. Props: `center`, `zoom`, `height`, `mobileHeight`, `label`, `places`, `placesLabel`, `areaSearchEndpoint`. Verify with `check-widget.py --desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache`; see `references/interactive-maps.md` for providers and `references/templates.md` for the public API.
- **`MemoryMap`** — responsive schematic memory layout: `segments` with `label`, optional `address`, `detail`, `color`, `weight`, `kind: 'free'`, `growth: 'up' | 'down'`; `height`, `label`; top is high addresses, weighted heights, dashed free band, growth arrows, auto-hiding detail/address on narrow bands. Demo: `MemoryDemo.vue` (32-bit process layout, slug `memory-demo`, ~337 px desktop / ~369 px mobile).
- **`PipelineDiagram`** — responsive SVG pipeline space-time grid: `stages`, `rows` with cells (`cycle`, `stage`, state `normal`/`stall`/`bubble`/`flush`), `cycles`, `highlightCycle`, `showLegend`, `label`; hatched dashed amber stall cells with held stage label; compact below 480 px. Demo: `PipelineDemo.vue` (five-stage pipeline with one load-use stall, slug `pipeline-demo`, ~300 px desktop / ~316 px mobile).
- **`StateMachine`** — responsive SVG finite-state machine: state pills, event-labelled transitions, curved self-loops, initial dot/arrow, optional accepting double border; `states`, `transitions`, `current`, `stateStates`, `transitionStates`, `layout` (`auto`/`circle`/`manual`), `height`, `label`. Demo: `StateMachineDemo.vue` (door lock controller, 6 StepStage steps, slug `state-machine-demo`).
- **`NodeGraph`** — responsive SVG node-link graph with deterministic force/circle/manual layout: `nodes`, `edges`, `directed`, `nodeStates`, `edgeStates`, `nodeBadges`, `layout`, `mirror`, `height`, `label`. Node badges are drawn inside circles under the label; edges support arrows, weight labels, active/chosen/rejected/dimmed states. Demo: `DijkstraDemo.vue` (seven-node Dijkstra in 8 StepStage steps, slug `dijkstra-demo`).
- **`TimingDiagram`** — responsive SVG digital timing diagram: `signals` (`TimingSignal` with bit/or bus segments), `duration`, `ticks`, `markers`, `formatTime`, `label`. Square-wave bits, hexagonal bus cells with labels, auto-hiding narrow labels, axis and dashed guides. Demo: `TimingDemo.vue` (SPI Mode 0, CS_N/SCLK/MOSI/MISO, slug `timing-demo`).
- **`TaylorApprox`** — series approximation plot on `LinePlot`: `f`, `terms` (functions of `t = x - center`), `count`, `center`, domains, `height`, `samples`, `targetName`, `approxName`, `showLegend`. Target dashed muted, partial sum solid accent. Demo: `TaylorDemo.vue` (sin x Maclaurin, 1–9 terms, Terms slider, live `P₅(x)` legend name; slug `taylor-demo`).
- **`SurfacePlot`** — 3D surface on `ThreeScene` with free orbit controls: `f(x, y)`, domains, `resolution`, `heightScale`, `wireframe`, `height`, `cameraPosition`, `showHint`. Blue → accent → amber vertex colours by height; wireframe overlay. Demo: `SurfaceDemo.vue` (ripple/saddle/peak, live KaTeX formula, height slider, wireframe switch).
- **`VectorField`** — direction/phase portrait: callbacks `dx`, `dy`, domains, `v-model:seeds`, `interactive`, `maxTrajectories`, `density`, `steps`, `stepSize`, `xLabel`, `yLabel`. Draws arrows + forward/backward trajectories, click adds a seed. Demo: `VectorFieldDemo.vue` (damped pendulum, slug `vector-field-demo`; Reset button).
- **`MatrixTransform`** — 2×2 linear map: `matrix` (`[a,b,c,d]` row-major), `range` (`3`), `label`. Shows grid, unit square, basis vectors; determinant sign colours. Demo: `MatrixDemo.vue` (four `SliderField` rows, live KaTeX matrix and determinant badge).
- **`Formula` / `Derivation`** — KaTeX typesetting. `Formula`: `tex`, `inline`, `align` (`'center' | 'left'`); `Derivation`: `steps` (`{ tex, note? }`), `active`, `start`, `label`. `Derivation` also takes `reveal` (visible step count) for one-by-one animated playback; `MathDemo.vue` autoplays with prev/next, pause and replay controls (~775 kB export including fonts). Import `@/assets/katex.css` (woff2-only); rerun `node scripts/trim-katex-css.mjs` after upgrading `katex`.
- **`BarChart`** — categorical bars: `categories`, `series` (`name`, `color`, `values`), `stacked`, `height`, `yDomain`, `includeZero`, `formatY`, `formatValue`, `showLegend`, `showValues`, `hover`, `label`. Handles negative values, wraps category labels, hover column highlight + tooltip, only outer stacked corners rounded. Copy `BarChartDemo.vue` for a `SegmentedControl` grouped/stacked switch.
- **`SequenceDiagram`** — ordered interactions between actors: `actors` (`id`, `label`, `subtitle`, `color`), `messages` (`from`, `to`, `label`, `detail`, `kind: 'call' | 'reply'`, `dashed`, `color`), `rowGap`, `label`. Auto layout and height, label wrapping, self-message loops, request/reply legend belongs in the widget (see `SequenceDemo.vue`).
- **`FunctionPlot`** (`src/components/chart/FunctionPlot.vue`) — wraps `LinePlot` + `expression.ts`; accepts LaTeX like `\sin(x)`, `\int_{0}^{x} \sin(t)\,dt`, `\mathrm{Si}(x)`, constants like `\pi`. Editable inputs by default; fixed embedding via `editable=false`, `showHeader=false` and `curves`/`xMin`/`xMax`/`height` (default 178). Valid inputs show a live displaystyle KaTeX preview under the field; the legend is rendered with KaTeX and matching color dots (LinePlot built-in legend disabled). `src/widgets/FunctionPlot.vue` is the thin export wrapper.
- **`CompoundInterest`** (`src/components/calc/CompoundInterest.vue`) — starting capital, monthly contribution, rate and term inputs plus chart; copy its `SliderField` + chart layout for similar calculators. `src/widgets/CompoundInterest.vue` is the thin export wrapper.
- **`MoleculeViewer`** — molecule viewer on `ThreeScene`: `molecule` (`name`, `formula`, `atoms`, `bonds`), `mode` (`'ball-stick'` / `'space-filling'`), `height` (260), `autoRotate`, `showHint`, `showTooltip`, `showVdw`, `hint`, `label`; emits `select(atom)` and `hover(atom)`; `atom-card` slot receives `{ atom, element, stats }` to override the default cursor-following tooltip card (mass, protons, neutrons, electrons adjusted for `atom.charge`, electronegativity, vdW radius). Atoms carry `id`, `element`, `position` in Å, optional `label`/`charge`/`color`/`radius`; bonds reference atom ids with `order` 1/2/3. CPK colors, radii, atomic number, atomic mass, and electronegativity live in `elements.ts`; presets `WATER`, `ETHANOL`, `CAFFEINE` in `molecules.ts`. Demo: `MoleculeDemo.vue` (slug `molecule-demo`, controls match `ThreePlayground`: buttons left, `vdW` and `Spin` switches right, `vdW` disabled in space-filling mode, shared top-left `SceneHint`; ~374 px desktop / ~433 px mobile, export ~748 kB).
- **`showVdw`** — hover-only vdW overlay in ball-and-stick mode: the hovered atom gets a very faint `spaceRadius` sphere (opacity 0.065, `MeshBasicMaterial`, `depthWrite: false`) and a dashed silhouette outline (`LineDashedMaterial`, neutral foreground, `depthTest: false`). Each frame the outline is placed on the sphere's tangent circle toward the camera (`center = P + R²/D · u`, `radius = R·sqrt(1 − R²/D²)`, oriented perpendicular to `u`), so it matches the projected sphere silhouette at any zoom. Hidden when not hovering and disabled in space-filling because atoms already use vdW radii.
- **`ReactionViewer`** — step-driven redox stage on `ThreeScene`: `reaction` (`ReactionSpec` from `reactions.ts`: `species` with `molecule` + `position`, `steps` with `states` labels and optional `electrons` transfer, `derivation`), `step` (0-based), `height` (number or CSS string), `showHint`, `hint`, `label`, `bare`. Draws CPK atoms/bonds, species labels (charge states change per step), a dashed electron path with arrowhead, and animated electron particles along a quadratic arc. Demo: `ReactionDemo.vue` (slug `reaction-demo`) is one self-contained stage: full-width `StepStage` (timeline progressbar, prev/pause/play/next, autoplay loop) around the bare viewer, with only the current step's equation and caption overlaid bottom-left inside the stage (`Formula` crossfades on step change; no separate ledger, no simultaneous equations) and the step label top-left; Zn + Cu²⁺ → Zn²⁺ + Cu; ~378 px desktop / ~411 px mobile.
- **`SceneHint`** — shared quiet viewport caption for 3D demos: positioned by `ThreeScene`'s `#overlay` slot, optional `text` prop, default `Drag to rotate · Scroll to zoom`.
- **`ThreeScene`** — WebGL host: `height`, `camera-position`, `fov`, `lights`, `controls: 'orbit' | 'none'`, `bare`, `autoRotate`, and `@ready` giving `{ scene, camera, renderer, element, onFrame, invalidate, dispose }`. Default orbit is free (drag rotate + wheel zoom). For explainer scenes only, pass `rotate-limit` (> 0 rad), `pitch-limit`, `zoom-min`, `zoom-max` for damped limited orbit with rubber-band spring-back. With `bare` + `height="100%"`, the parent must have real height.
- **`Flashcards`** — interactive study deck: `cards` (`id`, `front`, `back`, optional `hint`/`tag`), `startIndex`, `wrap`, `label`; narrow centered stack (max 335 px card, two fanned neutral under-cards, no shadow), 3D `rotateY` flip on Show/Hide answer, deck-swipe previous/next animations, shadcn outline Buttons with Lucide icons, left-aligned demo header, progress bar and fixed 228 px card height. Demo: `FlashcardsDemo.vue` (slug `flashcards-demo`, four OS cards, ~346 px desktop / ~362 px mobile).
- **`StepStage`** — step timeline template: `steps` (`label`, `caption`, `duration`), `autoplay`, `loop`, `interval`, `aspect`, `height`, `showControls`, `aria-label`; slot receives `{ index, step, progress, playing, count }`; emits `change(index)`. Renders title/caption, prev/play/next, counter and a full-width scrubber. Use `aspect="680 / 210"` for explainers (≈287 px stage at 928 px width, total ≈373 px). Pause via `.sv-btn[aria-label=Pause]` (the class sits on a shared shadcn outline `Button`; controls use Lucide icons).
- **`HtmlView`** — preview and inspect an arbitrary self-contained HTML document: `html` (full document string), `filename`, `title`, `lead`, `showHeader`, `height` (number px or CSS string, default 420), `initialView` (`'preview'` / `'code'`), `allowSameOrigin` (off by default). Toolbar carries an icon-only `SegmentedControl` (Lucide `Eye` / `Code`, accessible labels and titles) and an outline `Button` with Lucide `Download`; code view uses highlight.js (core + xml/css/javascript grammars, theme-token colors) with line numbers and nowrap lines that scroll horizontally. Preview is a nested sandboxed iframe supporting inline scripts, WebGL, canvas, forms, popups, fullscreen, pointer lock, and gamepad where the host permits. Self-contained HTML (inline libraries/assets) is the reliable path; external CDN scripts depend on the host. Hermes' inline `::preview` frame uses `sandbox="allow-scripts"` without `allow-downloads`, so a download click inside that frame can be blocked even though the button works when the HTML is opened in a normal browser or preview pane. Demo: `HtmlViewDemo.vue`, embedding `html-view-demo.html` (a small WebGL game) through `?raw`.
- **`SvgStage`** — responsive SVG canvas for diagrams/sketches; slotted SVG content is styled with `:slotted(.sg-*)`. Use `preserveAspectRatio="xMidYMid meet"`, not `slice`, to avoid cropped labels at 360 px. For architecture diagrams use `PortsAdaptersDiagram` / `DeploymentComparison` before hand-drawing one.
- **`ThreePlayground` / `EmbedDemos`** — interactive 3D playground and fixed embed examples. Keep free OrbitControls here; do not pass limited-orbit props.

Detailed props and patterns are in `references/templates.md` and `references/explainers.md`.

## Rules and pitfalls

- **English only** in repo code and visible UI. Only chat replies stay in the user's language.
- **Start from the existing library, not from scratch.** Load `widget-router` and this skill before building any visual and use the closest template or the derived-widget workflow. The templates and controls exist precisely so a chat visual is not rebuilt as bespoke canvas/HTML code; a hand-written widget is the exception, not the default.
- **Verification budget.** `vision_analyze` costs roughly 35–80 s per screenshot; a chain of intermediate vision checks dominates build time. Use the one-command path (`make-widget.py <source-dir> <slug>`) or `check-widget.py <absolute path> [<more.html> ...]` first: parallel viewports, safe control clicks, screenshots and a PASS/FAIL report in ~10 s (batch ~12–13 s, cached PASS <0.2 s). Fix failures and rerun; reserve at most 1–2 vision calls for the final PASS.
- **Verify from the agent host (LXC).** Browser checks, screenshots, scripts and any vision tooling stay on the Hermes host; do not move verification or a local VLM to peecee/the client. peecee is only the library repo build/export target when changing reusable templates.
- **Tailwind v4 scanning** — `src/assets/index.css` needs `@source "../widgets"`, `@source "../showcase"` and `@source "../components"`. Dynamic classes need a literal class string somewhere in source. `pnpm dlx shadcn-vue add ...` can re-inject a Google Fonts `@import` and reset `index.css`; strip the font import and re-add `@source` lines after using it, then grep exports for `fonts.googleapis`.
- **Stability: `pnpm typecheck`/export can crash once with exit 139 (SIGSEGV)** in `vue-tsc`; rerun once before debugging.
- **Tailwind v4 translate/scale trap** — `-translate-x-1/2` sets the standalone `translate` property, not `transform`. For hover growth on a centered element use `scale: 1.15`, never `transform: translate(...) scale(...)`.
- **Motion** — animate `opacity`/`transform` only, never height. Prefer keyed elements with CSS animations over `<Transition mode="out-in">` (agent-browser throttles frames and out-in can leave things stuck).
- **StepStage caption overlay** — a step's `caption` is drawn as an overlay inside the stage, not only below it. When embedding custom SVG/HTML that needs the full stage, pass `label`-only steps and render the caption outside (details in `references/derived-widgets.md`).
- **Dash-reveal artifacts** — an SVG path hidden by `stroke-dashoffset` equal to its length still shows a round-cap dot under `stroke-linecap: round`; set `opacity: 0` until the reveal starts.
- **Timeline thumb** — never transition `left` on `.sv-thumb`; only `transition: scale 0.15s ease`. Position with plain `${totalProgress * 100}%`; the fill may transition width only outside `.is-dragging`.
- **Limited orbit math** — rubber-band overflow uses magnitude on both sides (`value > hi ? value - hi : lo - value`) and pointer targets clamp to `initial ± limit * 1.9`. Keep it explainer-only; ThreePlayground/EmbedDemos must stay free orbit.
- **Explainer height** — chat preview showed a scrollbar at 427 px total; `aspect="680 / 210"` brings it to ~373 px. Scale the Three.js root from camera aspect and visible width so scenes still fill mobile at 360 px. Keep `html, body { overflow: hidden; }` in `src/assets/index.css`: the preview iframe can otherwise pick up a stray scrollbar from subpixel rounding even when the widget content fits exactly.
- **WebGL/headless verification** — rAF is heavily throttled in the agent browser; final animated states can take many seconds or never appear in a short screenshot. Pause first, wait several frames, or inject a faster clock via `Page.addScriptToEvaluateOnNewDocument`; WebGL screenshots may catch a blank canvas mid-frame. Set device metrics before navigating, not after.
- **Canvas text in 3D** — make the canvas wider than you think for bold badge text (e.g. 512×128 for a 30 px label), billboard planes to the camera, keep lighting symmetric or one side looks faded, and dispose CanvasTextures on unmount/ready.
- **Package manager** — use pnpm; npm can fail on `allow-scripts` policies in some environments.

## Verification

- [ ] `pnpm typecheck` exits 0 and `pnpm export <Name>` writes `dist/widgets/<slug>.html` (library widgets only).
- [ ] `~/.hermes/widget-lib/scripts/check-widget.py <absolute path>` (or `make-widget.py <source-dir> <slug>`) exits 0 (desktop 960 px + mobile 390 px, no horizontal overflow, height within 450 px desktop / 600 px mobile budgets, no JS errors, accessible buttons, screenshots saved; report at `~/.hermes/cache/widget-checks/<slug>/report.json`; cached PASS is valid and fast).
- [ ] Any targeted follow-up check (slider value, dark tokens, game input) confirms behavior; never run another full vision pass after a small fix.
- [ ] At most 1–2 final `vision_analyze` calls confirm the finished screenshot(s): legible, nothing overlaps or clips, correct copy. Do not call vision after every intermediate patch.
- [ ] Verification runs from the Hermes agent host/LXC, not peecee/the client.
- [ ] Reply uses the preview directive with the absolute path to the exported HTML.
- [ ] Derived widgets: no repo diff (`git status` clean), no new template/registry entry, built from the local template snapshot, temporary source outside `~/.hermes/widgets/`, only the exported HTML in the widgets directory.

Verification protocol with concrete checks: `references/verification.md`. Quick template/import picks for derived widgets: `references/recipes.md`. For templates and props see `references/templates.md`; for the WebGL explainer recipe see `references/explainers.md`.