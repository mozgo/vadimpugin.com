import { Section } from "@/components/Section";
import { site, type Exhibition } from "@/lib/site";

function ExhibitionList({
  title,
  items,
}: {
  title: string;
  items: Exhibition[];
}) {
  if (items.length === 0) return null;

  return (
    <div>
      <h3 className="label mb-3 text-muted">{title}</h3>
      <ul className="border-t border-black">
        {items.map((item) => (
          <li
            key={`${item.year}-${item.title}`}
            className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 border-b border-hairline py-3.5 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,14rem)] md:gap-x-6"
          >
            <span className="text-[0.9375rem] tabular-nums">{item.year}</span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-medium leading-snug md:text-base">
                {item.title}
              </span>
              <span className="block text-[0.9375rem] leading-snug text-muted">
                {item.venue}
                <span className="md:hidden"> · {item.note}</span>
              </span>
            </span>
            <span className="hidden text-[0.9375rem] leading-snug text-muted md:block">
              {item.note}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BioSection() {
  const isResidency = (item: Exhibition) =>
    item.note.trim().toLowerCase() === "residency";
  const exhibitions = site.exhibitions.filter((item) => !isResidency(item));
  const residencies = site.exhibitions.filter(isResidency);

  return (
    <Section id="bio" title="Bio">
      <div className="max-w-[44rem] space-y-5 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
        {site.bio.map((paragraph) => (
          <p key={paragraph.slice(0, 48)}>{paragraph}</p>
        ))}
      </div>

      <div className="mt-16 space-y-12 md:mt-20">
        <ExhibitionList title="Exhibitions" items={exhibitions} />
        <ExhibitionList title="Residencies" items={residencies} />
      </div>
    </Section>
  );
}
