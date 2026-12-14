import Link from "next/link";
import type { CvRow } from "@/lib/artist";

/** The four documents for curators and press, linked from each of them. */
export const artistDocs = [
  { href: "/cv", label: "CV" },
  { href: "/bio", label: "Bio" },
  { href: "/press", label: "Press kit" },
  { href: "/catalog", label: "Catalog" },
] as const;

export function DownloadPdf({ href, label = "Download PDF" }: { href: string; label?: string }) {
  return (
    <a
      href={href}
      download
      className="inline-flex h-11 items-center gap-3 rounded-full border border-black px-5 text-[0.9375rem] font-medium transition-colors hover:bg-black hover:text-white"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M8 2v9M4 7.5 8 11.5l4-4M2.5 14h11" />
      </svg>
      {label}
    </a>
  );
}

/** Download button and the links to the other three documents. */
export function DocsBar({ current, pdf }: { current: string; pdf: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <DownloadPdf href={pdf} />
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem]">
        {artistDocs
          .filter((doc) => doc.href !== current)
          .map((doc) => (
            <li key={doc.href}>
              <Link href={doc.href} className="text-link">
                {doc.label}
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}

export function RowList({ rows }: { rows: CvRow[] }) {
  return (
    <ul className="border-t border-black">
      {rows.map((row) => (
        <li
          key={`${row.year ?? ""}-${row.title}`}
          className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 border-b border-hairline py-3.5 md:grid-cols-[4.5rem_minmax(0,1fr)] md:gap-x-6"
        >
          <span className="text-[0.9375rem] tabular-nums">{row.year ?? ""}</span>
          <span className="min-w-0">
            <span className="block text-[0.9375rem] font-medium leading-snug md:text-base">{row.title}</span>
            {row.note ? <span className="block text-[0.9375rem] leading-snug text-muted">{row.note}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
