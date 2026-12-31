import type { AvailableWork } from "@/lib/available";

/**
 * Works shown on /in-progress, laid out as on /available. A work may have no year, materials or
 * text yet: what is empty is not shown, and a card with no text has nothing to open.
 */
export const worksInProgress: AvailableWork[] = [
  {
    id: "sniffer",
    title: "Sniffer",
    size: "41.5 × 24.5 cm (16.3 × 9.6 in)",
    description: "",
    featuredImage: "/works/in-progress/sniffer.jpg",
    images: ["/works/in-progress/sniffer.jpg"],
    videos: [],
    section: "2026",
  },
];
