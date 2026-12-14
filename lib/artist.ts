import artistData from "@/data/artist.json";
import { site, type Work } from "@/lib/site";

export type CvRow = { year?: string; title: string; note?: string };
export type CvPart = { id: string; title: string; rows: CvRow[] };

type CatalogSource = { id: string; year: string; materials: string; size: string };

export type CatalogEntry = {
  work: Work;
  year: string;
  materials: string;
  size: string;
  /** Which of year, materials and size are still unknown. */
  missing: string[];
};

export const artist = artistData as {
  born: string;
  shortBio: string;
  cv: CvPart[];
  media: string;
  catalog: CatalogSource[];
};

/** The works for curators: the catalog's order, each with its facts. */
export const catalog: CatalogEntry[] = artist.catalog.flatMap((entry) => {
  const work = site.works.find((w) => w.id === entry.id);
  if (!work) return [];
  const missing = [
    entry.year ? null : "year",
    entry.materials ? null : "materials",
    entry.size ? null : "dimensions",
  ].filter((x): x is string => Boolean(x));
  return [{ work, year: entry.year, materials: entry.materials, size: entry.size, missing }];
});

/** The downloadable PDFs, made by scripts/make_pdfs.py from the same data. */
export const downloads = {
  cv: "/downloads/Vadim-Pugin_Artist-CV.pdf",
  bio: "/downloads/Vadim-Pugin_Bio.pdf",
  press: "/downloads/Vadim-Pugin_Press-Kit.pdf",
  catalog: "/downloads/Vadim-Pugin_Catalog.pdf",
} as const;
