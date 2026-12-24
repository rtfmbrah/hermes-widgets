# Derived chat widgets

A **derived widget** is a one-off visual composed from existing templates for a single chat. It is never added to `hermes-widgets` and never needs the repo checkout on Mirza's PC.

## Layout

- Temporary source: `~/.hermes/cache/scratch/derived/<slug>/`
  - `Widget.vue` is the entry file (the build script mounts it directly).
  - Put helper `.vue`/`.ts` files next to it; import them with relative paths.
  - Import library templates with `@/components/...`, `@/lib/...`, `@/composables/...`; `@` resolves to `~/.hermes/widget-lib/src`.
  - Root markup: `<div class="hw-scope hw-widget">`, with `.hw-title` and `.hw-lead`.
- Output HTML: `~/.hermes/widgets/<slug>.html` — the only file from the exercise that belongs in the widgets directory.
- **Never** put derived source under `~/.hermes/widgets/`: that directory is mirrored to other Hermes instances/profiles (e.g. Dounia's); source files would be copied there too. Keep the library repo completely clean.

## Local template snapshot

`~/.hermes/widget-lib` holds the templates without the showcase:

- `src/components/`, `src/lib/`, `src/composables/`, `src/assets/`
- `package.json`, `pnpm-lock.yaml`, `node_modules/`
- `scripts/build-derived.mjs`

It deliberately has no `src/widgets/` or `src/showcase/`: deriving must use reusable templates, not copy a demo. Refresh the snapshot only when library templates change intentionally; do it read-only from the repo (never from the derived widget):

```bash
mkdir -p ~/.hermes/widget-lib/scripts
ssh peecee 'tar -C /home/mm/projects/hermes-widgets -cf - src/components src/lib src/composables src/assets package.json pnpm-lock.yaml node_modules' \
  | tar -C ~/.hermes/widget-lib -xf -
cp <this-skill>/scripts/{build-derived.mjs,check-widget.py,make-widget.py,make-montage.py} ~/.hermes/widget-lib/scripts/
```

`build-derived.mjs` defaults to `~/.hermes/widget-lib`; set `HERMES_WIDGET_LIB` to override it.

## Build and verify

```bash
node ~/.hermes/widget-lib/scripts/build-derived.mjs \
  ~/.hermes/cache/scratch/derived/<slug> <slug>
```

The script copies the derived folder to a temporary build root, reads the snapshot's `src/assets/index.css`, replaces the repo's `@source "../widgets"` / `"../showcase"` lines with scans of the local `components` and the derived folder, writes `index.html` + `main.ts` mounting `Widget.vue`, bundles with Vite + `vite-plugin-singlefile`, writes `~/.hermes/widgets/<slug>.html` and removes the temp folder.

Build and verify in one command: `python3 ~/.hermes/widget-lib/scripts/make-widget.py ~/.hermes/cache/scratch/derived/<slug> <slug>` (append `--scene` for 3D scene widgets — ThreeScene's large default scene uses the 800 px desktop / 680 px mobile budgets). It runs `build-derived.mjs`, then `check-widget.py --source <dir>` with static lint and the height budgets (otherwise desktop 450 px, mobile 600 px; compact target 380 px), reuses cached PASS results for unchanged HTML, and on PASS writes `~/.hermes/cache/widget-checks/<slug>/montage.png` (desktop + mobile side by side) for the single vision pass. `<style scoped>` must be a top-level SFC block after `</template>`; inside `<template>` the Vue compiler rejects it. Details and options: `references/verification.md`. Starter: `templates/derived/Widget.vue`; quick template/import picks: `references/recipes.md`. Fix any FAIL and rerun before spending at most 1–2 final `vision_analyze` calls. Then attach with `::preview{file="<absolute path>.html"}`. Confirm `ssh peecee 'git -C /home/mm/projects/hermes-widgets status --short'` is empty.

## StepStage + SvgStage explainers

For a step-by-step process explainer, drive a custom SVG from `StepStage`'s scoped slot `{ index, progress }` and compute dot positions / reveals as pure functions of `progress` so paused and scrubbed frames are always correct.

- **Captions belong outside the stage.** `StepStage` renders a step's `caption` as an overlay inside the stage (bottom-left, max 54% width) and again below it on narrow containers; passing captions in `steps` overprints your artwork. Pass `steps.map(({ label }) => ({ label }))` to `StepStage`, keep the full `{ label, caption }` array in the widget, and render the caption yourself (a paragraph above or below the stage, with a `min-h` reserving two lines so the controls do not jump). Listen to `@change` to know the current index outside the slot.
- **Visible copy follows the chat language for a derived one-off.** Repo widgets stay English; a derived explainer for Mirza uses German visible copy (title, steps, captions), with English identifiers, class names and file names.
- **Hidden dash-reveal paths still draw a dot.** A stroked SVG path hidden with `pathLength="100"`, `stroke-dasharray="100"`, `stroke-dashoffset="100"` leaves a round line-cap dot at its start under `stroke-linecap: round`. Gate the element with `opacity: 0` until the reveal starts, rather than relying on the dash offset alone.
- **Keep in-SVG labels clear of the stage overlay.** The step label is HTML at top-left (~14 px padding, 13 px text); leave roughly the top 25 viewBox units on the left free of labels and shapes.
- **Deterministic frame capture for verification.** The headless browser throttles rAF, so autoplay stalls or jumps when frames wake and timed screenshots land on random steps. Pause first (click the control only while its `aria-label` is `Pause`; clicking blindly toggles playback back on), then seek by dispatching synthetic `PointerEvent('pointerdown')` and `PointerEvent('pointerup')` on `.sv-timeline` at `x = rect.left + rect.width * (step + p) / count`, after stubbing `setPointerCapture`, `releasePointerCapture` and `hasPointerCapture` to no-ops — `setPointerCapture` throws for an inactive synthetic pointerId and aborts the handler before the seek executes. Read `aria-valuenow` only after a short sleep: Vue updates the DOM asynchronously, so a synchronous read returns the previous step. The production single-file bundle does not expose `__vueParentComponent`, so `seek()` cannot be called from JS.
- **Mobile container query squashes wide SVGs.** At container width ≤ 480 px `StepStage` forces `.sv-stage` to `height: 220px` with `aspect-ratio: auto`, so a wide (e.g. 680:190) SVG letterboxes into a thin strip with blank stage above/below, and the stage's top-left label overlay collides with in-SVG labels. Wrap `StepStage` in a `container-type: inline-size` div and at `@container (max-width: 480px)` override `:deep(.sv-stage) { aspect-ratio: 680 / 190 !important; height: auto !important; }` and hide `:deep(.sv-stage .pointer-events-none)`. The controls row still shows the current step label.

## Derived widget CSS pitfalls

- **SFC block order:** `<style scoped>` belongs as a top-level block after `</template>`. Putting `<style>` inside `<template>` fails the build with a Vue side-effect-tag compiler error.
- **Container-query two-up layout:** wrap the diagram and set `container-type: inline-size` on the wrapper; switch the grid from `flex-direction: column` to `row` inside `@container (min-width: 560px)`. This adapts to the chat column without viewport breakpoints.
- **Mobile height:** when a two-card layout exceeds the 600 px mobile budget, replace per-card mini-boxes with one-line `Label · note` rows, keep inner grids at two columns when labels fit, and pin footnotes to the bottom (`margin-top: auto`) on stretched cards so the desktop layout has no dead space.
- **Titles:** add `text-balance` to `.hw-title` and keep it short so the last word does not orphan at 390 px.

## Compact process-flow diagram

For a linear process or pipeline (numbered steps, function names, decisions), a vertical flow of flat bordered rows beats a wide fixed-viewBox SVG — SVG text scales below legibility at 390 px.

- Structure: `<ol>` of numbered nodes, each `flex gap-2 rounded-lg border border-border px-2.5 py-1`; accent-colored mono index (`text-primary tabular-nums`), title left and code identifiers right in `font-mono text-[10.5px] text-muted-foreground` (wraps), one short muted note line; between nodes a centered 8×9 px SVG down-chevron in `text-border`; close with a `border-l-2 border-primary` key-principle line.
- Keep every note to one short clause: bordered nodes with long notes push height to ~710 px at 390 px (FAIL). Short one-line notes bring 7 nodes to ~428 px desktop / ~553 px mobile, within the 600 px check budget.
- Visible copy German for Mirza, identifiers/class names English. In the chat reply put the `::preview` line first, then the numbered steps with code blocks.

## Atomistic molecular data

For 3D molecules, prefer real coordinates (PDB/RCSB) instead of invented geometry. `MoleculeViewer` accepts `Atom[]` + `Bond[]` directly; PDB parsing, covalent-radius bond inference, PCA alignment and the wide-canvas sizing caveat are in `references/chemistry-viewers.md`.
