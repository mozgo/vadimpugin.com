import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import Image from "next/image";
import { DocsBar } from "@/components/ArtistDocs";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { artist, catalog, downloads } from "@/lib/artist";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/press",
  title: "Press kit",
  description:
    "Press kit of Vadim Pugin: bio, statement, images with captions and contacts.",
});

/** Works with a caption good enough for press: year, materials and size known. */
const pressImages = catalog.filter((entry) => entry.year && entry.materials && entry.size && entry.work.featuredImage).slice(0, 8);

export default function PressPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="press" title="Press kit">
          <p className="max-w-[40rem] text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            Bio, statement, images and contacts for writing about the work. Please credit images as
            “Courtesy of the artist”.
          </p>
          <div className="mt-8">
            <DocsBar current="/press" pdf={downloads.press} />
          </div>

          <div className="mt-16 space-y-14 md:mt-20">
            <div>
              <h3 className="label mb-3 text-muted">Short bio</h3>
              <p className="max-w-[44rem] border-t border-black pt-5 text-base leading-relaxed md:text-lg md:leading-relaxed">
                {artist.shortBio}
              </p>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Statement</h3>
              <div className="max-w-[44rem] space-y-5 border-t border-black pt-5 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
                {site.statement.split(/\n\n+/).map((p) => (
                  <p key={p.slice(0, 48)}>{p}</p>
                ))}
              </div>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Images</h3>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-8 border-t border-black pt-5 md:grid-cols-4 md:gap-x-6">
                {pressImages.map((entry) => (
                  <li key={entry.work.id} className="min-w-0">
                    <a href={entry.work.featuredImage!} download className="group block">
                      <span className="relative block aspect-[4/5] overflow-hidden bg-surface">
                        <Image
                          src={entry.work.featuredImage!}
                          alt={entry.work.title}
                          fill
                          sizes="(min-width: 768px) 22vw, 45vw"
                          className="object-cover transition-opacity group-hover:opacity-85"
                        />
                      </span>
                      <span className="mt-2 block text-[0.9375rem] font-medium leading-snug">
                        {entry.work.title}, {entry.year}
                      </span>
                      <span className="block text-[0.8125rem] leading-snug text-muted">{entry.materials}</span>
                      <span className="mt-1 block text-[0.8125rem] underline underline-offset-[0.2em]">Download image</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Contacts</h3>
              <p className="border-t border-black pt-5 text-base md:text-lg">
                <a href={`mailto:${site.contacts.email}`} className="text-link">
                  {site.contacts.email}
                </a>
                {" · "}
                <a href={site.contacts.instagram} className="text-link">
                  Instagram @mozgo
                </a>
              </p>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
