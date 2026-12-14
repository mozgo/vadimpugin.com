import type { Metadata } from "next";
import { DownloadPdf } from "@/components/ArtistDocs";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { dj, riderPdf } from "@/lib/dj";
import { pageMeta } from "@/lib/meta";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/mozgo",
  title: "Mozgo, DJ",
  description: dj.intro,
  type: "profile",
});

export default function DjPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="mozgo" title={dj.name}>
          <p className="label mb-4 text-muted">{dj.kicker}</p>
          <p className="max-w-[44rem] text-[1.375rem] font-medium leading-[1.3] tracking-[-0.01em] md:text-[1.75rem]">
            {dj.intro}
          </p>
          <div className="mt-6 max-w-[40rem] space-y-4 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            {dj.about.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>

          <div className="mt-16 space-y-12 md:mt-20">
            <div>
              <h3 className="label mb-3 text-muted">Listen</h3>
              <ul className="border-t border-black">
                {dj.listen.map((l) => (
                  <li key={l.href} className="border-b border-hairline py-4">
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-baseline justify-between gap-4"
                    >
                      <span className="text-[1.375rem] font-medium tracking-[-0.015em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-[0.15em] md:text-[2rem]">
                        {l.label}
                      </span>
                      <span className="text-[0.9375rem] text-muted">{l.handle} ↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Sound</h3>
              <ul className="flex flex-wrap gap-2 border-t border-black pt-5">
                {dj.styles.map((s) => (
                  <li key={s} className="rounded-full border border-black px-4 py-1.5 text-[0.9375rem]">
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Rider</h3>
              <ul className="border-t border-black">
                {dj.rider.map((r) => (
                  <li
                    key={r.item}
                    className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b border-hairline py-3.5 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-x-6"
                  >
                    <span className="text-[0.9375rem] text-muted">{r.item}</span>
                    <span className="text-[0.9375rem] font-medium leading-snug md:text-base">{r.value}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <DownloadPdf href={riderPdf} label="Download rider (PDF)" />
              </div>
            </div>

            <div>
              <h3 className="label mb-3 text-muted">Booking</h3>
              <p className="border-t border-black pt-5 text-base md:text-lg">
                <a href={`mailto:${site.contacts.email}?subject=Booking%20Mozgo`} className="text-link">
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
