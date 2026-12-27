"use client";

import { FeaturedEvent } from "@/components/FeaturedEvent";
import { WorkDetail, type Neighbour } from "@/components/WorkDetail";
import { countView } from "@/lib/analytics";
import { featuredWork, imageSize, site, workHref, type Work } from "@/lib/site";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

function captionLine(work: Work) {
  return [work.year, work.medium].filter(Boolean).join(", ");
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
          {...imageSize(work.featuredImage)}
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
  // Going from one story to another moves the page at once, like a new page.
  const [switched, setSwitched] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const lastClosedId = useRef<string | null>(null);
  // The page the grid lives on ("/" or "/archive"), so the address can go
  // back to it when a story closes.
  const basePath = useRef<string | null>(null);

  // While a story is open the address bar shows the work's own page, so the
  // address can be copied and sent; it opens that work by itself.
  useEffect(() => {
    if (basePath.current === null) basePath.current = window.location.pathname;
    const target = expandedId ? workHref(expandedId) : basePath.current;
    if (window.location.pathname !== target) {
      window.history.replaceState(window.history.state, "", target);
      if (expandedId) countView();
    }
  }, [expandedId]);

  const openWork = useCallback((id: string) => {
    setSwitched(expandedId !== null);
    setExpandedId(id);
  }, [expandedId]);

  const closeWork = useCallback(() => {
    setExpandedId((current) => {
      lastClosedId.current = current;
      return null;
    });
  }, []);

  const openFeaturedWork = useCallback(() => {
    setSwitched(false);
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
      ? { work: works[index], onOpen: () => openWork(works[index].id) }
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
                    scrollOnOpen={switched ? "instant" : "smooth"}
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
