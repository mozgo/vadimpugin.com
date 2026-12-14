import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EssayEffects } from "@/components/EssayEffects";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { essay, type EssayBlock, type EssayImage } from "@/lib/essay";
import { site } from "@/lib/site";

const lead = essay.blocks.find((block) => block.type === "lead");

export const metadata: Metadata = {
  title: `${essay.title}: an essay by ${essay.author}`,
  description: lead && "text" in lead ? lead.text : undefined,
  alternates: { canonical: "/essay" },
  openGraph: {
    type: "article",
    title: `${essay.title}: an essay by ${essay.author}`,
    description: lead && "text" in lead ? lead.text : undefined,
    url: "https://www.vadimpugin.com/essay",
    siteName: "Vadim Pugin Art",
    images: [{ url: essay.hero.src, width: essay.hero.width, height: essay.hero.height }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${essay.title}: an essay by ${essay.author}`,
    description: lead && "text" in lead ? lead.text : undefined,
    images: [essay.hero.src],
  },
};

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
      <figcaption className="mt-3 text-[0.875rem] leading-snug text-muted">
        {image.caption}
      </figcaption>
    </figure>
  );
}

function Block({ block }: { block: EssayBlock }) {
  switch (block.type) {
    case "lead":
      return (
        <p className="essay-col reveal mb-10 text-[1.5rem] font-medium leading-[1.3] tracking-[-0.015em] md:mb-14 md:text-[2rem]">
          {block.text}
        </p>
      );
    case "p":
      return (
        <p className="essay-col mb-6 text-[1.125rem] leading-[1.65] text-black/85 md:text-[1.25rem]">
          {block.text}
        </p>
      );
    case "big":
      return (
        <p className="reveal mx-auto my-14 max-w-[1100px] border-t border-black pt-5 text-[clamp(2rem,5vw,4rem)] font-medium leading-[1.04] tracking-[-0.03em] md:my-24 md:pt-6">
          {block.text}
        </p>
      );
    case "closing":
      return (
        <p className="reveal mx-auto mt-16 max-w-[1100px] border-y border-black py-8 text-[clamp(1.625rem,3.6vw,2.75rem)] font-medium leading-[1.15] tracking-[-0.025em] md:mt-24 md:py-12">
          {block.text}
        </p>
      );
    case "figure":
      if (block.layout === "pair") {
        return (
          <div className="reveal mx-auto my-14 grid max-w-[1100px] items-end gap-6 sm:grid-cols-2 md:my-20">
            {block.images.map((image) => (
              <Figure key={image.src} image={image} sizes="(max-width: 640px) 100vw, 550px" />
            ))}
          </div>
        );
      }
      if (block.layout === "wide") {
        return (
          <div className="reveal my-14 md:my-20">
            <Figure image={block.images[0]} sizes="(max-width: 1440px) 100vw, 1360px" />
          </div>
        );
      }
      return (
        <div className="reveal mx-auto my-14 max-w-[560px] md:my-20">
          <Figure image={block.images[0]} sizes="(max-width: 640px) 100vw, 560px" />
        </div>
      );
  }
}

export default function EssayPage() {
  return (
    <>
      <Header />
      <EssayEffects />
      <main>
        <article id="essay" className="mx-auto max-w-[1440px] px-4 pb-20 sm:px-6 md:pb-32 lg:px-10">
          <header className="pb-10 pt-10 md:pb-14 md:pt-16">
            <p className="label mb-4 text-muted">{essay.kicker}</p>
            <h1 className="text-[clamp(3rem,10vw,8.5rem)] font-medium leading-[0.92] tracking-[-0.04em]">
              {essay.title}
            </h1>
            <p className="mt-6 text-[0.9375rem] text-muted md:mt-8">
              {essay.author} · {essay.readingMinutes} min read
            </p>
          </header>

          <div
            className={`mb-14 md:mb-20 ${essay.hero.height > essay.hero.width ? "mx-auto max-w-[720px]" : ""}`}
          >
            <Figure image={essay.hero} sizes="(max-width: 1440px) 100vw, 1360px" preload />
          </div>

          {essay.blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}

          <footer className="essay-col mt-14 text-[0.9375rem] leading-relaxed text-muted md:mt-20">
            <p>
              {site.featuredEvent.title}, {site.featuredEvent.subtitle.split(" · ").slice(1).join(", ")}.
            </p>
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2 font-medium text-black">
              <Link href="/#works" className="text-link">
                See the works
              </Link>
              <Link href="/archive" className="text-link">
                Archive
              </Link>
            </p>
          </footer>
        </article>
      </main>
      <Footer />
    </>
  );
}
