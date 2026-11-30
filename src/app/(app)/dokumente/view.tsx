"use client";

import { useState } from "react";
import { useDemoState } from "@/lib/store";
import { Badge, Card, Chip, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { formatDate, parseISO } from "@/lib/format";
import type { DocumentItem } from "@/lib/types";

const FOLDERS: DocumentItem["folder"][] = ["Pilot's Info", "Ausbildungsunterlagen", "Checklisten", "Handbücher", "Preislisten"];

export function DocumentsView() {
  const { state } = useDemoState();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState<DocumentItem["folder"] | "alle">("alle");
  const docs = state.documents.filter((d) => (folder === "alle" || d.folder === folder) && d.title.toLowerCase().includes(q.toLowerCase()));
  const grouped = FOLDERS.map((f) => ({ f, items: docs.filter((d) => d.folder === f) })).filter((g) => g.items.length);

  return (
    <div>
      <PageHeader title="Dokumente" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dokument suchen" className="h-8 min-w-0 flex-1 text-sm sm:max-w-64" aria-label="Dokumente durchsuchen" />
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Chip active={folder === "alle"} onClick={() => setFolder("alle")}>
            Alle Ordner
          </Chip>
          {FOLDERS.map((f) => (
            <Chip key={f} active={folder === f} onClick={() => setFolder(f)}>
              {f}
            </Chip>
          ))}
        </div>
      </div>
      {grouped.length === 0 ? (
        <Card>
          <EmptyState title="Keine Dokumente gefunden" />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {grouped.map(({ f, items }) => (
            <section key={f} className="border-b border-border last:border-b-0">
              <h2 className="border-b border-border bg-surface-2 px-4 py-1.5 text-xs font-medium">{f}</h2>
              <ul className="divide-y divide-border">
                {items.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => toast("Der Download ist in der Demo nicht verfügbar.", "error")}
                      className="flex w-full items-baseline gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="text-link">{d.title}</span> {d.isNew && <Badge tone="info">Neu</Badge>}
                        <span className="tnum block text-xs text-muted sm:hidden">
                          {formatDate(parseISO(d.updated))}, PDF, {d.size}
                        </span>
                      </span>
                      <span className="hidden w-16 shrink-0 text-muted sm:block">{d.aircraftId}</span>
                      <span className="tnum hidden w-20 shrink-0 text-right text-muted sm:block">{d.size}</span>
                      <span className="tnum hidden w-24 shrink-0 text-right text-muted sm:block">{formatDate(parseISO(d.updated))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Card>
      )}
    </div>
  );
}
