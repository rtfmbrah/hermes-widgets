#!/usr/bin/env python3
"""Compose desktop/mobile check screenshots into one montage PNG.

Run isolated with: python3 -I make-montage.py <check-out-dir>
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def crop_to_widget(image: Image.Image, view: str, report: dict) -> Image.Image:
    height = (report.get("metrics", {}).get(view, {}).get("root", {}) or {}).get("h")
    if not height:
        return image
    limit = min(image.height, math.ceil(float(height)) + 2)
    return image.crop((0, 0, image.width, limit))


def main() -> int:
    out_dir = Path(sys.argv[1]).expanduser().resolve()
    desktop, mobile = out_dir / "desktop.png", out_dir / "mobile.png"
    if not (desktop.is_file() and mobile.is_file()):
        print(f"make-montage: screenshots missing in {out_dir}", file=sys.stderr)
        return 2
    report_path = out_dir / "report.json"
    report = json.loads(report_path.read_text()) if report_path.is_file() else {}
    left = crop_to_widget(Image.open(desktop).convert("RGB"), "desktop", report)
    right = crop_to_widget(Image.open(mobile).convert("RGB"), "mobile", report)
    pad, header = 16, 24
    width = left.width + pad + right.width + pad * 2
    height = max(left.height, right.height) + header + pad
    canvas = Image.new("RGB", (width, height), (24, 24, 27))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 6), "desktop 960px", fill=(220, 220, 220))
    draw.text((pad * 2 + left.width, 6), "mobile 390px", fill=(220, 220, 220))
    canvas.paste(left, (pad, header))
    canvas.paste(right, (pad * 2 + left.width, header))
    target = out_dir / "montage.png"
    canvas.save(target)
    print(target)
    return 0


if __name__ == "__main__":
    sys.exit(main())
