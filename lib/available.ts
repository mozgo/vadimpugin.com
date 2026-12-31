import { site } from "@/lib/site";

/**
 * Works shown on /available: four porcelain panels, then the works from the exhibition
 * The Walled Garden that are still for sale. All four panels are the same size, one of them hangs
 * horizontally: change the size here and it changes for every work. Height goes first,
 * as in the other works on the site.
 */
const year = "2026";
const medium = "Glazed porcelain";
const sizes = {
  vertical: "60 × 30 cm (23.6 × 11.8 in)",
  horizontal: "30 × 60 cm (11.8 × 23.6 in)",
};

export type AvailableWork = {
  id: string;
  title: string;
  orientation: keyof typeof sizes;
  image: { src: string; alt: string; width: number; height: number };
  text: string;
};

export const availableCaption = `${year}, ${medium}`;
export const availableSize = (work: AvailableWork) => sizes[work.orientation];

const vertical = { width: 860, height: 1720 };
const horizontal = { width: 1840, height: 920 };

export const availableWorks: AvailableWork[] = [
  {
    id: "lichen",
    title: "Lichen",
    orientation: "vertical",
    image: {
      src: "/works/available/lichen.jpg",
      alt: "Lichen: a vertical porcelain panel, a rough mauve crust spreading over green glaze",
      ...vertical,
    },
    text: "A mauve crust creeps across green glaze, the way lichen takes over a garden wall. No one planted it, and no one saw it arrive. The digital garden is overgrown in the same way, slowly and by itself, until the growth and the wall become one surface.",
  },
  {
    id: "terms-of-service",
    title: "Terms of Service",
    orientation: "vertical",
    image: {
      src: "/works/available/terms-of-service.jpg",
      alt: "Terms of Service: a vertical porcelain panel, cream marks like loose letters on a reddish-brown ground",
      ...vertical,
    },
    text: "Cream marks are scattered over a reddish-brown ground like letters of an unknown script. Every walled garden has its small print, and no one reads it. Here the clauses have come loose from the page: they still look like law, but no one can say what they agreed to.",
  },
  {
    id: "incognito",
    title: "Incognito",
    orientation: "vertical",
    image: {
      src: "/works/available/incognito.jpg",
      alt: "Incognito: a vertical porcelain panel, thin cream lines suggesting a lady in a wig and gown on dark brown glaze",
      ...vertical,
    },
    text: "Thin cream lines draw a lady in a wig and a wide gown, almost dissolved into the dark glaze. She is a courtier who walks the garden unrecognized, and also the browser window that promises the same. The dark hides her face, but the outline remains.",
  },
  {
    id: "hydra",
    title: "Hydra",
    orientation: "horizontal",
    image: {
      src: "/works/available/hydra.jpg",
      alt: "Hydra: a horizontal porcelain panel, a yellow creature with five heads on white glaze",
      ...horizontal,
    },
    text: "Five yellow heads rise from a single body, each with an eye of its own. They behave like the agents of one system: every head seems to act for itself, yet all of them feed the same creature. Turn away from one, and another is already looking at you.",
  },
];

export type ShowWork = {
  id: string;
  title: string;
  year: string;
  medium: string;
  size: string;
  image: { width: number; height: number };
  alt: string;
  /** Texts the site already has for the work; the others have none yet. */
  text: string[];
};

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

const operaMedium = "Painted polymer, glass, mirror, glazed ceramic";
const operaSize = "27.9 × 27.9 × 27.9 cm (11 × 11 × 11 in)";
const headhunterSize = "21.6 × 21.6 × 1.3 cm (8.5 × 8.5 × 0.5 in)";

/**
 * Rows of three. `frame` is the width to height ratio of the tallest photo in the row: every
 * photo stands at the bottom of a frame of that shape, so the captions of a row share one line.
 */
export const showRows: { frame: number; works: ShowWork[] }[] = [
  {
    frame: 671 / 1190,
    works: [
      {
        id: "the-pan",
        title: "The Pan and his Arms",
        year: "2025",
        medium: "Glazed stoneware, computer, four screens, sound system, steel, acrylic and wood",
        size: "185.4 × 213.4 × 119.4 cm (73 × 84 × 47 in)",
        image: { width: 980, height: 1187 },
        alt: "The Pan and his Arms: a horned ceramic figure on steel legs with four flowers around it",
        text: siteText("the-pan-and-his-arms"),
      },
      {
        id: "the-gatekeeper",
        title: "The Gatekeeper",
        year: "2026",
        medium: "Glazed stoneware, glass, mirror, cotton",
        size: "73.7 × 61 × 15.2 cm (29 × 24 × 6 in)",
        image: { width: 671, height: 1190 },
        alt: "The Gatekeeper: a pale ceramic mascaron with four red flowers and long cotton ribbons",
        text: siteText("the-gatekeeper"),
      },
      {
        id: "fold",
        title: "Fold",
        year: "2025",
        medium: "Glazed 3D-printed ceramic, hand-built stoneware, tin",
        size: "33 × 27.9 × 30.5 cm (13 × 11 × 12 in)",
        image: { width: 740, height: 896 },
        alt: "Fold: turquoise ceramic folds set in a dark thorned form",
        text: siteText("fold"),
      },
    ],
  },
  {
    frame: 691 / 836,
    works: [
      {
        id: "supreme-misleader",
        title: "Supreme Misleader",
        year: "2026",
        medium: "Glazed ceramic, glass",
        size: "40.6 × 35.6 × 24.1 cm (16 × 14 × 9.5 in)",
        image: { width: 762, height: 688 },
        alt: "Supreme Misleader: a blue ceramic mask with a long nose over pale spikes",
        text: siteText("supreme-misleader"),
      },
      {
        id: "profiling",
        title: "Profiling",
        year: "2026",
        medium: "Glazed ceramic, glass, mirror, steel",
        size: "43.2 × 38.1 × 17.8 cm (17 × 15 × 7 in)",
        image: { width: 818, height: 738 },
        alt: "Profiling: white ceramic rays with steel balls around a glass lens",
        text: siteText("profiling"),
      },
      {
        id: "vera-effigies",
        title: "Vera Effigies",
        year: "2026",
        medium: "Glazed ceramic",
        size: "39.4 × 25.4 × 2.5 cm (15.5 × 10 × 1 in)",
        image: { width: 691, height: 836 },
        alt: "Vera Effigies: a yellow face at the center of a pale diamond-shaped relief",
        text: [],
      },
    ],
  },
  {
    frame: 710 / 728,
    works: [
      {
        id: "act-1-emulation",
        title: "Act 1: Emulation",
        year: "2026",
        medium: operaMedium,
        size: operaSize,
        image: { width: 677, height: 694 },
        alt: "Act 1: Emulation: a cream openwork frame around a dark star with a pale lens",
        text: actText("Emulation"),
      },
      {
        id: "act-2-sublimation",
        title: "Act 2: Sublimation",
        year: "2026",
        medium: operaMedium,
        size: operaSize,
        image: { width: 710, height: 728 },
        alt: "Act 2: Sublimation: a cream openwork frame around a dark figure with a glass sphere",
        text: actText("Sublimation"),
      },
      {
        id: "act-3-subversion",
        title: "Act 3: Subversion",
        year: "2026",
        medium: operaMedium,
        size: operaSize,
        image: { width: 679, height: 696 },
        alt: "Act 3: Subversion: a cream openwork frame around a dark curved creature",
        text: actText("Subversion"),
      },
    ],
  },
  {
    frame: 1195 / 1545,
    works: [
      {
        id: "chimera",
        title: "Chimera",
        year: "2026",
        medium: "Glazed porcelain",
        size: "29.2 × 29.2 × 1.3 cm (11.5 × 11.5 × 0.5 in)",
        image: { width: 1195, height: 1545 },
        alt: "Chimera: a blue horned mask on a brown relief",
        text: [],
      },
      {
        id: "match",
        title: "Match",
        year: "2026",
        medium: "Glazed stoneware",
        size: "27.9 × 27.9 × 1.3 cm (11 × 11 × 0.5 in)",
        image: { width: 1194, height: 1540 },
        alt: "Match: a dark bronze-colored square relief with pointed corners",
        text: [],
      },
      {
        id: "kepos",
        title: "Kepos",
        year: "2026",
        medium: "Glazed porcelain",
        size: "25.4 × 21.6 × 1.3 cm (10 × 8.5 × 0.5 in)",
        image: { width: 1195, height: 1545 },
        alt: "Kepos: a relief of a white tree with a green crown among brown leaves",
        text: [],
      },
    ],
  },
  {
    frame: 1085 / 1373,
    works: [
      {
        id: "headhunter-1",
        title: "Headhunter I",
        year: "2026",
        medium: "Glazed porcelain",
        size: headhunterSize,
        image: { width: 1085, height: 1373 },
        alt: "Headhunter I: an amber square relief with a dark insect head at its center",
        text: [],
      },
      {
        id: "headhunter-2",
        title: "Headhunter II",
        year: "2026",
        medium: "Glazed porcelain",
        size: headhunterSize,
        image: { width: 1060, height: 1342 },
        alt: "Headhunter II: a blue square relief with an insect head at its center",
        text: [],
      },
      {
        id: "headhunter-3",
        title: "Headhunter III",
        year: "2026",
        medium: "Glazed porcelain",
        size: headhunterSize,
        image: { width: 1049, height: 1328 },
        alt: "Headhunter III: a reddish-brown square relief with an insect head at its center",
        text: [],
      },
    ],
  },
];
