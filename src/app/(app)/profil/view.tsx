"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { LogOut, Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { useTheme } from "@/lib/hooks";
import { Avatar, Badge, Button, Card, CardHeader, PageHeader, Segmented } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { byId, licenseState, trainingMatrix } from "@/lib/selectors";
import { formatDate, formatMinutes, parseISO } from "@/lib/format";
import { ORG } from "@/lib/constants";

function Toggle({ label, hint, defaultOn }: { label: string; hint?: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(!!defaultOn);
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)} className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left sm:px-5">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className={clsx("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-border")}>
        <span className={clsx("absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

export function ProfileView() {
  const { state, reset } = useDemoState();
  const toast = useToast();
  const [theme, setTheme] = useTheme();
  const me = byId(state.people, state.meId)!;
  const matrix = trainingMatrix(state);

  return (
    <div>
      <PageHeader title="Mein Profil" />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card className="flex items-center gap-4 p-5">
            <Avatar first={me.firstName} last={me.lastName} hue={me.hue} size={64} />
            <div className="min-w-0">
              <p className="text-xl font-semibold">
                {me.firstName} {me.lastName}
              </p>
              <p className="text-sm text-muted">
                {me.roles.join(" · ")} · {ORG.name}
              </p>
              <p className="truncate text-sm text-muted">{me.email}</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Lizenzen & Berechtigungen" />
            <ul className="mt-2 divide-y divide-border">
              {state.licenses.map((l) => {
                const s = licenseState(l);
                return (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{l.name}</p>
                      <p className="truncate text-sm text-muted">{l.detail}</p>
                    </div>
                    <div className="text-right">
                      {l.expires ? (
                        <>
                          <Badge tone={s.state === "abgelaufen" ? "danger" : s.state === "bald" ? "warn" : "ok"}>bis {formatDate(parseISO(l.expires))}</Badge>
                          <p className="tnum mt-0.5 text-xs text-muted">noch {s.days} Tage</p>
                        </>
                      ) : (
                        <Badge>{l.kind === "funk" ? "ausstehend" : "unbefristet"}</Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Trainingsstand" subtitle="Starts und Flugzeit nach Zeitraum" />
            <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4 sm:p-5">
              {matrix.map((m) => (
                <div key={m.label} className="rounded-xl bg-surface-2/70 p-3">
                  <p className="text-xs text-muted">{m.label}</p>
                  <p className="tnum mt-1 text-lg font-semibold">{formatMinutes(m.minutes)} h</p>
                  <p className="tnum text-xs text-muted">
                    {m.starts} Landungen · {m.flights} Flüge
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Darstellung" />
            <div className="p-4 sm:p-5">
              <Segmented
                label="Farbschema"
                className="w-full"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "light", label: <><Sun className="size-4" /> Hell</> },
                  { value: "dark", label: <><Moon className="size-4" /> Dunkel</> },
                  { value: "system", label: <><Monitor className="size-4" /> Auto</> },
                ]}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Benachrichtigungen" subtitle={`an ${me.email}`} />
            <div className="mt-1 divide-y divide-border">
              <Toggle label="Ablauf von Lizenzen, Medical, ZÜP" defaultOn />
              <Toggle label="Änderungen an meinen Reservierungen" defaultOn />
              <Toggle label="Erinnerung vor meinem Flug" hint="Push-Mitteilung 2 h vorher" defaultOn />
              <Toggle label="Neue Abrechnungen" />
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <p className="text-sm font-medium">Demo</p>
            <p className="mt-1 text-sm text-muted">Alle Eingaben werden nur in diesem Browser gespeichert.</p>
            <div className="mt-3 flex flex-col gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  reset();
                  toast("Demo-Daten zurückgesetzt");
                }}
              >
                <RotateCcw className="size-4" /> Demo-Daten zurücksetzen
              </Button>
              <Link href="/" className="flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium text-danger hover:bg-danger-soft">
                <LogOut className="size-4" /> Abmelden
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
