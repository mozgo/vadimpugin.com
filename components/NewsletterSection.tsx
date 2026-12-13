import { NewsletterForm } from "@/components/NewsletterForm";
import { Section } from "@/components/Section";
import { newsletter } from "@/lib/newsletter";

export function NewsletterSection() {
  return (
    <Section id="newsletter" title="Newsletter">
      <div className="max-w-[44rem]">
        <p className="mb-8 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
          {newsletter.pitch}
        </p>
        <NewsletterForm source="home" />
      </div>
    </Section>
  );
}
