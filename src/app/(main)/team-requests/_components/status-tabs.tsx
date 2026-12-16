'use client';

/** The pill switcher over a request list. */
export function StatusTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="tablist" aria-label="Request status" className="flex w-fit flex-wrap gap-2 rounded-full bg-[#083F92]/10 p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={`cursor-pointer rounded-full px-5 py-2 text-[13px] font-semibold transition-colors ${
            value === tab.value ? 'bg-[#083F92] text-white shadow-sm' : 'text-[#083F92] hover:bg-[#083F92]/10'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
