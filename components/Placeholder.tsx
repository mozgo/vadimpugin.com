import { isPlaceholder } from "@/lib/newsletter";

/** Shows text as-is, or highlighted when it's a placeholder still to be filled in. */
export function Fill({ text }: { text: string }) {
  if (!isPlaceholder(text)) return <>{text}</>;
  return <mark className="bg-[#fff1a8] px-1 text-black">{text}</mark>;
}
