import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Artist CV · Vadim Pugin Art",
  description:
    "Artist CV of Vadim Pugin: exhibitions, residencies, education and media.",
  alternates: { canonical: "/artistcv" },
};

type Row = { year?: string; title: string; note?: string };

const cv: { id: string; title: string; rows: Row[] }[] = [
  {
    id: "exhibitions",
    title: "Exhibitions",
    rows: [
      { year: "2026", title: "The Walled Garden", note: "Plato, New York · solo, June to July" },
      { year: "2025", title: "Exaltation", note: "Plato Gallery, New York · group" },
      { year: "2024", title: "The New Uncanny", note: "The New Uncanny Gallery, New York · group" },
      { year: "2023", title: "Open Competition for Urban Sculpture", note: "Vyksa Festival, Russia · winner, with Resistor Group" },
      { year: "2022", title: "IX Moscow International Biennale of Contemporary Art", note: "Tretyakov Gallery, Moscow · group" },
      { year: "2022", title: "Everything Counts", note: "Ground Solyanka, Moscow · group" },
      { year: "2022", title: "Run from Freedom", note: "Online · group" },
    ],
  },
  {
    id: "residencies",
    title: "Residencies",
    rows: [
      { year: "2026", title: "International Studio, Taoxichuan", note: "Jingdezhen, China · October 28 to December 21, porcelain and glaze research" },
    ],
  },
  {
    id: "talks",
    title: "Talks",
    rows: [
      { year: "2026", title: "Accident and Ornament", note: "Lecture on Cyber Baroque for the ceramics staff, Taoxichuan, Jingdezhen" },
    ],
  },
  {
    id: "communities",
    title: "Communities",
    rows: [
      { title: "President, Sculpture Space NYC" },
      { title: "Member, Fat Cat Fab Lab", note: "New York" },
    ],
  },
  {
    id: "education",
    title: "Education",
    rows: [
      { title: "Learning Environment art school", note: "Three-year program led by Dmitry Morozov, Alexander Povzner and Arseny Zhilyaev, Moscow" },
      { title: "MA, Marketing", note: "Russian State University for the Humanities (RSUH), Moscow" },
      { title: "BA", note: "Moscow Polytechnic University, Moscow" },
    ],
  },
  {
    id: "tools",
    title: "Digital tools",
    rows: [
      { year: "2026", title: "Tessellicious!, Dominator, arkimetry", note: "Browser-based design tools for tile reliefs, small architectural forms and topological objects, with export to fabrication files · tools.vadimpugin.com" },
    ],
  },
  {
    id: "professional",
    title: "Professional",
    rows: [
      { title: "18 years in advertising technology", note: "Including C-level roles" },
      { year: "2026", title: "Founder, Mozgo Labs", note: "New York · creative and marketing studio" },
    ],
  },
];

function List({ rows }: { rows: Row[] }) {
  return (
    <ul className="border-t border-black">
      {rows.map((row) => (
        <li
          key={`${row.year ?? ""}-${row.title}`}
          className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 border-b border-hairline py-3.5 md:grid-cols-[4.5rem_minmax(0,1fr)] md:gap-x-6"
        >
          <span className="text-[0.9375rem] tabular-nums">{row.year ?? ""}</span>
          <span className="min-w-0">
            <span className="block text-[0.9375rem] font-medium leading-snug md:text-base">
              {row.title}
            </span>
            {row.note ? (
              <span className="block text-[0.9375rem] leading-snug text-muted">{row.note}</span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ArtistCvPage() {
  return (
    <>
      <Header />
      <main>
        <Section id="cv" title="Artist CV">
          <div className="max-w-[44rem] space-y-5 text-base leading-relaxed text-black/80 md:text-lg md:leading-relaxed">
            <p className="text-black">
              <span className="font-medium">Vadim Pugin</span>, b. 1986, USSR. Lives and works in New York.
            </p>
            <p>
              Multidisciplinary artist working primarily in ceramics, with sculpture and installation.
              His long-form project The Walled Garden reads the Baroque garden as a machine for seeing
              and maps it onto the closed architectures of digital platforms; he calls its visual
              language Cyber Baroque.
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

          <div className="mt-16 space-y-12 md:mt-20">
            {cv.map((part) => (
              <div key={part.id}>
                <h3 className="label mb-3 text-muted">{part.title}</h3>
                <List rows={part.rows} />
              </div>
            ))}
            <div>
              <h3 className="label mb-3 text-muted">Media and processes</h3>
              <p className="max-w-[44rem] border-t border-black pt-4 text-[0.9375rem] leading-relaxed text-black/80 md:text-base">
                Ceramics (4 years): hand-built stoneware and earthenware, porcelain slab work,
                3D-printed ceramic, underglaze, glazing to cone 6. Also integrated into the work: glass
                and mirror, steel armatures, LED matrices and microcontrollers. Digital design and
                fabrication: 3D modeling, mold making, curve and mesh export for 3D printing, laser
                cutting and CNC.
              </p>
            </div>
          </div>
        </Section>
      </main>
      <Footer />
    </>
  );
}
