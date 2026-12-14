import djData from "@/data/dj.json";

export type Dj = {
  name: string;
  kicker: string;
  intro: string;
  about: string[];
  styles: string[];
  listen: { label: string; handle: string; href: string }[];
  rider: { item: string; value: string }[];
};

export const dj = djData as Dj;

export const riderPdf = "/downloads/Mozgo_DJ-Rider.pdf";
