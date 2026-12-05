type SectionProps = {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * A page section on the shared grid: a black rule across the top, the
 * section title in the left column and the content in the right one.
 */
export function Section({ id, title, children, className = "" }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-20 md:scroll-mt-24 ${className}`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-y-8 border-t border-black pb-20 pt-5 md:grid-cols-12 md:gap-x-6 md:pb-32">
          <h2
            id={`${id}-title`}
            className="text-[1.75rem] font-medium leading-none tracking-[-0.02em] md:col-span-4 md:text-[2.5rem] lg:col-span-3"
          >
            {title}
          </h2>
          <div className="min-w-0 md:col-span-8 lg:col-span-9">{children}</div>
        </div>
      </div>
    </section>
  );
}
