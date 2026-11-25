"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Lock, TriangleAlert, Wrench } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useNow } from "@/lib/hooks";
import { Badge, Button, Card, Chip, PageHeader, Progress } from "@/components/ui/primitives";
import { AircraftChip, AircraftStatusBadge } from "@/components/domain";
import { DefectSheet } from "@/components/defect-sheet";
import { serviceRemaining } from "@/lib/selectors";
import { formatEUR, parseISO } from "@/lib/format";
import type { Aircraft } from "@/lib/types";

type Group = "alle" | Aircraft["group"];

function nextFree(state: ReturnType<typeof useDemoState>["state"], ac: Aircraft, now: Date) {
  const current = state.reservations.find((r) => r.aircraftId === ac.id && parseISO(r.start) <= now && parseISO(r.end) > now);
  if (!current) return { busy: false, text: "Jetzt frei" };
  return { busy: true, text: `Belegt bis ${current.end.slice(11)}${current.end.slice(0, 10) !== current.start.slice(0, 10) ? ` (${current.end.slice(8, 10)}.${current.end.slice(5, 7)}.)` : ""}` };
}

export function FleetView() {
  const { state } = useDemoState();
  const now = useNow();
  const [group, setGroup] = useState<Group>("alle");
  const [defect, setDefect] = useState(false);
  if (!now) return null;

  const list = state.aircraft.filter((a) => group === "alle" || a.group === group);
  const counts = {
    ok: state.aircraft.filter((a) => a.status === "verfuegbar").length,
    maint: state.aircraft.filter((a) => a.status !== "verfuegbar").length,
    defects: state.defects.filter((d) => d.status !== "behoben").length,
  };

  return (
    <div>
      <PageHeader
        title="Flotte"
        subtitle={`${counts.ok} einsatzbereit · ${counts.maint} in Wartung · ${counts.defects} offene Mängel`}
        actions={
          <Button variant="secondary" onClick={() => setDefect(true)}>
            <Wrench className="size-4" /> Mangel melden
          </Button>
        }
      />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((ac) => {
          const open = state.defects.filter((d) => d.aircraftId === ac.id && d.status !== "behoben");
          const free = nextFree(state, ac, now);
          const released = state.releasedAircraft.includes(ac.id);
          const rem = ac.nextService ? serviceRemaining(ac.hobbs, ac.nextService.dueAt) : null;
          return (
            <Link key={ac.id} href={`/flotte/${ac.id}`} className="group">
              <Card className="h-full p-4 transition-shadow group-hover:shadow-md">
                <div className="flex items-start gap-3">
                  <AircraftChip ac={ac} className="size-12 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-lg font-semibold tracking-tight">{ac.id}</p>
                      {ac.group !== "Schulung" && <Badge>{ac.group}</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted">{ac.type}</p>
                  </div>
                  <ChevronRight className="mt-1 size-4 text-muted transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <AircraftStatusBadge ac={ac} />
                  {ac.status === "verfuegbar" && <Badge tone={free.busy ? "neutral" : "ok"}>{free.text}</Badge>}
                  {released && ac.group !== "Simulator" && <Badge tone="brand">Alleinflug-Freigabe</Badge>}
                  {ac.restriction && (
                    <Badge tone="warn">
                      <Lock className="size-3" /> {ac.restriction}
                    </Badge>
                  )}
                  {open.length > 0 && (
                    <Badge tone="warn">
                      <TriangleAlert className="size-3" /> {open.length} Mangel{open.length > 1 ? "/Mängel" : ""}
                    </Badge>
                  )}
                </div>
                {ac.statusNote && ac.status !== "verfuegbar" && <p className="mt-2 text-sm text-warn">{ac.statusNote}</p>}
                <div className="mt-4 flex items-end justify-between gap-4 border-t border-border pt-3">
                  <div className="min-w-0 flex-1">
                    {rem !== null && ac.nextService ? (
                      <>
                        <p className="mb-1 text-xs text-muted">
                          {ac.nextService.name} in <span className="tnum font-medium text-text">{rem.toFixed(1).replace(".", ",")} h</span>
                        </p>
                        <Progress value={1 - rem / ac.nextService.interval} tone={rem < 10 ? "warn" : "ok"} className="h-1.5" label="Wartungsintervall" />
                      </>
                    ) : (
                      <p className="text-xs text-muted">{ac.base} · {ac.seats} Sitze</p>
                    )}
                  </div>
                  <p className="tnum shrink-0 text-right">
                    <span className="font-semibold">{formatEUR(ac.pricePerHour)}</span>
                    <span className="text-xs text-muted"> /h</span>
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted">Preise sind Beispielwerte für die Demo.</p>
      <DefectSheet open={defect} onClose={() => setDefect(false)} />
    </div>
  );
}
