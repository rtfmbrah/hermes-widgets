# Template Reference

Use these blocks directly or copy the closest widget. All components live under `src/components/`; all colors use the semantic `--h-*` tokens defined on `.hw-scope` in `src/assets/index.css`.

## Sparkline & KpiCard (`src/components/chart/Sparkline.vue`, `src/components/chart/KpiCard.vue`)

`Sparkline` props: `points`, `color`, `height` (`44`), `area` (`true`), `smooth` (`true`; Catmull-Rom cubic with clamped control points), `showLast` (`true`), `strokeWidth` (`1.7`), `label`. Responsive via `ResizeObserver`, gradient area fill, guarded against flat/single/empty series. `KpiCard` props: `label`, `value`, `unit?`, `delta?`, `deltaTone` (`good`/`bad`/`neutral`), `hint?`, `color?`; slot for the sparkline. Demo: `src/widgets/SparklineDemo.vue` (CPU load, memory, p95 latency; 3 columns ≥560 px container, 2 columns ≥320 px with the third card spanning both; ~232 px desktop, ~404 px mobile; export ~125 kB).

## Heatmap (`src/components/chart/Heatmap.vue`)

Types in `src/components/chart/heatmap.ts`: `HeatmapCell` (`row`, `col`, `value`, optional `label`). Props: `cells`, `rowLabels`, `colLabels`, `min` / `max`, `showValues`, `showLegend`, `unit`, `color`, `maxCellSize` (`36`), `cellGap` (`2`), `formatValue`, `label`. Responsive via `ResizeObserver`; square rounded cells with a single-hue opacity ramp (`0.18 + 0.82 * t`), capped cell size and centered grid, optional in-cell values, hover outline and tooltip with row/col/value, HTML Less/More legend. Demo: `src/widgets/HeatmapDemo.vue` (7 days × 12 hours synthetic CPU load, `%` unit; ~398 px desktop, ~306 px mobile; export ~126 kB).

## ScatterPlot (`src/components/chart/ScatterPlot.vue`)

Props: `points` (`x`, `y`, optional `label`, `group`, `size`, `color`), `groups` (`id`, optional `label`, `color`), `xDomain` / `yDomain` (auto nice domains when omitted), `xLabel` / `yLabel`, `height` (`220`), `showLegend` (`true`), `trendline` (`false`; least-squares fit across all points), `hover` (`true`), `label`. Responsive via `ResizeObserver`; grid + axes; palette accent, amber, green, blue, pink; clipped points and fit; nearest-point hover within 16 px with tooltip lines for label, group and coordinates; legend below. Demo: `src/widgets/ScatterDemo.vue` (16 car points in Petrol/Diesel groups, kerb weight vs. consumption, pooled trendline, Pearson `r` badge computed live; ~343 px desktop, ~391 px mobile; export ~745 kB).

## LinePlot (`src/components/chart/LinePlot.vue`)

```ts
interface PlotSeries {
  name?: string
  color?: string
  points: ReadonlyArray<readonly [number, number]>
  area?: boolean
  dashed?: boolean
  width?: number
}
```

| Prop | Default | Notes |
|---|---|---|
| `series` | required | Array of `PlotSeries`; `NaN` y breaks the line |
| `xDomain`, `yDomain` | auto | `[min, max]`; otherwise computed from points |
| `includeZero` | `false` | Keeps zero pinned when all data are ≥ 0 (or ≤ 0) |
| `height` | `220` | Inner plot height in px |
| `xTicks`, `yTicks` | `7`, `5` | Target tick counts |
| `formatX`, `formatY` | `formatNumber` | Axis tick formatters |
| `formatHoverX`, `formatHoverY` | same | Crosshair tooltip formatters |
| `showLegend` | `true` | Hides when there is only one series |
| `hover` | `true` | Crosshair |
| `areaBase` | `0` | Baseline for `area: true` fills |

The SVG width comes from a `ResizeObserver`; leave the host flexible (`w-full`). Do not set a fixed width. To adjust plot padding edit `pad` (`l/r/t/b`); to change tick density edit the defaults.

## BarChart (`src/components/chart/BarChart.vue`)

```ts
interface BarSeries {
  name?: string
  color?: string
  values: ReadonlyArray<number>
}
```

| Prop | Default | Notes |
|---|---|---|
| `categories` | required | X-axis labels; wrapped up to multiple lines when narrow |
| `series` | required | One or more series; each value array aligns with `categories` |
| `stacked` | `false` | Stack per category instead of side-by-side groups |
| `height` | `210` | Total SVG height in px (including axes, excluding legend) |
| `yDomain` | auto | `[min, max]`; auto includes zero and nice ticks |
| `includeZero` | `true` | Pins baseline for all-positive/all-negative data |
| `formatY`, `formatValue` | `formatNumber(v, 2)` | Axis ticks vs hover/value labels |
| `showLegend` | `true` | Shows named series below the chart |
| `showValues` | `false` | Draws values above bars (stacked: totals) |
| `hover` | `true` | Column highlight and tooltip |
| `label` | `'Bar chart'` | aria-label / SVG title |

Colors come from `series[i].color`, otherwise the built-in 5-color palette. For negative bars the baseline is zero; interior stacked segments stay square, only outer ends are rounded. Host is flexible (`w-full`); width comes from a `ResizeObserver`. See `src/widgets/BarChartDemo.vue` for the grouped/stacked `SegmentedControl`.

## TimingDiagram (`src/components/diagram/TimingDiagram.vue`)

Types in `src/components/diagram/timing.ts`: `TimingSignal` (`id?`, `name`, `kind?: 'bit' | 'bus'`, `color?`, `segments`), `TimingSegment` (`from`, `to`, `value?` for bits as `0 | 1 | 'x' | 'z'`, `label?` for bus cells), `TimingMarker` (`t`, `label?`, `color?`). Props: `signals`, `duration` (auto from max segment end), `ticks` (auto nice ticks), `markers`, `formatTime`, `label`. Responsive via `ResizeObserver`; draws left-hand signal names, square-wave bit traces with vertical edges, hexagonal bus cells (labels hidden when a cell is too narrow), a bottom time axis, and optional dashed guides with edge-aware labels. Bit values `'x'`/`'z'` draw at mid-level; gaps between segments hold the previous level. Demo: `src/widgets/TimingDemo.vue` (SPI Mode 0, CS_N + SCLK + MOSI 0xA6 + MISO 0x59, 8 rising-edge markers; ~242 px desktop, ~265 px mobile; export ~740 kB).

## GanttChart (`src/components/chart/GanttChart.vue`, `gantt.ts`)

Props: `rows` (`GanttRow`: `id`, `label?`), `segments` (`GanttSegment`: `id?`, `row`, `start`, `end`, `label?`, `color?`, `textColor?`), `domain` (optional `[min, max]`), `ticks` (optional explicit tick list; otherwise auto step plus end tick), `markers` (`GanttMarker`: `time`, `label?`, `color?`), `now` (vertical accent cursor), `rowHeight`, `label`. Responsive SVG with row gutter, subtle tracks, gridlines, axis baseline and ticks, continuous adjacent bars, automatic label hiding in narrow segments, native `<title>` tooltips. Demo: `src/widgets/GanttDemo.vue` (round-robin schedule Q=3, P1/P2/P3 bursts 7/4/2; CPU + per-process rows; 247 px desktop / 244 px mobile; export ~127 kB).

## MemoryMap (`src/components/diagram/MemoryMap.vue`, `memory.ts`)

Props: `segments` (`MemorySegment`: `id`, `label`, optional `address`, `detail`, `color`, `weight`, `kind: 'segment' | 'free'`, `growth: 'up' | 'down'`), `height` (`240`), `label`. Segments are ordered top (high addresses) to bottom (low addresses); heights follow `weight` (free defaults to 1.5). Segment bands are rounded and colored, free bands are dashed and muted, `growth: 'up' | 'down'` draws an arrow on the left, `address` is right-aligned in monospace, `detail` sits under the label and hides when there is no horizontal room. Compact sizing below 480 px. Demo: `src/widgets/MemoryDemo.vue` (32-bit process memory layout, 337 px desktop / 369 px mobile; export ~126 kB).

## PipelineDiagram (`src/components/diagram/PipelineDiagram.vue`, `pipeline.ts`)

Props: `stages` (`PipelineStage`: `id`, optional `label`/`color`/`textColor`), `rows` (`PipelineRow`: `id`, optional `label`, `cells`), `cycles` (column count; defaults to max cell cycle), `highlightCycle` (bolds that cycle header), `showLegend`, `label`. `PipelineCell` is `{ cycle, stage, state?: 'normal' | 'stall' | 'bubble' | 'flush', label? }`. Stage cells carry stage colors and labels; stall cells use diagonal hatching, dashed amber border and the held stage label; bubble cells are dashed muted; flush cells are dashed rose. Legend lists stages plus any stall/bubble/flush styles present. Demo: `src/widgets/PipelineDemo.vue` (five-stage pipeline, `lw`/`add`/`sub`/`and`/`or`, load-use stall at cycle 4, 300 px desktop / 316 px mobile; export ~127 kB).

## NodeGraph (`src/components/diagram/NodeGraph.vue`, `graph.ts`)

Props: `nodes` (`{ id, label?, x?, y? }`), `edges` (`{ id?, from, to, weight?, label? }`), `directed` (`true`), `nodeStates` (`NodeState`), `edgeStates` (`EdgeState`, keyed by `edgeKey(edge)` = `id` or `from->to`), `nodeBadges` (rendered inside node below label), `layout` (`auto`/`force`/`circle`/`manual`; deterministic force layout normalized to fill the panel, manual coordinates normalized 0–1), `mirror` (flip x), `height`, `label`. Node states: `idle`, `frontier`, `active` (accent fill + halo), `visited`, `path` (amber), `dimmed`. Edge states: `idle`, `active` (accent), `chosen` (amber), `rejected` (dashed rose), `dimmed`. Arrowheads, weight halo, compact below 480 px. Demo: `src/widgets/DijkstraDemo.vue` (7 nodes, 8 StepStage steps, ~430 px desktop / ~390 px mobile; export ~142 kB).

## StateMachine (`src/components/diagram/StateMachine.vue`, `statemachine.ts`)

Props: `states` (`MachineState`: `id`, `label?`, normalized `x?`/`y?`, `initial?`, `accepting?`), `transitions` (`MachineTransition`: `id?`, `from`, `to`, `label?`), `current` (active state id, solid accent fill), `stateStates` (`idle`/`active`/`visited`/`dimmed`), `transitionStates` (`idle`/`active`/`taken`/`dimmed`, keyed by `transitionKey` = `id` or `from->to`), `layout` (`auto`/`circle`/`manual`; ellipse arrangement around the stage, manual normalized 0–1), `height`, `label`. Curved self-loops with label above the arc, initial dot + entry arrow on the upper-left, optional double border, compact below 480 px. Demo: `src/widgets/StateMachineDemo.vue` (door lock controller, 4 states, 6 StepStage steps, denied self-loop, 444 px desktop / 389 px mobile; export ~138 kB).

## SequenceDiagram (`src/components/diagram/SequenceDiagram.vue`)

```ts
interface SequenceActor { id: string; label: string; subtitle?: string; color?: string }
interface SequenceMessage {
  from: string
  to: string
  label: string
  detail?: string
  kind?: 'call' | 'reply'
  dashed?: boolean
  color?: string
}
```

Props: `actors`, `messages`, `rowGap` (`10`), `label` (`'Sequence diagram'`). Height is computed from wrapped labels and rows; host width comes from a `ResizeObserver`. `kind: 'reply'` (or `dashed: true`) draws a dashed muted arrow; calls are solid accent. `from === to` draws a self-message loop. Labels and details wrap to the space between lifelines; details render below the arrow. Keep actor labels short and place the optional Request/Reply legend in the widget, as in `src/widgets/SequenceDemo.vue`.

## Formula (`src/components/math/Formula.vue`)

Props: `tex` (required), `inline` (`false`; true for math inside a sentence), `align` (`'center' | 'left'`). Renders via KaTeX with `throwOnError: false` (invalid TeX shows KaTeX's English error output instead of crashing) and `strict: 'ignore'`. The component imports `src/assets/katex.css`, a woff2-only trimmed copy of KaTeX's stylesheet; regenerate it with `node scripts/trim-katex-css.mjs` after upgrading `katex`. Display formulas scroll horizontally only as a safety valve for very long equations and hide their scrollbar; keep demo formulas compact so nothing clips at 360 px.

## Derivation (`src/components/math/Derivation.vue`)

```ts
interface DerivationStep { tex: string; note?: string }
```

Props: `steps` (required), `active` (`number | null`, default `null`), `start` (`1`), `label` (`'Mathematical derivation'`), `reveal` (number of visible steps; unset = all). Renders ordered rows with a step badge, a left-aligned `Formula`, and a muted note below. Set `active` to highlight one step with an accent border/background; set `reveal` to animate steps in one at a time (rows keep their space, fading/sliding in over 0.32 s so the widget height never jumps). See `src/widgets/MathDemo.vue` (animated geometric series with autoplay, prev/next, pause and replay) for a full widget with an inline `r \neq 1` badge.

## MatrixTransform (`src/components/math/MatrixTransform.vue`)

Props: `matrix` (required, `[a, b, c, d]` row-major: `[[a, b], [c, d]]`), `range` (`3`, half-width of the plotted grid in units), `label` (accessible description). Draws a responsive SVG with the original grid, the mapped integer grid, the original unit square (dashed) and its image (filled), the transformed basis vectors `e₁′` (accent) and `e₂′` (green), and colours the image square by determinant sign: accent > 0, amber < 0, red ≈ 0. Pair with `SliderField` controls in a widget; `src/widgets/MatrixDemo.vue` shows the 2×2 slider grid, live KaTeX matrix readout and determinant badge. Keep the plot around 220–230 px wide and use a container-query breakpoint to stack controls below 560 px.

## VectorField (`src/components/math/VectorField.vue`)

Props: `dx` and `dy` (required, `(x, y) => number`), `xDomain` / `yDomain` (`[-3, 3]` / `[-2, 2]`), `seeds` (`[x, y][]`, use `v-model:seeds`), `interactive` (`true`; pointerdown adds a seed converted through the SVG bounds), `maxTrajectories` (`6`; oldest seeds drop), `density` (`[10, 7]` arrows across each axis), `steps` (`260`; forward count, backward uses 65 %), `stepSize` (`0.03`, in domain units along the normalized field), `xLabel`, `yLabel`, `label`. Draws grid, axes, directional arrows scaled by `tanh` magnitude, forward/backward trajectories (palette: accent, green, amber, blue, pink), seed dots and an equilibrium dot at the origin. Non-square domains keep arrow angles correct via separate x/y scale factors. Demo: `src/widgets/VectorFieldDemo.vue` (damped pendulum, two initial seeds, Reset button). Keep the SVG width around 420 px max; it scales to ~360 px mobile cleanly (~383 px tall desktop, ~356 px mobile).

## SurfacePlot (`src/components/math/SurfacePlot.vue`)

Props: `f` (required, `(x, y) => number`), `xDomain` / `yDomain` (`[-3, 3]`), `resolution` (`40`; plane segments per side), `heightScale` (`1`), `wireframe` (`true`), `height` (`230`), `cameraPosition` (`[6.0, 4.8, 7.2]`), `showHint` (`true`). Builds a `PlaneGeometry`, maps vertices through `f`, centers the height range vertically, computes normals, and assigns a blue → resolved `--h-acc` → amber vertex-colour gradient. Draws a `WireframeGeometry` overlay when `wireframe` is true. Uses `ThreeScene` with free `orbit` controls (not the limited explainer camera) and rebuilds when any prop changes. Keep the camera pulled back enough that tall or rippling domains stay inside the viewport with a margin. Demo: `src/widgets/SurfaceDemo.vue` (Ripple / Saddle / Peak presets, live KaTeX formula, Height slider, Wireframe switch; toolbar wraps cleanly at 360 px; ~344 px desktop, ~393 px mobile; export ~1.4 MB including three.js + KaTeX).

## TaylorApprox (`src/components/math/TaylorApprox.vue`)

Props: `f` (required), `terms` (required, array of `(t) => number` where `t = x - center`), `count` (`1`; number of active terms from the start), `center` (`0`), `xDomain` (`[-6, 6]`), `yDomain` (`[-2.2, 2.2]`), `height` (`200`), `samples` (`420`), `targetName` (`f(x)`), `approxName` (`partial sum`), `showLegend` (`true`). Renders `LinePlot` with the target dashed muted and the partial sum solid accent; polynomial values are clamped two y-spans outside the domain so clipped divergence stays clean. `LinePlot`'s legend now draws dashed swatches for dashed series. Demo: `src/widgets/TaylorDemo.vue` (sin x, 1–9 terms, degree labels `P₅(x)` via Unicode subscripts, Terms slider; ~316 px desktop, ~346 px mobile; export ~800 kB).

## FunctionPlot (`src/components/chart/FunctionPlot.vue`)

Props: `curves?: Array<{ expr: string; color?: string; name?: string }>`, `xMin?: string`, `xMax?: string`, `editable?: boolean` (default `true`), `showHeader?: boolean` (default `true`), `height?: number` (default `178`). Each valid curve shows a live KaTeX preview under its input (displaystyle, `previewTex` turns bare function names such as `sin(x)` into `\operatorname{sin}` and `pi`/`tau` into commands); `LinePlot`'s built-in legend is disabled and replaced by a rendered KaTeX legend with matching color dots. Desktop height with the default two curves is ~440 px, mobile ~473 px.

```vue
<FunctionPlot
  :curves="[{ expr: '\\int_{0}^{x} \\sin(t)\\,dt', color: 'var(--h-acc)' }]"
  x-min="0"
  x-max="12"
  :editable="false"
  :show-header="false"
/>
```

`src/widgets/FunctionPlot.vue` is the thin export wrapper. `src/lib/math/expression.ts` exposes `compileExpression(raw)` and `latexToPlain(raw)`. Supported syntax includes `\sin`, `\cos`, `\ln`, `\sqrt{}`, `\frac{}{}`, powers, `\pi`, `e`, `si(x)` / `\mathrm{Si}(x)`, and definite/indefinite integrals such as `\int_{a}^{b} f(t)\,dt` (variable upper bound allowed). Errors are returned in English and should stay English. Sampling count and the y-view quantile trimming live at the top of `FunctionPlot.vue`; the color palette is `palette` in that file.

## CompoundInterest (`src/components/calc/CompoundInterest.vue`)

No props; self-contained example of the calculator pattern: reactive numeric inputs + `SliderField` rows in a `fields` array, computed series passed to `LinePlot`, `formatEuro`/`formatNumber` formatting. Copy its field array and computed series to build another what-if calculator. Change labels, slider ranges and defaults in `fields`. `src/widgets/CompoundInterest.vue` is only the export wrapper.

## PortsAdaptersDiagram (`src/components/diagram/PortsAdaptersDiagram.vue`)

Props: `title` (`'Hexagonal: Ports & Adapters'`), `lead`, `showHeader` (`true`), `drivingLabel` (`'Driving adapters — call inward'`), `drivenLabel` (`'Driven adapters — called by the core'`), `drivingAdapters` / `drivenAdapters` (arrays of `{ name, flow }`), `inboundPort` (`'Inbound Port'`), `inboundHint` (`'Use-case interface'`), `coreTitle` (`'Application Core'`), `coreDetails` (`string[]`, default `['Domain logic', '& use cases']`), `outboundPort` (`'Outbound Port'`), `outboundHint` (`'Repository interface'`), `summary` (`'The core imports nothing from outside:'`), `detail` (explanatory sentence in muted text). Renders the three-column hexagon diagram and stacks into a vertical flow below the 620 px container breakpoint. The component does not include the outer `<div class="hw-scope hw-widget">`; wrap it when standalone (see `HexPortsDiagram.vue`) or embed it with `showHeader=false` inside an existing widget. Uses CSS clip-path hexagon and the shared `--h-*` tokens, so keep it inside `.hw-scope`.

## DeploymentComparison (`src/components/diagram/DeploymentComparison.vue`)

Props: `title` (`'Modular → Microservice: only the adapter changes'`), `lead`, `showHeader` (`true`), `modes` (default modular-monolith vs. microservices; each `{ value, label, frame, links: string[], note, dashed? }`), `modules` (`{ name, primary, secondary }[]`, default Orders/Inventory/Payment), `footnote`. Renders a `SegmentedControl` bound to the active mode; `frame`, `links` and `note` swap with a keyed fade, and `dashed: true` switches the frame border. The grid uses `--deploy-columns` computed from the module count: 3 modules become `1.15fr 84px 1fr 84px 1fr` above a 680 px container, while smaller widths stack modules and connectors vertically. Wrap in `hw-scope hw-widget` for standalone use (`ModularDeployment.vue`) or reuse it inside a larger widget with `showHeader=false`. Link labels should match `modules.length - 1`; missing entries render empty.

## HtmlView (`src/components/html/HtmlView.vue`)

Props: `html` (full document string, including doctype/scripts), `filename` (default `'view.html'`), `title` (`'HTML View'`), `lead`, `showHeader` (`true`), `height` (number px or CSS string, default 420), `initialView` (`'preview'` or `'code'`, default `'preview'`), `allowSameOrigin` (`false`). Renders `title`/`lead` with the shared demo header classes, then an icon-only `SegmentedControl` with Lucide `Eye` (Preview) and `Code` icons (accessible labels/titles keep the text names) and an outline `Button` with a Lucide `Download` icon; `Download` saves the exact `html` string as a Blob with a `.html` extension. Code view highlights HTML with embedded CSS/JS through highlight.js core (`xml`, `css`, `javascript`) in `src/components/html/highlight.ts`, then splits the highlighted markup into one balanced HTML string per source line so line numbers survive. The preview is a nested sandboxed `iframe` with `srcdoc`, supporting inline scripts, CSS, canvas, WebGL, forms, popups, `allow-downloads`, pointer lock, presentation, fullscreen, gamepad and autoplay where the host allows them. The default sandbox omits `allow-same-origin`, so scripts cannot reach the parent or use its storage; only pass `allowSameOrigin` for trusted HTML. Keep payloads self-contained: inline libraries/assets work offline, while external CDN URLs depend on the host's network and CSP. The code view is read-only monospace with line numbers, `white-space: pre` lines that do not wrap, both-axis scrolling (horizontal scroll for long lines, including mobile), and fixed panel height (same as preview). Hermes' inline `::preview` frame is sandboxed with `allow-scripts` only; the Download button works when the HTML is opened outside that frame (normal browser or preview pane), while a click inside the inline chat frame may be blocked. Example: `HtmlViewDemo.vue` imports `../widgets/html-view-demo.html?raw`, a compact WebGL game with a start/game-over overlay.

## Controls (`src/components/controls/`)

Use these wrappers instead of hand-written shadcn slider, switch, or toggle-group markup.

- `SliderField`: props `label` (required), `modelValue: number`, `min` (`0`), `max` (`100`), `step` (`1`), `format?: (value) => string`, `layout: 'stacked' | 'inline'` (`'stacked'`), `labelClass`, `valueClass`, `ariaLabel`, `class`; emits `update:modelValue`. Optional `#label` slot. Stacked shows the label/value header above the slider; inline puts label, flexible slider, and right-aligned value in one row (pass `gap-*` through `class`).
- `SwitchField`: props `label`, `modelValue: boolean`, `disabled` (`false`), `title`, `ariaLabel`; emits `update:modelValue`. The switch-thumb contrast fix lives in `.hw-scope` in `src/assets/index.css`.
- `SegmentedControl`: generic over `T extends string`; props `options` (`{ value: T, label: string }[]`), `modelValue: T`, `ariaLabel`; emits `update:modelValue`. Renders a single-select outline `ToggleGroup` (small).

## ExplainerScene (`src/components/three/ExplainerScene.vue`)

Props: `steps`, `ariaLabel` (`'Animated explainer'`), `cameraPosition` (`[1.15, 1.65, 4.95]`), `fov` (`34`), `rotateLimit` (`0.42`), `pitchLimit` (`0.24`), `zoomMin` (`4.3`), `zoomMax` (`7.1`), `lights` (`false`), `hint` (`'Drag to rotate · Scroll to zoom'`), `showHint` (`true`), `aspect` (`'680 / 210'`), `autoplay` (`true`), `loop` (`true`), `interval` (`3800`). Emits `ready(api)` and `change(index)`. Renders the `hw-scope hw-widget` root, `StepStage`, a bare `ThreeScene` with limited orbit, and the quiet bottom-right hint. Put scene-building code in the consuming widget's `@ready` handler; use `makeCanvasTexture`/`makeShadowTexture`/`makeSlab` (`src/lib/three/canvas.ts`), `withAlpha`/`resolveCssColor` (`src/lib/color.ts`), and `damp`/`createRootScaling` (`src/lib/three/motion.ts`).

## Shared internals

- `useElementWidth({ initialWidth, minWidth, initialHeight, minHeight })` (`src/composables/useElementWidth.ts`) returns `{ host, setHost, width, height }`; bind `:ref="setHost"` on the measured element. Used by every chart and diagram.
- `src/lib/chart/scale.ts` exports `niceStep` and `buildTicks`; `src/lib/chart/tooltip.ts` exports `SvgTooltipLine`, `TOOLTIP_ROW_HEIGHT`, `tooltipBoxHeight`, `estimateTooltipWidth`, `clampTooltipLeft`; `src/components/chart/SvgChartTooltip.vue` renders the in-SVG tooltip with `variant: 'lines' | 'dot' | 'square'`.
- `src/components/chemistry/scene.ts` exports `createAtomMaterial`, `makeAtomMesh`, `buildBond`, `disposeGroup` for shared molecule/reaction scene construction.

## SceneHint (`src/components/three/SceneHint.vue`)

Shared quiet viewport caption used through `ThreeScene`'s `#overlay` slot: `rounded-md bg-card/80 px-1.5 py-0.5 text-[10.5px] text-muted-foreground backdrop-blur-[2px]`, optional `text` prop (default `Drag to rotate · Scroll to zoom`). Use it instead of one-off overlay spans so the standard 3D viewer, surface plot, and molecule viewer stay identical.

## ThreeScene (`src/components/three/ThreeScene.vue`)

| Prop | Default | Notes |
|---|---|---|
| `height` | `'clamp(460px, 75cqw, 640px)'` | CSS height or px number; default gives 3D scenes a large responsive frame (460–640 px) |
| `cameraPosition` | `[3.2, 2.2, 4.2]` | Initial camera position |
| `fov` | `45` | Perspective field of view |
| `controls` | `'orbit'` | `'orbit'` or `'none'` |
| `lights` | `true` | Default hemisphere + key light; set `false` to own the lighting |
| `autoRotate` | `false` | Only for free OrbitControls |
| `background` | `null` | CSS color string or `null` for transparent |
| `bare` | `false` | Removes outer frame/padding so a host can draw it |
| `rotateLimit` | `0` | `> 0` switches to limited damped orbit (azimuth radians) |
| `pitchLimit` | `0.3` | Polar limit for limited orbit |
| `zoomMin`, `zoomMax` | `2`, `12` | Distance limits for limited orbit |

ThreeScene is a large scene by default — no fullscreen button (Hermes inline preview iframes are sandboxed without `allowfullscreen`, so a button there cannot reach real fullscreen). Scene widgets get taller budgets: build with `make-widget.py <source> <slug> --scene` (desktop 800 px / mobile 680 px). Pass an explicit `height` (e.g. `260`) only for compact inline explainers or `bare height="100%"` inside `StepStage`.

`@ready` emits `ThreeApi`: `{ scene, camera, renderer, controls, element, onFrame(cb) => stop, invalidate(), setAutoRotate(on), dispose() }`. `onFrame` receives `{ dt, elapsed }` in seconds.

- **Free viewer:** pass only `controls="orbit"` (default); used by `ThreePlayground` and `EmbedDemos`. Never pass `rotate-limit` there.
- **Limited explainer orbit:** pass `rotate-limit`, `pitch-limit`, `zoom-min`, `zoom-max`; use `bare height="100%"` inside `StepStage` with `lights=false` and add lights in the scene callback.
- Always dispose textures/geometries in `onBeforeUnmount` and stop the frame callback from `onFrame`.

For free 3D scenes copy `ThreePlayground.vue`'s scene-building in `onReady`; for explainer scenes follow `references/explainers.md`.

## Flashcards (`src/components/study/Flashcards.vue`, `flashcards.ts`)

Props: `cards` (`Flashcard`: `id`, `front`, `back`, optional `hint`, `tag`), `startIndex` (`0`), `wrap` (`true`), `label`. Interactive deck: narrow centered card (max 335 px, 12 px radius) over two fanned neutral under-cards, no glow or box-shadow; fixed 228 px height with front (tag pill, counter, progress bar, question, hint) and back (question recap, answer) faces. Show/Hide answer triggers a 3D flip (`rotateY`, ~0.5 s). Previous/next slide the old card off the stack (left for next, right for prev) and settle the next card in from the deck; changing cards resets the reveal; wrap is on by default. Controls use shadcn-vue outline `Button`s with Lucide icons (`ChevronLeft`, `ChevronRight`, `Eye`, `EyeOff`); demo header is left-aligned like every other widget. Demo: `src/widgets/FlashcardsDemo.vue` (four OS cards; 346 px desktop / 362 px mobile; export ~172 kB).

## StepStage (`src/components/scrolly/StepStage.vue`)

```ts
interface StepMeta { label?: string; caption?: string; duration?: number }
```

Props: `steps`, `autoplay` (`true`), `loop` (`true`), `interval` (`3800` ms fallback duration), `aspect` (`'680 / 310'`; use `'680 / 210'` for chat explainers), `height`, `showControls` (`true`), `ariaLabel` (`'Animated explainer'`). Emits `change(index)`. The default slot receives `{ index, step, progress, playing, count }`.

The component owns the stage frame, title, caption and full-width scrubber (click/drag seeks across steps), prev/play/next buttons and counter. Keyboard: ←/→/Space. Pause is `.sv-btn[aria-label=Pause]`; next/prev are `.sv-btn[aria-label="Next step"]` / `"Previous step"`. The timeline is only shown when `showControls` is true. It pauses on pointer down and resumes if it was playing. Do not add a transition to `.sv-thumb`'s `left`; only `scale` animates.

## MapView (`src/components/map/MapView.vue`, `types.ts`)

| Prop | Data / behavior |
|---|---|
| `center`, `zoom` | Initial map center (default `[6.9569, 50.9413]`, Cologne) and zoom (`13`). Reset returns there in Explore, or fits the current selection or route. Selecting a single place zooms to `16`. |
| `height`, `mobileHeight` | Frame height in pixels (`420` and `360` by default). Below a 620 px container width the fields stack and the mobile height applies. `MapDemo` uses `840` and `795`, plus the normal widget padding. |
| `label` | Accessible map label (default `Interactive map`). |
| `places` | `MapPlace[]` (default `[]`). Provide pre-resolved POIs at generation time, and the map opens with all pins fitted and none selected. |
| `placesLabel` | Optional initial results summary, e.g. `Restaurants near Cologne`; otherwise the card shows the count. Searches replace the supplied set and use a count. |
| `areaSearchEndpoint` | Optional Nominatim-compatible search URL. Only `MapDemo` opts into the public endpoint. Without an endpoint, Photon suggestions open a place directly. |

`MapPoint` is `[longitude, latitude]` in decimal degrees, in GeoJSON order. With no `places`, Explore starts empty. `MapDemo` passes 11 Photon/OpenStreetMap restaurant records from `src/widgets/map-demo-places.ts`. Pass a resolved array to your own `<MapView :places="restaurants" places-label="Restaurants near Cologne" />`; there are no `markers` or `directions` props.

Explore, results, place focus, planning and endpoint details use one full-width docked card. The search field stays mounted between browse states and moves with the card. The card measures content and animates height at 220 ms; incoming and outgoing panels cross-fade without a scrollbar. Reduced motion skips the height, entry and panel animations. Selecting a result pin focuses it at zoom 16. Closing focus restores multiple results (or a supplied single pin) and clears a single-place search. Route prefills the destination; selecting both distinct endpoints fetches and animates the route, and clearing either immediately removes it. Click A/B to replace the planner contents with endpoint details without losing the route. Place pins are 36 px and A/B are 40 px, all with 52 px hit targets.

`MapPlace` contains coordinates, name and available address fields. Details render hours and phone when supplied; Nominatim can return them in `extratags`. `MapMarker` adds a stable result ID. `MapRoute` holds route `points`, provider `durationSeconds`, and optionally `distanceMeters` and `transitLines`.

Leaflet and its stylesheet are bundled. Esri Gray Canvas base tiles follow the widget theme; the reference layer is not loaded. Photon suggests up to five matches after two characters and a 275 ms debounce (two on compact maps). Place search is biased to the current map center. When an area endpoint is configured, choose **Search all places** or press Enter without a highlight to submit raw text to Nominatim. Choosing a normal suggestion submits its name and keeps that pin first. Nominatim searches the visible bounds for up to 40 candidates; the widget prefers POIs over streets and land-use, ranks similar names before distance ties, deduplicates and shows up to 20 pins. Initial multiple matches are fitted; one match focuses at zoom 16. Browsing pan/zoom refreshes the active search without a fit (350 ms debounce, rounded-bounds cache, at least 1.1 seconds between requests); no autocomplete requests go to Nominatim. Only Esri loads at startup. See the [usage policy and deployment notes](interactive-maps.md#nominatim-usage). The Route button uses Navigation; the route path is unchanged. Drive, Bike and Walk use separate public OSRM profiles; Transit uses the first Transitous itinerary where available. Search services receive query text; routing providers receive endpoint coordinates; tile requests disclose the visible map area.

Verify the export with `check-widget.py /path/to/map-demo.html --desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache`, then exercise the search, place focus and route flow in Chromium. Runtime provider data is the exception to the offline default. Keep Esri, HERE, Garmin and OpenStreetMap attribution visible; do not load scripts, stylesheets or fonts from a CDN.

## SvgStage (`src/components/svg/SvgStage.vue`)

Props: `viewBox` (default `'0 0 520 200'`), `label` (aria-label). Slot SVG content is styled through scoped `:slotted()` classes:

- `.sg-box` (card fill/stroke), `.sg-panel`, `.sg-line`, `.sg-acc` (accent stroke), `.sg-acc-fill`, `.sg-mut`, `.sg-mut-fill`, `.sg-dashed`, `.sg-dotted`
- `.sg-text`, `.sg-text-mut`, `.sg-text-xs`, `.sg-mono`

Keep `preserveAspectRatio="xMidYMid meet"` and give labels enough space at narrow widths. For a full widget example see `SvgSketch.vue`; for architecture diagrams use `PortsAdaptersDiagram.vue` and `DeploymentComparison.vue` from `src/components/diagram/`.

## MoleculeViewer (`src/components/chemistry/MoleculeViewer.vue`)

Data model (`types.ts`):

```ts
type Vec3 = [number, number, number]
interface Atom { id: string; element: string; position: Vec3; label?: string; charge?: number; color?: string; radius?: number }
interface Bond { a: string; b: string; order?: 1 | 2 | 3 }
interface Molecule { name: string; formula: string; atoms: Atom[]; bonds: Bond[] }
```

Props: `molecule` (`Molecule`), `mode` (`'ball-stick'` | `'space-filling'`, default `'ball-stick'`), `height` (`260`), `autoRotate` (`false`), `showHint` (`true`), `showTooltip` (`true`), `showVdw` (`false`), `hint` (default `Drag to rotate · Scroll to zoom`), `label`. Emits `select(atom)` on click and `hover(atom)` while moving over atoms; selected atom keeps an emissive accent highlight. Hovering an atom shows a compact card next to the cursor (element name, atom id, symbol/bond count, optional charge badge, mass, protons, neutrons, electrons adjusted for charge, electronegativity, vdW radius). Placement tries right/left/below/above and clamps inside the viewport; the `atom-card` slot receives `{ atom, element, stats }` to replace its content. `elements.ts` carries `atomicNumber`, `atomicMass`, and `electronegativity` per element (unknown elements fall back to dashes); `spaceRadius` is the vdW radius. The `#overlay` caption uses the shared `SceneHint`, matching `ThreePlayground` and `SurfacePlot`. `showVdw` is hover-only: the hovered atom gets a faint translucent sphere at its `spaceRadius` (opacity 0.065) plus a dashed silhouette outline in the neutral foreground color. The outline is recomputed every frame from the sphere's tangent circle toward the camera (center offset `R²/D` along the camera direction, radius `R * sqrt(1 - R²/D²)`, oriented perpendicular to that direction), so it stays exactly on the vdW silhouette while orbiting and zooming; space filling disables the switch because atoms already use vdW radii. Coordinates are in Å and centered in the viewer; orientation is not changed by the component. `elements.ts` holds CPK colors plus `ballRadius` and `spaceRadius`; unknown elements fall back to a neutral gray. `molecules.ts` ships `WATER`, `ETHANOL`, and `CAFFEINE` (PubChem 3D conformers; water uses canonical bent geometry). Add a molecule by appending a `Molecule` object; no parser is needed.

Double and triple bonds render as parallel offset cylinders (order 2/3) perpendicular to the camera direction, with two-tone color blending between atom colors. Camera fit uses atom extents along the view plane (`max(extentRight / tanH, extentUp / tanV) * 1.06 + depth * 0.5`) with `minDistance = distance * 0.5` and `maxDistance = distance * 1.9`. Use it inside a `hw-scope hw-widget` with `SegmentedControl`/`SwitchField` controls as in `MoleculeDemo.vue`: controls row `mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2`, buttons left, right-aligned `vdW` and `Spin` switches (`vdW` disabled and reset in space-filling mode). Desktop ~374 px; mobile ~433 px; export ~748 kB.

## Formatting helpers (`src/lib/format.ts`)

`formatNumber(value, digits = 2)` and `formatEuro(value, digits = 0)` use cached `Intl.NumberFormat('en-US')` with EUR currency. Use them for axis labels, sliders and hover text so numbers stay consistent.

## Theme and tokens (`src/assets/index.css`)

`.hw-scope` defines `--h-panel`, `--h-card`, `--h-bd`, `--h-fg`, `--h-mut`, `--h-acc` mapped from the frame-injected `--foreground`, `--muted-foreground`, `--accent`, `--border`, `--card`. Never redeclare those five frame names in `:root`. Tailwind semantic utilities (`bg-card`, `text-muted-foreground`, `border-border`, …) map through `@theme inline`. `@source "../widgets"`, `@source "../showcase"` and `@source "../components"` must stay present or Tailwind drops classes from exported widgets. `.hw-widget` (inline-size container + padding), `.hw-title` and `.hw-lead` are shared in `src/assets/index.css`; `.hw-scope` also defines `--radius-sm`…`--radius-4xl` because `@theme inline` does not emit those variables (shadcn controls with `rounded-[min(var(--radius-md),12px)]` otherwise render square). Use `var(--h-acc)` or explicit series colors; never hardcode `#7c6cf0` in library chrome. Controls use shadcn `Button` + Lucide icons and animate with `transition-colors`, not `transition-all`.

## Fixed embeds (`src/widgets/EmbedDemos.vue`)

Use this pattern when a widget should be illustrative without inputs: pass fixed props (`curves`, `xMin`, `xMax`), disable headers (`showHeader=false`), controls (`showControls=false`), or editing (`editable=false`) as appropriate. Static embedded components still use the same `hw-scope` wrapper and token styling.


## ReactionViewer (`src/components/chemistry/ReactionViewer.vue`)

Step-driven 3D reaction stage on `ThreeScene`. Data type `ReactionSpec` in `types.ts`: `species` (`id`, `position` in Å, `molecule` using the shared `Atom`/`Bond` model), `steps` (`label`, `caption`, `states` per species with `charge`/`label`, optional `electrons` transfer `{ from, to, visible, progress, count, arc }`), and `derivation` (`{ tex, note }` for `Derivation`). `ReactionViewer` builds CPK spheres/bonds, draws species labels as sprites that update per step, a quadratic dashed electron path with arrowhead, and animates electron spheres along the arc with one easing curve. Props: `reaction`, `step` (0-based), `height` (number or CSS string), `showHint` (true), `hint`, `label`, `bare` (removes the frame so it can fill a `StepStage` slot). Camera fit uses the stage aspect and refits on resize until the user orbits; no hover tooltip or selection. `reactions.ts` ships `ZINC_COPPER_REDOX` (`zn-cu2`: Zn + Cu²⁺ → Zn²⁺ + Cu); add another preset by supplying another `ReactionSpec` (curated data, no chemistry solver). `ReactionDemo.vue` (slug `reaction-demo`) keeps everything in one stage: the bare viewer fills a `StepStage` (autoplay, timeline progressbar, prev/pause/play/next, step label top-left), and a quiet rounded overlay card inside the stage bottom-left shows only the current step's `Formula` plus its caption, crossfading on step change (Reactants has caption only). Do not put a ledger below/above the stage and do not show all derivation lines at once; the top-left step label already names the half-reaction, so `derivation[].tex` holds just the equation without an `Oxidation:`/`Reduction:` prefix. Inset the overlay with `left/right` on mobile and cap it at `min(56%, 460px)` from 520 px up so it clears the orbit hint; shift the 3D camera target down slightly and keep the electron arc moderate so the scene sits above the overlay. Desktop ~378 px, mobile ~411 px; export `ReactionDemo` → `dist/widgets/reaction-demo.html`.