#!/usr/bin/env python3
"""Check a self-contained widget HTML on the Hermes host.

Launches temporary Chromium instances through Hermes' own browser launcher,
probes the page at desktop and mobile widths with browser-harness, captures
screenshots, clicks safe controls, and writes a PASS/FAIL report. It runs on
the Hermes host, not on the repo build machine.

Usage:
    check-widget.py /path/to/widget.html
    check-widget.py /path/to/widget.html --max-height 540 --out-dir /tmp/check
    check-widget.py /path/to/widget.html --json
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

HERMES_AGENT = Path(os.environ.get("HERMES_AGENT_DIR", "~/.hermes/hermes-agent")).expanduser()
DEFAULT_MAX_HEIGHT = 600
COMPACT_TARGET_HEIGHT = 380
VIEWPORTS = {
    "desktop": (960, 900, False),
    "mobile": (390, 844, True),
}


def find_hermes_python() -> str | None:
    """Find the venv Python that has browser_harness installed."""
    explicit = os.environ.get("HERMES_BROWSER_PYTHON")
    if explicit and Path(explicit).is_file():
        return explicit
    binary = shutil.which("browser-harness")
    if binary:
        sibling = Path(binary).resolve().parent / "python"
        if sibling.is_file():
            return str(sibling)
    candidates = sorted(
        Path.home().glob(".hermes/installs/*/environments/*/venv/bin/python"),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    return str(candidates[0]) if candidates else None


def harness_script(url: str, out_dir: Path, interact: bool, view: str) -> str:
    width, height, mobile = VIEWPORTS[view]
    template = r'''
import json
import time
from pathlib import Path

OUT = Path(__OUT__)
URL = __URL__
VIEW = __VIEW__
INTERACT = __INTERACT__
WIDTH = __WIDTH__
HEIGHT = __HEIGHT__
MOBILE = __MOBILE__

ERROR_HOOK = r"""
window.__widgetCheckErrors = [];
window.addEventListener('error', function (event) {
  window.__widgetCheckErrors.push('error: ' + (event.message || String(event.error || 'unknown')));
});
window.addEventListener('unhandledrejection', function (event) {
  var reason = event.reason;
  window.__widgetCheckErrors.push('unhandledrejection: ' + (reason && (reason.message || reason) || 'unknown'));
});
(function () {
  var original = console.error;
  console.error = function () {
    try {
      var parts = [];
      for (var i = 0; i < arguments.length; i++) {
        var value = arguments[i];
        parts.push(typeof value === 'string' ? value : (value && value.message) || String(value));
      }
      window.__widgetCheckErrors.push('console.error: ' + parts.join(' '));
    } catch (e) {}
    return original.apply(this, arguments);
  };
})();
"""

PROBE = r"""
(() => {
  const visible = (el) => {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  };
  const describe = (el) => {
    const cls = (typeof el.className === 'string' ? el.className : '').trim().replace(/\s+/g, ' ').slice(0, 90);
    return el.tagName.toLowerCase() + (cls ? '.' + cls.split(' ').join('.') : '');
  };
  const all = Array.from(document.querySelectorAll('*'));
  const root = document.querySelector('.hw-scope') || document.body.firstElementChild || document.body;
  const rootRect = root.getBoundingClientRect();
  const controls = all.filter((el) => visible(el) && (
    el.tagName === 'BUTTON' || el.tagName === 'INPUT' || el.tagName === 'SELECT' ||
    ['button', 'switch', 'tab', 'radio', 'slider'].includes(el.getAttribute('role') || '')
  ));
  const buttons = controls.filter((el) => el.tagName === 'BUTTON' || el.getAttribute('role') === 'button');
  const unnamedButtons = buttons.filter((el) => {
    const text = (el.textContent || '').trim();
    return !text && !el.getAttribute('aria-label') && !el.getAttribute('title');
  }).length;
  const scrollables = all.filter((el) => {
    if (!visible(el)) return false;
    const style = getComputedStyle(el);
    const oy = ['auto', 'scroll'].includes(style.overflowY);
    const ox = ['auto', 'scroll'].includes(style.overflowX);
    return (oy && el.scrollHeight > el.clientHeight + 1) || (ox && el.scrollWidth > el.clientWidth + 1);
  }).slice(0, 6).map((el) => ({
    el: describe(el),
    sw: el.scrollWidth,
    cw: el.clientWidth,
    sh: el.scrollHeight,
    ch: el.clientHeight,
  }));
  const overflowRight = all.filter((el) => {
    if (!visible(el)) return false;
    const rect = el.getBoundingClientRect();
    return rect.right > innerWidth + 1 || rect.left < -1;
  }).slice(0, 6).map((el) => {
    const rect = el.getBoundingClientRect();
    return { el: describe(el), left: Math.round(rect.left), right: Math.round(rect.right) };
  });
  const clipped = all.filter((el) => {
    if (!visible(el) || el.tagName === 'HTML' || el.tagName === 'BODY') return false;
    const style = getComputedStyle(el);
    return (style.overflowX === 'hidden' || style.overflowY === 'hidden') &&
      (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
  }).slice(0, 6).map((el) => ({
    el: describe(el),
    sw: el.scrollWidth,
    cw: el.clientWidth,
    sh: el.scrollHeight,
    ch: el.clientHeight,
  }));
  const external = performance.getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((name) => /^https?:/i.test(name))
    .slice(0, 10);
  return {
    innerWidth: innerWidth,
    innerHeight: innerHeight,
    docScrollW: document.documentElement.scrollWidth,
    bodyScrollW: document.body.scrollWidth,
    docScrollH: document.documentElement.scrollHeight,
    root: {
      el: describe(root),
      w: Math.round(rootRect.width * 10) / 10,
      h: Math.round(rootRect.height * 10) / 10,
    },
    controls: {
      total: controls.length,
      buttons: buttons.length,
      switches: controls.filter((el) => el.getAttribute('role') === 'switch').length,
      inputs: controls.filter((el) => ['INPUT', 'SELECT'].includes(el.tagName)).length,
      segments: controls.filter((el) => ['tab', 'radio'].includes(el.getAttribute('role') || '')).length,
    },
    unnamedButtons: unnamedButtons,
    scrollables: scrollables,
    overflowRight: overflowRight,
    clipped: clipped,
    external: external,
    errors: (window.__widgetCheckErrors || []).slice(),
  };
})()
"""

CLICK = r"""
(() => {
  const skip = /download/i;
  const controls = Array.from(document.querySelectorAll('button, [role="switch"], [role="tab"], [role="radio"]'));
  let clicked = 0;
  const clickedNames = [];
  for (const el of controls) {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) continue;
    if (el.disabled) continue;
    const name = ((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '') + ' ' + (el.textContent || '')).trim().replace(/\s+/g, ' ');
    if (skip.test(name)) continue;
    el.click();
    clicked += 1;
    clickedNames.push(name || el.tagName.toLowerCase());
    if (clicked >= 10) break;
  }
  return { clicked: clicked, names: clickedNames };
})()
"""

AFTER_CLICK = r"""
(() => {
  const visible = (el) => {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
  };
  const scrollables = Array.from(document.querySelectorAll('*')).filter((el) => {
    if (!visible(el)) return false;
    const style = getComputedStyle(el);
    return (['auto', 'scroll'].includes(style.overflowY) && el.scrollHeight > el.clientHeight + 1) ||
      (['auto', 'scroll'].includes(style.overflowX) && el.scrollWidth > el.clientWidth + 1);
  }).slice(0, 6).map((el) => ({
    el: el.tagName.toLowerCase(),
    sw: el.scrollWidth,
    cw: el.clientWidth,
    sh: el.scrollHeight,
    ch: el.clientHeight,
  }));
  return {
    errors: (window.__widgetCheckErrors || []).slice(),
    scrollables: scrollables,
  };
})()
"""

new_tab('about:blank')
cdp('Emulation.setDeviceMetricsOverride', width=WIDTH, height=HEIGHT, deviceScaleFactor=1, mobile=MOBILE)
cdp('Page.addScriptToEvaluateOnNewDocument', source=ERROR_HOOK)
goto_url(URL)
wait_for_load()
cdp('Page.bringToFront')
time.sleep(3.0)

probe = js(PROBE)
capture_screenshot(str(OUT / (VIEW + '.png')))
initial_errors = list(probe.get('errors') or [])
clicked = {'clicked': 0, 'names': []}
if INTERACT:
    clicked = js(CLICK)
    time.sleep(0.35)
    after = js(AFTER_CLICK)
    probe['errors'] = list(dict.fromkeys(initial_errors + (after.get('errors') or [])))
    probe['scrollables_after_clicks'] = after.get('scrollables', [])
probe['clicked'] = clicked
probe['view'] = VIEW
(OUT / (VIEW + '.json')).write_text(json.dumps(probe, indent=2))
'''
    return (
        template.replace("__OUT__", json.dumps(str(out_dir)))
        .replace("__URL__", json.dumps(url))
        .replace("__VIEW__", json.dumps(view))
        .replace("__INTERACT__", "True" if interact else "False")
        .replace("__WIDTH__", str(width))
        .replace("__HEIGHT__", str(height))
        .replace("__MOBILE__", "True" if mobile else "False")
    )


def run_child(url: str, out_dir: Path, interact: bool, view: str, timeout: int) -> int:
    if str(HERMES_AGENT) not in sys.path:
        sys.path.insert(0, str(HERMES_AGENT))
    from browser.launcher import launch_chromium, stop_browser

    key = f"widget-check-{os.getpid()}-{view}"
    browser, error = launch_chromium(key, ephemeral=True, timeout=60)
    if browser is None:
        print(f"check-widget: could not launch Chromium: {error}", file=sys.stderr)
        return 2
    try:
        env = os.environ.copy()
        cdp_url = browser.cdp_url
        env["BU_CDP_URL" if cdp_url.startswith(("http://", "https://")) else "BU_CDP_WS"] = cdp_url
        env["BU_NAME"] = key
        env.pop("BU_AUTOSPAWN", None)
        proc = subprocess.run(
            [sys.executable, "-m", "browser_harness.run"],
            input=harness_script(url, out_dir, interact, view),
            text=True,
            capture_output=True,
            env=env,
            timeout=timeout,
        )
        if proc.stderr.strip():
            print(proc.stderr.strip()[-2000:], file=sys.stderr)
        if proc.returncode != 0:
            print(proc.stdout.strip()[-2000:], file=sys.stderr)
            return 2
        return 0
    except subprocess.TimeoutExpired:
        print(f"check-widget: {view} browser probe timed out after {timeout}s", file=sys.stderr)
        return 2
    finally:
        stop_browser(key)


def summarize_view(name: str, data: dict[str, Any], max_height: float) -> tuple[list[str], list[str]]:
    failures: list[str] = []
    warnings: list[str] = []
    width = data.get("innerWidth", 0)
    if name == "mobile" and width > 500:
        failures.append(f"{name}: layout viewport is {width}px wide; add a responsive viewport meta tag")
    scroll_w = max(data.get("docScrollW", 0), data.get("bodyScrollW", 0))
    if scroll_w > width + 1:
        failures.append(f"{name}: horizontal overflow ({scroll_w}px page vs {width}px viewport)")
    height = data.get("root", {}).get("h", 0)
    if height > max_height + 1:
        failures.append(f"{name}: widget height {height}px exceeds {max_height:g}px budget")
    elif height > COMPACT_TARGET_HEIGHT + 1:
        warnings.append(f"{name}: height {height}px is above the {COMPACT_TARGET_HEIGHT}px compact target")
    if data.get("unnamedButtons"):
        failures.append(f"{name}: {data['unnamedButtons']} button(s) without visible text, aria-label or title")
    if data.get("external"):
        failures.append(f"{name}: external HTTP resources: {', '.join(data['external'][:3])}")
    if data.get("errors"):
        failures.extend(f"{name}: JS {error}" for error in data["errors"][:6])
    if data.get("overflowRight"):
        failures.append(f"{name}: elements extend outside viewport: {', '.join(item['el'] for item in data['overflowRight'][:3])}")
    if data.get("clicked", {}).get("clicked", 0):
        warnings.append(f"{name}: clicked {data['clicked']['clicked']} control(s)")
    scrollables = data.get("scrollables") or data.get("scrollables_after_clicks") or []
    if scrollables:
        warnings.append(
            f"{name}: scrollable element(s): "
            + ", ".join(f"{item['el']} ({item['sw']}x{item['sh']})" for item in scrollables[:3])
        )
    if data.get("clipped"):
        warnings.append(
            f"{name}: clipped content in: "
            + ", ".join(item["el"] for item in data["clipped"][:3])
        )
    return failures, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Check a Hermes widget HTML on the Hermes host")
    parser.add_argument("html", nargs="?", help="Path to the widget HTML file")
    parser.add_argument("--max-height", type=float, default=DEFAULT_MAX_HEIGHT, help="Hard height budget in px (default: 600)")
    parser.add_argument("--out-dir", help="Directory for screenshots and report.json")
    parser.add_argument("--json", action="store_true", help="Print the full report as JSON")
    parser.add_argument("--no-interact", action="store_true", help="Do not click controls")
    parser.add_argument("--timeout", type=int, default=60, help="Per-view browser probe timeout in seconds")
    parser.add_argument("--_child", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--url", help=argparse.SUPPRESS)
    parser.add_argument("--view", choices=sorted(VIEWPORTS), help=argparse.SUPPRESS)
    parser.add_argument("--interact", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()

    if args._child:
        return run_child(args.url, Path(args.out_dir), args.interact, args.view, args.timeout)

    if not args.html:
        parser.error("html path is required")
    html = Path(args.html).expanduser().resolve()
    if not html.is_file():
        print(f"check-widget: HTML file not found: {html}", file=sys.stderr)
        return 2

    out_dir = Path(args.out_dir).expanduser().resolve() if args.out_dir else (
        Path.home() / ".hermes" / "cache" / "widget-checks" / html.stem
    )
    out_dir.mkdir(parents=True, exist_ok=True)
    url = html.as_uri()

    hermes_python = find_hermes_python()
    if not hermes_python:
        print("check-widget: could not find Hermes' browser Python environment", file=sys.stderr)
        return 2

    interact = not args.no_interact
    started = time.time()
    for view in VIEWPORTS:
        child = subprocess.run(
            [
                hermes_python,
                str(Path(__file__).resolve()),
                "--_child",
                "--out-dir",
                str(out_dir),
                "--url",
                url,
                "--view",
                view,
                "--timeout",
                str(args.timeout),
            ]
            + (["--interact"] if interact else []),
            text=True,
            capture_output=True,
            timeout=args.timeout + 30,
        )
        if child.returncode != 0:
            print(child.stderr.strip() or child.stdout.strip() or f"check-widget: {view} probe failed", file=sys.stderr)
            return 2

    raw: dict[str, Any] = {}
    for view in VIEWPORTS:
        view_file = out_dir / f"{view}.json"
        if not view_file.is_file():
            print(f"check-widget: {view} probe produced no report", file=sys.stderr)
            return 2
        raw[view] = json.loads(view_file.read_text())

    failures: list[str] = []
    warnings: list[str] = []
    for view in VIEWPORTS:
        f, w = summarize_view(view, raw[view], args.max_height)
        failures.extend(f)
        warnings.extend(w)
    for view in VIEWPORTS:
        if not (out_dir / f"{view}.png").is_file():
            failures.append(f"{view}: screenshot missing")

    report = {
        "file": str(html),
        "result": "PASS" if not failures else "FAIL",
        "checkedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        "durationSeconds": round(time.time() - started, 1),
        "maxHeight": args.max_height,
        "failures": failures,
        "warnings": warnings,
        "screenshots": {
            "desktop": str(out_dir / "desktop.png"),
            "mobile": str(out_dir / "mobile.png"),
        },
        "metrics": raw,
    }
    (out_dir / "report.json").write_text(json.dumps(report, indent=2))

    if args.json:
        print(json.dumps(report, indent=2))
    else:
        d, m = raw["desktop"], raw["mobile"]
        print(f"{report['result']}  {html.name}  ({report['durationSeconds']}s)")
        for name, data in (("desktop", d), ("mobile", m)):
            print(
                f"  {name}: {data['innerWidth']}x{data['innerHeight']}  "
                f"widget {data['root']['w']}x{data['root']['h']}px  "
                f"pageWidth {max(data['docScrollW'], data['bodyScrollW'])}px  "
                f"controls {data['controls']['total']}"
            )
        if failures:
            print("  failures:")
            for item in failures:
                print(f"    - {item}")
        if warnings:
            print("  notes:")
            for item in warnings:
                print(f"    - {item}")
        print(f"  screenshots: {out_dir / 'desktop.png'}  |  {out_dir / 'mobile.png'}")
        print(f"  report: {out_dir / 'report.json'}")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
