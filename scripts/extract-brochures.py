"""
One-pass brochure extraction (client PDFs are image-based Canva exports, no text layer).

  python -I scripts/extract-brochures.py <src_dir> <work_dir>

For every PDF in <src_dir> (originals are only read, never modified):
  - <work_dir>/pages/<slug>/pNN.jpg   page renders (for reading the content)
  - <work_dir>/images/<slug>/pNN-iK.<ext>  embedded raster photos >= 700px
  - <work_dir>/manifest.json           page counts + image inventory
"""
import json, re, sys, unicodedata
from pathlib import Path
import pymupdf

src, work = Path(sys.argv[1]), Path(sys.argv[2])
manifest = {}

def slugify(name: str) -> str:
    name = re.sub(r"(\.pdf|\s)+$", "", name, flags=re.I)
    name = re.sub(r"\.pdf", "", name, flags=re.I)
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

for pdf in sorted(src.glob("*.pdf")):
    slug = slugify(pdf.name)
    entry = {"file": pdf.name, "pages": 0, "images": [], "error": None}
    try:
        doc = pymupdf.open(pdf)
        entry["pages"] = doc.page_count
        pdir = work / "pages" / slug; pdir.mkdir(parents=True, exist_ok=True)
        idir = work / "images" / slug; idir.mkdir(parents=True, exist_ok=True)
        seen = set()
        for i, page in enumerate(doc, 1):
            zoom = 1100 / page.rect.width
            page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom)).save(pdir / f"p{i:02d}.jpg", jpg_quality=72)
            for k, img in enumerate(page.get_images(full=True)):
                xref = img[0]
                if xref in seen: continue
                seen.add(xref)
                info = doc.extract_image(xref)
                w, h = info["width"], info["height"]
                if min(w, h) < 700: continue
                out = idir / f"p{i:02d}-i{k}.{info['ext']}"
                out.write_bytes(info["image"])
                entry["images"].append({"file": out.name, "w": w, "h": h, "page": i})
    except Exception as e:  # report unreadable files instead of guessing
        entry["error"] = repr(e)
    manifest[slug] = entry
    print(slug, entry["pages"], "pages", len(entry["images"]), "images", entry["error"] or "")

(work / "manifest.json").write_text(json.dumps(manifest, indent=2))
