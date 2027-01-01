import type { AvailableWork } from "@/lib/available";

/**
 * Works shown on /in-progress, laid out as on /available. A work may have no year, materials or
 * text yet: what is empty is not shown. Every work here opens on a click.
 */
export const worksInProgress: AvailableWork[] = [
  {
    id: "sniffer",
    title: "Sniffer",
    year: "2027",
    medium: "Glazed porcelain and stoneware",
    size: "41.5 × 24.5 × 7 cm (16.3 × 9.6 × 2.8 in)",
    description: "",
    featuredImage: "/works/in-progress/sniffer.jpg",
    images: ["/works/in-progress/sniffer.jpg"],
    videos: [],
    section: "2026",
  },
  {
    id: "cartouche",
    // A no-break space keeps "(in progress)" on one line in the large title.
    title: "Cartouche (in\u00a0progress)",
    year: "2027",
    medium: "Porcelain, transparent glaze",
    size: "36 × 46 × 6 cm (14.2 × 18.1 × 2.4 in)",
    // The largest of these works: its card takes two columns.
    wide: true,
    note: "Part 1 of 2. Frontal part is coming.",
    description: "",
    featuredImage: "/works/in-progress/cartouche.jpg",
    images: ["/works/in-progress/cartouche.jpg"],
    videos: [],
    section: "2026",
  },
  {
    id: "pink-noise",
    title: "Pink Noise",
    year: "2027",
    medium: "Porcelain and earthenware, glazes",
    size: "22 × 22.5 × 12.5 cm (8.7 × 8.9 × 4.9 in)",
    description: "",
    featuredImage: "/works/in-progress/pink-noise.jpg",
    images: [
      "/works/in-progress/pink-noise.jpg",
      "/works/in-progress/pink-noise-top.jpg",
      "/works/in-progress/pink-noise-side.jpg",
    ],
    videos: [],
    section: "2026",
  },
  {
    id: "loophole",
    title: "Loophole",
    year: "2027",
    medium: "Glazed porcelain, optical glass, granite",
    size: "30 × 40 × 5 cm (11.8 × 15.7 × 2 in)",
    note: "Engraving and more ceramic parts are coming.",
    description: "",
    featuredImage: "/works/in-progress/loophole.jpg",
    images: ["/works/in-progress/loophole.jpg"],
    videos: [],
    section: "2026",
  },
  {
    id: "armida",
    title: "Armida",
    year: "2027",
    medium: "Glazed porcelain and polished steel",
    size: "30 × 32 × 19 cm (11.8 × 12.6 × 7.5 in)",
    description: "",
    featuredImage: "/works/in-progress/armida.jpg",
    images: ["/works/in-progress/armida.jpg"],
    videos: [],
    section: "2026",
  },
  {
    id: "young-chimera",
    title: "Young Chimera",
    year: "2027",
    medium: "Glazed porcelain and painted polymer",
    size: "14.5 × 12 × 18 cm (5.7 × 4.7 × 7.1 in)",
    description: "",
    featuredImage: "/works/in-progress/young-chimera.jpg",
    images: ["/works/in-progress/young-chimera.jpg"],
    videos: [],
    section: "2026",
  },
];
