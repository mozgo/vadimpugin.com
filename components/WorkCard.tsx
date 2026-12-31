import { imageSize, type Work } from "@/lib/site";
import Image from "next/image";

function captionLine(work: Work) {
  return [work.year, work.medium].filter(Boolean).join(", ");
}

/** A work in a grid: its photo, title and caption. A click opens the work, when there is more to read. */
export function WorkCard({
  work,
  index,
  visible,
  onSelect,
  size,
  wide = false,
  note,
}: {
  work: Work;
  index: number;
  visible: boolean;
  /** Left out for a work with nothing to open: the card is then not a button. */
  onSelect?: () => void;
  /** Shown as a line of its own under the caption. */
  size?: string;
  /** Takes two columns of the grid. */
  wide?: boolean;
  /** A footnote in small type under the caption. */
  note?: string;
}) {
  if (!work.featuredImage) return null;
  const caption = captionLine(work);

  const content = (
    <>
      <span className="mb-3 block overflow-hidden">
        <Image
          src={work.featuredImage}
          alt=""
          {...imageSize(work.featuredImage)}
          className={
            onSelect
              ? "w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              : "w-full"
          }
          style={{ height: "auto" }}
          sizes={
            wide
              ? "(max-width: 1024px) 100vw, 66vw"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          }
        />
      </span>
      <span
        className={`${onSelect ? "card-title " : ""}block text-[1.0625rem] font-medium leading-snug`}
      >
        {work.title}
      </span>
      {caption && (
        <span className="mt-0.5 line-clamp-2 text-[0.875rem] leading-snug text-muted">
          {caption}
        </span>
      )}
      {size && (
        <span className="block text-[0.875rem] leading-snug tabular-nums text-muted">{size}</span>
      )}
      {/* Hangs under the card, so the photos and titles of a row stay level. */}
      {note && (
        <span className="absolute left-0 top-full mt-1.5 block text-xs text-muted">{note}</span>
      )}
    </>
  );
  const className = `work-card group relative block w-full min-w-0 text-left ${visible ? "is-visible" : ""}${
    wide ? " sm:col-span-2" : ""
  }`;
  const style = { transitionDelay: `${(index % 3) * 80}ms` };

  if (!onSelect) {
    return (
      <div data-work-id={work.id} className={className} style={style}>
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      data-work-id={work.id}
      onClick={onSelect}
      aria-expanded={false}
      className={className}
      style={style}
    >
      {content}
    </button>
  );
}
