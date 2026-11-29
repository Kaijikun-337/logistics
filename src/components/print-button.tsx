"use client";

export function PrintButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-[12px] font-medium text-ink-soft transition hover:border-brand/40 hover:text-brand print:hidden"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M7 8V3.5h10V8" />
        <rect x="4" y="8" width="16" height="8" rx="1.5" />
        <path d="M7 13h10v7H7z" />
      </svg>
      {label}
    </button>
  );
}
