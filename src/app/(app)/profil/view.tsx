"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { useTheme } from "@/lib/hooks";
import { Button, Card, CardHeader, DataRow, PageHeader, Segmented } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { byId, licenseState, trainingMatrix } from "@/lib/selectors";
import { formatDate, formatMinutes, parseISO } from "@/lib/format";
import { ORG } from "@/lib/constants";

function Toggle({ label, defaultOn }: { label: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(!!defaultOn);
  return (
    <label className="flex cursor-pointer items-start gap-3 px-4 py-2.5 text-sm">
      <input type="checkbox" checked={on} onChange={() => setOn(!on)} className="mt-0.5 size-4 accent-[var(--brand)]" />
      {label}
    </label>
  );
}

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

export function ProfileView() {
  const { state, reset } = useDemoState();
  const toast = useToast();
  const [theme, setTheme] = useTheme();
  const me = byId(state.people, state.meId)!;
  const matrix = trainingMatrix(state);

  return (
    <div>
      <PageHeader title="Mein Profil" subtitle={`${me.firstName} ${me.lastName}, ${me.roles.join(", ")}`} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Persönliche Daten" />
            <dl className="divide-y divide-border">
              <DataRow label="Name">
                {me.lastName}, {me.firstName}
              </DataRow>
              <DataRow label="E-Mail">{me.email}</DataRow>
              <DataRow label="Mobil">{me.phone}</DataRow>
              <DataRow label="Flugschule">{ORG.name}</DataRow>
              <DataRow label="Personenstatus">{me.roles.join(", ")}</DataRow>
              <DataRow label="Eintritt">{me.since}</DataRow>
            </dl>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Lizenzen und Berechtigungen" />
            <table className="w-full">
              <thead className="hidden border-b border-border bg-surface-2 sm:table-header-group">
                <tr>
                  <th className={th}>Nachweis</th>
                  <th className={th}>Gültig bis</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.licenses.map((l) => {
                  const s = licenseState(l);
                  return (
                    <tr key={l.id}>
                      <td className={clsx(td, "w-full")}>
                        <span className="font-medium">{l.name}</span>
                        <span className="block text-xs text-muted">{l.detail}</span>
                      </td>
                      <td className={clsx(td, "tnum whitespace-nowrap")}>{l.expires ? formatDate(parseISO(l.expires)) : <span className="text-muted">unbefristet</span>}</td>
                      <td className={clsx(td, "hidden whitespace-nowrap sm:table-cell", s.state === "abgelaufen" ? "text-danger" : s.state === "bald" ? "text-warn" : l.kind === "funk" ? "text-muted" : "text-ok")}>
                        {s.state === "abgelaufen" ? "Abgelaufen" : s.state === "bald" ? `Läuft in ${s.days} Tagen ab` : l.kind === "funk" ? "Ausstehend" : "Gültig"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Trainingsstand" />
            <table className="tnum w-full">
              <thead className="border-b border-border bg-surface-2">
                <tr>
                  <th className={th}>Zeitraum</th>
                  <th className={clsx(th, "text-right")}>Flüge</th>
                  <th className={clsx(th, "text-right")}>Landungen</th>
                  <th className={clsx(th, "text-right")}>Flugzeit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {matrix.map((m) => (
                  <tr key={m.label}>
                    <td className={td}>{m.label}</td>
                    <td className={clsx(td, "text-right")}>{m.flights}</td>
                    <td className={clsx(td, "text-right")}>{m.starts}</td>
                    <td className={clsx(td, "text-right font-medium")}>{formatMinutes(m.minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader title="Mailbenachrichtigungen" subtitle={me.email} />
            <div className="divide-y divide-border">
              <Toggle label="wenn Lizenzen, Medical oder ZÜP ablaufen" defaultOn />
              <Toggle label="wenn sich eine meiner Reservierungen ändert" defaultOn />
              <Toggle label="wenn eine neue Abrechnung vorliegt" />
              <Toggle label="wenn ein Dienst ansteht" />
            </div>
          </Card>

          <Card>
            <CardHeader title="Darstellung" />
            <div className="p-4">
              <Segmented
                label="Farbschema"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "light", label: "Hell" },
                  { value: "dark", label: "Dunkel" },
                ]}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Demo" />
            <div className="space-y-3 p-4 text-sm">
              <p className="text-muted">Alle Eingaben werden nur in diesem Browser gespeichert.</p>
              <Button
                variant="secondary"
                onClick={() => {
                  reset();
                  toast("Die Demo-Daten wurden zurückgesetzt.");
                }}
              >
                Demo-Daten zurücksetzen
              </Button>
              <p>
                <Link href="/" className="font-medium text-danger">
                  Abmelden
                </Link>
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
