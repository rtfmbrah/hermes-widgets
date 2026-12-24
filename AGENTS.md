# AGENTS.md

Repository guide for coding agents working on Hermes Widget Library.

## Start here

1. Read `skills/widget-router/SKILL.md` before turning a user request into a visual. It decides whether plain text or a widget is appropriate and routes the request to the right template/component.
2. Read `skills/hermes-widget-library/SKILL.md` before implementing. It contains the workflow, the "where to change what" map, template summaries, rules and pitfalls.
3. Use `skills/hermes-widget-library/references/templates.md` for props and tuning points, and `references/explainers.md` for WebGL explainers built on `StepStage` + `ThreeScene`. Additional recipes: `references/recipes.md` (quick template/import picks for derived widgets), `references/derived-widgets.md`, `references/verification.md`, `references/chemistry-viewers.md`, `references/library-abstractions.md`. The skill also carries `templates/derived/Widget.vue` (compliant starter), `scripts/build-derived.mjs`, `scripts/check-widget.py`, `scripts/make-widget.py` and `scripts/make-montage.py` for the Hermes-side derived-widget workflow.

Keep these skills and references in sync when adding a template, changing public props, changing the height/orbit rules or adding a demo. Also port any skill, reference or script improvement made in a Hermes profile back into `skills/hermes-widget-library/`, removing host-specific paths.

## Repo sync

Skill improvements made in a Hermes profile (rules, checks, templates, scripts) must be ported back into `skills/` in this repository and committed with the library change that motivated them. Keep local host paths out of the committed copy.

## Project

Vue 3 + Vite + Tailwind CSS v4 + shadcn-vue (reka-nova) + three.js. The dev showcase runs in the browser; each widget in `src/widgets/*.vue` is registered in `src/widgets/registry.ts` and exported by `scripts/export-widget.mjs` as one standalone HTML file into `dist/widgets/<slug>.html` using `vite-plugin-singlefile`. That HTML is what Hermes shows inline in chat.

## Library widgets vs derived chat widgets

This repository is the reusable component library. One-off visuals requested in chat do not belong here.

- **Library work:** only when the user explicitly asks for a reusable template, demo, registry entry or docs change, edit this repo, add the shared template/demo in `src/`, update registry/docs, verify with `pnpm typecheck` and `pnpm export`, and commit. Reusable templates live in `src/components/`; showcase demos live in `src/widgets/`.
- **Derived chat widgets (default):** do **not** modify this repo, registry, skills or README. Compose the requested visual from the existing templates only, keep temporary source outside the repository (for that chat only), build a standalone HTML and attach it with `::preview`. Leave this checkout read-only and `git status` clean.
- The library exists so an agent can derive one-off widgets from its templates without editing the library source and without needing this repository on the build machine. On Hermes Agent machines the agent-side template snapshot lives in `~/.hermes/widget-lib`; build derived widgets with `node ~/.hermes/widget-lib/scripts/build-derived.mjs <source-dir> <slug>` (source folder contains `Widget.vue`; the snapshot copies only `src/components`, `src/lib`, `src/composables`, `src/assets` and `node_modules`) and verify them with `~/.hermes/widget-lib/scripts/check-widget.py <absolute path>`; the default one-call path is `python3 ~/.hermes/widget-lib/scripts/make-widget.py <source-dir> <slug>` (build + source lint + check + PASS montage, default budgets 450 px desktop / 600 px mobile, content-hash cache for unchanged PASS results). Do not merge a derived component back into the library unless explicitly asked.

## Commands

```bash
pnpm install
pnpm dev                    # showcase at http://localhost:5173
pnpm typecheck              # vue-tsc
pnpm export                 # export all widgets
pnpm export HandshakeDemo   # export one widget by component name
```

Showcase URL parameters: `?theme=dark&width=360&widget=handshake-demo`. Width defaults to `auto` (fluid preview sheet); `width=360` uses the narrow 360 px column.

If `pnpm typecheck` or an export dies once with exit code 139 (SIGSEGV in `vue-tsc`), rerun it once before investigating.

## Repository map

| Area | Files |
|---|---|
| Widgets | `src/widgets/*.vue`, registered in `src/widgets/registry.ts` |
| Chart templates | `src/components/chart/LinePlot.vue`, `src/components/chart/FunctionPlot.vue`, `src/components/chart/BarChart.vue`, `src/components/chart/ScatterPlot.vue`, `src/components/chart/Heatmap.vue`, `src/components/chart/heatmap.ts`, `src/components/chart/Sparkline.vue`, `src/components/chart/GanttChart.vue`, `src/components/chart/gantt.ts`, `src/components/chart/KpiCard.vue`, `SvgChartTooltip.vue` |
| Calculator template | `src/components/calc/CompoundInterest.vue` |
| Controls | `src/components/controls/SliderField.vue`, `SwitchField.vue`, `SegmentedControl.vue` |
| Shared chart internals | `src/composables/useElementWidth.ts`, `src/lib/chart/scale.ts`, `tooltip.ts` |
| Diagram templates | `src/components/diagram/SequenceDiagram.vue`, `src/components/diagram/TimingDiagram.vue`, `src/components/diagram/timing.ts`, `src/components/diagram/NodeGraph.vue`, `src/components/diagram/graph.ts`, `src/components/diagram/StateMachine.vue`, `src/components/diagram/statemachine.ts`, `src/components/diagram/PipelineDiagram.vue`, `src/components/diagram/pipeline.ts`, `src/components/diagram/MemoryMap.vue`, `src/components/diagram/memory.ts`, `src/components/diagram/PortsAdaptersDiagram.vue`, `src/components/diagram/DeploymentComparison.vue` |
| Math templates (KaTeX, matrix, vector field, 3D surface, Taylor) | `src/components/math/Formula.vue`, `src/components/math/Derivation.vue`, `src/components/math/MatrixTransform.vue`, `src/components/math/VectorField.vue`, `src/components/math/SurfacePlot.vue`, `src/components/math/TaylorApprox.vue` |
| KaTeX fonts/stylesheet trim | `src/assets/katex.css`, `scripts/trim-katex-css.mjs` |
| Function plot template + math parser | `src/components/chart/FunctionPlot.vue`, `src/lib/math/expression.ts` |
| Demos (charts, sequence, timing, math) | `src/widgets/ScatterDemo.vue`, `src/widgets/HeatmapDemo.vue`, `src/widgets/SparklineDemo.vue`, `src/widgets/BarChartDemo.vue`, `src/widgets/SequenceDemo.vue`, `src/widgets/TimingDemo.vue`, `src/widgets/DijkstraDemo.vue`, `src/widgets/StateMachineDemo.vue`, `src/widgets/PipelineDemo.vue`, `src/widgets/MemoryDemo.vue`, `src/widgets/FlashcardsDemo.vue`, `src/widgets/GanttDemo.vue`, `src/widgets/MathDemo.vue`, `src/widgets/MatrixDemo.vue`, `src/widgets/VectorFieldDemo.vue`, `src/widgets/SurfaceDemo.vue`, `src/widgets/TaylorDemo.vue` |
| Finance/what-if template | `src/components/calc/CompoundInterest.vue` |
| 3D template | `src/components/three/ThreeScene.vue`, `ExplainerScene.vue`, `types.ts` |
| 3D shared helpers | `src/lib/three/canvas.ts`, `src/lib/three/motion.ts`, `src/lib/color.ts` |
| 3D playground | `src/widgets/ThreePlayground.vue` |
| Molecule viewer template + data | `src/components/chemistry/MoleculeViewer.vue`, `scene.ts`, `types.ts`, `elements.ts`, `molecules.ts` |
| Molecule demo | `src/widgets/MoleculeDemo.vue` |
| Flashcard template | `src/components/study/Flashcards.vue`, `src/components/study/flashcards.ts` |
| Step timeline template | `src/components/scrolly/StepStage.vue` |
| WebGL explainers | `src/widgets/ExplainerDemo.vue`, `src/widgets/HandshakeDemo.vue` |
| SVG canvas + sketches | `src/components/svg/SvgStage.vue`, `src/widgets/SvgSketch.vue` |
| HTML preview / code / download template | `src/components/html/HtmlView.vue`, `src/widgets/HtmlViewDemo.vue`, payload `src/widgets/html-view-demo.html` |
| Architecture demo wrappers | `src/widgets/HexPortsDiagram.vue`, `src/widgets/ModularDeployment.vue` |
| Fixed embeds | `src/widgets/EmbedDemos.vue` |
| Theme tokens/base CSS | `src/assets/index.css` |
| Showcase shell (grouped collapsible sidebar, independent scroll areas) | `src/showcase/ShowcaseApp.vue`, `src/showcase/showcase.css` |
| Single-file export | `scripts/export-widget.mjs` |
| Agent skills | `skills/widget-router/`, `skills/hermes-widget-library/` |

## Non-negotiables

- **English only** in code, comments, error messages, README, aria labels and every visible UI string. Keep chat replies in the user's language.
- **Root wrapper:** `<div class="hw-scope hw-widget">`, with `.hw-title` and `.hw-lead` for the demo header. These shared classes live in `src/assets/index.css`; do not hand-copy the old `@container p-4 pb-3` utilities or heading text classes. Reusable templates in `src/components/` stay wrapper-free so they can be nested; the demo widget or export wrapper supplies the root. Style with semantic tokens (`text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, etc.); never redeclare the frame-injected `--foreground`, `--muted-foreground`, `--accent`, `--border` or `--card` variables. Use shadcn-vue `Button` + Lucide icons for controls, the shared `SliderField`/`SwitchField`/`SegmentedControl` wrappers for inputs, `Formula` for typeset math, and the existing chart/diagram templates before styling something new.
- **Self-contained:** no external fonts, CDNs, scripts or remote images. Everything inline.
- **Responsive via container queries** (`@min-[620px]:...`), not viewport breakpoints. `.hw-widget` provides the inline-size container; if you need a different container, keep that wrapper. Avoid shadcn-vue portaled components (Select, Tooltip, Popover) inside widgets — they leave `.hw-scope` and lose theme variables.
- **Compact:** aim for ≤ 380 px total height at desktop chat width (explainers use `StepStage` `aspect="680 / 210"`, ~373 px total at 928 px width), no horizontal overflow at 360 px, no internal scroll containers. Keep `html, body { overflow: hidden; }` in `src/assets/index.css` so the preview iframe cannot pick up a stray scrollbar.
- **Motion:** animate only `opacity` and `transform`; no height animations. Avoid `<Transition mode="out-in">` for text; use keyed elements with CSS animations. Never put a CSS transition on `.sv-thumb`'s `left`; only `scale` animates on hover.
- **3D controls:** `ThreeScene` defaults to free OrbitControls. Pass `rotate-limit`, `pitch-limit`, `zoom-min`, `zoom-max` only in explainer demos (`ExplainerDemo`, `HandshakeDemo`), never in `ThreePlayground` or `EmbedDemos`.
- **Comments:** keep code comment-free except short end-of-line notes for magic numbers.
- **Keep `src/assets/index.css` sources intact:** `@source "../widgets"`, `@source "../showcase"`, `@source "../components"`. After `pnpm dlx shadcn-vue add ...`, strip any injected Google Fonts import and re-check those `@source` lines; exports must not contain `fonts.googleapis`.

## Definition of done for a library widget

- [ ] Router decision made (`skills/widget-router`): widget is justified and uses the simplest fitting template.
- [ ] Widget file + `registry.ts` entry created; slug matches the kebab-case export filename.
- [ ] `pnpm typecheck` and `pnpm export <PascalName>` both exit 0; `dist/widgets/<slug>.html` exists.
- [ ] `python3 ~/.hermes/widget-lib/scripts/make-widget.py <source-dir> <slug>` (add `--scene` for 3D scene widgets: 800 px desktop / 680 px mobile budgets) or `~/.hermes/widget-lib/scripts/check-widget.py <absolute path>` exits 0 (desktop 960 px + mobile 390 px, no overflow, height within 450 px desktop / 600 px mobile budgets unless `--scene`, no JS errors).
- [ ] At most 1–2 final `vision_analyze` calls on the saved screenshots (text legible, no overlaps/clipping, all English).
- [ ] Exported HTML copied to the Hermes widgets directory and attached to the reply with `::preview{file="<absolute path>.html"}` on its own line.
- [ ] Skills/references updated if a template, prop, rule or example changed; improvements in a Hermes profile are ported back into `skills/` and committed.

## Definition of done for a derived chat widget

- [ ] Built only from existing templates; no new template, demo, registry entry or doc change in this repo.
- [ ] Temporary source stays outside this repository; `git status` in this repo is clean.
- [ ] Standalone HTML verified with `~/.hermes/widget-lib/scripts/check-widget.py <absolute path>` (exit 0), followed by at most 1–2 final `vision_analyze` calls on the saved screenshots.
- [ ] Reply attaches the exported HTML with `::preview{file="<absolute path>.html"}` on its own line.

## Publishing notes

`pnpm export` writes `dist/widgets/<slug>.html`. Attach that standalone file to a Hermes reply with `::preview{file="<absolute path>"}` alone on its own line; the directive must use an absolute path.

