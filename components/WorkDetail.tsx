"use client";

import { imageSize, workHref, type Work } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
    if (work.size) specs.push({ label: "Size", value: work.size.replace(" (", "\n(") });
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

/** A neighbouring work: opened in place in the grid, or by its own address. */
export type Neighbour = { work: Work; onOpen?: () => void; href?: string } | null;

export function WorkDetail({
  work,
  position,
  previous,
  next,
  onClose,
  closeHref,
  scrollOnOpen = "smooth",
  address = workHref(work.id),
  note,
}: {
  work: Work;
  /** Place in the grid ("05" of "08"), null for the exhibition. */
  position: { current: string; total: string } | null;
  previous: Neighbour;
  next: Neighbour;
  /** In the grid the story closes in place; on its own page it links back. */
  onClose?: () => void;
  closeHref?: string;
  /**
   * How the page moves to the story: smoothly from a card, at once from
   * another story, or not at all on the work's own page.
   */
  scrollOnOpen?: "smooth" | "instant" | false;
  /** The address the Share button gives; the work's own page unless said otherwise. */
  address?: string;
  /** A footnote in small type under the year, materials and size. */
  note?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (scrollOnOpen) panelRef.current?.scrollIntoView({ behavior: scrollOnOpen, block: "start" });
  }, [work.id, scrollOnOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const go = (neighbour: Neighbour) => {
        if (neighbour?.onOpen) neighbour.onOpen();
        else if (neighbour?.href) router.push(neighbour.href);
      };
      if (event.key === "Escape") {
        if (onClose) onClose();
        else if (closeHref) router.push(closeHref);
      }
      if (event.key === "ArrowRight") go(next);
      if (event.key === "ArrowLeft") go(previous);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, closeHref, next, previous, router]);

  const { details, paragraphs } = splitDescription(work);
  const specs = workSpecs(work, details);
  const [lead, ...rest] = paragraphs;

  return (
    <article
      ref={panelRef}
      aria-labelledby={`work-${work.id}-title`}
      // The scroll margin is the header's height without its hairline: the
      // story starts flush under it and nothing of the card above shows.
      className="work-story col-span-full scroll-mt-14 border-t border-black pt-4 md:scroll-mt-16 md:pt-5"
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
        <div className="flex shrink-0 items-center gap-2">
          <ShareButton title={work.title} address={address} />
          {closeHref ? (
            <Link
              href={closeHref}
              aria-label="Close"
              className="round-button close-button flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black md:h-12 md:w-12"
            >
          <span aria-hidden="true" className="close-cross relative block h-3.5 w-3.5">
            <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
            <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
          </span>
            </Link>
          ) : (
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
          )}
        </div>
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
            {note && <p className="mt-3 text-xs text-muted">{note}</p>}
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
              {...imageSize(image)}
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
  const { work, onOpen, href } = neighbour;
  const className = `story-link group flex min-w-0 items-center gap-3 py-4 text-left md:gap-5 md:py-6 ${
        isNext ? "flex-row-reverse border-l border-hairline pl-3 text-right md:pl-6" : "pr-3 md:pr-6"
      }`;
  const content = (
    <>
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
    </>
  );

  if (href && !onOpen) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onOpen} className={className}>
      {content}
    </button>
  );
}

/**
 * Shares the work's own address: the phone's share sheet where there is one,
 * otherwise the address is copied.
 */
function ShareButton({ title, address }: { title: string; address: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = new URL(address, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: `${title} · Vadim Pugin`, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Link", url);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={share}
      className="round-button close-button flex h-11 shrink-0 items-center justify-center rounded-full border border-black px-4 text-[0.9375rem] md:h-12 md:px-5"
    >
      {copied ? "Copied" : "Share"}
    </button>
  );
}
