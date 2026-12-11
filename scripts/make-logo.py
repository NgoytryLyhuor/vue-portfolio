#!/usr/bin/env python3
"""Draw the logo files.

Usage: python3 scripts/make-logo.py [path/to/CormorantGaramond[wght].ttf]
Writes client/public/brand/mark.svg (three summit contours + alpenglow dot),
logo.svg (mark + spaced WREN CALDER wordmark as outlines), mark.png (512 px) and
client/public/favicon.png (64 px). Change NAME, colours or the font to re-brand.
"""
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "client" / "public" / "brand"
NAME = "WREN CALDER"
INK = "#2F3B45"
GLOW = "#E9A07A"
FONT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/home/ubuntu/fonts/Cormorant.ttf")


def ring(cx, cy, rx, ry, phase, wob, n=14):
    pts = []
    for i in range(n):
        a = i / n * math.tau
        r = 1 + wob * (0.6 * math.sin(2 * a + phase) + 0.4 * math.sin(3 * a + phase * 1.7))
        # flatter base, sharper crest: like a summit contour
        y = math.sin(a)
        k = 0.82 if y > 0 else 1.0
        pts.append((cx + math.cos(a) * rx * r, cy + y * ry * r * k))
    d = []
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        if i == 0:
            d.append(f"M{p1[0]:.2f} {p1[1]:.2f}")
        d.append(f"C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {p2[0]:.2f} {p2[1]:.2f}")
    return " ".join(d) + "Z"


def peak(x0, x1, sx, sy, base=54.0, lean=0.0):
    """One summit line: rises from (x0, base) to a rounded crest at (sx, sy), falls to (x1, base)."""
    l = sx - x0
    r = x1 - sx
    h = base - sy
    return (
        f"M{x0:.2f} {base:.2f}"
        f"C{x0 + l * 0.42:.2f} {base - h * 0.30:.2f} {sx - l * (0.30 + lean):.2f} {sy:.2f} {sx:.2f} {sy:.2f}"
        f"C{sx + r * (0.30 - lean):.2f} {sy:.2f} {x1 - r * 0.42:.2f} {base - h * 0.30:.2f} {x1:.2f} {base:.2f}"
    )


def mark_paths():
    # three nested summit lines, the crest leaning a little east; the dot is the last light on top
    rings = [
        peak(4.0, 60.0, 33.0, 17.0, lean=0.04),
        peak(14.0, 51.0, 33.6, 27.5, lean=0.04),
        peak(24.0, 42.0, 34.2, 38.0, lean=0.04),
    ]
    return rings, (33.0, 8.6, 3.6)


def mark_svg(ink=INK):
    rings, (dx, dy, dr) = mark_paths()
    paths = "".join(f'<path d="{d}"/>' for d in rings)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">'
        f'<g fill="none" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">{paths}</g>'
        f'<circle cx="{dx}" cy="{dy}" r="{dr}" fill="{GLOW}"/></svg>'
    )


def wordmark_paths(size=30.0, tracking=0.2):
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    font = TTFont(str(FONT))
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": 560})
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    scale = size / upm
    cap = font["OS/2"].sCapHeight * scale
    x = 0.0
    out = []
    for ch in NAME:
        if ch == " ":
            x += size * 0.32
            continue
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (scale, 0, 0, -scale, x, cap))
        gs[g].draw(tp)
        out.append(pen.getCommands())
        x += gs[g].width * scale + size * tracking
    width = x - size * tracking
    return " ".join(out), width, cap


def logo_svg(ink=INK):
    rings, (dx, dy, dr) = mark_paths()
    word, ww, cap = wordmark_paths()
    gap = 18
    mark_h = 64
    tx = mark_h + gap
    ty = (mark_h - cap) / 2 - 3
    W = tx + ww + 2
    paths = "".join(f'<path d="{d}"/>' for d in rings)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {mark_h}" width="{W:.0f}" height="{mark_h}">'
        f'<g fill="none" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">{paths}</g>'
        f'<circle cx="{dx}" cy="{dy}" r="{dr}" fill="{GLOW}"/>'
        f'<g transform="translate({tx} {ty:.2f})" fill="{ink}"><path d="{word}"/></g>'
        f'<rect x="{tx}" y="{ty + cap + 9:.2f}" width="{ww:.1f}" height="1" fill="{ink}" opacity="0.55"/>'
        "</svg>"
    )


def png(svg: str, path: Path, size: int):
    import cairosvg

    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(path), output_width=size, output_height=size)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "mark.svg").write_text(mark_svg())
    (OUT / "logo.svg").write_text(logo_svg())
    (OUT / "logo-light.svg").write_text(logo_svg("#F6F7F8"))
    # light version for dark backgrounds
    (OUT / "mark-light.svg").write_text(mark_svg("#F6F7F8"))
    png(mark_svg(), OUT / "mark.png", 512)
    png(mark_svg(), ROOT / "client" / "public" / "favicon.png", 64)
    (ROOT / "client" / "public" / "favicon.svg").write_text(mark_svg())
    print("wrote", ", ".join(p.name for p in sorted(OUT.iterdir())))
