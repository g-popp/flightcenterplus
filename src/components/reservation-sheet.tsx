"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { CircleAlert, CircleCheck, TriangleAlert, ChevronDown } from "lucide-react";
import { Sheet } from "./ui/sheet";
import { Button, Chip, Field, Input, Select, Textarea } from "./ui/primitives";
import { useDemoState } from "@/lib/store";
import { useToast } from "./ui/toast";
import { PURPOSES } from "@/lib/constants";
import { checkReservation, instructors, personName } from "@/lib/selectors";
import { addDays, formatDateLong, isoDate, minutesToTime, parseISO, timeToMinutes } from "@/lib/format";
import type { Reservation, ReservationPurpose } from "@/lib/types";

export interface ReservationDraft {
  aircraftId?: string;
  date?: string; // yyyy-mm-dd
  from?: string; // HH:mm
  to?: string;
}

const DURATIONS = [60, 90, 120, 180];

function defaultStart() {
  const d = new Date();
  d.setMinutes(Math.ceil((d.getMinutes() + 30) / 30) * 30, 0, 0);
  if (d.getHours() < 8) d.setHours(8, 0);
  if (d.getHours() >= 18) {
    const n = addDays(d, 1);
    n.setHours(9, 0);
    return n;
  }
  return d;
}

export function ReservationSheet({
  open,
  onClose,
  draft,
  edit,
}: {
  open: boolean;
  onClose: () => void;
  draft?: ReservationDraft;
  edit?: Reservation;
}) {
  // Der Inhalt wird beim Öffnen neu initialisiert (key), damit die Vorbelegung stimmt.
  return (
    <Sheet open={open} onClose={onClose} title={edit ? "Reservierung ändern" : "Neue Reservierung"} size="md">
      {open && <ReservationForm key={JSON.stringify(draft ?? edit?.id ?? "")} draft={draft} edit={edit} onDone={onClose} />}
    </Sheet>
  );
}

function ReservationForm({ draft, edit, onDone }: { draft?: ReservationDraft; edit?: Reservation; onDone: () => void }) {
  const { state, addReservation, updateReservation } = useDemoState();
  const toast = useToast();
  const start = defaultStart();

  const [purpose, setPurpose] = useState<ReservationPurpose>(edit?.purpose ?? "Schulung");
  const [aircraftId, setAircraftId] = useState(edit?.aircraftId ?? draft?.aircraftId ?? "D-ERPE");
  const [date, setDate] = useState(edit?.start.slice(0, 10) ?? draft?.date ?? isoDate(start));
  const [from, setFrom] = useState(edit?.start.slice(11, 16) ?? draft?.from ?? minutesToTime(start.getHours() * 60 + start.getMinutes()));
  const [to, setTo] = useState(edit?.end.slice(11, 16) ?? draft?.to ?? minutesToTime(timeToMinutes(draft?.from ?? minutesToTime(start.getHours() * 60 + start.getMinutes())) + 120));
  const [instructorId, setInstructorId] = useState(edit?.instructorId ?? state.training.instructorId);
  const [note, setNote] = useState(edit?.note ?? "");
  const [planned, setPlanned] = useState(edit?.plannedMinutes ? String(edit.plannedMinutes) : "");
  const [seats, setSeats] = useState(edit?.freeSeats ? String(edit.freeSeats) : "0");
  const [more, setMore] = useState(false);

  const needsFi = PURPOSES.find((p) => p.value === purpose)?.needsInstructor ?? false;
  const isSim = purpose === "Simulator";

  const candidates = useMemo(() => {
    const list = state.aircraft.filter((a) => (isSim ? a.group === "Simulator" : a.group !== "Simulator"));
    const released = list.filter((a) => state.releasedAircraft.includes(a.id));
    const rest = list.filter((a) => !state.releasedAircraft.includes(a.id));
    return { released, rest };
  }, [state.aircraft, state.releasedAircraft, isSim]);

  const ac = state.aircraft.find((a) => a.id === aircraftId);
  const aircraftValid = ac && (isSim ? ac.group === "Simulator" : ac.group !== "Simulator");
  const effectiveAircraft = aircraftValid ? aircraftId : (isSim ? candidates.released[0] ?? candidates.rest[0] : candidates.released[0])?.id ?? "";

  const res: Omit<Reservation, "id"> = {
    aircraftId: effectiveAircraft,
    pilotId: state.meId,
    instructorId: needsFi ? instructorId : undefined,
    start: `${date}T${from}`,
    end: `${date}T${to}`,
    purpose,
    kind: "Reservierung",
    plannedMinutes: planned ? Number(planned) : undefined,
    freeSeats: Number(seats) || undefined,
    note: note || undefined,
  };
  const checks = checkReservation(state, res, edit?.id);
  const hasError = checks.some((c) => c.level === "error");
  const duration = timeToMinutes(to) - timeToMinutes(from);

  const save = () => {
    if (hasError) return;
    if (edit) {
      updateReservation(edit.id, res);
      toast("Reservierung aktualisiert");
    } else {
      addReservation(res);
      toast(`${res.aircraftId} reserviert · ${formatDateLong(parseISO(res.start))}, ${from}–${to}`);
    }
    onDone();
  };

  return (
    <div className="space-y-5 pb-1">
      <div>
        <p className="mb-2 text-sm font-medium">Was hast du vor?</p>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
          {PURPOSES.map((p) => (
            <Chip key={p.value} active={purpose === p.value} onClick={() => setPurpose(p.value)}>
              {p.value === "Schulung" ? "Schulung" : p.value === "Privatflug" ? "Privat / Charter" : p.value}
            </Chip>
          ))}
        </div>
      </div>

      <Field label={isSim ? "Simulator" : "Flugzeug"}>
        <Select value={effectiveAircraft} onChange={(e) => setAircraftId(e.target.value)}>
          {candidates.released.length > 0 && (
            <optgroup label={isSim ? "Simulatoren" : "Mit Alleinflug-Freigabe"}>
              {candidates.released.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.type}
                  {a.status !== "verfuegbar" ? " (Wartung)" : ""}
                </option>
              ))}
            </optgroup>
          )}
          {candidates.rest.length > 0 && (
            <optgroup label={isSim ? "Simulatoren" : "Weitere Flugzeuge"}>
              {candidates.rest.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.type}
                  {a.group === "Charter" ? " · Charter" : ""}
                  {a.status !== "verfuegbar" ? " (Wartung)" : ""}
                </option>
              ))}
            </optgroup>
          )}
        </Select>
      </Field>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.3fr_1fr_1fr] [&>*]:min-w-0">
        <Field label="Datum" className="col-span-2 sm:col-span-1">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-w-0" />
        </Field>
        <Field label="Von">
          <Input type="time" step={900} value={from} onChange={(e) => setFrom(e.target.value)} className="min-w-0" />
        </Field>
        <Field label="Bis">
          <Input type="time" step={900} value={to} onChange={(e) => setTo(e.target.value)} className="min-w-0" />
        </Field>
      </div>
      <div className="-mt-2 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Dauer:</span>
        {DURATIONS.map((d) => (
          <Chip key={d} active={duration === d} className="h-7 px-2.5 text-xs" onClick={() => setTo(minutesToTime(timeToMinutes(from) + d))}>
            {d % 60 ? `${Math.floor(d / 60)},5 h` : `${d / 60} h`}
          </Chip>
        ))}
      </div>

      {needsFi && (
        <Field label="Fluglehrer">
          <Select value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
            {instructors(state).map((p) => (
              <option key={p.id} value={p.id}>
                {personName(state, p.id)}
                {p.id === state.training.instructorId ? " (dein Fluglehrer)" : ""}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <ul className="space-y-1.5" aria-live="polite">
        {checks.map((c, i) => (
          <li
            key={i}
            className={clsx(
              "flex items-start gap-2 rounded-xl px-3 py-2 text-sm",
              c.level === "error" && "bg-danger-soft text-danger",
              c.level === "warn" && "bg-warn-soft text-warn",
              c.level === "ok" && "bg-ok-soft text-ok",
            )}
          >
            {c.level === "error" ? (
              <CircleAlert className="mt-px size-4 shrink-0" />
            ) : c.level === "warn" ? (
              <TriangleAlert className="mt-px size-4 shrink-0" />
            ) : (
              <CircleCheck className="mt-px size-4 shrink-0" />
            )}
            {c.text}
          </li>
        ))}
      </ul>

      <div>
        <button type="button" onClick={() => setMore((m) => !m)} className="flex items-center gap-1 text-sm font-medium text-brand" aria-expanded={more}>
          <ChevronDown className={clsx("size-4 transition-transform", more && "rotate-180")} />
          Weitere Angaben (optional)
        </button>
        {more && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Geplante Flugzeit" hint="in Minuten">
                <Input inputMode="numeric" value={planned} onChange={(e) => setPlanned(e.target.value.replace(/\D/g, ""))} placeholder="z. B. 60" />
              </Field>
              <Field label="Freie Plätze" hint="für Mitflieger">
                <Input inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value.replace(/\D/g, ""))} />
              </Field>
            </div>
            <Field label="Kommentar">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Übungsinhalt, Ziel" />
            </Field>
          </div>
        )}
      </div>

      <div className="pb-safe sticky bottom-0 -mx-5 flex gap-2 border-t border-border bg-surface px-5 pt-3 pb-3 sm:-mx-6 sm:px-6">
        <Button variant="secondary" size="lg" className="flex-1" onClick={onDone}>
          Abbrechen
        </Button>
        <Button size="lg" className="flex-[2]" disabled={hasError} onClick={save}>
          {edit ? "Speichern" : "Reservieren"}
        </Button>
      </div>
    </div>
  );
}
