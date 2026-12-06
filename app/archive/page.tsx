import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WorksSection } from "@/components/WorksSection";
import { archiveWorks } from "@/lib/site";

export const metadata: Metadata = {
  title: "Archive · Vadim Pugin Art",
  description:
    "Earlier works by Vadim Pugin: sculpture, installation, sound and performance.",
  alternates: { canonical: "/archive" },
};

export default function ArchivePage() {
  return (
    <>
      <Header />
      <main>
        <WorksSection works={archiveWorks} label="Before 2026" />
      </main>
      <Footer />
    </>
  );
}
