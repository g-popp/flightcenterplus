"use client";

import { useState } from "react";
import clsx from "clsx";
import { Sheet } from "./ui/sheet";
import { Button, Field, Input, Select, Textarea } from "./ui/primitives";
import { useDemoState } from "@/lib/store";
import { useToast } from "./ui/toast";
import type { DefectSeverity } from "@/lib/types";

const SEVERITIES: { value: DefectSeverity; label: string; hint: string }[] = [
  { value: "gering", label: "Gering", hint: "Kosmetisch, kein Einfluss auf den Flugbetrieb" },
  { value: "mittel", label: "Mittel", hint: "Sollte zeitnah behoben werden" },
  { value: "flugrelevant", label: "Flugrelevant", hint: "Flugzeug wird sofort gesperrt" },
];

export function DefectSheet({ open, onClose, aircraftId }: { open: boolean; onClose: () => void; aircraftId?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title="Mangel melden" description="Die Werkstatt wird automatisch informiert.">
      {open && <DefectForm aircraftId={aircraftId} onDone={onClose} />}
    </Sheet>
  );
}

function DefectForm({ aircraftId, onDone }: { aircraftId?: string; onDone: () => void }) {
  const { state, reportDefect } = useDemoState();
  const toast = useToast();
  const [ac, setAc] = useState(aircraftId ?? state.flights[0]?.aircraftId ?? state.aircraft[0].id);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<DefectSeverity>("gering");

  const save = () => {
    reportDefect({ aircraftId: ac, title, description: description || undefined, severity, reportedBy: state.meId });
    toast(severity === "flugrelevant" ? `${ac} wurde gesperrt. Die Werkstatt wurde informiert.` : "Mangel gemeldet. Die Werkstatt wurde informiert.");
    onDone();
  };

  return (
    <div className="space-y-4">
      <Field label="Flugzeug">
        <Select value={ac} onChange={(e) => setAc(e.target.value)}>
          {state.aircraft
            .filter((a) => a.group !== "Simulator")
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.id} · {a.type}
              </option>
            ))}
        </Select>
      </Field>
      <Field label="Was ist aufgefallen?">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Landelicht defekt" />
      </Field>
      <Field label="Beschreibung (optional)">
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Wann und wie ist es aufgefallen?" />
      </Field>
      <div>
        <p className="mb-2 text-sm font-medium">Schwere</p>
        <div className="space-y-2">
          {SEVERITIES.map((s) => (
            <label
              key={s.value}
              className={clsx(
                "flex cursor-pointer items-start gap-3 rounded-md border p-3",
                severity === s.value ? (s.value === "flugrelevant" ? "border-danger" : "border-brand") : "border-border",
              )}
            >
              <input type="radio" name="sev" className="mt-1 accent-[var(--brand)]" checked={severity === s.value} onChange={() => setSeverity(s.value)} />
              <span>
                <span className="block font-medium">{s.label}</span>
                <span className="block text-xs text-muted">{s.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="sticky -bottom-4 -mx-5 -mb-4 flex gap-2 border-t border-border bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:-mx-6 sm:justify-end sm:px-6">
        <Button variant="secondary" size="lg" className="flex-1 sm:flex-none" onClick={onDone}>
          Abbrechen
        </Button>
        <Button size="lg" className="flex-[2] sm:flex-none sm:px-6" disabled={title.trim().length < 3} onClick={save} variant={severity === "flugrelevant" ? "danger" : "primary"}>
          Mangel melden
        </Button>
      </div>
    </div>
  );
}
