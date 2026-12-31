import type { Metadata } from "next";
import { AvailableSection, type AvailableGroup } from "@/components/AvailableSection";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { worksInProgress } from "@/lib/in-progress";

export const metadata: Metadata = {
  title: "In Progress · Vadim Pugin Art",
  description:
    "Works in progress by Vadim Pugin. The finished pieces may look different from what you see here.",
  alternates: { canonical: "/in-progress" },
};

const groups: AvailableGroup[] = [
  {
    id: "in-progress",
    title: "In Progress",
    hint: "Works in progress. The finished pieces may look different from what you see here.",
    works: worksInProgress,
  },
];

export default function InProgressPage() {
  return (
    <>
      <Header />
      <main>
        <AvailableSection groups={groups} page="/in-progress" openAll />
      </main>
      <Footer />
    </>
  );
}
