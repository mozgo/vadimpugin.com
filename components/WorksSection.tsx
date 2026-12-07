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

type Neighbour = { work: Work; onOpen: () => void } | null;

function WorkDetail({
  work,
  position,
  previous,
  next,
  onClose,
}: {
  work: Work;
  /** "03 / 09" when the work is part of the grid, null for the exhibition. */
  position: string | null;
  previous: Neighbour;
  next: Neighbour;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [work.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && next) next.onOpen();
      if (event.key === "ArrowLeft" && previous) previous.onOpen();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, next, previous]);

  const { details, paragraphs } = splitDescription(work);
  const caption = captionLine(work);

  return (
    <article
      ref={panelRef}
      key={work.id}
      aria-labelledby={`work-${work.id}-title`}
      className="work-story col-span-full scroll-mt-20 border-y border-black md:scroll-mt-24"
    >
      <div className="flex items-center justify-between gap-6 border-b border-hairline py-3">
        <p className="label tabular-nums text-muted">
          {position ?? "Exhibition"}
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="close-button -mr-2 flex h-11 shrink-0 items-center gap-2 px-2 text-[0.9375rem] font-medium"
        >
          <span aria-hidden="true">Close</span>
          <span aria-hidden="true" className="close-cross relative block h-3 w-3">
            <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-black" />
            <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-black" />
          </span>
        </button>
      </div>

      <div className="grid gap-10 pb-8 pt-6 md:grid-cols-12 md:gap-x-6 md:pb-10 md:pt-8">
        <div className="md:col-span-5 lg:col-span-4">
          <div className="story-text md:sticky md:top-24">
            <h3
              id={`work-${work.id}-title`}
              className="text-[2rem] font-medium leading-none tracking-[-0.025em] md:text-[3rem]"
            >
              {work.title}
            </h3>
            {(details || caption) && (
              <p className="mt-4 whitespace-pre-line border-b border-hairline pb-6 text-[0.9375rem] leading-relaxed tabular-nums text-muted">
                {details ?? caption}
              </p>
            )}
            <div className="mt-6 space-y-4 text-base leading-relaxed text-black/80">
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
              className="story-image"
              style={{ width: "100%", height: "auto", animationDelay: `${120 + index * 90}ms` }}
              sizes="(max-width: 768px) 100vw, 60vw"
              loading={index < 2 ? "eager" : "lazy"}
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

      {(previous || next) && (
        <nav
          aria-label="More works"
          className="grid grid-cols-2 gap-6 border-t border-hairline py-5"
        >
          <div>
            {previous && (
              <button
                type="button"
                onClick={previous.onOpen}
                className="story-nav group text-left"
              >
                <span className="label block text-muted">Previous</span>
                <span className="mt-1 flex items-center gap-2 text-[1.0625rem] font-medium md:text-xl">
                  <span aria-hidden="true" className="story-arrow story-arrow-left">←</span>
                  {previous.work.title}
                </span>
              </button>
            )}
          </div>
          <div className="text-right">
            {next && (
              <button
                type="button"
                onClick={next.onOpen}
                className="story-nav group ml-auto text-right"
              >
                <span className="label block text-muted">Next</span>
                <span className="mt-1 flex items-center justify-end gap-2 text-[1.0625rem] font-medium md:text-xl">
                  {next.work.title}
                  <span aria-hidden="true" className="story-arrow story-arrow-right">→</span>
                </span>
              </button>
            )}
          </div>
        </nav>
      )}
    </article>
  );
}

function WorkCard({
  work,
  index,
  visible,
  onSelect,
}: {
  work: Work;
  index: number;
  visible: boolean;
  onSelect: () => void;
}) {
  if (!work.featuredImage) return null;
  const caption = captionLine(work);

  return (
    <button
      type="button"
      data-work-id={work.id}
      onClick={onSelect}
      aria-expanded={false}
      className={`work-card group block w-full min-w-0 text-left ${visible ? "is-visible" : ""}`}
      style={{ transitionDelay: `${(index % 3) * 80}ms` }}
    >
      <span className="mb-3 block overflow-hidden">
        <Image
          src={work.featuredImage}
          alt=""
          width={1600}
          height={2000}
          className="w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          style={{ height: "auto" }}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </span>
      <span className="card-title block text-[1.0625rem] font-medium leading-snug">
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
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const lastClosedId = useRef<string | null>(null);

  const openWork = useCallback((id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  }, []);

  const closeWork = useCallback(() => {
    setExpandedId((current) => {
      lastClosedId.current = current;
      return null;
    });
  }, []);

  const openFeaturedWork = useCallback(() => {
    setExpandedId(site.featuredEvent.workId);
  }, []);

  // Cards fade up as they scroll into view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => (entry.target as HTMLElement).dataset.workId)
          .filter((id): id is string => Boolean(id));
        if (seen.length) {
          setVisibleIds((current) => new Set([...current, ...seen]));
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    document.documentElement.classList.add("reveal-ready");
    document
      .querySelectorAll<HTMLElement>("#works-grid [data-work-id]")
      .forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [works, expandedId]);

  // After closing a story, bring its card back into view.
  useEffect(() => {
    if (expandedId !== null || !lastClosedId.current) return;
    const card = document.querySelector<HTMLElement>(
      `#works-grid [data-work-id="${lastClosedId.current}"]`,
    );
    lastClosedId.current = null;
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [expandedId]);

  // The exhibition is shown once, in the hero, and has no card of its own:
  // "View the exhibition" opens its story at the top of the grid.
  const featuredOpen =
    withFeaturedEvent &&
    featuredWork !== null &&
    expandedId === featuredWork.id &&
    !works.some((work) => work.id === site.featuredEvent.workId);

  const neighbour = (index: number): Neighbour =>
    index >= 0 && index < works.length
      ? { work: works[index], onOpen: () => setExpandedId(works[index].id) }
      : null;

  const total = String(works.length).padStart(2, "0");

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
            <div className="mb-8 grid gap-y-5 md:mb-12 md:grid-cols-12 md:gap-x-6">
              <div className="md:col-span-4 lg:col-span-3">
                <h2
                  id="works-title"
                  className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.5rem]"
                >
                  {withFeaturedEvent ? "Works" : "Archive"}
                </h2>
                <p className="label mt-3 text-muted">{label}</p>
              </div>
              {withFeaturedEvent && (
                <h1 className="sr-only">
                  {site.artist.name}, {site.artist.tagline}
                </h1>
              )}
              {!withFeaturedEvent && (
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
              className="grid grid-cols-1 items-end gap-x-6 gap-y-12 sm:grid-cols-2 md:gap-y-16 lg:grid-cols-3"
            >
              {featuredOpen && featuredWork && (
                <WorkDetail
                  work={featuredWork}
                  position={null}
                  previous={null}
                  next={neighbour(0)}
                  onClose={closeWork}
                />
              )}
              {works.map((work, index) =>
                expandedId === work.id ? (
                  <WorkDetail
                    key={work.id}
                    work={work}
                    position={`${String(index + 1).padStart(2, "0")} / ${total}`}
                    previous={neighbour(index - 1)}
                    next={neighbour(index + 1)}
                    onClose={closeWork}
                  />
                ) : (
                  <WorkCard
                    key={work.id}
                    work={work}
                    index={index}
                    visible={visibleIds.has(work.id)}
                    onSelect={() => openWork(work.id)}
                  />
                ),
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
