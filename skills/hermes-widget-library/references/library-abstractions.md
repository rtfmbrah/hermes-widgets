# Widget Library Abstractions

Use this map when adding, refactoring or promoting reusable pieces in the Hermes widget library. Phases 1–3 are implemented; only lower-priority cleanup remains. Verify current file locations before editing.

## Template / demo boundary

- `src/components/` contains the reusable templates: charts, diagrams, controls, math, 3D/chemistry/stage helpers. `src/components/ui/` is shadcn-vue chrome, not a template.
- `src/widgets/` contains the 28 showcase widgets. Most are thin demo wrappers: they own title, lead and sample data, and feed one or more templates. Keep them that way.
- A template takes data, callbacks and slots; prop defaults may supply a standalone example, but keep sample content, headlines and explanatory copy overrideable. Wrapper-free templates such as `PortsAdaptersDiagram` and `DeploymentComparison` expect the demo or export wrapper to supply `<div class="hw-scope hw-widget">`; composites such as `FunctionPlot` and `CompoundInterest` include their own root. If a widget starts growing a reusable mechanism (control row, playback state, canvas helpers, diagram node/arrow markup), extract the mechanism instead of copying it into the next widget.
- Do not generalize a single consumer into a framework. Wait until a second or third consumer shows the same shape, then extract the common part and keep the widget-specific scene/layout in the demo. WebGL scene content stays bespoke even when the shell is shared.

## Implemented shared pieces

### Controls — `src/components/controls/`

- `SliderField.vue`: props `label`, `modelValue: number`, `min`, `max`, `step`, `format`, `layout: 'stacked' | 'inline'`, `labelClass`, `valueClass`, `ariaLabel`, `class`; emits `update:modelValue`; optional `#label` slot. Stacked shows the label/value header above the slider; inline puts label, flexible slider and value in one row (consumers pass `gap-*` through `class`).
- `SwitchField.vue`: props `label`, `modelValue: boolean`, `disabled`, `title`, `ariaLabel`; emits `update:modelValue`. Keep the switch-thumb contrast rule global in `src/assets/index.css`:
  - `.hw-scope [data-slot="switch-thumb"] { background: var(--h-fg); }`
  - `.hw-scope [data-slot="switch"][data-state="checked"] [data-slot="switch-thumb"] { background: var(--h-on-acc); }`
  - Do not use `var(--h-panel)`: it equals the card background, so the thumb disappears in dark theme.
- `SegmentedControl.vue`: generic over `T extends string`; props `options: { value: T, label: string }[]`, `modelValue: T`, `ariaLabel`; emits `update:modelValue`. Single-select outline `ToggleGroup` at small size; ignores empty/deselected emits.
- Consumers: `CompoundInterest`, `MatrixDemo`, `SurfaceDemo`, `TaylorDemo`, `ThreePlayground`, `MoleculeDemo`, `BarChartDemo`, `ModularDeployment`.

### Chart/diagram internals

- `src/composables/useElementWidth.ts`: `useElementWidth({ initialWidth, minWidth, initialHeight, minHeight })` returns `{ host, setHost, width, height }`. Bind `:ref="setHost"` on the measured element; a plain template `ref="host"` fails `vue-tsc` because the composable owns the ref and must ignore component instances. `height` is measured only when `initialHeight` is supplied (used by `MemoryMap`, `NodeGraph`, `StateMachine`). 12 chart/diagram consumers use it.
- `src/lib/chart/scale.ts`: `niceStep(span, target)` and `buildTicks(min, max, target)`; the math matches the former copies in `LinePlot`, `BarChart`, `ScatterPlot`.
- `src/lib/chart/tooltip.ts` + `src/components/chart/SvgChartTooltip.vue`: shared tooltip layout, row height, width estimate and clamping; variants `lines`, `dot`, `square` preserve the original `LinePlot`, `BarChart`, `ScatterPlot` and `Heatmap` tooltips.

### 3D helpers

- `src/components/three/ExplainerScene.vue`: wraps the `hw-scope hw-widget` root, `StepStage`, bare `ThreeScene` with limited orbit and the quiet bottom-right hint. Props include `steps`, `ariaLabel`, `aspect`, `autoplay`, `loop`, `interval`, camera/orbit bounds, `lights`, `hint`, `showHint`; emits `ready(api)` and `change(index)`. Used by `ExplainerDemo` and `HandshakeDemo`.
- `src/lib/three/canvas.ts`: `roundedRect`, `makeCanvasTexture`, `makeShadowTexture`, `makeSlab`; pass `{ anisotropy: 8 }` where the old code set it and `{ transparent: true }` only for the translucent monolith in `ExplainerDemo` (the handshake slabs stay opaque). Shadow defaults `0.2 / 0.07`; `ExplainerDemo` overrides to `0.22 / 0.08`.
- `src/lib/three/motion.ts`: `damp(current, target, dt, rate)` and `createRootScaling(camera, root, options)`; the explainer callers' former damping and camera-aspect formulas are preserved in the helpers' options/defaults.
- `src/lib/color.ts`: `resolveCssColor` reads themed CSS variables; `parseColor` handles hex/rgb, then samples a 1×1 canvas pixel for modern CSS colors (`oklch`, `color-mix`) so `withAlpha` does not fall back to grey.

### Chemistry

- `src/components/chemistry/scene.ts`: `createAtomMaterial`, `makeAtomMesh`, `buildBond`, `disposeGroup`, shared by `MoleculeViewer` and `ReactionViewer`.
- Keep atom picking metadata, hover/selection emissive updates, vdW overlay and its 28×20 segment spheres in `MoleculeViewer`; keep label sprites, electron path, anchored species positions and 32×22 segment spheres in `ReactionViewer`.
- `disposeGroup` must traverse materials/textures and tolerate sprites without meshes; keep label disposal aligned with group replacement.

## Phase 3 additions

- `src/components/diagram/PortsAdaptersDiagram.vue`: wrapper-free hexagonal ports-and-adapters template; props `title`, `lead`, `showHeader`, `drivingLabel`, `drivenLabel`, `drivingAdapters` / `drivenAdapters` (`{ name, flow }[]`), `inboundPort`, `inboundHint`, `coreTitle`, `coreDetails: string[]`, `outboundPort`, `outboundHint`, `summary`, `detail`. `HexPortsDiagram.vue` is the thin demo wrapper.
- `src/components/diagram/DeploymentComparison.vue`: wrapper-free toggleable comparison; props `title`, `lead`, `showHeader`, `modes` (`{ value, label, frame, links: string[], note, dashed? }[]`), `modules` (`{ name, primary, secondary }[]`), `footnote`. Computes `--deploy-columns` from the module count; `ModularDeployment.vue` wraps it.
- `src/components/chart/FunctionPlot.vue` and `src/components/calc/CompoundInterest.vue` hold the full templates; thin wrappers remain at `src/widgets/FunctionPlot.vue` and `src/widgets/CompoundInterest.vue` so `scripts/export-widget.mjs` can still find and export them. `EmbedDemos.vue` imports `FunctionPlot` from the chart template path.
- Shared keyframes `.rise` / `.swap` / `.arrow-nudge` are still scoped inside the two architecture templates; the looping `arrow-nudge` motion was kept for visual parity and still needs a design pass if it is to be removed.
- Repo `README.md`, `AGENTS.md`, `skills/widget-router/SKILL.md`, `skills/hermes-widget-library/SKILL.md` and `references/templates.md` were updated for the new locations and props.

## Remaining cleanup

1. Replace the looping `arrow-nudge` animation in the architecture templates with non-looping motion if the design audit requires it.
2. `MathDemo.vue` still has its own timeout playback duplicating `StepStage` logic.

Ask before starting another refactor phase; do not combine restructuring with new widget features in the same change.

## Checks

After any shared-component change run `pnpm typecheck && pnpm build`, then `pnpm export` (all widgets) and re-sync `dist/widgets/*.html`. A selective `pnpm export Name ...` rebuilds only the named widgets, so finish with the full `pnpm export` before syncing the complete set. For a visual pass on the verification host use headless Chromium screenshots, adding `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-webgl` for WebGL scenes; check light and dark themes through the showcase (`?widget=<slug>&theme=dark`).
