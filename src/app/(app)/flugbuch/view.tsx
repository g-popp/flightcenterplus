"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { Button, Card, Chip, DataRow, EmptyState, Input, PageHeader, Stat } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { FlightSheet } from "@/components/flight-sheet";
import { byId, personName } from "@/lib/selectors";
import { formatDate, formatEUR, formatMinutes, formatMonth, parseISO } from "@/lib/format";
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
    ["Luftfahrzeug", `${f.aircraftId} ${ac?.type ?? ""}`],
    ["Startort", `${airfieldName(f.from)} ${f.from}`],
    ["Landeort", `${airfieldName(f.to)} ${f.to}`],
    ["Off-Block / On-Block", `${f.offBlock} / ${f.onBlock} LCL (${toUtc(f.date, f.offBlock)} / ${toUtc(f.date, f.onBlock)} UTC)`],
    ["Start / Landung", `${f.takeoff} / ${f.landing} LCL (${toUtc(f.date, f.takeoff)} / ${toUtc(f.date, f.landing)} UTC)`],
    ["Flugzeit", formatMinutes(f.minutes)],
    ["Blockzeit", formatMinutes(f.blockMinutes)],
    ["Landungen", String(f.landings)],
    ["Flugart", `${flightTypeLabel(f.type)} (${f.type})`],
    ["Begleiter / FI", f.role === "Solo" ? "ohne (Alleinflug)" : personName(state, f.instructorId)],
    ["Zählerstand", `${f.hobbsStart.toFixed(1)} bis ${f.hobbsEnd.toFixed(1)} (${c.hobbs.toFixed(1)} h)`],
    ...(f.note ? ([["Bemerkung", f.note]] as [string, string][]) : []),
  ];
  return (
    <Sheet open onClose={onClose} title={`Flug vom ${formatDate(parseISO(f.date))}`}>
      <dl className="-mx-5 -mt-4 divide-y divide-border border-b border-border sm:-mx-6">
        {rows.map(([k, v]) => (
          <DataRow key={k} label={k}>
            {v}
          </DataRow>
        ))}
      </dl>
      <h3 className="mt-4 mb-1 text-sm font-semibold">Kosten</h3>
      <dl className="tnum space-y-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Luftfahrzeug</dt>
          <dd>{formatEUR(c.aircraft)}</dd>
        </div>
        {c.instructor > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted">Fluglehrer</dt>
            <dd>{formatEUR(c.instructor)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">Landeentgelt</dt>
          <dd>{formatEUR(c.landings)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
          <dt>Gesamt</dt>
          <dd>{formatEUR(c.total)}</dd>
        </div>
      </dl>
    </Sheet>
  );
}

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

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
        actions={
          <>
            <Button variant="secondary" onClick={() => exportCsv(flights, (id) => (id ? personName(state, id) : ""))}>
              CSV-Export
            </Button>
            <Button onClick={() => setCreate(true)}>Flug erfassen</Button>
          </>
        }
      />

      <Card className="mb-4 grid grid-cols-3 gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-6">
        <Stat label="Flüge" value={flights.length} />
        <Stat label="Landungen" value={totals.landings} />
        <Stat label="Flugzeit" value={formatMinutes(totals.minutes)} />
        <Stat label="Blockzeit" value={formatMinutes(totals.block)} />
        <Stat label="Dual" value={formatMinutes(totals.dual)} />
        <Stat label="Allein" value={formatMinutes(totals.solo)} />
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen (Flugplatz, Kennzeichen)" className="h-8 min-w-0 flex-1 text-sm sm:max-w-64" aria-label="Flugbuch durchsuchen" />
        <div className="flex gap-1.5">
          {(
            [
              ["alle", "Alle"],
              ["Dual", "Mit Fluglehrer"],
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
          <EmptyState title="Keine Flüge gefunden" text="Suche oder Filter anpassen." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full">
            <thead className="hidden border-b border-border bg-surface-2 md:table-header-group">
              <tr>
                <th className={th}>Datum</th>
                <th className={th}>LFZ</th>
                <th className={th}>Begleiter / FI</th>
                <th className={th}>Start</th>
                <th className={th}>Landung</th>
                <th className={th}>Strecke</th>
                <th className={clsx(th, "text-right")}>Ldg.</th>
                <th className={th}>Flugart</th>
                <th className={clsx(th, "text-right")}>Flugzeit</th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.key} className="divide-y divide-border border-b border-border last:border-b-0">
                <tr className="bg-surface-2/60">
                  <td colSpan={9} className="px-4 py-1.5 text-xs text-muted">
                    <span className="font-medium text-text">{g.label}</span>
                    <span className="tnum pl-2">
                      {g.flights.length} Flüge, {formatMinutes(g.flights.reduce((s, f) => s + f.minutes, 0))} h
                    </span>
                  </td>
                </tr>
                {g.flights.map((f) => {
                  const route = f.from === f.to ? `${f.from} (Platzrunden)` : `${f.from} – ${f.to}`;
                  return (
                    <tr key={f.id} onClick={() => setDetail(f)} className="cursor-pointer hover:bg-surface-2">
                      <td className={clsx(td, "tnum whitespace-nowrap text-muted md:text-text")}>{formatDate(parseISO(f.date)).slice(0, 6)}</td>
                      <td className={clsx(td, "hidden whitespace-nowrap md:table-cell")}>{f.aircraftId}</td>
                      <td className={clsx(td, "hidden md:table-cell")}>{f.role === "Solo" ? <span className="text-muted">Alleinflug</span> : personName(state, f.instructorId)}</td>
                      <td className={clsx(td, "tnum hidden md:table-cell")}>{f.takeoff}</td>
                      <td className={clsx(td, "tnum hidden md:table-cell")}>{f.landing}</td>
                      <td className={clsx(td, "w-full md:w-auto")}>
                        {route}
                        <span className="block text-xs text-muted md:hidden">
                          {f.aircraftId} · {f.landings} Ldg. · {f.role === "Solo" ? "Allein" : "Dual"}
                        </span>
                      </td>
                      <td className={clsx(td, "tnum hidden text-right md:table-cell")}>{f.landings}</td>
                      <td className={clsx(td, "hidden whitespace-nowrap md:table-cell")}>{flightTypeLabel(f.type)}</td>
                      <td className={clsx(td, "tnum text-right font-medium")}>{formatMinutes(f.minutes)}</td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </Card>
      )}

      <FlightDetail f={detail} onClose={() => setDetail(null)} />
      <FlightSheet open={create} onClose={() => setCreate(false)} />
    </div>
  );
}
