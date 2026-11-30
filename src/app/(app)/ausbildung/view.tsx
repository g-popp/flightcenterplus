"use client";

import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { Badge, Card, CardHeader, PageHeader, Progress, Stat } from "@/components/ui/primitives";
import { personName, pplProgress, trainingProgress } from "@/lib/selectors";
import { daysBetween, formatDate, formatMinutes, parseISO } from "@/lib/format";
import { PPL_REQUIREMENTS } from "@/lib/constants";

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2 text-sm align-top";

export function TrainingView() {
  const { state } = useDemoState();
  const t = state.training;
  const tp = trainingProgress(state);
  const ppl = pplProgress(state);
  const examIn = t.theoryExam ? daysBetween(new Date(), parseISO(t.theoryExam)) : null;

  const reqs = [
    { label: "Flugzeit gesamt", v: ppl.total, req: PPL_REQUIREMENTS.totalMin },
    { label: "Mit Fluglehrer (Dual)", v: ppl.dual, req: PPL_REQUIREMENTS.dualMin },
    { label: "Allein (Solo)", v: ppl.solo, req: PPL_REQUIREMENTS.soloMin },
    { label: "davon Überland allein", v: ppl.soloXc, req: PPL_REQUIREMENTS.soloXcMin },
  ];

  return (
    <div>
      <PageHeader title="Meine Ausbildung" subtitle={t.program} />

      <Card className="mb-4 grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-3 md:grid-cols-4">
        <Stat label="Begonnen am" value={formatDate(parseISO(t.started))} />
        <Stat label="Ausbildungsleitung" value={personName(state, t.instructorId)} />
        <Stat label="Praxis" value={`${tp.done} von ${tp.total} Übungen`} />
        <Stat label="Theorieprüfung" value={t.theoryExam ? formatDate(parseISO(t.theoryExam)) : "offen"} sub={examIn !== null ? `in ${examIn} Tagen` : undefined} />
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader title="Lehrplan Praxis" subtitle={tp.current ? `Aktuelle Übung: ${tp.current.code} ${tp.current.title}` : undefined} />
          <table className="w-full">
            <thead className="hidden border-b border-border bg-surface-2 sm:table-header-group">
              <tr>
                <th className={th}>Übung</th>
                <th className={th}>Inhalt</th>
                <th className={th}>Datum</th>
                <th className={th}>Fluglehrer</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            {t.modules.map((m) => {
              const done = m.lessons.filter((l) => l.status === "erledigt").length;
              return (
                <tbody key={m.id} className="divide-y divide-border border-b border-border last:border-b-0">
                  <tr className="bg-surface-2/60">
                    <td colSpan={5} className="px-4 py-1.5 text-xs text-muted">
                      <span className="font-medium text-text">{m.title}</span>
                      <span className="tnum pl-2">
                        {done} von {m.lessons.length} erledigt
                      </span>
                    </td>
                  </tr>
                  {m.lessons.map((l) => (
                    <tr key={l.id} className={clsx(l.status === "aktuell" && "bg-brand-soft/50")}>
                      <td className={clsx(td, "tnum whitespace-nowrap text-muted")}>{l.code}</td>
                      <td className={clsx(td, "w-full")}>
                        <span className={clsx(l.status === "offen" && "text-muted")}>{l.title}</span>
                        {l.comment && <span className="mt-0.5 block text-xs text-muted">Anmerkung: {l.comment}</span>}
                        <span className="tnum block text-xs text-muted sm:hidden">
                          {l.date ? `${formatDate(parseISO(l.date))}, ${personName(state, l.instructorId, true)}` : l.status === "aktuell" ? "In Arbeit" : "Offen"}
                        </span>
                      </td>
                      <td className={clsx(td, "tnum hidden whitespace-nowrap sm:table-cell")}>{l.date ? formatDate(parseISO(l.date)) : ""}</td>
                      <td className={clsx(td, "hidden whitespace-nowrap sm:table-cell")}>{l.instructorId && l.date ? personName(state, l.instructorId, true) : ""}</td>
                      <td className={clsx(td, "hidden whitespace-nowrap sm:table-cell")}>
                        {l.status === "erledigt" ? <span className="text-ok">Erledigt</span> : l.status === "aktuell" ? <Badge tone="brand">In Arbeit</Badge> : <span className="text-muted">Offen</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Mindestflugzeiten" subtitle="PPL(A) nach FCL.210.A" />
            <ul className="space-y-3 p-4">
              {reqs.map((r) => (
                <li key={r.label} className="text-sm">
                  <div className="mb-1 flex justify-between gap-3">
                    <span>{r.label}</span>
                    <span className="tnum">
                      <span className="font-medium">{formatMinutes(r.v)}</span> <span className="text-muted">von {r.req / 60}:00</span>
                    </span>
                  </div>
                  <Progress value={r.v / r.req} tone={r.v >= r.req ? "ok" : "brand"} label={r.label} />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Theorie" subtitle={`${t.theory.filter((s) => s.passed).length} von ${t.theory.length} Fächern bestanden`} />
            <table className="w-full">
              <tbody className="divide-y divide-border">
                {t.theory.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2 text-sm">{s.name}</td>
                    <td className="tnum px-4 py-2 text-right text-sm whitespace-nowrap">
                      {s.passed ? <span className="text-ok">Bestanden</span> : <span className="text-muted">{Math.round(s.progress * 100)} %</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}
