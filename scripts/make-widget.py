#!/usr/bin/env python3
"""Build and verify a derived chat widget in one command.

Usage:
    make-widget.py <source-dir> <slug>

Builds ~/.hermes/widgets/<slug>.html from <source-dir>/Widget.vue via
build-derived.mjs, runs check-widget.py with source lint and the default
compact height budgets, and on PASS composes the two screenshots into
~/.hermes/cache/widget-checks/<slug>/montage.png for a single vision pass.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
WIDGETS = Path.home() / ".hermes" / "widgets"
CHECKS = Path.home() / ".hermes" / "cache" / "widget-checks"


def montage_python() -> str | None:
    """Find an interpreter that can actually import Pillow (Hermes venvs vary)."""
    seen: set[str] = set()
    candidates = [sys.executable, "/usr/bin/python3"]
    candidates += [
        str(p)
        for p in sorted(Path.home().glob(".hermes/installs/*/environments/*/venv/bin/python"))
    ]
    for candidate in candidates:
        if candidate in seen or not os.access(candidate, os.X_OK):
            continue
        seen.add(candidate)
        probe = subprocess.run(
            [candidate, "-c", "from PIL import Image, ImageDraw"],
            text=True,
            capture_output=True,
            timeout=15,
        )
        if probe.returncode == 0:
            return candidate
    return None


def make_montage(out_dir: Path) -> Path | None:
    desktop, mobile = out_dir / "desktop.png", out_dir / "mobile.png"
    if not (desktop.is_file() and mobile.is_file()):
        return None
    python = montage_python()
    if not python:
        print("make-widget: no Pillow-capable Python for montage; skipping", file=sys.stderr)
        return None
    proc = subprocess.run(
        [python, "-I", str(SCRIPTS / "make-montage.py"), str(out_dir)],
        text=True,
        capture_output=True,
    )
    if proc.returncode != 0:
        print((proc.stderr or "").strip()[-300:], file=sys.stderr)
        return None
    target = Path(proc.stdout.strip().splitlines()[-1])
    return target if target.is_file() else None


def main() -> int:
    parser = argparse.ArgumentParser(description="Build and check a derived chat widget")
    parser.add_argument("source", help="Directory containing Widget.vue")
    parser.add_argument("slug", help="Output slug (kebab-case)")
    parser.add_argument("--no-review", action="store_true", help="Skip the screenshot montage")
    parser.add_argument("--scene", action="store_true", help="Use the taller scene-widget budgets (800 desktop / 680 mobile)")
    args = parser.parse_args()

    source = Path(args.source).expanduser().resolve()
    if not (source / "Widget.vue").is_file():
        print(f"make-widget: missing {source / 'Widget.vue'}", file=sys.stderr)
        return 2
    out_html = WIDGETS / f"{args.slug}.html"

    build = subprocess.run(
        ["node", str(SCRIPTS / "build-derived.mjs"), str(source), args.slug, str(out_html)],
        text=True,
        capture_output=True,
    )
    if build.returncode != 0:
        print("make-widget: build failed", file=sys.stderr)
        print((build.stderr or build.stdout).strip()[-2000:], file=sys.stderr)
        return 2

    check_cmd = [sys.executable, str(SCRIPTS / "check-widget.py"), str(out_html), "--source", str(source)]
    if args.scene:
        check_cmd += ["--desktop-max-height", "800", "--mobile-max-height", "680"]
    check = subprocess.run(
        check_cmd,
        text=True,
        capture_output=True,
    )
    sys.stdout.write(check.stdout)
    if check.stderr.strip():
        sys.stderr.write(check.stderr[-2000:])
    if check.returncode != 0:
        print("make-widget: check failed; fix and rerun", file=sys.stderr)
        return 1

    if not args.no_review:
        montage = make_montage(CHECKS / args.slug)
        if montage:
            print(f"montage: {montage}")
    print(f"html: {out_html}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
