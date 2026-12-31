"use client";

import { WorkCard } from "@/components/WorkCard";
import { WorkDetail, type Neighbour } from "@/components/WorkDetail";
import type { AvailableWork } from "@/lib/available";
import { useCallback, useEffect, useRef, useState } from "react";

/** A work with a text, a footnote or several photos has more to show than its card. */
const hasMore = (work: AvailableWork) =>
  work.description !== "" || Boolean(work.note) || work.images.length > 1;

export type AvailableGroup = {
  id: string;
  title: string;
  label?: string;
  hint?: string;
  works: AvailableWork[];
};

/**
 * The grids of /available and /in-progress. They look and open like the grid of the homepage
 * (WorksSection), with the same cards and stories. These works have no pages of their own, so an
 * open one is kept in the address as /available#lichen, and that address opens it again.
 */
export function AvailableSection({
  groups,
  page = "/available",
  openAll = false,
}: {
  groups: AvailableGroup[];
  /** The address of the page the grids are on. */
  page?: string;
  /** Every work opens, also one whose card already shows all there is: its photo is then larger. */
  openAll?: boolean;
}) {
  const opens = useCallback((work: AvailableWork) => openAll || hasMore(work), [openAll]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Going from one story to another moves the page at once, like a new page.
  const [switched, setSwitched] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const lastClosedId = useRef<string | null>(null);

  const openWork = useCallback(
    (id: string) => {
      setSwitched(expandedId !== null);
      setExpandedId(id);
      window.history.replaceState(window.history.state, "", `${page}#${id}`);
    },
    [expandedId, page],
  );

  const closeWork = useCallback(() => {
    lastClosedId.current = expandedId;
    setExpandedId(null);
    window.history.replaceState(window.history.state, "", page);
  }, [expandedId, page]);

  // An address with a work in it opens that work.
  useEffect(() => {
    const openFromAddress = () => {
      const id = window.location.hash.slice(1);
      if (groups.some((group) => group.works.some((work) => work.id === id && opens(work)))) {
        setSwitched(true);
        setExpandedId(id);
      }
    };
    const frame = requestAnimationFrame(openFromAddress);
    window.addEventListener("hashchange", openFromAddress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openFromAddress);
    };
  }, [groups, opens]);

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
      .querySelectorAll<HTMLElement>("[data-work-id]")
      .forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [groups, expandedId]);

  // After closing a story, bring its card back into view.
  useEffect(() => {
    if (expandedId !== null || !lastClosedId.current) return;
    const card = document.querySelector<HTMLElement>(`[data-work-id="${lastClosedId.current}"]`);
    lastClosedId.current = null;
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [expandedId]);

  return groups.map((group, groupIndex) => {
    const stories = group.works.filter(opens);
    const neighbour = (work: AvailableWork | undefined): Neighbour =>
      work ? { work, onOpen: () => openWork(work.id) } : null;
    const Heading = groupIndex === 0 ? "h1" : "h2";

    return (
      <section
        key={group.id}
        aria-labelledby={`${group.id}-title`}
        className={groupIndex === 0 ? "pt-4 md:pt-6" : ""}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="border-t border-black pb-20 pt-5 md:pb-32">
            <div className="mb-8 md:mb-12">
              <Heading
                id={`${group.id}-title`}
                className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.5rem]"
              >
                {group.title}
              </Heading>
              {group.label && <p className="label mt-3 text-muted">{group.label}</p>}
              {group.hint && (
                <p className={`${group.label ? "mt-2" : "mt-3"} text-sm text-muted`}>{group.hint}</p>
              )}
            </div>

            <div className="grid grid-cols-1 items-end gap-x-6 gap-y-12 sm:grid-cols-2 md:gap-y-16 lg:grid-cols-3">
              {group.works.map((work, index) => {
                if (expandedId !== work.id) {
                  return (
                    <WorkCard
                      key={work.id}
                      work={work}
                      index={index}
                      visible={visibleIds.has(work.id)}
                      onSelect={opens(work) ? () => openWork(work.id) : undefined}
                      size={work.size}
                      wide={work.wide}
                      note={work.note}
                    />
                  );
                }
                const place = stories.indexOf(work);
                return (
                  <WorkDetail
                    key={work.id}
                    work={work}
                    position={{
                      current: String(place + 1).padStart(2, "0"),
                      total: String(stories.length).padStart(2, "0"),
                    }}
                    previous={neighbour(stories[place - 1])}
                    next={neighbour(stories[place + 1])}
                    onClose={closeWork}
                    scrollOnOpen={switched ? "instant" : "smooth"}
                    address={`${page}#${work.id}`}
                    note={work.note}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  });
}
