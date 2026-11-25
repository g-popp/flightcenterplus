"use client";

import { useMemo, useState } from "react";
import { Download, PenLine, Search } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { Badge, Button, Card, Chip, EmptyState, Input, PageHeader, Stat } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { AircraftChip } from "@/components/domain";
import { FlightSheet } from "@/components/flight-sheet";
import { byId, personName } from "@/lib/selectors";
import { formatDate, formatDateShort, formatEUR, formatMinutes, formatMonth, formatWeekdayShort, parseISO } from "@/lib/format";
import { airfieldName, flightTypeLabel } from "@/lib/constants";
import { costBreakdown } from "@/lib/pricing";
import type { Flight } from "@/lib/types";

type RoleFilter = "alle" | "Dual" | "Solo";

function toUtc(date: string, t: string) {
  const d = parseISO(`${date}T${t}`);
  return `${d.getUTCHours().toString().padStart(2, "0")}:${d.getUTCMinutes().toString().padStart(2, "0")}`;
}

function exportCsv(flights: Flight[], name: (id?: string) => string) {
  const head = ["Datum", "Lfz", "Pilot", "Begleiter/FI", "Off-Block UTC", "Start UTC", "Landung UTC", "On-Block UTC", "Flugzeit (min)", "Blockzeit (min)", "Startort", "Landeort", "Landungen", "Flugart", "Rolle", "Kosten EUR", "Bemerkung"];
  const rows = flights.map((f) => [
    f.date,
    f.aircraftId,
    name(f.pilotId),
    name(f.instructorId),
    toUtc(f.date, f.offBlock),
    toUtc(f.date, f.takeoff),
    toUtc(f.date, f.landing),
    toUtc(f.date, f.onBlock),
    f.minutes,
    f.blockMinutes,
    f.from,
    f.to,
    f.landings,
    f.type,
    f.role,
    f.cost.toFixed(2).replace(".", ","),
    f.note ?? "",
  ]);
  const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "flugbuch.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function FlightDetail({ f, onClose }: { f: Flight | null; onClose: () => void }) {
  const { state } = useDemoState();
  if (!f) return null;
  const ac = byId(state.aircraft, f.aircraftId);
  const c = costBreakdown(f, ac);
  const rows: [string, string][] = [
    ["Datum", formatDate(parseISO(f.date))],
    ["Luftfahrzeug", `${f.aircraftId} · ${ac?.type ?? ""}`],
    ["Strecke", `${f.from} ${airfieldName(f.from)} → ${f.to} ${airfieldName(f.to)}`],
    ["Off-Block / On-Block", `${f.offBlock} – ${f.onBlock} LCL (${toUtc(f.date, f.offBlock)}–${toUtc(f.date, f.onBlock)} UTC)`],
    ["Start / Landung", `${f.takeoff} – ${f.landing} LCL (${toUtc(f.date, f.takeoff)}–${toUtc(f.date, f.landing)} UTC)`],
    ["Flugzeit / Blockzeit", `${formatMinutes(f.minutes)} / ${formatMinutes(f.blockMinutes)}`],
    ["Landungen", String(f.landings)],
    ["Flugart", `${flightTypeLabel(f.type)} (${f.type})`],
    ["Besatzung", f.role === "Solo" ? "Allein" : `Mit ${personName(state, f.instructorId)}`],
    ["Zähler", `${f.hobbsStart.toFixed(1)} → ${f.hobbsEnd.toFixed(1)} (${c.hobbs.toFixed(1)} h)`],
  ];
  return (
    <Sheet open onClose={onClose} title={f.from === f.to ? `Platzrunden ${f.from}` : `${f.from} → ${f.to}`} description={f.note}>
      <dl className="divide-y divide-border rounded-2xl border border-border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="shrink-0 text-muted">{k}</dt>
            <dd className="tnum text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 rounded-2xl bg-surface-2/70 p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Flugzeug</span>
          <span className="tnum">{formatEUR(c.aircraft)}</span>
        </div>
        {c.instructor > 0 && (
          <div className="mt-1 flex justify-between">
            <span className="text-muted">Fluglehrer</span>
            <span className="tnum">{formatEUR(c.instructor)}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between">
          <span className="text-muted">Landeentgelt</span>
          <span className="tnum">{formatEUR(c.landings)}</span>
        </div>
        <div className="mt-2 flex justify-between border-t border-border pt-2 font-semibold">
          <span>Gesamt</span>
          <span className="tnum">{formatEUR(c.total)}</span>
        </div>
      </div>
    </Sheet>
  );
}

export function FlightlogView() {
  const { state } = useDemoState();
  const [role, setRole] = useState<RoleFilter>("alle");
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<Flight | null>(null);
  const [create, setCreate] = useState(false);

  const flights = useMemo(
    () =>
      state.flights.filter(
        (f) =>
          f.pilotId === state.meId &&
          (role === "alle" || f.role === role) &&
          (!q || `${f.aircraftId} ${f.from} ${f.to} ${airfieldName(f.to)} ${f.note ?? ""}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [state.flights, state.meId, role, q],
  );

  const totals = flights.reduce(
    (s, f) => ({
      minutes: s.minutes + f.minutes,
      block: s.block + f.blockMinutes,
      landings: s.landings + f.landings,
      dual: s.dual + (f.role === "Dual" ? f.minutes : 0),
      solo: s.solo + (f.role === "Solo" ? f.minutes : 0),
    }),
    { minutes: 0, block: 0, landings: 0, dual: 0, solo: 0 },
  );

  const groups = flights.reduce<{ key: string; label: string; flights: Flight[] }[]>((acc, f) => {
    const key = f.date.slice(0, 7);
    let g = acc.find((x) => x.key === key);
    if (!g) {
      g = { key, label: formatMonth(parseISO(f.date)), flights: [] };
      acc.push(g);
    }
    g.flights.push(f);
    return acc;
  }, []);

  return (
    <div>
      <PageHeader
        title="Mein Flugbuch"
        subtitle={`${flights.length} Flüge`}
        actions={
          <>
            <Button variant="secondary" onClick={() => exportCsv(flights, (id) => (id ? personName(state, id) : ""))}>
              <Download className="size-4" /> <span className="hidden sm:inline">Export</span>
            </Button>
            <Button onClick={() => setCreate(true)}>
              <PenLine className="size-4" /> Flug erfassen
            </Button>
          </>
        }
      />

      <Card className="mb-4 grid grid-cols-3 gap-x-3 gap-y-4 p-4 sm:grid-cols-5 sm:p-5">
        <Stat label="Flugzeit" value={formatMinutes(totals.minutes)} />
        <Stat label="Blockzeit" value={formatMinutes(totals.block)} />
        <Stat label="Landungen" value={totals.landings} />
        <Stat label="Mit FI" value={formatMinutes(totals.dual)} />
        <Stat label="Allein" value={formatMinutes(totals.solo)} />
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Flugplatz, Kennzeichen …" className="h-10 pl-9" aria-label="Flugbuch durchsuchen" />
        </div>
        <div className="flex gap-2">
          {(
            [
              ["alle", "Alle"],
              ["Dual", "Mit FI"],
              ["Solo", "Allein"],
            ] as [RoleFilter, string][]
          ).map(([v, l]) => (
            <Chip key={v} active={role === v} onClick={() => setRole(v)}>
              {l}
            </Chip>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <Card>
          <EmptyState icon={<Search className="size-6" />} title="Keine Flüge gefunden" text="Passe die Suche oder den Filter an." />
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.key}>
              <div className="mb-2 flex items-baseline justify-between px-1">
                <h2 className="text-sm font-semibold">{g.label}</h2>
                <span className="tnum text-xs text-muted">
                  {g.flights.length} Flüge · {formatMinutes(g.flights.reduce((s, f) => s + f.minutes, 0))} h
                </span>
              </div>
              <Card className="overflow-hidden">
                {/* Desktop: Tabellenkopf */}
                <div className="hidden grid-cols-[90px_1fr_1.4fr_90px_90px_70px_110px] gap-3 border-b border-border bg-surface-2/50 px-5 py-2 text-xs font-medium text-muted md:grid">
                  <span>Datum</span>
                  <span>Flugzeug</span>
                  <span>Strecke</span>
                  <span>Zeiten (LCL)</span>
                  <span className="text-right">Flugzeit</span>
                  <span className="text-right">Ldg.</span>
                  <span className="text-right">Kosten</span>
                </div>
                <ul className="divide-y divide-border">
                  {g.flights.map((f) => {
                    const ac = byId(state.aircraft, f.aircraftId)!;
                    const d = parseISO(f.date);
                    return (
                      <li key={f.id}>
                        <button type="button" onClick={() => setDetail(f)} className="w-full text-left hover:bg-surface-2/60">
                          {/* Mobil */}
                          <div className="flex items-center gap-3 px-4 py-3 md:hidden">
                            <div className="w-10 shrink-0 text-center">
                              <p className="text-[11px] text-muted uppercase">{formatWeekdayShort(d)}</p>
                              <p className="text-lg leading-tight font-semibold">{d.getDate()}.</p>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">{f.from === f.to ? `Platzrunden ${f.from}` : `${f.from} → ${f.to}`}</p>
                              <p className="truncate text-sm text-muted">
                                {[f.aircraftId, `${f.landings} Ldg.`, f.note].filter(Boolean).join(" · ")}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="tnum font-semibold">{formatMinutes(f.minutes)}</p>
                              <Badge tone={f.role === "Solo" ? "info" : "neutral"} className="mt-0.5">
                                {f.role === "Solo" ? "Allein" : "Dual"}
                              </Badge>
                            </div>
                          </div>
                          {/* Desktop */}
                          <div className="hidden grid-cols-[90px_1fr_1.4fr_90px_90px_70px_110px] items-center gap-3 px-5 py-3 text-sm md:grid">
                            <span className="tnum">{formatDateShort(d)}</span>
                            <span className="flex min-w-0 items-center gap-2.5">
                              <AircraftChip ac={ac} className="size-8 rounded-lg" />
                              <span className="min-w-0">
                                <span className="block font-medium">{f.aircraftId}</span>
                                <span className="block truncate text-xs text-muted">{f.role === "Solo" ? "Allein" : personName(state, f.instructorId)}</span>
                              </span>
                            </span>
                            <span className="min-w-0">
                              <span className="block font-medium">{f.from === f.to ? `Platzrunden ${f.from}` : `${f.from} → ${f.to}`}</span>
                              <span className="block truncate text-xs text-muted">{f.note}</span>
                            </span>
                            <span className="tnum text-muted">
                              {f.takeoff}–{f.landing}
                            </span>
                            <span className="tnum text-right font-semibold">{formatMinutes(f.minutes)}</span>
                            <span className="tnum text-right">{f.landings}</span>
                            <span className="tnum text-right text-muted">{formatEUR(f.cost)}</span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}

      <FlightDetail f={detail} onClose={() => setDetail(null)} />
      <FlightSheet open={create} onClose={() => setCreate(false)} />
    </div>
  );
}
