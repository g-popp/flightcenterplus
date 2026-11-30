"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, CardHeader, PageHeader, Progress, linkClass } from "@/components/ui/primitives";
import { ReservationSheet, type ReservationDraft } from "@/components/reservation-sheet";
import { FlightSheet } from "@/components/flight-sheet";
import { useToast } from "@/components/ui/toast";
import { balance, byId, flightReadiness, myReservations, personName, pplProgress, trainingMatrix, trainingProgress } from "@/lib/selectors";
import { formatDate, formatDateLong, formatEUR, formatMinutes, formatTime, formatWeekdayShort, parseISO, relativeDay } from "@/lib/format";
import { ORG, PPL_REQUIREMENTS } from "@/lib/constants";
import { sunTimes } from "@/lib/sun";
import type { Reservation } from "@/lib/types";

function countdown(target: Date, now: Date) {
  const min = Math.round((target.getTime() - now.getTime()) / 60000);
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `in ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
  return null;
}

const th = "px-4 py-2 text-left text-xs font-medium text-muted";
const td = "px-4 py-2.5 text-sm";

function NextReservation({ r, now, onLog, onEdit }: { r: Reservation; now: Date; onLog: () => void; onEdit: () => void }) {
  const { state, endReservation } = useDemoState();
  const toast = useToast();
  const ac = byId(state.aircraft, r.aircraftId)!;
  const s = parseISO(r.start);
  const running = s <= now && parseISO(r.end) > now;
  const sun = sunTimes(s, ORG.lat, ORG.lon);
  const cd = running ? null : countdown(s, now);

  return (
    <div className="p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-lg font-semibold">
          {relativeDay(s, now)}, {r.start.slice(11)}–{r.end.slice(11)} Uhr
        </p>
        {running ? <Badge tone="ok">Läuft bis {r.end.slice(11)} Uhr</Badge> : cd && <span className="text-sm text-muted">Beginn {cd}</span>}
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
        <dt className="text-muted">Luftfahrzeug</dt>
        <dd>
          <Link href={`/flotte/${ac.id}`} className={linkClass}>
            {ac.id}
          </Link>{" "}
          <span className="text-muted">{ac.type}</span>
        </dd>
        <dt className="text-muted">Art</dt>
        <dd>
          {r.purpose}
          {r.instructorId ? ` mit ${personName(state, r.instructorId)}` : ""}
          {r.kind === "Anfrage" && " (Anfrage, noch nicht bestätigt)"}
        </dd>
        {r.note && (
          <>
            <dt className="text-muted">Kommentar</dt>
            <dd>{r.note}</dd>
          </>
        )}
        <dt className="text-muted">Tageslicht</dt>
        <dd className="tnum">
          Sonnenuntergang {formatTime(sun.sunset)} Uhr, Dämmerung bis {formatTime(sun.dusk)} Uhr
        </dd>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        {running ? (
          <>
            <Button onClick={onLog}>Flug erfassen</Button>
            <Button
              variant="secondary"
              onClick={() => {
                endReservation(r.id);
                toast("Reservierung beendet. Das Flugzeug ist wieder frei.");
              }}
            >
              Jetzt beenden
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onEdit}>
            Ändern
          </Button>
        )}
      </div>
    </div>
  );
}

export function DashboardView() {
  const { state } = useDemoState();
  const now = useNow();
  const [resOpen, setResOpen] = useState<{ draft?: ReservationDraft; edit?: Reservation } | null>(null);
  const [flightRes, setFlightRes] = useState<Reservation | null | undefined>(undefined);

  if (!now) return null;
  const upcoming = myReservations(state, now);
  const next = upcoming[0];
  const readiness = flightReadiness(state, now);
  const matrix = trainingMatrix(state, now).slice(0, 3);
  const ppl = pplProgress(state);
  const tp = trainingProgress(state);
  const bal = balance(state);
  const akonto = balance(state, "Akontozahlung");
  const openInvoice = state.invoices.find((i) => i.status === "offen");
  const events = state.events
    .filter((e) => parseISO(e.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 4);
  const recent = state.flights.slice(0, 5);
  const more = <span aria-hidden> ›</span>;

  return (
    <div>
      <PageHeader
        title="Übersicht"
        subtitle={`${formatDateLong(now)} ${now.getFullYear()}`}
        actions={
          <>
            <Button onClick={() => setResOpen({})}>Reservieren</Button>
            <Button variant="secondary" onClick={() => setFlightRes(null)}>
              Flug erfassen
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="Meine Reservierungen"
              action={
                <Link href="/reservierung" className={linkClass}>
                  Kalender{more}
                </Link>
              }
            />
            {next ? (
              <>
                <NextReservation r={next} now={now} onLog={() => setFlightRes(next)} onEdit={() => setResOpen({ edit: next })} />
                {upcoming.length > 1 && (
                  <ul className="divide-y divide-border border-t border-border">
                    {upcoming.slice(1, 5).map((r) => {
                      const s = parseISO(r.start);
                      return (
                        <li key={r.id}>
                          <button type="button" onClick={() => setResOpen({ edit: r })} className="grid w-full grid-cols-[5.5rem_1fr_auto] items-baseline gap-x-3 px-4 py-2.5 text-left text-sm hover:bg-surface-2">
                            <span className="tnum text-muted">
                              {formatWeekdayShort(s)}, {formatDate(s).slice(0, 6)}
                            </span>
                            <span className="min-w-0">
                              <span className="tnum font-medium">
                                {r.start.slice(11)}–{r.end.slice(11)}
                              </span>{" "}
                              {r.aircraftId}
                              <span className="block truncate text-muted sm:inline sm:pl-2">
                                {r.purpose}
                                {r.instructorId ? ` mit ${personName(state, r.instructorId, true)}` : ""}
                              </span>
                            </span>
                            {r.kind === "Anfrage" ? <Badge tone="warn">Anfrage</Badge> : <span />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            ) : (
              <p className="p-4 text-sm text-muted">Keine anstehenden Reservierungen.</p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Ausbildung PPL(A)"
              action={
                <Link href="/ausbildung" className={linkClass}>
                  Lehrplan{more}
                </Link>
              }
            />
            <div className="grid gap-x-8 gap-y-4 p-4 sm:grid-cols-2">
              <div className="space-y-3 text-sm">
                <div>
                  <div className="mb-1 flex justify-between">
                    <span>Praxis</span>
                    <span className="tnum text-muted">
                      {tp.done} von {tp.total} Übungen
                    </span>
                  </div>
                  <Progress value={tp.practice} label="Fortschritt Praxis" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between">
                    <span>Theorie</span>
                    <span className="tnum text-muted">{Math.round(tp.theory * 100)} %</span>
                  </div>
                  <Progress value={tp.theory} label="Fortschritt Theorie" />
                </div>
                {tp.current && (
                  <p className="pt-1 text-muted">
                    Nächste Übung: <span className="text-text">{tp.current.code} {tp.current.title}</span>
                  </p>
                )}
              </div>
              <table className="tnum w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted">
                    <th className="pb-1.5 text-left font-medium">Flugzeit</th>
                    <th className="pb-1.5 text-right font-medium">Ist</th>
                    <th className="pb-1.5 text-right font-medium">Soll</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border border-t border-border">
                  {[
                    { label: "Gesamt", v: ppl.total, req: PPL_REQUIREMENTS.totalMin },
                    { label: "Mit Fluglehrer", v: ppl.dual, req: PPL_REQUIREMENTS.dualMin },
                    { label: "Allein", v: ppl.solo, req: PPL_REQUIREMENTS.soloMin },
                  ].map((x) => (
                    <tr key={x.label}>
                      <td className="py-1.5">{x.label}</td>
                      <td className="py-1.5 text-right font-medium">{formatMinutes(x.v)}</td>
                      <td className="py-1.5 text-right text-muted">{x.req / 60}:00</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Letzte Flüge"
              action={
                <Link href="/flugbuch" className={linkClass}>
                  Flugbuch{more}
                </Link>
              }
            />
            <table className="w-full">
              <thead className="hidden border-b border-border bg-surface-2 sm:table-header-group">
                <tr>
                  <th className={th}>Datum</th>
                  <th className={th}>LFZ</th>
                  <th className={th}>Strecke</th>
                  <th className={clsx(th, "text-right")}>Landungen</th>
                  <th className={clsx(th, "text-right")}>Flugzeit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recent.map((f) => (
                  <tr key={f.id}>
                    <td className={clsx(td, "tnum whitespace-nowrap text-muted")}>{formatDate(parseISO(f.date)).slice(0, 6)}</td>
                    <td className={clsx(td, "hidden whitespace-nowrap sm:table-cell")}>{f.aircraftId}</td>
                    <td className={clsx(td, "w-full")}>
                      {f.from === f.to ? `${f.from} (Platzrunden)` : `${f.from} – ${f.to}`}
                      <span className="block text-xs text-muted sm:hidden">
                        {f.aircraftId} · {f.landings} Ldg.
                      </span>
                    </td>
                    <td className={clsx(td, "tnum hidden text-right sm:table-cell")}>{f.landings}</td>
                    <td className={clsx(td, "tnum text-right font-medium")}>{formatMinutes(f.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader
              title="Flugbereitschaft"
              action={
                <Link href="/profil" className={linkClass}>
                  Lizenzen{more}
                </Link>
              }
            />
            <ul className="divide-y divide-border">
              {readiness.items.map(({ license: l, state: st }) => (
                <li key={l.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    {l.name}
                    <span className="tnum block text-xs text-muted">{l.expires ? `gültig bis ${formatDate(parseISO(l.expires))}` : "unbefristet"}</span>
                  </span>
                  <span className={clsx("shrink-0 font-medium", st === "abgelaufen" ? "text-danger" : st === "bald" ? "text-warn" : "text-ok")}>
                    {st === "abgelaufen" ? "Abgelaufen" : st === "bald" ? "Läuft bald ab" : "Gültig"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Trainingsstand" />
            <table className="tnum w-full">
              <thead className="border-b border-border bg-surface-2">
                <tr>
                  <th className={th}>Zeitraum</th>
                  <th className={clsx(th, "text-right")}>Landungen</th>
                  <th className={clsx(th, "text-right")}>Flugzeit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {matrix.map((m) => (
                  <tr key={m.label}>
                    <td className={td}>{m.label}</td>
                    <td className={clsx(td, "text-right")}>{m.starts}</td>
                    <td className={clsx(td, "text-right font-medium")}>{formatMinutes(m.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card>
            <CardHeader
              title="Meine Konten"
              action={
                <Link href="/finanzen" className={linkClass}>
                  Kontoauszug{more}
                </Link>
              }
            />
            <dl className="divide-y divide-border text-sm">
              <div className="flex justify-between px-4 py-2.5">
                <dt>Personenkonto</dt>
                <dd className={clsx("tnum font-medium", bal < 0 && "text-danger")}>{formatEUR(bal)}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt>Akontozahlung</dt>
                <dd className="tnum font-medium">{formatEUR(akonto)}</dd>
              </div>
            </dl>
            {openInvoice && (
              <p className="border-t border-border px-4 py-2.5 text-xs text-muted">
                {openInvoice.title} vom {formatDate(parseISO(openInvoice.date))} über {formatEUR(openInvoice.amount)} wird per Lastschrift eingezogen.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Termine"
              action={
                <Link href="/termine" className={linkClass}>
                  Alle{more}
                </Link>
              }
            />
            <ul className="divide-y divide-border">
              {events.map((e) => {
                const s = parseISO(e.start);
                return (
                  <li key={e.id} className="grid grid-cols-[5.5rem_1fr] gap-x-3 px-4 py-2.5 text-sm">
                    <span className="tnum text-muted">
                      {formatWeekdayShort(s)}, {formatDate(s).slice(0, 6)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{e.title}</span>
                      <span className="tnum block truncate text-xs text-muted">
                        {formatTime(s)} Uhr, {e.location}
                        {e.joined && " · angemeldet"}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {state.news.length > 0 && (
            <Card>
              <CardHeader title="Mitteilungen" />
              <ul className="divide-y divide-border">
                {state.news.slice(0, 2).map((n) => (
                  <li key={n.id} className="px-4 py-3 text-sm">
                    <p className="font-medium">{n.title}</p>
                    <p className="mt-0.5 text-muted">{n.text}</p>
                    <p className="tnum mt-1 text-xs text-muted">
                      {formatDate(parseISO(n.date))}, {personName(state, n.author)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <ReservationSheet open={!!resOpen} onClose={() => setResOpen(null)} draft={resOpen?.draft} edit={resOpen?.edit} />
      <FlightSheet open={flightRes !== undefined} onClose={() => setFlightRes(undefined)} reservation={flightRes ?? undefined} />
    </div>
  );
}
