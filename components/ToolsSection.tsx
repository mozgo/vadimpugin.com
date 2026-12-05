import { Section } from "@/components/Section";
import { tools } from "@/lib/site";

export function ToolsSection() {
  return (
    <Section id="tools" title="Tools">
      <p className="mb-10 max-w-[44rem] text-lg leading-[1.55] md:mb-14 md:text-[1.375rem] md:leading-[1.5]">
        Free browser tools I build for my own studio work and share: patterns
        and forms for the laser cutter, the kiln, the 3D printer and the screen.
      </p>

      <ul className="grid border-t border-black md:grid-cols-3 md:gap-x-6 md:border-t-0">
        {tools.items.map((tool) => (
          <li
            key={tool.url}
            className="border-b border-hairline md:border-b-0 md:border-t md:border-black"
          >
            <a
              href={tool.url}
              className="group flex h-full flex-col gap-3 py-5 md:pb-0 md:pt-4"
            >
              <span className="text-2xl font-medium leading-tight tracking-[-0.02em] decoration-1 underline-offset-[0.15em] group-hover:underline md:text-[1.75rem]">
                {tool.name}
              </span>
              <span className="text-base leading-relaxed text-black/75">
                {tool.description}
              </span>
              <span className="label tabular-nums text-muted">{tool.makes}</span>
              <span className="mt-auto pt-2 text-[0.9375rem] font-medium">
                <span className="text-link">Open {tool.name}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-10">
        <a href={tools.url} className="text-link text-base font-medium">
          All tools
        </a>
      </p>
    </Section>
  );
}
