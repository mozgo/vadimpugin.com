import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import { DocsBar } from "@/components/ArtistDocs";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { artist, downloads } from "@/lib/artist";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/bio",
  title: "Bio",
  description:
    "Biography of Vadim Pugin, a New York based artist working in ceramics, sculpture and installation.",
  type: "profile",
});

export default function BioPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="bio" title="Bio">
          <p className="max-w-[40rem] text-[1.375rem] font-medium leading-[1.3] tracking-[-0.01em] md:text-[1.75rem]">
            {artist.shortBio}
          </p>
          <div className="mt-8">
            <DocsBar current="/bio" pdf={downloads.bio} />
          </div>

          <div className="mt-16 md:mt-20">
            <h3 className="label mb-3 text-muted">Long bio</h3>
            <div className="max-w-[44rem] space-y-5 border-t border-black pt-5 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
              {site.bio.map((paragraph) => (
                <p key={paragraph.slice(0, 48)}>{paragraph}</p>
              ))}
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
