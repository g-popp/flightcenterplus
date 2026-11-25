"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CalendarPlus, FileText, Gauge, MapPin, Users, Wrench } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, CardHeader, EmptyState, Progress } from "@/components/ui/primitives";
import { AircraftChip, AircraftStatusBadge } from "@/components/domain";
import { ReservationSheet } from "@/components/reservation-sheet";
import { DefectSheet } from "@/components/defect-sheet";
import { personName, serviceRemaining } from "@/lib/selectors";
import { formatDateShort, formatEUR, formatMinutes, isoDate, parseISO, relativeDay } from "@/lib/format";

export function AircraftView({ id }: { id: string }) {
  const { state } = useDemoState();
  const now = useNow();
  const [book, setBook] = useState(false);
  const [defect, setDefect] = useState(false);
  const ac = state.aircraft.find((a) => a.id === id);
  if (!now) return null;
  if (!ac)
    return (
      <EmptyState icon={<Wrench className="size-6" />} title="Flugzeug nicht gefunden" action={<Link href="/flotte" className="text-brand">Zur Flotte</Link>} />
    );

  const defects = state.defects.filter((d) => d.aircraftId === ac.id);
  const upcoming = state.reservations
    .filter((r) => r.aircraftId === ac.id && parseISO(r.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 5);
  const log = state.flights.filter((f) => f.aircraftId === ac.id).slice(0, 5);
  const docs = state.documents.filter((d) => d.aircraftId === ac.id);
  const rem = ac.nextService ? serviceRemaining(ac.hobbs, ac.nextService.dueAt) : null;

  return (
    <div>
      <Link href="/flotte" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-text">
        <ArrowLeft className="size-4" /> Flotte
      </Link>

      <Card className="relative mb-5 overflow-hidden">
        <div aria-hidden className="absolute inset-0 opacity-10" style={{ background: `radial-gradient(700px 260px at 100% 0%, ${ac.color}, transparent 70%)` }} />
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <AircraftChip ac={ac} className="size-16 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{ac.id}</h1>
              <AircraftStatusBadge ac={ac} />
              {state.releasedAircraft.includes(ac.id) && <Badge tone="brand">Alleinflug-Freigabe</Badge>}
            </div>
            <p className="text-muted">{ac.type}{ac.year ? ` · Baujahr ${ac.year}` : ""}</p>
            {ac.statusNote && ac.status !== "verfuegbar" && <p className="mt-1 text-sm text-warn">{ac.statusNote}</p>}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setBook(true)}>
              <CalendarPlus className="size-4" /> Buchen
            </Button>
            {ac.group !== "Simulator" && (
              <Button variant="secondary" onClick={() => setDefect(true)}>
                <Wrench className="size-4" /> Mangel
              </Button>
            )}
          </div>
        </div>
        <div className="relative grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-4">
          {[
            { icon: Gauge, label: "Preis", value: `${formatEUR(ac.pricePerHour)} /h` },
            { icon: Users, label: "Sitze", value: String(ac.seats) },
            { icon: MapPin, label: "Heimatplatz", value: ac.base },
            { icon: Gauge, label: "Reise", value: ac.cruiseKt ? `${ac.cruiseKt} kt` : "–" },
          ].map((x) => (
            <div key={x.label} className="bg-surface px-5 py-3">
              <p className="text-xs text-muted">{x.label}</p>
              <p className="tnum font-semibold">{x.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Nächste Reservierungen" />
          {upcoming.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Keine Reservierungen – das Flugzeug ist frei.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {upcoming.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                  <span>
                    <span className="font-medium">{relativeDay(parseISO(r.start), now)}</span>{" "}
                    <span className="tnum text-muted">
                      {r.start.slice(11)}–{r.end.slice(11)}
                    </span>
                  </span>
                  <span className={r.pilotId === state.meId ? "font-medium text-brand" : "text-muted"}>
                    {r.purpose === "Wartung" ? "Wartung" : r.pilotId === state.meId ? "Du" : personName(state, r.pilotId, true)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Technik & Wartung" />
          <div className="space-y-4 p-4 sm:p-5">
            {ac.nextService && rem !== null && (
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{ac.nextService.name}</span>
                  <span className="tnum text-muted">noch {rem.toFixed(1).replace(".", ",")} h</span>
                </div>
                <Progress value={1 - rem / ac.nextService.interval} tone={rem < 10 ? "warn" : "ok"} label="Wartungsintervall" />
              </div>
            )}
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted">Betriebsstunden</dt>
                <dd className="tnum font-medium">{ac.hobbs.toFixed(1).replace(".", ",")} h</dd>
              </div>
              {ac.arcUntil && (
                <div>
                  <dt className="text-muted">ARC gültig bis</dt>
                  <dd className="font-medium">{formatDateShort(parseISO(ac.arcUntil))} {ac.arcUntil.slice(0, 4)}</dd>
                </div>
              )}
              {ac.fuel && (
                <div>
                  <dt className="text-muted">Kraftstoff</dt>
                  <dd className="font-medium">{ac.fuel}</dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap gap-1.5">
              {ac.equipment.map((e) => (
                <Badge key={e}>{e}</Badge>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Mängelbuch" subtitle={`${defects.filter((d) => d.status !== "behoben").length} offen`} />
          {defects.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Keine Mängel eingetragen.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {defects.map((d) => (
                <li key={d.id} className="px-4 py-3 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{d.title}</p>
                    <Badge tone={d.status === "behoben" ? "ok" : d.severity === "flugrelevant" ? "danger" : d.severity === "mittel" ? "warn" : "neutral"}>
                      {d.status === "behoben" ? "Behoben" : d.status === "in Arbeit" ? "In Arbeit" : d.severity}
                    </Badge>
                  </div>
                  {d.description && <p className="mt-0.5 text-sm text-muted">{d.description}</p>}
                  <p className="mt-1 text-xs text-muted">
                    {formatDateShort(parseISO(d.date))} · {personName(state, d.reportedBy)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Meine Flüge mit diesem Flugzeug" />
          {log.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Noch keine Flüge.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {log.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                  <span>
                    <span className="font-medium">{f.from === f.to ? `Platzrunden ${f.from}` : `${f.from} → ${f.to}`}</span>
                    <span className="block text-xs text-muted">{formatDateShort(parseISO(f.date))}</span>
                  </span>
                  <span className="tnum font-medium">{formatMinutes(f.minutes)}</span>
                </li>
              ))}
            </ul>
          )}
          {docs.length > 0 && (
            <div className="border-t border-border p-4 sm:px-5">
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Dokumente</p>
              <ul className="space-y-1">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center gap-2 text-sm">
                    <FileText className="size-4 text-muted" /> {d.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <ReservationSheet open={book} onClose={() => setBook(false)} draft={{ aircraftId: ac.id, date: isoDate(now) }} />
      <DefectSheet open={defect} onClose={() => setDefect(false)} aircraftId={ac.id} />
    </div>
  );
}
