import type { DemoState, License, Reservation } from "./types";
import { addDays, daysBetween, parseISO, startOfDay } from "./format";

export const byId = <T extends { id: string }>(list: T[], id?: string) => list.find((x) => x.id === id);

export function personName(state: DemoState, id?: string, short = false) {
  const p = byId(state.people, id);
  if (!p) return "–";
  return short ? `${p.firstName} ${p.lastName[0]}.` : `${p.firstName} ${p.lastName}`;
}

export function balance(state: DemoState) {
  return Math.round(state.transactions.reduce((s, t) => s + t.amount, 0) * 100) / 100;
}

export function myReservations(state: DemoState, now = new Date()) {
  return state.reservations
    .filter((r) => (r.pilotId === state.meId || r.instructorId === state.meId) && parseISO(r.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start));
}

export type LicenseState = "ok" | "bald" | "abgelaufen" | "unbefristet";

export function licenseState(l: License, now = new Date()): { state: LicenseState; days: number | null } {
  if (!l.expires) return { state: "unbefristet", days: null };
  const days = daysBetween(now, parseISO(l.expires));
  if (days < 0) return { state: "abgelaufen", days };
  if (days <= 60) return { state: "bald", days };
  return { state: "ok", days };
}

/** Recency nach FCL.060 (90 Tage) und Verlängerungsvoraussetzungen SEP (FCL.740.A) – vereinfacht. */
export function recency(state: DemoState, now = new Date()) {
  const mine = state.flights.filter((f) => f.pilotId === state.meId);
  const d90 = addDays(startOfDay(now), -90);
  const d365 = addDays(startOfDay(now), -365);
  const last90 = mine.filter((f) => parseISO(f.date) >= d90);
  const last12 = mine.filter((f) => parseISO(f.date) >= d365);
  const landings90 = last90.reduce((s, f) => s + f.landings, 0);
  const minutes12 = last12.reduce((s, f) => s + f.minutes, 0);
  const pic12 = last12.filter((f) => f.role === "PIC").reduce((s, f) => s + f.minutes, 0);
  const landings12 = last12.reduce((s, f) => s + f.landings, 0);
  const fi12 = last12.filter((f) => f.role === "Dual").reduce((s, f) => s + f.minutes, 0);
  const total = mine.reduce((s, f) => s + f.minutes, 0);
  const totalLandings = mine.reduce((s, f) => s + f.landings, 0);
  return { landings90, minutes12, pic12, landings12, fi12, total, totalLandings, count: mine.length };
}

export interface Check {
  level: "error" | "warn";
  text: string;
}

/** Prüft eine Reservierung auf Konflikte, Lizenzen und Flugzeugstatus. */
export function checkReservation(state: DemoState, r: Omit<Reservation, "id">, ignoreId?: string): Check[] {
  const checks: Check[] = [];
  const s = parseISO(r.start);
  const e = parseISO(r.end);
  if (!(e > s)) checks.push({ level: "error", text: "Das Ende muss nach dem Beginn liegen." });

  const overlaps = state.reservations.filter(
    (x) => x.id !== ignoreId && x.aircraftId === r.aircraftId && parseISO(x.start) < e && parseISO(x.end) > s,
  );
  for (const o of overlaps) {
    checks.push({
      level: "error",
      text:
        o.purpose === "Wartung"
          ? `${r.aircraftId} ist in diesem Zeitraum in der Wartung.`
          : `${r.aircraftId} ist bereits von ${personName(state, o.pilotId)} reserviert (${o.start.slice(11)}–${o.end.slice(11)}).`,
    });
  }

  const ac = byId(state.aircraft, r.aircraftId);
  if (ac?.status === "grounded") checks.push({ level: "error", text: `${ac.id} ist gegroundet: ${ac.statusNote ?? "flugrelevanter Mangel"}.` });
  if (ac?.status === "wartung" && !overlaps.some((o) => o.purpose === "Wartung"))
    checks.push({ level: "warn", text: `${ac.id}: ${ac.statusNote ?? "derzeit in Wartung"}.` });

  if (r.purpose !== "Wartung" && r.pilotId === state.meId) {
    const medical = state.licenses.find((l) => l.kind === "medical");
    if (medical?.expires && parseISO(medical.expires) < e)
      checks.push({ level: "error", text: "Dein Medical ist zum Flugzeitpunkt nicht mehr gültig." });
    if (ac?.class === "MEP" && !(r.purpose === "Schulung" && r.instructorId))
      checks.push({ level: "error", text: "Für die DA42 ist eine MEP-Berechtigung nötig – nur als Schulung mit Fluglehrer buchbar." });
    const rec = recency(state);
    if (rec.landings90 < 3)
      checks.push({ level: "warn", text: `Nur ${rec.landings90} Landungen in 90 Tagen – Passagiermitnahme erst nach 3 Starts/Landungen.` });
    const mineOverlap = state.reservations.some(
      (x) => x.id !== ignoreId && x.pilotId === state.meId && x.aircraftId !== r.aircraftId && parseISO(x.start) < e && parseISO(x.end) > s,
    );
    if (mineOverlap) checks.push({ level: "warn", text: "Du hast im selben Zeitraum bereits ein anderes Flugzeug reserviert." });
  }

  if (r.instructorId) {
    const busy = state.reservations.some(
      (x) => x.id !== ignoreId && (x.instructorId === r.instructorId || x.pilotId === r.instructorId) && parseISO(x.start) < e && parseISO(x.end) > s,
    );
    if (busy) checks.push({ level: "error", text: `${personName(state, r.instructorId)} ist in diesem Zeitraum bereits verplant.` });
  }

  return checks;
}

export function serviceRemaining(hobbs: number, dueAt: number) {
  return Math.round((dueAt - hobbs) * 10) / 10;
}

export function instructors(state: DemoState) {
  return state.people.filter((p) => p.roles.includes("Fluglehrer"));
}
