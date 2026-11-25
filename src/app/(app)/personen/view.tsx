"use client";

import { useState } from "react";
import { Mail, Phone, Search } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { Avatar, Badge, Card, Chip, Input, PageHeader } from "@/components/ui/primitives";
import type { PersonRole } from "@/lib/types";

const ROLES: (PersonRole | "Alle")[] = ["Alle", "Fluglehrer", "Flugschüler", "Pilot", "Werkstatt", "Verwaltung"];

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
      <PageHeader title="Personen" subtitle={`${state.people.length} Mitglieder und Mitarbeitende`} />
      <div className="mb-4 space-y-3">
        <div className="relative sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name oder E-Mail suchen" className="pl-9" aria-label="Personen suchen" />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {ROLES.map((r) => (
            <Chip key={r} active={role === r} onClick={() => setRole(r)}>
              {r}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {people.map((p) => (
          <Card key={p.id} className="p-4">
            <div className="flex items-center gap-3">
              <Avatar first={p.firstName} last={p.lastName} hue={p.hue} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {p.firstName} {p.lastName}
                  {p.id === state.meId && <span className="font-normal text-muted"> (du)</span>}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {p.roles.map((r) => (
                    <Badge key={r} tone={r === "Fluglehrer" ? "brand" : r === "Flugschüler" ? "info" : "neutral"}>
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            {p.licenseNote && (
              <p className={`mt-3 rounded-lg px-2.5 py-1.5 text-xs ${p.licenseStatus === "abgelaufen" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"}`}>{p.licenseNote}</p>
            )}
            <div className="mt-3 flex gap-2">
              <a href={`tel:${p.phone}`} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-2">
                <Phone className="size-4" /> Anrufen
              </a>
              <a href={`mailto:${p.email}`} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-2">
                <Mail className="size-4" /> E-Mail
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
