import { Section } from "@/components/Section";
import { site } from "@/lib/site";

export function StatementSection() {
  const paragraphs = site.statement
    .split(/\n\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <Section id="statement" title="Statement">
      <div className="max-w-[44rem] space-y-6 text-lg leading-[1.55] md:text-[1.375rem] md:leading-[1.5]">
        {paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 48)} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>
    </Section>
  );
}
