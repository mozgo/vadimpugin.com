import { BioSection } from "@/components/BioSection";
import { ContactsSection } from "@/components/ContactsSection";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { NewsletterSection } from "@/components/NewsletterSection";
import { StatementSection } from "@/components/StatementSection";
import { WorksSection } from "@/components/WorksSection";
import { currentWorks } from "@/lib/site";

export default function Home() {
  return (
    <>
      <a
        href="#works"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:bg-black focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to works
      </a>
      <Header />
      <main>
        <WorksSection works={currentWorks} label="2026" withFeaturedEvent />
        <StatementSection />
        <BioSection />
        <NewsletterSection />
        <ContactsSection />
      </main>
      <Footer />
    </>
  );
}
