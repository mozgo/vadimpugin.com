import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { pageMeta } from "@/lib/meta";
import { writings } from "@/lib/writings";

export const metadata: Metadata = pageMeta({
  path: "/writings",
  title: "Writings",
  description: "Essays and talks by Vadim Pugin: The Walled Garden, Accident and Ornament.",
});

export default function WritingsPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="writings" title="Writings">
          <ul className="border-t border-black">
            {writings.map((item) => (
              <li key={item.href} className="border-b border-hairline">
                <Link
                  href={item.href}
                  className="group grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 py-6 sm:grid-cols-[9rem_minmax(0,1fr)] md:grid-cols-[12rem_minmax(0,1fr)] md:gap-x-6"
                >
                  <span className="relative block aspect-square overflow-hidden bg-surface">
                    <Image
                      src={item.image.src}
                      alt={item.image.caption}
                      fill
                      sizes="(min-width: 768px) 12rem, 7rem"
                      className="object-cover transition-opacity group-hover:opacity-85"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="label block text-muted">{item.kind}</span>
                    <span className="mt-1 block text-[1.375rem] font-medium leading-tight tracking-[-0.015em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[0.15em] md:text-[2rem]">
                      {item.title}
                    </span>
                    <span className="mt-2 block text-[0.9375rem] text-muted">{item.meta}</span>
                    <span className="mt-3 block max-w-[40rem] text-[0.9375rem] leading-relaxed text-black/80 md:text-base">
                      {item.summary}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </main>
      <Footer />
    </>
  );
}
