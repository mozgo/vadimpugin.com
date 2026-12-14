import processData from "@/data/process.json";
import writingsData from "@/data/writings.json";
import { essay, type EssayImage } from "@/lib/essay";

export type TalkBlock =
  | { type: "p" | "closing"; text: string }
  | { type: "figure"; images: EssayImage[] };

export type Talk = {
  slug: string;
  title: string;
  kind: string;
  author: string;
  date: string;
  place: string;
  summary: string;
  hero: EssayImage;
  sections: { title: string; blocks: TalkBlock[] }[];
};

export const talks = (writingsData as { talks: Talk[] }).talks;

export function talkBySlug(slug: string) {
  const talk = talks.find((t) => t.slug === slug);
  if (!talk) throw new Error(`No talk ${slug}`);
  return talk;
}

export const studioPhotos = (processData as { studio: EssayImage[] }).studio;

/** Everything on /writings, newest first. Articles and interviews go here too once there are any. */
export const writings = [
  ...talks.map((t) => ({
    href: `/writings/${t.slug}`,
    kind: t.kind,
    title: t.title,
    meta: `${t.date} · ${t.place}`,
    summary: t.summary,
    image: t.hero,
  })),
  {
    href: "/essay",
    kind: essay.kicker,
    title: essay.title,
    meta: `${essay.readingMinutes} min read`,
    summary: essayLead(),
    image: essay.hero,
  },
];

function essayLead() {
  for (const block of essay.blocks) {
    if (block.type === "lead") return block.text;
  }
  return "";
}
