import { site } from "@/lib/site";

export function BioSection() {
  return (
    <section id="bio" className="scroll-mt-24 border-t border-black/10">
      <div className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <p className="mb-3 text-xs uppercase tracking-[0.22em] text-black/45">
          About the artist
        </p>
        <h2 className="mb-8 font-serif text-3xl md:text-4xl">Bio</h2>
        <div className="max-w-3xl space-y-6 text-lg leading-[1.8] text-black/75">
          {site.bio.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}
        </div>

        <h3 className="mb-6 mt-16 font-serif text-2xl md:text-3xl">
          Exhibitions
        </h3>
        <ul className="max-w-3xl divide-y divide-black/10 border-y border-black/10">
          {site.exhibitions.map((item) => (
            <li
              key={`${item.year}-${item.title}`}
              className="grid grid-cols-[3.5rem_1fr] gap-x-4 py-4 md:grid-cols-[5rem_1fr]"
            >
              <span className="pt-0.5 text-sm tabular-nums text-black/45">
                {item.year}
              </span>
              <span className="leading-relaxed">
                <span className="text-lg text-black/85">{item.title}</span>
                <span className="block text-sm text-black/55">
                  {item.venue} · {item.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
