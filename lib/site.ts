import imageSizes from "@/data/image-sizes.json";
import siteData from "@/data/site.json";

export type Work = {
  id: string;
  title: string;
  /** Year shown in the caption under the image. */
  year?: string;
  /** Medium (materials) shown in the caption under the image. */
  medium?: string;
  /** Size, for a work whose description has no label line to read it from. */
  size?: string;
  description: string;
  featuredImage: string | null;
  images: string[];
  videos: string[];
  /** "2026" works are on the homepage; "archive" works only on /archive. */
  section: "2026" | "archive";
};

export type Exhibition = {
  year: string;
  title: string;
  venue: string;
  note: string;
};

export type SiteData = {
  artist: {
    name: string;
    tagline: string;
    intro: string;
  };
  statement: string;
  bio: string[];
  contacts: {
    email: string;
    instagram: string;
    tiktok: string;
  };
  featuredEvent: {
    title: string;
    subtitle: string;
    description: string;
    image: string | null;
    imageAlt: string;
    imageWidth: number;
    imageHeight: number;
    workId: string;
  };
  exhibitions: Exhibition[];
  works: Work[];
};

export const site = siteData as SiteData;

export const currentWorks = site.works.filter(
  (work) => work.section === "2026" && work.id !== site.featuredEvent.workId,
);

export const archiveWorks = site.works.filter(
  (work) => work.section === "archive",
);

export const featuredWork =
  site.works.find((work) => work.id === site.featuredEvent.workId) ?? null;

/**
 * Main menu. Items with an `id` are sections of the homepage; the others are
 * pages of their own.
 */
export const navItems = [
  { id: "works", label: "Works", href: "/#works" },
  { id: null, label: "Archive", href: "/archive" },
  { id: null, label: "Essay", href: "/essay" },
  { id: "statement", label: "Statement", href: "/#statement" },
  { id: "bio", label: "Bio", href: "/#bio" },
  { id: "contacts", label: "Contacts", href: "/#contacts" },
] as const;

/** The address of a work's own page. */
export const workHref = (id: string) => `/works/${id}`;

/** The photo's real size, measured by scripts/image-sizes.mjs. */
export function imageSize(path: string) {
  const [width, height] = (imageSizes as unknown as Record<string, [number, number]>)[path] ?? [
    1600, 2000,
  ];
  return { width, height };
}
