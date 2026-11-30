"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, Chip, DataRow, EmptyState, PageHeader, Segmented } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { ReservationSheet, type ReservationDraft } from "@/components/reservation-sheet";
import { FlightSheet } from "@/components/flight-sheet";
import { useToast } from "@/components/ui/toast";
import { byId, personName } from "@/lib/selectors";
import { addDays, formatDate, formatDateLong, formatTime, formatWeekdayShort, isoDate, minutesToTime, parseISO, sameDay, startOfDay } from "@/lib/format";
import { ORG } from "@/lib/constants";
import { sunTimes } from "@/lib/sun";
import type { Aircraft, Reservation } from "@/lib/types";

const DAY_START = 7;
const DAY_END = 21;
const HOUR_W = 64; // px pro Stunde
const ROW_H = 46;
const LABEL_W = 112;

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
  const minWidth = hours.length * HOUR_W;
  const total = (DAY_END - DAY_START) * 60;
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const sun = sunTimes(day, ORG.lat, ORG.lon);
  /** Anteil der Tagesbreite (0..1) für eine Uhrzeit in Minuten */
  const frac = (min: number) => Math.min(1, Math.max(0, (min - DAY_START * 60) / total));
  const pct = (min: number) => `${frac(min) * 100}%`;
  const isToday = sameDay(day, now);

  useEffect(() => {
    // Zur aktuellen Uhrzeit (bzw. 8 Uhr) scrollen
    const el = scroller.current;
    if (!el) return;
    const w = el.scrollWidth - LABEL_W;
    el.scrollTo({ left: Math.max(0, isToday ? frac(minutesOfDay(now)) * w - 96 : frac(8 * 60) * w - 16) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.getTime()]);

  return (
    <div ref={scroller} className="relative overflow-x-auto overscroll-x-contain">
      <div style={{ minWidth: minWidth + LABEL_W }} className="relative w-full">
        {/* Stundenleiste */}
        <div className="sticky top-0 z-10 flex border-b border-border bg-surface-2">
          <div className="sticky left-0 z-20 shrink-0 border-r border-border bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted" style={{ width: LABEL_W }}>
            LFZ
          </div>
          <div className="relative h-7 flex-1">
            {hours.map((h) => (
              <span key={h} className="tnum absolute top-1.5 pl-1.5 text-xs text-muted" style={{ left: pct(h * 60) }}>
                {h}
              </span>
            ))}
          </div>
        </div>

        {aircraft.map((ac) => {
          const res = state.reservations.filter((r) => r.aircraftId === ac.id && parseISO(r.start) < dayEnd && parseISO(r.end) > dayStart);
          return (
            <div key={ac.id} className="flex border-b border-border last:border-b-0">
              <div className="sticky left-0 z-10 flex shrink-0 flex-col justify-center border-r border-border bg-surface px-3" style={{ height: ROW_H, width: LABEL_W }}>
                <span className="text-sm leading-tight font-medium">{ac.id}</span>
                <span className="truncate text-[11px] leading-tight text-muted">{ac.type}</span>
              </div>
              <div
                className="relative flex-1 cursor-pointer"
                style={{
                  height: ROW_H,
                  backgroundImage: "linear-gradient(to right, var(--border) 1px, transparent 1px)",
                  backgroundSize: `${100 / hours.length}% 100%`,
                }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const min = DAY_START * 60 + Math.floor(((e.clientX - rect.left) / rect.width) * hours.length * 2) * 30;
                  onSlot(ac, min);
                }}
                role="button"
                aria-label={`${ac.id}: freie Zeit wählen, um zu reservieren`}
              >
                {/* Nacht (vor Morgen- bzw. nach Abenddämmerung) */}
                {ac.group !== "Simulator" && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-0 bg-black/[0.045] dark:bg-black/30" style={{ width: pct(minutesOfDay(sun.dawn)) }} />
                    <div className="pointer-events-none absolute inset-y-0 right-0 bg-black/[0.045] dark:bg-black/30" style={{ left: pct(minutesOfDay(sun.dusk)) }} />
                  </>
                )}
                {res.map((r) => {
                  const s = parseISO(r.start);
                  const e = parseISO(r.end);
                  const sm = s < dayStart ? DAY_START * 60 - 60 : minutesOfDay(s);
                  const em = e >= dayEnd ? DAY_END * 60 + 60 : minutesOfDay(e);
                  const left = frac(sm);
                  const right = frac(em);
                  if (right <= 0 || left >= 1) return null;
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
                        "absolute top-1 bottom-1 overflow-hidden rounded-sm border px-1.5 text-left text-[11px] leading-[1.25]",
                        maint && "border-danger/25 bg-danger-soft text-danger",
                        mine && !maint && "border-brand bg-brand text-white dark:text-[#12161b]",
                        !mine && !maint && "border-border bg-surface-2 text-text hover:border-muted/60",
                        r.kind === "Anfrage" && "border-dashed",
                      )}
                      style={{ left: `calc(${left * 100}% + 1px)`, width: `calc(${(right - left) * 100}% - 2px)`, minWidth: 16 }}
                    >
                      <span className="block truncate font-medium">
                        {maint ? (r.note ?? "Wartung") : mine ? "Meine Reservierung" : personName(state, r.pilotId, true)}
                      </span>
                      <span className="tnum block truncate opacity-75">
                        {maint ? "Wartung" : `${s < dayStart ? "" : r.start.slice(11)}–${e >= dayEnd ? "" : r.end.slice(11)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Aktuelle Uhrzeit */}
        {isToday && minutesOfDay(now) > DAY_START * 60 && minutesOfDay(now) < DAY_END * 60 && (
          <div
            className="pointer-events-none absolute top-7 bottom-0 z-[5] w-0.5 bg-danger"
            style={{ left: `calc(${LABEL_W}px + (100% - ${LABEL_W}px) * ${frac(minutesOfDay(now))})` }}
          />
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
  const maint = r.purpose === "Wartung";
  return (
    <Sheet open onClose={onClose} title={maint ? "Wartung" : mine ? "Meine Reservierung" : "Reservierung"}>
      <dl className="-mx-5 -mt-4 divide-y divide-border border-b border-border sm:-mx-6">
        <DataRow label="Luftfahrzeug">
          <span className="font-medium">{ac.id}</span> {ac.type}
        </DataRow>
        <DataRow label="Von">
          {formatWeekdayShort(s)}, {formatDate(s)}, {formatTime(s)} Uhr
        </DataRow>
        <DataRow label="Bis">
          {formatWeekdayShort(e)}, {formatDate(e)}, {formatTime(e)} Uhr
        </DataRow>
        <DataRow label="Art">
          {r.purpose}
          {r.kind === "Anfrage" && " (Anfrage)"}
        </DataRow>
        {!maint && <DataRow label="Pilot">{pilot ? `${pilot.firstName} ${pilot.lastName}` : ""}</DataRow>}
        {r.instructorId && <DataRow label="Fluglehrer">{personName(state, r.instructorId)}</DataRow>}
        {r.plannedMinutes && <DataRow label="Geplante Flugzeit">{r.plannedMinutes} min</DataRow>}
        {r.note && <DataRow label="Kommentar">{r.note}</DataRow>}
      </dl>
      {r.kind === "Anfrage" && <p className="mt-3 text-sm text-warn">Die Anfrage wurde vom Fluglehrer noch nicht bestätigt.</p>}
      {mine && (
        <div className="mt-4 flex flex-wrap gap-2">
          {s <= new Date() ? <Button onClick={() => onLog(r)}>Flug erfassen</Button> : <Button onClick={() => onEdit(r)}>Ändern</Button>}
          <Button
            variant="danger"
            onClick={() => {
              cancelReservation(r.id);
              toast("Reservierung storniert");
              onClose();
            }}
          >
            Stornieren
          </Button>
        </div>
      )}
      {!mine && !maint && pilot && (
        <p className="mt-4 text-sm text-muted">
          Kontakt:{" "}
          <a href={`tel:${pilot.phone}`} className="font-medium text-link">
            {pilot.phone}
          </a>
        </p>
      )}
    </Sheet>
  );
}

export function ReservationsView() {
  const { state } = useDemoState();
  const now = useNow();
  const [view, setView] = useState<"kalender" | "liste">("kalender");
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

  const navBtn = "inline-flex size-8 items-center justify-center rounded-md border border-border bg-surface text-muted hover:bg-surface-2 hover:text-text disabled:opacity-40";

  return (
    <div>
      <PageHeader title="Reservierungen" actions={<Button onClick={() => setSheet({ draft: { date: isoDate(day) } })}>Neue Reservierung</Button>} />

      <div className="mb-3">
        <Segmented
          label="Ansicht"
          value={view}
          onChange={setView}
          options={[
            { value: "kalender", label: "Kalender" },
            { value: "liste", label: `Meine Reservierungen (${mine.length})` },
          ]}
        />
      </div>

      {view === "kalender" ? (
        <>
          {/* Tagesauswahl: 14 Tage */}
          <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="inline-flex divide-x divide-border overflow-hidden rounded-md border border-border bg-surface">
              {days.map((d, i) => {
                const active = i === offset;
                const hasMine = state.reservations.some((r) => r.pilotId === state.meId && sameDay(parseISO(r.start), d));
                const weekend = d.getDay() === 0 || d.getDay() === 6;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setOffset(i)}
                    aria-pressed={active}
                    aria-label={formatDateLong(d)}
                    className={clsx(
                      "tnum flex w-11 shrink-0 flex-col items-center py-1.5 text-xs",
                      active ? "bg-brand text-white dark:text-[#12161b]" : weekend ? "bg-surface-2 text-muted hover:text-text" : "text-muted hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    <span>{formatWeekdayShort(d)}</span>
                    <span className={clsx("text-sm font-medium", !active && "text-text")}>{d.getDate()}.</span>
                    <span className={clsx("mt-0.5 h-0.5 w-4", hasMine ? (active ? "bg-white dark:bg-[#12161b]" : "bg-brand") : "bg-transparent")} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {(
              [
                ["alle", "Alle Ressourcen"],
                ["frei", "Meine Freigaben"],
                ["Schulung", "Schulung"],
                ["Simulator", "Simulatoren"],
                ["Charter", "Charter"],
              ] as [Filter, string][]
            ).map(([v, l]) => (
              <Chip key={v} active={filter === v} onClick={() => setFilter(v)}>
                {l}
              </Chip>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-3 py-2">
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Vorheriger Tag" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 1))} className={navBtn}>
                  <ChevronLeft className="size-4" />
                </button>
                <button type="button" aria-label="Nächster Tag" disabled={offset === 13} onClick={() => setOffset((o) => Math.min(13, o + 1))} className={navBtn}>
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <p className="text-sm font-semibold">
                {formatDateLong(day)} {day.getFullYear()}
              </p>
              {offset !== 0 && (
                <button type="button" onClick={() => setOffset(0)} className="text-sm font-medium text-link">
                  Heute
                </button>
              )}
              <ul className="ml-auto hidden items-center gap-4 text-xs text-muted md:flex">
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[2px] bg-brand" /> Meine
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[2px] border border-border bg-surface-2" /> Belegt
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[2px] border border-danger/25 bg-danger-soft" /> Wartung
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-[2px] bg-black/10 dark:bg-black/50" /> Nacht
                </li>
              </ul>
            </div>
            <Timeline
              day={day}
              aircraft={aircraft}
              now={now}
              onOpen={setDetail}
              onSlot={(ac, min) => setSheet({ draft: { aircraftId: ac.id, date: isoDate(day), from: minutesToTime(min), to: minutesToTime(min + 120) } })}
            />
          </Card>
          <p className="mt-2 text-xs text-muted">Freie Zeit anklicken, um eine Reservierung anzulegen. Zeiten in Ortszeit (LCL).</p>
        </>
      ) : (
        <Card className="overflow-hidden">
          {mine.length === 0 ? (
            <EmptyState title="Keine anstehenden Reservierungen" action={<Button onClick={() => setSheet({})}>Neue Reservierung</Button>} />
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-2 text-left text-xs text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Zeitraum</th>
                  <th className="px-4 py-2 font-medium">LFZ</th>
                  <th className="hidden px-4 py-2 font-medium sm:table-cell">Art</th>
                  <th className="hidden px-4 py-2 font-medium md:table-cell">Fluglehrer</th>
                  <th className="hidden px-4 py-2 font-medium lg:table-cell">Kommentar</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mine.map((r) => {
                  const s = parseISO(r.start);
                  const running = s <= now && parseISO(r.end) > now;
                  return (
                    <tr key={r.id} onClick={() => setDetail(r)} className="cursor-pointer hover:bg-surface-2">
                      <td className="tnum px-4 py-2.5 whitespace-nowrap">
                        {formatWeekdayShort(s)}, {formatDate(s).slice(0, 6)}
                        <span className="block text-muted sm:inline sm:pl-2">
                          {r.start.slice(11)}–{r.end.slice(11)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                        {r.aircraftId}
                        <span className="block text-xs font-normal text-muted sm:hidden">{r.purpose}</span>
                      </td>
                      <td className="hidden px-4 py-2.5 sm:table-cell">{r.purpose}</td>
                      <td className="hidden px-4 py-2.5 md:table-cell">{r.instructorId ? personName(state, r.instructorId) : ""}</td>
                      <td className="hidden max-w-56 truncate px-4 py-2.5 text-muted lg:table-cell">{r.note}</td>
                      <td className="px-4 py-2.5">
                        {running ? <Badge tone="ok">Läuft</Badge> : r.kind === "Anfrage" ? <Badge tone="warn">Anfrage</Badge> : <span className="text-muted">Bestätigt</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
