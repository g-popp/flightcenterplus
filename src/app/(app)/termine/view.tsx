"use client";

import { useState } from "react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Button, Card, Chip, EmptyState, PageHeader } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatMonth, formatTime, formatWeekdayShort, parseISO, sameDay } from "@/lib/format";
import type { CalendarEvent, EventCategory } from "@/lib/types";

function downloadIcs(events: CalendarEvent[]) {
  const fmt = (s: string) =>
    parseISO(s)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const body = events
    .map((e) => `BEGIN:VEVENT\r\nUID:${e.id}@flightcenterplus-demo\r\nDTSTART:${fmt(e.start)}\r\nDTEND:${fmt(e.end)}\r\nSUMMARY:${e.title}\r\nLOCATION:${e.location}\r\nEND:VEVENT`)
    .join("\r\n");
  const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//FlightCenterPlus Demo//DE\r\n${body}\r\nEND:VCALENDAR`;
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "termine.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export function EventsView() {
  const { state, toggleEvent } = useDemoState();
  const toast = useToast();
  const now = useNow();
  const [cat, setCat] = useState<EventCategory | "alle" | "meine">("alle");
  if (!now) return null;

  const events = state.events
    .filter((e) => parseISO(e.end) >= now)
    .filter((e) => cat === "alle" || (cat === "meine" ? e.joined : e.category === cat))
    .sort((a, b) => a.start.localeCompare(b.start));

  const groups = events.reduce<{ label: string; items: CalendarEvent[] }[]>((acc, e) => {
    const label = formatMonth(parseISO(e.start));
    const g = acc.find((x) => x.label === label);
    if (g) g.items.push(e);
    else acc.push({ label, items: [e] });
    return acc;
  }, []);

  return (
    <div>
      <PageHeader
        title="Terminkalender"
        actions={
          <Button variant="secondary" onClick={() => downloadIcs(state.events.filter((e) => e.joined))}>
            Kalenderdatei (ics)
          </Button>
        }
      />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(["alle", "meine", "Theorie", "Briefing", "Seminar", "Dienst", "Veranstaltung"] as const).map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c === "alle" ? "Alle" : c === "meine" ? "Meine Anmeldungen" : c}
          </Chip>
        ))}
      </div>

      {groups.length === 0 ? (
        <Card>
          <EmptyState title="Keine Termine" />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {groups.map((g) => (
            <section key={g.label} className="border-b border-border last:border-b-0">
              <h2 className="border-b border-border bg-surface-2 px-4 py-1.5 text-xs font-medium">{g.label}</h2>
              <ul className="divide-y divide-border">
                {g.items.map((e) => {
                  const s = parseISO(e.start);
                  const end = parseISO(e.end);
                  const full = e.capacity !== undefined && e.participants >= e.capacity && !e.joined;
                  return (
                    <li key={e.id} className="grid gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[9.5rem_1fr_auto]">
                      <div className="tnum text-muted">
                        {formatWeekdayShort(s)}, {formatDate(s)}
                        <span className="pl-2 sm:block sm:pl-0">
                          {formatTime(s)}–{sameDay(s, end) ? formatTime(end) : formatDate(end).slice(0, 6)} {sameDay(s, end) && "Uhr"}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium">{e.title}</p>
                        <p className="text-muted">
                          {e.category}, {e.location}
                        </p>
                        {e.description && <p className="mt-1">{e.description}</p>}
                        <p className="tnum mt-1 text-xs text-muted">
                          {e.capacity !== undefined ? `${e.participants} von ${e.capacity} Plätzen belegt` : `${e.participants} Anmeldungen`}
                        </p>
                      </div>
                      <div className="flex items-start gap-3 sm:flex-col sm:items-end sm:gap-1">
                        <Button
                          size="sm"
                          variant={e.joined ? "secondary" : "primary"}
                          disabled={full}
                          onClick={() => {
                            toggleEvent(e.id);
                            toast(e.joined ? `Abgemeldet: ${e.title}` : `Angemeldet: ${e.title}`);
                          }}
                        >
                          {e.joined ? "Abmelden" : full ? "Ausgebucht" : "Anmelden"}
                        </Button>
                        {e.joined && <span className="pt-1.5 text-xs text-ok sm:pt-0">Angemeldet</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </Card>
      )}
    </div>
  );
}
