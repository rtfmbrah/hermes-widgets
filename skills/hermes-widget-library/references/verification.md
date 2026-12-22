# Widget verification loop

Catch layout and behavior problems cheaply before spending a slow vision call. Verification runs on the Hermes agent host where the browser tooling and screenshots live; it must not depend on the repo build machine or a local VLM there. The build machine is only the library repo build/export target when changing reusable templates.

## One-command check (default)

After every build/export, run on the Hermes host:

```bash
~/.hermes/widget-lib/scripts/check-widget.py /home/hermes/.hermes/widgets/<slug>.html
```

The script launches temporary Chromium instances through Hermes' own browser launcher, so it needs no access to the repo build machine and no separate browser service. It checks `960x900` desktop and `390x844` mobile, clicks safe controls (Download is skipped), captures both screenshots, and writes `desktop.png`, `mobile.png` and `report.json` to `~/.hermes/cache/widget-checks/<slug>/`. Runtime is roughly 12-20 s.

Exit codes: `0` PASS, `1` FAIL, `2` tool/setup error. Read the printed failures; fix them and rerun before calling vision.

- **FAIL:** horizontal page overflow, mobile layout viewport wider than 500 px (missing responsive viewport meta), widget height above `--max-height` (default 600 px), buttons without text/`aria-label`/`title`, external `http(s)` resources, JS `error`/`unhandledrejection`/`console.error`, elements extending outside the viewport.
- **Notes (warnings, not failures):** height above the 380 px compact target, scrollable elements (intentional code views are fine), clipped content, controls clicked.
- **Options:** `--max-height 520` for tall canvases/games, `--out-dir <dir>`, `--no-interact`, `--json`.

The manual probe and interaction steps below remain for extra checks the script does not cover (slider value readback, dark theme tokens, games with pointer input). Do not repeat them on every intermediate patch.

## Cost model

- `vision_analyze`: roughly 35-80 s per screenshot; several serial calls dominate a build.
- `check-widget.py`: ~12-20 s for both viewports and screenshots.
- `browser_exec` targeted follow-ups: a few seconds each; DOM probes and screenshots are cheap relative to vision.
- Build/export and terminal commands: single-digit seconds.

Therefore: one `check-widget.py` run, fix failures, then at most 1-2 final vision calls. Never call vision after every intermediate patch.

## Protocol

1. Build the payload (derived: `node ~/.hermes/widget-lib/scripts/build-derived.mjs <dir> <slug>`; library: `pnpm typecheck && pnpm export <Name>`).
2. Run `~/.hermes/widget-lib/scripts/check-widget.py <absolute path>`; if it exits 1, fix the listed failures and rerun. Do not spend a vision call while the check is FAIL.
3. When the script passes, optionally run one targeted `browser_exec` pass for interactions it skipped: move sliders and read values back against an independent calculation, click controls by accessible name and read state, check intentionally scrollable areas (code view: `whiteSpace === 'pre'`, `pre.scrollWidth > pre.clientWidth`), and check computed colors in light and dark (`Emulation.setEmulatedMedia` with `prefers-color-scheme`).
4. Run 1-2 final `vision_analyze` calls on the saved desktop/mobile screenshots with a focused question (overlap, clipping, legibility, correct copy). If vision finds an issue, fix it, rerun `check-widget.py`, then do one final vision pass.
5. For standalone/game payloads: run `check-widget.py <path> --max-height 520` for the taller canvas, click Start, send real CDP key/pointer events, and inspect HUD/state. Hermes' inline `::preview` frame is `sandbox="allow-scripts"` only, so downloads, file pickers and popups can be blocked there; test those top-level and report the limitation rather than treating it as a widget bug.

## Evidence to keep in the reply

Report only what was actually observed: check PASS/FAIL, checked widths, height and overflow numbers, final vision verdict, and any deliberate exception (e.g. 430 px game height). If something was not verified, say so plainly.
