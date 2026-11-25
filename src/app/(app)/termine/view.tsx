"use client";

import { useState } from "react";
import { CalendarArrowDown, Check, Clock, MapPin, Users } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, Chip, PageHeader, Progress } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { formatMonth, formatTime, formatWeekday, parseISO, relativeDay } from "@/lib/format";
import type { CalendarEvent, EventCategory } from "@/lib/types";

const tone: Record<EventCategory, "brand" | "info" | "warn" | "ok" | "neutral"> = {
  Theorie: "brand",
  Briefing: "warn",
  Dienst: "neutral",
  Seminar: "info",
  Veranstaltung: "ok",
};

function downloadIcs(events: CalendarEvent[]) {
  const fmt = (s: string) => {
    const d = parseISO(s);
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  };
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
        title="Termine"
        subtitle="Theorie, Briefings, Dienste und Veranstaltungen"
        actions={
          <Button variant="secondary" onClick={() => downloadIcs(state.events.filter((e) => e.joined))}>
            <CalendarArrowDown className="size-4" /> <span className="hidden sm:inline">In Kalender</span> (.ics)
          </Button>
        }
      />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(["alle", "meine", "Theorie", "Briefing", "Seminar", "Dienst", "Veranstaltung"] as const).map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c === "alle" ? "Alle" : c === "meine" ? "Angemeldet" : c}
          </Chip>
        ))}
      </div>
      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="mb-2 px-1 text-sm font-semibold">{g.label}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {g.items.map((e) => {
                const s = parseISO(e.start);
                const end = parseISO(e.end);
                const full = e.capacity !== undefined && e.participants >= e.capacity && !e.joined;
                return (
                  <Card key={e.id} className="flex gap-4 p-4">
                    <div className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-surface-2 py-2">
                      <span className="text-[11px] font-semibold text-accent uppercase">{formatWeekday(s).slice(0, 2)}</span>
                      <span className="text-2xl leading-tight font-semibold">{s.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{e.title}</p>
                        <Badge tone={tone[e.category]}>{e.category}</Badge>
                      </div>
                      <div className="mt-1 space-y-0.5 text-sm text-muted">
                        <p className="flex items-center gap-1.5">
                          <Clock className="size-3.5" /> {relativeDay(s, now)}, {formatTime(s)}–{formatTime(end)}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="size-3.5" /> {e.location}
                        </p>
                      </div>
                      {e.description && <p className="mt-2 text-sm">{e.description}</p>}
                      {e.capacity !== undefined && (
                        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                          <Users className="size-3.5" />
                          <Progress value={e.participants / e.capacity} className="h-1.5 flex-1" label="Belegung" />
                          <span className="tnum">
                            {e.participants}/{e.capacity}
                          </span>
                        </div>
                      )}
                      <div className="mt-3">
                        <Button
                          size="sm"
                          variant={e.joined ? "secondary" : "primary"}
                          disabled={full}
                          onClick={() => {
                            toggleEvent(e.id);
                            toast(e.joined ? "Abgemeldet" : "Angemeldet – bis dann!");
                          }}
                        >
                          {e.joined ? (
                            <>
                              <Check className="size-4 text-ok" /> Angemeldet
                            </>
                          ) : full ? (
                            "Ausgebucht"
                          ) : (
                            "Anmelden"
                          )}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
