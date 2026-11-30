import clsx from "clsx";

/** Wortmarke wie im bisherigen Auftritt: FLIGHTCENTER + kursives „plus“. */
export function Logo({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <span className={clsx("inline-flex items-baseline text-[17px] leading-none font-semibold tracking-wide", onDark ? "text-white" : "text-brand", className)}>
      FLIGHTCENTER
      <span className={clsx("ml-px font-normal tracking-normal italic", onDark ? "text-[#9dbde3]" : "text-link")}>plus</span>
    </span>
  );
}
