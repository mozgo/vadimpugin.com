import { site } from "@/lib/site";

/**
 * Links shown on /links (a link-in-bio page). Draft list built from what the
 * site already links to; Vadim decides the final set and order.
 */
export const links = [
  { label: "Works", note: "Current works, 2026", href: "/#works" },
  { label: "The Walled Garden", note: "Essay", href: "/essay" },
  { label: "Tools", note: "Design tools for ceramics and fabrication", href: "https://tools.vadimpugin.com" },
  { label: "Instagram", note: "@mozgo", href: site.contacts.instagram },
  { label: "TikTok", note: "@mozgotronica", href: site.contacts.tiktok },
  { label: "Email", note: site.contacts.email, href: `mailto:${site.contacts.email}` },
] as const;
