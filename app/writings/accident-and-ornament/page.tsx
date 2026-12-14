import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EssayEffects } from "@/components/EssayEffects";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import type { EssayImage } from "@/lib/essay";
import { pageMeta } from "@/lib/meta";
import { talkBySlug, type TalkBlock } from "@/lib/writings";

const talk = talkBySlug("accident-and-ornament");

export const metadata: Metadata = pageMeta({
  path: `/writings/${talk.slug}`,
  title: `${talk.title}: a talk by ${talk.author}`,
  description: talk.summary,
  image: { url: talk.hero.src, width: talk.hero.width, height: talk.hero.height, alt: talk.hero.caption },
  type: "article",
});

function Figure({ image, sizes, preload = false }: { image: EssayImage; sizes: string; preload?: boolean }) {
  return (
    <figure className="min-w-0">
      <Image
        src={image.src}
        alt={image.caption}
        width={image.width}
        height={image.height}
        sizes={sizes}
        preload={preload}
        className="w-full bg-surface"
        style={{ height: "auto" }}
      />
      <figcaption className="mt-3 text-[0.875rem] leading-snug text-muted">{image.caption}</figcaption>
    </figure>
  );
}

function Block({ block }: { block: TalkBlock }) {
  if (block.type === "figure") return <FigureBlock images={block.images} />;
  if (block.type === "p") {
    return <p className="essay-col mb-6 text-[1.125rem] leading-[1.65] text-black/85 md:text-[1.25rem]">{block.text}</p>;
  }
  return (
    <p className="reveal mx-auto mt-16 max-w-[1100px] border-y border-black py-8 text-[clamp(1.625rem,3.6vw,2.75rem)] font-medium leading-[1.15] tracking-[-0.025em] md:mt-24 md:py-12">
      {block.text}
    </p>
  );
}

function FigureBlock({ images }: { images: EssayImage[] }) {
  if (images.length > 1) {
    return (
      <div className="reveal mx-auto my-14 grid max-w-[1100px] items-end gap-6 sm:grid-cols-2 md:my-20">
        {images.map((image) => (
          <Figure key={image.src} image={image} sizes="(max-width: 640px) 100vw, 550px" />
        ))}
      </div>
    );
  }
  const image = images[0];
  return (
    <div className={`reveal mx-auto my-14 md:my-20 ${image.width > image.height ? "max-w-[1100px]" : "max-w-[560px]"}`}>
      <Figure image={image} sizes="(max-width: 640px) 100vw, 1100px" />
    </div>
  );
}

export default function TalkPage() {
  return (
    <>
      <Header />
      <EssayEffects />
      <main>
        <article id="talk" className="mx-auto max-w-[1440px] px-4 pb-20 sm:px-6 md:pb-32 lg:px-10">
          <header className="pb-10 pt-10 md:pb-14 md:pt-16">
            <p className="label mb-4 text-muted">{talk.kind}</p>
            <h1 className="text-[clamp(3rem,10vw,8.5rem)] font-medium leading-[0.92] tracking-[-0.04em]">{talk.title}</h1>
            <p className="mt-6 text-[0.9375rem] text-muted md:mt-8">
              {talk.author} · {talk.date} · {talk.place}
            </p>
          </header>

          <div className="mb-14 md:mb-20">
            <Figure image={talk.hero} sizes="(max-width: 1440px) 100vw, 1360px" preload />
          </div>

          {talk.sections.map((section, index) => (
            <section key={section.title} aria-labelledby={`part-${index + 1}`}>
              <h2
                id={`part-${index + 1}`}
                className="essay-col mb-6 mt-14 border-t border-black pt-4 text-[1.375rem] font-medium leading-tight tracking-[-0.015em] md:mt-20 md:text-[1.75rem]"
              >
                <span className="label mb-2 block text-muted">{String(index + 1).padStart(2, "0")}</span>
                {section.title}
              </h2>
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </section>
          ))}

          <footer className="essay-col mt-14 flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem] font-medium md:mt-20">
            <Link href="/writings" className="text-link">
              All writings
            </Link>
            <Link href="/essay" className="text-link">
              Essay: The Walled Garden
            </Link>
            <Link href="/#works" className="text-link">
              See the works
            </Link>
          </footer>
        </article>
      </main>
      <Footer />
    </>
  );
}
