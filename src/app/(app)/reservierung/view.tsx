"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, PenLine, Trash2, UserRound } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, Chip, EmptyState, PageHeader, Segmented } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { AircraftChip, PurposeBadge } from "@/components/domain";
import { ReservationSheet, type ReservationDraft } from "@/components/reservation-sheet";
import { FlightSheet } from "@/components/flight-sheet";
import { useToast } from "@/components/ui/toast";
import { byId, personName } from "@/lib/selectors";
import {
  addDays,
  formatDateLong,
  formatTime,
  formatWeekdayShort,
  isoDate,
  minutesToTime,
  parseISO,
  relativeDay,
  sameDay,
  startOfDay,
} from "@/lib/format";
import { ORG } from "@/lib/constants";
import { sunTimes } from "@/lib/sun";
import type { Aircraft, Reservation } from "@/lib/types";

const DAY_START = 7;
const DAY_END = 21;
const HOUR_W = 72; // px pro Stunde
const ROW_H = 60;

type Filter = "alle" | "frei" | "Schulung" | "Charter" | "Simulator";

function minutesOfDay(d: Date) {
  return d.getHours() * 60 + d.getMinutes();
}

function Timeline({
  day,
  aircraft,
  onSlot,
  onOpen,
  now,
}: {
  day: Date;
  aircraft: Aircraft[];
  onSlot: (ac: Aircraft, minute: number) => void;
  onOpen: (r: Reservation) => void;
  now: Date;
}) {
  const { state } = useDemoState();
  const scroller = useRef<HTMLDivElement>(null);
  const hours = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i);
  const width = hours.length * HOUR_W;
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const sun = sunTimes(day, ORG.lat, ORG.lon);
  const x = (min: number) => ((min - DAY_START * 60) / 60) * HOUR_W;
  const duskX = Math.min(width, Math.max(0, x(minutesOfDay(sun.dusk))));
  const dawnX = Math.min(width, Math.max(0, x(minutesOfDay(sun.dawn))));
  const isToday = sameDay(day, now);

  useEffect(() => {
    // Zur aktuellen Uhrzeit (bzw. 8 Uhr) scrollen
    const target = isToday ? x(minutesOfDay(now)) - 80 : x(8 * 60) - 20;
    scroller.current?.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.getTime()]);

  return (
    <div ref={scroller} className="relative overflow-x-auto overscroll-x-contain">
      <div style={{ width: width + 128 }} className="relative">
        {/* Stundenleiste */}
        <div className="sticky top-0 z-10 flex border-b border-border bg-surface">
          <div className="sticky left-0 z-20 w-32 shrink-0 border-r border-border bg-surface px-3 py-2 text-xs font-medium text-muted">Flugzeug</div>
          <div className="relative h-9" style={{ width }}>
            {hours.slice(1).map((h) => (
              <span key={h} className="tnum absolute top-2.5 -translate-x-1/2 text-xs text-muted" style={{ left: x(h * 60) }}>
                {h}:00
              </span>
            ))}
          </div>
        </div>

        {aircraft.map((ac) => {
          const res = state.reservations.filter((r) => r.aircraftId === ac.id && parseISO(r.start) < dayEnd && parseISO(r.end) > dayStart);
          return (
            <div key={ac.id} className="flex border-b border-border last:border-b-0">
              <div className="sticky left-0 z-10 flex w-32 shrink-0 flex-col justify-center border-r border-border bg-surface px-3" style={{ height: ROW_H }}>
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className="size-2 rounded-full" style={{ background: ac.color }} />
                  {ac.id}
                </span>
                <span className="truncate text-[11px] text-muted">{ac.type}</span>
              </div>
              <div
                className="group relative cursor-pointer"
                style={{
                  width,
                  height: ROW_H,
                  backgroundImage: `repeating-linear-gradient(to right, var(--border) 0 1px, transparent 1px ${HOUR_W}px)`,
                }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const min = DAY_START * 60 + Math.floor(((e.clientX - rect.left) / HOUR_W) * 2) * 30;
                  onSlot(ac, min);
                }}
                role="button"
                aria-label={`${ac.id} – freie Zeit antippen, um zu reservieren`}
              >
                {/* Nacht-Schattierung */}
                {ac.group !== "Simulator" && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-0 bg-[#0f1b2d]/[0.05] dark:bg-black/25" style={{ width: dawnX }} />
                    <div className="pointer-events-none absolute inset-y-0 right-0 bg-[#0f1b2d]/[0.05] dark:bg-black/25" style={{ left: duskX }} />
                  </>
                )}
                {res.map((r) => {
                  const s = parseISO(r.start);
                  const e = parseISO(r.end);
                  const sm = s < dayStart ? DAY_START * 60 - 60 : minutesOfDay(s);
                  const em = e >= dayEnd ? DAY_END * 60 + 60 : minutesOfDay(e);
                  const left = Math.max(0, x(sm));
                  const right = Math.min(width, x(em));
                  if (right <= 0 || left >= width) return null;
                  const mine = r.pilotId === state.meId || r.instructorId === state.meId;
                  const maint = r.purpose === "Wartung";
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onOpen(r);
                      }}
                      className={clsx(
                        "absolute top-1.5 bottom-1.5 overflow-hidden rounded-lg px-2 text-left text-[11px] leading-tight transition-transform hover:z-10 hover:scale-[1.02]",
                        maint && "border border-danger/30 bg-danger-soft text-danger",
                        mine && "bg-brand text-white shadow-md ring-2 ring-brand/30 dark:text-[#06101f]",
                        !mine && !maint && "bg-[#cfdbea] text-[#22324b] dark:bg-[#22324b] dark:text-[#c7d4e6]",
                        r.kind === "Anfrage" && "border-2 border-dashed border-white/70",
                      )}
                      style={{
                        left,
                        width: Math.max(18, right - left - 2),
                        backgroundImage: maint ? "repeating-linear-gradient(135deg, transparent 0 6px, rgba(194,38,28,0.08) 6px 12px)" : undefined,
                      }}
                    >
                      <span className="block truncate pt-1 font-semibold">
                        {maint ? `Wartung · ${r.note ?? ""}` : mine ? "Du" : personName(state, r.pilotId, true)}
                      </span>
                      <span className="tnum block truncate opacity-80">
                        {s < dayStart ? "…" : r.start.slice(11)}–{e >= dayEnd ? "…" : r.end.slice(11)}
                        {r.instructorId && !maint ? ` · FI ${personName(state, r.instructorId, true)}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Jetzt-Linie */}
        {isToday && minutesOfDay(now) > DAY_START * 60 && minutesOfDay(now) < DAY_END * 60 && (
          <div className="pointer-events-none absolute top-9 bottom-0 z-[5] w-0.5 bg-accent" style={{ left: 128 + x(minutesOfDay(now)) }}>
            <span className="absolute -top-1 -left-[5px] size-3 rounded-full bg-accent" />
          </div>
        )}
      </div>
    </div>
  );
}

function ReservationDetail({ r, onClose, onEdit, onLog }: { r: Reservation | null; onClose: () => void; onEdit: (r: Reservation) => void; onLog: (r: Reservation) => void }) {
  const { state, cancelReservation } = useDemoState();
  const toast = useToast();
  if (!r) return null;
  const ac = byId(state.aircraft, r.aircraftId)!;
  const mine = r.pilotId === state.meId;
  const s = parseISO(r.start);
  const e = parseISO(r.end);
  const pilot = byId(state.people, r.pilotId);
  return (
    <Sheet open onClose={onClose} title={mine ? "Deine Reservierung" : r.purpose === "Wartung" ? "Wartung" : "Reservierung"}>
      <div className="space-y-4 pb-2">
        <div className="flex items-center gap-3">
          <AircraftChip ac={ac} className="size-12" />
          <div>
            <p className="text-lg font-semibold">{ac.id}</p>
            <p className="text-sm text-muted">{ac.type}</p>
          </div>
          <div className="ml-auto">
            <PurposeBadge r={r} />
          </div>
        </div>
        <dl className="divide-y divide-border rounded-2xl border border-border text-sm">
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-muted">Zeitraum</dt>
            <dd className="tnum text-right font-medium">
              {sameDay(s, e) ? `${formatDateLong(s)}, ${r.start.slice(11)}–${r.end.slice(11)}` : `${relativeDay(s)} ${formatTime(s)} – ${relativeDay(e)} ${formatTime(e)}`}
            </dd>
          </div>
          {r.purpose !== "Wartung" && (
            <div className="flex justify-between px-4 py-3">
              <dt className="text-muted">Pilot</dt>
              <dd className="font-medium">{mine ? "Du" : pilot ? `${pilot.firstName} ${pilot.lastName}` : "–"}</dd>
            </div>
          )}
          {r.instructorId && (
            <div className="flex justify-between px-4 py-3">
              <dt className="text-muted">Fluglehrer</dt>
              <dd className="font-medium">{personName(state, r.instructorId)}</dd>
            </div>
          )}
          {r.plannedMinutes && (
            <div className="flex justify-between px-4 py-3">
              <dt className="text-muted">Geplante Flugzeit</dt>
              <dd className="font-medium">{r.plannedMinutes} min</dd>
            </div>
          )}
          {r.note && (
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">Kommentar</dt>
              <dd className="text-right font-medium">{r.note}</dd>
            </div>
          )}
        </dl>
        {r.kind === "Anfrage" && <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">Anfrage – wartet auf Bestätigung durch den Fluglehrer.</p>}
        {mine && (
          <div className="grid grid-cols-2 gap-2">
            {s <= new Date() ? (
              <Button onClick={() => onLog(r)}>
                <PenLine className="size-4" /> Flug erfassen
              </Button>
            ) : (
              <Button onClick={() => onEdit(r)}>Ändern</Button>
            )}
            <Button
              variant="danger"
              onClick={() => {
                cancelReservation(r.id);
                toast("Reservierung storniert");
                onClose();
              }}
            >
              <Trash2 className="size-4" /> Stornieren
            </Button>
          </div>
        )}
        {!mine && r.purpose !== "Wartung" && pilot && (
          <a href={`tel:${pilot.phone}`} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-surface-2">
            <UserRound className="size-4" /> {pilot.firstName} kontaktieren
          </a>
        )}
      </div>
    </Sheet>
  );
}

export function ReservationsView() {
  const { state } = useDemoState();
  const now = useNow();
  const [view, setView] = useState<"zeitleiste" | "meine">("zeitleiste");
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState<Filter>("alle");
  const [sheet, setSheet] = useState<{ draft?: ReservationDraft; edit?: Reservation } | null>(null);
  const [detail, setDetail] = useState<Reservation | null>(null);
  const [logRes, setLogRes] = useState<Reservation | null>(null);

  const today = useMemo(() => (now ? startOfDay(now) : null), [now]);
  if (!now || !today) return null;
  const day = addDays(today, offset);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  const aircraft = state.aircraft.filter((a) => {
    if (filter === "frei") return state.releasedAircraft.includes(a.id);
    if (filter === "alle") return true;
    return a.group === filter;
  });

  const mine = state.reservations
    .filter((r) => r.pilotId === state.meId && parseISO(r.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div>
      <PageHeader
        title="Reservierung"
        subtitle="Freie Zeit antippen, um ein Flugzeug zu buchen."
        actions={
          <Button onClick={() => setSheet({ draft: { date: isoDate(day) } })}>
            <CalendarPlus className="size-4" /> <span className="hidden sm:inline">Neue Reservierung</span>
            <span className="sm:hidden">Neu</span>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Ansicht"
          value={view}
          onChange={setView}
          options={[
            { value: "zeitleiste", label: "Zeitleiste" },
            { value: "meine", label: `Meine (${mine.length})` },
          ]}
        />
      </div>

      {view === "zeitleiste" ? (
        <>
          <div className="mb-3 flex items-center gap-2">
            <button type="button" aria-label="Vorheriger Tag" onClick={() => setOffset((o) => Math.max(0, o - 1))} className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-2 sm:flex">
              <ChevronLeft className="size-4" />
            </button>
            <div className="no-scrollbar -mx-4 flex flex-1 gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {days.map((d, i) => {
                const active = i === offset;
                const myCount = state.reservations.filter((r) => r.pilotId === state.meId && sameDay(parseISO(r.start), d)).length;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setOffset(i)}
                    aria-pressed={active}
                    className={clsx(
                      "relative flex w-[52px] shrink-0 flex-col items-center rounded-2xl border py-2 transition-colors",
                      active ? "border-brand bg-brand text-white dark:text-[#06101f]" : "border-border bg-surface hover:bg-surface-2",
                    )}
                  >
                    <span className={clsx("text-[11px] font-medium uppercase", active ? "opacity-85" : "text-muted")}>{i === 0 ? "Heute" : formatWeekdayShort(d)}</span>
                    <span className="text-lg leading-tight font-semibold">{d.getDate()}</span>
                    {myCount > 0 && <span className={clsx("absolute bottom-1 size-1.5 rounded-full", active ? "bg-white" : "bg-accent")} />}
                  </button>
                );
              })}
            </div>
            <button type="button" aria-label="Nächster Tag" onClick={() => setOffset((o) => Math.min(13, o + 1))} className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-2 sm:flex">
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {(
              [
                ["alle", "Alle"],
                ["frei", "Meine Freigaben"],
                ["Schulung", "Schulung"],
                ["Simulator", "Simulator"],
                ["Charter", "Charter"],
              ] as [Filter, string][]
            ).map(([v, l]) => (
              <Chip key={v} active={filter === v} onClick={() => setFilter(v)}>
                {l}
              </Chip>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="font-semibold">{formatDateLong(day)}</p>
              <div className="hidden items-center gap-3 text-xs text-muted sm:flex">
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-brand" /> Deine
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-[#cfdbea] dark:bg-[#22324b]" /> Belegt
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded border border-danger/30 bg-danger-soft" /> Wartung
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded bg-[#0f1b2d]/10 dark:bg-black/40" /> Nacht
                </span>
              </div>
            </div>
            <Timeline
              day={day}
              aircraft={aircraft}
              now={now}
              onOpen={setDetail}
              onSlot={(ac, min) => setSheet({ draft: { aircraftId: ac.id, date: isoDate(day), from: minutesToTime(min), to: minutesToTime(min + 120) } })}
            />
          </Card>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted sm:hidden">
            <Clock className="size-3.5" /> Seitlich wischen für weitere Uhrzeiten
          </p>
        </>
      ) : (
        <Card>
          {mine.length === 0 ? (
            <EmptyState icon={<CalendarPlus className="size-6" />} title="Keine anstehenden Reservierungen" action={<Button onClick={() => setSheet({})}>Flugzeug buchen</Button>} />
          ) : (
            <ul className="divide-y divide-border">
              {mine.map((r) => {
                const ac = byId(state.aircraft, r.aircraftId)!;
                const s = parseISO(r.start);
                const running = s <= now && parseISO(r.end) > now;
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => setDetail(r)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-2/60 sm:px-5">
                      <AircraftChip ac={ac} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {relativeDay(s, now)}, {r.start.slice(11)}–{r.end.slice(11)}
                        </p>
                        <p className="truncate text-sm text-muted">
                          {ac.id} · {r.purpose}
                          {r.instructorId ? ` mit ${personName(state, r.instructorId)}` : ""}
                        </p>
                      </div>
                      {running ? <Badge tone="ok" dot>Läuft</Badge> : r.kind === "Anfrage" ? <Badge tone="warn">Anfrage</Badge> : null}
                      <ChevronRight className="size-4 text-muted" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      <ReservationSheet open={!!sheet} onClose={() => setSheet(null)} draft={sheet?.draft} edit={sheet?.edit} />
      <ReservationDetail
        r={detail}
        onClose={() => setDetail(null)}
        onEdit={(r) => {
          setDetail(null);
          setSheet({ edit: r });
        }}
        onLog={(r) => {
          setDetail(null);
          setLogRes(r);
        }}
      />
      <FlightSheet open={!!logRes} onClose={() => setLogRes(null)} reservation={logRes ?? undefined} />
    </div>
  );
}
