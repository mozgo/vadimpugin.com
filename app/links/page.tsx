import type { Metadata } from "next";
import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { links } from "@/lib/links";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Links · Vadim Pugin Art",
  description: `${site.artist.name}: works, essay, tools, newsletter and social links.`,
  alternates: { canonical: "/links" },
};

export default function LinksPage() {
  return (
    <main className="mx-auto min-h-svh max-w-[40rem] px-4 pb-16 pt-10 sm:px-6 md:pt-16">
      <Link href="/" className="block">
        <span>
          <span className="block text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:text-[2.25rem]">
            {site.artist.name}
          </span>
          <span className="mt-1 block text-[0.9375rem] text-muted">{site.artist.tagline}</span>
        </span>
      </Link>

      <ul className="mt-10 border-t border-black">
        {links.map((link) => {
          const external = link.href.startsWith("http");
          return (
            <li key={link.label} className="border-b border-hairline">
              <a
                href={link.href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex items-baseline justify-between gap-4 py-4"
              >
                <span className="text-xl font-medium tracking-[-0.01em] decoration-1 underline-offset-[0.2em] group-hover:underline md:text-2xl">
                  {link.label}
                </span>
                <span className="min-w-0 truncate text-right text-[0.9375rem] text-muted">{link.note}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="links-newsletter" className="mt-14">
        <h2 id="links-newsletter" className="mb-2 text-[1.5rem] font-medium leading-none tracking-[-0.02em]">
          Newsletter
        </h2>
        <p className="mb-6 text-[0.9375rem] text-muted">A few letters a year about new works and shows.</p>
        <NewsletterForm source="links" />
      </section>

      <p className="mt-14 text-[0.8125rem] text-muted">
        <Link href="/privacy" className="text-link">
          Privacy
        </Link>
      </p>
    </main>
  );
}
