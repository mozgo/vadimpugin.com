import { Section } from "@/components/Section";
import { site } from "@/lib/site";

export function ContactsSection() {
  const items = [
    {
      label: "Email",
      href: `mailto:${site.contacts.email}`,
      text: site.contacts.email,
      external: false,
    },
    {
      label: "Instagram",
      href: site.contacts.instagram,
      text: "@mozgo",
      external: true,
    },
    {
      label: "TikTok",
      href: site.contacts.tiktok,
      text: "@mozgotronica",
      external: true,
    },
  ];

  return (
    <Section id="contacts" title="Contacts">
      <dl className="grid border-t border-black md:grid-cols-3 md:gap-x-6 md:border-t-0">
        {items.map((item) => (
          <div
            key={item.label}
            className="border-b border-hairline py-4 md:border-b-0 md:border-t md:border-black md:pt-4"
          >
            <dt className="label mb-2 text-muted">{item.label}</dt>
            <dd className="min-w-0 break-words text-xl font-medium tracking-[-0.01em] md:text-2xl">
              <a
                href={item.href}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="decoration-1 underline-offset-[0.2em] hover:underline"
              >
                {item.text}
              </a>
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
