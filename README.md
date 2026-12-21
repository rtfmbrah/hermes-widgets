# Hermes Widget-Werkstatt

Komponenten-Bibliothek für die Inline-Widgets, die Hermes im Chat zeigt (Ports & Adapters, Diagramme, Rechner). Vue 3 + Vite + Tailwind v4 + shadcn-vue.

## Befehle

```bash
pnpm dev                 # Showcase auf http://localhost:5173 (HMR)
pnpm export              # alle Widgets als Single-File-HTML nach dist/widgets/
pnpm export HexPortsDiagram   # einzelnes Widget
pnpm typecheck           # vue-tsc
```

URL-Parameter des Showcase: `?theme=dark&width=360&widget=modular-deployment`.

## Aufbau

- `src/widgets/*.vue` – ein Widget pro Datei, wird in `src/widgets/registry.ts` für den Showcase registriert.
- `src/showcase/` – Werkstatt-Shell (Sidebar, Theme-/Breiten-Umschalter, Frame-Mock). Nur für Entwicklung.
- `src/components/ui/` – shadcn-vue Komponenten (`pnpm dlx shadcn-vue@latest add <name>`).
- `src/assets/index.css` – Theme-Bridge und Basis-Styles für Showcase und Export.
- `scripts/export-widget.mjs` – baut ein Widget per `vite-plugin-singlefile` zu einer eigenständigen HTML-Datei.

## Bausteine (Templates)

Neue Widgets setzen auf diesen Bausteinen auf statt Grafik/3D/Mathe je Widget neu zu bauen:

- `src/components/chart/LinePlot.vue` – SVG-Liniengraph. Props: `series` (`{ name, color, points, area?, dashed?, width? }`), `xDomain`, `yDomain`, `includeZero`, `height`, `xTicks`, `yTicks`, `formatX`, `formatY`, `formatHoverX`, `formatHoverY`, `showLegend`, `hover`, `areaBase`. Runde Tick-Schritte, Hover-Tooltip, ResizeObserver + `resize`-Listener.
- `src/components/three/ThreeScene.vue` – three.js-Host. Props: `height`, `cameraPosition`, `fov`, `controls: 'orbit' | 'none'`, `lights`, `autoRotate`, `background`. Event `ready(api)` liefert `{ scene, camera, renderer, controls, onFrame(cb), invalidate(), setAutoRotate(on), dispose() }`. Szene und Controls gehören ins Widget: `controls="none"` für eigene Steuerung (Slider, Pointer), `'orbit'` für Drag/Zoom-Viewer. Beliebig erweiterbar auf Spiele, Modell-Viewer, Daten-Visualisierung.
- `src/lib/math/expression.ts` – `compileExpression(text)` parst Mathe-Text und LaTeX (`\frac{}{}`, `\sqrt{}`, `\sin`, `^`, `\cdot`, `\left(…)` …) zu `{ ok, evaluate(x), error }`.
- `src/lib/format.ts` – `formatNumber`, `formatEuro`, `formatCompact` (de-DE).
- `src/components/svg/SvgStage.vue` – responsive SVG-Fläche für Diagramme und Skizzen. Props `viewBox`, `label`; Formen per Slot. Klassen `sg-box`, `sg-line`, `sg-acc`, `sg-acc-fill`, `sg-mut`, `sg-mut-fill`, `sg-panel`, `sg-dashed`, `sg-dotted`, `sg-text`, `sg-text-mut`, `sg-text-xs`, `sg-mono`.
- Schalter für feste Einbettung: `FunctionPlot` (`curves: [{ expr, color?, name? }]`, `xMin`, `xMax`, `editable`, `showHeader`, `height`) und `ThreePlayground` (`showControls`, `showHeader`, `initialShape`, `initialSpeed`, `initialWireframe`, `showHint`, `height`). Beispiel: `EmbedDemos.vue`.
- `compileExpression` kann zusätzlich `si(x)` / `\mathrm{Si}(x)` und Integrale mit variabler Grenze wie `\int_{0}^{x} \frac{\sin(t)}{t}\,dt`.
- `ThreeScene` gibt über `ready(api)` `scene`, `camera` und `renderer` frei: eigene Lichter, Meshes und Texturen (z. B. `THREE.CanvasTexture` prozedural gezeichnet oder eingebettete Data-URIs) gehören ins Widget; das Template liefert nur Bühne, Licht und Kamerasteuerung.

Beispiel-Widgets, die die Bausteine benutzen: `FunctionPlot.vue`, `CompoundInterest.vue`, `ThreePlayground.vue`, `SvgSketch.vue`, `EmbedDemos.vue`.

## Regeln für Widgets

- Root-Element ist `<div class="hw-scope @container p-4 pb-3">`.
- Farben nur über die semantischen Tokens (`text-foreground`, `text-muted-foreground`, `text-primary`, `border-border`, `bg-card`). Sie laufen über die `--h-*`-Aliase in `.hw-scope`, die die vom Hermes-Frame injizierten Variablen (`--foreground`, `--muted-foreground`, `--accent`, `--border`, `--card`) lesen. Diese Namen niemals selbst in `:root` definieren.
- Responsiv über Container-Queries (`@min-[620px]:...`), nicht über Viewport-Breakpoints: Im Showcase ist der Frame ein Container in einem breiten Fenster.
- Animationen nur über `opacity`/`transform` (keine Height-Animationen, der Frame dockt an die Inhaltshöhe). Kein `mode="out-in"`-Transition für Text: keyed Span mit CSS-Animation (`class="swap"`) ist robust gegen rAF-Pausen. `prefers-reduced-motion` ist global abgedeckt.
- Keine externen Ressourcen (Fonts, CDNs, Bilder). Systemschrift, alles inline.
- Zielgröße: 250–450 px hoch bei 960 px Breite, mobil unter 700 px, kein horizontales Overflow.

## Veröffentlichen in den Chat

```bash
pnpm export                                              # auf peecee
scp peecee:/home/mm/projects/hermes-widgets/dist/widgets/<slug>.html ~/.hermes/widgets/   # vom Hermes-LXC aus
```

Danach im Chat `::preview{file="/home/hermes/.hermes/widgets/<slug>.html"}`.

## Dev-Server

Läuft auf peecee an `0.0.0.0:5173`. Neustart von peecee oder Abbruch:

```bash
cd ~/projects/hermes-widgets
setsid nohup pnpm dev > /tmp/hermes-widgets-dev.log 2>&1 < /dev/null &
```
