import clsx from "clsx";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#2a64ad] to-[#163a68] text-white shadow-sm",
        className ?? "size-9",
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[58%]" fill="currentColor">
        <path d="M21.5 15.2v-1.7L13.6 8.6V3.9a1.6 1.6 0 1 0-3.2 0v4.7l-7.9 4.9v1.7l7.9-2.4v4.5l-2.1 1.6v1.3l3.7-1.1 3.7 1.1v-1.3l-2.1-1.6v-4.5z" />
      </svg>
    </span>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="text-[17px] leading-none font-semibold tracking-tight">
          FlightCenter<span className="text-accent">plus</span>
        </span>
      )}
    </span>
  );
}
