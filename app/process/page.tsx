import type { Metadata } from "next";
import Image from "next/image";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { pageMeta } from "@/lib/meta";
import { studioPhotos } from "@/lib/writings";

export const metadata: Metadata = pageMeta({
  path: "/process",
  title: "Process",
  description: "From the studio of Vadim Pugin: works in progress, before glazing and firing.",
  image: { url: studioPhotos[0].src, width: studioPhotos[0].width, height: studioPhotos[0].height, alt: studioPhotos[0].caption },
});

export default function ProcessPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="process" title="Process">
          <p className="max-w-[40rem] text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            Most works are assembled from parts that nest inside each other: sculpted by hand or 3D-printed,
            fired, glazed, then joined with glass, mirrors, lenses and electronics. Here is what they look like on the
            way.
          </p>

          <h3 className="label mb-3 mt-16 text-muted md:mt-20">In the studio</h3>
          <ul className="grid gap-x-6 gap-y-10 border-t border-black pt-5 sm:grid-cols-2">
            {studioPhotos.map((photo) => (
              <li key={photo.src} className="min-w-0">
                <figure>
                  <Image
                    src={photo.src}
                    alt={photo.caption}
                    width={photo.width}
                    height={photo.height}
                    sizes="(min-width: 768px) 36vw, 100vw"
                    className="w-full bg-surface"
                    style={{ height: "auto" }}
                  />
                  <figcaption className="mt-3 text-[0.875rem] leading-snug text-muted">{photo.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </Section>
      </main>
      <Footer />
    </>
  );
}
