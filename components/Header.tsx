"use client";

import { navItems, site } from "@/lib/site";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    if (!isHome) return;
    const sections = navItems
      .map((item) => (item.id ? document.getElementById(item.id) : null))
      .filter((section): section is HTMLElement => section !== null);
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

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHome]);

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

  const isActive = (item: (typeof navItems)[number]) =>
    item.id ? isHome && activeSection === item.id : pathname === item.href;

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 md:h-16 lg:px-10">
        <Link
          href={isHome ? "#top" : "/"}
          onClick={() => setMenuOpen(false)}
          className="text-[1.0625rem] font-semibold tracking-[-0.01em] md:text-lg"
        >
          {site.artist.name}
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-7 lg:gap-9">
            {navItems.map((item, index) => {
              const active = isActive(item);
              return (
                <li
                  key={item.label}
                  className="nav-item-in"
                  style={{ animationDelay: `${index * 45}ms` }}
                >
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    data-active={active ? "true" : undefined}
                    className={
                      "cta" in item
                        ? "bg-black px-4 py-2 text-[0.9375rem] font-medium text-white transition-opacity hover:opacity-80"
                        : "nav-link text-[0.9375rem] font-medium"
                    }
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
        <Link
          href="/#newsletter"
          onClick={() => setMenuOpen(false)}
          className="bg-black px-3 py-1.5 text-[0.875rem] font-medium text-white"
        >
          Subscribe
        </Link>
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
              className={`absolute left-0 h-px w-full bg-black transition-all duration-300 ease-out ${
                menuOpen ? "top-1 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 h-px w-full bg-black transition-all duration-300 ease-out ${
                menuOpen ? "top-1 -rotate-45" : "top-2"
              }`}
            />
          </span>
        </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label="Main"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        data-open={menuOpen ? "true" : "false"}
        className="mobile-menu absolute inset-x-0 top-full h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-hairline bg-white px-4 sm:px-6 md:hidden"
      >
        <ul>
          {navItems.map((item, index) => {
            const active = isActive(item);
            return (
              <li
                key={item.label}
                className="mobile-menu-item border-b border-hairline"
                style={{ transitionDelay: menuOpen ? `${80 + index * 50}ms` : "0ms" }}
              >
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between py-4 text-[1.75rem] font-medium leading-tight tracking-[-0.02em] ${
                    "cta" in item ? "-mx-4 bg-black px-4 text-white sm:-mx-6 sm:px-6" : ""
                  }`}
                >
                  {item.label}
                  {active && <span aria-hidden="true" className="h-2 w-2 bg-black" />}
                </Link>
              </li>
            );
          })}
        </ul>
        <div
          className="mobile-menu-item space-y-1 py-6 text-[0.9375rem] text-muted"
          style={{ transitionDelay: menuOpen ? `${80 + navItems.length * 50}ms` : "0ms" }}
        >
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
    </header>
  );
}
