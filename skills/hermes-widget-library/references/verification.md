# Widget verification loop

Catch layout and behavior problems cheaply before spending a slow vision call. Run verification on the agent host. A separate library checkout or build host is needed only to build and export reusable templates.

## One-command check (default)

After every build/export, run on the agent host:

```bash
python3 ~/.hermes/widget-lib/scripts/make-widget.py <source-dir> <slug>   # derived: build + lint + check + montage
~/.hermes/widget-lib/scripts/check-widget.py ~/.hermes/widgets/<slug>.html [<second.html> ...]
```

The script launches temporary Chromium instances through Hermes' own browser launcher (one browser per viewport, both viewports in parallel, reused across all HTML files of a batch), so it needs no separate browser service. It checks `960x900` desktop and `390x844` mobile, clicks safe controls (Download is skipped), captures both screenshots, and writes `desktop.png`, `mobile.png` and `report.json` to `~/.hermes/cache/widget-checks/<slug>/`. Runtime is ~10 s for one widget, ~12-13 s for several in one call, and cached PASS results (same HTML bytes, check settings and budgets) return in under 0.2 s.

Exit codes: `0` PASS, `1` FAIL, `2` tool/setup error. Read the printed failures; fix them and rerun before calling vision.

- **Static lint before Chromium:** external Google Fonts, `<script src="http(s)://…">` or `<link href="http(s)://…">` and external `@import` in the built HTML; with `--source <dir>` also `bg-white`/`bg-black`/`text-white`/`text-black`, literal white/black CSS backgrounds (FAIL), plus gradients and `position: fixed` (notes).
- **FAIL:** horizontal page overflow, mobile layout viewport wider than 500 px (missing responsive viewport meta), widget height above the view budget (desktop 450 px, mobile 600 px), buttons without text/`aria-label`/`title`, external `http(s)` resources (except the map opt-in below), JS `error`/`unhandledrejection`/`console.error`, elements extending outside the viewport.
- **Notes (warnings, not failures):** height above the 380 px compact target, scrollable elements (intentional code views are fine), clipped content, controls clicked, source-level gradient/fixed-position hints.
- **Options:** `--max-height 520` overrides both view budgets (tall canvases/games), `--desktop-max-height`, `--mobile-max-height`, `--source <derived dir>`, `--out-dir <dir>` (single file), `--allow-network`, `--no-interact`, `--no-cache`, `--no-lint`, `--json`. In `make-widget.py`, `--scene` passes the taller 800/680 px budgets for 3D scene widgets.

### Live map verification

```bash
check-widget.py /path/to/map-demo.html --desktop-max-height 890 --mobile-max-height 840 --allow-network --no-cache
check-widget.py /path/to/map-demo.html --desktop-max-height 890 --mobile-max-height 840 --no-cache  # expected FAIL for runtime requests
```

`--allow-network` records runtime HTTP(S) requests to exactly `server.arcgisonline.com`, `photon.komoot.io`, `nominatim.openstreetmap.org`, `routing.openstreetmap.de`, and `api.transitous.org` as notes. Only Esri is allowed before interaction; other hosts still fail. The checker clicks existing controls but does not type search queries; use Chromium/CDP to verify live search. Start CDP network capture before navigation and flush the event queue before comparing initial and interaction-only requests. If Photon is unavailable, exercise raw search live and use a labeled local POI fixture to test route selection separately. Bump `CHECK_VERSION` when the allowlist changes to invalidate cached passes. Static external scripts, stylesheets, Google Fonts and CSS `@import` never become allowed. The checker validates layout and network scope, not provider uptime. Use the raised budgets for the map-first layout. On initial load `MapDemo` fits 11 bundled Cologne restaurant pins with no selected marker; only Esri base tiles should be requested. Derivations without `places` should start empty. The demo is 868 px desktop and 823 px mobile; confirm page width matches the viewport, including with suggestions open. In Chromium, submit `Krankenhaus` and `Restaurant` via **Search all places** or Enter with no highlight; verify multiple POIs and at most 20 pins. Submit `Burger King` as raw text and with a highlighted suggestion, if Photon is available. Check that returned pins fit above the card. User pan/zoom should start one debounced Nominatim request (at least 1.1 seconds between network starts; a cache hit sends none), without a fit loop. No Nominatim requests should occur while typing. Click one to focus at zoom 16 and confirm X restores the multi-result extent. A single-address search should focus one pin with X back to Explore. Check that the full-width card stays the same DOM node and the same search input survives browse state changes. Record the height transition and opacity cross-fade with `transitionrun`/`transitionend`; verify no scrolling, settled clipping or transitions with reduced motion. Confirm the Navigation icon on the Route button, then open Route and confirm prefill alone does not call routing. Select a star... [truncated]

The manual probe and interaction steps below remain for extra checks the script does not cover (slider value readback, dark theme tokens, games with pointer input). Do not repeat them on every intermediate patch.

**Screenshot theme:** check screenshots are captured standalone without the chat frame's injected theme vars, so they show the library's light default even when the chat preview is dark. Judge layout, legibility, overlap and clipping on screenshots; do not treat light-vs-dark as a bug — verify real theme colors with computed styles and `prefers-color-scheme`, and keep colors on semantic tokens.

## Cost model

- `check-widget.py`: ~10 s for one widget (parallel viewports); a multi-file batch shares one Chromium per viewport (~12-13 s total for several); cached PASS ~0.1 s.
- `make-widget.py`: build (~1.7 s, ~3 s with three.js) + check; on PASS also composes a desktop/mobile `montage.png` with labels, cropped to each widget box from `report.json` (`metrics.<view>.root.h`), so the image is ~0.8 MP instead of the full 900 px viewport (Pillow interpreter is auto-discovered; if unavailable the montage is skipped, check still runs).
- `vision_analyze`: 35-80 s for a large screenshot with a broad question; on the cropped montage with a short-verdict question ("nur Mängel, max. 3 Sätze, sonst ok") it drops to ~11 s. Prefer one call on the montage (desktop + mobile side by side) instead of serial per-screenshot calls.
- `browser_exec` targeted follow-ups: a few seconds each; DOM probes and screenshots are cheap relative to vision.
- Build/export and terminal commands: single-digit seconds.

Therefore: one `check-widget.py` run, fix failures, then at most 1-2 final vision calls. Never call vision after every intermediate patch.

## Protocol

1. Build the payload (derived: `python3 ~/.hermes/widget-lib/scripts/make-widget.py <dir> <slug>`, or `node ~/.hermes/widget-lib/scripts/build-derived.mjs <dir> <slug>`; library: `pnpm typecheck && pnpm export <Name>`).
2. `make-widget.py` already runs `check-widget.py --source <dir>` and stops on FAIL; for raw HTML run `~/.hermes/widget-lib/scripts/check-widget.py <absolute path> [<more.html> ...]`. If it exits 1, fix the listed failures and rerun. Do not spend a vision call while the check is FAIL. Rebuilding unchanged HTML is cached; do not use `--no-cache` routinely.
3. When the script passes, optionally run one targeted `browser_exec` pass for interactions it skipped: move sliders and read values back against an independent calculation, click controls by accessible name and read state, check intentionally scrollable areas (code view: `whiteSpace === 'pre'`, `pre.scrollWidth > pre.clientWidth`), and check computed colors in light and dark (`Emulation.setEmulatedMedia` with `prefers-color-scheme`).
4. Run 1-2 final `vision_analyze` calls on the saved desktop/mobile screenshots or the PASS `montage.png` with a focused, short-answer question: ask only for concrete defects (clipping, overlap, legibility, missing scene content), max 3 sentences, "sonst ok" — no picture description, otherwise the answer balloons and the call takes 35-80 s instead of ~11 s. If vision finds an issue, batch all fixes before rebuilding and rerunning `check-widget.py`, then do one final vision pass only if the change touched visible layout.
5. For standalone/game payloads: run `check-widget.py <path> --max-height 520` for the taller canvas, click Start, send real CDP key/pointer events, and inspect HUD/state. Hermes' inline `::preview` frame is `sandbox="allow-scripts"` only, so downloads, file pickers and popups can be blocked there; test those top-level and report the limitation rather than treating it as a widget bug.

## Evidence to keep in the reply

Report only what was actually observed: check PASS/FAIL, checked widths, height and overflow numbers, final vision verdict, and any deliberate exception (e.g. 430 px game height). If something was not verified, say so plainly.