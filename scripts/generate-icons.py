#!/usr/bin/env python3
"""Generate Aurelle app icons (PNG) from the logo, matching the favicon design."""
from PIL import Image, ImageDraw, ImageFont

SIZE = 1024  # master render size
C0 = (251, 240, 235)  # #fbf0eb  (lighter, top-left)
C1 = (238, 218, 216)  # #eedad8  (darker, bottom-right)
RING = (255, 250, 244, 235)   # #fffaf4 inner ring
INK = (110, 68, 74)           # #6e444a  (the "A")

FONT_PATH = "/System/Library/Fonts/Supplemental/Georgia.ttf"


def make_gradient(size, c0, c1):
    """Diagonal linear gradient top-left -> bottom-right, computed at low res then upscaled."""
    small = 96
    img = Image.new("RGB", (small, small))
    px = img.load()
    denom = 2 * (small - 1)
    for y in range(small):
        for x in range(small):
            t = (x + y) / denom
            px[x, y] = (
                int(round(c0[0] + (c1[0] - c0[0]) * t)),
                int(round(c0[1] + (c1[1] - c0[1]) * t)),
                int(round(c0[2] + (c1[2] - c0[2]) * t)),
            )
    return img.resize((size, size), Image.BICUBIC)


def add_highlight(base, size):
    """Soft lighter radial spot at ~(0.38, 0.32) to match the brand mark."""
    small = 96
    layer = Image.new("L", (small, small), 0)
    px = layer.load()
    cx, cy = 0.38 * (small - 1), 0.32 * (small - 1)
    r = 0.7 * small
    for y in range(small):
        for x in range(small):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / r
            if d <= 0.18:
                a = 255
            elif d >= 0.19:
                a = 0
            else:
                # short ramp
                a = int(255 * (1 - (d - 0.18) / 0.01))
            px[x, y] = a
    layer = layer.resize((size, size), Image.BICUBIC)
    white = Image.new("RGB", (size, size), (255, 250, 246))
    return Image.composite(white, base, layer)


def main():
    base = make_gradient(SIZE, C0, C1)
    base = add_highlight(base, SIZE)

    draw = ImageDraw.Draw(base)

    # Inner ring
    cx = cy = SIZE // 2
    r = int(400 / 512 * SIZE)  # 800
    stroke = max(2, int(28 / 512 * SIZE))
    draw.ellipse(
        [cx - r, cy - r, cx + r, cy + r],
        outline=RING,
        width=stroke,
    )

    # The "A"
    font_size = int(460 / 512 * SIZE)
    font = ImageFont.truetype(FONT_PATH, font_size)
    # optical center (A has pointed top, flat bottom -> center slightly above midpoint)
    draw.text((cx, cy + 6), "A", font=font, fill=INK, anchor="mm")

    for name, w in [("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180)]:
        base.resize((w, w), Image.LANCZOS).save(f"public/{name}.png")
    print("done")


if __name__ == "__main__":
    main()
