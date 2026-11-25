"use client";

import clsx from "clsx";
import type { Aircraft, Reservation } from "@/lib/types";
import { Badge } from "./ui/primitives";

export function AircraftStatusBadge({ ac }: { ac: Aircraft }) {
  if (ac.status === "grounded") return <Badge tone="danger" dot>Gesperrt</Badge>;
  if (ac.status === "wartung") return <Badge tone="warn" dot>Wartung</Badge>;
  return <Badge tone="ok" dot>Verfügbar</Badge>;
}

export function PurposeBadge({ r }: { r: Pick<Reservation, "purpose" | "kind"> }) {
  const tone = r.purpose === "Wartung" ? "warn" : r.purpose === "Schulung" || r.purpose === "Simulator" ? "brand" : r.purpose === "Alleinflug" ? "info" : "neutral";
  return (
    <span className="inline-flex gap-1">
      <Badge tone={tone}>{r.purpose}</Badge>
      {r.kind === "Anfrage" && <Badge tone="warn">Anfrage</Badge>}
    </span>
  );
}

/** Kleine Flugzeug-Kachel mit Farbe und Kennzeichen. */
export function AircraftChip({ ac, className }: { ac: Pick<Aircraft, "id" | "short" | "color">; className?: string }) {
  return (
    <span
      className={clsx("inline-flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-white", className)}
      style={{ background: `linear-gradient(145deg, ${ac.color}, color-mix(in oklab, ${ac.color} 70%, black))` }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor">
        <path d="M21.5 15.2v-1.7L13.6 8.6V3.9a1.6 1.6 0 1 0-3.2 0v4.7l-7.9 4.9v1.7l7.9-2.4v4.5l-2.1 1.6v1.3l3.7-1.1 3.7 1.1v-1.3l-2.1-1.6v-4.5z" />
      </svg>
      <span className="mt-0.5 text-[9px] leading-none font-semibold tracking-wide opacity-90">{ac.short}</span>
    </span>
  );
}
