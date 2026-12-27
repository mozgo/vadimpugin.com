import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WorkDetail } from "@/components/WorkDetail";
import { archiveWorks, currentWorks, site, workHref, type Work } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return site.works.map((work) => ({ id: work.id }));
}

/** The first paragraph that reads as text, shortened for a link preview. */
function summary(work: Work) {
  const paragraph =
    work.description
      .split(/\n\n+/)
      .map((p) => p.trim())
      .find((p) => p.length > 60) ?? work.description;
  return paragraph.length > 200 ? `${paragraph.slice(0, 197).trimEnd()}…` : paragraph;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const work = site.works.find((w) => w.id === id);
  if (!work) return {};
  const title = `${work.title} · Vadim Pugin Art`;
  const description = summary(work);
  const images = work.featuredImage ? [{ url: work.featuredImage, alt: work.title }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: workHref(work.id) },
    openGraph: { title, description, url: workHref(work.id), type: "article", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const work = site.works.find((w) => w.id === id);
  if (!work) notFound();

  // Next and previous follow the same order as the grid the work sits in.
  // The exhibition stands before the 2026 works, as on the homepage.
  const isExhibition = work.id === site.featuredEvent.workId;
  const list = work.section === "archive" ? archiveWorks : currentWorks;
  const index = list.findIndex((w) => w.id === work.id);
  const link = (w: Work | undefined) => (w ? { work: w, href: workHref(w.id) } : null);
  const previous = isExhibition ? null : index === 0 ? null : link(list[index - 1]);
  const next = isExhibition ? link(list[0]) : link(list[index + 1]);
  const position =
    isExhibition || index < 0
      ? null
      : {
          current: String(index + 1).padStart(2, "0"),
          total: String(list.length).padStart(2, "0"),
        };

  return (
    <>
      <Header />
      {/* The work starts flush under the sticky header, its top line hidden behind the header's
          hairline; the scroll margin keeps the header from covering it. */}
      <main className="mx-auto max-w-[1440px] px-4 -mt-px scroll-mt-14 pb-20 sm:px-6 md:scroll-mt-16 md:pb-32 lg:px-10">
        <h1 className="sr-only">{work.title}, a work by {site.artist.name}</h1>
        <WorkDetail
          work={work}
          position={position}
          previous={previous}
          next={next}
          closeHref={work.section === "archive" ? "/archive" : "/#works"}
          scrollOnOpen={false}
        />
      </main>
      <Footer />
    </>
  );
}
