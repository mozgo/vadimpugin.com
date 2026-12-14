import { site } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();

  const links = [
    { label: "CV", href: "/cv", external: false },
    { label: "Bio", href: "/bio", external: false },
    { label: "Press kit", href: "/press", external: false },
    { label: "Catalog", href: "/catalog", external: false },
    { label: "Writings", href: "/writings", external: false },
    { label: "Process", href: "/process", external: false },
    { label: "DJ Mozgo", href: "/mozgo", external: false },
    { label: "Email", href: `mailto:${site.contacts.email}`, external: false },
    { label: "Instagram", href: site.contacts.instagram, external: true },
    { label: "TikTok", href: site.contacts.tiktok, external: true },
  ];

  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-6 border-t border-black py-6 text-[0.9375rem] md:flex-row md:items-start md:justify-between md:py-8">
          <div>
            <p className="font-semibold">{site.artist.name}</p>
            <p className="text-muted">© {year}</p>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  {...(link.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="decoration-1 underline-offset-[0.25em] hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
