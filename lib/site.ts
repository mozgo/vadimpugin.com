import siteData from "@/data/site.json";

export type Work = {
  id: string;
  title: string;
  /** Year shown in the caption under the image. */
  year?: string;
  /** Medium (materials) shown in the caption under the image. */
  medium?: string;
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
  { id: "tools", label: "Tools", href: "/#tools" },
  { id: "contacts", label: "Contacts", href: "/#contacts" },
] as const;

export const tools = {
  url: "https://tools.vadimpugin.com/",
  items: [
    {
      name: "Tessellicious!",
      url: "https://tools.vadimpugin.com/tessellicious/",
      description:
        "Draw one tile that locks with copies of itself, like Escher’s birds, then cut it, print it or turn it into porcelain tiles.",
      makes: "SVG · PDF · STL · MP4",
    },
    {
      name: "Dominator",
      url: "https://tools.vadimpugin.com/dominator/",
      description:
        "Build domes from Gaudí’s hanging chains to Shukhov’s steel lattices, then cut them as ribs and rings or print them as a solid.",
      makes: "SVG · STL · OBJ · GLB",
    },
    {
      name: "arkimetry",
      url: "https://tools.vadimpugin.com/arkimetry/",
      description:
        "Turn surfaces, knots, chords and machine parts into precise line work for the laser, crystal engraving or 3D printing.",
      makes: "SVG · DXF · STL · OBJ",
    },
  ],
};
