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
