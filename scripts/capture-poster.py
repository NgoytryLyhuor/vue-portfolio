"""Capture the still posters of the home scene (shown before WebGL is ready and as the fallback).

usage: python3 scripts/capture-poster.py [BASE_URL]   (default http://localhost:3000, dev server running)
needs: pip install playwright pillow && python3 -m playwright install chromium
writes: client/public/scene/poster-hero.webp (1920x1080) and poster-hero-mobile.webp (780x1688)
"""
import asyncio
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
OUT = Path(__file__).resolve().parent.parent / "client" / "public" / "scene"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
SHOTS = [
    ("poster-hero.webp", 1920, 1080, 1, False),
    ("poster-hero-mobile.webp", 390, 844, 2, True),
]


async def shoot(p, name, w, h, dpr, phone):
    browser = await p.chromium.launch(args=ARGS)
    ctx = await browser.new_context(
        viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=phone, has_touch=phone
    )
    page = await ctx.new_page()
    await page.goto(f"{BASE}/?poster", wait_until="networkidle")
    await page.wait_for_selector(".gl-ready", timeout=120000, state="attached")
    await page.wait_for_timeout(6000)  # let the camera and light settle
    png = await page.screenshot()
    await browser.close()
    Image.open(io.BytesIO(png)).convert("RGB").save(OUT / name, "WEBP", quality=82, method=6)
    print("wrote", OUT / name)


async def main():
    async with async_playwright() as p:
        for shot in SHOTS:  # one browser at a time: software rendering is slow
            await shoot(p, *shot)


asyncio.run(main())
