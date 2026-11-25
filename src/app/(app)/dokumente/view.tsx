"use client";

import { useState } from "react";
import { FileText, Folder, Search } from "lucide-react";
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
      <PageHeader title="Dokumente" subtitle="Handbücher, Checklisten und Infos der Flugschule" />
      <div className="mb-4 space-y-3">
        <div className="relative sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dokument suchen" className="pl-9" aria-label="Dokumente durchsuchen" />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Chip active={folder === "alle"} onClick={() => setFolder("alle")}>
            Alle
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
          <EmptyState icon={<Search className="size-6" />} title="Nichts gefunden" />
        </Card>
      ) : (
        <div className="space-y-5">
          {grouped.map(({ f, items }) => (
            <section key={f}>
              <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold">
                <Folder className="size-4 text-muted" /> {f}
              </h2>
              <Card className="overflow-hidden">
                <ul className="divide-y divide-border">
                  {items.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() => toast("Download in der Demo nicht verfügbar", "error")}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/60 sm:px-5"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
                          <FileText className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{d.title}</p>
                          <p className="text-xs text-muted">
                            PDF · {d.size} · {formatDate(parseISO(d.updated))}
                            {d.aircraftId ? ` · ${d.aircraftId}` : ""}
                          </p>
                        </div>
                        {d.isNew && <Badge tone="info">Neu</Badge>}
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
