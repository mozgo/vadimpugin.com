import type { Metadata } from "next";
import { AvailableSection, type AvailableGroup } from "@/components/AvailableSection";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { otherWorks, panels, showWorks } from "@/lib/available";
import { site } from "@/lib/site";

const title = "Available · Vadim Pugin Art";
const description =
  "Available works by Vadim Pugin: porcelain works from Jingdezhen and works from the exhibition The Walled Garden.";
const images = [
  { url: "/works/available/hydra.jpg", alt: "Hydra, glazed porcelain", width: 1840, height: 920 },
];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/available" },
  openGraph: { title, description, url: "/available", type: "website", images },
  twitter: { card: "summary_large_image", title, description, images },
};

const groups: AvailableGroup[] = [
  {
    id: "available",
    title: "Available",
    label: "Porcelain works from Jingdezhen",
    hint: "Click on photo for additional info",
    works: panels,
  },
  {
    id: "the-walled-garden",
    title: site.featuredEvent.title,
    label: "Works from the solo exhibition at Plato\u00a0Gallery, New York, 2026",
    works: showWorks,
  },
  { id: "other", title: "Other", works: otherWorks },
];

export default function AvailablePage() {
  return (
    <>
      <Header />
      <main>
        <AvailableSection groups={groups} />
      </main>
      <Footer />
    </>
  );
}
