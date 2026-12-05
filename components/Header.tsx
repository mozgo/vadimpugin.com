"use client";

import { navItems, site } from "@/lib/site";
import { useEffect, useState } from "react";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const sections = navItems.map((item) => document.getElementById(item.id));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: [0, 0.25, 0.5] },
    );

    sections.forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 768px)").matches) setMenuOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 md:h-16 lg:px-10">
        <a
          href="#top"
          onClick={() => setMenuOpen(false)}
          className="text-[1.0625rem] font-semibold tracking-[-0.01em] md:text-lg"
        >
          {site.artist.name}
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-7 lg:gap-9">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? "true" : undefined}
                    className={`text-[0.9375rem] font-medium decoration-1 underline-offset-[0.35em] hover:underline ${
                      isActive ? "underline" : ""
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="-mr-2 flex h-11 items-center gap-2.5 px-2 text-[0.9375rem] font-medium md:hidden"
        >
          <span aria-hidden="true">{menuOpen ? "Close" : "Menu"}</span>
          <span aria-hidden="true" className="relative block h-2.5 w-4">
            <span
              className={`absolute left-0 h-px w-full bg-black transition-transform duration-200 ${
                menuOpen ? "top-1 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-px w-full bg-black transition-transform duration-200 ${
                menuOpen ? "top-1 -rotate-45" : "top-2"
              }`}
            />
          </span>
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-hairline bg-white px-4 sm:px-6 md:hidden"
        >
          <ul>
            {navItems.map((item) => (
              <li key={item.id} className="border-b border-hairline">
                <a
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  aria-current={activeSection === item.id ? "true" : undefined}
                  className="flex items-center justify-between py-4 text-[1.75rem] font-medium leading-tight tracking-[-0.02em]"
                >
                  {item.label}
                  {activeSection === item.id && (
                    <span aria-hidden="true" className="h-2 w-2 bg-black" />
                  )}
                </a>
              </li>
            ))}
          </ul>
          <div className="space-y-1 py-6 text-[0.9375rem] text-muted">
            <p>
              <a href={`mailto:${site.contacts.email}`} className="text-link">
                {site.contacts.email}
              </a>
            </p>
            <p>
              <a
                href={site.contacts.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Instagram
              </a>
            </p>
          </div>
        </nav>
      )}
    </header>
  );
}
