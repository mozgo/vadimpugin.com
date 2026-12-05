import siteData from "@/data/site.json";

export type Work = {
  id: string;
  title: string;
  description: string;
  featuredImage: string | null;
  images: string[];
  videos: string[];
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
    workId: string;
  };
  works: Work[];
};

export const site = siteData as SiteData;

export const navItems = [
  { id: "works", label: "Works" },
  { id: "statement", label: "Statement" },
  { id: "bio", label: "Bio" },
  { id: "tools", label: "Tools" },
  { id: "contacts", label: "Contacts" },
] as const;

export const tools = {
  url: "https://tools.vadimpugin.com/",
  items: [
    {
      name: "Tessellator",
      url: "https://tools.vadimpugin.com/tessellator/",
      description:
        "Draw one tile that locks with copies of itself, then turn the pattern into laser cuts, 3D prints, porcelain tiles, lit rooms and looping video.",
      makes: "Laser SVG · STL · Ceramic PDF · Video",
    },
  ],
};
