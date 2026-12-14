import type { Metadata } from "next";

const SITE_URL = "https://www.vadimpugin.com";
const SITE_NAME = "Vadim Pugin Art";

type Image = { url: string; width?: number; height?: number; alt?: string };

/** The site's own card (app/opengraph-image.jpg), for pages without a picture of their own. */
const SITE_CARD: Image = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "The Pan and his Arms by Vadim Pugin: a ceramic mask of Pan lit against a dark wall",
};

/**
 * Title, description and the link preview (Open Graph and X/Twitter card) for one page.
 * Without `image` the preview uses the site's own card.
 */
export function pageMeta({
  path,
  title,
  description,
  image = SITE_CARD,
  type = "website",
}: {
  path: string;
  title: string;
  description: string;
  image?: Image;
  type?: "website" | "article" | "profile";
}): Metadata {
  const fullTitle = `${title} · ${SITE_NAME}`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      title: fullTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: SITE_NAME,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.url],
    },
  };
}
