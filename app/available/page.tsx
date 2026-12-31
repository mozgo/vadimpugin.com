import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import {
  availableCaption,
  availableSize,
  availableWorks,
  showRows,
  type AvailableWork,
  type ShowWork,
} from "@/lib/available";
import { site } from "@/lib/site";

const title = "Available · Vadim Pugin Art";
const description =
  "Available works by Vadim Pugin: porcelain panels made in Jingdezhen and works from the exhibition The Walled Garden.";
const preview = availableWorks.find((work) => work.id === "hydra")!.image;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/available" },
  openGraph: {
    title,
    description,
    url: "/available",
    type: "website",
    images: [{ url: preview.src, alt: preview.alt, width: preview.width, height: preview.height }],
  },
  twitter: { card: "summary_large_image", title, description, images: [preview.src] },
};

/** Where a column is narrow, the inches move to the next line as one piece. */
function Size({ value }: { value: string }) {
  const [cm, inches] = value.split(" (");
  return (
    <>
      {cm} <span className="whitespace-nowrap">({inches}</span>
    </>
  );
}

function AvailableCard({ work }: { work: AvailableWork }) {
  const horizontal = work.orientation === "horizontal";

  return (
    // The horizontal panel takes two columns with its text in the third, so on
    // a wide screen all the panels are seen at the same scale.
    <article
      aria-labelledby={`${work.id}-title`}
      className={horizontal ? "md:col-span-3 md:grid md:grid-cols-3 md:gap-x-6" : ""}
    >
      <Image
        src={work.image.src}
        alt={work.image.alt}
        width={work.image.width}
        height={work.image.height}
        className={horizontal ? "md:col-span-2 md:self-start" : ""}
        style={{ width: "100%", height: "auto" }}
        sizes={
          horizontal
            ? "(max-width: 768px) 100vw, (max-width: 1024px) 66vw, 50vw"
            : "(max-width: 768px) 100vw, (max-width: 1024px) 33vw, 25vw"
        }
        loading={horizontal ? "lazy" : "eager"}
      />
      <div className={horizontal ? "mt-3 md:mt-0" : "mt-3"}>
        <h2
          id={`${work.id}-title`}
          className="text-[1.0625rem] font-medium leading-snug"
        >
          {work.title}
        </h2>
        <p className="mt-0.5 text-[0.875rem] leading-snug text-muted">{availableCaption}</p>
        <p className="text-[0.875rem] leading-snug tabular-nums text-muted">
          <Size value={availableSize(work)} />
        </p>
        <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-black/75">
          {work.text}
        </p>
      </div>
    </article>
  );
}

function ShowCard({ work, frame }: { work: ShowWork; frame: number }) {
  return (
    <article aria-labelledby={`${work.id}-title`}>
      <div
        className="md:flex md:aspect-[var(--frame)] md:items-end"
        style={{ "--frame": frame.toFixed(4) } as CSSProperties}
      >
        <Image
          src={`/works/available/${work.id}.jpg`}
          alt={work.alt}
          {...work.image}
          style={{ width: "100%", height: "auto" }}
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 33vw, 25vw"
        />
      </div>
      <h3 id={`${work.id}-title`} className="mt-3 text-[1.0625rem] font-medium leading-snug">
        {work.title}
      </h3>
      <p className="mt-0.5 text-[0.875rem] leading-snug text-muted">
        {work.year}, {work.medium}
      </p>
      <p className="text-[0.875rem] leading-snug tabular-nums text-muted">
        <Size value={work.size} />
      </p>
      {work.text.length > 0 && (
        <div className="mt-3 max-w-[46ch] space-y-3 text-[0.9375rem] leading-relaxed text-black/75">
          {work.text.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </div>
      )}
    </article>
  );
}

export default function AvailablePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 md:pt-6 lg:px-10">
        <div className="grid gap-y-8 border-t border-black pb-20 pt-5 md:gap-y-12 md:pb-32 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-3">
            <h1 className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.5rem]">
              Available
            </h1>
            <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-black/75">
              Four panels in glazed porcelain, made in Jingdezhen, and works from the exhibition{" "}
              {site.featuredEvent.title}. To ask about a work, write to{" "}
              <a href={`mailto:${site.contacts.email}`} className="text-link break-words text-black">
                {site.contacts.email}
              </a>
              .
            </p>
          </div>

          <div className="grid gap-x-6 gap-y-12 md:grid-cols-3 md:gap-y-16 lg:col-span-9">
            {availableWorks.map((work) => (
              <AvailableCard key={work.id} work={work} />
            ))}
          </div>
        </div>

        <section
          aria-labelledby="show-title"
          className="grid gap-y-8 border-t border-black pb-20 pt-5 md:gap-y-12 md:pb-32 lg:grid-cols-12 lg:gap-x-6"
        >
          <div className="lg:col-span-3">
            <h2
              id="show-title"
              className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.5rem]"
            >
              {site.featuredEvent.title}
            </h2>
            <p className="label mt-3 text-muted">{site.featuredEvent.subtitle}</p>
          </div>

          <div className="grid gap-x-6 gap-y-12 md:grid-cols-3 md:gap-y-16 lg:col-span-9">
            {showRows.flatMap((row) =>
              row.works.map((work) => <ShowCard key={work.id} work={work} frame={row.frame} />),
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
