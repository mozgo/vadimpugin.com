import { site } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";

type FeaturedEventProps = {
  onExplore?: () => void;
};

export function FeaturedEvent({ onExplore }: FeaturedEventProps) {
  const { featuredEvent } = site;
  // "Solo exhibition · Plato, New York · June 2026": the first part is
  // the kind of show, the rest is the venue and dates line.
  const [kind, ...details] = featuredEvent.subtitle.split(" · ");

  return (
    <section
      aria-labelledby="featured-title"
      className="mx-auto max-w-[1440px] px-4 pb-20 pt-4 sm:px-6 md:pb-32 md:pt-6 lg:px-10"
    >
      <div className="grid gap-y-6 md:grid-cols-12 md:items-end md:gap-x-6">
        {featuredEvent.image && (
          <div className="md:col-span-7">
            <Image
              src={featuredEvent.image}
              alt={featuredEvent.imageAlt}
              width={featuredEvent.imageWidth}
              height={featuredEvent.imageHeight}
              className="w-full bg-black"
              style={{ height: "auto" }}
              sizes="(max-width: 768px) 100vw, 60vw"
              loading="eager"
              fetchPriority="high"
            />
          </div>
        )}

        <div className="flex flex-col gap-4 md:col-span-5">
          <div>
            <p className="label mb-3 text-muted">{kind}</p>
            <h2
              id="featured-title"
              className="text-[clamp(2.75rem,8vw,6.5rem)] font-medium leading-[0.95] tracking-[-0.035em] md:text-[clamp(2.75rem,5.4vw,5.5rem)]"
            >
              {featuredEvent.title}
            </h2>
          </div>
          {details.length > 0 && (
            <p className="text-lg font-medium leading-snug md:text-xl">
              {details.join(", ")}
            </p>
          )}
          <p className="max-w-[46ch] text-base leading-relaxed text-black/75">
            {featuredEvent.description}
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            {onExplore && (
              <button
                type="button"
                onClick={onExplore}
                className="text-link text-base font-medium"
              >
                View the exhibition
              </button>
            )}
            <Link href="/essay" className="text-link text-base font-medium">
              Read the essay
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
