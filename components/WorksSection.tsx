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

/** Year, materials and size as separate rows when the label line allows. */
function workSpecs(work: Work, details: string | null) {
  const specs: { label: string; value: string }[] = [];
  if (!details) {
    if (work.year) specs.push({ label: "Year", value: work.year });
    if (work.medium) specs.push({ label: "Materials", value: work.medium });
    return specs;
  }
  const prefix = [work.year, work.medium].filter(Boolean).join(". ") + ". ";
  if (work.year && work.medium && details.startsWith(prefix)) {
    specs.push({ label: "Year", value: work.year });
    specs.push({ label: "Materials", value: work.medium });
    const size = details.slice(prefix.length).trim();
    if (size) specs.push({ label: "Size", value: size.replace(" (", "\n(") });
    return specs;
  }
  if (work.year && details.startsWith(`${work.year}. `)) {
    specs.push({ label: "Year", value: work.year });
    specs.push({ label: "Details", value: details.slice(work.year.length + 2).trim() });
    return specs;
  }
  return [{ label: "Details", value: details }];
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
  /** Place in the grid ("05" of "08"), null for the exhibition. */
  position: { current: string; total: string } | null;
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
  const specs = workSpecs(work, details);
  const [lead, ...rest] = paragraphs;

  return (
    <article
      ref={panelRef}
      aria-labelledby={`work-${work.id}-title`}
      className="work-story col-span-full scroll-mt-20 border-t border-black pt-4 md:scroll-mt-24 md:pt-5"
    >
      <div className="flex items-start justify-between gap-6">
        <p className="flex items-baseline gap-1.5 tabular-nums">
          {position ? (
            <>
              <span className="text-[2.25rem] font-medium leading-none tracking-[-0.03em] md:text-[3rem]">
                {position.current}
              </span>
              <span className="text-[0.9375rem] text-muted">/ {position.total}</span>
            </>
          ) : (
            <span className="label text-muted">Exhibition</span>
          )}
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="round-button close-button flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black md:h-12 md:w-12"
        >
          <span aria-hidden="true" className="close-cross relative block h-3.5 w-3.5">
            <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
            <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
          </span>
        </button>
      </div>

      <h3
        id={`work-${work.id}-title`}
        className="story-title mt-8 max-w-[14ch] text-[clamp(2.75rem,9vw,7rem)] font-medium leading-[0.9] tracking-[-0.045em] md:mt-12"
      >
        {work.title}
      </h3>

      <div className="mt-10 grid gap-10 pb-12 md:mt-14 md:grid-cols-12 md:gap-x-6 md:pb-16">
        <div className="md:col-span-5 lg:col-span-4">
          <div className="story-text md:sticky md:top-24">
            {specs.length > 0 && (
              <dl className="border-t border-black text-[0.9375rem]">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-hairline py-3"
                  >
                    <dt className="label pt-[0.2rem] text-muted">{spec.label}</dt>
                    <dd className="whitespace-pre-line leading-snug tabular-nums">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {lead && (
              <p className="mt-8 whitespace-pre-line text-[1.25rem] leading-[1.4] tracking-[-0.01em] md:text-[1.375rem]">
                {lead}
              </p>
            )}
            {rest.length > 0 && (
              <div className="mt-5 space-y-4 text-base leading-relaxed text-black/75">
                {rest.map((paragraph) => (
                  <p key={paragraph.slice(0, 40)} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            )}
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
              style={{ width: "100%", height: "auto", animationDelay: `${150 + index * 90}ms` }}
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
          className="grid grid-cols-2 border-y border-black"
        >
          <StoryLink neighbour={previous} direction="previous" />
          <StoryLink neighbour={next} direction="next" />
        </nav>
      )}
    </article>
  );
}

function StoryLink({
  neighbour,
  direction,
}: {
  neighbour: Neighbour;
  direction: "previous" | "next";
}) {
  const isNext = direction === "next";
  if (!neighbour) return <div className={isNext ? "border-l border-hairline" : ""} />;
  const { work, onOpen } = neighbour;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`story-link group flex min-w-0 items-center gap-3 py-4 text-left md:gap-5 md:py-6 ${
        isNext ? "flex-row-reverse border-l border-hairline pl-3 text-right md:pl-6" : "pr-3 md:pr-6"
      }`}
    >
      <span
        aria-hidden="true"
        className="round-button flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black md:h-12 md:w-12"
      >
        <svg
          viewBox="0 0 16 16"
          className={`story-arrow h-4 w-4 ${isNext ? "" : "rotate-180"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        >
          <path d="M2 8h12M9 3l5 5-5 5" />
        </svg>
      </span>
      {work.featuredImage && (
        <span className="hidden h-16 w-14 shrink-0 overflow-hidden sm:block md:h-20 md:w-16">
          <Image
            src={work.featuredImage}
            alt=""
            width={160}
            height={200}
            className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
            sizes="64px"
          />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="label block text-muted">{isNext ? "Next" : "Previous"}</span>
        <span className="mt-1 block truncate text-[1rem] font-medium leading-tight tracking-[-0.01em] md:text-[1.375rem]">
          {work.title}
        </span>
      </span>
    </button>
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
                    position={{ current: String(index + 1).padStart(2, "0"), total }}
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
