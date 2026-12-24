#!/usr/bin/env python3
"""Check self-contained widget HTML files on the Hermes host.

Launches temporary Chromium instances through Hermes' own browser launcher,
probes every page at desktop and mobile widths with browser-harness, captures
screenshots, clicks safe controls, and writes a PASS/FAIL report per file.
One Chromium per viewport is reused across all files in a batch, unchanged
passing files are served from a content-hash cache, and a fast static lint
runs before any browser starts. It runs on the Hermes host, not on the repo
build machine.

Usage:
    check-widget.py /path/to/widget.html
    check-widget.py /path/to/a.html /path/to/b.html
    check-widget.py /path/to/widget.html --source /scratch/derived/slug
    check-widget.py /path/to/widget.html --max-height 540 --out-dir /tmp/check
    check-widget.py /path/to/widget.html --json
"""

from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

HERMES_AGENT = Path(os.environ.get("HERMES_AGENT_DIR", "~/.hermes/hermes-agent")).expanduser()
CHECK_VERSION = "6"
INITIAL_NETWORK_HOSTS = frozenset({"server.arcgisonline.com"})
NETWORK_HOSTS = frozenset({
    "server.arcgisonline.com",
    "photon.komoot.io",
    "nominatim.openstreetmap.org",
    "routing.openstreetmap.de",
    "api.transitous.org",
})
DESKTOP_MAX_HEIGHT = 450.0
MOBILE_MAX_HEIGHT = 600.0
COMPACT_TARGET_HEIGHT = 380.0
CACHE_ROOT = Path.home() / ".hermes" / "cache" / "widget-checks" / ".cache"
VIEWPORTS = {
    "desktop": (960, 900, False),
    "mobile": (390, 844, True),
}
SOURCE_SUFFIXES = {".vue", ".ts", ".js", ".mjs", ".css", ".html"}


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


def harness_script(items: list[dict[str, str]], interact: bool, view: str) -> str:
    width, height, mobile = VIEWPORTS[view]
    template = r'''
import json
import os
import time
from pathlib import Path
from urllib.request import urlopen

from websockets.sync.client import connect

ITEMS = __ITEMS__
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
    const canvas = el.parentElement?.closest('.leaflet-container');
    if (canvas && ['hidden', 'clip'].includes(getComputedStyle(canvas).overflowX)) {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.left >= -1 && bounds.right <= innerWidth + 1) return false;
    }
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

def cdp_websocket_url():
    socket_url = os.environ.get('BU_CDP_WS')
    if socket_url:
        return socket_url
    with urlopen(os.environ['BU_CDP_URL'].rstrip('/') + '/json/version', timeout=5) as response:
        return json.load(response)['webSocketDebuggerUrl']


def wait_for_cdp(socket, message_id, requests):
    deadline = time.monotonic() + 8
    while True:
        message = json.loads(socket.recv(timeout=max(0, deadline - time.monotonic())))
        if message.get('method') == 'Network.requestWillBeSent':
            url = message['params']['request']['url']
            if url.lower().startswith(('http://', 'https://')):
                requests.add(url)
        if message.get('id') == message_id:
            if 'error' in message:
                raise RuntimeError(message['error'])
            return message.get('result', {})


for ITEM in ITEMS:
    OUT = Path(ITEM["out"])
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / (VIEW + '.json')).unlink(missing_ok=True)
    (OUT / (VIEW + '.png')).unlink(missing_ok=True)
    target_id = new_tab('about:blank')
    cdp('Emulation.setDeviceMetricsOverride', width=WIDTH, height=HEIGHT, deviceScaleFactor=1, mobile=MOBILE)
    cdp('Page.addScriptToEvaluateOnNewDocument', source=ERROR_HOOK)
    requests = set()
    with connect(cdp_websocket_url(), max_queue=4096, close_timeout=1) as socket:
        socket.send(json.dumps({'id': 1, 'method': 'Target.attachToTarget', 'params': {'targetId': target_id, 'flatten': True}}))
        session_id = wait_for_cdp(socket, 1, requests)['sessionId']
        socket.send(json.dumps({'id': 2, 'method': 'Network.enable', 'sessionId': session_id}))
        wait_for_cdp(socket, 2, requests)
        goto_url(ITEM["url"])
        wait_for_load()
        cdp('Page.bringToFront')
        time.sleep(3.0)

        probe = js(PROBE)
        capture_screenshot(str(OUT / (VIEW + '.png')))
        initial_errors = list(probe.get('errors') or [])
        socket.send(json.dumps({'id': 4, 'method': 'Runtime.evaluate', 'params': {'expression': '0'}, 'sessionId': session_id}))
        wait_for_cdp(socket, 4, requests)
        probe['external_initial'] = sorted(requests)
        clicked = {'clicked': 0, 'names': []}
        if INTERACT:
            clicked = js(CLICK)
            time.sleep(0.35)
            after = js(AFTER_CLICK)
            probe['errors'] = list(dict.fromkeys(initial_errors + (after.get('errors') or [])))
            probe['scrollables_after_clicks'] = after.get('scrollables', [])
        probe['clicked'] = clicked
        probe['view'] = VIEW
        socket.send(json.dumps({'id': 3, 'method': 'Network.disable', 'sessionId': session_id}))
        wait_for_cdp(socket, 3, requests)
    probe['external'] = sorted(requests)
    (OUT / (VIEW + '.json')).write_text(json.dumps(probe, indent=2))
'''
    return (
        template.replace("__ITEMS__", json.dumps(items, indent=2))
        .replace("__VIEW__", json.dumps(view))
        .replace("__INTERACT__", "True" if interact else "False")
        .replace("__WIDTH__", str(width))
        .replace("__HEIGHT__", str(height))
        .replace("__MOBILE__", "True" if mobile else "False")
    )


def lint_built_html(text: str) -> list[str]:
    """Static failures that never need a browser."""
    failures: list[str] = []
    checks = [
        (r"fonts\.googleapis\.com|fonts\.gstatic\.com", "external Google Fonts reference"),
        (r"<script\b[^>]*\ssrc\s*=\s*[\"']?(?:https?:)?//", "external script URL"),
        (r"<link\b[^>]*\shref\s*=\s*[\"']?(?:https?:)?//", "external stylesheet/link URL"),
        (r"@import\s*(?:url\(\s*)?[\"']?(?:https?:)?//", "@import of an external resource"),
    ]
    for pattern, label in checks:
        if re.search(pattern, text, re.I):
            failures.append(f"lint: {label}")
    return failures


def lint_source_dir(source: Path) -> tuple[list[str], list[str]]:
    """Check the derived source before Chromium; hard rules fail, style hints warn."""
    failures: list[str] = []
    warnings: list[str] = []
    if not source.is_dir():
        return [f"lint: source directory not found: {source}"], []
    hard = [
        (r"fonts\.googleapis\.com|fonts\.gstatic\.com", "external Google Fonts reference"),
        (r"@import\s*(?:url\(\s*)?[\"']?(?:https?:)?//", "@import of an external resource"),
        (r"\b(?:bg|text)-(?:white|black)\b", "hardcoded white/black utility"),
        (r"(?:background|background-color)\s*[:=]\s*[\"']?\s*(?:#fff(?:fff)?\b|#000(?:000)?\b|white\b|black\b)", "literal white/black background"),
    ]
    soft = [
        (r"(?:linear|radial|conic)-gradient\s*\(", "gradient in source"),
        (r"position\s*:\s*fixed", "position: fixed inside a chat widget"),
    ]
    for path in sorted(source.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in SOURCE_SUFFIXES or "node_modules" in path.parts:
            continue
        text = path.read_text(errors="replace")
        rel = path.relative_to(source)
        for pattern, label in hard:
            if re.search(pattern, text, re.I | re.S):
                failures.append(f"lint: {rel}: {label}")
        for pattern, label in soft:
            if re.search(pattern, text, re.I | re.S):
                warnings.append(f"lint: {rel}: {label}")
    return list(dict.fromkeys(failures)), list(dict.fromkeys(warnings))


def run_child(items: list[dict[str, str]], view: str, interact: bool, timeout: int) -> int:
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
        total_timeout = timeout * max(1, len(items)) + 30
        proc = subprocess.run(
            [sys.executable, "-m", "browser_harness.run"],
            input=harness_script(items, interact, view),
            text=True,
            capture_output=True,
            env=env,
            timeout=total_timeout,
        )
        if proc.stderr.strip():
            print(proc.stderr.strip()[-2000:], file=sys.stderr)
        if proc.returncode != 0:
            print(proc.stdout.strip()[-2000:], file=sys.stderr)
            return 2
        return 0
    except subprocess.TimeoutExpired:
        print(f"check-widget: {view} browser probe timed out", file=sys.stderr)
        return 2
    finally:
        stop_browser(key)


def summarize_view(
    name: str, data: dict[str, Any], desktop_max: float, mobile_max: float, *, allow_network: bool = False
) -> tuple[list[str], list[str]]:
    failures: list[str] = []
    warnings: list[str] = []
    budget = mobile_max if name == "mobile" else desktop_max
    width = data.get("innerWidth", 0)
    if name == "mobile" and width > 500:
        failures.append(f"{name}: layout viewport is {width}px wide; add a responsive viewport meta tag")
    scroll_w = max(data.get("docScrollW", 0), data.get("bodyScrollW", 0))
    if scroll_w > width + 1:
        failures.append(f"{name}: horizontal overflow ({scroll_w}px page vs {width}px viewport)")
    height = data.get("root", {}).get("h", 0)
    if height > budget + 1:
        failures.append(f"{name}: widget height {height}px exceeds {budget:g}px budget")
    elif height > COMPACT_TARGET_HEIGHT + 1:
        warnings.append(f"{name}: height {height}px is above the {COMPACT_TARGET_HEIGHT}px compact target")
    if data.get("unnamedButtons"):
        failures.append(f"{name}: {data['unnamedButtons']} button(s) without visible text, aria-label or title")
    blocked_urls = []
    allowed_hosts: dict[str, int] = {}
    external = data.get("external", [])
    initial = set(data.get("external_initial", external))
    for url in external:
        host = urlsplit(url).hostname
        hosts = INITIAL_NETWORK_HOSTS if url in initial else NETWORK_HOSTS
        if allow_network and host in hosts:
            allowed_hosts[host] = allowed_hosts.get(host, 0) + 1
        else:
            blocked_urls.append(url)
    if blocked_urls:
        failures.append(f"{name}: external HTTP resources: {', '.join(blocked_urls[:3])}")
    if allowed_hosts:
        requests = ", ".join(f"{host} ({count})" for host, count in sorted(allowed_hosts.items()))
        warnings.append(f"{name}: allowed runtime requests: {requests}")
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


def content_key(html_bytes: bytes, desktop_max: float, mobile_max: float, lint_flag: bool, allow_network: bool) -> str:
    h = hashlib.sha256()
    h.update(CHECK_VERSION.encode())
    h.update(html_bytes)
    h.update(f"|{desktop_max:g}|{mobile_max:g}|{int(lint_flag)}|{int(allow_network)}".encode())
    return h.hexdigest()[:20]


def restore_cache(key: str, out_dir: Path) -> dict[str, Any] | None:
    entry = CACHE_ROOT / key
    report_file = entry / "report.json"
    if not (report_file.is_file() and (entry / "desktop.png").is_file() and (entry / "mobile.png").is_file()):
        return None
    report = json.loads(report_file.read_text())
    out_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(entry / "desktop.png", out_dir / "desktop.png")
    shutil.copy2(entry / "mobile.png", out_dir / "mobile.png")
    report["screenshots"] = {
        "desktop": str(out_dir / "desktop.png"),
        "mobile": str(out_dir / "mobile.png"),
    }
    report["cached"] = True
    report["checkedAt"] = time.strftime("%Y-%m-%d %H:%M:%S")
    (out_dir / "report.json").write_text(json.dumps(report, indent=2))
    return report


def save_cache(key: str, out_dir: Path, report: dict[str, Any]) -> None:
    entry = CACHE_ROOT / key
    try:
        entry.mkdir(parents=True, exist_ok=True)
        shutil.copy2(out_dir / "desktop.png", entry / "desktop.png")
        shutil.copy2(out_dir / "mobile.png", entry / "mobile.png")
        (entry / "report.json").write_text(json.dumps(report, indent=2))
    except OSError:
        pass


def print_report(report: dict[str, Any]) -> None:
    html = Path(report["file"])
    print(
        f"{report['result']}  {html.name}  ({report['durationSeconds']}s)"
        + ("  [cache]" if report.get("cached") else "")
    )
    raw = report.get("metrics", {})
    for name in VIEWPORTS:
        data = raw.get(name)
        if data:
            print(
                f"  {name}: {data['innerWidth']}x{data['innerHeight']}  "
                f"widget {data['root']['w']}x{data['root']['h']}px  "
                f"pageWidth {max(data['docScrollW'], data['bodyScrollW'])}px  "
                f"controls {data['controls']['total']}"
            )
    if report.get("failures"):
        print("  failures:")
        for item in report["failures"]:
            print(f"    - {item}")
    if report.get("warnings"):
        print("  notes:")
        for item in report["warnings"]:
            print(f"    - {item}")
    print(f"  screenshots: {report['screenshots']['desktop']}  |  {report['screenshots']['mobile']}")
    print(f"  report: {Path(report['screenshots']['desktop']).parent / 'report.json'}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Check Hermes widget HTML files on the Hermes host")
    parser.add_argument("html", nargs="*", help="Path(s) to the widget HTML file(s)")
    parser.add_argument("--source", help="Derived widget source directory to lint before building")
    parser.add_argument("--max-height", type=float, help="Override both height budgets with one value in px")
    parser.add_argument("--desktop-max-height", type=float, default=DESKTOP_MAX_HEIGHT, help="Desktop height budget in px (default: 450)")
    parser.add_argument("--mobile-max-height", type=float, default=MOBILE_MAX_HEIGHT, help="Mobile height budget in px (default: 600)")
    parser.add_argument("--out-dir", help="Directory for screenshots and report.json (single file only)")
    parser.add_argument("--json", action="store_true", help="Print the full report(s) as JSON")
    parser.add_argument("--no-interact", action="store_true", help="Do not click controls")
    parser.add_argument("--allow-network", action="store_true", help="Allow runtime HTTP requests to approved map services")
    parser.add_argument("--no-cache", action="store_true", help="Ignore the content-hash result cache")
    parser.add_argument("--no-lint", action="store_true", help="Skip static lint rules")
    parser.add_argument("--timeout", type=int, default=60, help="Per-view browser probe timeout in seconds")
    parser.add_argument("--_child", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--items", help=argparse.SUPPRESS)
    parser.add_argument("--view", choices=sorted(VIEWPORTS), help=argparse.SUPPRESS)
    parser.add_argument("--interact", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()

    if args._child:
        return run_child(json.loads(args.items or "[]"), args.view, args.interact, args.timeout)

    if not args.html:
        parser.error("at least one HTML path is required")

    desktop_max = args.max_height if args.max_height is not None else args.desktop_max_height
    mobile_max = args.max_height if args.max_height is not None else args.mobile_max_height

    htmls = [Path(p).expanduser().resolve() for p in args.html]
    for html in htmls:
        if not html.is_file():
            print(f"check-widget: HTML file not found: {html}", file=sys.stderr)
            return 2
    if args.out_dir and len(htmls) > 1:
        parser.error("--out-dir takes a single HTML file; use one call per file or omit it")
    if args.source and len(htmls) > 1:
        parser.error("--source takes a single HTML file")

    source_failures: list[str] = []
    source_warnings: list[str] = []
    if args.source and not args.no_lint:
        source_failures, source_warnings = lint_source_dir(Path(args.source).expanduser().resolve())

    started = time.time()
    interact = not args.no_interact
    jobs: list[dict[str, Any]] = []
    for html in htmls:
        out_dir = (
            Path(args.out_dir).expanduser().resolve()
            if args.out_dir
            else Path.home() / ".hermes" / "cache" / "widget-checks" / html.stem
        )
        out_dir.mkdir(parents=True, exist_ok=True)
        jobs.append({"html": html, "out_dir": out_dir})

    reports: dict[str, dict[str, Any]] = {}
    pending: list[dict[str, Any]] = []
    for job in jobs:
        html: Path = job["html"]
        out_dir: Path = job["out_dir"]
        raw_bytes = html.read_bytes()
        lint_failures = ([] if args.no_lint else lint_built_html(raw_bytes.decode("utf-8", errors="replace"))) + source_failures
        key = content_key(raw_bytes, desktop_max, mobile_max, not args.no_lint, args.allow_network)
        cached = None if args.no_cache else restore_cache(key, out_dir)
        if cached is not None and not lint_failures:
            cached["warnings"] = list(dict.fromkeys(cached.get("warnings", []) + source_warnings))
            reports[str(html)] = cached
            continue
        if lint_failures:
            reports[str(html)] = {
                "file": str(html),
                "result": "FAIL",
                "checkedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
                "durationSeconds": 0.0,
                "maxHeight": desktop_max,
                "mobileMaxHeight": mobile_max,
                "failures": lint_failures,
                "warnings": source_warnings,
                "screenshots": {
                    "desktop": str(out_dir / "desktop.png"),
                    "mobile": str(out_dir / "mobile.png"),
                },
                "metrics": {},
            }
            (out_dir / "report.json").write_text(json.dumps(reports[str(html)], indent=2))
            continue
        job["key"] = key
        pending.append(job)

    if pending:
        hermes_python = find_hermes_python()
        if not hermes_python:
            print("check-widget: could not find Hermes' browser Python environment", file=sys.stderr)
            return 2
        items = [{"url": job["html"].as_uri(), "out": str(job["out_dir"])} for job in pending]
        procs: list[tuple[str, subprocess.Popen[str]]] = []
        for view in VIEWPORTS:
            cmd = [
                hermes_python,
                str(Path(__file__).resolve()),
                "--_child",
                "--items",
                json.dumps(items),
                "--view",
                view,
                "--timeout",
                str(args.timeout),
            ] + (["--interact"] if interact else [])
            procs.append((view, subprocess.Popen(cmd, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)))
        errors: dict[str, str] = {}
        for view, proc in procs:
            try:
                _out, err = proc.communicate(timeout=args.timeout * max(1, len(items)) + 120)
            except subprocess.TimeoutExpired:
                proc.kill()
                _out, err = proc.communicate()
                err = (err or "") + f"\ncheck-widget: {view} probe timed out"
            if proc.returncode != 0:
                errors[view] = (err or "").strip()[-1500:] or f"{view} probe failed"
        for job in pending:
            html = job["html"]
            out_dir = job["out_dir"]
            raw: dict[str, Any] = {}
            failures = list(source_failures)
            warnings = list(source_warnings)
            if errors:
                failures.append("browser probe failed: " + "; ".join(f"{v}: {m}" for v, m in errors.items())[:400])
            for view in VIEWPORTS:
                view_file = out_dir / f"{view}.json"
                if not view_file.is_file():
                    failures.append(f"{view}: probe produced no report")
                    continue
                raw[view] = json.loads(view_file.read_text())
                f, w = summarize_view(view, raw[view], desktop_max, mobile_max, allow_network=args.allow_network)
                failures.extend(f)
                warnings.extend(w)
                if not (out_dir / f"{view}.png").is_file():
                    failures.append(f"{view}: screenshot missing")
            report = {
                "file": str(html),
                "result": "PASS" if not failures else "FAIL",
                "checkedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
                "durationSeconds": round(time.time() - started, 1),
                "maxHeight": desktop_max,
                "mobileMaxHeight": mobile_max,
                "failures": failures,
                "warnings": warnings,
                "screenshots": {
                    "desktop": str(out_dir / "desktop.png"),
                    "mobile": str(out_dir / "mobile.png"),
                },
                "metrics": raw,
            }
            (out_dir / "report.json").write_text(json.dumps(report, indent=2))
            if report["result"] == "PASS" and raw and not errors:
                save_cache(job["key"], out_dir, report)
            reports[str(html)] = report

    ordered = [reports[str(html)] for html in htmls]
    if args.json:
        print(json.dumps(ordered[0] if len(ordered) == 1 else ordered, indent=2))
    else:
        for report in ordered:
            print_report(report)
    return 0 if all(r["result"] == "PASS" for r in ordered) else 1


if __name__ == "__main__":
    sys.exit(main())