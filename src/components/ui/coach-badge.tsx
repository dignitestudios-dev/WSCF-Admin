/** Marks a coach's account wherever its name is shown. */
export function CoachBadge({
  className = 'bg-[#083F92]/10 text-[#083F92]',
  label = 'Coach',
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase leading-4 tracking-wide ${className}`}
    >
      {label}
    </span>
  );
}
