"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  ChevronRight,
  CircleCheck,
  Clock,
  FileText,
  GraduationCap,
  Megaphone,
  PenLine,
  ShieldCheck,
  Sunrise,
  Sunset,
  TriangleAlert,
  UserRound,
  Wrench,
} from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, ButtonLink, Card, CardHeader, Progress } from "@/components/ui/primitives";
import { AircraftChip, PurposeBadge } from "@/components/domain";
import { ReservationSheet, type ReservationDraft } from "@/components/reservation-sheet";
import { FlightSheet } from "@/components/flight-sheet";
import { DefectSheet } from "@/components/defect-sheet";
import { useToast } from "@/components/ui/toast";
import {
  balance,
  byId,
  flightReadiness,
  myReservations,
  personName,
  pplProgress,
  trainingMatrix,
  trainingProgress,
} from "@/lib/selectors";
import {
  formatDateLong,
  formatDateShort,
  formatEUR,
  formatMinutes,
  formatTime,
  formatWeekdayShort,
  parseISO,
  relativeDay,
} from "@/lib/format";
import { ORG, PPL_REQUIREMENTS, airfieldName } from "@/lib/constants";
import { sunTimes, formatUtc } from "@/lib/sun";
import type { Reservation } from "@/lib/types";

function greeting(h: number) {
  if (h < 11) return "Guten Morgen";
  if (h < 18) return "Hallo";
  return "Guten Abend";
}

function countdown(target: Date, now: Date) {
  const min = Math.round((target.getTime() - now.getTime()) / 60000);
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `in ${h} h ${min % 60 ? `${min % 60} min` : ""}`.trim();
  return relativeDay(target, now);
}

function NextFlightCard({ r, now, onLog, onEdit }: { r: Reservation; now: Date; onLog: () => void; onEdit: () => void }) {
  const { state, endReservation } = useDemoState();
  const toast = useToast();
  const ac = byId(state.aircraft, r.aircraftId)!;
  const s = parseISO(r.start);
  const e = parseISO(r.end);
  const running = s <= now && e > now;
  const sun = sunTimes(s, ORG.lat, ORG.lon);

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.07] dark:opacity-[0.12]"
        style={{ background: `radial-gradient(600px 220px at 100% 0%, ${ac.color}, transparent 70%)` }}
      />
      <div className="relative p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{running ? "Läuft gerade" : "Nächster Flug"}</p>
          {running ? (
            <Badge tone="ok" dot>
              bis {r.end.slice(11)}
            </Badge>
          ) : (
            <Badge tone="brand">
              <Clock className="size-3" /> {countdown(s, now)}
            </Badge>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3.5">
          <AircraftChip ac={ac} className="size-14 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-xl font-semibold tracking-tight sm:text-2xl">
              {relativeDay(s, now)}, {r.start.slice(11)}–{r.end.slice(11)}
            </p>
            <p className="truncate text-sm text-muted">
              {ac.id} · {ac.type}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <PurposeBadge r={r} />
          {r.instructorId && (
            <span className="inline-flex items-center gap-1.5 text-muted">
              <UserRound className="size-4" /> {personName(state, r.instructorId)}
            </span>
          )}
          {r.note && <span className="text-muted">„{r.note}“</span>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-surface-2/70 px-3 py-2 text-xs text-muted">
          <span className="tnum inline-flex items-center gap-1.5">
            <Sunrise className="size-3.5" /> {formatTime(sun.sunrise)}
          </span>
          <span className="tnum inline-flex items-center gap-1.5">
            <Sunset className="size-3.5" /> {formatTime(sun.sunset)}
          </span>
          <span className="tnum">
            Dämmerung {formatTime(sun.dusk)} · {formatUtc(sun.dusk)} UTC
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex [&>*]:min-w-0">
          {running ? (
            <>
              <Button onClick={onLog}>
                <PenLine className="size-4" /> Flug erfassen
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  endReservation(r.id);
                  toast("Reservierung beendet – Flugzeug wieder frei");
                }}
              >
                Jetzt beenden
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={onEdit}>
                Ändern
              </Button>
              <ButtonLink href="/reservierung" variant="ghost">
                Alle <ArrowRight className="size-4" />
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function QuickAction({ icon: Icon, label, onClick, href, tone }: { icon: typeof BookOpen; label: string; onClick?: () => void; href?: string; tone: string }) {
  const inner = (
    <>
      <span className={clsx("flex size-11 items-center justify-center rounded-2xl", tone)}>
        <Icon className="size-[22px]" />
      </span>
      <span className="text-[13px] leading-tight font-medium">{label}</span>
    </>
  );
  const cls = "flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-3 text-center transition-colors hover:bg-surface-2 sm:p-4";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function DashboardView() {
  const { state } = useDemoState();
  const now = useNow();
  const [resOpen, setResOpen] = useState<{ draft?: ReservationDraft; edit?: Reservation } | null>(null);
  const [flightRes, setFlightRes] = useState<Reservation | null | undefined>(undefined);
  const [defectOpen, setDefectOpen] = useState(false);

  if (!now) return null;
  const me = byId(state.people, state.meId)!;
  const upcoming = myReservations(state, now);
  const next = upcoming[0];
  const readiness = flightReadiness(state, now);
  const matrix = trainingMatrix(state, now);
  const ppl = pplProgress(state);
  const tp = trainingProgress(state);
  const bal = balance(state);
  const akonto = balance(state, "Akontozahlung");
  const lastInvoice = state.invoices[0];
  const events = state.events.filter((e) => parseISO(e.end) >= now).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 3);
  const recent = state.flights.slice(0, 4);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted">{formatDateLong(now)}</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
          {greeting(now.getHours())}, {me.firstName} 👋
        </h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          {next ? (
            <NextFlightCard r={next} now={now} onLog={() => setFlightRes(next)} onEdit={() => setResOpen({ edit: next })} />
          ) : (
            <Card className="p-5">
              <p className="font-medium">Keine Reservierung geplant</p>
              <p className="mt-1 text-sm text-muted">Buche dein nächstes Flugzeug in wenigen Sekunden.</p>
              <Button className="mt-4" onClick={() => setResOpen({})}>
                <CalendarPlus className="size-4" /> Flugzeug buchen
              </Button>
            </Card>
          )}

          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            <QuickAction icon={CalendarPlus} label="Buchen" onClick={() => setResOpen({})} tone="bg-brand-soft text-brand" />
            <QuickAction icon={PenLine} label="Flug erfassen" onClick={() => setFlightRes(null)} tone="bg-ok-soft text-ok" />
            <QuickAction icon={Wrench} label="Mangel melden" onClick={() => setDefectOpen(true)} tone="bg-warn-soft text-warn" />
            <QuickAction icon={FileText} label="Dokumente" href="/dokumente" tone="bg-info-soft text-info" />
          </div>

          {upcoming.length > 1 && (
            <Card>
              <CardHeader
                title="Weitere Reservierungen"
                action={
                  <Link href="/reservierung" className="text-sm font-medium text-brand">
                    Alle
                  </Link>
                }
              />
              <ul className="mt-2 divide-y divide-border">
                {upcoming.slice(1, 4).map((r) => {
                  const ac = byId(state.aircraft, r.aircraftId)!;
                  const s = parseISO(r.start);
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => setResOpen({ edit: r })} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/60 sm:px-5">
                        <div className="w-12 shrink-0 text-center">
                          <p className="text-xs text-muted uppercase">{formatWeekdayShort(s)}</p>
                          <p className="text-lg leading-tight font-semibold">{s.getDate()}.</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">
                            {r.start.slice(11)}–{r.end.slice(11)} · {ac.id}
                          </p>
                          <p className="truncate text-sm text-muted">
                            {r.purpose}
                            {r.instructorId ? ` mit ${personName(state, r.instructorId, true)}` : ""}
                            {r.note ? ` · ${r.note}` : ""}
                          </p>
                        </div>
                        {r.kind === "Anfrage" && <Badge tone="warn">Anfrage</Badge>}
                        <ChevronRight className="size-4 text-muted" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Ausbildung PPL(A)"
              subtitle={tp.current ? `Aktuell: ${tp.current.code} – ${tp.current.title}` : undefined}
              action={
                <Link href="/ausbildung" className="text-sm font-medium text-brand">
                  Details
                </Link>
              }
            />
            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium">Praxis</span>
                    <span className="tnum text-muted">
                      {tp.done} / {tp.total} Übungen
                    </span>
                  </div>
                  <Progress value={tp.practice} label="Fortschritt Praxis" />
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium">Theorie</span>
                    <span className="tnum text-muted">{Math.round(tp.theory * 100)} %</span>
                  </div>
                  <Progress value={tp.theory} tone="info" label="Fortschritt Theorie" />
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                {[
                  { label: "Gesamt", v: ppl.total, req: PPL_REQUIREMENTS.totalMin },
                  { label: "Mit Fluglehrer", v: ppl.dual, req: PPL_REQUIREMENTS.dualMin },
                  { label: "Allein", v: ppl.solo, req: PPL_REQUIREMENTS.soloMin },
                ].map((x) => (
                  <div key={x.label} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-muted">{x.label}</span>
                    <Progress value={x.v / x.req} tone={x.v >= x.req ? "ok" : "brand"} className="h-1.5 flex-1" label={x.label} />
                    <span className="tnum w-20 shrink-0 text-right font-medium">
                      {formatMinutes(x.v)} <span className="font-normal text-muted">/ {x.req / 60}h</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Letzte Flüge"
              action={
                <Link href="/flugbuch" className="text-sm font-medium text-brand">
                  Flugbuch
                </Link>
              }
            />
            <ul className="mt-2 divide-y divide-border">
              {recent.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <AircraftChip ac={byId(state.aircraft, f.aircraftId)!} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {f.from === f.to ? `Platzrunden ${f.from}` : `${f.from} → ${f.to}`}
                      <span className="font-normal text-muted"> · {airfieldName(f.to)}</span>
                    </p>
                    <p className="truncate text-sm text-muted">
                      {[formatDateShort(parseISO(f.date)), f.note].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tnum font-medium">{formatMinutes(f.minutes)}</p>
                    <p className="text-xs text-muted">{f.role === "Solo" ? "Allein" : "Dual"}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader
              title="Darf ich fliegen?"
              action={
                readiness.worst === "ok" ? (
                  <Badge tone="ok">
                    <ShieldCheck className="size-3.5" /> Alles gültig
                  </Badge>
                ) : (
                  <Badge tone={readiness.worst === "bald" ? "warn" : "danger"}>
                    <TriangleAlert className="size-3.5" /> Prüfen
                  </Badge>
                )
              }
            />
            <ul className="space-y-2 p-4 sm:p-5">
              {readiness.items.map(({ license: l, state: st, days }) => (
                <li key={l.id} className="flex items-center gap-3">
                  <span
                    className={clsx(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      st === "abgelaufen" ? "bg-danger-soft text-danger" : st === "bald" ? "bg-warn-soft text-warn" : "bg-ok-soft text-ok",
                    )}
                  >
                    {st === "ok" || st === "unbefristet" ? <CircleCheck className="size-4" /> : <TriangleAlert className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{l.name}</p>
                    <p className="truncate text-xs text-muted">
                      {l.expires ? `gültig bis ${formatDateShort(parseISO(l.expires))} ${parseISO(l.expires).getFullYear()}` : l.detail}
                    </p>
                  </div>
                  {days !== null && <span className="tnum text-xs text-muted">{days} Tage</span>}
                </li>
              ))}
            </ul>
            <div className="border-t border-border px-4 py-3 sm:px-5">
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Trainingsstand</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                {matrix.slice(0, 3).map((m) => (
                  <div key={m.label} className="rounded-xl bg-surface-2/70 py-2">
                    <p className="text-[11px] text-muted">{m.label}</p>
                    <p className="tnum text-sm font-semibold">{formatMinutes(m.minutes)} h</p>
                    <p className="tnum text-[11px] text-muted">{m.starts} Landungen</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Meine Konten"
              action={
                <Link href="/finanzen" className="text-sm font-medium text-brand">
                  Details
                </Link>
              }
            />
            <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
              <div>
                <p className="text-xs text-muted">Personenkonto</p>
                <p className={clsx("tnum text-xl font-semibold tracking-tight", bal < 0 ? "text-danger" : "text-ok")}>{formatEUR(bal)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Akontozahlung</p>
                <p className="tnum text-xl font-semibold tracking-tight">{formatEUR(akonto)}</p>
              </div>
            </div>
            {lastInvoice && (
              <Link href="/finanzen" className="mx-4 mb-4 flex items-center gap-3 rounded-xl bg-surface-2/70 px-3 py-2.5 text-sm sm:mx-5">
                <FileText className="size-4 text-muted" />
                <span className="flex-1">
                  {lastInvoice.title} {formatDateShort(parseISO(lastInvoice.date))}
                  {lastInvoice.status === "offen" && <span className="text-muted"> · Lastschrift folgt</span>}
                </span>
                <span className="tnum font-medium">{formatEUR(lastInvoice.amount)}</span>
              </Link>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Termine"
              action={
                <Link href="/termine" className="text-sm font-medium text-brand">
                  Alle
                </Link>
              }
            />
            <ul className="mt-1 divide-y divide-border">
              {events.map((e) => {
                const s = parseISO(e.start);
                return (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-2">
                      <span className="text-[10px] font-semibold text-accent uppercase">{formatWeekdayShort(s)}</span>
                      <span className="text-base leading-none font-semibold">{s.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{e.title}</p>
                      <p className="truncate text-xs text-muted">
                        {formatTime(s)} · {e.location}
                      </p>
                    </div>
                    {e.joined && <CircleCheck className="size-4 text-ok" aria-label="Angemeldet" />}
                  </li>
                );
              })}
            </ul>
          </Card>

          {state.news[0] && (
            <Card className="p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
                <Megaphone className="size-3.5" /> News
              </div>
              {state.news.slice(0, 2).map((n) => (
                <div key={n.id} className="mt-3">
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.text}</p>
                  <p className="mt-1 text-xs text-muted">
                    {personName(state, n.author)} · {relativeDay(parseISO(n.date), now)}
                  </p>
                </div>
              ))}
            </Card>
          )}

          <Link href="/ausbildung" className="flex items-center gap-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted hover:bg-surface">
            <GraduationCap className="size-5" />
            Theorieprüfung geplant am {formatDateShort(parseISO(state.training.theoryExam!))}
            <ChevronRight className="ml-auto size-4" />
          </Link>
        </div>
      </div>

      <ReservationSheet open={!!resOpen} onClose={() => setResOpen(null)} draft={resOpen?.draft} edit={resOpen?.edit} />
      <FlightSheet open={flightRes !== undefined} onClose={() => setFlightRes(undefined)} reservation={flightRes ?? undefined} />
      <DefectSheet open={defectOpen} onClose={() => setDefectOpen(false)} />
    </div>
  );
}
