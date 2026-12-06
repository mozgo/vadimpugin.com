import essayData from "@/data/essay.json";

export type EssayImage = {
  src: string;
  caption: string;
  width: number;
  height: number;
};

export type EssayBlock =
  | { type: "lead" | "p" | "big" | "closing"; text: string }
  | { type: "figure"; layout: "single" | "pair" | "wide"; images: EssayImage[] };

export type Essay = {
  title: string;
  kicker: string;
  author: string;
  hero: EssayImage;
  readingMinutes: number;
  blocks: EssayBlock[];
};

export const essay = essayData as Essay;
