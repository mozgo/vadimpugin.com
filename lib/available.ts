/**
 * Works shown on /available. All four panels are the same size, one of them hangs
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
