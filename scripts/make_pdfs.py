#!/usr/bin/env python3
"""Typeset the four downloadable documents for curators and press.

Reads data/site.json and data/artist.json (the same data as the /cv, /bio,
/press and /catalog pages) and writes A4 PDFs to public/downloads/:

    Vadim-Pugin_Artist-CV.pdf, Vadim-Pugin_Bio.pdf,
    Vadim-Pugin_Press-Kit.pdf, Vadim-Pugin_Catalog.pdf

Run after changing either data file:  python3 scripts/make_pdfs.py
Needs reportlab and Pillow. Fonts: Inter Tight (SIL OFL), static cuts in scripts/fonts.
"""

from __future__ import annotations

import io
import json
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import Color, black
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas as pdfcanvas
from reportlab.platypus import (
    BaseDocTemplate,
    CondPageBreak,
    Flowable,
    Frame,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "downloads"
FONTS = Path(__file__).resolve().parent / "fonts"

DJ = json.loads((ROOT / "data" / "dj.json").read_text())
SITE = json.loads((ROOT / "data" / "site.json").read_text())
ARTIST = json.loads((ROOT / "data" / "artist.json").read_text())

for name, file in [("Inter", "InterTight-Regular.ttf"), ("Inter-Medium", "InterTight-Medium.ttf"), ("Inter-SemiBold", "InterTight-SemiBold.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(FONTS / file)))
pdfmetrics.registerFontFamily("Inter", normal="Inter", bold="Inter-SemiBold", italic="Inter", boldItalic="Inter-SemiBold")

MUTED = Color(0.42, 0.42, 0.42)
HAIR = Color(0.82, 0.82, 0.82)
SURFACE = Color(0.955, 0.955, 0.95)

PAGE_W, PAGE_H = A4
MARGIN_X = 18 * mm
MARGIN_TOP = 22 * mm
MARGIN_BOTTOM = 22 * mm
CONTENT_W = PAGE_W - 2 * MARGIN_X
LEFT_COL = 42 * mm  # section labels, like the site's left column
RIGHT_COL = CONTENT_W - LEFT_COL

NAME = SITE["artist"]["name"]
EMAIL = SITE["contacts"]["email"]
INSTAGRAM = "@" + SITE["contacts"]["instagram"].rstrip("/").rsplit("/", 1)[-1]
WEB = "vadimpugin.com"


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# ---------- styles ----------

S = {
    "name": ParagraphStyle("name", fontName="Inter-SemiBold", fontSize=30, leading=32, textColor=black),
    "doc": ParagraphStyle("doc", fontName="Inter-Medium", fontSize=8, leading=10, textColor=MUTED),
    "lead": ParagraphStyle("lead", fontName="Inter", fontSize=14, leading=19, textColor=black),
    "body": ParagraphStyle("body", fontName="Inter", fontSize=9.6, leading=14.2, textColor=black),
    "bodyMuted": ParagraphStyle("bodyMuted", fontName="Inter", fontSize=9.6, leading=14.2, textColor=MUTED),
    "label": ParagraphStyle("label", fontName="Inter-Medium", fontSize=7.2, leading=9, textColor=MUTED),
    "row": ParagraphStyle("row", fontName="Inter-Medium", fontSize=9.6, leading=12.6, textColor=black),
    "rowNote": ParagraphStyle("rowNote", fontName="Inter", fontSize=8.8, leading=12, textColor=MUTED),
    "year": ParagraphStyle("year", fontName="Inter", fontSize=9.6, leading=12.6, textColor=black),
    "workTitle": ParagraphStyle("workTitle", fontName="Inter-SemiBold", fontSize=13, leading=16, textColor=black),
    "fact": ParagraphStyle("fact", fontName="Inter", fontSize=9.2, leading=13, textColor=black),
    "factMuted": ParagraphStyle("factMuted", fontName="Inter", fontSize=9.2, leading=13, textColor=MUTED),
    "num": ParagraphStyle("num", fontName="Inter-Medium", fontSize=7.2, leading=9, textColor=MUTED),
    "caption": ParagraphStyle("caption", fontName="Inter-Medium", fontSize=8.8, leading=11.6, textColor=black),
    "captionMuted": ParagraphStyle("captionMuted", fontName="Inter", fontSize=8.2, leading=11, textColor=MUTED),
}


class Rule(Flowable):
    """A horizontal rule across the given width: black (section) or hairline (row)."""

    def __init__(self, width: float, weight: float = 0.8, color=black, space_before: float = 0, space_after: float = 0):
        super().__init__()
        self.width, self.weight, self.color = width, weight, color
        self.spaceBefore, self.spaceAfter = space_before, space_after

    def wrap(self, *_):
        return self.width, self.weight

    def draw(self):
        self.canv.setStrokeColor(self.color)
        self.canv.setLineWidth(self.weight)
        self.canv.line(0, self.weight / 2, self.width, self.weight / 2)


class Picture(Flowable):
    """A photo cropped to fill a box (object-fit: cover), on a light surface."""

    def __init__(self, path: Path, width: float, height: float, max_px: int = 1400, contain: bool = False):
        super().__init__()
        self.width, self.height, self.contain = width, height, contain
        self.reader = ImageReader(prepare_image(path, None if contain else width / height, max_px))

    def wrap(self, *_):
        return self.width, self.height

    def draw(self):
        if self.contain:
            iw, ih = self.reader.getSize()
            scale = min(self.width / iw, self.height / ih)
            w, h = iw * scale, ih * scale
            self.canv.drawImage(self.reader, 0, 0, w, h)  # bottom-left, captions sit right under
            return
        self.canv.setFillColor(SURFACE)
        self.canv.rect(0, 0, self.width, self.height, stroke=0, fill=1)
        self.canv.drawImage(self.reader, 0, 0, self.width, self.height)


def prepare_image(path: Path, ratio: float | None, max_px: int) -> io.BytesIO:
    """Crop to the box's ratio around the centre, scale down, save as JPEG."""
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    w, h = im.size
    if ratio is None:
        pass
    elif w / h > ratio:
        nw = round(h * ratio)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = round(w / ratio)
        im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im.thumbnail((max_px, max_px), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=86, optimize=True, progressive=True)
    buf.seek(0)
    return buf


class NumberedCanvas(pdfcanvas.Canvas):
    """Draws the running footer with "page n / total" once all pages are known."""

    doc_title = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._pages = []

    def showPage(self):
        self._pages.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._pages)
        for state in self._pages:
            self.__dict__.update(state)
            self.draw_footer(total)
            super().showPage()
        super().save()

    def draw_footer(self, total: int):
        y = MARGIN_BOTTOM - 10 * mm
        self.setStrokeColor(black)
        self.setLineWidth(0.6)
        self.line(MARGIN_X, y + 4.2 * mm, PAGE_W - MARGIN_X, y + 4.2 * mm)
        self.setFont("Inter-Medium", 7.2)
        self.setFillColor(black)
        self.drawString(MARGIN_X, y, NAME.upper())
        self.setFillColor(MUTED)
        self.drawString(MARGIN_X + 34 * mm, y, self.doc_title.upper())
        self.drawCentredString(PAGE_W / 2 + 18 * mm, y, WEB)
        self.drawRightString(PAGE_W - MARGIN_X, y, f"{self._pageNumber} / {total}")


def build(filename: str, title: str, subject: str, story: list):
    path = OUT / filename
    doc = BaseDocTemplate(
        str(path),
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title=f"{NAME} — {title}",
        author=NAME,
        subject=subject,
        creator=WEB,
    )
    frame = Frame(MARGIN_X, MARGIN_BOTTOM, CONTENT_W, PAGE_H - MARGIN_TOP - MARGIN_BOTTOM, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id="p", frames=[frame])])

    class C(NumberedCanvas):
        doc_title = title

    doc.build(story, canvasmaker=C)
    return path


def masthead(doc_title: str, extra: list | None = None) -> list:
    """Name, document title and contacts, closed by a black rule."""
    contact = Paragraph(f"{esc(EMAIL)}  ·  Instagram {esc(INSTAGRAM)}  ·  {WEB}", S["bodyMuted"])
    parts = [
        tracked(doc_title, S["doc"]),
        Spacer(1, 3 * mm),
        Paragraph(esc(NAME), S["name"]),
        Spacer(1, 2.5 * mm),
    ]
    parts += extra or []
    parts += [contact, Spacer(1, 12 * mm)]
    return parts


class Tracked(Flowable):
    """One line of uppercase text with letter spacing, like the site's .label."""

    def __init__(self, text: str, style: ParagraphStyle, tracking: float = 0.9):
        super().__init__()
        self.text, self.style, self.tracking = text.upper(), style, tracking

    def wrap(self, avail_w, _):
        self.width = avail_w
        return avail_w, self.style.leading

    def draw(self):
        t = self.canv.beginText(0, self.style.leading - self.style.fontSize)
        t.setFont(self.style.fontName, self.style.fontSize)
        t.setFillColor(self.style.textColor)
        t.setCharSpace(self.tracking)
        t.textOut(self.text)
        self.canv.drawText(t)


def tracked(text: str, style: ParagraphStyle) -> Flowable:
    return Tracked(text, style)


def two_col(left, right_flowables: list, top_rule: bool = True) -> list:
    """A section like the site's: label on the left, content on the right, black rule above."""
    t = Table(
        [[left, right_flowables]],
        colWidths=[LEFT_COL, RIGHT_COL],
        style=TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        ),
    )
    t.splitByRow = 1
    if not top_rule:
        return [t]
    return [KeepTogether([Rule(CONTENT_W, 0.8, space_after=3.2 * mm), t])] if t.wrap(CONTENT_W, PAGE_H)[1] < 120 * mm else [CondPageBreak(40 * mm), Rule(CONTENT_W, 0.8, space_after=3.2 * mm), t]


def section_label(text: str) -> Paragraph:
    return tracked(text, S["label"])


# ---------- CV ----------

def cv_rows_table(rows: list[dict]) -> Table:
    data = []
    for r in rows:
        cell = [Paragraph(esc(r["title"]), S["row"])]
        if r.get("note"):
            cell.append(Paragraph(esc(r["note"]), S["rowNote"]))
        data.append([Paragraph(esc(r.get("year") or ""), S["year"]), cell])
    t = Table(data, colWidths=[16 * mm, RIGHT_COL - 16 * mm])
    style = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2.6 * mm),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.6 * mm),
        ("TOPPADDING", (0, 0), (-1, 0), 0),
    ]
    for i in range(len(data) - 1):
        style.append(("LINEBELOW", (0, i), (-1, i), 0.4, HAIR))
    t.setStyle(TableStyle(style))
    return t


def make_cv():
    story = masthead("Artist CV", [Paragraph(esc(ARTIST["born"]), S["lead"]), Spacer(1, 2.5 * mm)])
    for part in ARTIST["cv"]:
        block = two_col(section_label(part["title"]), [cv_rows_table(part["rows"])])
        story += [CondPageBreak(30 * mm), *block, Spacer(1, 8 * mm)]
    story += [CondPageBreak(30 * mm), *two_col(section_label("Media and processes"), [Paragraph(esc(ARTIST["media"]), S["body"])])]
    return build("Vadim-Pugin_Artist-CV.pdf", "Artist CV", "Exhibitions, residencies, talks, memberships and education", story)


# ---------- Bio ----------

def make_bio():
    story = masthead("Bio")
    story += [Paragraph(esc(ARTIST["shortBio"]), S["lead"]), Spacer(1, 10 * mm)]
    long_bio = []
    for p in SITE["bio"]:
        long_bio += [Paragraph(esc(p), S["body"]), Spacer(1, 3.2 * mm)]
    story += two_col(section_label("Long bio"), long_bio)
    story += [Spacer(1, 6 * mm)]
    statement = []
    for p in [p for p in SITE["statement"].split("\n\n") if p.strip()]:
        statement += [Paragraph(esc(p.strip()), S["body"]), Spacer(1, 3.2 * mm)]
    story += two_col(section_label("Statement"), statement)
    return build("Vadim-Pugin_Bio.pdf", "Bio", "Short and long biography and artist statement", story)


# ---------- Catalog ----------

def catalog_entries() -> list[tuple[dict, dict]]:
    works = {w["id"]: w for w in SITE["works"]}
    return [(entry, works[entry["id"]]) for entry in ARTIST["catalog"] if entry["id"] in works]


def facts(entry: dict, work: dict, number: int | None = None) -> list:
    out = []
    if number is not None:
        out += [Paragraph(f"{number:02d}", S["num"]), Spacer(1, 1.6 * mm)]
    title = esc(work["title"])
    if entry.get("year"):
        title += f'<font name="Inter" color="#6b6b6b">, {esc(entry["year"])}</font>'
    out += [Paragraph(title, S["workTitle"]), Spacer(1, 2.4 * mm)]
    if entry.get("materials"):
        out.append(Paragraph(esc(entry["materials"]), S["fact"]))
    if entry.get("size"):
        out += [Spacer(1, 1 * mm), Paragraph(esc(entry["size"]), S["factMuted"])]
    return out


def make_catalog():
    intro = "Selected works with year, materials and dimensions. Images in print resolution and further details on request."
    story = masthead("Catalog of works", [Paragraph(esc(intro), S["body"]), Spacer(1, 2 * mm)])
    img = 62 * mm
    for i, (entry, work) in enumerate(catalog_entries(), start=1):
        row = Table(
            [[Picture(ROOT / "public" / work["featuredImage"].lstrip("/"), img, img), facts(entry, work, i)]],
            colWidths=[img + 8 * mm, CONTENT_W - img - 8 * mm],
            style=TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ]
            ),
        )
        story.append(KeepTogether([Rule(CONTENT_W, 0.8 if i == 1 else 0.4, black if i == 1 else HAIR, space_after=5 * mm), row, Spacer(1, 6 * mm)]))
    return build("Vadim-Pugin_Catalog.pdf", "Catalog of works", "Works with year, materials and dimensions", story)


# ---------- Press kit ----------

def make_press():
    intro = "Bio, statement, images and contacts for writing about the work. Please credit images as “Courtesy of the artist”."
    story = masthead("Press kit", [Paragraph(esc(intro), S["body"]), Spacer(1, 2 * mm)])
    story += two_col(section_label("Short bio"), [Paragraph(esc(ARTIST["shortBio"]), S["lead"])])
    story += [Spacer(1, 10 * mm)]
    statement = []
    for p in [p for p in SITE["statement"].split("\n\n") if p.strip()]:
        statement += [Paragraph(esc(p.strip()), S["body"]), Spacer(1, 3.2 * mm)]
    story += [CondPageBreak(60 * mm), *two_col(section_label("Statement"), statement)]
    story += [Spacer(1, 6 * mm)]
    story += two_col(
        section_label("Contacts"),
        [Paragraph(f"{esc(EMAIL)}<br/>Instagram {esc(INSTAGRAM)}<br/>{WEB}/press", S["body"])],
    )

    # Images: two per row, only works whose caption is complete
    ready = [(e, w) for e, w in catalog_entries() if e.get("year") and e.get("materials") and e.get("size")][:8]
    story += [PageBreak(), tracked("Images", S["label"]), Spacer(1, 3 * mm), Rule(CONTENT_W, 0.8), Spacer(1, 6 * mm)]
    gap = 8 * mm
    cw = (CONTENT_W - gap) / 2
    ch = cw
    for k in range(0, len(ready), 2):
        cells = []
        for entry, work in ready[k : k + 2]:
            cap = [
                Picture(ROOT / "public" / work["featuredImage"].lstrip("/"), cw, ch, max_px=1800, contain=True),
                Spacer(1, 3 * mm),
                Paragraph(f"{esc(work['title'])}, {esc(entry['year'])}", S["caption"]),
                Paragraph(esc(entry["materials"]), S["captionMuted"]),
                Paragraph(esc(entry["size"]), S["captionMuted"]),
                Paragraph("Courtesy of the artist", S["captionMuted"]),
            ]
            cells.append(cap)
        while len(cells) < 2:
            cells.append("")
        t = Table(
            [cells],
            colWidths=[cw + gap, cw],
            style=TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
                    ("RIGHTPADDING", (0, 0), (0, -1), gap),
                    ("RIGHTPADDING", (1, 0), (1, -1), 0),
                    ("TOPPADDING", (0, 0), (-1, -1), 0),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                ]
            ),
        )
        story += [KeepTogether([t]), Spacer(1, 9 * mm)]
    return build("Vadim-Pugin_Press-Kit.pdf", "Press kit", "Bio, statement, images and contacts", story)


# ---------- DJ rider ----------

def make_rider():
    story = masthead("DJ rider", [Paragraph(f"DJ {esc(DJ['name'])}", S["lead"]), Spacer(1, 2.5 * mm)])
    data = [[Paragraph(esc(r["item"]), S["rowNote"]), Paragraph(esc(r["value"]), S["row"])] for r in DJ["rider"]]
    t = Table(data, colWidths=[30 * mm, RIGHT_COL - 30 * mm])
    style = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2.6 * mm),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.6 * mm),
        ("TOPPADDING", (0, 0), (-1, 0), 0),
    ]
    for i in range(len(data) - 1):
        style.append(("LINEBELOW", (0, i), (-1, i), 0.4, HAIR))
    t.setStyle(TableStyle(style))
    story += two_col(section_label("Technical rider"), [t])
    story += [Spacer(1, 8 * mm)]
    listen = "<br/>".join(f"{esc(l['label'])}: {esc(l['handle'])}" for l in DJ["listen"])
    story += two_col(section_label("Listen"), [Paragraph(listen, S["body"])])
    story += [Spacer(1, 8 * mm)]
    story += two_col(section_label("Booking"), [Paragraph(f"{esc(EMAIL)}<br/>Instagram {esc(INSTAGRAM)}<br/>{WEB}/mozgo", S["body"])])
    return build("Mozgo_DJ-Rider.pdf", "DJ rider", "Technical rider for DJ Mozgo", story)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for make in (make_cv, make_bio, make_catalog, make_press, make_rider):
        p = make()
        print(f"{p.relative_to(ROOT)}  {p.stat().st_size / 1024:.0f} KB")
