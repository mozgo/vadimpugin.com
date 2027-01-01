import { site, type Work } from "@/lib/site";

/**
 * Works shown on /available: the porcelain from Jingdezhen, then the works from the exhibition
 * The Walled Garden that are still for sale, then other works. They are laid out as the works on
 * the homepage.
 */
export type AvailableWork = Work & {
  /** A horizontal panel takes two columns, so all four panels are seen at one scale. */
  wide?: boolean;
  /** A footnote in small type, on the card and in the opened work. */
  note?: string;
};

type Entry = {
  id: string;
  title: string;
  /** The caption shows the year, the materials and the size that are given. */
  year?: string;
  medium?: string;
  size?: string;
  /** What opens on a click; without it the card has nothing to open. */
  text: string[];
  /** The card's photo, when it is not public/works/available/<id>.jpg. */
  photo?: string;
  /** Photos in the opened work. By default the card's own photo. */
  photos?: string[];
  wide?: boolean;
};

function toWork({
  id,
  title,
  year,
  medium,
  size,
  text,
  photo,
  photos,
  wide,
}: Entry): AvailableWork {
  const caption = [year, medium, size].filter(Boolean).join(". ");
  const cardPhoto = photo ?? `/works/available/${id}.jpg`;
  return {
    id,
    title,
    year,
    medium,
    size,
    wide,
    description: text.length ? [caption, ...text].join("\n\n") : "",
    featuredImage: cardPhoto,
    images: photos ?? [cardPhoto],
    videos: [],
    section: "2026",
  };
}

/** A work's text from data/site.json, without its label line (year, materials, size). */
function siteText(id: string) {
  const work = site.works.find((w) => w.id === id);
  if (!work) throw new Error(`No work "${id}" in data/site.json`);
  const paragraphs = work.description.split(/\n\n+/).map((p) => p.trim());
  return work.year && paragraphs[0].startsWith(`${work.year}. `) ? paragraphs.slice(1) : paragraphs;
}

/** The triptych Baroque Opera has one text on the site, with a sentence for each act. */
function actText(act: string) {
  const sentence = siteText("baroque-opera")
    .join(" ")
    .split(/(?<=\.) /)
    .find((s) => s.startsWith(act));
  if (!sentence) throw new Error(`No sentence for "${act}" in data/site.json`);
  return [sentence];
}

/** The photos the site already shows for the work, larger than those in the catalogue. */
function sitePhotos(id: string) {
  return site.works.find((w) => w.id === id)?.images;
}

// All four panels are the same size: change it here and it changes for every one.
// Height goes first, as in the other works on the site.
const panel = {
  year: "2026",
  medium: "Glazed porcelain",
  size: "54.5 × 27.5 × 0.7 cm (21.5 × 10.8 × 0.3 in)",
};
const widePanel = { ...panel, size: "27.5 × 54.5 × 0.7 cm (10.8 × 21.5 × 0.3 in)", wide: true };

export const panels: AvailableWork[] = [
  {
    id: "clearance",
    title: "Clearance",
    year: "2026",
    medium: "Porcelain, optical glass",
    size: "28 × 74 × 9 cm (11 × 29.1 × 3.5 in)",
    // A wide work: Rinaldo's photo is cut to its height, so the two stand level in one row.
    wide: true,
    text: [],
  },
  {
    id: "rinaldo",
    title: "Rinaldo",
    year: "2026",
    medium: "Glazed porcelain, optical glass",
    size: "15 × 25 × 14 cm (5.9 × 9.8 × 5.5 in)",
    text: [],
  },
  {
    // The photo is cut to Hydra's height, so the two stand level in one row.
    id: "onboarding",
    title: "Onboarding",
    year: "2026",
    medium: "Porcelain",
    size: "15 × 15 × 6 cm (5.9 × 5.9 × 2.4 in)",
    text: ["Welcome. Make yourself at home."],
  },
  {
    ...widePanel,
    id: "hydra",
    title: "Hydra",
    text: [
      "No one built this body. It grew in the gaps, where no one was looking.",
    ],
  },
  {
    ...panel,
    id: "lichen",
    title: "Lichen",
    text: [
      "A mauve crust creeps across green glaze, the way lichen takes over a garden wall. No one planted it, and no one saw it arrive. The digital garden is overgrown in the same way, slowly and by itself, until the growth and the wall become one surface.",
    ],
  },
  {
    ...panel,
    id: "incognito",
    title: "Incognito",
    text: [
      "Thin cream lines draw a lady in a wig and a wide gown, almost dissolved into the dark glaze. She is a courtier who walks the garden unrecognized, and also the browser window that promises the same. The dark hides her face, but the outline remains.",
    ],
  },
  {
    ...panel,
    id: "terms-of-service",
    title: "Terms of Service",
    text: [
      "Cream marks are scattered over a reddish-brown ground like letters of an unknown script. Every walled garden has its small print, and no one reads it. Here the clauses have come loose from the page: they still look like law, but no one can say what they agreed to.",
    ],
  },
].map(toWork);

const operaMedium = "Painted polymer, glass, mirror, glazed ceramic";
const operaSize = "27.9 × 27.9 × 27.9 cm (11 × 11 × 11 in)";
const headhunterSize = "21.6 × 21.6 × 1.3 cm (8.5 × 8.5 × 0.5 in)";

export const showWorks: AvailableWork[] = [
  {
    id: "the-pan",
    title: "The Pan and his Arms",
    year: "2025",
    medium: "Glazed stoneware, computer, four screens, sound system, steel, acrylic and wood",
    size: "185.4 × 213.4 × 119.4 cm (73 × 84 × 47 in)",
    text: siteText("the-pan-and-his-arms"),
    // Vadim's rule: the whole Pan is shown only with the speaker columns under his arms.
    photo: "/works/the-pan-and-his-arms/11-pan-and-nymphs-hall.jpg",
    photos: sitePhotos("the-pan-and-his-arms"),
  },
  {
    id: "the-gatekeeper",
    title: "The Gatekeeper",
    year: "2026",
    medium: "Glazed stoneware, glass, mirror, cotton",
    size: "73.7 × 61 × 15.2 cm (29 × 24 × 6 in)",
    text: siteText("the-gatekeeper"),
    photos: sitePhotos("the-gatekeeper"),
  },
  {
    id: "fold",
    title: "Fold",
    year: "2025",
    medium: "Glazed 3D-printed ceramic, hand-built stoneware, tin",
    size: "33 × 27.9 × 30.5 cm (13 × 11 × 12 in)",
    text: siteText("fold"),
    photos: sitePhotos("fold"),
  },
  {
    id: "supreme-misleader",
    title: "Supreme Misleader",
    year: "2026",
    medium: "Glazed ceramic, glass",
    size: "40.6 × 35.6 × 24.1 cm (16 × 14 × 9.5 in)",
    text: siteText("supreme-misleader"),
    photos: sitePhotos("supreme-misleader"),
  },
  {
    id: "profiling",
    title: "Profiling",
    year: "2026",
    medium: "Glazed ceramic, optical glass, mirror, steel",
    size: "43.2 × 38.1 × 17.8 cm (17 × 15 × 7 in)",
    text: siteText("profiling"),
    photos: sitePhotos("profiling"),
  },
  {
    id: "vera-effigies",
    title: "Vera Effigies",
    year: "2026",
    medium: "Glazed ceramic",
    size: "39.4 × 25.4 × 2.5 cm (15.5 × 10 × 1 in)",
    text: [],
  },
  {
    id: "act-1-emulation",
    title: "Act 1: Emulation",
    year: "2026",
    medium: operaMedium,
    size: operaSize,
    text: actText("Emulation"),
    photos: ["/works/baroque-opera/00-act-1-emulation.jpg"],
  },
  {
    id: "act-2-sublimation",
    title: "Act 2: Sublimation",
    year: "2026",
    medium: operaMedium,
    size: operaSize,
    text: actText("Sublimation"),
    photos: ["/works/baroque-opera/01-act-2-sublimation.jpg"],
  },
  {
    id: "act-3-subversion",
    title: "Act 3: Subversion",
    year: "2026",
    medium: operaMedium,
    size: operaSize,
    text: actText("Subversion"),
    photos: ["/works/baroque-opera/02-act-3-subversion.jpg"],
  },
  {
    id: "chimera",
    title: "Chimera",
    year: "2026",
    medium: "Glazed porcelain",
    size: "29.2 × 29.2 × 1.3 cm (11.5 × 11.5 × 0.5 in)",
    text: [],
  },
  {
    id: "match",
    title: "Match",
    year: "2026",
    medium: "Glazed stoneware",
    size: "27.9 × 27.9 × 1.3 cm (11 × 11 × 0.5 in)",
    text: [],
  },
  {
    id: "kepos",
    title: "Kepos",
    year: "2026",
    medium: "Glazed porcelain",
    size: "25.4 × 21.6 × 1.3 cm (10 × 8.5 × 0.5 in)",
    text: [],
  },
  {
    id: "headhunter-1",
    title: "Headhunter I",
    year: "2026",
    medium: "Glazed porcelain",
    size: headhunterSize,
    text: [],
  },
  {
    id: "headhunter-2",
    title: "Headhunter II",
    year: "2026",
    medium: "Glazed porcelain",
    size: headhunterSize,
    text: [],
  },
  {
    id: "headhunter-3",
    title: "Headhunter III",
    year: "2026",
    medium: "Glazed porcelain",
    size: headhunterSize,
    text: [],
  },
].map(toWork);

export const otherWorks: AvailableWork[] = [
  {
    id: "bossware",
    title: "Bossware",
    year: "2026",
    medium: "Glazed porcelain",
    size: "27.5 × 27.5 × 0.6 cm (10.8 × 10.8 × 0.2 in)",
    text: [],
  },
  {
    id: "sea-heart-cradle",
    title: "Sea Heart Cradle",
    year: "2025",
    medium: "Glazed earthenware, sea urchin test, aluminum, LED matrix, microcontroller",
    size: "71 × 60 × 30.5 cm (28 × 24 × 12 in)",
    text: siteText("sea-heart-cradle"),
    photo: "/works/sea-heart-cradle/00-sea-heart-cradle.jpg",
    photos: sitePhotos("sea-heart-cradle"),
  },
].map(toWork);
