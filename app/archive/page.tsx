import type { Metadata } from "next";
import { pageMeta } from "@/lib/meta";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { WorksSection } from "@/components/WorksSection";
import { archiveWorks } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  path: "/archive",
  title: "Archive",
  description:
    "Earlier works by Vadim Pugin: sculpture, installation, sound and performance.",
});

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
