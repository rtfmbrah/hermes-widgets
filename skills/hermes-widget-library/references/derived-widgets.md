# Derived chat widgets

A **derived widget** is a one-off visual composed from existing templates for a single chat. It is never added to `hermes-widgets` and never needs the repo checkout on the build machine.

## Layout

- Temporary source: `~/.hermes/cache/scratch/derived/<slug>/`
  - `Widget.vue` is the entry file (the build script mounts it directly).
  - Put helper `.vue`/`.ts` files next to it; import them with relative paths.
  - Import library templates with `@/components/...`, `@/lib/...`, `@/composables/...`; `@` resolves to `~/.hermes/widget-lib/src`.
  - Root markup: `<div class="hw-scope hw-widget">`, with `.hw-title` and `.hw-lead`.
- Output HTML: `~/.hermes/widgets/<slug>.html` — the only file from the exercise that belongs in the widgets directory.
- **Never** put derived source under `~/.hermes/widgets/`: that directory is mirrored to other Hermes instances/profiles (e.g. another profile); source files would be copied there too. Keep the library repo completely clean.

## Local template snapshot

`~/.hermes/widget-lib` holds the templates without the showcase:

- `src/components/`, `src/lib/`, `src/composables/`, `src/assets/`
- `package.json`, `pnpm-lock.yaml`, `node_modules/`
- `scripts/build-derived.mjs`

It deliberately has no `src/widgets/` or `src/showcase/`: deriving must use reusable templates, not copy a demo. Refresh the snapshot only when library templates change intentionally; copy from the repo checkout (never from a derived widget) into `~/.hermes/widget-lib`:

```bash
mkdir -p ~/.hermes/widget-lib/scripts
cd <repo checkout>
cp -R src/components src/lib src/composables src/assets package.json pnpm-lock.yaml node_modules ~/.hermes/widget-lib/
cp <this-skill>/scripts/build-derived.mjs <this-skill>/scripts/check-widget.py ~/.hermes/widget-lib/scripts/
```

`build-derived.mjs` defaults to `~/.hermes/widget-lib`; set `HERMES_WIDGET_LIB` to override it.

## Build and verify

```bash
node ~/.hermes/widget-lib/scripts/build-derived.mjs \
  ~/.hermes/cache/scratch/derived/<slug> <slug>
```

The script copies the derived folder to a temporary build root, reads the snapshot's `src/assets/index.css`, replaces the repo's `@source "../widgets"` / `"../showcase"` lines with scans of the local `components` and the derived folder, writes `index.html` + `main.ts` mounting `Widget.vue`, bundles with Vite + `vite-plugin-singlefile`, writes `~/.hermes/widgets/<slug>.html` and removes the temp folder.

Check the exported HTML with the one-command wrapper: `~/.hermes/widget-lib/scripts/check-widget.py ~/.hermes/widgets/<slug>.html` (desktop + mobile, safe control clicks, screenshots and PASS/FAIL report in ~12–20 s; details in `references/verification.md`). Fix any FAIL and rerun before spending at most 1–2 final `vision_analyze` calls. Then attach with `::preview{file="<absolute path>.html"}`. Confirm `git -C <repo checkout> status --short` is empty.

## StepStage + SvgStage explainers

For a step-by-step process explainer, drive a custom SVG from `StepStage`'s scoped slot `{ index, progress }` and compute dot positions / reveals as pure functions of `progress` so paused and scrubbed frames are always correct.

- **Captions belong outside the stage.** `StepStage` renders a step's `caption` as an overlay inside the stage (bottom-left, max 54% width) and again below it on narrow containers; passing captions in `steps` overprints your artwork. Pass `steps.map(({ label }) => ({ label }))` to `StepStage`, keep the full `{ label, caption }` array in the widget, and render the caption yourself (a paragraph above or below the stage, with a `min-h` reserving two lines so the controls do not jump). Listen to `@change` to know the current index outside the slot.
- **Visible copy follows the chat language for a derived one-off.** Repo widgets stay English; a derived explainer may use the chat language for visible copy (title, steps, captions), with English identifiers, class names and file names.
- **Hidden dash-reveal paths still draw a dot.** A stroked SVG path hidden with `pathLength="100"`, `stroke-dasharray="100"`, `stroke-dashoffset="100"` leaves a round line-cap dot at its start under `stroke-linecap: round`. Gate the element with `opacity: 0` until the reveal starts, rather than relying on the dash offset alone.
- **Keep in-SVG labels clear of the stage overlay.** The step label is HTML at top-left (~14 px padding, 13 px text); leave roughly the top 25 viewBox units on the left free of labels and shapes.
- **Deterministic frame capture for verification.** The headless browser throttles rAF, so autoplay stalls or jumps when frames wake and timed screenshots land on random steps. Pause first (click the control only while its `aria-label` is `Pause`; clicking blindly toggles playback back on), then seek by dispatching synthetic `PointerEvent('pointerdown')` and `PointerEvent('pointerup')` on `.sv-timeline` at `x = rect.left + rect.width * (step + p) / count`, after stubbing `setPointerCapture`, `releasePointerCapture` and `hasPointerCapture` to no-ops — `setPointerCapture` throws for an inactive synthetic pointerId and aborts the handler before the seek executes. Read `aria-valuenow` only after a short sleep: Vue updates the DOM asynchronously, so a synchronous read returns the previous step. The production single-file bundle does not expose `__vueParentComponent`, so `seek()` cannot be called from JS.
- **Mobile container query squashes wide SVGs.** At container width ≤ 480 px `StepStage` forces `.sv-stage` to `height: 220px` with `aspect-ratio: auto`, so a wide (e.g. 680:190) SVG letterboxes into a thin strip with blank stage above/below, and the stage's top-left label overlay collides with in-SVG labels. Wrap `StepStage` in a `container-type: inline-size` div and at `@container (max-width: 480px)` override `:deep(.sv-stage) { aspect-ratio: 680 / 190 !important; height: auto !important; }` and hide `:deep(.sv-stage .pointer-events-none)`. The controls row still shows the current step label.

## Atomistic molecular data

For 3D molecules, prefer real coordinates (PDB/RCSB) instead of invented geometry. `MoleculeViewer` accepts `Atom[]` + `Bond[]` directly; PDB parsing, covalent-radius bond inference, PCA alignment and the wide-canvas sizing caveat are in `references/chemistry-viewers.md`.
