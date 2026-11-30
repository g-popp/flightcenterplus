"use client";

import Link from "next/link";
import { useState } from "react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, CardHeader, DataRow, EmptyState, Progress, linkClass } from "@/components/ui/primitives";
import { AircraftStatusBadge } from "@/components/domain";
import { ReservationSheet } from "@/components/reservation-sheet";
import { DefectSheet } from "@/components/defect-sheet";
import { personName, serviceRemaining } from "@/lib/selectors";
import { formatDate, formatEUR, formatMinutes, formatWeekdayShort, isoDate, parseISO } from "@/lib/format";

export function AircraftView({ id }: { id: string }) {
  const { state } = useDemoState();
  const now = useNow();
  const [book, setBook] = useState(false);
  const [defect, setDefect] = useState(false);
  const ac = state.aircraft.find((a) => a.id === id);
  if (!now) return null;
  if (!ac)
    return (
      <EmptyState
        title="Luftfahrzeug nicht gefunden"
        action={
          <Link href="/flotte" className={linkClass}>
            Zur Flotte
          </Link>
        }
      />
    );

  const defects = state.defects.filter((d) => d.aircraftId === ac.id);
  const upcoming = state.reservations
    .filter((r) => r.aircraftId === ac.id && parseISO(r.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 6);
  const log = state.flights.filter((f) => f.aircraftId === ac.id).slice(0, 5);
  const docs = state.documents.filter((d) => d.aircraftId === ac.id);
  const rem = ac.nextService ? serviceRemaining(ac.hobbs, ac.nextService.dueAt) : null;
  const released = state.releasedAircraft.includes(ac.id) && ac.group !== "Simulator";

  return (
    <div>
      <nav className="mb-2 text-sm text-muted" aria-label="Brotkrumen">
        <Link href="/flotte" className="text-link hover:underline">
          Flotte
        </Link>{" "}
        / {ac.id}
      </nav>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold sm:text-[22px]">{ac.id}</h1>
            <AircraftStatusBadge ac={ac} />
          </div>
          <p className="mt-0.5 text-sm text-muted">
            {[ac.type, ac.group, released && "Alleinflug freigegeben", ac.restriction].filter(Boolean).join(" · ")}
          </p>
          {ac.statusNote && ac.status !== "verfuegbar" && <p className="mt-1 text-sm text-warn">{ac.statusNote}</p>}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setBook(true)}>Reservieren</Button>
          {ac.group !== "Simulator" && (
            <Button variant="secondary" onClick={() => setDefect(true)}>
              Mangel melden
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Stammdaten" />
          <dl className="divide-y divide-border">
            <DataRow label="Muster">{ac.type}</DataRow>
            {ac.year && <DataRow label="Baujahr">{ac.year}</DataRow>}
            <DataRow label="Heimatflugplatz">{ac.base}</DataRow>
            <DataRow label="Sitzplätze">{ac.seats}</DataRow>
            {ac.cruiseKt && <DataRow label="Reisegeschwindigkeit">{ac.cruiseKt} kt</DataRow>}
            {ac.fuel && <DataRow label="Kraftstoff">{ac.fuel}</DataRow>}
            <DataRow label="Ausrüstung">{ac.equipment.join(", ")}</DataRow>
            <DataRow label="Preis je Stunde (nass)">{formatEUR(ac.pricePerHour)}</DataRow>
          </dl>
        </Card>

        <Card>
          <CardHeader title="Technik" />
          <dl className="divide-y divide-border">
            <DataRow label="Betriebsstunden">{ac.hobbs.toFixed(1).replace(".", ",")} h</DataRow>
            {ac.nextService && rem !== null && (
              <div className="px-4 py-2.5 text-sm">
                <div className="mb-1.5 flex justify-between gap-4">
                  <dt className="text-muted">{ac.nextService.name}</dt>
                  <dd className={`tnum ${rem < 10 ? "font-medium text-warn" : ""}`}>fällig in {rem.toFixed(1).replace(".", ",")} h</dd>
                </div>
                <Progress value={1 - rem / ac.nextService.interval} tone={rem < 10 ? "warn" : "brand"} label="Wartungsintervall" />
              </div>
            )}
            {ac.arcUntil && <DataRow label="ARC gültig bis">{formatDate(parseISO(ac.arcUntil))}</DataRow>}
          </dl>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Nächste Reservierungen" />
          {upcoming.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">Keine Reservierungen.</p>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.map((r) => {
                const s = parseISO(r.start);
                return (
                  <li key={r.id} className="tnum flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
                    <span>
                      <span className="text-muted">
                        {formatWeekdayShort(s)}, {formatDate(s).slice(0, 6)}
                      </span>{" "}
                      {r.start.slice(11)}–{r.end.slice(11)}
                    </span>
                    <span className={r.pilotId === state.meId ? "font-medium" : "text-muted"}>
                      {r.purpose === "Wartung" ? "Wartung" : r.pilotId === state.meId ? "Meine Reservierung" : personName(state, r.pilotId, true)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Mängelbuch" subtitle={`${defects.filter((d) => d.status !== "behoben").length} offen`} />
          {defects.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">Keine Mängel eingetragen.</p>
          ) : (
            <ul className="divide-y divide-border">
              {defects.map((d) => (
                <li key={d.id} className="px-4 py-2.5 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{d.title}</p>
                    <Badge tone={d.status === "behoben" ? "ok" : d.severity === "flugrelevant" ? "danger" : d.severity === "mittel" ? "warn" : "neutral"}>
                      {d.status === "behoben" ? "Behoben" : d.status === "in Arbeit" ? "In Arbeit" : `Offen, ${d.severity}`}
                    </Badge>
                  </div>
                  {d.description && <p className="mt-0.5 text-muted">{d.description}</p>}
                  <p className="tnum mt-0.5 text-xs text-muted">
                    {formatDate(parseISO(d.date))}, {personName(state, d.reportedBy)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Meine Flüge mit diesem Luftfahrzeug" />
          {log.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">Noch keine Flüge.</p>
          ) : (
            <ul className="divide-y divide-border">
              {log.map((f) => (
                <li key={f.id} className="tnum flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
                  <span>
                    <span className="text-muted">{formatDate(parseISO(f.date))}</span> {f.from === f.to ? `${f.from} (Platzrunden)` : `${f.from} – ${f.to}`}
                  </span>
                  <span className="font-medium">{formatMinutes(f.minutes)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {docs.length > 0 && (
          <Card className="overflow-hidden">
            <CardHeader title="Dokumente" />
            <ul className="divide-y divide-border">
              {docs.map((d) => (
                <li key={d.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
                  <span>{d.title}</span>
                  <span className="tnum shrink-0 text-xs text-muted">PDF, {d.size}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <ReservationSheet open={book} onClose={() => setBook(false)} draft={{ aircraftId: ac.id, date: isoDate(now) }} />
      <DefectSheet open={defect} onClose={() => setDefect(false)} aircraftId={ac.id} />
    </div>
  );
}
