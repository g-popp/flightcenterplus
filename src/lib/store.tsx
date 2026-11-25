"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { DemoState, Defect, Flight, Reservation, Transaction } from "./types";
import { createSeed, STATE_VERSION } from "./seed";
import { isoDate, isoDateTime } from "./format";
import { costBreakdown } from "./pricing";

const STORAGE_KEY = "fcp-demo-state";

interface DemoActions {
  addReservation: (r: Omit<Reservation, "id">) => Reservation;
  updateReservation: (id: string, r: Partial<Reservation>) => void;
  cancelReservation: (id: string) => void;
  endReservation: (id: string) => void;
  addFlight: (f: Omit<Flight, "id" | "cost">) => Flight;
  reportDefect: (d: Omit<Defect, "id" | "date" | "status">) => void;
  setDefectStatus: (id: string, status: Defect["status"]) => void;
  toggleEvent: (id: string) => void;
  topUp: (amount: number) => void;
  markNotificationsRead: () => void;
  reset: () => void;
}

interface DemoContextValue extends DemoActions {
  state: DemoState | null;
}

const DemoContext = createContext<DemoContextValue | null>(null);

const uid = () => Math.random().toString(36).slice(2, 10);

export function flightCost(f: Pick<Flight, "aircraftId" | "hobbsStart" | "hobbsEnd" | "minutes" | "role" | "landings" | "type">, state: DemoState) {
  return costBreakdown(f, state.aircraft.find((a) => a.id === f.aircraftId)).total;
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  // Die Demo-Daten werden erst im Browser erzeugt (relativ zum heutigen Datum)
  // und lokal gespeichert – so ist die Demo ohne Backend voll bedienbar.
  const [state, setState] = useState<DemoState | null>(null);

  useEffect(() => {
    let initial: DemoState | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState & { createdOn?: string };
        // Nach Versionswechsel oder an einem neuen Tag neu erzeugen, damit Termine aktuell sind
        if (parsed.version === STATE_VERSION && parsed.createdOn === isoDate(new Date())) initial = parsed;
      }
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalige Initialisierung aus localStorage
    setState(initial ?? createSeed());
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, createdOn: isoDate(new Date()) }));
    } catch {}
  }, [state]);

  const update = useCallback((fn: (s: DemoState) => DemoState) => {
    setState((s) => (s ? fn(s) : s));
  }, []);

  const actions = useMemo<DemoActions>(
    () => ({
      addReservation(r) {
        const res = { ...r, id: uid() };
        update((s) => ({ ...s, reservations: [...s.reservations, res] }));
        return res;
      },
      updateReservation(id, r) {
        update((s) => ({ ...s, reservations: s.reservations.map((x) => (x.id === id ? { ...x, ...r } : x)) }));
      },
      cancelReservation(id) {
        update((s) => ({ ...s, reservations: s.reservations.filter((x) => x.id !== id) }));
      },
      endReservation(id) {
        const now = new Date();
        now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
        update((s) => ({ ...s, reservations: s.reservations.map((x) => (x.id === id ? { ...x, end: isoDateTime(now) } : x)) }));
      },
      addFlight(f) {
        let created: Flight = { ...f, id: uid(), cost: 0 };
        update((s) => {
          created = { ...created, cost: flightCost(f, s) };
          const tx: Transaction = {
            id: `t-${created.id}`,
            date: f.date,
            account: "Personenkonto",
            text: "Flugabrechnung (vorläufig)",
            detail: `${f.aircraftId} · ${f.from} → ${f.to}`,
            amount: -created.cost,
            kind: "flug",
          };
          return {
            ...s,
            flights: [created, ...s.flights].sort((a, b) => b.date.localeCompare(a.date) || b.offBlock.localeCompare(a.offBlock)),
            reservations: s.reservations,
            transactions: [tx, ...s.transactions],
            aircraft: s.aircraft.map((a) => (a.id === f.aircraftId ? { ...a, hobbs: Math.max(a.hobbs, f.hobbsEnd) } : a)),
          };
        });
        return created;
      },
      reportDefect(d) {
        update((s) => ({
          ...s,
          defects: [{ ...d, id: uid(), date: isoDate(new Date()), status: "offen" }, ...s.defects],
          aircraft:
            d.severity === "flugrelevant"
              ? s.aircraft.map((a) =>
                  a.id === d.aircraftId ? { ...a, status: "grounded", statusNote: `Grounding: ${d.title}` } : a,
                )
              : s.aircraft,
        }));
      },
      setDefectStatus(id, status) {
        update((s) => ({ ...s, defects: s.defects.map((x) => (x.id === id ? { ...x, status } : x)) }));
      },
      toggleEvent(id) {
        update((s) => ({
          ...s,
          events: s.events.map((e) =>
            e.id === id ? { ...e, joined: !e.joined, participants: e.participants + (e.joined ? -1 : 1) } : e,
          ),
        }));
      },
      topUp(amount) {
        update((s) => ({
          ...s,
          transactions: [
            { id: uid(), date: isoDate(new Date()), account: "Akontozahlung", text: "Akontozahlung per Lastschrift", detail: "Wird in 1–2 Werktagen eingezogen", amount, kind: "lastschrift" },
            ...s.transactions,
          ],
        }));
      },
      markNotificationsRead() {
        update((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      },
      reset() {
        setState(createSeed());
      },
    }),
    [update],
  );

  const value = useMemo(() => ({ state, ...actions }), [state, actions]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo muss innerhalb von DemoProvider verwendet werden");
  return ctx;
}

/** Liefert den geladenen Zustand. Nur in Komponenten verwenden, die unterhalb von <DemoReady> liegen. */
export function useDemoState() {
  const { state, ...actions } = useDemo();
  if (!state) throw new Error("Demo-Zustand noch nicht geladen");
  return { state, ...actions };
}
