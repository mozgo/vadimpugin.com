import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import { DocsBar, RowList } from "@/components/ArtistDocs";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { artist, downloads } from "@/lib/artist";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/cv",
  title: "CV",
  description:
    "Artist CV of Vadim Pugin: exhibitions, residencies, talks, memberships and education.",
  type: "profile",
});

export default function CvPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="cv" title="CV">
          <div className="max-w-[44rem] space-y-5 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            <p className="text-black">
              <span className="font-medium">{site.artist.name}</span>, {artist.born}
            </p>
            <p className="text-[0.9375rem] text-muted md:text-base">
              <a href={`mailto:${site.contacts.email}`} className="text-link">
                {site.contacts.email}
              </a>
              {" · "}
              <a href={site.contacts.instagram} className="text-link">
                Instagram @mozgo
              </a>
            </p>
          </div>
          <div className="mt-8">
            <DocsBar current="/cv" pdf={downloads.cv} />
          </div>

          <div className="mt-16 space-y-12 md:mt-20">
            {artist.cv.map((part) => (
              <div key={part.id}>
                <h3 className="label mb-3 text-muted">{part.title}</h3>
                <RowList rows={part.rows} />
              </div>
            ))}
            <div>
              <h3 className="label mb-3 text-muted">Media and processes</h3>
              <p className="max-w-[44rem] border-t border-black pt-4 text-[0.9375rem] leading-relaxed text-black/80 md:text-base">
                {artist.media}
              </p>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
