import type { AvailableWork } from "@/lib/available";

/**
 * Works shown on /in-progress, laid out as on /available. A work may have no year, materials or
 * text yet: what is empty is not shown, and a card with no text and one photo has nothing to open.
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
    id: "pink-noise",
    title: "Pink Noise",
    year: "2027",
    medium: "Porcelain and earthenware",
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
    id: "young-chimera",
    title: "Young Chimera",
    year: "2027",
    medium: "Porcelain and painted polymer",
    size: "14.5 × 12 × 18 cm (5.7 × 4.7 × 7.1 in)",
    description: "",
    featuredImage: "/works/in-progress/young-chimera.jpg",
    images: ["/works/in-progress/young-chimera.jpg"],
    videos: [],
    section: "2026",
  },
];
