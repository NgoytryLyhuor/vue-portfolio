#!/usr/bin/env python3
"""Faint contour linework for the calm pages (status, admin).

Usage: python3 scripts/make-contours.py  ->  client/public/scene/contours.svg
"""
from pathlib import Path

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)
n = 220
y, x = np.mgrid[0:1:n * 1j, 0:1:n * 1j]
z = np.zeros_like(x)
for _ in range(9):
    cx, cy, s, h = rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0.08, 0.28), rng.uniform(0.4, 1.0)
    z += h * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s))
z += 0.04 * np.sin(x * 23 + y * 7) + 0.03 * np.sin(y * 31 - x * 5)
cs = plt.contour(x, y, z, levels=26)
paths = []
for segs in cs.allsegs:
    for seg in segs:
        if len(seg) < 12:
            continue
        pts = seg[::2]
        d = "M" + " L".join(f"{p[0] * 1200:.1f} {p[1] * 1200:.1f}" for p in pts)
        paths.append(d)
svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">'
    '<g fill="none" stroke="#2F3B45" stroke-opacity="0.13" stroke-width="1.1">'
    + "".join(f'<path d="{d}"/>' for d in paths)
    + "</g></svg>"
)
out = ROOT / "client" / "public" / "scene" / "contours.svg"
out.write_text(svg)
print(out, len(svg) // 1024, "KB")
