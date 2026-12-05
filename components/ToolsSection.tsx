import { tools } from "@/lib/site";

export function ToolsSection() {
  return (
    <section id="tools" className="scroll-mt-24 border-t border-black/10">
      <div className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <p className="mb-3 text-xs uppercase tracking-[0.22em] text-black/45">
          Made for making
        </p>
        <h2 className="mb-4 font-serif text-3xl md:text-4xl">Tools</h2>
        <p className="mb-10 max-w-2xl text-base leading-relaxed text-black/65 md:text-lg">
          Free browser tools I build for my own studio work and share: patterns
          and forms for the laser cutter, the kiln, the 3D printer and the screen.
        </p>

        <div className="grid gap-5 md:grid-cols-3">
          {tools.items.map((tool) => (
            <a
              key={tool.url}
              href={tool.url}
              className="group flex flex-col gap-3 border border-black/10 bg-white p-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.35)] md:p-8"
            >
              <span className="font-serif text-2xl">{tool.name}</span>
              <span className="text-base leading-relaxed text-black/65">
                {tool.description}
              </span>
              <span className="text-xs uppercase tracking-[0.18em] text-black/45">
                {tool.makes}
              </span>
              <span className="mt-2 self-start border-b border-black pb-1 text-sm uppercase tracking-[0.18em] transition-opacity group-hover:opacity-60">
                Open {tool.name}
              </span>
            </a>
          ))}
        </div>

        <a
          href={tools.url}
          className="mt-8 inline-block text-sm uppercase tracking-[0.18em] text-black/55 transition-colors hover:text-black"
        >
          All tools →
        </a>
      </div>
    </section>
  );
}
