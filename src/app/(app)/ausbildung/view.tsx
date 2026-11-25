"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown, CircleDot, Circle, MessageSquareQuote, Trophy } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { Badge, Card, CardHeader, PageHeader, Progress } from "@/components/ui/primitives";
import { personName, pplProgress, trainingProgress } from "@/lib/selectors";
import { formatDate, formatDateShort, formatMinutes, parseISO, daysBetween } from "@/lib/format";
import { PPL_REQUIREMENTS } from "@/lib/constants";

function Ring({ value, label, sub, color }: { value: number; label: string; sub: string; color: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
      </svg>
      <div>
        <p className="tnum text-2xl font-semibold tracking-tight">{Math.round(value * 100)} %</p>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted">{sub}</p>
      </div>
    </div>
  );
}

export function TrainingView() {
  const { state } = useDemoState();
  const t = state.training;
  const tp = trainingProgress(state);
  const ppl = pplProgress(state);
  const [openModule, setOpenModule] = useState<string | null>(t.modules.find((m) => m.lessons.some((l) => l.status === "aktuell"))?.id ?? null);
  const examIn = t.theoryExam ? daysBetween(new Date(), parseISO(t.theoryExam)) : null;

  const reqs = [
    { label: "Flugzeit gesamt", v: ppl.total, req: PPL_REQUIREMENTS.totalMin },
    { label: "Mit Fluglehrer (Dual)", v: ppl.dual, req: PPL_REQUIREMENTS.dualMin },
    { label: "Allein (Solo)", v: ppl.solo, req: PPL_REQUIREMENTS.soloMin },
    { label: "Davon Allein-Überland", v: ppl.soloXc, req: PPL_REQUIREMENTS.soloXcMin },
  ];

  return (
    <div>
      <PageHeader title="Meine Ausbildung" subtitle={`${t.program} · seit ${formatDate(parseISO(t.started))} · Fluglehrerin ${personName(state, t.instructorId)}`} />

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col justify-center gap-5 p-5 sm:flex-row sm:justify-around lg:col-span-2">
          <Ring value={tp.practice} label="Praxis" sub={`${tp.done} von ${tp.total} Übungen`} color="var(--brand)" />
          <Ring value={tp.theory} label="Theorie" sub={`${t.theory.filter((s) => s.passed).length} von ${t.theory.length} Fächern bestanden`} color="var(--info)" />
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Als Nächstes</p>
          {tp.current && (
            <>
              <p className="mt-2 text-lg font-semibold">
                {tp.current.code} · {tp.current.title}
              </p>
              <p className="mt-1 text-sm text-muted">Geplant mit deiner nächsten Schulungsreservierung.</p>
            </>
          )}
          {examIn !== null && (
            <div className="mt-4 rounded-xl bg-info-soft px-3 py-2.5 text-sm text-info">
              Theorieprüfung in <b>{examIn} Tagen</b> ({formatDateShort(parseISO(t.theoryExam!))})
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="px-1 text-sm font-semibold">Lehrplan Praxis</h2>
          {t.modules.map((m) => {
            const done = m.lessons.filter((l) => l.status === "erledigt").length;
            const open = openModule === m.id;
            const complete = done === m.lessons.length;
            return (
              <Card key={m.id} className="overflow-hidden">
                <button type="button" onClick={() => setOpenModule(open ? null : m.id)} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left sm:px-5">
                  <span className={clsx("flex size-9 shrink-0 items-center justify-center rounded-full", complete ? "bg-ok-soft text-ok" : done > 0 ? "bg-brand-soft text-brand" : "bg-surface-2 text-muted")}>
                    {complete ? <Check className="size-4" /> : <span className="tnum text-xs font-semibold">{done}/{m.lessons.length}</span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{m.title}</p>
                    <Progress value={done / m.lessons.length} tone={complete ? "ok" : "brand"} className="mt-1.5 h-1.5" label={m.title} />
                  </div>
                  <ChevronDown className={clsx("size-4 text-muted transition-transform", open && "rotate-180")} />
                </button>
                {open && (
                  <ol className="border-t border-border px-4 py-2 sm:px-5">
                    {m.lessons.map((l, i) => (
                      <li key={l.id} className="relative flex gap-3 py-2.5">
                        {i < m.lessons.length - 1 && <span className="absolute top-8 bottom-0 left-[11px] w-px bg-border" />}
                        <span className="relative mt-0.5">
                          {l.status === "erledigt" ? (
                            <span className="flex size-6 items-center justify-center rounded-full bg-ok text-white dark:text-[#06101f]">
                              <Check className="size-3.5" />
                            </span>
                          ) : l.status === "aktuell" ? (
                            <CircleDot className="size-6 text-brand" />
                          ) : (
                            <Circle className="size-6 text-border" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tnum text-xs font-semibold text-muted">{l.code}</span>
                            <span className={clsx("font-medium", l.status === "offen" && "text-muted")}>{l.title}</span>
                            {l.status === "aktuell" && <Badge tone="brand">Aktuell</Badge>}
                          </div>
                          {l.date && (
                            <p className="mt-0.5 text-xs text-muted">
                              {formatDate(parseISO(l.date))} · {personName(state, l.instructorId)}
                            </p>
                          )}
                          {l.comment && (
                            <p className="mt-1.5 flex gap-2 rounded-lg bg-surface-2/70 px-2.5 py-1.5 text-sm">
                              <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-muted" />
                              {l.comment}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            );
          })}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Mindestanforderungen PPL(A)" subtitle="nach FCL.210.A" />
            <ul className="space-y-3.5 p-4 sm:p-5">
              {reqs.map((r) => (
                <li key={r.label}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span>{r.label}</span>
                    <span className="tnum font-medium">
                      {formatMinutes(r.v)} <span className="font-normal text-muted">/ {r.req / 60}:00</span>
                    </span>
                  </div>
                  <Progress value={r.v / r.req} tone={r.v >= r.req ? "ok" : "brand"} label={r.label} />
                </li>
              ))}
            </ul>
            <p className="flex items-center gap-2 border-t border-border px-5 py-3 text-xs text-muted">
              <Trophy className="size-4 text-accent" /> Noch ca. {formatMinutes(Math.max(0, PPL_REQUIREMENTS.totalMin - ppl.total))} h bis zur Mindestflugzeit.
            </p>
          </Card>

          <Card>
            <CardHeader title="Theorie" subtitle="9 Prüfungsfächer" />
            <ul className="space-y-3 p-4 sm:p-5">
              {t.theory.map((s) => (
                <li key={s.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{s.name}</span>
                    {s.passed ? <Badge tone="ok">Bestanden</Badge> : <span className="tnum text-xs text-muted">{Math.round(s.progress * 100)} %</span>}
                  </div>
                  <Progress value={s.progress} tone={s.passed ? "ok" : "info"} className="h-1.5" label={s.name} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
