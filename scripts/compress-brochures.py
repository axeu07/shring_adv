"""
Copies client brochures into /public/brochures with web-friendly names and sizes.
Originals in treks_pdf/ are only read, never modified.

  python scripts/compress-brochures.py treks_pdf public/brochures
"""
import re, sys, unicodedata
from pathlib import Path
import pymupdf

SLUGS = {  # brochure file stem → package slug
    "auli-chopta-rishikesh": "auli-chopta-rishikesh",
    "brahmatal-trek": "brahmatal",
    "chopta-chandrashila": "chopta-chandrashila",
    "dayara-bhugyal-trek": "dayara-bugyal",
    "har-ki-dun-trek": "har-ki-dun",
    "kauri-pass-trek": "kauri-pass",
    "kedarkantha-trek-pdf": "kedarkantha",
    "rajasthan-trip": "rajasthan",
    "valley-of-flowers-hemkund-sahib-trek": "valley-of-flowers-hemkund-sahib",
}

def slugify(name):
    name = re.sub(r"(\.pdf|\s)+$", "", name, flags=re.I)
    name = re.sub(r"\.pdf", "", name, flags=re.I)
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for pdf in sorted(src.glob("*.pdf")):
    slug = SLUGS.get(slugify(pdf.name))
    if not slug:
        print("unmapped", pdf.name); continue
    doc = pymupdf.open(pdf)
    # Downsample page images above 150 dpi and re-encode as JPEG q72 (screen quality).
    doc.rewrite_images(dpi_threshold=160, dpi_target=150, quality=72, lossy=True, lossless=True, bitonal=False, color=True, gray=True)
    target = out / f"shring-{slug}.pdf"
    doc.save(target, garbage=4, deflate=True)
    print(slug, round(pdf.stat().st_size / 1e6, 1), "MB ->", round(target.stat().st_size / 1e6, 1), "MB")
