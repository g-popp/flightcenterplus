"use client";

import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { Card, Chip, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import type { PersonRole } from "@/lib/types";

const ROLES: (PersonRole | "Alle")[] = ["Alle", "Fluglehrer", "Flugschüler", "Pilot", "Werkstatt", "Verwaltung"];

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

export function PeopleView() {
  const { state } = useDemoState();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("Alle");
  const people = state.people
    .filter((p) => role === "Alle" || p.roles.includes(role))
    .filter((p) => `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return (
    <div>
      <PageHeader title="Personen" subtitle={`${state.people.length} Personen`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name oder E-Mail suchen" className="h-8 min-w-0 flex-1 text-sm sm:max-w-64" aria-label="Personen suchen" />
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {ROLES.map((r) => (
            <Chip key={r} active={role === r} onClick={() => setRole(r)}>
              {r}
            </Chip>
          ))}
        </div>
      </div>
      <Card className="overflow-hidden">
        {people.length === 0 ? (
          <EmptyState title="Keine Personen gefunden" />
        ) : (
          <table className="w-full">
            <thead className="hidden border-b border-border bg-surface-2 sm:table-header-group">
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Funktion</th>
                <th className={th}>Telefon</th>
                <th className={th}>E-Mail</th>
                <th className={th}>Hinweis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {people.map((p) => (
                <tr key={p.id}>
                  <td className={clsx(td, "w-full sm:w-auto sm:whitespace-nowrap")}>
                    <span className="font-medium">
                      {p.lastName}, {p.firstName}
                    </span>
                    <span className="block text-xs text-muted sm:hidden">{p.roles.join(", ")}</span>
                    {p.licenseNote && <span className={clsx("block text-xs sm:hidden", p.licenseStatus === "abgelaufen" ? "text-danger" : "text-warn")}>{p.licenseNote}</span>}
                  </td>
                  <td className={clsx(td, "hidden sm:table-cell")}>{p.roles.join(", ")}</td>
                  <td className={clsx(td, "tnum whitespace-nowrap")}>
                    <a href={`tel:${p.phone}`} className="text-link hover:underline">
                      {p.phone}
                    </a>
                  </td>
                  <td className={clsx(td, "hidden lg:table-cell")}>
                    <a href={`mailto:${p.email}`} className="text-link hover:underline">
                      {p.email}
                    </a>
                  </td>
                  <td className={clsx(td, "hidden sm:table-cell", p.licenseStatus === "abgelaufen" ? "text-danger" : "text-warn")}>{p.licenseNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
