"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Button, Card, Chip, PageHeader } from "@/components/ui/primitives";
import { AircraftStatusBadge } from "@/components/domain";
import { DefectSheet } from "@/components/defect-sheet";
import { serviceRemaining } from "@/lib/selectors";
import { formatEUR, parseISO } from "@/lib/format";
import type { Aircraft, DemoState } from "@/lib/types";

type Group = "alle" | Aircraft["group"];

function occupancy(state: DemoState, ac: Aircraft, now: Date) {
  if (ac.status !== "verfuegbar") return ac.statusNote ?? "";
  const current = state.reservations.find((r) => r.aircraftId === ac.id && parseISO(r.start) <= now && parseISO(r.end) > now);
  return current ? `belegt bis ${current.end.slice(11)} Uhr` : "frei";
}

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

export function FleetView() {
  const { state } = useDemoState();
  const now = useNow();
  const [group, setGroup] = useState<Group>("alle");
  const [defect, setDefect] = useState(false);
  if (!now) return null;

  const list = state.aircraft.filter((a) => group === "alle" || a.group === group);
  const ready = state.aircraft.filter((a) => a.status === "verfuegbar").length;
  const openDefects = state.defects.filter((d) => d.status !== "behoben").length;

  return (
    <div>
      <PageHeader
        title="Flotte"
        subtitle={`${state.aircraft.length} Ressourcen, davon ${ready} einsatzbereit. ${openDefects} offene Mängel.`}
        actions={
          <Button variant="secondary" onClick={() => setDefect(true)}>
            Mangel melden
          </Button>
        }
      />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(
          [
            ["alle", "Alle"],
            ["Schulung", "Schulung"],
            ["Charter", "Charter"],
            ["Simulator", "Simulatoren"],
          ] as [Group, string][]
        ).map(([v, l]) => (
          <Chip key={v} active={group === v} onClick={() => setGroup(v)}>
            {l}
          </Chip>
        ))}
      </div>

      <Card className="overflow-hidden">
        <table className="w-full">
          <thead className="hidden border-b border-border bg-surface-2 md:table-header-group">
            <tr>
              <th className={th}>Kennzeichen</th>
              <th className={th}>Muster</th>
              <th className={th}>Platz</th>
              <th className={th}>Status</th>
              <th className={th}>Aktuell</th>
              <th className={clsx(th, "text-right")}>Nächste Kontrolle</th>
              <th className={clsx(th, "text-right")}>Mängel</th>
              <th className={clsx(th, "text-right")}>Preis je Std.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((ac) => {
              const open = state.defects.filter((d) => d.aircraftId === ac.id && d.status !== "behoben").length;
              const rem = ac.nextService ? serviceRemaining(ac.hobbs, ac.nextService.dueAt) : null;
              const released = state.releasedAircraft.includes(ac.id) && ac.group !== "Simulator";
              return (
                <tr key={ac.id} className="hover:bg-surface-2">
                  <td className={clsx(td, "w-full whitespace-nowrap md:w-auto")}>
                    <Link href={`/flotte/${ac.id}`} className="font-medium text-link hover:underline">
                      {ac.id}
                    </Link>
                    <span className="block text-xs text-muted md:hidden">{ac.type}</span>
                  </td>
                  <td className={clsx(td, "hidden md:table-cell")}>
                    {ac.type}
                    <span className="block text-xs text-muted">
                      {[ac.group !== "Schulung" && ac.group, ac.restriction, released && "Alleinflug freigegeben"].filter(Boolean).join(" · ")}
                    </span>
                  </td>
                  <td className={clsx(td, "hidden md:table-cell")}>{ac.base}</td>
                  <td className={clsx(td, "text-right md:text-left")}>
                    <AircraftStatusBadge ac={ac} />
                    <span className="mt-0.5 block max-w-40 text-xs text-muted md:hidden">{occupancy(state, ac, now)}</span>
                  </td>
                  <td className={clsx(td, "hidden text-muted md:table-cell")}>{occupancy(state, ac, now)}</td>
                  <td className={clsx(td, "tnum hidden text-right whitespace-nowrap md:table-cell", rem !== null && rem < 10 && "text-warn")}>
                    {rem !== null ? `in ${rem.toFixed(1).replace(".", ",")} h` : ""}
                  </td>
                  <td className={clsx(td, "tnum hidden text-right md:table-cell")}>{open || ""}</td>
                  <td className={clsx(td, "tnum hidden text-right whitespace-nowrap md:table-cell")}>{formatEUR(ac.pricePerHour)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <p className="mt-2 text-xs text-muted">Preise sind Beispielwerte der Demo.</p>
      <DefectSheet open={defect} onClose={() => setDefect(false)} />
    </div>
  );
}
