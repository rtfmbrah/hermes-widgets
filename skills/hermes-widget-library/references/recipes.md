# Derived Widget Recipes

Quick picks for one-off chat widgets built from the local `~/.hermes/widget-lib` snapshot. Compose these imports into `~/.hermes/cache/scratch/derived/<slug>/Widget.vue`; do not copy library source or add templates to the repo. Copy starts from `templates/derived/Widget.vue`.

## Rules that apply to every recipe

- Root element `<div class="hw-scope hw-widget">`; header `.hw-title` + one `.hw-lead`; no extra hero sections.
- Semantic tokens only: `text-foreground`, `text-muted-foreground`, `bg-card`, `bg-secondary`, `border-border`, `bg-primary`. No literal white/black backgrounds, no `bg-white`/`bg-black`, no decorative gradients, no external fonts/CDNs/URLs.
- Layout with flex/grid and container queries, never viewport breakpoints; must fit 360 px. Budgets enforced by the check: desktop ≤ 450 px, mobile ≤ 600 px (compact target 380 px). Keep one idea per widget. Start mobile-first: stacked cards add up fast at 390 px — use one-line title + note rows, pack 2-column chip grids, and don't nest three padded boxes in a column; 550+ px mobile means you need to cut before building. `<style scoped>` is a sibling block after `</template>`, never inside the template (Vue compiler rejects side-effect tags).
- All code, identifiers and comments in English. Visible chat copy follows the conversation language.
- Build and verify in one call: `python3 ~/.hermes/widget-lib/scripts/make-widget.py ~/.hermes/cache/scratch/derived/<slug> <slug>` (append `--scene` for 3D scenes: 800 px desktop / 680 px mobile budgets). On PASS `montage.png` is cropped to the two widget boxes (not the empty viewport); inspect it with one vision call asking for a short verdict (up to three concrete defects), not a full description.

## Recipe table

| Content | Import | Minimal usage |
|---|---|---|
| Ordered steps/process with timeline | `@/components/scrolly/StepStage.vue` | `:steps="[{label, caption}]"`, `:autoplay="false"`, slot `{ index, step }`; stage `aspect="680 / 210"` for full stage |
| Static port/adapter or module architecture | `@/components/diagram/PortsAdaptersDiagram.vue` | `:driving-adapters="[{ name, flow }]"`, `:core-details="[...]"`, `:outbound-port="..."` |
| Deployment/option comparison toggled by mode | `@/components/diagram/DeploymentComparison.vue` | `:modes="[{ value, label, frame, links, note }]"`, `:modules="[{ name, primary, secondary }]"` |
| Request/response or service calls | `@/components/diagram/SequenceDiagram.vue` | `:actors="[{ id, label }]"`, `:messages="[{ from, to, label, kind }]"` |
| Gantt, lanes, schedules | `@/components/chart/GanttChart.vue` | `:rows="..."`, `:segments="..."`, `:domain="[start, end]"` |
| State machine / lifecycle | `@/components/diagram/StateMachine.vue` | `:states="..."`, `:transitions="..."`, `:current="..."` |
| KPI tiles with trend lines | `@/components/chart/KpiCard.vue` + `Sparkline.vue` | grid of `KpiCard` (`label`, `value`, `unit`, `deltaTone`); put `Sparkline` in the slot |
| Series comparison over time | `@/components/chart/LinePlot.vue` | `:series="[{ name, color, points }]"`, `:x-domain`, `:y-domain`, `:height="170"` |
| Categorical/grouped/stacked bars | `@/components/chart/BarChart.vue` | `:categories="..."`, `:series="[{ name, color, values }]"`, `:stacked="false"` |
| Matrix intensity | `@/components/chart/Heatmap.vue` | `:cells="[{ row, col, value }]"`, `:row-labels`, `:col-labels` |
| Scatter/correlation | `@/components/chart/ScatterPlot.vue` | `:points="[{ x, y, group }]"`, `:groups`, `:trendline="true"` |
| 3D explainer / spatial process | `@/components/three/ExplainerScene.vue` + `StepStage` | `:steps`, `:aspect="'680 / 210'"`, `:autoplay="false"`; subclasses via `ThreeScene` |
| Free-orbit 3D model / scene (solar system, viewer) | `@/components/three/ThreeScene.vue` + `SceneHint.vue` | omit `height` for the large default scene, `:lights="false"`, `@ready="onReady"`, build objects in `onReady`, build with `--scene`; see section below |
| Standalone HTML/code/game preview | `@/components/html/HtmlView.vue` | `:html="fullSelfContainedHtml"`, `:filename`, `:height="420"` |
| Study deck | `@/components/study/Flashcards.vue` | `:cards="[{ id, front, back }]"` |
| Quick status/blocker list (no template needed) | plain markup with tokens | rows of dot + label + `text-muted-foreground` note; see starter `Widget.vue` |

For full prop tables and pitfalls read `references/templates.md`, `references/explainers.md` and `references/derived-widgets.md` before wiring a complex template.

## Free-orbit 3D scene (`ThreeScene` directly)

Use for inspectable models or scenes (no ordered steps): one `<ThreeScene :camera-position="[0, 7.8, 16.8]" :fov="48" :lights="false" background="#060812" @ready="onReady">` inside `hw-scope hw-widget`, plus title and one lead. Omit `height` so the scene uses its large default (`clamp(460px, 75cqw, 640px)`) and build with `--scene`. Leave `controls` default (`orbit`, free OrbitControls); never pass `rotate-limit` here. Pass the `background` prop for a deliberate dark/space scene; overlay copy then uses `text-slate-100`/`text-slate-300` — `text-white`/`bg-white` fail the source lint as hardcoded theme colors.

- **Own the lights:** `:lights="false"`, then add `AmbientLight(0x445577, ~0.9)` plus a central `PointLight(0xfff0d0, ~2.6, 0, 0)` — decay `0` keeps illumination uniform across wide orbits; with default decay `2` outer bodies go near-black.
- **Objects in `onReady`:** `api.scene` is the Three scene; register animation with `stopFrame = api.onFrame(({ dt, elapsed }) => …)` and call `stopFrame?.()` in `onBeforeUnmount`. Set `api.controls.enablePan = false`, `autoRotate = true`, `autoRotateSpeed ~0.55`, clamp `minDistance`/`maxDistance`. ThreeScene disposes meshes/materials on unmount, but `CanvasTexture`s maps are not reliably released: keep them in an array and `texture.dispose()` in `onBeforeUnmount`. Procedural canvas textures need `texture.colorSpace = THREE.SRGBColorSpace`.
- **Fit at 360 px:** choose camera distance so the scene's outer radius fits horizontally at the tall mobile aspect (~0.78 wide × 1.0 tall with the 460 px default height): half-width = `distance * tan(fov/2) * width/height`. With fov 48 and outer radius ~6, distance ~18.5 fits (e.g. camera `[0, 7.8, 16.8]`); test with `--scene` instead of guessing — a scene whose outer rings clip on mobile fails only visually, not in DOM probes.
- **Overlay hint placement:** ThreeScene's `#overlay` container fills the frame, so a bare `<SceneHint />` lands top-left. Wrap it: `<div class="flex h-full items-end justify-end p-1"><SceneHint text="Ziehen zum Drehen · Scrollen zum Zoomen" /></div>` to keep the quiet bottom-right hint.
- **Height:** 3D scenes are the exception to the compact budget — omit `height` so ThreeScene gives them 640 px desktop / 460 px mobile and build with `--scene` (800/680 budgets). Compact inline diagrams pass an explicit `height` (e.g. 240–300) and use the normal 450/600 budgets.

## Status list pattern

```vue
<div class="flex flex-col gap-2">
  <div v-for="item in items" :key="item.label" class="flex items-start gap-2 text-[12.5px] leading-4">
    <span class="mt-1.5 size-1.5 shrink-0 rounded-full" :class="item.ok ? 'bg-emerald-500' : 'bg-amber-500'" />
    <span class="min-w-0"><span class="font-medium">{{ item.label }}</span><span class="text-muted-foreground"> — {{ item.note }}</span></span>
  </div>
</div>
```

## Anti-patterns

- Rebuilding a chart/diagram as bespoke SVG when `LinePlot`, `BarChart`, `SequenceDiagram`, `PortsAdaptersDiagram` or `SvgStage` exists.
- Dumping prose paragraphs into the widget; keep labels and values short, put the explanation in the chat message or a single takeaway line.
- Colored panels or gradients for decoration; use `bg-secondary`/`bg-card` and semantic text tokens.
- Wide fixed widths; test mobile 390 px via the montage instead.
