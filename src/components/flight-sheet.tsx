"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, Minus, Plus } from "lucide-react";
import { Sheet } from "./ui/sheet";
import { Button, Chip, Field, Input, Select, Textarea } from "./ui/primitives";
import { useDemoState } from "@/lib/store";
import { useToast } from "./ui/toast";
import { FLIGHT_TYPES, ORG, airfieldName } from "@/lib/constants";
import { instructors, personName } from "@/lib/selectors";
import { costBreakdown } from "@/lib/pricing";
import { formatEUR, formatMinutes, isoDate, minutesToTime, parseISO, timeToMinutes } from "@/lib/format";
import type { FlightRole, FlightType, Reservation } from "@/lib/types";

const STEPS = ["Flug", "Zeiten", "Abschluss"];

function utcOf(date: string, time: string) {
  const d = parseISO(`${date}T${time || "00:00"}`);
  return `${d.getUTCHours().toString().padStart(2, "0")}:${d.getUTCMinutes().toString().padStart(2, "0")}`;
}

export function FlightSheet({ open, onClose, reservation }: { open: boolean; onClose: () => void; reservation?: Reservation }) {
  return (
    <Sheet open={open} onClose={onClose} title="Flug erfassen" description={reservation ? `Aus Reservierung ${reservation.aircraftId}, ${reservation.start.slice(11)}–${reservation.end.slice(11)}` : undefined}>
      {open && <FlightForm key={reservation?.id ?? "new"} reservation={reservation} onDone={onClose} />}
    </Sheet>
  );
}

function TimeField({ label, date, value, onChange }: { label: string; date: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} hint={value ? `${utcOf(date, value)} UTC` : " "}>
      <Input type="time" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function FlightForm({ reservation, onDone }: { reservation?: Reservation; onDone: () => void }) {
  const { state, addFlight } = useDemoState();
  const toast = useToast();
  const [step, setStep] = useState(0);

  const resStart = reservation ? timeToMinutes(reservation.start.slice(11)) : 10 * 60;
  const [aircraftId, setAircraftId] = useState(reservation?.aircraftId ?? state.flights[0]?.aircraftId ?? "D-ERPE");
  const [date, setDate] = useState(reservation?.start.slice(0, 10) ?? isoDate(new Date()));
  const [type, setType] = useState<FlightType>("S");
  const [role, setRole] = useState<FlightRole>(reservation ? (reservation.instructorId ? "Dual" : "Solo") : "Dual");
  const [instructorId, setInstructorId] = useState(reservation?.instructorId ?? state.training.instructorId);
  const [from, setFrom] = useState(ORG.base);
  const [to, setTo] = useState(ORG.base);
  const [offBlock, setOffBlock] = useState(minutesToTime(resStart + 15));
  const [takeoff, setTakeoff] = useState(minutesToTime(resStart + 30));
  const [landing, setLanding] = useState(minutesToTime(resStart + 90));
  const [onBlock, setOnBlock] = useState(minutesToTime(resStart + 98));
  const [landings, setLandings] = useState(1);
  const ac = state.aircraft.find((a) => a.id === aircraftId);
  const [hobbsStart, setHobbsStart] = useState(String(ac?.hobbs ?? 0));
  const [hobbsEnd, setHobbsEnd] = useState("");
  const [note, setNote] = useState(reservation?.note ?? "");

  const flightMin = Math.max(0, timeToMinutes(landing) - timeToMinutes(takeoff));
  const blockMin = Math.max(0, timeToMinutes(onBlock) - timeToMinutes(offBlock));
  const hs = Number(hobbsStart.replace(",", "."));
  const suggestedEnd = Math.round((hs + blockMin / 60) * 10) / 10;
  const he = hobbsEnd ? Number(hobbsEnd.replace(",", ".")) : suggestedEnd;
  const cost = costBreakdown({ hobbsStart: hs, hobbsEnd: he, minutes: flightMin, role, landings, type }, ac);
  const fleet = state.aircraft.filter((a) => a.group !== "Simulator");

  const stepValid = [
    !!aircraftId && !!date && (role !== "Dual" || !!instructorId),
    /^[A-Z]{4}$/.test(from) && /^[A-Z]{4}$/.test(to) && flightMin > 0 && blockMin >= flightMin && landings > 0,
    he > hs,
  ];

  const save = () => {
    addFlight({
      date,
      aircraftId,
      pilotId: state.meId,
      instructorId: role === "Dual" ? instructorId : undefined,
      from,
      to,
      offBlock,
      takeoff,
      landing,
      onBlock,
      minutes: flightMin,
      blockMinutes: blockMin,
      landings,
      type,
      role,
      hobbsStart: hs,
      hobbsEnd: he,
      note: note || undefined,
    });
    toast(`Flug gespeichert · ${formatMinutes(flightMin)} h · ${formatEUR(cost.total)}`);
    onDone();
  };

  return (
    <div className="pb-1">
      <ol className="mb-5 flex items-center gap-2" aria-label="Fortschritt">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span
              className={clsx(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                i < step ? "bg-ok text-white dark:text-[#06101f]" : i === step ? "bg-brand text-white dark:text-[#06101f]" : "bg-surface-2 text-muted",
              )}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={clsx("text-sm", i === step ? "font-medium" : "text-muted")}>{s}</span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
            <Field label="Flugzeug">
              <Select
                value={aircraftId}
                onChange={(e) => {
                  setAircraftId(e.target.value);
                  setHobbsStart(String(state.aircraft.find((a) => a.id === e.target.value)?.hobbs ?? 0));
                }}
              >
                {fleet.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} · {a.short}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Datum">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Wer war an Bord?</p>
            <div className="grid grid-cols-2 gap-2">
              {(["Dual", "Solo"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  className={clsx(
                    "rounded-xl border p-3 text-left transition-colors",
                    role === r ? "border-brand bg-brand-soft" : "border-border hover:bg-surface-2",
                  )}
                >
                  <p className="font-medium">{r === "Dual" ? "Mit Fluglehrer" : "Allein (Solo)"}</p>
                  <p className="text-xs text-muted">{r === "Dual" ? "Doppelsteuer / Dual" : "Überwachter Alleinflug"}</p>
                </button>
              ))}
            </div>
          </div>
          {role === "Dual" && (
            <Field label="Fluglehrer">
              <Select value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
                {instructors(state).map((p) => (
                  <option key={p.id} value={p.id}>
                    {personName(state, p.id)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div>
            <p className="mb-2 text-sm font-medium">Flugart</p>
            <div className="flex flex-wrap gap-2">
              {FLIGHT_TYPES.filter((t) => t.common).map((t) => (
                <Chip key={t.code} active={type === t.code} onClick={() => setType(t.code)}>
                  {t.label}
                </Chip>
              ))}
            </div>
            <Select className="mt-2" value={FLIGHT_TYPES.find((t) => t.code === type)?.common ? "" : type} onChange={(e) => e.target.value && setType(e.target.value as FlightType)} aria-label="Weitere Flugarten">
              <option value="">Weitere Flugarten …</option>
              {FLIGHT_TYPES.filter((t) => !t.common).map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label} ({t.code})
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-xs text-muted">{FLIGHT_TYPES.find((t) => t.code === type)?.hint}</p>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Von" hint={airfieldName(from)}>
              <Input value={from} maxLength={4} onChange={(e) => setFrom(e.target.value.toUpperCase())} className="font-mono uppercase" />
            </Field>
            <Field label="Nach" hint={airfieldName(to)}>
              <Input value={to} maxLength={4} onChange={(e) => setTo(e.target.value.toUpperCase())} className="font-mono uppercase" />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip className="h-7 text-xs" active={from === ORG.base && to === ORG.base} onClick={() => { setFrom(ORG.base); setTo(ORG.base); }}>
              Platzrunden {ORG.base}
            </Chip>
            {["EDFB", "EDFU", "EDFZ"].map((icao) => (
              <Chip key={icao} className="h-7 text-xs" active={to === icao} onClick={() => setTo(icao)}>
                → {icao} {airfieldName(icao)}
              </Chip>
            ))}
          </div>
          <p className="rounded-xl bg-surface-2/70 px-3 py-2 text-xs text-muted">Zeiten in Ortszeit (LCL) – die UTC-Zeit für das Flugbuch wird automatisch berechnet.</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-4 [&>*]:min-w-0">
            <TimeField label="Off-Block" date={date} value={offBlock} onChange={setOffBlock} />
            <TimeField label="Start" date={date} value={takeoff} onChange={setTakeoff} />
            <TimeField label="Landung" date={date} value={landing} onChange={setLanding} />
            <TimeField label="On-Block" date={date} value={onBlock} onChange={setOnBlock} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <div>
              <p className="font-medium">Landungen</p>
              <p className="text-xs text-muted">inkl. Touch & Go</p>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Weniger Landungen" onClick={() => setLandings((l) => Math.max(1, l - 1))} className="flex size-10 items-center justify-center rounded-full border border-border hover:bg-surface-2">
                <Minus className="size-4" />
              </button>
              <span className="tnum w-6 text-center text-lg font-semibold">{landings}</span>
              <button type="button" aria-label="Mehr Landungen" onClick={() => setLandings((l) => l + 1)} className="flex size-10 items-center justify-center rounded-full border border-border hover:bg-surface-2">
                <Plus className="size-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-brand-soft py-2.5">
              <p className="text-xs text-brand">Flugzeit</p>
              <p className="tnum text-lg font-semibold text-brand">{formatMinutes(flightMin)}</p>
            </div>
            <div className="rounded-xl bg-surface-2 py-2.5">
              <p className="text-xs text-muted">Blockzeit</p>
              <p className="tnum text-lg font-semibold">{formatMinutes(blockMin)}</p>
            </div>
          </div>
          {blockMin < flightMin && <p className="text-sm text-danger">Die Blockzeit kann nicht kürzer als die Flugzeit sein.</p>}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Zähler Beginn" hint="Betriebsstundenzähler">
              <Input inputMode="decimal" value={hobbsStart} onChange={(e) => setHobbsStart(e.target.value)} className="tnum" />
            </Field>
            <Field label="Zähler Ende" hint={hobbsEnd ? " " : `Vorschlag: ${suggestedEnd.toFixed(1)}`}>
              <Input inputMode="decimal" value={hobbsEnd} placeholder={suggestedEnd.toFixed(1)} onChange={(e) => setHobbsEnd(e.target.value)} className="tnum" />
            </Field>
          </div>
          <Field label="Bemerkung">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Übung, Besonderheiten" />
          </Field>
          <div className="rounded-2xl border border-border">
            <p className="border-b border-border px-4 py-2.5 text-sm font-medium">Voraussichtliche Kosten</p>
            <dl className="space-y-1.5 px-4 py-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">
                  {aircraftId} · {cost.hobbs.toFixed(1).replace(".", ",")} h × {formatEUR(ac?.pricePerHour ?? 0)}
                </dt>
                <dd className="tnum">{formatEUR(cost.aircraft)}</dd>
              </div>
              {cost.instructor > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Fluglehrer · {flightMin} min</dt>
                  <dd className="tnum">{formatEUR(cost.instructor)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Landeentgelt · {landings}×</dt>
                <dd className="tnum">{formatEUR(cost.landings)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <dt>Gesamt</dt>
                <dd className="tnum">{formatEUR(cost.total)}</dd>
              </div>
            </dl>
            <p className="px-4 pb-3 text-xs text-muted">Wird mit der nächsten Flugabrechnung per Lastschrift eingezogen.</p>
          </div>
        </div>
      )}

      <div className="pb-safe sticky bottom-0 -mx-5 mt-5 flex gap-2 border-t border-border bg-surface px-5 pt-3 pb-3 sm:-mx-6 sm:px-6">
        <Button variant="secondary" size="lg" className="flex-1" onClick={() => (step === 0 ? onDone() : setStep(step - 1))}>
          {step === 0 ? "Abbrechen" : "Zurück"}
        </Button>
        {step < 2 ? (
          <Button size="lg" className="flex-[2]" disabled={!stepValid[step]} onClick={() => setStep(step + 1)}>
            Weiter
          </Button>
        ) : (
          <Button size="lg" className="flex-[2]" disabled={!stepValid[2]} onClick={save}>
            Flug speichern
          </Button>
        )}
      </div>
    </div>
  );
}
