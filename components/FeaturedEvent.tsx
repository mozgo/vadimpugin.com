import { site } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";

type FeaturedEventProps = {
  onExplore?: () => void;
};

export function FeaturedEvent({ onExplore }: FeaturedEventProps) {
  const { featuredEvent } = site;
  // "First solo exhibition · Plato, New York · June 2026": the first part is
  // the kind of show, the rest is the venue and dates line.
  const [kind, ...details] = featuredEvent.subtitle.split(" · ");

  return (
    <section
      aria-labelledby="featured-title"
      className="mx-auto max-w-[1440px] px-4 pb-20 pt-4 sm:px-6 md:pb-32 md:pt-6 lg:px-10"
    >
      {featuredEvent.image && (
        <div className="relative aspect-square overflow-hidden bg-black sm:aspect-[4/3] md:aspect-auto md:h-[min(72svh,880px)] md:min-h-[360px]">
          <Image
            src={featuredEvent.image}
            alt={featuredEvent.imageAlt}
            fill
            className="object-contain"
            sizes="(max-width: 1440px) 100vw, 1440px"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      )}

      <div className="mt-5 grid gap-y-5 md:mt-6 md:grid-cols-12 md:gap-x-6">
        <div className="md:col-span-7 lg:col-span-8">
          <p className="label mb-3 text-muted">{kind}</p>
          <h2
            id="featured-title"
            className="text-[clamp(2.75rem,8vw,6.5rem)] font-medium leading-[0.95] tracking-[-0.035em]"
          >
            {featuredEvent.title}
          </h2>
        </div>
        <div className="flex flex-col gap-4 md:col-span-5 md:pt-7 lg:col-span-4">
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
