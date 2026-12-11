#!/usr/bin/env python3
"""Make the web images for each print.

Usage: python3 scripts/make-scene-assets.py <print-id> <photo.jpg> [<print-id> <photo.jpg> ...]
Writes client/public/scene/prints/<print-id>-{1600,1024,480}.webp (3:2, centre-cropped).
The 1600 file is the glass plate on desktop, 1024 on phones and in the print panel, 480 for thumbnails.
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "client" / "public" / "scene" / "prints"
SIZES = [(1600, 84), (1024, 82), (480, 80)]


def crop_3x2(im: Image.Image) -> Image.Image:
    w, h = im.size
    target = 3 / 2
    if w / h > target:
        nw = round(h * target)
        x = (w - nw) // 2
        return im.crop((x, 0, x + nw, h))
    nh = round(w / target)
    y = (h - nh) // 2
    return im.crop((0, y, w, y + nh))


def make(print_id: str, src: Path) -> None:
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im = crop_3x2(im)
    OUT.mkdir(parents=True, exist_ok=True)
    for width, quality in SIZES:
        height = round(width * 2 / 3)
        out = OUT / f"{print_id}-{width}.webp"
        im.resize((width, height), Image.LANCZOS).save(out, "WEBP", quality=quality, method=6)
        print(f"{out.relative_to(ROOT)}  {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args or len(args) % 2:
        print(__doc__)
        sys.exit(1)
    for i in range(0, len(args), 2):
        make(args[i], Path(args[i + 1]))
