"use client";

import { FeaturedEvent } from "@/components/FeaturedEvent";
import { featuredWork, site, type Work } from "@/lib/site";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

function captionLine(work: Work) {
  return [work.year, work.medium].filter(Boolean).join(", ");
}

/**
 * Splits a description into the label line (year, materials, dimensions),
 * when the first paragraph is one, and the text that follows.
 */
function splitDescription(work: Work) {
  const paragraphs = work.description
    .split(/\n\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const hasCaption = Boolean(work.year || work.medium);
  if (hasCaption && paragraphs.length > 1 && paragraphs[0].length <= 220) {
    return { details: paragraphs[0], paragraphs: paragraphs.slice(1) };
  }
  return { details: null, paragraphs };
}

function WorkDetail({
  work,
  onClose,
}: {
  work: Work;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [work.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const { details, paragraphs } = splitDescription(work);
  const caption = captionLine(work);

  return (
    <div
      ref={panelRef}
      role="region"
      aria-labelledby={`work-${work.id}-title`}
      className="work-panel-enter col-span-full scroll-mt-20 border-y border-black py-6 md:scroll-mt-24 md:py-8"
    >
      <div className="mb-8 flex items-start justify-between gap-6 md:mb-10">
        <div className="min-w-0">
          <h3
            id={`work-${work.id}-title`}
            className="text-[2rem] font-medium leading-none tracking-[-0.025em] md:text-[3.25rem]"
          >
            {work.title}
          </h3>
          {caption && !details && (
            <p className="mt-3 text-[0.9375rem] text-muted">{caption}</p>
          )}
        </div>
        <button
          type="button"
          aria-label="Close work details"
          onClick={onClose}
          className="-mr-2 flex h-11 shrink-0 items-center gap-2 px-2 text-[0.9375rem] font-medium hover:underline hover:underline-offset-4"
        >
          <span aria-hidden="true">Close</span>
          <span aria-hidden="true" className="relative block h-3 w-3">
            <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-black" />
            <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-black" />
          </span>
        </button>
      </div>

      <div className="grid gap-10 md:grid-cols-12 md:gap-x-6">
        <div className="md:col-span-5 lg:col-span-4">
          <div className="md:sticky md:top-24">
            {details && (
              <p className="mb-6 whitespace-pre-line border-b border-hairline pb-6 text-[0.9375rem] leading-relaxed tabular-nums text-muted">
                {details}
              </p>
            )}
            <div className="space-y-4 text-base leading-relaxed text-black/80">
              {paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 md:col-span-7 md:space-y-6 lg:col-span-8">
          {work.images.map((image, index) => (
            <Image
              key={image}
              src={image}
              alt={`${work.title}, image ${index + 1}`}
              width={1600}
              height={2000}
              className="bg-surface"
              style={{ width: "100%", height: "auto" }}
              sizes="(max-width: 768px) 100vw, 60vw"
            />
          ))}

          {work.videos.map((video) => (
            <video
              key={video}
              controls
              playsInline
              preload="metadata"
              className="w-full bg-black"
            >
              <source src={video} type="video/mp4" />
            </video>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkCard({
  work,
  isActive,
  onSelect,
}: {
  work: Work;
  isActive: boolean;
  onSelect: () => void;
}) {
  if (!work.featuredImage) return null;
  const caption = captionLine(work);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-expanded={isActive}
      className="group block w-full min-w-0 text-left"
    >
      <span className="relative mb-3 block aspect-[4/5] overflow-hidden bg-surface">
        <Image
          src={work.featuredImage}
          alt=""
          fill
          className={`object-contain p-3 transition-[opacity,transform] duration-500 group-hover:scale-[1.02] group-hover:opacity-90 sm:p-4 ${
            isActive ? "opacity-90" : ""
          }`}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </span>
      <span
        className={`block text-[1.0625rem] font-medium leading-snug decoration-1 underline-offset-[0.2em] group-hover:underline ${
          isActive ? "underline" : ""
        }`}
      >
        {work.title}
      </span>
      {caption && (
        <span className="mt-0.5 line-clamp-2 text-[0.875rem] leading-snug text-muted">
          {caption}
        </span>
      )}
    </button>
  );
}

type WorksSectionProps = {
  /** Works shown as cards in the grid. */
  works: Work[];
  /** Small label next to the section title, such as "2026". */
  label: string;
  /** Homepage only: the exhibition hero above the grid and the intro text. */
  withFeaturedEvent?: boolean;
};

export function WorksSection({
  works,
  label,
  withFeaturedEvent = false,
}: WorksSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const openWork = useCallback((id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  }, []);

  const closeWork = useCallback(() => setExpandedId(null), []);

  const openFeaturedWork = useCallback(() => {
    setExpandedId(site.featuredEvent.workId);
  }, []);

  // The exhibition is shown once, in the hero, and has no card of its own:
  // "View the exhibition" opens its details at the top of the grid.
  const featuredOpen =
    withFeaturedEvent &&
    featuredWork !== null &&
    expandedId === featuredWork.id &&
    !works.some((work) => work.id === site.featuredEvent.workId);

  return (
    <>
      {withFeaturedEvent && <FeaturedEvent onExplore={openFeaturedWork} />}

      <section
        id="works"
        aria-labelledby="works-title"
        className={`scroll-mt-20 md:scroll-mt-24 ${withFeaturedEvent ? "" : "pt-4 md:pt-6"}`}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="border-t border-black pb-20 pt-5 md:pb-32">
            <div className="mb-10 grid gap-y-5 md:mb-14 md:grid-cols-12 md:gap-x-6">
              <div className="md:col-span-4 lg:col-span-3">
                <h2
                  id="works-title"
                  className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.5rem]"
                >
                  {withFeaturedEvent ? "Works" : "Archive"}
                </h2>
                <p className="label mt-3 text-muted">{label}</p>
              </div>
              {withFeaturedEvent ? (
                <div className="max-w-3xl md:col-span-8 lg:col-span-9">
                  <h1 className="mb-2 text-xl font-medium leading-snug tracking-[-0.01em] md:text-2xl">
                    {site.artist.name}, {site.artist.tagline}
                  </h1>
                  <p className="text-lg leading-snug text-muted md:text-2xl md:leading-snug">
                    {site.artist.intro}
                  </p>
                </div>
              ) : (
                <div className="max-w-3xl md:col-span-8 lg:col-span-9">
                  <h1 className="text-lg leading-snug text-muted md:text-2xl md:leading-snug">
                    Earlier works by {site.artist.name}: sculpture, installation,
                    sound and performance.
                  </h1>
                </div>
              )}
            </div>

            <div
              id="works-grid"
              className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 md:gap-y-16 lg:grid-cols-3"
            >
              {featuredOpen && featuredWork && (
                <WorkDetail work={featuredWork} onClose={closeWork} />
              )}
              {works.map((work) => (
                <div key={work.id} className="contents">
                  <WorkCard
                    work={work}
                    isActive={expandedId === work.id}
                    onSelect={() => openWork(work.id)}
                  />
                  {expandedId === work.id && (
                    <WorkDetail work={work} onClose={closeWork} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
