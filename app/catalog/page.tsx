import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Image from "next/image";
import { DocsBar } from "@/components/ArtistDocs";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { catalog, downloads } from "@/lib/artist";

export const metadata: Metadata = pageMeta({
  path: "/catalog",
  title: "Catalog of works",
  description:
    "Works by Vadim Pugin with year, materials and dimensions, for curators.",
});

export default function CatalogPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="catalog" title="Catalog">
          <p className="max-w-[40rem] text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            Selected works with year, materials and dimensions. Images and further details on request.
          </p>
          <div className="mt-8">
            <DocsBar current="/catalog" pdf={downloads.catalog} />
          </div>

          <ol className="mt-16 border-t border-black md:mt-20">
            {catalog.map((entry, i) => (
              <li
                key={entry.work.id}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b border-hairline py-5 sm:grid-cols-[9rem_minmax(0,1fr)] md:grid-cols-[12rem_minmax(0,1fr)] md:gap-x-6"
              >
                <div className="relative aspect-square overflow-hidden bg-surface">
                  {entry.work.featuredImage ? (
                    <Image
                      src={entry.work.featuredImage}
                      alt={entry.work.title}
                      fill
                      sizes="(min-width: 768px) 12rem, 7rem"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="label text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-1 text-[1.125rem] font-medium leading-tight tracking-[-0.01em] md:text-[1.375rem]">
                    {entry.work.title}
                    {entry.year ? <span className="text-muted">, {entry.year}</span> : null}
                  </h3>
                  <dl className="mt-3 space-y-1 text-[0.9375rem] leading-snug">
                    {entry.materials ? (
                      <div>
                        <dt className="sr-only">Materials</dt>
                        <dd>{entry.materials}</dd>
                      </div>
                    ) : null}
                    {entry.size ? (
                      <div>
                        <dt className="sr-only">Dimensions</dt>
                        <dd className="tabular-nums text-muted">{entry.size}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      </main>
      <Footer />
    </>
  );
}
