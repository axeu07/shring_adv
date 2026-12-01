"""Builds the hero foreground layer (snow ridge + trekking group) from gallery/template.jpeg.

Mask = hand-traced snow-ridge polygon  ∪  people mask (rembg isnet-general-use, precomputed to
people_mask.png for the group region). Writes public/images/hero/foreground-snow{,-mobile}.webp.

usage: python scripts/hero-group-fg.py <people_mask.png>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = "gallery/template.jpeg"
OUT = "public/images/hero/"
K = 4  # polygon/boxes authored on a 2000×1500 preview of the 8000×6000 source
CROP = (240, 450, 1710, 1430)  # 1470×980 (3:2), group centred at x≈0.5
PEOPLE_BOX = (560, 680, 1400, 1180)  # region the people mask covers

# Near snow ridge, then along the shelter's roof line (roof + far valley are cut away).
RIDGE = [
    (250, 1056), (300, 1044), (400, 1022), (500, 996), (560, 972), (600, 950), (650, 918),
    (700, 894), (780, 862), (850, 826), (900, 790), (940, 764), (1000, 738), (1050, 712),
    (1100, 688), (1140, 672), (1170, 662), (1300, 660), (1450, 664), (1600, 672),
    (1700, 684), (1760, 694), (1760, 1460), (200, 1460), (200, 1066),
]

img = Image.open(SRC).convert("RGB")
W, H = img.size
mask = Image.new("L", (W, H), 0)
ImageDraw.Draw(mask).polygon([(x * K, y * K) for x, y in RIDGE], fill=255)

people = Image.open(sys.argv[1]).convert("L")
bw, bh = (PEOPLE_BOX[2] - PEOPLE_BOX[0]) * K, (PEOPLE_BOX[3] - PEOPLE_BOX[1]) * K
people = people.resize((bw, bh), Image.LANCZOS)
pm = Image.new("L", (W, H), 0)
pm.paste(people, (PEOPLE_BOX[0] * K, PEOPLE_BOX[1] * K))
mask = Image.fromarray(np.maximum(np.asarray(mask), np.asarray(pm)))
mask = mask.filter(ImageFilter.GaussianBlur(3))

box = tuple(v * K for v in CROP)
rgb = np.asarray(img.crop(box), dtype=np.float32) / 255.0
# Dusk grade: pull the bright snow down and warm it so it sits under the sunset sky.
lum = rgb @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
rgb = lum[..., None] + (rgb - lum[..., None]) * 0.85  # slight desaturation
rgb = rgb ** 1.25  # deepen mids
rgb *= np.array([0.74, 0.66, 0.62], dtype=np.float32)  # warm, darker key
rgb = np.clip(rgb * 255, 0, 255).astype(np.uint8)

layer = Image.fromarray(rgb).convert("RGBA")
layer.putalpha(mask.crop(box))
# Desktop: transparent headroom above the ridge so the brand type stays readable behind it.
desk = Image.new("RGBA", (2000, 1560), (0, 0, 0, 0))
desk.paste(layer.resize((2000, 1333), Image.LANCZOS), (0, 1560 - 1333))
desk.save(OUT + "foreground-snow.webp", quality=82, alpha_quality=90)

# Mobile: portrait crop (900×1071) centred on the group.
fw, fh = 2000, 1333
mw = round(fh * 900 / 1071)
left = round(fw * 0.52 - mw / 2)
layer.resize((fw, fh), Image.LANCZOS).crop((left, 0, left + mw, fh)).resize((900, 1071), Image.LANCZOS) \
    .save(OUT + "foreground-snow-mobile.webp", quality=74, alpha_quality=80)
print("ok")
