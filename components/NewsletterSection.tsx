import { NewsletterForm } from "@/components/NewsletterForm";
import { newsletter } from "@/lib/newsletter";

/** The signup block: a full-width black band so the one action stands out. */
export function NewsletterSection() {
  return (
    <section id="newsletter" aria-labelledby="newsletter-title" className="scroll-mt-14 bg-black text-white md:scroll-mt-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-y-8 pb-20 pt-12 md:grid-cols-12 md:gap-x-6 md:pb-28 md:pt-20">
          <div className="md:col-span-5 lg:col-span-5">
            <p className="label mb-4 text-white/60">Newsletter</p>
            <h2
              id="newsletter-title"
              className="text-[2.5rem] font-medium leading-[0.95] tracking-[-0.03em] md:text-[clamp(3rem,5.5vw,5rem)]"
            >
              Letters from the studio
            </h2>
          </div>
          <div className="min-w-0 md:col-span-7 lg:col-span-6 lg:col-start-7">
            <p className="mb-8 max-w-[34rem] text-base leading-relaxed text-white/80 md:text-lg md:leading-relaxed">
              {newsletter.pitch}
            </p>
            <NewsletterForm source="home" dark large />
          </div>
        </div>
      </div>
    </section>
  );
}
