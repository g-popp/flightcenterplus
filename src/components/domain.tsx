"use client";

import clsx from "clsx";
import type { Aircraft, Reservation } from "@/lib/types";
import { Badge } from "./ui/primitives";

export function AircraftStatusBadge({ ac }: { ac: Aircraft }) {
  if (ac.status === "grounded") return <Badge tone="danger">Gesperrt</Badge>;
  if (ac.status === "wartung") return <Badge tone="warn">In Wartung</Badge>;
  return <Badge tone="ok">Einsatzbereit</Badge>;
}

export function PurposeBadge({ r }: { r: Pick<Reservation, "purpose" | "kind"> }) {
  return (
    <span className="inline-flex gap-1">
      <Badge tone={r.purpose === "Wartung" ? "warn" : "neutral"}>{r.purpose}</Badge>
      {r.kind === "Anfrage" && <Badge tone="warn">Anfrage</Badge>}
    </span>
  );
}

/** Neutrale Typ-Marke (ICAO-Kurzbezeichnung) vor einem Kennzeichen. */
export function AircraftChip({ ac, className }: { ac: Pick<Aircraft, "short">; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex h-9 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-[11px] font-semibold tracking-wide text-muted",
        className,
      )}
      aria-hidden
    >
      {ac.short}
    </span>
  );
}
