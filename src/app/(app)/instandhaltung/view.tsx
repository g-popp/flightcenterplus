"use client";

import Link from "next/link";
import { useState } from "react";
import { Wrench } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Chip, PageHeader, Progress } from "@/components/ui/primitives";
import { AircraftChip, AircraftStatusBadge } from "@/components/domain";
import { DefectSheet } from "@/components/defect-sheet";
import { personName, serviceRemaining } from "@/lib/selectors";
import { formatDateShort, parseISO } from "@/lib/format";
import type { DefectStatus } from "@/lib/types";

export function MaintenanceView() {
  const { state } = useDemoState();
  const [status, setStatus] = useState<DefectStatus | "alle">("offen");
  const [report, setReport] = useState(false);
  const planes = state.aircraft
    .filter((a) => a.nextService)
    .map((a) => ({ a, rem: serviceRemaining(a.hobbs, a.nextService!.dueAt) }))
    .sort((x, y) => x.rem - y.rem);
  const defects = state.defects.filter((d) => status === "alle" || d.status === status);

  return (
    <div>
      <PageHeader
        title="Instandhaltung"
        subtitle="Wartungsfälligkeiten und Mängelbuch der Flotte"
        actions={
          <Button onClick={() => setReport(true)}>
            <Wrench className="size-4" /> Mangel melden
          </Button>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Nächste Wartungen" subtitle="sortiert nach Restlaufzeit" />
          <ul className="mt-2 divide-y divide-border">
            {planes.map(({ a, rem }) => (
              <li key={a.id}>
                <Link href={`/flotte/${a.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60 sm:px-5">
                  <AircraftChip ac={a} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{a.id}</p>
                      {a.status !== "verfuegbar" ? <AircraftStatusBadge ac={a} /> : <span className="tnum text-sm text-muted">{rem.toFixed(1).replace(".", ",")} h</span>}
                    </div>
                    <p className="mb-1.5 truncate text-xs text-muted">{a.nextService!.name}</p>
                    <Progress value={1 - rem / a.nextService!.interval} tone={rem < 10 ? "warn" : "ok"} className="h-1.5" label={`Wartung ${a.id}`} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Mängelbuch" />
          <div className="flex gap-2 px-4 pt-3 sm:px-5">
            {(["offen", "in Arbeit", "behoben", "alle"] as const).map((s) => (
              <Chip key={s} active={status === s} onClick={() => setStatus(s)} className="h-7 text-xs capitalize">
                {s}
              </Chip>
            ))}
          </div>
          <ul className="mt-2 divide-y divide-border">
            {defects.map((d) => (
              <li key={d.id} className="px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{d.title}</p>
                    <p className="text-xs text-muted">
                      {d.aircraftId} · {formatDateShort(parseISO(d.date))} · {personName(state, d.reportedBy)}
                    </p>
                  </div>
                  <Badge tone={d.status === "behoben" ? "ok" : d.severity === "flugrelevant" ? "danger" : d.severity === "mittel" ? "warn" : "neutral"}>
                    {d.status === "behoben" ? "Behoben" : d.severity}
                  </Badge>
                </div>
                {d.description && <p className="mt-1 text-sm text-muted">{d.description}</p>}
              </li>
            ))}
            {defects.length === 0 && <li className="px-5 py-6 text-sm text-muted">Keine Einträge.</li>}
          </ul>
        </Card>
      </div>
      <DefectSheet open={report} onClose={() => setReport(false)} />
    </div>
  );
}
