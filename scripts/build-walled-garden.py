"""Build the assets of /walled-garden from data/site.json.

For every work: a small PNG (longest side 384 px) whose studio background is cut
away where the photo has one, plus public/walled-garden/works.json with the
captions. The garden turns each PNG into points at run time.

Run: python3 scripts/build-walled-garden.py  (needs Pillow, numpy)
"""
import json
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "walled-garden"
SIDE = 384  # (Dec 22, Vadim: more points) was 256


def cutout(rgb, force_frame=False):
    """Flood the studio background in from the border, stepping only across soft
    changes of a pale, unsaturated colour, so gradients and shadows go too.
    Returns alpha (0/255) and whether the photo was cut out."""
    h, w, _ = rgb.shape
    a = rgb.astype(np.float32)
    lum = a.mean(axis=2)
    sat = a.max(axis=2) - a.min(axis=2)
    full = np.full((h, w), 255, np.uint8)
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if force_frame or np.median(border.mean(axis=1)) < 150:
        return full, False
    pale = (lum > 118) & (sat < 30)
    bg = np.zeros((h, w), bool)
    q = deque()
    def seed(y, x):
        if pale[y, x] and not bg[y, x]:
            bg[y, x] = True; q.append((y, x))
    for y in range(h):
        seed(y, 0); seed(y, w - 1)
    for x in range(w):
        seed(0, x); seed(h - 1, x)
    while q:
        y, x = q.popleft()
        c = a[y, x]
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and pale[ny, nx] and not bg[ny, nx]:
                if np.abs(a[ny, nx] - c).max() < 7.5:
                    bg[ny, nx] = True; q.append((ny, nx))
    frac = bg.mean()
    if frac < 0.12:
        return full, False
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    k = (alpha > 0).astype(np.int32)
    for _ in range(2):  # drop specks: kept only with 3+ kept neighbours
        n = sum(np.roll(np.roll(k, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) - k
        k = ((k == 1) & (n >= 3)).astype(np.int32)
    return (k * 255).astype(np.uint8), True


# Photos that are views (sky, landscape, a room) stay whole, as framed pictures.
FRAMED = {"baobab-tales", "the-walled-garden", "the-pan-and-his-arms", "profiling", "sea-heart-cradle"}


def main():
    site = json.loads((ROOT / "data" / "site.json").read_text())
    works = []
    for w in site["works"]:
        # (Dec 16 — Vadim: "Не используй архивные фото. Только работы где фронтальный вид"): no archive works
        if w.get("section") == "archive":
            continue
        src = w.get("featuredImage") or (w["images"][0] if w["images"] else None)
        if not src:
            continue
        im = Image.open(ROOT / "public" / src.lstrip("/")).convert("RGB")
        big = im.copy(); big.thumbnail((SIDE * 3, SIDE * 3), Image.LANCZOS)
        alpha, cut = cutout(np.asarray(big), w["id"] in FRAMED)
        rgba = big.copy(); rgba.putalpha(Image.fromarray(alpha))
        rgba = rgba.resize((max(1, round(big.width / 3)), max(1, round(big.height / 3))), Image.BOX)
        a = np.asarray(rgba).copy()
        a[..., 3] = np.where(a[..., 3] > 140, 255, 0)
        Image.fromarray(a).save(OUT / "works" / f"{w['id']}.png", optimize=True)
        works.append({
            "id": w["id"], "title": w["title"], "year": w.get("year") or "",
            "medium": w.get("medium") or "", "description": w.get("description", ""),
            "image": src, "cut": cut, "w": a.shape[1], "h": a.shape[0],
            "section": w.get("section"),
        })
        print(f"{w['id']:45s} cut={cut} {a.shape[1]}x{a.shape[0]}")
    (OUT / "works.json").write_text(json.dumps(works, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
