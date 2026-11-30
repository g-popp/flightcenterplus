"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Chip, PageHeader } from "@/components/ui/primitives";
import { AircraftStatusBadge } from "@/components/domain";
import { DefectSheet } from "@/components/defect-sheet";
import { personName, serviceRemaining } from "@/lib/selectors";
import { formatDate, parseISO } from "@/lib/format";
import type { DefectStatus } from "@/lib/types";

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

const STATUS: { value: DefectStatus | "alle"; label: string }[] = [
  { value: "offen", label: "Offen" },
  { value: "in Arbeit", label: "In Arbeit" },
  { value: "behoben", label: "Behoben" },
  { value: "alle", label: "Alle" },
];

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
      <PageHeader title="Instandhaltung" actions={<Button onClick={() => setReport(true)}>Mangel melden</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader title="Fällige Kontrollen" subtitle="nach Restlaufzeit" />
          <table className="w-full">
            <thead className="border-b border-border bg-surface-2">
              <tr>
                <th className={th}>LFZ</th>
                <th className={th}>Kontrolle</th>
                <th className={clsx(th, "text-right")}>Fällig in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {planes.map(({ a, rem }) => (
                <tr key={a.id}>
                  <td className={clsx(td, "whitespace-nowrap")}>
                    <Link href={`/flotte/${a.id}`} className="font-medium text-link hover:underline">
                      {a.id}
                    </Link>
                  </td>
                  <td className={clsx(td, "w-full")}>
                    {a.nextService!.name}
                    {a.status !== "verfuegbar" && (
                      <span className="ml-2">
                        <AircraftStatusBadge ac={a} />
                      </span>
                    )}
                  </td>
                  <td className={clsx(td, "tnum text-right whitespace-nowrap", rem < 10 && "font-medium text-warn")}>{rem.toFixed(1).replace(".", ",")} h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Mängelbuch" />
          <div className="flex gap-1.5 border-b border-border px-4 py-2">
            {STATUS.map((s) => (
              <Chip key={s.value} active={status === s.value} onClick={() => setStatus(s.value)} className="h-7 px-2 text-xs">
                {s.label}
              </Chip>
            ))}
          </div>
          <ul className="divide-y divide-border">
            {defects.map((d) => (
              <li key={d.id} className="px-4 py-2.5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <p>
                    <Link href={`/flotte/${d.aircraftId}`} className="font-medium text-link hover:underline">
                      {d.aircraftId}
                    </Link>{" "}
                    <span className="font-medium">{d.title}</span>
                  </p>
                  <Badge tone={d.status === "behoben" ? "ok" : d.severity === "flugrelevant" ? "danger" : d.severity === "mittel" ? "warn" : "neutral"}>
                    {d.status === "behoben" ? "Behoben" : d.severity}
                  </Badge>
                </div>
                {d.description && <p className="mt-0.5 text-muted">{d.description}</p>}
                <p className="tnum mt-0.5 text-xs text-muted">
                  {formatDate(parseISO(d.date))}, gemeldet von {personName(state, d.reportedBy)}
                </p>
              </li>
            ))}
            {defects.length === 0 && <li className="px-4 py-4 text-sm text-muted">Keine Einträge.</li>}
          </ul>
        </Card>
      </div>
      <DefectSheet open={report} onClose={() => setReport(false)} />
    </div>
  );
}
